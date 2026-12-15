
const CACHE='fnt-shell-'+"assets/comparison-CQGPTG32.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-Clxt5fSH.js|assets/github-snapshots-BKAWmLWJ.js|assets/ingredients-import-DLCougGl.js|assets/main-Bc3DfHYS.css|assets/main-Ca0X6Ofo.css|assets/main-L3HfU9Nv.js|assets/main-j7mskSF-.js|assets/master-import-BDtWEs_c.js|assets/meals-import-jv9NIXh4.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-BluA_tIB.js|assets/photo-ui-BCGuW38p.js|assets/photo-ui-DZ5IT93s.css|assets/preload-helper-B3yvP535.js|assets/references-import-B5oCTpMi.js|assets/sheets-import-ui-DwjK4dhf.js|assets/sync-codec-worker-DII-7EVV.js|assets/xlsx-BLeCC57P.js|assets/xlsx-export-CxDH4UsJ.js|testing-workbook-version.json|master-6047-reheat-a390df470c89c300";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-Ca0X6Ofo.css","./assets/photo-ui-DZ5IT93s.css","./assets/main-Bc3DfHYS.css","./assets/comparison-CQGPTG32.js","./assets/main-j7mskSF-.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-Clxt5fSH.js","./assets/photo-ui-BCGuW38p.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-L3HfU9Nv.js","./assets/github-snapshots-BKAWmLWJ.js","./assets/navigation-ui-BluA_tIB.js","./assets/references-import-B5oCTpMi.js","./assets/sheets-import-ui-DwjK4dhf.js","./assets/xlsx-BLeCC57P.js","./assets/master-import-BDtWEs_c.js","./assets/meals-import-jv9NIXh4.js","./assets/xlsx-export-CxDH4UsJ.js","./assets/ingredients-import-DLCougGl.js","./assets/sync-codec-worker-DII-7EVV.js"];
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
