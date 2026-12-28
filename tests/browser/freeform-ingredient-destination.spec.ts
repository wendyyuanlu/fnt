import {expect,test,type Locator,type Page} from '@playwright/test';
import {savedStartup,syntheticStartupBoundary} from './startup-text-history-harness';

const before=process.env.FNT_DESTINATION_PHASE==='before';
async function activate(control:Locator){
  await control.scrollIntoViewIfNeeded();
  if(test.info().project.use.hasTouch)await control.tap();else await control.click();
}
async function saved(page:Page){
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await expect(page.locator('#error')).toBeHidden();
  return savedStartup(page);
}
async function seed(page:Page,kind:'ingredient'|'dish'|'plain'|'logged',unitProbe=false){
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  const fixture=await page.evaluate(async({kind,unitProbe})=>{
    const modules=['/src/storage.ts','/tests/converter-polish-fixture.ts','/src/food-capture.ts','/src/nutrition-freeform-inputs.ts','/src/nutrition-requests.ts','/src/nutrition-prompt.txt?raw'];
    const [{Store},{syntheticConverterBook},{newNutritionBatch,ensureIngredientFields},{newNutritionFreeformInputs},{prepareNutritionRequest},{default:template}]=await Promise.all([
      import(/* @vite-ignore */modules[0]) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */modules[1]) as Promise<typeof import('../converter-polish-fixture')>,
      import(/* @vite-ignore */modules[2]) as Promise<typeof import('../../src/food-capture')>,
      import(/* @vite-ignore */modules[3]) as Promise<typeof import('../../src/nutrition-freeform-inputs')>,
      import(/* @vite-ignore */modules[4]) as Promise<typeof import('../../src/nutrition-requests')>,
      import(/* @vite-ignore */modules[5])
    ]);
    const book=syntheticConverterBook(),data=book.foodCapture!;
    if(unitProbe){
      const module='/src/model.ts';
      const {blankSheet,getCell,setInput}=await import(/* @vite-ignore */module) as typeof import('../../src/model');
      const master=book.sheets[0];
      setInput(book,master,master.rows[2].id,master.columns[11].id,'1');
      setInput(book,master,master.rows[2].id,master.columns[12].id,"'each");
      for(let index=0;index<16;index++){
        const sheet=blankSheet(`Synthetic latency ${index+1}`,25,20);
        book.sheets.push(sheet);
        setInput(book,sheet,sheet.rows[0].id,sheet.columns[0].id,String(index+1));
        const sample=getCell(sheet,sheet.rows[0].id,sheet.columns[0].id);
        if(sample.value!==index+1)throw Error('The canonical scalar fixture cell is invalid.');
        for(const row of sheet.rows)for(const column of sheet.columns)sheet.cells[`${row.id}:${column.id}`]={...sample};
      }
    }
    ensureIngredientFields(book);
    data.builder=newNutritionBatch(book,kind==='logged'?[45000]:[],template);
    for(const item of data.builder.items)item.selected=kind==='logged'&&item.kind==='logged';
    let raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\nSynthetic plain food,100,4,2,18,0,45,100,,';
    if(kind==='logged'){
      const prepared=await prepareNutritionRequest(book,'master',{currentYear:2026});
      book.foodCapture=prepared.foodCapture;
      const item=prepared.batch.items.find(item=>item.selected&&item.kind==='logged');
      if(!item)throw Error('Missing canonically prepared Logged request.');
      raw=`Batch ID: ${prepared.batch.id}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\n${item.id},${item.name},100,4,2,18,0,45,,,`;
    }else if(kind!=='plain'){
      data.freeform=newNutritionFreeformInputs();
      data.freeform.ingredients.selected=kind==='ingredient';
      data.freeform.dishes.selected=kind==='dish';
      data.freeform.ingredients.lines=[{id:'destination-ingredient',text:'Synthetic freeform sauce'}];
      data.freeform.dishes.lines=[{id:'destination-date',text:'May 28:'},{id:'destination-dish',text:'Synthetic freeform soup'}];
      const prepared=await prepareNutritionRequest(book,'master',{currentYear:2026});
      book.foodCapture=prepared.foodCapture;
      const item=prepared.batch.items.find(item=>item.selected&&item.kind===(kind==='ingredient'?'pending-ingredient':'pending-dish'));
      if(!item)throw Error('Missing canonically prepared freeform request');
      raw=`Batch ID: ${prepared.batch.id}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\n${item.id},${item.name},100,4,2,18,0,45,${kind==='ingredient'?'100':''},,`;
    }
    const store=await Store.open();
    try{
      const state=await store.load();if(!state)throw Error('Missing disposable startup');
      await store.save(book,state.version,'Disposable freeform destination fixture');
    }finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);
    return{raw,master:book.tables[0].id,ingredients:book.tables[1].id,masterCells:Object.keys(book.sheets[0].cells).length};
  },{kind,unitProbe});
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(fixture.raw);
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  return{...fixture,panel,preserved};
}

declare global{interface Window{unitLatency:{
  started:number;ready:number;clones:{started:number;finished:number;cells:number;preparation:boolean}[];
  saves:{started:number;finished:number}[];
}}}
test('App valid Unit edits measure preparation and durable-save readiness',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  const {panel,master,masterCells,preserved}=await seed(page,'logged',true);
  const add=panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();
  const unit=panel.locator('[data-master] [data-field="unit"]').filter({visible:true}).first();
  await expect(unit).toHaveText('each');
  await activate(unit);
  await page.evaluate(async()=>{
    const module='/src/storage.ts';
    const {Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage');
    const originalSave=Store.prototype.saveChanges,originalClone=window.structuredClone.bind(window);
    window.unitLatency={started:0,ready:0,clones:[],saves:[]};
    Store.prototype.saveChanges=async function(...args:Parameters<typeof originalSave>){
      const entry={started:performance.now(),finished:0};window.unitLatency.saves.push(entry);
      try{return await originalSave.apply(this,args);}finally{entry.finished=performance.now();}
    };
    window.structuredClone=(value,options)=>{
      let cells=0;
      if(value&&typeof value==='object'&&'sheets'in value&&Array.isArray(value.sheets)){
        for(const sheet of value.sheets as unknown[])if(sheet&&typeof sheet==='object'&&'cells'in sheet&&sheet.cells&&typeof sheet.cells==='object')cells+=Object.keys(sheet.cells).length;
      }
      const entry=cells?{started:performance.now(),finished:0,cells,preparation:new Error().stack?.includes('prepareNutritionApply')??false}:undefined;
      try{return originalClone(value,options);}finally{if(entry){entry.finished=performance.now();window.unitLatency.clones.push(entry);}}
    };
    const add=document.querySelector<HTMLButtonElement>('[data-convert="apply"]');
    if(!add)throw Error('Missing actual App Add control.');
    new MutationObserver(()=>{if(!add.disabled&&window.unitLatency.started&&!window.unitLatency.ready)window.unitLatency.ready=performance.now();}).observe(add,{attributes:true,attributeFilter:['disabled']});
    document.addEventListener('input',event=>{
      if(event.target instanceof HTMLElement&&event.target.matches('[data-field="unit"]'))window.unitLatency.started=performance.now();
    },true);
  });
  const control=await unit.elementHandle(),measurements=[];
  for(const value of ['piece','serving']){
    await page.evaluate(()=>{window.unitLatency={started:0,ready:0,clones:[],saves:[]};});
    await unit.fill(value);await expect(add).toBeEnabled();
    const timing=await page.evaluate(()=>window.unitLatency);
    expect(timing.ready).toBeGreaterThan(timing.started);
    expect(timing.saves.length).toBeGreaterThan(0);
    expect(timing.saves.every(save=>save.finished>save.started&&save.finished<=timing.ready)).toBe(true);
    expect(timing.clones.filter(clone=>clone.preparation).map(clone=>clone.cells)).toEqual([masterCells]);
    expect(timing.ready-timing.started).toBeLessThan(1000);
    expect(await control!.evaluate(input=>input.isConnected&&input===document.activeElement)).toBe(true);
    measurements.push({...timing,value,editToReady:timing.ready-timing.started});
  }
  await info.attach('unit-edit-native-phase-timings',{body:JSON.stringify({cells:8000,measurements}),contentType:'application/json'});
  await activate(add);await expect(add).toHaveText('Added to table');
  const applied=await saved(page),table=applied.state.book.tables.find(table=>table.id===master)!;
  const sheet=applied.state.book.sheets.find(sheet=>sheet.id===table.sheet)!;
  const unitColumn=table.columns.find(column=>column.name.toLowerCase()==='unit')!;
  const receipt=applied.state.book.foodCapture!.nutritionReceipts!.at(-1)!;
  const entry=receipt.entries.find(entry=>entry.kind==='logged')!;
  expect(sheet.cells[`${entry.target.row}:${unitColumn.column}`].value).toBe('serving');
  expect(receipt.entries).toHaveLength(1);
  expect(table.rows).toHaveLength(2);
  expect('values'in entry.source&&entry.source.values.unit).toBe('each');
  await page.reload();await saved(page);
  expect((await savedStartup(page)).state.book.foodCapture!.nutritionReceipts).toEqual(applied.state.book.foodCapture!.nutritionReceipts);
  expect(errors).toEqual([]);
  preserved();
});

test('Cross-entry Ingredients response preserves Master inputs through Process, reopen, Add and missing-item prompt',async({page},info)=>{
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  const fixture=await page.evaluate(async()=>{
    const modules=['/src/storage.ts','/tests/converter-polish-fixture.ts','/src/food-capture.ts','/src/nutrition-freeform-inputs.ts','/src/nutrition-requests.ts','/src/nutrition-prompt.txt?raw'];
    const [{Store},{syntheticConverterBook},{ensureIngredientFields,ensureNutritionFlow,newNutritionBatch},{newNutritionFreeformInputs},{prepareNutritionRequest},{default:template}]=await Promise.all([
      import(/* @vite-ignore */modules[0]) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */modules[1]) as Promise<typeof import('../converter-polish-fixture')>,
      import(/* @vite-ignore */modules[2]) as Promise<typeof import('../../src/food-capture')>,
      import(/* @vite-ignore */modules[3]) as Promise<typeof import('../../src/nutrition-freeform-inputs')>,
      import(/* @vite-ignore */modules[4]) as Promise<typeof import('../../src/nutrition-requests')>,
      import(/* @vite-ignore */modules[5])
    ]);
    const book=syntheticConverterBook();ensureIngredientFields(book);
    const origin=ensureNutritionFlow(book,'ingredients');
    origin.builder=newNutritionBatch(book,[],template,undefined,'ingredients');
    for(const item of origin.builder.items)item.selected=false;
    origin.freeform=newNutritionFreeformInputs();origin.freeform.ingredients.selected=true;origin.freeform.ingredients.grams='100g';
    origin.freeform.ingredients.lines=[{id:'returned-line',text:'Synthetic returned sauce'},{id:'missing-line',text:'Synthetic missing sauce'}];
    const prepared=await prepareNutritionRequest(book,'ingredients',{currentYear:2026});
    book.foodCapture=prepared.foodCapture;
    const items=prepared.batch.items.filter(item=>item.selected);
    if(items.length!==2)throw Error('The qualified cross-entry fixture needs exactly two freeform requests.');
    const entry=ensureNutritionFlow(book,'master');
    entry.builder=newNutritionBatch(book,[],template);
    entry.freeform=newNutritionFreeformInputs();entry.freeform.ingredients.lines=[{id:'retained-master',text:'Retained Master input'}];
    const raw=`Batch ID: ${prepared.batch.id}\nItem ID,Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit\n${items[0].id},Synthetic returned sauce,100,4,2,18,0,45,100,,`;
    const store=await Store.open();
    try{const current=await store.load();if(!current)throw Error('Missing disposable startup');await store.save(book,current.version,'Disposable cross-entry fixture');}
    finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);
    return{raw,batch:prepared.batch.id,returned:items[0].id,missing:items[1].id,ingredients:book.tables[1].id,rows:book.tables[1].rows.length};
  });
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(fixture.raw);
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  await expect(panel.locator('[data-convert-table-content] [data-ingredients]')).toBeVisible();
  await expect(panel.locator('[data-convert-table-content] [data-master]')).toBeHidden();
  const processed=await saved(page);
  expect(processed.state.book.foodCapture!.builder!.id).not.toBe(fixture.batch);
  expect(processed.state.book.foodCapture!.converter!.batch).toBe(fixture.batch);
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  const add=panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();
  await page.screenshot({path:info.outputPath('cross-entry-ingredients-review-product.png'),fullPage:false});
  await activate(add);await expect(add).toHaveText('Added to table');
  const applied=await saved(page);
  expect(applied.state.book.tables.find(table=>table.id===fixture.ingredients)!.rows).toHaveLength(fixture.rows+1);
  await activate(panel.getByRole('checkbox',{name:'Generate nutrition for Synthetic missing sauce',exact:true}));
  await panel.getByRole('textbox',{name:'Missing item name for Synthetic missing sauce',exact:true}).fill('Reviewed missing sauce');
  await activate(panel.locator('[data-convert="generate-missing"]'));
  const confirmation=page.getByRole('dialog',{name:'Generate a missing-item prompt?',exact:true});
  await expect(confirmation).toBeVisible();await activate(confirmation.getByRole('button',{name:'Confirm',exact:true}));
  const prompt=panel.getByRole('textbox',{name:'Generated nutrition prompt',exact:true});
  await expect(prompt).toHaveValue(/Reviewed missing sauce/);
  expect(await prompt.inputValue()).toContain(fixture.missing);
  expect(await prompt.inputValue()).not.toContain(fixture.returned);
  const followed=await saved(page),book=followed.state.book,followup=book.foodCapture!.ingredientNutrition!.builder!;
  expect(followup.followupOf).toBe(fixture.batch);
  expect(followup.items.map(item=>item.id)).toEqual([fixture.missing]);
  expect(book.foodCapture!.builder).toEqual(processed.state.book.foodCapture!.builder);
  expect(book.foodCapture!.freeform).toEqual(processed.state.book.foodCapture!.freeform);
  await page.screenshot({path:info.outputPath('cross-entry-origin-followup-product.png'),fullPage:false});
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  await info.attach('cross-entry-followup-reopened',{body:JSON.stringify((await saved(page)).state.book.foodCapture),contentType:'application/json'});
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await expect(panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toHaveText('Added to table');
  expect((await saved(page)).state.book.tables.find(table=>table.id===fixture.ingredients)!.rows).toHaveLength(fixture.rows+1);
  preserved();
});

test('Cross-entry stale review reports its source error without recursive panel mounting',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  const raw=await page.evaluate(async()=>{
    const modules=['/src/storage.ts','/tests/converter-polish-fixture.ts','/src/food-capture.ts','/src/nutrition-requests.ts','/src/nutrition-converter.ts','/src/nutrition-table.ts','/src/model.ts','/src/nutrition-prompt.txt?raw'];
    const [{Store},{syntheticConverterBook},{newNutritionBatch},{prepareNutritionRequest,stageNutritionRequestReview},{newConverterState},{parseNutritionTable,mapNutritionTable},{setInput},{default:template}]=await Promise.all([
      import(/* @vite-ignore */modules[0]) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */modules[1]) as Promise<typeof import('../converter-polish-fixture')>,
      import(/* @vite-ignore */modules[2]) as Promise<typeof import('../../src/food-capture')>,
      import(/* @vite-ignore */modules[3]) as Promise<typeof import('../../src/nutrition-requests')>,
      import(/* @vite-ignore */modules[4]) as Promise<typeof import('../../src/nutrition-converter')>,
      import(/* @vite-ignore */modules[5]) as Promise<typeof import('../../src/nutrition-table')>,
      import(/* @vite-ignore */modules[6]) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */modules[7])
    ]);
    const book=syntheticConverterBook(),batch=newNutritionBatch(book,[45000],template),item=batch.items.find(item=>item.kind==='logged');
    if(!item||item.kind!=='logged')throw Error('Missing qualified logged source.');
    for(const candidate of batch.items)candidate.selected=candidate===item;
    book.foodCapture!.builder=batch;
    const prepared=await prepareNutritionRequest(book,'master',{currentYear:2026});book.foodCapture=prepared.foodCapture;
    const raw=`Batch ID: ${prepared.batch.id}\nItem ID,Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit\n${item.id},Synthetic rice,100,4,2,18,0,45,30,,`;
    const parsed=parseNutritionTable(raw);
    stageNutritionRequestReview(book,{...newConverterState(prepared.batch.id),raw,html:'',processedRaw:raw,parsed,rows:mapNutritionTable(parsed)});
    setInput(book,book.sheets[0],item.source.row,book.sheets[0].columns[3].id,"'Changed after request");
    const store=await Store.open();
    try{const current=await store.load();if(!current)throw Error('Missing disposable startup');await store.save(book,current.version,'Disposable stale review fixture');}
    finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);
    return raw;
  });
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await expect(page.locator('#error')).toContainText('Captured source changed');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue(raw);
  await expect(panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeDisabled();
  expect(errors).toEqual([]);
  expect((await savedStartup(page)).state.book.foodCapture!.nutritionReceipts??[]).toEqual([]);
  preserved();
});

test('Cross-entry logged correction from Ingredients preserves its inputs and updates the same Master row through Undo, Redo and retry',async({page})=>{
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  const fixture=await page.evaluate(async()=>{
    const modules=['/src/storage.ts','/tests/converter-polish-fixture.ts','/src/food-capture.ts','/src/nutrition-requests.ts','/src/nutrition-converter.ts','/src/nutrition-table.ts','/src/nutrition-apply.ts','/src/nutrition-freeform-inputs.ts','/src/nutrition-prompt.txt?raw'];
    const [{Store},{syntheticConverterBook},{ensureNutritionFlow,newNutritionBatch},{prepareNutritionRequest,stageNutritionRequestReview},{newConverterState,importTableReview},{parseNutritionTable,mapNutritionTable},{prepareNutritionApply},{newNutritionFreeformInputs},{default:template}]=await Promise.all([
      import(/* @vite-ignore */modules[0]) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */modules[1]) as Promise<typeof import('../converter-polish-fixture')>,
      import(/* @vite-ignore */modules[2]) as Promise<typeof import('../../src/food-capture')>,
      import(/* @vite-ignore */modules[3]) as Promise<typeof import('../../src/nutrition-requests')>,
      import(/* @vite-ignore */modules[4]) as Promise<typeof import('../../src/nutrition-converter')>,
      import(/* @vite-ignore */modules[5]) as Promise<typeof import('../../src/nutrition-table')>,
      import(/* @vite-ignore */modules[6]) as Promise<typeof import('../../src/nutrition-apply')>,
      import(/* @vite-ignore */modules[7]) as Promise<typeof import('../../src/nutrition-freeform-inputs')>,
      import(/* @vite-ignore */modules[8])
    ]);
    let book=syntheticConverterBook();
    const batch=newNutritionBatch(book,[45000],template),item=batch.items.find(item=>item.kind==='logged');
    if(!item||item.kind!=='logged')throw Error('Missing qualified logged source.');
    for(const candidate of batch.items)candidate.selected=candidate===item;
    book.foodCapture!.builder=batch;
    const prepared=await prepareNutritionRequest(book,'master',{currentYear:2026});book.foodCapture=prepared.foodCapture;
    const raw=`Batch ID: ${prepared.batch.id}\nItem ID,Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit\n${item.id},Synthetic rice,100,4,2,18,0,45,30,,`;
    const parsed=parseNutritionTable(raw),review={...newConverterState(prepared.batch.id),raw,html:'',processedRaw:raw,parsed,rows:mapNutritionTable(parsed)};
    const applied=prepareNutritionApply(book,prepared.batch,importTableReview(review,prepared.batch));
    book=applied.book;book.foodCapture!.nutritionReceipts=[applied.receipt];review.status='applied';stageNutritionRequestReview(book,review);
    const entry=ensureNutritionFlow(book,'ingredients');
    entry.builder=newNutritionBatch(book,[],'Retained Ingredients template',undefined,'ingredients');
    entry.freeform=newNutritionFreeformInputs();entry.freeform.ingredients.lines=[{id:'retained-correction-input',text:'Retained Ingredients input'}];
    const store=await Store.open();
    try{const current=await store.load();if(!current)throw Error('Missing disposable startup');await store.save(book,current.version,'Disposable foreign logged correction');}
    finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',book.sheets[1].id);
    return{raw:raw.replace(',100,4,',',125,4,'),batch:prepared.batch.id,master:book.tables[0].id,row:item.source.row,sheet:item.source.sheet!,calories:book.sheets[0].columns[4].id,rows:[...book.tables[0].rows]};
  });
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(fixture.raw);
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  const processed=await saved(page),correction=processed.state.book.foodCapture!.ingredientNutrition!.converter!.batch;
  expect(correction).not.toBe(fixture.batch);
  expect(processed.state.book.foodCapture!.requestHistory!.some(entry=>entry.id===correction)).toBe(true);
  const add=panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(panel.locator('[data-review-choice="overwrite"]')).toHaveCount(0);
  await expect(add).toBeEnabled();await activate(add);await expect(add).toHaveText('Added to table');
  const calories=async()=>{const book=(await saved(page)).state.book;return book.sheets.find(sheet=>sheet.id===fixture.sheet)!.cells[fixture.row+':'+fixture.calories].value;};
  expect(await calories()).toBe(125);
  await activate(panel.getByRole('button',{name:'Close nutrition',exact:true}));
  await activate(page.getByRole('button',{name:'Undo',exact:true}));expect(await calories()).toBe(100);
  await activate(page.getByRole('button',{name:'Redo',exact:true}));expect(await calories()).toBe(125);
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await expect(add).toHaveText('Added to table');
  if(await panel.locator('[data-convert-source-panel]').getAttribute('open')===null)await activate(panel.locator('[data-convert-source-panel]>summary'));
  await panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(fixture.raw);
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  await expect(add).toHaveText('Added to table');
  const final=(await saved(page)).state.book;
  expect(final.foodCapture!.ingredientNutrition!.builder).toEqual(processed.state.book.foodCapture!.ingredientNutrition!.builder);
  expect(final.foodCapture!.ingredientNutrition!.freeform).toEqual(processed.state.book.foodCapture!.ingredientNutrition!.freeform);
  expect(final.foodCapture!.ingredientNutrition!.converter!.batch).toBe(correction);
  expect(final.tables.find(table=>table.id===fixture.master)!.rows).toEqual(fixture.rows);
  expect(final.foodCapture!.nutritionReceipts).toHaveLength(2);
  preserved();
});

test('Meals App captures the selected current-sheet table despite unrelated malformed Meals',async({page},info)=>{
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  const fixture=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {blankSheet,setInput,uid}=await load('model') as typeof import('../../src/model');
    const {captureData}=await load('food-capture') as typeof import('../../src/food-capture');
    const {createCookingConfig}=await load('cooking') as typeof import('../../src/cooking');
    const {nutritionMealDestinations}=await load('nutrition-meals') as typeof import('../../src/nutrition-meals');
    const path='/tests/fixtures/meals-formula-update.ts';
    const {mealFormulaFixture}=await import(/* @vite-ignore */path) as typeof import('../fixtures/meals-formula-update');
    const f=mealFormulaFixture(),current={
      id:uid(),name:'Secondary Meals',sheet:f.sheet.id,header:f.sheet.rows[15].id,rows:[f.sheet.rows[16].id],
      columns:f.meals.columns.map(field=>({...field,id:uid()})),
    };
    f.book.tables.push(current);
    for(const field of current.columns)setInput(f.book,f.sheet,current.header,field.column,field.name);
    for(const [name,value] of Object.entries({'Ingredient':"'Scoped current-table ingredient",'Grams':'30',Amount:'1',Unit:"'each",'OG unit':"'each",Calories:'90','Protein (g)':'3','Fat (g)':'2','Carbs (g)':'15','Sugar (g)':'0','Sodium (mg)':'20',isMeal:'=[@Meal]<>""'})){
      const field=current.columns.find(field=>field.name===name);
      if(!field)throw Error('Missing current-table fixture field.');
      setInput(f.book,f.sheet,current.rows[0],field.column,value);
    }
    f.sheet.cooking=createCookingConfig(current);
    const unrelated=blankSheet('Unrelated malformed Meals',3,2),malformed={
      id:uid(),name:'Meals',sheet:unrelated.id,header:unrelated.rows[0].id,rows:[unrelated.rows[1].id],
      columns:[{id:uid(),name:'Ingredient',column:unrelated.columns[0].id}],
    };
    f.book.sheets.push(unrelated);f.book.tables.push(malformed);
    setInput(f.book,unrelated,malformed.header,malformed.columns[0].column,'Ingredient');
    let unscopedError='';
    try{nutritionMealDestinations(f.book);}
    catch(error){
      if(!(error instanceof Error)||error.message!=='Map one Meal field before opening Cooking mode.')throw error;
      unscopedError=error.message;
    }
    captureData(f.book).schema=5;
    const store=await Store.open();
    try{
      const state=await store.load();if(!state)throw Error('Missing disposable startup.');
      await store.save(f.book,state.version,'Disposable current-sheet Meals destination regression');
    }finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',f.sheet.id);
    return{sheet:f.sheet.id,table:current.id,row:current.rows[0],rowIndex:16,unrelated:unrelated.id,malformed:malformed.id,unscopedError};
  });
  expect(fixture.unscopedError).toBe('Map one Meal field before opening Cooking mode.');
  await page.reload();const baseline=(await saved(page)).state.book;
  const selection=page.getByRole('button',{name:'Table-constrained header selection',exact:true});
  if(await selection.getAttribute('aria-pressed')!=='true')await activate(selection);
  await expect(selection).toHaveAttribute('aria-pressed','true');
  await page.locator('#grid-scroll').evaluate(element=>{element.scrollTop=element.scrollHeight;});
  await activate(page.locator(`[data-row-select="${fixture.rowIndex}"] .row-index`));
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-nutrition-item]')).toHaveCount(1);
  await expect(panel.locator('[data-nutrition-item] [data-field="selected"]')).toBeChecked();
  const book=(await saved(page)).state.book,batch=book.foodCapture?.mealNutrition?.builder;
  if(!batch)throw Error('The actual App did not retain its Meals batch.');
  expect(batch.items).toHaveLength(1);
  const item=batch.items[0];
  if(item.kind!=='meal')throw Error('The actual App did not capture the selected Meals row.');
  expect(item.source).toEqual({sheet:fixture.sheet,table:fixture.table,row:fixture.row});
  expect(item.originalName).toBe('Scoped current-table ingredient');
  expect(item.values).toMatchObject({weight:'30',amount:'1',unit:'each'});
  expect(book.sheets.find(sheet=>sheet.id===fixture.unrelated)).toEqual(baseline.sheets.find(sheet=>sheet.id===fixture.unrelated));
  expect(book.tables.find(table=>table.id===fixture.malformed)).toEqual(baseline.tables.find(table=>table.id===fixture.malformed));
  await page.screenshot({path:info.outputPath('current-sheet-meals-destination-product.png'),fullPage:false});
  await activate(panel.getByRole('button',{name:'Generate prompt',exact:true}));
  const prompt=panel.getByRole('textbox',{name:'Generated nutrition prompt',exact:true});
  await expect(prompt).toHaveValue(/Scoped current-table ingredient/);
  expect(await prompt.inputValue()).toContain(`"itemId": "${item.id}"`);
  const generatedBook=(await saved(page)).state.book,generated=generatedBook.foodCapture?.mealNutrition?.builder;
  if(!generated)throw Error('The actual App did not retain its generated Meals request.');
  expect(generated.generated).toBe(true);
  expect(generated.items).toHaveLength(1);
  const retained=generated.items[0];
  if(retained.kind!=='meal')throw Error('Generation lost the selected Meals source.');
  expect(retained.source).toEqual(item.source);
  expect(retained.mealTarget).toEqual(item.mealTarget);
  expect(retained.values).toEqual(item.values);
  expect(retained.originalName).toBe(item.originalName);
  expect(retained.selected).toBe(true);
  expect(generatedBook.sheets.find(sheet=>sheet.id===fixture.unrelated)).toEqual(baseline.sheets.find(sheet=>sheet.id===fixture.unrelated));
  expect(generatedBook.tables.find(table=>table.id===fixture.malformed)).toEqual(baseline.tables.find(table=>table.id===fixture.malformed));
  await page.screenshot({path:info.outputPath('current-sheet-meals-generated-product.png'),fullPage:false});
  preserved();
});

test('Meals saved recovery draft reopens as an ordinary table and requires a meal position before Add',async({page},info)=>{
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  const fixture=await page.evaluate(async()=>{
    const modules=['/src/storage.ts','/tests/fixtures/meals-formula-update.ts','/src/food-capture.ts','/src/nutrition-requests.ts','/src/nutrition-converter.ts','/src/nutrition-freeform-inputs.ts'];
    const [{Store},{mealFormulaFixture},{ensureNutritionFlow,newNutritionBatch},{stageNutritionRequestReview},{newConverterState},{newNutritionFreeformInputs}]=await Promise.all([
      import(/* @vite-ignore */modules[0]) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */modules[1]) as Promise<typeof import('../fixtures/meals-formula-update')>,
      import(/* @vite-ignore */modules[2]) as Promise<typeof import('../../src/food-capture')>,
      import(/* @vite-ignore */modules[3]) as Promise<typeof import('../../src/nutrition-requests')>,
      import(/* @vite-ignore */modules[4]) as Promise<typeof import('../../src/nutrition-converter')>,
      import(/* @vite-ignore */modules[5]) as Promise<typeof import('../../src/nutrition-freeform-inputs')>
    ]);
    const f=mealFormulaFixture();
    for(const flow of ['master','ingredients'] as const){
      const state=ensureNutritionFlow(f.book,flow);state.freeform=newNutritionFreeformInputs();
      state.freeform.ingredients.lines=[{id:`${flow}-retained`,text:`Retained ${flow} input`}];
    }
    const state=ensureNutritionFlow(f.book,'meals');state.builder=newNutritionBatch(f.book,[],'Retained Meals builder',undefined,'meals');
    const raw='Batch ID: lost-meals-response\nItem ID,Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit\nlost-meal-item,Recovered meal sauce,100,4,2,18,0,45,30,2,each';
    const review=newConverterState(state.builder.id);
    review.paste={raw,html:''};review.recoveryDraft={raw,html:'',choices:{'lost-meal-item':{destination:'new:'+f.meals.id,date:''}}};
    stageNutritionRequestReview(f.book,review,'meals');
    const store=await Store.open();
    try{const current=await store.load();if(!current)throw Error('Missing disposable startup');await store.save(f.book,current.version,'Disposable legacy Meals recovery');}
    finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',f.sheet.id);
    return{table:f.meals.id,recipe:f.meals.rows[0],rows:[...f.meals.rows],raw};
  });
  await page.reload();const before=await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await expect(panel.getByRole('region',{name:'Recover nutrition response',exact:true})).toBeHidden();
  const add=panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(panel.getByRole('combobox',{name:'Meal destination',exact:true})).toBeVisible();
  await expect(add).toBeDisabled();
  await activate(panel.getByRole('combobox',{name:'Meal destination',exact:true}));
  await activate(page.getByRole('option',{name:/Invented base/}));
  await activate(panel.getByRole('combobox',{name:'Position within meal',exact:true}));
  await activate(page.getByRole('option',{name:'At start',exact:true}));
  await expect(add).toBeEnabled();await activate(add);await expect(add).toHaveText('Added to table');
  const book=(await saved(page)).state.book,receipt=book.foodCapture!.nutritionImports!.at(-1)!;
  expect(receipt.entries).toHaveLength(1);
  expect(book.tables.find(table=>table.id===fixture.table)!.rows.slice(0,2)).toEqual([fixture.recipe,receipt.entries[0].target.row]);
  expect(book.foodCapture!.freeform).toEqual(before.state.book.foodCapture!.freeform);
  expect(book.foodCapture!.ingredientNutrition).toEqual(before.state.book.foodCapture!.ingredientNutrition);
  expect(book.foodCapture!.mealNutrition!.converter!.standalone!.raw).toBe(fixture.raw);
  expect(book.foodCapture!.mealNutrition!.converter!.recoveryDraft).toBeUndefined();
  expect(book.foodCapture!.nutritionReceipts??[]).toEqual([]);
  await info.attach('actual-legacy-meals-recovery',{body:JSON.stringify({receipt,namespace:book.foodCapture!.mealNutrition}),contentType:'application/json'});
  preserved();
});

test('Meals intentional subtraction enables Add with the supplied explicit meal and position',async({page},info)=>{
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {ensureNutritionFlow}=await load('food-capture') as typeof import('../../src/food-capture');
    const fixture='/tests/fixtures/meals-formula-update.ts';
    const {mealFormulaFixture}=await import(/* @vite-ignore */fixture) as typeof import('../fixtures/meals-formula-update');
    const f=mealFormulaFixture();
    f.put(0,'Meal','Pressure cooked pork loin 1');f.put(1,'Ingredient',"'Removed solid fat");
    ensureNutritionFlow(f.book,'meals');
    const store=await Store.open();
    try{
      const current=await store.load();if(!current)throw Error('Missing disposable startup.');
      await store.save(f.book,current.version,'Disposable intentional subtraction fixture');
    }finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',f.sheet.id);
  });
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const confirmation=page.getByRole('dialog',{name:'Use Meals nutrition?',exact:true});
  await expect(confirmation).toBeVisible();await activate(confirmation.getByRole('button',{name:'Confirm',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill('Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit\nRemoved solid fat,-260,0,-28.9,0,0,0,34,,');
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  await activate(panel.getByRole('combobox',{name:'Meal destination',exact:true}));
  await activate(page.getByRole('option',{name:'Pressure cooked pork loin 1',exact:true}));
  await activate(panel.getByRole('combobox',{name:'Position within meal',exact:true}));
  await activate(page.getByRole('option',{name:'After Removed solid fat',exact:true}));
  const add=panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();
  await page.screenshot({path:info.outputPath('meals-intentional-subtraction-product.png'),fullPage:false});
  await activate(add);await expect(add).toHaveText('Added to table');
  const current=await saved(page),receipt=current.state.book.foodCapture!.nutritionImports!.at(-1)!;
  expect(receipt.entries).toHaveLength(1);
  expect(receipt.entries[0].values).toMatchObject({food:'Removed solid fat',calories:'-260',protein:'0',fat:'-28.9',weight:'34',amount:'',unit:''});
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Import table',exact:true}));
  await expect(add).toHaveText('Added to table');
  await info.attach('actual-signed-meals-receipt',{body:JSON.stringify(receipt),contentType:'application/json'});
  preserved();
});

for(const tracked of [true,false])test(`Meals ${tracked?'tracked freeform':'standalone import'} preserves independent inputs and the chosen meal position through Add and reopen`,async({page},info)=>{
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  const fixture=await page.evaluate(async()=>{
    const modules=['/src/storage.ts','/tests/fixtures/meals-formula-update.ts','/src/food-capture.ts','/src/nutrition-freeform-inputs.ts'];
    const [{Store},{mealFormulaFixture},{ensureNutritionFlow},{newNutritionFreeformInputs}]=await Promise.all([
      import(/* @vite-ignore */modules[0]) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */modules[1]) as Promise<typeof import('../fixtures/meals-formula-update')>,
      import(/* @vite-ignore */modules[2]) as Promise<typeof import('../../src/food-capture')>,
      import(/* @vite-ignore */modules[3]) as Promise<typeof import('../../src/nutrition-freeform-inputs')>,
    ]);
    const f=mealFormulaFixture();
    for(const flow of ['master','ingredients'] as const){
      const state=ensureNutritionFlow(f.book,flow);state.freeform=newNutritionFreeformInputs();
      state.freeform.ingredients.lines=[{id:`${flow}-retained`,text:`Retained ${flow} input`}];
    }
    const store=await Store.open();
    try{const current=await store.load();if(!current)throw Error('Missing disposable startup');await store.save(f.book,current.version,'Disposable Meals nutrition fixture');}
    finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',f.sheet.id);
    return{table:f.meals.id,recipe:f.meals.rows[0],ingredients:f.ingredients.id,originalRows:[...f.meals.rows]};
  });
  await page.reload();const before=await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const confirmation=page.getByRole('dialog',{name:'Use Meals nutrition?',exact:true});
  await expect(confirmation).toBeVisible();await activate(confirmation.getByRole('button',{name:'Confirm',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-items]')).toBeVisible();
  await expect(panel.locator('[data-freeform-all]')).toHaveCount(0);
  await expect(panel.locator('[data-freeform-lines="dishes"]')).toHaveCount(0);
  await expect(panel.locator('[data-freeform]')).toHaveAttribute('open','');
  await expect(panel.getByRole('button',{name:'Review dish names',exact:true})).toHaveCount(0);
  await expect(panel.getByRole('checkbox',{name:'Include freeform Ingredients',exact:true})).toHaveCount(0);
  await expect(panel.getByRole('textbox',{name:'Grams reference',exact:true})).toHaveCount(0);
  await expect(panel.getByRole('radio')).toHaveCount(0);
  await panel.getByRole('textbox',{name:'Freeform Ingredients',exact:true}).fill('Invented browser oats\nInvented browser sauce');
  if(tracked){
    await activate(panel.getByRole('button',{name:'Generate prompt',exact:true}));
    await expect(panel.getByRole('textbox',{name:'Generated nutrition prompt',exact:true})).toHaveValue(/Invented browser oats/);
  }
  const prepared=await saved(page),batch=prepared.state.book.foodCapture!.mealNutrition!.builder!;
  const rows=tracked?batch.items.map(item=>`${item.id},${item.name},120,4,3,18,2,20,100,,`):['Invented browser oats,120,4,3,18,2,20,100,,','Invented browser sauce,120,4,3,18,2,20,100,,'];
  const raw=(tracked?`Batch ID: ${batch.id}\nItem ID,`:'')+'Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit\n'+rows.join('\n');
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(raw);
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  const add=panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeDisabled();
  const choose=async(name:string,option:string|RegExp)=>{
    await activate(panel.getByRole('combobox',{name,exact:true}));
    await activate(page.getByRole('option',{name:option,exact:typeof option==='string'}));
  };
  await choose('Meal destination',/Invented base/);
  await expect(add).toBeDisabled();
  await expect(add).toHaveAttribute('title',/The selected meal ends with an ungrouped nested recipe\. Its ownership must be resolved before appending at the summary group end\./);
  await choose('Position within meal','At start');
  await expect(add).toBeEnabled();
  await expect(panel.locator('[data-convert-table-content] [data-ingredients]')).toBeHidden();
  await expect(panel.locator('[data-convert-table-content] [data-master]')).toBeVisible();
  await expect(panel.locator('[data-convert-table-content] [data-ingredient]')).toHaveCount(0);
  await expect(add).toBeEnabled();
  await page.screenshot({path:info.outputPath(`meals-${tracked?'tracked':'standalone'}-review-product.png`),fullPage:false});
  await activate(add);await expect(add).toHaveText('Added to table');
  const current=await saved(page),book=current.state.book;
  const entries=tracked?book.foodCapture!.nutritionReceipts!.at(-1)!.entries:book.foodCapture!.nutritionImports!.at(-1)!.entries;
  expect(entries).toHaveLength(2);
  expect(book.tables.find(table=>table.id===fixture.table)!.rows.slice(0,4)).toEqual([fixture.recipe,...entries.map(entry=>entry.target.row),fixture.originalRows[1]]);
  expect(book.foodCapture!.freeform).toEqual(before.state.book.foodCapture!.freeform);
  expect(book.foodCapture!.ingredientNutrition).toEqual(before.state.book.foodCapture!.ingredientNutrition);
  expect(book.sheets.find(sheet=>sheet.id===fixture.ingredients)).toEqual(before.state.book.sheets.find(sheet=>sheet.id===fixture.ingredients));
  await info.attach('actual-meals-apply',{body:JSON.stringify({tracked,entries,namespace:book.foodCapture!.mealNutrition}),contentType:'application/json'});
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  await expect(page.getByRole('dialog',{name:'Use Meals nutrition?',exact:true})).toHaveCount(0);
  await expect(panel.getByRole('textbox',{name:'Freeform Ingredients',exact:true})).toHaveValue('Invented browser oats\nInvented browser sauce');
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await expect(add).toHaveText('Added to table');
  expect((await saved(page)).state.book.tables.find(table=>table.id===fixture.table)!.rows).toEqual(book.tables.find(table=>table.id===fixture.table)!.rows);
  preserved();
});

for(const kind of ['ingredient','dish'] as const)test(`Freeform ${kind} keeps its configured destination after review`,async({page},info)=>{
  const fixture=await seed(page,kind),initial=await saved(page);
  const add=fixture.panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await info.attach('review-preflight',{body:JSON.stringify({
    captured:initial.state.book.foodCapture!.builder!.items.filter(item=>item.selected),
    mappings:initial.state.book.foodCapture!.ingredientMappings,
    converter:initial.state.book.foodCapture!.converter,
  }),contentType:'application/json'});
  await expect(add).toBeEnabled();
  const ingredient=fixture.panel.locator('[data-convert-table-content] [data-ingredients]');
  const master=fixture.panel.locator('[data-convert-table-content] [data-master]');
  const layout={kind,ingredientsVisible:await ingredient.isVisible(),masterVisible:await master.isVisible(),captured:initial.state.book.foodCapture!.builder!.items.filter(item=>item.selected)};
  await info.attach('actual-destination-before-add',{body:JSON.stringify(layout),contentType:'application/json'});
  await page.screenshot({path:info.outputPath(`freeform-${kind}-${before?'before':'after'}-product.png`),fullPage:false});
  const expectedIngredient=kind==='ingredient'&&!before;
  await expect(ingredient).toBeVisible({visible:expectedIngredient});
  await expect(master).toBeVisible({visible:!expectedIngredient});
  if(!before){
    await activate(add);await expect(add).toHaveText('Added to table');
    const current=await saved(page),receipt=current.state.book.foodCapture!.nutritionReceipts!.at(-1)!;
    expect(receipt.entries).toHaveLength(1);
    expect(receipt.entries[0]).toMatchObject({kind:kind==='ingredient'?'pending-ingredient':'pending-dish',target:{table:kind==='ingredient'?fixture.ingredients:fixture.master}});
    const unchanged=kind==='ingredient'?0:1;
    expect(current.state.book.sheets[unchanged]).toEqual(initial.state.book.sheets[unchanged]);
    await info.attach('actual-created-destination',{body:JSON.stringify(receipt),contentType:'application/json'});
  }
  fixture.preserved();
});

test('Normal Master import and explicit Ingredients override survive reprocessing',async({page},info)=>{
  const fixture=await seed(page,'plain'),initial=await saved(page);
  const choose=async(name:string)=>{
    await activate(fixture.panel.getByRole('combobox',{name:'New table destination',exact:true}));
    await activate(page.getByRole('option',{name,exact:true}));
  };
  await choose('Master - Synthetic Master');
  await fixture.panel.getByLabel('Master date',{exact:true}).fill('2026-05-28');
  await expect(fixture.panel.locator('[data-convert-table-content] [data-master]')).toBeVisible();
  await choose('Ingredients');
  await expect(fixture.panel.locator('[data-convert-table-content] [data-ingredients]')).toBeVisible();
  await activate(fixture.panel.locator('[data-convert-source-panel]>summary'));
  await activate(fixture.panel.getByRole('button',{name:'Process table',exact:true}));
  const current=await saved(page);
  expect(current.state.book.foodCapture!.converter!.standalone!.target).toMatchObject({kind:'ingredients',table:fixture.ingredients});
  expect(current.state.book.sheets).toEqual(initial.state.book.sheets);
  expect(current.state.book.tables).toEqual(initial.state.book.tables);
  await page.screenshot({path:info.outputPath('explicit-ingredients-override-product.png'),fullPage:false});
  fixture.preserved();
});

test('Photo freeform checkbox retains captured IDs, dates and both destinations through Add and reload',async({page},info)=>{
  const baseline=process.env.FNT_PHOTO_BEFORE==='1';
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  const targets=await page.evaluate(async()=>{
    const storage='/src/storage.ts',fixture='/tests/converter-polish-fixture.ts',capture='/src/food-capture.ts';
    const [{Store},{syntheticConverterBook},{ensureIngredientFields}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */fixture) as Promise<typeof import('../converter-polish-fixture')>,
      import(/* @vite-ignore */capture) as Promise<typeof import('../../src/food-capture')>,
    ]);
    const book=syntheticConverterBook();ensureIngredientFields(book);
    const store=await Store.open();
    try{const state=await store.load();if(!state)throw Error('Missing disposable startup');await store.save(book,state.version,'Photo freeform synthetic fixture');}
    finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);
    return{master:book.tables[0].id,ingredients:book.tables[1].id};
  });
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await activate(panel.locator('[data-freeform]>summary'));
  await panel.getByRole('textbox',{name:'Freeform Ingredients',exact:true}).fill('Photo freeform sauce');
  await panel.getByRole('textbox',{name:'Freeform dated dishes',exact:true}).fill('May 28:\nPhoto freeform soup');
  await activate(panel.getByRole('combobox',{name:'Nutrition template',exact:true}));
  await activate(page.getByRole('option',{name:'Photo',exact:true}));
  await saved(page);
  const off=await saved(page);
  await activate(panel.getByRole('button',{name:'Generate prompt',exact:true}));
  const plain=await saved(page);
  if(baseline){
    expect(plain.state.book.foodCapture!.builder!.prompt).toContain('untracked Photo-mode requests');
  }else{
    expect(plain.state.book.foodCapture!.builder!.prompt).not.toContain('Photo freeform sauce');
    expect(plain.state.book.foodCapture!.builder!.prompt).not.toContain('Photo freeform soup');
  }
  expect(plain.state.book.sheets).toEqual(off.state.book.sheets);
  if(baseline){
    await expect(panel.getByRole('checkbox',{name:'Include freeform text',exact:true})).toHaveCount(0);
    await page.screenshot({path:info.outputPath('photo-freeform-before-product.png'),fullPage:false});
    preserved();return;
  }
  await activate(panel.getByRole('checkbox',{name:'Include freeform text',exact:true}));
  await activate(page.getByRole('button',{name:'Confirm',exact:true}));
  const include=panel.getByRole('checkbox',{name:'Include freeform text',exact:true});
  await include.focus();await include.press('Space');await expect(include).not.toBeChecked();
  await expect(panel.getByRole('textbox',{name:'Freeform Ingredients',exact:true})).toHaveValue('Photo freeform sauce');
  await expect(panel.getByRole('textbox',{name:'Freeform dated dishes',exact:true})).toHaveValue('May 28:\nPhoto freeform soup');
  await include.press('Space');await expect(include).toBeChecked();
  await activate(panel.getByRole('button',{name:'Generate prompt',exact:true}));
  const generated=await saved(page),batch=generated.state.book.foodCapture!.builder!;
  const items=batch.items.filter(item=>item.selected&&(item.kind==='pending-dish'||item.kind==='pending-ingredient'));
  expect(items).toHaveLength(2);expect(batch.photoFreeform).toBe(true);
  for(const item of items)expect(batch.prompt).toContain(item.id);
  expect(batch.prompt).toContain('Photo freeform sauce');expect(batch.prompt).toContain('Photo freeform soup');
  await page.screenshot({path:info.outputPath('photo-freeform-after-product.png'),fullPage:false});
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await activate(panel.getByRole('button',{name:'Copy prompt',exact:true}));
  expect((await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n')).toBe(batch.prompt.replace(/\r\n/g,'\n'));
  await activate(panel.getByRole('button',{name:'Close nutrition',exact:true}));
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  await expect(panel.getByRole('checkbox',{name:'Include freeform text',exact:true})).toBeChecked();
  await expect(panel.getByRole('textbox',{name:'Generated nutrition prompt',exact:true})).toHaveValue(batch.prompt.replace(/\r\n/g,'\n'));
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  const raw=`Batch ID: ${batch.id}\nItem ID,Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit\n`+
    items.map(item=>`${item.id},${item.name},100,4,2,18,0,45,${item.kind==='pending-ingredient'?'100,,':'120,1,bowl'}`).join('\n');
  await panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(raw);
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  const content=panel.locator('[data-convert-table-content]');
  await expect(content.locator('[data-ingredients]')).toBeVisible();
  await expect(content.locator('[data-master]')).toBeVisible();
  await activate(content.locator('[data-master] [data-ingredient]'));
  await expect(content.locator('[data-master] [data-ingredient]')).toBeChecked();
  const add=panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();
  const beforeAdd=await saved(page);
  await page.screenshot({path:info.outputPath('photo-freeform-destination-review-product.png'),fullPage:false});
  await activate(add);await expect(add).toHaveText('Added to table');
  const applied=await saved(page),receipt=applied.state.book.foodCapture!.nutritionReceipts!.at(-1)!;
  expect(receipt.entries).toHaveLength(2);
  expect(receipt.ingredientAdditions).toHaveLength(1);
  const ingredient=receipt.entries.find(entry=>entry.kind==='pending-ingredient')!,dish=receipt.entries.find(entry=>entry.kind==='pending-dish')!;
  expect(ingredient.target.table).toBe(targets.ingredients);expect(dish.target.table).toBe(targets.master);
  expect(items.find(item=>item.kind==='pending-dish')).toMatchObject({date:expect.any(Number),target:{table:targets.master}});
  const received=structuredClone(applied.state.book);
  await page.reload();const reopened=await saved(page);
  expect({...reopened.state.book,tableActivity:received.tableActivity}).toEqual(received);
  expect(reopened.state.book.tableActivity![targets.master].visits).toBe(received.tableActivity![targets.master].visits!+1);
  await activate(page.getByRole('button',{name:'Undo',exact:true}));
  await expect.poll(async()=>(await saved(page)).state.book.foodCapture?.nutritionReceipts?.length??0).toBe(beforeAdd.state.book.foodCapture?.nutritionReceipts?.length??0);
  const undone=await saved(page);
  expect(undone.state.book.sheets).toEqual(beforeAdd.state.book.sheets);
  expect(undone.state.book.foodCapture?.nutritionReceipts??[]).toEqual(beforeAdd.state.book.foodCapture?.nutritionReceipts??[]);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  const response=panel.getByRole('textbox',{name:'Nutrition response',exact:true});
  if(!await response.isVisible())await activate(panel.locator('[data-convert-source-panel]>summary'));
  await response.fill(raw.split('\n').slice(0,3).join('\n'));
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  await activate(panel.locator('[data-missing-selected]'));
  await activate(panel.locator('[data-convert="generate-missing"]'));
  await activate(page.getByRole('button',{name:'Confirm',exact:true}));
  const followup=(await saved(page)).state.book.foodCapture!.builder!;
  expect(followup).toMatchObject({promptMode:'photo',photoFreeform:true,followupOf:batch.id});
  expect(followup.items).toEqual([items.find(item=>item.kind==='pending-dish')!]);
  expect(followup.prompt).not.toContain(ingredient.key);
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  if(!await response.isVisible())await activate(panel.locator('[data-convert-source-panel]>summary'));
  await response.fill(`Batch ID: ${followup.id}\n${raw.split('\n')[1]}\n${raw.split('\n')[3]}`);
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  await expect(add).toBeEnabled();await activate(add);await expect(add).toHaveText('Added to table');
  const followed=(await saved(page)).state.book.foodCapture!.nutritionReceipts!.at(-1)!;
  expect(followed.entries).toHaveLength(1);
  expect(followed.entries[0]).toMatchObject({kind:'pending-dish',target:{table:targets.master}});
  await info.attach('photo-freeform-native-result',{body:JSON.stringify({batch,receipt,targets}),contentType:'application/json'});
  preserved();
});

test('Photo Type response can choose Master without writing a Type field or losing Ingredients choice',async({page},info)=>{
  const fixture=await seed(page,'plain'),baseline=process.env.FNT_PHOTO_BEFORE==='1';
  await activate(fixture.panel.locator('[data-convert-source-panel]>summary'));
  const raw='Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit,Type\n"Photo snack",100,4,2,18,0,45,30,1,"each","Homemade"';
  await fixture.panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(raw);
  await activate(fixture.panel.getByRole('button',{name:'Process table',exact:true}));
  const choose=async(name:string)=>{
    await activate(fixture.panel.getByRole('combobox',{name:'New table destination',exact:true}));
    await activate(page.getByRole('option',{name,exact:true}));
  };
  await choose('Ingredients');
  await expect(fixture.panel.locator('[data-convert-table-content] [data-ingredients]')).toBeVisible();
  await choose('Master - Synthetic Master');
  await fixture.panel.getByLabel('Master date',{exact:true}).fill('2026-05-28');
  const add=fixture.panel.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  if(baseline){
    await expect(fixture.panel.locator('[data-convert-error]')).toContainText('Ingredient Types cannot be written into Master');
    await expect(add).toBeDisabled();
    await page.screenshot({path:info.outputPath('photo-type-master-before-product.png'),fullPage:false});
  }else{
    await expect(add).toBeEnabled();
    await expect(fixture.panel.locator('[data-master-type-notice]')).toBeVisible();
    const before=await saved(page);
    await page.screenshot({path:info.outputPath('photo-type-master-after-product.png'),fullPage:false});
    await activate(add);await expect(add).toHaveText('Added to table');
    const result=await saved(page),receipt=result.state.book.foodCapture!.nutritionImports!.at(-1)!;
    expect(receipt.review.target.kind).toBe('master');expect(receipt.review.rows[0].type).toBe('Homemade');
    expect(receipt.entries[0].type).toBeUndefined();expect(result.state.book.sheets[1]).toEqual(before.state.book.sheets[1]);
    await page.reload();const reopened=await saved(page);
    expect(reopened.state.book.foodCapture!.nutritionImports!.at(-1)).toEqual(receipt);
  }
  fixture.preserved();
});

test('Text food and nutrition photo options compose independently and survive Copy, mode changes and reload',async({page},info)=>{
    const baseline=process.env.FNT_LABEL_BEFORE==='1',fixture=await seed(page,'plain'),panel=fixture.panel;
    await activate(panel.getByRole('button',{name:'Get nutrition',exact:true}));
    await activate(panel.locator('[data-freeform]>summary'));
    await panel.getByRole('textbox',{name:'Freeform Ingredients',exact:true}).fill('Label reference sauce');
    await panel.getByRole('textbox',{name:'Grams reference',exact:true}).fill('50g');
    await panel.getByRole('textbox',{name:'Freeform dated dishes',exact:true}).fill('May 28:\n3 labelled cookies');
    await activate(panel.getByRole('button',{name:'Generate prompt',exact:true}));
    await saved(page);
    const food=panel.getByRole('checkbox',{name:baseline?'Attach photo':'Attach food photo',exact:true});
    await expect(food).not.toBeChecked();
    if(baseline){
      await expect(panel.getByRole('checkbox',{name:'Attach nutrition photo',exact:true})).toHaveCount(0);
      await food.scrollIntoViewIfNeeded();
      await page.screenshot({path:info.outputPath('text-photo-options-before-product.png'),fullPage:false});
      await fixture.preserved();return;
    }
    const nutrition=panel.getByRole('checkbox',{name:'Attach nutrition photo',exact:true}),initial=await saved(page),batch=initial.state.book.foodCapture!.builder!;
    const assertComposition=async(foodOn:boolean,nutritionOn:boolean)=>{
      const result=await saved(page),current=result.state.book.foodCapture!.builder!;
      expect(current.id).toBe(batch.id);expect(current.items).toEqual(batch.items);
      expect(current.prompt.split('## Attached meal photos').length-1).toBe(foodOn?1:0);
      expect(current.prompt.split('## Attached nutrition-label photos').length-1).toBe(nutritionOn?1:0);
      if(nutritionOn){
        expect(current.prompt).toContain('quantities and measurements I supplied in the selected request or freeform text take priority');
        expect(current.prompt).toContain('if the label is per 2 cookies and I supplied 3 cookies, return 1.5 times');
      }
      expect(result.state.book.sheets).toEqual(initial.state.book.sheets);
      await expect(food).toBeChecked({checked:foodOn});await expect(nutrition).toBeChecked({checked:nutritionOn});
      return current;
    };
    await assertComposition(false,false);
    const styles=await panel.locator('[data-attach-photo], [data-attach-nutrition-photo]').evaluateAll(inputs=>inputs.map(input=>{
      const s=getComputedStyle(input),label=getComputedStyle(input.parentElement!);
      return{width:s.width,height:s.height,margin:s.margin,padding:s.padding,appearance:s.appearance,font:label.font,gap:label.gap,minHeight:label.minHeight,display:label.display};
    }));
    expect(styles[0]).toEqual(styles[1]);
    await activate(food);await assertComposition(true,false);
    await activate(nutrition);await assertComposition(true,true);
    await nutrition.scrollIntoViewIfNeeded();
    await page.screenshot({path:info.outputPath('text-photo-options-both-after-product.png'),fullPage:false});
    await activate(food);await assertComposition(false,true);
    await nutrition.focus();await nutrition.press('Space');await assertComposition(false,false);
    await nutrition.press('Space');await assertComposition(false,true);
    await activate(food);const both=await assertComposition(true,true);
    await page.context().grantPermissions(['clipboard-read','clipboard-write']);
    await activate(panel.getByRole('button',{name:'Copy prompt',exact:true}));
    expect((await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n/g,'\n')).toBe(both.prompt.replace(/\r\n/g,'\n'));
    await activate(panel.getByRole('combobox',{name:'Nutrition template',exact:true}));
    await activate(page.getByRole('option',{name:'Photo',exact:true}));
    await saved(page);
    await expect(food).toBeHidden();await expect(nutrition).toBeHidden();
    await activate(panel.getByRole('button',{name:'Generate prompt',exact:true}));
    const photo=(await saved(page)).state.book.foodCapture!.builder!;
    expect(photo.prompt).not.toContain('## Attached nutrition-label photos');
    expect(photo.prompt).not.toContain('## Attached meal photos');
    expect(photo.photoAttachment).toEqual(both.photoAttachment);
    await activate(panel.getByRole('combobox',{name:'Nutrition template',exact:true}));
    await activate(page.getByRole('option',{name:'Text',exact:true}));
    await activate(panel.getByRole('button',{name:'Generate prompt',exact:true}));
    const restored=(await saved(page)).state.book.foodCapture!.builder!;
    expect(restored.photoAttachment).toEqual(both.photoAttachment);
    await activate(panel.getByRole('button',{name:'Close nutrition',exact:true}));
    await page.reload();await saved(page);
    await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
    await expect(food).toBeChecked();await expect(nutrition).toBeChecked();
    const reopened=(await saved(page)).state.book.foodCapture!.builder!;
    expect(reopened).toEqual(restored);
    await expect(panel.getByRole('textbox',{name:'Generated nutrition prompt',exact:true})).toHaveValue(restored.prompt.replace(/\r\n/g,'\n'));
    await info.attach('text-photo-independent-result',{body:JSON.stringify({batch:reopened,styles,targets:{master:fixture.master,ingredients:fixture.ingredients}}),contentType:'application/json'});
    await fixture.preserved();
});
