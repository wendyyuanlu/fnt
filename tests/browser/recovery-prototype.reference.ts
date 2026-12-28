// Preserved previous navigation contract; the current workspace suite replaces it.
import {expect,test,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const modal=(page:Page)=>page.locator('dialog[open]');
const uiState=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('fnt-recovery-prototype-ui-v1')!));
const documentData=(book:Record<string,unknown>)=>{const data={...book};delete data.tableActivity;return data;};
async function hub(page:Page):Promise<void> {
  const d=modal(page);
  if(await d.count())await d.locator('.close').click();
  await page.locator('[data-demo-hub]').click();
  await expect(modal(page).getByRole('heading',{name:'Fnt data and backups',exact:true})).toBeVisible();
}
async function scenario(page:Page,value:string):Promise<void> {
  await modal(page).getByText('Demo controls · scenarios and sample tabs',{exact:true}).click();
  await modal(page).locator('[data-scenario]').selectOption(value);
}
async function historicalComparison(page:Page):Promise<void> {
  await modal(page).locator('[data-do=compare]').click();
  const frame=page.frameLocator('iframe[title="Compare versions"]');
  await expect(frame.locator('#totals')).not.toContainText('Reading');
  await frame.locator('#right-commits').click();
  await frame.locator('[data-commit=demo-9e72c31]').click();
  await expect(frame.locator('#totals')).toContainText('2 differences');
}
async function savedBook(page:Page):Promise<string> {
  return page.evaluate(async()=>{
    const r=indexedDB.open('fnt-recovery-prototype-v1');
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
    const get=db.transaction('state').objectStore('state').get('current');
    const value=await new Promise<string>((resolve,reject)=>{get.onsuccess=()=>resolve(JSON.stringify(get.result.book));get.onerror=()=>reject(get.error);});
    db.close();return value;
  });
}
test.beforeEach(async({page})=>{
  await page.goto('/recovery.html');
  await expect(modal(page).getByRole('heading',{name:'Fnt data and backups',exact:true})).toBeVisible();
});

test('full-page recovery hub is responsive, with separate save/sync/backup facts',async({page},info)=>{
  await expect(page.locator('#grid-scroll')).toBeVisible();
  await expect(modal(page)).toContainText('6 tabs · 22 records');
  await expect(modal(page)).toContainText('EXISTING: real Fnt grid');
  const overflow=await modal(page).evaluate(d=>({w:d.scrollWidth,c:d.clientWidth,rect:d.getBoundingClientRect().toJSON()}));
  expect(overflow.w).toBeLessThanOrEqual(overflow.c+1);
  expect(overflow.rect.x).toBe(0);
  expect(overflow.rect.y).toBe(0);
  expect(overflow.rect.width).toBe(page.viewportSize()!.width);
  expect(overflow.rect.height).toBe(page.viewportSize()!.height);
  await page.screenshot({path:info.outputPath('hub.png')});
  await modal(page).locator('.close').click();
  await expect(page.locator('td[data-r="1"][data-c="0"]')).toContainText('Rolled oats');
  await page.screenshot({path:info.outputPath('real-fnt-grid.png')});
});

test('every recovery entry is a full page with reachable actions and correct back navigation',async({page})=>{
  for(const action of ['backup','download','upload','github','file','history','connection','import','export']){
    await modal(page).locator(`[data-do=${action}]`).click();
    const d=modal(page);
    await expect(d).toHaveClass(/full-page/);
    const layout=await d.evaluate(surface=>{
      const footer=surface.querySelector('.recovery-footer')?.getBoundingClientRect();
      const content=surface.querySelector('.recovery-page-content')!;
      return {width:surface.scrollWidth,client:surface.clientWidth,footer:footer?{bottom:footer.bottom,top:footer.top}:null,overflow:content.scrollWidth-content.clientWidth};
    });
    expect(layout.width).toBeLessThanOrEqual(layout.client+1);
    expect(layout.overflow).toBeLessThanOrEqual(1);
    if(layout.footer){
      expect(layout.footer.bottom).toBeLessThanOrEqual(page.viewportSize()!.height);
      expect(layout.footer.top).toBeGreaterThanOrEqual(0);
    }
    await expect(d.locator('[data-do=back]')).toHaveCount(1);
    await expect(d.locator('.dialog-heading [data-do=back][data-page-back]')).toHaveCount(1);
    await expect(d.locator('.recovery-footer [data-do=back]')).toHaveCount(0);
    await d.locator('[data-page-back]').click();
    await expect(modal(page).getByRole('heading',{name:'Fnt data and backups',exact:true})).toBeVisible();
  }
});

test('desktop Recovery uses compact action groups and a real responsive section grid',async({page},info)=>{
  for(const width of [1320,1099,1100,390,320]){
    await page.setViewportSize({width,height:770});await hub(page);
    const sections=await modal(page).locator('.recovery-section').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON()));
    if(width>=1100){
      expect(Math.abs(sections[0].y-sections[1].y)).toBeLessThan(1);
      expect(sections[1].x).toBeGreaterThan(sections[0].x+sections[0].width);
    }else expect(sections[1].y).toBeGreaterThan(sections[0].y+sections[0].height);
    const buttons=await modal(page).locator('.recovery-linklist button').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON()).filter(box=>box.width>0));
    for(const box of buttons){
      expect(box.x+box.width).toBeLessThanOrEqual(width);
      if(width>=1100)expect(box.width).toBeLessThan(460);
      if(width<=600)expect(box.height).toBeGreaterThanOrEqual(44);
    }
    const overflow=await modal(page).locator('.recovery-page-content').evaluate(node=>node.scrollWidth-node.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    if(width===1320||width===390)await page.screenshot({path:info.outputPath(`compact-hub-${width}.png`),fullPage:false});
  }
});

test('compact connection actions wrap all current labels without turning the form into the hub grid',async({page})=>{
  for(const variant of [{connected:true,sync:'conflict'},{connected:true,sync:'paused'},{connected:false,sync:'disconnected'},{connected:false,sync:'paused'}]){
    await page.evaluate(value=>{
      const key='fnt-recovery-prototype-ui-v1',state=JSON.parse(localStorage.getItem(key)!);
      state.connected=value.connected;state.sync=value.sync;state.legacy=true;localStorage.setItem(key,JSON.stringify(state));
    },variant);
    await page.reload();
    await expect(modal(page).getByRole('heading',{name:'Fnt data and backups',exact:true})).toBeVisible();
    for(const width of [1320,390,320]){
      await page.setViewportSize({width,height:770});await hub(page);
      await modal(page).locator('[data-do=connection]').click();
      await expect(modal(page).locator('[data-do=browse]')).toHaveText(variant.connected?'Browse saved GitHub copies':'Connect to browse GitHub copies');
      await expect(modal(page).locator('[data-do=pause]')).toHaveText(variant.sync==='paused'?'Review before resuming sync…':'Pause automatic sync');
      await expect(modal(page).locator('[data-do=migration]')).toHaveText('Finish GitHub filename migration…');
      expect(await modal(page).locator('.recovery-page-content').evaluate(node=>getComputedStyle(node).display)).not.toBe('grid');
      const status=await modal(page).locator('.recovery-status > div').first().evaluate(node=>[...node.children].map(child=>child.getBoundingClientRect().toJSON()));
      expect(status[1].y).toBeGreaterThan(status[0].y+status[0].height);
      expect(status[2].y).toBeGreaterThan(status[1].y+status[1].height);
      const controls=await modal(page).locator('.recovery-linklist button').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().toJSON()));
      for(const box of controls){
        expect(box.x+box.width).toBeLessThanOrEqual(width);
        if(width>=1100)expect(box.width).toBeLessThan(460);
        if(width<=600)expect(box.height).toBeGreaterThanOrEqual(44);
      }
      await modal(page).locator('[data-page-back]').click();
      await expect(modal(page).getByRole('heading',{name:'Fnt data and backups',exact:true})).toBeVisible();
    }
  }
});

test('narrow mobile and landscape keep restore confirmations and primary actions on screen',async({page})=>{
  for(const viewport of [{width:320,height:568},{width:667,height:375}]){
    await page.setViewportSize(viewport);await hub(page);
    await modal(page).locator('[data-do=github]').click();
    await modal(page).getByRole('button',{name:'Preview selected copy',exact:true}).click();
    await modal(page).getByRole('button',{name:'Continue to restore…',exact:true}).click();
    const d=modal(page);
    await d.locator('[data-confirm]').check();
    const button=d.locator('[data-do=apply]');
    await expect(button).toBeEnabled();
    const box=await button.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x+box!.width).toBeLessThanOrEqual(viewport.width);
    expect(box!.y+box!.height).toBeLessThanOrEqual(viewport.height);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await d.locator('[data-page-back]').click();
    await expect(modal(page).getByRole('heading',{name:'Preview selected Fnt copy'})).toBeVisible();
  }
});

test('runtime refuses external calls, live mutations and production database names',async({page})=>{
  const result=await page.evaluate(async()=>{
    const errors:string[]=[];
    for(const url of ['https://api.github.com/user',location.origin+'/not-a-demo-write']){
      try{await fetch(url,{method:'POST'});}catch(e){errors.push(String(e));}
    }
    try{indexedDB.open('fnt-workbook-v1');}catch(e){errors.push(String(e));}
    return{errors,dbs:await indexedDB.databases(),serviceWorker:!!navigator.serviceWorker.controller};
  });

  expect(result.errors).toHaveLength(3);
  expect(result.dbs.map(d=>d.name)).toEqual(['fnt-recovery-prototype-v1']);
  expect(result.serviceWorker).toBe(false);
});

test('sync status card opens its conflict review directly with no source-selection detour',async({page})=>{
  await modal(page).locator('.recovery-status [data-do=review]').click();
  const frame=page.frameLocator('iframe[title="Compare versions"]');
  await expect(frame.locator('#totals')).toContainText('2 differences');
  await expect(frame.locator('#left-kind')).toHaveText('This device');
  await expect(frame.locator('#right-kind')).toContainText('Before breakfast correction');
  await expect(page.locator('.recovery-compare-shell > header')).toContainText('Review merge before Apply');
});

test('comparison reuses the shared heading with Back before title and mobile touch targets',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await modal(page).locator('.recovery-status [data-do=review]').click();
  const frame=page.frameLocator('iframe[title="Compare versions"]');
  const back=frame.getByRole('button',{name:'Back to workbook',exact:true});
  await expect(back).toBeVisible();
  const heading=await frame.locator('.top').evaluate(header=>{
    const button=header.querySelector<HTMLButtonElement>(':scope > button.icon-button')!;
    const title=header.querySelector('h1')!;
    return {before:button.nextElementSibling===title,button:button.getBoundingClientRect().toJSON(),title:title.getBoundingClientRect().toJSON()};
  });
  expect(heading.before).toBe(true);
  expect(heading.button.width).toBeGreaterThanOrEqual(44);
  expect(heading.button.height).toBeGreaterThanOrEqual(44);
  expect(heading.button.x+heading.button.width).toBeLessThanOrEqual(heading.title.x);
  await back.click();
  await expect(modal(page)).toBeVisible();
});

test('Kit previewer owns simulation labels and scenario controls outside the product flow',async({page})=>{
  await page.goto('/recovery-review.html');
  await expect(page.locator('.review-header')).toContainText('Synthetic data · no live writes · not deployed');
  const frame=page.frameLocator('iframe[title="Mobile full-page recovery prototype"]');
  const d=frame.locator('dialog[open]');
  await expect(d.getByRole('heading',{name:'Fnt data and backups',exact:true})).toBeVisible();
  await expect(d.locator('.recovery-kicker')).toBeHidden();
  await expect(d.locator('[data-review-only]').first()).toBeHidden();
  expect(await d.innerText()).not.toMatch(/\bsynthetic\b/i);
  await page.getByLabel('Review scenario',{exact:true}).selectOption('offline');
  await d.locator('[data-do=backup]').click();
  await d.locator('[data-do=continue]').click();
  await expect(d).toContainText(/offline/i);
  await expect(page.locator('.review-header')).toContainText('not deployed');
  await page.getByRole('button',{name:'Sample file',exact:true}).click();
  await expect(d.locator('[data-do=fixture]')).toBeHidden();
  await expect(d.locator('[data-file-status]')).toContainText('validated');
  await expect(d.locator('[data-file-status]')).not.toContainText(/synthetic/i);
});

test('clean presentation cannot hide the safety disclosure outside the shared previewer',async({page})=>{
  await page.goto('/recovery.html?presentation=clean');
  await expect(page.getByRole('complementary',{name:'Prototype safety'})).toBeVisible();
  await expect(modal(page).locator('.recovery-kicker')).toBeVisible();
});

test('Recovery and comparison share the rendered page frame and source card presentation',async({page},info)=>{
  const sourceStyle=await modal(page).locator('[data-do=backup]').evaluate(card=>{
    const style=getComputedStyle(card),name=getComputedStyle(card.querySelector('b')!),detail=getComputedStyle(card.querySelector('small')!);
    return {background:style.backgroundColor,border:style.borderColor,radius:style.borderRadius,padding:style.padding,name:name.fontSize,detail:detail.fontSize};
  });
  const recoveryFrame=await modal(page).evaluate(surface=>{
    const content=surface.querySelector('.page-content')!,header=surface.querySelector('.page-header')!;
    return {background:getComputedStyle(surface).backgroundColor,padding:getComputedStyle(content).paddingLeft,max:getComputedStyle(content).maxWidth,header:getComputedStyle(header).paddingLeft};
  });
  await expect(modal(page).locator('.recovery-lead')).toHaveCount(0);
  await expect(modal(page)).not.toContainText(/don't replace blindly|don’t replace blindly|Know what is saved|Keep a separate copy/);
  await page.screenshot({path:info.outputPath('cohesive-recovery-hub.png')});
  await modal(page).locator('[data-do=compare]').click();
  const frame=page.frameLocator('iframe[title="Compare versions"]');
  await expect(frame.locator('#right-kind')).toHaveText('Latest synced Fnt data');
  await expect(frame.locator('#totals')).toContainText('2 differences');
  const comparisonStyle=await frame.locator('#right-source-card').evaluate(card=>{
    const style=getComputedStyle(card),name=getComputedStyle(card.querySelector('b')!),detail=getComputedStyle(card.querySelector('small')!);
    return {background:style.backgroundColor,border:style.borderColor,radius:style.borderRadius,padding:style.padding,name:name.fontSize,detail:detail.fontSize};
  });
  expect(comparisonStyle).toEqual({...sourceStyle,border:'rgb(155, 184, 164)'});
  const comparisonFrame=await frame.locator('body').evaluate(body=>{
    const content=body.querySelector('.page-content')!,header=body.querySelector('.page-header')!;
    return {background:getComputedStyle(body).backgroundColor,padding:getComputedStyle(content).paddingLeft,max:getComputedStyle(content).maxWidth,header:getComputedStyle(header).paddingLeft};
  });
  expect(comparisonFrame).toEqual(recoveryFrame);
  await page.screenshot({path:info.outputPath('cohesive-comparison-page.png')});
  await frame.getByRole('button',{name:'Back to workbook',exact:true}).click();
  await modal(page).locator('[data-do=github]').click();
  const d=modal(page);
  const heading=await d.locator('.dialog-heading').evaluate(header=>header.querySelector('[data-page-back]')!.nextElementSibling?.tagName);
  expect(heading).toBe('H1');
  await page.screenshot({path:info.outputPath('cohesive-restore-picker.png')});
  await d.locator('[data-do=preview]').click();
  await expect(d.locator('.source-details > summary > .navigation-icon')).toBeAttached();
  await page.screenshot({path:info.outputPath('cohesive-source-preview.png')});
  await d.locator('[data-do=restore]').click();
  await expect(d.locator('section.source')).toBeVisible();
  await page.screenshot({path:info.outputPath('cohesive-restore-confirmation.png')});
});

test('preview header is compact and scenario selection immediately explains its actual effect',async({page})=>{
  await page.setViewportSize({width:1020,height:900});
  await page.goto('/recovery-review.html');
  const header=page.locator('.review-header');
  const frame=page.frameLocator('iframe[title="Mobile full-page recovery prototype"]');
  await expect(frame.locator('dialog[open]')).toBeVisible();
  expect((await header.innerText()).match(/synthetic/gi)).toHaveLength(1);
  expect((await header.boundingBox())!.height).toBeLessThanOrEqual(80);
  const select=page.getByLabel('Review scenario',{exact:true});
  await select.selectOption('missing');
  await expect(header.getByRole('status')).toHaveText('Current backup: 5/6 photos');
  await expect(frame.locator('.recovery-status')).toContainText('5/6 photos');
  await select.selectOption('offline');
  await expect(header.getByRole('status')).toHaveText('GitHub backup blocked; downloads work');
  await page.reload();
  await expect(select).toHaveValue('offline');
  await expect(header.getByRole('status')).toHaveText('GitHub backup blocked; downloads work');
  await select.selectOption('oversize');
  await expect(header.getByRole('status')).toHaveText('Prototype limit: 64 MiB; sample backup: 72 MiB');
  await page.getByRole('button',{name:'Reset data',exact:true}).click();
  await frame.locator('dialog[open] [data-do=reset]').click();
  await expect(select).toHaveValue('normal');
  await expect(header.getByRole('status')).toBeHidden();
});

test('an already controlled origin stops before application startup without changing saved data',async({page})=>{
  const before=await savedBook(page);
  await page.addInitScript(()=>{
    Object.defineProperty(navigator.serviceWorker,'controller',{configurable:true,get:()=>({})});
  });
  await page.reload();
  await expect(page.locator('body')).toContainText('launch the prototype on a different fresh loopback port');
  await expect(page.locator('[data-demo-hub]')).toHaveCount(0);
  expect(await savedBook(page)).toBe(before);
});

test('device name persists on typing, close, another dialog and reload',async({page})=>{
  await modal(page).locator('[data-do=backup]').click();
  await modal(page).locator('[data-device]').fill('Kitchen Pixel');
  await expect(modal(page).locator('[data-filename]')).toContainText('kitchen-pixel_');
  await modal(page).locator('.close').click();
  await page.reload();
  await expect(modal(page).getByRole('heading',{name:'Fnt data and backups',exact:true})).toBeVisible();
  await modal(page).locator('[data-do=download]').click();
  await expect(modal(page).locator('[data-device]')).toHaveValue('Kitchen Pixel');
  await modal(page).locator('[data-do=back]').click();
  await modal(page).locator('[data-do=upload]').click();
  await modal(page).locator('[data-do=fixture]').click();
  await modal(page).locator('[data-do=preview]').click();
  await expect(modal(page).locator('[data-device]')).toHaveValue('Kitchen Pixel');
});

for(const optional of [false,true])test(`GitHub create is a separate demo backup; optional download=${optional}`,async({page})=>{
  const before=await savedBook(page),downloads:string[]=[];
  page.on('download',download=>downloads.push(download.suggestedFilename()));
  await modal(page).locator('[data-do=backup]').click();
  if(optional)await modal(page).locator('[data-optional-download]').check();
  await modal(page).locator('[data-do=continue]').click();
  await expect(modal(page).getByRole('heading',{name:'Demo backup ready'})).toBeVisible();
  expect(await savedBook(page)).toBe(before);
  expect(downloads).toHaveLength(optional?1:0);
  const state=await uiState(page);
  expect(state.backups).toHaveLength(3);
  expect(state.backups[0].assets.filter((a:{kind:string})=>a.kind==='photo')).toHaveLength(6);
  if(optional)expect(downloads[0]).toBe(state.backups[0].path.split('/').pop());
});

test('existing fixture file validates and uploads without changing current tabs or capture provenance',async({page})=>{
  const before=await savedBook(page),fixture=(await uiState(page)).backups[0];
  await modal(page).locator('[data-do=upload]').click();
  await modal(page).locator('[data-file]').setInputFiles({name:'demo-existing.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(modal(page).locator('[data-file-status]')).toContainText('validated');
  await modal(page).locator('[data-do=preview]').click();
  await expect(modal(page).locator('dt:has-text("Destination") + dd')).toContainText('demo-user/fnt-private · main · backups/');
  await expect(modal(page).locator('dt:has-text("Destination") + dd')).not.toContainText('This browser');
  await modal(page).locator('[data-do=upload]').click();
  await expect(modal(page).getByRole('heading',{name:'Existing file upload simulated'})).toBeVisible();
  expect(await savedBook(page)).toBe(before);
  expect((await uiState(page)).backups[0].captured).toBe(fixture.captured);
  expect((await uiState(page)).backups[0].device).toBe(fixture.device);
  await expect(modal(page).locator('dt:has-text("Destination") + dd')).toContainText((await uiState(page)).backups[0].path);
});

test('file selection never restores immediately; damaged and oversize sources stay blocked',async({page})=>{
  const before=await savedBook(page);
  await modal(page).locator('[data-do=file]').click();
  await modal(page).locator('[data-do=fixture]').click();
  expect(await savedBook(page)).toBe(before);
  await modal(page).locator('[data-demo-tests] > summary').click();
  await modal(page).locator('[data-do=invalid]').click();
  await expect(modal(page).getByRole('alert')).toContainText('damaged');
  await modal(page).locator('[data-do=preview]').click();
  await expect(modal(page).getByRole('alert')).toContainText('Select and validate');
  await modal(page).locator('[data-do=oversize]').click();
  await expect(modal(page).getByRole('alert')).toContainText('64 MiB');
  expect(await savedBook(page)).toBe(before);
});

test('selected historical commit previews exact scope and restores only after final confirmation',async({page},info)=>{
  await modal(page).locator('[data-do=github]').click();
  await modal(page).getByRole('tab',{name:'Commit history'}).click();
  await modal(page).getByText('Before breakfast correction',{exact:true}).click();
  await modal(page).locator('[data-do=preview]').click();
  await expect(modal(page)).toContainText('demo-9e72c31');
  await expect(modal(page)).toContainText('2026');
  await expect(modal(page)).toContainText('UTC-07:00');
  await expect(modal(page)).not.toContainText('PDT');
  await expect(modal(page)).toContainText('4 of 6 available');
  await expect(modal(page)).toContainText('0 available');
  await page.screenshot({path:info.outputPath('commit-source-preview.png')});
  await modal(page).locator('[data-do=restore]').click();
  await expect(modal(page).locator('[data-do=apply]')).toBeDisabled();
  await modal(page).locator('[data-confirm]').check();
  await page.screenshot({path:info.outputPath('whole-copy-confirmation.png')});
  await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).getByRole('heading',{name:'Synthetic restore complete - limited assets'})).toBeVisible();
  const state=await uiState(page);
  expect(state.sync).toBe('disconnected');
  expect(state.history[0].label).toContain('Before restore');
  expect(state.currentPackage.missingPhotos).toHaveLength(2);
  await modal(page).locator('.close').click();
  await expect(page.locator('td[data-r="1"][data-c="2"]')).toHaveText('148');
});

test('saved-copy preview browses real source tabs without edits and comparison Back returns to that preview',async({page},info)=>{
  const before=await savedBook(page);
  await modal(page).locator('[data-do=github]').click();
  await modal(page).locator('[data-do=commit]').click();
  await modal(page).getByText('Before breakfast correction',{exact:true}).click();
  await modal(page).locator('[data-do=preview]').click();
  let preview=page.frameLocator('iframe[title="Browse saved Fnt copy"]');
  await expect(preview.locator('td[data-r="1"][data-c="2"]')).toHaveText('148');
  await expect.poll(()=>preview.locator('#grid-scroll').evaluate(grid=>grid.scrollTop)).toBe(0);
  await preview.locator('#grid-scroll').evaluate(grid=>{grid.scrollTop=80;});
  const pinned=preview.locator('.sticky-table-header').first();
  await expect(pinned).toHaveCSS('opacity','1');
  await preview.locator('#grid-scroll').evaluate(grid=>{grid.scrollTop=0;});
  await expect(preview.locator('#formula')).toHaveAttribute('readonly','');
  await expect(preview.getByRole('button',{name:'Bold',exact:true})).toBeDisabled();
  await preview.getByRole('button',{name:'Meals',exact:true}).click();
  await expect(preview.getByRole('grid',{name:'Meals',exact:true})).toBeVisible();
  await preview.getByRole('button',{name:'Ingredients',exact:true}).click();
  await preview.locator('#grid-scroll').click({position:{x:50,y:70}});
  await page.keyboard.type('999');
  await expect(preview.locator('td[data-r="1"][data-c="2"]')).toHaveText('148');
  await page.screenshot({path:info.outputPath('interactive-source-preview.png')});
  await modal(page).locator('[data-do=compare]').click();
  const comparison=page.frameLocator('iframe[title="Compare versions"]');
  await expect(comparison.locator('#totals')).toContainText('2 differences');
  await comparison.getByRole('button',{name:'Back to workbook',exact:true}).click();
  await expect(modal(page).getByRole('heading',{name:'Preview selected Fnt copy',exact:true})).toBeVisible();
  await expect(modal(page)).toContainText('demo-9e72c31');
  preview=page.frameLocator('iframe[title="Browse saved Fnt copy"]');
  await expect(preview.locator('td[data-r="1"][data-c="2"]')).toHaveText('148');
  await modal(page).locator('[data-do=back]').click();
  await expect(modal(page).getByText('Before breakfast correction',{exact:true}).locator('..').locator('..').locator('input')).toBeChecked();
  expect(await savedBook(page)).toBe(before);
  await expect.poll(()=>page.evaluate(async()=>(await indexedDB.databases()).map(db=>db.name))).toEqual(['fnt-recovery-prototype-v1']);
});

test('comparison source actions target either side directly without a side selector or separate toolbar',async({page},info)=>{
  const before=await savedBook(page),state=await uiState(page),fixture=state.backups[0],synced=state.syncedCopy;
  await modal(page).locator('[data-do=compare]').click();
  await expect(modal(page)).toHaveCount(0);
  const frame=page.frameLocator('iframe[title="Compare versions"]');
  await expect(frame.locator('#right-kind')).toHaveText('Latest synced Fnt data');
  await expect(frame.locator('#totals')).toContainText('2 differences');
  await page.screenshot({path:info.outputPath('latest-synced-differences.png')});
  await expect(frame.locator('.source-side-selector,.source-tools')).toHaveCount(0);
  await expect(frame.locator('.source-actions:visible')).toHaveCount(2);
  await expect(frame.locator('#left-source-card #left-commits')).toBeVisible();
  await expect(frame.locator('#right-source-card #right-commits')).toBeVisible();
  for(const side of ['left','right']){
    for(const action of ['commits','github']){
      await expect(frame.locator(`#${side}-${action} .toolbar-icon`)).toBeVisible();
      await expect(frame.locator(`#${side}-${action}`)).toHaveText('');
    }
  }
  for(const selector of ['#right-local > .toolbar-icon','#right-source-card .file-action > .toolbar-icon']){
    const glyph=await frame.locator(selector).boundingBox();
    expect(glyph!.width).toBe(18);expect(glyph!.height).toBe(18);
  }
  await frame.locator('#left-github').click();
  await frame.locator('[data-upload]').first().click();
  await expect(frame.locator('#left-kind')).toContainText('Pixel');
  await expect(frame.locator('#right-kind')).toHaveText('Latest synced Fnt data');
  await frame.locator('#right-commits').focus();
  await page.keyboard.press('Enter');
  await frame.locator('[data-commit=demo-9e72c31]').click();
  await expect(frame.locator('#right-kind')).toContainText('Before breakfast');
  await expect(frame.locator('#left-kind')).toContainText('Pixel');
  await frame.locator('#right-file').setInputFiles({name:'selected-backup.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(frame.locator('#right-kind')).toHaveText('selected-backup.fnt.json');
  await expect(frame.locator('#left-kind')).toContainText('Pixel');
  await expect(frame.locator('#right-source')).toHaveAttribute('title',fixture.path);
  await frame.locator('.source-details > summary').click();
  await expect(frame.locator('[aria-label="Right source details"]')).toContainText(fixture.path);
  await expect(frame.locator('#totals')).not.toContainText('Reading');
  await page.screenshot({path:info.outputPath('direct-comparison-source-controls.png')});
  await frame.getByRole('button',{name:'Back to workbook',exact:true}).click();
  await expect(modal(page).getByRole('heading',{name:'Fnt data and backups',exact:true})).toBeVisible();
  expect(await savedBook(page)).toBe(before);
  expect((await uiState(page)).sync).toBe('paused');
  expect((await uiState(page)).syncedCopy).toEqual(synced);
  await page.reload();
  await modal(page).locator('[data-do=compare]').click();
  await expect(frame.locator('#totals')).toContainText('2 differences');
  expect((await uiState(page)).syncedCopy).toEqual(synced);
});

test('direct source actions reduce measured source-area height at desktop and narrow mobile widths',async({page})=>{
  const baseline: {panel:string;viewport:{width:number};sourceAreaHeight:number}[]=JSON.parse(await readFile(resolve('prototypes','recovery-log','evidence','source-actions-v1-before-capture-report.json'),'utf8'));
  const fixture=(await uiState(page)).backups[0];
  await modal(page).locator('[data-do=compare]').click();
  const frame=page.frameLocator('iframe[title="Compare versions"]');
  await expect(frame.locator('#totals')).not.toContainText('Reading');
  await frame.locator('#left-github').click();
  await frame.locator('[data-upload]').first().click();
  await frame.locator('#right-file').setInputFiles({name:'selected-backup.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(frame.locator('#right-kind')).toHaveText('selected-backup.fnt.json');
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:770});
    const measured=await frame.locator('body').evaluate(body=>({
      height:body.querySelector('.source-details')!.getBoundingClientRect().top-body.querySelector('.sources')!.getBoundingClientRect().top,
      overflow:document.documentElement.scrollWidth-innerWidth,
    }));
    expect(measured.height).toBeLessThan(baseline.find(capture=>capture.panel==='selected'&&capture.viewport.width===width)!.sourceAreaHeight);
    expect(measured.overflow).toBe(0);
    await expect(frame.locator('.source-actions:visible')).toHaveCount(2);
    await expect(frame.locator('.source-actions .toolbar-icon')).toHaveCount(8);
    for(const glyph of await frame.locator('.source-actions .toolbar-icon').all()){
      const box=(await glyph.boundingBox())!;
      expect(box.width).toBe(18);expect(box.height).toBe(18);
    }
    if(width<720){
      for(const control of await frame.locator('.source-actions button,.source-actions .file-action').all()){
        const box=(await control.boundingBox())!;
        expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
      }
    }
  }
});

for(const updateRemote of [false,true])test(`real comparison applies selected values with remote update=${updateRemote}`,async({page},info)=>{
  const synced=(await uiState(page)).syncedCopy;
  await historicalComparison(page);
  const frame=page.frameLocator('iframe[title="Compare versions"]');
  await expect(frame.locator('#totals')).not.toContainText('Reading');
  await frame.locator('.bulk-disclosure > summary').click();
  await frame.locator('#bulk-buttons button').nth(1).click();
  await page.screenshot({path:info.outputPath('real-comparison.png')});
  await frame.locator('#submit-decision').click();
  await frame.locator('#apply-selection').click();
  await expect(modal(page).getByRole('heading',{name:'Apply merge to this device',exact:true})).toBeVisible();
  await modal(page).locator('[data-remote]').setChecked(updateRemote);
  await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).getByRole('heading',{name:'Synthetic merge applied'})).toBeVisible();
  await modal(page).locator('.close').click();
  await expect(page.locator('td[data-r="1"][data-c="2"]')).toHaveText('148');
  const after=(await uiState(page)).syncedCopy;
  if(updateRemote){
    expect(JSON.stringify(after.book)).toBe(await savedBook(page));
    expect(after.revision).not.toBe(synced.revision);
    expect(after.assets.every((asset:{kind:string})=>asset.kind==='excel')).toBe(true);
    expect(after.missingPhotos).toHaveLength(6);
  }else expect(after).toEqual(synced);
});

for(const state of ['missing','offline','error','oversize','stale'])test(`scenario ${state} is explicit, never a generic success`,async({page})=>{
  await scenario(page,state);
  if(state==='stale'){
    await modal(page).getByText('Advanced and browser settings',{exact:true}).click();
    await modal(page).locator('[data-do=remote]').click();
    await modal(page).locator('[data-confirm]').check();
    await modal(page).locator('[data-do=apply]').click();
  }else{
    await modal(page).locator('[data-do=backup]').click();
    await modal(page).locator('[data-do=continue]').click();
    if(state==='missing'){
      await expect(modal(page).getByRole('heading',{name:'Backup is missing photo files'})).toBeVisible();
      await modal(page).locator('[data-do=incomplete]').click();
      await expect(modal(page).getByRole('heading',{name:'Incomplete demo backup created'})).toBeVisible();
      return;
    }
  }
  await expect(modal(page).getByRole('heading',{name:'Action not completed'})).toBeVisible();
  await expect(modal(page).getByRole('alert')).toContainText('No success receipt');
});

for(const target of ['Ingredients','Meals','Master'])test(`reviewed ${target} import preserves other tabs and records recovery`,async({page})=>{
  await modal(page).locator('[data-do=import]').click();
  await modal(page).locator(`[data-do=${target.toLowerCase()}]`).click();
  await modal(page).locator('[data-do=choose]').click();
  if(target==='Master'){
    await expect(modal(page)).toContainText('Import blocked');
    await modal(page).locator('[data-do=resolve]').click();
  }
  await modal(page).locator('[data-do=apply]').click();
  await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).getByRole('heading',{name:'Synthetic import applied'})).toBeVisible();
  expect((await uiState(page)).history[0].label).toBe('Before '+target+' import');
});

test('connection separates browse, paused review, previous read-only reviews and disconnect',async({page})=>{
  await modal(page).locator('[data-do=connection]').click();
  await modal(page).locator('[data-do=recheck]').click();
  await expect(modal(page).getByRole('heading',{name:'Paused sync review refreshed'})).toBeVisible();
  await modal(page).locator('[data-do=back]').click();
  await modal(page).locator('[data-do=previous]').click();
  await modal(page).locator('[data-do=review-0]').click();
  const frame=page.frameLocator('iframe');
  await expect(frame.locator('#submit-decision')).toBeDisabled();
  await expect(frame.locator('.source-actions').first()).not.toBeVisible();
  await page.locator('[data-compare-close]').click();
  await expect(modal(page).getByRole('heading',{name:'Previous sync reviews',exact:true})).toBeVisible();
  await hub(page);
  await modal(page).locator('[data-do=connection]').click();
  await modal(page).locator('[data-do=disconnect]').click();
  await modal(page).locator('[data-do=disconnect]').click();
  await expect(modal(page).getByRole('heading',{name:'Demo device disconnected'})).toBeVisible();
  await modal(page).locator('[data-do=back]').click();
  const fixture=(await uiState(page)).backups[0];
  await modal(page).locator('[data-do=compare]').click();
  const comparison=page.frameLocator('iframe[title="Compare versions"]');
  await expect(comparison.locator('#right-kind')).toBeVisible();
  await comparison.locator('#right-file').setInputFiles({name:'offline-backup.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(comparison.locator('#right-kind')).toHaveText('offline-backup.fnt.json');
  expect((await uiState(page)).connected).toBe(false);
});

test('full-backup restore keeps available assets; source search and cancellation are non-destructive',async({page})=>{
  const before=await savedBook(page);
  await modal(page).locator('[data-do=github]').click();
  await modal(page).locator('[data-search]').fill('no-such-source');
  await expect(modal(page)).toContainText('No copies match');
  await modal(page).locator('[data-search]').fill('Laptop');
  await expect(modal(page).locator('.recovery-source-row')).toHaveCount(1);
  await modal(page).locator('[data-do=preview]').click();
  await expect(modal(page)).toContainText('6 of 6 available');
  await modal(page).locator('[data-do=restore]').click();
  await modal(page).locator('[data-do=back]').click();
  expect(await savedBook(page)).toBe(before);
  await modal(page).locator('[data-do=restore]').click();
  await modal(page).locator('[data-confirm]').check();
  await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).getByRole('heading',{name:'Synthetic restore complete',exact:true})).toBeVisible();
  const data=await uiState(page);
  expect(data.currentPackage.assets.filter((asset:{kind:string})=>asset.kind==='photo')).toHaveLength(6);
  expect(data.currentPackage.assets.filter((asset:{kind:string})=>asset.kind==='excel')).toHaveLength(2);
});

test('file restore and tabs-only history restore use the final explicit replacement boundary',async({page})=>{
  await modal(page).locator('[data-do=file]').click();
  await modal(page).locator('[data-demo-tests] > summary').click();
  await modal(page).locator('[data-do=partial]').click();
  await modal(page).locator('[data-do=preview]').click();
  await modal(page).locator('[data-do=restore]').click();
  await modal(page).locator('[data-confirm]').check();
  await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).getByRole('heading',{name:'Synthetic restore complete - limited assets'})).toBeVisible();
  await hub(page);
  await modal(page).locator('[data-do=history]').click();
  const row=modal(page).locator('.recovery-history-row').filter({hasText:'Automatic local save'});
  await row.getByRole('button',{name:'Restore…',exact:true}).click();
  await modal(page).locator('summary').click();
  await expect(modal(page).locator('.recovery-scope tr').filter({hasText:'Photo files'})).toContainText('0 of 6 available');
  await modal(page).locator('[data-do=restore]').click();
  await modal(page).locator('[data-confirm]').check();
  await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).getByRole('heading',{name:'Synthetic restore complete - limited assets'})).toBeVisible();
  expect((await uiState(page)).currentPackage.assets).toHaveLength(0);
});

test('restoring historical asset gaps never substitutes current original Excel files afterward',async({page})=>{
  await modal(page).locator('[data-do=file]').click();
  await modal(page).locator('[data-demo-tests] > summary').click();
  await modal(page).locator('[data-do=partial]').click();
  await modal(page).locator('[data-do=preview]').click();
  await modal(page).locator('[data-do=restore]').click();
  await modal(page).locator('[data-confirm]').check();
  await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).getByRole('heading',{name:'Synthetic restore complete - limited assets'})).toBeVisible();
  await hub(page);
  await modal(page).locator('[data-do=export]').click();
  await modal(page).locator('[data-do=original]').click();
  await expect(modal(page)).toContainText('No original imported Excel files are available');
  await expect(modal(page).getByRole('button',{name:'Download original file'})).toHaveCount(0);
});

test('comparison Sync routes to connection; file selection stays in comparison and rejects non-demo data',async({page})=>{
  await historicalComparison(page);
  let frame=page.frameLocator('iframe');
  await expect(frame.locator('#totals')).not.toContainText('Reading');
  await frame.getByRole('button',{name:'Sync',exact:true}).click();
  await expect(modal(page).getByRole('heading',{name:'GitHub connection and sync',exact:true})).toBeVisible();
  await hub(page);
  await historicalComparison(page);
  frame=page.frameLocator('iframe');
  await expect(frame.locator('#totals')).not.toContainText('Reading');
  const previous=await frame.locator('#right-kind').innerText();
  await frame.locator('#right-file').setInputFiles({name:'not-a-demo.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await expect(frame.locator('#error')).toBeVisible();
  await expect(frame.locator('#right-kind')).toHaveText(previous);
  await expect(modal(page)).toHaveCount(0);
});

test('browse-only reconnect never silently starts sync; compatible merge remains a separate confirmation',async({page})=>{
  await modal(page).locator('[data-do=connection]').click();
  await modal(page).locator('[data-do=disconnect]').click();
  await modal(page).locator('[data-do=disconnect]').click();
  await hub(page);
  await modal(page).locator('[data-do=github]').click();
  await expect(modal(page).getByRole('heading',{name:'Connect to browse GitHub copies'})).toBeVisible();
  await modal(page).locator('[data-do=connect]').click();
  expect((await uiState(page)).sync).toBe('paused');
  await hub(page);
  await modal(page).locator('[data-do=connection]').click();
  await modal(page).locator('[data-do=sync]').click();
  await modal(page).locator('[data-do=compatible]').click();
  await expect(modal(page)).toContainText('Nothing has been applied or uploaded');
  await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).getByRole('heading',{name:'Compatible merge simulated'})).toBeVisible();
  expect((await uiState(page)).sync).toBe('ready');
  expect(documentData((await uiState(page)).syncedCopy.book)).toEqual(documentData(JSON.parse(await savedBook(page))));
});

test('shared-copy replacement preserves the actual displaced revision and excludes photo bytes',async({page})=>{
  const before=await savedBook(page),synced=(await uiState(page)).syncedCopy;
  await modal(page).getByText('Advanced and browser settings',{exact:true}).click();
  await modal(page).locator('[data-do=remote]').click();
  await expect(modal(page)).toContainText(synced.revision);
  await modal(page).locator('[data-confirm]').check();
  await modal(page).locator('[data-do=apply]').click();
  const state=await uiState(page);
  expect(state.history[0].book).toEqual(synced.book);
  expect(state.history[0].revision).toBe(synced.revision);
  expect(documentData(state.syncedCopy.book)).toEqual(documentData(JSON.parse(before)));
  expect(state.syncedCopy.assets.every((asset:{kind:string})=>asset.kind==='excel')).toBe(true);
  expect(state.syncedCopy.missingPhotos).toHaveLength(6);
  expect(await savedBook(page)).toBe(before);
  await hub(page);
  await modal(page).locator('[data-do=history]').click();
  const displaced=modal(page).locator('.recovery-history-row').first();
  await expect(displaced).toContainText('0/6 photo files · 2 original Excel files');
  await expect(displaced).not.toContainText('No historical photo or Excel package');
  await displaced.locator('[data-do=preview-0]').click();
  await modal(page).locator('summary').click();
  await expect(modal(page).locator('.recovery-scope')).toContainText('0 of 6 available');
  await expect(modal(page).locator('.recovery-scope')).toContainText('2 available');
});
test('repeated unchanged import is blocked instead of silently duplicating records',async({page})=>{
  await modal(page).locator('[data-do=import]').click();
  await modal(page).locator('[data-do=ingredients]').click();
  await modal(page).locator('[data-do=choose]').click();
  await modal(page).locator('[data-do=apply]').click();
  await modal(page).locator('[data-do=apply]').click();
  await hub(page);
  const before=await savedBook(page);
  await modal(page).locator('[data-do=import]').click();
  await modal(page).locator('[data-do=ingredients]').click();
  await modal(page).locator('[data-do=choose]').click();
  await expect(modal(page).getByRole('heading',{name:'Unchanged source already imported'})).toBeVisible();
  expect(await savedBook(page)).toBe(before);
});

test('history has preview, restore and named archive download, with thin-copy limits',async({page})=>{
  await modal(page).locator('[data-do=history]').click();
  await expect(modal(page)).toContainText('No backup-file download for this entry');
  await modal(page).locator('[data-do=preview-1]').click();
  await page.keyboard.press('Escape');
  await expect(modal(page).getByRole('heading',{name:'Local recovery history',exact:true})).toBeVisible();
  await modal(page).locator('[data-do=download-0]').click();
  await expect(modal(page).locator('dt:has-text("Destination") + dd')).toHaveText('File download to this device · no Fnt data replacement');
  const download=page.waitForEvent('download');
  await modal(page).locator('[data-do=download]').click();
  expect((await download).suggestedFilename()).toMatch(/^pixel-chrome_\d\d-\d\d-\d\d_\d\d-\d\d-\d\d.fnt.json$/);
});

test('clean preview retains the original Back and truthful upload/history asset facts',async({page},info)=>{
  const fixture=(await uiState(page)).backups[0];
  await page.setViewportSize({width:1020,height:1100});
  await page.goto('/recovery-review.html');
  const frame=page.frameLocator('iframe[title="Mobile full-page recovery prototype"]');
  const d=frame.locator('dialog[open]');
  await d.locator('[data-do=upload]').click();
  await d.locator('[data-file]').setInputFiles({name:'review-file.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await d.locator('[data-do=preview]').click();
  await expect(d.locator('dt:has-text("Destination") + dd')).toContainText('demo-user/fnt-private · main · backups/');
  const back=d.locator('.dialog-heading [data-do=back][data-page-back]');
  await expect(back).toHaveAttribute('aria-label','Choose another file');
  await expect(back).toHaveAttribute('title','Choose another file');
  await expect(d.locator('[data-do=back]')).toHaveCount(1);
  const glyph=await back.locator('.toolbar-icon').boundingBox();
  expect(glyph!.width).toBe(18);expect(glyph!.height).toBe(18);
  const hit=await back.boundingBox();expect(hit!.width).toBeGreaterThanOrEqual(44);expect(hit!.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({path:info.outputPath('clean-upload-destination-and-native-back.png')});
  await page.keyboard.press('Escape');
  await expect(d.getByRole('heading',{name:'Upload an existing backup file',exact:true})).toBeVisible();
  await d.locator('[data-do=back]').click();
  await d.getByText('Advanced and browser settings',{exact:true}).click();
  await d.locator('[data-do=remote]').click();
  await d.locator('[data-confirm]').check();await d.locator('[data-do=apply]').click();
  await d.locator('[data-do=back]').click();
  await d.locator('[data-do=history]').click();
  await expect(d.locator('.recovery-history-row').first()).toContainText('0/6 photo files · 2 original Excel files');
  await d.locator('[data-do=preview-0]').click();
  await d.locator('summary').click();
  await expect(d.locator('.recovery-scope')).toContainText('0 of 6 available');
  await expect(d.locator('.recovery-scope')).toContainText('2 available');
  await expect(d.locator('.recovery-scope')).not.toContainText('Not in this checkpoint');
  await page.screenshot({path:info.outputPath('clean-history-actual-asset-facts.png')});
});

test('export, original source, embedded restore and migration branches remain distinct',async({page})=>{
  await modal(page).locator('[data-do=export]').click();
  await modal(page).locator('[data-do=excel]').click();
  const download=page.waitForEvent('download');
  await modal(page).locator('[data-do=download]').click();
  expect((await download).suggestedFilename()).toBe('synthetic-fnt-export.xlsx');
  await hub(page);
  await modal(page).locator('[data-do=export]').click();
  await modal(page).locator('[data-do=embedded]').click();
  await modal(page).locator('[data-do=fixture]').click();
  await modal(page).locator('[data-do=preview]').click();
  await expect(modal(page)).toContainText('Later Excel edits are ignored');
  await hub(page);
  await modal(page).getByText('Demo controls · scenarios and sample tabs',{exact:true}).click();
  await modal(page).locator('[data-legacy]').check();
  await modal(page).getByText('Advanced and browser settings',{exact:true}).click();
  await modal(page).locator('[data-do=migration]').click();
  await expect(modal(page)).toContainText('legacy-nutrition.json');
  await modal(page).locator('[data-do=create]').click();
  await modal(page).locator('[data-do=create]').click();
  await expect(modal(page).getByRole('heading',{name:'Filename migration simulated'})).toBeVisible();
});
