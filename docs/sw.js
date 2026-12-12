
const CACHE='fnt-shell-'+"assets/comparison-BjqUs0SD.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-B2C8w47z.js|assets/github-snapshots-D25hVX7J.js|assets/ingredients-import-C8Lt0o21.js|assets/main-Bc3DfHYS.css|assets/main-_AIVq3Fm.js|assets/main-rJJGPBuc.js|assets/main-xkU-k9Bl.css|assets/master-import-DWZC97vp.js|assets/meals-import-Dbi3PPgQ.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-BJ81rPzK.js|assets/photo-ui-BLNkgITw.js|assets/photo-ui-CwOoFFdH.css|assets/preload-helper-B3yvP535.js|assets/references-import-DT4mZcCI.js|assets/sheets-import-ui-C-ZOHlWr.js|assets/sync-codec-worker-DpUyyBpT.js|assets/xlsx-export-1xODPL8v.js|assets/xlsx-z7sS8Pfy.js|testing-workbook-version.json|master-6047-reheat-a390df470c89c300";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-xkU-k9Bl.css","./assets/photo-ui-CwOoFFdH.css","./assets/main-Bc3DfHYS.css","./assets/comparison-BjqUs0SD.js","./assets/main-_AIVq3Fm.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-B2C8w47z.js","./assets/photo-ui-BLNkgITw.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-rJJGPBuc.js","./assets/github-snapshots-D25hVX7J.js","./assets/navigation-ui-BJ81rPzK.js","./assets/references-import-DT4mZcCI.js","./assets/sheets-import-ui-C-ZOHlWr.js","./assets/xlsx-z7sS8Pfy.js","./assets/master-import-DWZC97vp.js","./assets/meals-import-Dbi3PPgQ.js","./assets/xlsx-export-1xODPL8v.js","./assets/ingredients-import-C8Lt0o21.js","./assets/sync-codec-worker-DpUyyBpT.js"];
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
