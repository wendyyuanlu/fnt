import {expect,test,type Locator,type Page} from '@playwright/test';
import type {} from './converter-polish';

async function activate(control:Locator){
  if(test.info().project.use.hasTouch)await control.tap();else await control.click();
}
async function prepare(page:Page){
  await page.goto('/tests/browser/converter-polish.html?touch='+(test.info().project.use.hasTouch?'1':'0'));
  await page.waitForFunction(()=>!!window.converterPolish);
  const original=await page.evaluate(()=>{
    const batch=window.converterPolish.read().book.foodCapture!.builder!,item=batch.items.find(item=>item.kind==='logged')!;
    if(item.kind!=='logged')throw Error('Missing synthetic logged request.');
    return{batch:batch.id,id:item.id,key:item.key,name:item.name};
  });
  await page.evaluate(()=>window.converterPolish.loseRequest());
  const raw=`Batch ID: ${original.batch}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\n${original.id},Synthetic returned food,123,4,5,6,7,89,30,2,each`;
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(raw);
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  await expect(page.getByRole('region',{name:'Recover nutrition response'})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.recoveryDraft?.raw)).toBe(raw);
  return{...original,raw};
}
async function choose(page:Page,value:string){
  const label=await page.locator('[data-recovery-id] option').evaluateAll((options,value)=>{
    const option=options.find(option=>(option as HTMLOptionElement).value===value);
    if(!option)throw Error('Expected the synthetic destination option.');
    return option.textContent!;
  },value);
  const name=await page.locator('[data-recovery-id]').getAttribute('aria-label');
  if(!name)throw Error('Missing recovery destination label.');
  await activate(page.getByRole('combobox',{name,exact:true}));
  await activate(page.getByRole('option',{name:label,exact:true}));
}
test('lost-request mapping survives reopen and failed saving without discarding the original response',async({page})=>{
  const request=await prepare(page);
  await choose(page,'source:'+request.key);
  await expect.poll(()=>page.evaluate(id=>window.converterPolish.read().converter.recoveryDraft?.choices[id]?.destination,request.id)).toBe('source:'+request.key);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(page.getByRole('region',{name:'Recover nutrition response'})).toBeVisible();
  expect(await page.locator('[data-recovery-id]').inputValue()).toBe('source:'+request.key);
  await page.evaluate(()=>window.converterPolish.fail(true));
  await activate(page.getByRole('button',{name:'Confirm destinations and review nutrition',exact:true}));
  await expect(page.locator('[data-convert-error]')).toContainText('Could not save converter review');
  const recovered=await page.evaluate(()=>window.converterPolish.read());
  expect(recovered.converter.raw).toBe(request.raw);
  expect(recovered.converter.rows[0]).toMatchObject({calories:'123',protein:'4',fat:'5',carbs:'6',sugar:'7',sodium:'89',weight:'30',amount:'2',unit:'each'});
  expect(recovered.book.foodCapture!.requestHistory!.find(entry=>entry.id===request.batch)!.batch.recovery!.itemIds[request.id]).toBe(request.id);
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeDisabled();
  await page.evaluate(()=>window.converterPolish.fail(false));
  await activate(page.getByRole('button',{name:'Retry saving review',exact:true}));
  await expect(page.locator('[data-convert-error]')).not.toContainText('Could not save');
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.raw).toBe(request.raw);
});
test('an explicitly dated new-row recovery applies once and preserves returned serving and nutrition',async({page})=>{
  const request=await prepare(page);
  const target=await page.locator('[data-recovery-id] option').evaluateAll(options=>{
    const target=options.find(option=>option.textContent?.startsWith('Create new row: Master'));
    if(!target)throw Error('Expected synthetic Master destination.');
    return(target as HTMLOptionElement).value;
  });
  await choose(page,target);
  await activate(page.getByRole('button',{name:'Confirm destinations and review nutrition',exact:true}));
  await expect(page.locator('[data-convert-error]')).toContainText('Choose the date');
  await page.getByLabel(`Recovery date for Synthetic returned food (${request.id})`,{exact:true}).fill('2026-12-19');
  await activate(page.getByRole('button',{name:'Confirm destinations and review nutrition',exact:true}));
  await expect(page.locator('[data-convert-table-content] [data-master]')).toBeFocused();
  const add=page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();await activate(add);
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.receipts).toHaveLength(1);
  expect(applied.receipts[0].entries[0]).toMatchObject({kind:'pending-dish',values:{calories:'123',protein:'4',fat:'5',carbs:'6',sugar:'7',sodium:'89',weight:'30',amount:'2',unit:'each'}});
  await page.locator('[data-convert-source-panel]>summary').click();
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(request.raw);
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  expect((await page.evaluate(()=>window.converterPolish.read())).receipts).toHaveLength(1);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:1,importCalls:0});
  await expect(add).toBeDisabled();
  const second=request.raw.replace(`Batch ID: ${request.batch}`,'Batch ID: recovery-after-applied');
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(second);
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  await choose(page,'source:'+request.key);
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('fnt-converter-polish-synthetic-v1')!).converter.recoveryDraft?.raw)).toBe(second);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.recoveryDraft!.raw).toBe(second);
  expect((await page.evaluate(()=>window.converterPolish.read())).receipts).toHaveLength(1);
});
test('new Ingredient recovery focuses its visible review and applies the returned quantities once',async({page})=>{
  const request=await prepare(page);
  const target=await page.locator('[data-recovery-id] option').evaluateAll(options=>{
    const target=options.find(option=>option.textContent?.startsWith('Create new row: Ingredients'));
    if(!target)throw Error('Expected synthetic Ingredients destination.');
    return(target as HTMLOptionElement).value;
  });
  await choose(page,target);
  await activate(page.getByRole('button',{name:'Confirm destinations and review nutrition',exact:true}));
  await expect(page.locator('[data-convert-table-content] [data-ingredients]')).toBeFocused();
  const add=page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();await activate(add);
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.converter.raw).toBe(request.raw);
  expect(applied.receipts).toHaveLength(1);
  expect(applied.receipts[0].entries[0]).toMatchObject({kind:'pending-ingredient',values:{calories:'123',protein:'4',fat:'5',carbs:'6',sugar:'7',sodium:'89',weight:'30',amount:'2',unit:'each'}});
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect((await page.evaluate(()=>window.converterPolish.read())).receipts).toEqual(applied.receipts);
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeDisabled();
});
test('duplicate-name recovery controls retain connected focus and enforce paging boundaries',async({page})=>{
  const request=await prepare(page);
  const response=request.raw+'\nopaque-second,Synthetic returned food,123,4,5,6,7,89,30,2,each\nopaque-third,Synthetic returned food,123,4,5,6,7,89,30,2,each';
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(response);
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  const first=page.getByRole('combobox',{name:`Recovery destination for Synthetic returned food (${request.id})`,exact:true}),handle=await first.elementHandle();
  await expect(page.getByRole('button',{name:'Previous',exact:true})).toBeDisabled();
  const target=await page.locator('[data-recovery-id] option').evaluateAll(options=>(options.find(option=>option.textContent?.startsWith('Create new row: Master')) as HTMLOptionElement).value);
  await choose(page,target);
  expect(await handle!.evaluate(node=>node.isConnected)).toBe(true);
  await expect(first).toBeFocused();
  const date=page.getByLabel(`Recovery date for Synthetic returned food (${request.id})`,{exact:true});
  await expect(date).toBeVisible();
  if(!test.info().project.use.hasTouch){
    await page.keyboard.press('Tab');
    await expect(date).toBeFocused();
  }
  await activate(page.getByRole('button',{name:'Next',exact:true}));
  const middle=page.getByRole('combobox',{name:'Recovery destination for Synthetic returned food (opaque-second)',exact:true});
  await expect(middle).toBeVisible();
  await expect(page.getByRole('button',{name:'Next',exact:true})).toBeFocused();
  await expect(page.getByRole('button',{name:'Previous',exact:true})).toBeEnabled();
  await expect(page.getByRole('button',{name:'Next',exact:true})).toBeEnabled();
  await activate(page.getByRole('button',{name:'Next',exact:true}));
  const last=page.getByRole('combobox',{name:'Recovery destination for Synthetic returned food (opaque-third)',exact:true});
  await expect(last).toBeVisible();await expect(last).toBeFocused();
  await expect(page.getByRole('button',{name:'Next',exact:true})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Previous',exact:true})).toBeEnabled();
  await activate(page.getByRole('button',{name:'Previous',exact:true}));
  await expect(middle).toBeVisible();
  await expect(page.getByRole('button',{name:'Previous',exact:true})).toBeFocused();
  await activate(page.getByRole('button',{name:'Previous',exact:true}));
  await expect(first).toBeFocused();
  await expect(page.getByRole('button',{name:'Previous',exact:true})).toBeDisabled();
});
