
const CACHE='fnt-shell-'+"assets/comparison-J8AVSSPP.css|assets/comparison-YiDMj_iB.js|assets/featureComparison-Dyks4WhA.js|assets/github-snapshots-D9pBsjJE.js|assets/ingredients-import-CT3ScQQ8.js|assets/main-Bc3DfHYS.css|assets/main-DK-4T4EZ.js|assets/main-l0Yp9AXi.js|assets/master-import-BE0Qu269.js|assets/meals-import-CNH85Mam.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-Da8kadVI.js|assets/photo-ui-Cxx_r0Kn.css|assets/photo-ui-pG6M4OZp.js|assets/preload-helper-B3yvP535.js|assets/references-import-DRqzxx-R.js|assets/sheets-import-ui-CN8V7Qjh.js|assets/sync-codec-worker-lvHeOkKO.js|assets/xlsx-Uhf_8k_6.js|assets/xlsx-export-CUUM1gkR.js|testing-workbook-version.json|game-character-v557-1795598713397";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-J8AVSSPP.css","./assets/photo-ui-Cxx_r0Kn.css","./assets/main-Bc3DfHYS.css","./assets/comparison-YiDMj_iB.js","./assets/main-DK-4T4EZ.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-Dyks4WhA.js","./assets/photo-ui-pG6M4OZp.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-l0Yp9AXi.js","./assets/github-snapshots-D9pBsjJE.js","./assets/navigation-ui-Da8kadVI.js","./assets/references-import-DRqzxx-R.js","./assets/sheets-import-ui-CN8V7Qjh.js","./assets/xlsx-Uhf_8k_6.js","./assets/master-import-BE0Qu269.js","./assets/meals-import-CNH85Mam.js","./assets/xlsx-export-CUUM1gkR.js","./assets/ingredients-import-CT3ScQQ8.js","./assets/sync-codec-worker-lvHeOkKO.js"];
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
  if(event.request.mode==='navigate'||['./testing-workbook.json','./testing-workbook-version.json'].some(file=>new URL(event.request.url).pathname===new URL(file,self.registration.scope).pathname)){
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
