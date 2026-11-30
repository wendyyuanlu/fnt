import {chromium} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';

const [port,stage,output]=process.argv.slice(2);
if(!/^\d+$/.test(port??'')||!['before','after'].includes(stage)||!output)throw Error('Provide loopback port, before/after stage and an owned evidence directory.');
await mkdir(output,{recursive:true});
const cssSha256=createHash('sha256').update(await readFile('src/recovery-prototype.css')).digest('hex');
const browser=await chromium.launch();
const captures=[];
try{
  for(const width of [1320,1099,1100,390,320]){
    const context=await browser.newContext({viewport:{width,height:770},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<600});
    const page=await context.newPage();
    await page.goto(`http://127.0.0.1:${port}/recovery.html`);
    const dialog=()=>page.locator('dialog[open]');
    await dialog().getByRole('heading',{name:'Fnt data and backups',exact:true}).waitFor();
    for(const panel of width===1099||width===1100?['hub']:['hub','connection','history']){
      if(panel!=='hub'){
        await dialog().locator('[data-do=back]').click();
        await dialog().locator(`[data-do=${panel}]`).click();
      }
      const filename=`${stage}-${panel}-${width}.png`;
      const measured=await dialog().evaluate(surface=>({
        overflow:surface.scrollWidth-surface.clientWidth,
        contentOverflow:surface.querySelector('.recovery-page-content').scrollWidth-surface.querySelector('.recovery-page-content').clientWidth,
        sections:[...surface.querySelectorAll('.recovery-section')].map(node=>node.getBoundingClientRect().toJSON()),
        actions:[...surface.querySelectorAll('[data-do]')].map(node=>{
          const rect=node.getBoundingClientRect();
          return {action:node.dataset.do,label:node.textContent.trim(),painted:!node.closest('details:not([open])'),fullyInViewport:rect.x>=0&&rect.y>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight,...rect.toJSON()};
        }).filter(action=>action.width>0&&action.height>0),
        dpr:window.devicePixelRatio,visualViewportScale:window.visualViewport?.scale,
      }));
      await page.screenshot({path:resolve(output,filename),fullPage:false});
      const png=await readFile(resolve(output,filename));
      captures.push({file:filename,stage,panel,capturedAt:new Date().toISOString(),cssSha256,viewport:{width,height:770},width:png.readUInt32BE(16),height:png.readUInt32BE(20),sha256:createHash('sha256').update(png).digest('hex'),fixture:'Fresh isolated synthetic six-tab / 22-record profile; normal scenario; diagnostic presentation',...measured});
      if(panel==='hub'&&width!==1099&&width!==1100)await dialog().locator('[data-do=connection]').click();
    }
    await context.close();
  }
}finally{await browser.close();}
await writeFile(resolve(output,`${stage}-capture-report.json`),JSON.stringify(captures,null,2)+'\n');
console.log(`Preserved ${captures.length} ${stage} viewport captures with dimensions, hashes and measured controls.`);
