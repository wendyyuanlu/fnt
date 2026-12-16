
const CACHE='fnt-shell-'+"assets/comparison-BfNVV82W.js|assets/comparison-jMWUgsZ4.css|assets/featureComparison-CHZzHhXA.js|assets/github-snapshots-Bhx8ysV3.js|assets/ingredients-import-BTSg2uZU.js|assets/main-Bc2enO0z.css|assets/main-Bc3DfHYS.css|assets/main-DXLJdG04.js|assets/main-XKFXvZt7.js|assets/master-import-B4y70n1t.js|assets/meals-import-DQNH8jMT.js|assets/modulepreload-polyfill-B5Qt9EMX.js|assets/navigation-ui-BvE-6fQk.js|assets/photo-ui-13iFcsKU.js|assets/photo-ui-Y-9W2As-.css|assets/preload-helper-B3yvP535.js|assets/references-import-BmhKVKa-.js|assets/sheets-import-ui-6c0sCvtd.js|assets/sync-codec-worker-B2W-dv0d.js|assets/xlsx-BkacCGnm.js|assets/xlsx-export-CYVaVTA1.js|testing-workbook-version.json|master-6047-reheat-a390df470c89c300";
const FILES=["./","./index.html","./comparison.html","./prototypes/comparison/feature-preview.html","./icon.svg","./manifest.webmanifest","./testing-workbook-version.json","./assets/comparison-jMWUgsZ4.css","./assets/main-Bc2enO0z.css","./assets/photo-ui-Y-9W2As-.css","./assets/main-Bc3DfHYS.css","./assets/comparison-BfNVV82W.js","./assets/main-DXLJdG04.js","./assets/preload-helper-B3yvP535.js","./assets/featureComparison-CHZzHhXA.js","./assets/photo-ui-13iFcsKU.js","./assets/modulepreload-polyfill-B5Qt9EMX.js","./assets/main-XKFXvZt7.js","./assets/github-snapshots-Bhx8ysV3.js","./assets/navigation-ui-BvE-6fQk.js","./assets/references-import-BmhKVKa-.js","./assets/sheets-import-ui-6c0sCvtd.js","./assets/xlsx-BkacCGnm.js","./assets/master-import-B4y70n1t.js","./assets/meals-import-DQNH8jMT.js","./assets/xlsx-export-CYVaVTA1.js","./assets/ingredients-import-BTSg2uZU.js","./assets/sync-codec-worker-B2W-dv0d.js"];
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
