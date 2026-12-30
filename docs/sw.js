
const CACHE='fnt-shell-'+"assets/comparison-DOwOYKtj.js|assets/comparison-DgqE-_rd.css|assets/curled-CDAQzEHy.json|assets/dotlottie-player-Cfxvb9pV.wasm|assets/dotlottie.worker-vlPOaY4c.js|assets/featureComparison-CqEmNfNW.js|assets/github-snapshots-RYB1XmvR.js|assets/ingredients-import-b9hxuMsz.js|assets/lottie_light-DiEmD4td.js|assets/main-BFup654k.js|assets/main-Bc3DfHYS.css|assets/main-CrJPmUSX.js|assets/main-DIN8awD0.css|assets/master-import-zK420reZ.js|assets/meals-import-CfdkguS3.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-4Ysh_E7N.js|assets/photo-ui-C2OTePkK.css|assets/photo-ui-Cj0LCv1_.js|assets/preload-helper-Dp1pzeXC.js|assets/references-import-_e-0czFI.js|assets/sheets-import-ui-BmecB6Pa.js|assets/startup-loading-worker-DZcv0rwz.js|assets/sync-codec-worker-C7rG7axX.js|assets/xlsx-B323i_9P.js|assets/xlsx-export-C9yP6sU3.js|testing-workbook-version.json|browser-data-20261224-532f93c298d6a0a4|537d383da714bc095250ae9d7cb289523437d552e823ca8e8f67f48f4d9fd34b";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./icon-192-ec264685.png","./icon-512-ec264685.png","./icon-512-maskable-feb14feb.png","./assets/curled-CDAQzEHy.json","./assets/dotlottie.worker-vlPOaY4c.js","./assets/dotlottie-player-Cfxvb9pV.wasm","./assets/comparison-DgqE-_rd.css","./assets/main-DIN8awD0.css","./assets/photo-ui-C2OTePkK.css","./assets/main-Bc3DfHYS.css","./assets/comparison-DOwOYKtj.js","./assets/main-CrJPmUSX.js","./assets/preload-helper-Dp1pzeXC.js","./assets/featureComparison-CqEmNfNW.js","./assets/photo-ui-Cj0LCv1_.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-BFup654k.js","./assets/github-snapshots-RYB1XmvR.js","./assets/navigation-ui-4Ysh_E7N.js","./assets/references-import-_e-0czFI.js","./assets/sheets-import-ui-BmecB6Pa.js","./assets/xlsx-B323i_9P.js","./assets/master-import-zK420reZ.js","./assets/meals-import-CfdkguS3.js","./assets/xlsx-export-C9yP6sU3.js","./assets/ingredients-import-b9hxuMsz.js","./assets/startup-loading-worker-DZcv0rwz.js","./assets/lottie_light-DiEmD4td.js","./assets/sync-codec-worker-C7rG7axX.js"];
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
