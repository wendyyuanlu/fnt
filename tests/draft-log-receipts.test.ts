import {expect,it} from 'vitest';
import {appendNewFood,captureData,changedLinkedNutritionIntents,changedNutritionSnapshots,draftLogReceipt,linkedNutritionIntents,newNutritionBatch,nutritionCandidates,validateFoodCapture,type DraftFood} from '../src/food-capture';
import {blankSheet,clone,key,setInput,type Workbook} from '../src/model';
import {prepareNutritionApply,preflightNutritionApply} from '../src/nutrition-apply';
import type {ConverterReview} from '../src/nutrition-converter';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {validateBook} from '../src/storage';
import {mergeSyncWorkbooks} from '../src/sync-merge';
import {capturedBatch} from './nutrition-captured-fixture';

function fixture(){
  const fields={food:'Ingredients',weight:'Serving (g)',amount:'Conversion Amount',unit:'Conversion Unit',calories:'Calories',protein:'Protein',fat:'Fat',carbs:'Carbs',sugar:'Sugar',sodium:'Sodium'};
  const sheet=blankSheet('Ingredients',2,Object.keys(fields).length),book:Workbook={schema:1,id:'book',title:'Synthetic receipt contract',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  const columns=Object.entries(fields).map(([field,name],i)=>({id:field,column:sheet.columns[i].id,name}));
  book.tables.push({id:'ingredients',name:'Ingredients',sheet:sheet.id,header:sheet.rows[0].id,rows:[sheet.rows[1].id],columns});
  for(const column of columns)setInput(book,sheet,sheet.rows[1].id,column.column,column.id==='food'?'Invented Ingredient':column.id==='unit'?'g':column.id==='weight'?'100':column.id==='amount'?'1':'2');
  const masterFields={date:'Date',marker:'isDay',label:'Weight',food:'Food',weight:'Amount (g)',amount:'Amount',unit:'Unit',calories:'Calories',protein:'Protein',fat:'Fat',carbs:'Carbs',sugar:'Sugar',sodium:'Sodium',notes:'Notes'};
  const master=blankSheet('Master',3,Object.keys(masterFields).length);
  const masterColumns=Object.entries(masterFields).map(([field,name],i)=>({id:'m-'+field,column:master.columns[i].id,name}));
  book.sheets.push(master);book.tables.push({id:'master',name:'Master',sheet:master.id,header:master.rows[0].id,rows:master.rows.slice(1).map(row=>row.id),columns:masterColumns});
  for(const column of masterColumns)setInput(book,master,master.rows[0].id,column.column,column.name);
  master.cells[key(master.rows[1].id,masterColumns[0].column)]={value:45000};
  master.cells[key(master.rows[1].id,masterColumns[1].column)]={value:true};
  master.cells[key(master.rows[1].id,masterColumns[2].column)]={value:'x'};
  master.cells[key(master.rows[2].id,masterColumns[0].column)]={value:45000};
  master.cells[key(master.rows[2].id,masterColumns[1].column)]={value:false};
  master.cells[key(master.rows[2].id,masterColumns[3].column)]={value:'Existing invented food'};
  const linked:DraftFood={id:'linked-draft',date:45000,mode:'ingredient',values:{weight:'50'},parts:[],photos:[],ingredient:{table:'ingredients',row:sheet.rows[1].id},loggingTarget:{sheet:master.id,table:'master'}};
  const single:DraftFood={id:'single-draft',date:45000,mode:'single',values:{food:'Invented aggregate',weight:'50',calories:'1',protein:'1',fat:'1',carbs:'1',sugar:'1',sodium:'1'},parts:[],photos:[],loggingTarget:{...linked.loggingTarget!}};
  captureData(book).foods.push(single,linked);
  return{book,single,linked,master};
}
const receipt=(row='historical-row')=>({date:45000,target:{sheet:'historical-sheet',table:'historical-table',row}});
function mark(book:Workbook,food:string,row?:string){
  Object.assign(captureData(book),{schema:2,draftLogs:{...book.foodCapture?.draftLogs,['draft.'+food]:receipt(row)}});
}
it('keeps legacy captures unchanged and accepts historical receipts only behind the old-writer version fence',()=>{
  const {book}=fixture(),before=clone(book.foodCapture);
  expect(draftLogReceipt(book,'single-draft')).toBeUndefined();expect(book.foodCapture).toEqual(before);
  mark(book,'single-draft');
  expect(()=>validateBook(book)).not.toThrow();
  const downgraded={...book.foodCapture,schema:1};
  expect(()=>validateFoodCapture(downgraded)).toThrow('Invalid Draft log receipts');
  expect(()=>validateFoodCapture({...book.foodCapture,schema:3})).toThrow();
});
it.each([
  ['wrong-key',receipt()],
  ['draft.',receipt()],
  ['draft.food',{...receipt(),date:0}],
  ['draft.food',{...receipt(),date:2958466}],
  ['draft.food',{...receipt(),date:1.5}],
  ['draft.food',{...receipt(),target:undefined}],
  ['draft.food',{...receipt(),target:{...receipt().target,row:''}}],
  ['draft.food',{...receipt(),target:{...receipt().target,row:'not:a:row'}}],
  ['draft.food',{...receipt(),extra:'unversioned field'}],
] as const)('rejects malformed or unversioned receipt data: %s', (key,entry)=>{
  const {book}=fixture(),value={...captureData(book),schema:2,draftLogs:{[key]:entry}};
  expect(()=>validateFoodCapture(value)).toThrow('Invalid Draft log receipt');
});
it('rejects two Drafts claiming the same target while accepting separate historical targets',()=>{
  const {book}=fixture();mark(book,'a');
  mark(book,'b');
  expect(()=>validateFoodCapture(book.foodCapture)).toThrow('Duplicate Draft log target');
  book.foodCapture!.draftLogs!['draft.b'].target.table='another-table-at-the-same-physical-row';
  expect(()=>validateFoodCapture(book.foodCapture)).toThrow('Duplicate Draft log target');
  mark(book,'b','another-historical-row');
  expect(()=>validateFoodCapture(book.foodCapture)).not.toThrow();
});
it('excludes retained whole Drafts from fresh and appended converter selection, including every Multi part',()=>{
  const {book,single,linked}=fixture();
  const multi:DraftFood={...clone(single),id:'multi-draft',mode:'multi',parts:[{id:'part-a',text:'Invented first part'},{id:'part-b',text:'Invented second part'}]};
  captureData(book).foods.push(multi);
  const batch=capturedBatch(newNutritionBatch(book,[45000],'Synthetic request'));
  expect(batch.items.filter(item=>item.kind==='draft').map(item=>item.source.row)).toEqual([single.id,multi.id,multi.id]);
  expect(linkedNutritionIntents(book,[45000]).map(intent=>intent.source.row)).toEqual([linked.id]);
  mark(book,single.id);mark(book,multi.id,'multi-target');mark(book,linked.id,'linked-target');
  const before=clone(book);
  expect(nutritionCandidates(book,[45000]).filter(item=>item.kind==='draft')).toEqual([]);
  expect(linkedNutritionIntents(book,[45000])).toEqual([]);
  const appended={...clone(batch),items:batch.items.filter(item=>item.kind!=='draft'),linkedIntents:[]};
  expect(appendNewFood(book,appended)).toBe(0);
  expect(appended.items.some(item=>item.kind==='draft')).toBe(false);expect(appended.linkedIntents).toEqual([]);
  expect(changedNutritionSnapshots(book,batch).length).toBeGreaterThan(0);
  expect(changedLinkedNutritionIntents(book,batch)).toEqual(batch.linkedIntents!.map(intent=>intent.key));
  expect(book).toEqual(before);
});
it.each([false,true])('blocks a stale linked conversion without claiming a deleted original exists: deleted=%s',deleted=>{
  const {book,linked}=fixture(),batch=newNutritionBatch(book,[45000],'Synthetic request');
  batch.items.forEach(item=>item.selected=false);captureData(book).builder=batch;
  const review:ConverterReview={batch:batch.id,rows:[],choices:{},linkedChoices:{[batch.linkedIntents![0].key]:{include:true}},removeDescription:false};
  expect(preflightNutritionApply(book,batch,review).issues).toEqual([]);
  mark(book,linked.id);
  if(deleted)captureData(book).foods=captureData(book).foods.filter(food=>food.id!==linked.id);
  const before=clone(book);
  const message='This Draft has already been logged. This captured result cannot log or remove it again.',preflight=preflightNutritionApply(book,batch,review);
  expect(preflight.plan.linked).toEqual([]);expect(preflight.issues.some(issue=>issue.message===message)).toBe(true);
  expect(()=>prepareNutritionApply(book,batch,review)).toThrow(message);
  expect(book).toEqual(before);expect(book.foodCapture!.foods.find(food=>food.id===linked.id)).toEqual(deleted?undefined:linked);
});
it.each([false,true])('blocks a stale unlinked conversion without claiming a deleted original exists: deleted=%s',deleted=>{
  const {book,single,master}=fixture(),batch=newNutritionBatch(book,[45000],'Synthetic request');
  batch.generated=true;
  for(const item of batch.items)item.selected=item.kind==='draft'&&item.source.row===single.id;
  captureData(book).builder=batch;
  const item=batch.items.find(item=>item.selected)!;
  const review:ConverterReview={batch:batch.id,rows:[{id:item.id,name:item.name,weight:'',amount:'',unit:'',calories:'1',protein:'1',fat:'1',carbs:'1',sugar:'1',sodium:'1'}],choices:{},removeDescription:true};
  expect(preflightNutritionApply(book,batch,review).issues).toEqual([]);
  mark(book,single.id);
  if(deleted)captureData(book).foods=captureData(book).foods.filter(food=>food.id!==single.id);
  const before=clone(book),rows=[...book.tables.find(table=>table.sheet===master.id)!.rows];
  const message='This Draft has already been logged. This captured result cannot log or remove it again.';
  expect(preflightNutritionApply(book,batch,review).issues.some(issue=>issue.item===item.id&&issue.message===message)).toBe(true);
  expect(()=>prepareNutritionApply(book,batch,review)).toThrow(message);
  expect(book).toEqual(before);expect(book.tables.find(table=>table.sheet===master.id)!.rows).toEqual(rows);
  expect(book.foodCapture!.foods.find(food=>food.id===single.id)).toEqual(deleted?undefined:single);
});
it('preserves independent receipt keys through native sync merge and structural history without resurrecting deleted targets',()=>{
  const {book}=fixture(),local=clone(book),remote=clone(book);
  mark(local,'single-draft');mark(remote,'linked-draft','other-target');
  const merged=mergeSyncWorkbooks(book,local,remote);
  expect(merged.conflicts).toEqual([]);
  for(const result of [merged.local,merged.remote]){
    expect(draftLogReceipt(result,'single-draft')).toEqual(receipt());
    expect(draftLogReceipt(result,'linked-draft')).toEqual(receipt('other-target'));
    expect(()=>validateBook(result)).not.toThrow();
  }
  const undone=applyUndo(merged.local,structuralUndo(book,merged.local));
  expect(undone.book.foodCapture).toEqual(book.foodCapture);
  expect(applyUndo(undone.book,undone.inverse).book.foodCapture).toEqual(merged.local.foodCapture);
  const deleted=clone(merged.local);deleted.foodCapture!.foods=[];
  expect(()=>validateBook(deleted)).not.toThrow();
  expect(draftLogReceipt(deleted,'single-draft')).toEqual(receipt());
});
it('keeps prototype-like Draft IDs as ordinary namespaced receipt identities',()=>{
  const {book}=fixture(),base=clone(book),remote=clone(book);mark(book,'__proto__');mark(remote,'constructor','other-target');
  expect(draftLogReceipt(book,'__proto__')).toEqual(receipt());
  expect(draftLogReceipt(remote,'constructor')).toEqual(receipt('other-target'));
  expect(draftLogReceipt(book,'prototype')).toBeUndefined();
  const merged=mergeSyncWorkbooks(base,book,remote);
  expect(merged.conflicts).toEqual([]);
  for(const result of [merged.local,merged.remote]){
    expect(draftLogReceipt(result,'__proto__')).toEqual(receipt());
    expect(draftLogReceipt(result,'constructor')).toEqual(receipt('other-target'));
    expect(()=>validateBook(result)).not.toThrow();
  }
});
