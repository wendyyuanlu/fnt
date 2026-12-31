import 'fake-indexeddb/auto';
import {expect,it} from 'vitest';
import {addTableColumns,addTableRows,blankSheet,clone,createDemo,duplicateSheet,expandAdjacentTable,insertColumn,insertTableRows,key,uid,type Table,type Workbook} from '../src/model';
import {parseArchive,stringifyArchive} from '../src/archive';
import {Store,validateBook} from '../src/storage';
import {editTableAxis} from '../src/table-operations';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {stageSheetImport} from '../src/sheets-import';
import {workbookDifferences} from '../src/sync-diff';
import {compare} from '../prototypes/comparison/comparison-model';
import {mergeComparison} from '../src/comparison-merge';

function fixture(axis:'row'|'column'='row'){
  const sheet=blankSheet('Settings',12,9),table:Table={id:'settings-table',name:'Pantry',sheet:sheet.id,header:sheet.rows[0].id,
    rows:sheet.rows.slice(1,4).map(row=>row.id),columns:sheet.columns.slice(1,4).map((column,index)=>({id:'settings-field-'+index,column:column.id,name:'Field '+index}))};
  for(const field of table.columns)sheet.cells[key(table.header,field.column)]={value:field.name};
  const book:Workbook={schema:1,id:'settings-book',title:'Settings',revision:0,sheets:[sheet],tables:[table],names:[],pickerSources:{}};
  const members=axis==='row'?table.rows:table.columns.map(field=>field.column);
  sheet.groups=[
    {id:'summary',kind:'summary',axis,table:table.id,members:[...members],collapsed:false,label:'Summary'},
    {id:'nested',kind:'summary',axis,table:table.id,members:members.slice(1),collapsed:false,label:'Nested'},
    {id:'plain',kind:'range',axis,table:table.id,members:[...members],collapsed:false,label:'Plain'}
  ];
  return{book,sheet,table};
}

for(const axis of ['row','column'] as const){
  it.each([[false,false],[false,true],[true,false],[true,true]])(`applies independent summary/plain preferences to interior ${axis} insertions`,(summary,plain)=>{
    const {book,sheet,table}=fixture(axis);table.autoAddSummary=summary;table.autoAddPlain=plain;
    const added=axis==='row'?insertTableRows(book,sheet,3,1,table)[0].id:insertColumn(book,sheet,3,table).id;
    for(const group of sheet.groups)expect(group.members.includes(added)).toBe(group.kind==='summary'?summary:plain);
    expect(table.id).toBe('settings-table');expect(()=>validateBook(book)).not.toThrow();
  });
  it(`retains legacy interior inheritance but not new ${axis} end joins when preferences are absent`,()=>{
    const {book,sheet,table}=fixture(axis);
    const added=axis==='row'?insertTableRows(book,sheet,3,1,table)[0].id:insertColumn(book,sheet,3,table).id;
    expect(sheet.groups.every(group=>group.members.includes(added))).toBe(true);
    const edge=axis==='row'?insertTableRows(book,sheet,5,1,table)[0].id:insertColumn(book,sheet,5,table).id;
    expect(sheet.groups.every(group=>!group.members.includes(edge))).toBe(true);
    expect(Object.hasOwn(table,'autoAddSummary')).toBe(false);expect(Object.hasOwn(table,'autoAddPlain')).toBe(false);
  });
  it(`joins consecutive existing ${axis}s only to explicitly enabled, adjacent groups`,()=>{
    const {book,sheet,table}=fixture(axis);table.autoAddSummary=true;table.autoAddPlain=false;
    const items=axis==='row'?sheet.rows:sheet.columns,ids=[items[5].id,items[4].id];
    if(axis==='row')addTableRows(book,sheet,table,ids);else addTableColumns(book,sheet,table,ids);
    for(const group of sheet.groups)expect(ids.every(id=>group.members.includes(id))).toBe(group.kind==='summary');
    const distant=items[7].id;
    if(axis==='row')addTableRows(book,sheet,table,[distant]);else addTableColumns(book,sheet,table,[distant]);
    expect(sheet.groups.every(group=>!group.members.includes(distant))).toBe(true);
  });
  it(`keeps enabled table-only ${axis} insertions and nested membership atomic through Undo/Redo`,()=>{
    const {book,sheet,table}=fixture(axis);table.autoAddSummary=true;table.autoAddPlain=false;
    const before=clone(book),ids=editTableAxis(book,table.id,axis,{kind:'insert',boundary:4,count:2}),after=clone(book);
    for(const group of book.sheets[0].groups)expect(ids.every(id=>group.members.includes(id))).toBe(group.kind==='summary');
    const undone=applyUndo(book,structuralUndo(before,book));
    expect(undone.book).toEqual(before);expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
    expect(sheet.groups).toEqual(before.sheets[0].groups);
  });
}

it.each([undefined,false,true])('extends the blank row below a table without migrating an unset preference (%s)',enabled=>{
  const {book,sheet,table}=fixture();if(enabled!==undefined){table.autoAddSummary=enabled;table.autoAddPlain=enabled;}
  const row=sheet.rows[4].id;
  expect(expandAdjacentTable(book,sheet,row,table.columns[0].column)).toBe(table);
  expect(sheet.groups.every(group=>group.members.includes(row))).toBe(enabled===true);
});

it('preserves explicit false/true through native archives, local save and backup without changing table identity',async()=>{
  const {book,table}=fixture();table.autoAddSummary=false;table.autoAddPlain=true;
  const parsed=parseArchive(stringifyArchive(book));validateBook(parsed);
  expect(parsed.tables[0]).toMatchObject({id:table.id,autoAddSummary:false,autoAddPlain:true});
  const store=await Store.open(uid());
  try{
    const saved=await store.save(parsed,0,'Table settings'),backup=await store.backup(saved);
    expect((await store.load())!.book.tables[0]).toEqual(parsed.tables[0]);
    expect(backup.state.book.tables[0]).toEqual(parsed.tables[0]);
  }finally{store.close();}
});

it('retains the two preferences in sheet copies/imports and exposes each remote setting difference',()=>{
  const {book,sheet,table}=fixture();table.autoAddSummary=false;table.autoAddPlain=true;
  const copy=duplicateSheet(book,sheet),copied=book.tables.find(table=>table.sheet===copy.id)!;
  expect(copied.id).not.toBe(table.id);expect(copied).toMatchObject({autoAddSummary:false,autoAddPlain:true});
  const imported=stageSheetImport(createDemo(),book,{operation:'a'.repeat(64),sheets:[{sheet:sheet.id}],bindings:{tables:{}}}).book;
  expect(imported.tables.find(table=>table.name==='Pantry')).toMatchObject({autoAddSummary:false,autoAddPlain:true});
  const remote=clone(book);remote.tables[0].autoAddSummary=true;remote.tables[0].autoAddPlain=false;
  const differences=[...workbookDifferences(book,remote)].filter(difference=>!!difference);
  expect(differences.map(difference=>difference.location)).toEqual(expect.arrayContaining(['Tables / Pantry / autoAddSummary','Tables / Pantry / autoAddPlain']));
});

it.each(['autoAddSummary','autoAddPlain'])('rejects a malformed %s while accepting old tables with no preference',property=>{
  const {book,table}=fixture();expect(()=>validateBook(book)).not.toThrow();
  expect(()=>validateBook({...book,tables:[{...table,[property]:'yes'}]})).toThrow('Invalid table auto-add preference.');
});

it('reviews and selectively applies native remote preferences, preserving explicit false and restoration to unset',async()=>{
  const {book}=fixture(),remote=clone(book);remote.tables[0].autoAddSummary=false;remote.tables[0].autoAddPlain=true;
  const differences=await compare(book,remote);
  expect(differences.map(difference=>difference.target)).toEqual(expect.arrayContaining([
    {kind:'table',id:'settings-table',property:'autoAddSummary'},{kind:'table',id:'settings-table',property:'autoAddPlain'}
  ]));
  const summary=differences.find(difference=>difference.target?.kind==='table'&&difference.target.property==='autoAddSummary')!;
  const selected=await mergeComparison(book,remote,[{id:summary.id,side:'right'}]);
  expect(selected.tables[0].autoAddSummary).toBe(false);expect(Object.hasOwn(selected.tables[0],'autoAddPlain')).toBe(false);
  const merged=await mergeComparison(book,remote,differences.map(difference=>({id:difference.id,side:'right'})));
  expect(merged.tables[0]).toMatchObject({autoAddSummary:false,autoAddPlain:true});
  const reversals=await compare(merged,book),restored=await mergeComparison(merged,book,reversals.map(difference=>({id:difference.id,side:'right'})));
  expect(Object.hasOwn(restored.tables[0],'autoAddSummary')).toBe(false);expect(Object.hasOwn(restored.tables[0],'autoAddPlain')).toBe(false);
  expect(Object.hasOwn(book.tables[0],'autoAddSummary')).toBe(false);expect(Object.hasOwn(book.tables[0],'autoAddPlain')).toBe(false);
});
