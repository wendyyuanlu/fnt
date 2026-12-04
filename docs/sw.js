
const CACHE='fnt-shell-'+"assets/comparison-CdZZdDE-.js|assets/comparison-J8AVSSPP.css|assets/featureComparison-BQWgKp70.js|assets/github-snapshots-cICwBrX5.js|assets/ingredients-import-DbFiv4pl.js|assets/main-B6o0eIxW.js|assets/main-Bc3DfHYS.css|assets/main-BeQeFGVa.js|assets/master-import-DoG5ky0V.js|assets/meals-import-D3GiQFil.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-Dg2an9ah.js|assets/photo-ui-CIuqq0Vz.js|assets/photo-ui-Cxx_r0Kn.css|assets/preload-helper-B3yvP535.js|assets/references-import-C5SE-wM_.js|assets/sheets-import-ui-C7rbUMUg.js|assets/sync-codec-worker-YVLe6kYJ.js|assets/xlsx-CCp1yi3k.js|assets/xlsx-export-Dlbxs1BC.js|testing-workbook-version.json|game-character-v557-1795598713397";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-J8AVSSPP.css","./assets/photo-ui-Cxx_r0Kn.css","./assets/main-Bc3DfHYS.css","./assets/comparison-CdZZdDE-.js","./assets/main-BeQeFGVa.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-BQWgKp70.js","./assets/photo-ui-CIuqq0Vz.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-B6o0eIxW.js","./assets/github-snapshots-cICwBrX5.js","./assets/navigation-ui-Dg2an9ah.js","./assets/references-import-C5SE-wM_.js","./assets/sheets-import-ui-C7rbUMUg.js","./assets/xlsx-CCp1yi3k.js","./assets/master-import-DoG5ky0V.js","./assets/meals-import-D3GiQFil.js","./assets/xlsx-export-Dlbxs1BC.js","./assets/ingredients-import-DbFiv4pl.js","./assets/sync-codec-worker-YVLe6kYJ.js"];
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
