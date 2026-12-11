
const CACHE='fnt-shell-'+"assets/comparison-CVikMEla.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-BLaud-IB.js|assets/github-snapshots-CknMhKgO.js|assets/ingredients-import-3_2OcA4c.js|assets/main-Bc3DfHYS.css|assets/main-D9pbIRl8.js|assets/main-DJIQlsqy.css|assets/main-Dw8dwZ1d.js|assets/master-import-deG0Hksp.js|assets/meals-import-LGBa7291.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-DROslIaF.js|assets/photo-ui-627NT1ja.js|assets/photo-ui-CwOoFFdH.css|assets/preload-helper-B3yvP535.js|assets/references-import-CdGM9PfV.js|assets/sheets-import-ui-Cr3dxdWM.js|assets/sync-codec-worker-DDg7n4Rr.js|assets/xlsx-CqIa7Q5C.js|assets/xlsx-export-DYMFd1CQ.js|testing-workbook-version.json|cooking-full-f337f332-source9-20261205-2";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-DJIQlsqy.css","./assets/photo-ui-CwOoFFdH.css","./assets/main-Bc3DfHYS.css","./assets/comparison-CVikMEla.js","./assets/main-Dw8dwZ1d.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-BLaud-IB.js","./assets/photo-ui-627NT1ja.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-D9pbIRl8.js","./assets/github-snapshots-CknMhKgO.js","./assets/navigation-ui-DROslIaF.js","./assets/references-import-CdGM9PfV.js","./assets/sheets-import-ui-Cr3dxdWM.js","./assets/xlsx-CqIa7Q5C.js","./assets/master-import-deG0Hksp.js","./assets/meals-import-LGBa7291.js","./assets/xlsx-export-DYMFd1CQ.js","./assets/ingredients-import-3_2OcA4c.js","./assets/sync-codec-worker-DDg7n4Rr.js"];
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
