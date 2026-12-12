
const CACHE='fnt-shell-'+"assets/comparison-9gwslauk.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-DJEh41DH.js|assets/github-snapshots-5hD_XVxb.js|assets/ingredients-import-Bdf3VdSx.js|assets/main-Bc3DfHYS.css|assets/main-Bo1MNK1t.js|assets/main-CysLz6cr.css|assets/main-WvTynxIp.js|assets/master-import-C5hb02Ir.js|assets/meals-import-B1VvuhQS.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-Bjpxhwcz.js|assets/photo-ui-BAdntisW.css|assets/photo-ui-C1GId15h.js|assets/preload-helper-B3yvP535.js|assets/references-import-IulPUB8m.js|assets/sheets-import-ui-CmRa3JRr.js|assets/sync-codec-worker-DpUyyBpT.js|assets/xlsx-3dt-ohPT.js|assets/xlsx-export-DqRt0azS.js|testing-workbook-version.json|master-6047-reheat-a390df470c89c300";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-CysLz6cr.css","./assets/photo-ui-BAdntisW.css","./assets/main-Bc3DfHYS.css","./assets/comparison-9gwslauk.js","./assets/main-WvTynxIp.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-DJEh41DH.js","./assets/photo-ui-C1GId15h.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-Bo1MNK1t.js","./assets/github-snapshots-5hD_XVxb.js","./assets/navigation-ui-Bjpxhwcz.js","./assets/references-import-IulPUB8m.js","./assets/sheets-import-ui-CmRa3JRr.js","./assets/xlsx-3dt-ohPT.js","./assets/master-import-C5hb02Ir.js","./assets/meals-import-B1VvuhQS.js","./assets/xlsx-export-DqRt0azS.js","./assets/ingredients-import-Bdf3VdSx.js","./assets/sync-codec-worker-DpUyyBpT.js"];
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
