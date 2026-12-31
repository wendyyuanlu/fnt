import 'fake-indexeddb/auto';
import {describe,expect,it,vi} from 'vitest';
import {uid} from '../src/model';
import {RecoveryStore,type RecoveryMutation,type RecoveryRecord} from '../src/recovery-store';

const put=(key:string,value:unknown):RecoveryMutation=>({kind:'put',store:'state',key,value});
const initial=():RecoveryRecord[]=>[
  {store:'state',key:'current',value:{version:1,book:{id:'synthetic-workbook',title:'Original'}}},
  {store:'state',key:'undo',value:{undo:[{patch:[]}],redo:[]}},
  {store:'state',key:'comparison:synthetic',value:{decisions:[{id:'one',choice:'local'}]}},
  {store:'history',key:'checkpoint',value:{book:{title:'Earlier'}}},
  {store:'originals',key:'source',value:{id:'source',name:'source.xlsx',data:'AAEC/w=='}},
];
async function fixture(){
  const store=new RecoveryStore(uid());
  await store.checkpoint('source','synthetic-primary',0,initial());
  return store;
}
describe('independent recovery storage',()=>{
  it('applies a contiguous snapshot independently without writing and rereading a duplicate batch',async()=>{
    const store=await fixture(),writes=vi.spyOn(IDBObjectStore.prototype,'put'),reads=vi.spyOn(IDBObjectStore.prototype,'get');
    const value={version:2,book:{id:'synthetic-workbook',title:'Saved once'}};
    try{
      const source=await store.batch('source','synthetic-primary',1,[put('current',value),put('device:sync-credential','synthetic-secret')]);
      expect(source).toMatchObject({sequence:1,checkpointSequence:0,complete:true,hasWorkbook:true});
      expect(writes.mock.contexts.filter(target=>target instanceof IDBObjectStore&&target.name==='batches')).toEqual([]);
      expect(reads.mock.calls.filter(([key],index)=>{
        const target=reads.mock.contexts[index];
        return target instanceof IDBObjectStore&&target.name==='batches'&&Array.isArray(key)&&key[1]===1;
      })).toEqual([]);
      value.book.title='Later caller mutation';
      const saved=await store.snapshot('source');
      expect(saved.records).toContainEqual({store:'state',key:'current',value:{version:2,book:{id:'synthetic-workbook',title:'Saved once'}}});
      expect(JSON.stringify(saved.records)).not.toContain('synthetic-secret');
    }finally{writes.mockRestore();reads.mockRestore();store.close();}
  });
  it('updates workbook existence atomically without materializing its payload for an unrelated batch',async()=>{
    const store=await fixture(),reads=vi.spyOn(IDBObjectStore.prototype,'get');
    try{
      expect((await store.batch('source','synthetic-primary',1,[put('device:comparison-name','Synthetic device')])).hasWorkbook).toBe(true);
      expect(reads.mock.calls.filter(([key],index)=>{
        const target=reads.mock.contexts[index];
        return target instanceof IDBObjectStore&&target.name==='records'&&Array.isArray(key)&&key[1]==='state'&&key[2]==='current';
      })).toEqual([]);
      expect((await store.batch('source','synthetic-primary',2,[{kind:'delete',store:'state',key:'current'}])).hasWorkbook).toBe(false);
      expect((await store.batch('source','synthetic-primary',3,[put('current',initial()[0].value)])).hasWorkbook).toBe(true);
      expect((await store.batch('source','synthetic-primary',4,[{kind:'range',store:'state',lower:'current',upper:'current',lowerOpen:false,upperOpen:false}])).hasWorkbook).toBe(false);
      expect((await store.batch('source','synthetic-primary',5,[put('current',initial()[0].value)])).hasWorkbook).toBe(true);
      expect((await store.batch('source','synthetic-primary',6,[{kind:'clear',store:'state'}])).hasWorkbook).toBe(false);
    }finally{reads.mockRestore();store.close();}
  });
  for(const mode of ['readonly','readwrite'] as const)it(`reopens an interrupted ${mode} connection without losing saved recovery records`,async()=>{
    const store=await fixture(),before=await store.snapshot('source'),transaction=IDBDatabase.prototype.transaction;
    let interrupted=false;
    const failure=vi.spyOn(IDBDatabase.prototype,'transaction').mockImplementation(function(this:IDBDatabase,...args:Parameters<typeof transaction>){
      if(this.name===store.name&&(args[1]??'readonly')===mode&&!interrupted){
        interrupted=true;this.close();throw new DOMException('Synthetic independent recovery connection is closing','InvalidStateError');
      }
      return transaction.apply(this,args);
    });
    try{
      if(mode==='readonly')expect(await store.snapshot('source')).toEqual(before);
      else{
        await store.batch('source','synthetic-primary',1,[put('after-reopen','retained')]);
        const saved=await store.snapshot('source');
        expect(saved.source.sequence).toBe(1);expect(saved.records).toEqual(expect.arrayContaining(before.records));
        expect(saved.records).toContainEqual({store:'state',key:'after-reopen',value:'retained'});
      }
      expect(interrupted).toBe(true);
    }finally{failure.mockRestore();store.close();}
  });
  it('retains journal, Undo, comparison decisions and original bytes after the primary database is absent',async()=>{
    const store=await fixture(),photo={id:'photo',blob:new Blob([new Uint8Array([0,1,2,255])],{type:'image/png'})};
    try{
      await store.batch('source','synthetic-primary',1,[
        put('journal:entry:1',{version:2,forward:[{patch:[{path:['title'],exists:true,value:'Latest'}]}]}),
        {kind:'put',store:'photos',key:photo.id,value:photo},
      ]);
      const saved=await store.snapshot('source');
      expect(saved.source.sequence).toBe(1);
      expect(saved.records.filter(record=>record.store!=='photos'&&record.key!=='journal:entry:1')).toEqual(expect.arrayContaining(initial()));
      const bytes=(saved.records.find(record=>record.store==='photos')!.value as typeof photo).blob;
      expect([...new Uint8Array(await bytes.arrayBuffer())]).toEqual([0,1,2,255]);
      store.close();
      const reopened=new RecoveryStore(store.name);
      try{expect((await reopened.snapshot('source')).records).toEqual(saved.records);}finally{reopened.close();}
    }finally{store.close();}
  });
  it('queues out-of-order cross-tab commits without acknowledging a gap or fabricating a checkpoint',async()=>{
    const store=new RecoveryStore(uid());
    try{
      expect((await store.batch('source','synthetic-primary',2,[put('two',2)])).complete).toBe(false);
      await expect(store.snapshot('source')).rejects.toThrow('No complete independent recovery checkpoint');
      expect((await store.checkpoint('source','synthetic-primary',0,initial())).sequence).toBe(0);
      expect((await store.snapshot('source')).records.some(record=>record.key==='two')).toBe(false);
      expect((await store.batch('source','synthetic-primary',1,[put('one',1)])).sequence).toBe(2);
      const saved=await store.snapshot('source');
      expect(saved.records).toEqual(expect.arrayContaining([
        {store:'state',key:'one',value:1},{store:'state',key:'two',value:2},
      ]));
      await store.checkpoint('source','synthetic-primary',0,[]);
      expect(await store.snapshot('source')).toEqual(saved);
    }finally{store.close();}
  });
  it('applies deletes and journal range compaction atomically without removing other stores',async()=>{
    const store=await fixture();
    try{
      await store.batch('source','synthetic-primary',1,[put('journal:entry:1',1),put('journal:entry:2',2),put('kept',3)]);
      await store.batch('source','synthetic-primary',2,[
        {kind:'range',store:'state',lower:'journal:entry:',upper:'journal:entry:\uffff',lowerOpen:false,upperOpen:false},
        {kind:'delete',store:'state',key:'undo'},{kind:'clear',store:'history'},
      ]);
      const saved=await store.snapshot('source');
      expect(saved.records.some(record=>record.key.startsWith('journal:entry:')||record.key==='undo'||record.store==='history')).toBe(false);
      expect(saved.records).toEqual(expect.arrayContaining([{store:'state',key:'kept',value:3},initial().find(record=>record.store==='originals')]));
    }finally{store.close();}
  });
  it('never persists device credentials, including batches waiting for a missing sequence',async()=>{
    const store=new RecoveryStore(uid());
    try{
      await store.checkpoint('source','synthetic-primary',0,[...initial(),{store:'state',key:'device:sync-credential',value:'synthetic-secret'}]);
      await store.batch('source','synthetic-primary',2,[put('device:sync-credential','synthetic-secret'),put('safe','safe')]);
      const db=await new Promise<IDBDatabase>((resolve,reject)=>{const request=indexedDB.open(store.name);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
      try{
        const tx=db.transaction(['records','batches']),read=(name:string)=>new Promise<unknown[]>((resolve,reject)=>{
          const request=tx.objectStore(name).getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
        });
        expect(JSON.stringify(await Promise.all([read('records'),read('batches')]))).not.toContain('synthetic-secret');
      }finally{db.close();}
    }finally{store.close();}
  });
  it('does not replace a checkpoint on source mismatch or failed record writes',async()=>{
    const store=await fixture(),before=await store.snapshot('source');
    try{
      await expect(store.checkpoint('source','different-primary',5,[])).rejects.toThrow('different database');
      const original=IDBObjectStore.prototype.put,error=new DOMException('Synthetic recovery quota','QuotaExceededError');
      const failure=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
        if(this.name==='records')throw error;
        return key===undefined?original.call(this,value):original.call(this,value,key);
      });
      try{await expect(store.batch('source','synthetic-primary',1,[put('new','unsaved')])).rejects.toBe(error);}
      finally{failure.mockRestore();}
      expect(await store.snapshot('source')).toEqual(before);
    }finally{store.close();}
  });
  it('preserves independent memory branches with exact compare-and-swap rather than overwriting newer copies',async()=>{
    const store=await fixture(),branch={id:'tab-one',source:'source',sequence:0,updated:new Date().toISOString(),value:{title:'Retained memory',undo:[]}};
    try{
      await store.preserveBranch(branch,undefined);
      await store.preserveBranch({...branch,sequence:1,value:{title:'Newer memory',undo:[]}},0);
      await expect(store.preserveBranch({...branch,sequence:2},0)).rejects.toThrow('Neither copy was overwritten');
      await expect(store.preserveBranch({...branch,source:'replacement',sequence:2},1)).rejects.toThrow('Neither copy was overwritten');
      expect(await store.branches()).toEqual([{...branch,sequence:1,value:{title:'Newer memory',undo:[]}}]);
      await store.preserveBranch({...branch,id:'tab-two',value:{title:'Other tab',undo:[]}},undefined);
      expect(await store.branches()).toHaveLength(2);
    }finally{store.close();}
  });
  for(const name of ['sources','branches','branch-values'])it(`reports a ${name} write failure without an unhandled callback exception or partial recovery acknowledgement`,async()=>{
    const store=await fixture(),before=await store.snapshot('source'),putRecord=IDBObjectStore.prototype.put;
    const error=new DOMException('Synthetic independent recovery quota','QuotaExceededError');
    const failure=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
      if(this.name===name&&(name!=='sources'||value&&typeof value==='object'&&'sequence'in value&&value.sequence===1))throw error;
      return key===undefined?putRecord.call(this,value):putRecord.call(this,value,key);
    });
    try{
      if(name==='sources')await expect(store.batch('source','synthetic-primary',1,[put('new','not committed')])).rejects.toBe(error);
      else await expect(store.preserveBranch({id:'rejected-memory',source:'source',sequence:0,updated:new Date().toISOString(),value:{}},undefined)).rejects.toBe(error);
    }finally{failure.mockRestore();}
    try{
      expect(await store.snapshot('source')).toEqual(before);expect(await store.branchHeads()).toEqual([]);
    }finally{store.close();}
  });
});
