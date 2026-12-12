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
async function seed(page:Page,kind:'ingredient'|'dish'|'plain'){
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  const fixture=await page.evaluate(async kind=>{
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
    ensureIngredientFields(book);
    data.builder=newNutritionBatch(book,[],template);
    for(const item of data.builder.items)item.selected=false;
    let raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\nSynthetic plain food,100,4,2,18,0,45,100,,';
    if(kind!=='plain'){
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
    return{raw,master:book.tables[0].id,ingredients:book.tables[1].id};
  },kind);
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}));
  const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await activate(panel.getByRole('button',{name:'Import table',exact:true}));
  await panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(fixture.raw);
  await activate(panel.getByRole('button',{name:'Process table',exact:true}));
  return{...fixture,panel,preserved};
}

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
