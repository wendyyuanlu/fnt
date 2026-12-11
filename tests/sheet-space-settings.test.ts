import {expect,it} from 'vitest';
import {blankSheet,clone,key,type Table,type Workbook} from '../src/model';
import {ensureTableSheetSpace,sheetGridExtent,sheetTableTail,validateSheetSpace} from '../src/sheet-space';
import {validateBook} from '../src/storage';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {mergeForSync} from '../src/storage';

function fixture(){
  const sheet=blankSheet('Invented sheet',20,16),book:Workbook={schema:1,id:'grid-space-book',title:'Invented grid space',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  const table=(id:string,row:number,column:number):Table=>({id,name:id,sheet:sheet.id,header:sheet.rows[row].id,rows:[sheet.rows[row+1].id],columns:[{id:id+'-field',name:'Value',column:sheet.columns[column].id}]});
  book.tables=[table('First',0,0),table('Second',4,7),table('Third',9,3)];
  return{book,sheet};
}
it('pads the combined three-table and used-content extent without deleting gaps, cells, identities or layout',()=>{
  const {book,sheet}=fixture();
  sheet.cells[key(sheet.rows[12].id,sheet.columns[10].id)]={note:'Invented note',format:{wrap:true}};
  sheet.gridSpace={rows:2,columns:3};const before=clone(book);
  expect(sheetGridExtent(book,sheet)).toEqual({rows:15,columns:14,usedRows:13,usedColumns:11});
  expect(ensureTableSheetSpace(book)).toBe(false);expect(book).toEqual(before);
  sheet.gridSpace={rows:0,columns:0};
  expect(sheetGridExtent(book,sheet)).toMatchObject({rows:13,columns:11});
  expect(sheet.rows).toEqual(before.sheets[0].rows);expect(sheet.columns).toEqual(before.sheets[0].columns);
  expect(sheet.cells).toEqual(before.sheets[0].cells);expect(book.tables).toEqual(before.tables);
  delete sheet.gridSpace;expect(sheetGridExtent(book,sheet)).toMatchObject({rows:20,columns:16});
});
it('grows actual blank capacity when needed, keeps settings/table bounds and supports exact Undo',()=>{
  const {book,sheet}=fixture(),before=clone(book);sheet.gridSpace={rows:12,columns:10};
  expect(ensureTableSheetSpace(book)).toBe(true);
  expect(sheet.rows).toHaveLength(23);expect(sheet.columns).toHaveLength(18);
  expect(book.tables).toEqual(before.tables);expect(sheet.cells).toEqual(before.sheets[0].cells);
  expect(sheet.rows.slice(0,20)).toEqual(before.sheets[0].rows);
  expect(sheet.columns.slice(0,16)).toEqual(before.sheets[0].columns);
  validateBook(book);const after=clone(book);expect(ensureTableSheetSpace(book)).toBe(false);
  expect(applyUndo(book,structuralUndo(before,book)).book).toEqual(before);
  expect(book).toEqual(after);
});
it('keeps structured blank ranges and pinned fields visible and uses configured calendar tail only',()=>{
  const {book,sheet}=fixture();
  sheet.groups=[{id:'blank-group',axis:'row',members:[sheet.rows[14].id],collapsed:false,kind:'range',label:'Keep'}];
  sheet.validations=[{id:'blank-validation',sheet:sheet.id,rows:[sheet.rows[15].id],columns:[sheet.columns[12].id],source:'Invented',values:['Invented']}];
  sheet.columns[13].pinned=true;sheet.gridSpace={rows:2,columns:0};
  expect(sheetGridExtent(book,sheet)).toEqual({rows:18,columns:14,usedRows:16,usedColumns:14});
  expect(sheetTableTail(book,sheet,20)).toEqual([16,17]);
  const free=blankSheet('Invented notes',2,2);book.sheets.push(free);free.gridSpace={rows:0,columns:0};
  expect(sheetGridExtent(book,free)).toMatchObject({rows:1,columns:1});
  free.cells[key(free.rows[1].id,free.columns[1].id)]={value:0};
  expect(sheetGridExtent(book,free)).toMatchObject({rows:2,columns:2});
});
it('rejects invalid counts and capacity overflow without changing existing contents',()=>{
  const {book,sheet}=fixture();
  for(const value of [null,[],{rows:-1},{columns:1.5},{rows:Infinity},{columns:513},{rows:'2'},{other:2}]){
    expect(()=>validateSheetSpace(value)).toThrow();
    const invalid=clone(book);Object.assign(invalid.sheets[0],{gridSpace:value});expect(()=>validateBook(invalid)).toThrow();
  }
  sheet.gridSpace={rows:100_000};const before=clone(book);
  expect(()=>ensureTableSheetSpace(book)).toThrow(/worksheet limit/);expect(book).toEqual(before);
});
it('merges per-axis settings with independent concurrent content edits',async()=>{
  const {book,sheet}=fixture();sheet.gridSpace={rows:2,columns:2};
  const local=clone(book),remote=clone(book);local.sheets[0].gridSpace!.rows=5;remote.sheets[0].gridSpace!.columns=4;
  remote.sheets[0].cells[key(sheet.rows[1].id,sheet.columns[0].id)]={value:'Invented concurrent edit'};
  const result=await mergeForSync(book,local,remote);
  expect(result.conflicts).toEqual([]);
  for(const merged of [result.local,result.remote]){
    expect(merged.sheets[0].gridSpace).toEqual({rows:5,columns:4});
    expect(merged.sheets[0].cells).toEqual(remote.sheets[0].cells);
    expect(merged.tables).toEqual(book.tables);validateBook(merged);
  }
});
