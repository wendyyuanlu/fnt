import {expect,test,type Locator,type Page} from '@playwright/test';
import type {} from './converter-polish';

const plain='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Weight (g),Amount,Unit\nSoup (vegetables),100.123456,4,2,18,0,45,120,,\n"Rice, tofu",200,8,3,35,1,80,150,,';
const withType=(value:string)=>plain.replace('Food,Calories','Food,Type,Calories').replace('Soup (vegetables),100.123456',`Soup (vegetables),${value},100.123456`).replace('"Rice, tofu",200',`"Rice, tofu",${value},200`);
const add=(page:Page)=>page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
async function choose(page:Page,label:string,name:string){
  await page.getByRole('combobox',{name:label,exact:true}).click();
  await page.getByRole('option',{name,exact:true}).click();
}
async function durable(page:Page){
  await expect.poll(()=>page.evaluate(()=>{
    const saved=localStorage.getItem('fnt-converter-polish-synthetic-v1');
    return saved!==null&&JSON.stringify(JSON.parse(saved))===JSON.stringify(window.converterPolish.read());
  })).toBe(true);
}
async function process(page:Page,raw:string){
  const source=page.getByRole('textbox',{name:'Nutrition response',exact:true});
  if(!await source.isVisible())await page.locator('[data-convert-source-panel]>summary').click();
  await source.fill(raw);
  await page.getByRole('button',{name:'Process table',exact:true}).click();
  await expect.poll(()=>page.evaluate(raw=>{
    const state=window.converterPolish.read().converter,review=state.standalone;
    return state.mode==='untracked'&&!state.paste&&!!review?.parsed&&review.raw===raw&&review.processedRaw===raw;
  },raw)).toBe(true);
  await durable(page);
}
async function prepare(page:Page,raw=withType('Returned type')){
  await page.goto('/tests/browser/converter-polish.html?touch='+(test.info().project.use.hasTouch?'1':'0'));
  await page.waitForFunction(()=>!!window.converterPolish);
  await choose(page,'Mode','New entries');
  await process(page,raw);
  await choose(page,'New table destination','Master - Synthetic Master');
  await page.getByLabel('Master date',{exact:true}).fill('2023-03-16');
  await durable(page);
  return page.evaluate(()=>window.converterPolish.read());
}
async function literal(page:Page,surface='[data-convert-table-home]'){
  const identity=await page.evaluate(()=>window.converterPolish.previewRow(0));
  const field=page.locator(surface).locator(`[data-master] [data-response-key=${JSON.stringify(identity.key)}][data-field="type"]`);
  await expect(field).toHaveCount(1);await expect(field).toBeVisible();
  return field;
}
async function settle(page:Page){
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
}
async function select(field:Locator,backward=false){
  await field.evaluate((node,backward)=>{
    const text=node.firstChild;
    if(!(text instanceof Text))throw Error('Expected a single literal text node.');
    (node as HTMLElement).focus();
    const selection=getSelection();if(!selection)throw Error('Selection unavailable.');
    selection.setBaseAndExtent(text,backward?12:4,text,backward?4:12);
  },backward);
}
async function selection(field:Locator){
  return field.evaluate(node=>{
    const selected=getSelection();
    return{focused:document.activeElement===node,text:node.textContent,
      contained:!!selected&&!!selected.anchorNode&&!!selected.focusNode&&node.contains(selected.anchorNode)&&node.contains(selected.focusNode),
      anchor:selected?.anchorOffset,focus:selected?.focusOffset};
  });
}
async function refusal(page:Page,action:'capture'|'read'|'write',index=0){
  return page.evaluate(({action,index})=>{
    try{
      if(action==='capture')window.converterPolish.captureLiteralType(index);
      else if(action==='read')window.converterPolish.readLiteralType();
      else window.converterPolish.editLiteralType('Must not mutate another review');
      return'';
    }catch(error){return error instanceof Error?error.message:String(error);}
  },{action,index});
}

test('returned literal Type remains exact across blur and reload without changing classification or permitting Master write-back',async({page})=>{
  const initial=await prepare(page),classification=initial.converter.standalone!;
  for(const raw of ['Protein: 123.987654','100.123456']){
    const field=await literal(page);await field.fill(raw);
    await page.getByRole('button',{name:'Expand table',exact:true}).focus();await settle(page);
    await expect(field).toHaveText(raw);await field.focus();await settle(page);await expect(field).toHaveText(raw);
    await durable(page);
    const edited=await page.evaluate(()=>window.converterPolish.read());
    expect(edited.converter.standalone!.rows[0].type).toBe(raw);
    expect(edited.converter.standalone!.types).toEqual(classification.types);
    expect(edited.converter.standalone!.typeSelections).toEqual(classification.typeSelections);
    expect(edited.book).toEqual(initial.book);expect(edited.receipts).toEqual([]);expect(edited.imports).toEqual([]);
    await expect(page.locator('[data-convert-error]')).toHaveText('Ingredient Types cannot be written into Master.');
    await expect(add(page)).toBeDisabled();
    await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
    await expect(await literal(page)).toHaveText(raw);
    expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(edited);
  }
  await (await literal(page)).fill('');await durable(page);
  const cleared=await page.evaluate(()=>window.converterPolish.read());
  expect(cleared.converter.standalone!.rows[0].type).toBe('');
  expect(cleared.converter.standalone!.types).toEqual(classification.types);
  expect(cleared.converter.standalone!.typeSelections).toEqual(classification.typeSelections);
  await expect(add(page)).toBeDisabled();
  await expect(page.locator('[data-convert-error]')).toHaveText('Ingredient Types cannot be written into Master.');
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await process(page,plain);await expect(add(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.read().converter.standalone!.rows.map(row=>row.type))).toEqual([undefined,undefined]);
  expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(initial.book);
  await add(page).click();
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone?.status)).toBe('applied');
  await durable(page);
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.imports).toHaveLength(1);expect(applied.receipts).toEqual([]);
  expect(applied.imports[0].entries.map(entry=>entry.values.food)).toEqual(['Soup (vegetables)','Rice, tofu']);
  expect(applied.imports[0].entries[0].values.calories).toBe('100.123456');
  expect(applied.imports[0].entries.every(entry=>entry.type===undefined&&entry.typeSelection===undefined)).toBe(true);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:1});
});

test('literal accessor rejects pending writes, replaced rows and unsupported captures while allowing read-only applied review',async({page})=>{
  await prepare(page);await page.evaluate(()=>window.converterPolish.captureLiteralType(0));
  expect(await page.evaluate(()=>window.converterPolish.literalTypeCurrent())).toBe(true);
  const source=page.getByRole('textbox',{name:'Nutrition response',exact:true});
  if(!await source.isVisible())await page.locator('[data-convert-source-panel]>summary').click();
  await source.fill(withType('Returned type')+'\nPending paste');await durable(page);
  const pending=await page.evaluate(()=>window.converterPolish.read());
  expect(await page.evaluate(()=>window.converterPolish.literalTypeCurrent())).toBe(true);
  expect(await page.evaluate(()=>window.converterPolish.readLiteralType())).toBe('Returned type');
  expect(await refusal(page,'write')).toContain('no longer editable');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(pending);
  await process(page,withType('Returned type'));
  const replaced=await page.evaluate(()=>window.converterPolish.read());
  expect(await page.evaluate(()=>window.converterPolish.literalTypeCurrent())).toBe(false);
  expect(await refusal(page,'read')).toContain('review row changed');
  expect(await refusal(page,'write')).toContain('no longer editable');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(replaced);
  await choose(page,'Mode','Tracked IDs');await durable(page);
  const tracked=await page.evaluate(()=>window.converterPolish.read());
  expect(await refusal(page,'capture')).toContain('only editable in its Master review');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(tracked);
  await choose(page,'Mode','New entries');
  await choose(page,'New table destination','Ingredients');await durable(page);
  const ingredient=await page.evaluate(()=>window.converterPolish.read());
  expect(await refusal(page,'capture')).toContain('only editable in its Master review');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(ingredient);
  await choose(page,'New table destination','Master - Synthetic Master');
  await process(page,plain);
  const missing=await page.evaluate(()=>window.converterPolish.read());
  expect(await refusal(page,'capture')).toBe('The returned Type field is unavailable.');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(missing);
  await process(page,withType(''));await page.evaluate(()=>window.converterPolish.captureLiteralType(0));
  expect(await page.evaluate(()=>window.converterPolish.readLiteralType())).toBe('');
  await expect(add(page)).toBeEnabled();
  const applying=await add(page).evaluate(button=>{
    const before=window.converterPolish.read();
    (button as HTMLButtonElement).click();
    let error='';
    try{window.converterPolish.editLiteralType('Must not edit while applying');}
    catch(reason){error=reason instanceof Error?reason.message:String(reason);}
    return{before,after:window.converterPolish.read(),error,
      busy:button.closest('.nutrition-converter')?.getAttribute('aria-busy'),
      value:window.converterPolish.readLiteralType()};
  });
  expect(applying.busy).toBe('true');expect(applying.value).toBe('');
  expect(applying.error).toContain('no longer editable');expect(applying.after).toEqual(applying.before);
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone?.status)).toBe('applied');
  await durable(page);
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.imports).toHaveLength(1);
  expect(await page.evaluate(()=>window.converterPolish.literalTypeCurrent())).toBe(true);
  expect(await page.evaluate(()=>window.converterPolish.readLiteralType())).toBe('');
  expect(await refusal(page,'write')).toContain('no longer editable');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(applied);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:1});
  await page.getByRole('button',{name:'New table',exact:true}).click();await durable(page);
  const next=await page.evaluate(()=>window.converterPolish.read());
  expect(next.converter.standalone!.operation).not.toBe(applied.converter.standalone!.operation);
  expect(await page.evaluate(()=>window.converterPolish.literalTypeCurrent())).toBe(false);
  expect(await refusal(page,'read')).toContain('review row changed');
  expect(await refusal(page,'write')).toContain('no longer editable');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(next);
  expect(next.imports).toEqual(applied.imports);
});

test('literal Type keeps the same editor and forward or backward Range through expansion and return',async({page})=>{
  await prepare(page);
  const field=await literal(page),raw='Synthetic literal selection';
  await field.fill(raw);await durable(page);
  const before=await page.evaluate(()=>window.converterPolish.read()),original=await field.elementHandle();
  if(!original)throw Error('Expected the original literal editor.');
  for(const backward of [false,true]){
    await select(field,backward);
    const expected={focused:true,text:raw,contained:true,anchor:backward?12:4,focus:backward?4:12};
    await page.getByRole('button',{name:'Expand table',exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
    const moved=await literal(page,'[data-convert-dialog]');
    expect(await moved.evaluate((node,original)=>node===original,original)).toBe(true);
    await moved.focus();await settle(page);expect(await selection(moved)).toEqual(expected);
    await page.getByRole('button',{name:'Close expanded review',exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
    const returned=await literal(page);
    expect(await returned.evaluate((node,original)=>node===original,original)).toBe(true);
    await returned.focus();await settle(page);expect(await selection(returned)).toEqual(expected);
    expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
    expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  }
});

test('synthetic literal composition retains its Range and refused pending draft until explicit rebuild',async({page})=>{
  const before=await prepare(page),field=await literal(page),original=await field.elementHandle();
  if(!original)throw Error('Expected the original literal editor.');
  const draft='Synthetic literal composition';
  await field.focus();
  await field.evaluate((node,draft)=>{
    node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    node.textContent=draft;
    node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,data:draft}));
  },draft);
  await select(field,true);
  const expected={focused:true,text:draft,contained:true,anchor:12,focus:4};
  await page.getByRole('button',{name:'Expand table',exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
  const moved=await literal(page,'[data-convert-dialog]');
  expect(await moved.evaluate((node,original)=>node===original,original)).toBe(true);
  await moved.focus();await settle(page);expect(await selection(moved)).toEqual(expected);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
  await page.getByRole('button',{name:'Close expanded review',exact:true}).evaluate(button=>(button as HTMLButtonElement).click());
  const returned=await literal(page);
  expect(await returned.evaluate((node,original)=>node===original,original)).toBe(true);
  await returned.focus();await settle(page);expect(await selection(returned)).toEqual(expected);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(before);
  const source=page.getByRole('textbox',{name:'Nutrition response',exact:true});
  if(!await source.isVisible())await page.locator('[data-convert-source-panel]>summary').click();
  await source.fill(withType('Returned type')+'\nPending paste');await durable(page);
  const pending=await page.evaluate(()=>window.converterPolish.read()),errors=await page.evaluate(()=>window.converterPolish.readErrors());
  await returned.evaluate(node=>node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:node.textContent??''})));
  await settle(page);
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toEqual([
    ...errors,'The returned Type review row changed or is no longer editable. Reopen the current review before editing.',
  ]);
  await expect(returned).toHaveText(draft);await expect(add(page)).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(pending);
  await page.getByRole('button',{name:'Process table',exact:true}).focus();await settle(page);
  await page.evaluate(()=>window.converterPolish.sourceChanged());await settle(page);
  const retained=await literal(page);
  expect(await retained.evaluate((node,original)=>node===original,original)).toBe(true);
  await expect(retained).toHaveText(draft);
  const afterRender=await page.evaluate(()=>window.converterPolish.read());
  expect(afterRender.converter).toEqual(pending.converter);
  expect(afterRender.book).toEqual({...pending.book,revision:pending.book.revision+1});
  expect(afterRender.receipts).toEqual([]);expect(afterRender.imports).toEqual([]);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:0});
  await process(page,withType('Returned type'));
  const fresh=await literal(page);
  expect(await fresh.evaluate((node,original)=>node===original,original)).toBe(false);
  await fresh.fill('Explicit literal retry');await durable(page);
  const retried=await page.evaluate(()=>window.converterPolish.read());
  expect(retried.converter.standalone!.rows[0].type).toBe('Explicit literal retry');
  expect(retried.converter.standalone!.types).toEqual(before.converter.standalone!.types);
  expect(retried.converter.standalone!.typeSelections).toEqual(before.converter.standalone!.typeSelections);
  expect(retried.book).toEqual(afterRender.book);expect(retried.receipts).toEqual([]);expect(retried.imports).toEqual([]);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(await literal(page)).toHaveText('Explicit literal retry');
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(retried);
  const successful=await literal(page),composedRaw='Protein: 123.987654 composed literal';
  const successfulErrors=await page.evaluate(()=>window.converterPolish.readErrors());
  const successfulCounts=await page.evaluate(()=>window.converterPolish.counts());
  expect(successfulCounts).toEqual({applyCalls:0,importCalls:0});
  expect(retried.converter.paste).toBeUndefined();
  await successful.focus();
  await successful.evaluate((node,raw)=>{
    node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    node.textContent=raw;
    node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,data:raw}));
  },composedRaw);
  await expect(successful).toHaveText(composedRaw);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(retried);
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toEqual(successfulErrors);
  await successful.evaluate(node=>node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:node.textContent??''})));
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone!.rows[0].type)).toBe(composedRaw);
  await durable(page);
  const composed=await page.evaluate(()=>window.converterPolish.read());
  expect(composed.converter.standalone!.rows).toEqual(retried.converter.standalone!.rows.map((row,index)=>index===0?{...row,type:composedRaw}:row));
  expect(composed.converter.standalone!.types).toEqual(retried.converter.standalone!.types);
  expect(composed.converter.standalone!.typeSelections).toEqual(retried.converter.standalone!.typeSelections);
  expect(composed.book).toEqual(retried.book);
  expect(composed.receipts).toEqual(retried.receipts);expect(composed.imports).toEqual(retried.imports);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual(successfulCounts);
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toEqual(successfulErrors);
  await page.getByRole('button',{name:'Process table',exact:true}).focus();await settle(page);
  await expect(successful).toHaveText(composedRaw);
  await successful.focus();await settle(page);await expect(successful).toHaveText(composedRaw);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(composed);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(await literal(page)).toHaveText(composedRaw);
  expect(await page.evaluate(()=>window.converterPolish.read())).toEqual(composed);
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toEqual(successfulErrors);
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual(successfulCounts);
});
