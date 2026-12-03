import {expect,test,type Page} from '@playwright/test';
import {syncCodec} from '../../src/sync-codec';
import type {Workbook} from '../../src/model';

const config={owner:'example',repo:'synthetic-private',branch:'main',path:'fnt-data.json'};
const credential='synthetic-pin-test-only';
async function saved(page:Page){
  return page.evaluate(async()=>{
    const source='/src/storage.ts',{Store}=await import(/* @vite-ignore */source) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!;}finally{store.close();}
  });
}
async function pinGeometry(page:Page){
  return page.locator('[data-action="pin"]').evaluate(button=>{
    const style=getComputedStyle(button);
    return{width:style.width,height:style.height,padding:style.padding,font:style.font,borderWidth:style.borderWidth,borderRadius:style.borderRadius};
  });
}
test('independent browser contexts propagate pin and unpin, preserve offline edits and retain pins after reload',async({browser},info)=>{
  const use=info.project.use,contexts=await Promise.all([0,1].map(()=>browser.newContext({
    viewport:use.viewport,isMobile:use.isMobile,hasTouch:use.hasTouch,serviceWorkers:'block',
  })));
  const pages=await Promise.all(contexts.map(context=>context.newPage())),errors:string[]=[];
  let remote:Workbook|undefined,sha='a'.repeat(40),writes=0,operations:string[]=[],receipts:Record<string,string>={};
  for(const [index,context]of contexts.entries()){
    pages[index].on('pageerror',error=>errors.push(error.message));
    await context.route('**/*',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(url.origin==='http://127.0.0.1:57465'&&request.method()==='GET'&&!url.pathname.includes('testing-workbook'))return route.continue();
      if(url.origin!=='https://api.github.com')return route.abort();
      expect(url.pathname.startsWith('/repos/example/synthetic-private')).toBe(true);
      if(!url.pathname.includes('/contents/'))return route.fulfill({json:{private:true,has_pages:false}});
      expect(remote).toBeDefined();
      if(request.method()==='GET')return route.fulfill({json:{sha,content:Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:remote,operations,receipts})).toString('base64')}});
      expect(request.method()).toBe('PUT');
      const body=request.postDataJSON() as {sha:string;content:string};
      if(body.sha!==sha)return route.fulfill({status:409,json:{message:'Synthetic stale revision'}});
      const envelope=syncCodec({kind:'unpack',value:body.content}) as {book:Workbook;operations:string[];receipts:Record<string,string>};
      remote=structuredClone(envelope.book);operations=envelope.operations;receipts=envelope.receipts;sha=(++writes).toString(16).padStart(40,'0');
      return route.fulfill({json:{content:{sha}}});
    });
    await context.routeWebSocket('**/*',socket=>socket.close());
  }
  try{
    for(const page of pages){await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');}
    remote=structuredClone((await saved(pages[0])).book);
    const book=structuredClone(remote),sheet=book.sheets[0],pinId=sheet.columns[1].id,editAddress=`${sheet.rows[2].id}:${sheet.columns[2].id}`;
    for(const page of pages){
      await page.evaluate(async({book,config,credential,sha})=>{
        const source='/src/storage.ts',{Store}=await import(/* @vite-ignore */source) as typeof import('../../src/storage'),store=await Store.open();
        try{
          let current=(await store.load())!;
          current=await store.save(book,current.version,'Synthetic shared pin baseline',false,undefined,{localOnly:true});
          current=await store.metadata(current.version,state=>({...state,sync:config,remoteSha:sha,pending:[]}));
          await store.syncMetadata(current.version,{sha,confirmed:book});
          await store.rememberSyncToken(config,credential);
          sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);
        }finally{store.close();}
      },{book,config,credential,sha});
      await page.reload();await expect(page.locator('#save-state')).toContainText('Synced');
    }
    const pin=pages[0].locator('[data-action="pin"]');
    const geometry=await pinGeometry(pages[0]);
    const glyph=await pin.locator('svg').evaluate(svg=>({width:getComputedStyle(svg).width,height:getComputedStyle(svg).height,stroke:svg.getAttribute('stroke'),viewBox:svg.getAttribute('viewBox')}));
    await contexts[1].setOffline(true);
    await pages[1].locator('td[data-r="2"][data-c="2"]').click();
    await pages[1].locator('#formula').fill('77');await pages[1].locator('#formula').press('Control+Enter');
    await expect.poll(async()=>(await saved(pages[1])).book.sheets[0].cells[editAddress]?.value).toBe(77);
    await pages[0].locator('th[data-col="1"] .column-index').click();
    await pin.click();await expect(pin).toHaveAttribute('aria-pressed','true');
    await expect.poll(async()=>(await saved(pages[0])).book.sheets[0].columns.find(column=>column.id===pinId)?.pinned).toBe(true);
    await expect.poll(()=>remote!.sheets[0].columns.find(column=>column.id===pinId)?.pinned).toBe(true);
    await expect(pages[0].locator('th[data-col="1"]')).toHaveCSS('position','sticky');
    await contexts[1].setOffline(false);
    await pages[1].evaluate(()=>window.dispatchEvent(new Event('online')));
    await expect(pages[1].locator('[data-action="pin"]')).toHaveAttribute('aria-pressed','true',{timeout:25000});
    await expect.poll(()=>remote!.sheets[0].cells[editAddress]?.value).toBe(77);
    for(const page of pages){
      await page.reload();await expect(page.locator('[data-action="pin"]')).toHaveAttribute('aria-pressed','true');
      await expect(page.locator('th[data-col="1"]')).toHaveCSS('position','sticky');
      await expect.poll(async()=>(await saved(page)).book.sheets[0].cells[editAddress]?.value,{timeout:25000}).toBe(77);
      expect(await page.locator('[data-action="pin"] svg').evaluate(svg=>({width:getComputedStyle(svg).width,height:getComputedStyle(svg).height,stroke:svg.getAttribute('stroke'),viewBox:svg.getAttribute('viewBox')}))).toEqual(glyph);
      expect(await pinGeometry(page)).toEqual(geometry);
    }
    await pages[1].locator('[data-action="pin"]').click();
    await expect.poll(()=>remote!.sheets[0].columns.find(column=>column.id===pinId)?.pinned).not.toBe(true);
    await pages[0].evaluate(()=>window.dispatchEvent(new Event('focus')));
    await expect(pages[0].locator('[data-action="pin"]')).toHaveAttribute('aria-pressed','false',{timeout:25000});
    for(const page of pages){
      await page.reload();await expect(page.locator('[data-action="pin"]')).toHaveAttribute('aria-pressed','false');
      await expect(page.locator('th[data-col="1"]')).not.toHaveCSS('position','sticky');
      await expect.poll(async()=>(await saved(page)).book.sheets[0].cells[editAddress]?.value,{timeout:25000}).toBe(77);
    }
    await pages[0].locator('th[data-col="1"] .column-index').click();
    await pages[0].locator('[data-action="pin"]').click();
    await expect.poll(()=>remote!.sheets[0].columns.find(column=>column.id===pinId)?.pinned).toBe(true);
    await pages[1].evaluate(()=>window.dispatchEvent(new Event('focus')));
    await expect(pages[1].locator('[data-action="pin"]')).toHaveAttribute('aria-pressed','true',{timeout:25000});
    expect((await saved(pages[1])).book.sheets[0].cells[editAddress]?.value).toBe(77);
    expect(errors).toEqual([]);expect(writes).toBeGreaterThanOrEqual(4);
  }finally{await Promise.all(contexts.map(context=>context.close()));}
});
