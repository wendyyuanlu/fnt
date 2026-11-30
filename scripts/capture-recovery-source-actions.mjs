import {chromium} from '@playwright/test';
import {access,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';

const [port,stage,output,version='v1']=process.argv.slice(2);
if(!/^\d+$/.test(port??'')||!['before','after'].includes(stage)||!output||!/^v[1-9]\d*$/.test(version))throw Error('Provide the owned loopback port, before/after stage, evidence directory and optional version.');
await mkdir(output,{recursive:true});
const origin=`http://127.0.0.1:${port}`;
const revision=await (await fetch(`${origin}/review-revision.json?document=recovery-log`)).json();
const browser=await chromium.launch(),captures=[];
try{
  for(const width of [1440,390,320]){
    const context=await browser.newContext({viewport:{width,height:770},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600});
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    await page.goto(`${origin}/recovery.html`);
    await page.locator('dialog[open] [data-do=compare]').click();
    const frame=page.frameLocator('iframe[title="Compare versions"]');
    await frame.locator('#totals').filter({hasNotText:'Reading'}).waitFor();
    const fixture=await page.evaluate(()=>JSON.parse(localStorage.getItem('fnt-recovery-prototype-ui-v1')).backups[0]);
    for(const panel of ['initial','selected']){
      if(panel==='selected'){
        if(stage==='before')await frame.getByRole('radio',{name:'Edit left comparison source'}).check();
        await frame.locator('#left-github').click();
        await frame.locator('[data-upload]').first().click();
        if(stage==='before')await frame.getByRole('radio',{name:'Edit right comparison source'}).check();
        await frame.locator('#right-file').setInputFiles({name:'selected-backup.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
        await frame.locator('#right-kind').filter({hasText:'selected-backup.fnt.json'}).waitFor();
      }
      const file=`source-actions-${version}-${stage}-${panel}-${width}.png`,path=resolve(output,file);
      try{await access(path);throw Error(`Evidence already exists: ${file}`);}catch(error){if(error.code!=='ENOENT')throw error;}
      const measured=await frame.locator('body').evaluate(body=>{
        const sources=body.querySelector('.sources'),details=body.querySelector('.source-details');
        return {
          sourceAreaHeight:details.getBoundingClientRect().top-sources.getBoundingClientRect().top,
          overflow:document.documentElement.scrollWidth-innerWidth,
          selectors:body.querySelectorAll('.source-side-selector').length,
          detachedToolbars:body.querySelectorAll('.source-tools').length,
          controls:[...sources.querySelectorAll('.source-actions button,.source-actions .file-action')].map(node=>({
            id:node.id||node.querySelector('input')?.id,
            visible:node.checkVisibility(),
            ...node.getBoundingClientRect().toJSON(),
          })),
          dpr:devicePixelRatio,visualViewportScale:visualViewport?.scale,
        };
      });
      await page.screenshot({path,fullPage:false});
      const png=await readFile(path);
      captures.push({file,stage,panel,capturedAt:new Date().toISOString(),servedRevision:revision.revision,viewport:{width,height:770},width:png.readUInt32BE(16),height:png.readUInt32BE(20),sha256:createHash('sha256').update(png).digest('hex'),fixture:'Fresh isolated synthetic six-tab / 22-record profile; normal scenario; same left backup and right attached backup in selected captures',...measured});
    }
    await context.close();
  }
}finally{await browser.close();}
await writeFile(resolve(output,`source-actions-${version}-${stage}-capture-report.json`),JSON.stringify(captures,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(captures.map(({viewport,panel,sourceAreaHeight,overflow,selectors,detachedToolbars})=>({width:viewport.width,panel,sourceAreaHeight,overflow,selectors,detachedToolbars})),null,2));
