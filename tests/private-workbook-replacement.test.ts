import 'fake-indexeddb/auto';
import {describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {GitHubAuthenticationError,sameGitHubDestination} from '../src/github-client';
import {blankSheet,clone,key,uid,type Workbook} from '../src/model';
import {Store,encode64,readPrivateWorkbook,readReplacementWorkbook,request,syncGitHub,type Backup,type LocalState,type PrivateWorkbookSource} from '../src/storage';
import {ArchiveEncoder,readArchive} from '../src/archive';
import * as archives from '../src/archive';
import {syncCodec} from '../src/sync-codec';
import * as syncProcessing from '../src/sync-processing';
import {captureData} from '../src/food-capture';
import {inspectPhoto} from '../src/food-photos';

const config={owner:'example',repo:'private',branch:'main',path:'replacement.json'};
const original={id:'invented-original',name:'Invented.xlsx',data:'AA=='};
function fixture(title='Invented replacement only'):Workbook{
  const sheet=blankSheet('Invented',4,2);
  sheet.cells[key(sheet.rows[1].id,sheet.columns[0].id)]={value:1};
  return{schema:1,id:uid(),title,revision:4,sheets:[sheet],tables:[],names:[],pickerSources:{}};
}
const source=(book=fixture('Invented GitHub copy')):PrivateWorkbookSource=>({config:clone(config),sha:'inspected-remote',book,originals:[]});
const raw=(name:string)=>request(indexedDB.open(name));
const records=(db:IDBDatabase,store='state')=>request(db.transaction(store).objectStore(store).getAll());
async function recovery(store:Store,label:string):Promise<Backup>{
  const entry=(await store.history()).find(entry=>entry.label===label)!;
  expect(entry.backup).toBeDefined();
  return await readArchive(entry.backup!) as Backup;
}
class Endpoint{
  sha='inspected-remote';book:Workbook;originals:Backup['originals']=[];puts=0;reads=0;replacement=true;
  race:409|422|undefined;getStatus=200;ack:'normal'|'missing'|'lost'='normal';
  constructor(book=fixture('Invented displaced remote')){this.book=clone(book);}
  fetch:typeof fetch=async(input,init)=>{
    if(!String(input).includes('/contents/'))return Response.json({private:true,has_pages:false});
    if(init?.method!=='PUT'){
      this.reads++;
      return Response.json({sha:this.sha,content:encode64(JSON.stringify({format:'fnt-sync-v1',book:this.book,originals:this.originals,operations:[]}))},{status:this.getStatus});
    }
    this.puts++;
    const body=JSON.parse(String(init.body)) as {sha:string;content:string;message:string};
    if(this.replacement)expect(body.message).toContain('explicitly replace');
    else expect(body.message).not.toContain('explicitly replace');
    if(this.race){this.sha='newer-unseen-revision';this.book.title='Invented concurrent remote';return Response.json({}, {status:this.race});}
    expect(body.sha).toBe(this.sha);
    const written=syncCodec({kind:'unpack',value:body.content}) as {book:Workbook;originals:Backup['originals']};
    const bytes=Buffer.from(body.content,'base64');
    this.book=written.book;this.originals=written.originals;this.sha=createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    if(this.ack==='lost')throw Error('Invented lost acknowledgement');
    return Response.json(this.ack==='missing'?{}:{content:{sha:this.sha}});
  };
}
const local=(book=fixture('Invented selected local')):LocalState=>({book,version:1,pending:[],updated:'',sync:clone(config)});

function privateCopyInitializer():Script{
  const file=ts.createSourceFile('app.ts',readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  const controller=file.statements.find((node):node is ts.FunctionDeclaration=>ts.isFunctionDeclaration(node)&&node.name?.text==='openWorkbookCopy');
  if(!controller?.body)throw Error('Private-copy controller was not found');
  let initialize:ts.ArrowFunction|undefined;
  let capture:ts.VariableStatement|undefined;
  const visit=(node:ts.Node):void=>{
    if(ts.isVariableStatement(node)&&node.declarationList.declarations.some(declaration=>ts.isIdentifier(declaration.name)&&declaration.name.text==='capturedGeneration'))capture=node;
    if(ts.isPropertyAssignment(node)&&node.name.getText(file)==='initialize'&&ts.isArrowFunction(node.initializer))initialize=node.initializer;
    else ts.forEachChild(node,visit);
  };
  visit(controller.body);
  if(!initialize||!capture)throw Error('Private-copy initialization callback or session capture was not found');
  return new Script(ts.transpileModule(`(()=>{${capture.getText(file)}return (${initialize.getText(file)});})()`,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText);
}

describe('explicit local replacement from a private workbook',()=>{
  it('rechecks packed primary bytes and reloads the newer copy when storage changes during worker decode',async()=>{
    const name=uid(),store=await Store.open(name),book=fixture('Initial packed copy'),sheet=book.sheets[0];
    sheet.cells[key(sheet.rows[1].id,sheet.columns[0].id)]={value:'x'.repeat(16*1024*1024)};
    const saved=await store.save(book,0,'Initial'),reopened=await Store.open(name),db=await raw(name);
    const process=syncProcessing.runSyncCodec;
    let decodes=0,newer:LocalState|undefined;
    try{
      expect((await request(db.transaction('state').objectStore('state').get('current'))).book.format).toBe('fnt-primary-book-v1');
      const next=clone(saved.book);next.title='Newer saved copy';
      vi.spyOn(syncProcessing,'runSyncCodec').mockImplementation(async message=>{
        const result=await process(message);
        if(message.kind==='primary-unpack'&&++decodes===1)newer=await store.save(next,saved.version,'Concurrent edit');
        return result;
      });
      expect(await reopened.load()).toEqual(newer);
      expect(decodes).toBe(2);
    }finally{vi.restoreAllMocks();db.close();reopened.close();store.close();}
  });
  it.each([false,true])('reads only the selected checkpoint, retaining legacy and packed compatibility: %s',async(packed)=>{
    const name=uid(),store=await Store.open(name),db=await raw(name),book=fixture('Selected checkpoint'),encoder=new ArchiveEncoder();
    const snapshot={book,undefinedPaths:[]};
    const storedBook=packed?{format:'fnt-primary-book-v1',payload:encoder.compress(encoder.stateParts(snapshot))}:book;
    try{
      await request(db.transaction('history','readwrite').objectStore('history').put({id:'selected',label:'Retained',time:'2027-01-02T00:00:00Z',book:storedBook}));
      expect(await store.historyEntries()).toEqual([{id:'selected',label:'Retained',time:'2027-01-02T00:00:00Z'}]);
      expect((await store.readCheckpoint('selected'))!.book).toEqual(book);
      expect(await store.readCheckpoint('unavailable')).toBeUndefined();
    }finally{db.close();store.close();}
  });
  it('lists a damaged packed checkpoint without decoding it or hiding its independent recovery archive',async()=>{
    const name=uid(),store=await Store.open(name),db=await raw(name),backup=new Blob(['Retained independent recovery']);
    try{
      await request(db.transaction('history','readwrite').objectStore('history').put({id:'damaged',label:'Retained recovery',time:'2027-01-02T00:00:00Z',book:{format:'fnt-primary-book-v1',payload:'corrupt'},backup}));
      const entries=await store.historyEntries();
      expect(entries).toHaveLength(1);expect('book'in entries[0]).toBe(false);
      expect(await (entries[0].backup as Blob).text()).toBe('Retained independent recovery');
      await expect(store.readCheckpoint('damaged')).rejects.toThrow();
    }finally{db.close();store.close();}
  });
  it('refuses damaged checkpoint metadata instead of returning a successful empty menu',async()=>{
    const name=uid(),store=await Store.open(name),db=await raw(name);
    try{
      await request(db.transaction('history','readwrite').objectStore('history').put({id:'damaged',label:5,time:'2027-01-02T00:00:00Z',book:fixture()}));
      await expect(store.historyEntries()).rejects.toThrow('metadata is damaged');
    }finally{db.close();store.close();}
  });
  it.each([false,true])('retains only a verified packed remote preview and refuses metadata mismatch: %s',async(mismatch)=>{
    const store=await Store.open(uid()),endpoint=new Endpoint(),sheet=endpoint.book.sheets[0];
    const address=key(sheet.rows[1].id,sheet.columns[0].id);
    sheet.cells[address]={formula:{kind:'literal',value:5},value:undefined};
    try{
      const saved=await store.save(fixture('Prior local copy'),0,'Initial');
      const inspected=await readReplacementWorkbook(config,'invented',endpoint.fetch);
      expect('sheets'in inspected.book).toBe(false);
      expect(inspected.packedBook.format).toBe('fnt-primary-book-v1');
      if(mismatch){
        inspected.book.title='Unverified preview title';
        await expect(store.usePrivateWorkbook(inspected,saved.version)).rejects.toThrow('does not match its preview');
        expect(await store.load()).toEqual(saved);
      }else{
        const result=await store.usePrivateWorkbook(inspected,saved.version);
        expect(result.book).toEqual({...endpoint.book,revision:result.book.revision});
        expect(result.book.sheets[0].cells[address]).toEqual({formula:{kind:'literal',value:5},value:undefined});
        expect((await store.syncBase(config,inspected.sha))!.sheets[0].cells[address]).toEqual(sheet.cells[address]);
        expect((await recovery(store,'Before using latest GitHub copy')).state.book.title).toBe(saved.book.title);
        expect(store.recoveryError).toBeUndefined();
      }
    }finally{store.close();}
  });
  it('freezes exact recovery state and formula templates before awaiting without cloning the workbook',async()=>{
    const store=await Store.open(uid()),state=local(),sheet=state.book.sheets[0];
    const address=key(sheet.rows[1].id,sheet.columns[0].id),formula={kind:'literal' as const,value:3};
    sheet.cells[address]={formula};
    const structured=globalThis.structuredClone;
    const cloning=vi.spyOn(globalThis,'structuredClone').mockImplementation(<T>(value:T,options?:StructuredSerializeOptions):T=>{
      if(value===state||value===state.book)throw Error('Whole recovery workbook clone');
      return structured(value,options);
    });
    try{
      const backup=store.backupBlob(state,state.book,false,[],true);
      state.book.title='Changed while attachments are read';
      formula.value=7;sheet.cells[address]={value:9};
      const restored=await readArchive(await backup) as Backup;
      expect(restored.state.book.title).toBe('Invented selected local');
      expect(restored.state.book.sheets[0].cells[address]).toEqual({formula:{kind:'literal',value:3}});
    }finally{cloning.mockRestore();store.close();}
  });
  it.each(['published snapshot','unchanged','damaged primary','damaged journal','failed load'])('reuses only the exact validated packed local state: %s',async(mode)=>{
    const name=uid(),store=await Store.open(name),book=fixture(),sheet=book.sheets[0];
    const address=key(sheet.rows[1].id,sheet.columns[0].id);
    sheet.cells[address]={value:'x'.repeat(16*1024*1024)};
    try{
      const first=await store.save(book,0,'Large local copy',false,undefined,mode==='published snapshot'?{publishedSnapshot:'invented-version'}:undefined);
      const saved=mode==='published snapshot'?first:(await store.load())!;
      const unchanged=mode==='unchanged'||mode==='published snapshot';
      if(!unchanged){
        const db=await raw(name),state=db.transaction('state','readwrite').objectStore('state');
        if(mode==='damaged primary'){
          const current=await request(state.get('current'));
          await request(state.put({...current,book:{...current.book,payload:'invalid'}},'current'));
        }else if(mode==='damaged journal'){
          const head=await request(state.get('journal:head'));
          await request(state.put({...head,revision:head.revision+1},'journal:head'));
        }else{
          const head=await request(state.get('journal:head')),revision=head.revision+1;
          await request(state.put({...head,state:{...head.state,version:saved.version+1},count:1,revision},'journal:head'));
          await request(state.put({version:saved.version+1,book:book.id,revision,forward:[{cells:[{sheet:sheet.id,key:address,value:{value:{}}}]}]},`journal:entry:${String(saved.version+1).padStart(16,'0')}`));
        }
        db.close();
      }
      if(mode==='failed load')await expect(store.load()).rejects.toThrow();
      const decode=vi.spyOn(archives,'decompressArchive');
      try{
        if(unchanged){
          const result=await store.usePrivateWorkbook(source(),saved.version,{localBook:saved.book});
          expect(result.book.title).toBe('Invented GitHub copy');
          expect(decode.mock.calls).toHaveLength(0);
          expect(store.recoveryError).toBeUndefined();
          expect((await store.independentRecoveryCopies()).some(copy=>copy.complete)).toBe(true);
        }else{
          await expect(store.usePrivateWorkbook(source(),saved.version+(mode==='failed load'?1:0),{localBook:saved.book})).rejects.toThrow();
          expect((await store.history()).some(entry=>entry.label==='Before using latest GitHub copy')).toBe(false);
        }
      }finally{decode.mockRestore();}
      if(unchanged){
        expect((await recovery(store,'Before using latest GitHub copy')).state.book.sheets[0].cells[address]).toEqual(sheet.cells[address]);
      }
    }finally{store.close();}
  },30000);
  it('freezes a large selected copy without cloning its whole graph during local recovery',async()=>{
    const store=await Store.open(uid()),incoming=source(),sheet=incoming.book.sheets[0];
    const cellKey=key(sheet.rows[1].id,sheet.columns[0].id),text='x'.repeat(16*1024*1024);
    sheet.cells[cellKey]={value:text,formula:undefined};
    const saved=await store.save(fixture('Local recovery remains independent'),0,'Initial');
    const load=store.load.bind(store),structured=globalThis.structuredClone;
    const cloning=vi.spyOn(globalThis,'structuredClone').mockImplementation(<T>(value:T,options?:StructuredSerializeOptions):T=>{
      if(value===incoming||value===incoming.book)throw Error('Whole selected workbook clone');
      return structured(value,options);
    });
    vi.spyOn(store,'load').mockImplementationOnce(async()=>{
      incoming.book.title='Changed after admission';
      sheet.cells[cellKey]={value:'Changed after admission'};
      return load();
    });
    try{
      const result=await store.usePrivateWorkbook(incoming,saved.version);
      expect(result.book.title).toBe('Invented GitHub copy');
      expect(result.book.sheets[0].cells[cellKey]).toEqual({value:text,formula:undefined});
      expect(Object.hasOwn(result.book.sheets[0].cells[cellKey],'formula')).toBe(true);
      result.book.sheets[0].cells[cellKey].value='Changed after replacement';
      expect(sheet.cells[cellKey].value).toBe('Changed after admission');
      const base=await store.syncBase(incoming.config,incoming.sha);
      expect(base!.sheets[0].cells[cellKey]).toEqual({value:text,formula:undefined});
      expect(base!.title).toBe('Invented GitHub copy');
      expect((await recovery(store,'Before using latest GitHub copy')).state.book.title).toBe(saved.book.title);
    }finally{cloning.mockRestore();store.close();}
  },30000);
  it('roundtrips toolbar layout through Replace GitHub with this copy and a second client reload',async()=>{
    const book=fixture(),names=[uid(),uid()],stores=await Promise.all(names.map(name=>Store.open(name)));
    book.toolbarOrder=['action:undo','action:bold','action:italic'];book.toolbarDividers=['action:undo'];
    const endpoint=new Endpoint(book),chosen=['action:italic','action:bold','action:undo','action:future-tool'];
    try{
      const saved=await Promise.all(stores.map(async(store,index)=>{
        const local=clone(book);local.sheetTabCollapsed=[`device-${index}`];
        return store.save(local,0,'Initial');
      }));
      const arranged=clone(saved[0].book);arranged.toolbarOrder=chosen;arranged.toolbarDividers=['action:bold'];
      const current=await stores[0].save(arranged,saved[0].version,'Arrange toolbar');
      const inspected=await readPrivateWorkbook(config,'invented',endpoint.fetch);
      const prepared=await stores[0].preparePrivateReplacement(inspected,current.version);
      const result=await syncGitHub(prepared,'invented',endpoint.fetch,[],{replaceRemote:{sha:inspected.sha,preserve:actual=>stores[0].preservePrivateWorkbook(actual,prepared.version).then(()=>{})}});
      expect(endpoint.puts).toBe(1);expect(endpoint.book.toolbarOrder).toEqual(chosen);
      await stores[0].syncMetadata(prepared.version,{sha:result.sha,acknowledged:result.acknowledged,confirmed:result.confirmed});
      const incoming=await readPrivateWorkbook(config,'invented',endpoint.fetch);
      await stores[1].usePrivateWorkbook(incoming,saved[1].version);
      for(let index=0;index<stores.length;index++){
        stores[index].close();stores[index]=await Store.open(names[index]);
        const reloaded=(await stores[index].load())!;
        expect(reloaded.book.toolbarOrder).toEqual(chosen);
        expect(reloaded.book.toolbarDividers).toEqual(['action:bold']);
        expect(reloaded.book.sheetTabCollapsed).toEqual([`device-${index}`]);
        expect(reloaded.book.sheets).toEqual(book.sheets);
      }
      expect((await recovery(stores[1],'Before using latest GitHub copy')).state.book.toolbarOrder).toEqual(book.toolbarOrder);
      expect((await recovery(stores[0],'GitHub copy before explicit replacement')).state.book.toolbarOrder).toEqual(book.toolbarOrder);
    }finally{stores.forEach(store=>store.close());}
  });
  it.each([
    {session:'reauthenticated saved destination',previousToken:'',paused:false,review:false,resume:true},
    {session:'reauthenticated explicitly paused destination',previousToken:'',paused:true,review:false,resume:true},
    {session:'existing authenticated destination',previousToken:'invented-active-token',paused:false,review:false,resume:true},
    {session:'explicitly paused authenticated destination',previousToken:'invented-active-token',paused:true,review:false,resume:true},
    {session:'review-suspended authenticated destination',previousToken:'invented-active-token',paused:true,review:true,resume:true},
    {session:'removed sync configuration',previousToken:'',paused:false,review:false,resume:true,missingConfig:true},
    {session:'removed configuration with retained pause metadata',previousToken:'',paused:true,review:true,resume:true,missingConfig:true},
    {session:'different saved destination',previousToken:'',paused:false,review:false,resume:false,sameDestination:false},
  ])('connects the authenticated selected destination for $session after an explicit replacement',async({previousToken,paused,review,resume,sameDestination=true,missingConfig=false})=>{
    const store=await Store.open(uid()),endpoint=new Endpoint(),credential='invented-explicit-read-token';
    try{
      const first=await store.save(fixture('Invented local before Read'),0,'Unsent local edit');
      const saved=await store.metadata(first.version,state=>({...state,sync:missingConfig?undefined:clone(config),remoteSha:missingConfig?undefined:'old-revision',syncPaused:paused,syncReview:review}));
      const inspected=await readPrivateWorkbook(sameDestination?config:{...config,repo:'other-private'},credential,endpoint.fetch);
      expect(await store.load()).toEqual(saved);expect(endpoint.puts).toBe(0);
      const context={
        book:saved.book,previousReviewKey:`fnt-comparison:${saved.book.id}`,
        sessionStorage:{getItem:()=>null,removeItem:vi.fn()},
        state:saved,store,expected:saved.version,ensureReady:()=>store.assertVersion(saved.version),
        mode:'replace-local',token:previousToken,generation:saved.version,clone,
        rememberPrivateSync:false,replacementCommitted:false,privateSyncConflict:false,preservedSyncConflict:undefined,
        adoptSavedWorkbook:vi.fn(),status:'',canonicalWorkbookPath:'fnt-data.json',channel:undefined,
        privateSyncFailures:0,privateSyncRetryAt:0,error:'',privateSyncError:undefined,pendingPhotoBlobs:new Map(),scopedChanges:[],navigationError:undefined,fullSaveRequired:false,
        sameGitHubDestination,GitHubAuthenticationError,pausePublication:(reason:unknown)=>reason,
        replacementSession:{},
        replaceNutritionWorkbook:async(_source:unknown,save:()=>Promise<LocalState>,publish:()=>Promise<void>)=>{
          context.state=await save();await publish();
        },
      };
      const initialize=privateCopyInitializer().runInNewContext(context);
      if(typeof initialize!=='function')throw Error('Private-copy callback did not compile to a function');
      await initialize(inspected,credential,'replace-local');
      expect(context.token).toBe(sameDestination?credential:'');
      expect(context.state.syncPaused).toBe(!resume);
      expect(context.state.remoteSha).toBe(inspected.sha);
      expect(context.state.sync).toEqual(inspected.config);
      expect({...context.state.book,revision:inspected.book.revision}).toEqual(inspected.book);
      expect(context.rememberPrivateSync).toBe(false);
      expect(await store.load()).toEqual(context.state);
      expect(await store.syncToken(config)).toBeUndefined();
      expect((await recovery(store,'Before using latest GitHub copy')).state).toEqual(saved);
    }finally{store.close();}
  });
  it('restores a removed connection with the selected base and syncs the next edit without replacement or losing recovery',async()=>{
    const name=uid(),store=await Store.open(name),endpoint=new Endpoint();
    endpoint.replacement=false;
    try{
      const before=await store.save(fixture('Disconnected local edits'),0,'Disconnected local edit');
      const inspected=await readPrivateWorkbook(config,'invented-session-only',endpoint.fetch);
      const adopted=await store.usePrivateWorkbook(inspected,before.version,{resumeSync:true});
      expect(endpoint.puts).toBe(0);
      expect(adopted).toMatchObject({sync:config,syncPaused:false,syncReview:false,remoteSha:inspected.sha,pending:[]});
      const edited=clone(adopted.book);edited.title='Next normally synchronized edit';
      const saved=await store.save(edited,adopted.version,'Next edit');
      const result=await syncGitHub(saved,'invented-session-only',endpoint.fetch,[],{base:await store.syncBase(config,saved.remoteSha)});
      const accepted=await store.acceptSync(saved.version,config,result,result.confirmed!);
      expect(endpoint.puts).toBe(1);expect(endpoint.book.title).toBe(edited.title);
      expect(accepted.pending).toEqual([]);expect(accepted.remoteSha).toBe(endpoint.sha);
      const reopened=await Store.open(name);
      try{
        expect(await reopened.load()).toEqual(accepted);
        expect(await reopened.syncToken(config)).toBeUndefined();
        expect((await recovery(reopened,'Before using latest GitHub copy')).state).toEqual(before);
      }finally{reopened.close();}
    }finally{store.close();}
  });
  it('reads without disconnecting, then applies the confirmed same-destination copy with sync and credentials retained across reload',async()=>{
    const name=uid(),store=await Store.open(name),endpoint=new Endpoint();
    try{
      const first=await store.save(fixture('Invented stale local copy'),0,'Unsent local edit');
      const saved=await store.metadata(first.version,state=>({...state,sync:clone(config),remoteSha:'old-revision',syncPaused:false}));
      await store.rememberSyncToken(config,'invented-reusable-token');
      const inspected=await readPrivateWorkbook(config,(await store.syncToken(config))!,endpoint.fetch);
      expect(await store.load()).toEqual(saved);
      expect(await store.syncToken(config)).toBe('invented-reusable-token');
      expect(endpoint.puts).toBe(0);expect(await store.history()).toEqual([]);
      const adopted=await store.usePrivateWorkbook(inspected,saved.version,{resumeSync:true});
      expect(adopted).toMatchObject({sync:config,remoteSha:inspected.sha,syncPaused:false,syncReview:false,pending:[],book:{title:inspected.book.title}});
      expect(await store.syncBase(config,inspected.sha)).toEqual(inspected.book);
      const reopened=await Store.open(name);
      try{
        expect(await reopened.load()).toEqual(adopted);
        expect(await reopened.syncToken(config)).toBe('invented-reusable-token');
      }finally{reopened.close();}
      expect((await recovery(store,'Before using latest GitHub copy')).state).toEqual(saved);
    }finally{store.close();}
  });
  it('refuses to resume a different destination and never erases a newer or unrelated remembered credential',async()=>{
    const store=await Store.open(uid());
    try{
      const first=await store.save(fixture(),0,'Current');
      const saved=await store.metadata(first.version,state=>({...state,sync:clone(config)}));
      const other={...config,repo:'other-private'};
      await store.rememberSyncToken(config,'invented-new-token');
      await store.forgetSyncToken(config,'invented-rejected-old-token');
      expect(await store.syncToken(config)).toBe('invented-new-token');
      await store.forgetSyncToken(other,'invented-new-token');
      expect(await store.syncToken(config)).toBe('invented-new-token');
      await expect(store.usePrivateWorkbook({...source(),config:other},saved.version,{resumeSync:true})).rejects.toThrow('destination changed');
      expect(await store.load()).toEqual(saved);expect(await store.history()).toEqual([]);
      await store.forgetSyncToken(config,'invented-new-token');
      expect(await store.syncToken(config)).toBeUndefined();expect(await store.load()).toEqual(saved);
    }finally{store.close();}
  });
  it('backs up materialized local edits and retains review keys, credentials, originals and photos while replacing only the active copy',async()=>{
    const name=uid(),store=await Store.open(name),db=await raw(name);
    try{
      let prior=await store.save(fixture('Invented original local'),0,'Unsent local edit');
      const journal=await store.saveChanges(prior.book.id,5,prior.version,'Unsent journal edit',[{patch:[{path:['title'],exists:true,value:'Latest unsent journal title'}]}],{undo:[{book:clone(prior.book)}],redo:[]});
      prior=(await store.load())!;
      expect(prior.version).toBe(journal.version);
      prior=await store.metadata(prior.version,state=>({...state,sync:{...config,path:'previous.json'},syncPaused:true,syncReview:true}));
      await store.rememberSyncToken(prior.sync,'invented-remembered-token');
      await store.checkpoint('Independent original retained',prior.book,[original],true);
      const photo=await inspectPhoto('invented-local-photo',new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))],{type:'image/png'}));
      await store.putPhoto(photo);
      const review={choices:Array.from({length:603},(_,i)=>({key:`invented-${i}`,side:i%2?'left':'right'})),history:['invented retained review metadata']};
      await request(db.transaction('state','readwrite').objectStore('state').put(review,'comparison:view:retained'));
      const inspected=source(),expected=clone(inspected),beforePhotos=await records(db,'photos');
      await store.rememberSyncAttempt(config,{id:'obsolete-transfer',book:clone(prior.book)});
      const adopted=await store.usePrivateWorkbook(inspected,prior.version);
      expect(adopted).toMatchObject({book:{id:expected.book.id,title:expected.book.title},pending:[],sync:config,remoteSha:expected.sha,syncPaused:true,syncReview:false,version:prior.version+1});
      expect(adopted.book.revision).toBeGreaterThan(prior.book.revision);
      expect(await store.syncBase(config,expected.sha)).toEqual(expected.book);
      expect(await store.syncAttempt(config)).toBeUndefined();
      expect(await request(db.transaction('state').objectStore('state').get('comparison:view:retained'))).toEqual(review);
      expect(await records(db,'photos')).toEqual(beforePhotos);expect(await store.originals()).toEqual([original]);
      expect(await store.syncToken(prior.sync!)).toBe('invented-remembered-token');
      const backup=await recovery(store,'Before using latest GitHub copy');
      expect(backup.state).toMatchObject(prior);expect(backup.state.book.title).toBe('Latest unsent journal title');
      expect(backup.originals).toEqual([original]);
      expect(JSON.stringify(backup)).not.toContain('invented-remembered-token');
      inspected.book.title='Mutated returned caller source';
      expect((await store.load())!.book.title).toBe(expected.book.title);
    }finally{db.close();store.close();}
  });
  it.each(['use','prepare'] as const)('rejects a stale local version before %s without creating a recovery entry',async action=>{
    const store=await Store.open(uid());
    try{
      const saved=await store.save(fixture(),0,'Current');
      await expect(action==='use'?store.usePrivateWorkbook(source(),saved.version-1):store.preparePrivateReplacement(source(),saved.version-1)).rejects.toThrow('local workbook changed');
      expect(await store.load()).toEqual(saved);expect(await store.history()).toEqual([]);
    }finally{store.close();}
  });
  it.each(['use','prepare'] as const)('rejects an edit made during %s backup generation without acknowledging it',async action=>{
    const name=uid(),store=await Store.open(name),other=await Store.open(name);
    try{
      const saved=await store.save(fixture(),0,'Current'),backup=store.backupBlob.bind(store);
      const intercept=vi.spyOn(store,'backupBlob').mockImplementation(async(...args)=>{
        await other.save(fixture('Newer other-tab data'),saved.version,'Newer unsent operation');
        return backup(...args);
      });
      try{
        await expect(action==='use'?store.usePrivateWorkbook(source(),saved.version):store.preparePrivateReplacement(source(),saved.version)).rejects.toThrow('while recovery');
        expect((await store.load())!.book.title).toBe('Newer other-tab data');expect((await store.load())!.pending).toHaveLength(2);
        expect(await store.history()).toEqual([]);
      }finally{intercept.mockRestore();}
    }finally{other.close();store.close();}
  });
  it.each(['use','prepare'] as const)('does not replace anything if %s cannot create its full local backup',async action=>{
    const store=await Store.open(uid());
    try{
      const saved=await store.save(fixture(),0,'Current'),intercept=vi.spyOn(store,'backupBlob').mockRejectedValue(Error('Invented backup failure'));
      try{await expect(action==='use'?store.usePrivateWorkbook(source(),saved.version):store.preparePrivateReplacement(source(),saved.version)).rejects.toThrow('backup failure');}
      finally{intercept.mockRestore();}
      expect(await store.load()).toEqual(saved);expect(await store.history()).toEqual([]);
    }finally{store.close();}
  });
  it.each(['use','prepare','preserve'] as const)('rolls back %s metadata, history and originals together on storage failure',async action=>{
    const name=uid(),store=await Store.open(name),db=await raw(name);
    try{
      const saved=await store.save(fixture(),0,'Current'),before=await records(db),put=IDBObjectStore.prototype.put;
      const intercept=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
        if(this.name==='history')throw new DOMException('Invented full storage','QuotaExceededError');
        return put.call(this,value,key);
      });
      try{
        const inspected={...source(),originals:[original]};
        await expect(action==='use'?store.usePrivateWorkbook(inspected,saved.version):action==='prepare'?store.preparePrivateReplacement(inspected,saved.version):store.preservePrivateWorkbook(inspected,saved.version)).rejects.toMatchObject({name:'QuotaExceededError'});
      }finally{intercept.mockRestore();}
      expect(await records(db)).toEqual(before);expect(await store.load()).toEqual(saved);
      expect(await store.history()).toEqual([]);expect(await store.originals()).toEqual([]);
    }finally{db.close();store.close();}
  });
  it('rejects colliding original identities and keeps the existing bytes and local edits',async()=>{
    const store=await Store.open(uid());
    try{
      const saved=await store.save(fixture(),0,'Current');
      await store.checkpoint('Existing original',saved.book,[original],true);
      const before=await store.history();
      await expect(store.usePrivateWorkbook({...source(),originals:[{...original,data:'AQ=='}]},saved.version)).rejects.toThrow('different saved contents');
      expect(await store.load()).toEqual(saved);expect(await store.originals()).toEqual([original]);expect(await store.history()).toEqual(before);
    }finally{store.close();}
  });
  it('preserves the confirmed source before the first asynchronous storage read',async()=>{
    const store=await Store.open(uid());
    try{
      const saved=await store.save(fixture(),0,'Current'),inspected={...source(),originals:[clone(original)]},expected=clone(inspected);
      const applying=store.usePrivateWorkbook(inspected,saved.version);
      inspected.book.title='Changed during confirmation';inspected.originals[0].data='changed';inspected.config.path='changed.json';
      const adopted=await applying;
      expect(adopted.book.title).toBe(expected.book.title);expect(adopted.sync).toEqual(expected.config);
      expect(await store.originals()).toEqual(expected.originals);expect(await store.syncBase(config,expected.sha)).toEqual(expected.book);
    }finally{store.close();}
  });
  it('archives remote photo references truthfully without pretending their originals were downloaded',async()=>{
    const store=await Store.open(uid());
    try{
      const saved=await store.save(fixture(),0,'Current'),inspected=source();
      captureData(inspected.book).photos.push({id:'invented-remote-photo',date:20000,name:'Invented.png',digest:'a'.repeat(64),mime:'image/png',bytes:100});
      await store.preservePrivateWorkbook(inspected,saved.version);
      const backup=await recovery(store,'GitHub copy before explicit replacement');
      expect(backup.state.book).toEqual(inspected.book);expect(backup.missingPhotos).toEqual(['invented-remote-photo']);
      expect(backup.photos).toBeUndefined();expect(await store.load()).toEqual(saved);
    }finally{store.close();}
  });
  it.each(['use','prepare'] as const)('includes every available referenced local photo in the full backup before %s',async action=>{
    const store=await Store.open(uid());
    try{
      const photo=await inspectPhoto('invented-referenced-local-photo',new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))],{type:'image/png'}));
      const book=fixture();
      captureData(book).photos.push({id:photo.id,date:20000,name:'Invented local.png',digest:photo.digest,mime:photo.mime,bytes:photo.bytes});
      const saved=await store.save(book,0,'Unsent photo',false,undefined,{photos:[photo]});
      if(action==='use')await store.usePrivateWorkbook(source(),saved.version);
      else await store.preparePrivateReplacement(source(),saved.version);
      const backup=await recovery(store,action==='use'?'Before using latest GitHub copy':'Before replacing GitHub with this copy');
      expect(backup.state.book).toEqual(saved.book);expect(backup.photos).toHaveLength(1);
      expect(backup.photos![0]).toMatchObject({id:photo.id,digest:photo.digest,bytes:photo.bytes,mime:photo.mime});
      expect(backup.missingPhotos).toEqual([]);expect(await store.photo(photo.id,photo)).toEqual(photo);
    }finally{store.close();}
  });
  it('rejects a conflicting remote photo identity without altering local bytes or saving partial recovery state',async()=>{
    const store=await Store.open(uid());
    try{
      const photo=await inspectPhoto('invented-conflicting-photo',new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))],{type:'image/png'}));
      const saved=await store.save(fixture(),0,'Current',false,undefined,{photos:[photo]}),inspected=source();
      captureData(inspected.book).photos.push({id:photo.id,date:20000,name:'Invented remote.png',digest:'b'.repeat(64),mime:photo.mime,bytes:photo.bytes});
      await expect(store.usePrivateWorkbook(inspected,saved.version)).rejects.toThrow('photo identity');
      expect(await store.load()).toEqual(saved);expect(await store.photo(photo.id,photo)).toEqual(photo);
      expect(await store.history()).toEqual([]);
    }finally{store.close();}
  });
});

describe('explicit confirmed-revision GitHub replacement',()=>{
  it('never overwrites the transfer receipt or sends a PUT when packing resumes after the operation timed out',async()=>{
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
    const endpoint=new Endpoint(),captured=local(),beforeUpload=vi.fn();
    let release!:()=>void,started!:()=>void;
    const packing=new Promise<void>(resolve=>{started=resolve;});
    const originalCodec=syncProcessing.runSyncCodec;
    const intercept=vi.spyOn(syncProcessing,'runSyncCodec').mockImplementation(async(request,options)=>{
      if(request.kind==='pack'){started();await new Promise<void>(resolve=>{release=resolve;});}
      return originalCodec(request,options);
    });
    try{
      const failed=expect(syncGitHub(captured,'invented',endpoint.fetch,[],{
        replaceRemote:{sha:endpoint.sha,preserve:async()=>{}},beforeUpload,
      })).rejects.toThrow('timed out');
      await packing;await vi.advanceTimersByTimeAsync(90000);await failed;
      release();await vi.advanceTimersByTimeAsync(0);
      expect(beforeUpload).not.toHaveBeenCalled();expect(endpoint.puts).toBe(0);
      expect(captured.pending).toEqual([]);expect(captured.remoteSha).toBeUndefined();
    }finally{intercept.mockRestore();vi.useRealTimers();}
  });
  it('retains usable local Undo across reloads before uploading and after remote acknowledgement',async()=>{
    const name=uid(),endpoint=new Endpoint();
    let store=await Store.open(name);
    try{
      const before=fixture('Invented before local edit'),chosen=clone(before),history={undo:[{book:before}],redo:[]};
      chosen.title='Invented after local edit';
      const saved=await store.save(chosen,0,'Local edit',false,undefined,{undoHistory:history});
      const inspected=source(clone(endpoint.book)),prepared=await store.preparePrivateReplacement(inspected,saved.version);
      store.close();store=await Store.open(name);
      expect(await store.undoHistory(prepared.version,prepared.book.id)).toEqual(history);
      const result=await syncGitHub(prepared,'invented',endpoint.fetch,[],{replaceRemote:{sha:inspected.sha,preserve:async actual=>{await store.preservePrivateWorkbook(actual,prepared.version);}}});
      const final=await store.syncMetadata(prepared.version,{sha:result.sha,acknowledged:result.acknowledged,confirmed:result.confirmed,paused:true,review:false});
      store.close();store=await Store.open(name);
      expect(await store.undoHistory(final.version,prepared.book.id)).toEqual(history);
      expect((await store.load())!.book).toEqual(chosen);
    }finally{store.close();}
  });
  it('rolls back replacement preparation and recovery when local Undo cannot be retained',async()=>{
    const name=uid(),store=await Store.open(name),db=await raw(name);
    try{
      const book=fixture(),saved=await store.save(book,0,'Local edit',false,undefined,{undoHistory:{undo:[{book:clone(book)}],redo:[]}}),before=await records(db),put=IDBObjectStore.prototype.put;
      const intercept=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(function(this:IDBObjectStore,value:unknown,key?:IDBValidKey){
        if(this.name==='state'&&key==='undo')throw new DOMException('Invented Undo storage failure','QuotaExceededError');
        return put.call(this,value,key);
      });
      try{await expect(store.preparePrivateReplacement(source(),saved.version)).rejects.toMatchObject({name:'QuotaExceededError'});}
      finally{intercept.mockRestore();}
      expect(await records(db)).toEqual(before);expect(await store.load()).toEqual(saved);expect(await store.history()).toEqual([]);
    }finally{db.close();store.close();}
  });
  it('supports a local-only copy, preserves both displaced versions, uploads exactly the chosen copy and acknowledges only captured pending IDs',async()=>{
    const name=uid(),store=await Store.open(name),db=await raw(name),endpoint=new Endpoint();
    try{
      const prior=await store.save(fixture('Invented local chosen instead of remote'),0,'Unsent local edit');
      const paused=await store.metadata(prior.version,state=>({...state,syncReview:true,syncPaused:true}));
      const retained={choices:[{key:'invented-undecided',side:'left'}]};
      await request(db.transaction('state','readwrite').objectStore('state').put(retained,'comparison:view:preserved'));
      const inspected=source(clone(endpoint.book)),prepared=await store.preparePrivateReplacement(inspected,paused.version);
      expect(prepared.book).toEqual(paused.book);expect(prepared.sync).toEqual(config);expect(prepared.syncReview).toBe(true);
      expect(prepared.pending.slice(0,-1)).toEqual(paused.pending);expect(prepared.pending.at(-1)!.label).toBe('Replace GitHub with this copy');
      expect((await recovery(store,'Before replacing GitHub with this copy')).state).toEqual(paused);
      const result=await syncGitHub(prepared,'invented-session-only-token',endpoint.fetch,[],{replaceRemote:{sha:inspected.sha,preserve:async actual=>{await store.preservePrivateWorkbook(actual,prepared.version);}},beforeUpload:async attempt=>{await store.assertVersion(prepared.version);await store.rememberSyncAttempt(config,attempt);}});
      expect(endpoint.puts).toBe(1);expect(endpoint.book).toEqual(prepared.book);
      expect(result.acknowledged).toEqual(prepared.pending.map(operation=>operation.id));
      expect((await recovery(store,'GitHub copy before explicit replacement')).state.book).toEqual(inspected.book);
      const metadata=await store.syncMetadata(prepared.version,{sha:result.sha,acknowledged:result.acknowledged,confirmed:result.confirmed,paused:true,review:false});
      expect(metadata.pending).toEqual([]);expect(metadata.syncReview).toBe(false);expect(metadata.syncPaused).toBe(true);
      expect(await request(db.transaction('state').objectStore('state').get('comparison:view:preserved'))).toEqual(retained);
    }finally{db.close();store.close();}
  });
  it('replaces deliberately even when the selected local copy has no pending operations',async()=>{
    const endpoint=new Endpoint(),selected=local(),preserve=vi.fn(async()=>{});
    const result=await syncGitHub(selected,'invented',endpoint.fetch,[],{replaceRemote:{sha:endpoint.sha,preserve}});
    expect(endpoint.book).toEqual(selected.book);expect(endpoint.puts).toBe(1);expect(preserve).toHaveBeenCalledOnce();
    expect(result.acknowledged).toEqual([]);
  });
  it('rejects a newer remote before preservation or upload instead of merging it',async()=>{
    const endpoint=new Endpoint(),before=clone(endpoint.book),preserve=vi.fn(async()=>{});
    await expect(syncGitHub(local(),'invented',endpoint.fetch,[],{replaceRemote:{sha:'older-confirmed-revision',preserve}})).rejects.toThrow('since the copy you confirmed');
    expect(endpoint.puts).toBe(0);expect(endpoint.book).toEqual(before);expect(preserve).not.toHaveBeenCalled();
  });
  it.each([409,422] as const)('does not refetch/retry a rejected CAS (%s) against unseen newer data',async status=>{
    const endpoint=new Endpoint(),preserve=vi.fn(async()=>{});endpoint.race=status;
    await expect(syncGitHub(local(),'invented',endpoint.fetch,[],{replaceRemote:{sha:endpoint.sha,preserve}})).rejects.toThrow('newer revision was not overwritten');
    expect(endpoint.puts).toBe(1);expect(endpoint.reads).toBe(1);expect(preserve).toHaveBeenCalledOnce();
    expect(endpoint.book.title).toBe('Invented concurrent remote');
  });
  it('does not recreate a removed remote file',async()=>{
    const endpoint=new Endpoint(),preserve=vi.fn(async()=>{});endpoint.getStatus=404;
    await expect(syncGitHub(local(),'invented',endpoint.fetch,[],{replaceRemote:{sha:endpoint.sha,preserve}})).rejects.toThrow('removed');
    expect(endpoint.puts).toBe(0);expect(preserve).not.toHaveBeenCalled();
  });
  it('does not upload when preserving the displaced remote fails',async()=>{
    const endpoint=new Endpoint(),before=clone(endpoint.book);
    await expect(syncGitHub(local(),'invented',endpoint.fetch,[],{replaceRemote:{sha:endpoint.sha,preserve:async()=>{throw Error('Invented remote backup failure');}}})).rejects.toThrow('remote backup failure');
    expect(endpoint.puts).toBe(0);expect(endpoint.book).toEqual(before);
  });
  it.each(['cancel','before-upload'] as const)('does not PUT after %s invalidates the action',async mode=>{
    const endpoint=new Endpoint(),preserve=vi.fn(async()=>{});
    await expect(syncGitHub(local(),'invented',endpoint.fetch,[],{replaceRemote:{sha:endpoint.sha,preserve},canUpload:()=>mode!=='cancel',beforeUpload:async()=>{throw Error('Invented before-upload cancellation');}})).rejects.toThrow(mode==='cancel'?'No upload':'before-upload cancellation');
    expect(endpoint.puts).toBe(0);
  });
  it.each(['lost','missing'] as const)('never acknowledges an uncertain %s response or silently retries',async ack=>{
    const endpoint=new Endpoint(),selected=local(),before=clone(selected);endpoint.ack=ack;
    await expect(syncGitHub(selected,'invented',endpoint.fetch,[],{replaceRemote:{sha:endpoint.sha,preserve:async()=>{}}})).rejects.toThrow(ack==='lost'?'lost acknowledgement':'not confirmed');
    expect(endpoint.puts).toBe(1);expect(endpoint.book).toEqual(before.book);expect(selected).toEqual(before);
  });
  it.each(['readOnly','planOnly'] as const)('rejects mixing replacement with %s before the first request',async mode=>{
    const endpoint=new Endpoint();
    await expect(syncGitHub(local(),'invented',endpoint.fetch,[],{[mode]:true,replaceRemote:{sha:endpoint.sha,preserve:async()=>{}}})).rejects.toThrow('recovery callback');
    expect(endpoint.reads).toBe(0);expect(endpoint.puts).toBe(0);
  });
  it('pins the confirmed revision before asynchronous workbook capture',async()=>{
    const endpoint=new Endpoint(),replacement={sha:endpoint.sha,preserve:async()=>{}};
    const uploading=syncGitHub(local(),'invented',endpoint.fetch,[],{replaceRemote:replacement});
    replacement.sha='changed-after-confirmation';
    await uploading;expect(endpoint.puts).toBe(1);
  });
  it('does not acknowledge newer local edits written while the confirmed replacement was uploading',async()=>{
    const store=await Store.open(uid()),endpoint=new Endpoint();
    try{
      const initial=await store.save(fixture(),0,'Original local edit'),prepared=await store.preparePrivateReplacement(source(endpoint.book),initial.version);
      const result=await syncGitHub(prepared,'invented',endpoint.fetch,[],{replaceRemote:{sha:endpoint.sha,preserve:async actual=>{await store.preservePrivateWorkbook(actual,prepared.version);}}});
      const newer=await store.save(fixture('Newer unsent local copy'),prepared.version,'Newer edit after request');
      await expect(store.syncMetadata(prepared.version,{sha:result.sha,acknowledged:result.acknowledged,confirmed:result.confirmed,paused:true,review:false})).rejects.toThrow('Another tab');
      expect(await store.load()).toEqual(newer);expect(newer.pending.at(-1)!.label).toBe('Newer edit after request');
    }finally{store.close();}
  });
});
