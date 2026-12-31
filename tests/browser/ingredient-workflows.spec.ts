import {test,expect,type Page} from '@playwright/test';
import {syntheticConverterBook} from '../converter-polish-fixture';
import {captureData,nutrients} from '../../src/food-capture';
import {key} from '../../src/model';

async function local(page:Page){
  return page.evaluate(async()=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book;}finally{store.close();}
  });
}
async function install(page:Page,count=95,allComplete=false){
  const book=syntheticConverterBook(true),table=book.tables.find(table=>table.name==='Ingredients')!,sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
  for(let i=1;i<count;i++){
    const row='synthetic-ingredient-'+i;sheet.rows.push({id:row});table.rows.push(row);
    for(const [index,column]of table.columns.entries())sheet.cells[key(row,column.column)]={value:index===0?'Ingredient'+String(i).padStart(3,'0'):index===9?'g':index===7?100:index===8?1:index===1&&!allComplete&&i%3===0?null:0};
  }
  const data=captureData(book);delete data.builder;delete data.converter;
  data.foods=data.foods.slice(0,1);data.selectedDate=45000;
  await page.route('**/__ingredient-fixture',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic fixture setup</title>'}));
  await page.goto('/__ingredient-fixture');
  await page.evaluate(async book=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{await store.save(book,0,'Synthetic Ingredient workflows');sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);}finally{store.close();}
  },book);
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.getByRole('button',{name:'Meal log',exact:true}).click();
  const panel=page.getByRole('complementary',{name:'Meal log',exact:true});
  await expect(panel).toBeVisible();
  return{book,table,sheet,panel};
}
test('Ingredients opens both filtered lists at their own last row without changing the filter',async({page},info)=>{
  const {panel,table}=await install(page);
  await panel.getByRole('tab',{name:'Ingredients',exact:true}).click();
  const ingredients=panel.locator('.capture-pane').filter({has:page.locator('[aria-label="Ingredient filter"]')});
  await expect(ingredients.locator('[data-count],.capture-pagination')).toHaveCount(0);
  await expect(ingredients.locator('[data-row="synthetic-ingredient-94"] [data-field="food"]')).toBeInViewport();
  expect(await ingredients.locator('[data-ingredient-key]').count()).toBeLessThan(12);
  await ingredients.locator('[data-filter="missing"]').click();
  await expect(ingredients.locator('[data-filter="missing"]')).toHaveAttribute('aria-pressed','true');
  await expect(ingredients.locator('[data-count],.capture-pagination')).toHaveCount(0);
  await expect(ingredients.locator('[data-row="synthetic-ingredient-93"] [data-field="food"]')).toBeInViewport();
  await expect(ingredients.locator('[data-row="synthetic-ingredient-94"]')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('ingredients-needs-bottom.png'),fullPage:false});
  await ingredients.locator('[data-filter="all"]').click();
  await expect(ingredients.locator('[data-count],.capture-pagination')).toHaveCount(0);
  expect((await local(page)).tables.find(item=>item.id===table.id)!.rows).toEqual(table.rows);
});
test('Ingredients header navigation and shared picker reveal virtual rows without adding consumption',async({page})=>{
  const {panel,table}=await install(page);
  await panel.getByRole('tab',{name:'Ingredients',exact:true}).click();
  const ingredients=panel.locator('.capture-pane').filter({has:page.locator('[aria-label="Ingredient filter"]')});
  const navigation=panel.getByRole('navigation',{name:'Ingredient navigation',exact:true});
  await expect(navigation).toBeVisible();
  await expect(navigation.locator('button')).toHaveCount(4);
  await navigation.getByRole('combobox',{name:'Jump to Ingredient',exact:true}).click();
  const picker=page.locator('.cell-dropdown');
  await picker.locator('input[type="search"]').fill('Ingredient010');
  await picker.getByRole('option').click();
  await expect(ingredients.locator('[data-row="synthetic-ingredient-10"] [data-field="food"]')).toBeInViewport();
  await navigation.getByRole('button',{name:'Next Ingredient',exact:true}).click();
  await expect(ingredients.locator('[data-row="synthetic-ingredient-11"]')).toBeInViewport();
  await navigation.getByRole('button',{name:'Previous Ingredient',exact:true}).click();
  await expect(ingredients.locator('[data-row="synthetic-ingredient-10"]')).toBeInViewport();
  await navigation.getByRole('button',{name:'Jump to bottom',exact:true}).click();
  await expect(ingredients.locator('[data-row="synthetic-ingredient-94"] [data-field="food"]')).toBeInViewport();
  await ingredients.locator('[data-filter="missing"]').click();
  await expect(ingredients.locator('[data-row="synthetic-ingredient-93"] [data-field="food"]')).toBeInViewport();
  await navigation.getByRole('combobox',{name:'Jump to Ingredient',exact:true}).click();
  await picker.locator('input[type="search"]').fill('Ingredient002');
  await picker.getByRole('option').click();
  await expect(ingredients.locator('[data-filter="all"]')).toHaveAttribute('aria-pressed','true');
  await expect(ingredients.locator('[data-row="synthetic-ingredient-2"] [data-field="food"]')).toBeInViewport();
  await expect(ingredients.locator('[data-count],.capture-pagination')).toHaveCount(0);
  expect(await ingredients.locator('[data-ingredient-key]').count()).toBeLessThan(12);
  const state=await local(page);
  expect(state.tables.find(item=>item.id===table.id)!.rows).toEqual(table.rows);
  expect(state.foodCapture!.foods).toHaveLength(1);
});
test('Ingredients and Master keep their own template and converter response through navigation and reload',async({page})=>{
  const {panel}=await install(page,8);
  const nutrition=panel.locator('[aria-label="Nutrition builder"]');
  await panel.getByRole('tab',{name:'Ingredients',exact:true}).click();
  await panel.locator('[data-log-open="nutrition"]').click();
  await nutrition.locator('[data-template] > summary').click();
  await nutrition.locator('[data-template-input]').fill('Ingredients-only template');
  await nutrition.locator('[data-workflow="converter"]').click();
  await nutrition.locator('[data-convert-source]').fill('Ingredients-only response');
  await expect.poll(async()=>(await local(page)).foodCapture?.ingredientNutrition?.converter?.raw).toBe('Ingredients-only response');
  const ingredients=structuredClone((await local(page)).foodCapture!.ingredientNutrition!);
  await nutrition.locator('[data-action="back"]').click();
  await panel.getByRole('tab',{name:'Logged',exact:true}).click();
  await panel.locator('[data-log-open="nutrition"]').click();
  await nutrition.locator('[data-template] > summary').click();
  await expect(nutrition.locator('[data-template-input]')).not.toHaveValue('Ingredients-only template');
  await nutrition.locator('[data-template-input]').fill('Master-only template');
  await nutrition.locator('[data-workflow="converter"]').click();
  await expect(nutrition.locator('[data-convert-source]')).toHaveValue('');
  await nutrition.locator('[data-convert-source]').fill('Master-only response');
  await expect.poll(async()=>(await local(page)).foodCapture?.converter?.raw).toBe('Master-only response');
  const both=(await local(page)).foodCapture!;
  expect(both.builder!.id).not.toBe(ingredients.builder!.id);
  expect(both.ingredientNutrition).toEqual(ingredients);
  await page.reload();
  await page.getByRole('button',{name:'Meal log',exact:true}).click();
  const reopened=page.getByRole('complementary',{name:'Meal log',exact:true});
  await reopened.getByRole('tab',{name:'Ingredients',exact:true}).click();
  await reopened.locator('[data-log-open="nutrition"]').click();
  await expect(reopened.locator('[data-convert-source]')).toHaveValue('Ingredients-only response');
  const restored=(await local(page)).foodCapture!;
  expect(restored.ingredientNutrition).toEqual(ingredients);
  expect(restored.promptTemplate).toBe('Master-only template');
  expect(restored.converter!.raw).toBe('Master-only response');
});
test('same-ID restore invalidates retained reset and delayed name-file callbacks without changing the adopted batch',async({page})=>{
  const {panel}=await install(page,5);
  await panel.getByRole('tab',{name:'Ingredients',exact:true}).click();
  await panel.locator('[data-log-open="nutrition"]').click();
  const nutrition=panel.locator('[aria-label="Nutrition builder"]');
  await expect.poll(async()=>Boolean((await local(page)).foodCapture?.ingredientNutrition?.builder)).toBe(true);
  await nutrition.locator('[data-action="reset"]').click();
  const reset=page.getByRole('dialog',{name:'Reset nutrition batch?',exact:true});
  await reset.locator('[data-reset]').evaluate(node=>{
    if(!(node instanceof HTMLButtonElement))throw Error('Missing reset button.');
    const scope=window as typeof window&{tiRetainedReset?:HTMLButtonElement};
    scope.tiRetainedReset=node;
  });
  await reset.getByRole('button',{name:'Close dialog',exact:true}).click();
  const fixture=await page.evaluate(async()=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
    const archive='/src/archive.ts',{stringifyArchive}=await import(/* @vite-ignore */archive) as typeof import('../../src/archive');
    const capture='/src/food-capture.ts',{saveNameVersion}=await import(/* @vite-ignore */capture) as typeof import('../../src/food-capture');
    const names='/src/nutrition-names.ts',{encodeNameBackup}=await import(/* @vite-ignore */names) as typeof import('../../src/nutrition-names');
    const store=await Store.open();
    try{
      const state=(await store.load())!,batch=state.book.foodCapture!.ingredientNutrition!.builder!;
      const version=saveNameVersion(structuredClone(state.book.foodCapture!),structuredClone(batch));
      version.names[0].name='Obsolete delayed name';
      const text=encodeNameBackup(version),scope=window as typeof window&{tiReleaseNameRead?:()=>void};
      const file=new File(['delayed synthetic name backup'],'synthetic-names.json',{type:'application/json'});
      const pending=new Promise<string>(resolve=>{scope.tiReleaseNameRead=()=>resolve(text);});
      Object.defineProperty(file,'text',{value:()=>pending});
      const transfer=new DataTransfer();transfer.items.add(file);
      const input=document.querySelector<HTMLInputElement>('[data-name-import]')!;
      input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
      const backup=await store.backup(state);
      backup.state.book.title='Restored same-ID synthetic workbook';
      backup.state.book.foodCapture!.ingredientNutrition!.builder!.items[0].name='Adopted Ingredient request';
      backup.state.book.foodCapture!.ingredientNutrition!.builder!.items[0].selected=true;
      return{archive:stringifyArchive(backup),book:state.book.id,batch:batch.id,revision:state.book.revision};
    }finally{store.close();}
  });
  await nutrition.locator('[data-action="close"]').click();
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('dialog',{name:'Recovery',exact:true}).locator('#restore').setInputFiles({
    name:'synthetic-same-id-restore.json',mimeType:'application/json',buffer:Buffer.from(fixture.archive),
  });
  await expect.poll(async()=>(await local(page)).title).toBe('Restored same-ID synthetic workbook');
  await page.evaluate(()=>{
    const scope=window as typeof window&{tiRetainedReset?:HTMLButtonElement;tiReleaseNameRead?:()=>void};
    scope.tiRetainedReset!.click();scope.tiReleaseNameRead!();
  });
  await expect(page.locator('#error')).toContainText('The workbook changed or is being replaced. Reopen Get nutrition before continuing.');
  const adopted=await local(page);
  expect(adopted.id).toBe(fixture.book);expect(adopted.revision).toBe(fixture.revision);
  expect(adopted.foodCapture!.ingredientNutrition!.builder!.id).toBe(fixture.batch);
  expect(adopted.foodCapture!.ingredientNutrition!.builder!.items[0].name).toBe('Adopted Ingredient request');
  await page.getByRole('button',{name:'Meal log',exact:true}).click();
  const reopened=page.getByRole('complementary',{name:'Meal log',exact:true});
  await reopened.getByRole('tab',{name:'Ingredients',exact:true}).click();
  await reopened.locator('[data-log-open="nutrition"]').click();
  await expect(reopened.locator('[data-name]').filter({hasText:'Adopted Ingredient request'})).toHaveCount(1);
});
test('Needs source edits update dependent grid values without replacing unrelated rows',async({page})=>{
  const {book}=await install(page,8);
  await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async masterId=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage');
    const model='/src/model.ts',{setInput}=await import(/* @vite-ignore */model) as typeof import('../../src/model');
    const store=await Store.open();
    try{
      const state=(await store.load())!,master=state.book.sheets.find(sheet=>sheet.id===masterId)!;
      setInput(state.book,master,master.rows[3].id,master.columns[4].id,'=XLOOKUP("Ingredient006",Ingredients[Ingredients],Ingredients[Calories],"")');
      await store.save(state.book,state.version,'Synthetic dependent grid preview');
    }finally{store.close();}
  },book.sheets[0].id);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.getByRole('button',{name:'Meal log',exact:true}).click();
  const panel=page.getByRole('complementary',{name:'Meal log',exact:true});
  await panel.getByRole('tab',{name:'Ingredients',exact:true}).click();
  const ingredients=panel.locator('.capture-pane').filter({has:page.locator('[aria-label="Ingredient filter"]')});
  await ingredients.locator('[data-filter="missing"]').click();
  const input=ingredients.locator('[data-row="synthetic-ingredient-6"] [data-field="calories"]');
  const unchanged=await page.locator('#grid-scroll tbody tr[data-row="1"]').elementHandle();
  expect(unchanged).not.toBeNull();
  try{
    for(const value of ['123','124']){
      await input.fill(value);
      await expect(page.locator('#grid-scroll td[data-r="3"][data-c="4"] .cell-value')).toHaveText(value);
      expect(await unchanged!.evaluate(row=>row.isConnected)).toBe(true);
      await expect(input).toBeFocused();
    }
    await expect.poll(async()=>{
      const current=await local(page),source=current.tables.find(table=>table.name==='Ingredients')!;
      return current.sheets.find(sheet=>sheet.id===source.sheet)!.cells[`synthetic-ingredient-6:${source.columns[1].column}`].value;
    }).toBe(124);
  }finally{await unchanged?.dispose();}
});
test('external text paste keeps nutrition review, atomic rejection and durable Undo records',async({page})=>{
  const pageErrors:string[]=[];page.on('pageerror',error=>pageErrors.push(error.message));
  const book=syntheticConverterBook(true),table=book.tables.find(table=>table.name==='Ingredients')!,sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
  const data=captureData(book);delete data.builder;delete data.converter;
  data.foods=data.foods.slice(1);data.foods[0].values.calories='9';
  sheet.cells[key(table.rows[0],table.columns[2].column)].format={number:'fraction'};
  await page.route('**/__ingredient-paste-fixture',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic paste setup</title>'}));
  await page.goto('/__ingredient-paste-fixture');
  await page.evaluate(async({book,sheet})=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{await store.save(book,0,'Synthetic paste fixture');sessionStorage.setItem('fnt-current-sheet',sheet);}finally{store.close();}
  },{book,sheet:sheet.id});
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  const read=()=>page.evaluate(async({sheet,row,columns})=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,source=state.book.sheets.find(item=>item.id===sheet)!;
      return{state,cells:columns.map(column=>source.cells[row+':'+column]),history:await store.undoHistory(state.version,state.book.id)};
    }finally{store.close();}
  },{sheet:sheet.id,row:table.rows[0],columns:table.columns.slice(1,3).map(column=>column.column)});
  const cell=page.locator('#grid-scroll td[data-r="1"][data-c="1"]');
  await cell.click();const before=await read();
  const grid=await page.locator('#grid-scroll').elementHandle(),unchanged=await page.locator('#grid-scroll tr[data-row="2"]').elementHandle();
  const paste=async(text:string)=>{
    await cell.evaluate((node,text)=>{
      const clipboardData=new DataTransfer();clipboardData.setData('text/plain',text);
      node.dispatchEvent(new ClipboardEvent('paste',{clipboardData,bubbles:true,cancelable:true}));
    },text);
  };
  for(const [text,message]of [['"unterminated','Clipboard text has an unclosed quoted field.'],['"a"x','Unexpected text after a quoted clipboard field.']]){
    await paste(text);
    await expect(page.locator('#error')).toContainText(message);
    expect(pageErrors).toEqual([]);
    expect(await read()).toEqual(before);
  }
  await paste('6\t7');
  await expect.poll(async()=>(await read()).cells.map(cell=>cell.value)).toEqual([6,7]);
  expect(await grid!.evaluate(node=>node.isConnected)).toBe(true);
  expect(await unchanged!.evaluate(node=>node.isConnected)).toBe(true);
  await grid!.dispose();await unchanged!.dispose();
  const close=page.getByRole('dialog').getByRole('button',{name:'Close dialog',exact:true});if(await close.count())await close.click();
  const after=await read();
  expect(after.state.pending.filter(change=>change.label==='Paste text')).toHaveLength(1);
  expect(after.history!.undo).toHaveLength((before.history?.undo.length??0)+1);
  expect(after.state.book.foodCapture!.foods[0].values.calories).toBe('9');
  expect(after.state.book.foodCapture!.nutritionConflicts!.some(review=>review.fields.includes('calories'))).toBe(true);
  await page.locator('[data-action="undo"]').click();
  await expect.poll(async()=>(await read()).cells).toEqual(before.cells);
  await page.locator('[data-action="redo"]').click();
  await expect.poll(async()=>(await read()).cells).toEqual(after.cells);
  const redone=await read();
  expect(redone.state.book.foodCapture).toEqual(after.state.book.foodCapture);
  await cell.click();await paste('8\t1/0');
  await expect(page.locator('#error')).toContainText('A fraction cannot divide by zero.');
  expect(await read()).toEqual(redone);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  const restored=await read();expect(restored.cells).toEqual(after.cells);expect(restored.state.book.foodCapture).toEqual(after.state.book.foodCapture);
  expect(pageErrors).toEqual([]);
});
test('Draft reverses only Needs nutrition choices and links the stable selected row',async({page},info)=>{
  const {panel,table}=await install(page);
  await panel.getByRole('tab',{name:'Draft',exact:true}).click();
  await panel.getByRole('tab',{name:'Ingredient',exact:true}).click();
  const popup=page.locator('.cell-dropdown');
  await expect(popup.getByRole('option').first()).toContainText('Synthetic mochi');
  await popup.getByRole('button',{name:'Needs nutrition',exact:true}).click();
  await expect(popup.getByRole('option').first()).toContainText('Ingredient093');
  await expect(popup.getByRole('option').nth(1)).toContainText('Ingredient090');
  await page.screenshot({path:info.outputPath('draft-needs-reversed.png'),fullPage:false});
  await popup.getByRole('button',{name:'All',exact:true}).click();
  await expect(popup.getByRole('option').first()).toContainText('Synthetic mochi');
  await popup.getByRole('button',{name:'Needs nutrition',exact:true}).click();
  await popup.getByRole('option').first().click();
  await expect.poll(async()=>(await local(page)).foodCapture!.foods[0].ingredient?.row).toBe('synthetic-ingredient-93');
  expect((await local(page)).tables.find(item=>item.id===table.id)!.rows).toEqual(table.rows);
});
test('Get nutrition starts with missing Ingredients and appends any picked Ingredient once across save, Undo and reload',async({page},info)=>{
  const {panel,table,sheet}=await install(page);
  await panel.locator('[data-log-open="nutrition"]').click();
  const nutrition=panel.locator('[aria-label="Nutrition builder"]'),group=nutrition.locator('[data-nutrition-group="ingredient"]');
  if(!await group.isVisible())await nutrition.locator('[data-items] > summary').click();
  await expect(group.locator('[data-group-count]')).toHaveText('31');
  await expect(group.locator('[data-nutrition-item]')).toHaveCount(30);
  await expect(group.locator('[data-name]').first()).toHaveText('Ingredient003');
  await expect.poll(async()=>Boolean((await local(page)).foodCapture?.builder)).toBe(true);
  const before=(await local(page)).foodCapture!.builder!.items;
  const pick=async()=>{
    await nutrition.locator('[data-add-ingredient]').click();
    const popup=page.locator('.cell-dropdown');
    await popup.locator('input[type="search"]').fill('Ingredient002');
    await popup.getByRole('option').click();
  };
  await pick();
  await expect(group.locator('[data-group-count]')).toHaveText('32');
  await expect(group.locator('[data-name]')).toHaveText(['Ingredient093','Ingredient002']);
  await page.screenshot({path:info.outputPath('nutrition-ingredient-appended.png'),fullPage:false});
  const added=group.locator('[data-nutrition-item]').last();
  const history=async(shortcut:string)=>{
    await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();});
    await page.keyboard.press(shortcut);
  };
  await added.locator('[data-field="selected"]').uncheck();
  await expect(added).toBeVisible();
  await expect.poll(async()=>(await local(page)).foodCapture!.builder!.items.at(-1)?.selected).toBe(false);
  await history('Control+z');
  await expect(added.locator('[data-field="selected"]')).toBeChecked();
  await history('Control+z');
  await expect(group.locator('[data-group-count]')).toHaveText('31');
  await history('Control+y');
  await expect(group.locator('[data-name]')).toHaveText(['Ingredient093','Ingredient002']);
  await pick();
  await expect(group.locator('[data-group-count]')).toHaveText('32');
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toHaveText('Saved locally + recovery checkpoint');
  const state=await local(page);
  expect(state.foodCapture!.builder!.items).toHaveLength(before.length);
  expect(state.foodCapture!.builder!.items.at(-1)?.id).toBe(before.find(item=>item.originalName==='Ingredient002')!.id);
  expect(state.sheets.find(item=>item.id===sheet.id)!.cells).toEqual(sheet.cells);
  expect(state.tables.find(item=>item.id===table.id)!.rows).toEqual(table.rows);
  await nutrition.locator('[data-action="generate"]').click();
  await expect(nutrition.locator('[data-prompt-text]')).toHaveValue(/Ingredient002/);
  await nutrition.locator('[data-action="review"]').click();
  await expect(nutrition.locator('[data-ingredient-add-row]')).toBeHidden();
  await page.screenshot({path:info.outputPath('nutrition-review-picker-hidden.png'),fullPage:false});
  await nutrition.locator('[data-action="review"]').click();
  await expect(nutrition.locator('[data-ingredient-add-row]')).toBeVisible();
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toHaveText('Saved locally + recovery checkpoint');
  await page.reload();await page.getByRole('button',{name:'Meal log',exact:true}).click();
  const reopen=page.locator('[data-log-open="nutrition"]');if(await reopen.isVisible())await reopen.click();
  const restored=page.locator('[aria-label="Nutrition builder"] [data-nutrition-group="ingredient"]');
  if(!await restored.isVisible())await page.locator('[aria-label="Nutrition builder"] [data-items] > summary').click();
  await expect(restored.locator('[data-group-count]')).toHaveText('32');
});
test('a complete unselected 1000-Ingredient batch opens and searches the shared picker without per-option full-batch scans',async({page},info)=>{
  const {panel}=await install(page,1000,true);
  await panel.locator('[data-log-open="nutrition"]').click();
  await expect(panel.locator('[data-nutrition-group="ingredient"] [data-group-count]')).toHaveText('0');
  const counts=await page.evaluate(()=>{
    const original=Array.prototype.some;
    let calls=0,visits=0;
    Array.prototype.some=new Proxy(original,{apply(target,items,args){
      if(Array.isArray(items)&&items.length>=1000&&items[0]&&typeof items[0]==='object'&&'fingerprint'in items[0]){
        calls++;
        args[0]=new Proxy(args[0],{apply(predicate,receiver,values){visits++;return Reflect.apply(predicate,receiver,values);}});
      }
      return Reflect.apply(target,items,args);
    }});
    try{
      const trigger=document.querySelector('[data-add-ingredient]');if(!(trigger instanceof HTMLButtonElement))throw Error('Missing Ingredient picker.');
      trigger.click();
      const search=document.querySelector('.cell-dropdown input');if(!(search instanceof HTMLInputElement))throw Error('Missing Ingredient search.');
      search.value='Ingredient09';search.dispatchEvent(new Event('input',{bubbles:true}));
      return{calls,visits,options:document.querySelectorAll('.cell-dropdown [role="option"]').length};
    }finally{Array.prototype.some=original;}
  });
  expect(counts.calls).toBe(0);expect(counts.visits).toBe(0);expect(counts.options).toBeLessThanOrEqual(80);expect(counts.options).toBeGreaterThan(0);
  await info.attach('selection-membership-counts',{body:JSON.stringify(counts),contentType:'application/json'});
  const search=page.locator('.cell-dropdown input');await search.press('Escape');
  await expect(panel.locator('[data-add-ingredient]')).toBeFocused();
});
