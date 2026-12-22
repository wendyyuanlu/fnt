import {expect,test} from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {backupServer} from '../github-backup-fixture';
import {decompressArchive,parseArchive} from '../../src/archive';
import {createHash} from 'node:crypto';
import {gunzipSync,strFromU8,unzipSync} from 'fflate';
test.beforeAll(async({request},info)=>{
  const root=path.resolve(process.env.FNT_TRANSFER_BUILD??'dist'),binding:{path:string;sha256:string}[]=[];
  const walk=(directory:string):string[]=>fs.readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    const file=path.join(directory,entry.name);return entry.isDirectory()?walk(file):[file];
  });
  for(const file of walk(root).sort()){
    const name=path.relative(root,file).replaceAll('\\','/');if(name==='testing-workbook.json')continue;
    const response=await request.get(`http://127.0.0.1:58565/fnt/${name}`);
    expect(response.ok(),`Compiled candidate response: ${name}`).toBe(true);
    const sha256=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    expect(createHash('sha256').update(await response.body()).digest('hex'),`Compiled candidate bytes: ${name}`).toBe(sha256);
    binding.push({path:name,sha256});
  }
  await info.attach('compiled-binding',{body:JSON.stringify(binding,null,2),contentType:'application/json'});
});
const cases=['local-save','blob-read','connection-closing','pending-save','connection-reopen'];
for(const failure of cases)test(`independent backups after ${failure} failure`,async({page},info)=>{
  const remote=backupServer(),unexpected:string[]=[],errors:string[]=[];
  let workbookContent='',workbookSha='e'.repeat(40),replacementWrites=0;
  const snapshots=new Map<string,{sha:string;content:string}>();
  page.on('pageerror',error=>errors.push(error.stack||String(error)));
  await page.context().routeWebSocket('**/*',socket=>socket.close());
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin==='http://127.0.0.1:58565'&&request.method()==='GET'&&!url.pathname.endsWith('/testing-workbook.json'))return route.continue();
    if(url.origin==='https://api.github.com'&&url.pathname.startsWith('/repos/synthetic/private-full-backups')){
      if(url.pathname.includes('/contents/fnt-snapshots/')){
        if(request.method()==='PUT'){
          const body=request.postDataJSON(),bytes=Buffer.from(body.content,'base64'),sha=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
          snapshots.set(url.pathname,{sha,content:body.content});remote.blobs.set(sha,bytes);remote.files().set(url.pathname.split('/contents/')[1],sha);
          return route.fulfill({json:{content:{sha}}});
        }
        return route.fulfill({json:{...snapshots.get(url.pathname),encoding:'base64'}});
      }
      if(url.pathname.endsWith('/contents/fnt-data.json')){
        if(request.method()==='GET')return route.fulfill({json:{sha:workbookSha,encoding:'base64',content:workbookContent}});
        if(request.method()==='PUT'){
          const body=request.postDataJSON();expect(body.sha).toBe(workbookSha);
          const bytes=Buffer.from(body.content,'base64');workbookSha=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
          workbookContent=body.content;replacementWrites++;remote.blobs.set(workbookSha,bytes);remote.files().set('fnt-data.json',workbookSha);
          return route.fulfill({json:{content:{sha:workbookSha}}});
        }
      }
      const response=await remote.fetcher(request.url(),{method:request.method(),headers:request.headers(),body:request.postData(),redirect:'error'});
      return route.fulfill({status:response.status,contentType:'application/json',body:await response.text()});
    }
    unexpected.push(request.method()+' '+url.href);return route.abort();
  });
  await page.goto('http://127.0.0.1:58565/__fixture');
  const initial=await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const f:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    await f.seed({owner:'synthetic',repo:'private-full-backups',branch:'main',path:'fnt-data.json'},'Emergency phone',false,true);
    return(await f.local()).state!;
  });
  workbookContent=Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:initial.book,operations:[],originals:[]})).toString('base64');
  const initialBytes=Buffer.from(workbookContent,'base64');workbookSha=createHash('sha1').update(`blob ${initialBytes.length}\0`).update(initialBytes).digest('hex');
  remote.blobs.set(workbookSha,initialBytes);
  remote.files().set('fnt-data.json',workbookSha);
  await page.goto('http://127.0.0.1:58565/fnt/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(failure=>{
    if(failure==='connection-reopen'){
      const original=IDBDatabase.prototype.transaction;let closed=false;
      IDBDatabase.prototype.transaction=function(...args:Parameters<typeof original>){
        if(!closed&&args[1]==='readwrite'){closed=true;this.close();throw new DOMException("Failed to execute 'transaction' on 'IDBDatabase': The database connection is closing.",'InvalidStateError');}
        return original.apply(this,args);
      };
    }else if(failure==='pending-save'){
      const original=IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction=function(...args:Parameters<typeof original>){
        const tx=original.apply(this,args);
        if(args[1]==='readwrite')tx.addEventListener('complete',event=>event.stopImmediatePropagation(),true);
        return tx;
      };
      const get=IDBObjectStore.prototype.get;
      IDBObjectStore.prototype.get=function(key:IDBValidKey|IDBKeyRange){
        const request=get.call(this,key);
        if(typeof key==='string'&&key.includes('comparison'))request.addEventListener('success',event=>event.stopImmediatePropagation(),true);
        return request;
      };
    }else if(failure==='connection-closing'){
      IDBDatabase.prototype.transaction=function(){throw new DOMException("Failed to execute 'transaction' on 'IDBDatabase': The database connection is closing.",'InvalidStateError');};
    }else IDBObjectStore.prototype.put=function(){throw new DOMException('Acceptance: local persistence unavailable','QuotaExceededError');};
  },failure);
  await page.locator('td[data-r="1"][data-c="2"]').click();
  await page.locator('#formula').fill('LATEST_UNSAVED_EMERGENCY_EDIT');
  await page.locator('#formula-form').evaluate((form:HTMLFormElement)=>form.requestSubmit());
  await expect(page.locator('#save-state')).toContainText(failure==='pending-save'?'Saving locally':failure==='connection-reopen'?'Saved':failure==='connection-closing'?'Local storage unavailable':'NOT SAVED');
  if(failure==='blob-read')await page.evaluate(()=>{
    Blob.prototype.arrayBuffer=async function(){throw new DOMException('Acceptance: Blob backing file unavailable','NotReadableError');};
  });
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Download independent full backup',exact:true}).click();
  {
    const download=page.getByRole('dialog',{name:'Download independent full backup',exact:true});
    await expect(download).toBeVisible();
    await download.getByRole('button',{name:'Create device backup',exact:true}).click();
    if(failure==='blob-read'||failure==='connection-closing'){
      await expect(download.getByRole('alert')).toContainText(failure==='blob-read'?'Blob backing file unavailable':'database connection is closing');
      await download.getByRole('button',{name:'Prepare workbook-only backup',exact:true}).click();
    }
    if(failure==='blob-read'||failure==='connection-closing'){
      await expect(download.locator('[data-backup-text] textarea')).toBeVisible();
      await expect(download.locator('[data-backup-text] textarea')).not.toHaveValue('');
      const text=await download.locator('[data-backup-text] textarea').inputValue(),native=parseArchive(text) as {state:{book:{sheets:{cells:Record<string,{value?:unknown}>}[]}};missingPhotos?:string[]};
      expect(Object.values(native.state.book.sheets[0].cells).map(cell=>cell.value)).toContain('LATEST_UNSAVED_EMERGENCY_EDIT');
      expect(native.missingPhotos).toHaveLength(1);
      await expect(download.getByRole('button',{name:'Copy backup text',exact:true})).toBeVisible();
      const savedEvent=page.waitForEvent('download');await download.getByRole('button',{name:'Download prepared backup',exact:true}).click();
      const saved=await savedEvent,target=info.outputPath(saved.suggestedFilename());await saved.saveAs(target);
      expect(fs.readFileSync(target,'utf8')).toBe(text);
    }else{
      const prepared=download.getByRole('button',{name:'Download prepared backup',exact:true});
      await expect(prepared).toBeVisible();
      const savedEvent=page.waitForEvent('download');await prepared.click();
      const saved=await savedEvent,target=info.outputPath(saved.suggestedFilename());await saved.saveAs(target);
      const native=parseArchive(fs.readFileSync(target,'utf8')) as {state:{book:{sheets:{cells:Record<string,{value?:unknown}>}[]}};photos?:unknown[]};
      expect(Object.values(native.state.book.sheets[0].cells).map(cell=>cell.value)).toContain('LATEST_UNSAVED_EMERGENCY_EDIT');
      expect(native.photos).toHaveLength(1);
    }
  }
  await page.screenshot({path:info.outputPath('after-independent-device-backup.png')});
  await page.locator('dialog[open] .close').last().click();
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Upload current full backup to GitHub',exact:true}).click();
  const upload=page.getByRole('dialog',{name:'Upload current full backup to GitHub',exact:true});
  if(failure==='connection-closing'||failure==='pending-save')await upload.locator('[name="device"]').fill('Emergency phone');
  else await expect(upload.locator('[name="device"]')).toHaveValue('Emergency phone');
  if(failure==='blob-read'||failure==='connection-closing')await upload.locator('[name="workbook-only"]').check();
  await upload.getByRole('button',{name:'Create and upload full backup',exact:true}).click();
  await expect(upload.getByRole('status')).toContainText('Uploaded and verified');
  {
    const manifestEntry=[...remote.files()].find(([path])=>path.endsWith('.manifest.json'))!;
    const manifest=JSON.parse(remote.blobs.get(manifestEntry[1])!.toString());
    const native=parseArchive(Buffer.concat(manifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!)).toString()) as {state:{book:{sheets:{cells:Record<string,{value?:unknown}>}[]}};photos?:unknown[];missingPhotos?:string[]};
    expect(Object.values(native.state.book.sheets[0].cells).map(cell=>cell.value)).toContain('LATEST_UNSAVED_EMERGENCY_EDIT');
    if(failure==='blob-read'||failure==='connection-closing')expect(native.missingPhotos).toHaveLength(1);
    else expect(native.photos).toHaveLength(1);
  }
  await page.screenshot({path:info.outputPath('after-independent-github-backup.png')});
  fs.writeFileSync(info.outputPath('receipt.json'),JSON.stringify({viewport:page.viewportSize(),actualCompiled:true,syntheticOnly:true,status:await upload.getByRole('status').innerText(),alert:await upload.locator('[data-backup-error]').textContent(),unexpected,errors},null,2));
  {
    await upload.locator('.close').click();
    await page.getByRole('button',{name:'Recovery',exact:true}).click();
    await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Replace GitHub with this copy',exact:true}).click();
    const replace=page.getByRole('dialog',{name:'Replace GitHub with this copy',exact:true});
    await expect(replace).toBeVisible();
    const replacementStarted=Date.now();
    await replace.getByRole('button',{name:'Replace',exact:true}).click();
    await expect(replace).toHaveCount(0);
    await expect(page.locator('#save-state')).toContainText('GitHub replaced and read-back verified');
    const encoded=JSON.parse(Buffer.from(workbookContent,'base64').toString()),received=encoded.format==='fnt-sync-v2'?decompressArchive(encoded.payload):encoded;
    expect(Object.values((received as typeof initial).book.sheets[0].cells).map(cell=>cell.value)).toContain('LATEST_UNSAVED_EMERGENCY_EDIT');
    expect(replacementWrites).toBe(1);
    const displaced=[...remote.files()].find(([path])=>/before-replacement.*manifest\.json$/.test(path))!;
    expect(displaced).toBeTruthy();
    await page.screenshot({path:info.outputPath('after-replace-github-current-memory.png')});
    fs.writeFileSync(info.outputPath('replacement-receipt.json'),JSON.stringify({actualCompiled:true,newestUnsavedValueReadBack:true,displacedRemoteBackupVerified:true,replacementWrites,replacementMs:Date.now()-replacementStarted,localAcknowledgementPerformed:false,automaticSyncPaused:true,unexpected,errors},null,2));
    await page.getByRole('button',{name:'Recovery',exact:true}).click();
    await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Upload local data to GitHub',exact:true}).click();
    const snapshot=page.getByRole('dialog',{name:'Upload local data to GitHub',exact:true});
    await snapshot.locator('#snapshot-device').fill('Emergency phone');
    await snapshot.getByRole('button',{name:'Upload local data to GitHub',exact:true}).click();
    await expect(snapshot.getByRole('status')).toContainText('Uploaded and verified');
    expect(snapshots.size).toBe(1);
    const copied=await page.evaluate(async contents=>{
      const entry='/tests/browser/github-backup-fixture-entry.ts';
      const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
      return fixture.comparisonSnapshot(contents);
    },Buffer.from([...snapshots.values()][0].content,'base64').toString());
    expect(Object.values(copied.sheets[0].cells).map(cell=>cell.value)).toContain('LATEST_UNSAVED_EMERGENCY_EDIT');
    await page.screenshot({path:info.outputPath('after-comparison-copy-current-memory.png')});
    await snapshot.locator('.close').click();
    const recovery=page.getByRole('dialog',{name:'Recovery',exact:true});
    await expect(recovery).toBeVisible();
    await recovery.getByRole('button',{name:'Export Excel projection + embedded Fnt archive',exact:true}).click();
    const xlsx=page.getByRole('dialog',{name:'Export XLSX locally',exact:true});
    if(failure==='blob-read'||failure==='connection-closing')await xlsx.locator('[data-xlsx-workbook-only]').check();
    await xlsx.getByRole('button',{name:'Prepare private XLSX',exact:true}).click();
    await expect(xlsx.getByRole('button',{name:'Download prepared XLSX',exact:true})).toBeVisible();
    const xlsxEvent=page.waitForEvent('download');await xlsx.getByRole('button',{name:'Download prepared XLSX',exact:true}).click();
    const xlsxFile=await xlsxEvent,xlsxPath=info.outputPath(xlsxFile.suggestedFilename());await xlsxFile.saveAs(xlsxPath);
    const zip=unzipSync(fs.readFileSync(xlsxPath)),embedded=parseArchive(strFromU8(gunzipSync(zip['fnt/backup.json.gz']))) as {state:typeof initial;missingPhotos?:string[]};
    expect(Object.values(embedded.state.book.sheets[0].cells).map(cell=>cell.value)).toContain('LATEST_UNSAVED_EMERGENCY_EDIT');
    if(failure==='blob-read'||failure==='connection-closing')expect(embedded.missingPhotos).toHaveLength(1);
    await page.screenshot({path:info.outputPath('after-xlsx-current-memory-download.png')});
    await xlsx.locator('.close').click();
    await page.getByRole('button',{name:'Recovery',exact:true}).click();
    await recovery.getByRole('button',{name:'Upload backup file to GitHub',exact:true}).click();
    const fileUpload=page.getByRole('dialog',{name:'Upload backup file to GitHub',exact:true});
    await fileUpload.locator('[name="device"]').fill('Selected file phone');
    const sourceState=structuredClone(initial);sourceState.book.title='Selected existing file only';
    const sourceBytes=Buffer.from(JSON.stringify({format:'fnt-backup',version:1,state:sourceState,originals:[]}));
    await fileUpload.locator('input[type="file"]').setInputFiles({name:'Existing synthetic.fnt.json',mimeType:'application/json',buffer:sourceBytes});
    await fileUpload.getByRole('button',{name:'Upload selected backup file',exact:true}).click();
    await expect(fileUpload.getByRole('status')).toContainText('Uploaded and verified');
    const selected=[...remote.files()].find(([path])=>path.includes('selected-file-phone')&&path.endsWith('.manifest.json'))!;
    const selectedManifest=JSON.parse(remote.blobs.get(selected[1])!.toString());
    expect(Buffer.concat(selectedManifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!))).toEqual(sourceBytes);
    await page.screenshot({path:info.outputPath('after-existing-file-exact-byte-upload.png')});
    const beforeInvalid=remote.files().size;
    await fileUpload.locator('input[type="file"]').setInputFiles({name:'Damaged synthetic.fnt.json',mimeType:'application/json',buffer:Buffer.from('Unreadable native archive payload')});
    await fileUpload.getByRole('button',{name:'Upload selected backup file',exact:true}).click();
    await expect(fileUpload.getByRole('alert')).toBeVisible();
    await expect(fileUpload.getByRole('status')).toContainText('did not finish normally');
    expect(remote.files().size).toBe(beforeInvalid);
    await fileUpload.locator('.close').click();
    await page.getByRole('button',{name:'Recovery',exact:true}).click();
    await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Restore a full backup from GitHub',exact:true}).click();
    const savedBackup=page.getByRole('dialog',{name:'Restore a full backup from GitHub',exact:true});
    await savedBackup.getByRole('button',{name:'List GitHub full backups',exact:true}).click();
    const entry=savedBackup.locator('[data-backup-list]>button').filter({hasText:'.fnt.json'}).first();
    await expect(entry).toBeVisible();await entry.click();
    await expect(savedBackup.getByRole('status')).toContainText('Backup validated');
    await expect(savedBackup.getByRole('button',{name:'Restore selected backup on this device',exact:true})).toBeVisible();
    expect(remote.files().size).toBe(beforeInvalid);expect(replacementWrites).toBe(1);
    await page.screenshot({path:info.outputPath('after-github-backup-read-only-preview.png')});
    await savedBackup.locator('.close').click();
    if(failure==='local-save'||failure==='pending-save'){
      const dismiss=page.getByRole('button',{name:'Dismiss error',exact:true});
      if(await dismiss.isVisible())await dismiss.click();
      await page.getByRole('button',{name:'Emergency photo log',exact:true}).click();
      await page.locator('#meal-draft').click();
      await page.getByRole('button',{name:'Photos',exact:true}).click();
      const photos=page.getByRole('dialog',{name:'Photos',exact:true});
      await photos.getByRole('button',{name:'Open photo Invented backup.png',exact:true}).click();
      const original=page.getByRole('dialog',{name:'Invented backup.png',exact:true}),photoBytes=Buffer.from([137,80,78,71,13,10,26,10,1]);
      await expect(original.getByRole('link',{name:'Save to device',exact:true})).toBeVisible();
      const originalEvent=page.waitForEvent('download');await original.getByRole('link',{name:'Save to device',exact:true}).click();
      const originalFile=await originalEvent,originalPath=info.outputPath('preview-failed-original.png');await originalFile.saveAs(originalPath);
      expect(fs.readFileSync(originalPath)).toEqual(photoBytes);
      await page.screenshot({path:info.outputPath('after-photo-original-with-failed-preview.png')});
      await original.locator('.close').click();
      await page.getByRole('button',{name:'Photos',exact:true}).click();
      await photos.getByRole('button',{name:'Take photo',exact:true}).click();
      const camera=page.getByRole('dialog',{name:'Take photo',exact:true});
      await camera.getByRole('checkbox',{name:'Save to gallery',exact:true}).check();
      const chooserEvent=page.waitForEvent('filechooser');await camera.getByRole('button',{name:'Take photo',exact:true}).click();
      const chooser=await chooserEvent;await chooser.setFiles({name:'Emergency capture.png',mimeType:'image/png',buffer:photoBytes});
      const rescue=page.getByRole('dialog',{name:'Save camera photo to device',exact:true});
      await expect(rescue).toBeVisible();
      const captureEvent=page.waitForEvent('download');await rescue.getByRole('button',{name:'Download Emergency capture.png',exact:true}).click();
      const captureFile=await captureEvent,capturePath=info.outputPath('camera-copy-without-local-save.png');await captureFile.saveAs(capturePath);
      expect(fs.readFileSync(capturePath)).toEqual(photoBytes);
      await page.screenshot({path:info.outputPath('after-camera-device-copy-without-local-save.png')});
    }
  }
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('known storage failures do not reopen an obstructing banner through a strict staged-prompt save gate',async({page},info)=>{
  const errors:string[]=[],unexpected:string[]=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await page.context().routeWebSocket('**/*',socket=>socket.close());
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin==='http://127.0.0.1:58565'&&route.request().method()==='GET'&&!url.pathname.endsWith('/testing-workbook.json'))return route.continue();
    unexpected.push(route.request().method()+' '+url.href);return route.abort();
  });
  await page.goto('http://127.0.0.1:58565/__fixture');
  await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    await fixture.seedCapturedRequest();
  });
  await page.goto('http://127.0.0.1:58565/fnt/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    await fixture.installStorageGateFixture();
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.locator('.toolbar [data-action="get-nutrition"]').click();
  const builder=page.getByRole('region',{name:'Nutrition builder',exact:true});
  await page.evaluate(()=>new Promise<void>((resolve,reject)=>{
    const request=indexedDB.deleteDatabase('fnt-workbook-v1');request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);
  }));
  await expect(page.locator('#save-state')).toContainText('Local storage unavailable');
  await expect(page.locator('#error')).toBeHidden();
  await builder.locator('[data-template] > summary').click();
  const template=builder.getByRole('textbox',{name:'Prompt template',exact:true});
  await template.fill((await template.inputValue())+'\nStorage-gate banner regression sentinel.');
  await builder.getByRole('button',{name:'Generate prompt',exact:true}).click();
  const prompt=builder.locator('[data-prompt-text]');
  await expect(prompt).not.toHaveValue('');await expect(prompt).toHaveValue(/Storage-gate banner regression sentinel\./);
  await expect(page.locator('#error')).toBeHidden();
  await builder.getByRole('button',{name:'Generate prompt',exact:true}).click();
  await expect(page.locator('#error')).toBeHidden();
  await builder.getByRole('button',{name:'Copy prompt',exact:true}).click();
  await expect(builder.locator('[data-copy-status]')).toHaveText('Copied current prompt.');
  expect((await page.evaluate(()=>navigator.clipboard.readText())).replace(/\r\n?/g,'\n')).toBe(await prompt.inputValue());
  await page.screenshot({path:info.outputPath('strict-save-gate-unobstructed-copy.png')});
  expect(await page.evaluate(async()=>(await indexedDB.databases()).some(db=>db.name==='fnt-workbook-v1'))).toBe(false);
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('last-tab memory survives primary removal and explicit recovery without loading an outdated starter',async({page},info)=>{
  const errors:string[]=[],unexpected:string[]=[],context=page.context();
  const attach=(target:typeof page)=>target.on('pageerror',error=>errors.push(String(error)));attach(page);context.on('page',attach);
  await context.routeWebSocket('**/*',socket=>socket.close());
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin==='http://127.0.0.1:58565'&&route.request().method()==='GET'&&!url.pathname.endsWith('/testing-workbook.json'))return route.continue();
    unexpected.push(route.request().method()+' '+url.href);return route.abort();
  });
  await page.goto('http://127.0.0.1:58565/__fixture');
  const seeded=await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    return fixture.seedIndependentRecovery();
  });
  await page.goto('http://127.0.0.1:58565/fnt/');await expect(page.locator('#save-state')).toContainText('Saved');
  const before=await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    return fixture.inspectIndependentRecovery();
  });
  await page.evaluate(()=>new Promise<void>((resolve,reject)=>{
    const request=indexedDB.deleteDatabase('fnt-workbook-v1');request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);
  }));
  await expect(page.locator('#save-state')).toContainText('Local storage unavailable');
  await page.locator('td[data-r="1"][data-c="2"]').click();
  await page.locator('#formula').fill('LATEST_RETAINED_LAST_TAB_VALUE');
  await page.locator('#formula-form').evaluate((form:HTMLFormElement)=>form.requestSubmit());
  await page.waitForFunction(async()=>{
    if(!(await indexedDB.databases()).some(db=>db.name==='fnt-workbook-v1-independent-recovery-v1'))return false;
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open('fnt-workbook-v1-independent-recovery-v1');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
    try{
      const records=await new Promise<{value:import('../../src/storage').MemoryRecovery}[]>((resolve,reject)=>{
        const request=db.transaction('branch-values').objectStore('branch-values').getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
      });
      return records.some(record=>Object.values(record.value.state.book.sheets[0].cells).some(cell=>cell.value==='LATEST_RETAINED_LAST_TAB_VALUE')&&record.value.history.undo.length>0);
    }finally{db.close();}
  });
  await expect(page.locator('#error')).toBeHidden();
  expect(await page.evaluate(async()=>(await indexedDB.databases()).some(db=>db.name==='fnt-workbook-v1'))).toBe(false);
  await page.screenshot({path:info.outputPath('last-tab-before-close.png')});
  await page.close();
  expect(context.pages()).toHaveLength(0);
  const reopened=await context.newPage();await reopened.goto('http://127.0.0.1:58565/fnt/');
  await expect(reopened.getByRole('heading',{name:'Your previous workbook needs recovery',exact:true})).toBeVisible();
  const recovery=reopened.getByRole('dialog',{name:'Independent local recovery copies',exact:true});
  await expect(recovery).toBeVisible();
  await expect(recovery).toHaveClass(/dialog-surface/);
  expect((await recovery.boundingBox())!.width).toBe(Math.min(600,reopened.viewportSize()!.width-20));
  const recoveryStyle=await recovery.evaluate(element=>{
    const surface=getComputedStyle(element),heading=getComputedStyle(element.querySelector('h1')!);
    return{padding:surface.padding,radius:surface.borderRadius,titleSize:heading.fontSize,titleWeight:heading.fontWeight};
  });
  const value=await recovery.locator('option').filter({hasText:'Retained memory'}).first().getAttribute('value');
  expect(value).not.toBeNull();await recovery.locator('[data-independent-copy]').selectOption(value!);
  await expect(recovery.locator('[data-independent-status]')).toContainText('Workbook backup files do not include Undo or comparison decisions.');
  await expect(recovery.locator('[data-independent-status]')).toContainText('Those remain in independent recovery.');
  await recovery.locator('[data-independent-status]').scrollIntoViewIfNeeded();
  await reopened.screenshot({path:info.outputPath('last-tab-recovery-admission.png')});
  await recovery.getByRole('button',{name:'Download workbook backup',exact:true}).click();
  const startupBackup=reopened.getByRole('dialog',{name:'Download recovered workbook backup',exact:true});
  await expect(startupBackup).toBeVisible();
  await expect(startupBackup.getByText('Workbook backup files do not include Undo or comparison decisions.',{exact:true})).toBeVisible();
  await reopened.screenshot({path:info.outputPath('startup-recovery-backup-contents-notice.png')});
  await startupBackup.getByRole('button',{name:'Create device backup',exact:true}).click();
  const backupText=startupBackup.locator('[data-backup-text] textarea');
  await expect(backupText).toBeVisible();await expect(backupText).not.toHaveValue('');
  const prepared=await backupText.inputValue(),exported=parseArchive(prepared) as import('../../src/storage').Backup;
  await info.attach('startup-recovery-pending-ids',{body:JSON.stringify({before:before.state.pending,exported:exported.state.pending}),contentType:'application/json'});
  expect(exported.state.book.id).toBe(seeded.book);
  expect(Object.values(exported.state.book.sheets[0].cells).some(cell=>cell.value==='LATEST_RETAINED_LAST_TAB_VALUE')).toBe(true);
  expect(exported.state.pending.map(operation=>operation.id)).toEqual(expect.arrayContaining(before.state.pending.map(operation=>operation.id)));
  expect(exported.state.book.foodCapture).toEqual(before.state.book.foodCapture);
  expect(exported.originals).toEqual(before.originals);
  expect(exported.photos?.map(photo=>({id:photo.id,digest:photo.digest,bytes:[...Buffer.from(photo.data,'base64')]}))).toEqual(before.photos);
  const downloading=reopened.waitForEvent('download');
  await startupBackup.getByRole('button',{name:'Download prepared backup',exact:true}).click();
  const downloaded=await downloading,downloadPath=info.outputPath(downloaded.suggestedFilename());await downloaded.saveAs(downloadPath);
  expect(fs.readFileSync(downloadPath,'utf8')).toBe(prepared);
  await reopened.screenshot({path:info.outputPath('startup-recovery-downloaded-without-a-workbook.png')});
  await startupBackup.locator('.close').click();
  await reopened.getByRole('button',{name:'Review independent recovery copies',exact:true}).click();
  const retainedValue=await recovery.locator('option').filter({hasText:'Retained memory'}).first().getAttribute('value');
  expect(retainedValue).not.toBeNull();await recovery.locator('[data-independent-copy]').selectOption(retainedValue!);
  await recovery.getByRole('button',{name:'Recover selected copy',exact:true}).click();
  await expect(reopened.locator('#save-state')).toContainText('Saved');
  await expect(reopened.locator('td[data-r="1"][data-c="2"]')).toBeVisible();
  await expect(reopened.locator('td[data-r="1"][data-c="2"]')).toContainText('LATEST_RETAINED_LAST_TAB_VALUE',{useInnerText:true});
  await info.attach('restored-visible-cell',{body:JSON.stringify(await reopened.locator('td[data-r="1"][data-c="2"]').evaluate(cell=>({
    html:cell.innerHTML,text:(cell as HTMLElement).innerText,rect:cell.getBoundingClientRect().toJSON(),
  }))),contentType:'application/json'});
  const restored=await reopened.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    return fixture.inspectIndependentRecovery();
  });
  expect(restored.state.book.id).toBe(seeded.book);
  expect(Object.values(restored.state.book.sheets[0].cells).some(cell=>cell.value==='LATEST_RETAINED_LAST_TAB_VALUE')).toBe(true);
  expect(restored.state.pending.map(operation=>operation.id)).toEqual(expect.arrayContaining(before.state.pending.map(operation=>operation.id)));
  expect(restored.state.syncPaused).toBe(true);expect(restored.state.remoteSha).toBe(before.state.remoteSha);
  expect(restored.state.book.foodCapture).toEqual(before.state.book.foodCapture);
  expect(restored.review).toEqual(before.review);expect(restored.review?.view?.choices).toHaveLength(603);
  expect(restored.originals).toEqual(before.originals);expect(restored.photos).toEqual(before.photos);expect(restored.history?.undo.length).toBeGreaterThan(0);
  await expect(reopened.locator('#error')).toBeHidden();
  await reopened.locator('td[data-r="1"][data-c="2"]').scrollIntoViewIfNeeded();
  await expect(reopened.locator('td[data-r="1"][data-c="2"]')).toContainText('LATEST_RETAINED_LAST_TAB_VALUE',{useInnerText:true});
  await reopened.screenshot({path:info.outputPath('last-tab-restored.png')});
  await reopened.reload();await expect(reopened.locator('#save-state')).toContainText('Saved');
  await expect(reopened.locator('td[data-r="1"][data-c="2"]')).toContainText('LATEST_RETAINED_LAST_TAB_VALUE');
  await reopened.locator('.toolbar [data-action="undo"]').click();
  await expect(reopened.locator('td[data-r="1"][data-c="2"]')).not.toContainText('LATEST_RETAINED_LAST_TAB_VALUE');
  const cellKey=`${before.state.book.sheets[0].rows[1].id}:${before.state.book.sheets[0].columns[2].id}`;
  const persistedValue=()=>reopened.evaluate(async key=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    return(await fixture.local()).state!.book.sheets[0].cells[key]?.value??'';
  },cellKey);
  await expect.poll(persistedValue).toBe(before.state.book.sheets[0].cells[cellKey]?.value??'');
  await reopened.locator('.toolbar [data-action="redo"]').click();
  await expect.poll(persistedValue).toBe('LATEST_RETAINED_LAST_TAB_VALUE');
  await reopened.locator('#formula').press('Escape');
  await expect(reopened.locator('#save-state')).toContainText('Saved');
  await reopened.getByRole('button',{name:'Recovery',exact:true}).click();
  const canonical=reopened.getByRole('dialog',{name:'Recovery',exact:true});
  expect(await canonical.evaluate(element=>{
    const surface=getComputedStyle(element),heading=getComputedStyle(element.querySelector('h1')!);
    return{padding:surface.padding,radius:surface.borderRadius,titleSize:heading.fontSize,titleWeight:heading.fontWeight};
  })).toEqual(recoveryStyle);
  await canonical.locator('.close').click();
  await reopened.reload();await expect(reopened.locator('#save-state')).toContainText('Saved');
  await expect(reopened.locator('td[data-r="1"][data-c="2"]')).toContainText('LATEST_RETAINED_LAST_TAB_VALUE');
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('legacy recovery upgrade waits for explicit admission and decline keeps primary saves available',async({page},info)=>{
  const context=page.context(),errors:string[]=[],unexpected:string[]=[];
  context.on('page',target=>target.on('pageerror',error=>errors.push(String(error))));
  await context.routeWebSocket('**/*',socket=>socket.close());
  await context.route('**/*',route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin==='http://127.0.0.1:58565'&&request.method()==='GET'&&!url.pathname.endsWith('/testing-workbook.json'))return route.continue();
    unexpected.push(request.method()+' '+url.href);return route.abort();
  });
  await page.goto('http://127.0.0.1:58565/__fixture');
  await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    await fixture.seedLegacyRecovery();
    document.body.dataset.legacyVersionChanges='0';
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('fnt-workbook-v1',2);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    Object.defineProperty(window,'syntheticLegacyConnection',{value:db});
    db.onversionchange=()=>{document.body.dataset.legacyVersionChanges=String(Number(document.body.dataset.legacyVersionChanges)+1);db.close();};
  });
  const client=await context.newPage();await client.goto('http://127.0.0.1:58565/fnt/');
  const admission=client.getByRole('dialog',{name:'Safely enable independent recovery',exact:true});
  await expect(admission).toBeVisible();await expect(admission).toHaveClass(/dialog-surface/);
  expect((await admission.boundingBox())!.width).toBe(Math.min(600,client.viewportSize()!.width-20));
  expect(await page.locator('body').getAttribute('data-legacy-version-changes')).toBe('0');
  await client.screenshot({path:info.outputPath('legacy-upgrade-awaiting-safe-admission.png')});
  await admission.getByRole('button',{name:'Not now',exact:true}).click();
  await expect(client.locator('#save-state')).toContainText('Saved');
  expect(await page.locator('body').getAttribute('data-legacy-version-changes')).toBe('0');
  await client.locator('td[data-r="1"][data-c="2"]').click();
  await client.locator('#formula').fill('LEGACY_SAVE_DECLINED_SENTINEL');
  await client.locator('#formula-form').evaluate((form:HTMLFormElement)=>form.requestSubmit());
  await expect(client.locator('#save-state')).toContainText('Saved');
  await client.reload();await expect(admission).toBeVisible();
  expect(await page.locator('body').getAttribute('data-legacy-version-changes')).toBe('0');
  await admission.getByRole('button',{name:'Other copies are saved and closed — enable recovery',exact:true}).click();
  await expect(client.locator('#save-state')).toContainText('Saved');
  await expect(client.locator('td[data-r="1"][data-c="2"]')).toContainText('LEGACY_SAVE_DECLINED_SENTINEL');
  expect(await page.locator('body').getAttribute('data-legacy-version-changes')).toBe('1');
  const qualified=await client.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    const saved=await fixture.local();
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('fnt-workbook-v1');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    try{return{version:db.version,saved};}finally{db.close();}
  });
  expect(qualified.version).toBe(3);expect(qualified.saved.state?.book.title).toBe('INVENTED_LEGACY_WORKBOOK');
  await client.screenshot({path:info.outputPath('legacy-upgrade-enabled-with-retained-edits.png')});
  await client.reload();await expect(client.locator('#save-state')).toContainText('Saved');
  await expect(admission).toHaveCount(0);await expect(client.locator('td[data-r="1"][data-c="2"]')).toContainText('LEGACY_SAVE_DECLINED_SENTINEL');
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('database removal invalidates Saved without an edit and preserves captured request in independent download',async({page},info)=>{
  const errors:string[]=[],unexpected:string[]=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.context().routeWebSocket('**/*',socket=>socket.close());
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin==='http://127.0.0.1:58565'&&!url.pathname.endsWith('/testing-workbook.json'))return route.continue();
    unexpected.push(url.origin+url.pathname);return route.abort();
  });
  await page.goto('http://127.0.0.1:58565/__fixture');
  const captured=await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    return fixture.seedCapturedRequest();
  });
  await page.goto('http://127.0.0.1:58565/fnt/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.screenshot({path:info.outputPath('before-database-removal.png')});
  await page.evaluate(()=>new Promise<void>((resolve,reject)=>{
    const deletion=indexedDB.deleteDatabase('fnt-workbook-v1');
    deletion.onsuccess=()=>resolve();deletion.onerror=()=>reject(deletion.error);
  }));
  await expect(page.locator('#save-state')).toContainText('Local storage unavailable');
  await expect(page.locator('#error')).toBeHidden();
  await page.evaluate(()=>window.dispatchEvent(new Event('offline')));
  await expect(page.locator('#save-state')).toContainText('Local storage unavailable');
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.locator('#save-state')).toContainText('Local storage unavailable');
  await expect(page.locator('#error')).toBeHidden();
  await page.locator('#save-state a[href="#local-storage-error"]').click();
  await expect(page.locator('#error')).toContainText('A new empty database was not substituted');
  await page.getByRole('button',{name:'Dismiss error',exact:true}).click();
  await page.locator('td[data-r="1"][data-c="2"]').click();
  await page.locator('#formula').fill('RETAINED_AFTER_MISSING_DATABASE');
  await page.locator('#formula-form').evaluate((form:HTMLFormElement)=>form.requestSubmit());
  await expect(page.locator('#save-state')).toContainText('Local storage unavailable');
  await expect(page.locator('#error')).toBeHidden();
  expect(await page.evaluate(()=>{const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented;})).toBe(true);
  expect(await page.evaluate(async()=>(await indexedDB.databases()).some(db=>db.name==='fnt-workbook-v1'))).toBe(false);
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Download independent full backup',exact:true}).click();
  const download=page.getByRole('dialog',{name:'Download independent full backup',exact:true});
  await download.getByRole('button',{name:'Prepare workbook-only backup',exact:true}).click();
  await expect(download.locator('[data-backup-text] textarea')).toBeVisible();
  await expect(download.locator('[data-backup-text] textarea')).not.toHaveValue('');
  const text=await download.locator('[data-backup-text] textarea').inputValue(),backup=parseArchive(text) as import('../../src/storage').Backup;
  expect(backup.state.book.id).toBe(captured.book);expect(backup.state.book.title).toBe(captured.title);
  expect(backup.state.book.foodCapture?.builder?.id).toBe(captured.batch);
  expect(backup.state.book.foodCapture?.converter?.raw).toBe(captured.raw);
  expect(backup.state.book.foodCapture?.builderRequest).toBe(captured.batch);
  expect(backup.state.book.foodCapture?.requestHistory?.[0].batch.id).toBe(captured.batch);
  expect(backup.state.book.foodCapture?.requestHistory?.[0].converter?.raw).toBe(captured.raw);
  expect(Object.values(backup.state.book.sheets[0].cells).map(cell=>cell.value)).toContain('RETAINED_AFTER_MISSING_DATABASE');
  expect(backup.recovery?.localSaveConfirmed).toBe(false);
  expect(backup.missingPhotos).toHaveLength(1);
  const event=page.waitForEvent('download');await download.getByRole('button',{name:'Download prepared backup',exact:true}).click();
  const file=await event,target=info.outputPath(file.suggestedFilename());await file.saveAs(target);
  expect(fs.readFileSync(target,'utf8')).toBe(text);
  await page.screenshot({path:info.outputPath('after-database-removal-independent-backup.png')});
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('Use latest GitHub copy restores removed sync and transfers subsequent edits without another connection',async({page},info)=>{
  const config={owner:'synthetic',repo:'private-full-backups',branch:'main',path:'fnt-data.json'};
  const errors:string[]=[],unexpected:string[]=[];
  let content='',sha='e'.repeat(40),writes=0,reads=0;
  const unpack=()=>{
    const saved=JSON.parse(Buffer.from(content,'base64').toString());
    return(saved.format==='fnt-sync-v2'?decompressArchive(saved.payload):saved) as {book:import('../../src/model').Workbook;originals:unknown[];operations:string[]};
  };
  page.on('pageerror',error=>errors.push(String(error)));
  await page.context().routeWebSocket('**/*',socket=>socket.close());
  await page.route('**/*',route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin==='http://127.0.0.1:58565'&&!url.pathname.endsWith('/testing-workbook.json'))return route.continue();
    if(url.origin==='https://api.github.com'&&url.pathname==='/repos/synthetic/private-full-backups'){
      expect(request.headers().authorization).toBe('Bearer invented-replacement-token');
      return route.fulfill({json:{private:true,has_pages:false}});
    }
    if(url.origin==='https://api.github.com'&&url.pathname==='/repos/synthetic/private-full-backups/contents/fnt-data.json'){
      expect(request.headers().authorization).toBe('Bearer invented-replacement-token');
      if(request.method()==='GET'){reads++;return route.fulfill({json:{sha,encoding:'base64',content}});}
      if(request.method()==='PUT'){
        const body=request.postDataJSON();expect(body.sha).toBe(sha);expect(body.branch).toBe(config.branch);
        expect(body.message).not.toContain('explicitly replace');
        content=body.content;const bytes=Buffer.from(content,'base64');
        sha=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');writes++;
        return route.fulfill({json:{content:{sha}}});
      }
    }
    unexpected.push(request.method()+' '+url.origin+url.pathname);return route.abort();
  });
  await page.goto('http://127.0.0.1:58565/__fixture');
  const seed=await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    return fixture.seedReconnect();
  });
  expect(seed.state.sync).toBeUndefined();
  const remote=structuredClone(seed.state.book);remote.title='VERIFIED_GITHUB_REPLACEMENT';
  content=Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:remote,originals:seed.originals,operations:[]})).toString('base64');
  await page.goto('http://127.0.0.1:58565/fnt/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Use latest GitHub copy',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Use latest GitHub copy',exact:true});
  await expect(dialog.getByLabel('Fine-grained token: Contents read/write, only this data repository')).toBeVisible();
  for(const [name,value]of Object.entries({...config,token:'invented-replacement-token'})){
    if(name!=='path')await dialog.locator(`[name="${name}"]`).fill(value);
  }
  await expect(dialog.locator('[name="path"]')).toHaveValue(config.path);
  await dialog.getByRole('button',{name:'Replace',exact:true}).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('#save-state')).toContainText('private sync connected');
  const inspect=()=>page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    return fixture.local();
  });
  const adopted=await inspect();
  expect(adopted.state).toMatchObject({sync:config,syncPaused:false,syncReview:false,remoteSha:sha,book:{title:remote.title}});
  expect(adopted.history.some(entry=>entry.label==='Before using latest GitHub copy'&&entry.backup)).toBe(true);
  expect(adopted.originals).toEqual(seed.originals);expect(writes).toBe(0);expect(reads).toBeGreaterThanOrEqual(2);
  await page.locator('td[data-r="1"][data-c="2"]').click();
  await page.locator('#formula').fill('SYNC_AFTER_REPLACEMENT');
  await page.locator('#formula-form').evaluate((form:HTMLFormElement)=>form.requestSubmit());
  await expect.poll(()=>writes).toBe(1);
  await expect(page.locator('#save-state')).toContainText('Synced with private repository');
  expect(writes).toBe(1);
  expect(Object.values(unpack().book.sheets[0].cells).map(cell=>cell.value)).toContain('SYNC_AFTER_REPLACEMENT');
  const acknowledged=await inspect();
  expect(acknowledged.state!.pending.filter(operation=>operation.label!=='Visit table')).toHaveLength(0);
  expect(acknowledged.state!.remoteSha).toBe(sha);
  const incoming=unpack(),sheet=incoming.book.sheets[0];
  sheet.cells[`${sheet.rows[2].id}:${sheet.columns[1].id}`]={value:'INCOMING_AFTER_REPLACEMENT'};
  incoming.book.revision++;
  content=Buffer.from(JSON.stringify({...incoming,format:'fnt-sync-v1'})).toString('base64');
  const bytes=Buffer.from(content,'base64');sha=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.locator('td[data-r="2"][data-c="1"]')).toContainText('INCOMING_AFTER_REPLACEMENT');
  await page.reload();
  await expect(page.locator('#save-state')).toContainText('sign in to resume private sync');
  const reloaded=await inspect();
  expect(reloaded.state).toMatchObject({sync:config,syncPaused:false,remoteSha:sha,book:{title:remote.title}});
  await expect(page.locator('td[data-r="1"][data-c="2"]')).toContainText('SYNC_AFTER_REPLACEMENT');
  await expect(page.locator('td[data-r="2"][data-c="1"]')).toContainText('INCOMING_AFTER_REPLACEMENT');
  await page.screenshot({path:info.outputPath('restored-sync-durable-reload.png')});
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
for(const connected of [false,true])test(`retries retained edits after reconnect ${connected?'with automatic upload and download':'without private sync'} and reopens the durable result`,async({page},info)=>{
  const errors:string[]=[],unexpected:string[]=[];
  let content='',sha='e'.repeat(40),writes=0;
  const config={owner:'synthetic',repo:'private-full-backups',branch:'main',path:'fnt-data.json'};
  const remoteBook=()=>{
    const saved=JSON.parse(Buffer.from(content,'base64').toString());
    return(saved.format==='fnt-sync-v2'?decompressArchive(saved.payload):saved) as {book:import('../../src/model').Workbook;originals:unknown[];operations:string[]};
  };
  page.on('pageerror',error=>errors.push(String(error)));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin==='http://127.0.0.1:58565'&&!url.pathname.endsWith('/testing-workbook.json'))return route.continue();
    if(connected&&url.origin==='https://api.github.com'&&url.pathname==='/repos/synthetic/private-full-backups')return route.fulfill({json:{private:true,has_pages:false}});
    if(connected&&url.origin==='https://api.github.com'&&url.pathname==='/repos/synthetic/private-full-backups/contents/fnt-data.json'){
      if(route.request().method()==='GET')return route.fulfill({json:{sha,encoding:'base64',content}});
      if(route.request().method()==='PUT'){
        const body=route.request().postDataJSON();expect(body.sha).toBe(sha);
        content=body.content;const bytes=Buffer.from(content,'base64');
        sha=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');writes++;
        return route.fulfill({json:{content:{sha}}});
      }
    }
    unexpected.push(url.origin+url.pathname);return route.abort();
  });
  await page.goto('http://127.0.0.1:58565/__fixture');
  const seed=await page.evaluate(async config=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    return fixture.seedReconnect(config);
  },connected?config:undefined);
  content=Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:seed.state.book,originals:seed.originals,operations:[]})).toString('base64');
  await page.goto('http://127.0.0.1:58565/fnt/');await expect(page.locator('#save-state')).toContainText(connected?'Synced with private repository':'Saved');
  const initialWrites=writes;
  await page.evaluate(()=>{
    const transaction=IDBDatabase.prototype.transaction,open=indexedDB.open.bind(indexedDB);let interrupted=false,reopenFailed=false;
    indexedDB.open=(...args:Parameters<typeof indexedDB.open>)=>{
      if(interrupted&&!reopenFailed){reopenFailed=true;throw new DOMException('Synthetic reconnect temporarily unavailable','UnknownError');}
      return open(...args);
    };
    IDBDatabase.prototype.transaction=function(...args:Parameters<typeof transaction>){
      if(this.name==='fnt-workbook-v1'&&args[1]==='readwrite'&&!interrupted){
        interrupted=true;this.close();
        throw new DOMException('Synthetic closing connection','InvalidStateError');
      }
      return transaction.apply(this,args);
    };
  });
  await page.locator('td[data-r="1"][data-c="2"]').click();
  await page.locator('#formula').fill('RETAINED_UNTIL_RECONNECT');
  await page.locator('#formula-form').evaluate((form:HTMLFormElement)=>form.requestSubmit());
  await expect(page.locator('#save-state')).toContainText('Local storage unavailable');
  await page.screenshot({path:info.outputPath('retained-before-reconnect.png')});
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(page.locator('#save-state')).toContainText(connected?'Synced with private repository':'Saved in this browser');
  if(connected){
    expect(writes).toBeGreaterThan(initialWrites);
    expect(Object.values(remoteBook().book.sheets[0].cells).map(cell=>cell.value)).toContain('RETAINED_UNTIL_RECONNECT');
    const incoming=remoteBook(),sheet=incoming.book.sheets[0];
    sheet.cells[`${sheet.rows[2].id}:${sheet.columns[1].id}`]={value:'OTHER_DEVICE_CHANGE'};
    incoming.book.revision++;
    content=Buffer.from(JSON.stringify({...incoming,format:'fnt-sync-v1'})).toString('base64');
    const bytes=Buffer.from(content,'base64');sha=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await expect(page.locator('td[data-r="2"][data-c="1"]')).toContainText('OTHER_DEVICE_CHANGE').catch(async failure=>{
      fs.writeFileSync(info.outputPath('incoming-diagnostic.json'),JSON.stringify({
        errors,unexpected,status:await page.locator('#save-state').textContent(),alert:await page.locator('#error').textContent(),
        primary:await page.evaluate(async()=>{
          const entry='/tests/browser/github-backup-fixture-entry.ts';
          const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
          return fixture.local();
        }),
      },null,2));throw failure;
    });
  }
  expect(await page.evaluate(()=>{const event=new Event('beforeunload',{cancelable:true});window.dispatchEvent(event);return event.defaultPrevented;})).toBe(false);
  const saved=await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    return fixture.local();
  });
  expect(Object.values(saved.state!.book.sheets[0].cells).map(cell=>cell.value)).toContain('RETAINED_UNTIL_RECONNECT');
  expect(saved.originals.some(original=>original.data===btoa('SYNTHETIC_RECONNECT_BYTES'))).toBe(true);
  if(connected){expect(saved.state!.pending.filter(operation=>operation.label!=='Visit table')).toHaveLength(0);expect(saved.state!.remoteSha).toBe(sha);}
  await page.reload();await expect(page.locator('#save-state')).toContainText(connected?'Synced with private repository':'Saved');
  await expect(page.locator('td[data-r="1"][data-c="2"]')).toContainText('RETAINED_UNTIL_RECONNECT');
  if(connected)await expect(page.locator('td[data-r="2"][data-c="1"]')).toContainText('OTHER_DEVICE_CHANGE');
  await page.screenshot({path:info.outputPath('durable-after-reconnect-reload.png')});
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
function failNextCredentialRead(){
  const get=IDBObjectStore.prototype.get;let failed=false;
  IDBObjectStore.prototype.get=function(key:IDBValidKey|IDBKeyRange){
    if(!failed&&key==='device:sync-credential'){failed=true;throw new DOMException('Synthetic credential read temporarily unavailable','NotReadableError');}
    return get.call(this,key);
  };
}
for(const stage of ['startup','dialog'] as const)test(`a ${stage} credential read failure retains the trusted-device choice and restores saved sign-in`,async({page},info)=>{
  const unexpected:string[]=[];
  await page.context().routeWebSocket('**/*',socket=>socket.close());
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin==='http://127.0.0.1:58565'&&!url.pathname.endsWith('/testing-workbook.json'))return route.continue();
    unexpected.push(url.origin+url.pathname);return route.abort();
  });
  await page.goto('http://127.0.0.1:58565/__fixture');
  await page.evaluate(async()=>{
    const entry='/tests/browser/github-backup-fixture-entry.ts';
    const fixture:typeof import('./github-backup-fixture-entry')=await import(/* @vite-ignore */entry);
    await fixture.seed({owner:'synthetic',repo:'private-full-backups',branch:'main',path:'fnt-data.json'});
  });
  if(stage==='startup')await page.addInitScript(failNextCredentialRead);
  await page.goto('http://127.0.0.1:58565/fnt/');await expect(page.locator('#save-state')).toContainText('Saved');
  if(stage==='dialog')await page.evaluate(failNextCredentialRead);
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Private GitHub sync',exact:true}).click();
  const sync=page.getByRole('dialog',{name:'Optional private GitHub sync',exact:true});
  await expect(sync.locator('#sync-remember')).toBeChecked();
  if(stage==='dialog')await expect(sync.getByRole('alert')).toContainText('not a rejection from GitHub');
  else{await expect(sync.getByRole('alert')).toHaveCount(0);await expect(page.locator('#error')).toBeHidden();}
  await expect(sync.locator('#sync-token')).toHaveAttribute('placeholder','Leave blank to use this connection');
  await expect(sync.locator('#sync-token')).toHaveValue('');
  expect(await sync.locator('#sync-token').evaluate((input:HTMLInputElement)=>input.required)).toBe(false);
  await page.screenshot({path:info.outputPath('credential-read-failure-trust-retained.png')});
  await sync.locator('.close').click();
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Private GitHub sync',exact:true}).click();
  await expect(sync.locator('#sync-remember')).toBeChecked();
  await expect(sync.getByRole('alert')).toHaveCount(0);
  expect(unexpected).toEqual([]);
});
