import 'fake-indexeddb/auto';
import {describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {addDraftFood,addDraftIngredient,appendNewFood,appendNutritionIngredient,availableFoodDays,captureData,changedLinkedNutritionIntents,changedNutritionSnapshots,createFoodCaptureContext,deleteRestaurant,ensureIngredientFields,generateNutritionPrompt,ingredientList,ingredientRecord,newNutritionBatch,nutritionCandidates,nutritionReference,parseServing,quantityFactor,refreshNutritionPrompt,rememberNutritionConversions,renameRestaurant,restaurantChoices,restaurantFoods,restaurantName,restoreNameVersion,saveNameVersion,scaledDraft,setRestaurant,updateDraftValue,validateFoodCapture,type DraftFood} from '../src/food-capture';
import defaultNutritionPrompt from '../src/nutrition-prompt.txt?raw';
import {compile,Engine} from '../src/formula';
import {allSheets,allTables,blankSheet,moveColumns,renameColumn,setInput,type Table,type Workbook} from '../src/model';
import {migrateDropdownData} from '../src/dd-storage';
import {ensureMealDetailColumn} from '../src/meal-fields';
import {captureDraftNutrition,captureNutritionReview,nutritionReviewRows,queueDraftNutritionReview,queueNutritionReview,resolveNutritionReview,writeIngredientValues} from '../src/ingredient-edit';
import {applyUndo,capturePatch,structuralUndo} from '../src/undo-history';
import {editNutritionNameLine,encodeNameBackup,ensureNameLineIds,nutritionNameLines,parseNameBackup,validateNameLineIds} from '../src/nutrition-names';
import {addMealIngredient} from '../src/meal-log';
import {Store,request,validateBook,validateBookMetadata} from '../src/storage';
import {missingNutritionReference,splitDraftFood,updateDraftText} from '../src/food-capture';
import {ensureNutritionFlow,nutritionFlow,nutritionFlowPath} from '../src/food-capture';
import {hasConverterValues,newConverterState,selectedNutritionItems,validateConverterState,type ConverterState} from '../src/nutrition-converter';
import {newStandaloneConverterState} from '../src/nutrition-converter-import';
import {generateMissingNutritionRequest,generateNutritionRequest,nutritionRequestBatch,nutritionResponseRequest,prepareNutritionRequest,resolveNutritionResponseBatch,stageNutritionRequestReview} from '../src/nutrition-requests';
import {mapNutritionTable} from '../src/nutrition-table';
import {chooseNutritionTemplate,sameNutritionRequest,setNutritionPhotoAttachment} from '../src/food-capture';
import foodPhotoPrompt from '../src/nutrition-attach-photo-prompt.txt?raw';
import nutritionPhotoPrompt from '../src/nutrition-attach-nutrition-photo-prompt.txt?raw';
import {newNutritionFreeformInputs} from '../src/nutrition-freeform-inputs';
import {validateNutritionTemplateSelection} from '../src/nutrition-template-selection';
import {capturedItem} from './nutrition-captured-fixture';
import {isPendingNutritionItem} from '../src/nutrition-request-items';
import {featureDependencies} from '../src/comparison-features';
import {ingredientNotesLayoutMigration} from '../src/food-capture';
import {syntheticConverterBook} from './converter-polish-fixture';

function fixture(count=3):Workbook{
  const fields={food:'Ingredients',weight:'Grams',amount:'Amount',unit:'Unit',calories:'Calories',protein:'Protein',fat:'Fat',carbs:'Carbs',sugar:'Sugar',sodium:'Sodium'};
  const columns=Object.entries(fields).map(([id,name])=>({id,column:id,name}));
  const rows=Array.from({length:count},(_,i)=>'r'+i),cells:Workbook['sheets'][number]['cells']={};
  for(const row of rows)for(const column of columns)cells[row+':'+column.column]={value:column.id==='food'?'Food '+row:column.id==='unit'?'g':column.id==='weight'?1:column.id==='amount'?null:2};
  return{schema:1,id:'book',title:'Foundation fixture',revision:0,names:[],pickerSources:{},sheets:[{id:'s',name:'Ingredients',color:'',rows:['header',...rows].map(id=>({id})),columns:columns.map(c=>({id:c.column,label:c.name})),cells,groups:[],validations:[]}],tables:[{id:'ingredients',name:'Ingredients',sheet:'s',header:'header',rows,columns}]};
}
describe('nutrition prompt presets',()=>{
  it('requires the Meals compatibility fence even for namespace-only state in full and metadata validation',()=>{
    const book=syntheticConverterBook();ensureNutritionFlow(book,'meals');
    expect(book.foodCapture!.schema).toBe(3);
    for(const validate of [validateBook,validateBookMetadata]){
      expect(()=>validate(book)).not.toThrow();
      for(const schema of [1,2] as const){
        const downgraded=structuredClone(book);downgraded.foodCapture!.schema=schema;
        expect(()=>validate(downgraded)).toThrow('Meals nutrition requires');
      }
    }
    expect(()=>validateFoodCapture({...book.foodCapture,mealNutrition:null})).toThrow();
  });
  it('retains independent Meals nutrition state without collecting Master or Ingredient rows or logging dates',()=>{
    const book=fixture(1);
    for(const flow of ['master','ingredients'] as const)ensureNutritionFlow(book,flow).builder=newNutritionBatch(book,[],'Existing template',undefined,flow);
    const before=structuredClone(book.foodCapture!),state=ensureNutritionFlow(book,'meals');
    state.builder=newNutritionBatch(book,[46000],'Meals template',undefined,'meals');
    state.freeform=newNutritionFreeformInputs();state.freeform.ingredients.lines=[{id:'meal-line',text:'Retained meal ingredient'}];
    state.converter=newConverterState(state.builder.id);
    expect(state.builder).toMatchObject({scope:'meals',items:[],days:[],multiDay:false,linkedIntents:[],selectOpen:false});
    expect(nutritionCandidates(book,[46000],undefined,'meals')).toEqual([]);
    expect(nutritionFlowPath('meals','builder')).toEqual(['foodCapture','mealNutrition','builder']);
    expect(nutritionFlow(book,'master')!.builder).toEqual(before.builder);
    expect(nutritionFlow(book,'ingredients')).toEqual(before.ingredientNutrition);
    expect(()=>validateFoodCapture(book.foodCapture)).not.toThrow();
    const restored=structuredClone(book);
    expect(nutritionFlow(restored,'meals')).toEqual(state);
    nutritionFlow(restored,'meals')!.builder!.days=[46000];
    expect(()=>validateFoodCapture(restored.foodCapture)).toThrow('Invalid nutrition flow scope');
  });
  it.each(['master','ingredients'] as const)('excludes new unchecked %s freeform input until selected, retaining saved choices',async flow=>{
    const book=syntheticConverterBook(),state=ensureNutritionFlow(book,flow);
    state.builder=newNutritionBatch(book,[],defaultNutritionPrompt,undefined,flow);
    for(const item of state.builder.items)item.selected=true;
    state.freeform=newNutritionFreeformInputs();
    state.freeform.ingredients.lines=[{id:'unchecked-sauce',text:'Unchecked fixture sauce'}];
    state.freeform.ingredients.grams='invalid inactive serving';
    state.freeform.dishes.lines=[{id:'unchecked-date',text:'May 28:'},{id:'unchecked-soup',text:'Unchecked fixture soup'}];
    const unchecked=await prepareNutritionRequest(book,flow,{currentYear:2026});
    expect(unchecked.batch.prompt).not.toContain('Unchecked fixture');
    expect(unchecked.batch.items.filter(isPendingNutritionItem)).toEqual([]);
    state.freeform.ingredients.selected=true;state.freeform.ingredients.grams='100g';
    const selected=await prepareNutritionRequest(book,flow,{currentYear:2026});
    expect(selected.batch.prompt).toContain('Unchecked fixture sauce');
    expect(selected.batch.prompt).not.toContain('Unchecked fixture soup');
    const saved=nutritionFlow({...book,foodCapture:JSON.parse(JSON.stringify(selected.foodCapture))},flow)!;
    expect(saved.freeform).toEqual(state.freeform);
    expect(selected.batch.photoAttachment?.enabled).not.toBe(true);
    expect(selected.batch.photoAttachment?.nutrition).not.toBe(true);
    expect(selected.batch.photoFreeform).not.toBe(true);
  });
  describe.each(['master','ingredients'] as const)('independent Text photo attachments in %s',flow=>{
    it.each([[false,false],[true,false],[false,true],[true,true]])('composes food=%s and nutrition=%s exactly once without changing tracked input',async(enabled,nutrition)=>{
      const book=syntheticConverterBook(),state=ensureNutritionFlow(book,flow);
      state.builder=newNutritionBatch(book,[],defaultNutritionPrompt,undefined,flow);
      for(const item of state.builder.items)item.selected=true;
      const original=structuredClone(state.builder),before=generateNutritionPrompt(original);
      setNutritionPhotoAttachment(book,flow,{enabled,nutrition,template:foodPhotoPrompt});
      const prompt=generateNutritionPrompt(state.builder);
      const suffix=[enabled?foodPhotoPrompt.trim():'',nutrition?nutritionPhotoPrompt.trim():''].filter(Boolean).join('\n\n');
      expect(prompt).toBe(before+(suffix?'\n\n'+suffix:''));
      expect(state.builder.items).toEqual(original.items);
      expect(state.builder.id).toBe(original.id);
      expect(state.builder.photoAttachment).toEqual({enabled,nutrition,template:foodPhotoPrompt});
      validateBook(book);
      const prepared=await prepareNutritionRequest(book,flow,{currentYear:2026});
      expect(prepared.batch.photoAttachment).toEqual(state.builder.photoAttachment);
      expect(prepared.batch.prompt).toBe(generateNutritionPrompt({...prepared.batch,photoAttachment:undefined})+(suffix?'\n\n'+suffix:''));
    });
    it('retains the independent flag in history, missing requests and durable storage while ignoring it in Photo mode',async()=>{
      const book=syntheticConverterBook(),state=ensureNutritionFlow(book,flow);
      state.builder=newNutritionBatch(book,[],defaultNutritionPrompt,undefined,flow);
      for(const item of state.builder.items)item.selected=true;
      setNutritionPhotoAttachment(book,flow,{enabled:false,nutrition:true,template:'Retained custom food appendix'});
      const original=structuredClone(generateNutritionRequest(book,flow)),missing=original.items.at(-1)!,review=newConverterState(original.id);
      review.raw=review.processedRaw='Partial tracked response';
      review.parsed={batch:original.id,headers:['Item ID','Dish Name'],rows:original.items.slice(0,-1).map(item=>[item.id,item.name]),mapping:['id','name']};
      review.rows=mapNutritionTable(review.parsed);
      review.choices[missing.id]={followup:{selected:true,name:missing.name}};
      const next=generateMissingNutritionRequest(book,review,flow);
      expect(next.photoAttachment).toEqual(original.photoAttachment);
      expect(next.prompt).toContain(nutritionPhotoPrompt.trim());
      expect(next.prompt).not.toContain('Retained custom food appendix');
      expect(nutritionRequestBatch(book,original.id,flow)).toEqual(original);
      expect(generateNutritionPrompt({...next,promptMode:'photo',template:'Unchanged Photo template'})).toBe('Unchanged Photo template');
      const store=await Store.open();
      try{
        const existing=await store.load();
        await store.save(book,existing?.version??0,'Independent nutrition attachment fixture',false,undefined,{localOnly:true});
        expect((await store.load())!.book.foodCapture).toEqual(book.foodCapture);
      }finally{store.close();}
      const invalid=structuredClone(book.foodCapture!);
      const target=nutritionFlow({...book,foodCapture:invalid},flow)!;
      Reflect.set(target.photoAttachment!,'nutrition','true');
      expect(()=>validateFoodCapture(invalid)).toThrow('Invalid nutrition photo attachment prompt');
      const incompatible=structuredClone(book.foodCapture!);
      delete nutritionFlow({...book,foodCapture:incompatible},flow)!.templateSelection!.attachment;
      expect(()=>validateFoodCapture(incompatible)).toThrow('compatibility marker cannot be removed');
    });
    it('preserves legacy custom food templates and rejects an enabled empty one without disabling nutrition',()=>{
      const book=fixture(1),state=ensureNutritionFlow(book,flow);
      state.builder=newNutritionBatch(book,[],defaultNutritionPrompt,undefined,flow);
      for(const item of state.builder.items)item.selected=true;
      setNutritionPhotoAttachment(book,flow,{enabled:true,template:'Custom food instructions'});
      const legacy=generateNutritionPrompt(state.builder);
      expect(legacy.endsWith('Custom food instructions')).toBe(true);
      expect(state.photoAttachment).not.toHaveProperty('nutrition');
      setNutritionPhotoAttachment(book,flow,{nutrition:true});
      expect(generateNutritionPrompt(state.builder)).toBe(legacy+'\n\n'+nutritionPhotoPrompt.trim());
      setNutritionPhotoAttachment(book,flow,{enabled:false});
      expect(state.photoAttachment).toMatchObject({enabled:false,nutrition:true,template:'Custom food instructions'});
      expect(generateNutritionPrompt(state.builder)).not.toContain('Custom food instructions');
      setNutritionPhotoAttachment(book,flow,{enabled:true,template:' '});
      expect(()=>generateNutritionPrompt(state.builder!)).toThrow('Attach food photo');
    });
  });
  it.each(['master','ingredients'] as const)('includes selected freeform Ingredients in the %s Text prompt without creating rows',async flow=>{
    const book=syntheticConverterBook(),state=ensureNutritionFlow(book,flow);
    state.builder=newNutritionBatch(book,[],defaultNutritionPrompt,undefined,flow);
    for(const item of state.builder.items)item.selected=false;
    state.freeform=newNutritionFreeformInputs();
    state.freeform.ingredients.selected=true;state.freeform.dishes.selected=true;
    state.freeform.ingredients.lines=[{id:'selected-ingredient',text:'Selection test sauce'}];
    state.freeform.dishes.lines=[{id:'selected-dish-date',text:'May 28:'},{id:'selected-dish',text:'Selection test soup'}];
    const before=structuredClone(book),prepared=await prepareNutritionRequest(book,flow,{currentYear:2026});
    expect(book).toEqual(before);
    expect(prepared.batch.prompt).toContain('Selection test sauce');
    expect(prepared.batch.prompt.includes('Selection test soup')).toBe(flow==='master');
    expect(prepared.batch.items.filter(isPendingNutritionItem).map(item=>item.kind)).toEqual(flow==='master'?['pending-ingredient','pending-dish']:['pending-ingredient']);
    const changed={...book,foodCapture:prepared.foodCapture},inputs=nutritionFlow(changed,flow)!.freeform!;
    inputs.ingredients.selected=false;inputs.ingredients.grams='invalid inactive reference';
    inputs.dishes.selected=false;
    expect(()=>validateBook(changed)).not.toThrow();
    for(const item of nutritionFlow(changed,flow)!.builder!.items)item.selected=false;
    await expect(prepareNutritionRequest(changed,flow,{currentYear:2026})).rejects.toThrow('Select at least one item');
  });
  it('excludes unchecked freeform Ingredients while retaining selected dated dishes and raw inputs',async()=>{
    const book=syntheticConverterBook(),state=ensureNutritionFlow(book,'master');
    state.builder=newNutritionBatch(book,[],defaultNutritionPrompt);
    for(const item of state.builder.items)item.selected=false;
    state.freeform=newNutritionFreeformInputs();state.freeform.ingredients.selected=false;
    state.freeform.dishes.selected=true;
    state.freeform.ingredients.lines=[{id:'excluded-ingredient',text:'Excluded sauce'}];state.freeform.ingredients.grams='invalid inactive reference';
    state.freeform.dishes.lines=[{id:'included-date',text:'May 28:'},{id:'included-dish',text:'Included soup'}];
    const before=structuredClone(book),prepared=await prepareNutritionRequest(book,'master',{currentYear:2026});
    expect(prepared.batch.prompt).toContain('Included soup');expect(prepared.batch.prompt).not.toContain('Excluded sauce');
    expect(book).toEqual(before);expect(prepared.foodCapture.freeform).toEqual(state.freeform);
  });
  it('allows an explicit Photo prompt with no selection without weakening Text or inventing tracked input',()=>{
    const batch=newNutritionBatch(fixture(1),[],'  Photo template fixture  ');
    for(const item of batch.items)item.selected=false;
    expect(()=>generateNutritionPrompt(batch)).toThrow('Select at least one item.');
    batch.promptMode='photo';
    expect(generateNutritionPrompt(batch)).toBe('Photo template fixture');
    expect(()=>generateNutritionPrompt({...batch,template:' \n '})).toThrow('Enter a Photo prompt template');
    expect(sameNutritionRequest(batch,{...batch,promptMode:undefined})).toBe(false);
    expect(()=>validateNutritionTemplateSelection({kind:'builtin'})).not.toThrow();
    expect(()=>validateNutritionTemplateSelection({kind:'builtin',preset:'photo'})).not.toThrow();
    expect(()=>validateNutritionTemplateSelection({kind:'builtin',preset:'video'})).toThrow('Invalid saved nutrition template selection');
  });
  it.each(['master','ingredients'] as const)('tracks selected Photo freeform in %s without losing destinations or exposing unrelated captured rows',async flow=>{
    const book=syntheticConverterBook(),state=ensureNutritionFlow(book,flow);
    state.builder=newNutritionBatch(book,[],defaultNutritionPrompt,undefined,flow);
    state.freeform=newNutritionFreeformInputs();
    state.freeform.ingredients.selected=true;state.freeform.dishes.selected=true;
    state.freeform.ingredients.lines=[{id:'photo-freeform-ingredient',text:'Photo test sauce'}];
    state.freeform.dishes.lines=[{id:'photo-freeform-date',text:'May 28:'},{id:'photo-freeform-dish',text:'Photo test soup'}];
    chooseNutritionTemplate(book,flow,{kind:'builtin',preset:'photo',photoFreeform:1},'Photo template fixture');
    state.builder!.photoFreeform=true;
    const before=structuredClone(book),prepared=await prepareNutritionRequest(book,flow,{currentYear:2026});
    expect(book).toEqual(before);
    const selected=selectedNutritionItems(prepared.batch);
    expect(selected.map(item=>item.kind)).toEqual(flow==='master'?['pending-ingredient','pending-dish']:['pending-ingredient']);
    expect(prepared.batch.prompt).toContain('Photo requests with freeform text');
    expect(prepared.batch.prompt).toContain('Do not guess photo-to-item matches');
    for(const item of selected)expect(prepared.batch.prompt).toContain(item.id);
    expect(prepared.batch.prompt).toContain('Photo test sauce');
    if(flow==='master')expect(prepared.batch.prompt).toContain('Photo test soup');
    expect(prepared.batch.prompt).not.toContain('untracked Photo-mode requests');
    const candidate={...book,foodCapture:prepared.foodCapture};
    validateFoodCapture(candidate.foodCapture);
    const parsed={batch:prepared.batch.id,headers:['Item ID'],rows:[[selected[0].id]],mapping:['id'] as const};
    expect(resolveNutritionResponseBatch(candidate,{...parsed,mapping:['id']},flow).id).toBe(prepared.batch.id);
    const tracked=newConverterState(prepared.batch.id);tracked.parsed={...parsed,mapping:['id']};
    expect(()=>stageNutritionRequestReview(candidate,tracked,flow)).not.toThrow();
    const target=selected[0];expect(target.kind==='pending-ingredient'&&target.target.kind).toBe('ingredients');
    chooseNutritionTemplate(candidate,flow,{kind:'builtin'},defaultNutritionPrompt);
    expect(nutritionFlow(candidate,flow)!.templateSelection!.photoFreeform).toBe(1);
    validateFoodCapture(candidate.foodCapture);
    delete nutritionFlow(candidate,flow)!.templateSelection!.photoFreeform;
    expect(()=>validateFoodCapture(candidate.foodCapture)).toThrow('Photo freeform history requires');
  });
  it.each([['master','ingredients'],['ingredients','master'],['master','meals']] as const)('keeps a missing-item follow-up in its %s origin when requested through %s',async(origin,flow)=>{
    const book=syntheticConverterBook(),state=ensureNutritionFlow(book,origin);
    state.builder=newNutritionBatch(book,[],defaultNutritionPrompt,undefined,origin);
    for(const item of state.builder.items)item.selected=false;
    state.freeform=newNutritionFreeformInputs();state.freeform.ingredients.selected=true;state.freeform.ingredients.grams='100g';
    state.freeform.ingredients.lines=[{id:'returned-line',text:'Returned synthetic food'},{id:'missing-line',text:'Missing synthetic food'}];
    const prepared=await prepareNutritionRequest(book,origin,{currentYear:2026});
    book.foodCapture=prepared.foodCapture;
    const original=structuredClone(prepared.batch),items=selectedNutritionItems(original),missing=items[1],entry=ensureNutritionFlow(book,flow);
    entry.builder=newNutritionBatch(book,[],'Retained entry template',undefined,flow);
    entry.freeform=newNutritionFreeformInputs();entry.freeform.ingredients.lines=[{id:'retained-entry',text:'Retained entry food'}];
    entry.promptTemplate='Retained entry default';
    const review=newConverterState(original.id);
    review.raw=review.processedRaw='Partial tracked response';
    review.parsed={batch:original.id,headers:['Item ID','Dish Name'],rows:[[items[0].id,items[0].name]],mapping:['id','name']};
    review.rows=mapNutritionTable(review.parsed);
    review.choices[missing.id]={followup:{selected:true,name:'Reviewed missing food'}};
    stageNutritionRequestReview(book,review,flow);
    const before=structuredClone(book),next=generateMissingNutritionRequest(book,review,flow);
    expect(next.scope??'master').toBe(origin);
    expect(next.followupOf).toBe(original.id);
    expect(next.items).toHaveLength(1);
    const expected={...missing,name:'Reviewed missing food'};delete expected.nameLineIds;
    expect(next.items[0]).toMatchObject(expected);
    expect(next.prompt).toContain(missing.id);expect(next.prompt).not.toContain(items[0].id);
    expect(nutritionFlow(book,origin)!.builder!.id).toBe(next.id);
    expect(nutritionFlow(book,origin)!.templateSelection).toMatchObject({followup:1});
    expect(nutritionRequestBatch(book,original.id,origin)).toEqual(original);
    for(const field of ['builder','freeform','promptTemplate','templateSelection'] as const)
      expect(nutritionFlow(book,flow)![field]).toEqual(nutritionFlow(before,flow)![field]);
    expect(nutritionFlow(book,flow)!.converter).toEqual(nutritionFlow(before,flow)!.converter);
    expect(book.sheets).toEqual(before.sheets);validateFoodCapture(book.foodCapture);
  });
  it.each(['master','ingredients'] as const)('generates only selected missing tracked Photo freeform in %s with captured configuration intact',async flow=>{
    const book=syntheticConverterBook(),state=ensureNutritionFlow(book,flow);
    state.builder=newNutritionBatch(book,[],defaultNutritionPrompt,undefined,flow);
    state.freeform=newNutritionFreeformInputs();
    state.freeform.ingredients.selected=true;state.freeform.dishes.selected=true;
    state.freeform.ingredients.lines=[{id:'photo-first',text:'Photo first sauce'},{id:'photo-second',text:'Photo second sauce'}];
    state.freeform.dishes.lines=[{id:'photo-date',text:'May 28:'},{id:'photo-dish',text:'Photo missing soup'}];
    chooseNutritionTemplate(book,flow,{kind:'builtin',preset:'photo',photoFreeform:1},'Photo template fixture');
    state.builder!.photoFreeform=true;
    const prepared=await prepareNutritionRequest(book,flow,{currentYear:2026});
    book.foodCapture=prepared.foodCapture;
    const original=structuredClone(prepared.batch),selected=selectedNutritionItems(original),missing=selected.at(-1)!;
    const review=newConverterState(original.id);
    review.raw=review.processedRaw='Partial Photo response';
    review.parsed={batch:original.id,headers:['Item ID','Dish Name'],rows:selected.slice(0,-1).map(item=>[item.id,item.name]),mapping:['id','name']};
    review.rows=mapNutritionTable(review.parsed);
    const unchanged=structuredClone(book);
    expect(()=>generateMissingNutritionRequest(book,review,flow)).toThrow('Select at least one missing item');
    expect(book).toEqual(unchanged);
    review.choices[missing.id]={followup:{selected:true,name:missing.name}};
    const next=generateMissingNutritionRequest(book,review,flow);
    expect(next).toMatchObject({promptMode:'photo',photoFreeform:true,template:original.template,followupOf:original.id,linkedIntents:[]});
    expect(next.items).toEqual([missing]);expect(next.id).not.toBe(original.id);
    expect(next.prompt).toContain(missing.id);
    for(const present of selected.slice(0,-1))expect(next.prompt).not.toContain(present.id);
    expect(nutritionRequestBatch(book,original.id,flow)).toEqual(original);
    expect(nutritionFlow(book,flow)!.templateSelection).toMatchObject({photoFreeform:1,followup:1,preset:'photo'});
    expect(book.sheets).toEqual(unchanged.sheets);
    validateFoodCapture(book.foodCapture);
    const invalid=structuredClone(book.foodCapture!);
    nutritionFlow({...book,foodCapture:invalid},flow)!.builder!.photoFreeform=false;
    expect(()=>validateFoodCapture(invalid)).toThrow('Invalid missing-item prompt source');
    const parsed={batch:next.id,headers:['Item ID'],rows:[[missing.id]],mapping:['id'] as ['id']};
    expect(resolveNutritionResponseBatch(book,parsed,flow).id).toBe(next.id);
  });
  it.each(['master','ingredients'] as const)('retains %s Text history, names and inputs when generating a Photo prompt',async flow=>{
    const book=fixture(1),state=ensureNutritionFlow(book,flow);
    state.builder=newNutritionBatch(book,[],'Retained custom Text template',undefined,flow);
    for(const item of state.builder.items)item.selected=true;
    const text=generateNutritionRequest(book,flow),retained=structuredClone(text),current=nutritionFlow(book,flow)!;
    saveNameVersion(captureData(book),text);
    current.freeform=newNutritionFreeformInputs();
    current.freeform.ingredients.lines=[{id:'pending-photo-unrelated-line',text:'Unfinished synthetic Ingredient'}];
    current.freeform.ingredients.mode='quantity';current.freeform.ingredients.quantity='';
    chooseNutritionTemplate(book,flow,{kind:'builtin',preset:'photo'},'Photo template fixture');
    for(const item of current.builder!.items)item.selected=false;
    const before=structuredClone(book),prepared=await prepareNutritionRequest(book,flow,{currentYear:2026});
    expect(book).toEqual(before);
    expect(prepared.batch.promptMode).toBe('photo');expect(prepared.batch.prompt).toBe('Photo template fixture');
    expect(prepared.batch.id).not.toBe(text.id);
    const next=nutritionFlow({...book,foodCapture:prepared.foodCapture},flow)!;
    expect(next.requestHistory!.find(entry=>entry.id===text.id)!.batch).toEqual(retained);
    expect(next.freeform).toEqual(current.freeform);expect(prepared.foodCapture.nameVersions).toEqual(book.foodCapture!.nameVersions);
    expect(prepared.batch.items).toEqual(current.builder!.items);
    const candidate={...book,foodCapture:prepared.foodCapture};
    expect(()=>resolveNutritionResponseBatch(candidate,{batch:prepared.batch.id,headers:['Item ID'],rows:[[retained.items[0].id]],mapping:['id']},flow)).toThrow('Photo prompts do not track Item IDs');
    const tracked=newConverterState(prepared.batch.id);
    tracked.parsed={batch:prepared.batch.id,headers:['Item ID'],rows:[[retained.items[0].id]],mapping:['id']};
    expect(()=>stageNutritionRequestReview(candidate,tracked,flow)).toThrow('Photo prompts do not track Item IDs');
    const pending=newConverterState(prepared.batch.id);
    pending.paste={raw:'Food,Calories\nSynthetic soup,80',html:'<table><tr><td>Synthetic soup</td></tr></table>'};
    expect(()=>generateMissingNutritionRequest(candidate,pending,flow)).toThrow('Open the original tracked request');
    stageNutritionRequestReview(candidate,pending,flow);
    expect(nutritionFlow(candidate,flow)!.converter!.paste).toEqual(pending.paste);
    const standalone=newConverterState(prepared.batch.id,newStandaloneConverterState());
    standalone.mode='untracked';standalone.standalone!.raw=pending.paste.raw;
    stageNutritionRequestReview(candidate,standalone,flow);
    expect(nutritionFlow(candidate,flow)!.converter).toEqual(standalone);
    chooseNutritionTemplate(candidate,flow,{kind:'builtin'},'Restored Text template');
    expect(nutritionFlow(candidate,flow)!.builder!.promptMode).toBeUndefined();
    expect(nutritionFlow(candidate,flow)!.templateSelection).toEqual({kind:'builtin',preset:'text'});
    expect(()=>generateNutritionPrompt(nutritionFlow(candidate,flow)!.builder!)).toThrow('Select at least one item.');
    validateFoodCapture(candidate.foodCapture);
    const incompatible=structuredClone(candidate.foodCapture!);
    const incompatibleFlow=flow==='ingredients'?incompatible.ingredientNutrition!:incompatible;
    incompatibleFlow.templateSelection={kind:'builtin'};
    expect(()=>validateFoodCapture(incompatible)).toThrow('compatibility marker cannot be removed');
    chooseNutritionTemplate(candidate,flow,{kind:'saved',id:'saved-text',sha:'a'.repeat(40),owner:'fixture',repo:'fnt-data',branch:'fixture'},'Saved custom Text');
    expect(nutritionFlow(candidate,flow)!.templateSelection).toMatchObject({kind:'saved',preset:'text'});
    validateFoodCapture(candidate.foodCapture);
  });
});
describe('nutrition conversion navigation',()=>{
  function conversionFixture(location:'workbook'|'dd'|'supporting'){
    const book:Workbook={schema:1,id:'navigation-book',title:'Navigation fixture',revision:0,names:[],pickerSources:{},
      sheets:[blankSheet('Meals',2,2)],tables:[]};
    const fields=[['from','From Unit'],['to','To Unit'],['factor','Conversion Factor']];
    const sheet:Workbook['sheets'][number]={id:'conversion-sheet',name:'Convert',color:'#668355',
      rows:[{id:'conversion-header'},{id:'conversion-row'}],
      columns:fields.map(([id,name])=>({id:'conversion-'+id,label:name})),
      cells:{},groups:[],validations:[],...(location!=='workbook'?{supporting:true}:{})};
    const table:Table={id:'conversion-table',name:'Convert',sheet:sheet.id,header:'conversion-header',
      rows:['conversion-row'],columns:fields.map(([id,name])=>({id,name,column:'conversion-'+id}))};
    for(const [index,[id,name]]of fields.entries()){
      sheet.cells['conversion-header:conversion-'+id]={value:name};
      sheet.cells['conversion-row:conversion-'+id]={value:index===2?1:'g'};
    }
    book.dropdownData={sheets:[],tables:[]};
    if(location==='dd'){book.dropdownData.sheets.push(sheet);book.dropdownData.tables.push(table);}
    else{book.sheets.push(sheet);book.tables.push(table);}
    return{book,sheet,table};
  }
  it('keeps a discovered ordinary Convert sheet and table unchanged through reload migration',()=>{
    const {book,table}=conversionFixture('workbook');
    rememberNutritionConversions(book);const before=structuredClone(book);
    const migrated=migrateDropdownData(book);
    expect(migrated.book.sheets).toEqual(before.sheets);
    expect(migrated.book.tables).toEqual(before.tables);
    expect(migrated.book).toEqual(before);expect(migrated.changed).toBe(false);
    expect(book.references?.find(source=>source.table===table.id)?.workbookOnly).toBe(true);
    rememberNutritionConversions(book);expect(book).toEqual(before);
  });
  it('retains DD-backed conversion records and existing reference identity',()=>{
    const {book,table}=conversionFixture('dd');
    rememberNutritionConversions(book);const before=structuredClone(book);
    expect(book.references?.find(source=>source.table===table.id)?.workbookOnly).toBeUndefined();
    rememberNutritionConversions(book);expect(book).toEqual(before);
    const migrated=migrateDropdownData(book);
    expect(migrated.changed).toBe(false);expect(migrated.book).toEqual(before);
  });
  it('still migrates a discovered supporting Convert sheet without losing its identities or cells',()=>{
    const {book,sheet,table}=conversionFixture('supporting');
    rememberNutritionConversions(book);const before=structuredClone(book),migrated=migrateDropdownData(book);
    expect(book.references?.find(source=>source.table===table.id)?.workbookOnly).toBeUndefined();
    expect(migrated.changed).toBe(true);
    expect(migrated.book.sheets).toEqual(before.sheets.filter(source=>source.id!==sheet.id));
    expect(migrated.book.dropdownData?.sheets.find(source=>source.id===sheet.id)).toEqual(sheet);
    expect(migrated.book.dropdownData?.tables.find(source=>source.id===table.id)).toEqual(table);
    expect(allSheets(migrated.book)).toHaveLength(allSheets(before).length);
    expect(allTables(migrated.book)).toHaveLength(allTables(before).length);
    expect(book).toEqual(before);
  });
});
describe('nutrition name-line identities',()=>{
  it('edits duplicate and blank lines by durable child ID while preserving separators and the parent prompt target',()=>{
    const book=fixture(1),batch=newNutritionBatch(book,[],'Template'),item=capturedItem(batch.items[0]);
    captureData(book).builder=batch;item.selected=true;item.name='Same\r\nSame\n\rLast';
    const source=structuredClone(item.source),parent={id:item.id,key:item.key,originalName:item.originalName,values:structuredClone(item.values)};
    ensureNameLineIds(item);const lines=nutritionNameLines(item),ids=[...item.nameLineIds!];
    expect(lines.map(line=>line.name)).toEqual(['Same','Same','','Last']);
    expect(new Set(ids).size).toBe(4);
    editNutritionNameLine(item,lines[1].id,'Same','Edited');
    expect(item.name).toBe('Same\r\nEdited\n\rLast');expect(item.nameLineIds).toEqual(ids);
    ensureNameLineIds(item);expect(item.nameLineIds).toEqual(ids);
    expect(nutritionNameLines(JSON.parse(JSON.stringify(item)))).toEqual(nutritionNameLines(item));
    const prompt=generateNutritionPrompt(batch),rows=[...prompt.matchAll(/```json\n([\s\S]*?)\n```/g)].flatMap(match=>JSON.parse(match[1]) as {itemId:string;dishInput:string}[]);
    expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({itemId:parent.id,dishInput:item.name});
    for(const id of ids)expect(prompt).not.toContain(id);
    expect(item).toMatchObject(parent);expect(item.source).toEqual(source);validateFoodCapture(book.foodCapture);
  });
  it('round-trips child IDs in name backups and rejects duplicate imported identities before changing any item',()=>{
    const book=fixture(2),data=captureData(book),batch=newNutritionBatch(book,[],'Template');
    data.builder=batch;
    for(const item of batch.items){item.name='Shared\nSecond';ensureNameLineIds(item);}
    const saved=saveNameVersion(data,batch),backup=parseNameBackup(encodeNameBackup(saved));
    const first=batch.items[0],line=nutritionNameLines(first)[0];
    expect(saved.names[0].nameLineIds).not.toBe(first.nameLineIds);
    editNutritionNameLine(first,line.id,line.name,'Changed');restoreNameVersion(batch,backup);
    expect(batch.items.map(item=>item.nameLineIds)).toEqual(saved.names.map(name=>name.nameLineIds));
    expect(first.nameLineIds).not.toBe(backup.names[0].nameLineIds);
    const invalid=structuredClone(backup),before=structuredClone(batch);
    invalid.names[1].nameLineIds![0]=invalid.names[0].nameLineIds![0];
    expect(()=>restoreNameVersion(batch,invalid)).toThrow('Duplicate or invalid nutrition name-line identity');
    expect(batch).toEqual(before);
    const legacy=structuredClone(backup);for(const name of legacy.names)delete name.nameLineIds;
    restoreNameVersion(batch,legacy);
    expect(batch.items.map(item=>item.name)).toEqual(legacy.names.map(name=>name.name));
    expect(batch.items.every(item=>item.nameLineIds===undefined)).toBe(true);
    validateFoodCapture(data);
  });
  it('rejects stale, foreign and multiline editor writes without changing the parent or its line mapping',()=>{
    const item:{name:string;nameLineIds?:string[]}={name:'One\nTwo'};ensureNameLineIds(item);
    const lines=nutritionNameLines(item),before=structuredClone(item);
    expect(()=>editNutritionNameLine(item,'foreign','One','Changed')).toThrow('dish-name line changed');
    expect(()=>editNutritionNameLine(item,lines[1].id,'One','Changed')).toThrow('dish-name line changed');
    expect(()=>editNutritionNameLine(item,lines[0].id,'One','Changed\nAgain')).toThrow('one dish-name line');
    expect(item).toEqual(before);
    expect(()=>validateNameLineIds(item.name,[lines[0].id])).toThrow('Invalid nutrition name-line mapping');
    expect(()=>validateNameLineIds(item.name,[lines[0].id,lines[0].id])).toThrow('Duplicate or invalid nutrition name-line identity');
  });
  it('accepts the exact persisted-name limit and rejects an aggregate overflow without changing any line',()=>{
    const item:{name:string;nameLineIds?:string[]}={name:'a'.repeat(999997)+'\nb'};
    ensureNameLineIds(item);const line=nutritionNameLines(item)[1];
    editNutritionNameLine(item,line.id,'b','bb');expect(item.name).toHaveLength(1000000);
    const before=structuredClone(item);
    expect(()=>editNutritionNameLine(item,line.id,'bb','bbb')).toThrow('combined dish name exceeds');
    expect(item).toEqual(before);
  });
});
describe('retained nutrition converter validation',()=>{
  it.each(['master','ingredients'] as const)('rejects malformed retained converter state in the %s flow',scope=>{
    const book=fixture(1),data=captureData(book),flow=ensureNutritionFlow(book,scope);
    const batch=newNutritionBatch(book,[],'Template',undefined,scope),converter=newConverterState(batch.id);
    const entry={id:batch.id,batch,converter};
    flow.requestHistory=[entry];
    expect(()=>validateFoodCapture(data)).not.toThrow();
    for(const malformed of [{batch:batch.id},{...converter,rows:{}}]){
      const changed={...flow,requestHistory:[{...entry,converter:malformed}]};
      const payload=scope==='ingredients'?{...data,ingredientNutrition:changed}:{...data,...changed};
      expect(()=>validateFoodCapture(payload)).toThrow('Invalid saved nutrition converter review.');
    }
    expect(flow.requestHistory).toEqual([entry]);
  });
});
describe('captured converter staging history scope',()=>{
  function returnedRow(id:string):ConverterState['rows'][number]{
    return{id,name:'Returned retained food',calories:'2',protein:'2',fat:'2',carbs:'2',sugar:'2',sodium:'2',weight:'1',amount:'',unit:'g'};
  }
  it.each(['master','ingredients'] as const)('recognizes a retained converter request independently of the active builder in %s',scope=>{
    const book=fixture(1),flow=ensureNutritionFlow(book,scope),active=newNutritionBatch(book,[],'Active',undefined,scope),retained=newNutritionBatch(book,[],'Retained',undefined,scope);
    const activeItem=capturedItem(active.items[0]),retainedItem=capturedItem(retained.items[0]);
    activeItem.id='I10001';retainedItem.id='I20001';
    flow.builder=active;flow.requestHistory=[{id:retained.id,batch:retained}];flow.converter=newConverterState(retained.id);
    flow.converter.rows=[returnedRow(retainedItem.id)];
    expect(()=>validateConverterState(flow.converter)).not.toThrow();
    expect(()=>validateFoodCapture(book.foodCapture)).not.toThrow();
    expect(new Set(active.items.map(item=>item.id)).has(retainedItem.id)).toBe(false);
    expect(featureDependencies(book)).toEqual(new Set());
    retained.items=[];
    expect(featureDependencies(book)).toEqual(new Set([`converter ${scope} requires nutrition item ${retainedItem.id}`]));
    retained.items=[retainedItem];
    expect(featureDependencies(book)).toEqual(new Set());
    flow.requestHistory=[];
    expect(featureDependencies(book)).toContain(`converter ${scope} requires nutrition batch ${retained.id}`);
  });
  it('resolves captured request authority once per tracked fallback, including empty responses, without lookups in other branches',()=>{
    const source=ts.createSourceFile('import-table-preview.ts',readFileSync(new URL('../src/import-table-preview.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
    const bodies:ts.Block[]=[];
    const visit=(node:ts.Node):void=>{
      if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.name.text==='update'&&node.initializer&&ts.isArrowFunction(node.initializer)&&ts.isBlock(node.initializer.body))bodies.push(node.initializer.body);
      ts.forEachChild(node,visit);
    };
    visit(source);expect(bodies).toHaveLength(1);
    const declarations=bodies[0].statements.filter(statement=>ts.isVariableStatement(statement)&&statement.declarationList.declarations.some(declaration=>ts.isIdentifier(declaration.name)&&['request','requestItems','next'].includes(declaration.name.text)));
    expect(declarations).toHaveLength(3);
    const prefixEnd=bodies[0].statements.findIndex(statement=>ts.isVariableStatement(statement)&&statement.declarationList.declarations.some(declaration=>ts.isIdentifier(declaration.name)&&declaration.name.text==='originalRows'))+1;
    expect(prefixEnd).toBeGreaterThan(0);
    const fragment=[...bodies[0].statements.slice(0,prefixEnd),...declarations].map(statement=>statement.getText(source)).join('\n');
    const evaluate=new Function('host','nutritionResponseRequest','nutritionReference','importTableServingFields','nutrients','separateDescription','mapNutritionTable','isPendingNutritionItem',ts.transpileModule('return (plan,state)=>{const owner=()=>state,pendingEditors=new Set(),editing=false;const sync=()=>{throw Error("This projection fixture has no pending editor to synchronize.");};\n'+fragment+'\nreturn next;};',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText);
    const book=fixture(2),batch=newNutritionBatch(book,[],'Template'),state=newConverterState(batch.id),resolve=vi.fn(nutritionResponseRequest);
    captureData(book).builder=batch;state.rows=batch.items.map(item=>returnedRow(item.id));
    const project=evaluate({book:()=>book,flow:'master'},resolve,nutritionReference,['weight','amount','unit'],['calories','protein','fat','carbs','sugar','sodium'],()=>{throw Error('Description removal was not requested.');},()=>{throw Error('No parsed untracked source was supplied.');},isPendingNutritionItem) as (plan:unknown,state:ConverterState)=>unknown[];
    expect(project(undefined,state)).toHaveLength(2);expect(resolve).toHaveBeenCalledTimes(1);expect(resolve).toHaveBeenCalledWith(book,batch.id);
    resolve.mockClear();
    expect(project({kind:'tracked',result:{receipt:{entries:[]}}},state)).toEqual([]);expect(resolve).not.toHaveBeenCalled();
    expect(project(undefined,{...state,rows:[]})).toEqual([]);expect(resolve).toHaveBeenCalledTimes(1);
    resolve.mockClear();
    expect(project(undefined,{...state,rows:[state.rows[0],state.rows[0]]})).toMatchObject([{key:'response-row:0'},{key:'response-row:1'}]);expect(resolve).toHaveBeenCalledTimes(1);
    resolve.mockClear();expect(project(undefined,{...state,mode:'untracked',rows:[]})).toEqual([]);expect(resolve).not.toHaveBeenCalled();
    resolve.mockClear();resolve.mockImplementation(()=>{throw Error('Captured request identity changed.');});
    expect(()=>project(undefined,state)).toThrow('Captured request identity changed.');expect(resolve).toHaveBeenCalledTimes(1);
    resolve.mockClear();
    expect(()=>project(undefined,{...state,rows:[]})).toThrow('Captured request identity changed.');expect(resolve).toHaveBeenCalledTimes(1);
  });
  function stageFor(book:Workbook,mutateMetadata:(_label:string,change:()=>void,paths:Parameters<typeof capturePatch>[1])=>boolean):(next:ConverterState,scope:'master'|'ingredients')=>void{
    const source=ts.createSourceFile('app.ts',readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
    const declarations:string[]=[];
    for(const statement of source.statements)if(ts.isFunctionDeclaration(statement)&&statement.name?.text==='stageNutritionReview')declarations.push(statement.getText(source));
    expect(declarations).toHaveLength(1);
    const evaluate=new Function('book','captureNutritionSession','assertNutritionSession','validateConverterState','nutritionFlow','nutritionResponseRequest','stageNutritionRequestReview','ensureNutritionFlow','nutritionFlowPath','mutateMetadata','clone','error','hasConverterValues',ts.transpileModule(declarations[0]+'\nreturn stageNutritionReview;',{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText);
    return evaluate(book,()=>({}),()=>{},validateConverterState,nutritionFlow,nutritionResponseRequest,stageNutritionRequestReview,ensureNutritionFlow,nutritionFlowPath,mutateMetadata,structuredClone,'Synthetic staging failure',hasConverterValues);
  }
  it.each(['master','ingredients'] as const)('captures cross-entry response history and exact Undo without changing builders in %s',entry=>{
    const book=fixture(1),origin=entry==='master'?'ingredients':'master';
    book.sheets[0].cells['r0:calories']={value:null};
    for(const flow of ['master','ingredients'] as const){
      ensureNutritionFlow(book,flow).builder=newNutritionBatch(book,[],'Independent '+flow,undefined,flow);
      generateNutritionRequest(book,flow);
      nutritionFlow(book,flow)!.converter!.standalone={...newStandaloneConverterState(),raw:'Retain '+flow+' import'};
    }
    const before=structuredClone(book),batch=nutritionFlow(book,origin)!.builder!;
    let inverse:ReturnType<typeof capturePatch>|undefined;
    const stage=stageFor(book,(_label,change,paths)=>{inverse=capturePatch(book,paths);change();capturePatch(book,paths);return true;});
    const review={...newConverterState(batch.id,nutritionFlow(book,entry)!.converter!.standalone),raw:'Returned '+origin+' nutrition'};
    stage(review,entry);
    for(const flow of ['master','ingredients'] as const){
      expect(nutritionFlow(book,flow)!.builder).toEqual(nutritionFlow(before,flow)!.builder);
      expect(nutritionFlow(book,flow)!.converter!.standalone!.raw).toBe('Retain '+flow+' import');
    }
    expect(nutritionFlow(book,entry)!.requestHistory!.some(request=>request.id===batch.id)).toBe(false);
    expect(nutritionFlow(book,origin)!.requestHistory!.find(request=>request.id===batch.id)!.converter!.raw).toBe(review.raw);
    const undone=applyUndo(book,inverse!);expect(undone.book).toEqual(before);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);validateFoodCapture(book.foodCapture);
  });
  it.each(['master','ingredients'] as const)('persists independent Photo imports through actual App staging and Undo in %s',scope=>{
    const book=fixture(1);
    ensureNutritionFlow(book,scope).builder=newNutritionBatch(book,[],'Text fixture',undefined,scope);
    chooseNutritionTemplate(book,scope,{kind:'builtin',preset:'photo'},'Photo fixture');
    const batch=generateNutritionRequest(book,scope),before=structuredClone(book);
    let inverse:ReturnType<typeof capturePatch>|undefined;
    const stage=stageFor(book,(_label,change,paths)=>{
      inverse=capturePatch(book,paths);change();capturePatch(book,paths);return true;
    });
    const tracked=newConverterState(batch.id);
    tracked.parsed={batch:batch.id,headers:['Item ID'],rows:[[batch.items[0].id]],mapping:['id']};
    expect(()=>stage(tracked,scope)).toThrow('Photo prompts do not track Item IDs');
    expect(book).toEqual(before);
    const pending=newConverterState(batch.id);
    pending.paste={raw:'Food,Calories\nSynthetic soup,80',html:'<table><tr><td>Synthetic soup</td></tr></table>'};
    stage(pending,scope);
    expect(nutritionFlow(book,scope)!.converter).toEqual(pending);
    const withPaste=structuredClone(book),independent=newConverterState(batch.id,newStandaloneConverterState());
    independent.mode='untracked';independent.standalone!.raw=pending.paste.raw;
    stage(independent,scope);
    expect(nutritionFlow(book,scope)!.converter).toEqual(independent);
    expect(book.sheets).toEqual(before.sheets);expect(book.tables).toEqual(before.tables);
    const undone=applyUndo(book,inverse!);
    expect(undone.book).toEqual(withPaste);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);
    validateFoodCapture(book.foodCapture);
  });
  it.each([
    {scope:'master' as const,pending:false},{scope:'master' as const,pending:true},
    {scope:'ingredients' as const,pending:false},{scope:'ingredients' as const,pending:true},
  ])('does not traverse unrelated retained payloads when staging $scope pending=$pending',({scope,pending})=>{
    const book=fixture(1),flow=ensureNutritionFlow(book,scope),batch=newNutritionBatch(book,[],'Template',undefined,scope);
    const otherBatch=newNutritionBatch(book,[],'Other',undefined,scope),converter={...newConverterState(batch.id),raw:'Classified source'};
    const other={id:otherBatch.id,batch:otherBatch,converter:{...newConverterState(otherBatch.id),raw:'Retained other source'}};
    flow.builder=structuredClone(batch);flow.converter=structuredClone(converter);flow.requestHistory=[{id:batch.id,batch,converter:structuredClone(converter)},other];
    const before=structuredClone(book);let traversals=0,inverse:ReturnType<typeof capturePatch>|undefined;
    Object.defineProperty(other,'batch',{enumerable:true,configurable:true,get:()=>{traversals++;return otherBatch;}});
    const stage=stageFor(book,(_label,change,paths)=>{
      inverse=capturePatch(book,paths);change();capturePatch(book,paths);return true;
    });
    const next=pending?{...converter,paste:{raw:'Unclassified paste',html:''}}:{...converter,raw:'Changed classified source'};
    stage(next,scope);
    expect(traversals).toBe(0);
    Object.defineProperty(other,'batch',{enumerable:true,configurable:true,value:otherBatch});
    expect(flow.converter).toEqual(next);
    expect(flow.requestHistory![0].converter).toEqual(pending?converter:next);
    expect(flow.requestHistory![1]).toEqual(nutritionFlow(before,scope)!.requestHistory![1]);
    const undone=applyUndo(book,inverse!);expect(undone.book).toEqual(before);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);
  });
  it.each(['master','ingredients'] as const)('captures both existing retained reviews when switching in %s',scope=>{
    const book=fixture(1),flow=ensureNutritionFlow(book,scope),outgoing=newNutritionBatch(book,[],'Outgoing',undefined,scope),selected=newNutritionBatch(book,[],'Selected',undefined,scope),otherBatch=newNutritionBatch(book,[],'Other',undefined,scope);
    const other={id:otherBatch.id,batch:otherBatch,converter:newConverterState(otherBatch.id)};
    const outgoingReview={...newConverterState(outgoing.id),raw:'Latest outgoing source'},selectedReview={...newConverterState(selected.id),raw:'New selected source'};
    flow.builder=outgoing;flow.converter=structuredClone(outgoingReview);
    flow.requestHistory=[{id:outgoing.id,batch:outgoing,converter:{...newConverterState(outgoing.id),raw:'Older retained outgoing source'}},{id:selected.id,batch:selected,converter:newConverterState(selected.id)},other];
    const before=structuredClone(book);let traversals=0,inverse:ReturnType<typeof capturePatch>|undefined;
    Object.defineProperty(other,'batch',{enumerable:true,configurable:true,get:()=>{traversals++;return otherBatch;}});
    const stage=stageFor(book,(_label,change,paths)=>{inverse=capturePatch(book,paths);change();capturePatch(book,paths);return true;});
    stage(selectedReview,scope);
    expect(traversals).toBe(0);
    Object.defineProperty(other,'batch',{enumerable:true,configurable:true,value:otherBatch});
    expect(flow.converter).toEqual(selectedReview);
    expect(flow.requestHistory).toHaveLength(3);
    expect(flow.requestHistory![0].converter).toEqual(outgoingReview);
    expect(flow.requestHistory![1].converter).toEqual(selectedReview);
    expect(flow.requestHistory![2]).toEqual(nutritionFlow(before,scope)!.requestHistory![2]);
    const undone=applyUndo(book,inverse!);expect(undone.book).toEqual(before);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);
  });
  it.each(['master','ingredients'] as const)('preserves appended outgoing history through Undo and Redo in %s',scope=>{
    const book=fixture(1),flow=ensureNutritionFlow(book,scope),outgoing=newNutritionBatch(book,[],'Outgoing',undefined,scope),selected=newNutritionBatch(book,[],'Selected',undefined,scope);
    flow.builder=outgoing;flow.converter={...newConverterState(outgoing.id),raw:'Outgoing classified source'};
    flow.requestHistory=[{id:selected.id,batch:selected,converter:newConverterState(selected.id)}];
    const before=structuredClone(book);let inverse:ReturnType<typeof capturePatch>|undefined;
    const stage=stageFor(book,(_label,change,paths)=>{inverse=capturePatch(book,paths);change();capturePatch(book,paths);return true;});
    stage({...newConverterState(selected.id),raw:'Selected classified source'},scope);
    expect(flow.requestHistory).toHaveLength(2);
    expect(flow.requestHistory![1]).toMatchObject({id:outgoing.id,converter:{batch:outgoing.id,raw:'Outgoing classified source'}});
    const undone=applyUndo(book,inverse!);expect(undone.book).toEqual(before);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);
  });
});
describe('nutrition prompt input contract',()=>{
  it.each(['draft','logged'] as const)('captures explicit promoted %s origin for Gemini without inferring other Ingredient origins',kind=>{
    const book=fixture(2),data=captureData(book),origin={kind,food:kind==='draft'?'芝麻包, 12/7 3x 18g. Warmed: 59g':'190g Roasted mushrooms, 12/7 (thyme, 2 tsp oil)',restaurant:kind==='draft'?'兰禾小馆 (regional bakery, invented location)':''};
    const name=kind==='draft'?'Sesame bun, 12/7 (兰禾小馆)':'Roasted mushrooms, 12/7';
    const serving=kind==='draft'?{grams:18,amount:3,unit:'each'}:{grams:190,amount:190,unit:'g'};
    setInput(book,book.sheets[0],'r0','food',"'"+name);
    setInput(book,book.sheets[0],'r0','weight',String(serving.grams));
    setInput(book,book.sheets[0],'r0','amount',String(serving.amount));
    setInput(book,book.sheets[0],'r0','unit',"'"+serving.unit);
    setInput(book,book.sheets[0],'r1','food',"'芝麻包 (兰禾小馆)");
    const notes=kind==='draft'?'Warmed: 59g; regional bakery, invented location':'Thyme, 2 tsp oil';
    data.schema=4;
    data.ingredientDetails['ingredients:r0']={notes,photos:[],origin};
    const batch=newNutritionBatch(book,[],'Legacy custom template: preserve Ingredient names verbatim.',undefined,'ingredients');
    for(const item of batch.items)item.selected=true;
    const promoted=batch.items.find(item=>item.kind==='ingredient'&&item.reference?.row==='r0')!;
    expect(promoted).toHaveProperty('ingredientOrigin',origin);
    if(promoted.kind!=='ingredient')throw Error('Missing captured Ingredient.');
    expect(promoted.ingredientOrigin).not.toBe(origin);
    const prompt=generateNutritionPrompt(batch),rows=[...prompt.matchAll(/```json\n([\s\S]*?)\n```/g)].flatMap(match=>JSON.parse(match[1]) as Record<string,unknown>[]);
    expect(rows[0]).toMatchObject({itemId:promoted.id,dishInput:name,ingredientOrigin:origin,notes,nutritionBasis:{kind:'Ingredient reference serving',...serving}});
    expect(rows[1]).not.toHaveProperty('ingredientOrigin');
    expect(prompt).toContain('DishName (Restaurant) [ForeignDishName (ForeignRestaurantName)]');
    expect(prompt).toContain('Hanyu Pinyin');
    expect(prompt).toContain('Keep dates that identify the dish in its name');
    const restored=JSON.parse(JSON.stringify(batch)),before=structuredClone(promoted.ingredientOrigin);
    origin.food='Later unrelated source change';
    expect(promoted.ingredientOrigin).toEqual(before);
    expect(generateNutritionPrompt(restored)).toBe(prompt);
    expect(batch.items.map(item=>item.id)).toEqual(['I00001','I00002']);
  });
  it('retains captured Ingredient origin and generated context through request history and IndexedDB',async()=>{
    const book=syntheticConverterBook(),table=book.tables.find(table=>table.name==='Ingredients')!,origin={kind:'draft' as const,food:'Synthetic bun 3x 18g. Warmed: 59g',restaurant:'Invented bakery'};
    captureData(book).schema=4;
    captureData(book).ingredientDetails[`${table.id}:${table.rows[0]}`]={notes:'Warmed: 59g',photos:[],origin};
    const state=ensureNutritionFlow(book,'ingredients');state.builder=newNutritionBatch(book,[],defaultNutritionPrompt,undefined,'ingredients');
    for(const item of state.builder.items)item.selected=true;
    const generated=generateNutritionRequest(book,'ingredients'),database='fnt-captured-ingredient-origin-context',store=await Store.open(database);
    try{
      await store.save(book,0,'Captured Ingredient prompt context');
      const saved=await store.load(),flow=saved&&nutritionFlow(saved.book,'ingredients');
      expect(flow?.builder?.items[0]).toMatchObject({ingredientOrigin:origin});
      expect(flow?.requestHistory?.find(entry=>entry.id===generated.id)?.batch.items[0]).toMatchObject({ingredientOrigin:origin});
      expect(flow?.builder?.prompt).toBe(generated.prompt);
      expect(saved?.book.foodCapture).toEqual(book.foodCapture);
    }finally{store.close();await request(indexedDB.deleteDatabase(database));}
  });
  it('rejects malformed or non-Ingredient captured promotion origin',()=>{
    const book=fixture(1),data=captureData(book);
    data.schema=4;
    data.ingredientDetails['ingredients:r0']={notes:'',photos:[],origin:{kind:'draft',food:'Original synthetic food',restaurant:''}};
    ensureNutritionFlow(book,'ingredients').builder=newNutritionBatch(book,[],'Template',undefined,'ingredients');
    expect(()=>validateFoodCapture(book.foodCapture)).not.toThrow();
    for(const origin of [null,{kind:'photo',food:'Synthetic food',restaurant:''},{kind:'draft',food:12,restaurant:''}]){
      const malformed=JSON.parse(JSON.stringify(book.foodCapture));
      malformed.ingredientNutrition.builder.items[0].ingredientOrigin=origin;
      expect(()=>validateFoodCapture(malformed)).toThrow('Invalid Ingredient promotion origin');
    }
    const misplaced=JSON.parse(JSON.stringify(book.foodCapture));
    misplaced.ingredientNutrition.builder.items[0].kind='logged';
    expect(()=>validateFoodCapture(misplaced)).toThrow('Only Ingredient requests can retain promotion origin');
  });
  it.each([
    {label:'selected',selected:true,text:'x'.repeat(500001)},
    {label:'unselected',selected:false,text:'x'.repeat(500001)},
    {label:'JSON-escaped',selected:false,text:'\\'.repeat(260000)},
  ])('rejects oversized retained origin before replacing a $label Ingredient batch',async({label,selected,text})=>{
    const book=syntheticConverterBook(!selected),state=ensureNutritionFlow(book,'ingredients');
    state.builder=newNutritionBatch(book,[],'Retained small template',undefined,'ingredients');
    const table=book.tables.find(table=>table.name==='Ingredients')!;
    captureData(book).schema=4;
    captureData(book).ingredientDetails[`${table.id}:${table.rows[0]}`]={notes:'',photos:[],origin:{kind:'draft',food:text,restaurant:text}};
    const before=structuredClone(book),database=`fnt-origin-limit-${label}`,store=await Store.open(database);
    try{
      await store.save(book,0,'Retained context-limit fixture');
      expect(()=>{state.builder=newNutritionBatch(book,[],'Replacement',undefined,'ingredients');}).toThrow('original context exceeds the saved nutrition request limit');
      expect(book).toEqual(before);
      expect((await store.load())!.book).toEqual(before);
    }finally{store.close();await request(indexedDB.deleteDatabase(database));}
  });
  it('rejects aggregate promoted prompt text before changing current or durable request state',async()=>{
    const book=syntheticConverterBook(),table=book.tables.find(table=>table.name==='Ingredients')!,state=ensureNutritionFlow(book,'ingredients');
    captureData(book).schema=4;
    captureData(book).ingredientDetails[`${table.id}:${table.rows[0]}`]={notes:'',photos:[],origin:{kind:'logged',food:'x'.repeat(980000),restaurant:''}};
    state.builder=newNutritionBatch(book,[],'x'.repeat(25000),undefined,'ingredients');
    state.builder.items[0].selected=true;
    expect(JSON.stringify(state.builder).length).toBeLessThan(2_000_000);
    const before=structuredClone(book),database='fnt-promoted-prompt-limit',store=await Store.open(database);
    try{
      await store.save(book,0,'Retained prompt-limit fixture');
      expect(()=>generateNutritionRequest(book,'ingredients')).toThrow('generated nutrition prompt exceeds the saved 1,000,000-character limit');
      expect(book).toEqual(before);
      expect((await store.load())!.book).toEqual(before);
      const batch=nutritionFlow(book,'ingredients')!.builder!;batch.generated=true;batch.prompt='Retained generated prompt';
      const retained=structuredClone(batch);
      refreshNutritionPrompt(batch);
      expect(batch.prompt).toBe('');
      expect(batch.promptIssue).toContain('generated nutrition prompt exceeds the saved 1,000,000-character limit');
      expect({...batch,prompt:retained.prompt,promptIssue:undefined}).toEqual({...retained,promptIssue:undefined});
      const fitting=generateNutritionPrompt({...batch,template:'Short template'});
      expect(fitting.length).toBeLessThanOrEqual(1_000_000);
      expect(fitting).toContain(`"food": "${'x'.repeat(980000)}"`);
    }finally{store.close();await request(indexedDB.deleteDatabase(database));}
  });
  const formattingCheck=[
    '### Mandatory Formatting Check Before Outputting',
    '1. **Ordinary Ingredients (`source: "Ingredient"` without `ingredientOrigin`):** Preserve clean `dishInput` verbatim. Remove only embedded serving measurements that agree with the captured nutritionBasis; never change that basis. Withhold genuine reference conflicts from both output tables and list their exact Item IDs and clarification questions after the CSV block.',
    '2. **Draft / Meal plan (`source: "Draft"` or `"Meal plan"`):** Reformat `dishInput` into `English name (Foreign name) (ingredients) (dimensions) (Restaurant) (count)` — omit weights, oil/prep commentary, and leading counts (e.g., `"1 鮮肉包 (55g raw frozen weight)"` -> `"Fresh pork bun (鮮肉包) (Dinesty)"`).',
    '3. **Captured Draft quantity columns:** For `source: "Draft"` without `quantityPolicy: "estimate-described-portion"`, leave `Grams`, `Amount`, and `Unit` completely blank.',
    '4. **New dishes (`quantityPolicy: "estimate-described-portion"`):** Estimate Grams for the described consumed portion. Split a supplied non-weight quantity into Amount and Unit; retain both quantities when appropriate. Leave genuinely unknown values blank; never default to per 100g.',
    '5. **New quantity-reference Ingredients (`quantityPolicy: "estimate-reference-grams"`):** Preserve the captured Amount and Unit and estimate a positive Grams value for exactly that reference serving, using unit conversion when applicable. All six nutrients and Grams must describe that same serving. Never treat a numeric Amount as grams without its unit, or default to per 100g. If the reference weight cannot be resolved, leave Grams blank; the item remains blocked from applying, even if acknowledged.',
    '6. **Restaurant context:** Context-only restaurant headings, group headings and restaurant fields without a supplied food Item ID are not separate dishes or Ingredients; do not create rows or omission reasons for that context. Explicitly supplied food Item IDs always remain requests, including previously captured descriptions that resemble headings: return their rows or account for withheld IDs in clarification questions, never silently omit or migrate them. Use restaurant context for research and the source-specific Dish Name formatting above. Shared preparation and portion notes in a restaurant heading apply to its following foods for calculations, not to the restaurant\'s displayed name.',
  ].join('\n');
  it.each([
    {selection:'all',label:'Master',sources:['Ingredient','Meal plan','Draft']},
    {selection:'ingredients',label:'Ingredients-only',sources:['Ingredient']},
    {selection:'drafts',label:'Draft-first',sources:['Draft']},
  ])('serializes dishInput with source-specific formatting before the first data section: $label',({selection,sources})=>{
    const book=fixture(1);loggedFoods(book);
    const food=addDraftFood(book,45000);food.values={food:'Original 鮮肉包 with oil',weight:'55',amount:'1',unit:'piece'};
    const batch=newNutritionBatch(book,[45000],defaultNutritionPrompt);
    if(selection!=='all')batch.items=batch.items.filter(item=>item.kind===(selection==='ingredients'?'ingredient':'draft'));
    for(const item of batch.items){item.selected=true;item.name=`Reviewed ${item.kind} "鮮肉包" (55g raw frozen weight)`;if(item.kind==='ingredient'&&missingNutritionReference(item))item.basis='40g';}
    const before=structuredClone(batch),bookBefore=structuredClone(book),prompt=generateNutritionPrompt(batch);
    const rows=[...prompt.matchAll(/```json\n([\s\S]*?)\n```/g)].flatMap(match=>JSON.parse(match[1]) as Record<string,unknown>[]);
    expect(new Set(rows.map(row=>row.source))).toEqual(new Set(sources));
    expect(rows).toEqual(batch.items.map(item=>expect.objectContaining({itemId:item.id,dishInput:item.name,originalDescription:item.originalName})));
    for(const row of rows)expect(row).not.toHaveProperty('dishName');
    const draftRow=rows.find(row=>row.source==='Draft');
    if(draftRow)expect(draftRow.nutritionBasis).toEqual({kind:'Described consumed portion',grams:'55',amount:'1',unit:'piece'});
    expect(prompt).toContain('For source: "Ingredient" items without ingredientOrigin, preserve clean dishInput verbatim; remove only embedded serving measurements that agree with nutritionBasis. Withhold genuine reference conflicts and ask for clarification outside both output tables; never change the captured basis.');
    expect(prompt).toContain('For source: "Draft" and "Meal plan" items, dishInput and originalDescription are raw log entries—you MUST transform and format them according to the ## Dish Name formatting rules above.');
    expect(prompt).toContain('preserve its exact output Grams/Amount/Unit, including blanks. Do not invent Amount/Unit for a grams-only reference.');
    expect(prompt).not.toContain('Reviewed dishName values are the requested names; preserve user-edited names exactly. originalDescription remains nutrition context, not replacement naming instructions.');
    expect(prompt.split(formattingCheck)).toHaveLength(2);
    const currentBatch=prompt.indexOf('## Current batch\n'),firstDataHeading=prompt.match(/### [^\n]+\n```json\n/)?.index;
    expect(firstDataHeading).toBeDefined();
    expect(prompt.indexOf(formattingCheck)).toBeGreaterThan(currentBatch);
    expect(prompt.slice(currentBatch,firstDataHeading)).toMatch(/7\. \*\*Promoted Ingredients:\*\* [^\n]+\n\n$/);
    expect(prompt).toContain('Photos are references only: I will attach them manually.');
    expect(batch).toEqual(before);expect(book).toEqual(bookBefore);
  });
});
describe('independent Ingredients nutrition flow',()=>{
  it('keeps Master requests, converter text, templates and name identities separate through scoped edits and Undo',()=>{
    const book=fixture(1);
    expect(nutritionFlow(book)).toBeUndefined();expect(nutritionFlow(book,'ingredients')).toBeUndefined();expect(book.foodCapture).toBeUndefined();
    const food=addDraftFood(book,45000);food.values.food='Master-only Draft';
    const data=captureData(book);data.builder=newNutritionBatch(book,[45000],'Master template');
    data.promptTemplate='Master default';data.converter={...newConverterState(data.builder.id),raw:'Master response'};
    const master=structuredClone(data.builder),converter=structuredClone(data.converter),flow=ensureNutritionFlow(book,'ingredients');
    flow.builder=newNutritionBatch(book,[45000],'Ingredients template',undefined,'ingredients');
    flow.converter={...newConverterState(flow.builder.id),raw:'Ingredients response'};flow.promptTemplate='Ingredients default';
    expect(flow.builder).toMatchObject({scope:'ingredients',days:[],multiDay:false,linkedIntents:[]});
    expect(flow.builder.items.map(item=>item.kind)).toEqual(['ingredient']);
    expect(master.items.some(item=>item.kind==='draft')).toBe(true);
    expect(flow.builder.id).not.toBe(master.id);
    expect(nutritionFlowPath('master','builder','prompt')).toEqual(['foodCapture','builder','prompt']);
    const before=structuredClone(book),undo=capturePatch(book,[nutritionFlowPath('ingredients','builder','items',0,'name'),nutritionFlowPath('ingredients','promptTemplate')]);
    flow.builder.items[0].name='Reviewed Ingredient';flow.promptTemplate='Edited Ingredients default';
    const undone=applyUndo(book,undo);
    expect(undone.book).toEqual(before);expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);
    expect(data.builder).toEqual(master);expect(data.converter).toEqual(converter);expect(data.promptTemplate).toBe('Master default');
    expect(saveNameVersion(data).batch).toBe(master.id);
    expect(saveNameVersion(data,flow.builder)).toMatchObject({batch:flow.builder.id,names:[{name:'Reviewed Ingredient'}]});
    validateFoodCapture(data);
  });
  it('checks for new Ingredients without importing later Drafts or linked consumption, and rejects cross-flow payloads',()=>{
    const book=fixture(1),flow=ensureNutritionFlow(book,'ingredients');
    flow.builder=newNutritionBatch(book,[45000],'Ingredients',undefined,'ingredients');
    const later=addDraftFood(book,45000);later.values.food='Unlinked Master Draft';
    const promoted=addDraftFood(book,45000);promoted.values.food='New Ingredient';addDraftIngredient(book,promoted);
    expect(appendNewFood(book,flow.builder)).toBe(1);
    expect(flow.builder.items.map(item=>item.kind)).toEqual(['ingredient','ingredient']);
    expect(flow.builder.linkedIntents).toEqual([]);expect(appendNewFood(book,flow.builder)).toBe(0);
    const data=captureData(book);data.builder=newNutritionBatch(book,[45000],'Master');
    validateFoodCapture(data);
    expect(()=>validateFoodCapture({...data,ingredientNutrition:{...flow,builder:{...flow.builder,id:data.builder!.id}}})).toThrow('different Batch IDs');
    expect(()=>validateFoodCapture({...data,ingredientNutrition:{...flow,builder:{...flow.builder,scope:undefined}}})).toThrow('flow scope');
    expect(()=>validateFoodCapture({...data,ingredientNutrition:{...flow,builder:{...flow.builder,days:[45000]}}})).toThrow('flow scope');
    expect(()=>validateFoodCapture({...data,ingredientNutrition:{...flow,builder:{...flow.builder,items:[{...flow.builder!.items[0],kind:'draft'}]}}})).toThrow('only Ingredient requests');
  });
});
describe('splitting Multi drafts',()=>{
  it('moves selected lines in source order with stable restaurant/context links, without duplicating aggregate nutrition',()=>{
    const book=fixture(),source=addDraftFood(book,45000),next=addDraftFood(book,45000);
    source.mode='multi';source.loggingTarget={sheet:'s',table:'ingredients'};
    source.values={notes:'=Literal\ncontext',raw:'TRUE',calories:'400',weight:'200'};
    source.photos=['synthetic-photo'];setRestaurant(book,source,'Synthetic cafe');
    captureData(book).photos.push({id:'synthetic-photo',date:45000,name:'synthetic.png',mime:'image/png',bytes:1,digest:'a'.repeat(64)});
    updateDraftText(source,' First \nSecond\nThird');
    const parts=structuredClone(source.parts),before=structuredClone(book),undo=capturePatch(book,[['foodCapture','foods']]);
    const moved=splitDraftFood(book,source.id,source.values.food!,[2,0]);
    expect(book.foodCapture!.foods.map(food=>food.id)).toEqual([source.id,...moved.map(food=>food.id),next.id]);
    expect(source.parts).toEqual([parts[1]]);expect(source.values.food).toBe('Second');
    expect(source.photos).toEqual(['synthetic-photo']);expect(book.foodCapture!.photos).toEqual(before.foodCapture!.photos);
    expect(source.values.calories).toBe('400');expect(source.values.weight).toBe('200');
    for(const [index,food] of moved.entries()){
      const part=parts[index?2:0];
      expect(food).toMatchObject({mode:'single',date:45000,restaurant:source.restaurant,loggingTarget:source.loggingTarget,photos:[],parts:[part]});
      expect(food.values).toEqual({food:part.text,notes:'=Literal\ncontext',raw:'TRUE'});
      expect(food.photos).not.toBe(source.photos);expect(food.loggingTarget).not.toBe(source.loggingTarget);
    }
    renameRestaurant(book,source.restaurant!,'Renamed cafe');
    expect(moved.map(food=>restaurantName(book,food))).toEqual(['Renamed cafe','Renamed cafe']);
    validateFoodCapture(book.foodCapture);
    const undone=applyUndo(book,undo);
    expect(undone.book.foodCapture!.foods).toEqual(before.foodCapture!.foods);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);
  });
  it('retains the original Multi record and blank lines when every non-empty line moves, including legacy text without parts',()=>{
    const book=fixture(),source=addDraftFood(book,45000);
    source.mode='multi';source.values={food:'One\r\n \r\nTwo',notes:'Original context',calories:'250'};
    source.photos=['first-photo','second-photo'];
    const before=structuredClone(book),undo=capturePatch(book,[['foodCapture','foods']]);
    const moved=splitDraftFood(book,source.id,source.values.food!,[0,2]);
    expect(moved.map(food=>food.values.food)).toEqual(['One','Two']);
    expect(source.values).toEqual({food:' ',notes:'Original context',calories:'250'});
    expect(source.parts.map(part=>part.text)).toEqual([' ']);
    expect(source.photos).toEqual([]);expect(moved.map(food=>food.photos)).toEqual([['first-photo','second-photo'],[]]);
    expect(book.foodCapture!.foods[0]).toBe(source);validateFoodCapture(book.foodCapture);
    const undone=applyUndo(book,undo);expect(undone.book).toEqual(before);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);
  });
  it('keeps photos on a one-line remainder and transfers them once when that last line is split later',()=>{
    const book=fixture(),source=addDraftFood(book,45000),unrelated=addDraftFood(book,45000);
    source.mode='multi';source.photos=['first-photo','second-photo'];unrelated.photos=['unrelated-photo'];
    updateDraftText(source,'First\n \nSecond\nThird');
    const first=splitDraftFood(book,source.id,source.values.food!,[0]);
    expect(source.photos).toEqual(['first-photo','second-photo']);expect(first[0].photos).toEqual([]);
    const second=splitDraftFood(book,source.id,source.values.food!,[1]);
    expect(source.values.food).toBe(' \nThird');expect(source.photos).toEqual(['first-photo','second-photo']);
    expect(second[0].photos).toEqual([]);
    const last=splitDraftFood(book,source.id,source.values.food!,[1]);
    expect(last[0].values.food).toBe('Third');expect(last[0].photos).toEqual(['first-photo','second-photo']);
    expect(source.photos).toEqual([]);expect([...first,...second].every(food=>!food.photos.length)).toBe(true);
    expect(unrelated.photos).toEqual(['unrelated-photo']);
    for(const id of ['first-photo','second-photo'])expect(book.foodCapture!.foods.filter(food=>food.photos.includes(id)).map(food=>food.id)).toEqual([last[0].id]);
    validateFoodCapture(book.foodCapture);
  });
  it('keeps an existing Ingredient identity and its per-line quantity/overrides when splitting a linked Multi',()=>{
    const book=fixture(),source=addDraftFood(book,45000);
    source.mode='multi';source.ingredient={table:'ingredients',row:'r0'};
    source.values={food:'One\nTwo',amount:'2',unit:'g',calories:'77'};source.photos=['linked-photo'];
    const moved=splitDraftFood(book,source.id,source.values.food!,[0,1]);
    for(const food of moved){
      expect(food.ingredient).toEqual(source.ingredient);expect(food.ingredient).not.toBe(source.ingredient);
      expect(food.values).toMatchObject({amount:'2',unit:'g',calories:'77'});
    }
    expect(source.values.food).toBe('');expect(source.parts).toEqual([]);
    expect(source.photos).toEqual([]);expect(moved.map(food=>food.photos)).toEqual([['linked-photo'],[]]);validateFoodCapture(book.foodCapture);
  });
  it('rejects stale text, empty/duplicate/out-of-range selections and changed mode before any source mutation',()=>{
    const book=fixture(),source=addDraftFood(book,45000);source.mode='multi';source.values.food='One\n \nTwo';source.photos=['retained-photo'];
    const before=structuredClone(book);
    for(const selected of [[],[0,0],[1],[-1],[3],[0.5]]){
      expect(()=>splitDraftFood(book,source.id,source.values.food!,selected)).toThrow('Select at least one non-empty line');
      expect(book).toEqual(before);
    }
    expect(()=>splitDraftFood(book,source.id,'Old text',[0])).toThrow('changed');expect(book).toEqual(before);
    source.mode='single';const changed=structuredClone(book);
    expect(()=>splitDraftFood(book,source.id,source.values.food!,[0])).toThrow('changed');expect(book).toEqual(changed);
  });
});
describe('Draft reference propagation',()=>{
  const ownedDraft=(book:Workbook,values:DraftFood['values'],linked=true)=>{
    const food=draft(values,linked);captureData(book).foods.push(food);return food;
  };
  it.each([
    ['Synthetic soup','Synthetic cafe','Synthetic soup (Synthetic cafe)'],
    ['Synthetic soup (large)','Synthetic cafe [Downtown]','Synthetic soup (Synthetic cafe [Downtown])'],
    ['Synthetic soup (SYNTHETIC CAFE)','Synthetic cafe','Synthetic soup (SYNTHETIC CAFE)'],
  ])('retains the linked restaurant once when promoting %s', (name,restaurant,expected)=>{
    const book=fixture(1),food=ownedDraft(book,{food:name,weight:'90',amount:'1',unit:'portion',calories:'180'},false);
    setRestaurant(book,food,'Previous restaurant name');
    renameRestaurant(book,food.restaurant!,restaurant);
    food.restaurantText='Stale restaurant text';
    const identity=addDraftIngredient(book,food);
    expect(ingredientRecord(book,identity).values).toMatchObject({food:expected,weight:'90',amount:'1',unit:'portion',calories:'180'});
    expect(food.values.food).toBe(name);expect(food.ingredient).toEqual(identity);
    expect(restaurantName(book,food)).toBe(restaurant);
  });
  it.each(['','Home cooked'])('leaves the promoted dish name unchanged without a linked restaurant: %s',restaurant=>{
    const book=fixture(1),food=ownedDraft(book,{food:'Synthetic home soup',weight:'90'},false);
    setRestaurant(book,food,restaurant);
    const identity=addDraftIngredient(book,food);
    expect(ingredientRecord(book,identity).values.food).toBe('Synthetic home soup');
  });
  it.each(['Home cooked',' HOME COOKED '])('preserves the original name when a linked restaurant becomes the Home cooked sentinel: %s',restaurant=>{
    const book=fixture(1),food=ownedDraft(book,{food:'  Synthetic home soup  ',weight:'90'},false);
    setRestaurant(book,food,'Synthetic former cafe');renameRestaurant(book,food.restaurant!,restaurant);
    const identity=addDraftIngredient(book,food);
    expect(ingredientRecord(book,identity).values.food).toBe('  Synthetic home soup  ');
  });
  it('checks duplicate Ingredients using the restaurant-qualified name before mutating the workbook',()=>{
    const book=fixture(1),food=ownedDraft(book,{food:'Synthetic soup'},false);
    setRestaurant(book,food,'Synthetic cafe');book.sheets[0].cells['r0:food']={value:'Synthetic soup (Synthetic cafe)'};
    const before=structuredClone(book);
    expect(()=>addDraftIngredient(book,food)).toThrow('already exists');
    expect(book).toEqual(before);
  });
  it('switches a promoted packaged food to its new stable Ingredient identity',()=>{
    const book=fixture(1),food=ownedDraft(book,{food:'New reference food',weight:'90',amount:'1',unit:'portion',calories:'180'},false);
    food.mode='packaged';
    const identity=addDraftIngredient(book,food);
    expect(food.ingredient).toEqual(identity);
    expect(food.mode).toBe('ingredient');
    expect(ingredientRecord(book,identity).values).toMatchObject({food:'New reference food',weight:'90',amount:'1',unit:'portion',calories:'180'});
    expect(scaledDraft(book,food).missing).toContain('protein');
  });
  it('defaults a selected Ingredient unit and recalculates grams when its reference amount changes',()=>{
    const book=fixture(1),sheet=book.sheets[0],food=ownedDraft(book,{amount:'1'});
    food.mode='ingredient';
    sheet.cells['r0:weight']={value:100};sheet.cells['r0:amount']={value:1};
    sheet.cells['r0:unit']={value:'cup'};sheet.cells['r0:calories']={value:200};
    expect(scaledDraft(book,food)).toMatchObject({values:{unit:'cup',amount:'1',weight:'100',calories:'200'}});
    sheet.cells['r0:amount']={value:2};
    expect(scaledDraft(book,food)).toMatchObject({values:{unit:'cup',amount:'1',weight:'50',calories:'100'}});
    expect(food.values).toEqual({amount:'1'});
  });
  it('uses the promoted consumed amount rather than stale copied grams and nutrition',()=>{
    const book=fixture(1),food=ownedDraft(book,{food:'Promoted reference food',weight:'90',amount:'1',unit:'portion',calories:'180',notes:'Keep these notes'},false);
    food.mode='packaged';
    const identity=addDraftIngredient(book,food),source=ingredientRecord(book,identity);
    const amount=source.table.columns.find(column=>column.id===source.mapping.fields.amount)!;
    setInput(book,source.sheet,identity.row,amount.column,'2');
    expect(scaledDraft(book,food).values).toMatchObject({amount:'1',unit:'portion',weight:'45',calories:'90',notes:'Keep these notes'});
    expect(ingredientRecord(book,identity).values).toMatchObject({weight:'90',amount:'2',calories:'180'});
  });
  it('retains explicit consumed grams when promotion has no reference amount, and preserves later manual nutrition overrides',()=>{
    const book=fixture(1),food=ownedDraft(book,{food:'Grams-only reference',weight:'90',calories:'180',raw:'TRUE',notes:'Keep source context'},false);
    const identity=addDraftIngredient(book,food);
    expect(food.values).toMatchObject({weight:'90',raw:'TRUE',notes:'Keep source context'});
    expect(food.values.calories).toBeUndefined();
    writeIngredientValues(book,identity,{weight:'180'});
    expect(scaledDraft(book,food).values).toMatchObject({weight:'90',calories:'90'});
    food.values.calories='77';expect(scaledDraft(book,food).values.calories).toBe('77');
  });
  it('defaults only a blank unit, retains explicit zero consumption, and does not replace an incompatible chosen unit',()=>{
    const book=fixture(1),sheet=book.sheets[0];
    sheet.cells['r0:weight']={value:100};sheet.cells['r0:amount']={value:1};sheet.cells['r0:unit']={value:'cup'};
    const food=ownedDraft(book,{amount:'0',unit:'  '});
    expect(scaledDraft(book,food)).toMatchObject({values:{unit:'cup',amount:'0',weight:'0',calories:'0'}});
    expect(food.values).toEqual({amount:'0',unit:'  '});
    food.values.unit='unrelated unit';expect(scaledDraft(book,food).issue).toBeTruthy();
  });
  it('uses the last edited linked quantity without dropping explicit nutrient overrides',()=>{
    const book=fixture(1),sheet=book.sheets[0],food=ownedDraft(book,{weight:'125',amount:'1',unit:'portion',calories:'77'});
    sheet.cells['r0:weight']={value:90};sheet.cells['r0:amount']={value:1};sheet.cells['r0:unit']={value:'portion'};
    updateDraftValue(food,'amount','2');
    expect(food.values.weight).toBeUndefined();
    expect(scaledDraft(book,food).values).toMatchObject({weight:'180',calories:'77'});
    updateDraftValue(food,'weight','45');
    expect(scaledDraft(book,food).values.weight).toBe('45');
    updateDraftValue(food,'unit','g');
    expect(scaledDraft(book,food).values).toMatchObject({weight:'2',calories:'77'});
  });
  it('does not fall back to stale linked grams for zero, blank or invalid edited amounts, and leaves unlinked grams alone',()=>{
    const book=fixture(1),food=ownedDraft(book,{weight:'90',amount:'1',unit:'g'});
    updateDraftValue(food,'amount','0');
    expect(scaledDraft(book,food).values.weight).toBe('0');
    updateDraftValue(food,'weight','90');updateDraftValue(food,'amount','');
    expect(scaledDraft(book,food).issue).toBeTruthy();expect(food.values.weight).toBeUndefined();
    updateDraftValue(food,'weight','90');updateDraftValue(food,'amount','invalid');
    expect(scaledDraft(book,food).issue).toBeTruthy();expect(food.values.weight).toBeUndefined();
    const unlinked=draft({weight:'90',amount:'1',unit:'g'},false);
    updateDraftValue(unlinked,'amount','2');expect(unlinked.values.weight).toBe('90');
  });
  it('retains the owned promoted Draft through history and metadata roundtrip, following moved and renamed reference fields',()=>{
    const book=fixture(1),food=ownedDraft(book,{food:'Durable reference',weight:'90',amount:'1',unit:'portion',calories:'180',notes:'Keep context',raw:'TRUE'},false);
    setRestaurant(book,food,'Synthetic durable cafe');
    food.mode='packaged';
    const before=structuredClone(book),identity=addDraftIngredient(book,food),after=structuredClone(book);
    const undo=applyUndo(book,structuralUndo(before,book));
    expect(undo.book).toEqual({...before,foodCapture:{...before.foodCapture!,schema:4}});
    const redo=applyUndo(undo.book,undo.inverse).book;expect(redo).toEqual(after);
    const restored:Workbook=JSON.parse(JSON.stringify(redo));
    validateFoodCapture(restored.foodCapture);
    const retained=restored.foodCapture!.foods[0],record=ingredientRecord(restored,identity);
    expect(record.values.food).toBe('Durable reference (Synthetic durable cafe)');
    const amount=record.table.columns.find(column=>column.id===record.mapping.fields.amount)!;
    renameColumn(restored,record.table,amount.id,'Reference count');
    moveColumns(restored,record.sheet,[amount.column],0);
    setInput(restored,record.sheet,identity.row,amount.column,'2');
    expect(retained.ingredient).toEqual(identity);expect(retained.mode).toBe('ingredient');
    expect(scaledDraft(restored,retained).values).toMatchObject({weight:'45',calories:'90',notes:'Keep context',raw:'TRUE'});
  });
  it.each(['amount','unit'] as const)('captures changed %s and grams for Undo and Redo through the actual Draft UI write command',field=>{
    const source=ts.createSourceFile('draft-ui.ts',readFileSync(new URL('../src/draft-ui.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
    const initializers:string[]=[];
    const visit=(node:ts.Node)=>{if(ts.isVariableDeclaration(node)&&node.name.getText(source)==='writeFood'&&node.initializer)initializers.push(node.initializer.getText(source));ts.forEachChild(node,visit);};
    visit(source);expect(initializers).toHaveLength(1);
    const evaluate=new Function('foodPath','foodById','save','titles','updateDraftValue','loggingErrors',ts.transpileModule('return '+initializers[0],{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText);
    const book=fixture(1),food=ownedDraft(book,{weight:'90',amount:'1',unit:'g',calories:'77'});
    let captured:ReturnType<typeof capturePatch>|undefined;
    let allowSave=false;
    const loggingErrors=new Map<string,string>([[food.id,'Synthetic save failure'],['other-draft','Keep unrelated failure']]);
    const save=(_label:string,paths:Parameters<typeof capturePatch>[1],change:()=>void)=>{
      if(!allowSave)return false;
      captured=capturePatch(book,paths);change();return true;
    };
    const write:(id:string,field:'amount'|'unit',value:string)=>boolean=evaluate(()=>['foodCapture','foods',0],()=>food,save,{amount:'Amount',unit:'Unit'},updateDraftValue,loggingErrors);
    const value=field==='amount'?'2':'kg';
    const beforeValues=structuredClone(food.values),beforeErrors=[...loggingErrors];
    expect(write(food.id,field,value)).toBe(false);
    expect(food.values).toEqual(beforeValues);expect(captured).toBeUndefined();
    expect([...loggingErrors]).toEqual(beforeErrors);
    allowSave=true;
    expect(write(food.id,field,value)).toBe(true);
    expect(loggingErrors.has(food.id)).toBe(false);
    expect(loggingErrors.get('other-draft')).toBe('Keep unrelated failure');
    expect(food.values.weight).toBeUndefined();
    const undo=applyUndo(book,captured!);
    expect(undo.book.foodCapture!.foods[0].values).toEqual({weight:'90',amount:'1',unit:'g',calories:'77'});
    const redo=applyUndo(undo.book,undo.inverse).book;
    expect(redo.foodCapture!.foods[0].values).toEqual(field==='amount'?{amount:'2',unit:'g',calories:'77'}:{amount:'1',unit:'kg',calories:'77'});
  });
  it('retains the promoted identity, source edits and quantity history through real Store journals on reopened in-memory IndexedDB connections',async()=>{
    const name='fnt-draft-reference-test-'+crypto.randomUUID(),stores:Store[]=[];
    const open=async()=>{const store=await Store.open(name);stores.push(store);return store;};
    try{
      const book=fixture(1),sheet=book.sheets[0];
      sheet.color='#ffffff';
      for(const column of sheet.columns)column.id='grid-'+column.id;
      sheet.cells=Object.fromEntries(Object.entries(sheet.cells).map(([address,cell])=>{
        const [row,column]=address.split(':');return[row+':grid-'+column,cell];
      }));
      for(const column of book.tables[0].columns)column.column='grid-'+column.column;
      const food=ownedDraft(book,{food:'Stored reference',weight:'90',amount:'1',unit:'portion',calories:'180',notes:'Keep source context',raw:'TRUE'},false);
      food.mode='packaged';
      const identity=addDraftIngredient(book,food),first=await open();
      const initial=await first.save(book,0,'Synthetic Draft reference seed',false,undefined,{localOnly:true});
      const beforeSource=structuredClone(book);
      writeIngredientValues(book,identity,{amount:'2'});book.revision++;
      const sourceUndo=structuralUndo(beforeSource,book);
      await first.saveChanges(book.id,book.revision,initial.version,'Edit reference amount',[structuralUndo(book,beforeSource)],{undo:[sourceUndo],redo:[]});
      first.close();
      const second=await open(),loaded=await second.load();
      expect(loaded).toBeDefined();
      const retained=loaded!.book.foodCapture!.foods[0];
      expect(retained).toMatchObject({mode:'ingredient',ingredient:identity});
      expect(scaledDraft(loaded!.book,retained).values).toMatchObject({weight:'45',calories:'90',notes:'Keep source context',raw:'TRUE'});
      const beforeQuantity=structuredClone(loaded!.book);
      updateDraftValue(retained,'amount','2');loaded!.book.revision++;
      const quantityUndo=structuralUndo(beforeQuantity,loaded!.book);
      await second.saveChanges(loaded!.book.id,loaded!.book.revision,loaded!.version,'Edit draft amount',[structuralUndo(loaded!.book,beforeQuantity)],{undo:[sourceUndo,quantityUndo],redo:[]});
      second.close();
      const third=await open(),reopened=await third.load();
      expect(reopened).toBeDefined();
      expect(reopened!.book).toEqual(loaded!.book);
      expect(scaledDraft(reopened!.book,reopened!.book.foodCapture!.foods[0]).values).toMatchObject({weight:'90',calories:'180'});
      const history=await third.undoHistory(reopened!.version,reopened!.book.id);
      expect(history?.undo).toHaveLength(2);
      const undone=applyUndo(reopened!.book,history!.undo.at(-1)!);
      expect(scaledDraft(undone.book,undone.book.foodCapture!.foods[0]).values).toMatchObject({weight:'45',calories:'90'});
      const redone=applyUndo(undone.book,undone.inverse).book;
      expect(scaledDraft(redone,redone.foodCapture!.foods[0]).values).toMatchObject({weight:'90',calories:'180'});
      undone.book.revision=reopened!.book.revision+1;
      const savedUndo=await third.saveChanges(undone.book.id,undone.book.revision,reopened!.version,'Undo draft amount',[structuralUndo(undone.book,reopened!.book)],{undo:history!.undo.slice(0,-1),redo:[undone.inverse]});
      third.close();
      const fourth=await open(),afterUndo=await fourth.load();
      expect(afterUndo!.book).toEqual(undone.book);
      expect(scaledDraft(afterUndo!.book,afterUndo!.book.foodCapture!.foods[0]).values).toMatchObject({weight:'45',calories:'90',notes:'Keep source context',raw:'TRUE'});
      const savedHistory=await fourth.undoHistory(savedUndo.version,afterUndo!.book.id);
      expect(savedHistory!.undo).toHaveLength(1);expect(savedHistory!.redo).toHaveLength(1);
      const redoFromStore=applyUndo(afterUndo!.book,savedHistory!.redo[0]);
      redoFromStore.book.revision=afterUndo!.book.revision+1;
      await fourth.saveChanges(redoFromStore.book.id,redoFromStore.book.revision,afterUndo!.version,'Redo draft amount',[structuralUndo(redoFromStore.book,afterUndo!.book)],{undo:[...savedHistory!.undo,redoFromStore.inverse],redo:[]});
      fourth.close();
      const fifth=await open(),afterRedo=await fifth.load();
      expect(afterRedo!.book).toEqual(redoFromStore.book);
      expect(scaledDraft(afterRedo!.book,afterRedo!.book.foodCapture!.foods[0]).values).toMatchObject({weight:'90',calories:'180',notes:'Keep source context',raw:'TRUE'});
      expect(await fifth.undoHistory(afterRedo!.version,afterRedo!.book.id)).toMatchObject({undo:[sourceUndo,redoFromStore.inverse],redo:[]});
    }finally{
      for(const store of stores)store.close();
      await request(indexedDB.deleteDatabase(name));
    }
  });
});
describe('manually extending the nutrition Ingredient checklist',()=>{
  it('appends a hidden complete Ingredient once without recapturing edited names or source snapshots',()=>{
    const book=fixture(),batch=newNutritionBatch(book,[],'Synthetic checklist'),identity={table:'ingredients',row:'r0'};
    captureData(book).builder=batch;
    const original=batch.items[0];original.name='Reviewed name';
    const snapshot=structuredClone(original),source=structuredClone(book.sheets);
    const added=appendNutritionIngredient(book,batch,identity);
    expect(batch.items.at(-1)).toBe(original);expect(added).toMatchObject({...snapshot,selected:true,addedToChecklist:true});
    expect(batch.items.map(item=>item.id)).toEqual(['I00002','I00003','I00001']);
    added.selected=false;
    expect(appendNutritionIngredient(book,batch,identity)).toBe(added);
    expect(batch.items).toHaveLength(3);expect(book.sheets).toEqual(source);
    const restored=JSON.parse(JSON.stringify(captureData(book)));validateFoodCapture(restored);
    expect(capturedItem(restored.builder!.items.at(-1)).addedToChecklist).toBe(true);
  });
  it('retains existing missing-item order and independently catches changed captured sources',()=>{
    const book=fixture();book.sheets[0].cells['r0:calories'].value=null;
    const batch=newNutritionBatch(book,[],'Synthetic checklist'),before=structuredClone(batch.items);
    book.sheets[0].cells['r0:food'].value='Renamed source';
    const added=appendNutritionIngredient(book,batch,{table:'ingredients',row:'r0'});
    expect(batch.items.map(item=>item.id)).toEqual(before.map(item=>item.id));
    expect(added.values).toEqual(before[0].values);expect(added.fingerprint).toBe(before[0].fingerprint);
    expect(changedNutritionSnapshots(book,batch)).toContain(added.key);
  });
  it('captures only a newly added stable Ingredient identity after column and row reordering',()=>{
    const book=fixture(4),batch=newNutritionBatch(book,[],'Synthetic checklist');
    batch.items=batch.items.slice(0,2);batch.items[1].id='I00010';
    const before=structuredClone(batch.items),engine=new Engine(book),calls=countCells(engine);
    book.tables[0].rows.reverse();book.tables[0].columns.reverse();book.sheets[0].columns.reverse();
    book.tables[0].columns.find(column=>column.id==='food')!.name='Renamed Ingredient';
    captureData(book).ingredientMappings=[{table:'ingredients',fields:{food:'food',weight:'weight',amount:'amount',unit:'unit',calories:'calories',protein:'protein',fat:'fat',carbs:'carbs',sugar:'sugar',sodium:'sodium'}}];
    const added=appendNutritionIngredient(book,batch,{table:'ingredients',row:'r3'},engine);
    expect(added).toMatchObject({id:'I00011',name:'Food r3',selected:true,addedToChecklist:true,reference:{table:'ingredients',row:'r3'}});
    expect(batch.items.slice(0,2)).toEqual(before);
    expect(new Set(calls.map(call=>call.row))).toEqual(new Set(['r3']));
  });
  it('refuses deleted identities without changing a batch and validates the optional durable checklist flag',()=>{
    const book=fixture(),batch=newNutritionBatch(book,[],'Synthetic checklist');captureData(book).builder=batch;
    const before=structuredClone(batch);
    book.tables[0].rows=book.tables[0].rows.filter(row=>row!=='r0');
    expect(()=>appendNutritionIngredient(book,batch,{table:'ingredients',row:'r0'})).toThrow();
    expect(batch).toEqual(before);
    const invalid=JSON.parse(JSON.stringify(captureData(book)));invalid.builder.items[0].addedToChecklist='yes';
    expect(()=>validateFoodCapture(invalid)).toThrow('Invalid manually added Ingredient request.');
  });
});
function draft(values:DraftFood['values']={},linked=true):DraftFood{
  return{id:'draft',date:45000,mode:'single',values,parts:[],photos:[],...(linked?{ingredient:{table:'ingredients',row:'r0'}}:{})};
}
function ingredientTypes(book:Workbook){
  const sheet=book.sheets[0];
  sheet.columns.push({id:'type',label:'Type'},{id:'option',label:'Option'});
  sheet.rows.push({id:'types-header'},{id:'type-row'});
  sheet.cells['type-row:option']={value:'Synthetic category'};
  book.tables[0].columns.push({id:'type',column:'type',name:'Type'});
  book.tables.push({id:'types',name:'Types',sheet:sheet.id,header:'types-header',rows:['type-row'],columns:[{id:'type-label',column:'option',name:'Option'}]});
  captureData(book).ingredientMappings.push({table:'ingredients',fields:Object.fromEntries(book.tables[0].columns.map(column=>[column.id,column.id]))});
  return{sheet,binding:{table:'types',row:'type-row',column:'type-label'}};
}
function conversions(book:Workbook,rules:[string,string,number][]){
  const table:Table={id:'conversions',name:'Conversions',sheet:'s',header:'ch',rows:rules.map((_,i)=>'c'+i),columns:[{id:'from',column:'from',name:'From Unit'},{id:'to',column:'to',name:'To Unit'},{id:'factor',column:'factor',name:'Conversion Factor'}]};
  book.tables.push(table);book.sheets[0].rows.push(...['ch',...table.rows].map(id=>({id})));book.sheets[0].columns.push(...['from','to','factor'].map(id=>({id,label:id})));
  rules.forEach(([from,to,factor],i)=>Object.assign(book.sheets[0].cells,{['c'+i+':from']:{value:from},['c'+i+':to']:{value:to},['c'+i+':factor']:{value:factor}}));
}
function countCells(engine:Engine){
  const calls:{sheet:string;row:string;column:string}[]=[],cell=engine.cell.bind(engine);
  engine.cell=(sheet,row,column)=>{calls.push({sheet,row,column});return cell(sheet,row,column);};
  return calls;
}
function loggedFoods(book:Workbook){
  const columns=[['food','Food'],['date','Date'],['marker','isDay'],['weight','Weight'],['calories','Calories']].map(([id,name])=>({id:'m'+id,column:'m'+id,name}));
  const table:Table={id:'master',name:'Master',sheet:'master-sheet',header:'mh',rows:['day','logged','linked','other-day','other'],columns};
  const cells:Workbook['sheets'][number]['cells']={
    'day:mmarker':{value:true},'day:mdate':{value:45000},
    'logged:mfood':{value:'Logged meal'},'logged:mcalories':{value:123},
    'linked:mfood':{value:'Linked',binding:{table:'ingredients',row:'r0',column:'food'}},
    'other-day:mmarker':{value:true},'other-day:mdate':{value:45001},
    'other:mfood':{value:'Other day'},'other:mcalories':{value:456}
  };
  book.tables.push(table);book.sheets.push({id:table.sheet,name:'Master',color:'',rows:['mh',...table.rows].map(id=>({id})),columns:columns.map(c=>({id:c.column,label:c.name})),cells,groups:[],validations:[],
    mealLog:{table:table.id,fields:{food:'mfood',calories:'mcalories'},ingredients:{table:'ingredients',fields:{food:'food'}}}});
}

describe('Ingredient promotion normalization',()=>{
  const promotedFood=(kind:'draft'|'logged',values:DraftFood['values'],restaurant:string)=>{
    const book=syntheticConverterBook(),data=captureData(book);data.foods=[];delete data.builder;
    if(kind==='draft'){
      const food=addDraftFood(book,45000);food.values={...values};setRestaurant(book,food,restaurant);
      return{book,promote:()=>addDraftIngredient(book,food)};
    }
    const sheet=book.sheets[0],table=book.tables[0],config=sheet.mealLog!,row=table.rows[1];
    ensureMealDetailColumn(book,sheet,table,'notes',config.fields);
    for(const field of ['food','weight','amount','unit','calories'] as const){
      const column=table.columns.find(column=>column.id===config.fields[field])!;setInput(book,sheet,row,column.column,'');
    }
    for(const [field,value]of Object.entries(values)){
      const column=table.columns.find(column=>column.id===config.fields[field as keyof typeof values]);
      if(column)setInput(book,sheet,row,column.column,['food','unit','notes'].includes(field)?"'"+value:value);
    }
    const details={};setRestaurant(book,details,restaurant);data.loggedDetails={[`${table.id}:${row}`]:details};
    return{book,promote:()=>addMealIngredient(book,sheet,row)};
  };
  it.each(['draft','logged'] as const)('rejects a lowered capability with live or history-only %s origin and retains Meals initialization',kind=>{
    const {book,promote}=promotedFood(kind,{food:'Synthetic capability dish 2x 20g'},'Synthetic house'),identity=promote();
    ensureNutritionFlow(book,'ingredients').builder=newNutritionBatch(book,[],'Template',undefined,'ingredients');
    ensureNutritionFlow(book,'meals');
    expect(()=>validateBookMetadata(book)).not.toThrow();
    for(const historyOnly of [false,true]){
      const current=structuredClone(book);
      if(historyOnly){
        current.foodCapture!.ingredientDetails={};
        const flow=current.foodCapture!.ingredientNutrition!,batch=flow.builder!;
        flow.requestHistory=[{id:batch.id,batch}];delete flow.builder;
      }
      for(const schema of [1,2,3] as const){
        const downgraded=structuredClone(current);
        delete downgraded.foodCapture!.mealNutrition;downgraded.foodCapture!.schema=schema;
        expect(()=>validateBookMetadata(downgraded)).toThrow('Ingredient promotion context requires');
      }
      expect(()=>validateBookMetadata(current)).not.toThrow();
    }
    expect(book.foodCapture!.ingredientDetails[`${identity.table}:${identity.row}`].origin?.kind).toBe(kind);
  });
  it.each(['draft','logged'] as const)('omits the complete descriptive restaurant suffix during %s promotion and retains context',kind=>{
    const original='Synthetic soup (large)',restaurant='Synthetic house (dim sum, Fictional city)';
    const {book,promote}=promotedFood(kind,{food:original,notes:'=Literal context'},restaurant),before=structuredClone(book),identity=promote();
    const record=ingredientRecord(book,identity),details=book.foodCapture!.ingredientDetails[`${identity.table}:${identity.row}`];
    expect(record.values.food).toBe('Synthetic soup (Synthetic house)');
    expect(record.values.notes).toBe('=Literal context\nlarge\nRestaurant: dim sum, Fictional city');
    expect(details).toMatchObject({notes:record.values.notes,origin:{kind,food:original,restaurant}});
    expect(book.foodCapture!.restaurants).toEqual(before.foodCapture!.restaurants);
    expect(()=>validateBookMetadata(book)).not.toThrow();
    const undone=applyUndo(book,structuralUndo(before,book));
    expect(undone.book).toEqual({...before,foodCapture:{...before.foodCapture!,schema:4}});expect(applyUndo(undone.book,undone.inverse).book).toEqual(book);
    expect(JSON.parse(JSON.stringify(book)).foodCapture.ingredientDetails[`${identity.table}:${identity.row}`]).toEqual(details);
    writeIngredientValues(book,identity,{notes:'Edited context'});
    expect(book.foodCapture!.ingredientDetails[`${identity.table}:${identity.row}`]).toEqual({...details,notes:'Edited context'});
    expect(()=>validateBookMetadata(book)).not.toThrow();
  });
  it.each(['draft','logged'] as const)('maps explicit count times per-piece grams, not the cooked total, during %s promotion',kind=>{
    const original='Handmade synthetic dumpling, pork + cabbage 8x 25g. Boiled: 228g',restaurant='\u5408\u6210\u98df\u5802';
    const {book,promote}=promotedFood(kind,{food:original,notes:'Keep cooking context'},restaurant),identity=promote(),record=ingredientRecord(book,identity);
    expect(record.values).toMatchObject({food:'Handmade synthetic dumpling ('+restaurant+')',weight:'200',amount:'8',unit:'each'});
    const grams=record.table.columns.find(column=>column.id===record.mapping.fields.weight)!;
    expect(record.sheet.cells[identity.row+':'+grams.column].value).toBe(200);
    expect(record.values.notes).toBe('Keep cooking context\npork + cabbage\nBoiled: 228g');
    expect(book.foodCapture!.ingredientDetails[`${identity.table}:${identity.row}`]).toMatchObject({notes:record.values.notes,origin:{kind,food:original,restaurant}});
    if(kind==='draft')expect(book.foodCapture!.foods[0].values.food).toBe(original);
  });
  it.each(['draft','logged'] as const)('maps a leading count and per-piece grams without translating a %s food',kind=>{
    const original='1 14g \u5408\u6210\u5305',restaurant='Synthetic house (dim sum, Fictional city)';
    const {book,promote}=promotedFood(kind,{food:original,notes:'Retained note'},restaurant),identity=promote(),record=ingredientRecord(book,identity);
    expect(record.values).toMatchObject({food:'\u5408\u6210\u5305 (Synthetic house)',weight:'14',amount:'1',unit:'each',notes:'Retained note\nRestaurant: dim sum, Fictional city'});
    const grams=record.table.columns.find(column=>column.id===record.mapping.fields.weight)!;
    expect(record.sheet.cells[identity.row+':'+grams.column].value).toBe(14);
    expect(book.foodCapture!.ingredientDetails[`${identity.table}:${identity.row}`].origin).toEqual({kind,food:original,restaurant});
  });
  it.each(['draft','logged'] as const)('keeps dates with a grams-only %s dish while moving only cooking context to Notes',kind=>{
    const context='home cooked in a bit of synthetic oil, minced ginger, scallion, salt, 1 tsp sugar, 1 tbsp soy sauce, pinch dashi powder';
    const original='190g Stir fried synthetic radish, 11/26  ('+context+').';
    const {book,promote}=promotedFood(kind,{food:original,notes:'Retained note'},''),identity=promote(),record=ingredientRecord(book,identity);
    expect(record.values).toMatchObject({food:'Stir fried synthetic radish, 11/26',weight:'190',amount:'190',unit:'g',notes:'Retained note\n'+context});
    const grams=record.table.columns.find(column=>column.id===record.mapping.fields.weight)!;
    expect(record.sheet.cells[identity.row+':'+grams.column].value).toBe(190);
    expect(book.foodCapture!.ingredientDetails[`${identity.table}:${identity.row}`].origin).toMatchObject({kind,food:original});
  });
  it.each(['draft','logged'] as const)('does not turn seasoning amounts into %s serving quantities when no serving was entered',kind=>{
    const context='home cooked with 8x 25g synthetic seasoning, 1 tsp sugar',original='Synthetic radish, 11/26 ('+context+').';
    const {book,promote}=promotedFood(kind,{food:original},''),identity=promote();
    expect(ingredientRecord(book,identity).values).toMatchObject({food:'Synthetic radish, 11/26',weight:'',amount:'',unit:'',notes:context});
  });
  it.each(['draft','logged'] as const)('checks the final normalized %s name before any workbook mutation',kind=>{
    const {book,promote}=promotedFood(kind,{food:'Synthetic soup'},'Synthetic house (dim sum, Fictional city)');
    const table=book.tables.find(table=>table.name==='Ingredients')!,sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
    setInput(book,sheet,table.rows[0],table.columns[0].column,"'Synthetic soup (Synthetic house)");
    const before=structuredClone(book);expect(promote).toThrow('already exists');expect(book).toEqual(before);
  });
  it.each(['draft','logged'] as const)('replaces an already present descriptive restaurant suffix just once during %s promotion',kind=>{
    const restaurant='Synthetic house (dim sum, Fictional city)',original='Synthetic soup ('+restaurant+')';
    const {book,promote}=promotedFood(kind,{food:original},restaurant),identity=promote(),record=ingredientRecord(book,identity);
    expect(record.values.food).toBe('Synthetic soup (Synthetic house)');
    expect(record.values.notes).toBe('Restaurant: dim sum, Fictional city');
  });
  it('does not mark ordinary manual New Ingredient actions as Draft-origin Ingredients',()=>{
    const book=fixture(1),identity=addDraftIngredient(book,draft({food:'Ordinary synthetic Ingredient 8x 25g'},false));
    expect(book.foodCapture!.ingredientDetails[`${identity.table}:${identity.row}`]).not.toHaveProperty('origin');
    expect(ingredientRecord(book,identity).values).toMatchObject({food:'Ordinary synthetic Ingredient 8x 25g',weight:'',amount:'',unit:''});
  });
  it.each(['draft','logged'] as const)('retains the authoritative structured quantity and nutrient basis during %s normalization',kind=>{
    for(const basis of [
      {food:'Synthetic dumpling 8x 25g. Boiled: 228g',weight:'100',amount:'4',unit:'each',calories:'200',protein:'12'},
      {food:'1 14g Synthetic bun',weight:'28',amount:'28',unit:'g',calories:'140',protein:'8'},
      {food:'25g Synthetic dumpling',weight:'100',amount:'4',unit:'each',calories:'200',protein:'12'},
    ]){
      const {book,promote}=promotedFood(kind,{...basis,fat:'0',carbs:'0',sugar:'0',sodium:'0'},'Synthetic house'),identity=promote(),record=ingredientRecord(book,identity);
      expect(record.values).toMatchObject({weight:basis.weight,amount:basis.amount,unit:basis.unit,calories:basis.calories,protein:basis.protein});
      expect(record.values.notes).toContain('Serving: ');
      if(kind==='draft')expect(scaledDraft(book,book.foodCapture!.foods[0]).values).toMatchObject({weight:basis.weight,calories:basis.calories,protein:basis.protein});
      else{
        const sheet=book.sheets[0],table=book.tables[0],row=table.rows[1],engine=new Engine(book);
        for(const field of ['weight','calories','protein'] as const){
          const column=table.columns.find(column=>column.id===sheet.mealLog!.fields[field])!;
          expect(engine.cell(sheet.id,row,column.column)).toBe(Number(basis[field]));
        }
      }
    }
  });
  it.each(['draft','logged'] as const)('does not duplicate matching %s grams in Notes or alter a structured serving basis',kind=>{
    for(const basis of [
      {food:'190g Synthetic radish, 11/26 (steamed with ginger)',weight:'190',amount:'190',unit:'g'},
      {food:'25g Synthetic dumplings (steamed with ginger)',weight:'25',amount:'8',unit:'each'},
    ]){
      const {book,promote}=promotedFood(kind,{...basis,notes:'Retained note',calories:'200',protein:'12',fat:'0',carbs:'0',sugar:'0',sodium:'0'},'Synthetic house (Northern style)');
      const identity=promote(),record=ingredientRecord(book,identity);
      expect(record.values).toMatchObject({weight:basis.weight,amount:basis.amount,unit:basis.unit,calories:'200',protein:'12',notes:'Retained note\nsteamed with ginger\nRestaurant: Northern style'});
      if(kind==='draft')expect(scaledDraft(book,book.foodCapture!.foods[0]).values).toMatchObject({weight:basis.weight,calories:'200',protein:'12'});
      else{
        const sheet=book.sheets[0],table=book.tables[0],row=table.rows[1],engine=new Engine(book);
        for(const [field,value]of [['weight',Number(basis.weight)],['calories',200],['protein',12]] as const){
          const column=table.columns.find(column=>column.id===sheet.mealLog!.fields[field])!;
          expect(engine.cell(sheet.id,row,column.column)).toBe(value);
        }
      }
    }
  });
  it.each(['draft','logged'] as const)('retains nutrition when empty %s quantity fields inherit the explicit described serving',kind=>{
    const {book,promote}=promotedFood(kind,{food:'Synthetic dumpling 8x 25g. Boiled: 228g',calories:'200',protein:'12',fat:'0',carbs:'0',sugar:'0',sodium:'0'},'Synthetic house');
    promote();
    if(kind==='draft')expect(scaledDraft(book,book.foodCapture!.foods[0]).values).toMatchObject({weight:'200',calories:'200',protein:'12'});
    else{
      const sheet=book.sheets[0],table=book.tables[0],row=table.rows[1],engine=new Engine(book);
      for(const [field,value]of [['weight',200],['calories',200],['protein',12]] as const){
        const column=table.columns.find(column=>column.id===sheet.mealLog!.fields[field])!;
        expect(engine.cell(sheet.id,row,column.column)).toBe(value);
      }
    }
  });
  it.each(['draft','logged'] as const)('keeps a unit-only %s source usable after inferring its described consumed amount',kind=>{
    const {book,promote}=promotedFood(kind,{food:'Synthetic dumpling 8x 25g',unit:'each'},'');
    const identity=promote();
    expect(ingredientRecord(book,identity).values).toMatchObject({weight:'200',amount:'8',unit:'each'});
    if(kind==='draft'){
      const food=book.foodCapture!.foods[0];
      expect(food.values).toMatchObject({food:'Synthetic dumpling 8x 25g',amount:'8',unit:'each'});
      expect(scaledDraft(book,food)).toMatchObject({values:{weight:'200'}});
      expect(scaledDraft(book,food).issue).toBeUndefined();
    }else{
      const sheet=book.sheets[0],row=book.tables[0].rows[1],engine=new Engine(book);
      for(const [field,expected] of [['weight',200],['amount',8],['unit','each']] as const){
        const column=book.tables[0].columns.find(column=>column.id===sheet.mealLog!.fields[field])!;
        expect(engine.cell(sheet.id,row,column.column)).toBe(expected);
      }
    }
  });
  it.each(['draft','logged'] as const)('does not interpret explicit recipe clauses as %s serving declarations',kind=>{
    for(const food of ['Synthetic soup; recipe uses 8x 25g','Synthetic bowl (large); made with 8x 25g']){
      const {book,promote}=promotedFood(kind,{food},'Synthetic house'),identity=promote(),record=ingredientRecord(book,identity);
      expect(record.values).toMatchObject({weight:'',amount:'',unit:''});
      expect(record.values.notes).toContain('8x 25g');
    }
  });
  it.each(['draft','logged'] as const)('normalizes serving text before an already simplified restaurant suffix during %s promotion',kind=>{
    const {book,promote}=promotedFood(kind,{food:'Synthetic dumpling 8x 25g (Synthetic house)'},'Synthetic house (dim sum, Fictional city)'),identity=promote();
    expect(ingredientRecord(book,identity).values).toMatchObject({food:'Synthetic dumpling (Synthetic house)',weight:'200',amount:'8',unit:'each',notes:'Restaurant: dim sum, Fictional city'});
  });
  it('rejects malformed or name-inferred origin metadata while retaining valid explicit origin through IndexedDB',async()=>{
    const {book,promote}=promotedFood('draft',{food:'Synthetic soup'},'Synthetic house'),identity=promote(),key=`${identity.table}:${identity.row}`;
    const original=structuredClone(book.foodCapture!.ingredientDetails[key]);
    for(const origin of [null,'draft',{kind:'manual',food:'Synthetic soup',restaurant:''},{kind:'draft',food:12,restaurant:''},{kind:'draft',food:'Synthetic soup',restaurant:[]}]){
      const bad=structuredClone(book);Object.assign(bad.foodCapture!.ingredientDetails[key],{origin});
      expect(()=>validateBookMetadata(bad)).toThrow('Invalid Ingredient promotion origin');
    }
    const database='fnt-synthetic-promotion-origin',store=await Store.open(database);
    try{
      await store.save(book,0,'Synthetic promotion provenance');
      expect((await store.load())!.book.foodCapture!.ingredientDetails[key]).toEqual(original);
    }finally{store.close();await request(indexedDB.deleteDatabase(database));}
  });
  it.each([['draft','0x 25g'],['logged','0x 25g'],['draft','-8x 25g'],['logged','8x -25g']] as const)('rejects invalid explicit piece quantities before mutating a %s promotion (%s)',(kind,serving)=>{
    const {book,promote}=promotedFood(kind,{food:'Synthetic dumpling '+serving+'. Boiled: 228g'},'Synthetic house');
    const before=structuredClone(book);expect(promote).toThrow('positive');expect(book).toEqual(before);
  });
  it.each(['draft','logged'] as const)('keeps recognized %s serving text only in quantity fields, not Notes',kind=>{
    const {book,promote}=promotedFood(kind,{food:'Synthetic dumpling 8x 25g',notes:'Original note'},'Synthetic house'),identity=promote();
    expect(ingredientRecord(book,identity).values).toMatchObject({food:'Synthetic dumpling (Synthetic house)',weight:'200',amount:'8',unit:'each',notes:'Original note'});
  });
});

describe('source-backed Ingredient Raw and Notes',()=>{
  it.each(['notes','raw'] as const)('uses the existing renamed Meal log %s mapping when the global mapping predates it',field=>{
    const book=fixture(2);loggedFoods(book);
    const mapping=ensureIngredientFields(book),table=book.tables[0],sheet=book.sheets[0],id=mapping.fields[field]!,column=table.columns.find(column=>column.id===id)!;
    renameColumn(book,table,id,'Renamed '+field);
    setInput(book,sheet,'r0',column.column,field==='raw'?'TRUE':"'Source preparation");
    delete mapping.fields[field];
    const count=table.columns.length;
    expect(ingredientRecord(book,{table:table.id,row:'r0'}).mapping.fields[field]).toBe(id);
    const resolved=ensureIngredientFields(book);
    expect(table.columns).toHaveLength(count);
    expect(resolved.fields[field]).toBe(id);expect(book.sheets[1].mealLog!.ingredients!.fields[field]).toBe(id);
    expect(ingredientRecord(book,{table:table.id,row:'r0'}).values[field]).toBe(field==='raw'?'true':'Source preparation');
  });
  it('refuses competing explicit detail mappings before changing source cells or global mappings',()=>{
    const book=fixture(2);loggedFoods(book);ensureIngredientFields(book);
    book.sheets[1].mealLog!.ingredients!.fields.notes='different-explicit-notes';
    const before=structuredClone(book);
    expect(()=>ensureIngredientFields(book)).toThrow('Ingredient Notes mappings disagree');
    expect(book).toEqual(before);
  });
  it.each(['notes','raw'] as const)('refuses an Ingredient %s destination that is another table header before any combined write',field=>{
    const book=fixture(2),mapping=ensureIngredientFields(book),table=book.tables[0],sheet=book.sheets[0],column=table.columns.find(column=>column.id===mapping.fields[field])!;
    const name=field==='raw'?'FALSE':'Other Notes header';
    sheet.cells['r0:'+column.column]={value:name};
    book.tables.push({id:'overlap',name:'Overlap',sheet:sheet.id,header:'r0',rows:['r1'],columns:[{id:'other-field',column:column.column,name}]});
    const before=structuredClone(book);
    expect(()=>writeIngredientValues(book,{table:table.id,row:'r0'},{food:'Do not change',notes:'Literal note',raw:'TRUE'})).toThrow('overlaps a table header');
    expect(book).toEqual(before);
  });
  it.each([20,80,160])('migrates %i populated legacy Notes in one row pass without repeated table-membership scans',count=>{
    const book=fixture(count),table=book.tables[0],sheet=book.sheets[0],rows=[...table.rows],data=captureData(book);
    for(const row of rows)data.ingredientDetails[table.id+':'+row]={notes:'=Literal '+row,photos:[]};
    let membership=0,rowReads=0;
    table.rows=new Proxy(table.rows,{get(target,property,receiver){
      if(property==='includes')membership++;
      if(typeof property==='string'&&/^\d+$/.test(property))rowReads++;
      return Reflect.get(target,property,receiver);
    }});
    const mapping=ensureIngredientFields(book),column=table.columns.find(column=>column.id===mapping.fields.notes)!;
    expect(membership).toBe(0);expect(rowReads).toBeLessThanOrEqual(count*2);
    for(const row of rows)expect(sheet.cells[row+':'+column.column]).toEqual({value:'=Literal '+row});
  });
  it('applies mapped detail edits without reindexing workbook cells or reading unrelated nutrition through a supplied warm context',()=>{
    const book=fixture(80),mapping=ensureIngredientFields(book);
    book.sheets.push({...book.sheets[0],id:'unrelated',name:'Unrelated synthetic cells',cells:Object.fromEntries(Array.from({length:40},(_,i)=>['r'+i+':food',{value:'Unrelated'}]))});
    const engine=new Engine(book),calls=countCells(engine),context=createFoodCaptureContext(book,engine),scans={objects:0,keys:0};
    for(const sheet of book.sheets)sheet.cells=new Proxy(sheet.cells,{ownKeys(target){const keys=Reflect.ownKeys(target);scans.objects++;scans.keys+=keys.length;return keys;}});
    writeIngredientValues(book,{table:'ingredients',row:'r0'},{notes:'Updated context',raw:'TRUE'},context);
    expect(scans).toEqual({objects:0,keys:0});expect(calls).toEqual([]);
    const table=book.tables[0],sheet=book.sheets[0];
    expect(sheet.cells['r0:'+table.columns.find(column=>column.id===mapping.fields.notes)!.column].value).toBe('Updated context');
    expect(sheet.cells['r0:'+table.columns.find(column=>column.id===mapping.fields.raw)!.column].value).toBe(true);
  });
  it('places existing mapped Notes after Type with an independently revealable plain group and stable source formulas',()=>{
    const book=fixture(1),sheet=book.sheets[0],table=book.tables[0],fields:Partial<Record<'notes'|'raw',string>>={};
    table.columns.push({id:'type',column:'type',name:'Type'});sheet.columns.push({id:'type',label:'Type'});
    const notes=ensureMealDetailColumn(book,sheet,table,'notes',fields),raw=ensureMealDetailColumn(book,sheet,table,'raw',fields);
    sheet.columns.find(column=>column.id===notes.column)!.hidden=true;
    setInput(book,sheet,'r0',notes.column,"'=Literal notes\nSecond line");
    setInput(book,sheet,'r0','calories','=[@Notes]');
    captureData(book).ingredientMappings.push({table:table.id,fields:{food:'food',type:'type',notes:notes.id,raw:raw.id}});
    const cells=structuredClone(sheet.cells),formula=structuredClone(sheet.cells['r0:calories'].formula);
    ensureIngredientFields(book);
    expect(table.columns[table.columns.findIndex(column=>column.id==='type')+1].id).toBe(notes.id);
    expect(sheet.columns.find(column=>column.id===notes.column)!.hidden).not.toBe(true);
    expect(sheet.groups).toHaveLength(1);
    expect(sheet.groups[0]).toMatchObject({axis:'column',kind:'range',table:table.id,members:[notes.column],collapsed:true,label:'Notes'});
    expect(sheet.cells).toEqual(cells);expect(sheet.cells['r0:calories'].formula).toEqual(formula);
    expect(new Engine(book).cell(sheet.id,'r0','calories')).toBe('=Literal notes\nSecond line');
    expect(book.catalogMigrations).toContain(ingredientNotesLayoutMigration);
  });
  it('preserves subsequent ungrouping, renaming, moves and source column preferences instead of restoring the Notes default',()=>{
    const book=fixture(1),mapping=ensureIngredientFields(book),sheet=book.sheets[0],table=book.tables[0],notes=table.columns.find(column=>column.id===mapping.fields.notes)!;
    sheet.groups=[];renameColumn(book,table,notes.id,'Recipe context');moveColumns(book,sheet,[notes.column],0);
    Object.assign(sheet.columns.find(column=>column.id===notes.column)!,{width:333,wrap:false,hidden:true});
    const current=structuredClone(book);ensureIngredientFields(book);expect(book).toEqual(current);
  });
  it('creates valid bounded and consistent Notes group identities for maximum-length table identities',()=>{
    const book=fixture(1),sheet=book.sheets[0],table=book.tables[0],fields:Partial<Record<'notes'|'raw',string>>={};
    sheet.color='#307867';table.id='x'.repeat(128);
    for(const column of table.columns)column.id='bounded-field-'+column.id;
    ensureMealDetailColumn(book,sheet,table,'notes',fields);ensureMealDetailColumn(book,sheet,table,'raw',fields);
    validateBook(book);
    const other=structuredClone(book);
    ensureIngredientFields(book);ensureIngredientFields(other);
    expect(sheet.groups[0].id).toBe(other.sheets[0].groups[0].id);
    expect(()=>validateBook(book)).not.toThrow();expect(()=>validateBook(other)).not.toThrow();
  });
  it('retains existing user Notes groups and records the one-time decision without unpacking or collapsing them',()=>{
    const book=fixture(1),sheet=book.sheets[0],table=book.tables[0],fields:Partial<Record<'notes'|'raw',string>>={};
    const notes=ensureMealDetailColumn(book,sheet,table,'notes',fields),raw=ensureMealDetailColumn(book,sheet,table,'raw',fields);
    sheet.groups.push({id:'user-notes-group',axis:'column',kind:'range',table:table.id,members:[notes.column,raw.column],collapsed:false,label:'Custom context'});
    const columns=structuredClone(sheet.columns),groups=structuredClone(sheet.groups);
    ensureIngredientFields(book);
    expect(sheet.columns).toEqual(columns);expect(sheet.groups).toEqual(groups);
    expect(book.catalogMigrations).toContain(ingredientNotesLayoutMigration);
  });
  it('migrates literal legacy notes once and undoes both new columns without altering existing source cells',()=>{
    const book=fixture(1),sheet=book.sheets[0],table=book.tables[0],data=captureData(book),text='=Literal notes\nSecond line';
    data.ingredientDetails['ingredients:r0']={notes:text,photos:['preserved-photo']};
    const cells=structuredClone(sheet.cells),before=structuredClone(book);ensureIngredientFields(book);
    const mapping=data.ingredientMappings[0],column=table.columns.find(column=>column.id===mapping.fields.notes)!;
    expect(sheet.cells['r0:'+column.column]).toMatchObject({value:text});
    expect(sheet.cells['r0:'+column.column].formula).toBeUndefined();
    for(const [key,cell]of Object.entries(cells))expect(sheet.cells[key]).toEqual(cell);
    expect(ingredientRecord(book,{table:table.id,row:'r0'}).values).toMatchObject({notes:text});
    expect(data.ingredientDetails['ingredients:r0'].photos).toEqual(['preserved-photo']);
    const after=structuredClone(book),undone=applyUndo(book,structuralUndo(before,book));expect(undone.book).toEqual(before);
    expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
    const current=structuredClone(book);ensureIngredientFields(book);expect(book).toEqual(current);
  });
  it('keeps existing source Notes authoritative and follows renamed and moved detail columns',()=>{
    const book=fixture(1),sheet=book.sheets[0],table=book.tables[0],data=captureData(book);
    const fields:Partial<Record<'notes'|'raw',string>>={};
    const notes=ensureMealDetailColumn(book,sheet,table,'notes',fields),raw=ensureMealDetailColumn(book,sheet,table,'raw',fields);
    setInput(book,sheet,'r0',notes.column,"'=Source notes");
    data.ingredientDetails['ingredients:r0']={notes:'Stale metadata',photos:[]};
    data.ingredientMappings.push({table:table.id,fields:{food:'food',weight:'weight'}});
    expect(ingredientRecord(book,{table:table.id,row:'r0'}).values.notes).toBe('=Source notes');
    const mapping=ensureIngredientFields(book);
    renameColumn(book,table,notes.id,'Recipe context');renameColumn(book,table,raw.id,'Preparation');
    moveColumns(book,sheet,[notes.column,raw.column],0);
    writeIngredientValues(book,{table:table.id,row:'r0'},{notes:'=Updated literal',raw:'TRUE'});
    expect(mapping.fields).toMatchObject({notes:notes.id,raw:raw.id});
    expect(ingredientRecord(book,{table:table.id,row:'r0'}).values).toMatchObject({notes:'=Updated literal',raw:'true'});
    expect(sheet.cells['r0:'+notes.column].formula).toBeUndefined();
    const current=structuredClone(book);ensureIngredientFields(book);expect(book).toEqual(current);
  });
  it('refuses deleted mapped fields and invalid Raw before applying a partial edit',()=>{
    const book=fixture(1),mapping=ensureIngredientFields(book),table=book.tables[0];
    table.columns=table.columns.filter(column=>column.id!==mapping.fields.notes);
    const deleted=structuredClone(book);
    expect(()=>writeIngredientValues(book,{table:table.id,row:'r0'},{food:'Do not write',notes:'No'})).toThrow('Restore the mapped Notes column');
    expect(book).toEqual(deleted);
    const other=fixture(1),before=structuredClone(other);
    expect(()=>writeIngredientValues(other,{table:'ingredients',row:'r0'},{food:'Do not write',raw:'Maybe'})).toThrow('Raw must be checked or unchecked');
    expect(other).toEqual(before);
  });
  it('copies a Draft food Raw and literal Notes into the new Ingredient and respects its Notes checkbox',()=>{
    const book=fixture(1),food=draft({food:'New raw synthetic food',weight:'45',raw:'TRUE',notes:'=Context, not a formula'},false);
    captureData(book).foods.push(food);
    const identity=addDraftIngredient(book,food),record=ingredientRecord(book,identity);
    expect(record.values).toMatchObject({raw:'true',notes:'=Context, not a formula',weight:'45'});
    expect(food.ingredient).toEqual(identity);
    const batch=newNutritionBatch(book,[food.date],'Synthetic prompt'),item=capturedItem(batch.items.find(item=>item.kind==='ingredient'&&item.reference?.row===identity.row));
    expect(item.includeNotes).toBe(true);
    expect(generateNutritionPrompt(batch)).toContain('"notes": "=Context, not a formula"');
    item.includeNotes=false;
    const prompt=generateNutritionPrompt(batch);
    expect(prompt).toContain('"raw": true');expect(prompt).not.toContain('"notes": "=Context, not a formula"');
    expect(prompt).not.toContain('photosToAttachManually');
    writeIngredientValues(book,identity,{notes:'Later edit',raw:'FALSE'});
    expect(generateNutritionPrompt(batch)).toBe(prompt);
    expect(changedNutritionSnapshots(book,batch)).toContain(item.key);
  });
  it('copies Logged Raw and literal Notes while retaining the source food quantities and binding',()=>{
    const book=fixture(1);loggedFoods(book);
    const sheet=book.sheets[1],table=book.tables[1],config=sheet.mealLog!;
    const raw=ensureMealDetailColumn(book,sheet,table,'raw',config.fields),notes=ensureMealDetailColumn(book,sheet,table,'notes',config.fields);
    table.columns.push({id:'grams',column:'grams',name:'Grams'});sheet.columns.push({id:'grams',label:'Grams'});config.fields.weight='grams';
    setInput(book,sheet,'logged',raw.column,'TRUE');setInput(book,sheet,'logged',notes.column,"'=Logged notes");
    sheet.cells['logged:grams']={value:24};
    const identity=addMealIngredient(book,sheet,'logged');
    expect(ingredientRecord(book,identity).values).toMatchObject({raw:'true',notes:'=Logged notes',weight:'24'});
    expect(sheet.cells['logged:grams'].value).toBe(24);
    expect(sheet.cells['logged:mfood'].binding).toMatchObject(identity);
    expect(sheet.cells['logged:'+notes.column].value).toBe('=Logged notes');
  });
  it('includes checked Raw, defaults Logged Notes on and keeps Draft Notes opt-in',()=>{
    const book=fixture(1);ensureIngredientFields(book);loggedFoods(book);
    const first=addDraftFood(book,45000);first.values={food:'Single raw',raw:'TRUE',notes:'Single private note'};
    const multi=addDraftFood(book,45000);multi.mode='multi';multi.values={food:'Multi raw',raw:'TRUE',notes:'Multi private note'};multi.parts=[{id:'raw-part',text:'Raw part'}];
    const cooked=addDraftFood(book,45000);cooked.values={food:'Not raw',raw:'FALSE'};
    const sheet=book.sheets[1],table=book.tables[1],config=sheet.mealLog!,raw=ensureMealDetailColumn(book,sheet,table,'raw',config.fields),notes=ensureMealDetailColumn(book,sheet,table,'notes',config.fields);
    setInput(book,sheet,'logged',raw.column,'TRUE');setInput(book,sheet,'logged',notes.column,"'Logged private note");
    const batch=newNutritionBatch(book,[45000],'Synthetic prompt'),items=batch.items.filter(item=>item.kind!=='ingredient');
    expect(items.filter(item=>item.values.raw&&item.values.raw!=='FALSE')).toHaveLength(3);
    expect(items.filter(item=>item.kind==='draft').every(item=>!item.includeNotes)).toBe(true);
    const logged=items.find(item=>item.kind==='logged')!;expect(logged.includeNotes).toBe(true);
    const prompt=generateNutritionPrompt(batch),sections=[...prompt.matchAll(/```json\n([\s\S]*?)\n```/g)].flatMap(match=>JSON.parse(match[1]) as {dishInput:string;raw?:boolean;notes?:string}[]);
    expect(sections.filter(item=>item.raw)).toHaveLength(3);
    expect(sections.find(item=>item.notes==='Logged private note')).toBeDefined();
    expect(sections.some(item=>item.notes==='Single private note'||item.notes==='Multi private note')).toBe(false);
    expect(sections.find(item=>item.dishInput==='Not raw')).not.toHaveProperty('raw');
    items.forEach(item=>item.includeNotes=true);
    expect(generateNutritionPrompt(batch)).toContain('"notes": "Logged private note"');
    expect(generateNutritionPrompt(batch)).toContain('"notes": "Single private note"');
    expect(generateNutritionPrompt(batch)).toContain('"notes": "Multi private note"');
    logged.includeNotes=false;batch.generated=true;refreshNutritionPrompt(batch);
    expect(batch.prompt).not.toContain('"notes": "Logged private note"');
    expect(batch.prompt).toContain('"notes": "Single private note"');
    expect(batch.prompt).not.toContain('photosToAttachManually');
  });
});

describe.each([1,2,3])('food-capture foundation, repetition %i',()=>{
  it('keeps unknown Draft and Logged nutrition blank and tagged while retaining genuine zero values',()=>{
    const book=fixture(1);loggedFoods(book);
    const first=addDraftFood(book,45000);first.values={food:'Unknown synthetic dish',calories:'0',protein:'unknown'};
    const complete=addDraftFood(book,45000);complete.values={food:'Known zero synthetic dish',calories:'0',protein:'0',fat:'0',carbs:'0',sugar:'0',sodium:'0'};
    const before=structuredClone(book),items=nutritionCandidates(book,[45000]);
    const partial=items.find(item=>item.source.row===first.id)!;
    expect(partial.values).toEqual(first.values);
    expect(partial.missing).toEqual(['protein','fat','carbs','sugar','sodium']);
    expect(partial.selected).toBe(true);
    const known=items.find(item=>item.source.row===complete.id)!;
    expect(known.missing).toEqual([]);expect(known.values.calories).toBe('0');
    expect(known.selected).toBe(false);
    const logged=items.find(item=>item.kind==='logged')!;
    expect(logged.values.calories).toBe('123');
    expect(logged.missing).toEqual(['protein','fat','carbs','sugar','sodium']);
    expect(book).toEqual(before);
  });
  it('keeps Home cooked available first without seeding or duplicating saved restaurants',()=>{
    const book=fixture(1),empty=structuredClone(book);
    expect(restaurantChoices(book)).toEqual([{id:'',name:'Home cooked'}]);
    expect(book).toEqual(empty);
    const food=addDraftFood(book,45000),data=captureData(book);
    setRestaurant(book,food,'Synthetic cafe');
    data.restaurants.push({id:'legacy-home',name:'HOME COOKED'});
    const registry=structuredClone(data.restaurants);
    expect(restaurantChoices(book).map(item=>item.name)).toEqual(['Home cooked','Synthetic cafe']);
    setRestaurant(book,food,'  home COOKED  ');
    expect(food.restaurant).toBeUndefined();expect(food.restaurantText).toBe('Home cooked');
    expect(data.restaurants).toEqual(registry);
    deleteRestaurant(book,'legacy-home');
    expect(restaurantName(book,food)).toBe('Home cooked');
    expect(restaurantChoices(book).map(item=>item.name)).toEqual(['Home cooked','Synthetic cafe']);
    expect(()=>validateFoodCapture(data)).not.toThrow();
  });
  it('bundles Home cooked Draft foods with existing oil guidance without changing nutrition',()=>{
    const book=fixture(1),foods=[addDraftFood(book,45000),addDraftFood(book,45000)];
    foods.forEach((food,index)=>{food.values={food:'Home dish '+index,calories:index?'0':'123',notes:'Specified oil: 2g'};setRestaurant(book,food,'Home cooked');});
    captureData(book).restaurants.push({id:'legacy-home',name:'  HOME COOKED  '});
    foods[0].restaurant='legacy-home';delete foods[0].restaurantText;
    const before=structuredClone(book),batch=newNutritionBatch(book,[45000],defaultNutritionPrompt);
    for(const item of batch.items){item.selected=item.kind==='draft';item.includeNotes=true;}
    const prompt=generateNutritionPrompt(batch);
    expect(prompt.match(/### Draft food \/ Home cooked/g)).toHaveLength(1);
    expect(prompt.match(/"restaurant": "Home cooked"/g)).toHaveLength(2);
    expect(prompt).toContain('For dishes I label homemade or Home cooked');
    expect(prompt.match(/use a lower-oil estimate/g)).toHaveLength(1);
    expect(prompt).toContain('If I specify an amount, use that instead.');
    expect(prompt).toContain('Specified oil: 2g');
    expect(prompt).toContain('"calories": "123"');expect(prompt).toContain('"calories": "0"');
    expect(book).toEqual(before);
  });
  it('shares stable restaurant identities between Logged and Draft without changing consumption cells',()=>{
    const book=fixture(1);loggedFoods(book);
    const data=captureData(book),food=addDraftFood(book,45000);food.values.food='Draft dish';
    setRestaurant(book,food,'Synthetic cafe');
    const link={restaurant:food.restaurant};data.loggedDetails={'master:logged':link,'removed:row':{...link}};
    const cells=structuredClone(book.sheets.map(sheet=>sheet.cells)),master=book.tables.find(table=>table.id==='master')!;
    master.name='Renamed log';master.columns.reverse();master.columns.forEach(column=>column.name='Renamed '+column.id);
    renameRestaurant(book,food.restaurant!,'Renamed cafe');
    expect(restaurantName(book,food)).toBe('Renamed cafe');expect(restaurantName(book,link)).toBe('Renamed cafe');
    expect(restaurantFoods(book,food.restaurant!)).toEqual([{name:'Draft dish',kind:'Draft'},{name:'Logged meal',kind:'Logged'}]);
    expect(book.sheets.map(sheet=>sheet.cells)).toEqual(cells);
    setInput(book,book.sheets[1],'logged','mfood',"'Renamed meal");
    expect(restaurantFoods(book,food.restaurant!)[1].name).toBe('Renamed meal');
    deleteRestaurant(book,food.restaurant!);
    expect(data.restaurants).toEqual([]);expect(food.restaurant).toBeUndefined();expect(link.restaurant).toBeUndefined();
    expect(restaurantName(book,link)).toBe('Renamed cafe');expect(data.loggedDetails['removed:row']).toEqual({restaurantText:'Renamed cafe'});
    expect(()=>validateFoodCapture(data)).not.toThrow();
  });
  it('includes Logged restaurant context in immutable nutrition snapshots and detects later source changes',()=>{
    const book=fixture(1);loggedFoods(book);
    const data=captureData(book),link={restaurantText:'Typed restaurant'};data.loggedDetails={'master:logged':link};
    const batch=newNutritionBatch(book,[45000],'Template'),item=batch.items.find(item=>item.kind==='logged')!;
    for(const candidate of batch.items)candidate.selected=candidate===item;
    expect(item.restaurant).toBe('Typed restaurant');expect(generateNutritionPrompt(batch)).toContain('"restaurant": "Typed restaurant"');
    setRestaurant(book,link,'Reusable restaurant');
    expect(changedNutritionSnapshots(book,batch)).toContain(item.key);
    appendNewFood(book,batch);expect(item.restaurant).toBe('Typed restaurant');
    const next=newNutritionBatch(book,[45000],'Template');expect(next.items.find(candidate=>candidate.key===item.key)?.restaurant).toBe('Reusable restaurant');
    const roundtrip=JSON.parse(JSON.stringify(data));expect(()=>validateFoodCapture(roundtrip)).not.toThrow();
  });
  it('validates optional Logged metadata without accepting malformed keys, values or unknown fields',()=>{
    const data=captureData(fixture(1));expect(()=>validateFoodCapture(data)).not.toThrow();
    for(const loggedDetails of [[],{'no-row':{}},{'master:row':{restaurant:3}},{'master:row':{restaurantText:{}}},{'master:row':{unexpected:'value'}}]){
      expect(()=>validateFoodCapture({...data,loggedDetails})).toThrow('logged food details');
    }
    expect(()=>validateFoodCapture({...data,loggedDetails:{'master:row':{restaurantText:'Unlinked text'}}})).not.toThrow();
  });
  it('keeps Multi requests without Notes valid across saved batch reloads',()=>{
    const book=fixture(1),food=addDraftFood(book,45000);food.mode='multi';food.values.food='Rice\nSoup';food.parts=[{id:'one',text:'Rice'},{id:'two',text:'Soup'}];
    captureData(book).builder=newNutritionBatch(book,[45000],'Template');
    const saved=structuredClone(book.foodCapture);
    expect(saved!.builder!.items.filter(item=>item.kind==='draft').map(item=>item.values)).toEqual([{food:'Rice'},{food:'Soup'}]);
    expect(()=>validateFoodCapture(saved)).not.toThrow();
  });
  it('accepts saved nutrition workflow choices and older batches, but rejects unknown tabs',()=>{
    const book=fixture(1),data=captureData(book),batch=newNutritionBatch(book,[45000],'Template');data.builder=batch;
    expect(()=>validateFoodCapture(data)).not.toThrow();
    for(const workflow of ['builder','converter'] as const){
      batch.workflow=workflow;expect(()=>validateFoodCapture(JSON.parse(JSON.stringify(data)))).not.toThrow();
    }
    for(const workflow of ['',null,false,{},'unknown']){
      expect(()=>validateFoodCapture({...data,builder:{...batch,workflow}})).toThrow('Invalid nutrition workflow.');
    }
  });
  it('limits a Draft quantity review to its declared food while preserving another pending choice',()=>{
    const book=fixture(900),data=captureData(book),engine=new Engine(book);
    data.foods=Array.from({length:1000},(_,index)=>({...draft({weight:'2',calories:'9'}),id:'draft-'+index,ingredient:{table:'ingredients',row:'r'+index%900}}));
    const other={food:'draft-1',ingredient:{table:'ingredients',row:'r1'},fields:['calories'] as const,manual:{calories:'9'},calculated:{calories:'4'}};
    data.nutritionConflicts=[{...other,fields:[...other.fields]}];
    const calls=countCells(engine),before=captureNutritionReview(book,engine,{drafts:new Set(['draft-0'])});
    expect([...before.drafts.keys()]).toEqual(['draft-0']);expect(before.logged.size).toBe(0);
    data.foods[0].values.weight='3';queueNutritionReview(book,before,engine);
    expect(data.nutritionConflicts).toHaveLength(2);expect(data.nutritionConflicts.find(review=>review.food==='draft-1')).toEqual(other);
    expect(nutritionReviewRows(book).find(row=>row.food==='draft-0')).toMatchObject({manual:'9',calculated:'6'});
    expect(calls.length).toBeLessThan(100);
  });
  it('shares dependency-tracked UNITFACTOR graphs without freezing successful or missing conversions',()=>{
    const book=fixture(3),sheet=book.sheets[0];conversions(book,[['tsp','tbsp',3],['tbsp','cup',16]]);
    for(const [row,formula]of [['r0','=UNITFACTOR("tsp","cup")'],['r1','=UNITFACTOR("cup","tsp")'],['r2','=UNITFACTOR("tsp","g")']])setInput(book,sheet,row,'food',formula);
    const engine=new Engine(book),calls=countCells(engine),read=(row:string)=>engine.cell('s',row,'food');
    expect(read('r0')).toBe(48);expect(read('r1')).toBe(1/48);expect(read('r2')).toMatchObject({error:'#N/A'});
    expect(calls.filter(call=>call.column==='factor')).toHaveLength(2);
    setInput(book,sheet,'c0','factor','4');engine.invalidate(['s:c0:factor']);
    expect(read('r0')).toBe(64);expect(read('r1')).toBe(1/64);
    setInput(book,sheet,'c1','to','g');engine.invalidate(['s:c1:to']);
    expect(read('r0')).toMatchObject({error:'#N/A'});expect(read('r2')).toBe(64);
    setInput(book,sheet,'c0','from','spoon');engine.invalidate(['s:c0:from']);
    expect(read('r2')).toMatchObject({error:'#N/A'});
  });
  it('retains conversion identities through table/column renames, column moves and a sheet move',()=>{
    const book=fixture(1);conversions(book,[['scoop','cup',.5]]);rememberNutritionConversions(book);rememberNutritionConversions(book);
    expect(book.references).toHaveLength(1);
    const table=book.tables.find(table=>table.id==='conversions')!,sheet=book.sheets[0];
    table.name='Renamed conversion table';table.columns.reverse();table.columns.forEach(column=>column.name='Renamed '+column.id);sheet.columns.reverse();
    const moved=structuredClone(sheet);moved.id='moved';moved.name='Moved units';book.sheets.push(moved);table.sheet=moved.id;
    for(const row of table.rows)for(const column of table.columns)delete sheet.cells[row+':'+column.column];
    setInput(book,sheet,'r0','food','=UNITFACTOR("scoop","cup")');
    const engine=new Engine(book);expect(engine.cell('s','r0','food')).toBe(.5);
    setInput(book,moved,'c0','factor','.25');engine.invalidate(['moved:c0:factor']);expect(engine.cell('s','r0','food')).toBe(.25);
  });
  it('captures stable destinations and raw linked portions independently of deduplicated reference requests',()=>{
    const book=fixture(1);loggedFoods(book);
    const master=structuredClone(book.sheets[1]),target={sheet:'master-sheet',table:'master'};
    const first=addDraftFood(book,45000,undefined,target);
    first.values={food:'Two mochi',amount:'2',unit:'each',calories:'999',notes:'Original note'};first.ingredient={table:'ingredients',row:'r0'};
    const second=addDraftFood(book,45000,first.id,{sheet:'other-sheet',table:'other-table'});
    second.values={food:'Explicit grams',weight:'47'};second.ingredient={...first.ingredient};
    expect(second.loggingTarget).toEqual(target);expect(second.loggingTarget).not.toBe(first.loggingTarget);
    const batch=newNutritionBatch(book,[45000],'Template');captureData(book).builder=batch;
    expect(batch.items.filter(item=>item.kind==='draft')).toHaveLength(0);
    expect(batch.linkedIntents).toMatchObject([{source:{row:first.id,part:first.id},values:{amount:'2',unit:'each',calories:'999'},overrides:{calories:'999'},target},{source:{row:second.id,part:second.id},values:{weight:'47'},overrides:{},target}]);
    expect(book.sheets[1]).toEqual(master);expect(()=>validateFoodCapture(book.foodCapture)).not.toThrow();
    const snapshot=structuredClone(batch.linkedIntents);first.values.amount='3';first.photos.push('photo-one');
    expect(changedLinkedNutritionIntents(book,batch)).toEqual([`draft:${first.id}:${first.id}`]);
    appendNewFood(book,batch);expect(batch.linkedIntents).toEqual(snapshot);
  });
  it('retains explicit unresolved legacy destinations and never recaptures promoted request identities as logging intents',()=>{
    const book=fixture(1),food=addDraftFood(book,45000);food.values.food='Original description';
    const batch=newNutritionBatch(book,[45000],'Template'),request=capturedItem(batch.items.find(item=>item.kind==='draft'));
    expect(request.loggingTarget).toBeUndefined();
    food.ingredient={table:'ingredients',row:'r0'};appendNewFood(book,batch);
    expect(batch.linkedIntents).toEqual([]);expect(changedNutritionSnapshots(book,batch)).toContain(request.key);
    const fresh=newNutritionBatch(book,[45000],'Template');
    expect(fresh.linkedIntents).toHaveLength(1);expect(fresh.linkedIntents![0].target).toBeUndefined();
    const legacy={...fresh};delete legacy.linkedIntents;appendNewFood(book,legacy);expect(legacy.linkedIntents).toBeUndefined();
  });
  it('appends new linked intents without refreshing captured source snapshots and validates override/target metadata',()=>{
    const book=fixture(1),data=captureData(book),first=draft({amount:'2',unit:'each',calories:'9'});data.foods.push(first);
    const batch=newNutritionBatch(book,[45000],'Template');data.builder=batch;
    const captured=structuredClone(batch.linkedIntents![0]),next={...draft({weight:'47'}),id:'new-linked'};data.foods.push(next);
    appendNewFood(book,batch);expect(batch.linkedIntents).toHaveLength(2);expect(batch.linkedIntents![0]).toEqual(captured);
    appendNewFood(book,batch);expect(batch.linkedIntents).toHaveLength(2);
    const invalid=structuredClone(data);invalid.builder!.linkedIntents![0].overrides.calories='wrong';
    expect(()=>validateFoodCapture(invalid)).toThrow('override snapshot');
    invalid.builder!.linkedIntents![0]=structuredClone(captured);invalid.builder!.linkedIntents![0].target={sheet:'s',table:''};
    expect(()=>validateFoodCapture(invalid)).toThrow('linked consumption snapshot');
  });
  it('requires a usable Ingredient reference, rejects partial/overflow bases and respects explicit basis overrides',()=>{
    const book=fixture(1),item=newNutritionBatch(book,[],'Template').items[0];
    item.values={food:'Reference',weight:'',amount:'',unit:'each'};
    expect(()=>nutritionReference(item)).toThrow('reference serving');
    item.basis='4 each';expect(()=>nutritionReference(item)).toThrow('cannot be replaced');item.values.unit='';
    item.basis='4 each';expect(nutritionReference(item)).toEqual({amount:4,unit:'each'});
    item.basis='40g';expect(nutritionReference(item)).toEqual({weight:40});
    expect(()=>parseServing('1'+''.padEnd(308,'0')+'kg')).toThrow('numeric range');
    item.selected=true;
    const batch=newNutritionBatch(book,[],'Template');batch.items=[item];
    expect(generateNutritionPrompt(batch)).toContain('"grams": 40');
    expect(generateNutritionPrompt(batch)).not.toContain('"unit": "each"');
  });
  it.each([
    {text:'14g, 1 each',expected:{weight:14,amount:1,unit:'each'}},
    {text:'14 g 1 each',expected:{weight:14,amount:1,unit:'each'}},
    {text:'14g,1each',expected:{weight:14,amount:1,unit:'each'}},
    {text:'14g1each',expected:{weight:14,amount:1,unit:'each'}},
    {text:'14 grams, 1½ custom scoops',expected:{weight:14,amount:1.5,unit:'custom scoops'}},
    {text:'1/2 g, 1 1/2 tsp',expected:{weight:.5,amount:1.5,unit:'tsp'}},
    {text:'40g',expected:{weight:40}},
    {text:'1 kg',expected:{weight:1000}},
    {text:'1/2 cup',expected:{amount:.5,unit:'cup'}},
    {text:'1½ custom scoops',expected:{amount:1.5,unit:'custom scoops'}},
    {text:'3 gummy bears',expected:{amount:3,unit:'gummy bears'}},
    {text:'14 gram flour',expected:{amount:14,unit:'gram flour'}},
  ])('parses compound gram and single-serving references: $text',({text,expected})=>{
    expect(parseServing(text)).toEqual(expected);
  });
  it.each(['14g, 1 each','14 g 1 each'])('uses all compound reference dimensions in the generated prompt: %s',basis=>{
    const book=fixture(1),batch=newNutritionBatch(book,[],'Template'),item=batch.items[0];
    item.values={food:'Reference',weight:'',amount:'',unit:''};item.basis=basis;item.selected=true;batch.items=[item];
    const before=structuredClone(item.values),prompt=generateNutritionPrompt(batch);
    const rows=JSON.parse(prompt.match(/```json\n([\s\S]*?)\n```/)![1]);
    expect(rows[0].nutritionBasis).toEqual({kind:'Ingredient reference serving',grams:14,amount:1,unit:'each'});
    expect(item.values).toEqual(before);
    item.values={food:'Captured reference',weight:'99',amount:'2',unit:'captured scoop'};
    expect(()=>generateNutritionPrompt(batch)).toThrow('cannot be replaced');
    item.basis='';
    expect(nutritionReference(item)).toEqual({weight:99,amount:2,unit:'captured scoop'});
  });
  it('keeps linked consumption out of requests, original descriptions intact and prompt text current after reviewed names/notes',()=>{
    const book=fixture(1),data=captureData(book),unlinked=draft({food:'Original with oil',weight:'40',notes:'Context note'},false);
    data.foods.push(unlinked,{...draft({food:'Linked consumption',weight:'2'}),id:'linked'});
    const batch=newNutritionBatch(book,[45000],'Template');data.builder=batch;
    expect(batch.items.filter(item=>item.kind==='draft')).toHaveLength(1);
    const item=batch.items.find(item=>item.kind==='draft')!;
    let prompt=generateNutritionPrompt(batch);expect(prompt).not.toContain('Context note');
    batch.generated=true;item.name='Reviewed name';item.includeNotes=true;refreshNutritionPrompt(batch);
    expect(batch.prompt).toContain('"dishInput": "Reviewed name"');expect(batch.prompt).toContain('"originalDescription": "Original with oil"');expect(batch.prompt).toContain('Context note');
    batch.days=[];refreshNutritionPrompt(batch);
    expect(batch.prompt).toBe('');expect(batch.promptIssue).toBe('Select at least one item.');
    batch.days=[45000];refreshNutritionPrompt(batch);expect(batch.promptIssue).toBeUndefined();
    expect(unlinked.values).toEqual({food:'Original with oil',weight:'40',notes:'Context note'});
  });
  it('restores dated name backups by batch, stable key, original description and Item ID, never by display name',()=>{
    const book=fixture(2),data=captureData(book),batch=newNutritionBatch(book,[],'Template');data.builder=batch;
    const version=saveNameVersion(data),encoded=encodeNameBackup(version);
    batch.items[0].name='Same display name';batch.items[1].name='Same display name';
    restoreNameVersion(batch,parseNameBackup(encoded));expect(batch.items.map(item=>item.name)).toEqual(['Food r0','Food r1']);
    const before=structuredClone(batch),bad=structuredClone(version);bad.names[0].key=bad.names[1].key;
    expect(()=>restoreNameVersion(batch,bad)).toThrow('identities');expect(batch).toEqual(before);
    bad.names[0]={...version.names[0],originalName:'Different source description'};
    expect(()=>restoreNameVersion(batch,bad)).toThrow('identities');expect(batch).toEqual(before);
    expect(()=>parseNameBackup('{"format":"fnt-backup","version":1}')).toThrow('nutrition-name backup');
  });
  it('reports changed or removed snapshots without overwriting captured payloads, Item IDs or reviewed names',()=>{
    const book=fixture(2),batch=newNutritionBatch(book,[],'Template'),original=structuredClone(batch.items);
    batch.items[0].name='Reviewed name';
    setInput(book,book.sheets[0],'r0','calories','999');
    book.tables[0].rows=book.tables[0].rows.filter(row=>row!=='r1');
    expect(changedNutritionSnapshots(book,batch)).toEqual(original.map(item=>item.key));
    appendNewFood(book,batch);
    expect(batch.items).toEqual(original.map((item,index)=>index?item:{...item,name:'Reviewed name'}));
  });
  it('queues manual conflicts only for changed recalculations and retains source/consumption values until review',()=>{
    const book=fixture(),food=draft({weight:'2',calories:'9'}),data=captureData(book);data.foods.push(food);
    const before=captureDraftNutrition(book,food.ingredient!),original={...food.values};
    writeIngredientValues(book,food.ingredient!,{calories:'3'});
    const reviews=queueDraftNutritionReview(book,before);
    expect(reviews).toMatchObject([{food:'draft',fields:['calories'],manual:{calories:'9'},calculated:{calories:'6'}}]);
    expect(food.values).toEqual(original);expect(ingredientRecord(book,food.ingredient!).values.calories).toBe('3');
    delete food.values.calories;
    queueDraftNutritionReview(book,captureDraftNutrition(book,food.ingredient!));
    expect(data.nutritionConflicts).toEqual([]);expect(scaledDraft(book,food).values.calories).toBe('6');
  });
  it('does not open manual calorie conflicts for unrelated source fields or name edits',()=>{
    const book=fixture(),food=draft({weight:'2',calories:'9'});captureData(book).foods.push(food);
    const before=captureDraftNutrition(book,food.ingredient!);
    writeIngredientValues(book,food.ingredient!,{food:'New display name',protein:'8'});
    expect(queueDraftNutritionReview(book,before)).toEqual([]);
    expect(food.ingredient).toEqual({table:'ingredients',row:'r0'});
    expect(scaledDraft(book,food).values).toMatchObject({food:'New display name',calories:'9',protein:'16'});
  });
  it('cleans unavailable nutrition conflicts without realizing an unused calculation Engine',()=>{
    const book=fixture(1),data=captureData(book),before=captureNutritionReview(book);
    data.nutritionConflicts=[{kind:'logged',food:'missing:row',target:{sheet:'missing',table:'missing',row:'row'},fields:['calories'],manual:{calories:'9'},calculated:{calories:'2'}}];
    const begin=vi.spyOn(Engine.prototype,'beginPass');
    try{
      expect(queueNutritionReview(book,before)).toEqual([]);
      expect(data.nutritionConflicts).toEqual([]);
      expect(begin).not.toHaveBeenCalled();
    }finally{begin.mockRestore();}
  });
  it('begins a supplied nutrition Engine once and retains foreign-workbook rejection',()=>{
    const book=fixture(1),before=captureNutritionReview(book),engine=new Engine(book),foreign=new Engine(fixture(1));
    const begin=vi.spyOn(engine,'beginPass'),foreignBegin=vi.spyOn(foreign,'beginPass');
    try{
      expect(queueNutritionReview(book,before,engine)).toEqual([]);
      expect(begin).toHaveBeenCalledTimes(1);
      expect(()=>queueNutritionReview(book,before,foreign)).toThrow('different workbook');
      expect(foreignBegin).toHaveBeenCalledTimes(1);
    }finally{begin.mockRestore();foreignBegin.mockRestore();}
  });
  it('reuses an explicitly invalidated Engine when queuing actual Logged recalculations',()=>{
    const book=fixture(1);loggedFoods(book);
    const source=book.sheets[0],master=book.sheets[1];
    master.cells['logged:mcalories']={value:123,calculation:compile('=Ingredients!E2*2',book,master.id,'logged','mcalories')};
    const engine=new Engine(book),before=captureNutritionReview(book,engine);
    setInput(book,source,'r0','calories','3');engine.invalidate(['s:r0:calories']);
    const begin=vi.spyOn(engine,'beginPass');
    try{
      expect(queueNutritionReview(book,before,engine)).toMatchObject([{kind:'logged',fields:['calories'],manual:{calories:'123'},calculated:{calories:'6'}}]);
      expect(begin).toHaveBeenCalledTimes(1);
      expect(master.cells['logged:mcalories'].value).toBe(123);
    }finally{begin.mockRestore();}
  });
  it.each([false,true])('reviews transitive bulk dependencies for Logged and Draft with projected scope %s',projected=>{
    const book=fixture(2);loggedFoods(book);
    const source=book.sheets[0],master=book.sheets[1],food=draft({weight:'2',calories:'9'});captureData(book).foods.push(food);
    captureData(book).ingredientMappings.push({table:'ingredients',fields:Object.fromEntries(book.tables[0].columns.map(column=>[column.id,column.id]))});
    setInput(book,source,'r0','calories','=E3*2');
    master.cells['logged:mcalories']={value:123,calculation:compile('=Ingredients!E2*2',book,master.id,'logged','mcalories')};
    const before=captureNutritionReview(book,new Engine(book),projected?{cells:new Set(['s:r1:calories','s:r1:protein'])}:'all');
    setInput(book,source,'r1','calories','6');setInput(book,source,'r1','protein','8');
    queueNutritionReview(book,before);
    expect(book.foodCapture!.nutritionConflicts).toMatchObject([
      {food:'draft',fields:['calories'],manual:{calories:'9'},calculated:{calories:'24'}},
      {kind:'logged',food:'master:logged',fields:['calories'],manual:{calories:'123'},calculated:{calories:'24'}}
    ]);
    expect(food.values).toEqual({weight:'2',calories:'9'});expect(master.cells['logged:mcalories'].value).toBe(123);
    expect(()=>validateFoodCapture(book.foodCapture)).not.toThrow();
    const pending=structuredClone(book),rows=nutritionReviewRows(book);
    resolveNutritionReview(book,rows.map(row=>({row,calculated:row.kind==='logged'})));
    expect(food.values.calories).toBe('9');expect(new Engine(book).cell(master.id,'logged','mcalories')).toBe(24);
    expect(book.foodCapture!.nutritionConflicts).toEqual([]);
    const restored=applyUndo(book,structuralUndo(pending,book)).book;
    expect(restored).toEqual(pending);
  });
  it.each([false,true])('tracks conversion factors through renamed stable mappings with projected scope %s',projected=>{
    const book=fixture(1);loggedFoods(book);
    const data=captureData(book),source=book.sheets[0],master=book.sheets[1];
    data.ingredientMappings.push({table:'ingredients',fields:Object.fromEntries(book.tables[0].columns.map(column=>[column.id,column.id]))});
    for(const [field,value]of Object.entries({weight:'100',amount:'1',unit:'portion',calories:'10'}))setInput(book,source,'r0',field,value);
    conversions(book,[['cup','portion',1]]);rememberNutritionConversions(book);
    data.foods.push(draft({amount:'2',unit:'cup',calories:'99'}));
    master.cells['logged:mcalories']={value:123,calculation:compile('=Ingredients!E2*UNITFACTOR("cup","portion")*2',book,master.id,'logged','mcalories')};
    book.tables[0].name='Renamed reference';book.tables[0].columns.reverse();book.tables[0].columns.forEach(column=>column.name='Renamed '+column.id);
    const conversion=book.tables.find(table=>table.id==='conversions')!;conversion.name='Renamed units';conversion.columns.forEach(column=>column.name='Renamed '+column.id);
    const before=captureNutritionReview(book,new Engine(book),projected?{cells:new Set(['s:c0:factor'])}:'all');
    setInput(book,source,'c0','factor','2');queueNutritionReview(book,before);
    const rows=nutritionReviewRows(book);expect(rows.map(row=>[row.kind,row.calculated])).toEqual([['draft','40'],['logged','40']]);
    resolveNutritionReview(book,rows.map(row=>({row,calculated:true})));
    expect(new Engine(book).cell(master.id,'logged','mcalories')).toBe(40);
    expect(scaledDraft(book,data.foods[0]).values).toMatchObject({amount:'2',unit:'cup',weight:'400',calories:'40'});
    expect(data.foods[0].values).toEqual({amount:'2',unit:'cup'});
  });
  it('rejects stale or unavailable recalculation choices atomically and allows keeping the original manual value',()=>{
    const book=fixture(1);loggedFoods(book);
    const source=book.sheets[0],master=book.sheets[1];
    master.cells['logged:mcalories']={value:123,calculation:compile('=Ingredients!E2/Ingredients!B2',book,master.id,'logged','mcalories')};
    let before=captureNutritionReview(book);
    setInput(book,source,'r0','weight','0');queueNutritionReview(book,before);
    let rows=nutritionReviewRows(book);expect(rows[0].calculated).toBe('#DIV/0!');
    const invalid=structuredClone(book);
    expect(()=>resolveNutritionReview(book,rows.map(row=>({row,calculated:true})))).toThrow('unavailable');
    expect(book).toEqual(invalid);
    resolveNutritionReview(book,rows.map(row=>({row,calculated:false})));
    expect(master.cells['logged:mcalories'].value).toBe(123);expect(book.foodCapture!.nutritionConflicts).toEqual([]);
    before=captureNutritionReview(book);setInput(book,source,'r0','weight','2');queueNutritionReview(book,before);
    rows=nutritionReviewRows(book);expect(rows[0].calculated).toBe('1');
    setInput(book,source,'r0','calories','8');
    const stale=structuredClone(book);
    expect(()=>resolveNutritionReview(book,rows.map(row=>({row,calculated:true})))).toThrow('changed');
    expect(book).toEqual(stale);
    resolveNutritionReview(book,nutritionReviewRows(book).map(row=>({row,calculated:true})));
    expect(new Engine(book).cell(master.id,'logged','mcalories')).toBe(4);
  });
  it('queues consumed-quantity changes but not explicit new overrides, and removes deleted Logged targets',()=>{
    const book=fixture(1);loggedFoods(book);
    const master=book.sheets[1],table=book.tables.find(table=>table.id==='master')!;
    table.columns.push({id:'amount',column:'amount',name:'Amount'});master.columns.push({id:'amount',label:'Amount'});
    master.mealLog!.fields.amount='amount';setInput(book,master,'logged','amount','2');
    master.cells['logged:mcalories']={value:123,calculation:compile('=Ingredients!E2*F3',book,master.id,'logged','mcalories')};
    let before=captureNutritionReview(book);setInput(book,master,'logged','amount','3');queueNutritionReview(book,before);
    expect(nutritionReviewRows(book)).toMatchObject([{kind:'logged',manual:'123',calculated:'6'}]);
    resolveNutritionReview(book,nutritionReviewRows(book).map(row=>({row,calculated:false})));
    before=captureNutritionReview(book);setInput(book,master,'logged','mcalories','555');queueNutritionReview(book,before);
    expect(book.foodCapture!.nutritionConflicts).toEqual([]);expect(master.cells['logged:mcalories'].value).toBe(555);
    before=captureNutritionReview(book);setInput(book,master,'logged','amount','4');queueNutritionReview(book,before);
    expect(nutritionReviewRows(book)[0].calculated).toBe('8');
    before=captureNutritionReview(book);table.rows=table.rows.filter(row=>row!=='logged');master.rows=master.rows.filter(row=>row.id!=='logged');
    queueNutritionReview(book,before);expect(book.foodCapture!.nutritionConflicts).toEqual([]);
  });
  it('does not use cached manual cells to hide self-cycles or enable a mutually circular set of recalculations',()=>{
    const book=fixture(1);loggedFoods(book);
    const master=book.sheets[1],table=book.tables.find(table=>table.id==='master')!;
    table.columns.push({id:'protein',column:'protein',name:'Protein'});master.columns.push({id:'protein',label:'Protein'});master.mealLog!.fields.protein='protein';
    master.cells['logged:mcalories']={value:123,calculation:{kind:'literal',value:1}};
    master.cells['logged:protein']={value:7,calculation:{kind:'literal',value:1}};
    const before=captureNutritionReview(book);
    const self=compile('=E3*2',book,master.id,'logged','mcalories'),engine=new Engine(book);
    expect(engine.cell(master.id,'logged','mcalories')).toBe(123);
    expect(engine.evaluateCalculation(self,master.id,'logged','mcalories')).toMatchObject({error:'#CYCLE!'});
    expect(engine.cell(master.id,'logged','mcalories')).toBe(123);
    master.cells['logged:mcalories'].calculation=compile('=F3*2',book,master.id,'logged','mcalories');
    master.cells['logged:protein'].calculation=self;
    queueNutritionReview(book,before);
    const rows=nutritionReviewRows(book);expect(rows.map(row=>row.calculated)).toEqual(['14','246']);
    const saved=structuredClone(book);
    expect(()=>resolveNutritionReview(book,rows.map(row=>({row,calculated:true})))).toThrow('unavailable');
    expect(book).toEqual(saved);
    resolveNutritionReview(book,rows.map(row=>({row,calculated:row.field==='calories'})));
    expect(new Engine(book).cell(master.id,'logged','mcalories')).toBe(14);
    expect(master.cells['logged:protein'].value).toBe(7);
  });
  it('scopes Draft metadata recalculation without reevaluating Logged overrides or losing their pending choices',()=>{
    const book=fixture(1);loggedFoods(book);
    const data=captureData(book),source=book.sheets[0],master=book.sheets[1],food=draft({weight:'2',calories:'9'});data.foods.push(food);
    data.ingredientMappings.push({table:'ingredients',fields:Object.fromEntries(book.tables[0].columns.map(column=>[column.id,column.id]))});
    master.cells['logged:mcalories']={value:123,calculation:compile('=Ingredients!E2*2',book,master.id,'logged','mcalories')};
    const before=captureNutritionReview(book);setInput(book,source,'r0','calories','3');queueNutritionReview(book,before);
    resolveNutritionReview(book,nutritionReviewRows(book).filter(row=>row.kind==='draft').map(row=>({row,calculated:false})));
    const logged=structuredClone(data.nutritionConflicts),engine=new Engine(book),calls=countCells(engine),metadata=captureNutritionReview(book,engine,'draft');
    food.values.weight='4';queueNutritionReview(book,metadata,engine);
    expect(calls.filter(call=>call.sheet===master.id)).toEqual([]);
    expect(data.nutritionConflicts!.filter(review=>review.kind==='logged')).toEqual(logged);
    expect(data.nutritionConflicts!.find(review=>review.kind!=='logged')).toMatchObject({fields:['calories'],calculated:{calories:'12'}});
  });
  it('constructs a historical Engine only when a projected edit needs nutrition values',()=>{
    const book=fixture(2);loggedFoods(book);
    const master=book.sheets[1];
    master.cells['logged:mcalories']={value:123,calculation:compile('=Ingredients!E2*2',book,master.id,'logged','mcalories')};
    let created=0;
    const reader=()=>{created++;return new Engine(book);};
    const unrelated=captureNutritionReview(book,reader,{cells:new Set(['unrelated:row:column'])});
    expect(unrelated.drafts.size).toBe(0);expect(unrelated.logged.size).toBe(0);expect(created).toBe(0);
    const affected=captureNutritionReview(book,reader,{cells:new Set([`${book.sheets[0].id}:r0:calories`])});
    expect(affected.logged.has('master:logged')).toBe(true);expect(created).toBe(1);
  });
  it('reviews a manual Logged override entered after Add as ingredient installs its live formula',()=>{
    const book=fixture(1);loggedFoods(book);
    const master=book.sheets[1],table=book.tables.find(table=>table.id==='master')!;
    table.columns.push({id:'grams',column:'grams',name:'Grams'});master.columns.push({id:'grams',label:'Grams'});master.mealLog!.fields.weight='grams';
    master.cells['logged:grams']={value:2};
    const identity=addMealIngredient(book,master,'logged'),source=book.sheets[0],sourceTable=book.tables[0];
    expect(master.cells['logged:mcalories'].formula??master.cells['logged:mcalories'].calculation).toBeDefined();
    expect(new Engine(book).cell(master.id,'logged','mcalories')).toBe(123);
    setInput(book,master,'logged','mcalories','123');
    const before=captureNutritionReview(book);
    sourceTable.columns.reverse();sourceTable.columns.forEach(column=>column.name='Renamed '+column.id);sourceTable.name='Renamed source';
    table.columns.forEach(column=>column.name='Renamed '+column.id);
    setInput(book,source,identity.row,'calories','124');queueNutritionReview(book,before);
    const rows=nutritionReviewRows(book);expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({kind:'logged',manual:'123',calculated:'124'});
    expect(master.cells['logged:mcalories'].value).toBe(123);
    resolveNutritionReview(book,rows.map(row=>({row,calculated:true})));
    expect(new Engine(book).cell(master.id,'logged','mcalories')).toBe(124);
    expect(master.cells['logged:grams'].value).toBe(2);expect(source.cells[`${identity.row}:weight`].value).toBe(2);
    expect(master.cells['logged:mfood'].binding).toMatchObject(identity);
  });
  it('keeps plain linked manual nutrition separate from unbound text and rejects missing source values',()=>{
    const book=fixture(1);loggedFoods(book);
    const master=book.sheets[1],table=book.tables.find(table=>table.id==='master')!;
    table.columns.push({id:'grams',column:'grams',name:'Grams'});master.columns.push({id:'grams',label:'Grams'});master.mealLog!.fields.weight='grams';
    master.cells['linked:grams']={value:2};master.cells['linked:mcalories']={value:9};
    master.cells['logged:mfood']={value:'Food r0'};
    const before=captureNutritionReview(book);
    expect([...before.logged.keys()]).toEqual(['master:linked']);
    setInput(book,book.sheets[0],'r0','calories','');queueNutritionReview(book,before);
    let rows=nutritionReviewRows(book);expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({manual:'9',calculated:'#VALUE!'});
    const unchanged=structuredClone(book);
    expect(()=>resolveNutritionReview(book,rows.map(row=>({row,calculated:true})))).toThrow('unavailable');expect(book).toEqual(unchanged);
    resolveNutritionReview(book,rows.map(row=>({row,calculated:false})));
    const missing=captureNutritionReview(book);setInput(book,book.sheets[0],'r0','calories','3');queueNutritionReview(book,missing);
    rows=nutritionReviewRows(book);expect(rows[0]).toMatchObject({manual:'9',calculated:'6'});
    resolveNutritionReview(book,rows.map(row=>({row,calculated:true})));
    expect(new Engine(book).cell(master.id,'linked','mcalories')).toBe(6);expect(master.cells['logged:mcalories'].value).toBe(123);
  });
  it('projects an explicit Logged Ingredient rebind even when its old formula references only source IDs',()=>{
    const book=fixture(2);loggedFoods(book);
    const master=book.sheets[1],table=book.tables.find(table=>table.id==='master')!;
    table.columns.push({id:'grams',column:'grams',name:'Grams'});master.columns.push({id:'grams',label:'Grams'});master.mealLog!.fields.weight='grams';
    master.cells['linked:grams']={value:2};master.cells['linked:mcalories']={value:9};
    setInput(book,book.sheets[0],'r1','calories','5');
    const before=captureNutritionReview(book,new Engine(book),{cells:new Set([`${master.id}:linked:mfood`])});
    master.cells['linked:mfood'].binding!.row='r1';queueNutritionReview(book,before);
    expect(nutritionReviewRows(book)).toMatchObject([{kind:'logged',manual:'9',calculated:'10'}]);
    expect(master.cells['linked:mcalories'].value).toBe(9);
  });
  it('does not derive plain manual nutrition from an Ingredient row or name column outside its source table',()=>{
    for(const missing of ['row','column']){
      const book=fixture(2);loggedFoods(book);
      const master=book.sheets[1],table=book.tables.find(table=>table.id==='master')!,source=book.tables[0];
      table.columns.push({id:'grams',column:'grams',name:'Grams'});master.columns.push({id:'grams',label:'Grams'});master.mealLog!.fields.weight='grams';
      master.cells['linked:grams']={value:2};master.cells['linked:mcalories']={value:9};
      expect(captureNutritionReview(book).logged.has('master:linked')).toBe(true);
      const binding=master.cells['linked:mfood'].binding!;
      if(missing==='row')source.rows=source.rows.filter(row=>row!==binding.row);
      else source.columns=source.columns.filter(column=>column.id!==binding.column);
      const before=captureNutritionReview(book);
      expect(before.logged.has('master:linked')).toBe(false);
      setInput(book,book.sheets[0],binding.row,'calories','3');queueNutritionReview(book,before);
      expect(nutritionReviewRows(book)).toEqual([]);
      expect(master.cells['linked:mcalories'].value).toBe(9);
    }
  });
  it('reviews plain linked unit portions without filling consumption fields or accepting self-cycles',()=>{
    const book=fixture(1);loggedFoods(book);
    const master=book.sheets[1],table=book.tables.find(table=>table.id==='master')!,source=book.sheets[0];
    for(const [id,name]of [['amount','Amount'],['unit','Unit']]){
      table.columns.push({id,column:id,name});master.columns.push({id,label:name});
    }
    master.mealLog!.fields.amount='amount';master.mealLog!.fields.unit='unit';
    master.cells['linked:amount']={value:2};master.cells['linked:unit']={value:'each'};master.cells['linked:mcalories']={value:99};
    setInput(book,source,'r0','weight','40');setInput(book,source,'r0','amount','4');setInput(book,source,'r0','unit',"'each");setInput(book,source,'r0','calories','80');
    let before=captureNutritionReview(book);setInput(book,source,'r0','amount','2');queueNutritionReview(book,before);
    let rows=nutritionReviewRows(book);expect(rows[0]).toMatchObject({manual:'99',calculated:'80'});
    resolveNutritionReview(book,rows.map(row=>({row,calculated:false})));
    before=captureNutritionReview(book);
    source.cells['r0:calories']={formula:{kind:'ref',sheet:master.id,row:'linked',column:'mcalories',absRow:true,absCol:true}};
    queueNutritionReview(book,before);rows=nutritionReviewRows(book);expect(rows[0].calculated).toBe('#CYCLE!');
    expect(()=>resolveNutritionReview(book,rows.map(row=>({row,calculated:true})))).toThrow('unavailable');
    expect(master.cells['linked:mcalories'].value).toBe(99);expect(master.cells['linked:amount'].value).toBe(2);
    expect(master.cells['linked:unit'].value).toBe('each');expect(master.cells['linked:mweight']).toBeUndefined();
  });
  it('lets a restored stale review acknowledge a missing target without altering any current cells',()=>{
    const book=fixture(1);loggedFoods(book);
    const master=book.sheets[1];master.cells['logged:mcalories']={value:123,calculation:compile('=Ingredients!E2*2',book,master.id,'logged','mcalories')};
    const before=captureNutritionReview(book);setInput(book,book.sheets[0],'r0','calories','3');queueNutritionReview(book,before);
    book.tables=book.tables.filter(table=>table.id!=='master');
    const cells=structuredClone(book.sheets.map(sheet=>sheet.cells)),rows=nutritionReviewRows(book);
    expect(rows).toHaveLength(1);expect(rows[0].calculated).toContain('Unavailable');
    expect(()=>resolveNutritionReview(book,rows.map(row=>({row,calculated:true})))).toThrow('unavailable');
    resolveNutritionReview(book,rows.map(row=>({row,calculated:false})));
    expect(book.foodCapture!.nutritionConflicts).toEqual([]);expect(book.sheets.map(sheet=>sheet.cells)).toEqual(cells);
  });
  it('shares one source context across a thousand manual Drafts and queues only changed dependencies',()=>{
    const book=fixture(900),data=captureData(book),engine=new Engine(book),calls=countCells(engine);
    data.foods=Array.from({length:1000},(_,index)=>({...draft({weight:'2',calories:'9'}),id:'draft-'+index,ingredient:{table:'ingredients',row:'r'+index%900}}));
    const before=captureNutritionReview(book,engine);
    setInput(book,book.sheets[0],'r0','calories','3');engine.invalidate(['s:r0:calories']);queueNutritionReview(book,before,engine);
    expect(data.nutritionConflicts?.map(review=>review.food)).toEqual(['draft-0','draft-900']);
    expect(calls.length).toBeLessThan(24000);
    expect(data.foods.every(food=>food.values.calories==='9'&&food.values.weight==='2')).toBe(true);
  });
  it('projects a source edit across 1000 Drafts and 6000 Logged overrides while preserving unrelated pending choices',()=>{
    const book=fixture(900);loggedFoods(book);
    const master=book.sheets[1],table=book.tables.find(table=>table.id==='master')!,data=captureData(book),source=book.sheets[0];
    data.ingredientMappings.push({table:'ingredients',fields:Object.fromEntries(book.tables[0].columns.map(column=>[column.id,column.id]))});
    const fields=['calories','protein','fat','carbs','sugar','sodium'] as const;
    for(const field of fields)if(field!=='calories'){
      const id='m'+field;table.columns.push({id,column:id,name:field});master.columns.push({id,label:field});master.mealLog!.fields[field]=id;
    }
    table.rows=Array.from({length:1000},(_,index)=>'log-'+index);master.rows=['mh',...table.rows].map(id=>({id}));master.cells={};
    table.rows.forEach((row,index)=>{
      master.cells[`${row}:mfood`]={value:'Logged '+index};
      for(const field of fields)master.cells[`${row}:m${field}`]={value:9,calculation:{kind:'binary',op:'*',left:{kind:'ref',sheet:source.id,row:'r'+index%900,column:field,absRow:true,absCol:true},right:{kind:'literal',value:2}}};
    });
    data.foods=Array.from({length:1000},(_,index)=>({...draft({weight:'2',calories:'9'}),id:'draft-'+index,ingredient:{table:'ingredients',row:'r'+index%900}}));
    const prior={kind:'logged' as const,food:'master:log-1',target:{sheet:master.id,table:table.id,row:'log-1'},fields:['protein'] as ('protein')[],manual:{protein:'9'},calculated:{protein:'4'}};
    data.nutritionConflicts=[prior];
    const engine=new Engine(book),calls=countCells(engine),before=captureNutritionReview(book,engine,{cells:new Set(['s:r0:calories'])});
    expect([...before.drafts.keys()]).toEqual(['draft-0','draft-900']);expect([...before.logged.keys()]).toEqual(['master:log-0','master:log-900']);
    setInput(book,source,'r0','calories','3');engine.invalidate(['s:r0:calories']);queueNutritionReview(book,before,engine);
    expect(data.nutritionConflicts).toHaveLength(5);expect(data.nutritionConflicts.find(review=>review.food===prior.food)).toEqual(prior);
    expect(data.nutritionConflicts.filter(review=>review.food!==prior.food).every(review=>review.calculated.calories==='6')).toBe(true);
    expect(calls.length).toBeLessThan(150);
    expect(master.cells['log-0:mcalories'].value).toBe(9);expect(data.foods[0].values.calories).toBe('9');
  });
  it('applies Ingredient values by mapped column identity after renames, preserving notes/photos and formula inputs',()=>{
    const book=fixture(),identity={table:'ingredients',row:'r0'},data=captureData(book);
    data.ingredientMappings.push({table:'ingredients',fields:Object.fromEntries(book.tables[0].columns.map(column=>[column.id,column.id]))});
    data.ingredientDetails['ingredients:r0']={notes:'Old notes',photos:['photo1']};
    for(const column of book.tables[0].columns)column.name='Renamed '+column.id;
    book.tables[0].columns.reverse();
    writeIngredientValues(book,identity,{food:'Literal =name',calories:'=10+2',notes:'New notes'});
    expect(ingredientRecord(book,identity).values).toMatchObject({food:'Literal =name',calories:'12'});
    expect(data.ingredientDetails['ingredients:r0']).toEqual({notes:'New notes',photos:['photo1']});
    const snapshot=structuredClone(book);
    expect(()=>writeIngredientValues(book,identity,{calories:'999',type:'Missing field'})).toThrow('Restore');
    expect(book).toEqual(snapshot);
  });
  it('writes Ingredient inputs without evaluating unused formulas and still rejects another workbook context',()=>{
    const book=fixture(),sheet=book.sheets[0],identity={table:'ingredients',row:'r0'};
    setInput(book,sheet,'r0','protein','=SUM(2,3)');
    const formula=structuredClone(sheet.cells['r0:protein']),reads=vi.spyOn(Engine.prototype,'cell');
    try{
      writeIngredientValues(book,identity,{calories:'12'});
      expect(reads).not.toHaveBeenCalled();
    }finally{reads.mockRestore();}
    expect(sheet.cells['r0:calories'].value).toBe(12);
    expect(sheet.cells['r0:protein']).toEqual(formula);
    const before=structuredClone(book),other=createFoodCaptureContext(fixture());
    expect(()=>writeIngredientValues(book,identity,{calories:'99'},other)).toThrow('different workbook');
    expect(book).toEqual(before);
  });
  it('applies staged Type choices as stable links and validates their saved metadata',()=>{
    const book=fixture(1),{sheet,binding}=ingredientTypes(book),identity={table:'ingredients',row:'r0'},data=captureData(book);
    data.ingredientEdits['ingredients:r0']={values:{type:'Synthetic category'},base:{type:''},typeBinding:binding};
    const saved=JSON.parse(JSON.stringify(data));expect(()=>validateFoodCapture(saved)).not.toThrow();
    for(const invalid of [{...binding,row:'bad/row'},{...binding,extra:'unexpected'}]){
      const copy=structuredClone(saved);copy.ingredientEdits['ingredients:r0'].typeBinding=invalid;
      expect(()=>validateFoodCapture(copy)).toThrow('staged Ingredient Type link');
    }
    writeIngredientValues(book,identity,{type:'Synthetic category'},undefined,binding);
    expect(sheet.cells['r0:type'].binding).toEqual(binding);
    book.tables[1].name='Renamed types';book.tables[1].columns[0].name='Renamed option';sheet.columns.reverse();
    setInput(book,sheet,'type-row','option',"'Renamed category");
    expect(ingredientRecord(book,identity,new Engine(book)).values.type).toBe('Renamed category');
  });
  it('rejects removed or renamed staged Type options before changing any Ingredient fields',()=>{
    const book=fixture(1),{sheet,binding}=ingredientTypes(book),identity={table:'ingredients',row:'r0'};
    setInput(book,sheet,'type-row','option',"'Changed category");
    const before=structuredClone(book);
    expect(()=>writeIngredientValues(book,identity,{calories:'999',type:'Synthetic category'},undefined,binding)).toThrow('option changed');
    expect(book).toEqual(before);
    book.tables[1].rows=[];const removed=structuredClone(book);
    expect(()=>writeIngredientValues(book,identity,{calories:'999',type:'Changed category'},undefined,binding)).toThrow('option was removed');
    expect(book).toEqual(removed);
  });
  it.each([10,100])('reads %i Ingredient rows linearly and retains values/order',count=>{
    const book=fixture(count),engine=new Engine(book),table=book.tables[0];let reads=0;
    table.rows=new Proxy(table.rows,{get(target,key,receiver){if(typeof key==='string'&&/^\d+$/.test(key))reads++;return Reflect.get(target,key,receiver);}});
    const calls=countCells(engine),context=createFoodCaptureContext(book,engine),items=ingredientList(book,context);
    expect(reads).toBe(2*count);
    expect(calls).toHaveLength(count*10);
    expect(items.map(item=>item.row)).toEqual(Array.from({length:count},(_,i)=>'r'+i));
    expect(items[0].values).toMatchObject({food:'Food r0',weight:'1',amount:'',calories:'2'});
    expect(items[0].missing).toEqual([]);
    expect(ingredientRecord(book,{table:table.id,row:'r0'},context).values).toEqual(items[0].values);
    expect(reads).toBe(2*count);
    expect(()=>ingredientRecord(book,{table:table.id,row:'removed'},context)).toThrow('removed');
  });
  it('finds formula-derived duplicate names using only names and stops early',()=>{
    const book=fixture(100);setInput(book,book.sheets[0],'r0','food','="  Match Me  "');
    const engine=new Engine(book),calls=countCells(engine),before=structuredClone(book);
    expect(()=>addDraftIngredient(book,draft({food:'match me'},false),engine)).toThrow('already exists');
    expect(calls).toEqual([{sheet:'s',row:'r0',column:'food'}]);
    expect(book).toEqual(before);
  });
  it('adds a nonduplicate Ingredient with normal cell semantics and independent photos',()=>{
    const book=fixture(),food=draft({food:'  New food  ',weight:'40',unit:'each',calories:'200',notes:'Recipe'},false);
    food.photos=['photo1'];const engine=new Engine(book),calls=countCells(engine);
    const identity=addDraftIngredient(book,food,engine);
    expect(calls.filter(call=>call.column==='food')).toHaveLength(3);
    expect(calls.every(call=>call.column==='food')).toBe(true);
    expect(book.tables[0].rows).toContain(identity.row);
    expect(food.ingredient).toEqual(identity);
    expect(ingredientRecord(book,identity).values).toMatchObject({food:'  New food  ',weight:'40',unit:'each',calories:'200'});
    food.photos.push('photo2');
    expect(captureData(book).ingredientDetails['ingredients:'+identity.row]).toEqual({notes:'Recipe',photos:['photo1']});
  });
  it('rejects mismatched readers even on same-unit and unlinked early returns',()=>{
    const book=fixture(),other=fixture(),engine=new Engine(other),context=createFoodCaptureContext(other,engine);
    expect(()=>createFoodCaptureContext(book,engine)).toThrow('different workbook');
    for(const reader of [engine,context]){
      for(const call of [
        ()=>ingredientList(book,reader),()=>ingredientRecord(book,{table:'ingredients',row:'r0'},reader),
        ()=>quantityFactor(book,'each','pieces',reader),()=>scaledDraft(book,draft({},false),reader),
        ()=>availableFoodDays(book,reader),()=>nutritionCandidates(book,[],reader),
        ()=>newNutritionBatch(book,[],'',reader),()=>addDraftIngredient(book,draft({food:'New'},false),reader)
      ])expect(call).toThrow('different workbook');
      const batch=newNutritionBatch(book,[],'');expect(()=>appendNewFood(book,batch,reader)).toThrow('different workbook');
    }
  });
  it('shares conversion source reads and caches both successful and missing paths',()=>{
    const book=fixture();conversions(book,[['a','b',2],['b','c',3]]);
    const engine=new Engine(book),calls=countCells(engine),context=createFoodCaptureContext(book,engine);
    expect(quantityFactor(book,' EACH ','pieces',context)).toBe(1);expect(calls).toHaveLength(0);
    expect(quantityFactor(book,'a','c',context)).toBe(6);expect(calls).toHaveLength(6);
    expect(quantityFactor(book,'c','a',context)).toBeCloseTo(1/6);
    expect(quantityFactor(book,'a','missing',context)).toBeUndefined();
    expect(context.conversions.get('a')?.has('missing')).toBe(true);
    const graph=context.conversionGraph!;
    const get=graph.get.bind(graph);let graphReads=0;graph.get=key=>{graphReads++;return get(key);};
    expect(quantityFactor(book,'a','missing',context)).toBeUndefined();
    expect(quantityFactor(book,'a','c',context)).toBe(6);
    expect(graphReads).toBe(0);expect(calls).toHaveLength(6);
  });
  it('retains duplicate overwrite, reciprocal, BFS and built-in precedence',()=>{
    const book=fixture();conversions(book,[['a','b',2],['a','b',4],['a','c',3],['b','d',5],['c','d',7],['kg','g',2000]]);
    const context=createFoodCaptureContext(book);
    expect(quantityFactor(book,'a','b',context)).toBe(4);
    expect(quantityFactor(book,'b','a',context)).toBe(.25);
    expect(quantityFactor(book,'a','d',context)).toBe(20);
    expect(quantityFactor(book,'kg','g',context)).toBe(2000);
    expect(quantityFactor(book,'g','kg',context)).toBe(.0005);
  });
  it('rejects overflow/underflow without selecting a later viable BFS route',()=>{
    for(const factor of [1e308,1e-308]){
      const book=fixture();conversions(book,[['a','b',factor],['a','c',2],['b','d',factor],['c','d',3]]);
      const context=createFoodCaptureContext(book);
      expect(quantityFactor(book,'a','d',context)).toBeUndefined();
      expect(quantityFactor(book,'a','d',context)).toBeUndefined();
    }
  });
  it('rebuilds request caches after formula/dependency and structural edits',()=>{
    const book=fixture();conversions(book,[['a','b',2]]);
    setInput(book,book.sheets[0],'c0','factor','=E2+1');
    const engine=new Engine(book),before=createFoodCaptureContext(book,engine);
    expect(quantityFactor(book,'a','b',before)).toBe(3);
    expect(quantityFactor(book,'a','c',before)).toBeUndefined();
    setInput(book,book.sheets[0],'r0','calories','4');engine.invalidate(['s:r0:calories']);
    const after=createFoodCaptureContext(book,engine);expect(quantityFactor(book,'a','b',after)).toBe(5);
    setInput(book,book.sheets[0],'c0','to',"'c");engine.invalidate(['s:c0:to']);
    const renamed=createFoodCaptureContext(book,engine);expect(quantityFactor(book,'a','b',renamed)).toBeUndefined();
    expect(quantityFactor(book,'a','c',renamed)).toBe(5);
    book.tables[0].rows=book.tables[0].rows.filter(row=>row!=='r0');
    expect(()=>ingredientRecord(book,{table:'ingredients',row:'r0'})).toThrow('removed');
  });
  it('scales multiple drafts with one graph, preserving zero and manual overrides',()=>{
    const book=fixture(1);conversions(book,[['portion','g',20]]);
    const engine=new Engine(book),calls=countCells(engine),context=createFoodCaptureContext(book,engine);
    const first=scaledDraft(book,draft({amount:'2',unit:'portion',calories:'999'}),context);
    expect(first.issue).toBeUndefined();expect(first.values).toMatchObject({weight:'40',calories:'999',protein:'80'});
    const zero=scaledDraft(book,draft({amount:'0',unit:'portion'}),context);
    expect(zero.issue).toBeUndefined();expect(zero.values).toMatchObject({weight:'0',calories:'0',protein:'0'});
    expect(calls.filter(call=>call.row.startsWith('c'))).toHaveLength(3);
  });
  it('scales against an amount-based serving and diagnoses missing conversion without fallback',()=>{
    const book=fixture(1),sheet=book.sheets[0];
    sheet.cells['r0:weight']={value:null};sheet.cells['r0:amount']={value:2};sheet.cells['r0:unit']={value:'each'};
    conversions(book,[['g','each',.5]]);
    expect(scaledDraft(book,draft({weight:'8'}))).toMatchObject({values:{calories:'4'}});
    expect(scaledDraft(book,draft({amount:'0',unit:'pieces'}))).toMatchObject({values:{calories:'0'}});
    const missing=scaledDraft(book,draft({amount:'2',unit:'unknown',calories:'777'}));
    expect(missing.issue).toBeTruthy();expect(missing.values.calories).toBe('777');
    expect(missing.values.protein).toBeUndefined();
  });
  it('retains zero placeholders in unused reference dimensions, not a zero reference divisor',()=>{
    const book=fixture(1),sheet=book.sheets[0];
    sheet.cells['r0:amount']={value:0};
    expect(scaledDraft(book,draft({weight:'2'}))).toMatchObject({values:{calories:'4'}});
    expect(scaledDraft(book,draft({weight:'2'})).issue).toBeUndefined();
    sheet.cells['r0:weight']={value:0};sheet.cells['r0:amount']={value:2};sheet.cells['r0:unit']={value:'each'};
    expect(scaledDraft(book,draft({amount:'4',unit:'pieces'}))).toMatchObject({values:{calories:'4'}});
    expect(scaledDraft(book,draft({amount:'4',unit:'pieces'})).issue).toBeUndefined();
  });
  it.each(['-1','Infinity','NaN','1e999'])('reports invalid consumed quantity %s without losing manual nutrients',value=>{
    const book=fixture(1),result=scaledDraft(book,draft({weight:value,calories:'777'}));
    expect(result.issue).toBeTruthy();expect(result.values.calories).toBe('777');
    expect(result.values.protein).toBeUndefined();
  });
  it('reports invalid reference quantities and arithmetic overflow explicitly',()=>{
    const book=fixture(1);
    for(const value of [-1,0,Infinity]){
      book.sheets[0].cells['r0:weight']={value};
      const result=scaledDraft(book,draft({weight:'1'}));expect(result.issue).toBeTruthy();
      expect(result.values.calories).toBeUndefined();
    }
    book.sheets[0].cells['r0:weight']={value:1e-308};
    expect(scaledDraft(book,draft({weight:'1e308'})).issue).toBeTruthy();
    book.sheets[0].cells['r0:weight']={value:1};
    book.sheets[0].cells['r0:calories']={value:1e308};
    const result=scaledDraft(book,draft({weight:'2'}));
    expect(result.issue).toContain('numeric range');expect(result.values.calories).toBeUndefined();
    expect(result.values.protein).toBe('4');
  });
  it('freezes Ingredient candidate photos and fingerprint independently of source changes',()=>{
    const book=fixture(1),data=captureData(book);
    data.ingredientDetails['ingredients:r0']={notes:'Recipe',photos:['photo1']};
    const item=nutritionCandidates(book,[])[0],fingerprint=item.fingerprint;
    data.ingredientDetails['ingredients:r0'].photos.push('photo2');
    expect(item.photos).toEqual(['photo1']);expect(item.fingerprint).toBe(fingerprint);
    item.photos.push('batch-photo');
    expect(data.ingredientDetails['ingredients:r0'].photos).toEqual(['photo1','photo2']);
  });
  it('skips captured Ingredient and draft payloads before reading values and retains batch IDs',()=>{
    const book=fixture(2),data=captureData(book),food=draft({food:'Draft'},false);
    food.mode='multi';food.parts=[{id:'part1',text:'One'},{id:'part2',text:'Two'}];data.foods.push(food);
    const batch=newNutritionBatch(book,[45000],'Template'),previous=structuredClone(batch.items);
    book.sheets[0].cells['r0:calories']={value:999};
    const engine=new Engine(book),calls=countCells(engine);
    Object.defineProperty(food,'photos',{get(){throw Error('Existing draft payload was evaluated');},configurable:true});
    expect(appendNewFood(book,batch,engine)).toBe(0);expect(calls).toHaveLength(0);
    expect(batch.items).toEqual(previous);
    delete data.ingredientDetails['ingredients:r0'];
    const table=book.tables[0],sheet=book.sheets[0];table.rows.push('new-row');sheet.rows.push({id:'new-row'});
    sheet.cells['new-row:food']={value:'New Ingredient'};
    const nextEngine=new Engine(book),nextCalls=countCells(nextEngine);
    expect(appendNewFood(book,batch,nextEngine)).toBe(1);
    expect(nextCalls.every(call=>call.row==='new-row')).toBe(true);
    expect(nextCalls).toHaveLength(10);
    expect(batch.items.slice(0,previous.length)).toEqual(previous);
    expect(batch.items.at(-1)?.id).toBe('I00005');
  });
  it('filters nutrition days using the same missing-nutrition readers as Draft and Logged food',()=>{
    const book=fixture(1);loggedFoods(book);
    const sheet=book.sheets[1],config=sheet.mealLog!;
    for(const field of ['protein','fat','carbs','sugar','sodium'] as const){
      sheet.columns.push({id:'m'+field,label:field});book.tables[1].columns.push({id:'m'+field,column:'m'+field,name:field});
      config.fields[field]='m'+field;
      sheet.cells['logged:m'+field]={value:0};
      sheet.cells['other:m'+field]={value:0};
    }
    sheet.cells['linked:mfood']={value:''};
    const data=captureData(book);
    data.foods.push({...draft({food:'Missing Draft'},false),date:45002},
      {...draft({food:'Complete Draft',calories:'0',protein:'0',fat:'0',carbs:'0',sugar:'0',sodium:'0'},false),id:'complete',date:45003});
    expect(availableFoodDays(book)).toEqual([45003,45002,45001,45000]);
    expect(availableFoodDays(book,undefined,true)).toEqual([45002]);
    sheet.cells['other:msugar']={value:null};
    expect(availableFoodDays(book,undefined,true)).toEqual([45002,45001]);
    data.foods[0].values.food='';
    expect(availableFoodDays(book,undefined,true)).toEqual([45001]);
  });
  it('does not request complete historical food alongside incomplete food on all available days',()=>{
    const book=fixture(1);loggedFoods(book);
    const sheet=book.sheets[1],config=sheet.mealLog!;
    for(const field of ['protein','fat','carbs','sugar','sodium'] as const){
      sheet.columns.push({id:'m'+field,label:field});book.tables[1].columns.push({id:'m'+field,column:'m'+field,name:field});
      config.fields[field]='m'+field;
      sheet.cells['logged:m'+field]={value:0};sheet.cells['other:m'+field]={value:0};
    }
    sheet.cells['other:msodium']={value:null};
    const complete=addDraftFood(book,45000);complete.values={food:'Complete synthetic zero',calories:'0',protein:'0',fat:'0',carbs:'0',sugar:'0',sodium:'0'};
    const missing=addDraftFood(book,45000);missing.values={food:'Incomplete synthetic food'};
    const days=availableFoodDays(book,undefined,true),batch=newNutritionBatch(book,days,'Template');
    expect(days).toEqual([45001,45000]);
    expect(batch.items.find(item=>!isPendingNutritionItem(item)&&item.source.row==='logged')).toMatchObject({selected:false,missing:[]});
    expect(batch.items.find(item=>!isPendingNutritionItem(item)&&item.source.row==='other')).toMatchObject({selected:true,missing:['sodium']});
    expect(batch.items.find(item=>!isPendingNutritionItem(item)&&item.source.row===complete.id)).toMatchObject({selected:false,missing:[]});
    const retained=batch.items.find(item=>!isPendingNutritionItem(item)&&item.source.row===missing.id)!;
    retained.name='Keep reviewed synthetic name';retained.selected=false;
    const before=structuredClone(batch.items);
    const added=addDraftFood(book,45000);added.values={...complete.values,food:'New complete synthetic food'};
    appendNewFood(book,batch);
    expect(batch.items.slice(0,before.length)).toEqual(before);
    expect(batch.items.find(item=>!isPendingNutritionItem(item)&&item.source.row===added.id)).toMatchObject({selected:false,missing:[]});
    for(const item of batch.items)if(item.kind==='ingredient')item.selected=false;
    const prompt=generateNutritionPrompt(batch);
    expect(prompt).not.toContain('Complete synthetic zero');expect(prompt).not.toContain('New complete synthetic food');
    expect(prompt).toContain(`"itemId": "${batch.items.find(item=>!isPendingNutritionItem(item)&&item.source.row==='other')!.id}"`);
  });
  it('skips existing logged payloads but still discovers selected dates and new rows',()=>{
    const book=fixture(1);loggedFoods(book);
    const batch=newNutritionBatch(book,[45000],'Template'),old=structuredClone(batch.items),engine=new Engine(book),calls=countCells(engine);
    expect(batch.items.map(item=>item.key)).toEqual(['ingredient:ingredients:r0','logged:master:logged']);
    expect(availableFoodDays(book,engine)).toEqual([45001,45000]);calls.length=0;
    expect(appendNewFood(book,batch,engine)).toBe(0);
    expect(calls.filter(call=>call.column!=='mmarker'&&call.column!=='mdate')).toEqual([]);
    expect(batch.items).toEqual(old);
    const master=book.tables[1],sheet=book.sheets[1];
    master.rows.splice(2,0,'new-log');sheet.rows.splice(3,0,{id:'new-log'});sheet.cells['new-log:mfood']={value:'New logged food'};
    expect(appendNewFood(book,batch)).toBe(1);
    expect(batch.items.at(-1)).toMatchObject({id:'I00003',key:'logged:master:new-log',name:'New logged food',date:45000});
    expect(batch.items.slice(0,old.length)).toEqual(old);
  });
});
