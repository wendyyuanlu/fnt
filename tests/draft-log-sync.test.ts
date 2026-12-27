import 'fake-indexeddb/auto';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {expect,it,vi} from 'vitest';
import {blankSheet,clone,createDemo,getCell,key,setInput,uid,type Workbook} from '../src/model';
import {captureData} from '../src/food-capture';
import {addMasterFood,createMasterDay} from '../src/day-logging';
import * as days from '../src/day-logging';
import {assertDraftLogAdmission,combineDraftLogRefusals,draftLogConflict,draftLogRefusalMessage,newDraftLogRefusal,validateDraftLogRefusal} from '../src/draft-log-sync';
import {validatedSyncMerge} from '../src/sync-merge-validation';
import * as nativeMerge from '../src/sync-merge';
import {mergeComparison} from '../src/comparison-merge';
import {encode64,Store,SyncConflict,syncGitHub,type LocalState} from '../src/storage';
import {prepareSyncRecheck} from '../src/sync-recheck';
import {GitHubAuthenticationError} from '../src/github-client';

const config={owner:'example',repo:'private',branch:'main',path:'fnt-data.json'};
const receipt=(date=45000,row='canonical-draft-row')=>({date,target:{sheet:'historical-sheet',table:'historical-table',row}});
function mark(book:Workbook,key='draft.a',date=45000,row='canonical-draft-row'){
  Object.assign(captureData(book),{schema:2,draftLogs:{...book.foodCapture?.draftLogs,[key]:receipt(date,row)}});
}
function fork(){
  const base=createDemo(),local=clone(base),remote=clone(base);
  mark(local);mark(remote,'draft.a',45001);
  local.title='Local unrelated work';remote.sheets[0].name='Remote unrelated work';
  return{base,local,remote,refusal:newDraftLogRefusal(base,local,remote)!};
}
const view={choices:[],history:[],category:'all' as const,specific:'',region:0,context:'1',firstCell:false,linked:true,choiceScope:'filtered',keepScope:'difference',latest:[],uploads:{}};
function transport(book:Workbook,sha='remote-head'){
  return vi.fn<typeof fetch>(async(input,init)=>{
    if(init?.method==='PUT')throw Error('Unexpected synthetic upload');
    return Response.json(String(input).includes('/contents/')?{sha,content:encode64(JSON.stringify({format:'fnt-sync-v1',book,operations:[],originals:[]}))}:{private:true,has_pages:false});
  });
}
async function savedFork(data=fork()){
  const name=uid(),store=await Store.open(name);
  let state=await store.save(data.local,0,'Synthetic pending local work');
  state=await store.metadata(state.version,s=>({...s,sync:config,remoteSha:'base-head'}));
  state={...state,...await store.syncMetadata(state.version,{draftLogRefusal:data.refusal,paused:true,review:true})};
  await store.checkpoint('Remote conflict - not applied',data.remote,[],true,{config,sha:'remote-head',local:data.local,draftLogRefusal:data.refusal});
  await store.checkpoint('Local conflict - not uploaded',data.local,[],true);
  return{name,store,state,...data};
}
function graphFork(grouped=true,canonical=false){
  const sheet=blankSheet('Master',1,5),base:Workbook={schema:1,id:'native-graph-book',title:'Native day graphs',revision:4,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  const columns=['Date','isDay','Weight','Food','Calories'].map((name,index)=>({id:'f'+index,column:sheet.columns[index].id,name}));
  base.tables.push({id:'master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:[],columns});
  for(const field of columns)setInput(base,sheet,sheet.rows[0].id,field.column,field.name);
  const prepare=()=>{
    const book=clone(base),sheet=book.sheets[0];
    const day=createMasterDay(book,sheet,false,false,{date:45000,advance:false,...(canonical?{identities:{header:'shared-header',detail:'shared-blank',group:'shared-group'}}:{})});
    if(!grouped)sheet.groups=[];
    const row=addMasterFood(book,sheet,day.row,{rowId:'canonical-draft-row',preserveGroups:true});
    setInput(book,sheet,row,columns[3].column,'Invented Draft');setInput(book,sheet,row,columns[4].column,'10');
    Object.assign(captureData(book),{schema:2,draftLogs:{'draft.a':{date:45000,target:{sheet:sheet.id,table:'master',row}}}});
    return book;
  };
  const local=prepare(),remote=prepare();
  return{base,local,remote,refusal:newDraftLogRefusal(base,local,remote)!};
}
it.each([true,false])('refuses equal NEW receipts with independently created native day graphs before composition: grouped=%s',grouped=>{
  const {base,local,remote,refusal}=graphFork(grouped),before=clone({base,local,remote}),compose=vi.spyOn(nativeMerge,'mergeSyncWorkbooks');
  try{
    const merged=validatedSyncMerge(base,local,remote),conflict=refusal.conflicts[0];
    expect(compose).not.toHaveBeenCalled();expect(merged.local).toBe(local);expect(merged.remote).toBe(remote);
    expect(merged.draftLogRefusal).toEqual(refusal);expect(conflict.local).toEqual(conflict.remote);
    expect(conflict.graph!.local.header).not.toBe(conflict.graph!.remote.header);
    expect(conflict.graph!.local.groups).toBe(grouped?1:0);expect(conflict.graph!.remote.groups).toBe(grouped?1:0);
    expect(()=>validateDraftLogRefusal(JSON.parse(JSON.stringify(refusal)))).not.toThrow();
    const stripped=clone(refusal);delete stripped.conflicts[0].graph;
    expect(()=>validateDraftLogRefusal(stripped)).toThrow('damaged');
    expect(combineDraftLogRefusals(refusal,clone(refusal))).toEqual(refusal);
    expect({base,local,remote}).toEqual(before);
  }finally{compose.mockRestore();}
});
it('allows a shared canonical day with unrelated added foods, member order and presentation changes, indexing once per destination',()=>{
  const {base,local,remote}=graphFork(true,true),dateColumn=local.tables[0].columns[0].column;
  for(const book of [local,remote]){
    const sheet=book.sheets[0],row=addMasterFood(book,sheet,'shared-header',{rowId:'second-draft-row',preserveGroups:true});
    book.foodCapture!.draftLogs!['draft.b']={date:45000,target:{sheet:sheet.id,table:'master',row}};
  }
  addMasterFood(local,local.sheets[0],'shared-header',{rowId:'unrelated-local-food',preserveGroups:true});
  addMasterFood(remote,remote.sheets[0],'shared-header',{rowId:'unrelated-remote-food',preserveGroups:true});
  local.sheets[0].groups[0].collapsed=true;remote.sheets[0].groups[0].label='Another display label';
  const [header,...members]=remote.sheets[0].groups[0].members;
  remote.sheets[0].groups[0].members=[header,...members.reverse()];
  local.sheets[0].color='#ffffff';remote.sheets[0].columns[0].width=220;
  delete local.sheets[0].cells[key('canonical-draft-row',dateColumn)].calculation;
  remote.sheets[0].cells[key('canonical-draft-row',dateColumn)].calculation=clone(getCell(remote.sheets[0],'canonical-draft-row',dateColumn).formula);
  const blocks=vi.spyOn(days,'masterDayBlocks');
  try{expect(newDraftLogRefusal(base,local,remote)).toBeUndefined();expect(blocks).toHaveBeenCalledTimes(2);}
  finally{blocks.mockRestore();}
});
it('retains a bounded divergent group or date-calculation witness without comparing whole member lists',()=>{
  const {base,local,remote}=graphFork(true,true);
  remote.sheets[0].groups[0].id='different-day-group';
  let refusal=newDraftLogRefusal(base,local,remote)!;
  expect(refusal.conflicts[0].graph).toMatchObject({local:{header:'shared-header',group:{id:'shared-group'}},remote:{header:'shared-header',group:{id:'different-day-group'}}});
  remote.sheets[0].groups[0].id='shared-group';
  const other=createMasterDay(remote,remote.sheets[0],false,false,{date:45001,advance:false});
  const column=remote.tables[0].columns[0].column;
  getCell(remote.sheets[0],'canonical-draft-row',column).calculation={kind:'ref',sheet:remote.sheets[0].id,row:other.row,column,absRow:true,absCol:true};
  refusal=newDraftLogRefusal(base,local,remote)!;
  expect(refusal.conflicts[0].graph?.remote.calculation).toBe(other.row);
  expect(()=>validateDraftLogRefusal(refusal)).not.toThrow();
});
it('never builds a day witness for historical base receipts, even with divergent current native graphs',()=>{
  const {base,local,remote}=graphFork();
  Object.assign(captureData(base),{schema:2,draftLogs:clone(local.foodCapture!.draftLogs)});
  const blocks=vi.spyOn(days,'masterDayBlocks');
  try{expect(newDraftLogRefusal(base,local,remote)).toBeUndefined();expect(blocks).not.toHaveBeenCalled();}
  finally{blocks.mockRestore();}
});
it('keeps equal-tuple graph provenance through reload, baseline advancement, equal-source recheck, and whole-copy resolution',async()=>{
  const {name,store,state,local,remote,refusal}=await savedFork(graphFork());
  try{
    await store.saveComparisonReview('graph-review',{left:{book:local,kind:'This device',label:'Local'},right:{book:remote,kind:'GitHub',label:'Remote'},baseRevision:local.revision,draftLogRefusal:refusal,view},true);
    await store.syncMetadata(state.version,{sha:'advanced',confirmed:remote});
    const reopened=await Store.open(name);
    try{
      const current=(await reopened.load())!;
      expect(current.syncDraftLogRefusal).toEqual(refusal);expect((await reopened.comparisonReview('graph-review'))!.draftLogRefusal).toEqual(refusal);
      const preview=await prepareSyncRecheck(reopened,current,'synthetic','graph-review',()=>true,transport(local));
      expect(preview.plan.draftLogRefusal).toEqual(refusal);expect(preview.plan.local).toEqual(preview.plan.remote);
      const staged=await reopened.stageSyncRecheck(preview);
      expect((await reopened.comparisonReview(preview.reviewId))!.draftLogRefusal).toEqual(refusal);
      await expect(reopened.assertComparisonAdmission(staged.version)).rejects.toThrow('day graphs');
      await expect(syncGitHub(staged,'synthetic',transport(remote))).rejects.toThrow('day graphs');
      const adopted=await reopened.usePrivateWorkbook({config,sha:'advanced',book:remote,originals:[]},staged.version);
      expect(adopted.syncDraftLogRefusal).toBeUndefined();expect(await reopened.syncConflict(config)).toBeUndefined();
      expect((await reopened.comparisonReview('graph-review'))!.draftLogRefusal).toEqual(refusal);
    }finally{reopened.close();}
  }finally{store.close();}
});
it('allows A identical new receipts and B distinct Draft additions without input mutation',()=>{
  const {base,local,remote}=fork();
  mark(remote);
  const before=clone({base,local,remote});
  const a=validatedSyncMerge(base,local,remote);
  expect(a.conflicts).toEqual([]);expect(a.draftLogRefusal).toBeUndefined();
  expect(a.local.title).toBe(local.title);expect(a.local.sheets[0].name).toBe(remote.sheets[0].name);
  expect({base,local,remote}).toEqual(before);
  delete remote.foodCapture!.draftLogs!['draft.a'];mark(remote,'draft.b',45000,'other-canonical-row');
  const b=validatedSyncMerge(base,local,remote);
  expect(b.conflicts).toEqual([]);expect(Object.keys(b.local.foodCapture!.draftLogs!)).toEqual(['draft.a','draft.b']);
});
it.each(['date','sheet','table','row'] as const)('refuses competing NEW %s before invoking native composition, retaining exact originals',field=>{
  const {base,local,remote}=fork();
  if(field!=='date'){mark(remote);remote.foodCapture!.draftLogs!['draft.a'].target[field]='different-'+field;}
  const before=clone({base,local,remote}),compose=vi.spyOn(nativeMerge,'mergeSyncWorkbooks');
  try{
    const result=validatedSyncMerge(base,local,remote);
    expect(compose).not.toHaveBeenCalled();expect(result.local).toBe(local);expect(result.remote).toBe(remote);
    expect(result.conflicts).toEqual([draftLogConflict]);expect(result.draftLogRefusal?.conflicts[0].key).toBe('draft.a');
    expect({base,local,remote}).toEqual(before);
  }finally{compose.mockRestore();}
});
it('uses own receipt keys and never treats historical moved/deleted locators as active ownership',()=>{
  const {base,local,remote}=fork();
  mark(base);
  expect(newDraftLogRefusal(base,local,remote)).toBeUndefined();
  expect(validatedSyncMerge(base,local,remote).draftLogRefusal).toBeUndefined();
  const absent=createDemo();absent.id=base.id;
  Object.assign(captureData(absent),{schema:2,draftLogs:Object.create({'draft.a':receipt()})});
  expect(newDraftLogRefusal(absent,local,remote)?.conflicts).toHaveLength(1);
  Object.assign(remote.foodCapture!,{draftLogs:Object.create({'draft.a':receipt(45001)})});
  expect(newDraftLogRefusal(absent,local,remote)).toBeUndefined();
});
it('keeps canonical legacy comparisons working and refuses ordinary AND compatible-recheck selection before composition',async()=>{
  const {base,local,remote,refusal}=fork(),before=clone({local,remote});
  for(const compatibleRecheck of [undefined,local]){
    await expect(mergeComparison(local,remote,[],{draftLogRefusal:refusal,compatibleRecheck})).rejects.toThrow('same Draft');
  }
  const legacy=clone(base);legacy.title='Legacy title choice';
  const {compare}=await import('../prototypes/comparison/comparison-model');
  const differences=await compare(base,legacy);
  expect((await mergeComparison(base,legacy,differences.map(difference=>({id:difference.id,side:'right'})))).title).toBe(legacy.title);
  expect(await mergeComparison(base,base,[],{compatibleRecheck:base})).toEqual(base);
  expect({local,remote}).toEqual(before);
});
it('throws a typed refusal before upload or transfer acknowledgement and retains untouched sources',async()=>{
  const {base,local,remote,refusal}=fork(),fetcher=transport(remote),before=clone({base,local,remote});
  const state:LocalState={book:local,version:1,pending:[{id:'local-edit',label:'Edit',time:''}],updated:'',sync:config,remoteSha:'base-head'};
  try{await syncGitHub(state,'synthetic',fetcher,[],{base});throw Error('Expected refusal');}
  catch(error){
    expect(error).toBeInstanceOf(SyncConflict);
    const conflict=error as SyncConflict;
    expect(conflict.local).toEqual(local);expect(conflict.base).toEqual(base);
    expect(conflict.remote).toEqual(JSON.parse(JSON.stringify(remote)));expect(conflict.originalRemote).toEqual(conflict.remote);
    expect(conflict.draftLogRefusal).toEqual(refusal);expect(conflict.conflicts).toEqual([draftLogConflict]);
  }
  expect(fetcher.mock.calls.every(([,init])=>init?.method!=='PUT')).toBe(true);
  expect(state.pending).toHaveLength(1);expect({base,local,remote}).toEqual(before);
  fetcher.mockClear();
  await expect(syncGitHub({...state,syncDraftLogRefusal:refusal,syncReview:false},'synthetic',fetcher,[],{base:remote})).rejects.toThrow('same Draft');
  expect(fetcher).not.toHaveBeenCalled();
  const foreign=clone(remote);foreign.id='different-workbook';
  await expect(syncGitHub({...state,syncDraftLogRefusal:refusal},'synthetic',transport(foreign),[],{planOnly:true})).rejects.toThrow('different workbook');
});
it('durably retains original sources and refusal across reopen, baseline advancement and flag-clear attempts',async()=>{
  const {name,store,local,remote,refusal,state}=await savedFork();
  try{
    const pending=clone(state.pending),advanced=await store.syncMetadata(state.version,{sha:'remote-head',confirmed:remote,paused:false,review:false});
    const reopened=await Store.open(name);
    try{
      const current=(await reopened.load())!;
      expect(current.version).toBe(advanced.version);expect(current.book).toEqual(local);expect(current.pending).toEqual(pending);
      expect(current).toMatchObject({syncPaused:true,syncReview:true,syncDraftLogRefusal:refusal});
      expect(await reopened.syncBase(config,'remote-head')).toEqual(remote);
      expect(await reopened.syncConflict(config)).toEqual({book:remote,sha:'remote-head',local,draftLogRefusal:refusal});
      await expect(reopened.assertComparisonAdmission(current.version)).rejects.toThrow('same Draft');
      await expect(reopened.save(remote,current.version,'Apply comparison selections',true,undefined,{comparisonApply:true})).rejects.toThrow('same Draft');
      await expect(reopened.acceptSync(current.version,config,{sha:'remote-head',confirmed:remote},remote)).rejects.toThrow('same Draft');
      expect((await reopened.load())!.book).toEqual(local);
      expect((await reopened.backup(current)).state.syncDraftLogRefusal).toEqual(refusal);
    }finally{reopened.close();}
  }finally{store.close();}
});
it('cannot strip provenance by saving new comparison sources or view-only updates',async()=>{
  const {store,state,local,remote,refusal}=await savedFork();
  try{
    const review={left:{book:local,kind:'This device',label:'Original local'},right:{book:remote,kind:'GitHub',label:'Original remote'},baseRevision:local.revision,draftLogRefusal:refusal,view};
    await store.saveComparisonReview('retained',review,true);
    const {draftLogRefusal:ignored,...without}=review;
    await store.saveComparisonReview('retained',{...without,view:{...view,choices:[{key:'retained-choice',side:'left'}]}},false);
    await store.saveComparisonReview('retained',{...without,left:{...without.left,label:'Source selected again'}},true);
    expect((await store.comparisonReview('retained'))!.draftLogRefusal).toEqual(refusal);
    expect((await store.load())!.book).toEqual(state.book);
  }finally{store.close();}
});
it('recheck retains refusal even when advanced baseline/current/remote become equal and stages it across reload',async()=>{
  const {name,store,state,local,remote,refusal}=await savedFork();
  try{
    const metadata=await store.syncMetadata(state.version,{sha:'remote-head',confirmed:remote});
    const current=(await store.load())!,fetcher=transport(local);
    await store.saveComparisonReview('prior-undecided',{left:{book:local,kind:'This device',label:'Local'},right:{book:remote,kind:'GitHub',label:'Remote'},baseRevision:local.revision,draftLogRefusal:refusal,view},true);
    const preview=await prepareSyncRecheck(store,current,'synthetic','prior-undecided',()=>true,fetcher);
    expect(preview.plan.local).toEqual(local);expect(preview.plan.remote).toEqual(local);
    expect(preview.plan).toMatchObject({draftLogRefusal:refusal,conflicts:[draftLogConflict]});
    expect(preview.review.draftLogRefusal).toEqual(refusal);
    expect(preview.review.left.label).toBe('Rechecked current local workbook (uncombined)');
    expect(preview.review.right!.label).toBe('Rechecked latest GitHub workbook (uncombined)');
    const staged=await store.stageSyncRecheck(preview);expect(staged.version).toBe(metadata.version);
    const reopened=await Store.open(name);
    try{
      expect((await reopened.comparisonReview(preview.reviewId))!.draftLogRefusal).toEqual(refusal);
      expect((await reopened.load())!.book).toEqual(local);
      expect((await reopened.history()).some(copy=>copy.book.title===remote.title&&copy.label==='Remote conflict - not applied')).toBe(true);
    }finally{reopened.close();}
    expect(fetcher.mock.calls.every(([,init])=>init?.method!=='PUT')).toBe(true);
  }finally{store.close();}
});
it.each([false,true])('view-only saves never read or write full comparison books: refused=%s',async refused=>{
  const {local,remote,refusal}=fork(),name=uid(),store=await Store.open(name);
  try{
    const review={left:{book:local,kind:'This device',label:'Local'},right:{book:remote,kind:'GitHub',label:'Remote'},baseRevision:local.revision,...(refused?{draftLogRefusal:refusal}:{}),view};
    await store.saveComparisonReview('small-view',review,true);
    const read=vi.spyOn(IDBObjectStore.prototype,'get'),write=vi.spyOn(IDBObjectStore.prototype,'put');
    try{
      for(let index=0;index<3;index++)await store.saveComparisonReview('small-view',{...review,view:{...view,context:String(index)}},false);
      const primary=(context:unknown)=>context instanceof IDBObjectStore&&context.transaction.db.name===name;
      const primaryReads=read.mock.calls.filter((_,index)=>primary(read.mock.contexts[index]));
      const primaryWrites=write.mock.calls.filter((_,index)=>primary(write.mock.contexts[index]));
      expect(primaryReads.map(([key])=>key)).toEqual(Array.from({length:3},()=>['storage:identity','storage:recovery-sequence','comparison:refusal:small-view']).flat());
      expect(primaryWrites.map(([,key])=>key)).toEqual(Array.from({length:3},()=>['storage:recovery-sequence','comparison:view:small-view']).flat());
    }finally{read.mockRestore();write.mockRestore();}
    const retained=await store.comparisonReview('small-view');
    expect(retained?.left.book).toEqual(local);expect(retained?.right?.book).toEqual(remote);
    expect(retained?.draftLogRefusal).toEqual(refused?refusal:undefined);expect(retained?.view?.context).toBe('2');
  }finally{store.close();}
});
it('retains a legacy embedded review refusal through markerless view save and source replacement',async()=>{
  const {local,remote,refusal}=fork(),name=uid(),store=await Store.open(name);
  const review={left:{book:local,kind:'This device',label:'Local'},right:{book:remote,kind:'GitHub',label:'Remote'},baseRevision:local.revision,draftLogRefusal:refusal};
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{const opening=indexedDB.open(name);opening.onsuccess=()=>resolve(opening.result);opening.onerror=()=>reject(opening.error);});
  try{
    await new Promise<void>((resolve,reject)=>{const tx=db.transaction('state','readwrite');tx.objectStore('state').put(review,'comparison:sources:legacy');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
    const {draftLogRefusal:ignored,...unmarked}=review;
    await store.saveComparisonReview('legacy',{...unmarked,view},false);
    expect((await store.comparisonReview('legacy'))!.draftLogRefusal).toEqual(refusal);
    await store.saveComparisonReview('legacy',unmarked,true);
    expect((await store.comparisonReview('legacy'))!.draftLogRefusal).toEqual(refusal);
    await store.clearComparisonReview('legacy');
    const marker=await new Promise<unknown>((resolve,reject)=>{const request=db.transaction('state').objectStore('state').get('comparison:refusal:legacy');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
    expect(marker).toBeUndefined();expect(await store.comparisonReview('legacy')).toBeUndefined();
  }finally{db.close();store.close();}
});
it.each(['current','saved-review','recheck'] as const)('actual comparison open retains %s refusal on zero-difference load, view restore and source refresh',async origin=>{
  const {local,refusal}=fork(),store=await Store.open(uid());
  try{
    const state=await store.save(local,0,'Synthetic local work');
    const saved={left:{book:local,kind:'This device',label:'Rechecked local choice with compatible changes'},right:{book:clone(local),kind:'GitHub',label:'Rechecked GitHub choice with compatible changes'},baseRevision:local.revision,view,
      ...(origin==='saved-review'?{draftLogRefusal:refusal}:{})};
    await store.saveComparisonReview('visible',saved,true);
    const appSource=readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),app=ts.createSourceFile('app.ts',appSource,ts.ScriptTarget.Latest,true);
    const owner=app.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='openComparison')!;
    const callbacks=new Map<string,ts.ArrowFunction>();
    function find(node:ts.Node):void{
      if(ts.isPropertyAssignment(node)&&ts.isArrowFunction(node.initializer)&&['load','applyBlocked'].includes(node.name.getText(app)))callbacks.set(node.name.getText(app),node.initializer);
      ts.forEachChild(node,find);
    }
    find(owner);expect(callbacks.size).toBe(2);
    const appScope={
      store,reviewId:'visible',savedReview:undefined,reviewRevision:0,config:undefined,remoteHead:undefined,
      state:{...state,...(origin==='current'?{syncDraftLogRefusal:refusal}:{})},
      draftLogRefusal:origin==='recheck'?refusal:undefined,combineDraftLogRefusals,draftLogRefusalMessage,
    };
    const makeCallback=(name:string)=>new Function('scope',`with(scope){return ${ts.transpileModule(callbacks.get(name)!.getText(app),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/;\s*$/,'')};}`)(appScope);
    const host={local:saved.left,review:{load:makeCallback('load')},applyBlocked:makeCallback('applyBlocked'),apply:vi.fn()};
    const mainSource=readFileSync(new URL('../prototypes/comparison/main.ts',import.meta.url),'utf8'),main=ts.createSourceFile('main.ts',mainSource,ts.ScriptTarget.Latest,true);
    const names=['renderComparisonError','showError','setSourcesBusy','start','selectComparisonSource'];
    const code=main.statements.filter(node=>ts.isFunctionDeclaration(node)&&names.includes(node.name!.text)).map(node=>node.getText(main)).join('\n');
    const elements=new Map<string,{hidden:boolean;textContent:string;disabled:boolean;setAttribute:ReturnType<typeof vi.fn>}>();
    const el=(id:string)=>{if(!elements.has(id))elements.set(id,{hidden:true,textContent:'',disabled:false,setAttribute:vi.fn()});return elements.get(id)!;};
    const {compare}=await import('../prototypes/comparison/comparison-model');
    const scope={
      host,el,document:{body:{dataset:{production:'true'}}},comparisonError:'',sourcesBusy:true,localButtons:[],left:undefined,right:undefined,choices:new Map(),
      sourceCopies:{} as Record<string,unknown>,latestSelections:new Set(),reviewReady:false,saveReview:vi.fn(),restoreReview:vi.fn(),waitForCopy:vi.fn(),
      setHostSource:(side:string,source:unknown)=>{scope.sourceCopies[side]=source;},setSource:vi.fn(),
      loadComparison:vi.fn(async()=>{expect(await compare(scope.left!,scope.right!)).toEqual([]);return true;}),
    };
    const functions=new Function('scope',`with(scope){${ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText};return{start,showError,selectComparisonSource};}`)(scope);
    await functions.start();
    expect(scope.loadComparison).toHaveBeenCalledOnce();expect(scope.restoreReview).toHaveBeenCalledWith(view);
    expect(el('error')).toMatchObject({hidden:false,textContent:draftLogRefusalMessage});
    expect(scope.sourceCopies).toMatchObject({left:{label:'Rechecked current local workbook (uncombined)'},right:{label:'Rechecked latest GitHub workbook (uncombined)'}});
    functions.showError(Error('Synthetic source read failed'));
    expect(el('error').textContent).toContain(draftLogRefusalMessage);expect(el('error').textContent).toContain('Synthetic source read failed');
    await functions.selectComparisonSource('right',async()=>saved.right,'Refreshing source');
    expect(el('error')).toMatchObject({hidden:false,textContent:draftLogRefusalMessage});
    expect((await store.comparisonReview('visible'))!.view).toEqual(view);
    expect((await store.load())!.book).toEqual(local);expect(host.apply).not.toHaveBeenCalled();
  }finally{store.close();}
});
it('existing comparison error surface still clears ordinary source errors when no refusal is present',()=>{
  const source=readFileSync(new URL('../prototypes/comparison/main.ts',import.meta.url),'utf8'),file=ts.createSourceFile('main.ts',source,ts.ScriptTarget.Latest,true);
  const code=file.statements.filter(node=>ts.isFunctionDeclaration(node)&&['renderComparisonError','showError'].includes(node.name!.text)).map(node=>node.getText(file)).join('\n');
  const notice={hidden:true,textContent:''},scope={host:undefined,comparisonError:'',el:()=>notice};
  const showError=new Function('scope',`with(scope){${ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText};return showError;}`)(scope);
  showError(Error('Read failed'));expect(notice).toMatchObject({hidden:false});expect(notice.textContent).toContain('Read failed');
  showError();expect(notice).toEqual({hidden:true,textContent:''});
});
it('stages a newly detected recheck refusal durably without losing pending work or undo',async()=>{
  const {base,local,remote}=fork(),name=uid(),store=await Store.open(name);
  try{
    const undoHistory={undo:[{patch:[{path:['title'],exists:true,value:'Original title'}]}],redo:[]};
    let state=await store.save(local,0,'Local work',false,undefined,{undoHistory});
    state=await store.metadata(state.version,s=>({...s,sync:config,remoteSha:'base-head',syncPaused:true,syncReview:true}));
    await store.syncMetadata(state.version,{sha:'base-head',confirmed:base});
    const current=(await store.load())!,preview=await prepareSyncRecheck(store,current,'synthetic',undefined,()=>true,transport(remote));
    const staged=await store.stageSyncRecheck(preview);
    expect(staged.version).toBe(current.version+1);expect(staged.pending).toEqual(current.pending);expect(staged.book).toEqual(local);
    expect(await store.undoHistory(staged.version,local.id)).toEqual(undoHistory);
    const reopened=await Store.open(name);
    try{expect((await reopened.load())!.syncDraftLogRefusal).toEqual(preview.plan.draftLogRefusal);}
    finally{reopened.close();}
  }finally{store.close();}
});
it('retains existing saved decisions when recheck refuses a decided review',async()=>{
  const {store,state,local,remote,refusal}=await savedFork();
  try{
    const review={left:{book:local,kind:'This device',label:'Local'},right:{book:remote,kind:'GitHub',label:'Remote'},baseRevision:local.revision,draftLogRefusal:refusal,view:{...view,choices:[{key:'chosen',side:'right' as const}],history:[[]]}};
    await store.saveComparisonReview('decided',review,true);
    const fetcher=transport(remote);
    await expect(prepareSyncRecheck(store,state,'synthetic','decided',()=>true,fetcher)).rejects.toThrow('decisions');
    expect(fetcher).not.toHaveBeenCalled();expect(await store.comparisonReview('decided')).toEqual(review);
  }finally{store.close();}
});
it.each([{recheck:false,graph:false},{recheck:true,graph:false},{recheck:false,graph:true},{recheck:true,graph:true}])('actual app host.apply blocks before ordinary/recheck shortcut or side effects: %j',async({recheck,graph})=>{
  const {store,state,local,remote,refusal}=await savedFork(graph?graphFork():fork());
  try{
    const source=readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),file=ts.createSourceFile('app.ts',source,ts.ScriptTarget.Latest,true);
    let callback:ts.ArrowFunction|undefined;
    function find(node:ts.Node):void{
      if(ts.isPropertyAssignment(node)&&node.name.getText(file)==='apply'&&ts.isConditionalExpression(node.initializer)&&ts.isArrowFunction(node.initializer.whenFalse))callback=node.initializer.whenFalse;
      ts.forEachChild(node,find);
    }
    const owner=file.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='openComparison');
    expect(owner).toBeDefined();find(owner!);expect(callback).toBeDefined();
    const code=ts.transpileModule(`const apply=${callback!.getText(file)};`,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
    const select=vi.fn(mergeComparison),flush=vi.fn(),progress=vi.fn(),scope={
      pause:Promise.resolve(),privateSyncFlight:undefined,applied:false,busy:false,options:recheck?{recheck:{config,plan:{conflicts:[],local}}}:undefined,
      token:'synthetic',credential:'synthetic',state,capturedGeneration:0,generation:0,captured:{book:local},book:local,syncEqual:nativeMerge.syncEqual,
      reviewRevision:local.revision,combineDraftLogRefusals,draftLogRefusal:refusal,savedReview:undefined,store,mergeComparison:select,flush,
    };
    const apply=new Function('scope',`with(scope){${code};return apply;}`)(scope);
    await expect(apply({left:local,right:remote,choices:[],sync:false,progress})).rejects.toThrow('same Draft');
    expect(select).not.toHaveBeenCalled();expect(flush).not.toHaveBeenCalled();expect(progress).not.toHaveBeenCalled();
    expect((await store.load())!.book).toEqual(local);
  }finally{store.close();}
});
it('validates persisted refusal, combines without mutating sources, and supports deliberate whole-copy recovery only',async()=>{
  const {store,state,local,remote,refusal}=await savedFork();
  try{
    const before=clone(refusal);expect(combineDraftLogRefusals(refusal,clone(refusal))).toEqual(refusal);expect(refusal).toEqual(before);
    expect(()=>validateDraftLogRefusal({...refusal,conflicts:[]})).toThrow('damaged');
    expect(()=>assertDraftLogAdmission(refusal)).toThrow('same Draft');
    const accepted=await store.usePrivateWorkbook({config,sha:'remote-head',book:remote,originals:[]},state.version);
    expect(accepted.book.title).toBe(remote.title);expect(accepted.syncDraftLogRefusal).toBeUndefined();expect(accepted.syncPaused).toBe(true);
    expect(await store.syncConflict(config)).toBeUndefined();
    expect((await store.history()).some(copy=>copy.label==='Before using latest GitHub copy'&&copy.book.title===local.title&&copy.backup)).toBe(true);
  }finally{store.close();}
});
it('keeps the local whole copy and preserves the actual remote before a deliberate SHA-pinned replacement',async()=>{
  const {store,state,local,remote,refusal}=await savedFork();
  try{
    const source={config,sha:'remote-head',book:remote,originals:[]},prepared=await store.preparePrivateReplacement(source,state.version),methods:string[]=[];
    let preserved=false,current={sha:source.sha,content:encode64(JSON.stringify({format:'fnt-sync-v1',book:remote,operations:[],originals:[]}))};
    const fetcher:typeof fetch=async(input,init)=>{
      methods.push(init?.method??'GET');
      if(init?.method==='PUT'){
        expect(preserved).toBe(true);const body=JSON.parse(String(init.body));expect(body.sha).toBe(source.sha);
        const bytes=Buffer.from(body.content,'base64');
        current={sha:createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),content:body.content};
        return Response.json({content:{sha:current.sha}});
      }
      return Response.json(String(input).includes('/contents/')?current:{private:true,has_pages:false});
    };
    const result=await syncGitHub(prepared,'synthetic',fetcher,[],{replaceRemote:{sha:source.sha,preserve:async actual=>{await store.preservePrivateWorkbook(actual,prepared.version);preserved=true;}}});
    const metadata=await store.syncMetadata(prepared.version,{sha:result.sha,confirmed:result.confirmed,acknowledged:result.acknowledged,paused:true,review:false,wholeCopyResolved:true});
    const publishedState={...prepared,...metadata};
    expect(prepared.syncDraftLogRefusal).toEqual(refusal);expect(publishedState.syncDraftLogRefusal).toBeUndefined();
    expect((await store.load())!.syncDraftLogRefusal).toBeUndefined();expect((await store.load())!.book).toEqual(local);
    expect(await store.syncConflict(config)).toBeUndefined();
    expect(methods).toEqual(['GET','GET','PUT','GET']);
    expect((await store.history()).some(copy=>copy.label==='GitHub copy before explicit replacement'&&copy.backup)).toBe(true);
  }finally{store.close();}
});
it('retains the saved refusal when its native backup is restored on another synthetic store',async()=>{
  const {store,state,refusal}=await savedFork(),target=await Store.open(uid());
  try{
    const backup=await store.backup(state),initial=await target.save(createDemo(),0,'Blank synthetic target');
    const restored=await target.restore(backup,initial.version);
    expect(restored.syncDraftLogRefusal).toEqual(refusal);
    await expect(target.assertComparisonAdmission(restored.version)).rejects.toThrow('same Draft');
    await expect(store.metadata(state.version,current=>({...current,syncDraftLogRefusal:{...refusal,conflicts:[]}}))).rejects.toThrow('damaged');
    expect((await store.load())!.syncDraftLogRefusal).toEqual(refusal);
  }finally{target.close();store.close();}
});
it('actual whole-copy callback indexes the old saved decisions before clearing only the active review pointer',async()=>{
  const {store,state,local,remote,refusal}=await savedFork();
  try{
    const review={left:{book:local,kind:'This device',label:'Local'},right:{book:remote,kind:'GitHub',label:'Remote'},baseRevision:local.revision,draftLogRefusal:refusal,view:{...view,choices:[{key:'retained',side:'left' as const}],history:[[]]}};
    await store.saveComparisonReview('old-review',review,true);
    const source=readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),file=ts.createSourceFile('app.ts',source,ts.ScriptTarget.Latest,true);
    let callback:ts.ArrowFunction|undefined;
    function find(node:ts.Node):void{
      if(ts.isPropertyAssignment(node)&&node.name.getText(file)==='initialize'&&ts.isArrowFunction(node.initializer))callback=node.initializer;
      ts.forEachChild(node,find);
    }
    const owner=file.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='openWorkbookCopy');
    expect(owner).toBeDefined();find(owner!);expect(callback).toBeDefined();
    const code=ts.transpileModule(`const initialize=${callback!.getText(file)};`,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
    const sessionStorage={getItem:vi.fn(()=>'old-review'),removeItem:vi.fn()},scope={
      ensureReady:async()=>{},mode:'replace-local',migrating:false,canonicalWorkbookPath:config.path,token:'synthetic',previousToken:'synthetic',previousConfig:config,previousRemember:true,previousSyncPaused:true,
      sameGitHubDestination:(a:unknown,b:unknown)=>nativeMerge.syncEqual(a,b),state,expected:state.version,book:local,store,sessionStorage,previousReviewKey:`fnt-comparison:${local.id}`,
      replacementCommitted:false,rememberPrivateSync:true,privateSyncConflict:true,preservedSyncConflict:undefined,adoptSavedWorkbook:vi.fn(),status:'',
      retainConnection:true,privateSyncFailures:0,privateSyncRetryAt:0,error:'',privateSyncError:undefined,channel:undefined,pausePublication:(error:Error)=>error,
      GitHubAuthenticationError,replacementSession:{},clone,pendingPhotoBlobs:new Map(),navigationError:undefined,fullSaveRequired:false,scopedChanges:[],
      replaceNutritionWorkbook:async(_session:unknown,save:()=>Promise<LocalState>,publish:()=>void|Promise<void>)=>{scope.state=await save();await publish();},
    };
    const initialize=new Function('scope',`with(scope){${code};return initialize;}`)(scope);
    await initialize({config,sha:'remote-head',book:remote,originals:[]},'synthetic','replace-local');
    expect(sessionStorage.removeItem).toHaveBeenCalledWith(scope.previousReviewKey);
    expect((await store.syncRecheckHistory(local.id)).map(entry=>entry.id)).toEqual(['old-review']);
    expect(await store.comparisonReview('old-review')).toEqual(review);
    expect(await store.syncConflict(config)).toBeUndefined();expect((await store.load())!.syncDraftLogRefusal).toBeUndefined();
    await store.preserveComparisonReview(local.id,'old-review');
    expect(await store.syncRecheckHistory(local.id)).toHaveLength(1);
    await expect(store.preserveComparisonReview(local.id,'missing-review')).rejects.toThrow('unavailable');
  }finally{store.close();}
});
