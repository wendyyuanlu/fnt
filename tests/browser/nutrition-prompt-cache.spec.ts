import {expect,test} from '@playwright/test';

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
