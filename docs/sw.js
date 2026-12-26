
const CACHE='fnt-shell-'+"assets/comparison-Wy4-z4xr.js|assets/comparison-jMWUgsZ4.css|assets/curled-CDAQzEHy.json|assets/dotlottie-player-Cfxvb9pV.wasm|assets/dotlottie.worker-vlPOaY4c.js|assets/featureComparison-Bc2Iws81.js|assets/github-snapshots-DWr_jBqt.js|assets/ingredients-import-DxeQSxtv.js|assets/lottie_light-DiEmD4td.js|assets/main-Bc3DfHYS.css|assets/main-CtGGTwDS.js|assets/main-DIN8awD0.css|assets/main-W-hhg3ND.js|assets/master-import-CufEG0aV.js|assets/meals-import-DrVoI1qg.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-Ya7XhqKL.js|assets/photo-ui-BuW19pJI.js|assets/photo-ui-BxbIISPZ.css|assets/preload-helper-Dp1pzeXC.js|assets/references-import-B34g-YmI.js|assets/sheets-import-ui-BxPjv8JG.js|assets/startup-loading-worker-DZcv0rwz.js|assets/sync-codec-worker-B5HfNFSH.js|assets/xlsx-BN9CpXIJ.js|assets/xlsx-export-Cdtbeo6-.js|testing-workbook-version.json|browser-data-20261224-532f93c298d6a0a4|f439d7cfa24a8abc22a9cc600b79e05b458f66717bae39eecdb0dd519184af7c";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./icon-192-ec264685.png","./icon-512-ec264685.png","./icon-512-maskable-feb14feb.png","./assets/curled-CDAQzEHy.json","./assets/dotlottie.worker-vlPOaY4c.js","./assets/dotlottie-player-Cfxvb9pV.wasm","./assets/comparison-jMWUgsZ4.css","./assets/main-DIN8awD0.css","./assets/photo-ui-BxbIISPZ.css","./assets/main-Bc3DfHYS.css","./assets/comparison-Wy4-z4xr.js","./assets/main-W-hhg3ND.js","./assets/preload-helper-Dp1pzeXC.js","./assets/featureComparison-Bc2Iws81.js","./assets/photo-ui-BuW19pJI.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-CtGGTwDS.js","./assets/github-snapshots-DWr_jBqt.js","./assets/navigation-ui-Ya7XhqKL.js","./assets/references-import-B34g-YmI.js","./assets/sheets-import-ui-BxPjv8JG.js","./assets/xlsx-BN9CpXIJ.js","./assets/master-import-CufEG0aV.js","./assets/meals-import-DrVoI1qg.js","./assets/xlsx-export-Cdtbeo6-.js","./assets/ingredients-import-DxeQSxtv.js","./assets/startup-loading-worker-DZcv0rwz.js","./assets/lottie_light-DiEmD4td.js","./assets/sync-codec-worker-B5HfNFSH.js"];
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
