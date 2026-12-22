import 'fake-indexeddb/auto';
import {describe,expect,it,vi} from 'vitest';
import {clone,createDemo,uid} from '../src/model';
import {request,Store,type LocalState} from '../src/storage';
import {applyUndo,structuralUndo,type UndoHistory} from '../src/undo-history';
import {captureData} from '../src/food-capture';
import {inspectPhoto} from '../src/food-photos';
import type {ComparisonReviewView} from '../src/comparison-host';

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
