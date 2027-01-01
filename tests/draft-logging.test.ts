import {expect,it,vi} from 'vitest';
import {IDBFactory,IDBKeyRange,IDBObjectStore} from 'fake-indexeddb';
import {captureData,createFoodCaptureContext,draftLogReceipt,ensureNutritionFlow,newNutritionBatch,rememberIngredients,scaledDraft,type DraftFood} from '../src/food-capture';
import {prepareDraftLogGroup,reviewDraftLogging} from '../src/draft-logging';
import {blankSheet,clone,getCell,setInput,type Workbook} from '../src/model';
import {Engine,scalar} from '../src/formula';
import {masterDayBlocks,masterLogging} from '../src/day-logging';
import {mealLogConfig,type MealField} from '../src/meal-log';
import {ensureMealDetailColumn} from '../src/meal-fields';
import {Store,validateBook} from '../src/storage';
import {DraftLogSavedButUnpublished,publishDraftLogGroup,type DraftLogPublicationSource,type DraftLogPublisher} from '../src/draft-log-publication';
import {applyUndo} from '../src/undo-history';
import {mergeSyncWorkbooks} from '../src/sync-merge';
import {nutritionLogConsumedValues,nutritionLogDestination,prepareNutritionApply,writeNutritionLogRow} from '../src/nutrition-apply';
import type {ConverterReview} from '../src/nutrition-converter';
import {prepareDraftLogWithWorker,runSyncCodec} from '../src/sync-processing';
import type {SyncCodecMessage} from '../src/sync-codec';

function fixture(){
  const fields={date:'Date',marker:'isDay',label:'Weight',food:'Food',weight:'Grams',amount:'Amount',unit:'Unit',calories:'Calories',protein:'Protein',fat:'Fat',carbs:'Carbs',sugar:'Sugar',sodium:'Sodium',notes:'Exercise'};
  const master=blankSheet('Master',3,Object.keys(fields).length),book:Workbook={schema:1,id:'book',title:'Synthetic native Draft logging',revision:7,sheets:[master],tables:[],names:[],pickerSources:{}};
  const columns=Object.entries(fields).map(([field,name],i)=>({id:'m-'+field,column:master.columns[i].id,name}));
  book.tables.push({id:'master',name:'Master',sheet:master.id,header:master.rows[0].id,rows:master.rows.slice(1).map(row=>row.id),columns});
  for(const column of columns)setInput(book,master,master.rows[0].id,column.column,column.name);
  setInput(book,master,master.rows[1].id,columns[0].column,'45000');
  setInput(book,master,master.rows[1].id,columns[1].column,'TRUE');
  setInput(book,master,master.rows[1].id,columns[2].column,'x');
  setInput(book,master,master.rows[2].id,columns[0].column,'45000');
  setInput(book,master,master.rows[2].id,columns[1].column,'FALSE');
  const sourceFields={food:'Ingredients',weight:'Grams',amount:'Amount',unit:'Unit',calories:'Calories',protein:'Protein',fat:'Fat',carbs:'Carbs',sugar:'Sugar',sodium:'Sodium'};
  const ingredients=blankSheet('Ingredients',2,Object.keys(sourceFields).length);
  const sourceColumns=Object.entries(sourceFields).map(([field,name],i)=>({id:'i-'+field,column:ingredients.columns[i].id,name}));
  book.sheets.push(ingredients);
  book.tables.push({id:'ingredients',name:'Ingredients',sheet:ingredients.id,header:ingredients.rows[0].id,rows:[ingredients.rows[1].id],columns:sourceColumns});
  for(const column of sourceColumns){
    setInput(book,ingredients,ingredients.rows[0].id,column.column,column.name);
    setInput(book,ingredients,ingredients.rows[1].id,column.column,column.id==='i-food'?"'Invented linked food":column.id==='i-unit'?"'g":column.id==='i-weight'?'100':column.id==='i-amount'?'1':'2');
  }
  const target={sheet:master.id,table:'master'};
  const single:DraftFood={id:'single',date:45000,mode:'single',values:{food:'Invented aggregate',weight:'50',calories:'10',protein:'1',fat:'1',carbs:'1',sugar:'1',sodium:'1',notes:'=Literal notes'},parts:[],photos:[],loggingTarget:{...target}};
  const linked:DraftFood={id:'linked',date:45000,mode:'ingredient',values:{weight:'50'},parts:[],photos:[],ingredient:{table:'ingredients',row:ingredients.rows[1].id},loggingTarget:{...target}};
  captureData(book).foods.push(single,linked);
  captureData(book).selectedDate=46000;
  expect(()=>validateBook(book)).not.toThrow();
  return{book,master,ingredients,single,linked,target};
}
async function prepare(book:Workbook,ids:string[],date=45000){
  const table=book.tables.find(table=>table.id==='master')!;
  const result=await prepareDraftLogGroup(book,ids,{date,target:{sheet:table.sheet,table:table.id}});
  expect(result.kind,JSON.stringify(result.issues)).toBe('prepared');
  if(result.kind!=='prepared')throw Error('Expected a prepared synthetic logging group.');
  return result;
}
it.each([45000,45001])('prepares existing and new days without mutating shared source cells at date %s',async date=>{
  const {book,single,linked}=fixture();single.date=date;linked.date=date;
  const before=clone(book);
  const freeze=(value:unknown):void=>{
    if(!value||typeof value!=='object'||Object.isFrozen(value))return;
    Object.freeze(value);for(const child of Object.values(value))freeze(child);
  };
  freeze(book);
  const result=await prepare(book,[single.id,linked.id],date);
  expect(book).toEqual(before);
  expect(result.book.foodCapture!.foods).toEqual(before.foodCapture!.foods);
  expect(result.logged).toHaveLength(2);
  expect(()=>validateBook(result.book)).not.toThrow();
});
it.each(['single','multi','packaged','ingredient'] as const)('retains source Raw but omits it from Master when logging a %s Draft',async mode=>{
  const {book,single,linked,target}=fixture(),food=mode==='ingredient'?linked:single;
  food.mode=mode;food.values.raw='TRUE';
  if(mode==='multi')food.parts=[{id:'synthetic-part',text:'Invented aggregate'}];
  const before=clone(book);
  expect(reviewDraftLogging(book,target,new Set([food.id]))[0].state).toBe('ready');expect(book).toEqual(before);
  const result=await prepare(book,[food.id]),table=result.book.tables.find(table=>table.id===target.table)!;
  expect(table.columns).toEqual(before.tables.find(table=>table.id===target.table)!.columns);
  expect(table.columns.filter(column=>column.name==='Raw')).toHaveLength(0);
  expect(result.book.foodCapture!.foods).toEqual(before.foodCapture!.foods);expect(book).toEqual(before);
  expect(()=>validateBook(result.book)).not.toThrow();
});
it('retains checked and unchecked source Raw without adding a Master column across a logging group',async()=>{
  const {book,single,linked}=fixture();single.values.raw='FALSE';linked.values.raw='TRUE';
  const before=clone(book),result=await prepare(book,[single.id,linked.id]),table=result.book.tables.find(table=>table.id==='master')!;
  expect(table.columns).toEqual(before.tables.find(table=>table.id==='master')!.columns);
  expect(result.book.foodCapture!.foods.map(food=>food.values.raw)).toEqual(['FALSE','TRUE']);
  expect(book).toEqual(before);
});
it('keeps Ingredient Raw writable and unchanged while omitting it only from consumed Master values',async()=>{
  const {book,linked,ingredients}=fixture(),table=book.tables.find(table=>table.id==='ingredients')!;
  const raw=ensureMealDetailColumn(book,ingredients,table,'raw',{});
  writeNutritionLogRow(book,ingredients,linked.ingredient!.row,new Map<MealField,string>([['raw',raw.column]]),{raw:'TRUE'});
  linked.values.raw='TRUE';const before=clone(book),values={...linked.values};
  expect(nutritionLogConsumedValues(values)).not.toHaveProperty('raw');expect(values.raw).toBe('TRUE');
  const result=await prepare(book,[linked.id]);
  expect(getCell(result.book.sheets.find(sheet=>sheet.id===ingredients.id)!,linked.ingredient!.row,raw.column).value).toBe(true);
  expect(result.book.tables.find(table=>table.id==='master')!.columns).toEqual(before.tables.find(table=>table.id==='master')!.columns);
  expect(book).toEqual(before);
});
it('allows missing nutrition while retaining earlier mixed-condition errors',()=>{
  const {book,single,linked,target}=fixture();
  delete single.values.calories;
  expect(reviewDraftLogging(book,target,new Set([single.id]))[0]).toMatchObject({state:'ready'});
  const cases=[
    {change:()=>{single.mode='multi';single.parts=[];},issue:'Enter at least one food before logging this Multi.'},
    {change:()=>{single.parts=[{id:'part',text:'One food'}];single.ingredient={...linked.ingredient!};single.values={};},issue:'Separate or convert the linked Multi parts before logging; one Ingredient cannot represent all its foods.'},
    {change:()=>{single.mode='single';delete single.ingredient;single.values={protein:'1'};},issue:'Enter a food name before logging.'},
  ];
  for(const entry of cases){
    entry.change();
    const [review]=reviewDraftLogging(book,target,new Set([single.id]));
    expect(review).toMatchObject({state:'needs-attention',issue:entry.issue});
    expect(review).not.toHaveProperty('reason');
  }
});
function masterValue(book:Workbook,row:string,field:string){
  const table=book.tables.find(table=>table.id==='master')!,column=table.columns.find(column=>column.id==='m-'+field)!;
  return scalar(new Engine(book).cell(table.sheet,row,column.column));
}
it.each(['single','ingredient'] as const)('logs an Ingredient-linked %s Draft with incomplete nutrition and recognizes its existing row afterward',async mode=>{
  const {book,linked,ingredients,target}=fixture();linked.mode=mode;
  const table=book.tables.find(table=>table.id==='ingredients')!;
  const calories=table.columns.find(column=>column.id==='i-calories')!;
  setInput(book,ingredients,linked.ingredient!.row,calories.column,'');
  expect(reviewDraftLogging(book,target,new Set([linked.id]))[0]).toMatchObject({state:'ready'});
  const result=await prepare(book,[linked.id]),row=result.logged[0].receipt.target.row;
  expect(masterValue(result.book,row,'calories')).toMatchObject({error:'#VALUE!',detail:expect.stringContaining('known nutrition')});
  expect(masterValue(result.book,row,'protein')).toBe(1);
  expect(reviewDraftLogging(result.book,target,new Set([linked.id]))[0]).toMatchObject({state:'logged',receipt:result.logged[0].receipt});
  const repeat=await prepareDraftLogGroup(result.book,[linked.id],{date:linked.date,target});
  expect(repeat.kind).toBe('nothing-to-log');expect(repeat.alreadyLogged).toHaveLength(1);
});
it.each([false,true])('logs incomplete nutrition as unknown without changing the Draft: all missing=%s',async(allMissing)=>{
  const {book,single,target}=fixture();
  if(allMissing)single.values={food:single.values.food,notes:single.values.notes};
  else delete single.values.calories;
  const before=clone(book);
  expect(reviewDraftLogging(book,target,new Set([single.id]))[0]).toMatchObject({state:'ready'});
  const result=await prepare(book,[single.id]),row=result.logged[0].receipt.target.row;
  expect(masterValue(result.book,row,'calories')).toBeNull();
  expect(masterValue(result.book,row,'protein')).toBe(allMissing?null:1);
  expect(result.book.foodCapture!.foods).toEqual(before.foodCapture!.foods);
  expect(draftLogReceipt(result.book,single.id)).toEqual(result.logged[0].receipt);
  expect(book).toEqual(before);
});
it.each(['-1','not known','Infinity'])('still refuses invalid entered nutrition %s without mutation',async(calories)=>{
  const {book,single,target}=fixture();single.values.calories=calories;delete single.values.protein;
  const before=clone(book);
  expect(reviewDraftLogging(book,target,new Set([single.id]))[0].state).toBe('needs-attention');
  const result=await prepareDraftLogGroup(book,[single.id],{date:single.date,target});
  expect(result.kind).toBe('nothing-to-log');expect(result.issues).toHaveLength(1);
  expect(book).toEqual(before);
});
it('retains the Meals old-client fence and saved state when logging a Draft afterward',async()=>{
  const {book,single,target}=fixture(),state=ensureNutritionFlow(book,'meals');
  state.promptTemplate='Retained Meals prompt';
  const before=clone(book),result=await prepareDraftLogGroup(book,[single.id],{date:45000,target});
  expect(result.kind).toBe('prepared');if(result.kind!=='prepared')throw Error('Expected the existing Draft fixture to log.');
  expect(result.book.foodCapture!.schema).toBe(3);
  expect(result.book.foodCapture!.mealNutrition).toEqual(before.foodCapture!.mealNutrition);
  expect(draftLogReceipt(result.book,single.id)).toEqual(result.logged[0].receipt);
  expect(()=>validateBook(result.book)).not.toThrow();expect(book).toEqual(before);
});
it('shares the current read-operation Engine and capture context for linked readiness without changing the source',()=>{
  const {book,target,linked,ingredients,master}=fixture(),before=clone(book),engine=new Engine(book),cell=vi.spyOn(engine,'cell');
  const actual=reviewDraftLogging(book,target,new Set([linked.id]),createFoodCaptureContext(book,engine));
  expect(actual).toEqual(reviewDraftLogging(book,target,new Set([linked.id])));
  expect(actual[0].state).toBe('ready');
  expect(cell.mock.calls.some(([sheet])=>sheet===ingredients.id)).toBe(true);
  expect(cell.mock.calls.some(([sheet])=>sheet===master.id)).toBe(true);
  expect(book).toEqual(before);
});
it('refuses a readiness context or destination Engine owned by another workbook',()=>{
  const {book,target}=fixture(),other=clone(book);
  expect(()=>reviewDraftLogging(book,target,undefined,createFoodCaptureContext(other))).toThrow('different workbook');
  expect(()=>nutritionLogDestination(book,target,new Engine(other))).toThrow('different workbook');
});
it.each([
  {reason:'missing consumed quantity',values:{}},
  {reason:'incompatible consumed Unit',values:{amount:'2',unit:'glorp'}},
])('keeps the current linked Ingredient name in attention and group issues for $reason',async({values})=>{
  const {book,linked,target,ingredients}=fixture();linked.values=values;
  const before=clone(book),[review]=reviewDraftLogging(book,target,new Set([linked.id]));
  expect(review).toMatchObject({state:'needs-attention',name:'Invented linked food',issue:expect.stringContaining('compatible finite')});
  expect(book).toEqual(before);
  const source=book.tables.find(table=>table.id===linked.ingredient!.table)!;
  setInput(book,ingredients,linked.ingredient!.row,source.columns.find(column=>column.id==='i-food')!.column,"'Renamed linked food");
  const renamed=clone(book),result=await prepareDraftLogGroup(book,[linked.id],{date:linked.date,target});
  expect(result.kind).toBe('nothing-to-log');
  expect(result.issues).toEqual([expect.objectContaining({id:linked.id,name:'Renamed linked food',message:expect.stringContaining('compatible finite')})]);
  expect(book).toEqual(renamed);
});
it('logs a grams-only linked Draft without treating its displayed reference Unit as captured input',async()=>{
  const {book,linked,target}=fixture(),before=clone(book);
  expect(scaledDraft(book,linked).values.unit).toBe('g');
  const [review]=reviewDraftLogging(book,target,new Set([linked.id]));
  expect(review.state).toBe('ready');
  if(review.state!=='ready')throw Error('Expected the grams-only Draft to be ready.');
  expect(review.values.unit).toBeUndefined();expect(review.values.amount).toBeUndefined();
  const result=await prepare(book,[linked.id]),row=result.logged[0].receipt.target.row;
  expect(masterValue(result.book,row,'weight')).toBe(50);
  expect(masterValue(result.book,row,'calories')).toBe(1);
  expect(result.book.foodCapture!.foods.find(food=>food.id===linked.id)!.values).toEqual({weight:'50'});
  expect(book).toEqual(before);
});
it('logs an explicit Amount using the current inherited reference Unit and retains live consumption calculations',async()=>{
  const {book,linked,ingredients}=fixture(),source=book.tables.find(table=>table.id==='ingredients')!;
  const unit=source.columns.find(column=>column.id==='i-unit')!.column,amount=source.columns.find(column=>column.id==='i-amount')!.column;
  setInput(book,ingredients,linked.ingredient!.row,unit,"'portion");linked.values={amount:'2'};
  const before=clone(book),result=await prepare(book,[linked.id]),row=result.logged[0].receipt.target.row;
  expect(masterValue(result.book,row,'amount')).toBe(2);expect(masterValue(result.book,row,'unit')).toBe('portion');
  expect(masterValue(result.book,row,'weight')).toBe(200);expect(masterValue(result.book,row,'calories')).toBe(4);
  setInput(result.book,result.book.sheets.find(sheet=>sheet.id===ingredients.id)!,linked.ingredient!.row,amount,'2');
  expect(masterValue(result.book,row,'weight')).toBe(100);expect(masterValue(result.book,row,'calories')).toBe(2);
  expect(book).toEqual(before);
});
it.each([false,true])('logs a captured Unit without inventing Amount: linked=%s',async isLinked=>{
  const {book,single,linked,target}=fixture(),food=isLinked?linked:single;
  food.values.unit='g';
  const before=clone(book),[review]=reviewDraftLogging(book,target,new Set([food.id]));
  expect(review.state).toBe('ready');
  const result=await prepare(book,[food.id]),row=result.logged[0].receipt.target.row;
  expect(masterValue(result.book,row,'unit')).toBe('g');
  expect(result.book.foodCapture!.foods.find(item=>item.id===food.id)!.values).toEqual(food.values);
  expect(book).toEqual(before);
});
it('logs a manual Amount without inventing Unit or dropping known Grams',async()=>{
  const {book,single}=fixture();single.values.amount='4';delete single.values.unit;
  const before=clone(book),result=await prepare(book,[single.id]),row=result.logged[0].receipt.target.row;
  expect(masterValue(result.book,row,'amount')).toBe(4);
  expect(masterValue(result.book,row,'unit')).toBeNull();
  expect(result.book.foodCapture!.foods.find(food=>food.id===single.id)!.values).toEqual(single.values);
  expect(book).toEqual(before);
});
it('retains the original Draft and its date, literal fields and identities while preparing one valid native receipt',async()=>{
  const {book,single,master}=fixture();
  single.restaurant='invented-restaurant';single.photos=['invented-photo'];
  captureData(book).restaurants.push({id:single.restaurant,name:'Invented restaurant'});
  captureData(book).photos.push({id:'invented-photo',date:45000,name:'Invented photo',mime:'image/png',bytes:1,digest:'a'.repeat(64)});
  const before=clone(book),result=await prepare(book,[single.id]),entry=result.logged[0];
  expect(result.sourceBook).toBe(book);expect(result.sourceRevision).toBe(7);
  expect(book).toEqual(before);expect(result.book.foodCapture!.foods).toEqual(before.foodCapture!.foods);
  expect(result.book.foodCapture!.photos).toEqual(before.foodCapture!.photos);
  expect(result.book.foodCapture!.selectedDate).toBe(46000);
  expect(entry.receipt.date).toBe(45000);expect(entry.receipt.target.sheet).toBe(master.id);
  expect(masterValue(result.book,entry.receipt.target.row,'notes')).toBe('=Literal notes');
  expect(result.book.foodCapture!.loggedDetails![`master:${entry.receipt.target.row}`]).toEqual({restaurant:'invented-restaurant'});
  expect(result.book.foodCapture!.schema).toBe(2);expect(()=>validateBook(result.book)).not.toThrow();
});
it('uses current linked nutrition and preserves Ingredient bindings and consumption calculations',async()=>{
  const {book,linked,ingredients}=fixture(),source=book.tables.find(table=>table.id==='ingredients')!;
  const calories=source.columns.find(column=>column.id==='i-calories')!.column;
  setInput(book,ingredients,ingredients.rows[1].id,calories,'');
  expect(reviewDraftLogging(book).find(item=>item.id===linked.id)?.state).toBe('ready');
  setInput(book,ingredients,ingredients.rows[1].id,calories,'4');
  const result=await prepare(book,[linked.id]),row=result.logged[0].receipt.target.row;
  expect(masterValue(result.book,row,'calories')).toBe(2);
  const table=result.book.tables.find(table=>table.id==='master')!,sheet=result.book.sheets.find(sheet=>sheet.id===table.sheet)!;
  expect(getCell(sheet,row,table.columns.find(column=>column.id==='m-food')!.column).binding).toEqual({table:'ingredients',row:linked.ingredient!.row,column:'i-food'});
  const changed=result.book.sheets.find(sheet=>sheet.id===ingredients.id)!;
  setInput(result.book,changed,ingredients.rows[1].id,calories,'8');
  expect(masterValue(result.book,row,'calories')).toBe(4);
});
it('preserves explicit manual nutrient overrides together with their retained calculations',async()=>{
  const {book,linked}=fixture();linked.values.calories='9';
  const result=await prepare(book,[linked.id]),row=result.logged[0].receipt.target.row,table=result.book.tables.find(table=>table.id==='master')!;
  const sheet=result.book.sheets.find(sheet=>sheet.id===table.sheet)!,cell=getCell(sheet,row,table.columns.find(column=>column.id==='m-calories')!.column);
  expect(masterValue(result.book,row,'calories')).toBe(9);expect(cell.calculation).toBeDefined();
  expect(result.book.foodCapture!.foods.find(food=>food.id===linked.id)!.values.calories).toBe('9');
});
it.each([false,true])('preserves existing ungrouped or collapsed-day presentation: grouped=%s',async grouped=>{
  const {book,master,single,linked}=fixture(),header=master.rows[1].id;
  if(grouped)master.groups.push({id:'existing-day',axis:'row',kind:'summary',members:[header,master.rows[2].id],collapsed:true,label:'Existing details'});
  const result=await prepare(book,[single.id,linked.id]),sheet=result.book.sheets.find(sheet=>sheet.id===master.id)!;
  expect(result.issues).toEqual([]);expect(result.logged.map(entry=>entry.id)).toEqual([single.id,linked.id]);
  expect(sheet.groups.length).toBe(grouped?1:0);
  if(grouped){expect(sheet.groups[0].collapsed).toBe(true);expect(sheet.groups[0].members).toEqual([header,master.rows[2].id,...result.logged.map(entry=>entry.receipt.target.row)]);}
});
it('creates the captured absent day without advancing the configured next date or adding an unused detail',async()=>{
  const {book,master,single,linked}=fixture();single.date=45001;linked.date=45001;
  master.dayLogging={...masterLogging(book,master).config,nextDate:47000};
  const result=await prepare(book,[single.id,linked.id],45001),sheet=result.book.sheets.find(sheet=>sheet.id===master.id)!;
  const day=masterDayBlocks(result.book,sheet).find(day=>day.date===45001)!;
  expect(day.rows).toHaveLength(3);expect(day.rows.slice(1)).toEqual(result.logged.map(entry=>entry.receipt.target.row));
  expect(sheet.dayLogging!.nextDate).toBe(47000);expect(sheet.groups).toHaveLength(1);
});
it('retains failed foods and logs only ready foods, then treats a serialized retry as already logged',async()=>{
  const {book,single,linked}=fixture();delete linked.values.weight;
  const before=clone(book),result=await prepare(book,[single.id,linked.id]);
  expect(result.logged.map(entry=>entry.id)).toEqual([single.id]);expect(result.issues.map(issue=>issue.id)).toEqual([linked.id]);
  expect(result.book.foodCapture!.foods).toEqual(before.foodCapture!.foods);expect(book).toEqual(before);
  const reloaded:Workbook=JSON.parse(JSON.stringify(result.book)),retry=await prepareDraftLogGroup(reloaded,[single.id,linked.id],{date:45000,target:single.loggingTarget!});
  expect(retry.kind).toBe('nothing-to-log');expect(retry.alreadyLogged.map(entry=>entry.id)).toEqual([single.id]);expect(retry.issues.map(issue=>issue.id)).toEqual([linked.id]);
  expect(reloaded).toEqual(result.book);
});
it('keeps logging bound to stored field and table identities through moves and renames',async()=>{
  const {book,master,ingredients,linked}=fixture();
  rememberIngredients(book);master.mealLog=mealLogConfig(book,master);master.dayLogging=masterLogging(book,master).config;
  for(const table of book.tables){table.name='Renamed '+table.id;table.columns.reverse();for(const column of table.columns)column.name='Renamed '+column.id;}
  master.name='Renamed destination';ingredients.name='Renamed source';master.columns.reverse();ingredients.columns.reverse();
  const result=await prepare(book,[linked.id]),row=result.logged[0].receipt.target.row;
  expect(masterValue(result.book,row,'calories')).toBe(1);expect(masterValue(result.book,row,'food')).toBe('Invented linked food');
});
it('does not redirect a changed captured date or destination, or mark incomplete Multi parts as logged',async()=>{
  const {book,single,linked,target}=fixture();single.date=45001;
  linked.mode='multi';linked.parts=[{id:'one',text:'First invented part'},{id:'two',text:'Second invented part'}];
  const removedTarget={...clone(single),id:'removed-target',date:45000,loggingTarget:{sheet:target.sheet,table:'removed-master'}};
  captureData(book).foods.push(removedTarget);
  const before=clone(book),result=await prepareDraftLogGroup(book,[single.id,linked.id,removedTarget.id],{date:45000,target});
  expect(result.kind).toBe('nothing-to-log');expect(result.issues).toHaveLength(3);expect(book).toEqual(before);
  expect(result.issues.find(issue=>issue.id===removedTarget.id)!.message).toContain('captured destination table');
  expect(draftLogReceipt(book,linked.id)).toBeUndefined();
});
it('snapshots before hashing yields and exposes the revision needed to reject stale publication',async()=>{
  const {book,single}=fixture(),before=clone(single.values),pending=prepare(book,[single.id]);
  single.values.food='Newer edit';book.revision++;
  const result=await pending,row=result.logged[0].receipt.target.row;
  expect(result.sourceBook).toBe(book);expect(result.sourceRevision).not.toBe(book.revision);
  expect(result.book.foodCapture!.foods.find(food=>food.id===single.id)!.values).toEqual(before);
  expect(masterValue(result.book,row,'food')).toBe(before.food);expect(single.values.food).toBe('Newer edit');
});
it('coalesces actual independent new-day preparations for two different Drafts',async()=>{
  const {book,single}=fixture(),second={...clone(single),id:'second',values:{...single.values,food:'Invented second',calories:'20'}};
  single.date=45001;second.date=45001;captureData(book).foods.push(second);
  const left=await prepare(book,[single.id],45001),right=await prepare(book,[second.id],45001);
  const merged=mergeSyncWorkbooks(book,left.book,right.book);
  expect(merged.conflicts).toEqual([]);expect(()=>validateBook(merged.local)).not.toThrow();
  const sheet=merged.local.sheets.find(sheet=>sheet.id===single.loggingTarget!.sheet)!;
  const days=masterDayBlocks(merged.local,sheet).filter(day=>day.date===45001);
  expect(days).toHaveLength(1);expect(days[0].rows).toHaveLength(3);
  expect(masterValue(merged.local,days[0].header,'calories')).toBe(30);
});
it('rejects duplicate or sparse selection before changing any workbook state',async()=>{
  const {book,single,target}=fixture(),before=clone(book);
  await expect(prepareDraftLogGroup(book,[single.id,single.id],{date:45000,target})).rejects.toThrow('distinct Draft');
  await expect(prepareDraftLogGroup(book,new Array<string>(1),{date:45000,target})).rejects.toThrow('valid Draft identities');
  expect(book).toEqual(before);
});
it('preserves the existing converter row-writing and source-removal behavior through the shared helper',()=>{
  const {book,single,linked}=fixture(),batch=newNutritionBatch(book,[45000],'Synthetic regression request');
  for(const item of batch.items)item.selected=item.kind==='draft'&&item.source.row===single.id;
  batch.generated=true;captureData(book).builder=batch;
  const item=batch.items.find(item=>item.selected)!;
  const review:ConverterReview={batch:batch.id,rows:[{id:item.id,name:item.name,weight:'',amount:'',unit:'',calories:'10',protein:'1',fat:'1',carbs:'1',sugar:'1',sodium:'1'}],choices:{},removeDescription:false};
  const before=clone(book),result=prepareNutritionApply(book,batch,review),entry=result.receipt.entries.find(entry=>entry.kind==='draft')!;
  expect(book).toEqual(before);expect(masterValue(result.book,entry.target.row,'calories')).toBe(10);
  expect(masterValue(result.book,entry.target.row,'notes')).toBe('=Literal notes');
  expect(result.book.foodCapture!.foods.map(food=>food.id)).toEqual([linked.id]);
});
it('coalesces repeated actual preparations of the same Draft and absent day',async()=>{
  const {book,single}=fixture();single.date=45001;
  const left=await prepare(book,[single.id],45001),right=await prepare(clone(book),[single.id],45001);
  expect(left.logged).toEqual(right.logged);
  const merged=mergeSyncWorkbooks(book,left.book,right.book);
  expect(merged.conflicts).toEqual([]);expect(()=>validateBook(merged.local)).not.toThrow();
  const sheet=merged.local.sheets.find(sheet=>sheet.id===single.loggingTarget!.sheet)!;
  const day=masterDayBlocks(merged.local,sheet).find(day=>day.date===45001)!;
  expect(day.rows).toHaveLength(2);expect(masterValue(merged.local,day.header,'calories')).toBe(10);
});
it('discards the private new-day preparation if a later food identity collides',async()=>{
  const {book,single,linked,target}=fixture();single.date=45001;linked.date=45001;
  const probe=await prepare(book,[linked.id],45001),collision=blankSheet('Unrelated',1,1);
  collision.rows[0].id=probe.logged[0].receipt.target.row;book.sheets.push(collision);
  expect(()=>validateBook(book)).not.toThrow();
  const before=clone(book);
  await expect(prepareDraftLogGroup(book,[single.id,linked.id],{date:45001,target})).rejects.toThrow();
  expect(book).toEqual(before);expect(draftLogReceipt(book,single.id)).toBeUndefined();
  expect(masterDayBlocks(book,book.sheets[0]).some(day=>day.date===45001)).toBe(false);
});
it('logs a complete manual Multi as one whole aggregate without consuming its original parts',async()=>{
  const {book,single}=fixture(),multi={...clone(single),id:'multi',mode:'multi' as const,values:{...single.values,food:'First invented part\nSecond invented part'},parts:[{id:'part-a',text:'First invented part'},{id:'part-b',text:'Second invented part'}]};
  captureData(book).foods.push(multi);
  const before=clone(multi),result=await prepare(book,[multi.id]);
  expect(result.logged).toHaveLength(1);expect(result.issues).toEqual([]);
  expect(result.book.foodCapture!.foods.find(food=>food.id===multi.id)).toEqual(before);
  expect(masterValue(result.book,result.logged[0].receipt.target.row,'food')).toBe(multi.values.food);
  expect(draftLogReceipt(result.book,multi.id)).toBeDefined();
  expect(draftLogReceipt(result.book,'part-a')).toBeUndefined();expect(draftLogReceipt(result.book,'part-b')).toBeUndefined();
});

async function publisherFixture(){
  const data=fixture();
  Object.defineProperty(globalThis,'indexedDB',{value:new IDBFactory(),configurable:true,writable:true});
  Object.defineProperty(globalThis,'IDBKeyRange',{value:IDBKeyRange,configurable:true,writable:true});
  const store=await Store.open('synthetic-draft-publication');
  const initial=await store.save(data.book,0,'Synthetic source',false,undefined,{undoHistory:{undo:[],redo:[]}});
  let live:DraftLogPublicationSource={book:data.book,engine:new Engine(data.book),version:initial.version,generation:11,undoHistory:{undo:[],redo:[]}};
  const save=vi.fn<DraftLogPublisher['save']>((book,expected,label,history)=>store.save(book,expected,label,false,undefined,{undoHistory:history}));
  const adopt=vi.fn<DraftLogPublisher['adopt']>((book,saved,history)=>{live={book,engine:new Engine(book),version:saved.version,generation:live.generation+1,undoHistory:history};});
  const host={current:()=>live,save,adopt} satisfies DraftLogPublisher;
  return{...data,store,host,save,adopt,get live(){return live;},set live(value:DraftLogPublicationSource){live=value;},
    saveSource:async()=>{
      live.book.revision++;
      const saved=await store.save(live.book,live.version,'Synthetic source edit',false,undefined,{undoHistory:live.undoHistory});
      live={...live,version:saved.version,engine:new Engine(live.book)};
    },
  };
}
it.each([false,true])('publishes the row, receipt and native Undo together before acknowledging a logged Draft: Raw=%s',async raw=>{
  const context=await publisherFixture();
  if(raw){context.single.values.raw='TRUE';await context.saveSource();}
  const before=clone(context.book);
  try{
    const result=await publishDraftLogGroup(context.host,[context.single.id],{date:45000,target:context.target});
    const saved=(await context.store.load())!,history=(await context.store.undoHistory(saved.version,saved.book.id))!;
    expect(result.logged).toHaveLength(1);expect(result.issues).toEqual([]);
    expect(context.save).toHaveBeenCalledOnce();expect(context.adopt).toHaveBeenCalledOnce();
    expect(context.book).toEqual(before);expect(saved.book).toEqual(context.live.book);
    expect(saved.book.revision).toBe(before.revision+1);expect(context.live.version).toBe(saved.version);
    expect(history).toEqual(context.live.undoHistory);expect(history.undo).toHaveLength(1);
    const undone=applyUndo(saved.book,history.undo[0]);
    expect(undone.book.foodCapture).toEqual(before.foodCapture);
    expect(undone.book.tables).toEqual(before.tables);expect(undone.book.sheets).toEqual(before.sheets);
    expect(undone.book.revision).toBe(saved.book.revision);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(saved.book);
    const retry=await publishDraftLogGroup(context.host,[context.single.id],{date:45000,target:context.target});
    expect(retry.logged).toEqual([]);expect(retry.alreadyLogged).toHaveLength(1);
    expect(context.save).toHaveBeenCalledOnce();expect((await context.store.load())!.version).toBe(saved.version);
  }finally{context.store.close();}
});
it.each(['revision','generation','object','version'] as const)('rejects a changed live %s during asynchronous preparation before any save',async changed=>{
  const context=await publisherFixture();
  try{
    const pending=publishDraftLogGroup(context.host,[context.single.id],{date:45000,target:context.target});
    if(changed==='revision')context.book.revision++;
    if(changed==='generation')context.live={...context.live,generation:context.live.generation+1};
    if(changed==='object'){const book=clone(context.book);context.live={...context.live,book,engine:new Engine(book)};}
    if(changed==='version')context.live={...context.live,version:context.live.version+1};
    await expect(pending).rejects.toThrow('Draft logging source changed');
    expect(context.save).not.toHaveBeenCalled();expect(context.adopt).not.toHaveBeenCalled();
    expect(draftLogReceipt(context.live.book,context.single.id)).toBeUndefined();
    expect(draftLogReceipt((await context.store.load())!.book,context.single.id)).toBeUndefined();
  }finally{context.store.close();}
});
it('does not save or acknowledge an all-unready group',async()=>{
  const context=await publisherFixture();
  try{
    context.single.values.calories='invalid';await context.saveSource();
    const before=clone((await context.store.load())!);
    const result=await publishDraftLogGroup(context.host,[context.single.id],{date:45000,target:context.target});
    expect(result.logged).toEqual([]);expect(result.issues).toEqual([expect.objectContaining({id:context.single.id,name:context.single.values.food})]);
    expect(context.save).not.toHaveBeenCalled();expect(context.adopt).not.toHaveBeenCalled();
    expect(await context.store.load()).toEqual(before);
  }finally{context.store.close();}
});
it('acknowledges only durable ready entries while retaining named failures and every original Draft',async()=>{
  const context=await publisherFixture();
  try{
    context.single.values.calories='invalid';await context.saveSource();
    const originals=clone(context.book.foodCapture!.foods);
    const result=await publishDraftLogGroup(context.host,[context.single.id,context.linked.id],{date:45000,target:context.target});
    expect(result.logged.map(entry=>entry.id)).toEqual([context.linked.id]);
    expect(result.issues.map(issue=>issue.id)).toEqual([context.single.id]);
    const saved=(await context.store.load())!;
    expect(saved.book.foodCapture!.foods).toEqual(originals);
    expect(draftLogReceipt(saved.book,context.single.id)).toBeUndefined();
    expect(draftLogReceipt(saved.book,context.linked.id)).toEqual(result.logged[0].receipt);
  }finally{context.store.close();}
});
it.each([false,true])('rolls back both the native saved book and history when the Undo write aborts their transaction: Raw=%s',async raw=>{
  const context=await publisherFixture();
  if(raw){context.single.values.raw='TRUE';await context.saveSource();}
  const before=(await context.store.load())!,originalPut=IDBObjectStore.prototype.put;
  const failure=new DOMException('Synthetic Undo quota failure','QuotaExceededError');
  const put=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:InstanceType<typeof IDBObjectStore>,...args:Parameters<typeof originalPut>){
    if(this.name==='state'&&args[1]==='undo')throw failure;
    return originalPut.apply(this,args);
  });
  try{
    await expect(publishDraftLogGroup(context.host,[context.single.id],{date:45000,target:context.target})).rejects.toBe(failure);
    expect(context.adopt).not.toHaveBeenCalled();expect(await context.store.load()).toEqual(before);
    expect(await context.store.undoHistory(before.version,before.book.id)).toEqual({undo:[],redo:[]});
    expect(draftLogReceipt(context.live.book,context.single.id)).toBeUndefined();
  }finally{put.mockRestore();context.store.close();}
});
it('honors the real native Store version fence without replacing another tab or the live source',async()=>{
  const context=await publisherFixture();
  try{
    const other=clone(context.book);other.title='Synthetic other tab';
    const saved=await context.store.save(other,context.live.version,'Synthetic other tab save');
    await expect(publishDraftLogGroup(context.host,[context.single.id],{date:45000,target:context.target})).rejects.toThrow('Another tab changed');
    expect(context.adopt).not.toHaveBeenCalled();expect(await context.store.load()).toEqual(saved);
    expect(context.live.book).toBe(context.book);expect(draftLogReceipt(context.book,context.single.id)).toBeUndefined();
  }finally{context.store.close();}
});
it('reports a committed-but-unpublished result rather than overwriting edits changed during the save',async()=>{
  const context=await publisherFixture(),persist=context.save.getMockImplementation()!;
  context.save.mockImplementationOnce(async(...args)=>{const saved=await persist(...args);context.live={...context.live,generation:context.live.generation+1};return saved;});
  try{
    const error=await publishDraftLogGroup(context.host,[context.single.id],{date:45000,target:context.target}).catch((error:unknown)=>error);
    expect(error).toBeInstanceOf(DraftLogSavedButUnpublished);
    if(!(error instanceof DraftLogSavedButUnpublished))throw Error('Expected a saved publication failure.');
    expect(context.adopt).not.toHaveBeenCalled();expect(context.live.book).toBe(context.book);
    expect(draftLogReceipt(context.book,context.single.id)).toBeUndefined();
    expect(draftLogReceipt((await context.store.load())!.book,context.single.id)).toBeDefined();
    expect(error.saved.version).toBe((await context.store.load())!.version);
  }finally{context.store.close();}
});
it('does not misreport a failed host adoption as an unsaved transaction',async()=>{
  const context=await publisherFixture(),failure=Error('Synthetic display failure');
  context.adopt.mockImplementationOnce(()=>{throw failure;});
  try{
    const error=await publishDraftLogGroup(context.host,[context.single.id],{date:45000,target:context.target}).catch((error:unknown)=>error);
    expect(error).toBeInstanceOf(DraftLogSavedButUnpublished);
    if(!(error instanceof DraftLogSavedButUnpublished))throw Error('Expected a saved publication failure.');
    expect(error.cause).toBe(failure);
    expect(draftLogReceipt(error.saved.book,context.single.id)).toBeDefined();
    expect(draftLogReceipt((await context.store.load())!.book,context.single.id)).toBeDefined();
    expect(context.live.book).toBe(context.book);
  }finally{context.store.close();}
});
it('prepares the same retained native rows through the no-Worker codec fallback without transporting a source book',async()=>{
  const {book,single,linked,target}=fixture(),before=clone(book),scope={date:45000,target};
  vi.stubGlobal('Worker',undefined);
  try{
    const expected=await prepareDraftLogGroup(book,[single.id,linked.id],scope),wire=await prepareDraftLogWithWorker(book,[single.id,linked.id],scope);
    expect(wire).not.toHaveProperty('sourceBook');expect(wire.sourceRevision).toBe(before.revision);
    expect(wire.kind).toBe('prepared');expect(expected.kind).toBe('prepared');
    if(wire.kind!=='prepared'||expected.kind!=='prepared')throw Error('Expected native prepared logging rows.');
    expect(wire.book).toEqual(expected.book);expect(wire.logged).toEqual(expected.logged);
    expect(book).toEqual(before);
  }finally{vi.unstubAllGlobals();}
});
it('does not construct a Worker or clone the full source for an all-unready selected group',async()=>{
  const {book,single,target}=fixture();single.values.calories='invalid';
  const before=clone(book),worker=vi.fn(function(){throw Error('No Worker should be constructed.');}),copy=vi.spyOn(globalThis,'structuredClone');
  vi.stubGlobal('Worker',worker);
  try{
    const result=await prepareDraftLogWithWorker(book,[single.id],{date:45000,target});
    expect(result.kind).toBe('nothing-to-log');expect(result.issues).toEqual([expect.objectContaining({id:single.id,name:single.values.food})]);
    expect(result).not.toHaveProperty('sourceBook');expect(result).not.toHaveProperty('book');
    expect(worker).not.toHaveBeenCalled();expect(copy.mock.calls.some(([value])=>value===book)).toBe(false);expect(book).toEqual(before);
  }finally{copy.mockRestore();vi.unstubAllGlobals();}
});
it('rejects malformed worker envelopes and Draft variants immediately without retrying or leaving a timeout',async()=>{
  const {book,single,target}=fixture(),before=clone(book),scope={date:45000,target};
  const base={sourceRevision:book.revision,issues:[],alreadyLogged:[]};
  class ReplyWorker{
    static reply:unknown;static instances:ReplyWorker[]=[];
    onmessage:((event:MessageEvent)=>void)|null=null;
    terminate=vi.fn();
    postMessage=vi.fn(()=>this.onmessage?.(new MessageEvent('message',{data:ReplyWorker.reply})));
    constructor(){ReplyWorker.instances.push(this);}
  }
  vi.useFakeTimers();vi.stubGlobal('Worker',ReplyWorker);
  try{
    for(const reply of [null,undefined,{},[],{error:3},{error:''},{value:undefined,error:'Conflicting envelope'},
      {value:undefined},{value:{...base,kind:'unknown'}},{value:{...base,kind:'nothing-to-log',sourceBook:book}},
      {value:{...base,kind:'prepared',book,logged:[]}},{value:{...base,kind:'prepared',book,logged:[{id:single.id,name:'Invented',receipt:null}]}}]){
      ReplyWorker.reply=reply;
      await expect(prepareDraftLogWithWorker(book,[single.id],scope)).rejects.toThrow(/Workbook processing returned (an invalid|invalid Draft)/);
      const worker=ReplyWorker.instances.at(-1)!;
      expect(worker.postMessage).toHaveBeenCalledTimes(1);expect(worker.terminate).toHaveBeenCalledTimes(1);expect(vi.getTimerCount()).toBe(0);
    }
    expect(ReplyWorker.instances).toHaveLength(12);expect(book).toEqual(before);
  }finally{vi.useRealTimers();vi.unstubAllGlobals();}
});
it('accepts valid worker variants and falsy legacy results while ignoring late events after one cleanup',async()=>{
  const {book,single,target}=fixture(),prepared=await prepareDraftLogGroup(book,[single.id],{date:45000,target});
  const {sourceBook,...wire}=prepared;
  class ReplyWorker{
    static reply:unknown;static instances:ReplyWorker[]=[];
    onmessage:((event:MessageEvent)=>void)|null=null;
    onerror:((event:{message:string})=>void)|null=null;
    onmessageerror:((event:MessageEvent)=>void)|null=null;
    terminate=vi.fn();
    postMessage=vi.fn(()=>{
      this.onmessage?.(new MessageEvent('message',{data:ReplyWorker.reply}));
      this.onmessage?.(new MessageEvent('message',{data:null}));
      this.onerror?.({message:'Late error'});
      this.onmessageerror?.(new MessageEvent('messageerror'));
    });
    constructor(){ReplyWorker.instances.push(this);}
  }
  vi.useFakeTimers();vi.stubGlobal('Worker',ReplyWorker);
  try{
    for(const value of [wire,{sourceRevision:book.revision,issues:[],alreadyLogged:[],kind:'nothing-to-log'}]){
      ReplyWorker.reply={value};const pending=prepareDraftLogWithWorker(book,[single.id],{date:45000,target});
      await vi.runOnlyPendingTimersAsync();await expect(pending).resolves.toEqual(value);
    }
    for(const value of [false,undefined]){
      ReplyWorker.reply={value};const pending=runSyncCodec({kind:'equal',local:book,remote:book});
      await vi.runOnlyPendingTimersAsync();await expect(pending).resolves.toBe(value);
    }
    ReplyWorker.reply={error:'Explicit native preparation failure'};
    await expect(prepareDraftLogWithWorker(book,[single.id],{date:45000,target})).rejects.toThrow('Explicit native preparation failure');
    for(const worker of ReplyWorker.instances){expect(worker.terminate).toHaveBeenCalledTimes(1);expect(worker.postMessage).toHaveBeenCalledTimes(1);}
    expect(vi.getTimerCount()).toBe(0);
  }finally{vi.useRealTimers();vi.unstubAllGlobals();}
});
it('awaits actual worker-entry async results before posting cloneable data and reports preparation failures',async()=>{
  const {book,single,target}=fixture();
  const scope:{onmessage?:((event:MessageEvent<SyncCodecMessage>)=>void|Promise<void>);postMessage:ReturnType<typeof vi.fn<(message:{value?:unknown;error?:string})=>void>>}={
    postMessage:vi.fn(message=>{structuredClone(message);}),
  };
  vi.stubGlobal('self',scope);
  try{
    await import('../src/sync-codec-worker');
    await scope.onmessage!(new MessageEvent('message',{data:{kind:'complete',request:{kind:'capture',book}} satisfies SyncCodecMessage}));
    expect(scope.postMessage.mock.calls).toEqual([[{value:book}]]);scope.postMessage.mockClear();
    await scope.onmessage!(new MessageEvent('message',{data:{kind:'complete',request:{kind:'draft-log-prepare',book,ids:[single.id],scope:{date:45000,target}}} satisfies SyncCodecMessage}));
    expect(scope.postMessage).toHaveBeenCalledTimes(1);
    const result=scope.postMessage.mock.calls[0][0];expect(result).not.toHaveProperty('error');
    expect(result.value).toMatchObject({kind:'prepared',sourceRevision:book.revision,logged:[{id:single.id}]});expect(result.value).not.toHaveProperty('sourceBook');
    scope.postMessage.mockClear();
    await scope.onmessage!(new MessageEvent('message',{data:{kind:'complete',request:{kind:'draft-log-prepare',book,ids:[],scope:{date:45000,target}}} satisfies SyncCodecMessage}));
    expect(scope.postMessage.mock.calls).toEqual([[{error:'Select at least one distinct Draft to log.'}]]);
  }finally{vi.unstubAllGlobals();}
});
it('publishes the worker-shaped preparation through one native save with coupled durable Undo and no live source replacement',async()=>{
  const context=await publisherFixture(),before=clone(context.book);
  vi.stubGlobal('Worker',undefined);const host:DraftLogPublisher={...context.host,prepare:prepareDraftLogWithWorker};
  try{
    const result=await publishDraftLogGroup(host,[context.single.id],{date:45000,target:context.target}),saved=(await context.store.load())!;
    expect(result.logged).toHaveLength(1);expect(context.save).toHaveBeenCalledTimes(1);expect(context.adopt).toHaveBeenCalledTimes(1);
    expect(saved.book).toEqual(context.live.book);expect(draftLogReceipt(saved.book,context.single.id)).toEqual(result.logged[0].receipt);
    expect(await context.store.undoHistory(saved.version,saved.book.id)).toEqual(context.live.undoHistory);
    expect(context.book).toEqual(before);expect(draftLogReceipt(context.book,context.single.id)).toBeUndefined();
  }finally{context.store.close();vi.unstubAllGlobals();}
});
it('retains the original live generation fence across worker-shaped async preparation',async()=>{
  const context=await publisherFixture(),saved=await context.store.load();
  vi.stubGlobal('Worker',undefined);
  const host:DraftLogPublisher={...context.host,prepare:async(...args)=>{const wire=await prepareDraftLogWithWorker(...args);context.live={...context.live,generation:context.live.generation+1};return wire;}};
  try{
    await expect(publishDraftLogGroup(host,[context.single.id],{date:45000,target:context.target})).rejects.toThrow('source changed');
    expect(context.save).not.toHaveBeenCalled();expect(context.adopt).not.toHaveBeenCalled();expect(await context.store.load()).toEqual(saved);
  }finally{context.store.close();vi.unstubAllGlobals();}
});
