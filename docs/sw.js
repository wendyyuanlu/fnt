
const CACHE='fnt-shell-'+"assets/comparison-B5jtjjda.css|assets/comparison-BC2DzDW0.js|assets/curled-CDAQzEHy.json|assets/dotlottie-player-Cfxvb9pV.wasm|assets/dotlottie.worker-vlPOaY4c.js|assets/featureComparison-DPlAP29G.js|assets/github-snapshots-kPxYiT5D.js|assets/ingredients-import-DUwu6tvM.js|assets/lottie_light-DiEmD4td.js|assets/main-BVfktodk.js|assets/main-Bc3DfHYS.css|assets/main-DIN8awD0.css|assets/main-nbbP3TFn.js|assets/master-import-Bu9Pv5Nv.js|assets/meals-import-DxmuLs-a.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-BpynMF5V.js|assets/photo-ui-Bh-asqqz.js|assets/photo-ui-CXFoNpJg.css|assets/preload-helper-B3yvP535.js|assets/references-import-Bkm4GXZZ.js|assets/sheets-import-ui-BEIu6pF9.js|assets/startup-loading-worker-BgYUmGmr.js|assets/sync-codec-worker--PUQNfQP.js|assets/xlsx-DbgZK30Y.js|assets/xlsx-export-BDwmdsZa.js|testing-workbook-version.json|browser-data-20261224-532f93c298d6a0a4-field-renames-6ad7a8aea69c|f439d7cfa24a8abc22a9cc600b79e05b458f66717bae39eecdb0dd519184af7c";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./icon-192-ec264685.png","./icon-512-ec264685.png","./icon-512-maskable-feb14feb.png","./assets/curled-CDAQzEHy.json","./assets/dotlottie.worker-vlPOaY4c.js","./assets/dotlottie-player-Cfxvb9pV.wasm","./assets/comparison-B5jtjjda.css","./assets/main-DIN8awD0.css","./assets/photo-ui-CXFoNpJg.css","./assets/main-Bc3DfHYS.css","./assets/comparison-BC2DzDW0.js","./assets/main-BVfktodk.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-DPlAP29G.js","./assets/photo-ui-Bh-asqqz.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-nbbP3TFn.js","./assets/github-snapshots-kPxYiT5D.js","./assets/navigation-ui-BpynMF5V.js","./assets/references-import-Bkm4GXZZ.js","./assets/sheets-import-ui-BEIu6pF9.js","./assets/xlsx-DbgZK30Y.js","./assets/master-import-Bu9Pv5Nv.js","./assets/meals-import-DxmuLs-a.js","./assets/xlsx-export-BDwmdsZa.js","./assets/ingredients-import-DUwu6tvM.js","./assets/startup-loading-worker-BgYUmGmr.js","./assets/lottie_light-DiEmD4td.js","./assets/sync-codec-worker--PUQNfQP.js"];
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
