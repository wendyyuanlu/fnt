import {expect,test,type Page} from '@playwright/test';
import type {Workbook} from '../../src/model';

const modal=(page:Page)=>page.locator('dialog[open][data-recovery-active]');
const state=(page:Page)=>page.evaluate(()=>JSON.parse(localStorage.getItem('fnt-recovery-prototype-ui-v1')!));
async function savedBook(page:Page):Promise<string>{
  return page.evaluate(async()=>{
    const open=indexedDB.open('fnt-recovery-prototype-v1');
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);});
    const get=db.transaction('state').objectStore('state').get('current');
    const value=await new Promise<string>((resolve,reject)=>{get.onsuccess=()=>resolve(JSON.stringify(get.result.book));get.onerror=()=>reject(get.error);});
    db.close();return value;
  });
}
async function savedData(page:Page):Promise<Workbook>{
  const book:Workbook=JSON.parse(await savedBook(page));
  // Opening tables records view activity on the next real app flush.
  delete book.tableActivity;
  return book;
}
async function source(page:Page,kind='github'):Promise<void>{
  if(kind==='browser'){await modal(page).locator('[data-map=browser]').click();return;}
  if(kind==='file'){await modal(page).locator('[data-map-file]').setInputFiles({name:'invalid-demo.json',mimeType:'application/json',buffer:Buffer.from('{}')});return;}
  await modal(page).locator('[data-map=backups]').click();
  await page.getByRole('button',{name:'Manage',exact:true}).click();
}
async function signOut(page:Page):Promise<void>{
  await page.evaluate(()=>{const key='fnt-recovery-prototype-ui-v1',value=JSON.parse(localStorage.getItem(key)!);value.connected=false;value.sync='disconnected';localStorage.setItem(key,JSON.stringify(value));});
  await page.reload();await expect(modal(page).getByRole('heading',{name:'Backups & recovery',exact:true})).toBeVisible();
}
async function failPreservation(page:Page,count:number):Promise<void>{
  await page.evaluate(limit=>{
    const set=Storage.prototype.setItem;let fail=true;
    Storage.prototype.setItem=function(key,value){if(fail&&key==='fnt-recovery-prototype-ui-v1'&&JSON.parse(value).history.length>limit){fail=false;throw new DOMException('Synthetic preservation failure','QuotaExceededError');}set.call(this,key,value);};
  },count);
}
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:undefined}));
  await page.goto('/recovery.html');
  await expect(modal(page).getByRole('heading',{name:'Backups & recovery',exact:true})).toBeVisible();
});

test('picker cancel and empty file selection retain the same Recovery screen and drafts',async({page})=>{
  await modal(page).locator('[data-backup-details] > summary').click();
  await modal(page).locator('[data-device]').fill('travel-edge');
  await modal(page).locator('[data-optional-download]').check();
  await modal(page).evaluate(d=>{d.dataset.retainedScreen='original';});
  const before=await savedBook(page),old=await state(page),filename=await modal(page).locator('[data-filename]').textContent();
  await modal(page).locator('[data-map-file]').dispatchEvent('cancel',{bubbles:true,cancelable:false});
  await expect(modal(page)).toHaveAttribute('data-retained-screen','original');
  const chooser=page.waitForEvent('filechooser');await modal(page).locator('.file-action:has([data-map-file])').click();
  await(await chooser).setFiles([]);
  await expect(modal(page)).toHaveAttribute('data-retained-screen','original');
  await expect(modal(page).locator('[data-device]')).toHaveValue('travel-edge');
  await expect(modal(page).locator('[data-optional-download]')).toBeChecked();
  expect(await modal(page).locator('[data-filename]').textContent()).toBe(filename);
  expect(await savedBook(page)).toBe(before);expect(await state(page)).toEqual(old);
});

test('save-location API starts from the user gesture and confirms written bytes inline',async({page})=>{
  await page.evaluate(()=>{
    Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:(options:{suggestedName:string;startIn:string})=>{
      const probe={name:options.suggestedName,startIn:options.startIn,gesture:navigator.userActivation.isActive,closed:false,contents:''};
      Reflect.set(window,'saveProbe',probe);
      return Promise.resolve({name:options.suggestedName,createWritable:async()=>({write:async(blob:Blob)=>{probe.contents=await blob.text();},close:async()=>{probe.closed=true;},abort:async()=>{}}),getFile:async()=>new File([probe.contents],probe.name)});
    }});
  });
  await modal(page).evaluate(d=>{d.dataset.retainedScreen='original';});
  const before=await savedBook(page),old=await state(page);
  await modal(page).locator('[data-do=download]').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('contents verified');
  const probe=await page.evaluate(()=>Reflect.get(window,'saveProbe'));
  expect(probe.gesture).toBe(true);expect(probe.startIn).toBe('downloads');expect(probe.closed).toBe(true);
  expect(JSON.parse(probe.contents).format).toBe('fnt-recovery-demo');
  await expect(modal(page)).toHaveAttribute('data-retained-screen','original');
  await expect(modal(page).getByRole('heading',{name:'Backups & recovery',exact:true})).toBeVisible();
  expect(await savedBook(page)).toBe(before);expect(await state(page)).toEqual(old);
});

for(const outcome of ['cancelled','unconfirmed'] as const)test(`native save ${outcome} keeps the working screen without a success detour`,async({page})=>{
  await page.evaluate(mode=>{
    Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:async()=>{
      if(mode==='cancelled')throw new DOMException('Synthetic native cancellation','AbortError');
      return{name:'unconfirmed.fnt.json',createWritable:async()=>({write:async()=>{},close:async()=>{throw Error('Synthetic write failure');},abort:async()=>{}})};
    }});
  },outcome);
  await modal(page).evaluate(d=>{d.dataset.retainedScreen='original';});
  const before=await savedBook(page),old=await state(page);
  await modal(page).locator('[data-do=download]').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText(outcome==='cancelled'?'Save cancelled':'Save could not be confirmed');
  await expect(modal(page)).toHaveAttribute('data-retained-screen','original');
  await expect(modal(page).locator('[data-do=download]')).toBeEnabled();
  expect(await savedBook(page)).toBe(before);expect(await state(page)).toEqual(old);
});

test('unsupported save picker uses browser downloads inline and retains the original screen',async({page})=>{
  await page.evaluate(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:undefined}));
  await modal(page).evaluate(d=>{d.dataset.retainedScreen='original';});
  const downloaded=page.waitForEvent('download');await modal(page).locator('[data-do=download]').click();await downloaded;
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Disk persistence is not confirmed');
  await expect(modal(page)).toHaveAttribute('data-retained-screen','original');
  await expect(modal(page).locator('.page-header [data-page-back]')).toHaveCount(0);
});

test('direct comparison retains the native controls, review and confirmation instead of replacement pages',async({page})=>{
  const before=await savedBook(page);
  await modal(page).locator('[data-map=compare]').click();
  const comparison=page.locator('.comparison-frame');
  await expect(comparison.locator('#totals')).toContainText('2 differences');
  await expect(page.locator('iframe[title="Compare versions"]')).toHaveCount(0);
  const viewport=page.viewportSize()!;
  for(const width of [390,320]){
    await page.setViewportSize({width,height:770});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0);
    const bounds=await comparison.locator('button,.file-action,select,input:not([type=file])').evaluateAll(nodes=>nodes.filter(node=>node.checkVisibility()&&!node.closest('.grid-scroll,.change-list,#navigation')).map(node=>{const rect=node.getBoundingClientRect();return{left:rect.left,right:rect.right};}));
    for(const rect of bounds){expect(rect.left).toBeGreaterThanOrEqual(0);expect(rect.right).toBeLessThanOrEqual(width);}
  }
  await page.setViewportSize(viewport);
  await expect(comparison.locator('header.top h1')).toHaveText('Compare versions');
  await expect(comparison.locator('#reset-choices')).toHaveText('Reset');
  await expect(comparison.locator('#review-choices')).toHaveText('Review choices');
  await comparison.locator('.bulk-disclosure > summary').click();
  await comparison.locator('#bulk-buttons button[data-pick=right]').click();
  const choices=await comparison.locator('#selection-progress').textContent();
  await comparison.locator('#review-choices').click();
  await expect(comparison.locator('#choice-review')).toBeVisible();
  await comparison.locator('#review-submit').click();
  await expect(comparison.locator('#submit-confirmation')).toBeVisible();
  await expect(comparison.getByRole('heading',{name:'Submit decision?',exact:true})).toBeVisible();
  await comparison.locator('#submit-back').click();
  await expect(comparison.locator('#selection-progress')).toHaveText(choices!);
  expect(await savedBook(page)).toBe(before);
  await comparison.locator('#submit-decision').click();
  await comparison.locator('#apply-selection').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Merge applied');
  expect(await savedBook(page)).not.toBe(before);
});

test('file-only differences use the existing Submit decision confirmation and require an exact byte choice',async({page})=>{
  const left=(await state(page)).backups[0];left.book=JSON.parse(await savedBook(page));
  const right=structuredClone(left);right.assets[0].data='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aE1kAAAAASUVORK5CYII=';
  await modal(page).locator('[data-map=compare]').click();
  const comparison=page.locator('.comparison-frame');
  await expect(comparison.locator('#totals')).toContainText('2 differences');
  for(const [side,copy]of [['left',left],['right',right]] as const)await comparison.locator(`#${side}-file`).setInputFiles({name:`${side}.fnt.json`,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copy))});
  await expect(comparison.locator('#totals')).toContainText('0 differences');
  await expect(comparison.locator('#submit-decision')).toBeEnabled();
  await comparison.locator('#submit-decision').click();
  await expect(comparison.locator('#submit-confirmation')).toBeVisible();
  await expect(comparison.locator('#apply-selection')).toBeDisabled();
  await expect(comparison.locator('[data-package-warning]')).toContainText('not missing');
  await comparison.locator('[data-asset][value=right]').check();
  await expect(comparison.locator('#apply-selection')).toBeEnabled();
  await comparison.locator('#apply-selection').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Merge applied');
  expect((await state(page)).currentPackage.assets.find((asset:{name:string})=>asset.name===left.assets[0].name).data).toBe(right.assets[0].data);
  expect(Object.values((await state(page)).reviews.at(-1).review.assetChoices)).toEqual(['right']);
});

test('comparison sign-in cancellation returns to its same native sources and choices',async({page})=>{
  await signOut(page);await modal(page).locator('[data-map=compare]').click();
  const comparison=page.locator('.comparison-frame');await expect(comparison.locator('#totals')).toContainText('2 differences');
  await comparison.evaluate(node=>{node.setAttribute('data-retained-comparison','original');});
  await comparison.locator('.bulk-disclosure > summary').click();await comparison.locator('#bulk-buttons button[data-pick=right]').click();
  const choices=await comparison.locator('#selection-progress').textContent(),before=await savedBook(page);
  await comparison.getByRole('button',{name:'Sync',exact:true}).click();
  await expect(modal(page).getByRole('heading',{name:'Sign in to GitHub',exact:true})).toBeVisible();
  await modal(page).locator('[data-do=back]').click();
  await expect(comparison).toHaveAttribute('data-retained-comparison','original');
  await expect(comparison.locator('#selection-progress')).toHaveText(choices!);
  await comparison.locator('#right-file').dispatchEvent('cancel',{bubbles:true,composed:true});
  await expect(comparison).toHaveAttribute('data-retained-comparison','original');
  expect(await savedBook(page)).toBe(before);expect((await state(page)).connected).toBe(false);
});

test('native comparison status-only retry cannot apply an already replaced result twice',async({page})=>{
  const count=(await state(page)).history.length;
  await modal(page).locator('[data-map=compare]').click();
  const comparison=page.locator('.comparison-frame');await expect(comparison.locator('#totals')).toContainText('2 differences');
  await comparison.locator('.bulk-disclosure > summary').click();await comparison.locator('#bulk-buttons button[data-pick=right]').click();
  await comparison.locator('#submit-decision').click();await expect(comparison.locator('#apply-selection')).toBeEnabled();
  await page.evaluate(()=>{
    const original=Storage.prototype.setItem;let fail=true;
    Storage.prototype.setItem=function(key,value){
      if(fail&&key==='fnt-recovery-prototype-ui-v1'&&JSON.parse(value).reviews.at(-1)?.stage==='applied'){fail=false;throw new DOMException('Synthetic comparison status failure','QuotaExceededError');}
      original.call(this,key,value);
    };
  });
  await comparison.locator('#apply-selection').click();
  await expect(comparison.locator('#apply-error')).toContainText('merge was applied');
  await expect(comparison.locator('#apply-selection')).toBeDisabled();
  const applied=await savedBook(page);
  await comparison.getByRole('button',{name:'Save applied-result status only',exact:true}).evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Merge applied');
  expect(await savedBook(page)).toBe(applied);expect((await state(page)).history).toHaveLength(count+1);
});

test('one-page action map shows all three groups with secondary backup metadata',async({page},info)=>{
  await expect(modal(page).locator('[data-device]')).toBeHidden();
  await expect(modal(page).locator('[data-do=create-github]')).toHaveText('Back up to GitHub');
  await expect(modal(page).locator('[data-do=download]')).toHaveText('Download backup');
  const colors=await modal(page).evaluate(d=>({primary:getComputedStyle(d.querySelector('[data-do=create-github]')!).backgroundColor,secondary:getComputedStyle(d.querySelector('[data-do=download]')!).backgroundColor}));
  expect(colors.primary).not.toBe(colors.secondary);
  await expect(modal(page).locator('.recovery-status,.recovery-cards')).toHaveCount(0);
  for(const width of [1440,1050,390,320]){
    await page.setViewportSize({width,height:770});
    await expect(modal(page).locator('.recovery-task-group')).toHaveCount(3);
    await expect(modal(page).locator('.recovery-intent-tabs')).toHaveCount(0);
    for(const group of await modal(page).locator('.recovery-task-group').all())await expect(group).toBeVisible();
    const overflow=await modal(page).evaluate(d=>d.scrollWidth-d.clientWidth);
    expect(overflow).toBe(0);
    const action=(await modal(page).locator('[data-do=create-github]').boundingBox())!,details=(await modal(page).locator('[data-backup-details] > summary').boundingBox())!;
    expect(action.y+action.height).toBeLessThan(details.y);
    expect(action.y+action.height).toBeLessThan(770);
    expect(action.width).toBeLessThan(200);
    if(width<720)expect(action.height).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({path:info.outputPath('workspace-backup.png')});
});

test('workspace roots have one Close exit while nested recovery keeps a genuine Back',async({page})=>{
  for(const task of ['backup','sync','recover']){
    if(task==='backup')await page.reload();else if(task==='sync')await modal(page).locator('[data-map=sync]').click();else await source(page);
    await expect(modal(page).locator('.page-header [data-page-back]')).toHaveCount(0);
    await expect(modal(page).locator('.page-header .close')).toHaveCount(1);
    await expect(modal(page).locator('.page-actions')).toHaveCount(0);
  }
  await modal(page).locator('[data-do=review]').click();
  await expect(modal(page).locator('.page-header [data-page-back]')).toHaveCount(1);
  await modal(page).locator('[data-do=back]').click();
  await expect(modal(page).locator('.page-header [data-page-back]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(modal(page)).toHaveCount(0);
});

test('product presentation omits repeated demo badges without weakening the diagnostic boundary',async({page})=>{
  await page.goto('/recovery.html?presentation=clean');
  await expect(modal(page).locator('.recovery-kicker')).toBeVisible();
  await page.goto('/recovery-review.html');
  const product=page.frameLocator('iframe').first();
  await expect(product.locator('[data-do=create-github]')).toBeVisible();
  await expect(product.locator('[data-device]')).toBeHidden();
  await expect(product.getByRole('heading',{name:'Backups & recovery',exact:true})).toBeVisible();
  await expect(product.locator('.recovery-kicker')).toHaveCount(0);
  await product.locator('[data-map=latest]').click();
  await expect(product.locator('.recovery-kicker')).toHaveCount(0);
  await product.locator('[data-do=review]').click();
  await expect(product.locator('.recovery-kicker')).toHaveCount(0);
  await expect(product.getByRole('heading',{name:'Replace all data in this browser?',exact:true})).toBeVisible();
  await product.locator('[data-do=back]').click();
  await product.locator('[data-map=compare]').click();
  const comparison=product.locator('.comparison-frame');
  await expect(comparison.locator('header.top h1')).toHaveText('Compare versions');
  await expect(comparison.locator('#apply-sync-label')).not.toContainText('simulation');
  const safety=await product.locator('html').evaluate(async()=>{
    let blocked=false;try{await fetch('https://example.invalid/private',{method:'POST'});}catch{blocked=true;}
    return {blocked,presentation:document.documentElement.dataset.recoveryPresentation,databases:(await indexedDB.databases()).map(db=>db.name)};
  });
  expect(safety.blocked).toBe(true);expect(safety.presentation).toBe('true');
  expect(safety.databases).toEqual(['fnt-recovery-prototype-v1']);
});

test('one backup form downloads directly without sign-in or changing local data',async({page})=>{
  await signOut(page);const before=await savedBook(page),old=(await state(page)).backups.length;
  const downloaded=page.waitForEvent('download');
  await modal(page).locator('[data-do=download]').click();
  expect((await downloaded).suggestedFilename()).toMatch(/^pixel-chrome_\d{2}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.fnt\.json$/);
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Backup save result');
  expect((await state(page)).connected).toBe(false);expect((await state(page)).backups.length).toBe(old);
  expect(await savedBook(page)).toBe(before);
});

test('backup reconnect returns to the prepared form without creating a backup',async({page})=>{
  await signOut(page);const before=await state(page);
  await modal(page).locator('[data-backup-details] > summary').click();
  await modal(page).locator('[data-device]').fill('travel-edge');
  await modal(page).locator('[data-optional-download]').check();
  const filename=await modal(page).locator('[data-filename]').textContent();
  await modal(page).locator('[data-do=create-github]').click();
  await expect(modal(page).getByRole('heading',{name:'Sign in to GitHub',exact:true})).toBeVisible();
  await modal(page).locator('[data-do=connect]').click();
  await expect(modal(page).locator('[data-device]')).toHaveValue('travel-edge');
  await expect(modal(page).locator('[data-optional-download]')).toBeChecked();
  expect(await modal(page).locator('[data-filename]').textContent()).toBe(filename);
  expect((await state(page)).backups.length).toBe(before.backups.length);
  const downloaded=page.waitForEvent('download');
  await modal(page).locator('[data-do=create-github]').click();await downloaded;
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('GitHub backup stored in the simulation');
  expect((await state(page)).backups.length).toBe(before.backups.length+1);
});

test('missing-file consent stays on the backup form rather than adding another screen',async({page})=>{
  await page.evaluate(()=>{const key='fnt-recovery-prototype-ui-v1',value=JSON.parse(localStorage.getItem(key)!);value.scenario='missing';localStorage.setItem(key,JSON.stringify(value));});
  await page.reload();
  await expect(modal(page).locator('[data-do=create-github]')).toBeDisabled();
  await expect(modal(page).locator('[data-do=download]')).toBeDisabled();
  await modal(page).locator('[data-incomplete]').check();
  await modal(page).locator('[data-do=create-github]').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Incomplete backup prepared');
  expect((await state(page)).backups[0].missingPhotos).toContain('salmon-demo.png');
});

test('existing-file upload validates and confirms on one page and preserves capture identity on reconnect',async({page})=>{
  await signOut(page);const before=await savedBook(page),fixture=(await state(page)).backups[0],count=(await state(page)).backups.length;
  await modal(page).evaluate(dialog=>dialog.setAttribute('data-original-home','preserved'));
  await modal(page).locator('[data-map=upload]').click();
  if(page.viewportSize()!.width>=900){await expect(modal(page)).toHaveAttribute('data-original-home','preserved');await expect(modal(page).locator('.recovery-task-group')).toHaveCount(3);}
  await modal(page).locator('[data-file]').setInputFiles({name:'source-archive.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(modal(page).locator('[data-file-status]')).toContainText('source-archive.fnt.json');
  await modal(page).locator('[data-do=upload]').click();
  await modal(page).locator('[data-do=connect]').click();
  await expect(modal(page).locator('[data-file-status]')).toContainText('source-archive.fnt.json');
  expect((await state(page)).backups.length).toBe(count);
  await modal(page).locator('[data-do=upload]').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Existing file upload simulated');
  const uploaded=(await state(page)).backups[0];
  expect(uploaded.id).toBe(fixture.id);expect(uploaded.captured).toBe(fixture.captured);expect(uploaded.device).toBe(fixture.device);
  expect(uploaded.uploadedAt).toBeTruthy();expect(await savedBook(page)).toBe(before);
});

test('returning from upload retains the prepared backup capture and filename',async({page})=>{
  const filename=await modal(page).locator('[data-filename]').textContent();
  await page.clock.setFixedTime(new Date(Date.now()+60000));
  await modal(page).locator('[data-map=upload]').click();
  await modal(page).locator('[data-do=back]').click();
  expect(await modal(page).locator('[data-filename]').textContent()).toBe(filename);
});

test('Recover selection leads directly to one final confirmation with optional Browse',async({page},info)=>{
  const before=await savedBook(page);await source(page);
  await modal(page).locator('[data-github-type]').selectOption('commit');
  await modal(page).getByText('Before breakfast correction',{exact:true}).click();
  await modal(page).locator('[data-do=review]').click();
  await expect(modal(page).getByRole('heading',{name:'Replace all Fnt data in this browser?',exact:true})).toBeVisible();
  await expect(page.locator('iframe[title="Browse saved copy"]')).toHaveCount(0);
  await expect(modal(page).locator('.recovery-scope')).toHaveCount(0);
  await expect(modal(page).locator('[data-do=apply]')).toBeDisabled();
  await modal(page).locator('[data-do=back]').click();
  await expect(modal(page).locator('[data-github-type]')).toHaveValue('commit');
  await expect(modal(page).getByRole('radio',{name:/Before breakfast correction/})).toBeChecked();
  expect(await savedBook(page)).toBe(before);
  await page.screenshot({path:info.outputPath('workspace-recover.png')});
});

test('source radios stay beside their descriptions rather than creating a separate tall row',async({page})=>{
  await source(page);
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:770});
    for(const row of await modal(page).locator('.recovery-source-row').all()){
      const radio=(await row.locator('input').boundingBox())!,description=(await row.locator('.source-description').boundingBox())!;
      expect(radio.x+radio.width).toBeLessThan(description.x);
      expect(Math.abs(radio.y-description.y)).toBeLessThanOrEqual(4);
    }
  }
});

test('Recover distinguishes task navigation, source choices and one list filter with a responsive split',async({page})=>{
  await page.setViewportSize({width:1440,height:770});
  await page.goto('/recovery-review.html');
  const product=page.frameLocator('iframe').first(),surface=product.locator('dialog[open][data-recovery-active]');
  await page.evaluate(()=>{document.documentElement.dataset.recoveryPresentation='true';const frame=document.querySelector<HTMLIFrameElement>('iframe')!;document.body.replaceChildren(frame);frame.style.cssText='position:fixed;inset:0;width:1440px;height:770px;max-width:none;max-height:none;border:0;transform:none';});
  await surface.locator('[data-map=backups]').click();await product.getByRole('button',{name:'Manage',exact:true}).click();
  await expect(product.locator('html')).toHaveAttribute('data-recovery-presentation','true');
  await expect(surface.locator('.recovery-intent-tabs')).toHaveCount(0);
  await expect(surface.locator('[data-github-type]')).toHaveCount(1);
  await expect(surface.getByRole('tablist',{name:'GitHub source type'})).toHaveCount(0);
  for(const width of [1440,1050,390,320]){
    await page.setViewportSize({width,height:770});
    await page.evaluate(width=>{const frame=document.querySelector<HTMLIFrameElement>('iframe')!;frame.style.width=`${width}px`;},width);
    const list=(await surface.getByRole('region',{name:'Recovery source browser'}).boundingBox())!,selected=(await surface.getByRole('region',{name:'Selected copy',exact:true}).boundingBox())!;
    if(width>=900)expect(list.x+list.width).toBeLessThan(selected.x);
    else{
      await expect(surface.locator('.recovery-source-list .recovery-selected-panel')).toHaveCount(1);
      const action=(await surface.locator('[data-do=review]').boundingBox())!;
      expect(action.y+action.height).toBeLessThanOrEqual(770);
    }
    expect(await surface.evaluate(d=>d.scrollWidth-d.clientWidth)).toBe(0);
  }
});

test('explicit sync setup automatically publishes actual saved grid edits and pause retains them',async({page})=>{
  const before=await state(page),book=await savedBook(page);
  await modal(page).locator('[data-map=sync]').click();
  await expect(modal(page).getByRole('heading',{name:'Sync with GitHub',exact:true})).toBeVisible();
  expect((await state(page)).syncedCopy).toEqual(before.syncedCopy);expect(await savedBook(page)).toBe(book);
  await expect(modal(page).locator('[data-do=enable-sync]')).toBeDisabled();
  await modal(page).locator('[name=sync-start][value=device]').check();
  await modal(page).locator('[data-do=enable-sync]').click();
  await expect.poll(async()=>(await state(page)).sync).toBe('ready');
  await expect(page.locator('iframe[title="Compare versions"]')).toHaveCount(0);
  const initial=await state(page),sheet=initial.syncedCopy.book.sheets[0],address=sheet.rows[1].id+':'+sheet.columns[2].id;
  const value=async()=>(await state(page)).syncedCopy.book.sheets[0].cells[address].value;
  await modal(page).locator('.close').click();
  await page.locator('td[data-r="1"][data-c="2"]').dblclick();
  await page.locator('#cell-editor').fill('222');await page.locator('td[data-r="2"][data-c="2"]').click();
  await expect.poll(value).toBe(222);await expect.poll(async()=>(await state(page)).sync).toBe('ready');
  const after=await state(page);
  expect(after.syncedCopy.revision).not.toBe(before.syncedCopy.revision);
  expect(after.syncedCopy.book).not.toEqual(before.syncedCopy.book);
  expect(after.syncedCopy.assets.every((asset:{kind:string})=>asset.kind==='excel')).toBe(true);
  expect(after.backups).toEqual(before.backups);
  await page.locator('[data-demo-hub]').click();await modal(page).locator('[data-map=sync]').click();
  await modal(page).locator('[data-do=pause-auto]').click();await modal(page).locator('.close').click();
  await page.locator('td[data-r="1"][data-c="2"]').dblclick();
  await page.locator('#cell-editor').fill('223');await page.locator('td[data-r="2"][data-c="2"]').click();
  await expect.poll(async()=>(await state(page)).pendingBook?.sheets[0].cells[address].value).toBe(223);
  expect(await value()).toBe(222);
  await page.locator('[data-demo-hub]').click();await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[data-do=enable-sync]').click();
  await expect.poll(value).toBe(223);
});

test('offline automatic sync retains pending data and is not a merge conflict',async({page})=>{
  await modal(page).locator('[data-map=sync]').click();
  await modal(page).locator('[name=sync-start][value=device]').check();await modal(page).locator('[data-do=enable-sync]').click();
  await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  await page.evaluate(()=>{const key='fnt-recovery-prototype-ui-v1',value=JSON.parse(localStorage.getItem(key)!);value.scenario='offline';localStorage.setItem(key,JSON.stringify(value));});
  await page.reload();const before=await state(page),book=await savedBook(page);
  await modal(page).locator('[data-map=sync]').click();
  await modal(page).locator('[data-do=sync-now]').click();
  await expect(modal(page).locator('[data-sync-status]')).toContainText('Offline');
  expect((await state(page)).syncConflict).toBeUndefined();
  await expect(page.locator('iframe[title="Compare versions"]')).toHaveCount(0);
  expect((await state(page)).syncedCopy).toEqual(before.syncedCopy);expect(await savedBook(page)).toBe(book);
});

test('offline initial source binding cannot replace browser data or establish a false baseline',async({page})=>{
  const before=await state(page),book=await savedBook(page);
  await page.evaluate(()=>{const key='fnt-recovery-prototype-ui-v1',value=JSON.parse(localStorage.getItem(key)!);value.scenario='offline';localStorage.setItem(key,JSON.stringify(value));});
  await page.reload();await modal(page).locator('[data-map=sync]').click();
  await modal(page).locator('[name=sync-start][value=remote]').check();await modal(page).locator('[data-do=enable-sync]').click();
  await expect(modal(page).locator('[role=alert]')).toContainText('Offline');
  expect((await state(page)).syncBase).toBeUndefined();expect((await state(page)).syncConflict).toBeUndefined();
  expect((await state(page)).syncedCopy).toEqual(before.syncedCopy);expect(await savedBook(page)).toBe(book);
});

test('an in-flight acknowledgment cannot clear a newer actual saved grid edit',async({page})=>{
  await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[name=sync-start][value=device]').check();
  await modal(page).locator('[data-do=enable-sync]').click();await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  const book=(await state(page)).syncedCopy.book,sheet=book.sheets[0],address=`${sheet.rows[1].id}:${sheet.columns[2].id}`;
  await page.evaluate(address=>{
    const timer=window.setTimeout.bind(window);Reflect.set(window,'setTimeout',(handler:TimerHandler,timeout?:number,...args:unknown[])=>timer(handler,timeout===240?1200:timeout,...args));
    const writes:number[]=[];document.documentElement.dataset.prototypeWrites='[]';
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key==='fnt-recovery-prototype-ui-v1'){
        const before=JSON.parse(this.getItem(key)!),after=JSON.parse(value);
        if(after.syncedCopy.revision!==before.syncedCopy.revision){writes.push(after.syncedCopy.book.sheets[0].cells[address].value);document.documentElement.dataset.prototypeWrites=JSON.stringify(writes);}
      }
      set.call(this,key,value);
    };
  },address);
  await modal(page).locator('.close').click();
  const edit=async(value:string)=>{await page.locator('td[data-r="1"][data-c="2"]').dblclick();await page.locator('#cell-editor').fill(value);await page.locator('td[data-r="2"][data-c="2"]').click();};
  await edit('331');await expect.poll(async()=>(await state(page)).sync).toBe('syncing');
  await edit('332');await expect.poll(async()=>(await state(page)).pendingBook?.sheets[0].cells[address].value).toBe(332);
  await expect.poll(async()=>(await state(page)).syncedCopy.book.sheets[0].cells[address].value,{timeout:15000}).toBe(332);
  await expect.poll(async()=>(await state(page)).pendingBook).toBeUndefined();
  expect(JSON.parse((await page.locator('html').getAttribute('data-prototype-writes'))!)).toEqual([331,332]);
});

test('recheck automatically accepts a compatible changed remote revision without Compare',async({page})=>{
  await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[name=sync-start][value=device]').check();
  await modal(page).locator('[data-do=enable-sync]').click();await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  const sheet=(await state(page)).syncedCopy.book.sheets[0],address=`${sheet.rows[2].id}:${sheet.columns[2].id}`;
  await page.evaluate(address=>{const key='fnt-recovery-prototype-ui-v1',value=JSON.parse(localStorage.getItem(key)!);value.syncedCopy.revision='other-device-compatible';value.syncedCopy.book.sheets[0].cells[address].value=119;localStorage.setItem(key,JSON.stringify(value));},address);
  await modal(page).locator('[data-do=recheck-auto]').click();
  await expect(modal(page)).toContainText('Compatible changes detected');
  expect(JSON.parse(await savedBook(page)).sheets[0].cells[address].value).toBe(119);
  expect((await state(page)).syncConflict).toBeUndefined();expect((await state(page)).autoSync).toBe(true);
  await expect(page.locator('iframe[title="Compare versions"]')).toHaveCount(0);
});

test('a changed destination during publish is reread without overwriting compatible remote edits',async({page})=>{
  await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[name=sync-start][value=device]').check();
  await modal(page).locator('[data-do=enable-sync]').click();await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  const sheet=(await state(page)).syncedCopy.book.sheets[0],first=`${sheet.rows[1].id}:${sheet.columns[2].id}`,second=`${sheet.rows[2].id}:${sheet.columns[2].id}`;
  await page.evaluate(()=>{const timer=window.setTimeout.bind(window);Reflect.set(window,'setTimeout',(handler:TimerHandler,timeout?:number,...args:unknown[])=>timer(handler,timeout===240?1000:timeout,...args));});
  await modal(page).locator('.close').click();await page.locator('td[data-r="1"][data-c="2"]').dblclick();
  await page.locator('#cell-editor').fill('341');await page.locator('td[data-r="2"][data-c="2"]').click();
  await expect.poll(async()=>(await state(page)).sync).toBe('syncing');
  await page.evaluate(address=>{const key='fnt-recovery-prototype-ui-v1',value=JSON.parse(localStorage.getItem(key)!);value.syncedCopy.revision='changed-during-publish';value.syncedCopy.book.sheets[0].cells[address].value=129;localStorage.setItem(key,JSON.stringify(value));},second);
  await expect.poll(async()=>(await state(page)).sync,{timeout:15000}).toBe('ready');
  const after=await state(page);
  expect(after.syncedCopy.book.sheets[0].cells[first].value).toBe(341);expect(after.syncedCopy.book.sheets[0].cells[second].value).toBe(129);
  expect(after.syncBase.revision).toBe(after.syncedCopy.revision);expect(after.pendingBook).toBeUndefined();expect(after.syncConflict).toBeUndefined();
});

test('only actual conflicting edits open a resolver and remain paused after explicit application',async({page})=>{
  await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[name=sync-start][value=device]').check();
  await modal(page).locator('[data-do=enable-sync]').click();await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  const sheet=(await state(page)).syncedCopy.book.sheets[0],address=`${sheet.rows[1].id}:${sheet.columns[2].id}`;
  await modal(page).locator('[data-do=pause-auto]').click();await modal(page).locator('.close').click();
  await page.locator('td[data-r="1"][data-c="2"]').dblclick();await page.locator('#cell-editor').fill('445');await page.locator('td[data-r="2"][data-c="2"]').click();
  await expect.poll(async()=>(await state(page)).pendingBook?.sheets[0].cells[address].value).toBe(445);
  await page.evaluate(address=>{const key='fnt-recovery-prototype-ui-v1',value=JSON.parse(localStorage.getItem(key)!);value.syncedCopy.revision='other-device-conflict';value.syncedCopy.book.sheets[0].cells[address].value=446;localStorage.setItem(key,JSON.stringify(value));},address);
  await page.locator('[data-demo-hub]').click();await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[data-do=recheck-auto]').click();
  await expect(modal(page)).toContainText('Conflicting edits detected');
  const conflict=(await state(page)).syncConflict;
  expect(conflict.local.book.sheets[0].cells[address].value).toBe(445);expect(conflict.remote.book.sheets[0].cells[address].value).toBe(446);
  expect((await state(page)).pendingBook.sheets[0].cells[address].value).toBe(445);
  await expect(page.locator('iframe[title="Compare versions"]')).toHaveCount(0);
  await modal(page).locator('.recovery-operation-feedback [data-do=next]').click();
  const frame=page.locator('.comparison-frame');await expect(frame.locator('#totals')).toContainText('1 difference');
  await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();await frame.locator('#submit-decision').click();
  await frame.locator('#apply-selection').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Merge applied');
  const after=await state(page);expect(after.syncedCopy.book.sheets[0].cells[address].value).toBe(446);
  expect(after.autoSync).toBe(false);expect(after.sync).toBe('paused');expect(after.pendingBook).toBeUndefined();expect(after.syncConflict).toBeUndefined();
});

test('native Browse keeps the same iframe, grid tab and scroll through Compare and confirmation Back',async({page})=>{
  const before=await savedBook(page),original=await state(page);await source(page);
  await modal(page).locator('[data-github-type]').selectOption('commit');
  await modal(page).getByText('Before breakfast correction',{exact:true}).click();
  await modal(page).locator('[data-search]').fill('breakfast');
  await modal(page).locator('[data-do=browse]').click();
  const preview=page.frameLocator('iframe[title="Browse saved copy"]');
  await expect(preview.locator('td[data-r="1"][data-c="2"]')).toHaveText('148');
  await preview.getByRole('button',{name:'Meals',exact:true}).click();
  await expect(preview.getByRole('grid',{name:'Meals',exact:true})).toBeVisible();
  await page.evaluate(()=>{const frame=document.querySelector<HTMLIFrameElement>('iframe[title="Browse saved copy"]')!;frame.dataset.identity='retained';});
  await preview.locator('#grid-scroll').evaluate(node=>{node.scrollLeft=180;});
  const scroll=await preview.locator('#grid-scroll').evaluate(node=>node.scrollLeft);
  await modal(page).locator('[data-do=compare]').click();
  const comparison=page.locator('.comparison-frame');
  await expect(comparison.locator('#totals')).not.toContainText('Reading');
  await comparison.getByRole('button',{name:'Back to workbook',exact:true}).click();
  await expect(preview.getByRole('grid',{name:'Meals',exact:true})).toBeVisible();
  expect(await page.locator('iframe[title="Browse saved copy"]').getAttribute('data-identity')).toBe('retained');
  expect(await preview.locator('#grid-scroll').evaluate(node=>node.scrollLeft)).toBe(scroll);
  await modal(page).locator('[data-do=restore]').click();await modal(page).locator('[data-do=back]').click();
  await expect(preview.getByRole('grid',{name:'Meals',exact:true})).toBeVisible();
  expect(await preview.locator('#grid-scroll').evaluate(node=>node.scrollLeft)).toBe(scroll);
  await modal(page).locator('[data-do=back]').click();
  await expect(modal(page).locator('[data-search]')).toHaveValue('breakfast');
  expect(await savedBook(page)).toBe(before);expect((await state(page)).sync).toBe(original.sync);expect((await state(page)).connected).toBe(original.connected);
  await expect.poll(()=>page.evaluate(async()=>(await indexedDB.databases()).map(db=>db.name))).toEqual(['fnt-recovery-prototype-v1']);
});

test('File selection and its validation survive confirmation Back; a new source clears consent',async({page})=>{
  const fixture=(await state(page)).backups[0];await source(page,'file');
  await modal(page).locator('[data-file]').setInputFiles({name:'chosen-source.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await modal(page).locator('[data-do=review]').click();await modal(page).locator('[data-confirm]').check();await modal(page).locator('[data-do=back]').click();
  await expect(modal(page).locator('[data-file-status]')).toContainText('chosen-source.fnt.json');
  await modal(page).locator('[data-do=review]').click();
  await expect(modal(page).locator('[data-confirm]')).not.toBeChecked();
  await modal(page).locator('[data-do=back]').click();
  await modal(page).locator('[data-file]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"format":"real-private-data"}')});
  await expect(modal(page).locator('[data-file-status]')).toHaveAttribute('role','alert');
  await expect(modal(page).locator('[data-do=review]')).toBeDisabled();
});

test('preserve-current failure blocks replacement and retry retains the pinned source',async({page})=>{
  const before=await savedBook(page),count=(await state(page)).history.length;await source(page);
  await modal(page).locator('[data-github-type]').selectOption('commit');await modal(page).getByText('Before breakfast correction',{exact:true}).click();
  await modal(page).locator('[data-do=review]').click();
  await failPreservation(page,count);
  await modal(page).locator('[data-confirm]').check();await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Action not completed');
  expect(await savedBook(page)).toBe(before);expect((await state(page)).history.length).toBe(count);
  await modal(page).locator('[data-do=retry]').click();
  await expect(modal(page)).toContainText('Before breakfast correction');
  await modal(page).locator('[data-confirm]').check();await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Synthetic restore complete - limited assets');
  expect(await savedBook(page)).not.toBe(before);expect((await state(page)).history.length).toBe(count+1);
  expect((await state(page)).connected).toBe(true);expect((await state(page)).sync).toBe('paused');
});

test('double Apply creates only one pre-restore copy and one replacement',async({page})=>{
  const count=(await state(page)).history.length;await source(page);await modal(page).locator('[data-do=review]').click();
  await modal(page).locator('[data-confirm]').check();
  await modal(page).locator('[data-do=apply]').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Synthetic restore complete');
  expect((await state(page)).history.length).toBe(count+1);
});

test('source comparison does not pause enabled auto-sync and retains only actual reviews',async({page})=>{
  await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[name=sync-start][value=device]').check();
  await modal(page).locator('[data-do=enable-sync]').click();await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  const before=await savedBook(page),old=await state(page);await modal(page).locator('[data-map=compare]').click();
  const frame=page.locator('.comparison-frame');await expect(frame.locator('#totals')).not.toContainText('Reading');
  await frame.getByRole('button',{name:'Back to workbook',exact:true}).click();
  expect(await savedBook(page)).toBe(before);expect((await state(page)).autoSync).toBe(true);expect((await state(page)).connected).toBe(old.connected);
  await modal(page).locator('details:has([data-do=connection]) > summary').click();
  await modal(page).locator('[data-do=connection]').click();await modal(page).locator('[data-do=previous]').click();
  await expect(modal(page).getByRole('button',{name:'Open read-only',exact:true})).toHaveCount(1);
  expect((await state(page)).reviews[0].stage).toBe('draft');
});

test('original native Compare controls and header glyphs target both sources directly',async({page})=>{
  const fixture=(await state(page)).backups[0];await modal(page).locator('[data-map=compare]').click();
  const frame=page.locator('.comparison-frame');await expect(frame.locator('#totals')).not.toContainText('Reading');
  await expect(frame.locator('.source-side-selector,.source-tools')).toHaveCount(0);
  await frame.locator('#left-github').click();await page.locator('[data-upload]').first().click();
  await frame.locator('#right-file').setInputFiles({name:'selected-backup.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await expect(frame.locator('#left-kind')).toContainText('Pixel');await expect(frame.locator('#right-kind')).toHaveText('selected-backup.fnt.json');
  for(const side of ['left','right']){
    await expect(frame.locator(`#${side}-commits`)).toContainText('Commits');
    await expect(frame.locator(`#${side}-github`)).toContainText('Uploads');
    for(const action of ['commits','github'])await expect(frame.locator(`#${side}-${action}`)).not.toHaveClass(/icon-button/);
  }
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:770});
    await expect(frame.locator('.source-actions .toolbar-icon')).toHaveCount(4);
    for(const glyph of await frame.locator('.source-actions .toolbar-icon').all()){const box=(await glyph.boundingBox())!;expect(box.width).toBe(14);expect(box.height).toBe(14);}
    for(const control of await frame.locator('.source-actions button,.source-actions .file-action').all()){
      const box=(await control.boundingBox())!;
      expect(box.height).toBeCloseTo(width<720?30:27.2,1);
    }
  }
});

test('comparison choices return intact from its final confirmation',async({page})=>{
  const before=await savedBook(page);await modal(page).locator('[data-map=compare]').click();
  const frame=page.locator('.comparison-frame');await expect(frame.locator('#totals')).toContainText('2 differences');
  await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();
  const choices=await frame.locator('#selection-progress').textContent();
  await frame.locator('#submit-decision').click();
  await expect(frame.locator('#submit-confirmation')).toBeVisible();
  await frame.locator('#submit-back').click();
  await expect(frame.locator('#selection-progress')).toHaveText(choices!);expect(await savedBook(page)).toBe(before);
});

test('Compare applies only after its original native confirmation and preserves the source pair',async({page})=>{
  const before=await savedBook(page),original=await state(page),count=original.history.length;
  await modal(page).locator('[data-map=compare]').click();
  const frame=page.locator('.comparison-frame');
  await expect(frame.locator('#totals')).toContainText('2 differences');
  await frame.locator('.bulk-disclosure > summary').click();
  await frame.locator('#bulk-buttons button[data-pick=right]').click();
  await frame.locator('#submit-decision').click();
  await expect(frame.locator('#submit-confirmation')).toBeVisible();
  expect(await savedBook(page)).toBe(before);expect((await state(page)).history.length).toBe(count);
  await frame.locator('#apply-selection').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Merge applied');
  expect(await savedBook(page)).not.toBe(before);
  const after=await state(page);
  expect(after.history.length).toBe(count+1);
  expect(after.syncedCopy).toEqual(original.syncedCopy);
});

test('actual review choices and pinned sources survive reload for read-only reopening',async({page})=>{
  await modal(page).locator('[data-map=compare]').click();
  const frame=page.locator('.comparison-frame');
  await expect(frame.locator('#totals')).toContainText('2 differences');
  await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();
  await frame.getByRole('button',{name:'Back to workbook',exact:true}).click();
  const records=(await state(page)).reviews;
  expect(records.length).toBeGreaterThan(0);expect(records.at(-1).review.view.choices).toHaveLength(2);
  await page.reload();await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[data-do=previous-auto]').click();
  await modal(page).locator('[data-do=review-0]').click();
  await expect(frame.locator('header.top h1')).toHaveText('Compare versions');
  await expect(frame.locator('#source-auth-note')).toContainText('Preserved source pair');
  await expect(frame.locator('#source-auth-note a')).toHaveCount(0);
  await expect(frame.locator('#selection-progress')).toContainText('2');
  await expect(frame.locator('#apply-selection')).toBeDisabled();
  expect((await state(page)).reviews).toEqual(records);
});

test('native selected packages retain mixed assets and require a same-name byte choice before Apply',async({page})=>{
  await page.setViewportSize({width:320,height:770});
  const left=(await state(page)).backups[0],right=structuredClone(left);
  left.path=`backups/${'portabledevice'.repeat(14)}.fnt.json`;right.path=left.path;
  left.missingPhotos=['genuinely-missing.png'];right.missingPhotos=[...left.missingPhotos];left.requiredPhotos=7;right.requiredPhotos=7;
  const sheet=right.book.sheets[0];sheet.cells[`${sheet.rows[1].id}:${sheet.columns[2].id}`].value=167;
  right.assets[0].data='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aE1kAAAAASUVORK5CYII=';
  const original=right.assets.find((asset:{kind:string})=>asset.kind==='excel');right.assets.push({...original,name:'retained-right.xlsx'});
  await modal(page).locator('[data-map=compare]').click();
  const frame=page.locator('.comparison-frame');
  await expect(frame.locator('#totals')).not.toContainText('Reading');
  await frame.locator('#left-file').setInputFiles({name:'chosen-left.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(left))});
  await frame.locator('#right-file').setInputFiles({name:'chosen-right.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(right))});
  await expect(frame.locator('#totals')).toContainText('1 difference');
  await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();await frame.locator('#submit-decision').click();
  await expect(frame.locator('#apply-selection')).toBeDisabled();
  await expect(frame.locator('[data-package-warning]')).toContainText('genuinely-missing.png');
  await expect(frame.locator('[data-package-warning]')).not.toContainText(left.assets[0].name);
  await expect(frame.locator('[data-package-warning]')).toContainText('not missing');
  const optionRows=await frame.locator('[data-asset]').evaluateAll(inputs=>inputs.map(input=>{
    const label=input.closest('label')!,description=label.querySelector('.source-description')!,bounds=label.getBoundingClientRect(),text=description.getBoundingClientRect();
    return{top:bounds.top,bottom:bounds.bottom,left:bounds.left,right:bounds.right,textRight:text.right,overflow:label.scrollWidth-label.clientWidth};
  }));
  expect(optionRows).toHaveLength(2);
  expect(optionRows[1].top).toBeGreaterThanOrEqual(optionRows[0].bottom);
  for(const row of optionRows){expect(row.left).toBeGreaterThanOrEqual(0);expect(row.right).toBeLessThanOrEqual(320);expect(row.textRight).toBeLessThanOrEqual(row.right);expect(row.overflow).toBe(0);}
  await frame.locator('[data-asset][value=right]').check();
  await expect(frame.locator('[data-asset][value=left]')).not.toBeChecked();
  await expect(frame.locator('#apply-selection')).toBeEnabled();
  await frame.locator('[data-asset][value=left]').check();
  await expect(frame.locator('[data-asset][value=right]')).not.toBeChecked();
  await frame.locator('#apply-sync').uncheck();await frame.locator('#apply-selection').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Merge applied');
  const after=await state(page);
  expect(after.currentPackage.assets.find((asset:{name:string})=>asset.name===left.assets[0].name).data).toBe(left.assets[0].data);
  expect(after.currentPackage.assets.some((asset:{name:string})=>asset.name==='retained-right.xlsx')).toBe(true);
  expect(after.currentPackage.missingPhotos).toEqual(['genuinely-missing.png']);
  expect(after.reviews.at(-1).stage).toBe('applied');expect(after.autoSync).toBe(false);
});

test('Excel import/export and originals stay discoverable outside primary recovery intents',async({page})=>{
  await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();
  await modal(page).locator('[data-do=import]').click();
  await expect(modal(page).locator('[data-do=ingredients]')).toBeVisible();await expect(modal(page).locator('[data-do=meals]')).toBeVisible();await expect(modal(page).locator('[data-do=master]')).toBeVisible();
  await modal(page).locator('[data-do=back]').click();await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();
  await modal(page).locator('[data-do=export]').click();
  await expect(modal(page).locator('[data-do=original]')).toBeVisible();
  await modal(page).locator('[data-do=embedded]').click();await expect(modal(page)).toContainText('export-time Excel snapshot');
  await expect(modal(page).locator('[data-file]')).toHaveCount(1);
});

for(const target of ['Ingredients','Meals','Master','Replace all'] as const)test(`reviewed ${target} import preserves data first and applies its exact target`,async({page})=>{
  await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[name=sync-start][value=device]').check();
  await modal(page).locator('[data-do=enable-sync]').click();await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  const before=await savedData(page),old=await state(page);
  await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();await modal(page).locator('[data-do=import]').click();
  if(target==='Replace all')await modal(page).getByText('Advanced import',{exact:true}).click();
  await modal(page).locator(`[data-do=${target==='Replace all'?'replace':target.toLowerCase()}]`).click();
  await modal(page).locator('[data-do=choose]').click();
  if(target==='Master'){
    await expect(modal(page).locator('[data-do=apply]')).toHaveCount(0);expect(await savedData(page)).toEqual(before);
    await modal(page).locator('[data-do=resolve]').click();
  }
  if(target==='Meals')await expect(modal(page)).toContainText('Replace current Meals with 2');
  await modal(page).locator('[data-do=apply]').click();expect(await savedData(page)).toEqual(before);
  await modal(page).locator('[data-do=apply]').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Synthetic import applied');
  const after=await savedData(page),next=await state(page),archived:Workbook=structuredClone(next.history[0].book);
  delete archived.tableActivity;
  expect(next.history).toHaveLength(old.history.length+1);expect(archived).toEqual(before);
  expect(next.autoSync).toBe(false);expect(next.connected).toBe(false);expect(next.syncedCopy).toEqual(old.syncedCopy);
  if(target==='Replace all'){
    expect(next.currentPackage.assets).toEqual([]);expect(next.currentPackage.missingPhotos).toHaveLength(6);
    expect(next.history[0].assets).toEqual(old.currentPackage.assets);
  }else{
    const sheet=after.sheets.find(s=>s.name===target)!,prior=before.sheets.find(s=>s.name===target)!;
    const table=after.tables.find(t=>t.sheet===sheet.id)!,priorTable=before.tables.find(t=>t.sheet===prior.id)!;
    expect(table.rows).toHaveLength(target==='Meals'?2:priorTable.rows.length+(target==='Ingredients'?3:4));
    for(const retained of before.sheets.filter(s=>s.name!==target))expect(after.sheets.find(s=>s.id===retained.id)).toEqual(retained);
    if(target==='Meals'){
      const archived=after.sheets.find(s=>s.name==='Meals_PreImport')!;
      expect(after.tables.find(t=>t.sheet===archived.id)!.rows).toHaveLength(priorTable.rows.length);
      const row=table.rows[0],food=sheet.cells[`${row}:${sheet.columns[1].id}`];
      expect(food.value).toBe('Baby spinach');
    }
    if(target==='Master')expect(sheet.cells[`${table.rows.at(-4)}:${sheet.columns[0].id}`].value).toBe('2026-11-28');
  }
});

for(const action of ['import','sample'] as const)test(`${action} preservation failure blocks replacement and retry does not duplicate application`,async({page})=>{
  const before=await savedData(page),count=(await state(page)).history.length;
  if(action==='import'){
    await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();await modal(page).locator('[data-do=import]').click();
    await modal(page).locator('[data-do=ingredients]').click();await modal(page).locator('[data-do=choose]').click();await modal(page).locator('[data-do=apply]').click();
  }else{
    await modal(page).locator('details[data-review-only] > summary').click();await modal(page).locator('[data-do=sample]').click();
  }
  await failPreservation(page,count);await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Action not completed');
  expect(await savedData(page)).toEqual(before);expect((await state(page)).history).toHaveLength(count);
  await modal(page).locator('[data-do=retry]').click();
  await modal(page).locator('[data-do=apply]').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  if(action==='import')await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Synthetic import applied');
  else await expect(modal(page).getByRole('heading',{name:'Backups & recovery',exact:true})).toBeVisible();
  expect((await state(page)).history).toHaveLength(count+1);expect(await savedData(page)).not.toEqual(before);
});

for(const action of ['import','sample'] as const)test(`${action} final-status retry never repeats an already completed replacement`,async({page})=>{
  const before=await savedData(page),count=(await state(page)).history.length;
  if(action==='import'){
    await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();await modal(page).locator('[data-do=import]').click();
    await modal(page).locator('[data-do=ingredients]').click();await modal(page).locator('[data-do=choose]').click();await modal(page).locator('[data-do=apply]').click();
  }else{
    await modal(page).locator('details[data-review-only] > summary').click();await modal(page).locator('[data-do=sample]').click();
  }
  await page.evaluate(limit=>{
    const set=Storage.prototype.setItem;let fail=true;
    Storage.prototype.setItem=function(key,value){if(fail&&key==='fnt-recovery-prototype-ui-v1'){const next=JSON.parse(value);if(next.history.length>limit&&!next.connected){fail=false;throw new DOMException('Synthetic final status failure','QuotaExceededError');}}set.call(this,key,value);};
  },count);
  await modal(page).locator('[data-do=apply]').click();
  await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Action not completed');
  await expect(modal(page)).toContainText('data changed');
  const applied=await savedData(page);expect(applied).not.toEqual(before);
  await expect(modal(page).locator('[data-do=retry]')).toHaveText(`Retry saving ${action} status`);
  await modal(page).locator('[data-do=retry]').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  if(action==='import')await expect(modal(page).locator('.recovery-operation-feedback')).toContainText('Synthetic import applied');
  else await expect(modal(page).getByRole('heading',{name:'Backups & recovery',exact:true})).toBeVisible();
  expect(await savedData(page)).toEqual(applied);expect((await state(page)).history).toHaveLength(count+1);
  expect((await state(page)).connected).toBe(false);
  if(action==='import')expect((await state(page)).importedFixtures).toEqual(['Ingredients:false']);
});
