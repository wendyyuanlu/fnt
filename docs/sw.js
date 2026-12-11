
const CACHE='fnt-shell-'+"assets/comparison-DEQzXwC5.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-B67M2hqh.js|assets/github-snapshots-1ZHiQc5x.js|assets/ingredients-import-CD2GGS5w.js|assets/main-B-4h_vSw.js|assets/main-Bc3DfHYS.css|assets/main-C1AO8AmZ.js|assets/main-DJIQlsqy.css|assets/master-import-CnIpluFc.js|assets/meals-import-j0Bn_f1I.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-Cndcps0f.js|assets/photo-ui-B4G5QUD3.js|assets/photo-ui-CwOoFFdH.css|assets/preload-helper-B3yvP535.js|assets/references-import-Cztg94Yb.js|assets/sheets-import-ui-Dk4EE2Jh.js|assets/sync-codec-worker-DYSZI6Aj.js|assets/xlsx-CLzNhNaK.js|assets/xlsx-export-BZuKp2zx.js|testing-workbook-version.json|cooking-full-f337f332-source9-20261205-2";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-DJIQlsqy.css","./assets/photo-ui-CwOoFFdH.css","./assets/main-Bc3DfHYS.css","./assets/comparison-DEQzXwC5.js","./assets/main-B-4h_vSw.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-B67M2hqh.js","./assets/photo-ui-B4G5QUD3.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-C1AO8AmZ.js","./assets/github-snapshots-1ZHiQc5x.js","./assets/navigation-ui-Cndcps0f.js","./assets/references-import-Cztg94Yb.js","./assets/sheets-import-ui-Dk4EE2Jh.js","./assets/xlsx-CLzNhNaK.js","./assets/master-import-CnIpluFc.js","./assets/meals-import-j0Bn_f1I.js","./assets/xlsx-export-BZuKp2zx.js","./assets/ingredients-import-CD2GGS5w.js","./assets/sync-codec-worker-DYSZI6Aj.js"];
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
