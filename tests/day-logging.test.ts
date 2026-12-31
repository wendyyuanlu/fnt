import 'fake-indexeddb/auto';
import {expect,it,vi} from 'vitest';
import {Engine,scalar} from '../src/formula';
import {addRow,blankSheet,clone,getCell,insertTableRows,key,moveColumns,moveRows,renameColumn,setInput,type Workbook} from '../src/model';
import {addMasterFood,addMasterFoods,anchorMasterDates,createMasterDay,editMasterDayInput,editMasterDayInputs,inheritPastedMasterFoodDates,localToday,masterDayBlocks,masterLogging,nextLoggingDate,refreshMasterFoodDates,reviewMasterFoods,validateDayLogging} from '../src/day-logging';
import {defaultHeaderFormula} from '../src/meal-block';
import {excelDate} from '../src/dates';
import {writeGridBinding,writeGridCell} from '../src/reference-grid';
import {hypotheticalProjection} from '../src/grouping';
import {Store,encode64,syncGitHub,validateBook,validateBookMetadata} from '../src/storage';
import {createMasterDayWithFoods,editNewDayFoods} from '../src/new-day-foods';
import {mealLogConfig} from '../src/meal-log';
import {syncCodec} from '../src/sync-codec';
import {renameTable} from '../src/table-management';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {metadataKey} from '../src/mutation-keys';

function fixture(){
  const sheet=blankSheet('Master',5,3),book:Workbook={schema:1,id:'book',title:'Synthetic days',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  const table={id:'master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1).map(row=>row.id),columns:['Date','isDay','Food'].map((name,i)=>({id:'field-'+i,name,column:sheet.columns[i].id}))};
  book.tables.push(table);table.columns.forEach(field=>sheet.cells[key(table.header,field.column)]={value:field.name});
  const input=(r:number,c:number,text:string)=>setInput(book,sheet,sheet.rows[r].id,sheet.columns[c].id,text);
  input(1,1,'TRUE');input(3,1,'TRUE');input(1,0,'=DATE(2026,11,20)');input(2,0,'=A2');
  input(3,0,'=INDEX(Master[Date],ROW()-ROW(Master[#Headers])-1)+1');input(4,0,'=A4');
  input(2,2,'Invented food A');input(4,2,'Invented food B');
  sheet.pagination={mode:'calendar',days:90,table:table.id,column:table.columns[0].id,marker:table.columns[1].id};
  return{book,sheet,table,input};
}
it('shares the destination read Engine before insertion and rejects unrelated workbook indexes',()=>{
  const {book,sheet}=loggingFixture(),engine=new Engine(book),date=masterDayBlocks(book,sheet,engine)[0].date!;
  const before=clone(book);
  reviewMasterFoods(book,sheet,date,1,engine);
  expect(createMasterDay(book,sheet,false,false,{date,advance:false,engine})).toEqual({row:sheet.rows[1].id,created:false});
  expect(book).toEqual(before);
  const unrelated=new Engine(clone(book));
  expect(()=>reviewMasterFoods(book,sheet,date,1,unrelated)).toThrow('different workbook');
  expect(()=>createMasterDay(book,sheet,false,false,{date,engine:unrelated})).toThrow('different workbook');
});
it('preserves new-day formulas and identities with a shared pre-insertion read Engine',()=>{
  const {book,sheet}=loggingFixture(),expected=clone(book),date=excelDate(2026,11,22)!;
  const options={date,advance:false,identities:{header:'shared-header',detail:'shared-detail',group:'shared-group'}};
  const engine=new Engine(book);
  reviewMasterFoods(book,sheet,date,1,engine);
  const actual=createMasterDay(book,sheet,false,false,{...options,engine});
  expect(actual).toEqual(createMasterDay(expected,expected.sheets[0],false,false,options));
  expect(book).toEqual(expected);
  expect(masterDayBlocks(book,sheet,new Engine(book)).find(block=>block.header===actual.row)?.date).toBe(date);
});
it('anchors header dates before a whole-block move, retaining original calculations, food formulas and identities',()=>{
  const {book,sheet,table}=fixture(),before=clone(book),engine=new Engine(book),dates=table.rows.map(row=>scalar(engine.cell(sheet.id,row,table.columns[0].column)));
  expect(anchorMasterDates(book,sheet,engine)).toBe(2);
  for(const i of [1,3]){
    const address=key(before.sheets[0].rows[i].id,table.columns[0].column);
    expect(sheet.cells[address].calculation).toEqual(before.sheets[0].cells[address].formula);expect(sheet.cells[address].formula).toBeUndefined();
  }
  for(const i of [2,4])expect(getCell(sheet,before.sheets[0].rows[i].id,table.columns[0].column)).toEqual(getCell(before.sheets[0],before.sheets[0].rows[i].id,table.columns[0].column));
  moveRows(book,sheet,before.sheets[0].rows.slice(3,5).map(row=>row.id),1);
  const after=new Engine(book);expect(before.tables[0].rows.map(row=>scalar(after.cell(sheet.id,row,table.columns[0].column)))).toEqual(dates);
  expect(new Set(sheet.rows.map(row=>row.id))).toEqual(new Set(before.sheets[0].rows.map(row=>row.id)));expect(anchorMasterDates(book,sheet,after)).toBe(0);
});
it('uses configured identities after field renames and does not partially anchor invalid dates',()=>{
  const {book,sheet,table,input}=fixture();table.name='Renamed days';table.columns[0].name='When';table.columns[1].name='Header';
  input(3,0,'=1/0');const before=clone(book);expect(()=>anchorMasterDates(book,sheet)).toThrow('no valid calculated date');expect(book).toEqual(before);
  input(3,0,'=DATE(2026,11,21)');expect(anchorMasterDates(book,sheet)).toBe(2);
});
function loggingFixture(){
  const sheet=blankSheet('Master',9,6),book:Workbook={schema:1,id:'book',title:'Invented logging',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  const table={id:'master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,7).map(row=>row.id),columns:['Date','isDay','Weight','Food','Calories','Notes'].map((name,i)=>({id:'field-'+i,name,column:sheet.columns[i].id,formulaDefault:i===4?'=IF([@Food]="",0,5)':undefined}))};
  book.tables.push(table);table.columns.forEach(field=>setInput(book,sheet,table.header,field.column,field.name));
  const input=(r:number,c:number,value:string)=>setInput(book,sheet,sheet.rows[r].id,sheet.columns[c].id,value);
  for(let r=1;r<=6;r++)input(r,1,'=[@Weight]<>""');
  input(1,2,'x');input(4,2,'(Tues)');
  input(1,0,'=DATE(2026,11,20)');input(2,0,'=A2');input(3,0,'=A3');input(4,0,'=A4+1');input(5,0,'=A5');input(6,0,'=A6');
  for(const r of [1,4]){input(r,4,defaultHeaderFormula(book,table,table.columns[4].id));sheet.groups.push({id:'group-'+r,axis:'row',kind:'summary',members:sheet.rows.slice(r,r+3).map(row=>row.id),collapsed:false,label:'Invented day'});}
  for(const [r,value]of [[2,10],[3,20],[5,30],[6,40]]){input(r,4,String(value));input(r,3,'Invented item '+r);}
  input(2,5,'Preserve this invented note');
  sheet.dayLogging={...masterLogging(book,sheet).config,nextDate:excelDate(2026,11,22)!};
  const value=(row:string,c:number)=>scalar(new Engine(book).cell(sheet.id,row,table.columns[c].column));
  return{book,sheet,table,input,value};
}
it('uses Weight4 for new days without replacing existing day weights',()=>{
  const {book,sheet,table,value}=loggingFixture(),oldWeight=value(table.rows[0],2);
  const result=createMasterDay(book,sheet);
  expect(value(result.row,2)).toBe(4);
  expect(value(table.rows[0],2)).toBe(oldWeight);
  validateBook(book);
});
it('retains and consumes a configured Weight through reload, column rename and move',()=>{
  const {book,sheet,table}=loggingFixture(),weight=table.columns[2];
  sheet.dayLogging!.weight=53.25;
  renameColumn(book,table,weight.id,'Body mass');
  moveColumns(book,sheet,[weight.column],sheet.columns.length);
  const reopened=JSON.parse(JSON.stringify(book)) as Workbook;
  validateBook(reopened);
  const page=reopened.sheets[0],result=createMasterDay(reopened,page);
  expect(scalar(new Engine(reopened).cell(page.id,result.row,weight.column))).toBe(53.25);
  expect(page.dayLogging!.weight).toBe(53.25);
});
it.each([NaN,Infinity])('rejects a nonfinite new-day Weight %s without changing the workbook',weight=>{
  const {book,sheet}=loggingFixture();sheet.dayLogging!.weight=weight;
  const before=clone(book);
  expect(()=>createMasterDay(book,sheet)).toThrow('Enter a finite Weight');
  expect(book).toEqual(before);
});
it('detects preset-only cell edits as metadata while excluding physical grid cells',()=>{
  const {book,sheet,table}=loggingFixture(),editor=editNewDayFoods(book,sheet),row=editor.add();
  setInput(editor.book,editor.sheet,row,table.columns[4].column,'7.123456');
  sheet.dayLogging!.foods=editor.capture();
  const initial=metadataKey(book);
  setInput(book,sheet,table.rows[1],table.columns[4].column,'123.456');
  expect(metadataKey(book)).toBe(initial);
  const before=clone(book);
  sheet.dayLogging!.foods[0].cells.calories!.value=8.987654;
  expect(metadataKey(book)).not.toBe(initial);
  const after=clone(book),undone=applyUndo(book,structuralUndo(before,book,true));
  expect(undone.book).toEqual(before);
  expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
});
it('edits New day foods off-book and inserts only checked entries with translated formulas, dates and groups',()=>{
  const {book,sheet,table,value}=loggingFixture(),before=clone(book),editor=editNewDayFoods(book,sheet);
  const first=editor.add(),second=editor.add(),third=editor.add();
  for(const [row,food]of [[first,'Oats'],[second,'Skipped'],[third,'Milk']]){
    setInput(editor.book,editor.sheet,row,table.columns[3].column,food);
    setInput(editor.book,editor.sheet,row,table.columns[4].column,`=LEN(D${editor.sheet.rows.findIndex(item=>item.id===row)+1})`);
  }
  editor.entries[1].checked=false;
  expect(book).toEqual(before);
  sheet.mealLog=mealLogConfig(book,sheet);sheet.dayLogging!.foods=editor.capture();
  renameColumn(book,table,table.columns[3].id,'Renamed dish');
  const foodColumn=table.columns[3].column,caloriesColumn=table.columns[4].column;
  moveColumns(book,sheet,[foodColumn],sheet.columns.length);
  const templates=clone(sheet.dayLogging!.foods),result=createMasterDayWithFoods(book,sheet),rows=masterDayBlocks(book,sheet).find(block=>block.header===result.row)!.rows.slice(1);
  expect(rows).toHaveLength(2);expect(rows.map(row=>scalar(new Engine(book).cell(sheet.id,row,foodColumn)))).toEqual(['Oats','Milk']);
  expect(rows.map(row=>scalar(new Engine(book).cell(sheet.id,row,caloriesColumn)))).toEqual([4,4]);
  expect(rows.map(row=>value(row,0))).toEqual([value(result.row,0),value(result.row,0)]);
  expect(sheet.groups.some(group=>group.members[0]===result.row&&rows.every(row=>group.members.includes(row)))).toBe(true);
  expect(sheet.dayLogging!.foods).toEqual(templates);validateBook(book);
  sheet.dayLogging!.nextDate=before.sheets[0].dayLogging!.nextDate;
  const count=table.rows.length;
  expect(createMasterDayWithFoods(book,sheet)).toEqual({row:result.row,created:false});expect(table.rows).toHaveLength(count);
});
it('retains the original blank-first-food behavior with no checked presets',()=>{
  const {book,sheet,table,value}=loggingFixture(),editor=editNewDayFoods(book,sheet),row=editor.add();
  setInput(editor.book,editor.sheet,row,table.columns[3].column,'Disabled');
  editor.entries[0].checked=false;sheet.dayLogging!.foods=editor.capture();
  const result=createMasterDayWithFoods(book,sheet),rows=masterDayBlocks(book,sheet).find(block=>block.header===result.row)!.rows.slice(1);
  expect(rows).toHaveLength(1);expect(value(rows[0],3)).toBe(null);
});
it('validates saved food cells on full and metadata-only writes and rejects repeated template identities',()=>{
  const {book,sheet}=loggingFixture(),editor=editNewDayFoods(book,sheet);editor.add();
  sheet.dayLogging!.foods=editor.capture();validateBook(book);
  sheet.dayLogging!.foods[0].cells.calories={value:Infinity};
  expect(()=>validateBook(book)).toThrow('Invalid numeric cell value');
  expect(()=>validateBookMetadata(book)).toThrow('Invalid numeric cell value');
  sheet.dayLogging!.foods[0].cells.calories={value:2};
  sheet.dayLogging!.foods.push(clone(sheet.dayLogging!.foods[0]));
  expect(()=>validateBook(book)).toThrow('distinct entries');
});
it('refuses a removed checked source before changing real day data, but permits an unchecked removed source',()=>{
  const {book,sheet}=loggingFixture();
  sheet.dayLogging!.foods=[{id:'saved-food',checked:true,cells:{food:{binding:{table:'removed',row:'missing',column:'missing'}}}}];
  const before=clone(book);
  expect(()=>createMasterDayWithFoods(book,sheet)).toThrow('saved New day food source was removed');expect(book).toEqual(before);
  sheet.dayLogging!.foods[0].checked=false;
  expect(createMasterDayWithFoods(book,sheet).created).toBe(true);
});
it('round-trips saved template cells and checked states through real Store persistence before creating a day',async()=>{
  const {book,sheet,table}=loggingFixture(),name='new-day-foods-'+sheet.id,store=await Store.open(name),editor=editNewDayFoods(book,sheet);
  try{
    const row=editor.add();setInput(editor.book,editor.sheet,row,table.columns[3].column,'Saved food');
    sheet.dayLogging!.foods=editor.capture();sheet.mealLog=mealLogConfig(book,sheet);
    await store.save(book,0,'Save New day foods');
    const restored=(await store.load())!.book,page=restored.sheets.find(page=>page.id===sheet.id)!;
    expect(page.dayLogging!.foods).toEqual(sheet.dayLogging!.foods);
    const result=createMasterDayWithFoods(restored,page),detail=masterDayBlocks(restored,page).find(block=>block.header===result.row)!.rows[1];
    expect(scalar(new Engine(restored).cell(page.id,detail,table.columns[3].column))).toBe('Saved food');
  }finally{store.close();}
});
it('pulls the default four-day Exercise value from the added date, independently of today and the cursor',()=>{
  const {book,sheet,table,input,value}=loggingFixture();
  renameColumn(book,table,table.columns[5].id,'Exercise');
  input(1,5,'="Run 30 min"');input(4,5,'Wrong day');
  const before=clone(book),date=excelDate(2026,11,24)!;
  const result=createMasterDay(book,sheet,false,false,{date,advance:false});
  expect(value(result.row,5)).toBe('Run 30 min');
  expect(getCell(sheet,result.row,table.columns[5].column).formula).toBeUndefined();
  expect(sheet.dayLogging!.nextDate).toBe(before.sheets[0].dayLogging!.nextDate);
  input(1,5,'Changed later');expect(value(result.row,5)).toBe('Run 30 min');
});
it('uses an edited offset and mapped renamed Exercise field across a calendar year boundary',()=>{
  const {book,sheet,table,input,value}=loggingFixture();
  renameColumn(book,table,table.columns[5].id,'Activity');
  sheet.mealLog={table:table.id,fields:{notes:table.columns[5].id}};
  input(1,0,String(excelDate(2026,12,31)));input(4,0,String(excelDate(2027,1,1)));input(1,5,'Bike');
  sheet.dayLogging={...sheet.dayLogging!,exerciseDaysAgo:2,nextDate:excelDate(2027,1,2)!};
  expect(value(createMasterDay(book,sheet).row,5)).toBe('Bike');
  expect(sheet.dayLogging.nextDate).toBe(excelDate(2027,1,3));
});
it('copies the evaluated fraction-formatted Exercise scalar, not its raw text',()=>{
  const {book,sheet,table,value}=loggingFixture();renameColumn(book,table,table.columns[5].id,'Exercise');
  sheet.cells[key(sheet.rows[1].id,table.columns[5].column)]={value:'1/2',format:{number:'fraction'}};
  expect(value(sheet.rows[1].id,5)).toBe(0.5);
  const result=createMasterDay(book,sheet,false,false,{date:excelDate(2026,11,24)!,advance:false});
  expect(getCell(sheet,result.row,table.columns[5].column).value).toBe(0.5);
});
it('rejects an invalid fraction-formatted Exercise source before changing any new-day data',()=>{
  const {book,sheet,table}=loggingFixture();renameColumn(book,table,table.columns[5].id,'Exercise');
  sheet.cells[key(sheet.rows[1].id,table.columns[5].column)]={value:'1/0',format:{number:'fraction'}};
  const before=clone(book);
  expect(()=>createMasterDay(book,sheet,false,false,{date:excelDate(2026,11,24)!})).toThrow('Exercise source has an error');
  expect(book).toEqual(before);
});
it('copies an evaluated Exercise spill without replacing the source formula',()=>{
  const {book,sheet,table,input,value}=loggingFixture();renameColumn(book,table,table.columns[5].id,'Exercise');
  input(3,5,'=VSTACK("Anchor","Spilled exercise")');
  expect(value(sheet.rows[4].id,5)).toBe('Spilled exercise');
  const original=clone(getCell(sheet,sheet.rows[3].id,table.columns[5].column));
  const result=createMasterDay(book,sheet,false,false,{date:excelDate(2026,11,25)!,advance:false});
  expect(getCell(sheet,result.row,table.columns[5].column).value).toBe('Spilled exercise');
  expect(getCell(sheet,sheet.rows[3].id,table.columns[5].column)).toEqual(original);
});
it.each(['unchecked','missing day','empty source','zero','hypothetical'] as const)('does not invent fallback Exercise for %s',mode=>{
  const {book,sheet,table,input,value}=loggingFixture();
  renameColumn(book,table,table.columns[5].id,'Exercise');input(1,5,'Run');input(4,5,'Wrong day');
  if(mode==='unchecked')sheet.dayLogging!.pullExercise=false;
  if(mode==='empty source')input(1,5,'');
  if(mode==='zero')input(1,5,'0');
  sheet.dayLogging!.nextDate=excelDate(2026,11,mode==='missing day'?23:24)!;
  const result=createMasterDay(book,sheet,mode==='hypothetical');
  expect(value(result.row,5)).toBe(mode==='zero'?0:null);
  if(mode==='hypothetical')expect(value(result.row,0)).toBe(null);
  validateBook(book);
});
it.each(['source fault','removed mapping','duplicate source'] as const)('rejects %s before changing any new-day data',mode=>{
  const {book,sheet,table,input}=loggingFixture();
  renameColumn(book,table,table.columns[5].id,'Exercise');
  sheet.dayLogging!.nextDate=excelDate(2026,11,24)!;
  if(mode==='source fault')input(1,5,'=1/0');
  if(mode==='removed mapping')sheet.mealLog={table:table.id,fields:{notes:'removed-exercise'}};
  if(mode==='duplicate source')input(4,0,String(excelDate(2026,11,20)));
  const before=clone(book);
  expect(()=>createMasterDay(book,sheet)).toThrow(mode==='source fault'?'Exercise source has an error':mode==='removed mapping'?'mapped Master Exercise':'duplicate day');
  expect(book).toEqual(before);
});
it.each(['global','table','real candidate'] as const)('excludes a %s hypothetical source from exact-day Exercise lookup',mode=>{
  const {book,sheet,table,input,value}=loggingFixture();
  renameColumn(book,table,table.columns[5].id,'Exercise');input(1,5,'Hypothetical exercise');input(4,5,'Real exercise');
  const source=sheet.rows[1];
  if(mode==='table')source.hypotheticalTables={[table.id]:true};else source.hypothetical=true;
  if(mode==='real candidate')input(4,0,String(excelDate(2026,11,20)));
  sheet.dayLogging!.nextDate=excelDate(2026,11,24)!;
  expect(value(createMasterDay(book,sheet).row,5)).toBe(mode==='real candidate'?'Real exercise':null);
});
it('bypasses a missing Exercise mapping when unchecked and resolves an enabled lookup from the forward-floor date',()=>{
  const disabled=loggingFixture();disabled.sheet.mealLog={table:disabled.table.id,fields:{notes:'removed-exercise'}};
  disabled.sheet.dayLogging!.pullExercise=false;expect(()=>createMasterDay(disabled.book,disabled.sheet)).not.toThrow();
  vi.useFakeTimers();
  try{
    vi.setSystemTime(new Date(2026,10,25));
    const {book,sheet,table,input,value}=loggingFixture();renameColumn(book,table,table.columns[5].id,'Exercise');
    input(4,5,'Floor exercise');sheet.dayLogging!.todayFloor=true;
    const result=createMasterDay(book,sheet);
    expect(value(result.row,0)).toBe(excelDate(2026,11,25));expect(value(result.row,5)).toBe('Floor exercise');
  }finally{vi.useRealTimers();}
});
it.each([0,-1,1.5,NaN,Infinity,2958466])('rejects invalid Exercise day offset %s without changing the workbook',exerciseDaysAgo=>{
  const {book,sheet}=loggingFixture();sheet.dayLogging!.exerciseDaysAgo=exerciseDaysAgo;
  const before=clone(book);expect(()=>createMasterDay(book,sheet)).toThrow('Exercise days ago');expect(book).toEqual(before);
});
it('round-trips Exercise preferences and an independent copied value through Store and the existing private sync payload',async()=>{
  const {book,sheet,table,input}=loggingFixture();
  renameColumn(book,table,table.columns[5].id,'Exercise');input(1,5,'="Bike"');
  const base=clone(book),store=await Store.open();
  const config={owner:'invented',repo:'private',branch:'main',path:'fnt-data.json'};
  let remote={format:'fnt-sync-v1',book:base,originals:[],operations:[],receipts:{}},sha='base';
  const calls:{method:string;path:string}[]=[];
  const fetcher:typeof fetch=async(input,init)=>{
    const url=new URL(String(input)),method=init?.method??'GET',path=url.pathname.split('/contents/')[1]??'';
    expect(url.origin).toBe('https://api.github.com');expect(url.pathname).toMatch(/^\/repos\/invented\/private(?:\/|$)/);
    calls.push({method,path});
    if(!path){expect(method).toBe('GET');return Response.json({private:true,has_pages:false});}
    expect(path).toBe(config.path);
    if(method==='PUT'){
      const body=JSON.parse(String(init?.body)) as {sha:string;branch:string;content:string};
      expect(body.sha).toBe(sha);expect(body.branch).toBe(config.branch);
      remote=syncCodec({kind:'unpack',value:body.content}) as typeof remote;sha='updated';
      return Response.json({content:{sha}});
    }
    expect(method).toBe('GET');return Response.json({sha,content:encode64(JSON.stringify(remote))});
  };
  try{
    let state=await store.save(book,0,'Synthetic baseline');
    state=await store.metadata(state.version,current=>({...current,sync:config,remoteSha:sha,pending:[]}));
    sheet.dayLogging={...sheet.dayLogging!,pullExercise:true,exerciseDaysAgo:2};
    const created=createMasterDay(book,sheet);book.revision++;
    state=await store.save(book,state.version,'Change new day settings');
    expect((await store.load())!.book.sheets[0].dayLogging).toEqual(sheet.dayLogging);
    const result=await syncGitHub(state,'synthetic-only-token',fetcher,[],{base});
    expect(result.sha).toBe('updated');expect(remote.book.sheets[0].dayLogging).toEqual(sheet.dayLogging);
    expect(remote.book.sheets[0].dayLogging).toEqual({...base.sheets[0].dayLogging,nextDate:base.sheets[0].dayLogging!.nextDate!+1,pullExercise:true,exerciseDaysAgo:2});
    expect(getCell(remote.book.sheets[0],created.row,table.columns[5].column)).toMatchObject({value:'Bike'});
    expect(getCell(remote.book.sheets[0],created.row,table.columns[5].column).formula).toBeUndefined();
    expect(getCell(remote.book.sheets[0],created.row,table.columns[5].column).binding).toBeUndefined();
    expect(calls.filter(call=>call.method==='PUT')).toEqual([{method:'PUT',path:'fnt-data.json'}]);
    const received=await syncGitHub({...state,pending:[]},'synthetic-only-token',fetcher,[],{readOnly:true});
    expect(received.remote!.sheets[0].dayLogging).toEqual(sheet.dayLogging);
  }finally{store.close();}
});
it.each([false,true])('creates top-level real and hypothetical days with auto-add enabled in table scope %s',tableScope=>{
  for(const hypothetical of [false,true])for(const plain of [false,true]){
    const {book,sheet}=loggingFixture(),table=book.tables[0];
    table.autoAddSummary=true;table.autoAddPlain=plain;
    if(tableScope)for(const group of sheet.groups)group.table=table.id;
    const previous=sheet.groups.at(-1)!;
    sheet.groups.push({id:'plain-day',kind:'range',axis:'row',members:[...previous.members],collapsed:true,label:'Plain day',...(tableScope?{table:table.id}:{})});
    const summaries=clone(sheet.groups.filter(group=>group.kind==='summary')),settings=clone({summary:table.autoAddSummary,plain:table.autoAddPlain});
    const result=createMasterDay(book,sheet,hypothetical,tableScope),day=sheet.groups.find(group=>group.kind==='summary'&&group.members[0]===result.row)!;
    expect(day.members).toHaveLength(2);expect(day.table).toBe(tableScope?table.id:undefined);
    expect(sheet.groups.filter(group=>summaries.some(old=>old.id===group.id))).toEqual(summaries);
    expect(sheet.groups.filter(group=>group.kind==='summary'&&group.id!==day.id).every(group=>day.members.every(id=>!group.members.includes(id)))).toBe(true);
    expect({summary:table.autoAddSummary,plain:table.autoAddPlain}).toEqual(settings);
    expect(sheet.groups.find(group=>group.id==='plain-day')!.members.includes(result.row)).toBe(plain);
    const food=addMasterFood(book,sheet,result.row);
    expect(day.members).toContain(food);
    expect(sheet.groups.filter(group=>summaries.some(old=>old.id===group.id))).toEqual(summaries);
    validateBook(book);
  }
});
it('rebinds pasted food dates to their destination day without changing headers or unrelated food',()=>{
  const {book,sheet,table,value}=loggingFixture(),source=sheet.rows[2].id,destination=sheet.rows[5].id,header=sheet.rows[4].id,before=clone(book);
  for(const column of table.columns)sheet.cells[key(destination,column.column)]=clone(getCell(sheet,source,column.column));
  inheritPastedMasterFoodDates(book,sheet,[destination]);
  expect(value(destination,0)).toBe(value(header,0));expect(value(destination,0)).not.toBe(value(source,0));
  expect(getCell(sheet,destination,table.columns[0].column).formula).toMatchObject({kind:'ref',row:header,absRow:true,absCol:true});
  for(const row of table.rows)if(row!==destination)for(const column of table.columns)expect(getCell(sheet,row,column.column)).toEqual(getCell(before.sheets[0],row,column.column));
  for(const column of table.columns.slice(1))expect(getCell(sheet,destination,column.column)).toEqual(getCell(before.sheets[0],source,column.column));
});
it.each([false,true])('calculates Excel-style food defaults with available detail templates: %s',hasTemplates=>{
  for(const prefix of ['', '='])for(const mode of ['single','batch']){
    const {book,sheet,table}=loggingFixture(),header=sheet.rows[4].id;
    renameColumn(book,table,table.columns[4].id,'Grams');renameColumn(book,table,table.columns[5].id,'Amount');
    const grams=table.columns[4],amount=table.columns[5],formula=prefix+'IF([@Amount]="",0,[@Amount]*100)';
    grams.formulaDefault=formula;
    if(!hasTemplates)table.rows=table.rows.filter(row=>[sheet.rows[1].id,header].includes(row));
    const before=clone(book),rows=mode==='single'?[addMasterFood(book,sheet,header)]:addMasterFoods(book,sheet,2,header,()=>{});
    for(const row of rows){
      expect(getCell(sheet,row,grams.column).formula).toBeTruthy();expect(getCell(sheet,row,grams.column).value).toBeUndefined();
      expect(scalar(new Engine(book).cell(sheet.id,row,grams.column))).toBe(0);
      setInput(book,sheet,row,amount.column,'2');expect(scalar(new Engine(book).cell(sheet.id,row,grams.column))).toBe(200);
      setInput(book,sheet,row,amount.column,'0');expect(scalar(new Engine(book).cell(sheet.id,row,grams.column))).toBe(0);
    }
    expect(grams.formulaDefault).toBe(formula);
    for(const row of before.sheets[0].rows)for(const field of [table.columns[3],grams,amount])
      expect(getCell(sheet,row.id,field.column)).toEqual(getCell(before.sheets[0],row.id,field.column));
  }
});
it('floors only an opted-in forward cursor to the local calendar and advances from the resolved day',()=>{
  vi.useFakeTimers();
  try{
    vi.setSystemTime(new Date(2026,10,23,23,59));
    const {book,sheet,value}=loggingFixture(),before=masterDayBlocks(book,sheet).map(block=>({header:block.header,date:block.date}));
    sheet.dayLogging!.todayFloor=true;
    const stored=sheet.dayLogging!.nextDate;
    expect(nextLoggingDate(sheet.dayLogging!)).toBe(excelDate(2026,11,23));
    expect(sheet.dayLogging!.nextDate).toBe(stored);
    const first=createMasterDay(book,sheet);
    expect(value(first.row,0)).toBe(excelDate(2026,11,23));expect(sheet.dayLogging!.nextDate).toBe(excelDate(2026,11,24));
    vi.setSystemTime(new Date(2026,10,25,0,1));
    const reloaded=JSON.parse(JSON.stringify(book)) as Workbook,next=createMasterDay(reloaded,reloaded.sheets[0]);
    expect(masterDayBlocks(reloaded,reloaded.sheets[0]).find(block=>block.header===next.row)?.date).toBe(excelDate(2026,11,25));
    expect(reloaded.sheets[0].dayLogging).toMatchObject({nextDate:excelDate(2026,11,26),todayFloor:true});
    for(const block of before)expect(masterDayBlocks(reloaded,reloaded.sheets[0]).find(item=>item.header===block.header)?.date).toBe(block.date);
    expect(()=>validateBook(reloaded)).not.toThrow();
  }finally{vi.useRealTimers();}
});
it('never rolls an opted-in advanced cursor backward on a calendar or clock change',()=>{
  vi.useFakeTimers();
  try{
    vi.setSystemTime(new Date(2026,10,25));
    const {book,sheet,value}=loggingFixture(),future=excelDate(2026,11,28)!;
    sheet.dayLogging={...sheet.dayLogging!,todayFloor:true,nextDate:future};
    expect(nextLoggingDate(sheet.dayLogging)).toBe(future);
    expect(value(createMasterDay(book,sheet).row,0)).toBe(future);
    vi.setSystemTime(new Date(2026,10,23));expect(nextLoggingDate(sheet.dayLogging)).toBe(future+1);
  }finally{vi.useRealTimers();}
});
it('preserves unmarked legacy, backward and exhausted cursors without inferring intent',()=>{
  const {sheet}=loggingFixture(),config=sheet.dayLogging!,before=clone(config);
  expect(nextLoggingDate(config)).toBe(config.nextDate);expect(config).toEqual(before);
  expect(nextLoggingDate({...config,todayFloor:false})).toBe(config.nextDate);
  expect(nextLoggingDate({...config,todayFloor:true,direction:'backward'})).toBe(config.nextDate);
  expect(nextLoggingDate({...config,todayFloor:true,nextDate:null})).toBe(null);
  expect(()=>validateDayLogging({...config,todayFloor:true})).not.toThrow();
});
it('does not rebase a today-floor cursor for hypothetical or explicitly dated nonadvancing creation',()=>{
  const {book,sheet,value}=loggingFixture();sheet.dayLogging!.todayFloor=true;
  const config=clone(sheet.dayLogging!),date=excelDate(2026,11,19)!;
  createMasterDay(book,sheet,true);expect(sheet.dayLogging).toEqual(config);
  expect(value(createMasterDay(book,sheet,false,false,{date,advance:false}).row,0)).toBe(date);
  expect(sheet.dayLogging).toEqual(config);
});
it('uses the same opted-in target when an undated new header is entered directly',()=>{
  vi.useFakeTimers();
  try{
    vi.setSystemTime(new Date(2026,10,25));
    const {book,sheet,table,value}=loggingFixture(),row=sheet.rows[7].id;sheet.dayLogging!.todayFloor=true;
    editMasterDayInput(book,sheet,row,table.columns[2].column,()=>writeGridCell(book,sheet,row,table.columns[2].column,'77'));
    expect(value(row,0)).toBe(excelDate(2026,11,25));expect(sheet.dayLogging!.nextDate).toBe(excelDate(2026,11,26));
  }finally{vi.useRealTimers();}
});
it.each(['binding','typed'] as const)('retains a forward reference when %s input expands the final physical Master row',kind=>{
  const sheet=blankSheet('Master',4,4),source=blankSheet('Invented options',2,1);
  const book:Workbook={schema:1,id:'boundary-book',title:'Invented boundary expansion',revision:0,sheets:[sheet,source],tables:[],names:[],pickerSources:{}};
  const table={id:'boundary-master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,3).map(row=>row.id),columns:['Date','isDay','Weight','Ingredients'].map((name,i)=>({id:'boundary-field-'+i,name,column:sheet.columns[i].id}))};
  const options={id:'boundary-options',name:'Options',sheet:source.id,header:source.rows[0].id,rows:[source.rows[1].id],columns:[{id:'option-label',name:'Food',column:source.columns[0].id}]};
  book.tables.push(table,options);
  for(const field of table.columns)setInput(book,sheet,table.header,field.column,field.name);
  setInput(book,source,options.header,options.columns[0].column,'Food');setInput(book,source,options.rows[0],options.columns[0].column,'Invented apple');
  const [header,donor]=table.rows,row=sheet.rows[3].id;
  setInput(book,sheet,header,table.columns[1].column,'TRUE');setInput(book,sheet,header,table.columns[2].column,'70.5');
  setInput(book,sheet,header,table.columns[0].column,'=DATE(2026,12,1)');
  setInput(book,sheet,donor,table.columns[1].column,'=C4<>""');
  sheet.cells[key(donor,table.columns[0].column)]={formula:{kind:'ref',sheet:sheet.id,row:header,column:table.columns[0].column,absRow:true,absCol:true},dayDateTable:table.id};
  sheet.dayLogging=masterLogging(book,sheet).config;
  sheet.validations.push({id:'boundary-validation',sheet:sheet.id,rows:[donor],columns:[table.columns[3].column],source:'="Invented apple"',values:['Invented apple'],extendRows:true});
  const before=clone(sheet.cells);
  if(kind==='binding')writeGridBinding(book,sheet,row,table.columns[3].column,{table:options.id,row:options.rows[0],column:options.columns[0].id});
  else writeGridCell(book,sheet,row,table.columns[3].column,'Invented apple',true);
  expect(sheet.rows).toHaveLength(5);expect(table.rows.at(-1)).toBe(row);
  expect(sheet.validations[0].rows).toEqual([donor,row,sheet.rows[4].id]);
  expect(scalar(new Engine(book).cell(sheet.id,row,table.columns[1].column))).toBe(false);
  for(const address of Object.keys(before))expect(sheet.cells[address]).toEqual(before[address]);
  expect(()=>refreshMasterFoodDates(book,sheet.id)).not.toThrow();
  expect(masterDayBlocks(book,sheet)).toHaveLength(1);expect(()=>validateBook(book)).not.toThrow();
});
it('reports the exact current sheet address and fault without changing formulas',()=>{
  const {book,sheet,input}=loggingFixture();sheet.name="Owner's Master";input(2,1,'=1/0');
  const before=clone(book);
  expect(()=>masterDayBlocks(book,sheet)).toThrow("A Master day marker has an error at 'Owner''s Master'!B3: #DIV/0!.");
  expect(book).toEqual(before);
});
it.each([0,70.5])('keeps the explicit Master Weight marker formula with manual %s and blank detail Weight',weight=>{
  for(const kind of ['binding','typed'] as const){
    const {book,sheet,table,input}=loggingFixture(),source=blankSheet('Invented options',2,1),row=sheet.rows[7].id;
    book.sheets.push(source);
    const options={id:'manual-options',name:'Options',sheet:source.id,header:source.rows[0].id,rows:[source.rows[1].id],columns:[{id:'option-label',name:'Food',column:source.columns[0].id}]};
    book.tables.push(options);setInput(book,source,options.rows[0],options.columns[0].column,'Invented apple');
    for(const index of [1,2,3,4,5,6]){input(index,1,'=(Master[@[Weight]]<>"")');input(index,2,index===1||index===4?String(weight):'');}
    const before=clone(sheet.cells);
    if(kind==='binding')writeGridBinding(book,sheet,row,table.columns[3].column,{table:options.id,row:options.rows[0],column:options.columns[0].id});
    else writeGridCell(book,sheet,row,table.columns[3].column,'Invented apple',true);
    expect(scalar(new Engine(book).cell(sheet.id,row,table.columns[1].column))).toBe(false);
    for(const address of Object.keys(before))expect(sheet.cells[address]).toEqual(before[address]);
    expect(()=>refreshMasterFoodDates(book,sheet.id)).not.toThrow();
  }
});
it.each(['single','sequential','optimized'] as const)('uses supplied food identities before inheritance on the %s insertion path',kind=>{
  const {book,sheet,table}=loggingFixture();
  if(kind==='optimized'){
    for(const field of table.columns)delete field.formulaDefault;
    for(const row of table.rows)sheet.cells[key(row,table.columns[1].column)]={value:[sheet.rows[1].id,sheet.rows[4].id].includes(row)};
  }
  const expected=clone(book),actual=clone(book),count=kind==='single'?1:3,ids=Array.from({length:count},(_,index)=>'supplied-food-'+index),header=sheet.rows[4].id;
  const write=(target:Workbook,row:string,index:number)=>setInput(target,target.sheets[0],row,table.columns[3].column,'Invented supplied item '+index);
  const defaults=addMasterFoods(expected,expected.sheets[0],count,header,(row,index)=>write(expected,row,index),{preserveGroups:true});
  const inserted=addMasterFoods(actual,actual.sheets[0],count,header,(row,index)=>write(actual,row,index),{preserveGroups:true,rowIds:ids});
  expect(inserted).toEqual(ids);
  let normalized=JSON.stringify(expected);defaults.forEach((id,index)=>{normalized=normalized.replaceAll(id,ids[index]);});
  expect(actual).toEqual(JSON.parse(normalized));expect(()=>validateBook(actual)).not.toThrow();
});
it('uses a supplied single-food identity at an explicit existing-day cursor',()=>{
  const {book,sheet,table}=loggingFixture(),header=sheet.rows[1].id,after=sheet.rows[2].id;
  const row=addMasterFood(book,sheet,header,{after,preserveGroups:true,rowId:'supplied-cursor-food'});
  expect(row).toBe('supplied-cursor-food');expect(table.rows[table.rows.indexOf(after)+1]).toBe(row);
  expect(getCell(sheet,row,table.columns[0].column).formula).toMatchObject({kind:'ref',row:header});
  expect(()=>validateBook(book)).not.toThrow();
});
it.each(['date-weekday','decimal'] as const)('preserves inherited Date-column %s format ahead of the New day fallback',number=>{
  const {book,sheet,table,value}=loggingFixture(),column=table.columns[0].column,format={number,decimals:4,color:'#2a3b4c'};
  for(const row of table.rows)getCell(sheet,row,column).format=clone(format);
  const original=table.rows[0],override={number:'general',italic:true};
  getCell(sheet,original,column).format=override;
  const before=clone(book),date=sheet.dayLogging!.nextDate,result=createMasterDay(book,sheet,false,false,{advance:false});
  const detail=masterDayBlocks(book,sheet).find(block=>block.header===result.row)!.rows[1];
  expect(getCell(sheet,result.row,column).format).toEqual(format);expect(getCell(sheet,detail,column).format).toEqual(format);
  expect(getCell(sheet,original,column).format).toEqual(override);expect(value(result.row,0)).toBe(date);expect(value(detail,0)).toBe(date);
  expect(sheet.dayLogging!.nextDate).toBe(date);
  const after=clone(book),undo=applyUndo(after,structuralUndo(before,after));
  expect(undo.book).toEqual(before);expect(applyUndo(undo.book,undo.inverse).book).toEqual(after);
});
it('preserves an explicit Date-cell override when an existing record becomes a day',()=>{
  const {book,sheet,table,value}=loggingFixture(),row=sheet.rows[2].id,column=table.columns[0].column,format={number:'decimal',decimals:4};
  sheet.cells[key(row,column)]={format,note:'Preserve explicit Date presentation'};
  const date=sheet.dayLogging!.nextDate,before=clone(book);
  editMasterDayInput(book,sheet,row,table.columns[2].column,()=>writeGridCell(book,sheet,row,table.columns[2].column,'77'));
  expect(value(row,0)).toBe(date);expect(getCell(sheet,row,column).format).toEqual(format);expect(getCell(sheet,row,column).note).toBe('Preserve explicit Date presentation');
  const after=clone(book),undo=applyUndo(after,structuralUndo(before,after));
  expect(undo.book).toEqual(before);expect(applyUndo(undo.book,undo.inverse).book).toEqual(after);
});
it('uses the New day Date format fallback only when no number format was inherited',()=>{
  const {book,sheet,table,value}=loggingFixture(),date=sheet.dayLogging!.nextDate;
  const result=createMasterDay(book,sheet,false,false,{advance:false});
  expect(getCell(sheet,result.row,table.columns[0].column).format?.number).toBe('date');expect(value(result.row,0)).toBe(date);
});
it('creates supplied day graph identities before formulas and group membership are recorded',()=>{
  const {book,sheet,table,value}=loggingFixture(),cursor=sheet.dayLogging!.nextDate,date=excelDate(2026,11,23)!;
  const identities={header:'supplied-day',detail:'supplied-first-food',group:'supplied-day-group'};
  expect(createMasterDay(book,sheet,false,true,{date,advance:false,identities})).toEqual({row:identities.header,created:true});
  expect(sheet.rows.some(row=>row.id===identities.detail)).toBe(true);
  expect(sheet.groups.find(group=>group.id===identities.group)).toMatchObject({table:table.id,members:[identities.header,identities.detail],kind:'summary'});
  expect(getCell(sheet,identities.detail,table.columns[0].column).formula).toMatchObject({kind:'ref',row:identities.header});
  expect(value(identities.header,0)).toBe(date);expect(value(identities.detail,0)).toBe(date);
  expect(sheet.dayLogging!.nextDate).toBe(cursor);expect(()=>validateBook(book)).not.toThrow();
});
it('rejects an invalid or occupied supplied row batch before insertion or initialization',()=>{
  const {book,sheet,table}=loggingFixture(),foreign=blankSheet('Other',1,1);
  book.sheets.push(foreign);book.names.push({id:'occupied-name',name:'Occupied',context:'A1',original:'=1',formula:{kind:'literal',value:1}});
  book.references=[{id:'occupied-source',name:'Synthetic source',kind:'list',archivedRows:[],deferredNames:[{id:'occupied-deferred',name:'Deferred',context:'A1',original:'=1',formula:{kind:'literal',value:1}}]}];
  const dropdown=blankSheet('Dropdown source',2,1);
  book.dropdownData={sheets:[dropdown],tables:[{id:'dropdown-table',name:'SyntheticList',sheet:dropdown.id,header:dropdown.rows[0].id,rows:[dropdown.rows[1].id],columns:[{id:'dropdown-field',name:'Choice',column:dropdown.columns[0].id}]}]};
  const occupied=[foreign.id,foreign.rows[0].id,foreign.columns[0].id,sheet.rows[0].id,table.id,table.columns[0].id,'occupied-name','occupied-source','occupied-deferred',dropdown.id,dropdown.rows[1].id,dropdown.columns[0].id,'dropdown-table','dropdown-field'];
  const sparse=Array<string>(2);sparse[1]='sparse-row';
  const invalid=[['only-one'],['duplicate','duplicate'],['valid-row','invalid:row'],['valid-row','x'.repeat(129)],sparse,...occupied.map(id=>['valid-row',id])];
  expect(()=>validateBook(book)).not.toThrow();
  for(const ids of invalid){
    const before=clone(book);let calls=0;
    expect(()=>insertTableRows(book,sheet,sheet.rows.length,2,table,()=>{calls++;},ids)).toThrow(/identit/i);
    expect(calls).toBe(0);expect(book).toEqual(before);
    expect(()=>addMasterFoods(book,sheet,2,sheet.rows[4].id,()=>{calls++;},{preserveGroups:true,rowIds:ids})).toThrow(/identit/i);
    expect(calls).toBe(0);expect(book).toEqual(before);
  }
  const before=clone(book);expect(()=>addRow(book,sheet,sheet.rows.length,table,foreign.rows[0].id)).toThrow(/identit/i);expect(book).toEqual(before);
});
it('rejects a conflicting day identity graph before anchoring original date formulas',()=>{
  const {book,sheet}=loggingFixture(),date=excelDate(2026,11,23)!,before=clone(book);
  for(const identities of [
    {header:'new-day',detail:sheet.rows[2].id,group:'new-group'},
    {header:'new-day',detail:'new-food',group:sheet.groups[0].id},
    {header:'new-day',detail:'new-day',group:'new-group'},
    {header:'new-day',detail:'new-food',group:'invalid:group'},
  ]){
    expect(()=>createMasterDay(book,sheet,false,true,{date,advance:false,identities})).toThrow(/identit/i);
    expect(book).toEqual(before);
  }
});
it.each(['tail','middle','marker','binding','default'] as const)('preserves sequential food dates, formulas, groups, dropdowns and neighbors when appending to a %s day',kind=>{
  const {book,sheet,table,input}=loggingFixture();
  for(const column of table.columns)delete column.formulaDefault;
  for(const row of table.rows)sheet.cells[key(row,table.columns[1].column)]={value:[sheet.rows[1].id,sheet.rows[4].id].includes(row)};
  if(kind==='marker')input(6,1,'=IF(ROWS(Master[Food])>=8,TRUE,FALSE)');
  if(kind==='default')table.columns[5].formulaDefault='=A7';
  input(6,5,'=E7+$E$3');input(6,5,'25');
  if(kind==='binding'){
    input(5,5,'=IF(ROWS(Master[Food])>=8,TRUE,FALSE)');
    sheet.cells[key(sheet.rows[6].id,table.columns[1].column)]={binding:{table:table.id,row:sheet.rows[5].id,column:table.columns[5].id}};
  }
  sheet.columns[5].wrap=true;
  sheet.validations.push({id:'food-choice',sheet:sheet.id,source:'',values:['Invented 0','Invented 1'],rows:[sheet.rows[6].id],columns:[table.columns[3].column]});
  sheet.groups.push({id:'nested',axis:'row',kind:'range',members:sheet.rows.slice(4,7).map(row=>row.id),collapsed:true,label:'Keep this group'});
  input(8,3,'Preserve outside-table neighbor');
  const before=clone(book),sequential=clone(book),batch=clone(book),header=sheet.rows[kind==='middle'?1:4].id;
  const write=(target:Workbook,row:string,index:number)=>{
    setInput(target,target.sheets[0],row,target.tables[0].columns[3].column,"'Invented "+index);
    setInput(target,target.sheets[0],row,target.tables[0].columns[4].column,String(12+index));
  };
  for(let index=0;index<3;index++)write(sequential,addMasterFood(sequential,sequential.sheets[0],header),index);
  const rows=addMasterFoods(batch,batch.sheets[0],3,header,(row,index)=>write(batch,row,index));
  const normalize=(target:Workbook)=>{
    let json=JSON.stringify(target);
    target.sheets.forEach((page,s)=>{
      page.rows.forEach((row,r)=>{json=json.replaceAll(row.id,`row-${s}-${r}`);});
      page.validations.forEach((validation,v)=>{json=json.replaceAll(validation.id,`validation-${s}-${v}`);});
      page.groups.forEach((group,g)=>{json=json.replaceAll(group.id,`group-${s}-${g}`);});
    });
    return JSON.parse(json);
  };
  expect(normalize(batch)).toEqual(normalize(sequential));
  const evaluated=(target:Workbook)=>{
    const page=target.sheets[0],owner=target.tables[0],engine=new Engine(target);
    return owner.rows.map(row=>[scalar(engine.cell(page.id,row,owner.columns[0].column)),scalar(engine.cell(page.id,row,owner.columns[4].column))]);
  };
  expect(evaluated(batch)).toEqual(evaluated(sequential));
  expect(rows).toHaveLength(3);expect(book).toEqual(before);validateBook(batch);
});
it.each((['single','formula-batch','literal-batch'] as const).flatMap(mode=>[false,true].map(grouped=>({mode,grouped}))))('preserves existing day grouping for $mode with grouped=$grouped',({mode,grouped})=>{
  const {book,sheet,table,value}=loggingFixture(),header=sheet.rows[4].id,cursor=sheet.dayLogging!.nextDate;
  const group=sheet.groups.find(group=>group.members[0]===header)!;
  group.collapsed=true;sheet.groups=grouped?[group]:[];
  if(mode==='literal-batch'){
    const engine=new Engine(book);
    for(const field of table.columns)delete field.formulaDefault;
    for(const row of table.rows)for(const field of table.columns){
      const cell=getCell(sheet,row,field.column);
      if(cell.formula||cell.calculation||cell.binding){
        const result=scalar(engine.cell(sheet.id,row,field.column));
        setInput(book,sheet,row,field.column,result===null?'':result===true?'TRUE':result===false?'FALSE':String(result));
      }
    }
  }
  const before=clone(sheet.groups),date=value(header,0),initialize=(row:string,index:number)=>{
    setInput(book,sheet,row,table.columns[3].column,'Outstanding food '+index);
    setInput(book,sheet,row,table.columns[4].column,'7');
  };
  const rows=mode==='single'?[addMasterFood(book,sheet,header,{preserveGroups:true})]:addMasterFoods(book,sheet,3,header,initialize,{preserveGroups:true});
  if(mode==='single')initialize(rows[0],0);
  expect(rows.every(row=>value(row,0)===date)).toBe(true);
  expect(sheet.dayLogging!.nextDate).toBe(cursor);
  expect(sheet.groups.map(({members,...metadata})=>metadata)).toEqual(before.map(({members,...metadata})=>metadata));
  if(grouped)expect(sheet.groups[0].members).toEqual([...before[0].members,...rows]);
  else expect(sheet.groups).toEqual([]);
  validateBook(book);
});
it('creates explicit real days with bounded totals, keeps old formulas and advances only on successful creation',()=>{
  const {book,sheet,table,value}=loggingFixture(),before=clone(book),result=createMasterDay(book,sheet);
  expect(result.created).toBe(true);expect(value(result.row,0)).toBe(excelDate(2026,11,22));expect(value(result.row,4)).toBe(0);
  expect(sheet.dayLogging!.nextDate).toBe(excelDate(2026,11,23));
  const food=masterDayBlocks(book,sheet).find(block=>block.header===result.row)!.rows[1];setInput(book,sheet,food,table.columns[3].column,'Invented new food');
  expect(value(result.row,4)).toBe(5);
  for(const r of [1,4]){const row=before.sheets[0].rows[r].id;expect(getCell(sheet,row,table.columns[4].column)).toEqual(getCell(before.sheets[0],row,table.columns[4].column));}
  sheet.dayLogging!.nextDate=excelDate(2026,11,22)!;const snapshot=clone(book);
  expect(createMasterDay(book,sheet)).toEqual({row:result.row,created:false});expect(book).toEqual(snapshot);
  validateBook(book);
});
it('creates undated hypothetical groups below real days with their own totals and inherited food dates without consuming the cursor',()=>{
  const {book,sheet,table,value}=loggingFixture(),cursor=sheet.dayLogging!.nextDate,hypo=createMasterDay(book,sheet,true);
  const food=addMasterFood(book,sheet,hypo.row);setInput(book,sheet,food,table.columns[4].column,'9');
  expect(value(hypo.row,0)).toBe(null);expect(value(food,0)).toBe(null);expect(value(hypo.row,4)).toBe(9);expect(sheet.dayLogging!.nextDate).toBe(cursor);
  expect(hypotheticalProjection(book,sheet,'row')(food,table.columns[3].column)).toBe(true);
  const real=createMasterDay(book,sheet);expect(masterDayBlocks(book,sheet).at(-1)!.header).toBe(hypo.row);expect(value(real.row,0)).toBe(cursor);
  const more=addMasterFood(book,sheet,real.row);expect(value(more,0)).toBe(cursor);expect(sheet.dayLogging!.nextDate).toBe(cursor!+1);
  validateBook(book);
});
it('corrects a day date chronologically with all record identities, notes, nested groups and overrides preserved',()=>{
  const {book,sheet,table,value}=loggingFixture(),header=sheet.rows[4].id,oldRows=sheet.rows.map(row=>row.id),oldGroups=clone(sheet.groups),note=getCell(sheet,sheet.rows[2].id,table.columns[5].column),cursor=sheet.dayLogging!.nextDate;
  editMasterDayInput(book,sheet,header,table.columns[0].column,()=>writeGridCell(book,sheet,header,table.columns[0].column,String(excelDate(2026,11,19))));
  expect(table.rows[0]).toBe(header);expect(value(header,0)).toBe(excelDate(2026,11,19));
  expect(value(oldRows[5],0)).toBe(excelDate(2026,11,19));expect(value(oldRows[6],4)).toBe(40);
  expect(getCell(sheet,oldRows[2],table.columns[5].column)).toEqual(note);expect(sheet.groups).toEqual(oldGroups);expect(new Set(sheet.rows.map(row=>row.id))).toEqual(new Set(oldRows));expect(sheet.dayLogging!.nextDate).toBe(cursor);
});
it('supports direct-grid day creation in a plain row and keeps explicit pasted dates stable',()=>{
  const {book,sheet,table,value}=loggingFixture(),row=sheet.rows[7].id,cursor=sheet.dayLogging!.nextDate!;
  editMasterDayInput(book,sheet,row,table.columns[2].column,()=>writeGridCell(book,sheet,row,table.columns[2].column,'x'));
  expect(value(row,0)).toBe(cursor);expect(sheet.dayLogging!.nextDate).toBe(cursor+1);
  const next=sheet.rows.find(item=>!table.rows.includes(item.id)&&item.id!==table.header)!.id;
  editMasterDayInputs(book,sheet,[{row:next,column:table.columns[0].column},{row:next,column:table.columns[2].column}],()=>{
    writeGridCell(book,sheet,next,table.columns[0].column,String(excelDate(2026,11,18)));
    writeGridCell(book,sheet,next,table.columns[2].column,'(Example)');
  });
  expect(value(next,0)).toBe(excelDate(2026,11,18));expect(table.rows[0]).toBe(next);expect(sheet.dayLogging!.nextDate).toBe(cursor+2);
});
it('uses saved field identities after renames and updates managed food dates after a whole-row move',()=>{
  const {book,sheet,table,value}=loggingFixture(),oldHeader=sheet.rows[1].id,newHeader=sheet.rows[4].id,food=addMasterFood(book,sheet,oldHeader);
  table.columns[4].formulaDefault='=IF(COUNTIF(master[Food],[@Food])>0,5,0)';
  renameTable(book,table.id,'RenamedLog');for(const field of table.columns)renameColumn(book,table,field.id,'Renamed '+field.id);
  expect(masterLogging(book,sheet).table.id).toBe(table.id);
  moveRows(book,sheet,[food],sheet.rows.findIndex(row=>row.id===table.rows.at(-1))+1);refreshMasterFoodDates(book);
  expect(getCell(sheet,food,table.columns[0].column).formula).toMatchObject({kind:'ref',row:newHeader});
  expect(value(food,0)).toBe(value(newHeader,0));
  const created=createMasterDay(book,sheet),newFood=masterDayBlocks(book,sheet).find(block=>block.header===created.row)!.rows[1];
  setInput(book,sheet,newFood,table.columns[3].column,'Invented renamed food');
  expect(value(created.row,4)).toBe(5);
});
it('uses the local calendar and validates cursor settings rather than silently accepting bad dates',()=>{
  expect(localToday(new Date(2026,0,2,0,1))).toBe(excelDate(2026,1,2));
  const {sheet}=loggingFixture();expect(()=>validateDayLogging({...sheet.dayLogging!,nextDate:NaN})).toThrow('calendar date');
  expect(()=>validateDayLogging({...sheet.dayLogging!,nextDate:0})).toThrow('calendar date');
});
it('promotes a grid-entered header to bounded totals without discarding explicit nutrient overrides',()=>{
  const {book,sheet,table,value}=loggingFixture(),row=sheet.rows[2].id,following=sheet.rows[3].id;
  setInput(book,sheet,row,table.columns[4].column,'=IF([@Food]="",0,5)');
  editMasterDayInput(book,sheet,row,table.columns[2].column,()=>writeGridCell(book,sheet,row,table.columns[2].column,'x'));
  expect(value(row,4)).toBe(value(following,4));
  const overridden=sheet.rows.find(item=>table.rows.includes(item.id)&&value(item.id,1)===false&&value(item.id,4)===40)!.id;
  editMasterDayInput(book,sheet,overridden,table.columns[2].column,()=>writeGridCell(book,sheet,overridden,table.columns[2].column,'x'));
  expect(value(overridden,4)).toBe(40);
});
it('honors explicit legacy dates and planned cursor rules while hypothetical tags match the selected scope',()=>{
  const {book,sheet,table,value}=loggingFixture(),cursor=sheet.dayLogging!.nextDate!;
  const planned=createMasterDay(book,sheet,false,false,{date:excelDate(2026,11,18),advance:false});
  expect(value(planned.row,0)).toBe(excelDate(2026,11,18));expect(sheet.dayLogging!.nextDate).toBe(cursor);
  const real=createMasterDay(book,sheet,false,false,{date:excelDate(2026,11,19),advance:true});
  expect(value(real.row,0)).toBe(excelDate(2026,11,19));expect(sheet.dayLogging!.nextDate).toBe(cursor+1);
  const hypothetical=createMasterDay(book,sheet,true,true);
  const row=sheet.rows.find(row=>row.id===hypothetical.row)!;
  expect(row.hypothetical).toBeUndefined();expect(row.hypotheticalTables).toEqual({[table.id]:true});
  expect(value(row.id,0)).toBe(null);expect(sheet.dayLogging!.nextDate).toBe(cursor+1);
  validateBook(book);
});
it('anchors actual day markers rather than interpreting a numeric Weight as the header predicate',()=>{
  const {book,sheet,table,input}=loggingFixture();delete sheet.dayLogging;
  sheet.pagination={mode:'calendar',days:90,table:table.id,column:table.columns[0].id,marker:table.columns[2].id};
  input(1,2,'0');expect(anchorMasterDates(book,sheet)).toBe(2);
  expect(getCell(sheet,sheet.rows[1].id,table.columns[0].column).formula).toBeUndefined();
});
