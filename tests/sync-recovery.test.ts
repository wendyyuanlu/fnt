import 'fake-indexeddb/auto';
import {describe,expect,it} from 'vitest';
import {Store,encode64,syncGitHub,type LocalState} from '../src/storage';
import {blankSheet,clone,key,uid,type Workbook} from '../src/model';
import {readArchive} from '../src/archive';
import {prepareSyncRecheck} from '../src/sync-recheck';
import {captureData} from '../src/food-capture';
import {inspectPhoto,type PhotoArchive} from '../src/food-photos';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import ts from 'typescript';
import {sameSharedWorkbook,syncEqual,withDevicePreferences} from '../src/sync-merge';
import type {ComparisonHost,StoredComparisonReview} from '../src/comparison-host';
import {mergeComparison} from '../src/comparison-merge';
import {compare} from '../prototypes/comparison/comparison-model';
import {syncCodec,type SyncCodecRequest} from '../src/sync-codec';
import {structuralUndo} from '../src/undo-history';
import {appendCommittedUndoHistory} from '../src/committed-text-history';

const config={owner:'example',repo:'private',branch:'main',path:'fnt-data.json'};
function fixture():Workbook{
  const sheet=blankSheet('Sync recovery',4,2);
  sheet.cells[key(sheet.rows[1].id,sheet.columns[0].id)]={value:1};
  return{schema:1,id:uid(),title:'Synthetic recovery',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
}
function replacementController(context:Record<string,unknown>):(source:object,replace:()=>Promise<LocalState>,publish:()=>void,options?:{allowUnsaved?:boolean})=>Promise<void>{
  const file=ts.createSourceFile('app.ts',readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  const names=new Set(['isNutritionSessionCurrent','assertNutritionSession','replaceNutritionWorkbook']);
  const declarations=file.statements.filter(node=>ts.isFunctionDeclaration(node)&&node.name&&names.has(node.name.text));
  expect(declarations).toHaveLength(3);
  const source=declarations.map(node=>node.getText(file)).join('\n')+'\nreplaceNutritionWorkbook;';
  return new Script(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText).runInNewContext(context);
}
function controllerContext(book:Workbook):Record<string,unknown>{
  return{
    book,nutritionBookSession:Symbol('Synthetic session'),nutritionReplacementPending:undefined,nutritionSessionMessage:'Synthetic stale session',
    stagedNutritionSaves:new Map(),acceptedNutritionMemory:new Map(),
    mealPanel:undefined,state:{book,version:1},generation:2,savedGeneration:1,navigationError:Error('Synthetic ordinary navigation save failure'),
    saving:Promise.resolve(),navigationSaving:Promise.resolve(),nutritionTemplateConnection:{replace:()=>{}},
    closeCellDropdown:undefined,document:{body:{classList:{remove:()=>{}}}},root:{inert:false},
    incomingPublicationFailed:false,saveTimer:undefined,privateSyncTimer:undefined,clearTimeout,
  };
}
function comparisonController(book:Workbook,state:LocalState,store:Store,reviewId:string,configure?:(context:Record<string,unknown>)=>void){
  let host!:ComparisonHost,admitted=0;
  const view={setAttribute:()=>{},remove:()=>{}},classList={add:()=>{},remove:()=>{}};
  const context:Record<string,unknown>={
    book,state,generation:2,comparisonActive:false,busy:false,incomingPublicationFailed:false,preservedSyncConflict:undefined,privateSyncTimer:undefined,
    privateSyncFlight:undefined,token:'',root:{inert:false},clone,uid,sameSharedWorkbook,syncEqual,withDevicePreferences,clearTimeout,
    commitDraft:()=>true,captureNutritionSession:()=>({}),combineDraftLogRefusals:()=>undefined,
    sessionStorage:{getItem:()=>reviewId,setItem:()=>{}},
    document:{createElement:()=>view,querySelectorAll:()=>[],body:{classList,append:()=>{}}},
    store,flash:(error:unknown)=>{throw error;},
    mountWorkbookComparison:(_view:unknown,value:ComparisonHost)=>{host=value;return()=>{};},
    mergeComparison:async()=>{admitted++;throw Error('Synthetic comparison reached merge');},
  };
  configure?.(context);
  const file=ts.createSourceFile('app.ts',readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  const declaration=file.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='openComparison')!;
  const source=declaration.getText(file)+'\nopenComparison;';
  const open:()=>void=new Script(ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText).runInNewContext(context);
  open();return{host,context,admitted:()=>admitted};
}
function savedComparison(book:Workbook):StoredComparisonReview{
  return{
    baseRevision:book.revision,left:{book:clone(book),kind:'This device',label:'Current local workbook'},
    right:{book:clone(book),kind:'GitHub',label:'Saved GitHub copy'},
    view:{choices:[{key:'synthetic-choice',side:'right'}],history:[[{key:'synthetic-choice',side:'left'}]],
      category:'all',specific:'',region:0,context:'table',firstCell:false,linked:true,choiceScope:'cell',keepScope:'all',latest:[],uploads:{}},
  };
}
describe('explicit GitHub recovery',()=>{
  it('the actual reopened comparison saves its selected cell, device preferences, undo and exact pre-apply recovery',async()=>{
    const store=await Store.open(uid()),reviewId=uid(),original=fixture(),review=savedComparison(original),current=clone(original);
    current.revision++;current.tableActivity={synthetic:{visits:2}};
    const address=key(original.sheets[0].rows[1].id,original.sheets[0].columns[0].id);
    review.right!.book.sheets[0].cells[address].value=3;
    try{
      const differences=await compare(review.left.book,review.right!.book),difference=differences.find(item=>item.target?.kind==='cell')!;
      expect(difference).toBeDefined();
      const choiceKey=JSON.stringify([difference.sheet,difference.table,difference.label,difference.rows,difference.columns,difference.target]);
      review.view!.choices=[{key:choiceKey,side:'right'}];review.view!.history=[[{key:choiceKey,side:'left'}]];
      const state=await store.save(current,0,'Synthetic current workbook');
      await store.saveComparisonReview(reviewId,review,true);
      const stagedNutritionSaves=new Map([['old-session','pending']]),acceptedNutritionMemory=new Map([['old-session','accepted']]);
      const {host}=comparisonController(current,state,store,reviewId,context=>{
        const document=context.document;
        Object.assign(context,controllerContext(current),{
          state,document,store,mergeComparison,stagedNutritionSaves,acceptedNutritionMemory,runSyncCodec:async(request:SyncCodecRequest)=>syncCodec(request),
          structuralUndo,appendCommittedUndoHistory,currentUndoHistory:()=>({undo:[],redo:[]}),
          renderStatus:()=>{},render:()=>{},compactionTimer:undefined,compactionWrites:0,fullSaveRequired:false,scopedChanges:[],
          pendingPhotoBlobs:new Map(),privateSyncConflict:false,preservedSyncConflict:undefined,channel:undefined,status:'',error:'',
          captureNutritionSession:()=>({book:current.id,token:context.nutritionBookSession}),
          adoptSavedWorkbook:()=>{
            const saved=context.state;
            if(!saved||typeof saved!=='object'||!('book'in saved))throw Error('Synthetic accepted state is missing.');
            context.book=saved.book;
          },
        });
        context.replaceNutritionWorkbook=replacementController(context);
      });
      await host.review!.load();
      await host.apply!({left:review.left.book,right:review.right!.book,choices:[{id:difference.id,side:'right'}],sync:false});
      expect(stagedNutritionSaves.size).toBe(0);expect(acceptedNutritionMemory.size).toBe(0);
      const saved=(await store.load())!;
      expect(saved.book.sheets[0].cells[address].value).toBe(3);
      expect(saved.book.tableActivity).toEqual(current.tableActivity);
      expect(saved.syncReview).toBe(false);
      const checkpoints=await store.history(),before=checkpoints.find(entry=>entry.label==='Before Apply comparison selections')!;
      expect(before.book).toEqual(current);
      const archive=await readArchive(before.backup!) as {state:LocalState};
      expect(archive.state.book).toEqual(current);
      expect(checkpoints.find(entry=>entry.label==='Comparison left source - before apply')!.book).toEqual(review.left.book);
      expect(checkpoints.find(entry=>entry.label==='Comparison right source - before apply')!.book).toEqual(review.right!.book);
      expect((await store.undoHistory(saved.version,saved.book.id))!.undo).toHaveLength(1);
      expect((await store.comparisonReview(reviewId))!.view).toEqual(review.view);
    }finally{store.close();}
  });
  it.each(['unchanged','revision only','incidental table visit','content edit','same-revision content edit','concurrent edit','concurrent saved edit'] as const)('the actual comparison admission preserves a reopened review after %s',async kind=>{
    const store=await Store.open(uid()),reviewId=uid(),original=fixture(),review=savedComparison(original),current=clone(original);
    if(kind==='revision only'||kind==='incidental table visit'||kind==='content edit')current.revision++;
    if(kind==='incidental table visit')current.tableActivity={synthetic:{visits:2}};
    if(kind==='content edit'||kind==='same-revision content edit')current.sheets[0].cells[key(current.sheets[0].rows[1].id,current.sheets[0].columns[0].id)].value=2;
    try{
      const state=await store.save(current,0,'Synthetic current workbook');
      await store.saveComparisonReview(reviewId,review,true);
      const {host,context,admitted}=comparisonController(current,state,store,reviewId);
      const loaded=await host.review!.load();
      expect(loaded?.view).toEqual(review.view);
      if(kind==='concurrent edit')context.generation=3;
      const durable=clone(current);
      if(kind==='concurrent saved edit'){durable.title='Concurrent other-tab edit';await store.save(durable,state.version,'Synthetic concurrent saved change');}
      const operation=host.apply!({left:review.left.book,right:review.right!.book,choices:[],sync:false});
      if(kind==='unchanged'||kind==='revision only'||kind==='incidental table visit'){
        await expect(operation).rejects.toThrow('Synthetic comparison reached merge');
        expect(admitted()).toBe(1);
        await host.review!.save(loaded!);
        expect((await store.comparisonReview(reviewId))!.baseRevision).toBe(current.revision);
        if(kind==='revision only'){
          const reopened=comparisonController(current,state,store,reviewId);
          await reopened.host.review!.load();
          await expect(reopened.host.apply!({left:review.left.book,right:review.right!.book,choices:[],sync:false})).rejects.toThrow('Synthetic comparison reached merge');
          expect(reopened.admitted()).toBe(1);
        }
      }else{
        await expect(operation).rejects.toThrow(kind==='concurrent edit'?'changed after comparison opened':kind==='concurrent saved edit'?'Another tab changed this workbook':'changed since this comparison was saved');
        expect(admitted()).toBe(0);
      }
      const retained=await store.comparisonReview(reviewId);
      expect(retained!.view).toEqual(review.view);
      expect(retained!.left).toEqual(review.left);expect(retained!.right).toEqual(review.right);
      expect((await store.load())!.book).toEqual(durable);
    }finally{store.close();}
  });
  it('keeps current device-local visit metadata when preparing a revision-only comparison',async()=>{
    const store=await Store.open(uid()),reviewId=uid(),original=fixture(),review=savedComparison(original),current=clone(original);
    current.revision++;current.tableActivity={synthetic:{visits:2}};
    try{
      const state=await store.save(current,0,'Synthetic current workbook');
      await store.saveComparisonReview(reviewId,review,true);
      const {host,context}=comparisonController(current,state,store,reviewId);
      await host.review!.load();
      context.mergeComparison=async()=>clone(original);
      context.runSyncCodec=async(job:{after:Workbook})=>({book:job.after});
      Object.assign(context,{renderStatus:()=>{},compactionTimer:undefined,saving:Promise.resolve(),navigationSaving:Promise.resolve(),pendingPhotoBlobs:new Map()});
      let prepared:Workbook|undefined;
      store.backupBlob=async(_state,selected)=>{prepared=selected;throw Error('Synthetic comparison reached pre-apply backup');};
      await expect(host.apply!({left:review.left.book,right:review.right!.book,choices:[],sync:false})).rejects.toThrow('Synthetic comparison reached pre-apply backup');
      expect(prepared!.tableActivity).toEqual(current.tableActivity);
      expect((await store.comparisonReview(reviewId))!.view).toEqual(review.view);
      expect((await store.load())!.book).toEqual(current);
    }finally{store.close();}
  });
  it('does not invent a local ancestor or discard decisions for an older review of two GitHub sources',async()=>{
    const store=await Store.open(uid()),reviewId=uid(),original=fixture(),review=savedComparison(original),current=clone(original);
    review.left.kind='GitHub';review.left.label='Historical GitHub copy';current.revision++;
    try{
      const state=await store.save(current,0,'Synthetic current workbook');
      await store.saveComparisonReview(reviewId,review,true);
      const {host,admitted}=comparisonController(current,state,store,reviewId);
      await host.review!.load();
      await expect(host.apply!({left:review.left.book,right:review.right!.book,choices:[],sync:false})).rejects.toThrow('changed since this comparison was saved');
      expect(admitted()).toBe(0);expect(await store.comparisonReview(reviewId)).toEqual(review);
      expect((await store.load())!.book).toEqual(current);
    }finally{store.close();}
  });
  it.each([false,true])('the actual replacement controller bypasses old-save gates only for explicit recovery (%s)',async allowUnsaved=>{
    const book=fixture(),context=controllerContext(book),replace=replacementController(context);
    let writes=0,published=false;
    const operation=replace({token:context.nutritionBookSession,book:book.id},async()=>{writes++;return{book,version:2,pending:[],updated:''};},()=>{published=true;},{allowUnsaved});
    if(allowUnsaved){await operation;expect(writes).toBe(1);expect(published).toBe(true);}
    else{await expect(operation).rejects.toThrow('Local changes or navigation changed');expect(writes).toBe(0);}
  });
  it('the actual recovery controller still rejects edits made while it waits for an in-flight save',async()=>{
    const book=fixture(),context=controllerContext(book);let release!:()=>void;
    const stagedNutritionSaves=new Map([['current-session','pending']]),acceptedNutritionMemory=new Map([['current-session','accepted']]);
    Object.assign(context,{stagedNutritionSaves,acceptedNutritionMemory});
    context.saving=new Promise<void>(resolve=>{release=resolve;});
    const replace=replacementController(context);let writes=0;
    const operation=replace({token:context.nutritionBookSession,book:book.id},async()=>{writes++;return{book,version:2,pending:[],updated:''};},()=>{},{allowUnsaved:true});
    context.generation=3;release();
    await expect(operation).rejects.toThrow('Local changes or navigation changed');expect(writes).toBe(0);
    expect([...stagedNutritionSaves]).toEqual([['current-session','pending']]);
    expect([...acceptedNutritionMemory]).toEqual([['current-session','accepted']]);
  });
  it('replaces paused saved data while retaining the unsaved local copy without a preliminary workbook save',async()=>{
    const store=await Store.open(uid());
    try{
      const original=fixture();
      let state=await store.save(original,0,'Initial synthetic workbook');
      state=await store.metadata(state.version,current=>({...current,sync:config,syncPaused:true,syncReview:true}));
      const unsaved=clone(original);unsaved.title='Unsaved browser edits';unsaved.revision++;
      const photo=await inspectPhoto('synthetic-unsaved-photo',new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))],{type:'image/png'}));
      captureData(unsaved).photos.push({id:photo.id,date:20000,name:'Synthetic unsaved.png',digest:photo.digest,mime:photo.mime,bytes:photo.bytes});
      const remote=clone(original);remote.title='Latest GitHub';remote.revision+=2;
      const saved=await store.usePrivateWorkbook({config,sha:'verified-sha',book:remote,originals:[]},state.version,{resumeSync:true,localBook:unsaved,photos:[photo]});
      expect(saved.book.title).toBe(remote.title);
      expect(saved.syncPaused).toBe(false);expect(saved.syncReview).toBe(false);expect(saved.pending).toEqual([]);
      const checkpoint=(await store.history()).find(entry=>entry.label==='Before using latest GitHub copy')!;
      expect(checkpoint.book.title).toBe(unsaved.title);
      const recovery=await readArchive(checkpoint.backup!) as {state:LocalState;photos:PhotoArchive[]};
      expect(recovery.state.book.title).toBe(unsaved.title);
      expect(recovery.photos[0]).toMatchObject({id:photo.id,digest:photo.digest});
      expect(await store.photo(photo.id,photo)).toEqual(photo);
      expect((await store.load())!.remoteSha).toBe('verified-sha');
    }finally{store.close();}
  });
  it('refuses a stale replacement version without overwriting a newer local save',async()=>{
    const store=await Store.open(uid());
    try{
      const original=fixture(),first=await store.save(original,0,'Initial');
      const newer=clone(original);newer.title='Concurrent local';
      await store.save(newer,first.version,'Concurrent change');
      await expect(store.usePrivateWorkbook({config,sha:'verified-sha',book:original,originals:[]},first.version,{localBook:original})).rejects.toThrow('local workbook changed');
      expect((await store.load())!.book.title).toBe(newer.title);
    }finally{store.close();}
  });
  it('rejects conflicting incoming and pending photo identities before any local replacement or recovery write',async()=>{
    const store=await Store.open(uid());
    try{
      const base=fixture(),first=await store.save(base,0,'Initial');
      const state=await store.metadata(first.version,current=>({...current,sync:config,remoteSha:'old-sha',syncPaused:true}));
      const photo=await inspectPhoto('synthetic-colliding-photo',new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))],{type:'image/png'}));
      const unsaved=clone(base),remote=clone(base),reference={id:photo.id,date:20000,name:'Synthetic.png',digest:photo.digest,mime:photo.mime,bytes:photo.bytes};
      captureData(unsaved).photos.push(reference);
      captureData(remote).photos.push({...reference,digest:'b'.repeat(64)});
      const history=await store.history();
      expect(await store.missingPhotoIds(remote)).toEqual([photo.id]);
      await expect(store.usePrivateWorkbook({config,sha:'new-sha',book:remote,originals:[]},state.version,{resumeSync:true,localBook:unsaved,photos:[photo]})).rejects.toThrow('different unsaved local contents');
      expect(await store.load()).toEqual(state);expect(await store.history()).toEqual(history);
      expect(await store.missingPhotoIds(remote)).toEqual([photo.id]);
    }finally{store.close();}
  });
  it('persists selected comparison data and its unsaved pre-apply checkpoint in the final save only',async()=>{
    const store=await Store.open(uid());
    try{
      const base=fixture(),first=await store.save(base,0,'Initial');
      const state=await store.metadata(first.version,current=>({...current,sync:config,syncPaused:true,syncReview:true}));
      const unsaved=clone(base);unsaved.title='Unsaveable local edits';unsaved.revision++;
      const selected=clone(base);selected.title='Selected GitHub copy';selected.revision+=2;
      const photo=await inspectPhoto('synthetic-comparison-photo',new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))],{type:'image/png'}));
      const reference={id:photo.id,date:20000,name:'Synthetic.png',digest:photo.digest,mime:photo.mime,bytes:photo.bytes};
      captureData(unsaved).photos.push(reference);captureData(selected).photos.push(reference);
      const recoveryArchive=await store.backupBlob({...state,book:unsaved},selected,false,[photo],true);
      const history=await store.history();
      await expect(store.save(selected,state.version,'Apply comparison selections',true,undefined,{recoveryArchive,recoveryBook:unsaved,pauseSync:true,comparisonApply:true,photos:[{...photo,bytes:photo.bytes+1}]})).rejects.toThrow('Photo size or type differs');
      expect(await store.load()).toEqual(state);expect(await store.history()).toEqual(history);
      const saved=await store.save(selected,state.version,'Apply comparison selections',true,undefined,{recoveryArchive,recoveryBook:unsaved,pauseSync:true,comparisonApply:true,photos:[photo]});
      expect(saved.book.title).toBe(selected.title);expect(saved.syncReview).toBe(false);
      const checkpoint=(await store.history()).find(entry=>entry.label==='Before Apply comparison selections')!;
      expect(checkpoint.book.title).toBe(unsaved.title);
      const archive=await readArchive(checkpoint.backup!) as {state:LocalState;photos:PhotoArchive[]};
      expect(archive.state.book.title).toBe(unsaved.title);expect(archive.photos[0]).toMatchObject({id:photo.id,digest:photo.digest,bytes:photo.bytes});
      expect(saved.book.foodCapture!.photos[0]).toEqual(reference);expect(await store.photo(photo.id,photo)).toEqual(photo);
    }finally{store.close();}
  });
  it('receives another browser update without uploading when the local copy equals its verified ancestor',async()=>{
    const base=fixture(),remote=clone(base);remote.title='Browser A published';remote.revision++;
    let writes=0;
    const fetcher:typeof fetch=async(input,init)=>{
      if(init?.method==='PUT'){writes++;throw Error('Unexpected upload');}
      return String(input).includes('/contents/')?Response.json({sha:'latest-sha',content:encode64(JSON.stringify({format:'fnt-sync-v1',book:remote,operations:[]}))}):Response.json({private:true,has_pages:false});
    };
    const state:LocalState={book:base,version:1,pending:[],updated:'',sync:config,remoteSha:'base-sha'};
    const result=await syncGitHub(state,'invented-token',fetcher,[],{base});
    expect(result.remote!.title).toBe(remote.title);expect(result.sha).toBe('latest-sha');expect(writes).toBe(0);
  });
  it('rechecks a paused connection without a previous review or preliminary local save, preserving unsaved alternatives',async()=>{
    const store=await Store.open(uid());
    try{
      const base=fixture();
      let state=await store.save(base,0,'Initial');
      state=await store.metadata(state.version,current=>({...current,sync:config,remoteSha:'base-sha',syncPaused:true,syncReview:false}));
      await store.syncMetadata(state.version,{sha:'base-sha',confirmed:base,acknowledged:state.pending.map(operation=>operation.id)});
      state=(await store.load())!;
      const unsaved=clone(base);unsaved.title='Unsaved B';unsaved.revision++;
      const photo=await inspectPhoto('synthetic-recheck-photo',new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0))],{type:'image/png'}));
      captureData(unsaved).photos.push({id:photo.id,date:20000,name:'Synthetic.png',digest:photo.digest,mime:photo.mime,bytes:photo.bytes});
      const remote=clone(base);remote.title='Published A';remote.revision++;
      let writes=0;
      const fetcher:typeof fetch=async(input,init)=>{
        if(init?.method==='PUT'){writes++;throw Error('Unexpected upload');}
        return String(input).includes('/contents/')?Response.json({sha:'latest-sha',content:encode64(JSON.stringify({format:'fnt-sync-v1',book:remote,operations:[]}))}):Response.json({private:true,has_pages:false});
      };
      const history=await store.history();
      await expect(prepareSyncRecheck(store,state,'invented-token',undefined,()=>true,fetcher,undefined,{book:unsaved,photos:[{...photo,bytes:photo.bytes+1}]})).rejects.toThrow('Photo size or type differs');
      expect(await store.load()).toEqual(state);expect(await store.history()).toEqual(history);expect(writes).toBe(0);
      const preview=await prepareSyncRecheck(store,state,'invented-token',undefined,()=>true,fetcher,undefined,{book:unsaved,photos:[photo]});
      expect(preview.plan.local.title).toBe(unsaved.title);
      expect(preview.plan.remote.title).toBe(remote.title);
      expect(preview.plan.conflicts.length).toBeGreaterThan(0);
      const staged=await store.stageSyncRecheck(preview);
      expect(staged.book.title).toBe(base.title);expect(staged.syncReview).toBe(true);expect(writes).toBe(0);
      const checkpoint=(await store.history()).find(entry=>entry.id===preview.backupId)!;
      expect(checkpoint.book.title).toBe(unsaved.title);
      const archive=await readArchive(checkpoint.backup!) as {state:LocalState;photos:PhotoArchive[]};
      expect(archive.state.book.foodCapture!.photos[0].id).toBe(photo.id);expect(archive.photos[0]).toMatchObject({id:photo.id,digest:photo.digest,bytes:photo.bytes});
    }finally{store.close();}
  });
  it('checkpoints the exact frozen local copy instead of rematerializing a same-revision journal snapshot',async()=>{
    const store=await Store.open(uid());
    try{
      const base=fixture(),first=await store.save(base,0,'Initial');
      await store.saveChanges(base.id,1,first.version,'Saved journal',[{patch:[{path:['title'],exists:true,value:'Saved journal title'}]}],{undo:[],redo:[]});
      const current=(await store.load())!,unsaved=clone(current.book);unsaved.title='Frozen memory title';
      await store.usePrivateWorkbook({config,sha:'new-sha',book:base,originals:[]},current.version,{localBook:unsaved});
      const checkpoint=(await store.history()).find(entry=>entry.label==='Before using latest GitHub copy')!;
      const archive=await readArchive(checkpoint.backup!) as {state:LocalState};
      expect(checkpoint.book.title).toBe(unsaved.title);expect(archive.state.book.title).toBe(unsaved.title);
    }finally{store.close();}
  });
});
