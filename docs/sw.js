
const CACHE='fnt-shell-'+"assets/comparison-Bdh2Ynh0.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-BFYSQPYM.js|assets/github-snapshots-qUoUKge6.js|assets/ingredients-import-Bu3k-EtL.js|assets/main-BbCuc_Tw.js|assets/main-Bc3DfHYS.css|assets/main-Ca0X6Ofo.css|assets/main-ClZbhGgR.js|assets/master-import-0lmFTB3w.js|assets/meals-import-CHsdmbIB.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-C7Pen_R4.js|assets/photo-ui-Bio55687.css|assets/photo-ui-DYK49ZgI.js|assets/preload-helper-B3yvP535.js|assets/references-import-AeCqZARl.js|assets/sheets-import-ui-DJFq6M0O.js|assets/sync-codec-worker-Dz8gTnn9.js|assets/xlsx-6izw422t.js|assets/xlsx-export-D3IBLMuc.js|testing-workbook-version.json|master-6047-reheat-a390df470c89c300";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-Ca0X6Ofo.css","./assets/photo-ui-Bio55687.css","./assets/main-Bc3DfHYS.css","./assets/comparison-Bdh2Ynh0.js","./assets/main-BbCuc_Tw.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-BFYSQPYM.js","./assets/photo-ui-DYK49ZgI.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-ClZbhGgR.js","./assets/github-snapshots-qUoUKge6.js","./assets/navigation-ui-C7Pen_R4.js","./assets/references-import-AeCqZARl.js","./assets/sheets-import-ui-DJFq6M0O.js","./assets/xlsx-6izw422t.js","./assets/master-import-0lmFTB3w.js","./assets/meals-import-CHsdmbIB.js","./assets/xlsx-export-D3IBLMuc.js","./assets/ingredients-import-Bu3k-EtL.js","./assets/sync-codec-worker-Dz8gTnn9.js"];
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
