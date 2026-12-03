
const CACHE='fnt-shell-'+"assets/comparison-CzsK2wrM.js|assets/comparison-J8AVSSPP.css|assets/featureComparison-DG1GTfX4.js|assets/github-snapshots-D8OrqHqh.js|assets/ingredients-import-MeoOeDMM.js|assets/main-Bc3DfHYS.css|assets/main-BoR_z4TA.js|assets/main-BuVElEvv.js|assets/master-import-D50_hkfs.js|assets/meals-import-C0-DWiIB.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-CpCmVu5n.js|assets/photo-ui-CNv9fn3Q.js|assets/photo-ui-Cxx_r0Kn.css|assets/preload-helper-B3yvP535.js|assets/references-import-DtbGuTs3.js|assets/sheets-import-ui-8yJEUlRI.js|assets/sync-codec-worker-BDqIdBeT.js|assets/xlsx-BG_uv0ir.js|assets/xlsx-export-DffG0FWL.js|testing-workbook-version.json|game-character-v557-1795598713397";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-J8AVSSPP.css","./assets/photo-ui-Cxx_r0Kn.css","./assets/main-Bc3DfHYS.css","./assets/comparison-CzsK2wrM.js","./assets/main-BuVElEvv.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-DG1GTfX4.js","./assets/photo-ui-CNv9fn3Q.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-BoR_z4TA.js","./assets/github-snapshots-D8OrqHqh.js","./assets/navigation-ui-CpCmVu5n.js","./assets/references-import-DtbGuTs3.js","./assets/sheets-import-ui-8yJEUlRI.js","./assets/xlsx-BG_uv0ir.js","./assets/master-import-D50_hkfs.js","./assets/meals-import-C0-DWiIB.js","./assets/xlsx-export-DffG0FWL.js","./assets/ingredients-import-MeoOeDMM.js","./assets/sync-codec-worker-BDqIdBeT.js"];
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
