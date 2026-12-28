import 'fake-indexeddb/auto';
import {forceCloseDatabase} from 'fake-indexeddb';
import { describe, expect, it,vi } from 'vitest';
import { createDemo, uid } from '../src/model';
import { encode64, Store, SyncConflict, syncGitHub,validateBackup,validateBook,hasPendingContent,pendingContentCount,request, type LocalState,type Backup } from '../src/storage';
import { parseArchive,readArchive,stringifyArchive,unbase64 } from '../src/archive';
import {getHypotheticalStyle} from '../src/hypothetical';
import {captureData,ensureNutritionFlow,newNutritionBatch} from '../src/food-capture';
import {newConverterState} from '../src/nutrition-converter';
import {decodePhotoArchives,inspectPhoto} from '../src/food-photos';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {ingredientLinksFixture} from './ingredient-links-fixture';
import {meals} from '../src/ingredient-relationships';
import {saveIngredientLinks} from '../src/ingredient-links';
import {saveMealIngredient} from '../src/meal-ingredient';

describe('recoverable local storage',()=>{
  it('compacts the producer Type-map journal without changing pending IDs, field maps or links',async()=>{
    const name=uid(),store=await Store.open(name),book=ingredientLinksFixture(12,true);
    try{
      const first=await store.save(book,0,'Initial ingredients'),c=meals(book),[meal,base,row]=c.table.rows;
      saveIngredientLinks(book,base,[{base,row,ratio:.5}]);
      saveMealIngredient(book,meal,'Invented typed prepared soup',500);
      book.revision=1;
      const expected=structuredClone(book);
      const journal=await store.saveChanges(book.id,book.revision,first.version,'Typed ingredient links',[
        {patch:[
          {path:['ingredientRelationships'],exists:true,value:book.ingredientRelationships},
          {path:['sheets'],exists:true,value:book.sheets},
          {path:['tables'],exists:true,value:book.tables},
        ]},
      ],{undo:[],redo:[]});
      const compacted=await store.compact(journal.version,'Synthetic Type-map recovery');
      expect(compacted?.version).toBe(journal.version);
      expect(compacted?.pending).toEqual(journal.pending);
      expect(compacted?.book).toEqual(expected);
      expect(await store.load()).toEqual(compacted);
      expect((await store.history()).find(entry=>entry.label==='Synthetic Type-map recovery')?.book).toEqual(expected);
      store.close();
      const reopened=await Store.open(name);
      try{expect(await reopened.load()).toEqual(compacted);}finally{reopened.close();}
    }finally{store.close();}
  });
  it('detects an unexpected close immediately and verifies the same database before clearing its availability warning',async()=>{
    const name=uid(),opens=vi.spyOn(indexedDB,'open'),store=await Store.open(name),db=opens.mock.results[0].value.result,book=createDemo(),data=captureData(book);
    opens.mockRestore();
    data.builder=newNutritionBatch(book,[],'Captured request survives interruption');
    data.builder.generated=true;data.builder.prompt='GENERATED_REQUEST_SENTINEL';data.builderRequest=data.builder.id;
    data.converter={...newConverterState(data.builder.id),raw:'Returned response retained'};
    data.requestHistory=[{id:data.builder.id,batch:structuredClone(data.builder),converter:structuredClone(data.converter)}];
    const first=await store.save(book,0,'Generated request'),before=structuredClone(book);book.title='Renamed after generated request';
    const undoHistory={undo:[structuralUndo(before,book)],redo:[]},saved=await store.save(book,first.version,'Rename workbook',false,undefined,{undoHistory}),events:(string|undefined)[]=[];
    await store.checkpoint('Captured request recovery',book);
    const history=await store.history();
    const disconnected=new Promise<void>(resolve=>db.addEventListener('close',()=>resolve(),{once:true}));
    store.onConnectionChange=()=>events.push(store.connectionError?.message);
    try{
      forceCloseDatabase(db);
      await disconnected;
      expect(store.connectionError?.message).toContain('connection interrupted');
      await store.checkAvailability();
      expect(store.connectionError).toBeUndefined();expect(events).toHaveLength(2);expect(events[1]).toBeUndefined();
      expect(await store.load()).toEqual(saved);expect(await store.history()).toEqual(history);
      const restoredUndo=await store.undoHistory(saved.version,book.id);expect(restoredUndo).toEqual(undoHistory);
      expect(applyUndo(saved.book,restoredUndo!.undo[0]).book).toEqual(before);
    }finally{store.close();}
  });
  it('does not trust or overwrite a recreated same-name database even if its workbook version matches',async()=>{
    const name=uid(),store=await Store.open(name),saved=await store.save(createDemo(),0,'Original request');
    await request(indexedDB.deleteDatabase(name));
    const replacement=await Store.open(name),book=createDemo();book.title='Independent replacement must survive';
    const other=await replacement.save(book,0,'Replacement edit');
    try{
      expect(other.version).toBe(saved.version);
      await expect(store.load()).rejects.toThrow('database was replaced');
      await expect(store.save(saved.book,saved.version,'Must not overwrite replacement')).rejects.toThrow('database was replaced');
      expect(store.connectionError?.message).toContain('database was replaced');
      expect(await replacement.load()).toEqual(other);
    }finally{replacement.close();store.close();}
  });
  it('reports database removal before any further edit and never creates an empty substitute',async()=>{
    const name=uid(),store=await Store.open(name),saved=await store.save(createDemo(),0,'Keep original memory');
    try{
      await request(indexedDB.deleteDatabase(name));
      expect(store.connectionError?.message).toContain('connection interrupted');
      await expect(store.checkAvailability()).rejects.toThrow('A new empty database was not substituted');
      expect(store.connectionError?.message).toContain('A new empty database was not substituted');
      expect((await indexedDB.databases()).some(database=>database.name===name)).toBe(false);
      expect(saved.pending[0].label).toBe('Keep original memory');
    }finally{store.close();}
  });
  it('distinguishes a lower-version replacement from an absent database and never upgrades it on reconnect',async()=>{
    const name=uid(),store=await Store.open(name),saved=await store.save(createDemo(),0,'Original request');
    await request(indexedDB.deleteDatabase(name));
    const opening=indexedDB.open(name,1);
    opening.onupgradeneeded=()=>{
      const state=opening.result.createObjectStore('state');state.put(saved,'current');
      for(const name of ['history','originals','photos'])opening.result.createObjectStore(name,{keyPath:'id'});
    };
    const replacement=await request(opening);replacement.close();
    try{
      await expect(store.load()).rejects.toThrow('existing local database version changed');
      const retained=await request(indexedDB.open(name,1));
      try{
        expect(retained.version).toBe(1);
        expect(await request(retained.transaction('state').objectStore('state').get('current'))).toEqual(saved);
      }finally{retained.close();}
    }finally{store.close();}
  });
  it('adds a legacy database identity without changing workbook revisions, pending operations or captured reviews',async()=>{
    const name=uid(),first=await Store.open(name),saved=await first.save(createDemo(),0,'Legacy pending request');
    await first.checkpoint('Legacy recovery',saved.book);const history=await first.history();first.close();
    const db=await request(indexedDB.open(name));
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('state','readwrite');tx.objectStore('state').delete('storage:identity');
      tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
    });db.close();
    const opens=vi.spyOn(indexedDB,'open'),store=await Store.open(name),connection=opens.mock.results[0].value.result;
    opens.mockRestore();
    try{
      expect(await store.load()).toEqual(saved);expect(await store.history()).toEqual(history);
      const other=await Store.open(name);try{await other.checkAvailability();expect(await other.load()).toEqual(saved);}finally{other.close();}
      forceCloseDatabase(connection);
      await store.checkAvailability();expect(await store.load()).toEqual(saved);
    }finally{store.close();}
  });
  it('saves all published original archives atomically with the identity-backed workbook',async()=>{
    const store=await Store.open(uid()),book=createDemo(),originals=[{id:'full-original-a',name:'First.xlsx',data:'AQID'},{id:'full-original-b',name:'Second.xlsx',data:'BAUG'}];
    book.importReport={originalId:originals[0].id,entries:[],formulaCount:0,unsupported:{}};
    try{
      const saved=await store.save(book,0,'Load published testing workbook',false,undefined,{originals,localOnly:true,publishedSnapshot:'full-source'});
      expect((await store.load())!.book).toEqual(book);expect(saved.publishedSnapshot).toBe('full-source');
      expect((await store.originals()).sort((a,b)=>a.id.localeCompare(b.id))).toEqual(originals);
      expect((await store.backup(saved)).originals).toEqual(expect.arrayContaining(originals));
    }finally{store.close();}
  });
  it('rolls back a published workbook and checkpoint when an original identity conflicts with recovery bytes',async()=>{
    const store=await Store.open(uid()),original={id:'recovery-original',name:'Reference.xlsx',data:'AQID'},before=await store.save(createDemo(),0,'Existing workbook',false,original);
    const incoming=createDemo();incoming.title='Must not replace current';incoming.importReport={originalId:original.id,entries:[],formulaCount:0,unsupported:{}};
    try{
      await expect(store.save(incoming,before.version,'Load published testing workbook',true,undefined,{originals:[{...original,data:'BAUG'}],localOnly:true})).rejects.toThrow('conflicts with an existing recovery original');
      expect(await store.load()).toEqual(before);expect(await store.originals()).toEqual([original]);expect(await store.history()).toEqual([]);
    }finally{store.close();}
  });
  it('rolls back supplied photo bytes and retired sync flags with a conflicting published original',async()=>{
    const store=await Store.open(uid()),original={id:'mixed-original',name:'Reference.xlsx',data:'AQID'},before=await store.save(createDemo(),0,'Before mixed publication',false,original),bytes=new Uint8Array(unbase64('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=')),photo=await inspectPhoto('mixed-photo',new Blob([bytes],{type:'image/png'})),incoming=createDemo();
    incoming.importReport={originalId:original.id,entries:[],formulaCount:0,unsupported:{}};captureData(incoming).photos.push({id:photo.id,name:'Pixel.png',date:46000,mime:photo.mime,bytes:photo.bytes,digest:photo.digest});
    try{
      const flagged=await store.metadata(before.version,state=>({...state,syncPaused:true,syncReview:true}));
      await expect(store.save(incoming,flagged.version,'Load published testing workbook',true,undefined,{originals:[{...original,data:'BAUG'}],photos:[photo],localOnly:true,publishedSnapshot:'mixed'})).rejects.toThrow('conflicts with an existing recovery original');
      expect(await store.load()).toEqual(flagged);expect(await store.originals()).toEqual([original]);expect(await store.history()).toEqual([]);await expect(store.photo(photo.id)).rejects.toThrow();
      const saved=await store.save(incoming,flagged.version,'Load published testing workbook',true,undefined,{originals:[original],photos:[photo],localOnly:true,publishedSnapshot:'mixed'});
      expect(saved.syncPaused).toBeUndefined();expect(saved.syncReview).toBeUndefined();expect(new Uint8Array(await(await store.photo(photo.id)).blob.arrayBuffer())).toEqual(bytes);
    }finally{store.close();}
  });
  it('reopens the same existing database once for concurrent reads after its connection closes',async()=>{
    const name=uid(),initial=await Store.open(name),saved=await initial.save(createDemo(),0,'Preserve pending edit');
    await initial.rememberComparisonDeviceName('Retained phone');initial.close();
    const db=await request(indexedDB.open(name)),store=new Store(db);db.close();
    const opens=vi.spyOn(indexedDB,'open');
    try{
      const [loaded,device,originals]=await Promise.all([store.load(),store.comparisonDeviceName(),store.originals()]);
      expect(loaded).toEqual(saved);expect(device).toBe('Retained phone');expect(originals).toEqual([]);
      expect(opens).toHaveBeenCalledTimes(1);expect(opens).toHaveBeenCalledWith(name,3);
      const next=structuredClone(saved.book);next.title='Newest unsaved memory after close';
      const written=await store.save(next,saved.version,'After reconnection');
      expect((await store.load())!.book.title).toBe(next.title);
      expect(written.pending.filter(item=>item.label==='After reconnection')).toHaveLength(1);
      expect(written.pending).toEqual(expect.arrayContaining(saved.pending));
    }finally{opens.mockRestore();store.close();}
  });
  it('refuses to create an empty replacement if the existing database disappeared while the app remained open',async()=>{
    const name=uid(),db=await request(indexedDB.open(name,2));
    db.close();const store=new Store(db);await request(indexedDB.deleteDatabase(name));
    const opens=vi.spyOn(indexedDB,'open');
    try{
      await expect(store.load()).rejects.toThrow('A new empty database was not substituted');
      const failure=store.connectionError;
      await expect(store.load()).rejects.toBe(failure);
      await expect(store.originals()).rejects.toBe(failure);
      expect(opens).toHaveBeenCalledTimes(1);
      await expect(store.checkAvailability()).rejects.toThrow('A new empty database was not substituted');
      expect(opens).toHaveBeenCalledTimes(2);
      expect((await indexedDB.databases()).some(database=>database.name===name)).toBe(false);
    }finally{opens.mockRestore();store.close();}
  });
  it('does not reopen explicitly closed stores or replay a transaction whose writes failed',async()=>{
    const store=await Store.open(uid()),saved=await store.save(createDemo(),0,'Original pending edit'),opens=vi.spyOn(indexedDB,'open');
    const writes=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(()=>{throw new DOMException('Local write rejected','QuotaExceededError');});
    try{
      await expect(store.save(saved.book,saved.version,'Must not replay')).rejects.toThrow('Local write rejected');
      expect(opens).not.toHaveBeenCalled();writes.mockRestore();
      expect((await store.load())!.pending).toEqual(saved.pending);
      store.close();await expect(store.load()).rejects.toThrow('explicitly closed');
      expect(opens).not.toHaveBeenCalled();
    }finally{writes.mockRestore();opens.mockRestore();store.close();}
  });
  it('refuses incompatible schema upgrades instead of downgrading, reseeding or losing the existing workbook',async()=>{
    const name=uid(),store=await Store.open(name),saved=await store.save(createDemo(),0,'Before external upgrade');
    const newer=await request(indexedDB.open(name,4));
    try{
      await expect(store.load()).rejects.toThrow('could not be reopened');
      expect(await request(newer.transaction('state').objectStore('state').get('current'))).toEqual(saved);
    }finally{newer.close();store.close();}
  });
  it('restores original-free backups without losing local Excel bytes and preserves omission through reload, saves and sync metadata',async()=>{
    const name=uid(),store=await Store.open(name),fresh=await Store.open(uid()),book=createDemo(),original={id:'primary-original',name:'Primary.xlsx',data:btoa('PRIMARY_ORIGINAL')},supporting={id:'supporting-original',name:'Supporting.xlsx',data:btoa('SUPPORTING_ORIGINAL')};
    book.importReport={originalId:original.id,entries:[],formulaCount:0,unsupported:{}};
    book.references=[{id:'supporting-reference',name:'Supporting source',kind:'list',archivedRows:[],origin:{original:supporting.id}}];
    try{
      const first=await store.save(book,0,'Imported parsed data',false,original);
      await store.checkpoint('Supporting original',book,[supporting],true);
      const local=await store.backup(first),backup=await store.backup(first,[],{omitOriginals:true});
      expect(backup.state).toEqual(local.state);expect(backup.originals).toEqual(expect.arrayContaining([{id:original.id,name:original.name,data:'',omitted:true},{id:supporting.id,name:supporting.name,data:'',omitted:true}]));
      expect(local.originals).toEqual(expect.arrayContaining([original,supporting]));
      const restored=await store.restore(backup,first.version);
      await store.syncMetadata(restored.version,{originals:backup.originals});
      expect(await store.originals()).toEqual(expect.arrayContaining([original,supporting]));
      const recovery=await readArchive((await store.history()).find(item=>item.label==='Before backup restore')!.backup!) as Backup;
      expect(recovery.originals).toEqual(expect.arrayContaining([original,supporting]));
      const prior=await fresh.save(createDemo(),0,'Before restore'),copied=await fresh.restore(backup,prior.version);
      expect(copied.book).toEqual(book);expect(copied.pending.map(item=>item.id)).toEqual(expect.arrayContaining(first.pending.map(item=>item.id)));
      const saved=await fresh.save(copied.book,copied.version,'Edit after original-free restore');
      expect((await fresh.backup(saved,[],{exact:true})).originals).toEqual(backup.originals);
      await fresh.checkpoint('Retrieve actual originals',book,[original,supporting],true);
      expect(await fresh.originals()).toEqual(expect.arrayContaining([original,supporting]));
      const reopened=await Store.open(name);
      try{expect(await reopened.originals()).toEqual(expect.arrayContaining([original,supporting]));}finally{reopened.close();}
    }finally{store.close();fresh.close();}
  });
  it('creates exact emergency and current archives without needing unavailable Excel originals, while legacy missing originals remain invalid',async()=>{
    const store=await Store.open(uid()),book=createDemo();
    book.importReport={originalId:'unavailable-primary',entries:[],formulaCount:0,unsupported:{}};
    book.references=[{id:'supporting-reference',name:'Supporting source',kind:'list',archivedRows:[],origin:{original:'unavailable-supporting'}}];
    try{
      const state=await store.save(book,0,'Parsed data without source bytes');
      await expect(store.backup(state,[],{exact:true})).rejects.toThrow('preserved original');
      const exact=await store.backup(state,[],{exact:true,omitOriginals:true}),current=parseArchive(await(await store.fullBackupArchive(state)).blob.text()) as Backup;
      expect(exact.state).toEqual(state);expect(current.state).toEqual(state);expect(current.originals).toEqual(exact.originals);
      expect(exact.originals).toEqual([{id:'unavailable-primary',name:'',data:'',omitted:true},{id:'unavailable-supporting',name:'',data:'',omitted:true}]);
      expect(()=>validateBackup(exact)).not.toThrow();expect(await store.originals()).toEqual([]);
    }finally{store.close();}
  });
  it('validates optional saved column pins and retains them through native archive restore',async()=>{
    const book=createDemo(),store=await Store.open(uid());
    book.sheets[0].columns[1].pinned=true;book.sheets[0].columns[2].pinned=false;
    try{
      expect(()=>validateBook(book)).not.toThrow();
      const state=await store.save(book,0,'Pin columns'),archive=await store.backup(state);
      const restored=parseArchive(stringifyArchive(archive)) as typeof archive;
      validateBackup(restored);
      const saved=await store.restore(restored,state.version);
      expect(saved.book.sheets[0].columns[1].pinned).toBe(true);
      expect(saved.book.sheets[0].columns[2].pinned).toBe(false);
      const invalid=JSON.parse(JSON.stringify(book));invalid.sheets[0].columns[1].pinned='true';
      expect(()=>validateBook(invalid)).toThrow('Invalid pinned column flag');
    }finally{store.close();}
  });
  it('counts content saves without counting or discarding pending table visits',async()=>{
    const store=await Store.open(uid()),book=createDemo();
    try{
      const saved=await store.save(book,0,'Edit cell');
      await store.visit(book.id,book.tables[0].id,0);
      const combined=(await store.load())!,pending=structuredClone(combined.pending);
      expect(combined.pending).toHaveLength(2);
      expect(pendingContentCount(combined)).toBe(1);expect(hasPendingContent(combined)).toBe(true);
      expect(combined.pending).toEqual(pending);
      await store.syncMetadata(saved.version,{acknowledged:saved.pending.map(operation=>operation.id)});
      const navigation=(await store.load())!;
      expect(navigation.pending.map(operation=>operation.label)).toEqual(['Visit table']);
      expect(pendingContentCount(navigation)).toBe(0);expect(hasPendingContent(navigation)).toBe(false);
    }finally{store.close();}
  });
  it('reloads both nutrition flows without merging drafts and validates the nested converter state',async()=>{
    const store=await Store.open(uid()),book=createDemo(),data=captureData(book);
    data.builder=newNutritionBatch(book,[],'Master template');data.converter={...newConverterState(data.builder.id),raw:'Master response'};
    const flow=ensureNutritionFlow(book,'ingredients');
    flow.builder=newNutritionBatch(book,[],'Ingredients template',undefined,'ingredients');
    flow.converter={...newConverterState(flow.builder.id),raw:'Ingredients response'};flow.promptTemplate='Ingredients default';
    try{
      await store.save(book,0,'Separate nutrition flows');
      const restored=(await store.load())!.book;
      expect(restored.foodCapture).toEqual(data);expect(()=>validateBook(restored)).not.toThrow();
      const invalid={...restored,foodCapture:{...data,ingredientNutrition:{...flow,converter:{...flow.converter,schema:-1}}}};
      expect(()=>validateBook(invalid)).toThrow(/converter/i);
    }finally{store.close();}
  });
  it('exact publication backup preserves a captured branch while default backup materializes matching journal and navigation',async()=>{
    const store=await Store.open(uid()),book=createDemo(),table=book.tables[0].id;
    try{
      let state=await store.save(book,0,'Initial',false,{id:'synthetic-original',name:'Original.xlsx',data:'c3ludGhldGlj'});
      state=await store.metadata(state.version,current=>({...current,sync:{owner:'example',repo:'private',branch:'main',path:'book.json'},remoteSha:'captured-sha'}));
      const journal=await store.saveChanges(book.id,book.revision+1,state.version,'Journal title',[{patch:[{path:['title'],exists:true,value:'Durable journal title'}]}],{undo:[],redo:[]});
      const captured={...structuredClone(state),...journal};
      captured.book.title='Independent captured live branch';
      await store.visit(book.id,table,4);
      const before=(await store.load())!,originals=await store.originals(),history=await store.history();
      const ordinary=await store.backup(captured),exact=await store.backup(captured,[],{exact:true});
      expect(ordinary.state.book.title).toBe('Durable journal title');
      expect(ordinary.state.book.tableActivity?.[table].visits).toBe(5);
      expect(ordinary.state.pending.some(operation=>operation.label==='Visit table')).toBe(true);
      expect(exact.state).toEqual(captured);expect(exact.originals).toEqual(originals);
      expect(()=>validateBackup(exact)).not.toThrow();
      expect(await store.load()).toEqual(before);expect(await store.history()).toEqual(history);expect(await store.originals()).toEqual(originals);
    }finally{store.close();}
  });
  it('exact publication backup captures supplied state before asynchronous reads or caller mutation',async()=>{
    const store=await Store.open(uid());
    try{
      const state=await store.save(createDemo(),0,'Initial'),captured=structuredClone(state),expected=structuredClone(captured),options={exact:true};
      const pending=store.backup(captured,[],options);
      captured.book.title='Later live edits';captured.version++;captured.pending[0].label='Later pending label';options.exact=false;
      const archive=await pending;
      expect(archive.state).toEqual(expected);expect(()=>validateBackup(archive)).not.toThrow();
      expect(await store.load()).toEqual(state);
    }finally{store.close();}
  });
  it('exact publication backup captures and validates unsaved photo bytes without writing them to disk',async()=>{
    const store=await Store.open(uid());
    try{
      const state=await store.save(createDemo(),0,'Initial'),captured=structuredClone(state);
      const bytes=new Uint8Array(unbase64('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='));
      const photo=await inspectPhoto('unsaved-photo',new Blob([bytes],{type:'image/png'})),expected={...photo};
      captureData(captured.book).photos.push({id:photo.id,date:45000,name:'Unsaved pixel',mime:photo.mime,bytes:photo.bytes,digest:photo.digest});
      const supplied=[photo],pending=store.backup(captured,supplied,{exact:true});
      photo.digest='0'.repeat(64);photo.blob=new Blob();supplied.length=0;
      const archive=await pending,decoded=await decodePhotoArchives(archive.photos??[]);
      expect(()=>validateBackup(archive)).not.toThrow();expect(archive.missingPhotos).toEqual([]);
      expect(decoded).toHaveLength(1);expect(decoded[0].digest).toBe(expected.digest);
      expect(new Uint8Array(await decoded[0].blob.arrayBuffer())).toEqual(bytes);
      await expect(store.backup(captured,[{...expected,digest:'0'.repeat(64)}],{exact:true})).rejects.toThrow('checksum');
      await expect(store.photo(expected.id)).rejects.toThrow();expect(await store.load()).toEqual(state);
    }finally{store.close();}
  });
  it('continues the same blocked photo-storage upgrade after a legacy tab closes without replacing saved data',async()=>{
    const name=uid(),book=createDemo(),state:LocalState={book,version:7,pending:[{id:uid(),label:'Unsynced synthetic edit',time:'2026-01-01'}],updated:'2026-01-01'};
    const checkpoint={id:uid(),label:'Retained recovery copy',time:'2025-12-31',book:structuredClone(book)};
    const original={id:uid(),name:'Synthetic original.xlsx',data:'c3ludGhldGlj'};
    const legacyRequest=indexedDB.open(name,1);
    legacyRequest.onupgradeneeded=()=>{
      legacyRequest.result.createObjectStore('state');
      legacyRequest.result.createObjectStore('history',{keyPath:'id'});
      legacyRequest.result.createObjectStore('originals',{keyPath:'id'});
    };
    const legacy=await new Promise<IDBDatabase>((resolve,reject)=>{legacyRequest.onsuccess=()=>resolve(legacyRequest.result);legacyRequest.onerror=()=>reject(legacyRequest.error);});
    let store:Store|undefined;
    try{
      const tx=legacy.transaction(['state','history','originals'],'readwrite');
      tx.objectStore('state').put(state,'current');tx.objectStore('history').put(checkpoint);tx.objectStore('originals').put(original);
      await new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);});
      let blocked:()=>void=()=>{},settled=false;
      const blockedNotice=new Promise<void>(resolve=>{blocked=resolve;});
      const opening=Store.open(name,blocked);
      void opening.then(()=>{settled=true;},()=>{settled=true;});
      await blockedNotice;
      expect(settled).toBe(false);
      legacy.close();
      store=await opening;
      expect(await store.load()).toEqual(state);
      expect(await store.history()).toEqual([checkpoint]);
      expect(await store.originals()).toEqual([original]);
      const reopened=await Store.open(name);
      try{expect(await reopened.load()).toEqual(state);}finally{reopened.close();}
    }finally{legacy.close();store?.close();}
  });
  it('stores comparison reviews separately from workbook data and isolates each tab review',async()=>{
    const name=uid(),store=await Store.open(name),book=createDemo(),right=structuredClone(book);right.title='Invented comparison only';
    const sources={left:{book,kind:'This device',label:'Local'},right:{book:right,kind:'Local JSON',label:'Invented'},baseRevision:book.revision};
    try{
      const state=await store.save(book,0,'Initial');
      await store.saveComparisonReview('one',sources,true);
      await store.saveComparisonReview('two',{...sources,right:undefined},true);
      const view={choices:[{key:'invented-difference',side:'right' as const}],history:[[]],category:'all' as const,specific:'',region:0,context:'1',firstCell:false,linked:true,choiceScope:'filtered',keepScope:'difference',latest:[],uploads:{}};
      await store.saveComparisonReview('one',{...sources,view},false);
      const reopened=await Store.open(name);
      try{expect(await reopened.comparisonReview('one')).toEqual({...sources,view});}finally{reopened.close();}
      expect(await store.load()).toEqual(state);
      await store.clearComparisonReview('one');expect(await store.comparisonReview('one')).toBeUndefined();
      expect(await store.comparisonReview('two')).toEqual({...sources,right:undefined,view:undefined});
    }finally{store.close();}
  });
  it('reopens the exact conflicting remote copy by destination without reading unrelated history, and clears obsolete pointers before a new conflict',async()=>{
    const store=await Store.open(uid()),config={owner:'example',repo:'private',branch:'main',path:'book.json'};
    try{
      let state=await store.save(createDemo(),0,'Initial');
      state=await store.metadata(state.version,state=>({...state,sync:config}));
      const remote=structuredClone(state.book);remote.title='Preserved conflicting revision';
      await store.checkpoint('Remote conflict - not applied',remote,[],true,{config,sha:'conflicting-sha'});
      expect(await store.syncConflict(config)).toEqual({book:remote,sha:'conflicting-sha'});
      expect(await store.syncConflict({...config,path:'other.json'})).toBeUndefined();
      await store.syncMetadata(state.version,{paused:true,review:true,clearConflict:true});
      expect(await store.syncConflict(config)).toBeUndefined();
      expect((await store.history()).some(copy=>copy.book.title===remote.title)).toBe(true);
    }finally{store.close();}
  });
  it('acknowledges only the captured sync operation IDs without materializing or losing newer journal edits and Undo',async()=>{
    const store=await Store.open(uid());
    try{
      let state=await store.save(createDemo(),0,'Initial');
      const captured=state.pending.map(operation=>operation.id);
      const history={undo:[{patch:[{path:['title'],exists:true,value:state.book.title}]}],redo:[]};
      const receipt=await store.saveChanges(state.book.id,1,state.version,'Newer edit',[{patch:[{path:['title'],exists:true,value:'Newer while syncing'}]}],history);
      const metadata=await store.syncMetadata(receipt.version,{sha:'confirmed',acknowledged:captured,paused:true,review:true});
      state=(await store.load())!;
      expect(state.book.title).toBe('Newer while syncing');expect(state.pending.map(operation=>operation.label)).toEqual(['Newer edit']);
      expect(state.remoteSha).toBe('confirmed');expect(state.syncReview).toBe(true);expect(state.syncPaused).toBe(true);
      expect(await store.undoHistory(metadata.version,state.book.id)).toEqual(history);
      await expect(store.syncMetadata(receipt.version,{acknowledged:state.pending.map(operation=>operation.id)})).rejects.toThrow('Another tab');
    }finally{store.close();}
  });
  it('never uploads an unresolved review or a transfer cancelled by opening comparison',async()=>{
    const book=createDemo(),state:LocalState={book,version:1,pending:[{id:'edit',label:'Edit',time:''}],updated:'',sync:{owner:'example',repo:'private',branch:'main',path:'book.json'}};
    let uploads=0;
    const fetcher=vi.fn(async(_url:unknown,init?:RequestInit)=>{if(init?.method==='PUT')uploads++;return new Response(JSON.stringify(String(_url).includes('/contents/')?{message:'Not found'}:{private:true,has_pages:false}),{status:String(_url).includes('/contents/')?404:200});}) as unknown as typeof fetch;
    await expect(syncGitHub({...state,syncReview:true},'invented',fetcher)).rejects.toThrow('paused');
    await expect(syncGitHub(state,'invented',fetcher,[],{canUpload:()=>false})).rejects.toThrow('paused');
    expect(uploads).toBe(0);
  });
  it('rejects stale automatic sync sources after complete or journaled saves',async()=>{
    const store=await Store.open(uid());
    try{
      const state=await store.save(createDemo(),0,'Initial');
      await store.assertVersion(state.version);
      const change=await store.saveChanges(state.book.id,1,state.version,'Journal edit',[{patch:[{path:['title'],exists:true,value:'Newer local workbook'}]}],{undo:[],redo:[]});
      await expect(store.assertVersion(state.version)).rejects.toThrow('Another tab');
      await store.assertVersion(change.version);
      const updated=await store.metadata(change.version,s=>s);
      await expect(store.assertVersion(change.version)).rejects.toThrow('Another tab');
      await store.assertVersion(updated.version);
    }finally{store.close();}
  });
  it('remembers device credentials only for the exact destination and excludes them from backups and recovery',async()=>{
    const name=uid(),store=await Store.open(name),config={owner:'example',repo:'private',branch:'main',path:'book.json'},token='invented-device-only-credential';
    try{
      let state=await store.save(createDemo(),0,'Initial');
      state=await store.metadata(state.version,s=>({...s,sync:config}));
      await store.rememberSyncToken(config,token);
      const reopened=await Store.open(name);
      try{
        expect(await reopened.syncToken(config)).toBe(token);
        for(const field of ['owner','repo','branch','path'] as const)expect(await reopened.syncToken({...config,[field]:'different'})).toBeUndefined();
      }finally{reopened.close();}
      const backup=await store.backup(state);
      await store.checkpoint('Independent recovery',state.book);
      expect(stringifyArchive(backup).includes(token)).toBe(false);
      expect(stringifyArchive(await store.history()).includes(token)).toBe(false);
      await store.rememberSyncToken();expect(await store.syncToken(config)).toBeUndefined();
      await store.rememberSyncToken(config,token);
      state=await store.restore(backup,state.version);expect(await store.syncToken(config)).toBeUndefined();
      await store.rememberSyncToken(config,token);
      await store.save(createDemo(),state.version,'Local import',false,undefined,{localOnly:true});
      expect(await store.syncToken(config)).toBeUndefined();
    }finally{store.close();}
  });
  it('preserves an exact divergent remote checkpoint instead of substituting a newer local journal',async()=>{
    const store=await Store.open(uid()),book=createDemo();
    try{
      const state=await store.save(book,0,'Initial');
      await store.saveChanges(book.id,1,state.version,'Local edit',[{patch:[{path:['title'],exists:true,value:'Latest local title'}]}],{undo:[],redo:[]});
      await store.checkpoint('Remote conflict',book,[],true);
      expect((await store.history()).find(entry=>entry.label==='Remote conflict')!.book.title).toBe(book.title);
      expect((await store.load())!.book.title).toBe('Latest local title');
    }finally{store.close();}
  });
  it('saves visits independently without content versions, migrates counters, merges tabs and carries them through backup and sync metadata',async()=>{
    const name=uid(),store=await Store.open(name),other=await Store.open(name),book=createDemo(),table=book.tables[0].id;
    book.tableActivity={[table]:{visits:20,editedAt:42}};
    const first=await store.save(book,0,'Content edit',false,undefined,{undoHistory:{undo:[],redo:[]}});
    await Promise.all([store.visit(book.id,table,20),other.visit(book.id,table,20)]);
    const loaded=(await store.load())!;
    expect(loaded.version).toBe(first.version);expect(loaded.book.tableActivity?.[table]).toEqual({visits:22,editedAt:42});
    expect(await store.undoHistory(first.version,book.id)).toEqual({undo:[],redo:[]});
    const backup=await store.backup(first);expect(backup.state.book.tableActivity?.[table].visits).toBe(22);
    const checkpoint=await store.checkpoint('Visits',book);expect(checkpoint).toBeUndefined();
    expect((await store.history())[0].book.tableActivity?.[table].visits).toBe(22);
    const synced=await store.metadata(first.version,s=>({...s,pending:[]}));
    expect(synced.book.tableActivity?.[table].visits).toBe(22);
    expect((await store.load())!.pending).toEqual([]);
    await store.visit(book.id,table,22);
    book.title='Edited while navigating';
    const saved=await store.save(book,synced.version,'Cell edit');
    expect(saved.book.title).toBe(book.title);expect(saved.book.tableActivity?.[table].visits).toBe(23);
    await expect(other.save(book,first.version,'Stale')).rejects.toThrow('Another tab');
    const restored=await store.restore(backup,saved.version);
    expect(restored.book.tableActivity?.[table].visits).toBe(22);
    expect((await store.load())!.book.tableActivity?.[table].visits).toBe(22);
    store.close();other.close();
  });
  it('captures one independent snapshot before asynchronous storage work',async()=>{
    const store=await Store.open(uid()),book=createDemo(),title=book.title;
    const saving=store.save(book,0,'Snapshot');book.title='After save began';
    const saved=await saving;expect(saved.book.title).toBe(title);
    saved.book.title='Changed returned state';expect((await store.load())!.book.title).toBe(title);
    store.close();
  });
  it('retains failed visit writes explicitly and preserves successful visits before workbook replacement',async()=>{
    const store=await Store.open(uid()),book=createDemo(),table=book.tables[0].id,first=await store.save(book,0,'Before navigation');
    const fail=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementationOnce(()=>{throw new DOMException('Quota exceeded','QuotaExceededError');});
    await expect(store.visit(book.id,table,0)).rejects.toMatchObject({name:'QuotaExceededError'});fail.mockRestore();
    expect((await store.load())!.book.tableActivity).toBeUndefined();
    await store.visit(book.id,table,0);
    const replaced=await store.save(createDemo(),first.version,'Replace workbook',true);
    expect((await store.history())[0].book.tableActivity?.[table].visits).toBe(1);
    expect(replaced.pending.some(p=>p.label==='Visit table')).toBe(true);
    store.close();
  });
  it('saves undo and redo atomically, retains them across metadata saves, and rejects stale or replaced workbook history',async()=>{
    const name=uid(),store=await Store.open(name),book=createDemo(),history={undo:[{book:createDemo()}],redo:[]};
    const state=await store.save(book,0,'Edit',false,undefined,{undoHistory:history});
    const reopened=await Store.open(name);expect(await reopened.undoHistory(state.version,book.id)).toEqual(history);
    const metadata=await reopened.metadata(state.version,state=>({...state,sync:{owner:'example',repo:'private',branch:'main',path:'book.json'}}));
    expect(await reopened.undoHistory(metadata.version,book.id)).toEqual(history);
    expect(await reopened.undoHistory(state.version,book.id)).toBeUndefined();
    await expect(reopened.save(book,state.version,'Stale',false,undefined,{undoHistory:{undo:[],redo:[]}})).rejects.toThrow(/Another tab/);
    expect(await reopened.undoHistory(metadata.version,book.id)).toEqual(history);
    const replacement=await reopened.save(createDemo(),metadata.version,'Replace workbook');
    expect(await reopened.undoHistory(replacement.version,replacement.book.id)).toBeUndefined();
    reopened.close();store.close();
  });
  it('validates toolbar identities and restores their order from native recovery archives',async()=>{
    const store=await Store.open(uid()),book=createDemo();
    for(const toolbarOrder of [null,[''],['action:bold','action:bold'],['action:bold<script>']])expect(()=>validateBook({...book,toolbarOrder})).toThrow('Invalid toolbar order');
    book.toolbarOrder=['action:find','control:status-filter','action:bold','action:future-tool'];
    book.toolbarDividers=['action:find','action:future-tool'];
    expect(()=>validateBook({...book,toolbarDividers:['bad']})).toThrow('Invalid toolbar dividers');
    const saved=await store.save(book,0,'Toolbar order'),backup=parseArchive(stringifyArchive(await store.backup(saved))) as Awaited<ReturnType<Store['backup']>>;
    const changed=await store.save(createDemo(),saved.version,'Other workbook'),restored=await store.restore(backup,changed.version);
    expect(restored.book.toolbarOrder).toEqual(book.toolbarOrder);expect(restored.book.toolbarDividers).toEqual(book.toolbarDividers);expect(restored.book.sheets).toEqual(book.sheets);store.close();
  });
  it('preserves independent treatment settings in saves and native recovery archives without rewriting cells',async()=>{
    const store=await Store.open(uid()),book=createDemo(),cells=structuredClone(book.sheets.map(s=>s.cells));
    book.hypotheticalStyle=getHypotheticalStyle(book);book.hypotheticalStyle.linked=false;
    book.hypotheticalStyle.label='Draft';book.hypotheticalStyle.columns.pattern='dots';book.hypotheticalStyle.columns.patternColor='#446677';
    book.hypotheticalStyle.rows.textOpacity=.65;book.hypotheticalStyle.rows.textColor='#665544';
    book.hypotheticalStyle.rows.badgeBorderStyle='dashed';book.hypotheticalStyle.rows.badgeDashSize=6;book.hypotheticalStyle.rows.badgeDashGap=3;
    const first=await store.save(book,0,'Treatment settings'),backup=parseArchive(stringifyArchive(await store.backup(first))) as Awaited<ReturnType<Store['backup']>>;
    const second=await store.save(createDemo(),first.version,'Another workbook'),restored=await store.restore(backup,second.version);
    expect(restored.book.hypotheticalStyle).toEqual(book.hypotheticalStyle);
    expect(restored.book.sheets.map(s=>s.cells)).toEqual(cells);store.close();
  });
  it('persists sheet-specific hints and tree settings through local save and backup restore',async()=>{
    const store=await Store.open(uid()),book=createDemo();
    book.sheets[0].outlineView={tree:true,plainGroupHints:false};
    book.sheets[1].outlineView={tree:false,plainGroupHints:true};
    const saved=await store.save(book,0,'Outline preferences'),backup=await store.backup(saved);
    expect((await store.load())!.book.sheets[0].outlineView).toEqual(book.sheets[0].outlineView);
    const changed=createDemo(),other=await store.save(changed,saved.version,'Other book');
    const restored=await store.restore(backup,other.version);
    expect(restored.book.sheets.slice(0,2).map(s=>s.outlineView)).toEqual(book.sheets.slice(0,2).map(s=>s.outlineView));
    store.close();
  });
  it('atomically archives the full pre-import state, retains pending edits and disconnects imported private data from sync',async()=>{
    const store=await Store.open(uid()),first=await store.save(createDemo(),0,'Existing edits');
    const configured=await store.metadata(first.version,s=>({...s,sync:{owner:'example',repo:'data',branch:'main',path:'book.json'},remoteSha:'prior'}));
    const recovery=stringifyArchive(await store.backup(configured)),imported=createDemo();imported.title='Local imported data';
    const result=await store.save(imported,configured.version,'Ingredients import',true,{id:'original',name:'invented.xlsx',data:'aW52ZW50ZWQ='},{localOnly:true,recoveryArchive:recovery});
    expect(result.sync).toBeUndefined();expect(result.remoteSha).toBeUndefined();
    expect(result.pending[0].id).toBe(first.pending[0].id);
    const h=(await store.history())[0],backup=await readArchive(h.backup!) as {state:LocalState};
    expect(backup.state.sync).toEqual(configured.sync);expect(backup.state.book.id).toBe(first.book.id);
    expect((await store.backup(result)).originals).toHaveLength(1);
    const fail=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementationOnce(()=>{throw new DOMException('Quota exceeded','QuotaExceededError');});
    await expect(store.save(createDemo(),result.version,'Another import',true,{id:'failed',name:'failed.xlsx',data:''},{localOnly:true,recoveryArchive:recovery})).rejects.toMatchObject({name:'QuotaExceededError'});
    fail.mockRestore();
    expect((await store.load())?.version).toBe(result.version);
    expect((await store.history())).toHaveLength(1);
    expect((await store.backup(result)).originals.map(o=>o.id)).toEqual(['original']);store.close();
  });
  it('atomically saves workbook and pending IDs, reloads, rejects stale tabs, and preserves pre-restore copy',async()=>{
    const name=uid(),store=await Store.open(name),book=createDemo(),first=await store.save(book,0,'First');
    const reopened=await Store.open(name);expect((await reopened.load())?.pending[0].id).toBe(first.pending[0].id);
    book.title='Edited';const second=await store.save(book,1,'Edit');
    expect(second.pending).toHaveLength(2);expect((await reopened.load())?.book.title).toBe('Edited');
    await expect(reopened.save(createDemo(),1,'Stale tab')).rejects.toThrow('Another tab');
    const backup=await store.backup(first),restored=await store.restore(backup,second.version);
    expect(restored.book.title).not.toBe('Edited');expect((await store.history())[0].book.title).toBe('Edited');
    expect(restored.pending.map(p=>p.id)).toContain(first.pending[0].id);
    store.close();reopened.close();
  });
  it('restores a full archive locally with sync disconnected and an atomic independently recoverable pre-restore journal',async()=>{
    const store=await Store.open(uid()),first=await store.save(createDemo(),0,'Current edit',false,{id:'old',name:'old.xlsx',data:'b2xk'});
    const configured=await store.metadata(first.version,s=>({...s,sync:{owner:'example',repo:'data',branch:'main',path:'book.json'},remoteSha:'old-sha'}));
    const incoming={format:'fnt-backup' as const,version:1 as const,state:{...configured,book:createDemo(),pending:[{id:'incoming',label:'Incoming edit',time:'now'}]},originals:[{id:'new',name:'new.xlsx',data:'bmV3'}]};
    const restored=await store.restore(incoming,configured.version);
    expect(restored.sync).toBeUndefined();expect(restored.remoteSha).toBeUndefined();
    expect(restored.pending.map(p=>p.id)).toEqual(expect.arrayContaining([first.pending[0].id,'incoming']));
    const archive=await readArchive((await store.history())[0].backup!) as typeof incoming;
    expect(archive.state).toEqual(configured);expect(archive.originals.map(o=>o.id)).toEqual(['old']);
    const history=(await store.history()).length;
    const fail=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementationOnce(()=>{throw new DOMException('Quota exceeded','QuotaExceededError');});
    await expect(store.restore(incoming,restored.version)).rejects.toMatchObject({name:'QuotaExceededError'});fail.mockRestore();
    expect((await store.load())?.version).toBe(restored.version);expect(await store.history()).toHaveLength(history);
    const broken={...incoming,state:{...incoming.state,pending:[incoming.state.pending[0],incoming.state.pending[0]]}};
    await expect(store.restore(broken,restored.version)).rejects.toThrow('journal');
    await expect(store.restore(incoming,configured.version)).rejects.toThrow('Another tab');store.close();
  });
  it('does not lose durable edits after network failure',async()=>{
    const store=await Store.open(uid()),state=await store.save(createDemo(),0,'Offline edit');
    state.sync={owner:'example',repo:'private-data',branch:'main',path:'book.json'};
    await expect(syncGitHub(state,'test',async()=>{throw Error('Offline');})).rejects.toThrow('Offline');
    expect((await store.load())?.pending).toHaveLength(1);store.close();
  });
  it('surfaces quota errors and leaves the last durable workbook and journal untouched',async()=>{
    const store=await Store.open(uid()),book=createDemo(),state=await store.save(book,0,'Before quota');
    book.title='Not durably saved';
    const write=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementationOnce(()=>{throw new DOMException('Quota exceeded','QuotaExceededError');});
    await expect(store.save(book,state.version,'Failed edit')).rejects.toMatchObject({name:'QuotaExceededError'});
    write.mockRestore();
    const recovered=await store.load();expect(recovered?.book.title).toBe(state.book.title);expect(recovered?.pending).toHaveLength(1);store.close();
  });
});
describe('private opt-in sync',()=>{
  it.each([false,true])('prefers actual Excel bytes over explicit omission metadata when merging sync attachments (remote omitted: %s)',async remoteOmitted=>{
    const book=createDemo(),original={id:'original',name:'Actual.xlsx',data:'AA=='},omitted={...original,data:'',omitted:true as const};
    book.importReport={originalId:original.id,entries:[],formulaCount:0,unsupported:{}};
    const state:LocalState={book,version:1,pending:[{id:'edit',label:'Edit',time:''}],updated:'',remoteSha:'known',sync:{owner:'example',repo:'private',branch:'main',path:'book.json'}};
    let reads=0;
    const fetcher:typeof fetch=async(_url,init)=>{
      expect(init?.method??'GET').toBe('GET');
      return Response.json(++reads===1?{private:true,has_pages:false}:{sha:'known',content:encode64(JSON.stringify({format:'fnt-sync-v1',book,originals:[remoteOmitted?omitted:original],operations:[]}))});
    };
    const result=await syncGitHub(state,'invented',fetcher,[remoteOmitted?original:omitted],{planOnly:true});
    expect(result.plan?.conflicts).toEqual([]);expect(result.plan?.originals).toEqual([original]);
  });
  it('loads a comparison copy read-only even at the acknowledged SHA, and never creates a missing remote file',async()=>{
    const book=createDemo(),state:LocalState={book,version:1,pending:[{id:'local',label:'Edit',time:''}],updated:'',remoteSha:'same',sync:{owner:'example',repo:'data',branch:'main',path:'book.json'}};
    const before=stringifyArchive(state),methods:string[]=[];
    const fetcher:typeof fetch=async(_url,init)=>{
      methods.push(init?.method??'GET');
      return new Response(JSON.stringify(methods.length===1?{private:true,has_pages:false}:{sha:'same',content:encode64(JSON.stringify({format:'fnt-sync-v1',book,operations:[]}))}));
    };
    expect((await syncGitHub(state,'synthetic',fetcher,[],{readOnly:true})).remote).toEqual(book);
    expect(methods).toEqual(['GET','GET']);expect(stringifyArchive(state)).toBe(before);
    let calls=0;
    await expect(syncGitHub(state,'synthetic',async(_url,init)=>{
      expect(init?.method).not.toBe('PUT');return ++calls===1?new Response(JSON.stringify({private:true,has_pages:false})):new Response('',{status:404});
    },[],{readOnly:true})).rejects.toThrow('No saved GitHub workbook');
    expect(calls).toBe(2);
  });
  it('reads known renamed sync files only after a missing legacy path, without changing the connection or pending edits',async()=>{
    for(const path of ['workbook.json','personal-workbook.json']){
      const book=createDemo(),remote=structuredClone(book);remote.title='Invented renamed remote';
      const state:LocalState={book,version:1,pending:[{id:'local',label:'Edit',time:''}],updated:'',remoteSha:'old-revision',sync:{owner:'wendyyuanlu',repo:'fnt-data',branch:'main',path}};
      const before=stringifyArchive(state),reads:string[]=[];
      const fetcher:typeof fetch=async(input,init)=>{
        expect(init?.method??'GET').toBe('GET');
        const url=new URL(String(input)),file=decodeURIComponent(url.pathname.split('/contents/')[1]??'');
        if(!file)return Response.json({private:true,has_pages:false});
        reads.push(file);
        return file==='fnt-data.json'?Response.json({sha:'renamed-revision',encoding:'base64',content:encode64(JSON.stringify({format:'fnt-sync-v1',book:remote,operations:[]}))}):new Response('',{status:404});
      };
      const result=await syncGitHub(state,'invented',fetcher,[],{readOnly:true});
      expect(result.remote).toEqual(remote);expect(result.readPath).toBe('fnt-data.json');
      expect(reads).toEqual([path,'fnt-data.json']);expect(stringifyArchive(state)).toBe(before);
      reads.length=0;
      await expect(syncGitHub(state,'invented',fetcher)).rejects.toThrow('refusing to recreate');
      expect(reads).toEqual([path]);expect(stringifyArchive(state)).toBe(before);
    }
  });
  it('does not redirect existing legacy files or permission failures when comparing',async()=>{
    const state:LocalState={book:createDemo(),version:1,pending:[],updated:'',remoteSha:'old',sync:{owner:'wendyyuanlu',repo:'fnt-data',branch:'main',path:'personal-workbook.json'}};
    for(const status of [200,403]){
      const paths:string[]=[];
      const fetcher:typeof fetch=async(input,init)=>{
        expect(init?.method??'GET').toBe('GET');
        const file=new URL(String(input)).pathname.split('/contents/')[1];
        if(!file)return Response.json({private:true,has_pages:false});
        paths.push(file);
        return status===200?Response.json({sha:'old',content:encode64(JSON.stringify({format:'fnt-sync-v1',book:state.book,operations:[]}))}):new Response('',{status});
      };
      if(status===200)expect((await syncGitHub(state,'invented',fetcher,[],{readOnly:true})).readPath).toBe('personal-workbook.json');
      else await expect(syncGitHub(state,'invented',fetcher,[],{readOnly:true})).rejects.toThrow('(403)');
      expect(paths).toEqual(['personal-workbook.json']);
    }
  });
  const setup=():LocalState=>({book:createDemo(),version:1,pending:[{id:'op1',label:'Edit',time:'now'}],updated:'now',sync:{owner:'example',repo:'data',branch:'main',path:'book.json'}});
  const response=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
  it('checks acknowledged revisions without downloading unchanged blobs or writing another commit',async()=>{
    const state=setup();state.remoteSha='base';state.pending=[];
    const paths:string[]=[];
    const result=await syncGitHub(state,'test',async url=>{
      paths.push(String(url));
      return paths.length===1?response({private:true,has_pages:false}):response({sha:'base',encoding:'none',size:90000000});
    },[],{base:structuredClone(state.book)});
    expect(result).toEqual({sha:'base'});expect(paths).toHaveLength(2);
  });
  it('does not let navigation-only journals create remote commits or conflict with newer workbook content',async()=>{
    const state=setup();state.remoteSha='base';state.pending[0].label='Visit table';
    const remote=structuredClone(state.book);remote.title='Updated shared workbook';let calls=0;
    const result=await syncGitHub(state,'test',async(_url,init)=>{
      expect(init?.cache).toBe('no-store');expect(init?.method).not.toBe('PUT');calls++;
      return calls===1?response({private:true,has_pages:false}):response({sha:'new',content:encode64(JSON.stringify({format:'fnt-sync-v1',book:remote,operations:[]}))});
    },[],{base:structuredClone(state.book)});
    expect(result.remote).toEqual(remote);expect(calls).toBe(2);expect(state.pending).toHaveLength(1);
  });
  it('times out stalled requests and keeps pending edits for reconnection',async()=>{
    vi.useFakeTimers();
    try{
      const state=setup();
      const failed=expect(syncGitHub(state,'test',async()=>new Promise<Response>(()=>{}))).rejects.toThrow('timed out');
      await vi.advanceTimersByTimeAsync(30000);await failed;expect(state.pending).toHaveLength(1);
    }finally{vi.useRealTimers();}
  });
  it('also bounds a stalled response body after headers have arrived',async()=>{
    vi.useFakeTimers();
    try{
      const state=setup(),body=new ReadableStream<Uint8Array>();
      const failed=expect(syncGitHub(state,'test',async()=>new Response(body))).rejects.toThrow('transferring data');
      await vi.advanceTimersByTimeAsync(90000);await failed;expect(state.pending).toHaveLength(1);
    }finally{vi.useRealTimers();}
  });
  it('refuses public repositories without reading or uploading data',async()=>{
    let calls=0;await expect(syncGitHub(setup(),'test',async()=>{calls++;return response({private:false});})).rejects.toThrow('PRIVATE');expect(calls).toBe(1);
  });
  it('refuses private Pages repositories or unverifiable publishing state before reading data',async()=>{
    for(const body of [{private:true,has_pages:true},{private:true}]){
      let calls=0;await expect(syncGitHub(setup(),'test',async()=>{calls++;return response(body);})).rejects.toThrow('Pages disabled');expect(calls).toBe(1);
    }
  });
  it('refuses nutrition data in the website source repository',async()=>{
    const state=setup();state.sync!.owner='wendyyuanlu';state.sync!.repo='fnt';let calls=0;
    await expect(syncGitHub(state,'test',async()=>{calls++;return response({private:true,has_pages:false});})).rejects.toThrow('source repository');expect(calls).toBe(0);
  });
  it('preserves both versions on remote divergence and never PUTs',async()=>{
    const state=setup(),remote=createDemo();state.remoteSha='base';let calls=0;
    await expect(syncGitHub(state,'test',async()=>++calls===1?response({private:true,has_pages:false}):response({sha:'other',content:encode64(JSON.stringify({format:'fnt-sync-v1',book:remote,operations:[]}))}))).rejects.toBeInstanceOf(SyncConflict);
    expect(calls).toBe(2);expect(state.pending).toHaveLength(1);
  });
  it('uses CAS SHA and acknowledges only a successful upload',async()=>{
    const state=setup(),remote=structuredClone(state.book);state.book.title='Local edit after acknowledged remote';state.remoteSha='base';let calls=0,uploaded:Record<string,unknown>={};
    const result=await syncGitHub(state,'test',async(_url,init)=>{
      calls++;if(calls===1)return response({private:true,has_pages:false});
      if(calls===2)return response({sha:'base',content:encode64(JSON.stringify({format:'fnt-sync-v1',book:remote,operations:[]}))});
      uploaded=JSON.parse(String(init?.body));return response({content:{sha:'next'}});
    });
    expect(uploaded.sha).toBe('base');expect(result.sha).toBe('next');
  });
  it('recognizes retry after a lost acknowledgment without duplicate commits',async()=>{
    const state=setup();let calls=0;
    const result=await syncGitHub(state,'test',async()=>++calls===1?response({private:true,has_pages:false}):response({sha:'already-written',content:encode64(JSON.stringify({format:'fnt-sync-v1',book:state.book,operations:['op1']}))}));
    expect(result.sha).toBe('already-written');expect(calls).toBe(2);
  });
});
