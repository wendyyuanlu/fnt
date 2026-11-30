import {chromium} from '@playwright/test';
import {access,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

const [port,output,version='v1',mode]=process.argv.slice(2),assetRowsOnly=mode==='asset-rows',nativeOnly=mode==='native'||assetRowsOnly,readOnlyCapture=mode==='read-only',packagesOnly=mode==='packages'||readOnlyCapture,importsOnly=mode==='imports',partialOnly=mode==='partial';
if(!/^\d+$/.test(port??'')||!output||!/^v[1-9]\d*$/.test(version))throw Error('Provide owned loopback port, evidence directory and a new vN version.');
const origin=`http://127.0.0.1:${port}`,reportPath=resolve(output,`workspace-${version}-capture-report.json`);
try{await access(reportPath);throw Error('Capture report already exists. Use a new version.');}catch(error){if(error.code!=='ENOENT')throw error;}
await mkdir(output,{recursive:true});
const revision=await (await fetch(`${origin}/review-revision.json?document=recovery-log`)).json();
const sourceRevision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const browser=await chromium.launch(),captures=[];
let failure;
try{
  for(const width of [1440,1050,390,320]){
    const context=await browser.newContext({viewport:{width,height:770},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600});
    await context.addInitScript(()=>Object.defineProperty(window,'showSaveFilePicker',{configurable:true,value:undefined}));
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage(),product=page.frameLocator('iframe').first(),modal=()=>product.locator('dialog[open][data-recovery-active]');
    const capture=async(panel)=>{
      if(assetRowsOnly&&!['asset-conflict','asset-selected'].includes(panel))return;
      if(partialOnly&&panel!=='import-partial')return;
      if(importsOnly&&!panel.startsWith('import-')&&panel!=='sample-confirm')return;
      if(packagesOnly&&!['asset-conflict','asset-selected','review-history','review-readonly'].includes(panel))return;
      if(readOnlyCapture&&panel!=='review-readonly')return;
      const file=`workspace-${version}-${panel}-${width}.png`,path=resolve(output,file);
      try{await access(path);throw Error(`Capture exists: ${file}`);}catch(error){if(error.code!=='ENOENT')throw error;}
      const comparisonSurface=panel.startsWith('compare')||panel.startsWith('native-')||panel.startsWith('asset-')||panel==='review-readonly';
      const surface=comparisonSurface?product.locator('.recovery-compare-shell'):modal();
      const measured=await surface.evaluate(dialog=>({
        overflow:dialog.scrollWidth-dialog.clientWidth,
        title:dialog.querySelector('h1')?.textContent,
        visibleActions:[...dialog.querySelectorAll('button')].filter(node=>node.checkVisibility()).map(node=>({name:node.getAttribute('aria-label')||node.textContent.trim(),height:node.getBoundingClientRect().height})),
        dpr:devicePixelRatio,visualViewportScale:visualViewport?.scale,
      }));
      if(comparisonSurface){
        const native=product.locator('.comparison-frame');
        measured.nativeHostOverflow=measured.overflow;
        measured.overflow=await product.locator('html').evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        measured.title=await native.locator('header.top h1').textContent();
        measured.comparisonIframeCount=await product.locator('iframe[title="Compare versions"]').count();
        measured.controlBounds=await native.locator('button,.file-action,select,input:not([type=file])').evaluateAll(nodes=>nodes.filter(node=>node.checkVisibility()&&!node.closest('.grid-scroll,.change-list,#navigation')).map(node=>{const bounds=node.getBoundingClientRect();return{id:node.id,left:bounds.left,right:bounds.right,withinViewport:bounds.left>=0&&bounds.right<=innerWidth};}));
        if(measured.controlBounds.some(control=>!control.withinViewport))throw Error('A native comparison control extends outside the actual product viewport.');
        if(assetRowsOnly){
          measured.assetOptionRows=await native.locator('[data-asset]').evaluateAll(inputs=>inputs.map(input=>{const label=input.closest('label'),bounds=label.getBoundingClientRect();return{top:bounds.top,bottom:bounds.bottom,left:bounds.left,right:bounds.right,overflow:label.scrollWidth-label.clientWidth};}));
          if(measured.assetOptionRows.length!==2||measured.assetOptionRows[1].top<measured.assetOptionRows[0].bottom||measured.assetOptionRows.some(row=>row.left<0||row.right>width||row.overflow!==0))throw Error('The two added file-source choices must remain separate, contained option rows.');
        }
        measured.sourceControls=await native.locator('.source-actions button,.source-actions .file-action').evaluateAll(nodes=>nodes.map(node=>({id:node.id||node.querySelector('input')?.id,width:node.getBoundingClientRect().width,height:node.getBoundingClientRect().height,glyphWidth:node.querySelector('.toolbar-icon')?.getBoundingClientRect().width,glyphHeight:node.querySelector('.toolbar-icon')?.getBoundingClientRect().height})));
      }
      await page.locator('iframe').first().screenshot({path});
      const bytes=await readFile(path);
      captures.push({file,panel,stage:'clean-product-workspace',sourceRevision,servedRevision:revision.revision,capturedAt:new Date().toISOString(),viewport:{width,height:770},width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),fixture:partialOnly?'Isolated synthetic Ingredients import applied (+3 records), then its final status write failed; previous archive retained; no live writes.':'Fresh isolated six-tab / 22-food-record synthetic profile; normal connected/paused scenario; no live writes',presentation:'Actual Fnt clean iframe, viewport-sized within its trusted existing previewer. External review chrome omitted from product-only screenshot.',...measured});
    };
    await page.goto(`${origin}/recovery-review.html`);
    await page.evaluate(({width,height})=>{
      document.documentElement.dataset.recoveryPresentation='true';
      const frame=document.querySelector('iframe');
      document.body.replaceChildren(frame);
      frame.style.cssText=`position:fixed;inset:0;width:${width}px;height:${height}px;max-width:none;max-height:none;border:0;transform:none;z-index:1000`;
    },{width,height:770});
    await modal().locator('[data-do=create-github]').waitFor();await capture('backup');
    if(nativeOnly){
      await modal().locator('[data-backup-details] > summary').click();
      await modal().locator('[data-device]').fill('travel-edge');await capture('backup-details');
      await modal().locator('[data-map-file]').dispatchEvent('cancel',{bubbles:true});
      await capture('attach-cancel');
      await modal().locator('[data-backup-details] > summary').click();
      const download=page.waitForEvent('download');await modal().locator('[data-do=download]').click();await download;
      await modal().locator('.recovery-operation-feedback').filter({hasText:'Disk persistence is not confirmed'}).waitFor();await capture('save-inline');
      await modal().locator('[data-map=sync]').click();
      await modal().locator('details:has([data-do=connection]) > summary').click();await modal().locator('[data-do=connection]').click();
      await modal().locator('[data-do=recheck]').click();
      await modal().locator('.recovery-operation-feedback').waitFor();await capture('recheck-inline');
      await modal().locator('[data-do=back]').click();await modal().locator('[data-map=compare]').click();
      const native=product.locator('.comparison-frame');
      await native.locator('#totals').filter({hasText:'2 differences'}).waitFor();await capture('compare');
      await native.locator('.bulk-disclosure > summary').click();await native.locator('#bulk-buttons button[data-pick=right]').click();
      await native.locator('#review-choices').click();await native.locator('#choice-review').waitFor();await capture('native-choice-review');
      await native.locator('#review-submit').click();await native.locator('#submit-confirmation').waitFor();await capture('native-confirmation');
      await native.locator('#submit-back').click();
      const left=await product.locator('html').evaluate(()=>JSON.parse(localStorage.getItem('fnt-recovery-prototype-ui-v1')).backups[0]),right=structuredClone(left);
      left.missingPhotos=['genuinely-missing.png'];right.missingPhotos=[...left.missingPhotos];left.requiredPhotos=7;right.requiredPhotos=7;
      const sheet=right.book.sheets[0];sheet.cells[`${sheet.rows[1].id}:${sheet.columns[2].id}`].value=167;
      right.assets[0].data='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aE1kAAAAASUVORK5CYII=';
      right.assets.push({...right.assets.find(asset=>asset.kind==='excel'),name:'retained-right.xlsx'});
      for(const [side,copy]of [['left',left],['right',right]])await native.locator(`#${side}-file`).setInputFiles({name:`chosen-${side}.fnt.json`,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copy))});
      await native.locator('#totals').filter({hasText:'1 difference'}).waitFor();
      await native.locator('#bulk-buttons button[data-pick=right]').click();await native.locator('#submit-decision').click();
      await native.locator('[data-asset][value=left]').waitFor();await capture('asset-conflict');
      await native.locator('[data-asset][value=left]').check();await capture('asset-selected');
      await context.close();continue;
    }
    if(partialOnly){
      await modal().getByText('Excel, settings and advanced actions',{exact:true}).click();await modal().locator('[data-do=import]').click();
      await modal().locator('[data-do=ingredients]').click();await modal().locator('[data-do=choose]').click();await modal().locator('[data-do=apply]').click();
      await product.locator('html').evaluate(()=>{
        const set=Storage.prototype.setItem;let fail=true;
        Storage.prototype.setItem=function(key,value){if(fail&&key==='fnt-recovery-prototype-ui-v1'&&JSON.parse(value).importedFixtures?.includes('Ingredients:false')){fail=false;throw new DOMException('Synthetic final status failure','QuotaExceededError');}set.call(this,key,value);};
      });
      await modal().locator('[data-do=apply]').click();await modal().locator('.recovery-operation-feedback').filter({hasText:'Action not completed'}).waitFor();await capture('import-partial');
      await context.close();continue;
    }
    if(importsOnly){
      for(const target of ['ingredients','meals','master','replace']){
        await modal().getByText('Excel, settings and advanced actions',{exact:true}).click();await modal().locator('[data-do=import]').click();
        if(target==='replace')await modal().getByText('Advanced import',{exact:true}).click();
        await modal().locator(`[data-do=${target}]`).click();await modal().locator('[data-do=choose]').click();
        await capture(`import-${target}`);
        if(target==='master'){await modal().locator('[data-do=resolve]').click();await capture('import-master-resolved');}
        await modal().locator('[data-do=back]').click();await modal().locator('[data-do=back]').click();await modal().locator('[data-do=back]').click();
      }
      await modal().locator('details[data-review-only] > summary').evaluate(summary=>summary.click());await modal().locator('[data-do=sample]').evaluate(button=>button.click());await capture('sample-confirm');
      await context.close();continue;
    }
    await modal().locator('[data-backup-details] > summary').click();await capture('backup-details');
    await modal().locator('[data-backup-details] > summary').click();
    await modal().locator('[data-map=upload]').click();
    const fixture=await product.locator('html').evaluate(()=>JSON.parse(localStorage.getItem('fnt-recovery-prototype-ui-v1')).backups[0]);
    await modal().locator('[data-file]').setInputFiles({name:'source-archive.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
    await modal().locator('[data-file-status]').filter({hasText:'validated'}).waitFor();await capture('upload');
    await modal().locator('[data-do=back]').click();
    await modal().locator('[data-map=backups]').click();await product.getByRole('button',{name:'Manage',exact:true}).click();await capture('recover');
    await modal().locator('[data-map=commits]').click();
    await product.locator('[data-commit="demo-9e72c31"]').click();
    await modal().locator('[data-do=review]').click();await capture('confirmation');
    await modal().locator('[data-do=back]').click();
    await modal().locator('[data-do=browse]').click();
    await product.frameLocator('iframe[title="Browse saved copy"]').locator('td[data-r="1"][data-c="2"]').filter({hasText:'148'}).waitFor();
    await capture('browse');
    await modal().locator('[data-do=back]').click();
    await modal().locator('[data-map-file]').setInputFiles({name:'source-archive.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
    await modal().locator('.recovery-selected-panel').waitFor();await capture('file');
    await modal().locator('[data-map=browser]').click();await capture('browser');
    await modal().locator('[data-map=compare]').click();
    const comparison=product.locator('.comparison-frame');
    await comparison.locator('#totals').filter({hasText:/\d+ differences/}).waitFor();
    await comparison.locator('header.top h1').filter({hasText:'Compare versions'}).waitFor();await capture('compare');
    await comparison.locator('#left-github').click();await comparison.locator('[data-upload]').first().click();
    await comparison.locator('#right-file').setInputFiles({name:'selected-backup.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
    await comparison.locator('#right-kind').filter({hasText:'selected-backup.fnt.json'}).waitFor();await capture('compare-selected');
    if(packagesOnly){
      const right=structuredClone(fixture),sheet=right.book.sheets[0];
      sheet.cells[`${sheet.rows[1].id}:${sheet.columns[2].id}`].value=167;
      right.assets[0].data='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aE1kAAAAASUVORK5CYII=';
      right.assets.push({...right.assets.find(asset=>asset.kind==='excel'),name:'retained-right.xlsx'});
      await comparison.locator('#left-file').setInputFiles({name:'chosen-left.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
      await comparison.locator('#right-file').setInputFiles({name:'chosen-right.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(right))});
      await comparison.locator('#totals').filter({hasText:'1 difference'}).waitFor();
      await comparison.locator('.bulk-disclosure > summary').click();await comparison.locator('#bulk-buttons button[data-pick=right]').click();await comparison.locator('#submit-decision').click();
      await comparison.locator('[data-asset][value=left]').waitFor();await capture('asset-conflict');
      await comparison.locator('[data-asset][value=left]').check();await capture('asset-selected');
      await comparison.locator('#apply-sync').uncheck();await comparison.locator('#apply-selection').click();
      await modal().locator('.recovery-operation-feedback').filter({hasText:'Merge applied'}).waitFor();
      await modal().locator('.close').click();await product.locator('[data-demo-hub]').evaluate(button=>button.click());
      await modal().locator('[data-map=sync]').click();await modal().locator('[data-do=previous-auto]').click();await capture('review-history');
      await modal().locator('[data-do=review-0]').click();await comparison.locator('#source-auth-note').filter({hasText:'Preserved source pair'}).waitFor();await capture('review-readonly');
      await context.close();continue;
    }
    await comparison.getByRole('button',{name:'Back to workbook',exact:true}).click();
    await modal().locator('[data-map=sync]').click();await capture('sync');
    await modal().locator('[name=sync-start][value=device]').check();
    await modal().locator('[data-do=enable-sync]').click();
    await modal().locator('[data-sync-status]').filter({hasText:'acknowledged'}).waitFor();await capture('sync-enabled');
    await modal().locator('details:has([data-do=connection]) > summary').click();
    await modal().locator('[data-do=connection]').click();await capture('connection');
    await context.close();
  }
}catch(error){failure=error;}finally{await browser.close();}
await writeFile(reportPath,JSON.stringify(captures,null,2)+'\n',{flag:'wx'});
if(failure)throw failure;
console.log(JSON.stringify(captures.map(({panel,viewport,overflow})=>({panel,width:viewport.width,overflow})),null,2));
