import {expect,test,type Locator,type Page} from '@playwright/test';
import {syntheticStartupBoundary,savedStartup as readStartup} from './startup-text-history-harness';

const cell=(page:Page,row:number,column:number)=>page.locator(`td[data-r="${row}"][data-c="${column}"]`);
async function savedStartup(page:Page){
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  return readStartup(page);
}
async function activate(control:Locator){if(test.info().project.use.hasTouch)await control.tap();else await control.click();}
async function fixture(page:Page){
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.evaluate(async()=>{
    const source='/tests/reheat-fixture.ts',storage='/src/storage.ts';
    const [{reheatFixture},{Store}]=await Promise.all([
      import(/* @vite-ignore */source) as Promise<typeof import('../reheat-fixture')>,
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>
    ]);
    const {book}=reheatFixture(),store=await Store.open();
    try{await store.save(book,0,'Disposable Reheat fixture');}finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);
  });
  await page.goto('/');await expect(page.locator('.grid')).toHaveAttribute('aria-label','Meals');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  return preserved;
}
async function edit(page:Page,row:number,column:number,value:string){
  await activate(cell(page,row,column));
  const input=page.locator('#formula');await input.fill(value);
  if(test.info().project.use.hasTouch)await activate(page.getByRole('button',{name:'Finish cell edit',exact:true}));
  else await input.press('Enter');
  await expect(cell(page,row,column)).toHaveText(value);
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
}
async function history(page:Page,action:'Undo'|'Redo',value:string){
  await activate(page.getByRole('button',{name:action,exact:true}));
  await expect(page.locator('#formula')).toHaveValue(value);
  const inline=page.getByRole('textbox',{name:'Edit selected cell',exact:true});
  if(await inline.isVisible()){await expect(inline).toHaveValue(value);await inline.press('Escape');}
  else await page.locator('#formula').press('Escape');
  await expect(cell(page,1,2)).toHaveText(value);
  expect(await instructions(page)).toBe(value);
}
async function instructions(page:Page){
  const {state}=await savedStartup(page),book=state.book,config=book.reheatLinks!;
  const table=book.tables.find(table=>table.id===config.meals)!,sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
  const column=table.columns.find(field=>field.id===config.reheat)!.column;
  return sheet.cells[table.rows[0]+':'+column].value;
}
test('Reheat setup and native edits share one persisted value across both actual tables',async({page},info)=>{
  const preserved=await fixture(page);
  await page.screenshot({path:info.outputPath('reheat-before-product.png'),fullPage:false});
  await activate(cell(page,1,0));await activate(page.getByRole('button',{name:'Table manager',exact:true}));
  const settings=page.getByRole('dialog',{name:'Table settings',exact:true});
  await expect(settings).toBeVisible();
  await page.screenshot({path:info.outputPath('reheat-settings-product.png'),fullPage:false});
  expect((await savedStartup(page)).state.book.reheatLinks).toBeUndefined();
  await activate(settings.getByRole('button',{name:'Link Reheat instructions',exact:true}));
  const confirm=page.getByRole('dialog',{name:'Link Reheat instructions?',exact:true});
  await expect(confirm).toContainText('Preserve 2 matching records');
  await expect(confirm).toContainText('Update Fnt on every device before syncing');
  await expect(confirm).toContainText('even after Undo');
  await expect(confirm).toContainText('Change a meal selection separately from its instructions');
  await confirm.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await savedStartup(page)).state.book.reheatLinks).toBeUndefined();
  await activate(page.getByRole('button',{name:'Table manager',exact:true}));
  const link=settings.getByRole('button',{name:'Link Reheat instructions',exact:true});
  await link.focus();await expect(link).toBeFocused();await link.press('Enter');
  await expect(confirm).toBeVisible();
  await page.screenshot({path:info.outputPath('reheat-confirmation-product.png'),fullPage:false});
  await activate(confirm.getByRole('button',{name:'Confirm',exact:true}));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const initial=(await savedStartup(page)).state.book,table=initial.tables.find(table=>table.name==='Meals')!;
  expect(table.columns.map(field=>field.name)).toEqual(['Meal','Date','Portions','Reheat','Calories']);
  const source=initial.sheets.find(sheet=>sheet.id===table.sheet)!,reheat=table.columns[3];
  expect(source.columns.find(column=>column.id===reheat.column)!.hidden).not.toBe(true);
  expect(source.groups).toContainEqual(expect.objectContaining({kind:'range',members:[reheat.column],table:table.id,collapsed:true}));
  const show=page.getByRole('button',{name:'Show Reheat',exact:true});
  await expect(show).toHaveAttribute('aria-pressed','false');
  await expect(cell(page,1,3)).not.toBeVisible();
  await show.scrollIntoViewIfNeeded();await expect(show).toBeVisible();
  await page.screenshot({path:info.outputPath('reheat-after-setup-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Meat + Meals',exact:true}));
  await expect(cell(page,1,2)).toHaveText('Instructions 0');
  await activate(cell(page,1,0));await page.locator('#formula').press('Escape');
  await cell(page,1,0).evaluate(element=>{
    const clipboardData=new DataTransfer();clipboardData.setData('text/plain','Example 1\t46001\tDo not overwrite old meal');
    element.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
  });
  await expect(page.locator('#error')).toContainText('Change the meal selection before editing');
  await expect(cell(page,1,0)).toHaveText('Example 0');
  await expect(cell(page,1,2)).toHaveText('Instructions 0');
  expect(await instructions(page)).toBe('Instructions 0');
  await activate(page.getByRole('button',{name:'Dismiss error',exact:true}));
  await expect(page.locator('#error')).toBeHidden();
  await edit(page,1,2,'Alias edit\nSecond instruction');expect(await instructions(page)).toBe('Alias edit\nSecond instruction');
  await history(page,'Undo','Instructions 0');
  await history(page,'Redo','Alias edit\nSecond instruction');
  await activate(cell(page,1,2));
  await page.locator('#formula').press('Escape');
  await expect(page.locator('#grid-scroll')).toBeFocused();
  await cell(page,1,2).evaluate(element=>{
    const clipboardData=new DataTransfer();clipboardData.setData('text/plain','Native pasted instructions');
    element.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
  });
  await expect(cell(page,1,2)).toHaveText('Native pasted instructions');
  expect(await instructions(page)).toBe('Native pasted instructions');
  await edit(page,1,2,'');expect(await instructions(page)).toBeNull();
  await history(page,'Undo','Native pasted instructions');
  await activate(page.getByRole('button',{name:'Meals',exact:true}));
  await activate(show);
  await expect(page.getByRole('button',{name:'Hide Reheat',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(cell(page,1,3)).toHaveText('Native pasted instructions');
  await edit(page,1,3,'Canonical edit');
  await activate(page.getByRole('button',{name:'Meat + Meals',exact:true}));
  await expect(cell(page,1,2)).toHaveText('Canonical edit');
  await page.reload();await expect(cell(page,1,2)).toHaveText('Canonical edit');
  expect(await instructions(page)).toBe('Canonical edit');
  await page.screenshot({path:info.outputPath('reheat-after-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Meals',exact:true}));
  await expect(cell(page,1,3)).toHaveText('Canonical edit');
  await page.screenshot({path:info.outputPath('reheat-canonical-product.png'),fullPage:false});
  preserved();
});
