
const CACHE='fnt-shell-'+"assets/comparison-Cm7tLC85.js|assets/comparison-DgqE-_rd.css|assets/curled-CDAQzEHy.json|assets/dotlottie-player-Cfxvb9pV.wasm|assets/dotlottie.worker-vlPOaY4c.js|assets/featureComparison-Bigi4qTh.js|assets/github-snapshots-sulnFNCf.js|assets/ingredients-import-CbKKfucY.js|assets/lottie_light-DiEmD4td.js|assets/main-Bc3DfHYS.css|assets/main-CwxJHRsG.js|assets/main-DIN8awD0.css|assets/main-WBdB-91e.js|assets/master-import-RDYNQXPb.js|assets/meals-import-DVBMpd-Z.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-D6V8fEPu.js|assets/photo-ui-CqZGVKQD.css|assets/photo-ui-Df9HzAWM.js|assets/preload-helper-Dp1pzeXC.js|assets/references-import-CuHGjIPM.js|assets/sheets-import-ui-CdtUSNp0.js|assets/startup-loading-worker-DZcv0rwz.js|assets/sync-codec-worker-BY61MXA8.js|assets/xlsx-C42iGQ8b.js|assets/xlsx-export-jSUMyeoo.js|testing-workbook-version.json|browser-data-20261224-532f93c298d6a0a4|537d383da714bc095250ae9d7cb289523437d552e823ca8e8f67f48f4d9fd34b";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./icon-192-ec264685.png","./icon-512-ec264685.png","./icon-512-maskable-feb14feb.png","./assets/curled-CDAQzEHy.json","./assets/dotlottie.worker-vlPOaY4c.js","./assets/dotlottie-player-Cfxvb9pV.wasm","./assets/comparison-DgqE-_rd.css","./assets/main-DIN8awD0.css","./assets/photo-ui-CqZGVKQD.css","./assets/main-Bc3DfHYS.css","./assets/comparison-Cm7tLC85.js","./assets/main-CwxJHRsG.js","./assets/preload-helper-Dp1pzeXC.js","./assets/featureComparison-Bigi4qTh.js","./assets/photo-ui-Df9HzAWM.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-WBdB-91e.js","./assets/github-snapshots-sulnFNCf.js","./assets/navigation-ui-D6V8fEPu.js","./assets/references-import-CuHGjIPM.js","./assets/sheets-import-ui-CdtUSNp0.js","./assets/xlsx-C42iGQ8b.js","./assets/master-import-RDYNQXPb.js","./assets/meals-import-DVBMpd-Z.js","./assets/xlsx-export-jSUMyeoo.js","./assets/ingredients-import-CbKKfucY.js","./assets/startup-loading-worker-DZcv0rwz.js","./assets/lottie_light-DiEmD4td.js","./assets/sync-codec-worker-BY61MXA8.js"];
const loaded=new Map();
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim().then(()=>self.clients.matchAll()).then(clients=>{for(const client of clients)client.postMessage({type:'fnt-update-ready',files:FILES});})));
self.addEventListener('message',event=>{
  if(event.data?.type!=='fnt-shell-loaded'||!event.source?.id)return;
  loaded.set(event.source.id,event.data.file);
  event.waitUntil(self.clients.matchAll().then(async clients=>{
    const current=FILES.map(file=>new URL(file,self.registration.scope).href);
    if(clients.length&&clients.every(client=>current.includes(loaded.get(client.id)))){
      const keys=await caches.keys();
      await Promise.all(keys.filter(key=>key.startsWith('fnt-shell-')&&key!==CACHE).map(key=>caches.delete(key)));
    }
  }));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  if(event.request.mode==='navigate'||['./manifest.webmanifest','./testing-workbook.json','./testing-workbook-version.json'].some(file=>new URL(event.request.url).pathname===new URL(file,self.registration.scope).pathname)){
    event.respondWith(fetch(event.request,{cache:'no-store'}).then(async response=>{
      if(!response.ok)throw Error('Website update returned '+response.status);
      const cache=await caches.open(CACHE);await cache.put(event.request,response.clone());return response;
    }).catch(async error=>{
      const cache=await caches.open(CACHE);
      const page=await cache.match(event.request)||(event.request.mode==='navigate'&&await cache.match(new URL('./index.html',self.registration.scope)));
      if(!page)throw error;
      const headers=new Headers(page.headers);headers.set('X-Fnt-Offline-Cache','1');
      return new Response(page.body,{status:page.status,statusText:page.statusText,headers});
    }));return;
  }
  event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request,{ignoreVary:true})).then(async hit=>hit||await caches.match(event.request,{ignoreVary:true})||fetch(event.request)));
});
