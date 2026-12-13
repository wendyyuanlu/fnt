
const CACHE='fnt-shell-'+"assets/comparison-C2lD-blj.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-BZPA_IeR.js|assets/github-snapshots-ugEe-AZ9.js|assets/ingredients-import-OsQ95nGW.js|assets/main-BD-Pta3c.css|assets/main-Bc3DfHYS.css|assets/main-D0f3mnXh.js|assets/main-DwixV-pY.js|assets/master-import-C_YZTKbe.js|assets/meals-import-CtrJFd6m.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-fIONS-Zk.js|assets/photo-ui-BAdntisW.css|assets/photo-ui-DV__zUqW.js|assets/preload-helper-B3yvP535.js|assets/references-import-naku6vjV.js|assets/sheets-import-ui-C3sPHOYW.js|assets/sync-codec-worker-DpUyyBpT.js|assets/xlsx-export-CmBMrN5T.js|assets/xlsx-n8Uvp8Pq.js|testing-workbook-version.json|master-6047-reheat-a390df470c89c300";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-BD-Pta3c.css","./assets/photo-ui-BAdntisW.css","./assets/main-Bc3DfHYS.css","./assets/comparison-C2lD-blj.js","./assets/main-DwixV-pY.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-BZPA_IeR.js","./assets/photo-ui-DV__zUqW.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-D0f3mnXh.js","./assets/github-snapshots-ugEe-AZ9.js","./assets/navigation-ui-fIONS-Zk.js","./assets/references-import-naku6vjV.js","./assets/sheets-import-ui-C3sPHOYW.js","./assets/xlsx-n8Uvp8Pq.js","./assets/master-import-C_YZTKbe.js","./assets/meals-import-CtrJFd6m.js","./assets/xlsx-export-CmBMrN5T.js","./assets/ingredients-import-OsQ95nGW.js","./assets/sync-codec-worker-DpUyyBpT.js"];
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
