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
    mealPanel:undefined,state:{book,version:1},generation:2,savedGeneration:1,navigationError:Error('Synthetic ordinary navigation save failure'),
    saving:Promise.resolve(),navigationSaving:Promise.resolve(),nutritionTemplateConnection:{replace:()=>{}},
    closeCellDropdown:undefined,document:{body:{classList:{remove:()=>{}}}},root:{inert:false},
    incomingPublicationFailed:false,saveTimer:undefined,privateSyncTimer:undefined,clearTimeout,
  };
}
describe('explicit GitHub recovery',()=>{
  it.each([false,true])('the actual replacement controller bypasses old-save gates only for explicit recovery (%s)',async allowUnsaved=>{
    const book=fixture(),context=controllerContext(book),replace=replacementController(context);
    let writes=0,published=false;
    const operation=replace({token:context.nutritionBookSession,book:book.id},async()=>{writes++;return{book,version:2,pending:[],updated:''};},()=>{published=true;},{allowUnsaved});
    if(allowUnsaved){await operation;expect(writes).toBe(1);expect(published).toBe(true);}
    else{await expect(operation).rejects.toThrow('Local changes or navigation changed');expect(writes).toBe(0);}
  });
  it('the actual recovery controller still rejects edits made while it waits for an in-flight save',async()=>{
    const book=fixture(),context=controllerContext(book);let release!:()=>void;
    context.saving=new Promise<void>(resolve=>{release=resolve;});
    const replace=replacementController(context);let writes=0;
    const operation=replace({token:context.nutritionBookSession,book:book.id},async()=>{writes++;return{book,version:2,pending:[],updated:''};},()=>{},{allowUnsaved:true});
    context.generation=3;release();
    await expect(operation).rejects.toThrow('Local changes or navigation changed');expect(writes).toBe(0);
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
