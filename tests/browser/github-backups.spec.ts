import {readFile} from 'node:fs/promises';
import {gzipSync,strToU8} from 'fflate';
import {expect,test,type Page} from '@playwright/test';
import {backupConfig,backupServer} from '../github-backup-fixture';
import {bytes64,parseArchive} from '../../src/archive';
import type {Backup} from '../../src/storage';

test.skip(!process.env.FNT_BACKUP_URL,'Requires the isolated synthetic full-backup app server.');
const root=process.env.FNT_BACKUP_URL??'http://127.0.0.1:5186';
const fixtureModule=process.env.FNT_BACKUP_FIXTURE_MODULE??'/tests/browser/github-backup-fixture-entry.ts';
async function local(page:Page){
  return page.evaluate(async path=>{const fixture=await import(new URL(path,location.href).href);return fixture.local();},fixtureModule);
}
async function setup(page:Page,name='Pixel - Chrome',missingPhotos=false,lostUpload?:'accepted'|'unaccepted'){
  const remote=backupServer(),unexpected:string[]=[],errors:string[]=[],downloads:string[]=[];
  let dropped=false;
  page.on('pageerror',error=>errors.push(String(error)));page.on('download',download=>downloads.push(download.suggestedFilename()));
  await page.clock.setFixedTime(new Date('2026-11-28T21:13:40Z'));
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin==='https://api.github.com'){
      const drop=!dropped&&!!lostUpload&&request.method()==='PUT'&&url.pathname.includes('/contents/');
      if(drop){dropped=true;if(lostUpload==='unaccepted')return route.abort('failed');}
      const response=await remote.fetcher(request.url(),{method:request.method(),headers:request.headers(),body:request.postData(),redirect:'error'});
      if(drop)return route.abort('failed');
      return route.fulfill({status:response.status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:await response.text()});
    }
    if(url.origin!==new URL(root).origin||url.pathname.startsWith('/testing-workbook')){unexpected.push(request.method()+' '+url.href);return route.abort();}
    if(url.pathname==='/__backup-fixture')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invented backup fixture</title>'});
    return route.continue();
  });
  await page.goto(root+'/__backup-fixture');
  await page.evaluate(async({path,config,name,missingPhotos})=>{const fixture=await import(new URL(path,location.href).href);await fixture.seed(config,name,missingPhotos);},{path:fixtureModule,config:backupConfig,name,missingPhotos});
  await page.goto(root+'/');await expect(page.locator('td[data-r][data-c]').first()).toBeVisible();
  await expect(page.locator('#save-state')).toContainText('Saved');
  expect(remote.requests).toEqual([]);
  return{remote,unexpected,errors,downloads};
}
test('snapshot escape hatch uses the real worker and confirms a lost acknowledgement without repeating its write',async({page})=>{
  const {remote,errors,unexpected}=await setup(page,'Phone',false,'accepted'),before=await local(page),workers:string[]=[];
  page.on('worker',worker=>workers.push(worker.url()));
  const dialog=await action(page,'Upload local data to GitHub');
  await dialog.getByRole('button',{name:'Upload local data to GitHub',exact:true}).click();
  await expect(dialog.getByRole('status')).toContainText('Uploaded and verified');
  expect(workers.some(url=>url.includes('sync-codec-worker'))).toBe(true);
  expect(remote.writes.filter(kind=>kind==='contents')).toHaveLength(1);
  expect(remote.files().get(backupConfig.path)).toBe(remote.live);
  const snapshot=[...remote.files()].find(([path])=>path.includes('/fnt-snapshots/'))!;
  const book=await page.evaluate(async({path,text})=>(await import(new URL(path,location.href).href)).comparisonSnapshot(text),
    {path:fixtureModule,text:remote.blobs.get(snapshot[1])!.toString()});
  expect(book).toEqual(before.state!.book);
  const after=await local(page);expect(after.state).toEqual(before.state);
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('snapshot escape hatch leaves failed data untouched and unlocks an explicit retry',async({page})=>{
  const {remote,errors,unexpected}=await setup(page,'Phone',false,'unaccepted'),before=await local(page);
  const dialog=await action(page,'Upload local data to GitHub'),submit=dialog.getByRole('button',{name:'Upload local data to GitHub',exact:true});
  await submit.click();await expect(dialog.getByRole('alert')).toBeVisible();await expect(submit).toBeEnabled();
  expect(remote.writes.filter(kind=>kind==='contents')).toHaveLength(0);expect((await local(page)).state).toEqual(before.state);
  await submit.click();await expect(dialog.getByRole('status')).toContainText('Uploaded and verified');
  expect(remote.writes.filter(kind=>kind==='contents')).toHaveLength(1);
  expect(remote.files().get(backupConfig.path)).toBe(remote.live);
  expect((await local(page)).state).toEqual(before.state);
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('replacement escape hatch preserves the displaced source and verifies a lost acknowledgement without another write',async({page})=>{
  const {remote,errors,unexpected}=await setup(page,'Phone',false,'accepted'),before=await local(page);
  const displaced=remote.seedWorkbook(Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:{...before.state!.book,title:'DISPLACED_SYNTHETIC_BOOK'},operations:[]})));
  const dialog=await action(page,'Replace GitHub with this copy');
  await dialog.getByRole('button',{name:'Replace',exact:true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('#save-state')).toContainText('GitHub replaced and read-back verified');
  expect(remote.writes.filter(kind=>kind==='contents')).toHaveLength(1);
  const saved=remote.files().get(backupConfig.path)!;
  const decoded=await page.evaluate(async({path,value})=>(await import(new URL(path,location.href).href)).syncCodec({kind:'unpack',value}),
    {path:fixtureModule,value:remote.blobs.get(saved)!.toString('base64')}) as {book:unknown};
  expect(decoded.book).toEqual(before.state!.book);
  const manifests=[...remote.files()].filter(([path])=>path.endsWith('.manifest.json'));
  expect(manifests).toHaveLength(1);
  const manifest=JSON.parse(remote.blobs.get(manifests[0][1])!.toString());
  expect(manifest.sha).toBe(displaced);
  const after=await local(page);expect(after.state).toEqual(before.state);expect(after.originals).toEqual(before.originals);
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('Recovery places the unchanged full-backup action immediately above Upload data',async({page})=>{
  const {remote,errors,unexpected}=await setup(page);
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  const recovery=page.getByRole('dialog',{name:'Recovery',exact:true});
  const full=recovery.getByRole('button',{name:'Upload current full backup to GitHub',exact:true}),data=recovery.locator('#upload-local');
  await expect(full).toBeEnabled();await expect(data).toBeEnabled();
  expect(await full.evaluate(button=>button.nextElementSibling?.id)).toBe('upload-local');
  await full.focus();await page.keyboard.press('Tab');await expect(data).toBeFocused();
  await full.click();
  const backup=page.getByRole('dialog',{name:'Upload current full backup to GitHub',exact:true});
  await expect(backup.getByRole('checkbox',{name:'Upload without images',exact:true})).toBeChecked();
  await expect(backup.getByRole('button',{name:'Create and upload full backup',exact:true})).toBeVisible();
  await backup.getByRole('button',{name:'Close dialog',exact:true}).click();
  await action(page,'Upload local data to GitHub');
  await expect(page.getByRole('dialog',{name:'Upload local data to GitHub',exact:true})).toBeVisible();
  expect(remote.requests).toEqual([]);expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('missing local photos warn without replacing the paused review and Pause remains durable',async({page})=>{
  const {remote,errors,unexpected}=await setup(page,'Photo warning fixture',true),before=await local(page);
  const warning=page.getByRole('link',{name:'1 missing photo — review sync warning',exact:true});
  await expect(warning).toBeVisible();await warning.click();
  const dialog=page.getByRole('dialog',{name:'Missing photos for sync',exact:true}),checkbox=dialog.getByRole('checkbox',{name:'Sync without these photos',exact:true}),sync=dialog.getByRole('button',{name:'Sync',exact:true});
  await expect(dialog.getByRole('table',{name:'Missing photos',exact:true})).toBeVisible();
  await expect(dialog).toContainText('Missing invented.png');
  await expect(checkbox).toBeChecked();await expect(sync).toBeEnabled();
  await checkbox.uncheck();await expect(sync).toBeDisabled();
  await dialog.getByRole('button',{name:'Pause',exact:true}).click();
  await expect(dialog).toHaveCount(0);
  const paused=await local(page);
  expect(paused.state!.syncPaused).toBe(true);expect(paused.state!.book).toEqual(before.state!.book);
  expect(paused.state!.pending).toEqual(before.state!.pending);expect(paused.originals).toEqual(before.originals);
  await page.reload();await warning.click();await expect(checkbox).toBeChecked();
  expect(remote.requests).toEqual([]);expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
for(const source of ['current','file'] as const)test(`missing-image ${source} backup warning honors the default and unchecked choice`,async({page},info)=>{
  const {remote,errors,unexpected}=await setup(page,'Pixel - Chrome',true),before=await local(page);
  const dialog=await action(page,source==='current'?'Upload current full backup to GitHub':'Upload backup file to GitHub');
  const checkbox=dialog.getByRole('checkbox',{name:'Upload without images',exact:true});
  await expect(checkbox).toBeChecked();
  await expect(dialog.locator('[data-backup-image-warning]')).toContainText('Available images are still included');
  if(source==='current'){
    const other=dialog.getByRole('checkbox',{name:'Also download to this device',exact:true});
    const presentation=(input:HTMLInputElement)=>{
      const style=getComputedStyle(input),label=getComputedStyle(input.closest('label')!);
      return{width:style.width,height:style.height,margin:style.margin,appearance:style.appearance,display:label.display,gap:label.gap,font:label.font};
    };
    expect(await checkbox.evaluate(presentation)).toEqual(await other.evaluate(presentation));
  }
  const sourceBytes=source==='file'?await page.evaluate(async path=>(await import(new URL(path,location.href).href)).existingMissingFile(),fixtureModule):undefined;
  if(sourceBytes)await dialog.getByLabel('Existing Fnt backup file',{exact:true}).setInputFiles({name:'missing-invented.fnt.json',mimeType:'application/json',buffer:Buffer.from(sourceBytes)});
  const initialImage=info.outputPath(`missing-images-${source}-default.png`);
  await dialog.screenshot({path:initialImage});await info.attach(`missing-images-${source}-default`,{path:initialImage,contentType:'image/png'});
  await checkbox.uncheck();
  const submit=dialog.getByRole('button',{name:source==='current'?'Create and upload full backup':'Upload selected backup file',exact:true});
  await submit.click();await expect(dialog.getByRole('alert')).toContainText('Upload without images');
  expect(remote.requests).toEqual([]);expect((await local(page)).state).toEqual(before.state);
  await checkbox.check();await submit.click();
  await expect(dialog.getByRole('status')).toContainText('Uploaded and verified');
  await expect(dialog.getByRole('status')).toContainText('1 photo original is missing');
  await expect(dialog.getByRole('alert')).toBeHidden();
  const manifestPath=[...remote.files().keys()].find(path=>path.endsWith('.manifest.json'))!;
  const manifest=JSON.parse(remote.blobs.get(remote.files().get(manifestPath)!)!.toString());
  const bytes=Buffer.concat(manifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!));
  const backup=parseArchive(bytes.toString()) as Backup;
  expect(backup.photos).toHaveLength(1);expect(backup.missingPhotos).toHaveLength(1);
  expect(backup.state.book.foodCapture!.photos).toHaveLength(2);expect(backup.state.pending).toEqual(before.state!.pending);
  expect(backup.originals).toHaveLength(1);expect(backup.originals[0].data).toBe(source==='current'?'':before.originals[0].data);
  expect(backup.originals[0].omitted).toBe(source==='current'?true:undefined);expect(remote.files().get(backupConfig.path)).toBe(remote.live);
  if(sourceBytes)expect(bytes).toEqual(Buffer.from(sourceBytes));
  expect((await local(page)).state).toEqual(before.state);
  const uploadedImage=info.outputPath(`missing-images-${source}-uploaded.png`);
  await dialog.screenshot({path:uploadedImage});await info.attach(`missing-images-${source}-uploaded`,{path:uploadedImage,contentType:'image/png'});
  await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  const restore=await action(page,'Restore a full backup from GitHub');
  await restore.getByRole('button',{name:'List GitHub full backups',exact:true}).click();
  await restore.getByRole('button',{name:manifest.filename,exact:true}).click();
  await expect(restore.locator('[data-backup-preview]')).toContainText('1 photo original is missing');
  expect((await local(page)).state).toEqual(before.state);
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
async function action(page:Page,label:string){
  await expect(page.locator('dialog:not([open])')).toHaveCount(0);
  let recovery=page.getByRole('dialog',{name:'Recovery',exact:true});
  if(!await recovery.isVisible())await page.getByRole('button',{name:'Recovery',exact:true}).click();
  recovery=page.getByRole('dialog',{name:'Recovery',exact:true});
  await recovery.getByRole('button',{name:label,exact:true}).click();
  return page.getByRole('dialog',{name:label,exact:true});
}
for(const download of [false,true])test(`current backup upload, optional device download ${download}`,async({page},info)=>{
  const {remote,downloads,errors,unexpected}=await setup(page),before=await local(page);
  const dialog=await action(page,'Upload current full backup to GitHub');
  await expect(dialog.getByLabel('Device name',{exact:true})).toHaveValue('Pixel - Chrome');
  const check=dialog.getByRole('checkbox',{name:'Also download to this device',exact:true});await expect(check).not.toBeChecked();
  const checkboxLayout=await check.evaluate(input=>{
    const label=input.closest('label')!,text=[...label.childNodes].find(node=>node.nodeType===Node.TEXT_NODE&&node.textContent?.includes('Also download'))!;
    const range=document.createRange();range.selectNodeContents(text);
    const box=input.getBoundingClientRect(),caption=range.getBoundingClientRect();
    return{checkboxRight:box.right,textLeft:caption.left,verticalOverlap:Math.min(box.bottom,caption.bottom)-Math.max(box.top,caption.top)};
  });
  expect(checkboxLayout.textLeft).toBeGreaterThanOrEqual(checkboxLayout.checkboxRight);
  expect(checkboxLayout.verticalOverlap).toBeGreaterThan(0);
  await info.attach('backup-checkbox-layout',{body:JSON.stringify(checkboxLayout),contentType:'application/json'});
  if(download)await check.check();
  const getting=download?page.waitForEvent('download'):undefined;
  await dialog.getByRole('button',{name:'Create and upload full backup',exact:true}).click();
  await expect(dialog.getByRole('status')).toContainText('Uploaded and verified pixel-chrome_26-11-28_14-13-40.fnt.json');
  await expect(dialog.getByRole('alert')).toBeHidden();
  const path=[...remote.files().keys()].find(path=>path.endsWith('.manifest.json'))!,manifest=JSON.parse(remote.blobs.get(remote.files().get(path)!)!.toString());
  expect(manifest.filename).toBe('pixel-chrome_26-11-28_14-13-40.fnt.json');expect(manifest.originals).toBe(0);expect(manifest.photos).toBe(1);
  const uploaded=Buffer.concat(manifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!)),archive=parseArchive(uploaded.toString()) as Backup;
  expect(archive.originals).toEqual(before.originals.map(({id,name}:Backup['originals'][number])=>({id,name,data:'',omitted:true})));
  expect(remote.files().get(backupConfig.path)).toBe(remote.live);
  const after=await local(page);expect(after.state.book).toEqual(before.state.book);expect(after.state.pending).toEqual(before.state.pending);expect(after.originals).toEqual(before.originals);
  const uploadedImage=info.outputPath(`without-excel-current-${download?'download':'only'}.png`);
  await dialog.screenshot({path:uploadedImage});await info.attach('Current backup without original Excel files',{path:uploadedImage,contentType:'image/png'});
  if(download){
    await expect.poll(()=>downloads).toEqual([manifest.filename]);
    const copy=await getting!,bytes=await readFile((await copy.path())!);
    expect(bytes).toEqual(Buffer.concat(manifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!)));
    expect(await dialog.getByRole('status').textContent()).toContain('same backup');
  }else expect(downloads).toEqual([]);
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
  const bounds=await dialog.evaluate(element=>({left:element.getBoundingClientRect().left,right:element.getBoundingClientRect().right,width:innerWidth,overflow:element.scrollWidth-element.clientWidth}));
  expect(bounds.left).toBeGreaterThanOrEqual(9);expect(bounds.right).toBeLessThanOrEqual(bounds.width-9);expect(bounds.overflow).toBeLessThanOrEqual(1);
  await info.attach('backup-dialog-bounds',{body:JSON.stringify(bounds),contentType:'application/json'});
});
test('standalone device backups omit Excel originals without removing local files or parsed data',async({page},info)=>{
  const {remote,errors,unexpected}=await setup(page),before=await local(page);
  await action(page,'Download independent full backup');
  const dialog=page.getByRole('dialog',{name:'Download full backup',exact:true});
  await expect(dialog.getByText('New full backups include workbook data, settings, pending edits and available photos, but not original Excel files.',{exact:true})).toBeVisible();
  await expect(dialog.locator('#backup-device')).toHaveValue('Pixel - Chrome');
  const image=info.outputPath('without-excel-device.png');await dialog.screenshot({path:image});await info.attach('Device backup without Excel originals',{path:image,contentType:'image/png'});
  const getting=page.waitForEvent('download');await dialog.getByRole('button',{name:'Download full backup',exact:true}).click();
  const archive=parseArchive((await readFile((await(await getting).path())!)).toString()) as Backup;
  expect(archive.state.book).toEqual(before.state.book);expect(archive.state.pending).toEqual(before.state.pending);
  expect(archive.photos).toHaveLength(1);expect(archive.originals).toEqual(before.originals.map(({id,name}:Backup['originals'][number])=>({id,name,data:'',omitted:true})));
  expect((await local(page)).originals).toEqual(before.originals);expect(remote.requests).toEqual([]);expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('existing file upload preserves its bytes and source provenance without capturing or restoring current app data',async({page})=>{
  const {remote,errors,unexpected,downloads}=await setup(page),before=await local(page);
  const source=await page.evaluate(async path=>(await import(new URL(path,location.href).href)).existingFile(),fixtureModule);
  const dialog=await action(page,'Upload backup file to GitHub');
  await dialog.getByLabel('Existing Fnt backup file',{exact:true}).setInputFiles({name:'old-device-native.fnt.json',mimeType:'application/json',buffer:Buffer.from(source)});
  await dialog.getByRole('button',{name:'Upload selected backup file',exact:true}).click();
  await expect(dialog.getByRole('status')).toContainText('Uploaded and verified');
  const path=[...remote.files().keys()].find(path=>path.endsWith('.manifest.json'))!,manifest=JSON.parse(remote.blobs.get(remote.files().get(path)!)!.toString());
  expect(manifest.workbook.title).toBe('EXISTING_FILE_SENTINEL');expect(manifest.source).toEqual({kind:'file',name:'old-device-native.fnt.json'});
  expect(Buffer.concat(manifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!))).toEqual(Buffer.from(source));
  expect((await local(page)).state).toEqual(before.state);expect(downloads).toEqual([]);expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('repository picker validates first, restores only after explicit confirmation and retains full pre-restore recovery',async({page})=>{
  const {remote,downloads,errors,unexpected}=await setup(page);
  const source=await page.evaluate(async path=>(await import(new URL(path,location.href).href)).existingFile(),fixtureModule);
  let dialog=await action(page,'Upload backup file to GitHub');
  await dialog.getByLabel('Existing Fnt backup file',{exact:true}).setInputFiles({name:'foreign.fnt.json',mimeType:'application/json',buffer:Buffer.from(source)});
  await dialog.getByRole('button',{name:'Upload selected backup file',exact:true}).click();await expect(dialog.getByRole('status')).toContainText('Uploaded and verified');
  await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  const before=await local(page);dialog=await action(page,'Restore a full backup from GitHub');
  await dialog.getByRole('button',{name:'List GitHub full backups',exact:true}).click();
  const choice=dialog.getByRole('button',{name:'pixel-chrome_26-11-28_14-13-40.fnt.json',exact:true});await expect(choice).toBeVisible();
  expect((await local(page)).state).toEqual(before.state);await choice.click();
  await expect(dialog.getByRole('status')).toContainText('Backup validated');
  expect((await local(page)).state.book.title).toBe('CURRENT_APP_SENTINEL');
  await expect(dialog.locator('[data-backup-preview]')).toContainText('EXISTING_FILE_SENTINEL');
  await expect(dialog.locator('[data-backup-preview]')).not.toContainText('.manifest.json');
  await dialog.getByRole('button',{name:'Restore selected backup on this device',exact:true}).click();
  await expect(dialog.getByRole('status')).toContainText('Restored pixel-chrome_26-11-28_14-13-40.fnt.json locally');
  const after=await local(page);expect(after.state.book.title).toBe('EXISTING_FILE_SENTINEL');expect(after.state.sync).toBeUndefined();
  expect(after.history).toContainEqual({label:'Before backup restore',backup:true});expect(after.device).toBe('Pixel - Chrome');
  expect(remote.files().get(backupConfig.path)).toBe(remote.live);expect(downloads).toEqual([]);
  await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  await action(page,'Recovery checkpoints');await page.getByRole('button',{name:/^Before backup restore/}).locator('..').getByRole('button',{name:'Download full recovery archive',exact:true}).click();
  dialog=page.getByRole('dialog',{name:'Download independent full backup',exact:true});
  await expect(dialog.getByLabel('Device name',{exact:true})).toHaveValue('Pixel - Chrome');
  const getting=page.waitForEvent('download');await dialog.getByRole('button',{name:'Create device backup',exact:true}).click();
  const copy=await getting;expect(copy.suggestedFilename()).toBe('pixel-chrome_26-11-28_14-13-40.fnt.json');
  const recovered=parseArchive((await readFile((await copy.path())!)).toString()) as Backup;
  expect(recovered.state.book.title).toBe('CURRENT_APP_SENTINEL');expect(recovered.originals).toHaveLength(1);expect(recovered.photos).toHaveLength(1);
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('device edits persist without any upload, cross-fill all backup dialogs, survive reload and name standalone downloads',async({page})=>{
  const {remote,downloads,errors,unexpected}=await setup(page,'');
  let dialog=await action(page,'Upload comparison copy to GitHub');
  await dialog.getByLabel('Device name',{exact:true}).fill('Pixel - Chrome');await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  dialog=await action(page,'Upload current full backup to GitHub');await expect(dialog.getByLabel('Device name',{exact:true})).toHaveValue('Pixel - Chrome');
  await dialog.getByLabel('Device name',{exact:true}).fill('Desktop - Edge');await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  dialog=await action(page,'Upload backup file to GitHub');await expect(dialog.getByLabel('Device name',{exact:true})).toHaveValue('Desktop - Edge');
  await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  dialog=await action(page,'Upload comparison copy to GitHub');await expect(dialog.getByLabel('Device name',{exact:true})).toHaveValue('Desktop - Edge');
  await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  dialog=await action(page,'Download independent full backup');await expect(dialog.getByLabel('Device name',{exact:true})).toHaveValue('Desktop - Edge');
  const downloaded=page.waitForEvent('download');await dialog.getByRole('button',{name:'Create device backup',exact:true}).click();
  await expect(dialog.getByRole('status')).toContainText('Sent desktop-edge_26-11-28_14-13-40.fnt.json');
  const copy=await downloaded;expect(copy.suggestedFilename()).toBe('desktop-edge_26-11-28_14-13-40.fnt.json');
  const bytes=await readFile((await copy.path())!);expect(bytes.toString()).toContain('fnt-backup');
  expect(downloads).toEqual([copy.suggestedFilename()]);expect(remote.requests).toEqual([]);expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('remembered name survives the actual compiled Save and update listener/button',async({page})=>{
  test.skip(!process.env.FNT_BACKUP_COMPILED,'Requires the compiled production app, not the development branch.');
  const {remote,errors,unexpected}=await setup(page,'');
  const dialog=await action(page,'Upload comparison copy to GitHub');
  await dialog.getByLabel('Device name',{exact:true}).fill('Pixel - Chrome');await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  await page.getByRole('dialog',{name:'Recovery',exact:true}).getByRole('button',{name:'Close dialog',exact:true}).click();
  await page.evaluate(()=>navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{type:'fnt-update-ready',files:['./assets/invented-new-shell.js']}})));
  await Promise.all([page.waitForEvent('framenavigated',{predicate:frame=>frame===page.mainFrame()}),page.getByRole('button',{name:'Save and update',exact:true}).click()]);
  await expect(page.locator('td[data-r][data-c]').first()).toBeVisible();
  const reopened=await action(page,'Upload current full backup to GitHub');
  await expect(reopened.getByLabel('Device name',{exact:true})).toHaveValue('Pixel - Chrome');
  expect(remote.requests).toEqual([]);expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('disconnecting private sync forgets the connection but not the device name',async({page})=>{
  const {remote,errors,unexpected}=await setup(page);
  await action(page,'Private GitHub sync');
  await page.getByRole('dialog',{name:'Optional private GitHub sync',exact:true}).getByRole('button',{name:'Disconnect',exact:true}).click();
  expect((await local(page)).state.sync).toBeUndefined();expect((await local(page)).device).toBe('Pixel - Chrome');
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  const dialog=await action(page,'Upload backup file to GitHub');await expect(dialog.getByLabel('Device name',{exact:true})).toHaveValue('Pixel - Chrome');
  expect(remote.requests).toEqual([]);expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
test('failed uploads and invalid existing files never report success, download, restore or clear pending data',async({page})=>{
  const {remote,downloads,errors,unexpected}=await setup(page),before=await local(page);remote.settings.reject=503;
  let dialog=await action(page,'Upload current full backup to GitHub');
  await dialog.getByRole('checkbox',{name:'Also download to this device',exact:true}).check();
  await dialog.getByRole('button',{name:'Create and upload full backup',exact:true}).click();
  await expect(dialog.getByRole('alert')).toContainText('503');await expect(dialog.getByRole('status')).not.toContainText('Uploaded and verified');
  expect((await local(page)).state).toEqual(before.state);expect(downloads).toEqual([]);
  await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();const requests=remote.requests.length;
  dialog=await action(page,'Upload backup file to GitHub');
  await dialog.getByLabel('Existing Fnt backup file',{exact:true}).setInputFiles({name:'not-backup.json',mimeType:'application/json',buffer:Buffer.from('{"format":"fnt-sync-v1"}')});
  await dialog.getByRole('button',{name:'Upload selected backup file',exact:true}).click();
  await expect(dialog.getByRole('alert')).toContainText('Invalid workbook backup');
  expect(remote.requests).toHaveLength(requests);expect((await local(page)).state).toEqual(before.state);expect(downloads).toEqual([]);
  const nested=JSON.stringify({format:'fnt-compressed-v1',payload:bytes64(gzipSync(strToU8(JSON.stringify({format:'fnt-compressed-v1',payload:'nested'}))))});
  await dialog.getByLabel('Existing Fnt backup file',{exact:true}).setInputFiles({name:'nested-old-backup.json',mimeType:'application/json',buffer:Buffer.from(nested)});
  await dialog.getByRole('button',{name:'Upload selected backup file',exact:true}).click();
  await expect(dialog.getByRole('alert')).toContainText('Nested compressed backups are not supported');
  expect(remote.requests).toHaveLength(requests);expect((await local(page)).state).toEqual(before.state);expect(downloads).toEqual([]);
  expect(errors).toEqual([]);expect(unexpected).toEqual([]);
});
