import {expect,test,type Locator,type Page} from '@playwright/test';
import type {} from './converter-polish';
import {capturedItem,withoutConverterReview} from '../nutrition-captured-fixture';

const plain='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Weight (g),Amount,Unit\nSoup (vegetables),100,4,2,18,0,45,120,,\n"Rice, tofu",200,8,3,35,1,80,150,,';
const fixture='/tests/browser/converter-polish.html';
async function activate(page:Page,control:Locator){
  if(test.info().project.use.hasTouch)await control.tap();else await control.click();
}
async function choose(page:Page,label:string,option:string){
  if(label==='Conversion mode'){
    label='Mode';option=option==='New table'?'New entries':option==='Tracked nutrition response'?'Tracked IDs':option;
  }
  const type=/^Row (\d+) Type$/.exec(label);
  if(type){
    const identity=await page.evaluate(index=>window.converterPolish.previewRow(index),Number(type[1])-1);
    await activate(page,page.locator(`[data-${identity.grid}] [data-type-id=${JSON.stringify(identity.key)}]`).filter({visible:true}));
    await activate(page,page.getByRole('option',{name:option,exact:true}));return;
  }
  await activate(page,page.getByRole('combobox',{name:label,exact:true}));
  await activate(page,page.getByRole('option',{name:option,exact:true}));
}
async function process(page:Page,raw:string){
  if(!await page.getByRole('textbox',{name:'Nutrition response',exact:true}).isVisible())await page.locator('[data-convert-source-panel]>summary').click();
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(raw);
  await activate(page,page.getByRole('button',{name:'Process table',exact:true}));
  await expect.poll(()=>page.evaluate(raw=>{
    const saved=window.converterPolish.read(),review=saved.converter.mode==='tracked'?saved.converter:saved.converter.standalone;
    return !saved.converter.paste&&!!review?.parsed&&review.raw===raw&&review.processedRaw===raw;
  },raw)).toBe(true);
  await expect(page.locator('[data-convert-review] [data-response-key]')).not.toHaveCount(0);
}
async function responseEditor(page:Page,index:number,field:string,surface='[data-convert-table-home]'){
  const identity=await page.evaluate(index=>window.converterPolish.previewRow(index),index);
  return page.locator(surface).locator(`[data-${identity.grid}] [data-response-key=${JSON.stringify(identity.key)}][data-field=${JSON.stringify(field)}]`).filter({visible:true});
}
async function durable(page:Page){
  await expect.poll(()=>page.evaluate(()=>{
    const saved=localStorage.getItem('fnt-converter-polish-synthetic-v1');
    return saved!==null&&JSON.stringify(JSON.parse(saved))===JSON.stringify(window.converterPolish.read());
  })).toBe(true);
}
function applyButton(page:Page){
  return page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
}
async function typeCell(page:Page,index:number){
  const identity=await page.evaluate(index=>window.converterPolish.previewRow(index),index);
  return page.locator(`[data-convert-table-home] [data-${identity.grid}] [data-type-id=${JSON.stringify(identity.key)}]`).filter({visible:true});
}
async function standalone(page:Page,target:'master'|'ingredients'='master',raw=plain){
  await choose(page,'Conversion mode','New table');
  await process(page,raw);
  await choose(page,'New table destination',target==='master'?'Master - Synthetic Master':'Ingredients');
  if(target==='master')await page.getByLabel('Master date',{exact:true}).fill('2023-03-16');
  else{await choose(page,'Row 1 Type','Homemade');await choose(page,'Row 2 Type','Packaged');}
}
async function trackedResponse(page:Page,zero=false){
  return page.evaluate(zero=>{
    const batch=window.converterPolish.read().book.foodCapture!.builder!;
    return`Batch ID: ${batch.id}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\n`+batch.items.filter(item=>item.selected).map(item=>`${item.id},${item.kind==='ingredient'?'Synthetic mochi':item.name.replaceAll(',','')},${zero?'0,0,0,0,0,0':'70,1,2,12,0,10'},${item.kind==='ingredient'?'25,1,each':',,'}`).join('\n');
  },zero);
}
test.beforeEach(async({page})=>{
  await page.goto(fixture+'?touch='+(test.info().project.use.hasTouch?'1':'0'));await page.waitForFunction(()=>!!window.converterPolish);
});
for(const tracked of [false,true])test(`retained ${tracked?'tracked':'standalone'} write-preview handler shares macro metadata without exposing legacy controls`,async({page})=>{
  await process(page,tracked?await trackedResponse(page):plain);
  if(!tracked){
    await choose(page,'New table destination','Master - Synthetic Master');
    await page.getByLabel('Master date',{exact:true}).fill('2026-12-19');
  }
  const before=withoutConverterReview(await page.evaluate(()=>window.converterPolish.read().book));
  const validate=page.locator('[data-convert="validate"]');
  await expect(validate).toBeHidden();await expect(validate).toBeEnabled();
  await validate.evaluate(button=>(button as HTMLButtonElement).click());
  await expect(page.locator('[data-write-preview]')).toContainText(tracked?'70Cal · 1P · 2F · 12C · 0S · 10So':'100Cal · 4P · 2F · 18C · 0S · 45So');
  await expect(validate).toBeHidden();
  expect(withoutConverterReview(await page.evaluate(()=>window.converterPolish.read().book))).toEqual(before);
});
for(const target of ['ingredients','master'] as const)test(`processed ${target} values edit directly in canonical table cells and survive reload and Apply`,async({page})=>{
  await process(page,'Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\nSynthetic editable food,100,4,2,18,3,45,120,1,each');
  await choose(page,'New table destination',target==='master'?'Master - Synthetic Master':'Ingredients');
  if(target==='master')await page.getByLabel('Master date',{exact:true}).fill('2026-12-19');
  const identity=await page.evaluate(()=>window.converterPolish.previewRow(0));
  const row=page.locator(`[data-convert-table-home] [data-${target}] [data-row=${JSON.stringify(identity.key)}]`);
  const values={name:'Edited direct cell',weight:'125',amount:'2',unit:'each',calories:'210.123456',protein:'8',fat:'5',carbs:'30',sugar:'4',sodium:'90'};
  const before=await page.evaluate(()=>window.converterPolish.read().book);
  for(const [field,value]of Object.entries(values)){
    const cell=row.locator(`[data-field=${JSON.stringify(field)}]`);
    await expect(cell).toHaveAttribute('contenteditable','plaintext-only');
    expect(await cell.evaluate(node=>node.tagName)).toBe('TD');
    await expect(cell).toHaveClass(/entry-editor/);
    await expect(cell).not.toHaveClass(/wrapped/);
    await expect(cell.locator('input,textarea,select,[contenteditable]')).toHaveCount(0);
    await cell.fill(value);
  }
  if(target==='ingredients'){
    const type=row.locator('[data-type-id]');
    expect(await type.evaluate(node=>node.tagName)).toBe('TD');
    await expect(type).toHaveClass('linked');
    await expect(type.locator('.cell-display>.cell-value')).toHaveCount(1);
    await expect(type.locator('input,textarea,select,[contenteditable]')).toHaveCount(0);
    await activate(page,type);
    await activate(page,page.getByRole('option',{name:'Homemade',exact:true}));
  }
  await page.getByRole('button',{name:'Expand table',exact:true}).focus();
  await durable(page);
  expect(withoutConverterReview(await page.evaluate(()=>window.converterPolish.read().book))).toEqual(withoutConverterReview(before));
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  const restored=page.locator(`[data-convert-table-home] [data-${target}] [data-row=${JSON.stringify(identity.key)}]`);
  await expect(restored.locator('[data-field="name"]')).toHaveText(values.name);
  await expect(restored.locator('[data-field="weight"]')).toHaveText(values.weight);
  await expect(restored.locator('[data-field="calories"]')).toHaveText('210.12');
  const add=applyButton(page);await expect(add).toBeEnabled();await activate(page,add);
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone?.status)).toBe('applied');
  const saved=await page.evaluate(()=>window.converterPolish.read());
  expect(saved.imports).toHaveLength(1);
  expect(saved.imports[0].entries[0].values).toMatchObject({food:values.name,weight:values.weight,amount:values.amount,unit:values.unit,calories:values.calories,protein:values.protein,fat:values.fat,carbs:values.carbs,sugar:values.sugar,sodium:values.sodium});
  await expect(restored.locator('[data-field="name"]')).toHaveAttribute('contenteditable','false');
});
test('captured row editors use canonical autosave and reject replaced or applied review rows',async({page})=>{
  await standalone(page,'ingredients');
  await durable(page);
  const typed=await page.evaluate(()=>window.converterPolish.read());
  expect(await page.evaluate(()=>{
    window.converterPolish.captureEditor(0);
    try{Reflect.apply(window.converterPolish.editCaptured,undefined,['type','']);return'';}catch(error){return String(error);}
  })).toContain('Use the existing Type picker');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(typed);
  const before=await page.evaluate(()=>window.converterPolish.read().book);
  await page.evaluate(()=>{
    window.converterPolish.captureEditor(0);window.converterPolish.fail(true);
    window.converterPolish.editCaptured('name','Edited through canonical row editor');
    window.converterPolish.editCaptured('calories','123.987654');
  });
  await expect(await responseEditor(page,0,'name')).toHaveText('Edited through canonical row editor');
  await expect(await responseEditor(page,0,'calories')).toHaveText('123.99');
  await expect(page.locator('[data-convert-error]')).toContainText('Could not save converter review');
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  await page.evaluate(()=>window.converterPolish.fail(false));
  await activate(page,page.getByRole('button',{name:'Retry saving review',exact:true}));
  await durable(page);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(await responseEditor(page,0,'name')).toHaveText('Edited through canonical row editor');
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.rows[0].calories)).toBe('123.987654');
  await page.evaluate(()=>window.converterPolish.captureEditor(0));
  await process(page,plain);await durable(page);
  const replaced=await page.evaluate(()=>window.converterPolish.read());
  const editError=()=>page.evaluate(()=>{
    try{window.converterPolish.editCaptured('name','Must not update another review');return'';}catch(error){return String(error);}
  });
  expect(await editError()).toContain('no longer editable');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(replaced);
  await choose(page,'New table destination','Master - Synthetic Master');
  await page.getByLabel('Master date',{exact:true}).fill('2023-03-16');
  await process(page,plain.replace('Food,Calories','Food,Type,Calories').replace('Soup (vegetables),100','Soup (vegetables),Returned type,100').replace('"Rice, tofu",200','"Rice, tofu",Returned type,200'));
  const classification=await page.evaluate(()=>{
    const standalone=window.converterPolish.read().converter.standalone!;
    return{types:standalone.types,typeSelections:standalone.typeSelections};
  });
  await page.evaluate(()=>window.converterPolish.captureLiteralType(0));
  await (await responseEditor(page,0,'type')).fill('Edited returned Type');
  await durable(page);
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.rows[0].type)).toBe('Edited returned Type');
  expect(await page.evaluate(()=>window.converterPolish.readLiteralType())).toBe('Edited returned Type');
  expect(await page.evaluate(()=>{
    const standalone=window.converterPolish.read().converter.standalone!;
    return{types:standalone.types,typeSelections:standalone.typeSelections};
  })).toEqual(classification);
  await expect(page.locator('[data-convert-error]')).toBeVisible();
  await expect(page.locator('[data-convert-error]')).toHaveText('Ingredient Types cannot be written into Master.');
  await expect(applyButton(page)).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await process(page,plain);
  await durable(page);
  expect(await page.evaluate(()=>{
    const standalone=window.converterPolish.read().converter.standalone!;
    return standalone.types.every(type=>type==='')&&standalone.rows.every(row=>row.type===undefined)&&standalone.typeSelections===undefined;
  })).toBe(true);
  await page.evaluate(()=>window.converterPolish.captureEditor(0));
  await expect(applyButton(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await activate(page,applyButton(page));
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone?.status)).toBe('applied');
  await durable(page);
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.imports).toHaveLength(1);
  expect(applied.imports[0].entries.map(entry=>entry.values.food)).toEqual(['Soup (vegetables)','Rice, tofu']);
  expect(applied.imports[0].entries.every(entry=>entry.type===undefined&&entry.typeSelection===undefined)).toBe(true);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:1});
  expect(await editError()).toContain('no longer editable');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(applied);
});
test('captured row editors preserve tracked identity and invalidation through reload and actual Apply',async({page})=>{
  await process(page,await trackedResponse(page,true));
  const original=await page.evaluate(()=>{
    const saved=window.converterPolish.read(),row=saved.converter.rows[0];
    return{row,item:saved.book.foodCapture!.builder!.items.find(item=>item.id===row.id)!};
  });
  await page.evaluate(()=>window.converterPolish.captureEditor(0));
  await choose(page,'Conversion mode','New table');
  const inactive=await page.evaluate(()=>window.converterPolish.read());
  expect(await page.evaluate(()=>{
    try{window.converterPolish.editCaptured('name','Must not edit the inactive tracked row');return'';}catch(error){return String(error);}
  })).toContain('no longer editable');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(inactive);
  await choose(page,'Conversion mode','Tracked nutrition response');
  const apply=applyButton(page);
  await expect(apply).toBeEnabled();
  await page.evaluate(()=>{
    window.converterPolish.captureEditor(0);
    window.converterPolish.editCaptured('name','Edited tracked ingredient');
    window.converterPolish.editCaptured('sodium','-');
  });
  await expect(apply).toBeDisabled();
  await page.evaluate(()=>window.converterPolish.editCaptured('sodium','1.234567'));
  await expect(await responseEditor(page,0,'sodium')).toHaveText('1.23');
  await expect(apply).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.read().receipts)).toEqual([]);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await durable(page);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(await responseEditor(page,0,'name')).toHaveText('Edited tracked ingredient');
  expect(await page.evaluate(()=>window.converterPolish.read().converter.rows[0].id)).toBe(original.row.id);
  await expect(apply).toBeEnabled();
  await activate(page,apply);
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  await durable(page);
  const receipt=await page.evaluate(id=>window.converterPolish.read().receipts[0].entries.find(entry=>entry.item===id),original.row.id);
  expect(receipt?.values).toMatchObject({food:'Edited tracked ingredient',sodium:'1.234567'});
  expect(receipt?.source).toMatchObject({originalName:original.item.originalName});
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:1,importCalls:0});
});
test('converter nutrition preview formats decimals without rounding review values or write-back data',async({page})=>{
  await standalone(page,'master',plain.replace(',100,4,',',100.123456,4.125,'));
  const before=await page.evaluate(()=>window.converterPolish.read().book);
  const calories=await responseEditor(page,0,'calories'),protein=await responseEditor(page,0,'protein'),opener=page.getByRole('button',{name:'Expand table',exact:true});
  await expect(calories).toHaveText('100.12');await expect(protein).toHaveText('4.13');
  await activate(page,calories);await expect(calories).toHaveText('100.123456');
  await opener.focus();await expect(calories).toHaveText('100.12');
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.rows[0].calories)).toBe('100.123456');
  await activate(page,calories);await expect(calories).toHaveText('100.123456');
  await calories.press('ControlOrMeta+A');await calories.pressSequentially('203.123456');
  await calories.press('Home');await calories.press('ArrowRight');await calories.press('9');await expect(calories).toHaveText('2903.123456');
  await opener.focus();await expect(calories).toHaveText('2903.12');
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.rows[0].calories)).toBe('2903.123456');
  await calories.fill('101.987654');await opener.focus();await expect(calories).toHaveText('101.99');
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone!.rows[0].calories)).toBe('101.987654');
  await expect(applyButton(page)).toBeEnabled();
  await expect(calories).toHaveText('101.99');
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.rows[0].calories)).toBe('101.987654');
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
});
test('expanded review keeps the same editable table and saved state while the background stays usable',async({page})=>{
  await standalone(page);
  const field=await responseEditor(page,0,'name','.nutrition-converter'),original=await field.elementHandle(),before=await page.evaluate(()=>window.converterPolish.read().book);
  await activate(page,page.getByRole('button',{name:'Expand table',exact:true}));
  const dialog=page.getByRole('dialog',{name:'Review changes',exact:true});
  await expect(dialog).toBeVisible();await expect(dialog).toHaveAttribute('aria-modal','false');
  expect(await field.evaluate((node,previous)=>node===previous,original)).toBe(true);
  await expect(await responseEditor(page,0,'name','[data-convert-dialog]')).toHaveCount(1);
  await field.fill('Edited expanded soup');
  await durable(page);
  const mode=page.getByRole('combobox',{name:'Mode',exact:true});
  await mode.focus();await expect(mode).toBeFocused();
  await activate(page,mode);
  const option=page.getByRole('option',{name:'New entries',exact:true});
  await expect(option).toBeVisible();await page.keyboard.press('Escape');await expect(option).toBeHidden();
  await expect(dialog).toBeVisible();
  await expect(field).toHaveText('Edited expanded soup');
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.rows[0].name)).toBe('Edited expanded soup');
  await expect(applyButton(page)).toBeEnabled();
  await activate(page,dialog.getByRole('button',{name:'Close expanded review',exact:true}));
  await expect(dialog).toBeHidden();
  expect(await field.evaluate((node,previous)=>node===previous,original)).toBe(true);
  await expect(await responseEditor(page,0,'name')).toHaveText('Edited expanded soup');
  await activate(page,page.getByRole('button',{name:'Expand table',exact:true}));
  await expect(await responseEditor(page,0,'name','[data-convert-dialog]')).toHaveText('Edited expanded soup');
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);await expect(field).toHaveText('Edited expanded soup');
  await choose(page,'New table destination','Ingredients');
  await activate(page,page.getByRole('button',{name:'Expand table',exact:true}));
  await choose(page,'Row 1 Type','Packaged');
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.types[0])).toBe('Packaged');
});
test('expanded review centers, supports mouse and keyboard movement, and clamps to the resized viewport',async({page})=>{
  const viewport=page.viewportSize()!;await page.setViewportSize({...viewport,height:770});
  await standalone(page);
  const expand=page.getByRole('button',{name:'Expand table',exact:true});
  await activate(page,expand);
  const dialog=page.getByRole('dialog',{name:'Review changes',exact:true}),heading=dialog.getByLabel('Move table review; drag this header or use arrow keys',{exact:true});
  const initial=(await dialog.boundingBox())!;
  if(viewport.width>=1280)expect(await dialog.locator('[data-master]').evaluate(node=>node.scrollWidth<=node.clientWidth+1)).toBe(true);
  expect(Math.abs(initial.x-(viewport.width-initial.width)/2)).toBeLessThanOrEqual(1);
  expect(Math.abs(initial.y-(770-initial.height)/2)).toBeLessThanOrEqual(1);
  const header=(await heading.boundingBox())!;
  await page.mouse.move(header.x+20,header.y+header.height/2);await page.mouse.down();
  await page.mouse.move(header.x+20,header.y+header.height/2+40,{steps:4});await page.mouse.up();
  expect(Math.abs((await dialog.boundingBox())!.y-initial.y-40)).toBeLessThanOrEqual(1);
  await heading.focus();await heading.press('ArrowUp');await heading.press('Shift+ArrowDown');
  expect(Math.abs((await dialog.boundingBox())!.y-initial.y-31)).toBeLessThanOrEqual(1);
  await page.setViewportSize({width:390,height:770});
  await expect.poll(async()=>{
    const rect=(await dialog.boundingBox())!;
    return rect.x>=9&&rect.y>=9&&rect.x+rect.width<=381&&rect.y+rect.height<=761;
  }).toBe(true);
  await expect(dialog.locator('[data-master]')).toHaveCSS('overflow-x','auto');
  await heading.press('Escape');await expect(dialog).toBeHidden();await expect(expand).toBeFocused();
});
test('disposing expanded review during a drag restores its table and releases pointer capture',async({page})=>{
  await standalone(page);await activate(page,page.getByRole('button',{name:'Expand table',exact:true}));
  const dialog=page.getByRole('dialog',{name:'Review changes',exact:true}),heading=dialog.getByLabel('Move table review; drag this header or use arrow keys',{exact:true});
  await heading.evaluate(element=>element.addEventListener('gotpointercapture',event=>{if(event instanceof PointerEvent)element.dataset.testPointer=String(event.pointerId);}));
  const rect=(await heading.boundingBox())!;
  await page.mouse.move(rect.x+20,rect.y+rect.height/2);await page.mouse.down();
  await page.mouse.move(rect.x+21,rect.y+rect.height/2);
  await expect(heading).toHaveAttribute('data-test-pointer',/^\d+$/);
  const retainedHeading=await heading.elementHandle();
  if(!retainedHeading)throw Error('Expanded review heading is missing before disposal.');
  await page.evaluate(()=>window.converterPolish.dispose());
  expect(await retainedHeading.evaluate(element=>element.hasPointerCapture(Number(element.dataset.testPointer)))).toBe(false);
  await page.mouse.up();await expect(dialog).toBeHidden();
  await expect(await responseEditor(page,0,'name')).toBeVisible();
  await activate(page,page.getByRole('button',{name:'Expand table',exact:true}));await expect(dialog).toBeHidden();
});
test('contextual footer retains automatic linked Draft review without hiding save recovery or independent mode reviews',async({page})=>{
  const actions=page.locator('.nutrition-converter>.capture-footer'),before=await page.evaluate(()=>window.converterPolish.read().book);
  await expect(actions).toBeVisible();
  await page.evaluate(()=>window.converterPolish.fail(true));
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill('Food');
  await expect(page.locator('[data-convert-error]')).toContainText('Could not save converter review');
  await expect(applyButton(page)).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  await expect(actions).toBeVisible();
  await expect(page.getByRole('button',{name:'Retry saving review',exact:true})).toBeVisible();
  await page.evaluate(()=>window.converterPolish.fail(false));
  await activate(page,page.getByRole('button',{name:'Retry saving review',exact:true}));
  await durable(page);
  await expect(page.getByRole('button',{name:'Retry saving review',exact:true})).toBeHidden();
  await choose(page,'Conversion mode','New table');await expect(actions).toBeHidden();
  await process(page,plain);await expect(actions).toBeVisible();
  await choose(page,'Conversion mode','Tracked nutrition response');await expect(actions).toBeVisible();
  await process(page,await trackedResponse(page));await expect(actions).toBeVisible();
  const rows=await page.evaluate(()=>window.converterPolish.read().converter.rows);
  await activate(page,page.locator('[data-convert-mapping]>summary'));
  await choose(page,'Map Dish Name','Retain as extra source field');
  await expect(actions).toBeVisible();
  await activate(page,page.getByRole('button',{name:'Rebuild mapped review (replaces edits)',exact:true}));
  await expect(page.locator('[data-convert-error]')).toBeVisible();
  await expect(actions).toBeVisible();
  expect(await page.evaluate(()=>window.converterPolish.read().converter.rows)).toEqual(rows);
  await page.reload();await expect(actions).toBeVisible();
  await choose(page,'Conversion mode','New table');await expect(actions).toBeVisible();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
});
test('automatically logs captured linked Drafts without an opt-in checkbox, including after reload',async({page})=>{
  await page.evaluate(()=>localStorage.removeItem('fnt-converter-polish-synthetic-v1'));
  await page.goto(fixture+'?linked-only=1&touch='+(test.info().project.use.hasTouch?'1':'0'));await page.waitForFunction(()=>!!window.converterPolish);
  const actions=page.locator('.nutrition-converter>.capture-footer'),before=await page.evaluate(()=>window.converterPolish.read().book);
  await expect(actions).toBeVisible();
  await expect(page.locator('[data-convert-review]')).toBeVisible();
  await expect(page.locator('[data-convert-review] [data-response-key]')).toHaveCount(0);
  await expect(page.locator('[data-linked-id]')).toHaveCount(0);
  const linked=await page.evaluate(()=>{
    const saved=window.converterPolish.read(),intent=saved.book.foodCapture!.builder!.linkedIntents?.[0];
    if(!intent||!intent.values.food||!saved.converter.linkedChoices?.[intent.key]?.include)throw Error('Expected the automatically included captured linked Draft.');
    return{key:intent.key,name:intent.values.food};
  });
  const linkedRow=page.locator('[data-convert-table-home] [data-master]').locator(`[data-row=${JSON.stringify(linked.key)}]`);
  await expect(linkedRow).toContainText(linked.name);
  await expect(linkedRow.locator('[data-response-key]')).toHaveCount(0);
  await page.waitForFunction(()=>Object.values(JSON.parse(localStorage.getItem('fnt-converter-polish-synthetic-v1')!).converter.linkedChoices).some(choice=>(choice as {include?:boolean}).include===true));
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(applyButton(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await activate(page,applyButton(page));
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  await durable(page);
  const after=await page.evaluate(()=>window.converterPolish.read());
  expect(after.converter.parsed).toBeUndefined();expect(after.converter.rows).toHaveLength(0);
  expect(after.receipts).toHaveLength(1);expect(after.receipts[0].entries).toHaveLength(1);
  expect(after.receipts[0].entries[0]).toMatchObject({kind:'linked',values:{weight:'50',amount:'2',unit:'each'}});
  expect(after.book.foodCapture!.foods).toHaveLength(1);expect(after.book.sheets[1]).toEqual(before.sheets[1]);expect(after.imports).toHaveLength(0);
  await page.reload();await expect(actions).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  await expect(applyButton(page)).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.read().receipts)).toHaveLength(1);
});
test('an automatically included linked Draft survives a failed save and logs once on retry',async({page})=>{
  await page.evaluate(()=>localStorage.removeItem('fnt-converter-polish-synthetic-v1'));
  await page.goto(fixture+'?linked-only=1&touch='+(test.info().project.use.hasTouch?'1':'0'));await page.waitForFunction(()=>!!window.converterPolish);
  const before=await page.evaluate(()=>window.converterPolish.read().book);
  await expect(applyButton(page)).toBeEnabled();
  await page.evaluate(()=>window.converterPolish.fail(true));
  await activate(page,applyButton(page));
  await expect(page.locator('[data-convert-error]')).toContainText('Apply did not complete');
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.read().receipts)).toHaveLength(0);
  await page.evaluate(()=>window.converterPolish.fail(false));
  await expect(applyButton(page)).toBeEnabled();
  await activate(page,applyButton(page));
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  await durable(page);
  expect(await page.evaluate(()=>window.converterPolish.read().receipts)).toHaveLength(1);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  expect(await page.evaluate(()=>window.converterPolish.read().receipts)).toHaveLength(1);
});
test('one editable preview, human routes, compact contextual controls, tracked blank/zero provenance and exact apply',async({page},info)=>{
  const before=await page.evaluate(()=>window.converterPolish.read().book);
  await process(page,await trackedResponse(page,true));
  await expect(await responseEditor(page,0,'name')).toHaveCount(1);
  await expect(page.locator('[data-convert-cards] [data-convert-row]')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Retry saving review',exact:true})).toBeHidden();
  await expect(page.getByRole('navigation',{name:'Review pages'})).toBeHidden();
  await expect(page.locator('[data-convert-identities]')).not.toHaveAttribute('open','');
  await expect(page.locator('[data-convert-table-home] [data-ingredients]')).toBeVisible();
  await expect(page.locator('[data-convert-table-home] [data-master]')).toBeVisible();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  for(const detail of await page.locator('details.dropdown-section:visible').all()){
    const summary=detail.locator(':scope > summary'),caret=summary.locator('.format-caret');
    await expect(caret.locator('svg')).toBeVisible();
    const open=await detail.evaluate(node=>node.hasAttribute('open')),transform=await caret.evaluate(node=>getComputedStyle(node).transform);
    await summary.focus();await page.keyboard.press('Enter');
    expect(await detail.evaluate(node=>node.hasAttribute('open'))).toBe(!open);
    expect(await caret.evaluate(node=>getComputedStyle(node).transform)).not.toBe(transform);
    await page.keyboard.press('Enter');
    expect(await detail.evaluate(node=>node.hasAttribute('open'))).toBe(open);
  }
  await expect(page.locator('[data-linked-id]')).toHaveCount(0);
  await expect(applyButton(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await page.screenshot({path:info.outputPath('tracked-reviewed.png')});
  await activate(page,applyButton(page));
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  await durable(page);
  const after=await page.evaluate(()=>window.converterPolish.read());
  expect(after.receipts).toHaveLength(1);expect(after.book.foodCapture!.foods).toHaveLength(0);
  expect(after.receipts[0].entries.every(entry=>['calories','protein','fat','carbs','sugar','sodium'].every(field=>entry.values[field as keyof typeof entry.values]==='0'))).toBe(true);
  const logged=after.receipts[0].entries.find(entry=>entry.kind==='logged')!,source=capturedItem(before.foodCapture!.builder!.items.find(item=>item.kind==='logged'));
  expect(logged.target.row).toBe(source.source.row);expect(logged.values.weight).toBe('30');
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  expect(await page.evaluate(()=>window.converterPolish.read().receipts)).toHaveLength(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('standalone Master calendar/edits/review/atomic Add persists, never alters tracked data, and supports a new operation after success',async({page},info)=>{
  const tracked=await page.evaluate(()=>{const state=window.converterPolish.read().converter;return{...state,mode:'untracked'};});
  await standalone(page);
  await expect(page.locator('[data-convert-linked]')).toBeEmpty();
  await expect(page.locator('[data-convert-missing]')).toBeEmpty();
  await expect(applyButton(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.read().imports)).toEqual([]);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await (await responseEditor(page,0,'name')).fill('Soup (fresh vegetables)');
  await page.getByRole('checkbox',{name:'Remove description (OG name backed up in data, but hidden)',exact:true}).check();
  await expect(applyButton(page)).toBeEnabled();
  await durable(page);
  await page.screenshot({path:info.outputPath('master-reviewed.png')});
  await activate(page,applyButton(page));
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone?.status)).toBe('applied');
  await durable(page);
  await page.evaluate(()=>window.converterPolish.sourceChanged());
  await expect(page.locator('[data-write-preview]')).toBeHidden();
  await expect(applyButton(page)).toBeDisabled();
  await page.screenshot({path:info.outputPath('master-applied-source-refresh.png')});
  const saved=await page.evaluate(()=>window.converterPolish.read()),{standalone:unused,...actual}=saved.converter;
  expect(actual).toEqual(tracked);expect(saved.imports).toHaveLength(1);
  expect(saved.imports[0].review.date).toBe('2023-03-16');
  expect(saved.imports[0].entries[0]).toMatchObject({values:{food:'Soup'},removedDescription:' (fresh vegetables)'});
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone?.status)).toBe('applied');
  await expect(applyButton(page)).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.read().imports)).toHaveLength(1);
  await page.getByRole('button',{name:'New table',exact:true}).click();
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.operation)).not.toBe(saved.converter.standalone!.operation);
  await expect(page.getByRole('textbox',{name:'Nutrition response'})).toHaveValue('');
});
test('standalone Ingredients uses per-row real Type choices, exact names and literal source, isolated from tracked controls',async({page},info)=>{
  const before=await page.evaluate(()=>window.converterPolish.read().book.sheets[0]);
  await standalone(page,'ingredients');
  await expect(page.locator('[data-convert-table-home] [data-ingredients]')).toBeVisible();
  await expect(page.getByLabel('Master date',{exact:true})).toBeHidden();
  await expect((await typeCell(page,0)).locator('.cell-value')).toHaveText('Homemade');
  await expect((await typeCell(page,1)).locator('.cell-value')).toHaveText('Packaged');
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone?.types)).toEqual(['Homemade','Packaged']);
  await expect(applyButton(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await page.screenshot({path:info.outputPath('ingredients-reviewed.png')});
  await activate(page,applyButton(page));
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone?.status)).toBe('applied');
  await durable(page);
  const result=await page.evaluate(()=>window.converterPolish.read());
  expect(result.book.sheets[0]).toEqual(before);
  expect(result.imports[0].entries.map(entry=>[entry.values.food,entry.type])).toEqual([['Soup (vegetables)','Homemade'],['Rice, tofu','Packaged']]);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);expect(await page.evaluate(()=>window.converterPolish.read().imports)).toHaveLength(1);
});
test('preview heading stays neutral until an explicit destination and returns to tracked Review',async({page})=>{
  await process(page,await trackedResponse(page));
  await expect(page.getByRole('heading',{name:'Review',exact:true})).toBeVisible();
  await choose(page,'Conversion mode','New table');
  await process(page,plain);
  await expect(page.getByRole('heading',{name:'Table preview',exact:true})).toBeVisible();
  await choose(page,'New table destination','Master - Synthetic Master');
  await expect(page.getByRole('heading',{name:'Master preview',exact:true})).toBeVisible();
  await choose(page,'New table destination','Ingredients');
  await expect(page.getByRole('heading',{name:'Ingredients preview',exact:true})).toBeVisible();
  await choose(page,'Conversion mode','Tracked nutrition response');
  await expect(page.getByRole('heading',{name:'Review',exact:true})).toBeVisible();
});
test('mode changes preserve both pastes, ID-bound choices, target/date, and cell focus without duplicate editors',async({page})=>{
  await process(page,await trackedResponse(page));
  const field=await responseEditor(page,0,'name');await field.fill('Translated food (original context)');await field.press('End');
  await field.press('!');await expect(field).toBeFocused();await expect(field).toHaveText('Translated food (original context)!');
  await durable(page);
  const before=await page.evaluate(()=>window.converterPolish.read().converter);
  await standalone(page);await choose(page,'Conversion mode','Tracked nutrition response');
  await expect(await responseEditor(page,0,'name')).toHaveText(before.rows[0].name);
  await choose(page,'Conversion mode','New table');await expect(page.getByLabel('Master date',{exact:true})).toHaveValue('2023-03-16');
  await durable(page);await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(await responseEditor(page,0,'name')).toHaveText('Soup (vegetables)');
  await choose(page,'Conversion mode','Tracked nutrition response');await expect(await responseEditor(page,0,'name')).toHaveText(before.rows[0].name);
});
test('pending column choices survive both modes and reload, blocking stale writes until an explicit successful rebuild',async({page})=>{
  const before=await page.evaluate(()=>window.converterPolish.read().book);
  await process(page,await trackedResponse(page,true));
  await expect(applyButton(page)).toBeEnabled();
  await activate(page,page.locator('[data-convert-mapping]>summary'));
  await choose(page,'Map Protein','Fat (g)');
  await expect(applyButton(page)).toBeDisabled();
  await standalone(page);
  await expect(applyButton(page)).toBeEnabled();
  await choose(page,'Map Fat','Protein (g)');
  await expect(applyButton(page)).toBeDisabled();
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone?.pendingMapping?.[3])).toBe('protein');
  await durable(page);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(page.locator('[data-convert-mapping] select[data-map="3"]')).toHaveValue('protein');
  await expect(page.getByLabel('Master date',{exact:true})).toHaveValue('2023-03-16');
  const pending=await page.evaluate(()=>window.converterPolish.read().converter.standalone);
  await activate(page,page.getByRole('button',{name:'Rebuild mapped review (replaces edits)',exact:true}));
  await expect(page.getByRole('alert')).toContainText('only once');
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone)).toEqual(pending);
  await choose(page,'Map Protein','Fat (g)');
  await expect(await responseEditor(page,0,'protein')).toHaveText('4');
  await expect(applyButton(page)).toBeDisabled();
  await activate(page,page.getByRole('button',{name:'Rebuild mapped review (replaces edits)',exact:true}));
  await expect(await responseEditor(page,0,'protein')).toHaveText('2');
  await expect(await responseEditor(page,0,'fat')).toHaveText('4');
  await expect(applyButton(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  await choose(page,'Conversion mode','Tracked nutrition response');
  await expect(page.locator('[data-convert-mapping] select[data-map="3"]')).toHaveValue('fat');
  await expect(applyButton(page)).toBeDisabled();
  await choose(page,'Map Fat','Protein (g)');
  await activate(page,page.getByRole('button',{name:'Rebuild mapped review (replaces edits)',exact:true}));
  await expect(applyButton(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
});
test('failed parsing and persistence retain pending choices, while newly unmappable input still enters repair',async({page})=>{
  await standalone(page);
  await activate(page,page.locator('[data-convert-mapping]>summary'));
  await page.evaluate(()=>window.converterPolish.fail(true));
  await choose(page,'Map Protein','Fat (g)');
  await expect(page.locator('[data-convert-status]')).toHaveText('Not saved. Retry before applying.');
  await activate(page,page.locator('[data-convert-source-panel]>summary'));
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill('Food,Calories\n"Unclosed');
  const pending=await page.evaluate(()=>window.converterPolish.read().converter.standalone);
  await activate(page,page.getByRole('button',{name:'Process table',exact:true}));
  await expect(page.getByRole('alert')).toContainText('Unclosed');
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone)).toEqual(pending);
  await page.evaluate(()=>window.converterPolish.fail(false));
  await activate(page,page.getByRole('button',{name:'Retry saving review',exact:true}));
  await expect(page.locator('[data-convert-status]')).toHaveText('Review saved automatically.');
  await page.reload();
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone)).toEqual(pending);
  if(!await page.getByRole('textbox',{name:'Nutrition response',exact:true}).isVisible())await activate(page,page.locator('[data-convert-source-panel]>summary'));
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(plain.replace('Protein','Mystery nutrient'));
  await activate(page,page.getByRole('button',{name:'Process table',exact:true}));
  await expect(page.locator('[data-convert-table] input')).toHaveCount(0);
  await expect(page.getByRole('combobox',{name:'Map Mystery nutrient',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.pendingMapping)).toBeUndefined();
  await choose(page,'Map Mystery nutrient','Protein (g)');
  await activate(page,page.getByRole('button',{name:'Rebuild mapped review (replaces edits)',exact:true}));
  await expect(page.getByLabel('Row 1 Protein (g)',{exact:true})).toHaveValue('4');
  await expect(page.getByLabel('Master date',{exact:true})).toHaveValue('2023-03-16');
});
test('unknown nutrition stays blank, blocks Add/Apply, and explicit returned zero is accepted',async({page})=>{
  const before=await page.evaluate(()=>window.converterPolish.read().book);
  await process(page,(await trackedResponse(page)).replace(',70,1,2,12,0,10,',',70,,2,12,0,10,'));
  await expect(page.locator('[data-convert-issues]')).toContainText('blank is not zero');
  await expect(page.getByRole('button',{name:'Apply reviewed nutrition'})).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  await standalone(page,'master',plain.replace(',100,4,2,18,0,45,',',100,,2,18,0,45,'));
  await expect(page.getByLabel('Row 1 Protein (g)',{exact:true})).toHaveValue('');
  await expect(page.locator('[data-convert-issues]')).toContainText('blank is not zero');
  await page.getByLabel('Row 1 Protein (g)',{exact:true}).fill('0');
  await page.getByRole('button',{name:'Validate write-back preview'}).click();
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeEnabled();
});
test('tracked identity-bearing table cannot be diverted through standalone global routing',async({page})=>{
  const raw=await trackedResponse(page),before=await page.evaluate(()=>window.converterPolish.read().book);
  await standalone(page,'master',raw);
  await expect(page.locator('[data-convert-issues]')).toContainText('Use Tracked nutrition response');
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
});
test('staged standalone save failure recovers persistence only, remains read-only, and never duplicates Add',async({page},info)=>{
  await standalone(page);await page.getByRole('button',{name:'Validate write-back preview'}).click();
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeEnabled();
  await page.evaluate(()=>{window.converterPolish.stagedApply(true);window.converterPolish.fail(true);});
  await page.getByRole('button',{name:'Add to Master',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('staged in memory but not saved');
  await expect(page.getByLabel('Row 1 Dish Name',{exact:true})).toBeDisabled();
  await expect(page.getByRole('button',{name:'New table',exact:true})).toBeDisabled();
  await page.evaluate(()=>window.converterPolish.sourceChanged());
  await expect(page.locator('[data-convert-status]')).toHaveText('Not saved. Retry before applying.');
  await expect(page.locator('[data-write-preview]')).toBeHidden();
  await expect(page.getByRole('button',{name:'Validate write-back preview'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeDisabled();
  await page.screenshot({path:info.outputPath('staged-save-not-saved.png')});
  const before=await page.evaluate(()=>window.converterPolish.read().book);
  await page.evaluate(()=>window.converterPolish.fail(false));
  await page.getByRole('button',{name:'Retry saving review',exact:true}).click();
  await expect(page.locator('[data-convert-status]')).toHaveText('Applied and saved.');
  await expect(page.locator('[data-write-preview]')).toBeHidden();
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeDisabled();
  await page.screenshot({path:info.outputPath('retry-applied-source-refresh.png')});
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts().importCalls)).toBe(1);
  await page.reload();expect(await page.evaluate(()=>window.converterPolish.read().imports)).toHaveLength(1);
});
test('in-flight Add refresh never requests another review or claims a pending save succeeded',async({page},info)=>{
  await standalone(page);await activate(page,page.getByRole('button',{name:'Validate write-back preview'}));
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeEnabled();
  await page.clock.install();
  await page.evaluate(()=>window.converterPolish.delay(60_000));
  await activate(page,page.getByRole('button',{name:'Add to Master',exact:true}));
  await expect(page.locator('[data-convert-status]')).toHaveText('Applying and saving...');
  await page.evaluate(()=>window.converterPolish.sourceChanged());
  await expect(page.locator('[data-write-preview]')).toBeHidden();
  await expect(page.locator('[data-convert-status]')).toHaveText('Applying and saving...');
  await expect(page.getByRole('button',{name:'Validate write-back preview'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeDisabled();
  await page.screenshot({path:info.outputPath('add-saving-source-refresh.png')});
  await page.clock.fastForward(60_000);
  await expect(page.locator('[data-convert-status]')).toHaveText('Applied and saved.');
  await expect(page.locator('[data-write-preview]')).toBeHidden();
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.counts().importCalls)).toBe(1);
  expect(await page.evaluate(()=>window.converterPolish.read().imports)).toHaveLength(1);
});
test('source changes invalidate reviewed Add, and undo restores one editable operation and removes its receipt',async({page})=>{
  await standalone(page);await page.getByRole('button',{name:'Validate write-back preview'}).click();
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeEnabled();
  await page.evaluate(()=>window.converterPolish.sourceChanged());
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeDisabled();
  await expect(page.locator('[data-write-preview]')).toHaveText('Sources changed. Review changes again before applying.');
  await page.getByRole('button',{name:'Validate write-back preview'}).click();
  await page.getByRole('button',{name:'Add to Master',exact:true}).click();await expect(page.locator('[data-convert-status]')).toHaveText('Applied and saved.');
  await page.evaluate(()=>window.converterPolish.undo());
  await expect(page.getByRole('button',{name:'Add to Master',exact:true})).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.read().imports)).toHaveLength(0);
  await expect(page.getByLabel('Row 1 Dish Name',{exact:true})).toBeEnabled();
  await page.getByRole('button',{name:'Validate write-back preview'}).click();
  await page.getByRole('button',{name:'Add to Master',exact:true}).click();await expect(page.locator('[data-convert-status]')).toHaveText('Applied and saved.');
  expect(await page.evaluate(()=>window.converterPolish.read().imports)).toHaveLength(1);
});
