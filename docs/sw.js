
const CACHE='fnt-shell-'+"assets/comparison-D9zH_kzj.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-h8PoXtWJ.js|assets/github-snapshots-DL1LTA6q.js|assets/ingredients-import-BtltsLPP.js|assets/main-BVpgdify.js|assets/main-Bc3DfHYS.css|assets/main-C7DgcxYs.js|assets/main-xkU-k9Bl.css|assets/master-import-DLDeDUSB.js|assets/meals-import-Cyn9jtKT.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-DB-TRbfx.js|assets/photo-ui-CwOoFFdH.css|assets/photo-ui-DYjlaggz.js|assets/preload-helper-B3yvP535.js|assets/references-import-BrwVQ_jO.js|assets/sheets-import-ui-DTOQ0Tea.js|assets/sync-codec-worker-D9A61Q2B.js|assets/xlsx-KZiTMdqv.js|assets/xlsx-export-DBv244Dg.js|testing-workbook-version.json|master-6047-reheat-a390df470c89c300";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-xkU-k9Bl.css","./assets/photo-ui-CwOoFFdH.css","./assets/main-Bc3DfHYS.css","./assets/comparison-D9zH_kzj.js","./assets/main-BVpgdify.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-h8PoXtWJ.js","./assets/photo-ui-DYjlaggz.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-C7DgcxYs.js","./assets/github-snapshots-DL1LTA6q.js","./assets/navigation-ui-DB-TRbfx.js","./assets/references-import-BrwVQ_jO.js","./assets/sheets-import-ui-DTOQ0Tea.js","./assets/xlsx-KZiTMdqv.js","./assets/master-import-DLDeDUSB.js","./assets/meals-import-Cyn9jtKT.js","./assets/xlsx-export-DBv244Dg.js","./assets/ingredients-import-BtltsLPP.js","./assets/sync-codec-worker-D9A61Q2B.js"];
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
