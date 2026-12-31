import {expect,it,vi} from 'vitest';
import {allTables,clone,createDemo,key,renameColumn,type Workbook} from '../src/model';
import {validateBook} from '../src/storage';
import {applyUndo,editSnapshot,structuralUndo} from '../src/undo-history';
import {branchTextHistory,createTextHistory,extendTextHistory,moveTextHistory,textHistorySize,validateTextHistory,type TextHistoryPlan,type TextHistoryPoint,type TextHistoryTarget} from '../src/anchored-text-history';
import {applyCellTextOperation} from '../src/cell-text-operation';

const state=(value:string,draft?:string):TextHistoryPoint=>({value,start:value.length,end:value.length,direction:'none',literal:false,draft});
it('enrolls and extends grid cell checkpoints without enumerating the cell map',()=>{
  const book=createDemo(),table=book.tables[0],sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
  const row=table.rows[0],column=table.columns[0].column,address=key(row,column);
  const target:TextHistoryTarget={book:book.id,sheet:sheet.id,row,column,editor:'formula'};
  sheet.cells[address]={value:'New'};
  const cells=sheet.cells;
  sheet.cells=new Proxy(cells,{ownKeys(){throw Error('Discarded workbook copied');}});
  const first=createTextHistory(book,target,[state('Old'),state('New')],{cells:[{sheet:sheet.id,key:address,value:{value:'Old'}}]});
  cells[address]={value:'Newest'};
  const next=extendTextHistory(book,first,[state('New'),state('Newest')],{cells:[{sheet:sheet.id,key:address,value:{value:'New'}}]});
  sheet.cells=cells;
  validateTextHistory(next);
  expect(next.anchors[1]!.backward).toEqual({cells:[{sheet:sheet.id,key:address,value:{value:'Old'}}]});
  expect(next.anchors[1]!.forward).toEqual({cells:[{sheet:sheet.id,key:address,value:{value:'Newest'}}]});
  const restored=applyUndo(book,next.anchors[1]!.backward);
  expect(restored.book.sheets.find(s=>s.id===sheet.id)!.cells[address].value).toBe('Old');
  expect(applyUndo(restored.book,next.anchors[1]!.forward).book).toEqual(book);
});

function fixture(){
  const before=createDemo(),table=before.tables[0],field=table.columns[0];
  renameColumn(before,table,table.columns[1].id,'A'.repeat(40));
  table.columns[2].formulaDefault=`=[@[${field.name}]]`;
  const initial=field.name,target:TextHistoryTarget={
    book:before.id,sheet:table.sheet,row:table.header,column:field.column,editor:'formula'
  };
  const plan=vi.fn((current:Workbook,_target:TextHistoryTarget,point:TextHistoryPoint):TextHistoryPlan=>{
    const book=editSnapshot(current);
    try{applyCellTextOperation(book,_target,point.value,point.literal);}
    catch(error){
      if(error instanceof Error&&error.message==='Column names must be nonempty and unique in the table.')return{kind:'draft',reason:error.message};
      throw error;
    }
    validateBook(book);return{kind:'accepted',book,inverse:structuralUndo(current,book)};
  });
  const final=editSnapshot(before);
  renameColumn(final,allTables(final).find(item=>item.id===table.id)!,field.id,'A'.repeat(100));
  const inverse=structuralUndo(before,final);
  const history=createTextHistory(final,target,[state(initial),state('A'.repeat(40)),state('A'.repeat(80)),state('A'.repeat(100))],inverse);
  return{before,final,initial,target,plan,history,inverse};
}

it('retains the valid model anchor through an invalid header checkpoint and a new branch',()=>{
  const {before,final,initial,target,plan,history,inverse}=fixture(),original=clone({before,final,history,inverse});
  const eighty=moveTextHistory(final,history,'undo',plan);
  expect(eighty.point.value).toBe('A'.repeat(80));
  expect(eighty.book.tables[0].columns[2].formulaDefault).toBe(`=[@[${'A'.repeat(80)}]]`);
  expect(applyUndo(final,eighty.native!).book).toEqual(eighty.book);
  const forty=moveTextHistory(eighty.book,eighty.history,'undo',plan);
  expect(forty.book).toBe(eighty.book);expect(forty.native).toBeUndefined();
  expect(forty.point.value).toBe('A'.repeat(40));expect(forty.point.draft).toContain('unique');
  const retained=clone(forty.history);
  const branch=branchTextHistory(forty.history);
  expect(branch.points.map(point=>point.value)).toEqual([initial,'A'.repeat(40)]);
  expect(textHistorySize(branch)).toBe(1);
  expect(branch.anchors).toHaveLength(2);
  expect(branch.anchors[1]!.parent).toBe(0);
  expect(branch.points.map(point=>point.anchor)).toEqual([0,1]);
  expect(branch.activeAnchor).toBe(1);
  expect(branch.cursor).toBe(1);expect(branch.target).toEqual(target);
  expect(branch.points[1].draft).toContain('unique');
  expect(forty.history).toEqual(retained);
  const next=plan(forty.book,target,state('A'.repeat(40)+'X'));
  if(next.kind!=='accepted'||!next.inverse)throw Error('Expected the new valid header commit.');
  const following=createTextHistory(next.book,target,[forty.point,state('A'.repeat(40)+'X')],next.inverse);
  const undoNew=moveTextHistory(next.book,following,'undo',plan);
  expect(undoNew.book).toEqual(eighty.book);expect(undoNew.point).toMatchObject({value:'A'.repeat(40),draft:forty.point.draft});
  const undoOld=moveTextHistory(undoNew.book,branch,'undo',plan);
  expect(undoOld.point.value).toBe(initial);expect(undoOld.book).toEqual(before);
  expect(undoOld.history.cursor).toBe(0);expect(textHistorySize(undoOld.history)).toBe(1);
  expect(undoOld.native).toBeDefined();
  expect(applyUndo(undoNew.book,undoOld.native!).book).toEqual(before);
  expect(()=>moveTextHistory(undoOld.book,undoOld.history,'undo',plan)).toThrow('No further text checkpoint');
  const redoOld=moveTextHistory(undoOld.book,undoOld.history,'redo',plan);
  expect(redoOld.point.value).toBe('A'.repeat(40));expect(redoOld.book).toEqual(eighty.book);
  expect(redoOld.point.draft).toContain('unique');expect(redoOld.native).toBeDefined();
  expect(applyUndo(undoOld.book,redoOld.native!).book).toEqual(eighty.book);
  expect(()=>moveTextHistory(redoOld.book,redoOld.history,'redo',plan)).toThrow('No further text checkpoint');
  const redoNew=moveTextHistory(redoOld.book,undoNew.history,'redo',plan);
  expect(redoNew.point.value).toBe('A'.repeat(40)+'X');expect(redoNew.book).toEqual(next.book);
  expect(plan).toHaveBeenCalledTimes(3);
  expect({before,final,history,inverse}).toEqual(original);
});

it('roundtrips persisted anchors without replaying domain writes or overwriting unrelated changes',()=>{
  const {final,plan,history,before}=fixture();
  const eighty=moveTextHistory(final,history,'undo',plan);
  const forty=moveTextHistory(eighty.book,eighty.history,'undo',plan);
  const saved:unknown=JSON.parse(JSON.stringify(branchTextHistory(forty.history)));
  validateTextHistory(saved);
  const current={...forty.book,title:'Unrelated current title'};
  const undone=moveTextHistory(current,saved,'undo',plan);
  expect(undone.book).toEqual({...before,title:current.title});
  const redone=moveTextHistory(undone.book,undone.history,'redo',plan);
  expect(redone.book).toEqual(current);expect(redone.point.draft).toContain('unique');
  expect(plan).toHaveBeenCalledTimes(2);
});

it('refuses missing stable targets and malformed persisted chains without changing book or history',()=>{
  const {final,plan,history}=fixture(),original=clone({final,history});
  expect(()=>moveTextHistory(final,{...history,target:{...history.target,row:'missing'}},'undo',plan)).toThrow(/no longer exists/);
  expect(plan).not.toHaveBeenCalled();
  expect(()=>validateTextHistory({...history,version:2})).toThrow(/unsupported/);
  const cyclic=clone(history),edge=cyclic.anchors[1]!;
  edge.parent=1;
  expect(()=>validateTextHistory(cyclic)).toThrow(/anchor chain/);
  expect(()=>validateTextHistory({...history,points:history.points.map((point,index)=>index?point:{...point,start:-1})})).toThrow(/checkpoint/);
  expect({final,history}).toEqual(original);
});

it('does not turn a failed planner or an empty native patch into a history transition',()=>{
  const {final,history}=fixture(),original=clone({final,history});
  expect(()=>moveTextHistory(final,history,'undo',()=>{throw Error('Planner failed');})).toThrow('Planner failed');
  expect(()=>moveTextHistory(final,history,'undo',current=>({kind:'accepted',book:current,inverse:{patch:[]}}))).toThrow(/patch edge/);
  expect({final,history}).toEqual(original);
});
