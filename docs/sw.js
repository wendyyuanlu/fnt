
const CACHE='fnt-shell-'+"assets/comparison-IkF-cGnB.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-BHA-Sfo1.js|assets/github-snapshots-CsSdwaWV.js|assets/ingredients-import-BAXFLcZH.js|assets/main-BD-Pta3c.css|assets/main-BEDNQUGQ.js|assets/main-Bc3DfHYS.css|assets/main-BqDVrYmr.js|assets/master-import-Du8Gc04N.js|assets/meals-import-Dhf_-2_9.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-DeQgV6yU.js|assets/photo-ui-BAdntisW.css|assets/photo-ui-CeKvqP-2.js|assets/preload-helper-B3yvP535.js|assets/references-import-C9UvI7X1.js|assets/sheets-import-ui-DMHYF6Hn.js|assets/sync-codec-worker-DpUyyBpT.js|assets/xlsx-CitJ0neJ.js|assets/xlsx-export-DZ7WhxPj.js|testing-workbook-version.json|master-6047-reheat-a390df470c89c300";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-BD-Pta3c.css","./assets/photo-ui-BAdntisW.css","./assets/main-Bc3DfHYS.css","./assets/comparison-IkF-cGnB.js","./assets/main-BqDVrYmr.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-BHA-Sfo1.js","./assets/photo-ui-CeKvqP-2.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-BEDNQUGQ.js","./assets/github-snapshots-CsSdwaWV.js","./assets/navigation-ui-DeQgV6yU.js","./assets/references-import-C9UvI7X1.js","./assets/sheets-import-ui-DMHYF6Hn.js","./assets/xlsx-CitJ0neJ.js","./assets/master-import-Du8Gc04N.js","./assets/meals-import-Dhf_-2_9.js","./assets/xlsx-export-DZ7WhxPj.js","./assets/ingredients-import-BAXFLcZH.js","./assets/sync-codec-worker-DpUyyBpT.js"];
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
