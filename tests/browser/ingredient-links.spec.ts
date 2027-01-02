import {test,expect,type Page,type Locator} from '@playwright/test';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {syntheticStartupBoundary,savedStartup} from './startup-text-history-harness';

const cell=(page:Page,row:number,column:number)=>page.locator(`td[data-r="${row}"][data-c="${column}"]`).first();
async function activate(control:Locator){if(test.info().project.use.hasTouch)await control.tap();else await control.click();}
async function enter(page:Page,row:number,column:number,value:string){
  await activate(cell(page,row,column));await expect(cell(page,row,column)).toHaveClass(/active/);
  await page.locator('#formula').fill(value);await page.locator('#formula').press('Control+Enter');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
}
async function fixture(page:Page,mealRows=12,stress=false,summaryHeight?:number){
  if(process.env.FNT_INGREDIENT_LINKS_COMPILED==='1')await page.addInitScript(()=>{
    const prototype=Object.getPrototypeOf(navigator),descriptor=Object.getOwnPropertyDescriptor(prototype,'serviceWorker');
    if(!descriptor?.configurable||!Reflect.deleteProperty(prototype,'serviceWorker')||'serviceWorker'in navigator)throw Error('Could not establish the explicit no-Service-Worker fixture.');
  });
  await page.routeWebSocket('**/*',socket=>socket.close());
  const verify=await syntheticStartupBoundary(page);
  await page.evaluate(async({mealRows,stress,summaryHeight})=>{
    const path='/tests/ingredient-links-fixture.ts',storage='/src/storage.ts';
    const [{ingredientLinksFixture},{Store}]=await Promise.all([
      import(/* @vite-ignore */path) as Promise<typeof import('../ingredient-links-fixture')>,
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
    ]);
    const store=await Store.open();
    try{
      if(await store.load())throw Error('The isolated ingredient-link context is not empty.');
      const fixturePath='/tests/perf-ingredient-links-fixture.ts';
      const book=stress?(await import(/* @vite-ignore */fixturePath) as typeof import('../perf-ingredient-links-fixture')).performanceIngredientLinksFixture():ingredientLinksFixture(mealRows);
      if(summaryHeight!==undefined)book.sheets[0].rows[1].height=summaryHeight;
      await store.save(book,0,'Invented ingredient-link fixture');
    }finally{store.close();}
  },{mealRows,stress,summaryHeight});
  const compiled:Record<string,string>={},compiledMode=process.env.FNT_INGREDIENT_LINKS_COMPILED==='1';
  if(compiledMode)await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin!==new URL(test.info().project.use.baseURL!).origin||request.method()!=='GET'){await route.fallback();return;}
    if(['/src/main.ts','/src/app.ts','/@vite/client'].includes(url.pathname))throw Error('The compiled fixture requested a source App.');
    const relative=url.pathname==='/'?'index.html':url.pathname.startsWith('/fnt/')?decodeURIComponent(url.pathname.slice(5)):undefined;
    if(relative===undefined){await route.fallback();return;}
    if(relative.split('/').some(part=>part==='..'||part.includes('\\')))throw Error('Invalid compiled artifact path.');
    const path=resolve('docs',relative||'index.html');
    if(!existsSync(path))throw Error(`Missing compiled artifact: ${relative}`);
    const body=readFileSync(path),extension=path.split('.').at(-1)!;
    compiled[relative]=createHash('sha256').update(body).digest('hex');
    const types:Record<string,string>={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json',wasm:'application/wasm'};
    await route.fulfill({body,contentType:types[extension]??'application/octet-stream'});
  });
  await page.goto('/');await page.locator('#save-state').waitFor({state:'attached'});
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.getByRole('button',{name:'Meals',exact:true}).click();
  await expect(cell(page,2,3)).toHaveText(stress?'Invented stress ingredient 1':'Invented Alpha');
  return async()=>{
    verify();
    if(compiledMode){
      expect(Object.keys(compiled).some(path=>/^assets\/main-.*\.js$/.test(path))).toBe(true);
      expect(Object.keys(compiled).some(path=>path.endsWith('.css'))).toBe(true);
      await test.info().attach('compiled-artifact-pins',{body:JSON.stringify(compiled),contentType:'application/json'});
    }
  };
}
async function link(page:Page,linkGamma=false){
  await cell(page,2,3).click();await cell(page,linkGamma?4:3,3).click({modifiers:['Shift']});
  await page.getByRole('button',{name:'Link',exact:true}).click();
  const dialog=page.locator('dialog[open]');
  await expect(dialog.getByRole('button',{name:'Unlink',exact:true})).toHaveCount(0);
  await expect(dialog.getByRole('checkbox',{name:'Link Invented Beta',exact:true})).toBeChecked();
  if(linkGamma)await dialog.getByRole('checkbox',{name:'Link Invented Gamma',exact:true}).check();
  await dialog.getByRole('button',{name:'Apply',exact:true}).click();
  await expect(dialog).toHaveCount(0);await expect(page.locator('#save-state')).toContainText(/^Saved/);
}
test('links actual product rows, preserves the 72px grams cell, supports manual unlink and native Undo/Redo',async({page},info)=>{
  const verify=await fixture(page);
  const tools=await page.locator('.toolbar-tools>[data-toolbar-tool]').evaluateAll(elements=>elements.map(element=>element.getAttribute('data-toolbar-tool')));
  expect(tools.indexOf('action:ingredient-links')).toBe(tools.indexOf('action:delete-selection')+1);
  expect(tools.indexOf('action:meal-ingredient')).toBe(tools.indexOf('action:pin')-1);
  await link(page);
  const icon=cell(page,3,4).locator('[data-ingredient-link]');
  await expect(icon).toHaveCount(1);
  const width=await cell(page,3,4).evaluate(element=>{
    const box=element.getBoundingClientRect(),text=element.querySelector('.cell-value')!.getBoundingClientRect(),icon=element.querySelector('[data-ingredient-link]')!.getBoundingClientRect();
    return{width:box.width,textEnd:text.right,iconStart:icon.left};
  });
  expect(width.width).toBe(72);expect(width.textEnd).toBeLessThanOrEqual(width.iconStart);
  await page.screenshot({path:info.outputPath('product-link-72px.png')});
  await enter(page,2,4,'200');
  await expect(cell(page,3,4)).toHaveText('100');
  await enter(page,3,4,'37');
  await expect(cell(page,3,4)).toHaveText('37');await expect(icon).toHaveCount(0);
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await info.attach('before-native-undo',{body:JSON.stringify(await savedStartup(page)),contentType:'application/json'});
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(page.locator('#formula')).toHaveValue(/^=IF\(/);
  await page.locator('#formula').press('Control+Enter');
  await info.attach('after-native-undo',{body:JSON.stringify(await savedStartup(page)),contentType:'application/json'});
  await expect(icon).toHaveCount(1);
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.getByRole('button',{name:'Redo',exact:true}).click();
  await expect(page.locator('#formula')).toHaveValue('37');
  await page.locator('#formula').press('Control+Enter');await expect(icon).toHaveCount(0);
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await expect(cell(page,3,4)).toHaveText('37');expect((await savedStartup(page)).state.book.ingredientRelationships!.ingredientLinks).toEqual([]);
  await verify();
});
test('uses sheet order for one selection and a native divider only for multiple selections',async({page},info)=>{
  const verify=await fixture(page);
  await cell(page,3,3).click();await page.getByRole('button',{name:'Link',exact:true}).click();
  const dialog=page.locator('dialog[open]'),input=dialog.getByRole('button',{name:'Choose Base ingredient',exact:true});
  const list=page.getByRole('listbox',{name:'Base ingredient options',exact:true});
  await expect(dialog.locator('select option')).toHaveText(['Invented Alpha · row 3','Invented Beta · row 4','Invented Gamma · row 5']);
  await input.click();await expect(list.getByRole('separator')).toHaveCount(0);
  await page.keyboard.press('Escape');await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  await cell(page,3,3).click();await cell(page,4,3).click({modifiers:['Shift']});
  await page.getByRole('button',{name:'Link',exact:true}).click();
  await expect(dialog.locator('select option')).toHaveText(['Invented Beta · row 4','Invented Gamma · row 5','Invented Alpha · row 3']);
  await input.click();await expect(list.getByRole('separator')).toHaveCount(1);
  await page.screenshot({path:info.outputPath('product-base-picker-divider.png')});
  await page.keyboard.press('Escape');await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  await verify();
});
for(const deleted of ['target','base'] as const)test(`links manual rows and deletes the ${deleted} without an unlink step, preserving autosave and Undo/Redo`,async({page})=>{
  const verify=await fixture(page);
  await enter(page,2,3,'Invented manual base');
  await enter(page,3,3,'Invented manual target');
  await enter(page,3,4,'=25*2');
  await enter(page,3,5,'2');
  await enter(page,3,6,'tbsp');
  await cell(page,2,3).click();await cell(page,3,3).click({modifiers:['Shift']});
  await page.getByRole('button',{name:'Link',exact:true}).click();
  const dialog=page.locator('dialog[open]');
  await expect(dialog.getByRole('checkbox',{name:'Link Invented manual target',exact:true})).toBeChecked();
  await dialog.getByRole('button',{name:'Apply',exact:true}).click();
  await expect(dialog).toHaveCount(0);await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await enter(page,2,4,'200');
  await expect(cell(page,3,4)).toHaveText('100');
  await expect(cell(page,3,5)).toHaveText('4');
  const linked=await savedStartup(page),relationship=linked.state.book.ingredientRelationships!.ingredientLinks[0];
  expect(relationship.quantity?.converted).toBe(false);
  await activate(page.locator(`[data-row-select="${deleted==='base'?2:3}"] .row-index`));
  await page.getByRole('button',{name:'Delete',exact:true}).click();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect((await savedStartup(page)).state.book.ingredientRelationships!.ingredientLinks).toEqual([]);
  if(deleted==='base'){
    await expect(cell(page,2,3)).toHaveText('Invented manual target');
    await expect(cell(page,2,4)).toHaveText('100');
    await expect(cell(page,2,5)).toHaveText('4');
    await expect(cell(page,2,6)).toHaveText('tbsp');
    await expect(cell(page,2,4).locator('[data-ingredient-link]')).toHaveCount(0);
  }else await expect(page.locator('.grid td').filter({hasText:/^Invented manual target$/})).toHaveCount(0);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect((await savedStartup(page)).state.book.ingredientRelationships!.ingredientLinks).toEqual([]);
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect((await savedStartup(page)).state.book.ingredientRelationships!.ingredientLinks).toEqual([relationship]);
  await expect(cell(page,3,4)).toHaveText('100');
  await expect(cell(page,3,4).locator('[data-ingredient-link]')).toHaveCount(1);
  await page.getByRole('button',{name:'Redo',exact:true}).click();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect((await savedStartup(page)).state.book.ingredientRelationships!.ingredientLinks).toEqual([]);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect((await savedStartup(page)).state.book.ingredientRelationships!.ingredientLinks).toEqual([]);
  verify();
});
test('adds a meal as an ingredient, follows its source hyperlink and unlinks using the shared icon button',async({page},info)=>{
  const verify=await fixture(page);
  await cell(page,1,0).click();await page.getByRole('button',{name:'Add as ingredient',exact:true}).click();
  const dialog=page.locator('dialog[open]');
  const layout=await dialog.locator('.meal-log-fields').evaluate(element=>{
    const fields=element.querySelectorAll('.meal-log-field'),name=fields[0].getBoundingClientRect(),amount=fields[1].getBoundingClientRect();
    return{name:name.width,amount:amount.width,right:name.right,left:amount.left};
  });
  expect(layout.name).toBeGreaterThan(layout.amount*1.7);expect(layout.right).toBeLessThan(layout.left);
  await dialog.getByRole('textbox',{name:'Ingredient name',exact:true}).fill('Invented prepared soup');
  await dialog.getByRole('spinbutton',{name:'Whole meal grams',exact:true}).fill('500');
  await dialog.getByRole('button',{name:'Create linked ingredient',exact:true}).click();
  await page.getByRole('button',{name:'See ingredient',exact:true}).click();
  await expect(page.locator('[data-action="meal-ingredient"]')).toHaveCount(0);
  const ingredient=page.locator('td[data-c="0"]').filter({hasText:/^Invented prepared soup$/});
  const icon=ingredient.locator('[data-ingredient-link-meal]');
  await expect(icon).toHaveCount(1);
  await icon.click();const hint=page.locator('#shortcut-hint');
  await expect(hint.getByRole('button',{name:'Unlink',exact:true})).toHaveClass('icon-button');
  await expect(hint.getByRole('button',{name:'Unlink',exact:true}).locator('path')).toHaveAttribute('d','m10 5 2-2a4 4 0 0 1 6 6l-2 2M8 13l-2 2a4 4 0 0 0 6 6l2-2M3 4l18 16');
  await page.screenshot({path:info.outputPath('product-meal-link-tooltip.png')});
  await hint.getByRole('link',{name:'Invented soup',exact:true}).click();
  await expect(cell(page,1,0)).toHaveClass(/active/);
  await cell(page,2,4).click();await page.locator('#formula').fill('200');await page.locator('#formula').press('Enter');
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await icon.click();await hint.getByRole('button',{name:'Unlink',exact:true}).click();
  await expect(icon).toHaveCount(0);await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const saved=await savedStartup(page),state=saved.state.book.ingredientRelationships!;
  expect(state.mealIngredients).toEqual([]);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);await expect(icon).toHaveCount(0);
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(icon).toHaveCount(1);
  await verify();
});
test('refreshes cached link labels after a source ingredient rename',async({page})=>{
  const verify=await fixture(page);await link(page);
  await activate(page.getByRole('button',{name:'Ingredients',exact:true}));
  await enter(page,1,0,'Invented renamed Alpha');
  await activate(page.getByRole('button',{name:'Meals',exact:true}));
  await expect(cell(page,3,4).locator('[data-ingredient-link]')).toHaveAttribute('data-ingredient-link','Invented renamed Alpha');
  await expect(cell(page,3,4).locator('.cell-value')).toHaveText('50');
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await expect(cell(page,3,4).locator('[data-ingredient-link]')).toHaveAttribute('data-ingredient-link','Invented renamed Alpha');
  await verify();
});
test('keeps neighboring link actions tappable and preserves their tooltip across virtual redraws',async({page},info)=>{
  const verify=await fixture(page,120);await link(page,true);await enter(page,2,4,'200');
  const icon=cell(page,3,4).locator('[data-ingredient-link]');
  await icon.scrollIntoViewIfNeeded();
  if(test.info().project.use.hasTouch){
    const box=await icon.boundingBox();if(!box)throw Error('The native link action has no visible bounds.');
    await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
  }else await icon.click();
  const hint=page.locator('#shortcut-hint');await expect(hint).toHaveCount(1);
  await page.screenshot({path:info.outputPath('native-neighbor-link-tap.png')});
  await page.keyboard.press('Escape');await expect(hint).toHaveCount(0);
  const visibleAnchor=cell(page,4,4).locator('[data-ingredient-link]');
  await activate(visibleAnchor);
  if(!test.info().project.use.hasTouch){
    await page.mouse.move(20,20);await page.waitForTimeout(200);await visibleAnchor.focus();
  }
  await expect(hint).toHaveCount(1);
  const original=await hint.elementHandle(),originalAnchor=await visibleAnchor.elementHandle();
  await page.locator('#grid-scroll').evaluate(element=>{element.scrollTop+=33;});
  await expect.poll(()=>originalAnchor!.evaluate(element=>element.isConnected)).toBe(false);
  await expect(visibleAnchor).toHaveCount(1);await expect(hint).toHaveCount(1);
  expect(await hint.evaluate((element,original)=>element===original,original)).toBe(true);
  expect(await visibleAnchor.evaluate(button=>{
    const rect=button.getBoundingClientRect();
    return document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2)?.closest('[data-ingredient-link]')===button;
  })).toBe(true);
  await page.waitForTimeout(200);
  await expect(hint).toHaveCount(1);
  await page.screenshot({path:info.outputPath('native-link-after-virtual-redraw.png')});
  await page.locator('#grid-scroll').evaluate(element=>{
    const anchor=element.querySelector<HTMLElement>('td[data-r="4"][data-c="4"] [data-ingredient-link]')!;
    const header=[...element.querySelectorAll<HTMLElement>('.sticky-table-header')].find(header=>header.textContent?.trim()==='Grams');
    if(!header)throw Error('The native pinned Grams header is missing.');
    const box=anchor.getBoundingClientRect(),cover=header.getBoundingClientRect();
    element.scrollTop+=box.top+box.height/2-cover.top-cover.height/2;
  });
  await expect(hint).toHaveCount(0);
  await page.keyboard.press('Escape');await expect(hint).toHaveCount(0);
  await expect(cell(page,3,4).locator('.cell-value')).toHaveText('100');
  await verify();
});
test('keeps a clicked stress tooltip on its visible source and dismisses it after sticky headers redraw',async({page},info)=>{
  const verify=await fixture(page,12,true);
  await enter(page,2,4,'200');
  if(info.project.use.hasTouch&&await page.locator('#touch-edit-done').isVisible())await page.locator('#touch-edit-done').tap();
  const grid=page.locator('#grid-scroll'),hint=page.locator('#shortcut-hint');
  const resetScroll=()=>grid.evaluate(async element=>{
    element.scrollTop=0;
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  });
  const open=async(row:number)=>{
    const icon=cell(page,row,4).locator('[data-ingredient-link]');
    if(row===4)expect(await icon.evaluate(button=>{
      const rect=button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2));
    })).toBe(true);
    if(info.project.use.hasTouch){
      const box=await icon.boundingBox();if(!box)throw Error('The native stress link action has no bounds.');
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    }else await icon.click();
    await expect(hint).toHaveCount(1);
    return icon;
  };
  await resetScroll();
  const visible=await open(4),oldVisible=await visible.elementHandle(),original=await hint.elementHandle();
  await grid.evaluate(element=>{element.scrollTop=99;});
  await expect.poll(()=>oldVisible!.evaluate(element=>element.isConnected)).toBe(false);
  expect(await visible.evaluate(button=>{
    const rect=button.getBoundingClientRect();
    return button.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2));
  })).toBe(true);
  await page.waitForTimeout(250);
  expect(await original!.evaluate(element=>element.isConnected&&document.querySelector('#shortcut-hint')===element)).toBe(true);
  await page.screenshot({path:info.outputPath('stress-clicked-visible-source.png')});
  await resetScroll();await page.keyboard.press('Escape');await expect(hint).toHaveCount(0);
  const covered=await open(3),oldCovered=await covered.elementHandle(),coveredTip=await hint.elementHandle();
  await grid.evaluate(element=>{element.scrollTop=99;});
  await expect.poll(()=>oldCovered!.evaluate(element=>element.isConnected)).toBe(false);
  expect(await covered.evaluate(button=>{
    const rect=button.getBoundingClientRect();
    return !!document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2)?.closest('thead,.sticky-table-header');
  })).toBe(true);
  await expect.poll(()=>coveredTip!.evaluate(element=>element.isConnected)).toBe(false);
  if(!info.project.use.hasTouch){
    if(await hint.count())expect(await page.locator('[data-ingredient-link][aria-describedby~="shortcut-hint"]').evaluate(element=>element.closest('td')!.dataset.r)).not.toBe('3');
    await page.mouse.move(20,20);
  }
  await expect(hint).toHaveCount(0);
  await page.screenshot({path:info.outputPath('stress-covered-source-dismissed.png')});
  await verify();
});
test('keeps group chevrons on the actual first text line after warm scrolling, editing and column resizing',async({page},info)=>{
  const verify=await fixture(page,12,true,72),summary=cell(page,1,0),grid=page.locator('#grid-scroll');
  const aligned=async()=>{
    await expect(summary.locator('.summary-chevron')).toHaveCount(1);
    const error=await summary.evaluate(element=>{
      const value=element.querySelector('.cell-value')!,range=document.createRange();range.selectNodeContents(value);
      const line=[...range.getClientRects()].find(rect=>rect.height>0);
      if(!line)throw Error('The actual summary text has no first line.');
      const control=element.querySelector('.summary-chevron')!.getBoundingClientRect();
      return Math.abs(control.top+control.height/2-line.top-line.height/2);
    });
    expect(error).toBeLessThan(.5);
  };
  for(const top of [99,0,99,0]){
    await grid.evaluate(async(element,top)=>{
      element.scrollTop=top;
      await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    },top);
    await aligned();
  }
  await enter(page,1,0,'Invented summary first line\nSecond line\nThird line');
  if(info.project.use.hasTouch&&await page.locator('#touch-edit-done').isVisible())await page.locator('#touch-edit-done').tap();
  await page.getByRole('button',{name:'Wrap text',exact:true}).click();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await aligned();
  const tableSelection=page.getByRole('button',{name:'Table-constrained header selection',exact:true});
  if(await tableSelection.getAttribute('aria-pressed')==='true')await tableSelection.click();
  await expect(tableSelection).toHaveAttribute('aria-pressed','false');
  const width=await summary.evaluate(element=>element.getBoundingClientRect().width);
  const handle=page.locator('[data-resize-column="0"]'),box=await handle.boundingBox();
  if(!box)throw Error('The native column resize control has no bounds.');
  const resizePoint={x:box.x+box.width/2,y:box.y+box.height-3};
  const hit=await handle.evaluate((element,point)=>({
    exposed:element.contains(document.elementFromPoint(point.x,point.y)),
    center:document.elementFromPoint(point.x,element.getBoundingClientRect().top+element.getBoundingClientRect().height/2)?.outerHTML
  }),resizePoint);
  await info.attach('native-resize-hit',{body:Buffer.from(JSON.stringify(hit)),contentType:'application/json'});
  expect(hit.exposed).toBe(true);
  await page.mouse.move(resizePoint.x,resizePoint.y);await page.mouse.down();
  await page.mouse.move(resizePoint.x+40,resizePoint.y);await page.mouse.up();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect(await summary.evaluate(element=>element.getBoundingClientRect().width)).toBeGreaterThan(width+35);
  await aligned();
  for(const top of [99,0]){
    await grid.evaluate(async(element,top)=>{
      element.scrollTop=top;
      await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    },top);
    await aligned();
  }
  await page.screenshot({path:info.outputPath('native-group-first-line-after-resize.png')});
  await enter(page,1,0,'');
  if(info.project.use.hasTouch&&await page.locator('#touch-edit-done').isVisible())await page.locator('#touch-edit-done').tap();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await expect(summary.locator('.cell-value')).toHaveText('');
  expect(await summary.evaluate(element=>element.getBoundingClientRect().height)).toBeGreaterThan(60);
  for(const top of [99,0,99,0]){
    await grid.evaluate(async(element,top)=>{
      element.scrollTop=top;
      await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    },top);
    const bounds=await summary.evaluate(element=>{
      const cell=element.getBoundingClientRect(),control=element.querySelector('.summary-chevron')!.getBoundingClientRect();
      return{height:cell.height,error:Math.abs(cell.top+cell.height/2-control.top-control.height/2)};
    });
    expect(bounds.height).toBeGreaterThan(60);expect(bounds.error).toBeLessThan(.5);
  }
  await page.screenshot({path:info.outputPath('native-group-empty-row-after-resize.png')});
  await verify();
});
