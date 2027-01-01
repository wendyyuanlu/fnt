import 'fake-indexeddb/auto';
import {describe,expect,it,vi} from 'vitest';
import {clone,createDemo,uid} from '../src/model';
import {request,Store,type LocalState} from '../src/storage';
import {RecoveryStore} from '../src/recovery-store';
import {applyUndo,structuralUndo,type UndoHistory} from '../src/undo-history';
import {captureData} from '../src/food-capture';
import {inspectPhoto} from '../src/food-photos';
import type {ComparisonReviewView} from '../src/comparison-host';
import {compressArchive} from '../src/archive';

const config={owner:'synthetic',repo:'private',branch:'main',path:'fnt-data.json'};
const original={id:'synthetic-original',name:'Invented.xlsx',data:'AAEC/w=='};
const empty:UndoHistory={undo:[],redo:[]};
async function fixture(){
  const name=uid(),store=await Store.open(name),book=createDemo();
  book.title='Original saved workbook';
  book.importReport={originalId:original.id,entries:[],formulaCount:0,unsupported:{}};
  const photo=await inspectPhoto('synthetic-photo',new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='),c=>c.charCodeAt(0))],{type:'image/png'}));
  captureData(book).photos.push({id:photo.id,name:'Invented.png',date:46000,mime:photo.mime,bytes:photo.bytes,digest:photo.digest});
  const saved=await store.save(book,0,'Original local operation',false,original,{photos:[photo],undoHistory:empty});
  return{name,store,book,photo,saved};
}
describe('primary-loss independent recovery',()=>{
  it('acknowledges an opted-in primary journal commit while independently protecting its exact edit',async()=>{
    const {name,store,book,photo,saved:first}=await fixture();
    let release!:()=>void,entered!:()=>void;
    const held=new Promise<void>(resolve=>{release=resolve;}),started=new Promise<void>(resolve=>{entered=resolve;});
    const batch=RecoveryStore.prototype.batch;
    const delayed=vi.spyOn(RecoveryStore.prototype,'batch').mockImplementation(function(this:RecoveryStore,...args){
      entered();return held.then(()=>batch.apply(this,args));
    });
    const finished=new Promise<void>(resolve=>{store.onRecoveryChange=()=>{if(!store.recoveryPending)resolve();};});
    const saving=store.saveChanges(book.id,book.revision+1,first.version,'Primary journal edit',
      [{patch:[{path:['title'],exists:true,value:'Durably saved while recovery is pending'}]}],empty,[],{waitForIndependentRecovery:false});
    try{
      await started;
      const saved=await saving,primary=await store.load();
      expect(saved.version).toBe(first.version+1);expect(primary?.version).toBe(saved.version);
      expect(primary?.book.title).toBe('Durably saved while recovery is pending');
      expect(store.recoveryPending).toBe(true);expect(store.recoveryError).toBeUndefined();
      expect(await store.undoHistory(saved.version,book.id)).toEqual(empty);
      expect(await store.photo(photo.id)).toMatchObject({digest:photo.digest,bytes:photo.bytes,mime:photo.mime});
      const listing=store.independentRecoveryCopies();let listed=false;
      void listing.then(()=>{listed=true;});
      const second=await store.saveChanges(book.id,book.revision+2,saved.version,'Second primary journal edit',
        [{patch:[{path:['title'],exists:true,value:'New edits remain executable during independent recovery'}]}],empty,[],{waitForIndependentRecovery:false});
      const finalPrimary=await store.load();
      expect(finalPrimary?.version).toBe(second.version);expect(listed).toBe(false);
      expect(finalPrimary?.pending.map(operation=>operation.id)).toEqual(expect.arrayContaining(primary!.pending.map(operation=>operation.id)));
      release();await finished;
      expect(store.recoveryPending).toBe(false);expect(store.recoveryError).toBeUndefined();
      const copy=(await listing).find(copy=>copy.kind==='saved')!;
      expect((await store.independentRecoveryBackup(copy)).state).toEqual(finalPrimary);
      expect(await store.originals()).toEqual([original]);
      store.close();
      const reopened=await Store.open(name);
      try{expect(await reopened.load()).toEqual(finalPrimary);}finally{reopened.close();}
    }finally{release();await saving;await finished;delayed.mockRestore();store.close();}
  });
  it('reports a failed pending second copy without retracting the opted-in primary acknowledgement',async()=>{
    const store=await Store.open(uid()),book=createDemo(),first=await store.save(book,0,'Initial');
    let reject!: (cause:Error)=>void,entered!:()=>void;
    const held=new Promise<never>((_,fail)=>{reject=fail;}),started=new Promise<void>(resolve=>{entered=resolve;});
    const failure=Error('Synthetic independent copy unavailable');
    const delayed=vi.spyOn(RecoveryStore.prototype,'batch').mockImplementation(()=>{entered();return held;});
    const finished=new Promise<void>(resolve=>{store.onRecoveryChange=()=>{if(!store.recoveryPending)resolve();};});
    const saving=store.saveChanges(book.id,book.revision+1,first.version,'Protected primary edit',
      [{patch:[{path:['title'],exists:true,value:'Primary edit survives second-copy failure'}]}],empty,[],{waitForIndependentRecovery:false});
    try{
      await started;
      const saved=await saving;
      expect(store.recoveryPending).toBe(true);expect(store.recoveryError).toBeUndefined();
      reject(failure);await finished;
      expect(store.recoveryPending).toBe(false);expect(store.recoveryError).toBe(failure);
      expect((await store.load())?.version).toBe(saved.version);
      expect((await store.load())?.book.title).toBe('Primary edit survives second-copy failure');
    }finally{reject(failure);await saving;await finished;delayed.mockRestore();store.close();}
  });
  it('does not let an older successful batch erase a newer failure, then verifies checkpoint recovery',async()=>{
    const store=await Store.open(uid()),book=createDemo(),first=await store.save(book,0,'Initial');
    let release!:()=>void,entered!:()=>void,calls=0;
    const held=new Promise<void>(resolve=>{release=resolve;}),started=new Promise<void>(resolve=>{entered=resolve;});
    const batch=RecoveryStore.prototype.batch,failure=Error('Newer independent batch failed');
    const delayed=vi.spyOn(RecoveryStore.prototype,'batch').mockImplementation(function(this:RecoveryStore,...args){
      if(++calls===1){entered();return held.then(()=>batch.apply(this,args));}
      return Promise.reject(failure);
    });
    const finished=new Promise<void>(resolve=>{store.onRecoveryChange=()=>{if(!store.recoveryPending)resolve();};});
    const saving=store.saveChanges(book.id,book.revision+1,first.version,'Older primary edit',
      [{patch:[{path:['title'],exists:true,value:'Older committed title'}]}],empty,[],{waitForIndependentRecovery:false});
    try{
      await started;const saved=await saving;
      const next=await store.saveChanges(book.id,book.revision+2,saved.version,'Newer primary edit',
        [{patch:[{path:['title'],exists:true,value:'Newest committed title'}]}],empty,[],{waitForIndependentRecovery:false});
      expect((await store.load())?.version).toBe(next.version);expect(store.recoveryError).toBe(failure);
      release();await finished;
      expect(store.recoveryError).toBe(failure);
      const older=(await store.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
      expect((await store.independentRecoveryBackup(older)).state.version).toBe(saved.version);
      delayed.mockRestore();await store.retryIndependentRecovery();
      expect(store.recoveryError).toBeUndefined();
      const latest=(await store.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
      expect((await store.independentRecoveryBackup(latest)).state).toEqual(await store.load());
    }finally{release();await saving;await finished;delayed.mockRestore();store.close();}
  });
  it('ignores a late failed batch already covered by a verified newer checkpoint',async()=>{
    const store=await Store.open(uid()),book=createDemo(),first=await store.save(book,0,'Initial');
    let reject!: (cause:Error)=>void,entered!:()=>void;
    const held=new Promise<never>((_,fail)=>{reject=fail;}),started=new Promise<void>(resolve=>{entered=resolve;});
    const delayed=vi.spyOn(RecoveryStore.prototype,'batch').mockImplementation(()=>{entered();return held;});
    const finished=new Promise<void>(resolve=>{store.onRecoveryChange=()=>{if(!store.recoveryPending)resolve();};});
    const saving=store.saveChanges(book.id,book.revision+1,first.version,'Primary edit',
      [{patch:[{path:['title'],exists:true,value:'Verified checkpoint includes this edit'}]}],empty,[],{waitForIndependentRecovery:false});
    try{
      await started;const saved=await saving;
      await store.retryIndependentRecovery();expect(store.recoveryError).toBeUndefined();
      reject(Error('Older batch failed after checkpoint protection'));await finished;
      expect(store.recoveryError).toBeUndefined();expect(store.recoveryPending).toBe(false);
      const copy=(await store.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
      expect((await store.independentRecoveryBackup(copy)).state.version).toBe(saved.version);
    }finally{reject(Error('Release synthetic held batch'));await saving;await finished;delayed.mockRestore();store.close();}
  });
  it('ignores a late checkpoint failure already covered by a newer verified batch',async()=>{
    const store=await Store.open(uid()),book=createDemo(),first=await store.save(book,0,'Initial');
    let release!:()=>void,batchEntered!:()=>void,checkpointEntered!:()=>void,reject!: (cause:Error)=>void;
    const held=new Promise<void>(resolve=>{release=resolve;}),started=new Promise<void>(resolve=>{batchEntered=resolve;});
    const checkpointHeld=new Promise<never>((_,fail)=>{reject=fail;}),checkpointStarted=new Promise<void>(resolve=>{checkpointEntered=resolve;});
    const batch=RecoveryStore.prototype.batch,failure=Error('Older checkpoint failed after newer verified protection');
    const delayed=vi.spyOn(RecoveryStore.prototype,'batch').mockImplementationOnce(function(this:RecoveryStore,...args){
      batchEntered();return held.then(()=>batch.apply(this,args));
    });
    const checkpoint=vi.spyOn(RecoveryStore.prototype,'checkpoint').mockImplementationOnce(()=>{checkpointEntered();return checkpointHeld;});
    const finished=new Promise<void>(resolve=>{store.onRecoveryChange=()=>{if(!store.recoveryPending)resolve();};});
    const saving=store.saveChanges(book.id,book.revision+1,first.version,'Pending primary edit',
      [{patch:[{path:['title'],exists:true,value:'Checkpoint capture title'}]}],empty,[],{waitForIndependentRecovery:false});
    let retrying:Promise<void>|undefined;
    try{
      await started;const saved=await saving;
      retrying=store.retryIndependentRecovery();await checkpointStarted;
      release();await finished;
      const next=await store.saveChanges(book.id,book.revision+2,saved.version,'Newer protected primary edit',
        [{patch:[{path:['title'],exists:true,value:'Newer verified title'}]}],empty);
      reject(failure);await expect(retrying).rejects.toBe(failure);
      expect(store.recoveryError).toBeUndefined();
      const copy=(await store.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
      expect((await store.independentRecoveryBackup(copy)).state.version).toBe(next.version);
      expect((await store.load())?.book.title).toBe('Newer verified title');
    }finally{release();reject(failure);await Promise.allSettled([saving,retrying]);await finished;delayed.mockRestore();checkpoint.mockRestore();store.close();}
  });
  it('clears a checkpoint failure once its captured sequence receives verified batch coverage',async()=>{
    const store=await Store.open(uid()),book=createDemo(),first=await store.save(book,0,'Initial');
    let release!:()=>void,entered!:()=>void;
    const held=new Promise<void>(resolve=>{release=resolve;}),started=new Promise<void>(resolve=>{entered=resolve;});
    const batch=RecoveryStore.prototype.batch,failure=Error('Checkpoint failed before its batch completed');
    const delayed=vi.spyOn(RecoveryStore.prototype,'batch').mockImplementationOnce(function(this:RecoveryStore,...args){
      entered();return held.then(()=>batch.apply(this,args));
    });
    const checkpoint=vi.spyOn(RecoveryStore.prototype,'checkpoint').mockRejectedValueOnce(failure);
    const finished=new Promise<void>(resolve=>{store.onRecoveryChange=()=>{if(!store.recoveryPending)resolve();};});
    const saving=store.saveChanges(book.id,book.revision+1,first.version,'Pending primary edit',
      [{patch:[{path:['title'],exists:true,value:'Later batch protects this captured edit'}]}],empty,[],{waitForIndependentRecovery:false});
    try{
      await started;const saved=await saving;
      await expect(store.retryIndependentRecovery()).rejects.toBe(failure);
      expect(store.recoveryError).toBe(failure);
      release();await finished;
      expect(store.recoveryError).toBeUndefined();
      const copy=(await store.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
      expect((await store.independentRecoveryBackup(copy)).state.version).toBe(saved.version);
    }finally{release();await saving;await finished;delayed.mockRestore();checkpoint.mockRestore();store.close();}
  });
  it('revalidates an advancing primary counter before diagnosing a newer independent copy as regression',async()=>{
    const store=await Store.open(uid()),book=createDemo(),first=await store.save(book,0,'Initial');
    let release!:()=>void,entered!:()=>void;
    const held=new Promise<void>(resolve=>{release=resolve;}),started=new Promise<void>(resolve=>{entered=resolve;});
    const source=RecoveryStore.prototype.source;
    const delayed=vi.spyOn(RecoveryStore.prototype,'source').mockImplementationOnce(function(this:RecoveryStore,...args){
      entered();return held.then(()=>source.apply(this,args));
    });
    const retrying=store.retryIndependentRecovery();
    try{
      await started;
      const saved=await store.saveChanges(book.id,book.revision+1,first.version,'Concurrent protected edit',
        [{patch:[{path:['title'],exists:true,value:'Primary and independent copy both advanced'}]}],empty);
      release();await expect(retrying).resolves.toBeUndefined();
      expect(store.recoveryError).toBeUndefined();
      const copy=(await store.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
      expect((await store.independentRecoveryBackup(copy)).state.version).toBe(saved.version);
    }finally{release();await Promise.allSettled([retrying]);delayed.mockRestore();store.close();}
  });
  it('keeps default protected completion and admitted recovery work alive when the store closes',async()=>{
    const name=uid(),store=await Store.open(name),book=createDemo(),first=await store.save(book,0,'Initial');
    let release!:()=>void,firstEntered!:()=>void,secondEntered!:()=>void,calls=0,defaultSettled=false;
    const held=new Promise<void>(resolve=>{release=resolve;});
    const firstStarted=new Promise<void>(resolve=>{firstEntered=resolve;}),secondStarted=new Promise<void>(resolve=>{secondEntered=resolve;});
    const batch=RecoveryStore.prototype.batch;
    const delayed=vi.spyOn(RecoveryStore.prototype,'batch').mockImplementation(function(this:RecoveryStore,...args){
      if(++calls===1)firstEntered();else secondEntered();
      return held.then(()=>batch.apply(this,args));
    });
    const saving=store.saveChanges(book.id,book.revision+1,first.version,'Primary-only edit',
      [{patch:[{path:['title'],exists:true,value:'First primary edit'}]}],empty,[],{waitForIndependentRecovery:false});
    let protectedSave:ReturnType<Store['saveChanges']>|undefined;
    try{
      await firstStarted;const saved=await saving;
      protectedSave=store.saveChanges(book.id,book.revision+2,saved.version,'Default protected edit',
        [{patch:[{path:['title'],exists:true,value:'Default save still waits for exact protection'}]}],empty);
      void protectedSave.then(()=>{defaultSettled=true;});
      await secondStarted;const primary=await store.load();expect(defaultSettled).toBe(false);
      store.close();const notified=vi.fn();store.onRecoveryChange=notified;
      release();expect((await protectedSave).version).toBe(primary!.version);expect(notified).not.toHaveBeenCalled();
      const reopened=await Store.open(name);
      try{
        expect(await reopened.load()).toEqual(primary);
        const copy=(await reopened.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
        expect((await reopened.independentRecoveryBackup(copy)).state).toEqual(primary);
      }finally{reopened.close();}
    }finally{release();await saving;await protectedSave;delayed.mockRestore();store.close();}
  });
  it('rejects an opted-in primary write failure without leaking pending recovery or starting a batch',async()=>{
    const store=await Store.open(uid()),book=createDemo(),first=await store.save(book,0,'Initial');
    const put=IDBObjectStore.prototype.put,failure=new DOMException('Synthetic primary journal quota','QuotaExceededError');
    const writes=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
      if(typeof key==='string'&&key.startsWith('journal:entry:'))throw failure;
      return key===undefined?put.call(this,value):put.call(this,value,key);
    });
    const batches=vi.spyOn(RecoveryStore.prototype,'batch');
    try{
      await expect(store.saveChanges(book.id,book.revision+1,first.version,'Rejected primary edit',
        [{patch:[{path:['title'],exists:true,value:'Must not be acknowledged'}]}],empty,[],{waitForIndependentRecovery:false})).rejects.toBe(failure);
      expect(store.recoveryPending).toBe(false);expect(batches).not.toHaveBeenCalled();
      expect(await store.load()).toEqual(first);
    }finally{writes.mockRestore();batches.mockRestore();store.close();}
  });
  it('atomically restores current memory after primary loss with originals, pending IDs and current Undo',async()=>{
    const {name,store,saved}=await fixture();
    await store.rememberSyncToken(config,'synthetic-secret-not-restored');
    const retained=clone(saved);retained.sync=config;retained.syncPaused=true;
    retained.book.title='Current restored memory';retained.book.revision++;
    retained.pending.push({id:'current-add',label:'Current retained operation',time:''});
    const history:UndoHistory={undo:[structuralUndo(saved.book,retained.book)],redo:[]};
    try{
      await request(indexedDB.deleteDatabase(name));
      await expect(store.load()).rejects.toThrow('A new empty database was not substituted');
      const result=await store.restoreMissingDatabase({state:retained,history,photos:[]},()=>true);
      expect(result.storage).toBe('primary');expect(result.captured).toMatchObject({book:retained.book.id,version:saved.version,revision:retained.book.revision});
      expect(result.state).toEqual({...retained,version:saved.version+1});
      expect(await store.load()).toEqual(result.state);
      expect(await store.originals()).toEqual([original]);expect(await store.syncToken(config)).toBeUndefined();
      expect(await store.undoHistory(result.state.version,retained.book.id)).toEqual(history);
      expect(result.missingOriginals).toEqual([]);expect(result.missingPhotos).toEqual([]);expect(result.historyRecovered).toBe(true);
      const afterRecovery=clone(result.state);afterRecovery.book.title='Later retained edit after primary recovery';afterRecovery.book.revision++;
      const later=await store.preserveMemory({state:afterRecovery,history,photos:[]});
      expect(later.id).not.toBe(result.captured.id);expect(later.sequence).toBe(0);
      const copies=await store.independentRecoveryCopies();
      expect(copies.some(copy=>copy.id===result.captured.id)).toBe(true);
      const latest=(await store.independentRecoveryBackup(copies.find(copy=>copy.id===later.id)!)).state;
      expect(latest.book).toEqual(afterRecovery.book);expect(latest.pending).toEqual(afterRecovery.pending);
      store.close();
      const reopened=await Store.open(name);
      try{expect(await reopened.load()).toEqual(result.state);expect(await reopened.originals()).toEqual([original]);}
      finally{reopened.close();}
    }finally{store.close();}
  });
  it('does not make unavailable historical photos a permanent primary Add lock and reports their absence',async()=>{
    const {name,store,saved}=await fixture();
    try{
      await request(indexedDB.deleteDatabase(name));
      await request(indexedDB.deleteDatabase(`${name}-independent-recovery-v1`));
      await expect(store.load()).rejects.toThrow('A new empty database was not substituted');
      const result=await store.restoreMissingDatabase({state:saved,history:empty,photos:[],originals:[original]},()=>true);
      expect(result.state.book).toEqual(saved.book);expect(await store.load()).toEqual(result.state);
      expect(result.historyRecovered).toBe(false);expect(result.missingOriginals).toEqual([]);
      expect(result.missingPhotos).toEqual(['synthetic-photo']);expect(await store.originals()).toEqual([original]);
      const memory=(await store.independentRecoveryCopies()).find(copy=>copy.id===result.captured.id)!;
      expect((await store.independentRecoveryBackup(memory)).originals).toEqual([original]);
      await expect(store.photo('synthetic-photo')).rejects.toThrow();
    }finally{store.close();}
  });
  it('does not claim mismatched available photo bytes satisfy current workbook references',async()=>{
    const {name,store,saved,photo}=await fixture(),retained=clone(saved);
    retained.book.foodCapture!.photos[0].digest='f'.repeat(64);
    try{
      await expect(store.preserveMemory({state:retained,history:empty,photos:[photo]})).rejects.toThrow('conflicts with workbook metadata');
      await request(indexedDB.deleteDatabase(name));await expect(store.load()).rejects.toThrow('A new empty database was not substituted');
      await expect(store.restoreMissingDatabase({state:retained,history:empty,photos:[]},()=>true)).rejects.toThrow('conflicts with workbook metadata');
      expect((await indexedDB.databases()).some(database=>database.name===name)).toBe(false);
    }finally{store.close();}
  });
  it('retains independently saved navigation and rejects a capture changed before population',async()=>{
    const {name,store,saved}=await fixture();
    try{
      await store.visit(saved.book.id,saved.book.tables[0].id,0);
      const before=(await store.load())!;
      await request(indexedDB.deleteDatabase(name));await expect(store.load()).rejects.toThrow('A new empty database was not substituted');
      let checks=0;
      await expect(store.restoreMissingDatabase({state:saved,history:empty,photos:[]},()=>++checks===1)).rejects.toThrow('context changed');
      expect((await indexedDB.databases()).some(database=>database.name===name)).toBe(false);
      const restored=await store.restoreMissingDatabase({state:saved,history:empty,photos:[]},()=>true);
      expect(restored.state.book.tableActivity).toEqual(before.book.tableActivity);
      expect(restored.state.pending).toEqual(expect.arrayContaining(before.pending));
      expect(await store.load()).toEqual(restored.state);
    }finally{store.close();}
  });
  it('aborts primary recovery population on write failure or changed capture without leaving an empty database',async()=>{
    const {name,store,saved}=await fixture(),put=IDBObjectStore.prototype.put;
    await request(indexedDB.deleteDatabase(name));await expect(store.load()).rejects.toThrow('A new empty database was not substituted');
    const failure=new DOMException('Recovery primary quota','QuotaExceededError');
    const writes=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
      if(this.transaction.db.name===name&&key==='current')throw failure;
      return key===undefined?put.call(this,value):put.call(this,value,key);
    });
    try{
      await expect(store.restoreMissingDatabase({state:saved,history:empty,photos:[]},()=>true)).rejects.toBe(failure);
      writes.mockRestore();
      expect((await indexedDB.databases()).some(database=>database.name===name)).toBe(false);
      await expect(store.restoreMissingDatabase({state:saved,history:empty,photos:[]},()=>false)).rejects.toThrow('context changed');
      expect((await indexedDB.databases()).some(database=>database.name===name)).toBe(false);
      const competing=await Store.open(name),other=await competing.save(createDemo(),0,'Competing workbook');
      try{
        await expect(store.restoreMissingDatabase({state:saved,history:empty,photos:[]},()=>true)).rejects.toThrow('competing primary database');
        expect(await competing.load()).toEqual(other);
      }finally{competing.close();}
    }finally{writes.mockRestore();store.close();}
  });
  it('rejects corrupt packed primary readback immediately instead of leaving recovery unsettled',async()=>{
    const {name,store,saved}=await fixture(),get=IDBObjectStore.prototype.get;
    try{
      await request(indexedDB.deleteDatabase(name));
      await expect(store.load()).rejects.toThrow('A new empty database was not substituted');
      const reads=vi.spyOn(IDBObjectStore.prototype,'get').mockImplementation(function(this:IDBObjectStore,key:IDBValidKey|IDBKeyRange){
        const request=get.call(this,key);
        if(this.transaction.db.name===name&&key==='current'){
          let value:unknown;
          Object.defineProperty(request,'result',{get:()=>value&&typeof value==='object'?{
            ...value,book:{format:'fnt-primary-book-v1',payload:compressArchive({book:saved.book,undefinedPaths:[['missing','child']]})}
          }:value,set:next=>{value=next;}});
        }
        return request;
      });
      try{await expect(store.restoreMissingDatabase({state:saved,history:empty,photos:[]},()=>true)).rejects.toThrow('Saved packed workbook properties are damaged');}
      finally{reads.mockRestore();}
    }finally{store.close();}
  });
  it('acknowledges exact serialized memory snapshots after primary loss without creating a replacement',async()=>{
    const name=uid(),store=await Store.open(name),saved=await store.save(createDemo(),0,'Original operation');
    try{
      await request(indexedDB.deleteDatabase(name));
      await expect(store.load()).rejects.toThrow('A new empty database was not substituted');
      const first=clone(saved),second=clone(saved);
      first.book.title='First retained Add';first.book.revision++;
      second.book.title='Second retained Add';second.book.revision+=2;
      second.pending.push({id:'retained-add',label:'Added in retained copy',time:''});
      const savingFirst=store.preserveMemory({state:first,history:empty,photos:[]});
      const savingSecond=store.preserveMemory({state:second,history:empty,photos:[]});
      second.book.title='Later edit not included in submitted snapshot';
      const [a,b]=await Promise.all([savingFirst,savingSecond]);
      expect(a).toMatchObject({storage:'independent',book:first.book.id,version:saved.version,revision:first.book.revision,sequence:0});
      expect(b).toMatchObject({storage:'independent',id:a.id,book:second.book.id,version:saved.version,revision:second.book.revision,sequence:1});
      const copy=(await store.independentRecoveryCopies()).find(copy=>copy.id===b.id)!;
      const backup=await store.independentRecoveryBackup(copy);
      expect(backup.state.book.title).toBe('Second retained Add');
      expect(backup.state.pending).toEqual(second.pending);
      expect((await indexedDB.databases()).some(database=>database.name===name)).toBe(false);
      expect(store.connectionError?.message).toContain('A new empty database was not substituted');
    }finally{store.close();}
  });
  it('does not acknowledge a failed independent snapshot or advance its committed sequence',async()=>{
    const name=uid(),store=await Store.open(name),saved=await store.save(createDemo(),0,'Original operation');
    const before=await store.preserveMemory({state:saved,history:empty,photos:[]});
    const put=IDBObjectStore.prototype.put,error=new DOMException('Independent retained-copy quota','QuotaExceededError');
    const writes=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
      if(this.name==='branch-values')throw error;
      return key===undefined?put.call(this,value):put.call(this,value,key);
    });
    const next=clone(saved);next.book.title='Retry retained snapshot';next.book.revision++;
    try{
      await expect(store.preserveMemory({state:next,history:empty,photos:[]})).rejects.toBe(error);
      expect(store.recoveryError).toBe(error);
      writes.mockRestore();
      const copy=(await store.independentRecoveryCopies()).find(copy=>copy.id===before.id)!;
      expect(copy.sequence).toBe(before.sequence);
      expect((await store.independentRecoveryBackup(copy)).state.book).toEqual(saved.book);
      const retry=await store.preserveMemory({state:next,history:empty,photos:[]});
      expect(retry.sequence).toBe(before.sequence+1);
      expect((await store.independentRecoveryBackup((await store.independentRecoveryCopies()).find(copy=>copy.id===retry.id)!)).state.book).toEqual(next.book);
      expect(await store.load()).toEqual(saved);
    }finally{writes.mockRestore();store.close();}
  });
  it('retains independently saved navigation and its pending IDs in memory recovery and startup backup',async()=>{
    const {name,store,saved}=await fixture(),retained=clone(saved.book);
    retained.title='Retained edit after a separately saved visit';
    await store.visit(saved.book.id,saved.book.tables[0].id,0);
    const before=(await store.load())!;
    expect(before.pending.some(operation=>operation.label==='Visit table')).toBe(true);
    await store.preserveMemory({state:{...saved,book:retained},history:empty,photos:[]});
    store.close();await request(indexedDB.deleteDatabase(name));
    const reopened=await Store.open(name);
    try{
      const copy=(await reopened.independentRecoveryCopies()).find(copy=>copy.kind==='memory')!;
      const backup=await reopened.independentRecoveryBackup(copy),restored=await reopened.recoverIndependentCopy(copy);
      for(const state of [backup.state,restored]){
        expect(state.book.title).toBe(retained.title);expect(state.book.tableActivity).toEqual(before.book.tableActivity);
        expect(state.pending).toEqual(expect.arrayContaining(before.pending));
      }
    }finally{reopened.close();}
  });
  it('rejects synchronous primary metadata failures without orphaning the protocol completion rejection',async()=>{
    const {name,store,saved}=await fixture(),put=IDBObjectStore.prototype.put,error=new DOMException('Primary metadata quota','QuotaExceededError');
    const failure=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
      if(this.transaction.db.name===name)throw error;
      return key===undefined?put.call(this,value):put.call(this,value,key);
    });
    try{
      await expect(store.rememberComparisonDeviceName('Must not be acknowledged')).rejects.toBe(error);
      expect(await store.load()).toEqual(saved);expect(await store.comparisonDeviceName()).toBeUndefined();
    }finally{failure.mockRestore();store.close();}
  });
  it('does not interrupt legacy pages before explicit upgrade admission and keeps primary saving available on decline',async()=>{
    const name=uid(),opening=indexedDB.open(name,2);
    opening.onupgradeneeded=()=>{
      opening.result.createObjectStore('state');
      for(const name of ['history','originals','photos'])opening.result.createObjectStore(name,{keyPath:'id'});
    };
    const legacy=await request(opening);let changed=false;
    legacy.onversionchange=()=>{changed=true;legacy.close();};
    const deferred=await Store.open(name,undefined,async version=>{expect(version).toBe(2);return false;});
    const book=createDemo();book.title='Saved without forcing other pages closed';
    const saved=await deferred.save(book,0,'Legacy primary save');deferred.close();
    expect(changed).toBe(false);expect(legacy.version).toBe(2);
    let admit!:()=>void,inspected!:()=>void;
    const ready=new Promise<void>(resolve=>{inspected=resolve;}),decision=new Promise<void>(resolve=>{admit=resolve;});
    const upgrade=Store.open(name,undefined,async()=>{inspected();await decision;return true;});
    await ready;expect(changed).toBe(false);admit();
    const updated=await upgrade;
    try{
      expect(changed).toBe(true);expect(await updated.load()).toEqual(saved);expect(updated.recoveryError).toBeUndefined();
      expect((await updated.independentRecoveryCopies()).some(copy=>copy.kind==='saved'&&copy.complete)).toBe(true);
    }finally{updated.close();legacy.close();}
  });
  it('survives deletion and closing the last tab with latest memory, Undo, reviews, pending IDs and exact attachment bytes',async()=>{
    const {name,store,photo,saved}=await fixture();
    let connected=await store.metadata(saved.version,state=>({...state,sync:config,remoteSha:'e'.repeat(40)}));
    const next=clone(connected.book);next.title='Committed title';
    const undo:UndoHistory={undo:[structuralUndo(connected.book,next)],redo:[]};
    connected=await store.save(next,connected.version,'Committed rename',true,undefined,{undoHistory:undo});
    await store.rememberSyncToken(config,'synthetic-credential-must-not-be-restored');
    const source={book:clone(next),kind:'Saved',label:'Synthetic source'},view:ComparisonReviewView={
      choices:Array.from({length:603},(_,i)=>({key:`synthetic-${i}`,side:i%2?'left':'right'})),
      history:[[]],category:'all',specific:'',region:0,context:'2',firstCell:true,linked:true,choiceScope:'filtered',keepScope:'difference',latest:[],uploads:{},
    };
    await store.saveComparisonReview('retained-review',{left:source,right:source,baseRevision:next.revision,view},true);
    await request(indexedDB.deleteDatabase(name));
    const retained=clone(connected.book);retained.title='Latest unsaved memory';retained.revision++;
    const retainedHistory:UndoHistory={undo:[...undo.undo,structuralUndo(connected.book,retained)],redo:[]};
    await store.preserveMemory({state:{...connected,book:retained,pending:[...connected.pending,{id:'retained-operation',label:'Retained memory',time:''}]},history:retainedHistory,photos:[]});
    store.close();
    const reopened=await Store.open(name);
    try{
      expect(await reopened.load()).toBeUndefined();
      const copies=await reopened.independentRecoveryCopies(),memory=copies.find(copy=>copy.kind==='memory')!;
      expect(memory.complete).toBe(true);
      await reopened.preserveMemory({state:{...connected,book:retained},history:retainedHistory,photos:[]});
      const restored=await reopened.recoverIndependentCopy(memory);
      expect(restored.book).toEqual(retained);expect(restored.syncPaused).toBe(true);expect(restored.remoteSha).toBe(connected.remoteSha);
      expect(restored.pending.map(operation=>operation.id)).toEqual([...connected.pending.map(operation=>operation.id),'retained-operation']);
      expect(await reopened.syncToken(config)).toBeUndefined();
      expect(await reopened.originals()).toEqual([original]);
      expect(new Uint8Array(await(await reopened.photo(photo.id)).blob.arrayBuffer())).toEqual(new Uint8Array(await photo.blob.arrayBuffer()));
      expect((await reopened.comparisonReview('retained-review'))!.view).toEqual(view);
      expect(await reopened.undoHistory(restored.version,retained.id)).toEqual(retainedHistory);
      expect(applyUndo(restored.book,retainedHistory.undo.at(-1)!).book).toEqual(connected.book);
      expect((await reopened.history()).some(item=>item.label==='Before Committed rename')).toBe(true);
      expect((await reopened.independentRecoveryCopies()).some(copy=>copy.source===memory.source&&copy.kind==='saved')).toBe(true);
      const afterRecovery=clone(restored);afterRecovery.book.title='Later memory after selected independent recovery';
      const later=await reopened.preserveMemory({state:afterRecovery,history:retainedHistory,photos:[]});
      const laterCopy=(await reopened.independentRecoveryCopies()).find(copy=>copy.id===later.id)!;
      expect(laterCopy.source).not.toBe(memory.source);
      expect((await reopened.independentRecoveryBackup(laterCopy)).state.book).toEqual(afterRecovery.book);
      reopened.close();
      const final=await Store.open(name);
      try{expect(await final.load()).toEqual(restored);expect((await final.comparisonReview('retained-review'))!.view?.choices).toHaveLength(603);}
      finally{final.close();}
    }finally{reopened.close();}
  });
  it('admits only into an unchanged empty database and refuses a competing restore or stale same-version writer',async()=>{
    const {name,store,saved}=await fixture();store.close();await request(indexedDB.deleteDatabase(name));
    const first=await Store.open(name),second=await Store.open(name);
    try{
      const copy=(await first.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
      const restored=await first.recoverIndependentCopy(copy);
      expect(restored.book).toEqual(saved.book);
      await expect(second.recoverIndependentCopy(copy)).rejects.toThrow('no longer empty or its identity changed');
      const overwrite=clone(restored.book);overwrite.title='Must not overwrite';
      await expect(second.save(overwrite,restored.version,'Stale writer')).rejects.toThrow('database was replaced');
      expect(await first.load()).toEqual(restored);
    }finally{first.close();second.close();}
  });
  it('keeps a successful primary commit truthful when its additional recovery write fails',async()=>{
    const {name,store,saved}=await fixture(),originalPut=IDBObjectStore.prototype.put,error=new DOMException('Independent copy quota','QuotaExceededError');
    const failure=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
      if(this.name==='records')throw error;
      return key===undefined?originalPut.call(this,value):originalPut.call(this,value,key);
    });
    const next=clone(saved.book);next.title='Primary commit must remain acknowledged';
    let committed:LocalState;
    try{committed=await store.save(next,saved.version,'Primary committed');}
    finally{failure.mockRestore();}
    try{
      expect(store.recoveryError).toBe(error);expect(await store.load()).toEqual(committed!);
      expect(committed!.pending.some(operation=>operation.label==='Primary committed')).toBe(true);
      await store.retryIndependentRecovery();expect(store.recoveryError).toBeUndefined();
      store.close();await request(indexedDB.deleteDatabase(name));
      const reopened=await Store.open(name);
      try{
        const copy=(await reopened.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
        expect((await reopened.recoverIndependentCopy(copy)).book.title).toBe(next.title);
      }finally{reopened.close();}
    }finally{store.close();}
  });
  it('preserves a memory branch after primary write rejection without inventing a primary acknowledgement',async()=>{
    const {name,store,saved}=await fixture(),originalPut=IDBObjectStore.prototype.put,error=new DOMException('Primary quota','QuotaExceededError');
    const next=clone(saved.book);next.title='Only independent memory has this';
    const failure=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
      if(this.transaction.db.name===name)throw error;
      return key===undefined?originalPut.call(this,value):originalPut.call(this,value,key);
    });
    try{await expect(store.save(next,saved.version,'Must remain unacknowledged')).rejects.toBe(error);}
    finally{failure.mockRestore();}
    try{
      expect(await store.load()).toEqual(saved);
      const history={undo:[structuralUndo(saved.book,next)],redo:[]};
      await store.preserveMemory({state:{...saved,book:next},history,photos:[]});
      store.close();await request(indexedDB.deleteDatabase(name));
      const reopened=await Store.open(name);
      try{
        const memory=(await reopened.independentRecoveryCopies()).find(copy=>copy.kind==='memory')!;
        const restored=await reopened.recoverIndependentCopy(memory);
        expect(restored.book.title).toBe(next.title);expect(restored.pending).toEqual(saved.pending);
        expect(await reopened.undoHistory(restored.version,next.id)).toEqual(history);
      }finally{reopened.close();}
    }finally{store.close();}
  });
  it('retains divergent saved and memory versions for explicit review instead of merging without a shared base',async()=>{
    const {name,store,saved}=await fixture(),memory=clone(saved.book);memory.title='Retained older-base memory';
    await store.preserveMemory({state:{...saved,book:memory},history:empty,photos:[]});
    const next=clone(saved.book);next.title='Newer independently saved version';
    await store.save(next,saved.version,'Newer peer commit');store.close();await request(indexedDB.deleteDatabase(name));
    const reopened=await Store.open(name);
    try{
      const copies=await reopened.independentRecoveryCopies(),retained=copies.find(copy=>copy.kind==='memory')!;
      await expect(reopened.recoverIndependentCopy(retained)).rejects.toThrow('different saved version');
      expect(await reopened.load()).toBeUndefined();
      expect((await reopened.independentRecoveryBackup(retained)).state.book).toEqual(memory);
      expect((await reopened.recoverIndependentCopy(copies.find(copy=>copy.kind==='saved')!)).book).toEqual(next);
      expect((await reopened.independentRecoveryCopies()).some(copy=>copy.id===retained.id)).toBe(true);
    }finally{reopened.close();}
  });
  it('serializes competing metadata commits in one primary sequence across tabs',async()=>{
    const {name,store}=await fixture(),other=await Store.open(name);
    try{
      await Promise.all(Array.from({length:12},(_,i)=>(i%2?store:other).rememberComparisonDeviceName(`Synthetic device ${i}`)));
      const latest=await store.comparisonDeviceName();store.close();other.close();await request(indexedDB.deleteDatabase(name));
      const reopened=await Store.open(name);
      try{
        const saved=(await reopened.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
        await reopened.recoverIndependentCopy(saved);expect(await reopened.comparisonDeviceName()).toBe(latest);
      }finally{reopened.close();}
    }finally{store.close();other.close();}
  });
  it('rolls back a failed admission and permits an explicit retry without dropping the independent copies',async()=>{
    const {name,store,saved}=await fixture();store.close();await request(indexedDB.deleteDatabase(name));
    const reopened=await Store.open(name),copy=(await reopened.independentRecoveryCopies()).find(copy=>copy.kind==='saved')!;
    const originalPut=IDBObjectStore.prototype.put,error=new DOMException('Recovery admission quota','QuotaExceededError');
    const failure=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
      if(this.transaction.db.name===name&&key==='current')throw error;
      return key===undefined?originalPut.call(this,value):originalPut.call(this,value,key);
    });
    try{await expect(reopened.recoverIndependentCopy(copy)).rejects.toBe(error);}
    finally{failure.mockRestore();}
    try{
      expect(await reopened.load()).toBeUndefined();
      expect((await reopened.independentRecoveryCopies()).some(candidate=>candidate.id===copy.id)).toBe(true);
      expect((await reopened.recoverIndependentCopy(copy)).book).toEqual(saved.book);
    }finally{reopened.close();}
  });
});
