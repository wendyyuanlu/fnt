import {expect,test,type Locator,type Page} from '@playwright/test';
import type {} from './converter-polish';
import type {Workbook} from '../../src/model';
import {readFileSync} from 'node:fs';
import {env} from 'node:process';

const plain='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Weight (g),Amount,Unit\nSoup (vegetables),100,4,2,18,0,45,120,,\nRice and tofu,200,8,3,35,1,80,150,,';
const inline=(page:Page)=>page.locator('[data-convert-table-content]');
const add=(page:Page)=>page.locator('[data-convert="apply"]');
async function activate(control:Locator){if(test.info().project.use.hasTouch)await control.tap();else await control.click();}
async function choose(page:Page,name:string,option:string){
  await activate(page.getByRole('combobox',{name,exact:true}));
  await activate(page.getByRole('option',{name:option,exact:true}));
}
async function process(page:Page,raw=plain){
  const source=page.getByRole('textbox',{name:'Nutrition response',exact:true});
  if(!await source.isVisible())await page.locator('[data-convert-source-panel]>summary').click();
  await source.fill(raw);await activate(page.getByRole('button',{name:'Process table',exact:true}));
}
async function fixture(page:Page,linkedOnly=false){
  await page.goto('/tests/browser/converter-polish.html?embedded=1'+(linkedOnly?'&linked-only':''));
  await page.waitForFunction(()=>!!window.converterPolish);
}
async function standalone(page:Page,target:'master'|'ingredients'='ingredients'){
  await process(page);
  await choose(page,'New table destination',target==='master'?'Master - Synthetic Master':'Ingredients');
  if(target==='master'){
    await page.getByLabel('Master date',{exact:true}).fill('2023-03-16');
  }
}
async function trackedResponse(page:Page,returnedDraftQuantity=false){
  return page.evaluate(returnedDraftQuantity=>{
    const batch=window.converterPolish.read().book.foodCapture!.builder!;
    return`Batch ID: ${batch.id}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\n`+
      batch.items.filter(item=>item.selected).map(item=>`${item.id},${item.name.replaceAll(',','')},70,1,2,12,0,10,${item.kind==='ingredient'?'25,1,each':returnedDraftQuantity&&item.kind==='draft'?'75,3,each':',,'}`).join('\n');
  },returnedDraftQuantity);
}
for(const kind of ['master','ingredients'] as const)test(`independent quantity fields do not block ${kind} table Add and persist after reload`,async({page},info)=>{
  await page.setViewportSize({width:info.project.use.hasTouch?390:1365,height:770});
  await fixture(page);
  const raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Weight (g),Amount,Unit\nSynthetic amount only,100,4,2,18,0,45,120,4,\nSynthetic unit only,100,4,2,18,0,45,120,,portion\nSynthetic grams only,100,4,2,18,0,45,120,,';
  await process(page,raw);await choose(page,'New table destination',kind==='master'?'Master - Synthetic Master':'Ingredients');
  if(kind==='master')await page.getByLabel('Master date',{exact:true}).fill('2023-03-16');
  const before=await page.evaluate(()=>window.converterPolish.read());
  await expect(add(page)).toBeEnabled();
  await page.screenshot({path:info.outputPath('independent-quantity-enabled-product.png'),fullPage:false});
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  const after=await page.evaluate(()=>window.converterPolish.read());
  expect(after.imports).toHaveLength(before.imports.length+1);
  expect(after.imports.at(-1)!.entries.map(entry=>({weight:entry.values.weight,amount:entry.values.amount,unit:entry.values.unit}))).toEqual([
    {weight:'120',amount:'4',unit:''},{weight:'120',amount:'',unit:'portion'},{weight:'120',amount:'',unit:''}
  ]);
  expect(after.converter.standalone!.rows).toEqual(before.converter.standalone!.rows);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect((await page.evaluate(()=>window.converterPolish.read())).imports).toEqual(after.imports);
  await expect(add(page)).toBeDisabled();
  await page.screenshot({path:info.outputPath('independent-quantity-saved-product.png'),fullPage:false});
});
test(env.FNT_QUANTITY_CAPTURE_BASELINE==='1'?'baseline returned Draft quantity approval is hidden under collapsed IDs':'returned Draft quantity approval stays visible outside collapsed IDs without changing quantities',async({page},info)=>{
  await fixture(page);await process(page,await trackedResponse(page,true));
  const before=await page.evaluate(()=>window.converterPolish.read()),item=before.book.foodCapture!.builder!.items.find(item=>item.kind==='draft');
  if(!item||item.kind!=='draft')throw Error('The captured Draft fixture is missing.');
  const row=before.converter.rows.find(row=>row.id===item.id)!;
  expect(row).toMatchObject({weight:'75',amount:'3',unit:'each'});
  await expect(add(page)).toBeDisabled();
  await expect(page.locator('[data-convert-status]')).toContainText('Draft response Grams, Amount and Unit must be blank unless explicitly reviewed.');
  const identities=page.locator('[data-convert-identities]');
  await expect(identities).not.toHaveAttribute('open','');
  if(env.FNT_QUANTITY_CAPTURE_BASELINE==='1'){
    const hidden=identities.locator(`[data-review-id="${item.id}"][data-review-choice="quantityAcknowledged"]`);
    await expect(hidden).toHaveCount(1);await expect(hidden).toBeHidden();
    await page.locator('[data-convert-status]').scrollIntoViewIfNeeded();
    await page.screenshot({path:info.outputPath('returned-quantity-approval-before-product.png'),fullPage:false});
    await info.attach('baseline-hidden-quantity-approval',{body:JSON.stringify({row,item,idsCollapsed:true,addDisabled:true}),contentType:'application/json'});
    return;
  }
  const approvals=page.locator('[data-quantity-approvals]'),approval=approvals.locator(`[data-review-id="${item.id}"]`);
  await expect(approval).toBeVisible();
  await expect(identities.locator('[data-review-choice="quantityAcknowledged"]')).toHaveCount(0);
  await approval.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('returned-quantity-approval-product.png'),fullPage:false});
  const originalControl=await approval.elementHandle();
  await activate(approval);await expect(add(page)).toBeEnabled();
  expect(await originalControl!.evaluate(input=>input===document.activeElement&&input.isConnected)).toBe(true);
  await page.screenshot({path:info.outputPath('returned-quantity-approved-product.png'),fullPage:false});
  const checked=await page.evaluate(()=>window.converterPolish.read());
  expect(checked.converter.rows).toEqual(before.converter.rows);
  expect(checked.book.foodCapture!.foods).toEqual(before.book.foodCapture!.foods);
  expect(checked.book.foodCapture!.builder!.items).toEqual(before.book.foodCapture!.builder!.items);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(approval).toBeChecked();await expect(approval).toBeVisible();
  await expect(identities).not.toHaveAttribute('open','');
  await activate(approval);await expect(add(page)).toBeDisabled();
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.rows).toEqual(before.converter.rows);
  await activate(approval);await expect(add(page)).toBeEnabled();
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  await page.screenshot({path:info.outputPath('returned-quantity-added-product.png'),fullPage:false});
  const after=await page.evaluate(()=>window.converterPolish.read());
  expect(after.receipts).toHaveLength(1);
  expect(after.receipts[0].entries.find(entry=>entry.item===item.id)!.values).toMatchObject({weight:'75',amount:'3',unit:'each'});
  expect(after.book.foodCapture!.builder!.items).toEqual(before.book.foodCapture!.builder!.items);
  await info.attach('approved-quantity-conservation',{body:JSON.stringify({before:before.converter.rows,after:after.converter.rows,capturedBefore:before.book.foodCapture!.builder!.items,capturedAfter:after.book.foodCapture!.builder!.items,receipts:after.receipts}),contentType:'application/json'});
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(add(page)).toBeDisabled();
  expect((await page.evaluate(()=>window.converterPolish.read())).receipts).toHaveLength(1);
});
test('indexed overwrite groups rebuild after linked selection and Ingredient reference changes',async({page})=>{
  await fixture(page);await process(page,await trackedResponse(page));await expect(add(page)).toBeEnabled();
  const actual=await page.evaluate(async()=>{
    const previewPath='/src/import-table-preview.ts',applyPath='/src/nutrition-apply.ts',converterPath='/src/nutrition-converter.ts';
    const {mountImportTablePreview}=await import(/* @vite-ignore */previewPath) as typeof import('../../src/import-table-preview');
    const {prepareNutritionApply}=await import(/* @vite-ignore */applyPath) as typeof import('../../src/nutrition-apply');
    const {importTableReview}=await import(/* @vite-ignore */converterPath) as typeof import('../../src/nutrition-converter');
    const saved=window.converterPolish.read(),book=saved.book,state=saved.converter,batch=book.foodCapture!.builder!;
    const result=prepareNutritionApply(book,batch,importTableReview(state,batch),saved.receipts);
    const ingredient=result.receipt.entries.find(entry=>entry.kind==='ingredient'),master=result.receipt.entries.find(entry=>entry.kind==='draft');
    const intent=batch.linkedIntents?.[0];
    if(!ingredient||!master||!intent)throw Error('Missing synthetic overwrite fixtures.');
    const table=book.tables.find(table=>table.id===ingredient.target.table)!,sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
    const otherRow=sheet.rows.find(row=>row.id!==table.header&&!table.rows.includes(row.id));
    if(!otherRow)throw Error('Missing second synthetic Ingredient row.');
    table.rows.push(otherRow.id);
    const first={...ingredient,key:'overwrite-parent-a',type:''},second={...ingredient,key:'overwrite-parent-b',type:'',target:{...ingredient.target,row:otherRow.id}};
    const child=(key:string,reference:typeof ingredient.target)=>({
      key,kind:'linked' as const,target:master.target,source:{...intent,key,ingredient:{...reference}},
      values:{food:key,weight:'50',amount:'2',unit:'each'},
    });
    const firstChild=child('overwrite-child-a1',first.target),secondChild=child('overwrite-child-a2',first.target),otherChild=child('overwrite-child-b',second.target);
    result.receipt.entries=[first,second,secondChild,otherChild,firstChild];
    state.preview={
      [first.key]:{reference:{weight:'50'}},[second.key]:{reference:{weight:'60'}},
      [firstChild.key]:{overwriteMaster:true},[otherChild.key]:{overwriteMaster:true},
    };
    const root=document.createElement('section'),errors:string[]=[];
    root.innerHTML='<button type="button" data-convert="apply">Add to table</button>';document.body.append(root);
    const unexpected=()=>{throw Error('Unexpected overwrite-fixture editor action.');};
    const preview=mountImportTablePreview({
      book:()=>book,state:()=>state,change:async()=>{},apply:async()=>{},
      error:error=>errors.push(String(error)),
    },{
      root,state:()=>state,changed:()=>preview.update({kind:'tracked',result},state),resize:()=>{},
      rowEditor:()=>unexpected,rowReader:()=>({current:()=>true,value:()=>''}),
      linkedEditor:()=>unexpected,linkedReader:(_key,values)=>({current:()=>true,value:field=>values()[field==='name'?'food':field as keyof ReturnType<typeof values>]??''}),
      literalType:()=>({current:()=>true,value:()=>'',set:unexpected}),pendingChanged:unexpected,selectType:unexpected,
    });
    root.prepend(preview.element);
    const checkbox=(key:string,grid='ingredients')=>{
      const input=root.querySelector<HTMLInputElement>(`[data-${grid}] [data-row="${key}"] [data-overwrite]`);
      if(!input)throw Error(`Missing overwrite control ${key}.`);
      return input;
    };
    const read=(key:string,grid?:string)=>{
      const input=checkbox(key,grid);
      return{disabled:input.disabled,checked:input.checked,indeterminate:input.indeterminate};
    };
    try{
      preview.update({kind:'tracked',result},state);
      const initial={first:read(first.key),second:read(second.key)};
      checkbox(first.key).click();
      const grouped=[firstChild,secondChild,otherChild].map(entry=>!!state.preview?.[entry.key]?.overwriteMaster);
      firstChild.source.ingredient={...second.target};
      result.receipt.entries=[first,second,otherChild,firstChild];
      state.preview![firstChild.key]={overwriteMaster:false};state.preview![secondChild.key]={overwriteMaster:false};
      preview.update({kind:'tracked',result},state);
      const regrouped={first:read(first.key),second:read(second.key)};
      checkbox(second.key).click();
      const selected=[firstChild,secondChild,otherChild].map(entry=>!!state.preview?.[entry.key]?.overwriteMaster);
      [first.target,second.target]=[second.target,first.target];
      preview.update({kind:'tracked',result},state);
      const rebound={first:read(first.key),second:read(second.key)};
      result.receipt.entries=[first,second];preview.update({kind:'tracked',result},state);
      const empty={first:read(first.key),second:read(second.key)};
      state.preview![master.key]={ingredient:true,reference:{weight:'90'},overwriteMaster:true};
      result.receipt.entries=[master];preview.update({kind:'tracked',result},state);
      return{initial,grouped,regrouped,selected,rebound,empty,singleton:read(master.key,'master'),errors};
    }finally{preview.dispose();root.remove();}
  });
  const mixed={disabled:false,checked:false,indeterminate:true},checked={disabled:false,checked:true,indeterminate:false};
  const empty={disabled:true,checked:false,indeterminate:false};
  expect(actual).toEqual({
    initial:{first:mixed,second:checked},grouped:[true,true,true],
    regrouped:{first:empty,second:mixed},selected:[true,false,true],
    rebound:{first:checked,second:empty},empty:{first:empty,second:empty},singleton:checked,errors:[],
  });
});
test('expanded review edits Draft Grams Amount and Unit and preserves edits through close reload and apply',async({page},info)=>{
  await fixture(page);await process(page,await trackedResponse(page));await expect(add(page)).toBeEnabled();
  const before=await page.evaluate(()=>window.converterPolish.read()),item=before.book.foodCapture!.builder!.items.find(item=>item.kind==='draft');
  if(!item||item.kind!=='draft')throw Error('The captured Draft fixture is missing.');
  const name=before.converter.rows.find(row=>row.id===item.id)!.name;
  await activate(page.getByRole('button',{name:'Expand table',exact:true}));
  const dialog=page.locator('[data-convert-dialog]');
  for(const [field,value]of [['Amount','3'],['Unit','each'],['Grams','75']]){
    const editor=dialog.getByRole('textbox',{name:`${field} for ${name}`,exact:true});
    await expect(editor).toHaveAttribute('contenteditable','plaintext-only');
    await editor.fill(value);await editor.press('Tab');
    if(field==='Amount'){
      const state=await page.evaluate(()=>window.converterPolish.read()),row=state.converter.rows.find(row=>row.id===item.id)!;
      expect(row.weight).toBe(item.values.weight??'');expect(row.unit).toBe(item.values.unit??'');
      expect(row.amount).toBe('3');
    }
  }
  const calories=dialog.getByRole('textbox',{name:`Calories (kcal) for ${name}`,exact:true});
  await calories.fill('77');await calories.press('Tab');
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.choices[item.id].quantityAcknowledged).toBe(true);
  await dialog.getByRole('textbox',{name:`Unit for ${name}`,exact:true}).scrollIntoViewIfNeeded();
  await expect(dialog.getByRole('textbox',{name:`Unit for ${name}`,exact:true})).toBeVisible();
  await page.screenshot({path:info.outputPath('review-serving-editable-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Close expanded review',exact:true}));
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(inline(page).getByRole('textbox',{name:`Grams for ${name}`,exact:true})).toHaveText('75');
  await expect(inline(page).getByRole('textbox',{name:`Amount for ${name}`,exact:true})).toHaveText('3');
  await expect(inline(page).getByRole('textbox',{name:`Unit for ${name}`,exact:true})).toHaveText('each');
  await expect(add(page)).toBeEnabled();await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  const after=await page.evaluate(()=>window.converterPolish.read()),entry=after.receipts[0].entries.find(entry=>entry.item===item.id)!;
  expect(entry.values).toMatchObject({weight:'75',amount:'3',unit:'each'});
  expect(entry.originalDraft?.values).toEqual(before.book.foodCapture!.foods.find(food=>food.id===item.source.row)!.values);
  expect(after.book.foodCapture!.builder!.items.find(candidate=>candidate.id===item.id)!.values).toEqual(item.values);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);await expect(add(page)).toBeDisabled();
  expect((await page.evaluate(()=>window.converterPolish.read())).receipts).toHaveLength(1);
});
test('restored collapsed review measures mounted columns like the expanded grid instead of hidden content',async({page},info)=>{
  await fixture(page);await standalone(page);await expect(add(page)).toBeEnabled();
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  const grid=inline(page).locator('[data-ingredients]'),table=grid.locator('table');
  await expect.poll(()=>table.locator('thead th').evaluateAll(cells=>cells.every(cell=>{
    const range=document.createRange();range.selectNodeContents(cell);
    const style=getComputedStyle(cell),padding=parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+parseFloat(style.borderLeftWidth)+parseFloat(style.borderRightWidth);
    const expected=cell.classList.contains('row-identity')?Math.min((cell.closest('.entry-grid') as HTMLElement).clientWidth*.45,range.getBoundingClientRect().width+padding):Math.min(160,range.getBoundingClientRect().width+padding);
    return cell.getBoundingClientRect().width>=expected-1;
  }))).toBe(true);
  const collapsed=await table.locator('thead th').evaluateAll(cells=>cells.map(cell=>cell.getBoundingClientRect().width));
  await page.screenshot({path:info.outputPath('restored-collapsed-measured-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Expand table',exact:true}));
  const expanded=page.locator('[data-convert-dialog] [data-ingredients] table');
  await expect(expanded).toBeVisible();
  const widths=await expanded.locator('thead th').evaluateAll(cells=>cells.map(cell=>cell.getBoundingClientRect().width));
  expect(widths).toHaveLength(collapsed.length);
  for(let index=1;index<widths.length;index++)expect(Math.abs(widths[index]-collapsed[index])).toBeLessThan(1);
  await page.screenshot({path:info.outputPath('expanded-measured-comparison-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Close expanded review',exact:true}));
  await expect(table).toBeVisible();
  expect(await table.locator('thead th').evaluateAll(cells=>cells.map(cell=>cell.getBoundingClientRect().width))).toEqual(widths);
  const editor=grid.locator('[data-response-key][data-field="calories"]').first();
  await editor.fill('123');
  const viewport=page.viewportSize()!;
  await page.setViewportSize({width:viewport.width-20,height:viewport.height});
  await expect(editor).toBeFocused();await expect(editor).toHaveText('123');
  await editor.press('Tab');
  await page.setViewportSize(viewport);
  await expect(add(page)).toBeEnabled();
});
test('requested day filters default to Needs nutrition and select all matching dates',async({page},info)=>{
  await fixture(page);
  const labels=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
    const {Engine}=await load('formula') as typeof import('../../src/formula');
    const {newNutritionBatch,nutrients}=await load('food-capture') as typeof import('../../src/food-capture');
    const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const {displayPanelDate}=await load('dates') as typeof import('../../src/dates');
    const fixturePath='/tests/converter-polish-fixture.ts';
    const {syntheticConverterBook}=await import(/* @vite-ignore */fixturePath) as typeof import('../converter-polish-fixture');
    const book=syntheticConverterBook(),data=book.foodCapture!;
    data.foods.push({id:'missing-next',date:45001,mode:'single',values:{food:'Missing next day'},parts:[],photos:[]},
      {id:'complete-next',date:45002,mode:'single',values:{food:'Complete next day',...Object.fromEntries(nutrients.map(field=>[field,'0']))},parts:[],photos:[]});
    const batch=newNutritionBatch(book,[45000],'Synthetic day filter');batch.multiDay=true;batch.selectOpen=true;
    data.builder=batch;
    let version=0,state=newConverterState(batch.id);
    const errors:string[]=[],unsupported=()=>{throw Error('Unexpected day-filter fixture action.');};
    const panel=mountNutritionPanel({
      book:()=>book,engine:()=>new Engine(book),sourceVersion:()=>version,
      converter:{book:()=>book,state:()=>state,stage:next=>{state=structuredClone(next);},change:async next=>{state=structuredClone(next);},apply:async()=>{unsupported();},error:error=>errors.push(String(error))},
      write:(_label,_paths,change)=>{change();version++;return true;},
      days:selected=>{batch.days=[...selected];version++;panel.element.dataset.selectedDays=JSON.stringify(selected);return true;},
      checkNew:unsupported,generate:async()=>{unsupported();},flush:async()=>{},reset:unsupported,back:unsupported,close:unsupported,
      exportNames:unsupported,importNames:async()=>{unsupported();},versions:unsupported,saveNames:async()=>{unsupported();},
      error:error=>{errors.push(String(error));panel.element.dataset.errors=JSON.stringify(errors);},
    });
    document.body.replaceChildren(panel.element);panel.refresh();
    return[45000,45001,45002].map(day=>displayPanelDate(day)!);
  });
  const panel=page.locator('[data-nutrition-flow="master"]');
  await activate(page.getByRole('combobox',{name:'Choose nutrition dates',exact:true}));
  const popup=page.getByLabel('Nutrition dates dropdown',{exact:true}),search=page.getByRole('searchbox',{name:'Search nutrition dates',exact:true});
  await page.screenshot({path:info.outputPath('day-filter-open-product.png'),fullPage:false});
  await expect(popup.getByRole('button',{name:'Needs nutrition',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(popup.getByRole('option')).toHaveCount(2);
  const all=popup.getByRole('button',{name:'All available days',exact:true});
  expect(await all.evaluate(button=>button.previousElementSibling?.getAttribute('aria-label'))).toBe('Search nutrition dates');
  await search.fill(labels[1]);await activate(all);
  await expect(panel).toHaveAttribute('data-selected-days','[45001]');
  await activate(popup.getByRole('button',{name:'All',exact:true}));
  await expect(search).toHaveValue(labels[1]);
  await search.fill('');await expect(popup.getByRole('option')).toHaveCount(3);
  await activate(all);await expect(panel).toHaveAttribute('data-selected-days','[45002,45001,45000]');
  await activate(popup.getByRole('button',{name:'Needs nutrition',exact:true}));
  await activate(all);await expect(panel).toHaveAttribute('data-selected-days','[45001,45000]');
  await search.fill('no matching day');await expect(all).toBeDisabled();
  await search.fill('');await popup.press('Escape');
  await expect(panel).not.toHaveAttribute('data-errors');
  await page.screenshot({path:info.outputPath('day-filter-product.png'),fullPage:false});
});
test('Copy photo prompt uses the shared template above Paste table and reports clipboard failures',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);await fixture(page);
  const copy=page.getByRole('button',{name:'Copy photo prompt',exact:true}),paste=page.locator('[data-convert-source-panel]>summary');
  await expect(copy).toBeVisible();
  const buttonBox=await copy.boundingBox(),pasteBox=await paste.boundingBox();
  expect(buttonBox!.y+buttonBox!.height).toBeLessThanOrEqual(pasteBox!.y);
  await activate(copy);
  await expect(page.locator('[data-photo-copy-status]')).toHaveText('Photo prompt copied.');
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(readFileSync(new URL('../../src/nutrition-photos-prompt.txt',import.meta.url),'utf8'));
  await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('Synthetic clipboard denial');};});
  await activate(copy);
  await expect(page.locator('[data-photo-copy-status]')).toHaveText('Photo prompt could not be copied.');
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toContain('Copy photo prompt failed: Synthetic clipboard denial.');
});
test('regenerated logged subset corrects the same row, preserves audit history and survives reload without duplicate apply',async({page})=>{
  await fixture(page);const raw=await trackedResponse(page);
  await process(page,raw);await expect(add(page)).toBeEnabled();await activate(add(page));
  await expect(add(page)).toHaveText('Added to table');
  const original=await page.evaluate(()=>window.converterPolish.read());
  const item=original.book.foodCapture!.builder!.items.find(item=>item.kind==='logged')!;
  if(item.kind!=='logged')throw Error('Missing synthetic logged request');
  const originalRows=original.book.tables.map(table=>({id:table.id,rows:table.rows}));
  const data=raw.split('\n').find(line=>line.startsWith(item.id+','))!.split(',');
  data[1]='Regenerated logged meal';data[2]='95';
  const corrected=[...raw.split('\n').slice(0,2),data.join(',')].join('\n');
  await page.evaluate(()=>window.converterPolish.captureEditor(0));
  await process(page,corrected);
  const staged=await page.evaluate(()=>window.converterPolish.read());
  expect(staged.converter.batch).not.toBe(original.converter.batch);expect(staged.converter.rows).toHaveLength(1);
  expect(await page.evaluate(()=>{try{window.converterPolish.editCaptured('calories','999');return false;}catch{return true;}})).toBe(true);
  await expect(page.locator('input[data-review-choice="overwrite"]')).toHaveCount(0);
  await expect(add(page)).toBeEnabled();
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);await expect(add(page)).toBeEnabled();
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.book.tables.map(table=>({id:table.id,rows:table.rows}))).toEqual(originalRows);
  expect(applied.receipts).toHaveLength(2);expect(applied.receipts[1].entries).toHaveLength(1);
  expect(applied.receipts[1].entries[0].target).toEqual({table:item.source.table,row:item.source.row});
  expect(applied.receipts[1].entries[0].values.calories).toBe('95');
  await process(page,corrected);expect((await page.evaluate(()=>window.converterPolish.read())).converter.batch).toBe(staged.converter.batch);
  expect((await page.evaluate(()=>window.converterPolish.read())).receipts).toHaveLength(2);
  await page.evaluate(()=>window.converterPolish.undo());
  expect((await page.evaluate(()=>window.converterPolish.read())).receipts).toHaveLength(1);
});
for(const mode of ['Tracked IDs','New entries']){
  test(`${mode} awaits processing without a prerequisite alert and preserves genuine failures`,async({page},info)=>{
    await fixture(page);
    await expect(page.getByRole('combobox',{name:'Mode',exact:true})).toHaveCount(0);
    const source=page.getByRole('textbox',{name:'Nutrition response',exact:true}),error=page.locator('[data-convert-error]');
    const raw=mode==='Tracked IDs'?await trackedResponse(page):plain;
    await expect(error).toBeHidden();await expect(add(page)).toBeDisabled();
    await source.fill(raw);await expect(add(page)).toBeDisabled();
    await page.screenshot({path:info.outputPath('unprocessed-source-product.png'),fullPage:false});
    await expect(error).toBeHidden();
    await source.evaluate((node,text)=>{
      const input=node as HTMLTextAreaElement,clipboardData=new DataTransfer();
      input.setSelectionRange(0,input.value.length);
      clipboardData.setData('text/plain',text);clipboardData.setData('text/html','<table><tr><th>Food</th><th>Calories</th></tr><tr><td>Soup</td><td>100</td></tr></table>');
      input.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
    },raw);
    expect(await page.evaluate(()=>window.converterPolish.read().converter.paste?.html)).toContain('<table>');
    await expect(error).toBeHidden();await expect(add(page)).toBeDisabled();
    await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
    await expect(source).toHaveValue(raw);await expect(error).toBeHidden();await expect(add(page)).toBeDisabled();
    await process(page,raw);
    if(mode==='New entries')await choose(page,'New table destination','Ingredients');
    await expect(add(page)).toBeEnabled();
    await activate(page.locator('[data-convert-source-panel]>summary'));
    await source.fill(raw+'\n');await expect(add(page)).toBeDisabled();
    await page.screenshot({path:info.outputPath('replacement-source-product.png'),fullPage:false});
    await expect(error).toBeHidden();
    await process(page,raw);await expect(add(page)).toBeEnabled();
    await process(page,'not a nutrition table');
    await expect(error).toBeVisible();await expect(error).not.toBeEmpty();
    await expect(error).not.toContainText('Process the current');await expect(add(page)).toBeDisabled();
    await page.screenshot({path:info.outputPath('genuine-process-error-product.png'),fullPage:false});
  });
}
test('auto routing recognizes IDs without a Batch line after an ID-less review and survives reload',async({page})=>{
  await fixture(page);await standalone(page);await expect(add(page)).toBeEnabled();
  const raw=(await trackedResponse(page)).replace(/^Batch ID:.*\n/,'');
  await process(page,raw);
  await expect(add(page)).toBeEnabled();
  const saved=await page.evaluate(()=>window.converterPolish.read());
  expect(saved.converter.mode).toBe('tracked');
  expect(saved.converter.parsed!.batch).toBe(saved.book.foodCapture!.builder!.id);
  expect(saved.converter.raw).toBe(raw);
  await expect(page.getByRole('combobox',{name:'New table destination',exact:true})).toBeHidden();
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(add(page)).toBeEnabled();
  await expect(page.locator('[data-convert-error]')).toBeHidden();
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.imports).toHaveLength(0);expect(applied.receipts).toHaveLength(1);
  expect(applied.receipts[0].batch).toBe(saved.converter.batch);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(add(page)).toBeDisabled();
  expect((await page.evaluate(()=>window.converterPolish.read())).receipts).toHaveLength(1);
});
test('auto routing requires an explicit destination for ID-less tables and preserves tracked review',async({page})=>{
  await fixture(page);await process(page,await trackedResponse(page));await expect(add(page)).toBeEnabled();
  const before=await page.evaluate(()=>window.converterPolish.read());
  await process(page);await expect(add(page)).toBeDisabled();
  await expect(page.locator('[data-convert-error]')).toContainText('Choose Master or Ingredients explicitly');
  await expect(page.locator('[data-import-target]')).toHaveValue('');
  const changed=await page.evaluate(()=>window.converterPolish.read());
  expect(changed.converter.mode).toBe('untracked');expect(changed.converter.rows).toEqual(before.converter.rows);
  expect(changed.book.sheets).toEqual(before.book.sheets);expect(changed.book.tables).toEqual(before.book.tables);
  await choose(page,'New table destination','Master - Synthetic Master');await expect(add(page)).toBeDisabled();
  await page.getByLabel('Master date',{exact:true}).fill('2023-03-16');await expect(add(page)).toBeEnabled();
});
test('auto routing rejects unknown duplicate mixed and ambiguous IDs without new-row fallback',async({page})=>{
  await fixture(page);await standalone(page);await expect(add(page)).toBeEnabled();
  const valid=(await trackedResponse(page)).replace(/^Batch ID:.*\n/,''),lines=valid.split('\n'),cells=lines[1].split(',');
  const before=await page.evaluate(()=>window.converterPolish.read()),unknown=[...cells];unknown[0]='unknown-request-id';
  for(const [raw,error]of [
    [[lines[0],unknown.join(',')].join('\n'),'No captured nutrition request'],
    [[lines[0],lines[1],lines[1]].join('\n'),'Duplicate Item IDs'],
    [[lines[0],lines[1],['',...cells.slice(1)].join(',')].join('\n'),'Every tracked response row'],
  ]){
    await process(page,raw);await expect(add(page)).toBeDisabled();await expect(page.locator('[data-convert-error]')).toContainText(error);
  }
  await page.evaluate(()=>{
    const state=window.converterPolish.read(),original=state.book.foodCapture!.builder!,other={...structuredClone(original),id:'another-request'};
    state.book.foodCapture!.requestHistory=[{id:other.id,batch:other}];
    localStorage.setItem('fnt-converter-polish-synthetic-v1',JSON.stringify(state));
  });
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await process(page,valid);await expect(add(page)).toBeDisabled();
  await expect(page.locator('[data-convert-error]')).toContainText('more than one captured request');
  const after=await page.evaluate(()=>window.converterPolish.read());
  expect(after.converter.standalone!.rows).toEqual(before.converter.standalone!.rows);
  expect(after.book.sheets).toEqual(before.book.sheets);expect(after.book.tables).toEqual(before.book.tables);
  await process(page,`Batch ID: ${after.book.foodCapture!.builder!.id}\n${valid}`);await expect(add(page)).toBeEnabled();
});
test('auto routing processes a fresh ID-less paste after applied review and tracked switch without New table',async({page})=>{
  await fixture(page);await standalone(page);await expect(add(page)).toBeEnabled();
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  const applied=await page.evaluate(()=>window.converterPolish.read()),operation=applied.converter.standalone!.operation;
  await process(page,await trackedResponse(page));await expect(add(page)).toBeEnabled();
  const next=plain.replace('Soup (vegetables)','Next soup');
  await process(page,next);await expect(add(page)).toBeDisabled();
  await expect(page.locator('[data-convert-error]')).toContainText('Choose Master or Ingredients explicitly');
  const fresh=await page.evaluate(()=>window.converterPolish.read());
  expect(fresh.converter.standalone!.operation).not.toBe(operation);
  expect(fresh.converter.standalone!.target).toBeUndefined();
  expect(fresh.imports).toEqual(applied.imports);
  await choose(page,'New table destination','Ingredients');await expect(add(page)).toBeEnabled();
  await expect(page.locator('[data-convert-error]')).toBeHidden();
});

test('Gemini Markdown total headings process with missing Sugar left editable rather than copied from Fiber',async({page})=>{
  await fixture(page);
  const lines=(await trackedResponse(page)).split('\n').slice(1),header=lines[0].split(',').map(value=>value==='Fat'?'Total Fat (g)':value==='Carbs'?'Total Carbs (g)':value==='Sugar'?'Fiber (g)':value);
  const raw=`| ${header.join(' | ')} |\n| ${header.map(()=>'---').join(' | ')} |\n`+lines.slice(1).map(line=>'| '+line.split(',').join(' | ')+' |').join('\n');
  await process(page,raw);
  await expect(add(page)).toBeDisabled();
  await expect(page.locator('[data-convert-error]')).toContainText('sugar');
  const before=await page.evaluate(()=>window.converterPolish.read());
  expect(before.converter.rows.every(row=>row.sugar==='')).toBe(true);
  expect(before.converter.rows.every(row=>row.fat==='2'&&row.carbs==='12')).toBe(true);
  const sugars=inline(page).locator('[data-response-key][data-field="sugar"]');
  for(let index=0;index<await sugars.count();index++){await sugars.nth(index).fill('0');await sugars.nth(index).press('Tab');}
  await expect(add(page)).toBeEnabled();
});

test('intentional Ingredient replacements retain Item ID composition guards and accept later edits without approval',async({page},info)=>{
  await fixture(page);
  await page.evaluate(async()=>{
    const saved=window.converterPolish.read(),modelPath='/src/model.ts',foodPath='/src/food-capture.ts';
    const {setInput}=await import(/* @vite-ignore */modelPath) as typeof import('../../src/model');
    const {newNutritionBatch}=await import(/* @vite-ignore */foodPath) as typeof import('../../src/food-capture');
    const table=saved.book.tables[1],sheet=saved.book.sheets.find(sheet=>sheet.id===table.sheet)!;
    setInput(saved.book,sheet,table.rows[0],table.columns.find(column=>column.name==='Calories')!.column,'60');
    const batch=newNutritionBatch(saved.book,[45000],'Synthetic request');
    for(const item of batch.items)item.selected=item.kind==='ingredient';
    batch.generated=true;saved.book.foodCapture!.builder=batch;saved.converter.batch=batch.id;
    localStorage.setItem('fnt-converter-polish-synthetic-v1',JSON.stringify(saved));
  });
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  const raw=await trackedResponse(page),correct=await page.evaluate(()=>window.converterPolish.read().book.foodCapture!.builder!.items.find(item=>item.selected)!.id);
  await process(page,raw.replace(correct,'I99999'));await expect(add(page)).toBeDisabled();
  await expect(page.locator('[data-route-section],[data-convert-linked]')).toHaveCount(0);
  await activate(page.locator('[data-convert-identities]>summary'));
  const approve=page.getByRole('checkbox',{name:"Allow replacement of this request's existing nutrition values after review.",exact:true});
  await expect(approve).toHaveCount(0);
  const identity=page.getByRole('textbox',{name:'Row 1 Item ID',exact:true});
  const composing=await identity.evaluate((node,id)=>{
    const input=node as HTMLInputElement;input.focus();input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    input.value=id;input.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));
    return window.converterPolish.read().converter.rows[0].id;
  },correct);
  expect(composing).toBe('I99999');
  await identity.dispatchEvent('compositionend');
  await expect(identity).toHaveValue(correct);await expect(identity).toBeFocused();
  expect(await identity.evaluate(node=>(node as HTMLInputElement).selectionStart)).toBe(correct.length);
  await expect(approve).toHaveCount(0);await expect(add(page)).toBeEnabled();
  const choices=await page.evaluate(()=>window.converterPolish.read().converter.choices);
  expect(choices[correct]?.overwrite).toBeUndefined();expect(choices.I99999).toBeUndefined();
  const calories=inline(page).locator('[data-ingredients] [data-response-key][data-field="calories"]').first();
  await calories.fill('80');await calories.press('Tab');
  await expect(approve).toHaveCount(0);await expect(add(page)).toBeEnabled();
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.receipts).toHaveLength(1);
  expect(applied.receipts[0].entries[0]).toMatchObject({kind:'ingredient',values:{calories:'80'}});
  await page.screenshot({path:info.outputPath('intentional-ingredient-replacement-product.png'),fullPage:false});
});
async function seedApp(page:Page,restoredTracked=false,ingredientTypes?:string[],ingredientCalories?:number){
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async({restoredTracked,ingredientTypes,ingredientCalories})=>{
    const storePath='/src/storage.ts',fixturePath='/tests/converter-polish-fixture.ts',converterPath='/src/nutrition-converter.ts';
    const {Store}=await import(/* @vite-ignore */storePath) as typeof import('../../src/storage');
    const {syntheticConverterBook}=await import(/* @vite-ignore */fixturePath) as typeof import('../converter-polish-fixture');
    const {newConverterState}=await import(/* @vite-ignore */converterPath) as typeof import('../../src/nutrition-converter');
    const store=await Store.open();
    try{
      const state=(await store.load())!,book=syntheticConverterBook();book.id=state.book.id;book.revision=state.book.revision+1;
      if(ingredientTypes)book.sheets[1].validations[0].values=ingredientTypes;
      book.foodCapture!.converter=newConverterState(book.foodCapture!.builder!.id);
      if(restoredTracked){
        const foodPath='/src/food-capture.ts',tablePath='/src/nutrition-table.ts';
        const {newNutritionBatch}=await import(/* @vite-ignore */foodPath) as typeof import('../../src/food-capture');
        const {parseNutritionTable,mapNutritionTable}=await import(/* @vite-ignore */tablePath) as typeof import('../../src/nutrition-table');
        if(ingredientCalories!==undefined){
          const modelPath='/src/model.ts',{setInput}=await import(/* @vite-ignore */modelPath) as typeof import('../../src/model');
          const table=book.tables[1],sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
          setInput(book,sheet,table.rows[0],table.columns.find(column=>column.name==='Calories')!.column,String(ingredientCalories));
        }
        const linked=book.foodCapture!.foods.find(food=>food.ingredient)!;linked.values={food:linked.values.food};
        const batch=newNutritionBatch(book,[45000],'Synthetic request');
        for(const item of batch.items)item.selected=item.kind==='ingredient';
        batch.generated=true;book.foodCapture!.builder=batch;
        const converter=newConverterState(batch.id),raw=`Batch ID: ${batch.id}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\n`+
          batch.items.filter(item=>item.selected).map(item=>`${item.id},${item.name},70,1,2,12,0,10,25,1,each`).join('\n');
        converter.raw=raw;converter.processedRaw=raw;converter.parsed=parseNutritionTable(raw);converter.rows=mapNutritionTable(converter.parsed);
        converter.linkedChoices={[batch.linkedIntents![0].key]:{include:true}};
        converter.preview={[batch.linkedIntents![0].key]:{overwriteMaster:true}};
        book.foodCapture!.converter=converter;
      }
      await store.save(book,state.version,'Synthetic Import table integration');
    }finally{store.close();}
  },{restoredTracked,ingredientTypes,ingredientCalories});
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.getByRole('button',{name:'Synthetic Master',exact:true}).click();
  await activate(page.getByRole('navigation',{name:'Master logging',exact:true}).getByRole('button',{name:'Import table',exact:true}));
  await expect(page.getByRole('region',{name:'Import table',exact:true})).toBeVisible();
}
async function stored(page:Page){
  return page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book;}finally{store.close();}
  });
}
test('App intentionally replaces existing Ingredient nutrition without approval and persists one receipt across reload',async({page},info)=>{
  await seedApp(page,true,undefined,60);
  const panel=page.getByRole('region',{name:'Import table',exact:true}),apply=panel.locator('[data-convert="apply"]');
  await expect(panel.locator('[data-review-choice="overwrite"]')).toHaveCount(0);
  await expect(apply).toBeEnabled();
  const before=await stored(page),item=before.foodCapture!.builder!.items.find(item=>item.selected&&item.kind==='ingredient')!;
  if(item.kind!=='ingredient')throw Error('Missing captured Ingredient source.');
  await activate(apply);await expect(apply).toHaveText('Added to table');
  const after=await stored(page),receipt=after.foodCapture!.nutritionReceipts!.at(-1)!;
  const table=after.tables.find(table=>table.id===item.source.table)!,sheet=after.sheets.find(sheet=>sheet.id===table.sheet)!;
  const column=table.columns.find(column=>column.name==='Calories')!.column;
  expect(sheet.cells[`${item.source.row}:${column}`].value).toBe(70);
  expect(table.rows).toEqual(before.tables.find(candidate=>candidate.id===table.id)!.rows);
  expect(receipt.entries.find(entry=>entry.kind==='ingredient')).toMatchObject({target:{table:item.source.table,row:item.source.row},values:{calories:'70'}});
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  expect((await stored(page)).foodCapture!.nutritionReceipts!.map(entry=>entry.id)).toEqual(after.foodCapture!.nutritionReceipts!.map(entry=>entry.id));
  await page.getByRole('button',{name:'Synthetic Master',exact:true}).click();
  await activate(page.getByRole('navigation',{name:'Master logging',exact:true}).getByRole('button',{name:'Import table',exact:true}));
  await expect(apply).toHaveText('Added to table');
  await expect(panel.locator('[data-review-choice="overwrite"]')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('app-intentional-ingredient-replacement-product.png'),fullPage:false});
});
async function edit(control:Locator,text:string){await control.fill(text);await control.press('Tab');}
async function nativeImportOracle(page:Page,book:Workbook){
  return page.evaluate(async book=>{
  const path='/src/formula.ts',{Engine,scalar}=await import(/* @vite-ignore */path) as typeof import('../../src/formula');
  const receipt=book.foodCapture!.nutritionImports!.at(-1)!,addition=receipt.ingredientAdditions![0];
  const ingredient=book.tables.find(table=>table.id===addition.target.table)!,master=book.tables.find(table=>table.id===receipt.entries[0].target.table)!;
  const ingredientFields=book.foodCapture!.ingredientMappings.find(mapping=>mapping.table===ingredient.id)!.fields;
  const ingredientSheet=book.sheets.find(sheet=>sheet.id===ingredient.sheet)!,masterSheet=book.sheets.find(sheet=>sheet.id===master.sheet)!;
  const cell=(table:typeof master,sheet:typeof masterSheet,row:string,column:string)=>sheet.cells[`${row}:${table.columns.find(field=>field.id===column)!.column}`];
  const masterFields=masterSheet.mealLog!.fields;
  return{
    receipt:receipt.id,entries:receipt.entries.map(entry=>entry.values),
    type:cell(ingredient,ingredientSheet,addition.target.row,ingredientFields.type!).value,
    ingredientCalories:cell(ingredient,ingredientSheet,addition.target.row,ingredientFields.calories!).value,
    foodBinding:cell(master,masterSheet,receipt.entries[0].target.row,masterFields.food!).binding,
    expectedBinding:{...addition.target,column:ingredientFields.food},
    consumedWeight:cell(master,masterSheet,receipt.entries[0].target.row,masterFields.weight!).value,
    calculatedCalories:cell(master,masterSheet,receipt.entries[0].target.row,masterFields.calories!).formula,
    evaluatedCalories:scalar(new Engine(book).cell(masterSheet.id,receipt.entries[0].target.row,master.columns.find(field=>field.id===masterFields.calories)!.column)),
    riceCalories:cell(master,masterSheet,receipt.entries[1].target.row,masterFields.calories!).value,
    riceName:cell(master,masterSheet,receipt.entries[1].target.row,masterFields.food!).value,
  };
  },book);
}

test('photo-generated linked Premade is selected automatically and optional blank survives Add and reload',async({page},info)=>{
  await fixture(page);
  await page.evaluate(async()=>{
    const saved=window.converterPolish.read(),book=saved.book,sheet=book.sheets[1];
    const path='/src/formula.ts',{compile}=await import(/* @vite-ignore */path) as typeof import('../../src/formula');
    const model='/src/model.ts',{setInput}=await import(/* @vite-ignore */model) as typeof import('../../src/model');
    const table={id:'photo-type-options',name:'PhotoTypes',sheet:sheet.id,header:sheet.rows[0].id,rows:[sheet.rows[2].id],
      columns:[{id:'photo-type-name',name:'Type',column:sheet.columns[11].id}]};
    book.tables.push(table);setInput(book,sheet,table.rows[0],table.columns[0].column,"'Premade");
    delete sheet.validations[0].values;
    sheet.validations[0].source=JSON.stringify(compile('=PhotoTypes[Type]',book,sheet.id,book.tables[1].rows[0],sheet.columns[10].id));
    localStorage.setItem('fnt-converter-polish-synthetic-v1',JSON.stringify(saved));
  });
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await process(page,'Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit,Type\n"Photo sandwich",100,4,2,18,0,45,120,1,"each","premade"\n"Photo snack",70,1,2,12,0,10,25,1,"each",""');
  await choose(page,'New table destination','Ingredients');
  await expect(add(page)).toBeEnabled();
  const type=inline(page).getByRole('combobox',{name:'Type for Photo sandwich',exact:true});
  await expect(type).toContainText('Premade');await activate(type);
  await expect(page.getByRole('option',{name:'Premade',exact:true})).toHaveAttribute('aria-selected','true');
  await page.screenshot({path:info.outputPath('photo-type-linked-selected.png'),fullPage:false});
  await page.keyboard.press('Escape');await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  const applied=await page.evaluate(()=>window.converterPolish.read());
  expect(applied.imports[0].entries.map(entry=>entry.type)).toEqual(['Premade','']);
  const column=applied.book.tables[1].columns.find(column=>column.name==='Type')!.column;
  const cell=applied.book.sheets[1].cells[applied.imports[0].entries[0].target.row+':'+column];
  expect(cell.binding).toEqual({table:'photo-type-options',row:applied.book.tables[2].rows[0],column:'photo-type-name'});
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  expect((await page.evaluate(()=>window.converterPolish.read())).imports).toEqual(applied.imports);
  await page.screenshot({path:info.outputPath('photo-type-linked-and-blank-restored.png'),fullPage:false});
});
for(const html of ['<pre>Copied CSV</pre>','<p>Copied CSV</p>'])test(`rich clipboard ${html.slice(1,4)} without an HTML table processes its plain CSV`,async({page})=>{
  await fixture(page);
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).evaluate((element,{plain,html})=>{
    const clipboard=new DataTransfer();clipboard.setData('text/plain',plain);clipboard.setData('text/html',html);
    element.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clipboard,bubbles:true,cancelable:true}));
  },{plain,html});
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  await choose(page,'New table destination','Ingredients');await expect(add(page)).toBeEnabled();
  const state=await page.evaluate(()=>window.converterPolish.read().converter);
  expect(state.paste).toBeUndefined();expect(state.standalone!.raw).toBe(plain);
  expect(state.standalone!.rows.map(row=>row.weight)).toEqual(['120','150']);
});
const structuredClipboard='<table><tr><th>Food</th><th>Calories</th><th>Protein</th><th>Fat</th><th>Carbs</th><th>Sugar</th><th>Sodium</th><th>Weight (g)</th><th>Amount</th><th>Unit</th></tr><tr><td>HTML oatmeal</td><td>321</td><td>8</td><td>4</td><td>50</td><td>0</td><td>12</td><td>125</td><td></td><td></td></tr></table>';
for(const [kind,html,error] of [
  ['single',structuredClipboard,''],
  ['nested',`<table><tr><td>${structuredClipboard}</td></tr></table>`,'Copy exactly one HTML table'],
  ['multiple',structuredClipboard+structuredClipboard,'Copy exactly one HTML table'],
  ['merged',structuredClipboard.replace('<td>HTML oatmeal</td>','<td colspan="2">HTML oatmeal</td>'),'Merged HTML cells'],
] as const)test(`structured clipboard ${kind} table respects HTML priority and rejection`,async({page})=>{
  await fixture(page);
  await page.getByRole('textbox',{name:'Nutrition response',exact:true}).evaluate((element,{plain,html})=>{
    const clipboard=new DataTransfer();clipboard.setData('text/plain',plain);clipboard.setData('text/html',html);
    element.dispatchEvent(new ClipboardEvent('paste',{clipboardData:clipboard,bubbles:true,cancelable:true}));
  },{plain,html});
  await activate(page.getByRole('button',{name:'Process table',exact:true}));
  const state=await page.evaluate(()=>window.converterPolish.read().converter);
  if(error){
    await expect(page.locator('[data-convert-status]')).toContainText(error);
    await expect(add(page)).toBeDisabled();expect(state.standalone?.rows??[]).toEqual([]);
  }else{
    expect(state.standalone!.rows.map(row=>({name:row.name,weight:row.weight}))).toEqual([{name:'HTML oatmeal',weight:'125'}]);
    await choose(page,'New table destination','Ingredients');await expect(add(page)).toBeEnabled();
  }
});
for(const reference of [false,true])test(`current Ingredients Type supersedes stale legacy selection and preserves reference ${reference}`,async({page})=>{
  await fixture(page);await standalone(page);await choose(page,'Type for Soup (vegetables)','Homemade');
  await expect(add(page)).toBeEnabled();
  await page.evaluate(reference=>{
    const saved=window.converterPolish.read(),state=saved.converter.standalone!,selection=state.typeSelections![0]!;
    state.preview={[`${state.operation}:0`]:{typeSelection:{...selection,definition:'Stale dropdown definition'},...(reference?{reference:{weight:'55'}}:{})}};
    localStorage.setItem('fnt-converter-polish-synthetic-v1',JSON.stringify(saved));
  },reference);
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(add(page)).toBeDisabled();await choose(page,'Type for Soup (vegetables)','Packaged');
  await expect(add(page)).toBeEnabled();
  const state=await page.evaluate(()=>window.converterPolish.read().converter.standalone!);
  expect(state.typeSelections![0]!.value).toBe('Packaged');
  expect(state.preview).toEqual(reference?{[`${state.operation}:0`]:{reference:{weight:'55'}}}:undefined);
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  expect((await page.evaluate(()=>window.converterPolish.read())).imports[0].entries[0].type).toBe('Packaged');
});
test('native Ingredients Type choices, blank, reload and idempotent Add retain actual saved selections',async({page})=>{
  await fixture(page);await standalone(page);
  await choose(page,'Type for Soup (vegetables)','Homemade');
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone!.types[0])).toBe('Homemade');
  await expect(inline(page).getByRole('combobox',{name:'Type for Soup (vegetables)',exact:true})).toBeFocused();
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  await expect(inline(page).getByRole('combobox',{name:'Type for Soup (vegetables)',exact:true})).toContainText('Homemade');
  await choose(page,'Type for Soup (vegetables)','(Blank)');
  await expect(add(page)).toBeEnabled();await add(page).click();
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.standalone!.status)).toBe('applied');
  const receipt=await page.evaluate(()=>window.converterPolish.read().imports[0]);
  expect(receipt.entries).toHaveLength(2);expect(receipt.entries[0].type).toBe('');
  await expect(add(page)).toBeDisabled();expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:1});
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);await expect(add(page)).toBeDisabled();
});

test('checkbox rebuild preserves focus and grid scroll; Name blur canonicalizes without dropping original context',async({page})=>{
  await fixture(page);await standalone(page,'master');
  const expectCellPadding=async(root:Locator)=>{
    const horizontal=async(cell:Locator)=>cell.evaluate(node=>{
      const style=getComputedStyle(node);return[style.paddingLeft,style.paddingRight];
    });
    expect(await horizontal(root.locator('[data-master] td.entry-editor').first())).toEqual(['10px','10px']);
    expect(await horizontal(root.locator('[data-master] td.entry-check').first())).toEqual(['0px','0px']);
  };
  await expectCellPadding(inline(page));
  const ingredient=inline(page).getByRole('checkbox',{name:'Add Soup (vegetables) as Ingredient',exact:true});
  await ingredient.evaluate(node=>{node.closest('.entry-grid')!.scrollLeft=50;node.focus({preventScroll:true});});
  const left=await ingredient.evaluate(node=>node.closest('.entry-grid')!.scrollLeft);
  await ingredient.press('Space');await expect(ingredient).toBeChecked();await expect(ingredient).toBeFocused();
  expect(await ingredient.evaluate(node=>node.closest('.entry-grid')!.scrollLeft)).toBeCloseTo(left,0);
  await page.getByLabel('Remove description (OG name backed up in data, but hidden)',{exact:true}).check();
  const name=inline(page).locator('[data-master] [data-response-key][data-field="name"]').first();
  await name.fill('Reviewed soup (vegetables)');await expect(name).toBeFocused();await name.press('Tab');
  await expect(name).toHaveText('Reviewed soup');
  await expect(inline(page).locator('[data-master] [data-original]').first()).toHaveText('Soup (vegetables)');
  await page.getByRole('button',{name:'Expand table',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Review changes',exact:true});await expect(dialog).toBeVisible();
  await expectCellPadding(dialog);
  await expect(dialog.locator('[data-master] [data-response-key][data-field="name"]').first()).toHaveText('Reviewed soup');
  await expect(dialog).toHaveAttribute('aria-modal','false');
});

test('tracked Ingredient Name edits remain current through typing, blur and Add',async({page})=>{
  await fixture(page);await process(page,await trackedResponse(page));await expect(add(page)).toBeEnabled();
  const name=inline(page).locator('[data-ingredients] [data-response-key][data-field="name"]').first();
  const key=await name.getAttribute('data-response-key');
  await name.fill('Reviewed ingredient');
  await expect(add(page)).toBeEnabled();
  await name.press('End');await name.pressSequentially(' twice');await name.press('Tab');
  await expect(name).toHaveText('Reviewed ingredient twice');await expect(add(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toEqual([]);
  const state=await page.evaluate(()=>window.converterPolish.read());
  const ingredient=state.book.foodCapture!.builder!.items.find(item=>item.key===key)!;
  expect(state.converter.rows.find(row=>row.id===ingredient.id)!.name).toBe('Reviewed ingredient twice');
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toEqual([]);
});

test('tracked Ingredient Name edits rebind after preview-only incoming refresh',async({page})=>{
  await fixture(page);await process(page,await trackedResponse(page));await expect(add(page)).toBeEnabled();
  const name=inline(page).locator('[data-ingredients] [data-response-key][data-field="name"]').first();
  await name.fill('Reviewed ingredient');await expect(add(page)).toBeEnabled();
  await name.press('End');await name.press('ArrowLeft');
  const offset=await name.evaluate(()=>getSelection()?.anchorOffset),key=await name.getAttribute('data-response-key');
  await page.evaluate(async key=>{
    const next=window.converterPolish.read().converter;
    next.preview={...next.preview,[key!]:{...next.preview?.[key!],overwriteMaster:false}};
    await window.converterPolish.incomingReview(next);
  },key);
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toEqual([]);
  await expect(name).toBeFocused();
  expect(await name.evaluate(()=>getSelection()?.anchorOffset)).toBe(offset);
  await name.press('End');await name.pressSequentially(' twice');await name.press('Tab');
  await expect(name).toHaveText('Reviewed ingredient twice');await expect(add(page)).toBeEnabled();
  expect(await page.evaluate(()=>window.converterPolish.readErrors())).toEqual([]);
});

test('actual tracked typing does no synchronous workbook preparation and coalesces one preparation after pause',async({page})=>{
  await fixture(page);await process(page,await trackedResponse(page));await expect(add(page)).toBeEnabled();
  const calories=inline(page).locator('[data-ingredients] [data-response-key][data-field="calories"]').first();
  const result=await calories.evaluate(async node=>{
    const original=window.structuredClone;let clones=0;
    window.structuredClone=function<T>(value:T,options?:StructuredSerializeOptions):T{
      if(value&&typeof value==='object'&&'sheets'in value&&'tables'in value)clones++;
      return original(value,options);
    };
    try{
      node.focus();for(const value of ['7','71','712']){node.textContent=value;node.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:value.at(-1)}));}
      const immediate=clones,disabled=document.querySelector<HTMLButtonElement>('[data-convert="apply"]')!.disabled;
      await new Promise(resolve=>setTimeout(resolve,450));
      return{immediate,afterPause:clones,disabled,retained:document.activeElement===node&&node.isConnected};
    }finally{window.structuredClone=original;}
  });
  expect(result).toEqual({immediate:0,afterPause:1,disabled:true,retained:true});await expect(add(page)).toBeEnabled();
  await calories.press('ControlOrMeta+A');await calories.pressSequentially('123456');
  await calories.press('Home');await calories.press('ArrowRight');await calories.press('9');
  await expect(calories).toHaveText('1923456');await expect(add(page)).toBeEnabled();
  expect(await calories.evaluate(node=>({focused:document.activeElement===node,offset:getSelection()?.anchorOffset}))).toEqual({focused:true,offset:2});
  const composition=await calories.evaluate(node=>{
    let committed=0;const listener=(event:Event)=>{if(event instanceof InputEvent&&!event.isComposing)committed++;};
    node.addEventListener('input',listener);node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    node.textContent='321';node.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,data:'321'}));
    const before=window.converterPolish.read().converter.rows.find(row=>row.id===window.converterPolish.read().book.foodCapture!.builder!.items.find(item=>item.kind==='ingredient')!.id)!.calories;
    node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'321'}));node.removeEventListener('input',listener);
    return{before,committed,after:window.converterPolish.read().converter.rows.find(row=>row.id===window.converterPolish.read().book.foodCapture!.builder!.items.find(item=>item.kind==='ingredient')!.id)!.calories};
  });
  expect(composition).toEqual({before:'1923456',committed:1,after:'321'});
});

test('duplicate tracked IDs cannot route a response editor to the wrong row and remain correctable',async({page})=>{
  await fixture(page);const raw=await trackedResponse(page),lines=raw.split('\n'),id=lines[2].split(',')[0];
  lines[3]=lines[3].replace(/^[^,]+/,id);await process(page,lines.join('\n'));
  await expect(add(page)).toBeDisabled();await expect(page.locator('[data-convert-error]')).toContainText('Duplicate Item ID');
  await page.locator('[data-convert-identities]>summary').click();
  const correct=raw.split('\n')[3].split(',')[0];await page.getByLabel('Row 2 Item ID',{exact:true}).fill(correct);
  await expect(add(page)).toBeEnabled();
  const keys=await inline(page).locator('[data-ingredients] tbody>tr,[data-master] tbody>tr').evaluateAll(rows=>rows.map(row=>(row as HTMLElement).dataset.row));
  expect(new Set(keys).size).toBe(keys.length);
});

test('staged failed Add retains its failure, save-only Add retries once, and Undo restores the original workbook',async({page})=>{
  await fixture(page);await standalone(page);await expect(add(page)).toBeEnabled();
  const original=await page.evaluate(()=>window.converterPolish.read().book);
  await page.evaluate(()=>{window.converterPolish.stagedApply(true);window.converterPolish.fail(true);});await add(page).click();
  await expect(page.locator('[data-convert-error]')).toContainText('staged in memory but not saved');
  await expect(add(page)).toBeEnabled();await expect(add(page)).toHaveText('Add to table');
  const staged=await page.evaluate(()=>window.converterPolish.read());
  expect(staged.imports).toHaveLength(1);
  await page.evaluate(()=>window.converterPolish.fail(false));await activate(add(page));
  await expect(page.locator('[data-convert-error]')).toBeHidden();await expect(add(page)).toBeDisabled();
  expect(await page.evaluate(()=>window.converterPolish.counts())).toEqual({applyCalls:0,importCalls:1});
  expect((await page.evaluate(()=>window.converterPolish.read())).imports).toEqual(staged.imports);
  await page.evaluate(()=>window.converterPolish.undo());expect(await page.evaluate(()=>window.converterPolish.read().book)).toEqual(original);
});

test('all tracked IDs remain reachable beyond the first thirty correction rows',async({page})=>{
  await fixture(page);const raw=await trackedResponse(page),lines=raw.split('\n'),sample=lines[2].replace(/^[^,]+,/,'');
  await process(page,lines.slice(0,2).concat(Array.from({length:31},(_,index)=>`unknown-${index},${sample}`)).join('\n'));
  await page.locator('[data-convert-identities]>summary').click();
  await expect(page.getByRole('button',{name:'Next review rows',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Next review rows',exact:true}).click();
  await expect(page.getByLabel('Row 31 Item ID',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Previous review rows',exact:true})).toBeEnabled();
  await expect(add(page)).toBeDisabled();
});

test('captured linked Drafts do not create an import, warning or extra sections without a pasted response',async({page})=>{
  await fixture(page,true);
  const before=await page.evaluate(()=>window.converterPolish.read());
  await expect(add(page)).toBeDisabled();
  await expect(page.locator('[data-convert-error]')).toBeHidden();
  await expect(page.locator('[data-route-section],[data-convert-linked]')).toHaveCount(0);
  await expect(page.getByRole('heading',{name:'Write-back routes',exact:true})).toHaveCount(0);
  await page.evaluate(()=>window.converterPolish.sourceChanged());
  await expect(add(page)).toBeDisabled();
  const after=await page.evaluate(()=>window.converterPolish.read());
  expect(after.converter.linkedChoices).toEqual(before.converter.linkedChoices);
  expect(after.book.foodCapture!.foods).toEqual(before.book.foodCapture!.foods);
});

test('a restored unrelated linked Draft cannot block Ingredient response rows or become an extra write',async({page})=>{
  await fixture(page);
  await page.evaluate(async()=>{
    const saved=window.converterPolish.read(),path='/src/food-capture.ts';
    const {newNutritionBatch}=await import(/* @vite-ignore */path) as typeof import('../../src/food-capture');
    const linked=saved.book.foodCapture!.foods.find(food=>food.ingredient)!;
    linked.values={food:linked.values.food};
    const batch=newNutritionBatch(saved.book,[45000],'Synthetic request');
    for(const item of batch.items)item.selected=item.kind==='ingredient';
    batch.generated=true;saved.book.foodCapture!.builder=batch;
    saved.converter.batch=batch.id;
    saved.converter.linkedChoices={[batch.linkedIntents![0].key]:{include:true}};
    localStorage.setItem('fnt-converter-polish-synthetic-v1',JSON.stringify(saved));
  });
  await page.reload();await page.waitForFunction(()=>!!window.converterPolish);
  const before=await page.evaluate(()=>window.converterPolish.read());
  await process(page,await trackedResponse(page));
  await expect(add(page)).toBeEnabled();
  await expect(page.locator('[data-convert-error]')).toBeHidden();
  await expect(page.locator('[data-route-section],[data-convert-linked]')).toHaveCount(0);
  await activate(page.getByRole('button',{name:'Expand table',exact:true}));
  const dialog=page.getByRole('dialog',{name:'Review changes',exact:true});
  await expect(dialog.getByRole('button',{name:'Add to table',exact:true})).toBeEnabled();
  await activate(dialog.getByRole('button',{name:'Add to table',exact:true}));
  await expect.poll(()=>page.evaluate(()=>window.converterPolish.read().converter.status)).toBe('applied');
  const after=await page.evaluate(()=>window.converterPolish.read());
  expect(after.receipts[0].entries.map(entry=>entry.kind)).toEqual(['ingredient']);
  expect(after.book.foodCapture!.foods).toEqual(before.book.foodCapture!.foods);
  expect(after.book.tables.find(table=>table.id===before.book.tables[0].id)!.rows).toEqual(before.book.tables[0].rows);
  expect(after.converter.linkedChoices).toEqual(before.converter.linkedChoices);
});

test('actual App tracked Ingredient Name edits save and apply without a stale review error',async({page})=>{
  await seedApp(page,true);await expect(add(page)).toBeEnabled();
  const name=inline(page).locator('[data-ingredients] [data-response-key][data-field="name"]').first();
  await name.fill('Reviewed ingredient');await expect(add(page)).toBeEnabled();
  await name.press('End');await name.pressSequentially(' twice');await name.press('Tab');
  await expect(name).toHaveText('Reviewed ingredient twice');await expect(add(page)).toBeEnabled();
  await expect.poll(async()=>(await stored(page)).foodCapture!.converter!.rows[0].name).toBe('Reviewed ingredient twice');
  await expect(page.locator('#save-state')).not.toContainText('The nutrition review row changed');
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  expect((await stored(page)).foodCapture!.nutritionReceipts!.at(-1)!.entries[0].values.food).toBe('Reviewed ingredient twice');
  await expect(page.locator('#save-state')).not.toContainText('The nutrition review row changed');
});

test('actual App applies restored tracked Ingredient rows without consuming an unrelated linked Draft',async({page},info)=>{
  await seedApp(page,true);
  const before=await stored(page);
  await expect(page.locator('[data-convert-error]')).toBeHidden();
  await expect(page.locator('[data-route-section],[data-convert-linked]')).toHaveCount(0);
  await expect(add(page)).toBeEnabled();
  await page.screenshot({path:info.outputPath('restored-tracked-product.png'),fullPage:false});
  await activate(page.locator('[data-convert-identities]>summary'));
  await expect(page.locator('[data-convert-identities] [data-review-choice="referenceAcknowledged"]')).toBeVisible();
  await page.screenshot({path:info.outputPath('restored-tracked-identities-expanded-product.png'),fullPage:false});
  await activate(add(page));await expect(add(page)).toHaveText('Added to table');
  const after=await stored(page),receipt=after.foodCapture!.nutritionReceipts!.at(-1)!;
  expect(receipt.entries.map(entry=>entry.kind)).toEqual(['ingredient']);
  expect(after.foodCapture!.foods).toEqual(before.foodCapture!.foods);
  expect(after.tables.map(table=>({id:table.id,rows:table.rows}))).toEqual(before.tables.map(table=>({id:table.id,rows:table.rows})));
  expect(after.foodCapture!.converter!.linkedChoices).toEqual(before.foodCapture!.converter!.linkedChoices);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  const reloaded=await stored(page);
  expect(reloaded.foodCapture!.converter!.status).toBe('applied');
  expect(reloaded.foodCapture!.nutritionReceipts!.at(-1)!.id).toBe(receipt.id);
  expect(reloaded.foodCapture!.foods).toEqual(before.foodCapture!.foods);
});

test('actual App missing local database permits memory-only Add without duplicate rows',async({page},info)=>{
  const input:{raw:string;expected:Record<string,string>;type:string}=env.FNT_IMPORT_MEMORY_INPUT?
    JSON.parse(readFileSync(env.FNT_IMPORT_MEMORY_INPUT,'utf8')):
    {raw:plain,expected:{food:'Soup (vegetables)',calories:'100',protein:'4',fat:'2',carbs:'18',sugar:'0',sodium:'45',weight:'120'},type:''};
  await seedApp(page,false,input.type?[input.type]:undefined);
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage');
    const observer=window as typeof window&{memoryImportStore?:InstanceType<typeof Store>},save=Store.prototype.save;
    Store.prototype.save=async function(...args){observer.memoryImportStore=this;return save.apply(this,args);};
    const saveChanges=Store.prototype.saveChanges;
    Store.prototype.saveChanges=async function(...args){observer.memoryImportStore=this;return saveChanges.apply(this,args);};
  });
  await process(page,input.raw);await choose(page,'New table destination','Ingredients');await expect(add(page)).toBeEnabled();
  await expect(page.locator('#save-state')).toContainText('Saved');
  const before=await stored(page);
  await page.screenshot({path:info.outputPath('memory-add-before-product.png'),fullPage:false});
  const database=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage');
    const store=(window as typeof window&{memoryImportStore?:InstanceType<typeof Store>}).memoryImportStore;
    if(!store)throw Error('The test did not capture its own live App Store.');
    const db=Reflect.get(store,'db');
    if(!(db instanceof IDBDatabase))throw Error('The test App has no native database connection.');
    const name=db.name;db.close();
    await new Promise<void>((resolve,reject)=>{
      const request=indexedDB.deleteDatabase(name);
      request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(Error('The isolated test database is still in use.'));
    });
    return name;
  });
  await activate(add(page));await expect(add(page)).toHaveText('Added in memory');
  await expect(add(page)).toBeDisabled();await expect(page.locator('[data-convert-status]')).toContainText('Not saved locally or synced');
  await expect(page.locator('#save-state')).toContainText('Local storage unavailable');
  const memory=()=>page.evaluate(async database=>{
    const path='/src/recovery-store.ts',{RecoveryStore}=await import(/* @vite-ignore */path) as typeof import('../../src/recovery-store');
    const recovery=new RecoveryStore(database+'-independent-recovery-v1');
    try{
      const copies=(await recovery.branches()).map(branch=>branch.value as import('../../src/storage').MemoryRecovery);
      return copies.sort((a,b)=>b.state.book.revision-a.state.book.revision)[0]?.state.book;
    }finally{recovery.close();}
  },database);
  await expect.poll(async()=>(await memory())?.foodCapture?.nutritionImports?.length).toBe(1);
  const after=(await memory())!,receipt=after.foodCapture!.nutritionImports![0];
  expect(receipt.entries[0].values).toMatchObject(input.expected);expect(receipt.entries[0].type).toBe(input.type);
  for(const sheet of before.sheets)for(const [key,cell]of Object.entries(sheet.cells))expect(after.sheets.find(current=>current.id===sheet.id)!.cells[key]).toEqual(cell);
  const target=before.tables[1],added=after.tables.find(table=>table.id===target.id)!;
  expect(added.rows.slice(0,target.rows.length)).toEqual(target.rows);expect(added.rows.length-target.rows.length).toBe(receipt.entries.length);
  await page.screenshot({path:info.outputPath('memory-add-after-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Close nutrition',exact:true}));
  await expect(page.getByRole('region',{name:'Import table',exact:true})).toBeHidden();await expect(page.locator('.grid')).toBeVisible();
  await activate(page.getByRole('navigation',{name:'Master logging',exact:true}).getByRole('button',{name:'Import table',exact:true}));
  await expect(add(page)).toHaveText('Added in memory');await expect(add(page)).toBeDisabled();
  expect((await memory())!.foodCapture!.nutritionImports).toEqual(after.foodCapture!.nutritionImports);
  expect(await page.evaluate(async name=>(await indexedDB.databases()).some(database=>database.name===name),database)).toBe(false);
  await page.screenshot({path:info.outputPath('memory-add-reentry-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Close nutrition',exact:true}));
  await activate(page.getByRole('button',{name:'Synthetic Ingredients',exact:true}));
  const ingredientSheet=after.sheets.find(sheet=>sheet.id===target.sheet)!,row=ingredientSheet.rows.findIndex(row=>row.id===receipt.entries[0].target.row);
  await activate(page.locator(`.grid td[data-r="${row}"][data-c="0"]`));
  await page.getByRole('textbox',{name:'Cell value or formula',exact:true}).fill('Edited memory-only ingredient');
  if(info.project.use.hasTouch)await activate(page.getByRole('button',{name:'Finish cell edit',exact:true}));
  else await page.getByRole('textbox',{name:'Cell value or formula',exact:true}).press('Enter');
  const cellKey=`${receipt.entries[0].target.row}:${ingredientSheet.columns[0].id}`;
  await expect.poll(async()=>(await memory())?.sheets.find(sheet=>sheet.id===target.sheet)?.cells[cellKey]?.value).toBe('Edited memory-only ingredient');
  await activate(page.getByRole('button',{name:'Synthetic Master',exact:true}));
  await activate(page.getByRole('navigation',{name:'Master logging',exact:true}).getByRole('button',{name:'Import table',exact:true}));
  await expect(add(page)).toHaveText('Added in memory');await expect(add(page)).toBeDisabled();
  expect((await memory())!.foodCapture!.nutritionImports).toEqual(after.foodCapture!.nutritionImports);
  await page.screenshot({path:info.outputPath('memory-edited-row-reentry-product.png'),fullPage:false});
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage');
    const fail=async()=>{throw Error('Synthetic subsequent save failure');};Store.prototype.save=fail;Store.prototype.saveChanges=fail;
  });
  const source=page.getByRole('textbox',{name:'Nutrition response',exact:true});
  if(!await source.isVisible())await page.locator('[data-convert-source-panel]>summary').click();
  await source.fill(input.raw+'\n');
  await expect(page.locator('[data-convert-status]')).toContainText('Synthetic subsequent save failure');
  await expect(add(page)).toHaveText('Add to table');await expect(add(page)).toBeDisabled();await expect(source).toHaveValue(input.raw+'\n');
  expect((await memory())!.foodCapture!.nutritionImports).toEqual(after.foodCapture!.nutritionImports);
  await page.screenshot({path:info.outputPath('memory-subsequent-error-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Close nutrition',exact:true}));
  await activate(page.getByRole('navigation',{name:'Master logging',exact:true}).getByRole('button',{name:'Import table',exact:true}));
  await expect(page.locator('[data-convert-status]')).toContainText('Synthetic subsequent save failure');
  await expect(add(page)).toBeDisabled();await expect(source).toHaveValue(input.raw+'\n');
  if(info.project.use.hasTouch){
    await expect(page.locator('[data-convert-status]')).toBeInViewport({ratio:1});
    await expect(page.locator('#error')).toBeHidden();
  }else{
    await expect(page.locator('[data-convert-status]')).not.toBeInViewport({ratio:1});
    await expect(page.locator('#error')).toContainText('Synthetic subsequent save failure');
  }
  expect((await memory())!.foodCapture!.nutritionImports).toEqual(after.foodCapture!.nutritionImports);
  await page.screenshot({path:info.outputPath('memory-subsequent-error-reentry-product.png'),fullPage:false});
  if(!info.project.use.hasTouch){
    await page.locator('[data-convert-status]').scrollIntoViewIfNeeded();
    await expect(page.locator('[data-convert-status]')).toBeInViewport({ratio:1});
    await activate(page.getByRole('button',{name:'Dismiss error',exact:true}));
    await expect(page.locator('#error')).toBeHidden();
    await expect(page.locator('[data-convert-status]')).toContainText('Synthetic subsequent save failure');
    await page.screenshot({path:info.outputPath('memory-subsequent-error-visible-dismissed-product.png'),fullPage:false});
  }
  await info.attach('Scoped memory Add and error conservation',{body:JSON.stringify({
    receipt:receipt.id,operation:receipt.operation,source:env.FNT_IMPORT_MEMORY_INPUT??'Synthetic plain fixture',
    values:Object.fromEntries(Object.entries(receipt.entries[0].values).filter(([field])=>field!=='food')),
    type:receipt.entries[0].type,oldStoredCells:Object.values(before.sheets).reduce((count,sheet)=>count+Object.keys(sheet.cells).length,0),
    oldCellsConserved:true,exactRowsAdded:added.rows.length-target.rows.length,receiptEntries:receipt.entries.length,
    sameContextReentry:true,editedRowRetained:true,receiptUnchangedAfterEdit:true,subsequentGenericErrorVisible:true,
    pendingInputRetained:true,duplicateAddDisabled:true,primaryDatabaseStillMissing:true,localOrRemoteSaveClaimed:false,
    viewport:page.viewportSize(),
  }),contentType:'application/json'});
});
test('actual App Import table writes both tables through native Store and survives reload',async({page},info)=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));await seedApp(page);await standalone(page,'master');
  await activate(inline(page).getByRole('checkbox',{name:'Add Soup (vegetables) as Ingredient',exact:true}));
  await choose(page,'Type for Soup (vegetables)','Homemade');
  await expect(inline(page).locator('[data-ingredients] table')).toBeVisible();await expect(inline(page).locator('[data-master] table')).toBeVisible();
  await expect(page.getByRole('button',{name:'Convert table',exact:true})).toHaveCount(0);
  await expect(page.locator('[data-workflow="converter"]')).toHaveText('Import table');
  await info.attach('Actual control measurements',{body:JSON.stringify(await inline(page).evaluate(root=>{
    const type=root.querySelector<HTMLElement>('[data-type-id]')!,checkbox=root.querySelector<HTMLInputElement>('[data-ingredient]')!,target=checkbox.closest<HTMLElement>('label')!;
    const bounds=(node:HTMLElement)=>({width:node.getBoundingClientRect().width,height:node.getBoundingClientRect().height});
    return{viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},type:bounds(type),checkbox:bounds(checkbox),checkboxTarget:bounds(target),buttonToken:getComputedStyle(target).getPropertyValue('--meal-log-button-size'),touchClass:document.documentElement.classList.contains('touch-input-device')||document.body.classList.contains('touch-input-device')};
  })),contentType:'application/json'});
  await expect(add(page)).toBeEnabled();await page.screenshot({path:info.outputPath('current-import-table-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Expand table',exact:true}));
  const dialog=page.getByRole('dialog',{name:'Review changes',exact:true});await expect(dialog).toBeVisible();
  const bounds=await dialog.boundingBox(),viewport=page.viewportSize()!;
  expect(bounds!.x).toBeGreaterThanOrEqual(0);expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(viewport.width+1);expect(bounds!.y+bounds!.height).toBeLessThanOrEqual(viewport.height+1);
  await page.screenshot({path:info.outputPath('current-import-table-expanded-immediate-product.png'),fullPage:false});
  // Preserve immediate paint as well as the naturally settled native tap feedback.
  await page.waitForTimeout(750);
  if(!info.project.use.hasTouch){
    await expect.poll(()=>page.locator('.scrollbar-overlay:visible').count()).toBeGreaterThan(0);
    const overlays=await page.locator('.scrollbar-overlay:visible').evaluateAll(nodes=>nodes.map(node=>{
      const track=node as HTMLElement,target=document.getElementById(track.getAttribute('aria-controls')!);
      if(!target)throw Error('Visible scrollbar has no controlled element.');
      const actual=track.getBoundingClientRect(),rect=target.getBoundingClientRect(),style=getComputedStyle(target);
      const horizontal=track.getAttribute('aria-orientation')==='horizontal';
      const both=target.scrollWidth>target.clientWidth&&target.scrollHeight>target.clientHeight&&
        /^(auto|scroll|overlay)$/.test(style.overflowX)&&/^(auto|scroll|overlay)$/.test(style.overflowY);
      return{insideReview:!!target.closest('[role="dialog"]')&&track.closest('[role="dialog"]')===target.closest('[role="dialog"]'),orientation:track.getAttribute('aria-orientation'),
        actualEnd:actual.right,expectedEnd:rect.left+target.clientLeft+target.clientWidth-(horizontal&&both?8:0),
        actualWidth:actual.width,expectedWidth:target.clientWidth-(both?8:0)};
    }));
    await info.attach('Expanded scrollbar geometry',{body:JSON.stringify(overlays),contentType:'application/json'});
    for(const overlay of overlays){
      expect(overlay.insideReview).toBe(true);expect(overlay.actualEnd).toBeCloseTo(overlay.expectedEnd,0);
      if(overlay.orientation==='horizontal')expect(overlay.actualWidth).toBeCloseTo(overlay.expectedWidth,0);
    }
  }
  await page.screenshot({path:info.outputPath('current-import-table-expanded-product.png'),fullPage:false});
  const before=await stored(page);await activate(dialog.getByRole('button',{name:'Add to table',exact:true}));await expect(add(page)).toHaveText('Added to table');
  const after=await stored(page);
  expect(after.tables.find(table=>table.name==='Ingredients')!.rows.length).toBe(before.tables.find(table=>table.name==='Ingredients')!.rows.length+1);
  expect(after.tables.find(table=>table.name==='Master')!.rows.length).toBeGreaterThanOrEqual(before.tables.find(table=>table.name==='Master')!.rows.length+2);
  expect(after.foodCapture?.converter?.standalone?.status).toBe('applied');
  const oracle=await nativeImportOracle(page,after);
  expect(oracle.type).toBe('Homemade');expect(oracle.ingredientCalories).toBe(100);
  expect(oracle.foodBinding).toEqual(oracle.expectedBinding);expect(oracle.consumedWeight).toBe(120);
  expect(oracle.calculatedCalories).toBeDefined();expect(oracle.evaluatedCalories).toBe(100);expect(oracle.riceCalories).toBe(200);expect(oracle.riceName).toBe('Rice and tofu');
  expect(oracle.entries).toMatchObject([{food:'Soup (vegetables)',calories:'100',weight:'120'},{food:'Rice and tofu',calories:'200',weight:'150'}]);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  const reloaded=await stored(page);expect(reloaded.foodCapture?.converter?.standalone?.status).toBe('applied');expect(await nativeImportOracle(page,reloaded)).toEqual(oracle);expect(errors).toEqual([]);
  await page.keyboard.press('ControlOrMeta+z');
  await expect.poll(async()=>(await stored(page)).tables.find(table=>table.name==='Ingredients')!.rows.length).toBe(before.tables.find(table=>table.name==='Ingredients')!.rows.length);
  const undone=await stored(page);expect(undone.tables).toEqual(before.tables);
  expect(undone.foodCapture?.nutritionImports??[]).toEqual(before.foodCapture?.nutritionImports??[]);
  expect(undone.foodCapture?.converter?.standalone?.status).toBe(before.foodCapture?.converter?.standalone?.status);
  await page.getByRole('button',{name:'Synthetic Ingredients',exact:true}).click();
  await expect(page.locator('[data-action="get-nutrition"]')).toHaveAttribute('aria-label','Get nutrition');
  await page.locator('[data-action="nutrition-convert"]').click();
  await expect(page.getByRole('region',{name:'Import table',exact:true})).toBeVisible();
  await expect(page.locator('[data-workflow="converter"]').locator('../..').getByRole('button',{name:'Back',exact:true})).toHaveCount(0);
});

test('7d30 Amount import editors retain slash input and numeric nutrient hints',async({page})=>{
  await fixture(page);await standalone(page,'master');
  const amount=inline(page).locator('[data-response-key][data-field="amount"]').first();
  await expect(amount).toHaveAttribute('inputmode','text');
  await expect(inline(page).locator('[data-response-key][data-field="calories"]').first()).toHaveAttribute('inputmode','decimal');
  await amount.fill('1/2');await amount.press('Tab');
  const saved=await page.evaluate(()=>window.converterPolish.read());
  expect(saved.converter.mode).toBe('untracked');
  expect(saved.converter.standalone!.rows[0].amount).toBe('1/2');
  await process(page,await trackedResponse(page));
  expect((await page.evaluate(()=>window.converterPolish.read())).converter.mode).toBe('tracked');
  const references=inline(page).locator('[data-reference-id][data-field="amount"]');
  await expect.poll(()=>references.count()).toBeGreaterThan(0);
  for(let index=0;index<await references.count();index++)await expect(references.nth(index)).toHaveAttribute('inputmode','text');
});
