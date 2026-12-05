
const CACHE='fnt-shell-'+"assets/comparison-BHQnca96.js|assets/comparison-J8AVSSPP.css|assets/featureComparison-BosuMyl6.js|assets/github-snapshots-CxS6FrpI.js|assets/ingredients-import-BBikZUFT.js|assets/main-Bc3DfHYS.css|assets/main-BwH1yWds.js|assets/main-Dege4LWY.js|assets/master-import-Di8CoUDF.js|assets/meals-import-Bk8yNYCG.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-Dk-ju24s.js|assets/photo-ui-BESujqdp.js|assets/photo-ui-BObcx1TY.css|assets/preload-helper-B3yvP535.js|assets/references-import-_pYTdjL6.js|assets/sheets-import-ui-DiX3u-Vh.js|assets/sync-codec-worker-Ckz8fcbU.js|assets/xlsx-C7wfApy8.js|assets/xlsx-export-CKXCPgi_.js|testing-workbook-version.json|game-character-v557-1795598713397";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-J8AVSSPP.css","./assets/photo-ui-BObcx1TY.css","./assets/main-Bc3DfHYS.css","./assets/comparison-BHQnca96.js","./assets/main-Dege4LWY.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-BosuMyl6.js","./assets/photo-ui-BESujqdp.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-BwH1yWds.js","./assets/github-snapshots-CxS6FrpI.js","./assets/navigation-ui-Dk-ju24s.js","./assets/references-import-_pYTdjL6.js","./assets/sheets-import-ui-DiX3u-Vh.js","./assets/xlsx-C7wfApy8.js","./assets/master-import-Di8CoUDF.js","./assets/meals-import-Bk8yNYCG.js","./assets/xlsx-export-CKXCPgi_.js","./assets/ingredients-import-BBikZUFT.js","./assets/sync-codec-worker-Ckz8fcbU.js"];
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
