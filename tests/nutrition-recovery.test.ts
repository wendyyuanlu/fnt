import 'fake-indexeddb/auto';
import {describe,expect,it} from 'vitest';
import {syntheticConverterBook} from './converter-polish-fixture';
import {chooseNutritionTemplate,ensureNutritionFlow,generateNutritionPrompt,newNutritionBatch,nutritionCandidates,recordNutritionTemplateSelection,validateFoodCapture} from '../src/food-capture';
import {converterFields,converterLabels,mapNutritionTable,parseNutritionTable} from '../src/nutrition-table';
import {converterReview,importTableReview,newConverterState,validateConverterState,type NutritionRecoveryDraft} from '../src/nutrition-converter';
import {nutritionRecoveryCandidates,nutritionRecoveryDestinations,prepareNutritionRecovery,recoveredNutritionTable,stageNutritionRecovery} from '../src/nutrition-recovery';
import {nutritionRequestBatch,resolveNutritionResponseBatch,resolveNutritionRequestTargets,stageNutritionRequestReview} from '../src/nutrition-requests';
import {prepareCertifiedNutritionApply,prepareNutritionApply,validateConverterReceipt} from '../src/nutrition-apply';
import {prepareFreeformNutritionItems} from '../src/nutrition-freeform-request';
import type {NutritionFreeformInputs} from '../src/food-capture';
import {Store} from '../src/storage';
import {uid} from '../src/model';
import type {History} from '../src/undo-history';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {mealFormulaFixture} from './fixtures/meals-formula-update';

const csv=(ids=['lost-item'],batch='lost-batch')=>(batch?`Batch ID: ${batch}\n`:'')+converterFields.map(field=>converterLabels[field]).join(',')+'\n'+
  ids.map(id=>`${id},Synthetic returned food,123,4,5,6,7,89,30,2,each`).join('\n');
const draft=(raw:string,choices:NutritionRecoveryDraft['choices']):NutritionRecoveryDraft=>({raw,html:'',choices});
describe('missing captured nutrition request recovery',()=>{
  it.each(['grams','quantity'] as const)('certifies, imports and retains blank %s Ingredient references with estimated weight',async mode=>{
    const book=syntheticConverterBook(),inputs:NutritionFreeformInputs={open:true,ingredients:{lines:[{id:'estimated-serving',text:'Synthetic steamed bun'}],mode,grams:'',quantity:'',selected:true},dishes:{lines:[{id:'blank-dish',text:''}],selected:false}};
    const items=await prepareFreeformNutritionItems(inputs,'ingredients',resolveNutritionRequestTargets(book,undefined,undefined,'ingredients'),2026);
    expect(items[0].values).toEqual({food:'Synthetic steamed bun'});
    const request=newNutritionBatch(book,[],'Template',undefined,'ingredients');request.items=items;request.prompt=generateNutritionPrompt(request);request.generated=true;
    expect(request.prompt).toContain('"quantityPolicy": "estimate-reference-grams"');
    ensureNutritionFlow(book,'ingredients').builder=request;validateFoodCapture(book.foodCapture);
    const raw=`Batch ID: ${request.id}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\n${items[0].id},Synthetic steamed bun,123,4,5,6,7,89,80,,`;
    const parsed=parseNutritionTable(raw),review={batch:request.id,rows:mapNutritionTable(parsed),choices:{},removeDescription:false};
    const before=structuredClone(book),result=await prepareCertifiedNutritionApply(book,request,review);
    expect(book).toEqual(before);expect(result.receipt.entries[0]).toMatchObject({kind:'pending-ingredient',values:{weight:'80',amount:'',unit:''}});
    validateConverterReceipt(result.receipt);validateFoodCapture(result.book.foodCapture);
    const repeat=prepareNutritionApply(result.book,request,review,[result.receipt]);expect(repeat.alreadyApplied).toBe(true);
    const broken=structuredClone(inputs);broken.ingredients[mode==='grams'?'grams':'quantity']='not a quantity';
    await expect(prepareFreeformNutritionItems(broken,'ingredients',resolveNutritionRequestTargets(book,undefined,undefined,'ingredients'),2026)).rejects.toThrow();
  });
  it('keeps the original response and exact six nutrients/quantity through explicit logged mapping and reload',async()=>{
    const book=syntheticConverterBook(),original=structuredClone(book),item=nutritionCandidates(book,[45000]).find(item=>item.kind==='logged')!,raw=csv();
    const result=await prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{'lost-item':{destination:'source:'+item.key,date:''}}));
    expect(book).toEqual(original);
    stageNutritionRecovery(book,result.batch,result.review);
    validateFoodCapture(book.foodCapture);
    const reloaded=structuredClone(book),request=nutritionRequestBatch(reloaded,'lost-batch')!;
    expect(request.recovery).toEqual({responseBatch:'lost-batch',itemIds:{'lost-item':result.review.rows[0].id}});
    expect(reloaded.foodCapture!.converter!.raw).toBe(raw);
    const review=converterReview(reloaded.foodCapture!.converter!);review.choices[result.review.rows[0].id]={quantityAcknowledged:true};
    const plan=prepareNutritionApply(reloaded,request,review,[]);
    expect(plan.receipt.entries[0].target.row).toBe(item.source.row);
    expect(plan.receipt.entries[0].values).toMatchObject({calories:'123',protein:'4',fat:'5',carbs:'6',sugar:'7',sodium:'89',weight:'30',amount:'2',unit:'each'});
    expect(()=>stageNutritionRecovery(reloaded,result.batch,result.review)).toThrow('already recovered');
  });
  it('never guesses unknown ordinal identities by matching names or row order',async()=>{
    const book=syntheticConverterBook(),raw=csv(['I00001']);
    await expect(prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{}))).rejects.toThrow('Choose a destination');
    expect(book.foodCapture!.requestHistory).toBeUndefined();
  });
  it('keeps opaque prototype-shaped response IDs as aliases rather than internal choice keys',async()=>{
    const book=syntheticConverterBook(),source=nutritionCandidates(book,[45000]).find(item=>item.kind==='logged')!,raw=csv(['__proto__']);
    const result=await prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,Object.fromEntries([['__proto__',{destination:'source:'+source.key,date:''}]])));
    expect(result.review.rows[0].id).not.toBe('__proto__');
    expect(Object.hasOwn(result.batch.recovery!.itemIds,'__proto__')).toBe(true);
    stageNutritionRecovery(book,result.batch,result.review);
    validateFoodCapture(book.foodCapture);
    expect(result.review.raw).toBe(raw);
  });
  it.each([128,129,512])('retains a %i-character numeric-looking returned ID without exceeding captured identity bounds',async length=>{
    const book=syntheticConverterBook(),source=nutritionCandidates(book,[45000]).find(item=>item.kind==='logged')!,id='I'+'0'.repeat(length-1),raw=csv([id]);
    const result=await prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{[id]:{destination:'source:'+source.key,date:''}}));
    expect(result.review.rows[0].id.length).toBeLessThanOrEqual(128);
    if(length<=128)expect(result.review.rows[0].id).toBe(id);
    else expect(result.review.rows[0].id).not.toBe(id);
    expect(result.batch.recovery!.itemIds[id]).toBe(result.review.rows[0].id);
    stageNutritionRecovery(book,result.batch,result.review);
    validateFoodCapture(book.foodCapture);
    expect(book.foodCapture!.converter!.raw).toBe(raw);
  });
  it('recovers the exact freeform fingerprint from surviving inputs after all request history is lost',async()=>{
    const book=syntheticConverterBook();
    const inputs:NutritionFreeformInputs={open:true,ingredients:{lines:[{id:'surviving-line',text:'Synthetic snack'}],mode:'quantity',grams:'100g',quantity:'2 each'},dishes:{lines:[{id:'blank-dish',text:''}]}};
    const items=await prepareFreeformNutritionItems(inputs,'master',resolveNutritionRequestTargets(book),2026);
    delete book.foodCapture!.builder;book.foodCapture!.freeform=inputs;
    const raw=csv([items[0].id]),result=await prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{[items[0].id]:{destination:'verified',date:''}}));
    expect(result.batch.items[0]).toEqual(items[0]);
    stageNutritionRecovery(book,result.batch,result.review);
    const plan=prepareNutritionApply(book,result.batch,converterReview(result.review),[]);
    expect(plan.receipt.entries[0].kind).toBe('pending-ingredient');
    expect(plan.receipt.entries[0].values).toMatchObject({amount:'2',unit:'each',weight:'30'});
  });
  it('requires explicit dates for new Master rows and preserves original IDs as audited aliases',async()=>{
    const book=syntheticConverterBook(),target=resolveNutritionRequestTargets(book).master!,raw=csv();
    const choice={destination:'new:'+target.table,date:''};
    await expect(prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{'lost-item':choice}))).rejects.toThrow('Choose the date');
    choice.date='2026-12-19';
    const result=await prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{'lost-item':choice}));
    expect(result.batch.items[0].kind).toBe('pending-dish');
    expect(result.review.rows[0].id).toBe(result.batch.items[0].id);
    expect(result.batch.recovery!.itemIds['lost-item']).toBe(result.review.rows[0].id);
    expect(result.review.raw).toBe(raw);
    stageNutritionRecovery(book,result.batch,result.review);
    const replay=parseNutritionTable(raw);
    expect(resolveNutritionResponseBatch(book,replay).id).toBe('lost-batch');
    expect(mapNutritionTable(recoveredNutritionTable(result.batch,replay))).toEqual(result.review.rows);
    const plan=prepareNutritionApply(book,result.batch,converterReview(result.review),[]);
    expect(plan.receipt.entries[0].values).toMatchObject({amount:'2',unit:'each',weight:'30',calories:'123'});
  });
  it('rejects duplicate returned IDs and duplicate selected source destinations',async()=>{
    const book=syntheticConverterBook(),raw=csv(['repeat','repeat']);
    await expect(prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{}))).rejects.toThrow('exactly one returned row');
    const source=nutritionCandidates(book,[45000]).find(item=>item.kind==='logged')!,two=csv(['one','two']),choice={destination:'source:'+source.key,date:''};
    await expect(prepareNutritionRecovery(book,parseNutritionTable(two),draft(two,{one:choice,two:choice}))).rejects.toThrow('same recovered source');
  });
  it('does not reassign an existing other-flow batch or a surviving applied receipt',async()=>{
    const book=syntheticConverterBook(),batch=book.foodCapture!.builder!;
    batch.id='lost-batch';batch.scope='ingredients';batch.days=[];batch.multiDay=false;batch.items=batch.items.filter(item=>item.kind==='ingredient');
    book.foodCapture!.ingredientNutrition={builder:batch};delete book.foodCapture!.builder;
    const raw=csv();
    await expect(prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{}))).rejects.toThrow('flow cannot be reassigned');
    delete book.foodCapture!.ingredientNutrition;
    book.foodCapture!.nutritionReceipts=[{schema:1,id:'saved-receipt',batch:'lost-batch',signature:'previous-write',created:'',entries:[]}];
    await expect(prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{}))).rejects.toThrow('already been applied');
  });
  it.each(['master','ingredients'] as const)('rejects a surviving Meals request during %s recovery preparation and staging',async flow=>{
    const book=syntheticConverterBook(),raw=csv(),source=nutritionCandidates(book,[],undefined,'ingredients')[0];
    ensureNutritionFlow(book,flow);
    const recovered=await prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{'lost-item':{destination:'source:'+source.key,date:''}}),flow);
    const meals=ensureNutritionFlow(book,'meals');
    meals.builder=newNutritionBatch(book,[],'Retained Meals request',undefined,'meals');meals.builder.id='lost-batch';
    const before=structuredClone(book);
    await expect(prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{}),flow)).rejects.toThrow('flow cannot be reassigned');
    expect(()=>stageNutritionRecovery(book,recovered.batch,recovered.review,flow)).toThrow('already recovered');
    expect(book).toEqual(before);
  });
  it('recovers a Meals response only into Meals, requiring a meal position before apply and preserving retry and Undo',async()=>{
    const f=mealFormulaFixture(),state=ensureNutritionFlow(f.book,'meals'),raw=csv();
    state.builder=newNutritionBatch(f.book,[],'Retained Meals builder',undefined,'meals');
    expect(nutritionRecoveryCandidates(f.book,'meals')).toEqual([]);
    expect(nutritionRecoveryDestinations(f.book,'meals').map(target=>target.kind)).toEqual(['meals']);
    const target=nutritionRecoveryDestinations(f.book,'meals')[0],choice={destination:'new:'+target.table,date:''};
    await expect(prepareNutritionRecovery(f.book,parseNutritionTable(raw),draft(raw,{'lost-item':{...choice,destination:'new:'+f.ingredients.id}}),'meals')).rejects.toThrow('current Meals');
    const result=await prepareNutritionRecovery(f.book,parseNutritionTable(raw),draft(raw,{'lost-item':choice}),'meals');
    expect(result.batch).toMatchObject({scope:'meals',days:[],multiDay:false});
    expect(result.batch.items[0]).toMatchObject({kind:'pending-meal',origin:{flow:'meals'},target:{kind:'meals',table:f.meals.id},values:{amount:'2',unit:'each'}});
    stageNutritionRecovery(f.book,result.batch,result.review,'meals');validateFoodCapture(f.book.foodCapture);
    const before=structuredClone(f.book),request=nutritionRequestBatch(before,'lost-batch','meals')!,review=converterReview(before.foodCapture!.mealNutrition!.converter!);
    expect(()=>prepareNutritionApply(before,request,review)).toThrow('Choose a meal');
    review.choices[request.items[0].id]={meal:{recipe:f.meals.rows[0],after:f.meals.rows[0]}};
    const applied=await prepareCertifiedNutritionApply(before,request,review);
    expect(applied.receipt.entries[0]).toMatchObject({kind:'pending-meal',target:{table:f.meals.id},meal:{recipe:f.meals.rows[0],after:f.meals.rows[0]}});
    expect(applied.book.tables.find(table=>table.id===f.meals.id)!.rows.slice(0,2)).toEqual([f.meals.rows[0],applied.receipt.entries[0].target.row]);
    validateConverterReceipt(applied.receipt);
    expect(prepareNutritionApply(applied.book,request,review,[applied.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(applied.book,structuralUndo(before,applied.book)).book).toEqual(before);
  });
  it('verifies a surviving Meals freeform identity without guessing a destination or using another flow inputs',async()=>{
    const f=mealFormulaFixture(),state=ensureNutritionFlow(f.book,'meals');
    const inputs:NutritionFreeformInputs={open:true,ingredients:{lines:[{id:'surviving-meal-line',text:'Synthetic meal sauce'}],mode:'quantity',grams:'100g',quantity:'2 each',selected:true},dishes:{lines:[{id:'ignored-dish',text:'Ignored Meals dish'}],selected:false}};
    state.freeform=inputs;
    const items=await prepareFreeformNutritionItems(inputs,'meals',resolveNutritionRequestTargets(f.book,undefined,undefined,'meals'),2026);
    const raw=csv([items[0].id]),result=await prepareNutritionRecovery(f.book,parseNutritionTable(raw),draft(raw,{[items[0].id]:{destination:'verified',date:''}}),'meals');
    expect(result.batch.items).toEqual(items);
    stageNutritionRecovery(f.book,result.batch,result.review,'meals');validateFoodCapture(f.book.foodCapture);
    expect(nutritionRequestBatch(f.book,'lost-batch','master')).toBeUndefined();
    expect(nutritionRequestBatch(f.book,'lost-batch','meals')!.items).toEqual(items);
  });
  it.each(['ingredients','meals'] as const)('retains a known foreign response before switching the %s entry to a recovered request',async flow=>{
    const book=flow==='meals'?mealFormulaFixture().book:syntheticConverterBook();
    const master=ensureNutritionFlow(book,'master');
    master.builder=newNutritionBatch(book,[],'Retained Master request');master.builder.generated=true;
    const origin=master.builder,entry=ensureNutritionFlow(book,flow);
    entry.builder=newNutritionBatch(book,[],'Retained entry builder',undefined,flow);
    const outgoing=newConverterState(origin.id);outgoing.raw='Retained foreign response';
    stageNutritionRequestReview(book,outgoing,flow);
    delete book.foodCapture!.requestHistory;
    const builder=structuredClone(ensureNutritionFlow(book,flow).builder),raw=csv(),target=nutritionRecoveryDestinations(book,flow)[0];
    const result=await prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{'lost-item':{destination:'new:'+target.table,date:''}}),flow);
    stageNutritionRecovery(book,result.batch,result.review,flow);
    expect(book.foodCapture!.requestHistory!.find(entry=>entry.id===origin.id)!.converter!.raw).toBe(outgoing.raw);
    expect(ensureNutritionFlow(book,flow).builder).toEqual(builder);
    expect(ensureNutritionFlow(book,flow).converter!.batch).toBe(result.batch.id);
    validateFoodCapture(book.foodCapture);
  });
  it('persists incomplete recovery selections without treating them as an applied request',()=>{
    const book=syntheticConverterBook(),state=book.foodCapture!.converter={schema:1,batch:book.foodCapture!.builder!.id,mode:'tracked',raw:'',html:'',rows:[],choices:{},linkedChoices:{},removeDescription:false,status:'editing',paste:{raw:csv(),html:''},recoveryDraft:draft(csv(),{'lost-item':{destination:'new:unknown',date:'2026-12-19'}})};
    stageNutritionRequestReview(book,state);
    validateConverterState(state);validateFoodCapture(book.foodCapture);
    expect(structuredClone(book).foodCapture!.converter!.recoveryDraft).toEqual(state.recoveryDraft);
    delete book.foodCapture!.templateSelection!.recovery;
    expect(()=>validateFoodCapture(book.foodCapture)).toThrow('compatibility marker');
    const mismatched=structuredClone(state);mismatched.paste.raw=csv(['different-response']);
    expect(()=>validateConverterState(mismatched)).toThrow('different pasted response');
  });
  it('requires a compatibility marker and rejects alias collisions after import',async()=>{
    const book=syntheticConverterBook(),source=nutritionCandidates(book,[45000]).find(item=>item.kind==='logged')!,raw=csv();
    const result=await prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{'lost-item':{destination:'source:'+source.key,date:''}}));
    stageNutritionRecovery(book,result.batch,result.review);
    chooseNutritionTemplate(book,'master',{kind:'builtin'},'Synthetic replacement template');
    recordNutritionTemplateSelection(book,'master',{kind:'builtin'});
    expect(book.foodCapture!.templateSelection!.recovery).toBe(1);
    delete book.foodCapture!.templateSelection!.recovery;
    expect(()=>validateFoodCapture(book.foodCapture)).toThrow('compatibility marker');
    book.foodCapture!.templateSelection!.recovery=1;
    book.foodCapture!.requestHistory!.find(entry=>entry.id==='lost-batch')!.batch.recovery!.itemIds['lost-item']='not-captured';
    expect(()=>validateFoodCapture(book.foodCapture)).toThrow('recovered nutrition Item ID');
  });
  it('keeps unsaved recovery in memory and atomically restores response, mapping and journal after a save retry',async()=>{
    const book=syntheticConverterBook(),name=uid(),store=await Store.open(name),source=nutritionCandidates(book,[45000]).find(item=>item.kind==='logged')!,raw=csv();
    const initial=await store.save(book,0,'Synthetic captured workbook');
    const result=await prepareNutritionRecovery(book,parseNutritionTable(raw),draft(raw,{'lost-item':{destination:'source:'+source.key,date:''}}));
    stageNutritionRecovery(book,result.batch,result.review);
    const patch:History={patch:[{path:['foodCapture'],exists:true,value:structuredClone(book.foodCapture)}]},memory=structuredClone(book);
    store.close();
    await expect(store.saveChanges(book.id,book.revision+1,initial.version,'Recover response',[patch],{undo:[],redo:[]})).rejects.toThrow('explicitly closed');
    expect(book).toEqual(memory);
    const retry=await Store.open(name);
    try{
      expect((await retry.load())!.book.foodCapture!.requestHistory).toBeUndefined();
      await retry.saveChanges(book.id,book.revision+1,initial.version,'Recover response',[patch],{undo:[],redo:[]});
    }finally{retry.close();}
    const reopened=await Store.open(name);
    try{
      const loaded=(await reopened.load())!.book,request=nutritionRequestBatch(loaded,'lost-batch')!;
      expect(request.recovery).toEqual(result.batch.recovery);
      expect(loaded.foodCapture!.converter!.raw).toBe(raw);
      expect(loaded.foodCapture!.converter!.rows).toEqual(result.review.rows);
    }finally{reopened.close();}
  });
  it('saves an unknown-response recovery draft beside an applied review without making applied nutrition editable',async()=>{
    const book=syntheticConverterBook(),batch=book.foodCapture!.builder!,item=batch.items.find(item=>item.kind==='logged')!,raw=csv([item.id],batch.id);
    const state=newConverterState(batch.id);state.raw=raw;state.html='';state.parsed=parseNutritionTable(raw);state.rows=mapNutritionTable(state.parsed);state.processedRaw=raw;state.choices[item.id]={quantityAcknowledged:true};
    const prepared=prepareNutritionApply(book,batch,importTableReview(state,batch),[]),applied=prepared.book;
    state.status='applied';applied.foodCapture!.nutritionReceipts=[prepared.receipt];stageNutritionRequestReview(applied,state);
    const next=structuredClone(state);next.paste={raw:csv(),html:''};next.recoveryDraft=draft(csv(),{'lost-item':{destination:'source:'+item.key,date:''}});
    stageNutritionRequestReview(applied,next);
    expect(applied.foodCapture!.converter!.status).toBe('applied');
    expect(applied.foodCapture!.converter!.rows).toEqual(state.rows);
    const name=uid(),store=await Store.open(name);
    try{
      await store.save(applied,0,'Synthetic pending recovery');
      const restored=(await store.load())!.book;
      expect(restored.foodCapture!.converter!.recoveryDraft).toEqual(next.recoveryDraft);
      expect(restored.foodCapture!.nutritionReceipts).toEqual([prepared.receipt]);
      const forbidden=structuredClone(next);forbidden.rows[0].calories='999';
      expect(()=>stageNutritionRequestReview(restored,forbidden)).toThrow('already applied');
    }finally{store.close();}
  });
});
