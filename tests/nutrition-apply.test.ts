import {describe,expect,it,vi} from 'vitest';
import {addDraftFood,appendSelectedNutritionMeals,captureData,changedNutritionSnapshots,ensureNutritionFlow,ingredientRecord,newNutritionBatch,nutrients,renameRestaurant,restaurantName,setRestaurant,updateDraftText,validateFoodCapture,type DraftFood,type FoodValues,type NutritionFlow} from '../src/food-capture';
import {Engine,scalar} from '../src/formula';
import {allTables,blankSheet,clone,getCell,key,moveColumns,renameColumn,setInput,type Workbook} from '../src/model';
import * as model from '../src/model';
import {renameTable} from '../src/table-management';
import {converterFields,converterLabels,parseNutritionTable,type ConverterRow} from '../src/nutrition-table';
import {prepareCertifiedNutritionApply,prepareNutritionApply,prepareNutritionPreview,preflightNutritionApply,validateConverterReceipt} from '../src/nutrition-apply';
import {converterReview,importTableReview,includeCapturedLinkedDrafts,newConverterState,type ConverterReview} from '../src/nutrition-converter';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {capturedBatch} from './nutrition-captured-fixture';
import {beginLoggedNutritionCorrection,isLoggedNutritionCorrection,nutritionRequestBatch,prepareNutritionRequest,stageNutritionRequestReview} from '../src/nutrition-requests';
import {newNutritionFreeformInputs} from '../src/nutrition-freeform-inputs';
import {newStandaloneConverterState} from '../src/nutrition-converter-import';
import {mealFormulaFixture} from './fixtures/meals-formula-update';
import {cookingContext,createCookingConfig} from '../src/cooking';
import {validateBook} from '../src/storage';

function fixture(){
  const nutrition=['food',...nutrients,'weight','amount','unit','notes'];
  const ingredientColumns=nutrition.map(id=>({id,column:id,name:({food:'Ingredients',weight:'Grams',amount:'Amount',unit:'Unit'} as Record<string,string>)[id]??id[0].toUpperCase()+id.slice(1)}));
  const masterColumns=['date','marker','label',...nutrition].map(id=>({id:'m'+id,column:'m'+id,name:({date:'Date',marker:'isDay',label:'Weight',food:'Food',weight:'Grams'} as Record<string,string>)[id]??id[0].toUpperCase()+id.slice(1)}));
  const book:Workbook={schema:1,id:'book',revision:0,title:'Synthetic converter fixture',names:[],pickerSources:{},sheets:[
    {id:'ingredients-sheet',name:'Ingredients',color:'',rows:['ih','ingredient'].map(id=>({id})),columns:ingredientColumns.map(column=>({id:column.column,label:column.name})),cells:{'ingredient:food':{value:'Mochi'},'ingredient:weight':{value:25},'ingredient:amount':{value:1},'ingredient:unit':{value:'each'}},groups:[],validations:[]},
    {id:'master-sheet',name:'Log',color:'',rows:['mh','day','logged','linked'].map(id=>({id})),columns:masterColumns.map(column=>({id:column.column,label:column.name})),cells:{'day:mdate':{value:45000},'day:mmarker':{value:true},'day:mlabel':{value:'x'},'logged:mfood':{value:'Same name'},'logged:mweight':{value:30},'linked:mfood':{binding:{table:'ingredients',row:'ingredient',column:'food'}}},groups:[],validations:[],mealLog:{table:'master',fields:Object.fromEntries(nutrition.map(field=>[field,'m'+field])),ingredients:{table:'ingredients',fields:Object.fromEntries(nutrition.map(field=>[field,field]))}}}
  ],tables:[{id:'ingredients',name:'Ingredients',sheet:'ingredients-sheet',header:'ih',rows:['ingredient'],columns:ingredientColumns},{id:'master',name:'Master',sheet:'master-sheet',header:'mh',rows:['day','logged','linked'],columns:masterColumns}]};
  const data=captureData(book);data.ingredientMappings.push({table:'ingredients',fields:Object.fromEntries(nutrition.map(field=>[field,field]))});
  return book;
}
function draft(book:Workbook,id:string,values:FoodValues,linked=false):DraftFood{
  const food=addDraftFood(book,45000);food.id=id;food.values={...values};food.loggingTarget={sheet:'master-sheet',table:'master'};food.restaurantText='Synthetic cafe';food.photos=['synthetic-photo'];
  if(linked)food.ingredient={table:'ingredients',row:'ingredient'};
  return food;
}
function setup(book:Workbook,flow:NutritionFlow='master'){
  const batch=capturedBatch(newNutritionBatch(book,[45000],'Synthetic prompt',undefined,flow));ensureNutritionFlow(book,flow).builder=batch;batch.generated=true;
  const rows=batch.items.filter(item=>item.selected).map(item=>{
    const row=Object.fromEntries(converterFields.map(field=>[field,''])) as ConverterRow;
    Object.assign(row,{id:item.id,name:item.name,calories:'70',protein:'1',fat:'2',carbs:'12',sugar:'6',sodium:'10'});
    if(item.kind==='ingredient')Object.assign(row,{weight:'25',amount:'1',unit:'each'});
    else if(item.kind==='logged')row.weight='30';
    return row;
  });
  const review:ConverterReview={batch:batch.id,rows,choices:{},linkedChoices:{},removeDescription:false};return{batch,review};
}
function cell(book:Workbook,row:string,field:string){return scalar(new Engine(book).cell('master-sheet',row,'m'+field));}
describe('tracked nutrition preview preparation',()=>{
  it.each(['logged','draft'] as const)('accepts a %s quantity correction already matching the returned response without restoring obsolete Amount',kind=>{
    const book=fixture(),sheet=book.sheets[1],food=kind==='draft'?draft(book,'quantity-corrected',{food:'Synthetic sparse serving',weight:'',amount:'4',unit:''}):undefined;
    if(kind==='logged'){setInput(book,sheet,'logged','mweight','');setInput(book,sheet,'logged','mamount','4');}
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind===kind)!,row=review.rows.find(row=>row.id===item.id)!;
    Object.assign(row,{weight:'8',amount:'',unit:''});
    if(food)food.values={...food.values,weight:'8',amount:'',unit:''};
    else{setInput(book,sheet,'logged','mweight','8');setInput(book,sheet,'logged','mamount','');}
    const before=clone(book),request=clone(batch);
    expect(preflightNutritionApply(book,batch,review).issues).toEqual([]);
    const result=prepareNutritionApply(book,batch,review),entry=result.receipt.entries.find(entry=>entry.item===item.id)!;
    expect(entry.values).toMatchObject({weight:'8',amount:'',unit:''});
    expect(cell(result.book,entry.target.row,'weight')).toBe(8);
    expect(cell(result.book,entry.target.row,'amount')).toBeNull();
    expect(entry.source.values).toMatchObject({amount:'4',unit:''});
    validateConverterReceipt(result.receipt);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
    expect(prepareNutritionApply(result.book,batch,review,[result.receipt]).alreadyApplied).toBe(true);
    expect(batch).toEqual(request);expect(book).toEqual(before);
  });
  it.each(['quantity','nutrition'] as const)('still refuses an unreviewed concurrent %s change when response quantity does not reconcile the exact source',change=>{
    const book=fixture(),sheet=book.sheets[1];setInput(book,sheet,'logged','mweight','');setInput(book,sheet,'logged','mamount','4');
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='logged')!,row=review.rows.find(row=>row.id===item.id)!;
    Object.assign(row,{weight:'8',amount:'',unit:''});setInput(book,sheet,'logged','mweight',change==='quantity'?'9':'8');setInput(book,sheet,'logged','mamount','');
    if(change==='nutrition')setInput(book,sheet,'logged','mcalories','999');
    const before=clone(book);
    expect(preflightNutritionApply(book,batch,review).issues).toContainEqual(expect.objectContaining({item:item.id,message:expect.stringContaining('Captured source changed')}));
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow('Captured source changed');expect(book).toEqual(before);
  });
  function sharedUnit(book:Workbook){
    const source=blankSheet('Shared units',2,1),header=source.rows[0].id,row=source.rows[1].id,column=source.columns[0].id;
    source.cells[key(row,column)]={value:'each',sharedText:true};
    book.sheets.push(source);
    book.tables!.push({id:'shared-units',name:'Shared units',sheet:source.id,header,rows:[row],columns:[{id:'unit',column,name:'Unit'}]});
    book.sheets[1].cells['logged:munit']={binding:{table:'shared-units',row,column:'unit',writeThrough:true}};
    return{source,row,column};
  }
  function freeze(value:unknown):void{
    if(!value||typeof value!=='object'||Object.isFrozen(value))return;
    for(const child of Object.values(value))freeze(child);
    Object.freeze(value);
  }
  it('isolates write-through preview writes on frozen sources while real Add updates shared text',()=>{
    const book=fixture(),{source,row,column}=sharedUnit(book),{batch,review}=setup(book);
    const logged=batch.items.find(item=>item.kind==='logged')!;
    Object.assign(review.rows.find(item=>item.id===logged.id)!,{amount:'1',unit:'serving'});
    const before=clone(book);
    freeze(book);
    let identity=0;
    vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-28T00:00:00Z'));
    vi.spyOn(crypto,'randomUUID').mockImplementation(()=>`00000000-0000-4000-8000-${String(++identity).padStart(12,'0')}`);
    try{
      const preview=prepareNutritionPreview(book,batch,review);
      identity=0;
      const {book:written,...applied}=prepareNutritionApply(book,batch,review);
      expect(preview).toEqual(applied);
      expect(written.sheets.find(sheet=>sheet.id===source.id)!.cells[key(row,column)].value).toBe('serving');
      expect(book).toEqual(before);
    }finally{vi.restoreAllMocks();vi.useRealTimers();}
  });
  it('leaves shared originals unchanged when preview fails after a write-through write',()=>{
    const book=fixture();sharedUnit(book);
    const {batch,review}=setup(book),logged=batch.items.find(item=>item.kind==='logged')!;
    Object.assign(review.rows.find(item=>item.id===logged.id)!,{amount:'1',unit:'serving'});
    const before=clone(book),original=model.setInput;
    vi.spyOn(model,'setInput').mockImplementation((...args)=>{
      original(...args);
      if(args[1].id==='master-sheet'&&args[2]==='logged'&&args[3]==='munit')throw Error('Synthetic failure after shared write');
    });
    try{
      expect(()=>prepareNutritionPreview(book,batch,review)).toThrow('Synthetic failure after shared write');
      expect(book).toEqual(before);
    }finally{vi.restoreAllMocks();}
  });
  it('keeps full isolation when a dropdown-data alias can target an ordinary worksheet',()=>{
    const book=fixture(),{source,row,column}=sharedUnit(book);
    delete book.sheets[1].cells['logged:munit'];
    const aliases=blankSheet('Shared unit aliases',1,1);
    aliases.cells[key(aliases.rows[0].id,aliases.columns[0].id)]={binding:{table:'shared-units',row,column:'unit',writeThrough:true}};
    book.dropdownData={sheets:[aliases],tables:[]};
    const {batch,review}=setup(book),before=clone(book),nativeClone=globalThis.structuredClone,clonedSheets:string[]=[];
    freeze(book);
    vi.spyOn(globalThis,'structuredClone').mockImplementation((value,options)=>{
      if(value&&typeof value==='object'&&'sheets'in value&&Array.isArray(value.sheets)){
        for(const sheet of value.sheets)if(Object.keys(sheet.cells).length)clonedSheets.push(sheet.id);
      }
      return nativeClone(value,options);
    });
    try{
      prepareNutritionPreview(book,batch,review);
      expect(clonedSheets).toContain(source.id);
      expect(book.sheets.find(sheet=>sheet.id===source.id)!.cells[key(row,column)].value).toBe('each');
      expect(book).toEqual(before);
    }finally{vi.restoreAllMocks();}
  });
  it('previews the same writes on frozen sources without copying unrelated worksheet cells or exposing a workbook',()=>{
    const book=fixture();
    draft(book,'draft',{food:'Synthetic soup',weight:'47'});
    draft(book,'linked-draft',{food:'Mochi',amount:'2',unit:'each'},true);
    const {batch,review}=setup(book);
    for(const intent of batch.linkedIntents??[])review.linkedChoices![intent.key]={include:true};
    const unrelated=blankSheet('Unrelated synthetic worksheet',250,40);book.sheets.push(unrelated);
    for(const row of unrelated.rows)for(const column of unrelated.columns)setInput(book,unrelated,row.id,column.id,'123');
    const before=clone(book),nativeClone=globalThis.structuredClone,clonedCells:number[]=[];
    freeze(book);
    let identity=0;
    vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-28T00:00:00Z'));
    vi.spyOn(crypto,'randomUUID').mockImplementation(()=>`00000000-0000-4000-8000-${String(++identity).padStart(12,'0')}`);
    vi.spyOn(globalThis,'structuredClone').mockImplementation((value,options)=>{
      if(value&&typeof value==='object'&&'sheets'in value&&Array.isArray(value.sheets)){
        clonedCells.push(value.sheets.reduce((count,sheet)=>count+Object.keys(sheet.cells).length,0));
      }
      return nativeClone(value,options);
    });
    try{
      const preview=prepareNutritionPreview(book,batch,review);
      expect(clonedCells).toEqual([Object.keys(book.sheets[0].cells).length+Object.keys(book.sheets[1].cells).length]);
      expect(preview).not.toHaveProperty('book');
      identity=0;
      const {book:written,...applied}=prepareNutritionApply(book,batch,review);
      expect(preview).toEqual(applied);
      expect(written.sheets.at(-1)).toEqual(unrelated);
      expect(book).toEqual(before);
      expect(written.sheets.at(-1)!.cells).not.toBe(unrelated.cells);
    }finally{vi.restoreAllMocks();vi.useRealTimers();}
  });
  it('keeps numerical, stale-source and prior-receipt protection in previews',()=>{
    const book=fixture(),{batch,review}=setup(book);
    const invalid=clone(review);invalid.rows[0].calories='-1';
    expect(()=>prepareNutritionPreview(book,batch,invalid)).toThrow();
    expect(()=>prepareNutritionApply(book,batch,invalid)).toThrow();
    const applied=prepareNutritionApply(book,batch,review);
    freeze(book);
    const prior=prepareNutritionPreview(book,batch,review,[applied.receipt]);
    expect(prior.alreadyApplied).toBe(true);
    expect(prior.receipt).toEqual(applied.receipt);
    expect(prior).not.toHaveProperty('book');
    const changed=clone(book);
    setInput(changed,changed.sheets[0],'ingredient','food',"'Changed source");
    expect(()=>prepareNutritionPreview(changed,batch,review)).toThrow('Captured source changed');
    expect(()=>prepareNutritionApply(changed,batch,review)).toThrow('Captured source changed');
  });
  it.each(['ingredient','dish'] as const)('previews canonical pending %s writes without modifying frozen sources',async kind=>{
    const book=fixture(),data=captureData(book);
    data.builder=newNutritionBatch(book,[],'{{INPUT_JSON}}');
    for(const item of data.builder.items)item.selected=false;
    data.freeform=newNutritionFreeformInputs();
    data.freeform.ingredients.selected=kind==='ingredient';
    data.freeform.ingredients.lines=[{id:'preview-ingredient',text:'Synthetic sauce'}];
    data.freeform.dishes.selected=kind==='dish';
    data.freeform.dishes.lines=[{id:'preview-date',text:'May 28:'},{id:'preview-dish',text:'Synthetic soup'}];
    const request=await prepareNutritionRequest(book,'master',{currentYear:2026});book.foodCapture=request.foodCapture;
    const batch=request.batch,item=batch.items.find(item=>item.selected)!;
    const row=Object.fromEntries(converterFields.map(field=>[field,''])) as ConverterRow;
    Object.assign(row,{id:item.id,name:item.name,calories:'100',protein:'4',fat:'2',carbs:'18',sugar:'0',sodium:'45',weight:kind==='ingredient'?'100':''});
    const review:ConverterReview={batch:batch.id,rows:[row],choices:{},linkedChoices:{},removeDescription:false},before=clone(book);
    freeze(book);
    let identity=0;
    vi.useFakeTimers();vi.setSystemTime(new Date('2026-12-28T00:00:00Z'));
    vi.spyOn(crypto,'randomUUID').mockImplementation(()=>`00000000-0000-4000-8000-${String(++identity).padStart(12,'0')}`);
    try{
      const preview=prepareNutritionPreview(book,batch,review);identity=0;
      const {book:written,...applied}=prepareNutritionApply(book,batch,review);
      expect(preview).toEqual(applied);expect(preview).not.toHaveProperty('book');
      expect(book).toEqual(before);expect(written).not.toEqual(before);
      if(kind==='ingredient'){
        const changed=clone(review);changed.rows[0].amount='1';changed.rows[0].unit='piece';
        expect(()=>prepareNutritionPreview(book,batch,changed)).toThrow('Returned quantities differ from the captured reference');
      }
    }finally{vi.restoreAllMocks();vi.useRealTimers();}
  });
  it('measures preparation separately from App startup and persistence on a large synthetic workbook',()=>{
    const book=fixture(),master=book.sheets[1];
    setInput(book,master,'logged','mamount','1');setInput(book,master,'logged','munit',"'each");
    const {batch,review}=setup(book);
    for(const item of batch.items)item.selected=item.kind==='logged';
    review.rows=review.rows.filter(row=>batch.items.some(item=>item.id===row.id&&item.selected));
    review.rows[0].unit='serving';
    for(let index=0;index<16;index++){
      const sheet=blankSheet(`Unrelated synthetic ${index}`,250,40);book.sheets.push(sheet);
      setInput(book,sheet,sheet.rows[0].id,sheet.columns[0].id,'123');
      const sample=getCell(sheet,sheet.rows[0].id,sheet.columns[0].id);
      if(sample.value!==123)throw Error('The canonical scalar fixture cell is invalid.');
      for(const row of sheet.rows)for(const column of sheet.columns)sheet.cells[`${row.id}:${column.id}`]={...sample};
    }
    const measurements=[];
    for(let round=0;round<3;round++){
      const start=performance.now(),applied=prepareNutritionApply(book,batch,review),prepared=performance.now();
      const preview=prepareNutritionPreview(book,batch,review),finished=performance.now();
      expect(preview.receipt.entries).toEqual(applied.receipt.entries);
      expect(preview.plan).toEqual(applied.plan);
      measurements.push({fullPreparationMs:prepared-start,previewPreparationMs:finished-prepared});
    }
    console.info('NUTRITION_PREVIEW_TIMING '+JSON.stringify({unrelatedCells:160000,measurements}));
  });
});
describe('tracked Meals freeform nutrition',()=>{
  function unrelatedBrokenMeals(book:Workbook){
    const other=mealFormulaFixture();
    for(const table of other.book.tables)table.name='Unrelated '+table.name;
    for(const sheet of other.book.sheets)sheet.name='Unrelated '+sheet.name;
    other.sheet.cooking=createCookingConfig(other.meals);
    setInput(other.book,other.sheet,other.meals.rows[0],other.field('isMeal').column,'=1/0');
    book.sheets.push(...other.book.sheets);book.tables.push(...other.book.tables);
    return other;
  }
  function selectedMeals(){
    const f=mealFormulaFixture(),state=ensureNutritionFlow(f.book,'meals');
    state.builder=newNutritionBatch(f.book,[],'{{INPUT_JSON}}',undefined,'meals');
    state.freeform=newNutritionFreeformInputs('meals');
    appendSelectedNutritionMeals(f.book,state.builder,{sheet:f.sheet.id,table:f.meals.id,rows:f.meals.rows.slice(0,3)});
    return{...f,state};
  }
  it('captures checked exact Meals rows once, retains unchecks and Notes, and generates with optional blank Freeform',async()=>{
    const f=selectedMeals(),batch=f.state.builder!;
    expect(batch.items.map(item=>item.kind==='meal'?item.source.row:undefined)).toEqual(f.meals.rows.slice(1,3));
    expect(batch.items.every(item=>item.kind==='meal'&&item.selected)).toBe(true);
    const first=batch.items[0],second=batch.items[1],fingerprint=first.fingerprint;
    if(first.kind!=='meal'||second.kind!=='meal')throw Error('Expected selected Meals fixture items.');
    first.calculationNotes='Steamed; no added oil';second.selected=false;
    batch.reviewNames=true;
    f.state.freeform!.ingredients.lines[0].text='  ';
    expect(appendSelectedNutritionMeals(f.book,batch,{sheet:f.sheet.id,table:f.meals.id,rows:f.meals.rows.slice(0,3)})).toBe(0);
    expect(second.selected).toBe(false);expect(first.fingerprint).toBe(fingerprint);
    const before=clone(f.book),prepared=await prepareNutritionRequest(f.book,'meals',{currentYear:2026});
    expect(f.book).toEqual(before);expect(prepared.batch.items).toHaveLength(2);expect(prepared.batch.reviewNames).toBe(false);
    const input=JSON.parse(prepared.batch.prompt.match(/```json\n\s*([\s\S]*?)\n```/)![1]);
    expect(input).toHaveLength(1);
    expect(input[0]).toMatchObject({itemId:first.id,source:'Ingredient',notes:'Steamed; no added oil',nutritionBasis:{grams:100,amount:100,unit:'g'}});
    expect(()=>validateFoodCapture(JSON.parse(JSON.stringify(prepared.foodCapture)))).not.toThrow();
    expect(()=>validateFoodCapture({...prepared.foodCapture,schema:4})).toThrow('Meals');
  });
  it('reads only selected Meals payloads without admitting an unrelated broken Meals table',()=>{
    const f=mealFormulaFixture(),state=ensureNutritionFlow(f.book,'meals'),other=unrelatedBrokenMeals(f.book);
    const batch=state.builder=newNutritionBatch(f.book,[],'{{INPUT_JSON}}',undefined,'meals');
    const engine=new Engine(f.book),reads=vi.spyOn(engine,'cell'),row=f.meals.rows[1];
    expect(appendSelectedNutritionMeals(f.book,batch,{sheet:f.sheet.id,table:f.meals.id,rows:[row]},engine)).toBe(1);
    expect(batch.items.map(item=>item.kind==='meal'?item.source.row:undefined)).toEqual([row]);
    const payload=new Set(['Ingredient','Grams','Amount','Unit','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)'].map(name=>f.field(name).column));
    expect(reads.mock.calls.filter(([sheet,current,column])=>sheet===f.sheet.id&&current!==row&&payload.has(column))).toEqual([]);
    expect(reads.mock.calls.filter(([sheet])=>sheet===other.sheet.id)).toEqual([]);
    expect(changedNutritionSnapshots(f.book,batch,engine)).toEqual([]);
    f.put(1,'Amount','101');
    expect(changedNutritionSnapshots(f.book,batch,new Engine(f.book))).toEqual([batch.items[0].key]);
    const item=batch.items[0];
    if(item.kind!=='meal')throw Error('Expected the exact selected Meals fixture.');
    delete item.source.sheet;
    expect(()=>changedNutritionSnapshots(f.book,batch,new Engine(f.book))).toThrow('source identity is incomplete');
  });
  it('updates the original selected Meals row without duplicating it or rewriting unchanged binding and quantity formulas',async()=>{
    const f=selectedMeals();f.state.builder!.items[1].selected=false;
    const prepared=await prepareNutritionRequest(f.book,'meals',{currentYear:2026});f.book.foodCapture=prepared.foodCapture;
    unrelatedBrokenMeals(f.book);
    const item=prepared.batch.items[0];
    if(item.kind!=='meal')throw Error('Expected a selected Meals fixture item.');
    const row={...Object.fromEntries(converterFields.map(field=>[field,''])),...item.values,id:item.id,name:item.name,weight:item.values.weight!,amount:item.values.amount!,unit:item.values.unit!,calories:String(Number(item.values.calories)+5)} as ConverterRow;
    const review:ConverterReview={batch:prepared.batch.id,rows:[row],choices:{[item.id]:{overwrite:true}},linkedChoices:{},removeDescription:false};
    const before=clone(f.book),result=await prepareCertifiedNutritionApply(f.book,prepared.batch,review);
    expect(result.book.tables.find(table=>table.id===f.meals.id)!.rows).toEqual(f.meals.rows);
    const sheet=result.book.sheets.find(sheet=>sheet.id===f.sheet.id)!;
    for(const field of ['Ingredient','Grams','Amount','Unit'])expect(getCell(sheet,item.source.row,f.field(field).column)).toEqual(getCell(f.sheet,item.source.row,f.field(field).column));
    expect(scalar(new Engine(result.book).cell(sheet.id,item.source.row,f.field('Calories').column))).toBe(Number(row.calories));
    expect(result.book.sheets.find(sheet=>sheet.id===f.ingredients.id)).toEqual(f.ingredients);
    expect(result.receipt.entries[0]).toMatchObject({kind:'meal',target:{table:f.meals.id,row:item.source.row}});
    validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)));validateBook(result.book);
    expect(prepareNutritionApply(result.book,prepared.batch,review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
    f.put(1,'Amount','101');
    expect(()=>prepareNutritionApply(f.book,prepared.batch,review)).toThrow('Captured source changed');
  });
  it('uses each Meals Freeform description instead of the removed hidden global quantity controls',async()=>{
    const f=selectedMeals();f.state.builder!.items.forEach(item=>item.selected=false);
    const inputs=f.state.freeform!;
    inputs.ingredients.selected=false;inputs.ingredients.lines=[{id:'one-meal-input',text:'Carrot, 80g raw'},{id:'other-meal-input',text:'Egg, 2 each'}];
    const options={currentYear:2026,meals:{sheet:f.sheet.id,table:f.meals.id}};
    const first=await prepareNutritionRequest(f.book,'meals',options);f.book.foodCapture=first.foodCapture;
    const items=first.batch.items.filter(item=>item.kind==='pending-meal');
    expect(items.map(item=>item.values)).toEqual([{food:'Carrot, 80g raw'},{food:'Egg, 2 each'}]);
    expect(items.every(item=>item.reference.mode==='description')).toBe(true);
    const ids=items.map(item=>item.id);
    f.book.foodCapture.mealNutrition!.freeform!.ingredients.grams='999g';
    const again=await prepareNutritionRequest(f.book,'meals',options);
    expect(again.batch.items.filter(item=>item.kind==='pending-meal').map(item=>item.id)).toEqual(ids);
    expect(again.batch.prompt).toContain('"quantityPolicy": "estimate-described-portion"');
  });
  async function mealRequest(mode:'grams'|'quantity'='grams'){
    const f=mealFormulaFixture(),state=ensureNutritionFlow(f.book,'meals');
    for(const flow of ['master','ingredients'] as const){
      const other=ensureNutritionFlow(f.book,flow);other.freeform=newNutritionFreeformInputs();other.freeform.ingredients.lines=[{id:`${flow}-retained`,text:`Retained ${flow} input`}];
    }
    state.builder=newNutritionBatch(f.book,[],'{{INPUT_JSON}}',undefined,'meals');
    state.freeform=newNutritionFreeformInputs();state.freeform.ingredients.selected=true;state.freeform.ingredients.mode=mode;
    state.freeform.ingredients.grams='100g';state.freeform.ingredients.quantity='2 each';
    state.freeform.ingredients.lines=[{id:'meal-oats',text:'Invented oats'},{id:'meal-sauce',text:'Invented sauce'}];
    const prepared=await prepareNutritionRequest(f.book,'meals',{currentYear:2026});f.book.foodCapture=prepared.foodCapture;
    const review:ConverterReview={batch:prepared.batch.id,rows:prepared.batch.items.map(item=>({id:item.id,name:item.name,calories:'120',protein:'4',fat:'3',carbs:'18',sugar:'2',sodium:'20',weight:'100',amount:mode==='quantity'?'2':'',unit:mode==='quantity'?'each':''})),choices:{},linkedChoices:{},removeDescription:false};
    for(const item of prepared.batch.items)review.choices[item.id]={meal:{recipe:f.meals.rows[0],after:f.meals.rows[0]}};
    return{...f,batch:prepared.batch,review};
  }
  it('preflights pending-only Meals without recapturing unrelated broken Meals rows',async()=>{
    const f=await mealRequest();unrelatedBrokenMeals(f.book);
    expect(preflightNutritionApply(f.book,f.batch,f.review).issues).toEqual([]);
    expect(changedNutritionSnapshots(f.book,f.batch)).toEqual([]);
  });
  it.each(['grams','quantity'] as const)('generates and applies only Meals freeform %s references with stable identities, retry and exact Undo',async mode=>{
    const f=await mealRequest(mode),before=clone(f.book),result=await prepareCertifiedNutritionApply(f.book,f.batch,f.review);
    expect(f.batch).toMatchObject({scope:'meals',days:[],linkedIntents:[]});
    expect(f.batch.items.map(item=>item.kind)).toEqual(['pending-meal','pending-meal']);
    expect(f.batch.prompt).toContain('Invented oats');expect(f.batch.prompt).not.toContain('Retained master input');
    const inserted=result.receipt.entries.map(entry=>entry.target.row);
    expect(inserted).toEqual(f.batch.items.map(item=>'row'in item?item.row:undefined));
    const table=result.book.tables.find(table=>table.id===f.meals.id)!,context=cookingContext(result.book,createCookingConfig(table));
    expect(table.rows.slice(0,4)).toEqual([f.meals.rows[0],...inserted,f.meals.rows[1]]);
    for(const row of inserted)expect(context.recipeForRow(row)).toBe(f.meals.rows[0]);
    expect(result.receipt.entries.map(entry=>entry.values)).toEqual(f.review.rows.map(row=>({food:row.name,calories:'120',protein:'4',fat:'3',carbs:'18',sugar:'2',sodium:'20',weight:'100',amount:mode==='quantity'?'2':'',unit:mode==='quantity'?'each':''})));
    expect(result.book.foodCapture!.freeform).toEqual(before.foodCapture!.freeform);
    expect(result.book.foodCapture!.ingredientNutrition).toEqual(before.foodCapture!.ingredientNutrition);
    expect(result.book.sheets.find(sheet=>sheet.id===f.ingredients.id)).toEqual(f.ingredients);
    expect(f.book).toEqual(before);validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)));validateBook(result.book);
    expect(prepareNutritionApply(result.book,f.batch,f.review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
  });
  it.each([{weight:'34',amount:'',unit:''},{weight:'-34',amount:'',unit:''},{weight:'34',amount:'-1',unit:'each'}])('preserves an intentional tracked Meals subtraction $weight/$amount/$unit',async quantity=>{
    const f=await mealRequest();
    Object.assign(f.review.rows[0],{calories:'-260',protein:'0',fat:'-28.9',carbs:'0',sugar:'0',sodium:'0',...quantity});
    const before=clone(f.book),result=await prepareCertifiedNutritionApply(f.book,f.batch,f.review),entry=result.receipt.entries[0];
    expect(entry.values).toMatchObject({calories:'-260',fat:'-28.9',...quantity});
    validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)));validateBook(result.book);
    expect(prepareNutritionApply(result.book,f.batch,f.review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
  });
  it('refuses missing, stale and forged tracked Meals placement without mutating the workbook',async()=>{
    const f=await mealRequest(),before=clone(f.book),item=f.batch.items[0];
    delete f.review.choices[item.id].meal;
    expect(()=>prepareNutritionApply(f.book,f.batch,f.review)).toThrow('Choose a meal');
    f.review.choices[item.id].meal={recipe:f.meals.rows[0],after:f.meals.rows[9]};
    expect(()=>prepareNutritionApply(f.book,f.batch,f.review)).toThrow('Choose a meal');
    expect(f.book).toEqual(before);
    f.review.choices[item.id].meal={recipe:f.meals.rows[0],after:f.meals.rows[0]};
    const result=await prepareCertifiedNutritionApply(f.book,f.batch,f.review);
    result.receipt.entries[0].meal!.after=f.meals.rows[1];
    expect(()=>validateConverterReceipt(result.receipt)).toThrow('signed insertion position');
  });
  it('appends tracked Meals rows with blank Position and retains signed default intent, retry and Undo',async()=>{
    const f=await mealRequest();
    f.sheet.groups.push({id:'explicit-final-child',axis:'row',kind:'summary',members:f.meals.rows.slice(6,8),label:'Invented final nested recipe',collapsed:false});
    for(const item of f.batch.items)f.review.choices[item.id]={meal:{recipe:f.meals.rows[0]}};
    const before=clone(f.book),result=await prepareCertifiedNutritionApply(f.book,f.batch,f.review);
    const table=result.book.tables.find(table=>table.id===f.meals.id)!,at=table.rows.indexOf(f.meals.rows[7]);
    expect(table.rows.slice(at+1,at+3)).toEqual(result.receipt.entries.map(entry=>entry.target.row));
    expect(result.receipt.entries.every(entry=>entry.meal?.recipe===f.meals.rows[0]&&entry.meal.after===undefined)).toBe(true);
    validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)));
    expect(prepareNutritionApply(result.book,f.batch,f.review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
  });
  it('does not route Meals responses through Logged-only correction',async()=>{
    const f=await mealRequest(),raw=`Batch ID: ${f.batch.id}\n${converterFields.map(field=>converterLabels[field]).join(',')}\n${f.review.rows.map(row=>converterFields.map(field=>row[field]).join(',')).join('\n')}`;
    expect(isLoggedNutritionCorrection(f.batch,parseNutritionTable(raw))).toBe(false);
  });
});
describe('tracked nutrition atomic clone apply',()=>{
  it.each([undefined,false,true])('intentionally replaces Ingredient nutrition without an extra approval (legacy flag: %s), retaining source-drift protection',overwrite=>{
    const book=fixture();
    setInput(book,book.sheets[0],'ingredient','calories','50');
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='ingredient')!;
    for(const candidate of batch.items)candidate.selected=candidate===item;
    review.rows=review.rows.filter(row=>row.id===item.id);
    review.rows[0].name='Intentional ingredient rename';
    if(overwrite!==undefined)review.choices[item.id]={overwrite};
    const before=clone(book),result=prepareNutritionApply(book,batch,review);
    expect(result.book.tables[0].rows).toEqual(before.tables[0].rows);
    expect(getCell(result.book.sheets[0],'ingredient','food').value).toBe('Intentional ingredient rename');
    expect(getCell(result.book.sheets[0],'ingredient','calories').value).toBe(70);
    expect(result.receipt.entries[0]).toMatchObject({kind:'ingredient',target:{table:'ingredients',row:'ingredient'},values:{calories:'70'}});
    validateConverterReceipt(result.receipt);expect(book).toEqual(before);
    setInput(book,book.sheets[0],'ingredient','calories','51');
    const drifted=clone(book);
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow('Captured source changed');
    expect(book).toEqual(drifted);
  });
  it('retains explicit Ingredient origin in receipts and refuses a forged captured origin',()=>{
    const book=fixture(),origin={kind:'draft' as const,food:'Synthetic steamed bun 2x 20g',restaurant:'Invented kitchen'};
    captureData(book).schema=4;
    captureData(book).ingredientDetails['ingredients:ingredient']={notes:'',photos:[],origin};
    const {batch,review}=setup(book,'ingredients'),before=clone(book),result=prepareNutritionApply(book,batch,review);
    expect(result.receipt.entries[0].source).toMatchObject({ingredientOrigin:origin});
    expect(()=>validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)))).not.toThrow();
    const receiptOnly=structuredClone(result.book.foodCapture!);
    receiptOnly.nutritionReceipts=[structuredClone(result.receipt)];
    delete receiptOnly.builder;delete receiptOnly.ingredientNutrition;delete receiptOnly.mealNutrition;
    receiptOnly.ingredientDetails={};
    expect(()=>validateFoodCapture(receiptOnly)).not.toThrow();
    for(const schema of [1,2,3] as const){
      expect(()=>validateFoodCapture({...receiptOnly,schema})).toThrow('Ingredient promotion context requires');
    }
    expect(book).toEqual(before);
    const forged=clone(batch);
    forged.items[0].ingredientOrigin={...origin,food:'Unrelated substituted food'};
    ensureNutritionFlow(book,'ingredients').builder=forged;
    expect(()=>prepareNutritionApply(book,forged,review)).toThrow('saved identity/payload is inconsistent');
  });
  it('applies returned Draft quantities without a checklist and preserves captured context, receipt and Undo',()=>{
    const book=fixture();draft(book,'editable-serving',{food:'Synthetic serving',weight:'40',amount:'2',unit:'slice'});
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='draft')!,row=review.rows.find(row=>row.id===item.id)!,before=structuredClone(book);
    Object.assign(row,{weight:'75',amount:'3',unit:'each'});
    review.choices[item.id]={quantityAcknowledged:false};
    const result=prepareNutritionApply(book,batch,JSON.parse(JSON.stringify(review))),entry=result.receipt.entries.find(entry=>entry.item===item.id)!;
    expect(entry.values).toMatchObject({weight:'75',amount:'3',unit:'each'});
    expect(cell(result.book,entry.target.row,'weight')).toBe(75);
    expect(cell(result.book,entry.target.row,'amount')).toBe(3);
    expect(cell(result.book,entry.target.row,'unit')).toBe('each');
    expect(entry.originalDraft?.values).toMatchObject({weight:'40',amount:'2',unit:'slice'});
    expect(item.values).toMatchObject({weight:'40',amount:'2',unit:'slice'});
    expect(book).toEqual(before);validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)));
    expect(applyUndo(result.book,structuralUndo(book,result.book)).book).toEqual(book);
    expect(prepareNutritionApply(result.book,batch,review,[result.receipt]).alreadyApplied).toBe(true);
  });
  it.each([false,true])('keeps follow-up selections outside apply identity, including legacy signed selections %s',legacy=>{
    const book=fixture(),{batch,review}=setup(book),item=batch.items[0];
    const result=prepareNutritionApply(book,batch,review),receipt=clone(result.receipt),before=clone(result.book);
    if(legacy){
      const signed=JSON.parse(receipt.signature);
      signed.choices[item.id]={...signed.choices[item.id],followup:{selected:true,name:'Previously selected follow-up'}};
      receipt.signature=JSON.stringify(signed);
    }
    review.choices[item.id]={...review.choices[item.id],followup:{selected:true,name:'Renamed follow-up'}};
    expect(prepareNutritionApply(result.book,batch,review,[receipt])).toMatchObject({alreadyApplied:true,receipt});
    expect(result.book).toEqual(before);
    review.rows[0].calories='71';
    expect(()=>prepareNutritionApply(result.book,batch,review,[receipt])).toThrow('Captured source changed');
  });
  it.each([{weight:'-1',amount:'1',unit:'each'},{weight:'20',amount:'-1',unit:'each'}])('rejects invalid manually reviewed Draft serving %j without mutating source',serving=>{
    const book=fixture();draft(book,'invalid-serving',{food:'Synthetic serving',weight:'40'});
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='draft')!,row=review.rows.find(row=>row.id===item.id)!,before=structuredClone(book);
    Object.assign(row,serving);review.choices[item.id]={quantityAcknowledged:true};
    expect(preflightNutritionApply(book,batch,review).issues.length).toBeGreaterThan(0);
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow();expect(book).toEqual(before);
  });
  it.each([{weight:'20',amount:'1',unit:''},{weight:'20',amount:'',unit:'each'}])('applies independently supplied Draft quantity fields %j without inventing their counterpart',serving=>{
    const book=fixture();draft(book,'sparse-serving',{food:'Synthetic serving',weight:'40'});
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='draft')!,row=review.rows.find(row=>row.id===item.id)!,before=clone(book);
    Object.assign(row,serving);
    expect(preflightNutritionApply(book,batch,review).issues).toEqual([]);
    const result=prepareNutritionApply(book,batch,review),entry=result.receipt.entries.find(entry=>entry.item===item.id)!;
    expect(cell(result.book,entry.target.row,'weight')).toBe(20);
    expect(cell(result.book,entry.target.row,'amount')).toBe(serving.amount?1:null);
    expect(cell(result.book,entry.target.row,'unit')).toBe(serving.unit);
    expect(entry.originalDraft?.values).toEqual({food:'Synthetic serving',weight:'40'});
    validateConverterReceipt(result.receipt);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
    expect(book).toEqual(before);
  });
  it.each([{weight:'',amount:'2',unit:'each'},{weight:'75',amount:'',unit:''}])('preserves intentionally cleared members of reviewed Draft serving %j',serving=>{
    const book=fixture();draft(book,'cleared-serving',{food:'Synthetic serving',weight:'40',amount:'3',unit:'slice'});
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='draft')!,row=review.rows.find(row=>row.id===item.id)!;
    Object.assign(row,serving);review.choices[item.id]={quantityAcknowledged:true};
    const result=prepareNutritionApply(book,batch,review),entry=result.receipt.entries.find(entry=>entry.item===item.id)!;
    expect(cell(result.book,entry.target.row,'weight')).toBe(serving.weight?Number(serving.weight):null);
    expect(cell(result.book,entry.target.row,'amount')).toBe(serving.amount?Number(serving.amount):null);
    expect(cell(result.book,entry.target.row,'unit')).toBe(serving.unit);
    validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)));
  });
  function appliedLoggedFixture(){
    const source=fixture(),{batch,review}=setup(source);
    const raw=`Batch ID: ${batch.id}\n${converterFields.map(field=>converterLabels[field]).join(',')}\n${review.rows.map(row=>converterFields.map(field=>row[field]).join(',')).join('\n')}`;
    const prepared=prepareNutritionApply(source,batch,review),book=prepared.book;
    book.foodCapture!.nutritionReceipts=[prepared.receipt];
    stageNutritionRequestReview(book,{...newConverterState(batch.id),raw,html:'',processedRaw:raw,parsed:parseNutritionTable(raw),rows:review.rows,status:'applied'});
    const item=batch.items.find(item=>item.kind==='logged')!,row={...review.rows.find(row=>row.id===item.id)!,name:'Regenerated meal',calories:'95'};
    const corrected=`Batch ID: ${batch.id}\n${converterFields.map(field=>converterLabels[field]).join(',')}\n${converterFields.map(field=>row[field]).join(',')}`;
    return{book,batch,item,review,row,raw:corrected,parsed:parseNutritionTable(corrected)};
  }
  it('dispatches only existing Logged responses to correction, retaining unknown-ID guards',()=>{
    const f=appliedLoggedFixture();
    expect(isLoggedNutritionCorrection(f.batch,f.parsed)).toBe(true);
    const ingredient=f.batch.items.find(item=>item.kind==='ingredient')!;
    const other=clone(f.parsed);other.rows[0][0]=ingredient.id;
    expect(isLoggedNutritionCorrection(f.batch,other)).toBe(false);
    expect(isLoggedNutritionCorrection({...f.batch,scope:'ingredients'},f.parsed)).toBe(false);
    const unknown=clone(f.parsed);unknown.rows[0][0]='UnknownItem';
    expect(isLoggedNutritionCorrection(f.batch,unknown)).toBe(true);
    expect(()=>beginLoggedNutritionCorrection(f.book,unknown,{raw:f.raw,html:''})).toThrow('known logged rows');
  });
  it('recaptures only the returned logged row for correction, preserving its exact destination and original audit history',()=>{
    const {book,batch,item,raw,parsed}=appliedLoggedFixture(),before=structuredClone(book),rows=[...book.tables[1].rows],builder=structuredClone(book.foodCapture!.builder);
    const state=beginLoggedNutritionCorrection(book,parsed,{raw,html:''}),correction=nutritionRequestBatch(book,state.batch)!;
    expect(state.batch).not.toBe(batch.id);expect(correction.items).toHaveLength(1);
    expect(correction.items[0]).toMatchObject({id:item.id,key:item.key,source:item.source,values:{calories:'70',weight:'30'}});
    expect(book.foodCapture!.builder).toEqual(builder);
    expect(book.foodCapture!.requestHistory!.find(entry=>entry.id===batch.id)!.converter).toEqual(before.foodCapture!.converter);
    const prepared=prepareNutritionApply(book,correction,converterReview(state),book.foodCapture!.nutritionReceipts);
    expect(prepared.book.tables[1].rows).toEqual(rows);expect(cell(prepared.book,item.source.row,'calories')).toBe(95);
    expect(prepared.receipt.entries).toHaveLength(1);expect(prepared.receipt.entries[0].target).toEqual({table:item.source.table,row:item.source.row});
    validateConverterReceipt(JSON.parse(JSON.stringify(prepared.receipt)));
    expect(applyUndo(prepared.book,structuralUndo(book,prepared.book)).book).toEqual(book);
    expect(prepareNutritionApply(prepared.book,correction,converterReview(state),[...book.foodCapture!.nutritionReceipts!,prepared.receipt]).alreadyApplied).toBe(true);
    expect(cell(book,item.source.row,'calories')).toBe(70);expect(book.foodCapture!.nutritionReceipts).toEqual(before.foodCapture!.nutritionReceipts);
  });
  it('resumes the same correction without allocating another request, including after reload and application',()=>{
    const initial=appliedLoggedFixture();let book=initial.book;
    const state=beginLoggedNutritionCorrection(book,initial.parsed,{raw:initial.raw,html:''}),count=book.foodCapture!.requestHistory!.length;
    state.choices[initial.item.id]={overwrite:true};stageNutritionRequestReview(book,state);
    book=JSON.parse(JSON.stringify(book)) as Workbook;
    expect(beginLoggedNutritionCorrection(book,initial.parsed,{raw:initial.raw,html:''})).toMatchObject({batch:state.batch,choices:state.choices,status:'editing'});
    const batch=nutritionRequestBatch(book,state.batch)!,prepared=prepareNutritionApply(book,batch,converterReview(state),book.foodCapture!.nutritionReceipts);
    book=prepared.book;book.foodCapture!.nutritionReceipts!.push(prepared.receipt);state.status='applied';stageNutritionRequestReview(book,state);
    expect(beginLoggedNutritionCorrection(book,initial.parsed,{raw:initial.raw,html:''})).toMatchObject({batch:state.batch,status:'applied'});
    expect(book.foodCapture!.requestHistory).toHaveLength(count);
  });
  it.each(['ingredients','meals'] as const)('corrects logged responses through %s without replacing its independent builder or standalone import',flow=>{
    const initial=appliedLoggedFixture();let book=initial.book;
    const entry=ensureNutritionFlow(book,flow);
    entry.builder=newNutritionBatch(book,[],'Retained entry template',undefined,flow);
    entry.freeform=newNutritionFreeformInputs();entry.freeform.ingredients.lines=[{id:'retained-entry-line',text:'Retained entry input'}];
    entry.converter=newConverterState(entry.builder.id,newStandaloneConverterState());
    entry.converter.standalone!.raw='Retained entry standalone table';
    book.foodCapture!.converter!.standalone=newStandaloneConverterState();
    book.foodCapture!.converter!.standalone!.raw='Retained origin standalone table';
    const before=clone(book),builder=clone(entry.builder),inputs=clone(entry.freeform),ownStandalone=clone(entry.converter.standalone),originStandalone=clone(book.foodCapture!.converter!.standalone);
    const state=beginLoggedNutritionCorrection(book,initial.parsed,{raw:initial.raw,html:''},flow),correction=nutritionRequestBatch(book,state.batch)!;
    expect(correction.scope??'master').toBe('master');
    expect(nutritionRequestBatch(book,state.batch,flow)).toBeUndefined();
    expect(ensureNutritionFlow(book,flow).builder).toEqual(builder);
    expect(ensureNutritionFlow(book,flow).freeform).toEqual(inputs);
    expect(state.standalone).toEqual(ownStandalone);
    expect(book.foodCapture!.converter!.standalone).toEqual(originStandalone);
    expect(book.foodCapture!.builder).toEqual(before.foodCapture!.builder);
    const count=book.foodCapture!.requestHistory!.length;
    state.choices[initial.item.id]={overwrite:true};stageNutritionRequestReview(book,state,flow);
    book=clone(book);
    expect(beginLoggedNutritionCorrection(book,initial.parsed,{raw:initial.raw,html:''},flow)).toMatchObject({batch:state.batch,choices:state.choices});
    expect(book.foodCapture!.requestHistory).toHaveLength(count);
    const prepared=prepareNutritionApply(book,correction,converterReview(state),book.foodCapture!.nutritionReceipts);
    expect(prepared.book.tables.map(table=>table.rows)).toEqual(book.tables.map(table=>table.rows));
    expect(cell(prepared.book,initial.item.source.row,'calories')).toBe(95);
    expect(applyUndo(prepared.book,structuralUndo(book,prepared.book)).book).toEqual(book);
    expect(prepareNutritionApply(prepared.book,correction,converterReview(state),[...book.foodCapture!.nutritionReceipts!,prepared.receipt]).alreadyApplied).toBe(true);
    expect(ensureNutritionFlow(prepared.book,flow).builder).toEqual(builder);
    expect(ensureNutritionFlow(prepared.book,flow).freeform).toEqual(inputs);
    expect(ensureNutritionFlow(prepared.book,flow).converter!.standalone).toEqual(ownStandalone);
  });
  it('captures current values at correction time but rejects source drift after Process',()=>{
    const {book,item,raw,parsed}=appliedLoggedFixture();
    setInput(book,book.sheets[1],item.source.row,'mcalories','81');
    const state=beginLoggedNutritionCorrection(book,parsed,{raw,html:''}),batch=nutritionRequestBatch(book,state.batch)!;
    expect(batch.items[0].values.calories).toBe('81');state.choices[item.id]={overwrite:true};
    setInput(book,book.sheets[1],item.source.row,'mcalories','82');
    const before=structuredClone(book);
    expect(()=>prepareNutritionApply(book,batch,converterReview(state),book.foodCapture!.nutritionReceipts)).toThrow('Captured source changed');
    expect(book).toEqual(before);
  });
  it.each(['unknown','ingredient','duplicate','missing receipt','removed','malformed'] as const)('rejects unsafe correction input without changing the prior review: %s',scenario=>{
    const {book,raw,parsed}=appliedLoggedFixture();
    if(scenario==='unknown')parsed.rows[0][0]='unknown';
    if(scenario==='ingredient')parsed.rows[0][0]=book.foodCapture!.builder!.items.find(item=>item.kind==='ingredient')!.id;
    if(scenario==='duplicate')parsed.rows.push([...parsed.rows[0]]);
    if(scenario==='missing receipt')book.foodCapture!.nutritionReceipts=[];
    if(scenario==='removed')book.tables[1].rows=book.tables[1].rows.filter(row=>row!=='logged');
    if(scenario==='malformed')parsed.mapping=parsed.mapping.map(field=>field==='name'?'extra':field);
    const before=structuredClone(book);
    expect(()=>beginLoggedNutritionCorrection(book,parsed,{raw,html:''})).toThrow();
    expect(book).toEqual(before);
  });
  it.each([false,true])('imports captured response rows without logging an unselected quantity-less linked Draft, including legacy choices: %s',legacy=>{
    const book=fixture();draft(book,'unselected-linked',{food:'Synthetic linked food'},true);
    const {batch,review}=setup(book),raw=`Batch ID: ${batch.id}\n${converterFields.map(field=>converterLabels[field]).join(',')}\n${review.rows.map(row=>converterFields.map(field=>row[field]).join(',')).join('\n')}`;
    const state={...newConverterState(batch.id),raw,processedRaw:raw,parsed:parseNutritionTable(raw),rows:review.rows};
    if(legacy)includeCapturedLinkedDrafts(state,batch);
    if(legacy)state.preview={[batch.linkedIntents![0].key]:{overwriteMaster:true}};
    const before=structuredClone(book),saved=structuredClone(state);
    expect(batch.items.filter(item=>item.selected&&item.kind==='draft')).toHaveLength(0);
    if(legacy)expect(()=>prepareNutritionApply(book,batch,{...converterReview(state),preview:undefined})).toThrow('finite consumed quantity');
    if(legacy)expect(()=>prepareNutritionApply(book,batch,{...converterReview(state),linkedChoices:{}})).toThrow('review rows changed');
    const prepared=prepareNutritionApply(book,batch,importTableReview(state,batch));
    expect(prepared.plan.linked).toEqual([]);
    expect(prepared.receipt.entries.some(entry=>entry.kind==='linked'||entry.kind==='draft')).toBe(false);
    expect(prepared.book.foodCapture!.foods).toEqual(before.foodCapture!.foods);
    expect(prepared.book.tables[1].rows).toEqual(before.tables[1].rows);
    expect(ingredientRecord(prepared.book,{table:'ingredients',row:'ingredient'}).values).toMatchObject({weight:'25',amount:'1',unit:'each',calories:'70'});
    expect(state).toEqual(saved);expect(book).toEqual(before);
  });
  it.each([false,true].flatMap(overwrite=>([undefined,'keep','reference'] as const).map(manual=>({overwrite,manual}))))('reviews linked manual nutrition against FINAL reference and consumed serving: overwrite $overwrite / $manual',({overwrite,manual})=>{
    const book=fixture(),calories=overwrite?'35':'70';draft(book,'final-reference-conflict',{food:'Mochi',weight:'25',amount:'1',unit:'each',calories},true);
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='ingredient')!,intent=batch.linkedIntents![0],before=structuredClone(book);
    review.linkedChoices![intent.key]={include:true,...(manual?{manual}:{})};
    review.preview={[item.key]:{reference:{weight:'50'}},...(overwrite?{[intent.key]:{overwriteMaster:true}}:{})};
    if(manual===undefined)expect(()=>prepareNutritionApply(book,batch,review)).toThrow('Keep manual');
    else{
      const result=prepareNutritionApply(book,batch,review),entry=result.receipt.entries.find(entry=>entry.kind==='linked')!;
      expect(cell(result.book,entry.target.row,'calories')).toBe(manual==='keep'?Number(calories):overwrite?70:35);
      expect(cell(result.book,entry.target.row,'weight')).toBe(overwrite?50:25);
      expect(result.book.foodCapture!.foods).toEqual([]);validateConverterReceipt(result.receipt);
    }
    expect(book).toEqual(before);
  });
  it('links only the explicitly reviewed Master row to a newly recorded Ingredient and preserves atomic Undo',()=>{
    const book=fixture(),{batch,review}=setup(book),item=batch.items.find(item=>item.kind==='logged')!,before=structuredClone(book);
    review.preview={[item.key]:{ingredient:true,reference:{weight:'15',amount:'1',unit:'each'}}};
    const result=prepareNutritionApply(book,batch,review),entry=result.receipt.entries.find(entry=>entry.item===item.id)!,addition=result.receipt.ingredientAdditions![0];
    expect(book).toEqual(before);expect(result.book.tables[0].rows).toHaveLength(book.tables[0].rows.length+1);
    expect(addition).toMatchObject({key:item.key,values:{weight:'15',calories:'70'}});
    expect(getCell(result.book.sheets[1],entry.target.row,'mfood').binding).toMatchObject(addition.target);
    expect(cell(result.book,entry.target.row,'weight')).toBe(30);expect(cell(result.book,entry.target.row,'calories')).toBe(140);
    validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)));
    expect(applyUndo(result.book,structuralUndo(book,result.book)).book).toEqual(book);
    expect(prepareNutritionApply(result.book,batch,review,[result.receipt]).alreadyApplied).toBe(true);
  });
  it.each([false,true])('changes an Ingredient reference without overwriting linked consumed servings unless reviewed: %s',overwrite=>{
    const book=fixture();draft(book,'linked-reference',{food:'Mochi',weight:'47',amount:'2',unit:'each'},true);
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='ingredient')!,intent=batch.linkedIntents![0];
    review.linkedChoices![intent.key]={include:true};
    review.preview={[item.key]:{reference:{weight:'50'}},...(overwrite?{[intent.key]:{overwriteMaster:true}}:{})};
    const result=prepareNutritionApply(book,batch,review),entry=result.receipt.entries.find(entry=>entry.kind==='linked')!;
    expect(ingredientRecord(result.book,item.reference!).values.weight).toBe('50');
    expect(cell(result.book,entry.target.row,'weight')).toBe(overwrite?50:47);
    expect(cell(result.book,entry.target.row,'amount')).toBe(overwrite?1:2);
    expect(cell(result.book,entry.target.row,'calories')).toBeCloseTo(overwrite?70:65.8);
    validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)));
  });
  it('applies the Ingredients island without replacing the distinct Master batch or logging its pending foods',()=>{
    const book=fixture();draft(book,'pending-master',{food:'Unlogged draft',weight:'47'});
    const master=setup(book),{batch,review}=setup(book,'ingredients'),before=structuredClone(book);
    expect(batch.id).not.toBe(master.batch.id);
    expect(preflightNutritionApply(book,batch,review).issues).toEqual([]);
    const result=prepareNutritionApply(book,batch,review);
    expect(result.receipt.entries.map(entry=>entry.kind)).toEqual(['ingredient']);
    expect(ingredientRecord(result.book,{table:'ingredients',row:'ingredient'}).values.calories).toBe('70');
    expect(result.book.foodCapture?.builder).toEqual(before.foodCapture?.builder);
    expect(result.book.foodCapture?.foods).toEqual(before.foodCapture?.foods);
    expect(result.book.tables[1].rows).toEqual(before.tables[1].rows);
    expect(cell(result.book,'logged','calories')).toBeNull();
    expect(book).toEqual(before);
    expect(()=>validateConverterReceipt(result.receipt)).not.toThrow();
    expect(prepareNutritionApply(result.book,batch,review,[result.receipt]).alreadyApplied).toBe(true);
  });
  it.each(['master','ingredients'] as const)('rejects a stale %s batch using its own island without mutating either flow',flow=>{
    const book=fixture();setup(book,flow==='master'?'ingredients':'master');
    const {batch,review}=setup(book,flow);
    setup(book,flow);
    const before=structuredClone(book);
    expect(preflightNutritionApply(book,batch,review).issues.some(issue=>issue.message==='The captured nutrition request changed or is unknown. Reopen its matching review before applying.')).toBe(true);
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow(new Error('The captured nutrition request changed or is unknown. Reopen the matching review before applying.'));
    expect(book).toEqual(before);
  });
  it('updates SAME Ingredient and original Logged rows, creates only captured dated Draft, preserves literal text and original contexts',()=>{
    const book=fixture(),food=draft(book,'draft',{food:'Same name',weight:'47',notes:'=literal note'}),before=structuredClone(book),{batch,review}=setup(book);
    const item=batch.items.find(item=>item.kind==='draft')!;review.rows.find(row=>row.id===item.id)!.name='=not a formula (description)';review.removeDescription=true;
    const result=prepareNutritionApply(book,batch,review);
    expect(book).toEqual({...before,foodCapture:{...book.foodCapture}});
    expect(ingredientRecord(result.book,{table:'ingredients',row:'ingredient'}).values.calories).toBe('70');
    expect(cell(result.book,'logged','calories')).toBe(70);
    const added=result.receipt.entries.find(entry=>entry.kind==='draft')!;
    expect(cell(result.book,added.target.row,'food')).toBe('=not a formula');
    expect(cell(result.book,added.target.row,'weight')).toBe(47);
    expect(cell(result.book,added.target.row,'notes')).toBe('=literal note');
    expect(added.originalDraft).toMatchObject({restaurantText:'Synthetic cafe',photos:['synthetic-photo']});
    expect(result.book.foodCapture?.loggedDetails?.[`${added.target.table}:${added.target.row}`]).toEqual({restaurantText:'Synthetic cafe'});
    expect(added.removedDescription).toBe(' (description)');
    expect(result.book.foodCapture?.foods.some(item=>item.id===food.id)).toBe(false);
    expect(book.foodCapture?.foods).toHaveLength(1);
    expect(()=>validateConverterReceipt(result.receipt)).not.toThrow();
  });
  it('automatically includes captured linked Drafts, preserving consumed portions and excluding later Drafts',()=>{
    const book=fixture();draft(book,'count',{food:'Mochi',amount:'2',unit:'each'},true);draft(book,'grams',{food:'Mochi',weight:'47',amount:'2',unit:'each'},true);
    const {batch,review}=setup(book),state=newConverterState(batch.id);
    state.linkedChoices[batch.linkedIntents![0].key]={include:false};
    expect(includeCapturedLinkedDrafts(state,batch)).toBe(true);
    review.linkedChoices=state.linkedChoices;
    // This later linked Draft was never captured and must not be logged.
    draft(book,'later',{food:'Mochi',amount:'9',unit:'each'},true);
    const result=prepareNutritionApply(book,batch,review),linked=result.receipt.entries.filter(entry=>entry.kind==='linked');
    expect(linked).toHaveLength(2);
    expect(cell(result.book,linked[0].target.row,'calories')).toBe(140);
    expect(cell(result.book,linked[1].target.row,'calories')).toBeCloseTo(131.6);
    expect(cell(result.book,linked[1].target.row,'amount')).toBe(2);
    const sheet=result.book.sheets[1];
    expect(getCell(sheet,linked[0].target.row,'mfood').binding).toEqual({table:'ingredients',row:'ingredient',column:'food'});
    expect(result.book.foodCapture?.foods.map(food=>food.id)).toEqual(['later']);
    setInput(result.book,result.book.sheets[0],'ingredient','calories','100');
    expect(cell(result.book,linked[0].target.row,'calories')).toBe(200);
  });
  it('carries restaurant identity into linked and Multi consumption while honoring explicitly reviewed restaurant text',()=>{
    const book=fixture(),linked=draft(book,'linked',{food:'Mochi',amount:'2',unit:'each'},true),multi=draft(book,'multi',{food:'First\nSecond'});
    setRestaurant(book,linked,'Shared cafe');setRestaurant(book,multi,'Shared cafe');multi.mode='multi';updateDraftText(multi,'First\nSecond');
    const restaurant=linked.restaurant!,{batch,review}=setup(book);review.linkedChoices![batch.linkedIntents![0].key]={include:true};
    batch.items.find(item=>item.kind==='draft')!.restaurant='Reviewed restaurant';
    const result=prepareNutritionApply(book,batch,review),entries=result.receipt.entries.filter(entry=>entry.kind==='draft'||entry.kind==='linked');
    const details=(entry:typeof entries[number])=>result.book.foodCapture!.loggedDetails![`${entry.target.table}:${entry.target.row}`];
    expect(entries).toHaveLength(3);
    const reviewed=entries.find(entry=>entry.kind==='draft'&&entry.source.restaurant==='Reviewed restaurant')!;
    expect(restaurantName(result.book,details(reviewed))).toBe('Reviewed restaurant');
    for(const entry of entries.filter(entry=>entry!==reviewed))expect(details(entry)).toEqual({restaurant});
    renameRestaurant(result.book,restaurant,'Renamed shared cafe');
    for(const entry of entries.filter(entry=>entry!==reviewed))expect(restaurantName(result.book,details(entry))).toBe('Renamed shared cafe');
    expect(restaurantName(result.book,details(reviewed))).toBe('Reviewed restaurant');
    expect(result.book.foodCapture!.foods).toEqual([]);
    expect(applyUndo(result.book,structuralUndo(book,result.book)).book).toEqual(book);
  });
  it.each([false,true])('keeps inherited reference Units distinct from captured linked converter quantities: amount=%s',byAmount=>{
    const book=fixture();
    draft(book,'inherited-unit',{food:'Mochi',...(byAmount?{amount:'2'}:{weight:'47'})},true);
    const {batch,review}=setup(book);
    review.linkedChoices![batch.linkedIntents![0].key]={include:true};
    const before=structuredClone(book),result=prepareNutritionApply(book,batch,review);
    const entry=result.receipt.entries.find(entry=>entry.kind==='linked')!;
    expect(cell(result.book,entry.target.row,'weight')).toBe(byAmount?50:47);
    expect(cell(result.book,entry.target.row,'calories')).toBeCloseTo(byAmount?140:131.6);
    if(byAmount)expect(cell(result.book,entry.target.row,'unit')).toBe('each');
    expect(book).toEqual(before);
  });
  it('requires explicit manual override review and preserves kept values without losing other macro links',()=>{
    const book=fixture();draft(book,'manual',{food:'Mochi',amount:'2',unit:'each',calories:'999'},true);
    const {batch,review}=setup(book),intent=batch.linkedIntents![0];review.linkedChoices![intent.key]={include:true};
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow('Keep manual');
    const before=structuredClone(book);review.linkedChoices![intent.key].manual='keep';
    const result=prepareNutritionApply(book,batch,review),entry=result.receipt.entries.find(entry=>entry.kind==='linked')!;
    expect(book).toEqual(before);expect(cell(result.book,entry.target.row,'calories')).toBe(999);
    expect(getCell(result.book.sheets[1],entry.target.row,'mprotein').formula).toBeDefined();
  });
  it('does not block unchanged Ingredient editor drafts and removes only those no-op drafts in the applied clone',()=>{
    const book=fixture(),{batch,review}=setup(book),key='ingredients:ingredient';
    captureData(book).ingredientEdits[key]={values:{food:'Mochi',weight:'25',calories:'',notes:''},base:{food:'Mochi',weight:'25',calories:'',notes:''}};
    const before=structuredClone(book);
    expect(preflightNutritionApply(book,batch,review).issues).toEqual([]);
    expect(book).toEqual(before);
    const result=prepareNutritionApply(book,batch,review);
    expect(book).toEqual(before);
    expect(result.book.foodCapture!.ingredientEdits[key]).toBeUndefined();
    expect(ingredientRecord(result.book,{table:'ingredients',row:'ingredient'}).values.calories).toBe('70');
    expect(applyUndo(result.book,structuralUndo(book,result.book)).book).toEqual(book);
  });
  it('names the Ingredient and changed fields and preserves real editor drafts when conversion is blocked',()=>{
    const book=fixture(),{batch,review}=setup(book),key='ingredients:ingredient';
    captureData(book).ingredientEdits[key]={values:{weight:'99'},base:{weight:'25'}};
    const before=structuredClone(book),issues=preflightNutritionApply(book,batch,review).issues;
    expect(issues).toHaveLength(1);
    expect(issues[0].message).toContain('Mochi');
    expect(issues[0].message).toContain('Grams');
    expect(issues[0].message).toContain('Apply');
    expect(issues[0].message).toContain('Discard draft edits');
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow('pending editor changes');
    expect(book).toEqual(before);
  });
  it('does not mistake replacing an Ingredient formula with the same displayed value for a no-op editor draft',()=>{
    const book=fixture();setInput(book,book.sheets[0],'ingredient','weight','=25');
    const {batch,review}=setup(book);
    captureData(book).ingredientEdits['ingredients:ingredient']={values:{weight:'25'},base:{weight:'25'}};
    const before=structuredClone(book);
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow('pending editor changes');
    expect(book).toEqual(before);
  });
  it('distinguishes unchanged Type bindings from new bindings with the same displayed text',()=>{
    const book=fixture(),identity={table:'ingredients',row:'ingredient'},binding={...identity,column:'unit'};
    book.tables[0].columns.push({id:'type',column:'type',name:'Type'});
    book.sheets[0].columns.push({id:'type',label:'Type'});
    captureData(book).ingredientMappings[0].fields.type='type';
    book.sheets[0].cells['ingredient:type']={binding};
    setInput(book,book.sheets[0],'ingredient','notes',"'each");
    const {batch,review}=setup(book),key='ingredients:ingredient';
    captureData(book).ingredientEdits[key]={values:{type:'each'},base:{type:'each'},typeBinding:{...binding}};
    const before=structuredClone(book),result=prepareNutritionApply(book,batch,review);
    expect(book).toEqual(before);
    expect(result.book.foodCapture!.ingredientEdits[key]).toBeUndefined();
    expect(getCell(result.book.sheets[0],'ingredient','type').binding).toEqual(binding);
    captureData(book).ingredientEdits[key].typeBinding={...identity,column:'notes'};
    const changed=structuredClone(book);
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow('pending editor changes (Type)');
    expect(book).toEqual(changed);
  });
  it('queues existing Logged and unselected Draft overrides after an Ingredient-only import without logging consumption',()=>{
    const book=fixture();setInput(book,book.sheets[0],'ingredient','calories','10');
    const food=draft(book,'retained',{food:'Mochi',amount:'2',unit:'each',calories:'777'},true);
    book.sheets[1].cells['linked:mcalories']={value:999,calculation:{kind:'binary',op:'*',left:{kind:'ref',sheet:'ingredients-sheet',row:'ingredient',column:'calories',absRow:true,absCol:true},right:{kind:'literal',value:2}}};
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='ingredient')!;
    for(const candidate of batch.items)candidate.selected=candidate===item;review.rows=review.rows.filter(row=>row.id===item.id);
    review.choices[item.id]={overwrite:true};
    const before=structuredClone(book),result=prepareNutritionApply(book,batch,review);
    expect(book).toEqual(before);expect(result.receipt.entries.map(entry=>entry.kind)).toEqual(['ingredient']);
    expect(result.book.foodCapture!.foods).toEqual([food]);expect(cell(result.book,'linked','calories')).toBe(999);
    expect(result.book.foodCapture!.nutritionConflicts).toMatchObject([
      {food:'retained',manual:{calories:'777'},calculated:{calories:'140'}},
      {kind:'logged',food:'master:linked',manual:{calories:'999'},calculated:{calories:'140'}}
    ]);
    expect(result.book.tables.find(table=>table.id==='master')!.rows).toEqual(before.tables.find(table=>table.id==='master')!.rows);
  });
  it('retains unselected Multi part identities and snapshots when another part becomes Logged',()=>{
    const book=fixture(),food=draft(book,'multi',{food:'First\nSecond'});food.mode='multi';updateDraftText(food,'First\nSecond');
    const part=food.parts[1].id,{batch,review}=setup(book),parts=batch.items.filter(item=>item.kind==='draft');parts[1].selected=false;review.rows=review.rows.filter(row=>row.id!==parts[1].id);
    const result=prepareNutritionApply(book,batch,review),remaining=result.book.foodCapture!.foods[0];
    expect(remaining.parts).toEqual([{id:part,text:'Second'}]);expect(remaining.values.food).toBe('Second');
    expect(result.receipt.entries.find(entry=>entry.kind==='draft')?.originalDraft?.parts).toHaveLength(2);
  });
  it('blocks stale source/destination/mapping or removed source without any live workbook mutation',()=>{
    for(const mutate of [(book:Workbook)=>{book.foodCapture!.foods[0].values.weight='99';},(book:Workbook)=>{book.tables=book.tables.filter(table=>table.id!=='master');},(book:Workbook)=>{book.sheets[1].mealLog!.fields.sodium='removed';}]){
      const book=fixture();draft(book,'draft',{food:'New food'});const {batch,review}=setup(book);mutate(book);const before=structuredClone(book);
      expect(()=>prepareNutritionApply(book,batch,review)).toThrow();expect(book).toEqual(before);
    }
  });
  it('requires explicit legacy destination choice and refuses diverting a captured target',()=>{
    const book=fixture(),food=draft(book,'legacy',{food:'Food'});delete food.loggingTarget;const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='draft')!;
    expect(preflightNutritionApply(book,batch,review).issues.some(issue=>issue.message.includes('explicit destination'))).toBe(true);
    review.choices[item.id]={target:{sheet:'master-sheet',table:'master'}};
    expect(()=>prepareNutritionApply(book,batch,review)).not.toThrow();
    item.loggingTarget={sheet:'master-sheet',table:'master'};review.choices[item.id].target={sheet:'x',table:'wrong'};
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow();
  });
  it('supports existing complete reference logging without inventing an AI result row',()=>{
    const book=fixture();for(const [field,value]of Object.entries({calories:'70',protein:'1',fat:'2',carbs:'12',sugar:'6',sodium:'10'}))setInput(book,book.sheets[0],'ingredient',field,value);
    draft(book,'linked',{food:'Mochi',amount:'2',unit:'each'},true);const {batch,review}=setup(book);
    batch.items.forEach(item=>item.selected=false);batch.generated=false;review.rows=[];review.linkedChoices![batch.linkedIntents![0].key]={include:true};
    const result=prepareNutritionApply(book,batch,review);expect(result.receipt.entries).toHaveLength(1);expect(cell(result.book,result.receipt.entries[0].target.row,'calories')).toBe(140);
  });
  it('replays a saved receipt idempotently and Undo restores all mixed routes and Draft sources',()=>{
    const book=fixture();draft(book,'draft',{food:'Food'});const {batch,review}=setup(book),before=structuredClone(book),result=prepareNutritionApply(book,batch,review);
    const replay=prepareNutritionApply(result.book,batch,review,[result.receipt]);
    expect(replay.alreadyApplied).toBe(true);expect(replay.book).toEqual(result.book);
    const undone=applyUndo(result.book,structuralUndo(before,result.book)).book;expect(undone).toEqual(before);
    review.rows[0].name='Changed retry';
    expect(()=>prepareNutritionApply(result.book,batch,review,[result.receipt])).toThrow();
  });
  it('keeps linked reference/consumption unchanged when an Ingredient returned quantity is reconciled explicitly',()=>{
    const book=fixture();draft(book,'linked',{food:'Mochi',weight:'47',amount:'2',unit:'each'},true);const {batch,review}=setup(book);
    const request=batch.items.find(item=>item.kind==='ingredient')!,row=review.rows.find(row=>row.id===request.id)!;row.weight='50';review.choices[request.id]={referenceAcknowledged:true};review.linkedChoices![batch.linkedIntents![0].key]={include:true};
    const result=prepareNutritionApply(book,batch,review);
    expect(ingredientRecord(result.book,request.reference!).values.weight).toBe('25');
    const linked=result.receipt.entries.find(entry=>entry.kind==='linked')!;expect(cell(result.book,linked.target.row,'weight')).toBe(47);
  });
  it('preserves blank-response Logged quantities and applies direct changes without a checklist',()=>{
    const book=fixture();setInput(book,book.sheets[1],'logged','mweight','47');setInput(book,book.sheets[1],'logged','mamount','2');setInput(book,book.sheets[1],'logged','munit',"'each");
    const {batch,review}=setup(book),item=batch.items.find(item=>item.kind==='logged')!,row=review.rows.find(row=>row.id===item.id)!;
    row.weight='';row.amount='';row.unit='';
    const result=prepareNutritionApply(book,batch,review);
    expect(cell(result.book,'logged','weight')).toBe(47);expect(cell(result.book,'logged','amount')).toBe(2);expect(cell(result.book,'logged','unit')).toBe('each');
    row.weight='100';review.choices[item.id]={overwrite:true,quantityAcknowledged:false};
    expect(cell(prepareNutritionApply(book,batch,review).book,'logged','weight')).toBe(100);
  });
  it('does not trust retained fingerprint stamps on retargeted request or linked snapshots',()=>{
    for(const linked of [false,true]){
      const book=fixture();draft(book,'source',{food:'Rice',amount:'2',unit:'each'},linked);draft(book,'decoy',{food:'Rice',amount:'2',unit:'each'},linked);
      const {batch,review}=setup(book);
      if(linked){const intent=batch.linkedIntents![0];review.linkedChoices![intent.key]={include:true};intent.source.row='decoy';}
      else batch.items.find(item=>item.kind==='draft')!.source.row='decoy';
      const before=structuredClone(book);expect(()=>prepareNutritionApply(book,batch,review)).toThrow('inconsistent');expect(book).toEqual(before);
    }
  });
  it('keeps auto-derived grams and nutrition live through Ingredient serving edits while explicit grams and manual macros remain independent',()=>{
    const book=fixture();draft(book,'auto',{food:'Mochi',amount:'2',unit:'each',calories:'999'},true);draft(book,'explicit',{food:'Mochi',weight:'47',amount:'2',unit:'each'},true);
    const {batch,review}=setup(book);for(const intent of batch.linkedIntents!)review.linkedChoices![intent.key]={include:true,manual:'keep'};
    const result=prepareNutritionApply(book,batch,review),entries=result.receipt.entries.filter(entry=>entry.kind==='linked');
    const sourceRow=(entry:typeof entries[number])=>{
      if('kind' in entry.source)throw Error('Expected a linked nutrition fixture receipt.');
      return entry.source.source.row;
    };
    const auto=entries.find(entry=>sourceRow(entry)==='auto')!.target.row,explicit=entries.find(entry=>sourceRow(entry)==='explicit')!.target.row;
    expect(cell(result.book,auto,'weight')).toBe(50);expect(getCell(result.book.sheets[1],auto,'mweight').formula).toBeDefined();
    setInput(result.book,result.book.sheets[0],'ingredient','weight','30');
    expect(cell(result.book,auto,'weight')).toBe(60);expect(cell(result.book,auto,'calories')).toBe(999);expect(cell(result.book,auto,'protein')).toBe(2);
    expect(cell(result.book,explicit,'weight')).toBe(47);expect(cell(result.book,explicit,'calories')).toBeCloseTo(47/30*70);
    setInput(result.book,result.book.sheets[0],'ingredient','amount','2');
    expect(cell(result.book,auto,'weight')).toBe(30);expect(cell(result.book,auto,'amount')).toBe(2);expect(cell(result.book,auto,'protein')).toBe(1);
    expect(getCell(result.book.sheets[1],auto,'mcalories').calculation).toBeDefined();
  });
  it('tracks live conversion factors, units, rule edits, renamed tables/columns and column movement without frozen graph constants',()=>{
    const book=fixture(),sheet=book.sheets[0];
    sheet.rows.push({id:'conversion-header'},{id:'conversion'});
    sheet.columns.push(...['from','to','factor'].map(id=>({id,label:id})));
    const table={id:'conversions',name:'Conversions',sheet:sheet.id,header:'conversion-header',rows:['conversion'],columns:[{id:'from',column:'from',name:'From Unit'},{id:'to',column:'to',name:'To Unit'},{id:'factor',column:'factor',name:'Conversion Factor'}]};book.tables.push(table);
    setInput(book,sheet,'conversion','from',"'cup");setInput(book,sheet,'conversion','to',"'each");setInput(book,sheet,'conversion','factor','2');
    draft(book,'converted',{food:'Mochi',amount:'1',unit:'cup'},true);const {batch,review}=setup(book),intent=batch.linkedIntents![0];review.linkedChoices![intent.key]={include:true};
    const result=prepareNutritionApply(book,batch,review),row=result.receipt.entries.find(entry=>entry.kind==='linked')!.target.row,engine=new Engine(result.book),source=result.book.sheets[0];
    const read=(field:string)=>scalar(engine.cell('master-sheet',row,'m'+field));
    const edit=(row:string,column:string,value:string)=>{setInput(result.book,source,row,column,value);engine.invalidate([`${source.id}:${row}:${column}`]);};
    expect(read('weight')).toBe(50);expect(read('calories')).toBe(140);
    edit('conversion','factor','3');expect(read('weight')).toBe(75);expect(read('calories')).toBe(210);
    edit('ingredient','unit',"'piece");expect(read('weight')).toBe(75);
    edit('ingredient','unit',"'tablespoon");expect(read('calories')).toMatchObject({error:'#N/A'});
    edit('conversion','to',"'tablespoon");edit('conversion','factor','4');
    expect(read('weight')).toBe(100);expect(read('calories')).toBe(280);
    renameTable(result.book,'conversions','RenamedRules');
    const renamed=result.book.tables.find(table=>table.id==='conversions')!;
    renameColumn(result.book,renamed,'factor','New factor label');renameColumn(result.book,renamed,'from','New source label');renameColumn(result.book,renamed,'to','New target label');
    moveColumns(result.book,source,['factor'],0);
    expect(cell(result.book,row,'weight')).toBe(100);
    setInput(result.book,source,'conversion','factor','5');expect(cell(result.book,row,'weight')).toBe(125);expect(cell(result.book,row,'amount')).toBe(1);
    const ingredients=result.book.tables.find(table=>table.id==='ingredients')!;
    renameTable(result.book,'ingredients','RenamedIngredients');renameColumn(result.book,ingredients,'weight','Reference grams renamed');moveColumns(result.book,source,['weight'],0);
    expect(cell(result.book,row,'weight')).toBe(125);expect(cell(result.book,row,'calories')).toBe(350);
  });
});
