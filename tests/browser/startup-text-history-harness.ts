import {expect,test,type Page} from '@playwright/test';
import {appendFileSync,writeFileSync} from 'node:fs';
import type {Workbook} from '../../src/model';

declare global{interface Window{__fntStartupPhase:(phase:string)=>Promise<void>}}

export const startupSync={owner:'invented',repo:'undo-startup-fixture',branch:'main',path:'fnt-data.json'};
export const startupSha='a'.repeat(40);
const startupToken='invented-undo-startup-token';

export async function savedStartup(page:Page){
  return page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=await store.load();
      if(!state)throw Error('Missing synthetic startup workbook.');
      return{state,history:await store.undoHistory(state.version,state.book.id)};
    }finally{store.close();}
  });
}

export async function syntheticStartupBoundary(page:Page){
  const base=test.info().project.use.baseURL;
  if(!base)throw Error('A separately admitted isolated App baseURL is required.');
  const origin=new URL(base);
  if(origin.protocol!=='http:'||!['127.0.0.1','localhost'].includes(origin.hostname)||Number(origin.port)<1024||
    ['5173','51737','51738','5199','64174','59833','5206','5207','5208'].includes(origin.port))throw Error('Synthetic startup coverage requires a separately admitted nonprotected loopback origin.');
  const phases=test.info().outputPath('startup-boundary-phases.jsonl'),started=Date.now();
  writeFileSync(phases,'',{flag:'wx'});
  const mark=(phase:string,path?:string,error?:string)=>appendFileSync(phases,JSON.stringify({elapsedMs:Date.now()-started,phase,...(path?{path}:{}),...(error?{error}:{})})+'\n');
  await page.exposeBinding('__fntStartupPhase',(_source,phase:string)=>mark(phase));
  page.on('request',request=>{const url=new URL(request.url());if(url.origin===origin.origin)mark('request',url.pathname);});
  page.on('requestfinished',request=>{const url=new URL(request.url());if(url.origin===origin.origin)mark('request:finished',url.pathname);});
  page.on('requestfailed',request=>{const url=new URL(request.url());if(url.origin===origin.origin)mark('request:failed',url.pathname,request.failure()?.errorText);});
  const unexpected:string[]=[],errors:string[]=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin!==origin.origin||url.pathname.startsWith('/testing-workbook')||url.pathname==='/fnt-data.json'){
      unexpected.push(request.method()+' '+url.origin+url.pathname);
      await route.abort();return;
    }
    if(url.pathname==='/__undo-startup-fixture'){
      await route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic Undo startup fixture</title>'});return;
    }
    await route.continue();
  });
  await page.goto('/__undo-startup-fixture');
  expect(await page.evaluate(async()=>{
    await window.__fntStartupPhase('import:start');
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage');
    await window.__fntStartupPhase('import:done');
    await window.__fntStartupPhase('open:start');
    const store=await Store.open(undefined,()=>{void window.__fntStartupPhase('idb:blocked');});
    await window.__fntStartupPhase('open:done');
    try{
      await window.__fntStartupPhase('load:start');
      const state=await store.load();
      await window.__fntStartupPhase('load:done');
      return state;
    }finally{store.close();}
  })).toBeUndefined();
  return()=>{expect(unexpected).toEqual([]);expect(errors).toEqual([]);};
}

export async function heldStartupSync(page:Page,remote?:Workbook){
  const baseline=await page.evaluate(async config=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=await store.load();
      if(!state)throw Error('Missing synthetic workbook before startup connection.');
      const connected=await store.metadata(state.version,current=>({...current,sync:config,remoteSha:'a'.repeat(40),pending:[],syncPaused:false,syncReview:false}));
      await store.syncMetadata(connected.version,{sha:'a'.repeat(40),confirmed:connected.book});
      await store.rememberSyncToken(config,'invented-undo-startup-token');
    }finally{store.close();}
  },startupSync).then(()=>savedStartup(page));
  const contents=(book:Workbook)=>Buffer.from(JSON.stringify({format:'fnt-sync-v1',book,operations:[]})).toString('base64');
  const original=contents(baseline.state.book),incoming=remote?contents(remote):original,sha=remote?'b'.repeat(40):startupSha;
  let releaseResponse!:()=>void;
  let started=false,released=false,reads=0,heldReads=0;
  const gate=new Promise<void>(resolve=>{releaseResponse=resolve;});
  const requests:{method:string;path:string;authorization:string|undefined}[]=[],unexpected:string[]=[];
  await page.route('https://api.github.com/**',async route=>{
    const request=route.request(),url=new URL(request.url()),method=request.method(),authorization=request.headers().authorization;
    requests.push({method,path:url.pathname,authorization});
    const root=`/repos/${startupSync.owner}/${startupSync.repo}`;
    if(authorization!==`Bearer ${startupToken}`||method!=='GET'){
      unexpected.push(method+' '+url.pathname);await route.abort();return;
    }
    if(url.pathname===root){await route.fulfill({json:{private:true,has_pages:false}});return;}
    if(url.pathname===root+'/contents/'+startupSync.path&&url.searchParams.get('ref')===startupSync.branch){
      reads++;
      if(!released){heldReads++;started=true;await gate;}
      await route.fulfill({json:{sha,content:incoming,encoding:'base64'}});return;
    }
    if(remote&&url.pathname===root+'/git/blobs/'+startupSha){
      await route.fulfill({json:{sha:startupSha,content:original,encoding:'base64'}});return;
    }
    unexpected.push(method+' '+url.pathname);await route.abort();
  });
  return{
    baseline,
    async waiting(){
      await expect.poll(()=>started).toBe(true);
      expect(released).toBe(false);expect(heldReads).toBe(1);
      await expect(page.locator('#save-state')).toContainText('Checking private GitHub revision');
      await settledStartupFrames(page);
    },
    release(){if(!released){released=true;releaseResponse();}},
    assertRequests(){
      expect(reads).toBeGreaterThanOrEqual(1);expect(heldReads).toBe(1);
      expect(requests.some(request=>request.path===`/repos/${startupSync.owner}/${startupSync.repo}`)).toBe(true);
      expect(requests.every(request=>request.method==='GET'&&request.authorization===`Bearer ${startupToken}`)).toBe(true);
      expect(unexpected).toEqual([]);
    }
  };
}

export async function settledStartupFrames(page:Page){
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
}

export async function completedStartupSync(page:Page){
  await expect(page.locator('#save-state')).toContainText('Synced with private repository');
  // start() resumes after manualSave's status render; cross a rendering boundary before negative focus assertions.
  await settledStartupFrames(page);
}

export function expectStartupPreserved(actual:Awaited<ReturnType<typeof savedStartup>>,before:Awaited<ReturnType<typeof savedStartup>>){
  expect(actual.state.version).toBe(before.state.version);
  const first=structuredClone(actual.state.book),second=structuredClone(before.state.book);
  // Grid visits are local navigation metadata, not changed workbook content.
  delete first.tableActivity;delete second.tableActivity;
  expect(first).toEqual(second);
  expect(actual.history).toEqual(before.history);
}
