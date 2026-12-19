import {expect,test,type Locator,type Page} from '@playwright/test';
import type {} from './converter-polish';
import {withoutConverterReview} from '../nutrition-captured-fixture';

// Proposed destination: tests\browser\converter-preview-conservation.spec.ts. UNRUN.
const inline='[data-convert-table-home]';
const expanded='[data-convert-dialog]';
async function settle(page:Page){
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
}
async function prepare(page:Page){
  await page.goto('/tests/browser/converter-polish.html?touch='+(test.info().project.use.hasTouch?'1':'0'));
  await page.waitForFunction(()=>!!window.converterPolish);
  const request=await page.evaluate(()=>{
    const saved=window.converterPolish.read(),batch=saved.book.foodCapture!.builder!;
    const item=batch.items.find(item=>item.selected&&item.kind==='ingredient');
    if(!item)throw Error('Expected the existing captured Ingredient fixture.');
    const raw=`Batch ID: ${batch.id}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\n`+
      batch.items.filter(item=>item.selected).map(row=>`${row.id},${row.name.replaceAll(',','')},${row.id===item.id?'100.123456':'0'},0,0,0,0,0,${row.kind==='ingredient'?'25,1,each':',,'}`).join('\n');
    return{batch:batch.id,id:item.id,name:item.name,original:item.originalName,raw,book:saved.book};
  });
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(request.raw);
  await page.getByRole('button',{name:'Process table',exact:true}).click();
  const field=page.locator(inline).getByRole('textbox',{name:`Calories (kcal) for ${request.name}`,exact:true});
  await expect(field).toHaveCount(1);
  await expect(field).toBeVisible();
  const key=await field.getAttribute('data-response-key');
  if(!key)throw Error('The expected captured response editor has no stable preview key.');
  await expect.poll(()=>page.evaluate(id=>window.converterPolish.read().converter.rows.find(row=>row.id===id)?.calories,request.id)).toBe('100.123456');
  await durable(page);
  return{...request,key};
}
async function editor(page:Page,surface:string,key:string,field:'name'|'calories'){
  const result=page.locator(surface).locator('[data-response-key][data-field]');
  const match=result.locator(`xpath=self::*[@data-response-key=${JSON.stringify(key)} and @data-field=${JSON.stringify(field)}]`);
  await expect(match).toHaveCount(1);
  return match;
}
async function select(field:Locator,start:number,end:number){
  await field.evaluate((node,{start,end})=>{
    const text=node.firstChild;
    if(!(text instanceof Text))throw Error('Expected a single text editor node.');
    (node as HTMLElement).focus();
    const range=document.createRange();range.setStart(text,start);range.setEnd(text,end);
    const selection=getSelection();if(!selection)throw Error('Selection unavailable.');
    selection.removeAllRanges();selection.addRange(range);
  },{start,end});
}
async function selection(field:Locator){
  return field.evaluate(node=>{
    const range=getSelection()?.rangeCount?getSelection()!.getRangeAt(0):undefined;
    return{focused:document.activeElement===node,text:node.textContent,
      contained:!!range&&node.contains(range.startContainer)&&node.contains(range.endContainer),
      start:range?.startOffset,end:range?.endOffset};
  });
}
async function durable(page:Page){
  await expect.poll(()=>page.evaluate(()=>{
    const raw=localStorage.getItem('fnt-converter-polish-synthetic-v1');
    return raw!==null&&JSON.stringify(JSON.parse(raw))===JSON.stringify(window.converterPolish.read());
  })).toBe(true);
}

test('current preview preserves raw nutrient precision through blur, focus, reload and exact Apply',async({page})=>{
  const request=await prepare(page),field=await editor(page,inline,request.key,'calories');
  const originalRows=await page.evaluate(()=>window.converterPolish.read().converter.rows);
  await expect(field).toHaveText('100.12');
  await field.focus();await settle(page);
  await expect(field).toHaveText('100.123456');
  await field.fill('201.987654');
  await page.getByRole('button',{name:'Expand table',exact:true}).focus();await settle(page);
  await expect(field).toHaveText('201.99');
  await expect.poll(()=>page.evaluate(id=>window.converterPolish.read().converter.rows.find(row=>row.id===id)?.calories,request.id)).toBe('201.987654');
  const review=await page.evaluate(()=>window.converterPolish.read());
  expect(withoutConverterReview(review.book)).toEqual(withoutConverterReview(request.book));
  expect(review.receipts).toEqual([]);expect(review.imports).toEqual([]);
  expect(review.converter.batch).toBe(request.batch);
  expect(review.converter.rows).toEqual(originalRows.map(row=>row.id===request.id?{...row,calories:'201.987654'}:row));
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await durable(page);await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  const restored=await editor(page,inline,request.key,'calories');
  await expect(restored).toHaveText('201.99');
  await restored.focus();await settle(page);await expect(restored).toHaveText('201.987654');
  await restored.fill('-');await settle(page);
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeDisabled();
  expect(withoutConverterReview((await page.evaluate(()=>window.converterPolish.read())).book)).toEqual(withoutConverterReview(request.book));
  await restored.fill('201.987654');
  await page.getByRole('button',{name:'Expand table',exact:true}).focus();
  await durable(page);
  const add=page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();await add.click();
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.receipts).toHaveLength(1);
  expect(applied.receipts[0].batch).toBe(request.batch);
  expect(applied.receipts[0].entries.find(entry=>entry.item===request.id)).toMatchObject({
    values:{calories:'201.987654'},source:{originalName:request.original},
  });
  expect(applied.converter.rows.find(row=>row.id===request.id)?.calories).toBe('201.987654');
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:1,importCalls:0});
  await durable(page);await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect((await page.evaluate(()=>window.converterPolish.read())).receipts).toEqual(applied.receipts);
});

test('expansion retains the existing same-editor identity sentinel pending explicit contract resolution',async({page})=>{
  const request=await prepare(page),field=await editor(page,inline,request.key,'name'),original=await field.elementHandle();
  if(!original)throw Error('Expected the existing canonical response editor.');
  const before=await page.evaluate(()=>window.converterPolish.read());
  await page.getByRole('button',{name:'Expand table',exact:true}).click();
  const dialog=page.locator(expanded);await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal','false');
  const moved=await editor(page,expanded,request.key,'name');
  expect(await moved.evaluate((node,original)=>node===original,original)).toBe(true);
  await dialog.getByRole('button',{name:'Close expanded review',exact:true}).click();
  expect(await field.evaluate((node,original)=>node===original,original)).toBe(true);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
});

test('expansion conserves pending composition draft and exact selection without publishing before compositionend',async({page})=>{
  const request=await prepare(page),field=await editor(page,inline,request.key,'name');
  const before=await page.evaluate(()=>window.converterPolish.read());
  const draft='Synthetic composing draft';
  await field.focus();
  await field.evaluate((node,draft)=>{
    node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    node.textContent=draft;
    node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,data:draft}));
  },draft);
  await select(field,4,12);
  const selected=await selection(field);
  expect(selected).toEqual({focused:true,text:draft,contained:true,start:4,end:12});
  await page.getByRole('button',{name:'Expand table',exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
  const dialog=page.locator(expanded);await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Close expanded review',exact:true})).toBeFocused();
  const moved=await editor(page,expanded,request.key,'name');
  await expect(moved).toHaveText(draft);
  await moved.focus();await settle(page);
  expect(await selection(moved)).toEqual(selected);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
  await dialog.getByRole('button',{name:'Close expanded review',exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
  await expect(page.getByRole('button',{name:'Expand table',exact:true})).toBeFocused();
  const returned=await editor(page,inline,request.key,'name');
  await expect(returned).toHaveText(draft);await returned.focus();await settle(page);
  expect(await selection(returned)).toEqual(selected);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await returned.evaluate(node=>node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:node.textContent??''})));
  await expect.poll(()=>page.evaluate(id=>window.converterPolish.read().converter.rows.find(row=>row.id===id)?.name,request.id)).toBe(draft);
  await durable(page);
  const saved=await page.evaluate(()=>window.converterPolish.read());
  expect(withoutConverterReview(saved.book)).toEqual(withoutConverterReview(before.book));
  expect(saved.converter.batch).toBe(request.batch);
  expect(saved.receipts).toEqual([]);expect(saved.imports).toEqual([]);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(saved);
  const add=page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();await add.click();
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.receipts).toHaveLength(1);
  expect(applied.receipts[0].entries.find(entry=>entry.item===request.id)).toMatchObject({
    values:{food:draft},source:{originalName:request.original},
  });
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:1,importCalls:0});
});

for(const backward of [false,true])test(`ordinary name draft preserves ${backward?'backward anchor12/focus4':'forward Range4..12'} selection through both expansion moves`,async({page})=>{
  const request=await prepare(page),field=await editor(page,inline,request.key,'name');
  const original=await field.elementHandle();
  if(!original)throw Error('Expected the original response editor.');
  const draft='Synthetic ordinary draft';
  await field.fill(draft);await durable(page);
  const before=await page.evaluate(()=>window.converterPolish.read());
  expect(withoutConverterReview(before.book)).toEqual(withoutConverterReview(request.book));
  expect(before.receipts).toEqual([]);expect(before.imports).toEqual([]);
  await field.evaluate((node,backward)=>{
    const text=node.firstChild;
    if(!(text instanceof Text))throw Error('Expected a single text editor node.');
    (node as HTMLElement).focus();
    const selection=getSelection();if(!selection)throw Error('Selection unavailable.');
    selection.setBaseAndExtent(text,backward?12:4,text,backward?4:12);
  },backward);
  const logicalSelection=(control:Locator)=>control.evaluate(node=>{
    const selection=getSelection();
    if(!selection)throw Error('Selection unavailable.');
    return{focused:document.activeElement===node,text:node.textContent,
      contained:!!selection.anchorNode&&!!selection.focusNode&&node.contains(selection.anchorNode)&&node.contains(selection.focusNode),
      anchor:selection.anchorOffset,focus:selection.focusOffset};
  });
  const expected={focused:true,text:draft,contained:true,anchor:backward?12:4,focus:backward?4:12};
  expect(await logicalSelection(field)).toEqual(expected);
  await page.getByRole('button',{name:'Expand table',exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
  const dialog=page.locator(expanded);await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Close expanded review',exact:true})).toBeFocused();
  const moved=await editor(page,expanded,request.key,'name');
  expect(await moved.evaluate((node,original)=>node===original,original)).toBe(true);
  await expect(moved).toHaveText(draft);await moved.focus();await settle(page);
  expect(await logicalSelection(moved)).toEqual(expected);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
  await dialog.getByRole('button',{name:'Close expanded review',exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
  await expect(page.getByRole('button',{name:'Expand table',exact:true})).toBeFocused();
  const returned=await editor(page,inline,request.key,'name');
  expect(await returned.evaluate((node,original)=>node===original,original)).toBe(true);
  await returned.focus();await settle(page);
  expect(await logicalSelection(returned)).toEqual(expected);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await durable(page);await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
});

test('refused pending-paste composition retains its draft through blur and unrelated render until explicit rebuild',async({page})=>{
  const request=await prepare(page),field=await editor(page,inline,request.key,'name');
  const original=await field.elementHandle();
  if(!original)throw Error('Expected the original response editor.');
  const before=await page.evaluate(()=>window.converterPolish.read());
  const draft='Synthetic refused composition draft';
  await field.focus();
  await field.evaluate((node,draft)=>{
    node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    node.textContent=draft;
    node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,data:draft}));
  },draft);
  await select(field,4,12);
  await page.evaluate(()=>window.converterPolish.captureEditor(0));
  await page.locator('[data-convert-source-panel]>summary').click();
  const source=page.getByRole('textbox',{name:'Nutrition response',exact:true});
  await source.fill(request.raw+'\nPending paste');
  await durable(page);
  const pending=await page.evaluate(()=>window.converterPolish.read());
  expect(pending.converter.paste?.raw).toBe(request.raw+'\nPending paste');
  expect(pending.converter.rows).toEqual(before.converter.rows);
  expect(pending.book).toEqual(before.book);
  expect(pending.receipts).toEqual([]);expect(pending.imports).toEqual([]);
  const errorsBeforeEnd=await page.evaluate(()=>window.converterPolish.readErrors());
  await field.evaluate(node=>node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:node.textContent??''})));
  await settle(page);
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toEqual([
    ...errorsBeforeEnd,'The nutrition review row changed or is no longer editable. Reopen the current review before editing.',
  ]);
  await expect(field).toHaveText(draft);
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.rows).toEqual(before.converter.rows);
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeDisabled();
  await page.getByRole('button',{name:'Process table',exact:true}).focus();await settle(page);
  await page.evaluate(()=>window.converterPolish.sourceChanged());await settle(page);
  const retained=await editor(page,inline,request.key,'name');
  expect(await retained.evaluate((node,original)=>node===original,original)).toBe(true);
  await expect(retained).toHaveText(draft);
  const afterRender=await page.evaluate(()=>window.converterPolish.read());
  expect(afterRender.book).toEqual({...before.book,revision:before.book.revision+1});
  expect(afterRender.converter).toEqual(pending.converter);
  expect(afterRender.converter.rows).toEqual(before.converter.rows);
  expect(afterRender.receipts).toEqual([]);expect(afterRender.imports).toEqual([]);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  const refusedError=await page.evaluate(()=>{
    try{window.converterPolish.editCaptured('name','Must not publish pending paste');return'';}
    catch(error){return String(error);}
  });
  expect(refusedError).toContain('no longer editable');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(afterRender);
  await source.fill(request.raw);
  await page.getByRole('button',{name:'Process table',exact:true}).click();await durable(page);
  const rebuilt=await page.evaluate(()=>window.converterPolish.read());
  expect(rebuilt.converter.paste).toBeUndefined();
  expect(rebuilt.converter.rows).toEqual(before.converter.rows);
  expect(rebuilt.book).toEqual(afterRender.book);
  const staleError=await page.evaluate(()=>{
    try{window.converterPolish.editCaptured('name','Must not edit rebuilt review');return'';}
    catch(error){return String(error);}
  });
  expect(staleError).toContain('no longer editable');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(rebuilt);
  const fresh=await editor(page,inline,request.key,'name');
  expect(await fresh.evaluate((node,original)=>node===original,original)).toBe(false);
  await fresh.fill('Explicit rebuilt retry');await durable(page);
  const retried=await page.evaluate(()=>window.converterPolish.read());
  expect(retried.converter.rows.find(row=>row.id===request.id)?.name).toBe('Explicit rebuilt retry');
  expect(retried.book).toEqual(afterRender.book);
  expect(retried.receipts).toEqual([]);expect(retried.imports).toEqual([]);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(retried);
  const add=page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();await add.click();
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.receipts).toHaveLength(1);
  expect(applied.receipts[0].entries.find(entry=>entry.item===request.id)).toMatchObject({
    values:{food:'Explicit rebuilt retry'},source:{originalName:request.original},
  });
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:1,importCalls:0});
});

test('synthetic queued reentry honors same-turn pointer cancellation without restoring the old Range',async({page})=>{
  const request=await prepare(page),field=await editor(page,inline,request.key,'name');
  const original=await field.elementHandle();
  if(!original)throw Error('Expected the original response editor.');
  await field.fill('Synthetic pointer intent draft');await durable(page);
  const before=await page.evaluate(()=>window.converterPolish.read());
  await select(field,4,12);
  await page.getByRole('button',{name:'Expand table',exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
  const moved=await editor(page,expanded,request.key,'name');
  expect(await moved.evaluate((node,previous)=>node===previous,original)).toBe(true);
  await moved.evaluate(node=>{
    const text=node.firstChild;
    if(!(text instanceof Text))throw Error('Expected a single text editor node.');
    (node as HTMLElement).focus();
    const selected=getSelection();if(!selected)throw Error('Selection unavailable.');
    selected.setBaseAndExtent(text,2,text,2);
    // The explicit event deterministically queues restoration after the new caret is established.
    node.dispatchEvent(new FocusEvent('focusin',{bubbles:true}));
    node.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1,pointerType:'mouse'}));
  });
  await settle(page);
  expect(await selection(moved)).toEqual({
    focused:true,text:'Synthetic pointer intent draft',contained:true,start:2,end:2,
  });
  expect(await moved.evaluate((node,previous)=>node===previous,original)).toBe(true);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
});


