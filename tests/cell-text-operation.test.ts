import {expect,it} from 'vitest';
import {blankSheet,clone,createDemo,getCell,renameColumn,setInput} from '../src/model';
import {excelDate} from '../src/dates';
import {masterLogging} from '../src/day-logging';
import {mealLogConfig,mealLogContext,writeMealLogText} from '../src/meal-log';
import {Engine,scalar} from '../src/formula';
import {applyCellTextOperation,type CellTextTarget} from '../src/cell-text-operation';
import {prepareCellTextCheckpoint,prepareMealLogTextCheckpoint} from '../src/cell-text-checkpoint';
import {applyUndo} from '../src/undo-history';
import type {TextHistoryPoint,TextHistoryTarget} from '../src/anchored-text-history';
import {attachCommittedTextHistory,enrollCommittedTextHistory,extendCommittedTextHistory,moveCommittedTextHistory,validateCommittedTextHistory,type CommittedUndoHistory} from '../src/committed-text-history';

const checkpoint=(value:string,literal=false):TextHistoryPoint=>({value,start:value.length,end:value.length,direction:'none',literal});

function fixture(){
  const book=createDemo(),sheet=blankSheet('Master',5,5);
  book.sheets.push(sheet);
  const table={id:'operation-master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1).map(row=>row.id),
    columns:['Date','Weight','isDay','Food','Exercise'].map((name,index)=>({id:'operation-'+index,name,column:sheet.columns[index].id}))};
  book.tables.push(table);
  table.columns.forEach(field=>setInput(book,sheet,table.header,field.column,field.name));
  for(let row=1;row<5;row++)setInput(book,sheet,sheet.rows[row].id,table.columns[2].column,'=[@Weight]<>""');
  for(const row of [1,3]){
    setInput(book,sheet,sheet.rows[row].id,table.columns[1].column,'x');
    setInput(book,sheet,sheet.rows[row].id,table.columns[0].column,`=DATE(2026,11,${row===1?20:21})`);
  }
  for(const row of [2,4]){
    setInput(book,sheet,sheet.rows[row].id,table.columns[0].column,`=A${row}`);
    setInput(book,sheet,sheet.rows[row].id,table.columns[3].column,'Synthetic food '+row);
  }
  sheet.dayLogging=masterLogging(book,sheet).config;sheet.mealLog=mealLogConfig(book,sheet);
  sheet.mealLog.fields.notes=table.columns[4].id;
  const target=(row:number,column:number):CellTextTarget=>({book:book.id,sheet:sheet.id,row:sheet.rows[row].id,column:sheet.columns[column].id});
  return{book,sheet,table,target};
}

it('plans header changes through native formula rewriting and refuses stale identities before writing',()=>{
  const book=createDemo(),table=book.tables[0],field=table.columns[0];
  table.columns[2].formulaDefault=`=[@[${field.name}]]`;
  const target:CellTextTarget={book:book.id,sheet:table.sheet,row:table.header,column:field.column};
  const original=clone(book),planned=prepareCellTextCheckpoint(book,{...target,editor:'formula'},checkpoint('Renamed operation header'));
  expect(book).toEqual(original);
  if(planned.kind!=='accepted'||!planned.inverse)throw Error('Expected native header checkpoint.');
  expect(applyUndo(planned.book,planned.inverse).book).toEqual(original);
  applyCellTextOperation(book,target,'Renamed operation header');
  expect(planned.book).toEqual(book);
  expect(table.columns[2].formulaDefault).toBe('=[@[Renamed operation header]]');
  const before=clone(book);
  for(const changed of [{book:'missing'},{sheet:'missing'},{row:'missing'},{column:'missing'},{reference:'missing'}]){
    expect(()=>applyCellTextOperation(book,{...target,...changed},'Must not write')).toThrow();
    expect(book).toEqual(before);
  }
  renameColumn(book,table,table.columns[1].id,'Occupied');
  const occupied=clone(book);
  expect(()=>applyCellTextOperation(book,target,'Occupied')).toThrow('Column names must be nonempty and unique in the table.');
  expect(book).toEqual(occupied);
});

it('keeps multiline mapped Exercise literal after a field rename instead of writing a generic trimmed grid value',()=>{
  const {book,sheet,table,target}=fixture(),cell=target(2,4);
  renameColumn(book,table,table.columns[4].id,'Training text');
  for(const literal of [false,true]){
    const text="\n'Run\n\nWalk\n";
    const original=clone(book),planned=prepareCellTextCheckpoint(book,{...cell,editor:'expanded'},checkpoint(text,literal));
    expect(book).toEqual(original);
    if(planned.kind!=='accepted')throw Error('Expected native multiline checkpoint.');
    applyCellTextOperation(book,cell,text,literal);
    expect(planned.book).toEqual(book);
    expect(getCell(sheet,cell.row,cell.column)).toMatchObject({value:text});
    expect(getCell(sheet,cell.row,cell.column).formula).toBeUndefined();
  }
});

it('reorders the whole Master day and refreshes inherited food dates while preserving row identities',()=>{
  const {book,sheet,table,target}=fixture(),cell=target(3,0),food=sheet.rows[4].id,rows=sheet.rows.map(row=>row.id);
  const date=excelDate(2026,11,19)!;
  const original=clone(book),planned=prepareCellTextCheckpoint(book,{...cell,editor:'formula'},checkpoint(String(date)));
  expect(book).toEqual(original);
  if(planned.kind!=='accepted'||!planned.inverse)throw Error('Expected native day checkpoint.');
  expect(applyUndo(planned.book,planned.inverse).book).toEqual(original);
  const result=applyCellTextOperation(book,cell,String(date));
  expect(planned.book).toEqual(book);
  expect(result.dayInput).toBe(true);
  expect(table.rows[0]).toBe(cell.row);
  expect(scalar(new Engine(book).cell(sheet.id,food,cell.column))).toBe(date);
  expect(new Set(sheet.rows.map(row=>row.id))).toEqual(new Set(rows));
});

it('retains the valid Master model when an intermediate date checkpoint is an invalid raw draft',()=>{
  const {book,target}=fixture(),cell=target(3,0),original=clone(book);
  const planned=prepareCellTextCheckpoint(book,{...cell,editor:'formula'},checkpoint('not-a-date'));
  expect(planned).toEqual({kind:'draft',reason:'Use a valid day date, or clear it to leave the group undated.'});
  expect(book).toEqual(original);
  const valid=prepareCellTextCheckpoint(book,{...cell,editor:'formula'},checkpoint(String(excelDate(2026,11,19)!)));
  if(valid.kind!=='accepted'||!valid.inverse)throw Error('Expected native day checkpoint after the refused draft.');
  expect(applyUndo(valid.book,valid.inverse).book).toEqual(original);
});

it('preserves fast-path nutrition invalidation in the model checkpoint and its native inverse',()=>{
  const {book,sheet,target}=fixture(),cell=target(2,3),original=clone(book);
  const planned=prepareCellTextCheckpoint(book,{...cell,editor:'formula'},checkpoint('Different synthetic food'));
  expect(book).toEqual(original);
  if(planned.kind!=='accepted'||!planned.inverse)throw Error('Expected native food checkpoint.');
  const result=planned.book.sheets.find(candidate=>candidate.id===sheet.id)!;
  expect(getCell(result,cell.row,cell.column)).toMatchObject({value:'Different synthetic food',foodDraft:true});
  expect(applyUndo(planned.book,planned.inverse).book).toEqual(original);
});

it('plans cleared Meal log Weight through the native unmeasured-day writer without removing its day',()=>{
  const {book,sheet,target}=fixture(),cell=target(1,1);
  setInput(book,sheet,cell.row,cell.column,'81.5');
  const original=clone(book),days=mealLogContext(book,sheet).blocks.map(block=>({header:block.header,rows:block.rows}));
  const planned=prepareMealLogTextCheckpoint(book,{...cell,day:cell.row,field:'dayWeight'},checkpoint(''));
  expect(book).toEqual(original);
  if(planned.kind!=='accepted'||!planned.inverse)throw Error('Expected native Meal log Weight checkpoint.');
  const changed=planned.book.sheets.find(candidate=>candidate.id===sheet.id)!;
  expect(getCell(changed,cell.row,cell.column).value).toBe('x');
  expect(mealLogContext(planned.book,changed).blocks.map(block=>({header:block.header,rows:block.rows}))).toEqual(days);
  expect(applyUndo(planned.book,planned.inverse).book).toEqual(original);
  expect(prepareMealLogTextCheckpoint(book,{...cell,day:cell.row,field:'dayWeight'},checkpoint('=""'))).toEqual({
    kind:'draft',reason:'Weight would change day grouping. Clear the field to leave this day unmeasured instead.'
  });
  expect(book).toEqual(original);
  writeMealLogText(book,sheet,cell.row,cell.column,'dayWeight','',new Engine(book));
  expect(planned.book).toEqual(book);
});

it('plans single-line Meal log Exercise literally and refuses changed day or field identities without writing',()=>{
  const {book,sheet,target}=fixture(),cell=target(1,4),saved={...cell,day:cell.row,field:'dayExercise' as const};
  const original=clone(book),planned=prepareMealLogTextCheckpoint(book,saved,checkpoint('=1+2'));
  expect(book).toEqual(original);
  if(planned.kind!=='accepted'||!planned.inverse)throw Error('Expected native Meal log Exercise checkpoint.');
  const changed=planned.book.sheets.find(candidate=>candidate.id===sheet.id)!;
  expect(getCell(changed,cell.row,cell.column)).toMatchObject({value:'=1+2'});
  expect(getCell(changed,cell.row,cell.column).formula).toBeUndefined();
  expect(applyUndo(planned.book,planned.inverse).book).toEqual(original);
  for(const stale of [{day:sheet.rows[3].id},{row:sheet.rows[2].id},{column:sheet.columns[3].id}]){
    expect(()=>prepareMealLogTextCheckpoint(book,{...saved,...stale},checkpoint('Must not write'))).toThrow();
    expect(book).toEqual(original);
  }
});

it('rejects saved Meal editor intent for a different day or field and clears intent when extending its live group',()=>{
  const {book,target}=fixture(),cell=target(1,4),saved:TextHistoryTarget={...cell,editor:'meal',meal:{day:cell.row,field:'dayExercise'}};
  const original=enrollCommittedTextHistory(book,{undo:[],redo:[]},{patch:[]},saved,[checkpoint(''),checkpoint('')]);
  const entry=original.undo.at(-1)!,text=entry.textHistory!;
  const history:CommittedUndoHistory={...original,textEditor:{target:clone(saved),stack:'undo',cursor:text.cursor,start:0,end:0,direction:'none'}};
  expect(()=>validateCommittedTextHistory(history)).not.toThrow();
  for(const meal of [{day:'another-day',field:'dayExercise' as const},{day:cell.row,field:'food' as const}]){
    expect(()=>validateCommittedTextHistory({...history,textEditor:{...history.textEditor!,target:{...saved,meal}}})).toThrow('saved active text editor');
  }
  const before=clone(history),next=extendCommittedTextHistory(book,history,entry,[checkpoint('')],{patch:[]});
  expect(next.textEditor).toBeUndefined();expect(history).toEqual(before);
});

it('dispatches saved Meal targets to the literal field writer and checks day and mapping before cached navigation',()=>{
  const {book,sheet,target}=fixture(),cell=target(1,4),saved:TextHistoryTarget={...cell,editor:'meal',meal:{day:cell.row,field:'dayExercise'}};
  const original=clone(book),planned=prepareCellTextCheckpoint(book,saved,checkpoint('=1+2'));
  if(planned.kind!=='accepted'||!planned.inverse)throw Error('Expected the literal Meal checkpoint.');
  const changed=planned.book.sheets.find(candidate=>candidate.id===sheet.id)!;
  expect(getCell(changed,cell.row,cell.column)).toMatchObject({value:'=1+2'});
  expect(getCell(changed,cell.row,cell.column).formula).toBeUndefined();
  const entry=attachCommittedTextHistory(planned.book,planned.inverse,saved,[checkpoint(''),checkpoint('=1+2')]);
  const cachedOnly=()=>{throw Error('A cached move must not replan the field.');};
  const undone=moveCommittedTextHistory(planned.book,{undo:[entry],redo:[]},'undo',cachedOnly)!;
  expect(undone.book).toEqual(original);
  expect(moveCommittedTextHistory(undone.book,undone.history,'redo',cachedOnly)!.book).toEqual(planned.book);
  const staleDay=clone(entry);staleDay.textHistory.target.meal!.day=sheet.rows[3].id;
  expect(()=>moveCommittedTextHistory(planned.book,{undo:[staleDay],redo:[]},'undo',cachedOnly)).toThrow('original day');
  const remapped=clone(planned.book),remappedSheet=remapped.sheets.find(candidate=>candidate.id===sheet.id)!;
  remappedSheet.mealLog!.fields.notes=remapped.tables.find(table=>table.sheet===sheet.id)!.columns[3].id;
  const preserved=clone(remapped);
  expect(()=>moveCommittedTextHistory(remapped,{undo:[entry],redo:[]},'undo',cachedOnly)).toThrow();
  expect(remapped).toEqual(preserved);expect(book).toEqual(original);
});
