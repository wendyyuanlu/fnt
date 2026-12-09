
const CACHE='fnt-shell-'+"assets/comparison-Me7W1cuU.css|assets/comparison-fvelxpml.js|assets/featureComparison-CukAZIRZ.js|assets/github-snapshots-DBlc6SMu.js|assets/ingredients-import-DflcLERe.js|assets/main-0JOsgtZA.js|assets/main-Bc3DfHYS.css|assets/main-CsDrk8yo.js|assets/main-DJIQlsqy.css|assets/master-import-DHOCKc8B.js|assets/meals-import-uK1mILI8.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-BA-us-ii.js|assets/photo-ui-DDXBKucc.js|assets/photo-ui-PO35IgAc.css|assets/preload-helper-B3yvP535.js|assets/references-import-CPxn6cjy.js|assets/sheets-import-ui-BeWK2TdG.js|assets/sync-codec-worker-BIh3DCqz.js|assets/xlsx-export-B0qzIoMB.js|assets/xlsx-wL6N6-uu.js|testing-workbook-version.json|cooking-full-f337f332-source9-20261205-2";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-Me7W1cuU.css","./assets/main-DJIQlsqy.css","./assets/photo-ui-PO35IgAc.css","./assets/main-Bc3DfHYS.css","./assets/comparison-fvelxpml.js","./assets/main-CsDrk8yo.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-CukAZIRZ.js","./assets/photo-ui-DDXBKucc.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-0JOsgtZA.js","./assets/github-snapshots-DBlc6SMu.js","./assets/navigation-ui-BA-us-ii.js","./assets/references-import-CPxn6cjy.js","./assets/sheets-import-ui-BeWK2TdG.js","./assets/xlsx-wL6N6-uu.js","./assets/master-import-DHOCKc8B.js","./assets/meals-import-uK1mILI8.js","./assets/xlsx-export-B0qzIoMB.js","./assets/ingredients-import-DflcLERe.js","./assets/sync-codec-worker-BIh3DCqz.js"];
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
