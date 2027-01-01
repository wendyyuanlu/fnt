
const CACHE='fnt-shell-'+"assets/comparison-B5jtjjda.css|assets/comparison-BOOpugVJ.js|assets/curled-CDAQzEHy.json|assets/dotlottie-player-Cfxvb9pV.wasm|assets/dotlottie.worker-vlPOaY4c.js|assets/featureComparison-Eb2LQ02o.js|assets/github-snapshots-BX03-7u1.js|assets/ingredients-import-DUE5dYYd.js|assets/lottie_light-DiEmD4td.js|assets/main-Bc3DfHYS.css|assets/main-Bw5lzAty.js|assets/main-CZvS5XaO.js|assets/main-DIN8awD0.css|assets/master-import-ClQFATU3.js|assets/meals-import-CCjHzV-e.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-DjgH2LXp.js|assets/photo-ui-CXFoNpJg.css|assets/photo-ui-DMGWZN7y.js|assets/preload-helper-B3yvP535.js|assets/references-import-CPBNHS9Z.js|assets/sheets-import-ui-BfsXlk_h.js|assets/startup-loading-worker-BgYUmGmr.js|assets/sync-codec-worker-BhuNDMn-.js|assets/xlsx-67ILy2RM.js|assets/xlsx-export-CQ4rCfJs.js|testing-workbook-version.json|draft-removal-synthetic-1a35dc453881|537d383da714bc095250ae9d7cb289523437d552e823ca8e8f67f48f4d9fd34b";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./icon-192-ec264685.png","./icon-512-ec264685.png","./icon-512-maskable-feb14feb.png","./assets/curled-CDAQzEHy.json","./assets/dotlottie.worker-vlPOaY4c.js","./assets/dotlottie-player-Cfxvb9pV.wasm","./assets/comparison-B5jtjjda.css","./assets/main-DIN8awD0.css","./assets/photo-ui-CXFoNpJg.css","./assets/main-Bc3DfHYS.css","./assets/comparison-BOOpugVJ.js","./assets/main-CZvS5XaO.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-Eb2LQ02o.js","./assets/photo-ui-DMGWZN7y.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-Bw5lzAty.js","./assets/github-snapshots-BX03-7u1.js","./assets/navigation-ui-DjgH2LXp.js","./assets/references-import-CPBNHS9Z.js","./assets/sheets-import-ui-BfsXlk_h.js","./assets/xlsx-67ILy2RM.js","./assets/master-import-ClQFATU3.js","./assets/meals-import-CCjHzV-e.js","./assets/xlsx-export-CQ4rCfJs.js","./assets/ingredients-import-DUE5dYYd.js","./assets/startup-loading-worker-BgYUmGmr.js","./assets/lottie_light-DiEmD4td.js","./assets/sync-codec-worker-BhuNDMn-.js"];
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
