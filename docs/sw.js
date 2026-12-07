
const CACHE='fnt-shell-'+"assets/comparison-C1QI21SG.js|assets/comparison-J8AVSSPP.css|assets/featureComparison-DFGrLGFS.js|assets/github-snapshots-Dqbq5QGo.js|assets/ingredients-import-C6_qTIfS.js|assets/main-542xlOhY.js|assets/main-B72jJG3k.js|assets/main-Bc3DfHYS.css|assets/main-DJIQlsqy.css|assets/master-import-BcSdoJfV.js|assets/meals-import-BelI_fhs.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-Dx6WJpD7.js|assets/photo-ui-BWqA10q8.css|assets/photo-ui-CHXVCfzd.js|assets/preload-helper-Dp1pzeXC.js|assets/references-import-KEWUt4QS.js|assets/sheets-import-ui-C6SeNxF_.js|assets/sync-codec-worker-CfIP5S9s.js|assets/xlsx-B2moVUNx.js|assets/xlsx-export-EaMaq_mW.js|testing-workbook-version.json|cooking-full-f337f332-source9-20261205-2";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-J8AVSSPP.css","./assets/main-DJIQlsqy.css","./assets/photo-ui-BWqA10q8.css","./assets/main-Bc3DfHYS.css","./assets/comparison-C1QI21SG.js","./assets/main-B72jJG3k.js","./assets/preload-helper-Dp1pzeXC.js","./assets/featureComparison-DFGrLGFS.js","./assets/photo-ui-CHXVCfzd.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-542xlOhY.js","./assets/github-snapshots-Dqbq5QGo.js","./assets/navigation-ui-Dx6WJpD7.js","./assets/references-import-KEWUt4QS.js","./assets/sheets-import-ui-C6SeNxF_.js","./assets/xlsx-B2moVUNx.js","./assets/master-import-BcSdoJfV.js","./assets/meals-import-BelI_fhs.js","./assets/xlsx-export-EaMaq_mW.js","./assets/ingredients-import-C6_qTIfS.js","./assets/sync-codec-worker-CfIP5S9s.js"];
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
