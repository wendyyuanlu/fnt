export const recoveryStoreNames=['state','history','originals','photos'] as const;
export type RecoveryStoreName=typeof recoveryStoreNames[number];
export interface RecoveryRecord {store:RecoveryStoreName;key:string;value:unknown}
export type RecoveryMutation=
  |{kind:'put';store:RecoveryStoreName;key:string;value:unknown}
  |{kind:'delete';store:RecoveryStoreName;key:string}
  |{kind:'range';store:RecoveryStoreName;lower?:string;upper?:string;lowerOpen:boolean;upperOpen:boolean}
  |{kind:'clear';store:RecoveryStoreName};
export interface RecoverySource {
  id:string;database:string;sequence:number;checkpointSequence:number;complete:boolean;hasWorkbook:boolean;updated:string;
}
export interface RecoveryCheckpoint {source:RecoverySource;records:RecoveryRecord[]}
interface StoredRecord extends RecoveryRecord {source:string}
interface RecoveryBatch {source:string;database:string;sequence:number;changes:RecoveryMutation[]}
export interface RecoveryBranch {
  id:string;source:string;sequence:number;updated:string;value:unknown;
}
export type RecoveryBranchHead=Omit<RecoveryBranch,'value'>;
const credential='device:sync-credential';
const credentialChange=(change:RecoveryMutation)=>(change.kind==='put'||change.kind==='delete')&&change.store==='state'&&change.key===credential;
const metadata=(id:string,database:string,sequence=0,complete=false):RecoverySource=>({
  id,database,sequence,checkpointSequence:sequence,complete,hasWorkbook:false,updated:new Date().toISOString(),
});
const sourceRange=(source:string,store?:RecoveryStoreName)=>IDBKeyRange.bound(store?[source,store]:[source],store?[source,store,[]]:[source,[]]);
const finished=(tx:IDBTransaction)=>new Promise<void>((resolve,reject)=>{
  tx.addEventListener('complete',()=>resolve(),{once:true});
  tx.addEventListener('abort',()=>reject(tx.error??Error('Independent recovery transaction aborted.')),{once:true});
});
const result=<T>(request:IDBRequest<T>)=>new Promise<T>((resolve,reject)=>{
  request.addEventListener('success',()=>resolve(request.result),{once:true});
  request.addEventListener('error',()=>reject(request.error),{once:true});
});
function validateSource(id:string,database:string,sequence:number):void{
  if(typeof id!=='string'||!id||typeof database!=='string'||!database||!Number.isSafeInteger(sequence)||sequence<0){
    throw Error('Invalid independent recovery source. Nothing was replaced.');
  }
}
function validateMutation(change:RecoveryMutation):void{
  if(!change||!recoveryStoreNames.includes(change.store)||
    !['put','delete','range','clear'].includes(change.kind)||
    (change.kind==='put'||change.kind==='delete')&&(typeof change.key!=='string'||!change.key)||
    change.kind==='range'&&(
      change.lower!==undefined&&typeof change.lower!=='string'||
      change.upper!==undefined&&typeof change.upper!=='string'||
      typeof change.lowerOpen!=='boolean'||typeof change.upperOpen!=='boolean'
    ))throw Error('Invalid independent recovery change. Nothing was replaced.');
}
function applyChanges(tx:IDBTransaction,id:string,changes:readonly RecoveryMutation[]):void{
  const records=tx.objectStore('records');
  for(const change of changes){
    if(credentialChange(change))continue;
    if(change.kind==='put')records.put({source:id,store:change.store,key:change.key,value:change.value} satisfies StoredRecord);
    else if(change.kind==='delete')records.delete([id,change.store,change.key]);
    else if(change.kind==='clear')records.delete(sourceRange(id,change.store));
    else{
      const lower=change.lower===undefined?[id,change.store]:[id,change.store,change.lower];
      const upper=change.upper===undefined?[id,change.store,[]]:[id,change.store,change.upper];
      records.delete(IDBKeyRange.bound(lower,upper,change.lower===undefined?false:change.lowerOpen,change.upper===undefined?false:change.upperOpen));
    }
  }
}
function applyBatch(tx:IDBTransaction,source:RecoverySource,sequence:number,changes:readonly RecoveryMutation[],failed:(error:unknown)=>void):void{
  applyChanges(tx,source.id,changes);
  tx.objectStore('batches').delete([source.id,sequence]);
  const current=tx.objectStore('records').count([source.id,'state','current']);
  current.onsuccess=()=>{
    try{
      const next={...source,sequence,hasWorkbook:current.result!==0,updated:new Date().toISOString()};
      tx.objectStore('sources').put(next);drain(tx,next,failed);
    }catch(error){failed(error);}
  };
}
function drain(tx:IDBTransaction,source:RecoverySource,failed:(error:unknown)=>void):void{
  if(!source.complete)return;
  const request=tx.objectStore('batches').get([source.id,source.sequence+1]);
  request.onsuccess=()=>{
    try{
      const batch=request.result as RecoveryBatch|undefined;
      if(!batch)return;
      if(batch.source!==source.id||batch.database!==source.database||batch.sequence!==source.sequence+1)throw Error('Independent recovery sequence is damaged.');
      for(const change of batch.changes)validateMutation(change);
      applyBatch(tx,source,batch.sequence,batch.changes,failed);
    }catch(error){failed(error);}
  };
}
export class RecoveryStore {
  private database?:IDBDatabase;
  private opening?:Promise<IDBDatabase>;
  private closed=false;
  constructor(readonly name='fnt-independent-recovery-v1'){}
  private async connection():Promise<IDBDatabase>{
    if(this.closed)throw Error('Independent recovery storage is closed.');
    if(this.database)return this.database;
    if(this.opening)return this.opening;
    this.opening=new Promise<IDBDatabase>((resolve,reject)=>{
      let settled=false;
      const fail=(error:unknown)=>{if(settled)return;settled=true;clearTimeout(timer);reject(error);};
      const timer=setTimeout(()=>fail(Error('Independent recovery storage did not open. Current memory is not confirmed protected.')),15000);
      let request:IDBOpenDBRequest;
      try{request=indexedDB.open(this.name,1);}catch(error){fail(error);return;}
      request.onupgradeneeded=()=>{
        const db=request.result;
        db.createObjectStore('sources',{keyPath:'id'});
        db.createObjectStore('records',{keyPath:['source','store','key']});
        db.createObjectStore('batches',{keyPath:['source','sequence']});
        db.createObjectStore('branches',{keyPath:'id'});
        db.createObjectStore('branch-values',{keyPath:'id'});
      };
      request.onblocked=()=>fail(Error('Independent recovery storage is blocked by another page. Current memory is not confirmed protected.'));
      request.onerror=()=>fail(request.error??Error('Independent recovery storage could not open.'));
      request.onsuccess=()=>{
        const db=request.result;
        if(settled||this.closed){db.close();if(!settled)fail(Error('Independent recovery storage closed while opening.'));return;}
        settled=true;clearTimeout(timer);this.database=db;
        const close=()=>{if(this.database===db)this.database=undefined;db.close();};
        db.onversionchange=close;db.onclose=()=>{if(this.database===db)this.database=undefined;};
        resolve(db);
      };
    }).finally(()=>{this.opening=undefined;});
    return this.opening;
  }
  private async transaction(stores:string|string[],mode:IDBTransactionMode='readonly'):Promise<IDBTransaction>{
    const db=await this.connection(),start=(connection:IDBDatabase)=>connection.transaction(stores,mode,mode==='readwrite'?{durability:'strict'}:undefined);
    try{return start(db);}
    catch(cause){
      if(!(cause instanceof DOMException)||cause.name!=='InvalidStateError'||this.closed)throw cause;
      if(this.database===db)this.database=undefined;
      db.close();return start(await this.connection());
    }
  }
  private write():Promise<IDBTransaction>{
    return this.transaction(['sources','records','batches','branches','branch-values'],'readwrite');
  }
  async checkpoint(id:string,database:string,sequence:number,records:readonly RecoveryRecord[]):Promise<RecoverySource>{
    validateSource(id,database,sequence);
    for(const record of records)validateMutation({kind:'put',...record});
    const tx=await this.write(),done=finished(tx),sources=tx.objectStore('sources'),saved=sources.get(id);
    let failure:unknown;
    const failed=(error:unknown)=>{failure=error;tx.abort();};
    saved.onsuccess=()=>{
      try{
        const current=saved.result as RecoverySource|undefined;
        if(current&&current.database!==database)throw Error('Independent recovery identity belongs to a different database. Nothing was replaced.');
        if(current?.complete&&current.sequence>=sequence)return;
        tx.objectStore('records').delete(sourceRange(id));
        applyChanges(tx,id,records.map(record=>({kind:'put',...record})));
        tx.objectStore('batches').delete(IDBKeyRange.bound([id,0],[id,sequence]));
        const next={...metadata(id,database,sequence,true),hasWorkbook:records.some(record=>record.store==='state'&&record.key==='current')};
        sources.put(next);drain(tx,next,failed);
      }catch(error){failed(error);}
    };
    try{await done;}catch(error){throw failure??error;}
    return(await this.source(id))!;
  }
  async batch(id:string,database:string,sequence:number,changes:readonly RecoveryMutation[]):Promise<RecoverySource>{
    validateSource(id,database,sequence);
    if(sequence===0)throw Error('Independent recovery batches must follow a checkpoint.');
    for(const change of changes)validateMutation(change);
    const tx=await this.write(),done=finished(tx),sources=tx.objectStore('sources'),saved=sources.get(id);
    let failure:unknown;
    const failed=(error:unknown)=>{failure=error;tx.abort();};
    saved.onsuccess=()=>{
      try{
        const current=saved.result as RecoverySource|undefined;
        if(current&&current.database!==database)throw Error('Independent recovery identity belongs to a different database. Nothing was replaced.');
        if(current?.complete&&current.sequence>=sequence)return;
        const next=current??metadata(id,database);
        if(next.complete&&next.sequence+1===sequence){applyBatch(tx,next,sequence,changes,failed);return;}
        sources.put(next);
        tx.objectStore('batches').put({source:id,database,sequence,changes:changes.filter(change=>!credentialChange(change))} satisfies RecoveryBatch);
        drain(tx,next,failed);
      }catch(error){failed(error);}
    };
    try{await done;}catch(error){throw failure??error;}
    return(await this.source(id))!;
  }
  async source(id:string):Promise<RecoverySource|undefined>{
    const tx=await this.transaction('sources'),done=finished(tx),saved=result(tx.objectStore('sources').get(id));
    const [value]=await Promise.all([saved,done]);return value as RecoverySource|undefined;
  }
  async sources():Promise<RecoverySource[]>{
    const tx=await this.transaction('sources'),done=finished(tx),saved=result(tx.objectStore('sources').getAll());
    const [values]=await Promise.all([saved,done]);return values as RecoverySource[];
  }
  async snapshot(id:string):Promise<RecoveryCheckpoint>{
    const tx=await this.transaction(['sources','records']),done=finished(tx);
    const source=result(tx.objectStore('sources').get(id)),records=result(tx.objectStore('records').getAll(sourceRange(id)));
    const [head,values]=await Promise.all([source,records,done]);
    if(!head?.complete)throw Error('No complete independent recovery checkpoint is available. Memory copies must not be presented as complete database recovery.');
    return{source:head as RecoverySource,records:(values as StoredRecord[]).map(({store,key,value})=>({store,key,value}))};
  }
  async preserveBranch(branch:RecoveryBranch,expectedSequence:number|undefined):Promise<void>{
    validateSource(branch.source,'memory',branch.sequence);
    if(typeof branch.id!=='string'||!branch.id||typeof branch.updated!=='string'||!Number.isFinite(Date.parse(branch.updated)))throw Error('Invalid memory recovery copy.');
    const tx=await this.write(),done=finished(tx),branches=tx.objectStore('branches'),saved=branches.get(branch.id);
    let failure:unknown;
    saved.onsuccess=()=>{
      try{
        const previous=saved.result as RecoveryBranch|undefined;
        if(previous&&(previous.source!==branch.source||previous.sequence!==expectedSequence)||!previous&&expectedSequence!==undefined){
          throw Error('A newer memory recovery copy already exists. Neither copy was overwritten.');
        }
        if(previous&&branch.sequence<=previous.sequence)throw Error('Memory recovery copies must advance their sequence.');
        const {value,...head}=branch;
        branches.put(head);tx.objectStore('branch-values').put({id:branch.id,value});
      }catch(error){failure=error;tx.abort();}
    };
    try{await done;}catch(error){throw failure??error;}
  }
  async branchHeads():Promise<RecoveryBranchHead[]>{
    const tx=await this.transaction('branches'),done=finished(tx),saved=result(tx.objectStore('branches').getAll());
    const [values]=await Promise.all([saved,done]);return values as RecoveryBranchHead[];
  }
  async branch(id:string):Promise<RecoveryBranch>{
    const tx=await this.transaction(['branches','branch-values']),done=finished(tx);
    const head=result(tx.objectStore('branches').get(id)),payload=result(tx.objectStore('branch-values').get(id));
    const [metadata,record]=await Promise.all([head,payload,done]);
    if(!metadata||!record)throw Error('This independent memory copy is no longer available. Nothing was replaced.');
    return{...metadata,value:record.value} as RecoveryBranch;
  }
  async branches():Promise<RecoveryBranch[]>{
    const heads=await this.branchHeads();
    return Promise.all(heads.map(head=>this.branch(head.id)));
  }
  close():void{this.closed=true;this.database?.close();this.database=undefined;}
}
