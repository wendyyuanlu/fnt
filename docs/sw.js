
const CACHE='fnt-shell-'+"assets/comparison-Bc-4F3NV.js|assets/comparison-jMWUgsZ4.css|assets/curled-CDAQzEHy.json|assets/dotlottie-player-Cfxvb9pV.wasm|assets/dotlottie.worker-vlPOaY4c.js|assets/featureComparison-I2iu_X1C.js|assets/github-snapshots-Al0N7bEI.js|assets/ingredients-import-DcjhWbom.js|assets/lottie_light-DiEmD4td.js|assets/main-Bc3DfHYS.css|assets/main-CmJqWM5H.js|assets/main-DIN8awD0.css|assets/main-O6p-WGu5.js|assets/master-import-BDUZ5RGj.js|assets/meals-import-Cezn-YGp.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-Dp0aM8xh.js|assets/photo-ui-CzqObn4h.js|assets/photo-ui-Y-9W2As-.css|assets/preload-helper-B3yvP535.js|assets/references-import-Y5eyQTLA.js|assets/sheets-import-ui-CcI7D_kT.js|assets/startup-loading-worker-CDNbxsSj.js|assets/sync-codec-worker-TTR3si0h.js|assets/xlsx-D0gaRSbx.js|assets/xlsx-export-CVxlMU4L.js|testing-workbook-version.json|isolated-meals-build-fixture|537d383da714bc095250ae9d7cb289523437d552e823ca8e8f67f48f4d9fd34b";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./icon-192-ec264685.png","./icon-512-ec264685.png","./icon-512-maskable-feb14feb.png","./assets/curled-CDAQzEHy.json","./assets/dotlottie.worker-vlPOaY4c.js","./assets/dotlottie-player-Cfxvb9pV.wasm","./assets/comparison-jMWUgsZ4.css","./assets/main-DIN8awD0.css","./assets/photo-ui-Y-9W2As-.css","./assets/main-Bc3DfHYS.css","./assets/comparison-Bc-4F3NV.js","./assets/main-O6p-WGu5.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-I2iu_X1C.js","./assets/photo-ui-CzqObn4h.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-CmJqWM5H.js","./assets/github-snapshots-Al0N7bEI.js","./assets/navigation-ui-Dp0aM8xh.js","./assets/references-import-Y5eyQTLA.js","./assets/sheets-import-ui-CcI7D_kT.js","./assets/xlsx-D0gaRSbx.js","./assets/master-import-BDUZ5RGj.js","./assets/meals-import-Cezn-YGp.js","./assets/xlsx-export-CVxlMU4L.js","./assets/ingredients-import-DcjhWbom.js","./assets/startup-loading-worker-CDNbxsSj.js","./assets/lottie_light-DiEmD4td.js","./assets/sync-codec-worker-TTR3si0h.js"];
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
