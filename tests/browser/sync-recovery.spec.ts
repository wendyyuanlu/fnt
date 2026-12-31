import {expect,test,type Page,type Browser,type BrowserContext} from '@playwright/test';
import {encode64,type LocalState} from '../../src/storage';
import {blankSheet,uid,type Workbook} from '../../src/model';

const config={owner:'invented',repo:'sync-recovery-fixture',branch:'main',path:'fnt-data.json'};
const credential='invented-sync-recovery-token';
async function saved(page:Page):Promise<LocalState>{
  return page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{return (await store.load())!;}finally{store.close();}
  });
}
async function rename(page:Page,title:string){
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('button',{name:'Rename workbook',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Rename workbook',exact:true});
  await dialog.locator('input').fill(title);await dialog.locator('button.primary').click();
  await expect(dialog).not.toBeVisible();
}
async function setup(browser:Browser,page:Page){
  const baseURL=test.info().project.use.baseURL;
  if(!baseURL)throw Error('An admitted isolated actual-App baseURL is required.');
  const origin=new URL(baseURL);
  if(origin.protocol!=='http:'||!['localhost','127.0.0.1'].includes(origin.hostname))throw Error('Synthetic recovery requires an admitted loopback host.');
  const context:BrowserContext=await browser.newContext({baseURL,viewport:page.viewportSize()??undefined,hasTouch:!!test.info().project.use.hasTouch,isMobile:!!test.info().project.use.isMobile,serviceWorkers:'block'});
  const a=await context.newPage(),b=page,errors:string[]=[],blocked:string[]=[];
  const sheet=blankSheet('Synthetic recovery',4,2);
  const original:Workbook={schema:1,id:uid(),title:'Synthetic shared base',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  let remote=structuredClone(original),sha='a'.repeat(40),writesA=0,writesB=0;
  let changeOnRead:number|undefined,reads=0;
  const ledger:{device:string;method:string;path:string;sha:string}[]=[],snapshots:{device:string;phase:string;state:LocalState}[]=[];
  for(const [device,p]of [['A',a],['B',b]] as const){
    p.on('pageerror',error=>errors.push(`${device}: ${error.message}`));
    await p.routeWebSocket('**/*',socket=>socket.close());
    await p.route('**/*',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(url.origin===origin.origin){
        if(request.method()!=='GET'||url.pathname==='/testing-workbook.json'){blocked.push(`${device} ${request.method()} ${url.pathname}`);await route.abort();return;}
        if(url.pathname==='/__sync-recovery-fixture'){await route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic sync recovery</title>'});return;}
        await route.continue();return;
      }
      const root=`/repos/${config.owner}/${config.repo}`;
      if(url.origin!=='https://api.github.com'||!url.pathname.startsWith(root)||request.headers().authorization!==`Bearer ${credential}`){
        blocked.push(`${device} ${request.method()} ${url.origin}${url.pathname}`);await route.abort();return;
      }
      ledger.push({device,method:request.method(),path:url.pathname,sha});
      if(url.pathname===root&&request.method()==='GET'){await route.fulfill({json:{private:true,has_pages:false}});return;}
      if(url.pathname!==`${root}/contents/${config.path}`||!['GET','PUT'].includes(request.method())){blocked.push(url.pathname);await route.abort();return;}
      if(request.method()==='PUT'){
        if(device==='A')writesA++;else writesB++;
        const body=request.postDataJSON() as {sha:string;content:string};
        if(body.sha!==sha){await route.fulfill({status:409,json:{message:'Synthetic stale head'}});return;}
        const {syncCodec}=await import('../../src/sync-codec');
        remote=(syncCodec({kind:'unpack',value:body.content}) as {book:Workbook}).book;
        sha='b'.repeat(40);await route.fulfill({json:{content:{sha}}});return;
      }
      reads++;
      if(changeOnRead===reads){remote={...remote,title:'Newer synthetic GitHub'};sha='c'.repeat(40);}
      await route.fulfill({json:{sha,content:encode64(JSON.stringify({format:'fnt-sync-v1',book:remote,operations:[]})),encoding:'base64'}});
    });
    await p.goto('/__sync-recovery-fixture');
    await p.evaluate(async({book,config,credential})=>{
      const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
      try{
        if(await store.load())throw Error('Synthetic profile is not empty.');
        let state=await store.save(book,0,'Synthetic shared base');
        state=await store.metadata(state.version,current=>({...current,sync:config,remoteSha:'a'.repeat(40),pending:[],syncPaused:false,syncReview:false}));
        await store.syncMetadata(state.version,{sha:'a'.repeat(40),confirmed:book});
        await store.rememberSyncToken(config,credential);
      }finally{store.close();}
    },{book:original,config,credential});
    const seeded=await saved(p);
    expect(seeded.book).toEqual(original);expect(seeded.remoteSha).toBe('a'.repeat(40));expect(seeded.pending).toEqual([]);
    snapshots.push({device,phase:'Before native App startup',state:seeded});
    await p.goto('/');await expect(p.locator('#save-state')).toContainText(/Synced|Saved/);
  }
  return{
    a,b,context,
    counts:()=>({writesA,writesB,reads}),
    race:()=>{changeOnRead=reads+2;},
    remote:()=>remote,
    snapshot:async(phase:string)=>{snapshots.push({device:'A',phase,state:await saved(a)},{device:'B',phase,state:await saved(b)});},
    finish:async()=>{
      await test.info().attach('synthetic-sync-ledger',{body:JSON.stringify({original,ledger,snapshots,remote,sha,writesA,writesB,blocked,errors}),contentType:'application/json'});
      await context.close();expect(blocked).toEqual([]);expect(errors).toEqual([]);
    },
  };
}
async function conflictAndUnsaved(f:Awaited<ReturnType<typeof setup>>){
  await f.b.context().setOffline(true);
  await rename(f.b,'Synthetic B offline');
  await expect.poll(async()=>(await saved(f.b)).book.title).toBe('Synthetic B offline');
  await rename(f.a,'Synthetic A latest');await f.a.locator('[data-action="save"]').click();
  await expect.poll(()=>f.counts().writesA).toBe(1);
  await f.b.context().setOffline(false);await f.b.locator('[data-action="save"]').click();
  await expect(f.b.locator('#save-state')).toContainText(/conflict|paused/i);
  await f.b.evaluate(()=>{
    const put=IDBObjectStore.prototype.put,faults:{key:string;count:number}={key:'',count:0};
    Reflect.set(window,'syntheticRecoveryFaults',faults);
    IDBObjectStore.prototype.put=function(value:unknown,key?:IDBValidKey){
      const record=value&&typeof value==='object'?value:undefined;
      const book=record&&Reflect.get(record,'book'),forward=record&&Reflect.get(record,'forward');
      const unsaved=book&&typeof book==='object'&&Reflect.get(book,'title')==='Synthetic B unsaved'||Array.isArray(forward)&&JSON.stringify(forward).includes('Synthetic B unsaved');
      if(this.name==='state'&&unsaved){
        faults.count++;faults.key=String(key);
        throw new DOMException('Synthetic ordinary local-save failure','QuotaExceededError');
      }
      return put.call(this,value,key);
    };
  });
  await rename(f.b,'Synthetic B unsaved');
  await expect(f.b.locator('#save-state')).toContainText(/NOT SAVED|not saved/i);
  expect((await saved(f.b)).book.title).toBe('Synthetic B offline');
  expect(await f.b.evaluate(()=>Reflect.get(window,'syntheticRecoveryFaults').count as number)).toBeGreaterThan(0);
  await f.snapshot('B paused with failed ordinary save and live unsaved rename');
}
test('A publishes and clean B receives without a conflict or outgoing upload',async({browser,page})=>{
  const f=await setup(browser,page);
  try{
    await rename(f.a,'Synthetic A latest');await f.a.locator('[data-action="save"]').click();
    await expect.poll(()=>f.counts().writesA).toBe(1);
    await f.b.locator('[data-action="save"]').click();
    await expect.poll(async()=>(await saved(f.b)).book.title).toBe('Synthetic A latest');
    expect((await saved(f.b)).syncReview).toBe(false);expect(f.counts().writesB).toBe(0);
    await f.snapshot('A publication adopted by clean B');
  }finally{await f.finish();}
});
test('paused B replaces from GitHub despite failed ordinary save and preserves its unsaved copy',async({browser,page},info)=>{
  const f=await setup(browser,page);
  try{
    await conflictAndUnsaved(f);
    await f.b.getByRole('button',{name:'Recovery',exact:true}).click();
    await f.b.getByRole('button',{name:'Use latest GitHub copy',exact:true}).click();
    const dialog=f.b.getByRole('dialog',{name:'Use latest GitHub copy',exact:true});
    await expect(dialog.locator('.muted')).toHaveCount(0);
    await dialog.screenshot({path:info.outputPath('replacement-dialog.png')});
    await dialog.getByRole('button',{name:'Replace',exact:true}).click();await expect(dialog).not.toBeVisible();
    const state=await saved(f.b);
    expect(state.book.title).toBe(f.remote().title);expect(state.syncPaused).toBe(false);expect(state.syncReview).toBe(false);
    expect(f.counts().writesB).toBe(0);
    const checkpoint=await f.b.evaluate(async()=>{
      const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
      try{return (await store.history()).find(entry=>entry.label==='Before using latest GitHub copy');}finally{store.close();}
    });
    expect(checkpoint!.book.title).toBe('Synthetic B unsaved');expect(checkpoint!.backup).toBeDefined();
    await f.snapshot('Verified explicit GitHub replacement');
  }finally{await f.finish();}
});
test('paused B rechecks and submits GitHub choices despite failed ordinary save',async({browser,page},info)=>{
  const f=await setup(browser,page);
  try{
    await conflictAndUnsaved(f);
    await f.b.getByRole('button',{name:'Recovery',exact:true}).click();
    await f.b.getByRole('button',{name:'Recheck paused sync',exact:true}).click();
    const comparison=f.b.frameLocator('iframe.comparison-frame');
    await comparison.locator('.bulk-disclosure > summary').click();
    await comparison.locator('#choice-scope').selectOption('workbook');
    await comparison.locator('#bulk-buttons [data-pick="right"]').click();
    await comparison.locator('#submit-decision').click();
    await expect(comparison.locator('#submit-confirmation')).toBeVisible();
    await comparison.locator('#apply-sync').uncheck();
    await f.b.screenshot({path:info.outputPath('comparison-submit.png')});
    await comparison.locator('#apply-selection').click();
    await expect.poll(async()=>(await saved(f.b)).book.title).toBe(f.remote().title);
    expect(f.counts().writesB).toBe(0);
    const checkpoint=await f.b.evaluate(async()=>{
      const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
      try{return (await store.history()).find(entry=>entry.label==='Before Apply comparison selections');}finally{store.close();}
    });
    expect(checkpoint!.book.title).toBe('Synthetic B unsaved');
    await f.snapshot('Verified comparison submission');
  }finally{await f.finish();}
});
test('GitHub movement during replacement refuses stale selection without an upload',async({browser,page})=>{
  const f=await setup(browser,page);
  try{
    await conflictAndUnsaved(f);
    await f.b.getByRole('button',{name:'Recovery',exact:true}).click();
    await f.b.getByRole('button',{name:'Use latest GitHub copy',exact:true}).click();
    f.race();
    const dialog=f.b.getByRole('dialog',{name:'Use latest GitHub copy',exact:true});
    await dialog.getByRole('button',{name:'Replace',exact:true}).click();
    await expect(dialog.getByRole('status')).toContainText('GitHub changed during verification');
    expect((await saved(f.b)).book.title).toBe('Synthetic B offline');expect(f.counts().writesB).toBe(0);
    await f.snapshot('Stale GitHub selection refused');
  }finally{await f.finish();}
});
