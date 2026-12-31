import {expect,test,type Locator} from '@playwright/test';
import type {} from './converter-polish';
test.use({timezoneId:'America/Los_Angeles'});

const raw='Batch ID: missing-synthetic-request\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\nopaque-first,Synthetic returned food,123,4,5,6,7,89,30,2,each\nopaque-second,Synthetic second food,23,1.2,1.8,0.5,0.1,52,9,0.5,each';
async function activate(control:Locator){
  if(test.info().project.use.hasTouch)await control.tap();else await control.click();
}
for(const kind of ['ingredients','master'])test(`missing request processes normally into ${kind} with one table destination`,async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-20T07:30:00Z'));
  await page.goto('/tests/browser/converter-polish.html?touch='+(test.info().project.use.hasTouch?'1':'0'));
  await page.waitForFunction(()=>!!window.converterPolish);
  await page.evaluate(()=>window.converterPolish.loseRequest());
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(raw);
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  await expect(page.locator('[data-convert-error]')).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Recover nutrition response'})).toBeHidden();
  await expect(page.getByRole('combobox',{name:'New table destination',exact:true})).toBeVisible();
  await expect(page.locator('[data-convert-error]')).toHaveCount(0);
  expect(await page.locator('[data-import-target]').evaluate(select=>(select as HTMLSelectElement).selectedOptions[0].textContent)).toMatch(/^Master/);
  const option=await page.locator('[data-import-target] option').evaluateAll((options,kind)=>{
    const found=options.find(option=>option.textContent?.startsWith(kind==='master'?'Master':'Ingredients'));
    if(!found)throw Error('Missing synthetic table destination.');
    return found.textContent!;
  },kind);
  await activate(page.getByRole('combobox',{name:'New table destination',exact:true}));
  await activate(page.getByRole('option',{name:option,exact:true}));
  expect(await page.locator('[data-import-target]').evaluate(select=>select.closest('label')!.className)).toBe('meal-log-field');
  expect(await page.locator('[data-import-target]').evaluate(select=>{
    const label=select.closest('label')!,span=label.querySelector('span')!;
    const control=label.querySelector('[role="combobox"]')!;
    return span.getBoundingClientRect().bottom<=control.getBoundingClientRect().top;
  })).toBe(true);
  if(kind==='master'){
    await expect(page.getByLabel('Master date',{exact:true})).toHaveValue('2026-12-19');
    await page.getByLabel('Master date',{exact:true}).fill('');
    await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeDisabled();
    await page.getByLabel('Master date',{exact:true}).fill('2026-12-18');
  }
  const rows=page.locator(`[data-convert-table-content] [data-${kind}] tbody tr`);
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1).locator('[data-field="amount"]')).toHaveText('0.5');
  await rows.first().locator('[data-field="name"]').fill('Edited ordinary food');
  await page.getByRole('button',{name:'Expand table',exact:true}).focus();
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeEnabled();
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  if(kind==='master')await expect(page.getByLabel('Master date',{exact:true})).toHaveValue('2026-12-18');
  await expect(rows.first().locator('[data-field="name"]')).toHaveText('Edited ordinary food');
  const before=await page.evaluate(()=>window.converterPolish.read());
  expect(before.converter.mode).toBe('untracked');
  expect(before.converter.standalone!.raw).toBe(raw);
  expect(before.converter.standalone!.rows.map(row=>row.id)).toEqual(['','']);
  expect(before.converter.recoveryDraft).toBeUndefined();
  expect(before.receipts).toHaveLength(0);
  await activate(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true}));
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone!.status)).toBe('applied');
  const after=await page.evaluate(()=>window.converterPolish.read());
  expect(after.imports).toHaveLength(1);
  expect(after.imports[0].entries).toHaveLength(2);
  expect(after.imports[0].entries[0].values).toMatchObject({food:'Edited ordinary food',calories:'123',weight:'30',amount:'2',unit:'each'});
  expect(after.imports[0].entries[1].values).toMatchObject({calories:'23',weight:'9',amount:'0.5',unit:'each'});
  expect(after.receipts).toHaveLength(0);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:1});
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeDisabled();
});
test('old recovery draft reopens as an ordinary table without a per-item wizard',async({page})=>{
  await page.goto('/tests/browser/converter-polish.html');
  await page.waitForFunction(()=>!!window.converterPolish);
  await page.evaluate(()=>window.converterPolish.loseRequest());
  await page.evaluate(raw=>{
    const key='fnt-converter-polish-synthetic-v1',saved=JSON.parse(localStorage.getItem(key)!);
    saved.converter.paste={raw,html:''};
    saved.converter.recoveryDraft={raw,html:'',choices:{'opaque-first':{destination:'verified',date:''}}};
    localStorage.setItem(key,JSON.stringify(saved));
  },raw);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(page.getByRole('combobox',{name:'New table destination',exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'Recover nutrition response'})).toBeHidden();
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.standalone!.raw).toBe(raw);
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.recoveryDraft).toBeUndefined();
});
for(const date of ['', '2026-12-18'])test(`restored ordinary review persists its default target and ${date?'retained':'default'} date together`,async({page})=>{
  await page.clock.setFixedTime(new Date('2026-12-20T07:30:00Z'));
  await page.goto('/tests/browser/converter-polish.html');
  await page.waitForFunction(()=>!!window.converterPolish);
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(raw.replace(/^Batch ID:.*\n/,'').replace('Item ID,','').replace(/^opaque-first,/m,'').replace(/^opaque-second,/m,''));
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeEnabled();
  await page.evaluate(date=>{
    const key='fnt-converter-polish-synthetic-v1',saved=JSON.parse(localStorage.getItem(key)!);
    delete saved.converter.standalone.target;
    saved.converter.standalone.date=date;
    localStorage.setItem(key,JSON.stringify(saved));
  },date);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  const expected=date||'2026-12-19';
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone!.target?.kind)).toBe('master');
  await expect(page.getByLabel('Master date',{exact:true})).toHaveValue(expected);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('fnt-converter-polish-synthetic-v1')!).converter.standalone)).toMatchObject({target:{kind:'master'},date:expected});
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.standalone).toMatchObject({target:{kind:'master'},date:expected,raw:expect.any(String)});
});
test('a surviving saved request still uses tracked write-back',async({page})=>{
  await page.goto('/tests/browser/converter-polish.html');
  await page.waitForFunction(()=>!!window.converterPolish);
  const response=await page.evaluate(()=>{
    const batch=window.converterPolish.read().book.foodCapture!.builder!,item=batch.items.find(item=>item.kind==='logged')!;
    return`Batch ID: ${batch.id}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\n${item.id},Synthetic tracked food,123,4,5,6,7,89,30,2,each`;
  });
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(response);
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  await expect(page.getByRole('combobox',{name:'New table destination',exact:true})).toBeHidden();
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.mode).toBe('tracked');
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.rows[0].id).not.toBe('');
});
test('broken table destinations report through the existing host without recreating the inline error block',async({page})=>{
  await page.goto('/tests/browser/converter-polish.html');
  await page.waitForFunction(()=>!!window.converterPolish);
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(raw.replace(/^Batch ID:.*\n/,'').replace('Item ID,','').replace(/^opaque-first,/m,'').replace(/^opaque-second,/m,''));
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeEnabled();
  await page.evaluate(()=>window.converterPolish.breakDestinations());
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.readErrors().length)).toBeGreaterThan(0);
  await expect(page.locator('[data-convert-error]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeDisabled();
});
