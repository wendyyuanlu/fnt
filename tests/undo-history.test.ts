import {expect,it} from 'vitest';
import {applyUndo,capturePatch,coalesceUndo,editSnapshot,invertCellUndo,patchDifference,structuralUndo,type History} from '../src/undo-history';
import {clone,createDemo,getCell,insertColumn,key,renameColumn,setInput} from '../src/model';
import {Engine} from '../src/formula';
import {captureData} from '../src/food-capture';

it.each(['book','patch'] as const)('retains established nutrition fences through %s Undo without resurrecting removed capture data',kind=>{
  for(const schema of [4,5] as const)for(const retained of [false,true]){
    const before=createDemo();if(retained)captureData(before);
    const current=clone(before);captureData(current).schema=schema;current.title='Later title';
    const unchanged=clone(current),entry=kind==='book'?{book:before}:structuralUndo(before,current);
    const undone=applyUndo(current,entry),expected=clone(before);
    if(retained)expected.foodCapture!.schema=schema;
    expect(undone.book).toEqual(expected);expect(current).toEqual(unchanged);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(current);
  }
});

it('captures cell-only forward history without copying or enumerating unrelated cells',()=>{
  const book=createDemo(),sheet=book.sheets[0],address=key(sheet.rows[1].id,sheet.columns[0].id);
  const value={value:7,note:'Retained'},formula={...getCell(sheet,sheet.rows[2].id,sheet.columns[0].id)};
  sheet.cells[address]=value;
  const entry={cells:[
    {sheet:sheet.id,key:address,value:{value:3}},
    {sheet:sheet.id,key:address,value:undefined},
    {sheet:sheet.id,key:address,value:formula}
  ]};
  const expected=applyUndo(book,entry).inverse;
  const cells=sheet.cells;
  sheet.cells=new Proxy(cells,{ownKeys(){throw Error('Unrelated cell dictionary enumerated');}});
  const inverse=invertCellUndo(book,entry);
  expect(inverse).toEqual(expected);
  expect(inverse.cells[0].value).not.toBe(value);
  expect(cells[address]).toBe(value);
  expect(()=>invertCellUndo(book,{cells:[{sheet:'missing',key:address}]})).toThrow(/no longer exists/);
  expect(()=>invertCellUndo(book,{cells:[{sheet:sheet.id,key:'__proto__'}]})).toThrow(/Invalid undo cell key/);
});

it('captures shared formula graphs independently and replays independently editable cells',()=>{
  const book=createDemo(),s=book.sheets[0],first=s.rows[1].id,second=s.rows[2].id,column=s.columns[0].id;
  setInput(book,s,first,column,'=2*3');
  s.cells[key(second,column)]={...getCell(s,first,column)};
  const paths=[first,second].map(row=>['sheets',0,'cells',key(row,column)]),history=capturePatch(book,paths);
  const ast=getCell(s,first,column).formula!;
  if(ast.kind!=='binary'||ast.left.kind!=='literal')throw Error('Expected binary formula');
  ast.left.value=9;
  const restored=applyUndo(book,history).book,engine=new Engine(restored);
  expect(engine.cell(s.id,first,column)).toBe(6);expect(engine.cell(s.id,second,column)).toBe(6);
  setInput(restored,restored.sheets[0],first,column,'=7');
  expect(new Engine(restored).cell(s.id,second,column)).toBe(6);
  expect(new Engine(applyUndo(restored,history).book).cell(s.id,first,column)).toBe(6);
  expect(new Engine(book).cell(s.id,first,column)).toBe(27);
});

it('roundtrips structural edits without snapshotting unchanged formula cells',()=>{
  const before=createDemo(),after=clone(before),table=after.tables[0],sheet=after.sheets.find(sheet=>sheet.id===table.sheet)!;
  renameColumn(after,table,table.columns[0].id,'Renamed field');
  insertColumn(after,sheet,1);
  const entry=structuralUndo(before,after);
  expect('patch'in entry&&entry.patch.some(change=>change.path.includes('cells'))).toBe(true);
  expect(JSON.stringify(entry).length).toBeLessThan(JSON.stringify(before).length);
  const undone=applyUndo(after,entry);expect(undone.book).toEqual(before);
  expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
});

it('stores no unchanged formula arrays and does not mutate live data on a failed replay',()=>{
  const before=createDemo(),after=clone(before);after.title='Another title';
  const entry=structuralUndo(before,after);
  expect('patch'in entry&&entry.patch).toEqual([{path:['title'],exists:true,value:before.title}]);
  expect(()=>applyUndo(after,{patch:[{path:['missing','title'],exists:true,value:'broken'}]})).toThrow(/does not match/);
  expect(after.title).toBe('Another title');
});

it('replays scoped metadata atomically while retaining unrelated cells and immutable history',()=>{
  const book=createDemo(),s=book.sheets[0],cells=s.cells,original=clone(book);
  const before=capturePatch(book,[['title'],['sheets',0,'outlineView']]);
  book.title='Changed';s.outlineView={tree:true};
  const after=clone(book),undone=applyUndo(book,before);
  expect(undone.book).toEqual(original);expect(undone.book.sheets[0].cells).toBe(cells);
  expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
  expect(book).toEqual(after);
  expect(()=>applyUndo(book,{patch:[{path:['title'],exists:true,value:'Bad'},{path:['sheets',0,'__proto__'],exists:true,value:{}}]})).toThrow(/Invalid undo/);
  expect(book).toEqual(after);
});

it('keeps edit rollback snapshots independent when commands replace cells and references',()=>{
  const book=createDemo(),original=clone(book),before=editSnapshot(book),table=book.tables[0],s=book.sheets.find(s=>s.id===table.sheet)!;
  const row=table.rows[0],column=table.columns[0].column,unchanged=getCell(s,table.rows[1],column);
  setInput(book,s,row,column,'New ingredient');renameColumn(book,table,table.columns[0].id,'Food');
  expect(before).toEqual(original);
  expect(before.sheets.find(old=>old.id===s.id)!.cells[key(table.rows[1],column)]).toBe(unchanged);
  const entry=structuralUndo(before,book),undone=applyUndo(book,entry);
  expect(undone.book).toEqual(before);expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);
});

it('copies only the affected cell dictionary on cell Undo and preserves input on partial failure',()=>{
  const book=createDemo(),s=book.sheets[0],row=s.rows[0].id,column=s.columns[0].id;
  const entry={cells:[{sheet:s.id,key:key(row,column),value:{value:'Restored'}}]};
  const undone=applyUndo(book,entry);
  expect(undone.book.sheets[1]).toBe(book.sheets[1]);expect(undone.book.sheets[0].cells).not.toBe(s.cells);
  expect(getCell(s,row,column).value).not.toBe('Restored');
  const before=clone(book);
  expect(()=>applyUndo(book,{cells:[...entry.cells,{sheet:'missing',key:key(row,column),value:{value:'Bad'}}]})).toThrow(/no longer exists/);
  expect(book).toEqual(before);
});

it('roundtrips appended and removed array entries in both journal directions',()=>{
  const before=createDemo(),after=clone(before),s=after.sheets[0];
  const paths=[['sheets',0,'groups']] as (string|number)[][];
  const first=capturePatch(before,paths);
  s.groups.push({id:'new-group',kind:'range',axis:'row',members:[s.rows[0].id],collapsed:true,label:'New group'});
  const last=capturePatch(after,paths),undo=patchDifference(first,last),forward=patchDifference(last,first);
  expect(applyUndo(after,undo).book).toEqual(before);
  expect(applyUndo(before,forward).book).toEqual(after);
  const restored=applyUndo(after,undo);
  expect(applyUndo(restored.book,restored.inverse).book).toEqual(after);
  const removed=clone(after);removed.sheets[0].groups.pop();
  const removal=structuralUndo(after,removed),back=applyUndo(removed,removal);
  expect(back.book).toEqual(after);expect(applyUndo(back.book,back.inverse).book).toEqual(removed);
});

it('coalesces repeated cell edits without duplicating cells or changing per-action forward records',()=>{
  const book=createDemo(),s=book.sheets[0],row=s.rows[1].id,column=s.columns[0].id,address=key(row,column),before=clone(book);
  const earlier:History={cells:[{sheet:s.id,key:address,value:clone(s.cells[address])}]};
  setInput(book,s,row,column,'first');
  const firstForward:History={cells:[{sheet:s.id,key:address,value:clone(s.cells[address])}]};
  const later:History={cells:[{sheet:s.id,key:address,value:clone(s.cells[address])}]};
  setInput(book,s,row,column,'second');
  const secondForward:History={cells:[{sheet:s.id,key:address,value:clone(s.cells[address])}]},after=clone(book);
  const originals=clone([earlier,later,firstForward,secondForward]),group=coalesceUndo(book,earlier,later);
  expect('cells'in group&&group.cells).toHaveLength(1);
  const undone=applyUndo(book,group);
  expect(undone.book).toEqual(before);
  expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
  expect(applyUndo(applyUndo(before,firstForward).book,secondForward).book).toEqual(after);
  expect([earlier,later,firstForward,secondForward]).toEqual(originals);
});

it('coalesces mixed cell/metadata edits in either order without copying unrelated cells',()=>{
  for(const cellsFirst of [true,false]){
    const book=createDemo(),s=book.sheets[0],row=s.rows[1].id,column=s.columns[0].id,before=clone(book);
    const cell=():History=>({cells:[{sheet:s.id,key:key(row,column),value:clone(s.cells[key(row,column)])}]});
    const first=cellsFirst?cell():capturePatch(book,[['title']]);
    if(cellsFirst)setInput(book,s,row,column,'new value');else book.title='new title';
    const second=cellsFirst?capturePatch(book,[['title']]):cell();
    if(cellsFirst)book.title='new title';else setInput(book,s,row,column,'new value');
    const after=clone(book),group=coalesceUndo(book,first,second),undone=applyUndo(book,group);
    expect(undone.book).toEqual(before);
    expect(undone.book.sheets[1].cells).toBe(book.sheets[1].cells);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
  }
});

it('retains inverse patch ordering when a group creates and then edits a metadata container',()=>{
  const book=createDemo(),before=clone(book),first=capturePatch(book,[['sheets',0,'outlineView']]);
  book.sheets[0].outlineView={tree:true};
  const second=capturePatch(book,[['sheets',0,'outlineView','tree']]);
  book.sheets[0].outlineView.tree=false;
  const after=clone(book),group=coalesceUndo(book,first,second),undone=applyUndo(book,group);
  expect(undone.book).toEqual(before);
  expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
});

it('retains cell sheet identities when a later structural inverse restores sheet order',()=>{
  const book=createDemo(),before=clone(book),s=book.sheets[0],row=s.rows[1].id,column=s.columns[0].id,address=key(row,column);
  const earlier:History={cells:[{sheet:s.id,key:address,value:clone(s.cells[address])}]};
  setInput(book,s,row,column,'Edited before sheet reorder');
  const middle=clone(book);book.sheets.reverse();
  const later=structuralUndo(middle,book),after=clone(book),entry=coalesceUndo(book,earlier,later),undone=applyUndo(book,entry);
  expect(undone.book).toEqual(before);
  expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
});

it('coalesces structural header edits together with their model-managed metadata',()=>{
  const book=createDemo(),table=book.tables[0],before=clone(book);
  renameColumn(book,table,table.columns[0].id,'First name');
  const middle=clone(book),first=structuralUndo(before,book);
  renameColumn(book,table,table.columns[0].id,'Final name');
  const after=clone(book),second=structuralUndo(middle,book),group=coalesceUndo(book,first,second);
  const undone=applyUndo(book,group);
  expect(undone.book).toEqual(before);
  expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
});

it('coalesces imported full-book history with scoped history in either order',()=>{
  for(const fullFirst of [true,false]){
    const book=createDemo(),before=clone(book),first:History=fullFirst?{book:clone(book)}:capturePatch(book,[['title']]);
    book.title='first';
    const second:History=fullFirst?capturePatch(book,[['title']]):{book:clone(book)};
    book.title='second';
    const after=clone(book),group=coalesceUndo(book,first,second),undone=applyUndo(book,group);
    expect(undone.book).toEqual(before);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
  }
});
