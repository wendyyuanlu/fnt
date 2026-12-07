import {expect,test} from '@playwright/test';

for(const flow of ['master','ingredients'] as const){
  test(`Get nutrition ${flow} Select omits Type without clearing saved choices`,async({page})=>{
    await page.goto('/tests/browser/converter-polish.html');
    const result=await page.evaluate(async flow=>{
      const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
      const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
      const {Engine}=await load('formula') as typeof import('../../src/formula');
      const {ensureNutritionFlow,newNutritionBatch,nutritionIngredientTypeTarget,refreshNutritionPrompt}=await load('food-capture') as typeof import('../../src/food-capture');
      const {ingredientTypeDropdown,selectIngredientType}=await load('ingredient-type') as typeof import('../../src/ingredient-type');
      const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
      const fixturePath='/tests/converter-polish-fixture.ts';
      const {syntheticConverterBook}=await import(/* @vite-ignore */fixturePath) as typeof import('../converter-polish-fixture');
      const book=syntheticConverterBook(),batch=newNutritionBatch(book,flow==='master'?[45000]:[],'Select control regression',undefined,flow);
      ensureNutritionFlow(book,flow).builder=batch;
      const item=batch.items.find(item=>item.kind==='ingredient');
      if(!item||item.kind!=='ingredient')throw Error('Missing captured Ingredient.');
      const target=nutritionIngredientTypeTarget(book,item),context=ingredientTypeDropdown(book,target,item.reference!.row),group=context.groups[0];
      item.typeSelection=selectIngredientType(book,target,item.reference!.row,group.id,group.choices[0]);
      batch.generated=true;batch.workflow='builder';batch.selectOpen=true;
      refreshNutritionPrompt(batch);
      const saved=JSON.stringify(item.typeSelection),prompt=batch.prompt,sheets=JSON.stringify(book.sheets),tables=JSON.stringify(book.tables);
      let state=newConverterState(batch.id),version=1;
      const errors:string[]=[],unsupported=()=>{throw Error('Unexpected Select regression action.');};
      const host:Parameters<typeof mountNutritionPanel>[0]={
        flow,book:()=>book,engine:()=>new Engine(book),sourceVersion:()=>version,
        converter:{flow,book:()=>book,state:()=>state,stage:next=>{state=structuredClone(next);},change:async next=>{state=structuredClone(next);},apply:async()=>{unsupported();},error:error=>errors.push(String(error))},
        write:(_label,_paths,change)=>{change();version++;return true;},
        days:()=>false,checkNew:unsupported,generate:async()=>{unsupported();},flush:async()=>{},reset:unsupported,back:unsupported,close:unsupported,
        exportNames:unsupported,importNames:async()=>{unsupported();},versions:unsupported,saveNames:async()=>{unsupported();},error:error=>errors.push(String(error)),
      };
      let panel=mountNutritionPanel(host);
      const mount=()=>{document.body.append(panel.element);panel.refresh();};
      const read=()=>({
        typeControls:panel.element.querySelectorAll('[data-items] [data-nutrition-type],[data-items] [data-clear-type]').length,
        ingredientCards:panel.element.querySelectorAll('[data-items] [data-nutrition-kind="ingredient"]').length,
        saved:JSON.stringify(item.typeSelection),
      });
      const click=(selector:string)=>{
        const control=panel.element.querySelector<HTMLElement>(selector);
        if(!control)throw Error('Missing Select regression control: '+selector);
        control.click();panel.refresh();
      };
      mount();
      try{
        const initial=read();
        const selected=`[data-nutrition-item="${item.id}"] [data-field="selected"]`;
        click(selected);click(selected);
        const toggled=read();
        click('[data-workflow="converter"]');click('[data-workflow="builder"]');
        const returned=read();
        click('[data-action="review"]');click('[data-action="review"]');
        const reviewed=read();
        panel.dispose();panel.element.remove();panel=mountNutritionPanel(host);mount();
        return{saved,prompt,initial,toggled,returned,reviewed,reopened:read(),finalPrompt:batch.prompt,
          sheetsUnchanged:JSON.stringify(book.sheets)===sheets,tablesUnchanged:JSON.stringify(book.tables)===tables,errors};
      }finally{panel.dispose();panel.element.remove();}
    },flow);
    for(const state of [result.initial,result.toggled,result.returned,result.reviewed,result.reopened]){
      expect(state.typeControls).toBe(0);
      expect(state.ingredientCards).toBeGreaterThan(0);
      expect(state.saved).toBe(result.saved);
    }
    expect(result.finalPrompt).toBe(result.prompt);
    expect(result.sheetsUnchanged).toBe(true);expect(result.tablesUnchanged).toBe(true);
    expect(result.errors).toEqual([]);
  });
}

test('saved Type validation caches source failures but retries transient engine and host writes',async({page})=>{
  await page.goto('/tests/browser/converter-polish.html');
  const result=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
    const {Engine}=await load('formula') as typeof import('../../src/formula');
    const {generateNutritionPrompt,nutritionIngredientTypeTarget}=await load('food-capture') as typeof import('../../src/food-capture');
    const {ingredientTypeDropdown,selectIngredientType}=await load('ingredient-type') as typeof import('../../src/ingredient-type');
    const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const fixturePath='/tests/converter-polish-fixture.ts';
    const {syntheticConverterBook}=await import(/* @vite-ignore */fixturePath) as typeof import('../converter-polish-fixture');
    const book=syntheticConverterBook(),batch=book.foodCapture!.builder!,item=batch.items.find(item=>item.kind==='ingredient');
    if(!item||item.kind!=='ingredient')throw Error('Expected a captured Ingredient cache fixture.');
    for(const candidate of batch.items)candidate.selected=candidate===item;
    const target=nutritionIngredientTypeTarget(book,item),context=ingredientTypeDropdown(book,target,item.reference!.row),group=context.groups[0];
    item.typeSelection=selectIngredientType(book,target,item.reference!.row,group.id,group.choices[0]);
    batch.generated=true;batch.workflow='converter';batch.selectOpen=true;batch.promptOpen=false;
    batch.prompt=generateNutritionPrompt(batch);
    const definition=item.typeSelection.definition;
    item.typeSelection.definition+=':stale';
    let version=1,engineCalls=0,writeCalls=0,failEngine=false,failWrite=false;
    const errors:string[]=[];
    let state=newConverterState(batch.id);
    const unsupported=()=>{throw Error('Unexpected cache-fixture action.');};
    const panel=mountNutritionPanel({
      book:()=>book,sourceVersion:()=>version,
      engine:()=>{engineCalls++;if(failEngine)throw Error('Transient synthetic engine unavailable.');return new Engine(book);},
      converter:{book:()=>book,state:()=>state,stage:next=>{state=structuredClone(next);},change:async next=>{state=structuredClone(next);},apply:async()=>{unsupported();},error:error=>errors.push(String(error))},
      write:(label,_paths,change)=>{
        if(label!=='Revalidate saved nutrition prompt')throw Error('Unexpected cache-fixture write: '+label);
        writeCalls++;if(failWrite)return false;change();version++;return true;
      },
      days:()=>false,checkNew:unsupported,generate:unsupported,flush:async()=>{unsupported();},reset:unsupported,back:unsupported,close:unsupported,
      exportNames:unsupported,importNames:async()=>{unsupported();},versions:unsupported,saveNames:async()=>{unsupported();},error:error=>errors.push(String(error)),
    });
    document.body.append(panel.element);
    try{
      panel.refresh();
      const failedOnce=engineCalls;
      for(let index=0;index<100;index++)panel.refresh();
      const repeated={first:failedOnce,after:engineCalls,writes:writeCalls};
      item.typeSelection.definition=definition;
      batch.prompt='Stale persisted prompt';version++;failWrite=true;
      panel.refresh();
      const failedWrite={engine:engineCalls,writes:writeCalls,prompt:batch.prompt};
      panel.refresh();
      const retriedWrite={engine:engineCalls,writes:writeCalls,prompt:batch.prompt};
      failWrite=false;panel.refresh();
      const recovered={engine:engineCalls,writes:writeCalls,prompt:batch.prompt};
      panel.refresh();
      const cachedSuccess=engineCalls;
      version++;batch.prompt='Another stale prompt';failEngine=true;panel.refresh();
      const failedEngine=engineCalls;
      failEngine=false;panel.refresh();
      const engineRecovered=engineCalls;
      failEngine=true;panel.element.querySelector<HTMLButtonElement>('[data-action="copy"]')!.click();
      const forcedEngine=engineCalls;
      failEngine=false;panel.refresh();
      const forcedEngineRecovered=engineCalls;
      batch.prompt='Stale prompt for forced write retry';failWrite=true;
      const beforeForcedWrite=writeCalls;
      panel.element.querySelector<HTMLButtonElement>('[data-action="copy"]')!.click();
      const forcedWrite=writeCalls;
      failWrite=false;panel.refresh();
      return{repeated,failedWrite,retriedWrite,recovered,cachedSuccess,failedEngine,engineRecovered,forcedEngine,forcedEngineRecovered,beforeForcedWrite,forcedWrite,forcedWriteRecovered:writeCalls,finalPrompt:batch.prompt,errors};
    }finally{panel.dispose();panel.element.remove();}
  });
  expect(result.repeated).toEqual({first:1,after:1,writes:0});
  expect(result.failedWrite).toMatchObject({engine:2,writes:1,prompt:'Stale persisted prompt'});
  expect(result.retriedWrite).toMatchObject({engine:3,writes:2,prompt:'Stale persisted prompt'});
  expect(result.recovered.engine).toBe(4);expect(result.recovered.writes).toBe(3);
  expect(result.recovered.prompt).not.toBe('Stale persisted prompt');
  expect(result.cachedSuccess).toBe(4);
  expect(result.failedEngine).toBe(5);expect(result.engineRecovered).toBe(6);
  expect(result.forcedEngine).toBe(result.engineRecovered+2);
  expect(result.forcedEngineRecovered).toBe(result.forcedEngine+1);
  expect(result.forcedWrite).toBe(result.beforeForcedWrite+2);
  expect(result.forcedWriteRecovered).toBe(result.forcedWrite+1);
  expect(result.finalPrompt).not.toBe('Stale prompt for forced write retry');
  expect(result.errors).toEqual([
    'Error: Transient synthetic engine unavailable.',
    'Error: The saved prompt could not be revalidated. Finish saving and reopen Get nutrition before copying.',
  ]);
});
