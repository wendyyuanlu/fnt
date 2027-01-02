import { clone, uid, validateRecipeSelection, type Cell, type Workbook } from './model';
import { ArchiveEncoder, bytes64, compressArchive, decompressArchive, narrowArchiveJSON, stringifyArchive, unbase64 } from './archive';
import {gzipSync,strToU8} from 'fflate';
import {validateHypotheticalStyle} from './hypothetical';
import {applyUndo,type History,type UndoHistory} from './undo-history';
import {validateCommittedTextHistory} from './committed-text-history';
import {githubFormDefaults,gitBlobSHA,GitHubTimeoutError,readGitHubBlob,sameGitHubDestination,validateSyncConfig,withPrivateGitHub,type PrivateGitHubClient} from './github-client';
import {validateMealLog} from './meal-log';
import {validateCookingConfig} from './cooking';
import {validateReheatLinkConfig} from './reheat-links';
import {validateIngredientRelationships} from './ingredient-relationships';
import {runSyncCodec} from './sync-processing';
import {syncEqual,withDevicePreferences,type SyncMerge} from './sync-merge';
import {validateFoodCapture} from './food-capture';
import {validateConverterState} from './nutrition-converter';
import {validateConverterReceipt} from './nutrition-apply';
import {validateStandaloneReceipt} from './nutrition-converter-import';
import {decodePhotoArchives,encodePhotoArchives,inspectPhoto,referencedPhotoIds,validatePhotoArchives,type PhotoArchive,type PhotoBlob} from './food-photos';
import type {SyncRecheck} from './sync-recheck';
import {assertUndecidedReview} from './comparison-host';
import {assertDraftLogAdmission,combineDraftLogRefusals,validateDraftLogRefusal,draftLogConflict,draftLogRefusalMessage,type DraftLogRefusal} from './draft-log-sync';
import {RecoveryStore,recoveryStoreNames,type RecoveryCheckpoint,type RecoveryMutation,type RecoveryRecord,type RecoveryStoreName} from './recovery-store';

export interface Pending { id: string; label: string; time: string }
export interface SyncConfig { owner: string; repo: string; branch: string; path: string }
const syncConflictKey=(config:SyncConfig)=>`sync-conflict:${JSON.stringify(config)}`;
const syncBaseKey=(config:SyncConfig)=>`sync-base:${JSON.stringify(config)}`;
const syncAttemptKey=(config:SyncConfig)=>`sync-attempt:${JSON.stringify(config)}`;
export interface SyncBase{sha:string;book:Workbook}
interface SyncReceipt{id:string;book:Workbook;device?:string;input?:{book:Workbook;sha?:string}}
export interface SyncAttempt extends SyncReceipt{ancestor?:SyncReceipt}
export interface LocalState {
  book: Workbook; version: number; pending: Pending[]; updated: string;
  sync?: SyncConfig; remoteSha?: string;syncPaused?:boolean;syncReview?:boolean;
  publishedSnapshot?:string;
  syncDraftLogRefusal?:DraftLogRefusal;
}
export interface MemoryRecovery {
  state:LocalState;history:UndoHistory;photos:PhotoBlob[];originals?:Original[];recovery?:Backup['recovery'];
}
export interface MemoryRecoveryReceipt {
  storage:'independent';id:string;sequence:number;book:string;version:number;revision:number;
}
export interface PrimaryRecoveryResult {
  storage:'primary';state:LocalState;captured:MemoryRecoveryReceipt;missingOriginals:string[];missingPhotos:string[];historyRecovered:boolean;
}
export interface LocalRecoveryCopy {
  id:string;source:string;sequence:number;sourceSequence:number;updated:string;kind:'saved'|'memory';complete:boolean;
}
export interface PrivateWorkbookSource{config:SyncConfig;sha:string;book:Workbook;originals:Original[]}
export interface PackedPrivateWorkbookSource{
  config:SyncConfig;sha:string;book:Pick<Workbook,'schema'|'id'|'title'|'revision'|'importReport'|'references'>;
  packedBook:PackedPrimaryBook;photos:NonNullable<Workbook['foodCapture']>['photos'];originals:Original[];
}
export const canonicalSyncPath='fnt-data.json';
export function canonicalSyncConfig(config:SyncConfig):SyncConfig{
  validateSyncConfig(config);
  return{...config,path:canonicalSyncPath};
}
export interface CanonicalMigration{
  id:string;version:number;book:string;pending:string[];
  source:{config:SyncConfig;sha:string};target:SyncConfig;
}
export interface CanonicalMigrationResult{
  migration:string;config:SyncConfig;sha:string;confirmed:Workbook;originals:Original[];acknowledged:string[];
}
const canonicalMigrationKey='sync:canonical-migration';
const sameSyncConfig=(a:SyncConfig|undefined,b:SyncConfig):boolean=>!!a&&a.owner===b.owner&&a.repo===b.repo&&a.branch===b.branch&&a.path===b.path;
function validateCanonicalMigration(migration:CanonicalMigration):void{
  validateSyncConfig(migration?.source?.config);requireFileRevision(migration?.source?.sha);
  if(typeof migration.id!=='string'||!migration.id||!Number.isSafeInteger(migration.version)||migration.version<1||typeof migration.book!=='string'||!migration.book||!Array.isArray(migration.pending)||!migration.pending.includes(migration.id)||new Set(migration.pending).size!==migration.pending.length||migration.pending.some(id=>typeof id!=='string'||!id)||migration.source.config.path===canonicalSyncPath||!sameSyncConfig(migration.target,canonicalSyncConfig(migration.source.config)))throw Error('Invalid canonical sync migration. Read both GitHub destinations again.');
}
const isPendingContent=(operation:Pending):boolean=>operation.label!=='Visit table';
export const hasPendingContent=(state:LocalState):boolean=>state.pending.some(isPendingContent);
export const pendingContentCount=(state:LocalState):number=>state.pending.reduce((count,operation)=>count+Number(isPendingContent(operation)),0);
export interface Checkpoint { id: string; label: string; time: string; book: Workbook; backup?: string|Blob }
export type CheckpointEntry=Omit<Checkpoint,'book'>;
export interface Backup {
  format: 'fnt-backup'; version: 1; state: LocalState;
  originals: { id: string; name: string; data: string; omitted?:true }[];
  photos?:PhotoArchive[];
  missingPhotos?:string[];
  recovery?:{capturedAt:string;localSaveConfirmed:boolean;editor?:{sheet:string;row:string;column:string;text:string;literal:boolean};newOption?:{source:string;column:string;value:string}};
}
export interface BackupArchive{
  blob:Blob;workbook:{id:string;title:string};originals:number;photos:number;missingPhotos?:string[];
}
function omitBackupOriginals(backup:Backup):Backup{
  const originals=new Map(backup.originals.map(({id,name})=>[id,{id,name,data:'',omitted:true as const}]));
  for(const id of [backup.state.book.importReport?.originalId,...backup.state.book.references?.map(source=>source.origin?.original)??[]]){
    if(id&&!originals.has(id))originals.set(id,{id,name:'',data:'',omitted:true});
  }
  return{...backup,originals:[...originals.values()]};
}
export function workbookOnlyBackup(state:LocalState):Backup{
  const archive=omitBackupOriginals({format:'fnt-backup',version:1,state:clone(state),originals:[]});
  const missing=[...referencedPhotoIds(archive.state.book)];
  if(missing.length)archive.missingPhotos=missing;
  validateBackup(archive);
  return archive;
}
export function validateBackup(backup:Omit<Backup,'state'> & {state:Omit<LocalState,'book'> & {book:unknown}}):Workbook {
  if(!backup||backup.format!=='fnt-backup'||backup.version!==1||!backup.state||!Array.isArray(backup.state.pending)||!Array.isArray(backup.originals))throw Error('Invalid workbook backup.');
  if(backup.state.pending.some(p=>!p||typeof p.id!=='string'||!p.id||typeof p.label!=='string'||typeof p.time!=='string')||new Set(backup.state.pending.map(p=>p.id)).size!==backup.state.pending.length)throw Error('Invalid backup pending-operation journal.');
  validateBook(backup.state.book);
  if(backup.state.syncDraftLogRefusal!==undefined)validateDraftLogRefusal(backup.state.syncDraftLogRefusal);
  validateOriginals(backup.state.book,backup.originals);
  if(backup.photos!==undefined)validatePhotoArchives(backup.photos);
  if(backup.missingPhotos!==undefined&&(!Array.isArray(backup.missingPhotos)||backup.missingPhotos.some(id=>typeof id!=='string'||!/^[\w.-]{1,128}$/.test(id))||new Set(backup.missingPhotos).size!==backup.missingPhotos.length))throw Error('Invalid missing-photo manifest.');
  const validatePhoto=backupPhotoValidator(backup.state.book,backup.missingPhotos);
  for(const photo of backup.photos??[])validatePhoto(photo);
  return backup.state.book;
}
function backupPhotoValidator(book:{foodCapture?:{photos:readonly Pick<PhotoArchive,'id'|'digest'|'bytes'|'mime'>[]}},missing?:readonly string[]):(photo:Pick<PhotoArchive,'id'|'digest'|'bytes'|'mime'>)=>void{
  const metadata=new Map(book.foodCapture?.photos.map(photo=>[photo.id,photo])),missingPhotos=new Set(missing);
  return photo=>{
    const expected=metadata.get(photo.id);
    if(missingPhotos.has(photo.id)||expected&&(expected.digest!==photo.digest||expected.bytes!==photo.bytes||expected.mime!==photo.mime))throw Error('Photo backup conflicts with workbook metadata.');
  };
}
type Original=Backup['originals'][number];
interface Navigation {visits:Record<string,number>;pending:Pending[]}
interface JournalHead {
  state:Omit<LocalState,'book'>;book:string;schema?:Workbook['schema'];revision:number;baseVersion:number;count:number;
}
interface JournalEntry {version:number;book:string;revision:number;forward:History[]}
interface PackedPrimaryBook {format:'fnt-primary-book-v1';payload:string}
type StoredLocalState=Omit<LocalState,'book'>&{book:Workbook|PackedPrimaryBook};
type StoredCheckpoint=Omit<Checkpoint,'book'>&{book:Workbook|PackedPrimaryBook};
type StoredSyncBase=Omit<SyncBase,'book'>&{book:Workbook|PackedPrimaryBook};
interface ValidatedPrimary {
  stored:StoredLocalState;head:JournalHead|undefined;records:JournalEntry[];
  metadata:Omit<LocalState,'book'>;preferences:Workbook;
}
function primarySnapshot(stored:StoredLocalState):StoredLocalState{
  const {book,...metadata}=stored;
  return{...clone(metadata),book:{...book}};
}
function primaryPreferences(book:Workbook):Workbook{
  const sheets=(items:Workbook['sheets']):Workbook['sheets']=>items.map(sheet=>({
    id:sheet.id,name:sheet.name,color:sheet.color,rows:[],columns:[],cells:{},
    groups:clone(sheet.groups),validations:[],outlineView:clone(sheet.outlineView),
  }));
  return{
    schema:book.schema,id:book.id,title:book.title,revision:book.revision,
    sheets:sheets(book.sheets),tables:[],names:[],pickerSources:{},
    ...(book.dropdownData?{dropdownData:{sheets:sheets(book.dropdownData.sheets),tables:[]}}:{}),
    sheetTabCollapsed:clone(book.sheetTabCollapsed),tableManagerSort:book.tableManagerSort,tableActivity:clone(book.tableActivity),
  };
}
function*undefinedPrimaryPaths(value:unknown):Generator<string[]>{
  const formulas=new WeakSet<object>();
  const paths=function*(value:unknown,parent:string[]):Generator<string[]>{
    if(!value||typeof value!=='object')return;
    for(const key of Object.keys(value)){
      const child=Reflect.get(value,key);
      if(child===undefined)yield[...parent,key];
      else{
        // Formula references restore to the same template; one path repairs all its aliases.
        if(key==='formula'&&child&&typeof child==='object'){
          if(formulas.has(child))continue;
          formulas.add(child);
        }
        yield*paths(child,[...parent,key]);
      }
    }
  };
  yield*paths(value,[]);
}
function largePrimaryBook(book:Workbook):boolean{
  let remaining=32*1024*1024;
  const pending:unknown[]=[book],seen=new WeakSet<object>();
  while(pending.length){
    const value=pending.pop();
    if(typeof value==='string')remaining-=2*value.length;
    else if(value&&typeof value==='object'&&!seen.has(value)){
      seen.add(value);
      for(const key of Object.keys(value)){remaining-=2*key.length+16;pending.push(Reflect.get(value,key));}
    }else remaining-=8;
    if(remaining<=0)return true;
  }
  return false;
}
function readPrimaryState(state:StoredLocalState|undefined,decodeCompressed:(payload:string)=>unknown=decompressArchive):LocalState|undefined{
  if(!state)return;
  if(!('format'in state.book))return{...state,book:state.book};
  if(state.book.format!=='fnt-primary-book-v1'||typeof state.book.payload!=='string')throw Error('Unsupported saved workbook encoding. Nothing was replaced.');
  const decoded=decodeCompressed(state.book.payload);
  if(!decoded||typeof decoded!=='object'||!('book'in decoded)||!('undefinedPaths'in decoded)||!Array.isArray(decoded.undefinedPaths))throw Error('Saved packed workbook is damaged. Nothing was replaced.');
  const book=decoded.book;
  for(const path of decoded.undefinedPaths){
    if(!Array.isArray(path)||!path.length||path.some(key=>typeof key!=='string'))throw Error('Saved packed workbook properties are damaged. Nothing was replaced.');
    let parent=book;
    for(const key of path.slice(0,-1)){
      if(!parent||typeof parent!=='object'||!Object.hasOwn(parent,key))throw Error('Saved packed workbook properties are damaged. Nothing was replaced.');
      parent=Reflect.get(parent,key);
    }
    if(!parent||typeof parent!=='object')throw Error('Saved packed workbook properties are damaged. Nothing was replaced.');
    Object.defineProperty(parent,path.at(-1)!,{value:undefined,writable:true,enumerable:true,configurable:true});
  }
  validateBook(book);
  return{...state,book};
}
function packPrimaryBook(book:Workbook):PackedPrimaryBook{
  const encoder=new ArchiveEncoder();
  const parts=function*(){
    yield'{"book":';yield*encoder.bookParts(book);
    yield',"undefinedPaths":[';let first=true;
    for(const path of undefinedPrimaryPaths(book)){
      if(!first)yield',';first=false;
      yield narrowArchiveJSON(JSON.stringify(path));
    }
    yield']}';
  };
  return{format:'fnt-primary-book-v1',payload:encoder.compress(parts())};
}
function putPrimaryState(store:IDBObjectStore,state:LocalState):StoredLocalState{
  // Chromium limits individual IndexedDB records, independently of available disk space.
  // Keep small records compatible; pack large books without removing any saved fields.
  let book:Workbook|PackedPrimaryBook=state.book;
  if(largePrimaryBook(state.book))book=packPrimaryBook(state.book);
  const stored={...state,book} satisfies StoredLocalState;
  store.put(stored,'current');return stored;
}
const journalHeadKey='journal:head';
const syncCredentialKey='device:sync-credential';
const journalRange=()=>IDBKeyRange.bound('journal:entry:','journal:entry:\uffff');
const journalKey=(version:number)=>`journal:entry:${String(version).padStart(16,'0')}`;
const journalError=()=>Error('Saved change journal is damaged. Restore from recovery before continuing.');
function validateForward(forward:History[]):void{
  if(!Array.isArray(forward)||!forward.length)throw journalError();
  for(const entry of forward){
    if(!entry||typeof entry!=='object'||'book'in entry)throw Error('Full workbook changes require a complete save.');
    if('cells'in entry){
      if(!Array.isArray(entry.cells)||entry.cells.some(c=>!c||typeof c.sheet!=='string'||typeof c.key!=='string'||c.key.split(':').length!==2||[c.sheet,...c.key.split(':')].some(key=>!/^[a-zA-Z0-9_.-]{1,128}$/.test(key))||c.value!==undefined&&(!c.value||typeof c.value!=='object'||Array.isArray(c.value))))throw journalError();
    }else if('patch'in entry){
      if(!Array.isArray(entry.patch)||entry.patch.some(c=>!c||!Array.isArray(c.path)||!c.path.length||typeof c.exists!=='boolean'||c.path.some(key=>typeof key!=='string'&&!(typeof key==='number'&&Number.isSafeInteger(key)&&key>=0)||['__proto__','constructor','prototype'].includes(String(key)))||['id','schema'].includes(String(c.path[0]))))throw journalError();
    }else throw journalError();
  }
}
function validateHead(head:JournalHead):void{
  if(head?.schema!==undefined&&head.schema!==1&&head.schema!==2&&head.schema!==3)throw journalError();
  if(!head||typeof head.book!=='string'||!Number.isSafeInteger(head.revision)||!Number.isSafeInteger(head.baseVersion)||head.baseVersion<0||!Number.isSafeInteger(head.count)||head.count<0||!head.state||!Number.isSafeInteger(head.state.version)||head.state.version!==head.baseVersion+head.count||typeof head.state.updated!=='string'||!Array.isArray(head.state.pending)||head.state.pending.some(p=>!p||typeof p.id!=='string'||!p.id||typeof p.label!=='string'||typeof p.time!=='string')||new Set(head.state.pending.map(p=>p.id)).size!==head.state.pending.length)throw journalError();
}
function materializeState(stored:StoredLocalState|undefined,head:JournalHead|undefined,records:JournalEntry[],decodePrimary:(payload:string)=>unknown=decompressArchive):LocalState|undefined{
  const current=readPrimaryState(stored,decodePrimary);
  if(!head){if(records.length)throw journalError();return current;}
  validateHead(head);
  if(!current||current.version!==head.baseVersion||current.book.id!==head.book||records.length!==head.count)throw journalError();
  let book=current.book;
  for(let i=0;i<records.length;i++){
    const entry=records[i];
    if(!entry||entry.version!==head.baseVersion+i+1||entry.book!==head.book||!Number.isSafeInteger(entry.revision))throw journalError();
    validateForward(entry.forward);
    for(const change of entry.forward)book=applyUndo(book,change).book;
    book.revision=entry.revision;
  }
  if(book.id!==head.book||book.revision!==head.revision||book.schema!==(head.schema??1))throw journalError();
  return{...head.state,book};
}
// Keep all reads in the caller's transaction: no tab can replace the base while it is replayed.
function readState(store:IDBObjectStore,success:(state:LocalState|undefined,head:JournalHead|undefined)=>void,fail:(error:unknown)=>void,reuse?:{book:Workbook;validated?:ValidatedPrimary},remember?:(validated:ValidatedPrimary)=>void,decodePrimary:(payload:string)=>unknown=decompressArchive):void{
  const current=store.get('current'),headRequest=store.get(journalHeadKey),entries=store.getAll(journalRange());
  let remaining=3;
  const ready=()=>{
    if(--remaining)return;
    try{
      const head=headRequest.result as JournalHead|undefined,records=entries.result as JournalEntry[];
      const stored=current.result as StoredLocalState|undefined,validated=reuse?.validated;
      // Reuse only a previously validated, byte-identical primary and identical journal.
      const unchanged=stored&&validated&&reuse?.book.id===validated.preferences.id&&
        syncEqual(stored,validated.stored)&&syncEqual(head,validated.head)&&syncEqual(records,validated.records);
      const state=unchanged?{
        ...clone(validated.metadata),
        book:{...withDevicePreferences(reuse!.book,validated.preferences),revision:validated.preferences.revision},
      }:materializeState(stored,head,records,decodePrimary);
      if(!state){success(undefined,head);return;}
      const navigation=store.get(navigationKey(state.book.id));
      navigation.onsuccess=()=>{
        try{
          const result=withNavigation(state!,navigation.result);validateBook(result.book);
          if(result.syncDraftLogRefusal!==undefined)validateDraftLogRefusal(result.syncDraftLogRefusal);
          if(!unchanged&&remember&&stored&&'format'in stored.book){
            const {book,...metadata}=state!;
            remember({stored:primarySnapshot(stored),head:clone(head),records:clone(records),metadata:clone(metadata),preferences:primaryPreferences(book)});
          }
          success(result,head);
        }
        catch(e){fail(e);}
      };
    }catch(e){fail(e);}
  };
  current.onsuccess=ready;headRequest.onsuccess=ready;entries.onsuccess=ready;
}
function resetJournal(store:IDBObjectStore,state:LocalState):void{
  const {book,...metadata}=state;
  store.delete(journalRange());
  store.put({state:metadata,book:book.id,schema:book.schema,revision:book.revision,baseVersion:state.version,count:0} satisfies JournalHead,journalHeadKey);
}
function carryUndoVersion(store:IDBObjectStore,expected:number,next:number,book:string,fail:(error:unknown)=>void):void{
  const history=store.get('undo');
  history.onsuccess=()=>{
    try{
      const saved=history.result as {version:number;book:string;history:UndoHistory}|undefined;
      if(saved?.version===expected&&saved.book===book)store.put({...saved,version:next},'undo');
    }catch(error){fail(error);}
  };
}
function clearMaterializedNavigation(store:IDBObjectStore,book:string,fail:(error:unknown)=>void):void{
  const navigation=store.get(navigationKey(book));
  navigation.onsuccess=()=>{
    try{if(navigation.result)store.put({...navigation.result,pending:[]},navigationKey(book));}
    catch(error){fail(error);}
  };
}
const navigationKey=(book:string)=>`navigation:${book}`;
class LoadChanged extends Error{}
function withNavigation(state:LocalState,navigation?:Navigation):LocalState{
  if(!navigation)return state;
  const activity={...state.book.tableActivity};
  for(const [id,visits]of Object.entries(navigation.visits))activity[id]={...activity[id],visits:Math.max(activity[id]?.visits??0,visits)};
  return{...state,book:{...state.book,tableActivity:activity},pending:[...new Map([...state.pending,...navigation.pending].map(p=>[p.id,p])).values()]};
}
function validateOriginals(book:Pick<Workbook,'importReport'|'references'>,originals:Original[]):void{
  if(!Array.isArray(originals)||originals.some(o=>!o||typeof o.id!=='string'||!o.id||typeof o.name!=='string'||typeof o.data!=='string'||o.omitted!==undefined&&(o.omitted!==true||o.data!==''))||new Set(originals.map(o=>o.id)).size!==originals.length)throw Error('Invalid original-package archive.');
  if(book.importReport&&!originals.some(o=>o.id===book.importReport!.originalId))throw Error('Backup is missing its preserved original workbook. Restore a complete independent backup.');
  if(book.references?.some(source=>source.origin&&!originals.some(o=>o.id===source.origin!.original)))throw Error('Backup is missing a supporting source original workbook. Restore a complete independent backup.');
}
function recoveryOriginals(book:Workbook,available:Original[]):Original[]{
  const originals=new Map(omitBackupOriginals({format:'fnt-backup',version:1,state:{book,version:0,pending:[],updated:''},originals:[]}).originals.map(original=>[original.id,original]));
  for(const original of available){
    const previous=originals.get(original.id);
    if(previous&&!previous.omitted&&!original.omitted&&JSON.stringify(previous)!==JSON.stringify(original))throw Error('Current memory and independent recovery contain different original bytes for one identity. Both copies remain retained.');
    if(!previous||previous.omitted)originals.set(original.id,original);
  }
  const result=[...originals.values()];validateOriginals(book,result);return result;
}
export function validateFullBackupOriginalBytes(originals:Backup['originals']):void{
  const invalid=()=>Error('Original workbook attachment byte encoding is empty or invalid. A GitHub full backup requires nonempty base64 original bytes; nothing was uploaded or restored.');
  for(const {data,omitted}of originals){
    if(omitted===true&&data==='')continue;
    let symbols=0,padding=0;
    for(let index=0;index<data.length;index++){
      const code=data.charCodeAt(index);
      if(code>=65&&code<=90||code>=97&&code<=122||code>=48&&code<=57||code===43||code===47){
        if(padding)throw invalid();
        symbols++;
      }else if(code===61){
        if(++padding>2)throw invalid();
      }else if(!/\s/.test(data[index]))throw invalid();
    }
    if(!symbols||(padding?(symbols+padding)%4!==0:symbols%4===1))throw invalid();
  }
}
function mergeOriginals(remote:Original[],local:Original[]):Original[]{
  const byId=new Map(remote.map(original=>[original.id,original]));
  for(const original of local){
    const previous=byId.get(original.id);
    if(previous&&originalsConflict(previous,original))throw Error('An original attachment identity has different contents on these devices. Both copies retained; export independent backups before resolving.');
    if(!previous||previous.omitted||!original.omitted)byId.set(original.id,original);
  }
  return[...byId.values()];
}
function originalsConflict(a:Original,b:Original):boolean{
  return!a.omitted&&!b.omitted&&(a.name!==b.name||a.data!==b.data);
}
function putOriginal(store:IDBObjectStore,original:Original):void{
  if(!original.omitted){store.put(original);return;}
  const existing=store.get(original.id);
  existing.onsuccess=()=>{if(existing.result===undefined)store.put(original);};
}
export const request = <T>(r: IDBRequest<T>): Promise<T> => new Promise((resolve,reject) => {
  r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
});
const recoveryWrites=new WeakMap<IDBTransaction,Promise<void>>();
const primaryFailures=new WeakMap<IDBTransaction,unknown>();
const complete = (tx: IDBTransaction,waitForIndependentRecovery=true): Promise<void> => {
  const done=new Promise<void>((resolve,reject) => {
    let requestError:DOMException|null= null;
    tx.oncomplete = () => resolve();
    tx.onerror = event => {if(!event.defaultPrevented&&!requestError)requestError=(event.target as IDBRequest).error??tx.error;};
    tx.onabort = () => reject(primaryFailures.get(tx)??requestError??tx.error??Error('Storage transaction aborted. The record may exceed browser storage limits.'));
  }).then(async()=>{if(waitForIndependentRecovery)await recoveryWrites.get(tx);});
  // A synchronous request failure can reject its caller before it reaches await done.
  void done.catch(()=>{});
  return done;
};
export function validateBook(value: unknown): asserts value is Workbook {
  validateWorkbook(value,true);
}
/** Only for proven metadata-only edits to an already validated workbook with untouched cells. */
export function validateBookMetadata(book:Workbook):void{
  validateWorkbook(book,false);
}
/** Only for cell-only replay against an already validated, structurally unchanged workbook. */
export function validateCellChanges(book:Workbook,changes:readonly {sheet:string;key:string}[]):void{
  const selected=new Map<string,Set<string>>();
  for(const change of changes){let keys=selected.get(change.sheet);if(!keys)selected.set(change.sheet,keys=new Set());keys.add(change.key);}
  const sheets=[...book.sheets,...book.dropdownData?.sheets??[]],targets:Workbook['sheets']=[];
  for(const [id,keys]of selected){
    const sheet=sheets.find(s=>s.id===id);if(!sheet)throw Error('Invalid cell sheet.');
    const rows=new Set<string>(),columns=new Set<string>(),cells:typeof sheet.cells={};
    for(const address of keys){
      const parts=address.split(':');if(parts.length!==2)throw Error('Invalid cell address.');
      rows.add(parts[0]);columns.add(parts[1]);
      if(Object.prototype.hasOwnProperty.call(sheet.cells,address))cells[address]=sheet.cells[address];
    }
    const selectedRows=sheet.rows.filter(r=>rows.has(r.id)),selectedColumns=sheet.columns.filter(c=>columns.has(c.id));
    if(selectedRows.length!==rows.size||selectedColumns.length!==columns.size)throw Error('Invalid cell address.');
    targets.push({...sheet,rows:selectedRows,columns:selectedColumns,cells,groups:[],validations:[]});
  }
  if(targets.length)validateBook({schema:book.schema,id:book.id,title:book.title,revision:book.revision,sheets:targets,tables:[],names:[],pickerSources:{}});
}
function validateWorkbook(value:unknown,cells:boolean):asserts value is Workbook{
  if (!value || typeof value !== 'object') throw Error('Not a workbook.');
  const b = value as Partial<Workbook>;
  if(b.reheatLinks!==undefined){if(b.schema!==3)throw Error('Editable Reheat links require workbook schema 3 and an updated client.');validateReheatLinkConfig(b.reheatLinks);}
  if(b.ingredientRelationships!==undefined)validateIngredientRelationships(b.ingredientRelationships);
  if (b.schema !== 1 && b.schema !== 2 && b.schema !== 3 || typeof b.id !== 'string' || typeof b.title !== 'string' || !Number.isInteger(b.revision) || !Array.isArray(b.sheets) || !b.sheets.length || !Array.isArray(b.tables) || !Array.isArray(b.names) || !b.pickerSources) throw Error('Invalid or unsupported workbook format.');
  if(b.dropdownData!==undefined&&(!b.dropdownData||typeof b.dropdownData!=='object'||!Array.isArray(b.dropdownData.sheets)||!Array.isArray(b.dropdownData.tables)))throw Error('Invalid DD storage.');
  const sheets=[...b.sheets,...b.dropdownData?.sheets??[]],tables=[...b.tables,...b.dropdownData?.tables??[]];
  if(b.dropdownData?.tables.some(table=>!b.dropdownData!.sheets.some(sheet=>sheet.id===table.sheet))||b.tables.some(table=>!b.sheets!.some(sheet=>sheet.id===table.sheet)))throw Error('A table is stored outside its owning sheet collection.');
  if(b.hypotheticalStyle!==undefined)validateHypotheticalStyle(b.hypotheticalStyle);
  if(b.foodCapture!==undefined)validateFoodCapture(b.foodCapture);
  if(b.foodCapture?.converter!==undefined)validateConverterState(b.foodCapture.converter);
  if(b.foodCapture?.ingredientNutrition?.converter!==undefined)validateConverterState(b.foodCapture.ingredientNutrition.converter);
  if(b.foodCapture?.mealNutrition?.converter!==undefined)validateConverterState(b.foodCapture.mealNutrition.converter);
  if(b.foodCapture?.nutritionReceipts!==undefined){
    if(!Array.isArray(b.foodCapture.nutritionReceipts))throw Error('Invalid nutrition receipt history.');
    const ids=new Set<string>();
    for(const receipt of b.foodCapture.nutritionReceipts){validateConverterReceipt(receipt);if(ids.has(receipt.id))throw Error('Duplicate nutrition apply receipt.');ids.add(receipt.id);}
  }
  if(b.foodCapture?.nutritionImports!==undefined){
    if(!Array.isArray(b.foodCapture.nutritionImports))throw Error('Invalid standalone Add receipt history.');
    const ids=new Set<string>(),operations=new Set<string>();
    for(const receipt of b.foodCapture.nutritionImports){
      validateStandaloneReceipt(receipt);
      if(ids.has(receipt.id)||operations.has(receipt.operation))throw Error('Duplicate standalone Add receipt.');
      ids.add(receipt.id);operations.add(receipt.operation);
    }
  }
  for(const field of ['toolbarOrder','toolbarDividers'] as const){
    const ids=b[field];
    if(ids!==undefined&&(!Array.isArray(ids)||ids.length>256||ids.some(id=>typeof id!=='string'||!/^(action|control):[a-zA-Z0-9_-]{1,100}$/.test(id))||new Set(ids).size!==ids.length))throw Error(`Invalid toolbar ${field==='toolbarOrder'?'order':'dividers'}.`);
  }
  if(b.catalogMigrations!==undefined&&(!Array.isArray(b.catalogMigrations)||b.catalogMigrations.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9_.-]{1,128}$/.test(id))||new Set(b.catalogMigrations).size!==b.catalogMigrations.length))throw Error('Invalid catalog migration history.');
  const ids = new Set<string>();
  const checked=new WeakSet<object>();
  const ast=(v:unknown,depth=0):void=>{
    if(!v||typeof v!=='object'||Array.isArray(v)||depth>150)throw Error('Invalid or excessively deep formula AST.');
    if(checked.has(v))return;
    checked.add(v);
    const n=v as Record<string,unknown>,strings=(...keys:string[])=>keys.every(k=>typeof n[k]==='string');
    switch(n.kind){
      case 'literal':if((n.value!==null&&!['string','number','boolean'].includes(typeof n.value))||(typeof n.value==='number'&&!Number.isFinite(n.value)))throw Error('Invalid literal.');break;
      case 'error':if(!n.value||typeof n.value!=='object'||typeof(n.value as {error?:unknown}).error!=='string')throw Error('Invalid formula error.');break;
      case 'ref':if(!strings('sheet','row','column')||typeof n.absRow!=='boolean'||typeof n.absCol!=='boolean')throw Error('Invalid reference.');break;
      case 'structured':if(!strings('table','mode')||!Array.isArray(n.columns)||n.columns.some(c=>typeof c!=='string')||!['data','row','all','headers','totals'].includes(String(n.mode)))throw Error('Invalid table reference.');break;
      case 'name':if(!strings('id'))throw Error('Invalid named reference.');break;
      case 'variable':if(!strings('name'))throw Error('Invalid variable.');break;
      case 'binary':if(!['+','-','*','/','^','&','=','<>','<','>','<=','>='].includes(String(n.op)))throw Error('Invalid operator.');ast(n.left,depth+1);ast(n.right,depth+1);break;
      case 'unary':if(!['+','-','%'].includes(String(n.op)))throw Error('Invalid unary operator.');ast(n.child,depth+1);break;
      case 'range':ast(n.start,depth+1);ast(n.end,depth+1);break;
      case 'spill':ast(n.child,depth+1);break;
      case 'call':if(!strings('name')||!Array.isArray(n.args))throw Error('Invalid function.');n.args.forEach(a=>ast(a,depth+1));break;
      default:throw Error('Unknown formula AST node.');
    }
  };
  const safeId=(v:unknown)=>typeof v==='string'&&/^[a-zA-Z0-9_.-]{1,128}$/.test(v);
  const validateCell=(c:Cell)=>{
    if(c.formula)ast(c.formula);
    if(c.calculation)ast(c.calculation);
    if(c.dateLiteral!==undefined&&typeof c.dateLiteral!=='boolean')throw Error('Invalid literal date text.');
    if(c.dayDateTable!==undefined&&!safeId(c.dayDateTable))throw Error('Invalid inherited day-date table.');
    if(c.foodDraft!==undefined&&typeof c.foodDraft!=='boolean')throw Error('Invalid food draft metadata.');
    if(c.sharedText!==undefined&&(c.sharedText!==true||c.formula||c.binding||c.recipeSelection||c.value!=null&&typeof c.value!=='string'))throw Error('Invalid shared text source.');
    if(c.binding?.writeThrough!==undefined&&(c.binding.writeThrough!==true||!safeId(c.binding.table)||!safeId(c.binding.row)||!safeId(c.binding.column)||c.formula||c.recipeSelection||c.value!=null))throw Error('Invalid editable text link.');
    if((c.sharedText||c.binding?.writeThrough)&&b.schema!==3)throw Error('Editable text links require workbook schema 3 and an updated client.');
    if(c.recipeSelection!==undefined){
      if((b.schema??0)<2)throw Error('Saved recipe selections require workbook schema 2 or later and an updated client.');
      validateRecipeSelection(c.recipeSelection);
      if(c.binding||c.formula||c.value!=null)throw Error('A saved recipe entry cannot have a second input authority.');
    }
    if(c.fractionInput!==undefined&&typeof c.fractionInput!=='string'||c.fractionLiteral!==undefined&&typeof c.fractionLiteral!=='boolean')throw Error('Invalid fraction input metadata.');
    if(c.format)for(const color of[c.format.color,c.format.background])if(color&&!/^#[0-9a-f]{6}$/i.test(color))throw Error('Invalid cell color.');
    if(c.format?.excelNumberFormat!==undefined&&typeof c.format.excelNumberFormat!=='string')throw Error('Invalid Excel number format.');
    if(c.format?.decimals!==undefined&&(!Number.isInteger(c.format.decimals)||c.format.decimals<0||c.format.decimals>100))throw Error('Decimals must be a whole number from 0 to 100.');
    if(c.format?.dateWhen!==undefined&&(!c.format.dateWhen||typeof c.format.dateWhen!=='object'||!safeId(c.format.dateWhen.table)||!safeId(c.format.dateWhen.column)))throw Error('Invalid conditional date format.');
    if(c.value!==undefined&&c.value!==null&&!['string','number','boolean'].includes(typeof c.value)&&!(typeof c.value==='object'&&typeof c.value.error==='string'))throw Error('Invalid cell value.');
    if(typeof c.value==='number'&&!Number.isFinite(c.value))throw Error('Invalid numeric cell value.');
  };
  if(b.sheetTabGroups!==undefined&&(!b.sheetTabGroups||typeof b.sheetTabGroups!=='object'||Array.isArray(b.sheetTabGroups)||Object.entries(b.sheetTabGroups).some(([id,group])=>!safeId(id)||typeof group!=='string'||!group.trim()||group.length>120)))throw Error('Invalid visual sheet groups.');
  if(b.sheetTabCollapsed!==undefined&&(!Array.isArray(b.sheetTabCollapsed)||b.sheetTabCollapsed.some(group=>typeof group!=='string'||!group.trim()||group.length>120)||new Set(b.sheetTabCollapsed).size!==b.sheetTabCollapsed.length))throw Error('Invalid collapsed sheet groups.');
  if(b.tableManagerSort!==undefined&&!['activity','frequent','az','za'].includes(b.tableManagerSort))throw Error('Invalid table manager sort.');
  if(b.tableActivity!==undefined&&(!b.tableActivity||typeof b.tableActivity!=='object'||Array.isArray(b.tableActivity)||Object.entries(b.tableActivity).some(([id,activity])=>!safeId(id)||!activity||typeof activity!=='object'||Array.isArray(activity)||activity.editedAt!==undefined&&(!Number.isSafeInteger(activity.editedAt)||activity.editedAt<0)||activity.visits!==undefined&&(!Number.isSafeInteger(activity.visits)||activity.visits<0))))throw Error('Invalid table activity.');
  const id = (v: unknown) => { if (!safeId(v) || ids.has(v as string)) throw Error('Missing, invalid or duplicate identity in workbook.'); ids.add(v as string); };
  for (const s of sheets) {
    id(s.id);
    if (typeof s.name !== 'string' || !Array.isArray(s.rows) || !s.rows.length || s.rows.length>100000 || !Array.isArray(s.columns) || !s.columns.length || s.columns.length>512 || !s.cells || !Array.isArray(s.groups) || !Array.isArray(s.validations)) throw Error('Invalid or oversized sheet.');
    if(s.outlineView!==undefined&&(!s.outlineView||typeof s.outlineView!=='object'||Array.isArray(s.outlineView)||Object.entries(s.outlineView).some(([k,v])=>!['tree','plainGroupHints'].includes(k)||typeof v!=='boolean')))throw Error('Invalid sheet outline preferences.');
    if(s.gridSpace!==undefined)validateSheetSpace(s.gridSpace);
    if(s.pagination!==undefined)validatePagination(s.pagination);
    if(s.dayLogging!==undefined){
      validateDayLogging(s.dayLogging);
      for(const food of s.dayLogging.foods??[])for(const cell of Object.values(food.cells))validateCell(cell);
    }
    if(s.mealLog!==undefined)validateMealLog(s.mealLog);
    if(s.cooking!==undefined)validateCookingConfig(s.cooking);
    s.rows.forEach(r => id(r.id)); s.columns.forEach(c => id(c.id));
    if([...s.rows,...s.columns].some(item=>item.hypothetical!==undefined&&typeof item.hypothetical!=='boolean'))throw Error('Invalid hypothetical tag.');
    for(const item of [...s.rows,...s.columns])if(item.hypotheticalTables!==undefined&&(!item.hypotheticalTables||typeof item.hypotheticalTables!=='object'||Array.isArray(item.hypotheticalTables)||Object.entries(item.hypotheticalTables).some(([table,value])=>!safeId(table)||typeof value!=='boolean')))throw Error('Invalid table hypo tag.');
    for(const item of [...s.groups,...s.validations])if(!safeId(item.id))throw Error('Invalid layout/source identity.');
    for(const validation of s.validations)if(validation.extendRows!==undefined&&typeof validation.extendRows!=='boolean')throw Error('Invalid dropdown row-growth rule.');
    for(const r of s.rows)if(r.height!==undefined&&(!Number.isFinite(r.height)||r.height<=0||r.height>409.5))throw Error('Invalid row height.');
    for(const g of s.groups)if(!['row','column'].includes(g.axis)||!Array.isArray(g.members)||g.members.some(m=>!safeId(m))||g.table!==undefined&&!safeId(g.table)||g.kind!==undefined&&!['summary','range'].includes(g.kind)||g.kind==='summary'&&g.members.length<2)throw Error('Invalid outline group.');
    if(!/^#[0-9a-f]{6}$/i.test(s.color))throw Error('Invalid tab color.');
    for(const c of s.columns)if(typeof c.label!=='string'||(c.width!==undefined&&(!Number.isFinite(c.width)||c.width<40||c.width>1000)))throw Error('Invalid column layout.');
    for(const c of s.columns)if(c.wrap!==undefined&&typeof c.wrap!=='boolean')throw Error('Invalid column wrap default.');
    for(const c of s.columns)if(c.pinned!==undefined&&typeof c.pinned!=='boolean')throw Error('Invalid pinned column flag.');
    const rows = new Set(s.rows.map(r => r.id)), columns = new Set(s.columns.map(c => c.id));
    for(const g of s.groups)if(g.kind==='summary'&&(new Set(g.members).size!==g.members.length||g.members.some(id=>!(g.axis==='row'?rows:columns).has(id))))throw Error('A summary group has missing or duplicate members.');
    if(cells)for (const [k,c] of Object.entries(s.cells)) {
      const [r,col] = k.split(':'); if (!rows.has(r) || !columns.has(col) || !c || typeof c !== 'object') throw Error('Invalid cell address.');
      validateCell(c);
    }
  }
  for (const t of tables) {
    id(t.id);if(typeof t.name!=='string'||!Array.isArray(t.columns)||!Array.isArray(t.rows))throw Error('Invalid table.');
    if([t.autoAddSummary,t.autoAddPlain].some(value=>value!==undefined&&typeof value!=='boolean'))throw Error('Invalid table auto-add preference.');
    const s=sheets.find(s=>s.id===t.sheet);if(!s||!s.rows.some(r=>r.id===t.header))throw Error('Missing table header.');
    const rows=new Set(s.rows.map(r=>r.id)),cols=new Set(s.columns.map(c=>c.id));
    if(t.rows.some(r=>!rows.has(r)))throw Error('Missing table record.');
    t.columns.forEach(c=>{id(c.id);if(!cols.has(c.column)||typeof c.name!=='string')throw Error('Missing table column.');if(c.wrap!==undefined&&typeof c.wrap!=='boolean')throw Error('Invalid table column wrap default.');});
  }
  for (const n of b.names) {id(n.id);ast(n.formula);}
  if(b.references!==undefined){
    if(!Array.isArray(b.references)||b.references.length>1000)throw Error('Invalid supporting sources.');
    for(const source of b.references){
      id(source.id);
      if(typeof source.name!=='string'||!['list','units','conversions','derived'].includes(source.kind)||!Array.isArray(source.archivedRows)||source.archivedRows.some(row=>!safeId(row)))throw Error('Invalid supporting source metadata.');
      for(const label of[source.label,source.group])if(label!==undefined&&(typeof label!=='string'||!label.trim()))throw Error('Invalid dropdown display name or group.');
      if(source.workbookOnly!==undefined&&typeof source.workbookOnly!=='boolean')throw Error('Invalid dropdown navigation preference.');
      if(source.catalog&&(!safeId(source.catalog.id)||!safeId(source.catalog.table)||source.catalog.rows!==undefined&&(!Array.isArray(source.catalog.rows)||source.catalog.rows.some(r=>!safeId(r))||new Set(source.catalog.rows).size!==source.catalog.rows.length)))throw Error('Invalid bundled catalog provenance.');
      for(const identity of[source.table,source.column,source.nameId,source.origin?.original,source.derived?.table,source.derived?.column,...Object.values(source.conversion??{}),...Object.values(source.anchor??{})])if(identity!==undefined&&!safeId(identity))throw Error('Invalid supporting source binding.');
      if(source.derived?.filter&&!safeId(source.derived.filter.column))throw Error('Invalid derived filter binding.');
      if(source.deferredNames)for(const n of source.deferredNames){id(n.id);ast(n.formula);}
    }
  }
}
const databaseIdentityKey='storage:identity';
const recoverySequenceKey='storage:recovery-sequence';
export class MissingLocalDatabaseError extends Error {}
export class Store {
  private validatedPrimary?:ValidatedPrimary;
  private closed=false;
  private unavailable=false;
  private reopening?:Promise<IDBDatabase>;
  private connectionFailure?:Error;
  private readonly recovery:RecoveryStore;
  private recoveryFailure?:Error;
  private recoveryFailureIdentity?:string;
  private recoveryFailureSequence?:number;
  private recoveryBatchFailure?:{identity:string;sequence:number;error:Error};
  private readonly recoveryCoverage=new Map<string,number>();
  private recoveryCheck=0;
  private readonly pendingRecoveryWrites=new Set<Promise<void>>();
  private memoryFailure?:Error;
  private memoryContext:{id:string;sequence?:number}={id:uid()};
  private memorySaving:Promise<unknown>=Promise.resolve();
  onConnectionChange?:(interrupted:boolean)=>void;
  onRecoveryChange?:()=>void;
  get connectionError():Error|undefined{return this.connectionFailure;}
  get recoveryError():Error|undefined{
    return this.memoryFailure??(this.recoveryFailureIdentity===this.identity?this.recoveryFailure:undefined)??
      (this.recoveryBatchFailure&&this.recoveryBatchFailure.identity===this.identity?this.recoveryBatchFailure.error:undefined);
  }
  get recoveryPending():boolean{return this.pendingRecoveryWrites.size>0;}
  constructor(private db: IDBDatabase,private identity?:string) {this.recovery=new RecoveryStore(`${db.name}-independent-recovery-v1`);this.watch(db);}
  private notifyRecoveryChange():void{if(!this.closed)this.onRecoveryChange?.();}
  private recoveryChanged(cause?:unknown,sequence?:number):void{
    if(cause!==undefined&&sequence!==undefined&&this.identity!==undefined&&
      sequence<=(this.recoveryCoverage.get(this.identity)??-1)){this.notifyRecoveryChange();return;}
    this.recoveryFailure=cause===undefined?undefined:cause instanceof Error?cause:Error(String(cause));
    this.recoveryFailureIdentity=this.identity;this.recoveryFailureSequence=sequence;this.notifyRecoveryChange();
  }
  private recoveryCovered(identity:string,sequence:number):void{
    const covered=Math.max(this.recoveryCoverage.get(identity)??-1,sequence);
    this.recoveryCoverage.set(identity,covered);
    if(this.recoveryBatchFailure?.identity===identity&&this.recoveryBatchFailure.sequence<=covered)this.recoveryBatchFailure=undefined;
    if(this.recoveryFailureIdentity===identity&&this.recoveryFailureSequence!==undefined&&this.recoveryFailureSequence<=covered){
      this.recoveryFailure=undefined;this.recoveryFailureIdentity=undefined;this.recoveryFailureSequence=undefined;
    }
  }
  private recoveryBatchChanged(identity:string,sequence:number,coverage?:number,cause?:unknown):void{
    if(identity!==this.identity)return;
    if(coverage!==undefined)this.recoveryCovered(identity,coverage);
    else if(sequence>(this.recoveryCoverage.get(identity)??-1)&&
      (this.recoveryBatchFailure?.identity!==identity||sequence>=this.recoveryBatchFailure.sequence)){
      this.recoveryBatchFailure={identity,sequence,error:cause instanceof Error?cause:Error(String(cause))};
    }
    this.notifyRecoveryChange();
  }
  private recordRecovery(tx:IDBTransaction,stageBooks=false):void{
    if(!this.identity||this.db.version<3)return;
    const identity=this.identity,database=this.db.name,changes:RecoveryMutation[]=[],objectStore=tx.objectStore.bind(tx),stores=new Map<string,IDBObjectStore>();
    let sequence=0,failure:unknown;
    const savedIdentity=objectStore('state').get(databaseIdentityKey),counter=objectStore('state').get(recoverySequenceKey);
    savedIdentity.onsuccess=()=>{
      if(savedIdentity.result!==identity){
        const error=Error('The local database was replaced while this page was open. Current memory was not written into the replacement. Preserve an independent backup before choosing which copy to use.');
        primaryFailures.set(tx,error);this.unavailable=true;this.connectionChanged(error);tx.abort();
      }
    };
    counter.onsuccess=()=>{
      try{
        const previous=counter.result??0;
        if(!Number.isSafeInteger(previous)||previous<0||previous===Number.MAX_SAFE_INTEGER)throw Error('The local recovery sequence is damaged. Nothing was saved or replaced.');
        sequence=previous+1;objectStore('state').put(sequence,recoverySequenceKey);
      }catch(error){primaryFailures.set(tx,error);tx.abort();}
    };
    Object.defineProperty(tx,'objectStore',{value:(name:string)=>{
      const cached=stores.get(name);if(cached)return cached;
      const target=objectStore(name);
      if(!recoveryStoreNames.includes(name as RecoveryStoreName))throw Error('Unsupported primary storage store. Recovery tracking must be updated before writing.');
      const store=name as RecoveryStoreName;
      const proxy=new Proxy(target,{get(target,property){
        if(property==='put'||property==='add')return(value:unknown,key?:IDBValidKey)=>{
          const request=key===undefined?target[property](value):target[property](value,key);
          try{
            let snapshot:unknown;
            if(stageBooks&&value&&typeof value==='object'&&'book'in value&&value.book&&typeof value.book==='object'){
              const {book,...metadata}=value;
              if('format'in book&&book.format==='fnt-primary-book-v1'){
                snapshot={...clone(metadata),book:{...book}};
              }
            }
            const change:RecoveryMutation={kind:'put',store,key:typeof key==='string'?key:'',value:snapshot??structuredClone(value)};
            changes.push(change);
            request.addEventListener('success',()=>{
              if(typeof request.result==='string')change.key=request.result;
              else failure=Error('Independent recovery requires string record identities.');
            },{once:true});
          }catch(error){failure=error;}
          return request;
        };
        if(property==='delete')return(key:IDBValidKey|IDBKeyRange)=>{
          const request=target.delete(key);
          if(typeof key==='string')changes.push({kind:'delete',store,key});
          else if(key instanceof IDBKeyRange&&[key.lower,key.upper].every(bound=>bound===undefined||typeof bound==='string')){
            changes.push({kind:'range',store,lower:key.lower,upper:key.upper,lowerOpen:key.lowerOpen,upperOpen:key.upperOpen});
          }else failure=Error('Independent recovery requires string record identities.');
          return request;
        };
        if(property==='clear')return()=>{const request=target.clear();changes.push({kind:'clear',store});return request;};
        const value=Reflect.get(target,property,target);return typeof value==='function'?value.bind(target):value;
      }});
      stores.set(name,proxy);return proxy;
    }});
    const protection=new Promise<void>(resolve=>{
      const finish=()=>{
        this.pendingRecoveryWrites.delete(protection);
        resolve();this.notifyRecoveryChange();
      };
      tx.addEventListener('abort',finish,{once:true});
      tx.addEventListener('complete',()=>{
        void(async()=>{
          try{
            if(failure)throw failure;
            const saved=await this.recovery.batch(identity,database,sequence,changes);
            if(!saved.complete||saved.sequence<sequence)throw Error('Independent recovery is waiting for an earlier local commit. The primary save completed, but this copy is not yet confirmed protected.');
            this.recoveryBatchChanged(identity,sequence,saved.sequence);
          }catch(error){this.recoveryBatchChanged(identity,sequence,undefined,error);}
          finally{finish();}
        })();
      },{once:true});
    });
    this.pendingRecoveryWrites.add(protection);
    recoveryWrites.set(tx,protection);
    this.notifyRecoveryChange();
  }
  async retryIndependentRecovery():Promise<void>{
    if(!this.identity)throw Error('The local database has no verified recovery identity.');
    const identity=this.identity,check=++this.recoveryCheck;
    let failureSequence:number|undefined;
    const report=(cause?:unknown,coverage?:number)=>{
      if(this.identity!==identity||check!==this.recoveryCheck)return;
      if(coverage!==undefined)this.recoveryCovered(identity,coverage);
      this.recoveryChanged(cause,failureSequence);
    };
    try{
      if(this.db.version<3)throw Error('Independent recovery requires the safe local storage update. Save and close other Fnt tabs, then reopen this page to enable it. Primary local saving is still available.');
      const state=await this.transaction('state'),checked=complete(state),counter=state.objectStore('state').get(recoverySequenceKey);
      await checked;
      const existing=await this.recovery.source(identity);
      let expected=counter.result??0;
      if(existing?.complete&&existing.sequence>expected){
        const latest=await this.transaction('state'),settled=complete(latest),current=latest.objectStore('state').get(recoverySequenceKey);
        await settled;expected=current.result??0;
        if(existing.sequence>expected)throw Error('The local database is older than its independent recovery copy. The newer copy was not overwritten.');
      }
      if(existing?.complete&&existing.sequence===expected){report(undefined,expected);return;}
      const tx=await this.transaction([...recoveryStoreNames]),done=complete(tx);
      const reads=recoveryStoreNames.map(store=>({store,keys:tx.objectStore(store).getAllKeys(),values:tx.objectStore(store).getAll()}));
      await done;
      const records:RecoveryRecord[]=reads.flatMap(({store,keys,values})=>keys.result.map((key,index)=>{
        if(typeof key!=='string')throw Error('Independent recovery requires string record identities.');
        return{store,key,value:values.result[index]};
      }));
      if(this.identity!==identity||records.find(record=>record.store==='state'&&record.key===databaseIdentityKey)?.value!==identity)throw Error('The local database identity changed during recovery capture.');
      const sequence=records.find(record=>record.store==='state'&&record.key===recoverySequenceKey)?.value??0;
      if(typeof sequence!=='number'||!Number.isSafeInteger(sequence)||sequence<0)throw Error('The local recovery sequence is damaged.');
      failureSequence=sequence;
      await this.recovery.checkpoint(identity,this.db.name,sequence,records);
      report(undefined,sequence);
    }catch(error){report(error);throw error;}
  }
  preserveMemory(value:MemoryRecovery):Promise<MemoryRecoveryReceipt>{
    return this.preserveMemorySnapshot(structuredClone(value));
  }
  private preserveMemorySnapshot(snapshot:MemoryRecovery):Promise<MemoryRecoveryReceipt>{
    const identity=this.identity,context=this.memoryContext;
    const save=async():Promise<MemoryRecoveryReceipt>=>{
      if(!identity)throw Error('The retained workbook has no verified recovery source identity.');
      if(!Number.isSafeInteger(snapshot.state.version)||snapshot.state.version<0)throw Error('The retained workbook version is invalid.');
      validateBackup({format:'fnt-backup',version:1,state:snapshot.state,originals:recoveryOriginals(snapshot.state.book,snapshot.originals??[])});
      if(!snapshot.history||!Array.isArray(snapshot.history.undo)||!Array.isArray(snapshot.history.redo))throw Error('Memory recovery history is invalid.');
      validateCommittedTextHistory(snapshot.history);
      if(snapshot.originals)snapshot.originals=recoveryOriginals(snapshot.state.book,snapshot.originals);
      snapshot.photos=await this.verifiedPhotos(snapshot.photos);
      const validatePhoto=backupPhotoValidator(snapshot.state.book);
      for(const photo of snapshot.photos)validatePhoto(photo);
      const next=(context.sequence??-1)+1;
      await this.recovery.preserveBranch({id:context.id,source:identity,sequence:next,updated:new Date().toISOString(),value:snapshot},context.sequence);
      context.sequence=next;this.memoryFailure=undefined;this.notifyRecoveryChange();
      return{storage:'independent',id:context.id,sequence:next,book:snapshot.state.book.id,version:snapshot.state.version,revision:snapshot.state.book.revision};
    };
    const result=this.memorySaving.then(save,save).catch(error=>{
      this.memoryFailure=error instanceof Error?error:Error(String(error));this.notifyRecoveryChange();throw error;
    });
    this.memorySaving=result;
    return result;
  }
  async independentRecoveryCopies():Promise<LocalRecoveryCopy[]>{
    // Join this call's admitted writes, not an endless drain while editing continues.
    await Promise.all([...this.pendingRecoveryWrites]);
    const [sources,branches]=await Promise.all([this.recovery.sources(),this.recovery.branchHeads()]);
    const matching=sources.filter(source=>source.database===this.db.name),byId=new Map(matching.map(source=>[source.id,source]));
    return[
      ...matching.filter(source=>source.complete&&source.hasWorkbook).map(source=>({
        id:source.id,source:source.id,sequence:source.sequence,sourceSequence:source.sequence,updated:source.updated,kind:'saved' as const,complete:true,
      })),
      ...branches.filter(branch=>!byId.has(branch.source)||byId.get(branch.source)!.database===this.db.name).map(branch=>({
        id:branch.id,source:branch.source,sequence:branch.sequence,sourceSequence:byId.get(branch.source)?.sequence??0,updated:branch.updated,kind:'memory' as const,
        complete:!!byId.get(branch.source)?.complete&&!!byId.get(branch.source)?.hasWorkbook,
      })),
    ].sort((a,b)=>b.updated.localeCompare(a.updated));
  }
  private async prepareIndependentRecovery(copy:LocalRecoveryCopy,admission=true):Promise<{checkpoint?:RecoveryCheckpoint;state:LocalState;history?:UndoHistory;originals:Original[];photos:PhotoBlob[];recovery?:Backup['recovery']}>{
    if(!copy||!['saved','memory'].includes(copy.kind)||typeof copy.id!=='string'||typeof copy.source!=='string'||!Number.isSafeInteger(copy.sequence)||copy.sequence<0)throw Error('Invalid independent recovery selection.');
    let memory:MemoryRecovery|undefined;
    if(copy.kind==='memory'){
      const branch=await this.recovery.branch(copy.id);
      if(branch.source!==copy.source||branch.sequence!==copy.sequence)throw Error('This memory copy changed. Reopen independent recovery before choosing it.');
      memory=branch.value as MemoryRecovery;
      if(!memory?.state||!memory.history||!Array.isArray(memory.history.undo)||!Array.isArray(memory.history.redo)||!Array.isArray(memory.photos))throw Error('The independent memory copy is damaged.');
      validateBook(memory.state.book);validateCommittedTextHistory(memory.history);
    }
    if(!copy.complete){
      if(!memory)throw Error('This recovery copy has no complete checkpoint.');
      return{state:memory.state,history:memory.history,originals:recoveryOriginals(memory.state.book,memory.originals??[]),photos:await this.verifiedPhotos(memory.photos),recovery:memory.recovery};
    }
    const checkpoint=await this.recovery.snapshot(copy.source);
    if(checkpoint.source.database!==this.db.name||checkpoint.source.sequence!==copy.sourceSequence)throw Error('This saved recovery copy changed. Reopen independent recovery before choosing it.');
    const records=checkpoint.records,stateRecords=new Map(records.filter(record=>record.store==='state').map(record=>[record.key,record.value]));
    if(stateRecords.get(databaseIdentityKey)!==copy.source)throw Error('The independent recovery source identity does not match its saved records.');
    let state=materializeState(stateRecords.get('current') as LocalState|undefined,stateRecords.get(journalHeadKey) as JournalHead|undefined,
      records.filter(record=>record.store==='state'&&journalRange().includes(record.key)).sort((a,b)=>a.key.localeCompare(b.key)).map(record=>record.value as JournalEntry));
    if(!state)throw Error('This independent recovery copy contains no saved workbook.');
    const navigation=stateRecords.get(navigationKey(state.book.id)) as Navigation|undefined;
    state=withNavigation(state,navigation);
    const savedUndo=stateRecords.get('undo') as {book:string;version:number;history:UndoHistory}|undefined;
    if(savedUndo&&(savedUndo.book!==state.book.id||savedUndo.version!==state.version||!savedUndo.history||!Array.isArray(savedUndo.history.undo)||!Array.isArray(savedUndo.history.redo)))throw Error('Independent recovery Undo history does not match its workbook.');
    if(savedUndo)validateCommittedTextHistory(savedUndo.history);
    let originals=records.filter(record=>record.store==='originals').map(record=>record.value as Original);
    const photoMap=new Map<string,PhotoBlob>();
    for(const photo of await this.verifiedPhotos(records.filter(record=>record.store==='photos').map(record=>record.value as PhotoBlob)))photoMap.set(photo.id,photo);
    if(memory){
      const sameBase=memory.state.book.id===state.book.id&&memory.state.version===state.version;
      if(admission&&!sameBase)throw Error('This memory copy is based on a different saved version. Both copies are retained; download the memory copy separately rather than silently combining them.');
      state=sameBase?withNavigation(memory.state,navigation):memory.state;
      originals=recoveryOriginals(state.book,[...originals,...(memory.originals??[])]);
      for(const photo of await this.verifiedPhotos(memory.photos)){
        const previous=photoMap.get(photo.id);
        if(previous&&previous.digest!==photo.digest)throw Error('The memory copy and saved checkpoint contain different photo bytes for one identity. Both copies are retained.');
        photoMap.set(photo.id,photo);
      }
    }
    validateBackup({format:'fnt-backup',version:1,state,originals});
    return{checkpoint,state,history:memory?.history??savedUndo?.history,originals,photos:[...photoMap.values()],recovery:memory?.recovery};
  }
  async independentRecoveryBackup(copy:LocalRecoveryCopy):Promise<Backup>{
    const prepared=await this.prepareIndependentRecovery(copy,false),photos=await encodePhotoArchives(prepared.photos),available=new Set(prepared.photos.map(photo=>photo.id));
    const backup:Backup={format:'fnt-backup',version:1,state:prepared.state,originals:prepared.originals,photos,recovery:prepared.recovery};
    const missing=[...referencedPhotoIds(backup.state.book)].filter(id=>!available.has(id));if(missing.length)backup.missingPhotos=missing;
    validateBackup(backup);return backup;
  }
  async restoreMissingDatabase(value:MemoryRecovery,canRestore:()=>boolean):Promise<PrimaryRecoveryResult>{
    const missing=this.connectionFailure,sourceIdentity=this.identity,context=this.memoryContext,name=this.db.name,version=this.db.version,snapshot=structuredClone(value);
    if(!(missing instanceof MissingLocalDatabaseError)||!sourceIdentity||this.closed||version<3)throw Error('Primary recovery requires the exact missing database. No existing copy was replaced.');
    const captured=await this.preserveMemorySnapshot(snapshot),source=await this.recovery.source(sourceIdentity);
    let checkpoint:RecoveryCheckpoint|undefined,navigation:Navigation|undefined;
    if(source?.complete){
      if(source.database!==name)throw Error('The independent checkpoint belongs to another database. Nothing was replaced.');
      checkpoint=await this.recovery.snapshot(sourceIdentity);
      const records=new Map(checkpoint.records.filter(record=>record.store==='state').map(record=>[record.key,record.value]));
      navigation=records.get(navigationKey(snapshot.state.book.id)) as Navigation|undefined;
      const base=materializeState(records.get('current') as LocalState|undefined,records.get(journalHeadKey) as JournalHead|undefined,
        checkpoint.records.filter(record=>record.store==='state'&&journalRange().includes(record.key)).sort((a,b)=>a.key.localeCompare(b.key)).map(record=>record.value as JournalEntry));
      if(base&&(base.book.id!==snapshot.state.book.id||base.version>snapshot.state.version))throw Error('The independent checkpoint is a different or newer workbook. Both copies remain retained.');
    }
    const originals=recoveryOriginals(snapshot.state.book,[...(checkpoint?.records.filter(record=>record.store==='originals').map(record=>record.value as Original)??[]),...(snapshot.originals??[])]);
    const photos=new Map<string,PhotoBlob>();
    for(const photo of await this.verifiedPhotos([...(checkpoint?.records.filter(record=>record.store==='photos').map(record=>record.value as PhotoBlob)??[])]))photos.set(photo.id,photo);
    for(const photo of await this.verifiedPhotos(snapshot.photos)){
      const previous=photos.get(photo.id);
      if(previous&&previous.digest!==photo.digest)throw Error('Current memory and independent recovery contain different photo bytes for one identity. Both copies remain retained.');
      photos.set(photo.id,photo);
    }
    const validatePhoto=backupPhotoValidator(snapshot.state.book);
    for(const photo of photos.values())validatePhoto(photo);
    const recovered=withNavigation(clone(snapshot.state),navigation),identity=uid();
    if(!Number.isSafeInteger(recovered.version)||recovered.version<0||recovered.version===Number.MAX_SAFE_INTEGER)throw Error('The retained workbook version is invalid. No primary recovery was applied.');
    recovered.version++;
    if(recovered.sync)recovered.syncPaused=true;
    const current=()=>!this.closed&&this.identity===sourceIdentity&&this.connectionFailure===missing&&this.memoryContext===context&&context.sequence===captured.sequence&&canRestore();
    if(!current())throw Error('The retained recovery context changed. No primary database was created.');
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      let settled=false,populated=false,request:IDBOpenDBRequest|undefined;
      const fail=(cause:unknown)=>{if(settled)return;settled=true;clearTimeout(timer);request?.transaction?.abort();reject(cause);};
      const timer=setTimeout(()=>fail(Error('Primary recovery timed out. The independent memory copy remains retained; check local storage before retrying.')),15000);
      try{request=indexedDB.open(name,version);}catch(cause){fail(cause);return;}
      const opening=request;
      opening.onblocked=()=>fail(Error('Another page is blocking primary recovery. The independent memory copy remains retained.'));
      opening.onupgradeneeded=event=>{
        try{
          if(settled||event.oldVersion!==0||!current())throw Error('The primary database or retained context changed. No existing database was overwritten.');
          const db=opening.result;
          db.createObjectStore('state');
          for(const store of ['history','originals','photos'])db.createObjectStore(store,{keyPath:'id'});
          const tx=opening.transaction!,state=tx.objectStore('state');
          for(const record of checkpoint?.records??[]){
            if(record.store==='state'){
              if([databaseIdentityKey,recoverySequenceKey,syncCredentialKey].includes(record.key))continue;
              state.put(record.value,record.key);
            }else if(record.store==='history')tx.objectStore('history').put(record.value);
          }
          state.put(identity,databaseIdentityKey);state.put(0,recoverySequenceKey);
          putPrimaryState(state,recovered);resetJournal(state,recovered);
          state.put({book:recovered.book.id,version:recovered.version,history:snapshot.history},'undo');
          for(const original of originals)tx.objectStore('originals').put(original);
          for(const photo of photos.values())tx.objectStore('photos').put(photo);
          populated=true;
        }catch(cause){fail(cause);}
      };
      opening.onerror=()=>fail(opening.error??Error('Primary recovery failed. The independent memory copy remains retained.'));
      opening.onsuccess=()=>{
        const db=opening.result;
        if(settled){db.close();return;}
        if(!populated){db.close();fail(Error('A competing primary database exists. It was not overwritten.'));return;}
        try{
          const tx=db.transaction('state'),saved=tx.objectStore('state').get('current'),savedIdentity=tx.objectStore('state').get(databaseIdentityKey),done=complete(tx);
          void done.then(()=>{
            if(settled){db.close();return;}
            try{
              if(this.closed||savedIdentity.result!==identity||JSON.stringify(readPrimaryState(saved.result))!==JSON.stringify(recovered)){db.close();fail(Error('Primary recovery readback did not match the active captured copy. Check local storage before retrying.'));return;}
              settled=true;clearTimeout(timer);resolve(db);
            }catch(cause){db.close();fail(cause);}
          },cause=>{db.close();fail(cause);});
        }catch(cause){db.close();fail(cause);}
      };
    });
    this.db=db;this.identity=identity;this.memoryContext={id:uid()};this.unavailable=false;this.watch(db);this.connectionChanged();
    try{await this.retryIndependentRecovery();}catch{/* Primary recovery committed; recoveryError reports an additional-copy failure. */}
    return{storage:'primary',state:recovered,captured,missingOriginals:originals.filter(original=>original.omitted).map(original=>original.id),
      missingPhotos:[...referencedPhotoIds(recovered.book)].filter(id=>!photos.has(id)),historyRecovered:!!checkpoint};
  }
  async recoverIndependentCopy(copy:LocalRecoveryCopy):Promise<LocalState>{
    if(this.db.version<3)throw Error('Finish the safe local storage update before recovering an independent copy. No existing workbook was replaced.');
    const prepared=await this.prepareIndependentRecovery(copy);
    if(!prepared.checkpoint)throw Error('This memory copy lacks a complete saved checkpoint. Download its workbook-only backup; it was not presented as complete recovery.');
    const recovered=clone(prepared.state),identity=uid();
    if(copy.kind==='memory'){
      if(!Number.isSafeInteger(recovered.version)||recovered.version<0||recovered.version===Number.MAX_SAFE_INTEGER)throw Error('The retained workbook version is invalid. No recovery was applied.');
      recovered.version++;
    }
    if(recovered.sync)recovered.syncPaused=true;
    const tx=await this.transaction([...recoveryStoreNames],'readwrite',false),done=complete(tx),state=tx.objectStore('state');
    let failure:unknown;
    const fail=(error:unknown)=>{failure=error;tx.abort();};
    const keys=state.getAllKeys(),currentIdentity=state.get(databaseIdentityKey),counts=recoveryStoreNames.filter(name=>name!=='state').map(name=>tx.objectStore(name).count());
    let remaining=2+counts.length;
    const ready=()=>{
      if(--remaining)return;
      try{
        if(currentIdentity.result!==this.identity||keys.result.some(key=>![databaseIdentityKey,recoverySequenceKey,'device:comparison-name'].includes(String(key)))||counts.some(count=>count.result!==0)){
          throw Error('This local database is no longer empty or its identity changed. Nothing was replaced. Preserve both copies and compare them.');
        }
        for(const record of prepared.checkpoint!.records){
          if(record.store==='state'){
            if([databaseIdentityKey,recoverySequenceKey,syncCredentialKey].includes(record.key)||record.key==='device:comparison-name'&&keys.result.includes(record.key))continue;
            state.put(record.value,record.key);
          }else{
            const value=record.value as {id?:unknown};
            if(!value||value.id!==record.key)throw Error('An independent recovery record has a mismatched identity.');
            tx.objectStore(record.store).put(value);
          }
        }
        state.put(identity,databaseIdentityKey);state.put(0,recoverySequenceKey);
        putPrimaryState(state,recovered);resetJournal(state,recovered);
        if(prepared.history)state.put({book:recovered.book.id,version:recovered.version,history:prepared.history},'undo');
        else state.delete('undo');
        for(const photo of prepared.photos)tx.objectStore('photos').put(photo);
      }catch(error){fail(error);}
    };
    keys.onsuccess=ready;currentIdentity.onsuccess=ready;for(const count of counts)count.onsuccess=ready;
    try{await done;}catch(error){throw failure??error;}
    this.identity=identity;this.memoryContext={id:uid()};
    try{await this.retryIndependentRecovery();}catch{/* The restored primary committed; recoveryError reports a failed additional copy. */}
    return recovered;
  }
  private connectionChanged(error?:Error,interrupted=false):void{
    if(this.connectionFailure===error)return;
    this.connectionFailure=error;this.onConnectionChange?.(interrupted);
  }
  private disconnected(db:IDBDatabase):void{
    if(this.db!==db||this.closed)return;
    this.unavailable=true;
    this.connectionChanged(Error('Local database connection interrupted. Checking the existing database is required before claiming that this workbook is saved. Current memory is retained.'),true);
  }
  private watch(db:IDBDatabase):void{
    db.onversionchange=()=>{this.disconnected(db);db.close();};
    db.onclose=()=>this.disconnected(db);
  }
  private async verifyIdentity(db:IDBDatabase):Promise<void>{
    const tx=db.transaction('state'),done=complete(tx),saved=tx.objectStore('state').get(databaseIdentityKey);
    await done;
    if(this.identity!==undefined&&saved.result!==this.identity)throw Error('The local database was replaced while this page was open. Current memory was not written into the replacement. Preserve an independent backup before choosing which copy to use.');
  }
  async checkAvailability():Promise<void>{
    try{
      await this.connection(true);
      const tx=await this.transaction('state'),done=complete(tx),saved=tx.objectStore('state').get(databaseIdentityKey);
      await done;
      if(this.identity!==undefined&&saved.result!==this.identity){
        this.unavailable=true;
        throw Error('The local database was replaced while this page was open. Current memory was not written into the replacement. Preserve an independent backup before choosing which copy to use.');
      }
      this.connectionChanged();
    }catch(cause){
      this.connectionChanged(cause instanceof Error?cause:Error(String(cause)));
      throw cause;
    }
  }
  private connection(recheck=false):Promise<IDBDatabase>{
    if(this.closed)return Promise.reject(Error('Local workbook storage was explicitly closed. Current memory has not been replaced; use an independent backup.'));
    if(this.reopening)return this.reopening;
    if(!recheck&&this.connectionFailure instanceof MissingLocalDatabaseError)return Promise.reject(this.connectionFailure);
    if(!this.unavailable)return Promise.resolve(this.db);
    const name=this.db.name,version=this.db.version;
    this.reopening=new Promise<IDBDatabase>((resolve,reject)=>{
      let settled=false;
      const fail=(cause:unknown)=>{if(settled)return;settled=true;clearTimeout(timer);this.connectionChanged(cause instanceof Error?cause:Error(String(cause)));reject(cause);};
      const timer=setTimeout(()=>fail(Error('Reopening the existing local database timed out. Current memory is unchanged; independent backup and GitHub upload remain available.')),15000);
      let request:IDBOpenDBRequest;
      try{request=indexedDB.open(name,version);}catch(cause){fail(cause);return;}
      request.onupgradeneeded=event=>{
        request.transaction?.abort();
        fail(event.oldVersion===0?
          new MissingLocalDatabaseError('The previous local database is no longer available. A new empty database was not substituted. Preserve current memory with an independent backup.'):
          Error('The existing local database version changed. No schema upgrade or empty replacement was performed. Preserve current memory with an independent backup.'));
      };
      request.onblocked=()=>fail(Error('Another page is blocking the local database connection. Preserve current memory with an independent backup before closing other copies.'));
      request.onerror=()=>fail(Error('The existing local database could not be reopened. Current memory is unchanged; use an independent backup.',{cause:request.error}));
      request.onsuccess=async()=>{
        const db=request.result;
        if(settled||this.closed){db.close();if(!settled)fail(Error('Local storage was closed while reconnecting.'));return;}
        if(!['state','history','originals','photos'].every(store=>db.objectStoreNames.contains(store))){
          db.close();fail(Error('The existing local database schema changed. Current memory is unchanged; no starter workbook was loaded.'));return;
        }
        try{await this.verifyIdentity(db);}
        catch(cause){db.close();fail(cause);return;}
        if(settled||this.closed){db.close();if(!settled)fail(Error('Local storage was closed while reconnecting.'));return;}
        settled=true;clearTimeout(timer);this.db=db;this.unavailable=false;this.watch(db);this.connectionChanged();resolve(db);
      };
    }).finally(()=>{this.reopening=undefined;});
    return this.reopening;
  }
  private async transaction(stores:string|string[],mode:IDBTransactionMode='readonly',track=true,stageBooks=false):Promise<IDBTransaction>{
    const db=await this.connection();
    const names=mode==='readwrite'&&track?[...new Set(['state',...(typeof stores==='string'?[stores]:stores)])]:stores;
    let tx:IDBTransaction;
    try{tx=db.transaction(names,mode);}
    catch(cause){
      if(!(cause instanceof DOMException)||cause.name!=='InvalidStateError'||this.closed)throw cause;
      this.disconnected(db);
      tx=(await this.connection()).transaction(names,mode);
    }
    if(mode==='readwrite'&&track)this.recordRecovery(tx,stageBooks);
    return tx;
  }
  static async open(name = 'fnt-workbook-v1',onBlocked?:()=>void,allowUpgrade?:(version:number)=>Promise<boolean>): Promise<Store> {
    let version=3;
    if(allowUpgrade){
      const current=await new Promise<number|undefined>((resolve,reject)=>{
        const probe=indexedDB.open(name);let absent=false;
        probe.onupgradeneeded=event=>{if(event.oldVersion===0){absent=true;probe.transaction?.abort();}};
        probe.onerror=()=>{if(absent)resolve(undefined);else reject(probe.error??Error('Could not inspect the existing local database version.'));};
        probe.onblocked=()=>onBlocked?.();
        probe.onsuccess=()=>{const db=probe.result;resolve(db.version);db.close();};
      });
      if(current!==undefined&&current<3&&!await allowUpgrade(current)){
        if(current<2)throw Error('The existing local storage needs a safe update before this client can open it. Your data was not replaced.');
        version=current;
      }
    }
    const r = indexedDB.open(name,version);
    r.onupgradeneeded = () => {
      if(!r.result.objectStoreNames.contains('state'))r.result.createObjectStore('state');
      if(!r.result.objectStoreNames.contains('history'))r.result.createObjectStore('history',{keyPath:'id'});
      if(!r.result.objectStoreNames.contains('originals'))r.result.createObjectStore('originals',{keyPath:'id'});
      if(!r.result.objectStoreNames.contains('photos'))r.result.createObjectStore('photos',{keyPath:'id'});
    };
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      r.onblocked=()=>onBlocked?.();
      r.onerror=()=>reject(r.error??Error('Cannot open local workbook storage.'));
      r.onsuccess=()=>resolve(r.result);
    });
    try{
      const tx=db.transaction('state','readwrite'),done=complete(tx),store=tx.objectStore('state'),saved=store.get(databaseIdentityKey);
      let identity:string|undefined,failure:unknown;
      saved.onsuccess=()=>{
        if(saved.result===undefined){identity=uid();store.put(identity,databaseIdentityKey);}
        else if(typeof saved.result==='string'&&saved.result){identity=saved.result;}
        else{failure=Error('Local database identity is damaged. Nothing was replaced; preserve an independent backup.');tx.abort();}
      };
      try{await done;}catch(cause){throw failure??cause;}
      const opened=new Store(db,identity);
      try{await opened.retryIndependentRecovery();}catch{/* Primary startup stays available; recoveryError remains actionable. */}
      return opened;
    }catch(cause){db.close();throw cause;}
  }
  async putPhoto(photo:PhotoBlob):Promise<void>{
    const verified=await inspectPhoto(photo.id,photo.blob,photo),tx=(await this.transaction('photos','readwrite')),done=complete(tx),store=tx.objectStore('photos'),existing=store.get(photo.id);
    let failure:unknown;
    existing.onsuccess=()=>{
      if(existing.result&&existing.result.digest!==verified.digest){failure=Error('A different photo already uses this identity. Nothing was replaced.');tx.abort();}
      else store.put(verified);
    };
    try{await done;}catch(error){throw failure??error;}
  }
  private async verifiedPhotos(photos:PhotoBlob[]):Promise<PhotoBlob[]>{
    const seen=new Set<string>(),verified:PhotoBlob[]=[];
    for(const photo of photos){
      if(seen.has(photo.id))throw Error('A photo identity was included more than once. Nothing was saved.');
      seen.add(photo.id);verified.push(await inspectPhoto(photo.id,photo.blob,photo));
    }
    return verified;
  }
  private writePhotos(tx:IDBTransaction,photos:PhotoBlob[],fail:(error:unknown)=>void):void{
    for(const photo of photos){
      const store=tx.objectStore('photos'),existing=store.get(photo.id);
      existing.onsuccess=()=>{
        try{
          if(existing.result&&existing.result.digest!==photo.digest)throw Error('A different photo already uses this identity. Nothing was replaced.');
          store.put(photo);
        }catch(error){fail(error);}
      };
    }
  }
  async photo(id:string,expected?:Pick<PhotoBlob,'digest'|'mime'|'bytes'>):Promise<PhotoBlob>{
    const tx=(await this.transaction('photos')),done=complete(tx),record=tx.objectStore('photos').get(id);await done;
    const photo=record.result as PhotoBlob|undefined;
    if(!photo)throw Error('This photo is not stored on this device. Retrieve it from your private gallery or restore a complete backup.');
    return inspectPhoto(id,photo.blob,expected??photo);
  }
  async missingPhotoIds(book:Workbook,additional:readonly PhotoBlob[]=[]):Promise<string[]>{
    const tx=(await this.transaction('photos')),done=complete(tx),keys=tx.objectStore('photos').getAllKeys();
    await done;
    const available=new Set([...keys.result,...additional.map(photo=>photo.id)]);
    return[...referencedPhotoIds(book)].filter(id=>!available.has(id));
  }
  async restorePhotoOriginals(book:string,expected:number,photos:PhotoBlob[]):Promise<void>{
    const verified=await this.verifiedPhotos(photos),tx=(await this.transaction(['state','photos'],'readwrite')),done=complete(tx);
    let failure:unknown;
    const fail=(error:unknown)=>{failure=error;tx.abort();};
    readState(tx.objectStore('state'),state=>{
      try{
        if(!state||state.book.id!==book||state.version!==expected)throw Error('Another tab changed this workbook. Refresh before restoring photo originals.');
        for(const photo of verified){
          const metadata=state.book.foodCapture?.photos.find(entry=>entry.id===photo.id);
          if(!metadata||metadata.digest!==photo.digest||metadata.bytes!==photo.bytes||metadata.mime!==photo.mime)throw Error('The saved photo reference changed. No original was replaced.');
        }
        this.writePhotos(tx,verified,fail);
      }catch(error){fail(error);}
    },fail);
    try{await done;}catch(error){throw failure??error;}
  }
  private async packedLoadSource(replacementBook?:Workbook):Promise<{payload:string;reusable:boolean;validated?:ValidatedPrimary}|undefined>{
    const tx=(await this.transaction('state')),done=complete(tx);
    const store=tx.objectStore('state'),current=request(store.get('current'));
    const head=replacementBook?request(store.get(journalHeadKey)):Promise.resolve(undefined);
    const records=replacementBook?request(store.getAll(journalRange())):Promise.resolve([]);
    const [raw,savedHead,savedRecords]=await Promise.all([current,head,records]);
    await done;
    const stored=raw as StoredLocalState|undefined;
    if(!stored||!('format'in stored.book))return;
    if(stored.book.format!=='fnt-primary-book-v1'||typeof stored.book.payload!=='string')throw Error('Unsupported saved workbook encoding. Nothing was replaced.');
    const validated=this.validatedPrimary;
    const reusable=!!(replacementBook&&validated&&replacementBook.id===validated.preferences.id&&
      syncEqual(stored,validated.stored)&&syncEqual(savedHead,validated.head)&&syncEqual(savedRecords,validated.records));
    return{payload:stored.book.payload,reusable,...(reusable&&validated?{validated}:{})};
  }
  async load(replacementBook?:Workbook): Promise<LocalState | undefined> {
    for(let attempt=0;attempt<2;attempt++){
      const source=await this.packedLoadSource(replacementBook);
      const decoded=source&&!source.reusable?await runSyncCodec({kind:'primary-unpack',value:source.payload}):undefined;
      const tx=(await this.transaction('state')),done=complete(tx);
      let result:LocalState|undefined,failure:unknown,validated:ValidatedPrimary|undefined;
      readState(tx.objectStore('state'),state=>{result=state;},e=>{failure=e;tx.abort();},
        replacementBook?{book:replacementBook,validated:source?.validated}:undefined,
        proof=>{validated=proof;},
        payload=>{
          if(source&&!source.reusable&&source.payload===payload)return decoded;
          throw new LoadChanged('Workbook changed while loading. Retry after saving.');
        });
      try{await done;}catch(e){
        const error=failure??e;
        if(error instanceof LoadChanged&&attempt===0)continue;
        throw error;
      }
      if(validated)this.validatedPrimary=validated;
      return result;
    }
    throw new LoadChanged('Workbook changed while loading. Retry after saving.');
  }
  async initializePrivateWorkbook(source:PrivateWorkbookSource):Promise<LocalState>{
    const {config,sha,book,originals}=clone(source);
    validateSyncConfig(config);requireFileRevision(sha);validateBook(book);validateOriginals(book,originals);
    const tx=(await this.transaction(['state','originals','photos'],'readwrite')),done=complete(tx),store=tx.objectStore('state'),packages=tx.objectStore('originals');
    let result:LocalState|undefined,failure:unknown;
    const fail=(error:unknown)=>{failure=error;tx.abort();};
    readState(store,previous=>{
      try{
        if(previous)throw Error('A workbook is already saved at this address. Nothing was replaced. Open its existing data or use recovery.');
        const current=store.getKey('current'),head=store.getKey(journalHeadKey),reviews=store.getAllKeys(IDBKeyRange.bound('comparison:','comparison:\uffff')),navigation=store.get(navigationKey(book.id)),undo=store.get('undo'),base=store.get(syncBaseKey(config)),attempt=store.get(syncAttemptKey(config)),conflict=store.get(syncConflictKey(config));
        const attachments=originals.map(original=>({original,existing:packages.get(original.id)}));
        const photos=(book.foodCapture?.photos??[]).map(photo=>({photo,existing:tx.objectStore('photos').get(photo.id)}));
        let remaining=8+attachments.length+photos.length;
        const ready=()=>{
          if(--remaining)return;
          try{
            if(reviews.result.length)throw Error('Saved comparison recovery data already exists at this address. Nothing was replaced. Preserve and recover that data before opening another workbook.');
            if(current.result!==undefined||head.result!==undefined||navigation.result!==undefined||undo.result?.book===book.id||base.result!==undefined||attempt.result!==undefined||conflict.result!==undefined)throw Error('Saved recovery data already exists for this workbook or destination. Nothing was replaced. Use recovery before opening another copy.');
            for(const {original,existing}of attachments)if(existing.result&&originalsConflict(existing.result,original))throw Error('An original attachment identity has different saved contents. Nothing was replaced.');
            for(const {photo,existing}of photos)if(existing.result&&(existing.result.digest!==photo.digest||existing.result.bytes!==photo.bytes||existing.result.mime!==photo.mime))throw Error('A photo identity has different saved contents. Nothing was replaced.');
            result={book,version:1,pending:[],updated:new Date().toISOString(),sync:config,remoteSha:sha,syncPaused:true};
            for(const {original,existing}of attachments)if(existing.result===undefined||existing.result.omitted&&!original.omitted)packages.put(original);
            store.put({sha,book} satisfies SyncBase,syncBaseKey(config));
            putPrimaryState(store,result);resetJournal(store,result);
          }catch(error){fail(error);}
        };
        current.onsuccess=ready;head.onsuccess=ready;reviews.onsuccess=ready;navigation.onsuccess=ready;undo.onsuccess=ready;base.onsuccess=ready;attempt.onsuccess=ready;conflict.onsuccess=ready;
        for(const {existing}of attachments)existing.onsuccess=ready;
        for(const {existing}of photos)existing.onsuccess=ready;
      }catch(error){fail(error);}
    },fail);
    try{await done;}catch(error){throw failure??error;}return result!;
  }
  async usePrivateWorkbook(source:PrivateWorkbookSource|PackedPrivateWorkbookSource,expected:number,options?:{resumeSync?:boolean;localBook?:Workbook;photos?:PhotoBlob[]}):Promise<LocalState>{
    const {config,sha,originals}=clone({config:source.config,sha:source.sha,originals:source.originals});
    validateSyncConfig(config);requireFileRevision(sha);validateOriginals(source.book,originals);
    const preview=clone({schema:source.book.schema,id:source.book.id,title:source.book.title,revision:source.book.revision});
    // Freeze the selected copy before awaiting, without a second large object graph during recovery.
    let selected:Workbook|PackedPrimaryBook,selectedPhotos:NonNullable<Workbook['foodCapture']>['photos'];
    if('packedBook'in source){
      if(source.packedBook?.format!=='fnt-primary-book-v1'||typeof source.packedBook.payload!=='string'||!Array.isArray(source.photos))throw Error('Invalid verified replacement snapshot. Nothing was replaced.');
      selected={...source.packedBook};selectedPhotos=clone(source.photos);
    }else{
      validateBook(source.book);
      selected=largePrimaryBook(source.book)?packPrimaryBook(source.book):clone(source.book);
      selectedPhotos=clone(source.book.foodCapture?.photos??[]);
    }
    const previous=await this.load(options?.localBook);
    if(!previous||previous.version!==expected)throw Error('The local workbook changed. Read the GitHub copy again; nothing was replaced.');
    const localBook=options?.localBook??previous.book;
    validateBook(localBook);
    if(localBook.id!==previous.book.id)throw Error('The local workbook changed during recovery. Nothing was replaced.');
    const localPhotos=await this.verifiedPhotos(options?.photos??[]);
    const pendingPhotos=new Map(localPhotos.map(photo=>[photo.id,photo]));
    for(const photo of selectedPhotos){
      const pending=pendingPhotos.get(photo.id);
      if(pending&&(pending.digest!==photo.digest||pending.bytes!==photo.bytes||pending.mime!==photo.mime))throw Error('A photo identity has different unsaved local contents. Nothing was replaced.');
    }
    const recovery=await this.backupBlob({...previous,book:localBook},localBook,false,localPhotos,true);
    const checkpointBook=largePrimaryBook(localBook)?packPrimaryBook(localBook):localBook;
    const decoded='format'in selected?await runSyncCodec({kind:'primary-unpack',value:selected.payload}):undefined;
    const book=readPrimaryState({book:selected,version:0,pending:[],updated:''},()=>decoded)!.book;
    if(!syncEqual(preview,{schema:book.schema,id:book.id,title:book.title,revision:book.revision})||!syncEqual(selectedPhotos,book.foodCapture?.photos??[]))throw Error('The verified replacement snapshot does not match its preview. Nothing was replaced.');
    validateOriginals(book,originals);
    const tx=(await this.transaction(['state','history','originals','photos'],'readwrite',true,true)),done=complete(tx),store=tx.objectStore('state'),packages=tx.objectStore('originals');
    let result:LocalState|undefined,failure:unknown;
    const fail=(error:unknown)=>{failure=error;tx.abort();};
    readState(store,current=>{
      try{
        if(!current||current.version!==expected)throw Error('The local workbook changed while recovery was being saved. Nothing was replaced.');
        const attachments=originals.map(original=>({original,existing:packages.get(original.id)}));
        const photos=(book.foodCapture?.photos??[]).map(photo=>({photo,existing:tx.objectStore('photos').get(photo.id)}));
        let remaining=1+attachments.length+photos.length;
        const ready=()=>{
          if(--remaining)return;
          try{
            for(const {original,existing}of attachments)if(existing.result&&originalsConflict(existing.result,original))throw Error('An original attachment identity has different saved contents. Nothing was replaced.');
            for(const {photo,existing}of photos)if(existing.result&&(existing.result.digest!==photo.digest||existing.result.bytes!==photo.bytes||existing.result.mime!==photo.mime))throw Error('A photo identity has different saved contents. Nothing was replaced.');
            const adopted=withDevicePreferences(book,current.book);
            adopted.revision=Math.max(current.book.revision,book.revision)+1;
            validateBook(adopted);
            if(options?.resumeSync&&current.sync&&!sameGitHubDestination(current.sync,config))throw Error('The sync destination changed. The selected copy was not applied or connected.');
            result={...current,book:adopted,version:expected+1,pending:[],updated:new Date().toISOString(),sync:config,remoteSha:sha,syncPaused:!options?.resumeSync,syncReview:false};
            delete result.syncDraftLogRefusal;
            delete result.publishedSnapshot;
            tx.objectStore('history').put({id:uid(),label:'Before using latest GitHub copy',time:new Date().toISOString(),book:checkpointBook,backup:recovery} satisfies StoredCheckpoint);
            this.writePhotos(tx,localPhotos,fail);
            for(const {original,existing}of attachments)if(existing.result===undefined||existing.result.omitted&&!original.omitted)packages.put(original);
            store.put({sha,book:selected} satisfies StoredSyncBase,syncBaseKey(config));
            store.delete(syncAttemptKey(config));
            store.delete(syncConflictKey(config));if(current.sync)store.delete(syncConflictKey(current.sync));
            putPrimaryState(store,result);resetJournal(store,result);
          }catch(error){fail(error);}
        };
        for(const {existing}of attachments)existing.onsuccess=ready;
        for(const {existing}of photos)existing.onsuccess=ready;
        ready();
      }catch(error){fail(error);}
    },fail,{book:localBook,validated:this.validatedPrimary});
    try{await done;}catch(error){throw failure??error;}return result!;
  }
  async preparePrivateReplacement(source:PrivateWorkbookSource,expected:number):Promise<LocalState>{
    const {config,sha,book,originals}=clone(source);
    validateSyncConfig(config);requireFileRevision(sha);validateBook(book);validateOriginals(book,originals);
    const previous=await this.load();
    if(!previous||previous.version!==expected)throw Error('The local workbook changed. GitHub replacement was not started.');
    const recovery=await this.backupBlob(previous);
    const tx=(await this.transaction(['state','history'],'readwrite')),done=complete(tx),store=tx.objectStore('state');
    let result:LocalState|undefined,failure:unknown;
    readState(store,current=>{
      try{
        if(!current||current.version!==expected)throw Error('The local workbook changed while recovery was being saved. GitHub replacement was not started.');
        const time=new Date().toISOString();
        result={...current,version:expected+1,pending:[...current.pending,{id:uid(),label:'Replace GitHub with this copy',time}],updated:time,sync:config,remoteSha:sha,syncPaused:true};
        tx.objectStore('history').put({id:uid(),label:'Before replacing GitHub with this copy',time,book:current.book,backup:recovery} satisfies Checkpoint);
        store.put({sha,book} satisfies SyncBase,syncBaseKey(config));store.delete(syncAttemptKey(config));
        putPrimaryState(store,result);resetJournal(store,result);
        carryUndoVersion(store,expected,expected+1,current.book.id,error=>{failure=error;tx.abort();});
      }catch(error){failure=error;tx.abort();}
    },error=>{failure=error;tx.abort();});
    try{await done;}catch(error){throw failure??error;}return result!;
  }
  async preservePrivateWorkbook(source:PrivateWorkbookSource,expected:number):Promise<string>{
    const {config,sha,book,originals}=clone(source);
    const backup=privateWorkbookBackup({config,sha,book,originals});
    const tx=(await this.transaction(['state','history'],'readwrite')),done=complete(tx),id=uid();
    let failure:unknown;
    readState(tx.objectStore('state'),current=>{
      try{
        if(!current||current.version!==expected)throw Error('The local workbook changed. GitHub replacement was not started.');
        tx.objectStore('history').put({id,label:'GitHub copy before explicit replacement',time:new Date().toISOString(),book,backup} satisfies Checkpoint);
      }catch(error){failure=error;tx.abort();}
    },error=>{failure=error;tx.abort();});
    try{await done;}catch(error){throw failure??error;}return id;
  }
  async prepareCanonicalMigration(source:PrivateWorkbookSource,expected:number):Promise<{state:LocalState;migration:CanonicalMigration}>{
    source=clone(source);
    const sourceBackup=privateWorkbookBackup(source),target=canonicalSyncConfig(source.config);
    if(source.config.path===canonicalSyncPath)throw Error('This GitHub source already uses fnt-data.json. No migration was started.');
    const previous=await this.load();
    if(!previous||previous.version!==expected)throw Error('The local workbook changed. Canonical migration was not started.');
    if(previous.sync&&!sameSyncConfig(canonicalSyncConfig(previous.sync),target))throw Error('Canonical migration only changes the filename in the saved repository and branch. Use the explicit recovery choices before changing repositories.');
    const recovery=await this.backupBlob(previous);
    const tx=(await this.transaction(['state','history'],'readwrite')),done=complete(tx),store=tx.objectStore('state');
    let result:{state:LocalState;migration:CanonicalMigration}|undefined,failure:unknown;
    const fail=(error:unknown)=>{failure=error;tx.abort();};
    readState(store,current=>{
      try{
        if(!current||current.version!==expected)throw Error('The local workbook changed while recovery was being saved. Canonical migration was not started.');
        const time=new Date().toISOString(),id=uid();
        const state:LocalState={...current,version:expected+1,pending:[...current.pending,{id,label:'Move sync to fnt-data.json',time}],updated:time,syncPaused:true};
        const migration:CanonicalMigration={id,version:state.version,book:state.book.id,pending:state.pending.map(operation=>operation.id),source:{config:source.config,sha:source.sha},target};
        validateCanonicalMigration(migration);
        result={state,migration};
        const history=tx.objectStore('history');
        history.put({id:uid(),label:'Before moving sync to fnt-data.json',time,book:current.book,backup:recovery} satisfies Checkpoint);
        history.put({id:uid(),label:'Legacy GitHub copy before canonical migration',time,book:source.book,backup:sourceBackup} satisfies Checkpoint);
        store.put(migration,canonicalMigrationKey);putPrimaryState(store,state);resetJournal(store,state);
        carryUndoVersion(store,expected,state.version,current.book.id,fail);
        clearMaterializedNavigation(store,current.book.id,fail);
      }catch(error){fail(error);}
    },fail);
    try{await done;}catch(error){throw failure??error;}return result!;
  }
  async finishCanonicalMigration(migration:CanonicalMigration,result:CanonicalMigrationResult,expected:number):Promise<LocalState>{
    migration=clone(migration);result=clone(result);
    validateCanonicalMigration(migration);validateBook(result.confirmed);validateOriginals(result.confirmed,result.originals);requireFileRevision(result.sha);
    if(result.migration!==migration.id||!sameSyncConfig(result.config,migration.target)||!Array.isArray(result.acknowledged)||result.acknowledged.length!==migration.pending.length||new Set(result.acknowledged).size!==migration.pending.length||migration.pending.some(id=>!result.acknowledged.includes(id)))throw Error('The canonical acknowledgement does not match this migration. Local edits retained.');
    const previous=await this.load();
    if(!previous||previous.version!==expected||migration.version!==expected||!await runSyncCodec({kind:'equal',local:previous.book,remote:result.confirmed},{snapshots:true}))throw Error('The local workbook changed. GitHub may already contain the canonical copy; read it before retrying.');
    const tx=(await this.transaction(['state','originals'],'readwrite')),done=complete(tx),store=tx.objectStore('state'),packages=tx.objectStore('originals');
    let saved:LocalState|undefined,failure:unknown;
    const fail=(error:unknown)=>{failure=error;tx.abort();};
    readState(store,current=>{
      try{
        if(!current||current.version!==expected||current.book.id!==migration.book)throw Error('The local workbook changed. GitHub may already contain the canonical copy; read it before retrying.');
        const intent=store.get(canonicalMigrationKey),credential=store.get(syncCredentialKey);
        const attachments=result.originals.map(original=>({original,existing:packages.get(original.id)}));
        let remaining=2+attachments.length;
        const ready=()=>{
          if(--remaining)return;
          try{
            if(JSON.stringify(intent.result)!==JSON.stringify(migration))throw Error('The saved migration changed. Read the canonical copy before retrying.');
            for(const {original,existing}of attachments)if(existing.result&&originalsConflict(existing.result,original))throw Error('An original attachment identity has different saved contents. Canonical finalization was not applied.');
            const acknowledged=new Set(result.acknowledged);
            saved={...current,version:expected+1,pending:current.pending.filter(operation=>!acknowledged.has(operation.id)),updated:new Date().toISOString(),sync:migration.target,remoteSha:result.sha,syncPaused:true};
            for(const {original,existing}of attachments)if(existing.result===undefined||existing.result.omitted&&!original.omitted)packages.put(original);
            store.put({sha:result.sha,book:result.confirmed} satisfies SyncBase,syncBaseKey(migration.target));
            const remembered=credential.result as {config?:SyncConfig;token?:unknown}|undefined;
            if(remembered?.config&&sameSyncConfig(canonicalSyncConfig(remembered.config),migration.target))store.put({...remembered,config:migration.target},syncCredentialKey);
            store.delete(canonicalMigrationKey);
            putPrimaryState(store,saved);resetJournal(store,saved);
            carryUndoVersion(store,expected,saved.version,current.book.id,fail);
            clearMaterializedNavigation(store,current.book.id,fail);
          }catch(error){fail(error);}
        };
        intent.onsuccess=ready;credential.onsuccess=ready;
        for(const {existing}of attachments)existing.onsuccess=ready;
      }catch(error){fail(error);}
    },fail);
    try{await done;}catch(error){throw failure??error;}return saved!;
  }
  async assertVersion(expected:number):Promise<void>{
    const tx=(await this.transaction('state')),done=complete(tx),store=tx.objectStore('state'),head=store.get(journalHeadKey),current=store.get('current');
    await done;
    if(head.result)validateHead(head.result);
    if((head.result?.state.version??current.result?.version)!==expected)throw Error('Another tab changed this workbook. Sync paused; preserve this tab before reloading.');
  }
  /** Append patches and Undo atomically; primary-only acknowledgement leaves independent recovery explicitly pending. */
  async saveChanges(bookId:string,revision:number,expected:number,label:string,forward:History[],undoHistory:UndoHistory,photos:PhotoBlob[]=[],options?:{waitForIndependentRecovery?:boolean}):Promise<{version:number;pending:Pending[];updated:string}>{
    validateForward(forward);
    const containsRecipe=(value:unknown):boolean=>{
      const pending=[value],seen=new WeakSet<object>();let found=false;
      while(pending.length){
        const next=pending.pop();
        if(!next||typeof next!=='object'||seen.has(next))continue;
        seen.add(next);
        if(Array.isArray(next)){for(const item of next)pending.push(item);continue;}
        if(Object.hasOwn(next,'recipeSelection')&&Reflect.get(next,'recipeSelection')!==undefined){
          validateRecipeSelection(Reflect.get(next,'recipeSelection'));
          if(Reflect.get(next,'binding')||Reflect.get(next,'formula')||Reflect.get(next,'value')!=null)throw Error('A saved recipe entry cannot have a second input authority.');
          found=true;
        }
        for(const [key,value]of Object.entries(next))if(!['value','formula','calculation','format','original','recipeSelection'].includes(key))pending.push(value);
      }
      return found;
    };
    const containsSharedText=(value:unknown):boolean=>{
      if(!value||typeof value!=='object')return false;
      if(Reflect.get(value,'sharedText')!==undefined||Reflect.get(value,'writeThrough')!==undefined||Reflect.get(value,'reheatLinks')!==undefined)return true;
      return Object.values(value).some(containsSharedText);
    };
    let recipeChange=false,sharedChange=false;
    for(const entry of forward){
      sharedChange=sharedChange||containsSharedText(entry)||'patch'in entry&&entry.patch.some(change=>change.path.some(key=>['sharedText','writeThrough','reheatLinks'].includes(String(key))));
      if('cells'in entry)for(const cell of entry.cells)recipeChange=containsRecipe(cell.value)||recipeChange;
      else if('patch'in entry)for(const change of entry.patch){
        if(change.path.at(-1)==='recipeSelection'&&change.exists)validateRecipeSelection(change.value);
        recipeChange=containsRecipe(change.value)||change.path.includes('recipeSelection')||recipeChange;
      }
    }
    if(!Number.isSafeInteger(revision)||!Number.isSafeInteger(expected)||expected<0||typeof label!=='string'||!undoHistory||!Array.isArray(undoHistory.undo)||!Array.isArray(undoHistory.redo))throw journalError();
    const changes=clone(forward),history=undoHistory,attachments=await this.verifiedPhotos(photos);
    const tx=(await this.transaction(attachments.length?['state','photos']:['state'],'readwrite')),done=complete(tx,options?.waitForIndependentRecovery!==false),store=tx.objectStore('state');
    let result:{version:number;pending:Pending[];updated:string}|undefined,failure:unknown;
    const fail=(e:unknown)=>{failure=e;tx.abort();};
    this.writePhotos(tx,attachments,fail);
    const append=(head:JournalHead)=>{
      try{
        if(head.book!==bookId||head.state.version!==expected)throw Error('Another tab changed this workbook. Your edits are still in memory. Download a backup before reloading.');
        if(recipeChange&&(head.schema??1)<2)throw Error('Saved recipe selections require a complete schema 2 save before incremental edits. Nothing was written.');
        if(sharedChange&&head.schema!==3)throw Error('Editable text links require a complete schema 3 save before incremental edits. Nothing was written.');
        const navigation=store.get(navigationKey(bookId));
        navigation.onsuccess=()=>{
          try{
            const updated=new Date().toISOString(),pending=[...new Map([...head.state.pending,...(navigation.result as Navigation|undefined)?.pending??[]].map(p=>[p.id,p])).values(),{id:uid(),label,time:updated}];
            result={version:expected+1,pending,updated};
            store.put({version:result.version,book:bookId,revision,forward:changes} satisfies JournalEntry,journalKey(result.version));
            store.put({...head,state:{...head.state,...result},revision,count:head.count+1} satisfies JournalHead,journalHeadKey);
            store.put({version:result.version,book:bookId,history},'undo');
          }catch(e){fail(e);}
        };
      }catch(e){fail(e);}
    };
    const r=store.get(journalHeadKey);
    r.onsuccess=()=>{
      try{
        if(r.result){validateHead(r.result);append(r.result);}
        else readState(store,state=>{
          try{
            if(!state||state.book.id!==bookId||state.version!==expected)throw Error('Another tab changed this workbook. Your edits are still in memory. Download a backup before reloading.');
            let book=state.book;
            for(const change of changes)book=applyUndo(book,change).book;
            book.revision=revision;validateBook(book);
            const {book:base,...metadata}=state;
            append({state:metadata,book:base.id,schema:base.schema,revision:base.revision,baseVersion:expected,count:0});
          }catch(e){fail(e);}
        },fail);
      }catch(e){fail(e);}
    };
    try{await done;}catch(e){throw failure??e;}return result!;
  }
  /** Materialize a bounded batch without creating another logical edit or discarding its pending IDs. */
  async compact(expected:number,checkpointLabel?:string):Promise<LocalState|undefined>{
    const tx=(await this.transaction(checkpointLabel?['state','history']:['state'],'readwrite')),done=complete(tx),store=tx.objectStore('state');
    let failure:unknown,result:LocalState|undefined;
    readState(store,(state,head)=>{
      try{
        if((state?.version??0)!==expected)throw Error('Workbook changed during this operation. Retry after saving.');
        if(state){
          result=state;
          if(head?.count||checkpointLabel)putPrimaryState(store,state);
          resetJournal(store,state);
          if(checkpointLabel)tx.objectStore('history').put({id:uid(),label:checkpointLabel,time:new Date().toISOString(),book:state.book} satisfies Checkpoint);
        }
      }catch(e){failure=e;tx.abort();}
    },e=>{failure=e;tx.abort();});
    try{await done;}catch(e){throw failure??e;}return result;
  }
  async visit(book:string,table:string,previous:number):Promise<number>{
    const tx=(await this.transaction('state','readwrite')),done=complete(tx),store=tx.objectStore('state');
    let visits=previous,failure:unknown;
    const r=store.get(navigationKey(book));
    r.onsuccess=()=>{
      try{
      const navigation:Navigation=r.result??{visits:{},pending:[]};
      visits=Math.min(Number.MAX_SAFE_INTEGER,Math.max(previous,navigation.visits[table]??0)+1);
      navigation.visits[table]=visits;
      if(!navigation.pending.length)navigation.pending.push({id:uid(),label:'Visit table',time:new Date().toISOString()});
      store.put(navigation,navigationKey(book));
      }catch(e){failure=e;tx.abort();}
    };
    try{await done;}catch(e){throw failure??e;}return visits;
  }
  async originalCount():Promise<number>{
    return request((await this.transaction('originals')).objectStore('originals').count());
  }
  async originals():Promise<Original[]>{
    return await request((await this.transaction('originals')).objectStore('originals').getAll()) as Original[];
  }
  async syncBase(config:SyncConfig,sha?:string):Promise<Workbook|undefined>{
    if(!sha)return;
    const saved=await request((await this.transaction('state')).objectStore('state').get(syncBaseKey(config))) as StoredSyncBase|undefined;
    if(!saved||saved.sha!==sha)return;
    const book=await this.readStoredBook(saved.book);
    validateBook(book);return book;
  }
  async syncAttempt(config:SyncConfig):Promise<SyncAttempt|undefined>{
    const saved=await request((await this.transaction('state')).objectStore('state').get(syncAttemptKey(config))) as SyncAttempt|undefined;
    if(!saved)return;
    for(const receipt of [saved,...(saved.ancestor?[saved.ancestor]:[])]){
      if(typeof receipt.id!=='string'||!receipt.id||receipt.device!==undefined&&(typeof receipt.device!=='string'||!receipt.device))throw Error('Saved sync transfer receipt is damaged. Export a backup before reconnecting.');
      validateBook(receipt.book);
      if(receipt.input){
        validateBook(receipt.input.book);
        if(receipt.input.book.id!==receipt.book.id||receipt.input.sha!==undefined&&typeof receipt.input.sha!=='string')throw Error('Saved sync transfer input is damaged. Export a backup before reconnecting.');
      }
    }
    return saved;
  }
  async rememberSyncAttempt(config:SyncConfig,attempt:SyncAttempt):Promise<void>{
    const tx=(await this.transaction('state','readwrite')),done=complete(tx),store=tx.objectStore('state');
    store.put(attempt,syncAttemptKey(config));await done;
  }
  async acceptSync(expected:number,config:SyncConfig,result:SyncResult,book:Workbook,history?:UndoHistory,options?:{pendingLabel?:string}):Promise<LocalState>{
    book=clone(book);result=clone({...result,remote:undefined});history=history?clone(history):undefined;
    validateBook(book);if(result.confirmed)validateBook(result.confirmed);
    const tx=(await this.transaction(['state','originals','history'],'readwrite')),done=complete(tx),store=tx.objectStore('state');
    let saved:LocalState|undefined,failure:unknown;
    readState(store,previous=>{
      try{
        if(!previous||previous.version!==expected||JSON.stringify(previous.sync)!==JSON.stringify(config))throw Error('Another tab changed this workbook. Sync response was not applied; local edits retained.');
        assertDraftLogAdmission(previous.syncDraftLogRefusal);
        const acknowledged=new Set(result.acknowledged??[]),pending=previous.pending.filter(operation=>!acknowledged.has(operation.id));
        if(options?.pendingLabel)pending.push({id:uid(),label:options.pendingLabel,time:new Date().toISOString()});
        book=withDevicePreferences(book,previous.book);
        saved={...previous,version:expected+1,book,pending,remoteSha:result.sha,updated:new Date().toISOString()};
        if(result.confirmed)store.put({sha:result.sha,book:result.confirmed} satisfies SyncBase,syncBaseKey(config));
        tx.objectStore('history').put({id:uid(),label:'Before incoming sync changes',time:new Date().toISOString(),book:previous.book} satisfies Checkpoint);
        for(const original of result.originals??[])putOriginal(tx.objectStore('originals'),original);
        putPrimaryState(store,saved);resetJournal(store,saved);
        store.delete(navigationKey(book.id));
        if(history)store.put({version:saved.version,book:book.id,history},'undo');
        else store.delete('undo');
      }catch(error){failure=error;tx.abort();}
    },error=>{failure=error;tx.abort();});
    try{await done;}catch(error){throw failure??error;}return saved!;
  }
  async syncToken(config:SyncConfig):Promise<string|undefined>{
    const saved=await request((await this.transaction('state')).objectStore('state').get(syncCredentialKey)) as {config?:SyncConfig;token?:unknown}|undefined;
    if(!saved||!saved.config||!(['owner','repo','branch','path'] as const).every(field=>saved.config![field]===config[field]))return;
    if(typeof saved.token!=='string'||!saved.token)throw Error('Remembered sync credential is damaged. Reconnect private sync on this device.');
    return saved.token;
  }
  async rememberSyncToken(config?:SyncConfig,token?:string):Promise<void>{
    const tx=(await this.transaction('state','readwrite')),done=complete(tx),store=tx.objectStore('state');
    if(config&&token)store.put({config:clone(config),token},syncCredentialKey);
    else store.delete(syncCredentialKey);
    await done;
  }
  async forgetSyncToken(config:SyncConfig,token:string):Promise<void>{
    const tx=(await this.transaction('state','readwrite')),done=complete(tx),store=tx.objectStore('state');
    const credential=store.get(syncCredentialKey);
    credential.onsuccess=()=>{
      const saved=credential.result as {config?:SyncConfig;token?:unknown}|undefined;
      if(sameGitHubDestination(saved?.config,config)&&saved?.token===token)store.delete(syncCredentialKey);
    };
    await done;
  }
  async comparisonDeviceName():Promise<string|undefined>{
    const value=await request((await this.transaction('state')).objectStore('state').get('device:comparison-name')) as unknown;
    if(value!==undefined&&typeof value!=='string')throw Error('Saved device name is damaged. Enter it again before continuing.');
    return value;
  }
  async rememberComparisonDeviceName(name:string):Promise<void>{
    const tx=(await this.transaction('state','readwrite')),done=complete(tx);
    tx.objectStore('state').put(name,'device:comparison-name');await done;
  }
  async comparisonReview(id:string):Promise<import('./comparison-host').StoredComparisonReview|undefined>{
    const store=(await this.transaction('state')).objectStore('state');
    const [saved,view,refusal]=await Promise.all([
      request(store.get(`comparison:sources:${id}`)),
      request(store.get(`comparison:view:${id}`)),
      request(store.get(`comparison:refusal:${id}`)),
    ]) as [import('./comparison-host').StoredComparisonReview|undefined,import('./comparison-host').ComparisonReviewView|undefined,DraftLogRefusal|undefined];
    if(!saved)return;
    if(saved.semantics!==undefined&&saved.semantics!=='features-v1'||view?.semantics!==undefined&&view.semantics!=='features-v1'||saved.semantics&&view&&saved.semantics!==view.semantics)throw Error('This saved comparison uses an unsupported comparison version. Its sources, choices and workbook were not changed.');
    const draftLogRefusal=combineDraftLogRefusals(saved.draftLogRefusal,refusal);
    if(!Number.isInteger(saved.baseRevision)||!saved.left||typeof saved.left.label!=='string'||typeof saved.left.kind!=='string')throw Error('Saved comparison sources are damaged. Your workbook was not changed.');
    validateBook(saved.left.book);
    if(saved.right){validateBook(saved.right.book);if(typeof saved.right.kind!=='string'||typeof saved.right.label!=='string'||saved.right.book.id!==saved.left.book.id)throw Error('Saved comparison sources have invalid identities or labels.');}
    if(view){
      const validChoices=(choices:unknown)=>Array.isArray(choices)&&choices.every((choice:unknown)=>choice&&typeof choice==='object'&&'key'in choice&&typeof choice.key==='string'&&'side'in choice&&(choice.side==='left'||choice.side==='right'));
      if(!validChoices(view.choices)||!Array.isArray(view.history)||!view.history.every(validChoices)||!['all','value','structure'].includes(view.category)||!Number.isInteger(view.region)||typeof view.specific!=='string'||typeof view.context!=='string'||typeof view.firstCell!=='boolean'||typeof view.linked!=='boolean'||typeof view.choiceScope!=='string'||typeof view.keepScope!=='string'||!Array.isArray(view.latest)||!view.latest.every(side=>side==='left'||side==='right')||!view.uploads)throw Error('Saved comparison review is damaged. Your workbook was not changed.');
    }
    return{...saved,view,...(draftLogRefusal?{draftLogRefusal}:{})};
  }
  async saveComparisonReview(id:string,review:import('./comparison-host').StoredComparisonReview,sources:boolean):Promise<void>{
    const tx=(await this.transaction('state','readwrite')),done=complete(tx),store=tx.objectStore('state');
    let failure:unknown;
    const previous=sources?store.get(`comparison:sources:${id}`):undefined,marker=store.get(`comparison:refusal:${id}`);
    let remaining=sources?2:1;
    const save=()=>{
      if(--remaining)return;
      try{
        const draftLogRefusal=combineDraftLogRefusals(previous?.result?.draftLogRefusal,marker.result,review.draftLogRefusal);
        if(sources){
          const {view,draftLogRefusal:ignored,...copies}=review;
          store.put(copies,`comparison:sources:${id}`);
        }
        if(draftLogRefusal&&!syncEqual(marker.result,draftLogRefusal))store.put(draftLogRefusal,`comparison:refusal:${id}`);
        if(review.view)store.put(review.view,`comparison:view:${id}`);
        else store.delete(`comparison:view:${id}`);
      }catch(error){failure=error;tx.abort();}
    };
    if(previous)previous.onsuccess=save;
    marker.onsuccess=save;
    try{await done;}catch(error){throw failure??error;}
  }
  async assertComparisonAdmission(expected:number,draftLogRefusal?:DraftLogRefusal):Promise<void>{
    const current=await this.load();
    if(!current||current.version!==expected)throw Error('Another tab changed this workbook. Comparison was not applied.');
    assertDraftLogAdmission(current.syncDraftLogRefusal,draftLogRefusal);
  }
  async clearComparisonReview(id:string):Promise<void>{
    const tx=(await this.transaction('state','readwrite')),done=complete(tx),store=tx.objectStore('state');
    store.delete(`comparison:sources:${id}`);store.delete(`comparison:view:${id}`);store.delete(`comparison:refusal:${id}`);await done;
  }
  async syncRecheckHistory(book:string):Promise<{id:string;time:string}[]>{
    return await request((await this.transaction('state')).objectStore('state').get(`comparison:rechecks:${book}`))??[];
  }
  async preserveComparisonReview(book:string,id:string|undefined):Promise<void>{
    if(!id)return;
    const tx=(await this.transaction('state','readwrite')),done=complete(tx),store=tx.objectStore('state');
    const source=store.get(`comparison:sources:${id}`),history=store.get(`comparison:rechecks:${book}`);
    let remaining=2,failure:unknown;
    const ready=()=>{
      if(--remaining)return;
      try{
        if(!source.result)throw Error('The active comparison sources are unavailable. Preserve the review before replacing a whole copy.');
        const entries:{id:string;time:string}[]=history.result??[];
        if(!Array.isArray(entries)||entries.some(entry=>!entry||typeof entry.id!=='string'||typeof entry.time!=='string'))throw Error('The preserved-review index is damaged. Copy replacement was not started.');
        if(!entries.some(entry=>entry.id===id))store.put([...entries,{id,time:new Date().toISOString()}],`comparison:rechecks:${book}`);
      }catch(error){failure=error;tx.abort();}
    };
    source.onsuccess=ready;history.onsuccess=ready;
    try{await done;}catch(error){throw failure??error;}
  }
  async assertUndecidedComparisonReview(id:string):Promise<void>{
    const tx=(await this.transaction('state')),done=complete(tx),store=tx.objectStore('state');
    const source=store.getKey(`comparison:sources:${id}`),view=store.get(`comparison:view:${id}`);
    await done;
    if(source.result===undefined)throw Error('The saved comparison could not be found. Open the paused comparison before rechecking.');
    assertUndecidedReview({view:view.result});
  }
  async preserveSyncRecheckBackup(expected:LocalState,localBook=expected.book,photos:readonly PhotoBlob[]=[]):Promise<string>{
    const backup=await this.backupBlob({...expected,book:localBook},localBook,false,photos,true),id=uid();
    const tx=(await this.transaction(['state','history'],'readwrite')),done=complete(tx),store=tx.objectStore('state');
    let failure:unknown;
    const fail=(error:unknown)=>{failure=error;tx.abort();};
    readState(store,current=>{
      try{
        if(!current||!syncEqual(current,expected))throw Error('Another tab changed the paused workbook. Its recovery backup was not staged.');
        tx.objectStore('history').put({id,label:'Before paused sync recheck',time:new Date().toISOString(),book:localBook,backup} satisfies Checkpoint);
        store.put({book:expected.book.id,version:expected.version,revision:expected.book.revision},`comparison:backup:${id}`);
      }catch(error){fail(error);}
    },fail);
    try{await done;}catch(error){throw failure??error;}
    return id;
  }
  async stageSyncRecheck(preview:SyncRecheck):Promise<LocalState>{
    const {state:expected,previousId,previous,storedPrevious,reviewId,review,plan,backupId}=clone(preview);
    validateBook(review.left.book);validateBook(review.right!.book);
    const tx=(await this.transaction(['state','history','originals'],'readwrite')),done=complete(tx),store=tx.objectStore('state');
    let failure:unknown,saved:LocalState|undefined;
    const fail=(error:unknown)=>{failure=error;tx.abort();};
    readState(store,current=>{
      try{
        if(!current||!syncEqual(current,expected))throw Error('Another tab changed the paused workbook. Recheck was not staged.');
        const sources=store.get(`comparison:sources:${previousId}`),view=store.get(`comparison:view:${previousId}`),marker=store.get(`comparison:refusal:${previousId}`),history=store.get(`comparison:rechecks:${expected.book.id}`),attachments=tx.objectStore('originals').getAll();
        const backup=store.get(`comparison:backup:${backupId}`),checkpoint=tx.objectStore('history').getKey(backupId);
        let remaining=7;
        const stage=()=>{
          if(--remaining)return;
          try{
            if(checkpoint.result===undefined||backup.result?.book!==expected.book.id||backup.result?.version!==expected.version||backup.result?.revision!==expected.book.revision)throw Error('The full pre-recheck backup is unavailable for this saved workbook. The original review remains unchanged.');
            const reviewRefusal=combineDraftLogRefusals(sources.result?.draftLogRefusal,marker.result);
            const existing=sources.result?{...sources.result,view:view.result,...(reviewRefusal?{draftLogRefusal:reviewRefusal}:{})}:undefined;
            assertUndecidedReview(existing);
            if(!syncEqual(existing,storedPrevious))throw Error('The original comparison changed during recheck. Its sources and decisions were retained.');
            const originals=new Map((attachments.result as Original[]).map(original=>[original.id,original]));
            for(const original of plan.originals){
              const prior=originals.get(original.id);
              if(prior&&originalsConflict(prior,original))throw Error('An original attachment changed during recheck. Both sources were retained; nothing was applied.');
            }
            const time=new Date().toISOString(),putReview=(id:string,snapshot:import('./comparison-host').StoredComparisonReview)=>{
              const {view,draftLogRefusal,...copies}=snapshot;store.put(copies,`comparison:sources:${id}`);
              if(draftLogRefusal)store.put(draftLogRefusal,`comparison:refusal:${id}`);
              if(view)store.put(view,`comparison:view:${id}`);
            };
            if(!existing)putReview(previousId,previous);
            putReview(reviewId,review);
            store.put([...(history.result??[]),{id:previousId,time}],`comparison:rechecks:${expected.book.id}`);
            const checkpoints=tx.objectStore('history');
            checkpoints.put({id:uid(),label:'Paused review left source - before recheck',time,book:previous.left.book} satisfies Checkpoint);
            if(previous.right)checkpoints.put({id:uid(),label:'Paused review right source - before recheck',time,book:previous.right.book} satisfies Checkpoint);
            checkpoints.put({id:uid(),label:'GitHub source - paused sync recheck',time,book:plan.originalRemote} satisfies Checkpoint);
            for(const original of plan.originals)putOriginal(tx.objectStore('originals'),original);
            const draftLogRefusal=combineDraftLogRefusals(current.syncDraftLogRefusal,review.draftLogRefusal,plan.draftLogRefusal);
            saved=current;
            if(!current.syncPaused||!current.syncReview||draftLogRefusal&&!syncEqual(draftLogRefusal,current.syncDraftLogRefusal)){
              saved={...current,version:current.version+1,syncPaused:true,syncReview:true,...(draftLogRefusal?{syncDraftLogRefusal:draftLogRefusal}:{})};
              putPrimaryState(store,saved);resetJournal(store,saved);
              carryUndoVersion(store,current.version,saved.version,current.book.id,fail);
            }
          }catch(error){fail(error);}
        };
        sources.onsuccess=stage;view.onsuccess=stage;marker.onsuccess=stage;history.onsuccess=stage;attachments.onsuccess=stage;backup.onsuccess=stage;checkpoint.onsuccess=stage;
      }catch(error){fail(error);}
    },fail);
    try{await done;}catch(error){throw failure??error;}return saved!;
  }
  async undoHistory(version:number,book:string):Promise<UndoHistory|undefined>{
    const saved=await request((await this.transaction('state')).objectStore('state').get('undo')) as {version:number;book:string;history:UndoHistory}|undefined;
    if(!saved||saved.version!==version||saved.book!==book)return;
    if(!saved.history||!Array.isArray(saved.history.undo)||!Array.isArray(saved.history.redo))throw Error('Saved undo history is damaged. Export a backup before continuing.');
    validateCommittedTextHistory(saved.history);
    return saved.history;
  }
  async saveUndoNavigation(bookId:string,version:number,navigationVersion:number,history:UndoHistory):Promise<number>{
    if(!bookId||!Number.isSafeInteger(version)||version<0||!Number.isSafeInteger(navigationVersion)||navigationVersion<0||navigationVersion>=Number.MAX_SAFE_INTEGER||!history||!Array.isArray(history.undo)||!Array.isArray(history.redo)){
      throw Error('Invalid text history navigation.');
    }
    validateCommittedTextHistory(history);
    if((history.navigationVersion??0)!==navigationVersion)throw Error('Text history does not match its navigation version.');
    const snapshot=clone({...history,navigationVersion:navigationVersion+1});
    const tx=(await this.transaction('state','readwrite')),done=complete(tx),store=tx.objectStore('state');
    let failure:unknown;
    const fail=(error:unknown)=>{failure=error;tx.abort();};
    const saved=store.get('undo'),head=store.get(journalHeadKey);
    const write=(savedBook:string|undefined,savedVersion:number|undefined)=>{
      try{
        const undo=saved.result as {version:number;book:string;history:UndoHistory}|undefined;
        if(savedBook!==bookId||savedVersion!==version||undo&&(undo.book!==bookId||undo.version!==version)){
          throw Error('The saved workbook changed. Its text history navigation was not overwritten.');
        }
        if(undo){
          if(!undo.history||!Array.isArray(undo.history.undo)||!Array.isArray(undo.history.redo))throw Error('Saved undo history is damaged. Export a backup before continuing.');
          validateCommittedTextHistory(undo.history);
        }
        if((undo?.history.navigationVersion??0)!==navigationVersion)throw Error('Another tab changed text history. Its navigation was not overwritten.');
        store.put({book:bookId,version,history:snapshot},'undo');
      }catch(error){fail(error);}
    };
    let remaining=2;
    const ready=()=>{
      if(--remaining)return;
      try{
        const journal=head.result as JournalHead|undefined;
        if(journal){validateHead(journal);write(journal.book,journal.state.version);}
        else{
          const current=store.get('current');
          current.onsuccess=()=>{
            try{
              const state=readPrimaryState(current.result);
              write(state?.book?.id,state?.version);
            }catch(error){fail(error);}
          };
        }
      }catch(error){fail(error);}
    };
    saved.onsuccess=ready;head.onsuccess=ready;
    try{await done;}catch(error){throw failure??error;}
    return snapshot.navigationVersion;
  }
  async save(book: Workbook, expected: number, label: string, checkpoint = false, original?: {id:string;name:string;data:string}, options?:{localOnly?:boolean;recoveryArchive?:string|Blob;recoveryBook?:Workbook;publishedSnapshot?:string;originals?:Backup['originals'];undoHistory?:UndoHistory;comparisonSync?:{config:SyncConfig;sha:string};pauseSync?:boolean;photos?:PhotoBlob[];comparisonApply?:boolean}): Promise<LocalState> {
    const snapshot=clone(book),publishedOriginals=options?.originals===undefined?undefined:clone(options.originals);
    const recoveryBook=options?.recoveryBook===undefined?undefined:clone(options.recoveryBook);
    if(recoveryBook)validateBook(recoveryBook);
    if(publishedOriginals){
      if(original)throw Error('Use one original archive manifest for this save. Nothing was replaced.');
      validateOriginals(snapshot,publishedOriginals);validateFullBackupOriginalBytes(publishedOriginals);
    }
    const attachments=await this.verifiedPhotos(options?.photos??[]);
    const tx = (await this.transaction(attachments.length?['state','history','originals','photos']:['state','history','originals'],'readwrite')), done = complete(tx);
    const store = tx.objectStore('state');
    let result: LocalState | undefined, conflict = false, failure:unknown,published:StoredLocalState|undefined;
    this.writePhotos(tx,attachments,error=>{failure=error;tx.abort();});
    const navigation=store.get(navigationKey(snapshot.id));
    readState(store,previous=>{
      try{
      if ((previous?.version ?? 0) !== expected) { conflict = true; tx.abort(); return; }
      if(options?.comparisonApply)assertDraftLogAdmission(previous?.syncDraftLogRefusal);
      result = { ...previous, book: snapshot, version: expected+1,
        pending: [...previous?.pending ?? [], {id:uid(),label,time:new Date().toISOString()}], updated:new Date().toISOString() };
      result=withNavigation(result,navigation.result);
      if(previous){
        const priorNavigation=store.get(navigationKey(previous.book.id));
        priorNavigation.onsuccess=()=>{try{if(priorNavigation.result)store.put({...priorNavigation.result,pending:[]},navigationKey(previous.book.id));}catch(e){failure=e;tx.abort();}};
      }
      if(navigation.result)store.put({...navigation.result,pending:[]},navigationKey(snapshot.id));
      if(options?.localOnly){delete result.sync;delete result.remoteSha;store.delete(syncCredentialKey);}
      if(options?.localOnly&&options.publishedSnapshot){delete result.syncPaused;delete result.syncReview;delete result.syncDraftLogRefusal;}
      if(options?.comparisonSync){
        result.sync=clone(options.comparisonSync.config);result.remoteSha=options.comparisonSync.sha;
        result.syncPaused=false;
        result.syncReview=false;
        if(JSON.stringify(previous?.sync)!==JSON.stringify(result.sync))store.delete(syncCredentialKey);
      }
      if(options?.pauseSync){result.syncPaused=true;result.syncReview=false;}
      if(options?.publishedSnapshot)result.publishedSnapshot=options.publishedSnapshot;
      if(recoveryBook&&previous&&recoveryBook.id!==previous.book.id)throw Error('The local workbook changed before recovery was saved.');
      if (checkpoint && previous) tx.objectStore('history').put({id:uid(),label:`Before ${label}`,time:new Date().toISOString(),book:recoveryBook??previous.book,...(options?.recoveryArchive?{backup:options.recoveryArchive}:{})} satisfies Checkpoint);
      if (original) putOriginal(tx.objectStore('originals'),original);
      for(const archived of publishedOriginals??[]){
        const originals=tx.objectStore('originals'),existing=originals.get(archived.id);
        existing.onsuccess=()=>{try{
          if(existing.result&&originalsConflict(existing.result,archived))throw Error('Published original archive conflicts with an existing recovery original. Nothing was replaced.');
          putOriginal(originals,archived);
        }catch(error){failure=error;tx.abort();}};
      }
      if(options?.publishedSnapshot)validateBook(result.book);
      published=putPrimaryState(store,result);
      resetJournal(store,result);
      if(options?.undoHistory)store.put({version:result.version,book:result.book.id,history:clone(options.undoHistory)},'undo');else store.delete('undo');
      }catch(e){failure=e;tx.abort();}
    },e=>{failure=e;tx.abort();});
    try { await done; } catch (e) { if (conflict) throw Error('Another tab changed this workbook. Your edits are still in memory. Download a backup before reloading.'); throw failure??e; }
    if(options?.publishedSnapshot&&published&&'format'in published.book){
      const {book,...metadata}=result!;
      this.validatedPrimary={
        stored:primarySnapshot(published),head:{state:clone(metadata),book:book.id,schema:book.schema,revision:book.revision,baseVersion:result!.version,count:0},records:[],
        metadata:clone(metadata),preferences:primaryPreferences(book),
      };
    }
    return result!;
  }
  async syncMetadata(expected:number,change:{sha?:string;acknowledged?:string[];paused?:boolean;review?:boolean;clearConflict?:boolean;confirmed?:Workbook;originals?:Original[];draftLogRefusal?:DraftLogRefusal;wholeCopyResolved?:true}):Promise<Omit<LocalState,'book'>>{
    const tx=(await this.transaction(['state','originals'],'readwrite')),done=complete(tx),store=tx.objectStore('state');
    let result:Omit<LocalState,'book'>|undefined,failure:unknown;
    const update=(state:Omit<LocalState,'book'>,write:(metadata:Omit<LocalState,'book'>)=>void)=>{
      if(state.version!==expected)throw Error('Another tab changed this workbook. Sync acknowledgement was not applied; local edits retained.');
      if(change.confirmed&&change.sha&&state.sync)store.put({sha:change.sha,book:change.confirmed} satisfies SyncBase,syncBaseKey(state.sync));
      for(const original of change.originals??[])putOriginal(tx.objectStore('originals'),original);
      if(change.clearConflict&&state.sync)store.delete(syncConflictKey(state.sync));
      const acknowledged=new Set(change.acknowledged??[]);
      result={...state,version:expected+1,pending:state.pending.filter(operation=>!acknowledged.has(operation.id)),
        ...(change.sha!==undefined?{remoteSha:change.sha}:{}),...(change.paused!==undefined?{syncPaused:change.paused}:{}),...(change.review!==undefined?{syncReview:change.review}:{})};
      const draftLogRefusal=combineDraftLogRefusals(state.syncDraftLogRefusal,change.draftLogRefusal);
      if(change.wholeCopyResolved){result.syncDraftLogRefusal=undefined;if(state.sync)store.delete(syncConflictKey(state.sync));}
      else if(draftLogRefusal)Object.assign(result,{syncDraftLogRefusal:draftLogRefusal,syncPaused:true,syncReview:true});
      write(result);
      const history=store.get('undo');
      history.onsuccess=()=>{const saved=history.result as {version:number}|undefined;if(saved?.version===expected)store.put({...saved,version:result!.version},'undo');};
    };
    const head=store.get(journalHeadKey);
    head.onsuccess=()=>{
      try{
        if(head.result){
          const saved=head.result as JournalHead;validateHead(saved);
          update(saved.state,state=>{
            store.put({version:state.version,book:saved.book,revision:saved.revision,forward:[{patch:[]}]} satisfies JournalEntry,journalKey(state.version));
            store.put({...saved,state,count:saved.count+1},journalHeadKey);
          });
        }
        else{
          const current=store.get('current');
          current.onsuccess=()=>{try{
            if(!current.result)throw Error('Saved workbook is missing.');
            const {book,...metadata}=current.result as StoredLocalState;
            update(metadata,state=>store.put({...state,book} satisfies StoredLocalState,'current'));
          }catch(error){failure=error;tx.abort();}};
        }
      }catch(error){failure=error;tx.abort();}
    };
    try{await done;}catch(error){throw failure??error;}return result!;
  }
  async metadata(expected: number, change: (state: LocalState) => LocalState): Promise<LocalState> {
    const tx = (await this.transaction('state','readwrite')), done = complete(tx), store = tx.objectStore('state');
    let result: LocalState, conflict = false,failure:unknown;
    readState(store,previous=>{
      if (!previous||previous.version !== expected) { conflict = true; tx.abort(); return; }
      const navigation=store.get(navigationKey(previous.book.id));
      navigation.onsuccess=()=>{
      try{
      const state=previous;
      result = { ...change(state), version:expected+1 };validateBook(result.book);if(result.syncDraftLogRefusal!==undefined)validateDraftLogRefusal(result.syncDraftLogRefusal);putPrimaryState(store,result);resetJournal(store,result);
      if(navigation.result)store.put({...navigation.result,pending:[]},navigationKey(previous.book.id));
      const history=store.get('undo');
      history.onsuccess=()=>{
        try{
        const saved=history.result as {version:number;book:string;history:UndoHistory}|undefined;
        if(saved?.version===expected&&(state.book===result.book||JSON.stringify(state.book)===JSON.stringify(result.book)))store.put({...saved,version:result.version},'undo');
        else store.delete('undo');
        }catch(e){failure=e;tx.abort();}
      };
      }catch(e){failure=e;tx.abort();}
      };
    },e=>{failure=e;tx.abort();});
    try { await done; } catch (e) { if (conflict) throw Error('Workbook changed during this operation. Retry after saving.'); throw failure??e; }
    return result!;
  }
  async checkpoint(label: string, book: Workbook, originals:Original[]=[],exact=false,conflict?:{config:SyncConfig;sha:string;local?:Workbook;draftLogRefusal?:DraftLogRefusal}): Promise<void> {
    book=clone(book);originals=clone(originals);conflict=conflict?clone(conflict):undefined;
    const tx = (await this.transaction(['state','history','originals'],'readwrite')), done = complete(tx),store=tx.objectStore('state');
    let failure:unknown;
    readState(store,(state,head)=>{
      const navigation=store.get(navigationKey(book.id));
      navigation.onsuccess=()=>{
        try{
          const current=!exact&&head?.count&&state?.book.id===book.id&&book.revision<=head.revision?state.book:book;
          const snapshot=exact?current:withNavigation({book:current,pending:[],version:0,updated:''},navigation.result).book;
          const id=uid();
          tx.objectStore('history').put({ id, label, time:new Date().toISOString(), book:snapshot } satisfies Checkpoint);
          if(conflict){
            const draftLogRefusal=combineDraftLogRefusals(state?.syncDraftLogRefusal,conflict.draftLogRefusal);
            store.put({id,sha:conflict.sha,...(conflict.local?{local:conflict.local}:{}),...(draftLogRefusal?{draftLogRefusal}:{})},syncConflictKey(conflict.config));
          }
          for(const original of originals)putOriginal(tx.objectStore('originals'),original);
        }catch(e){failure=e;tx.abort();}
      };
    },e=>{failure=e;tx.abort();});
    try{await done;}catch(e){throw failure??e;}
  }
  async historyEntries():Promise<CheckpointEntry[]>{
    const store=(await this.transaction('history')).objectStore('history');
    return new Promise((resolve,reject)=>{
      const entries:CheckpointEntry[]=[],request=store.openCursor();
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const cursor=request.result;
        if(!cursor){resolve(entries.sort((a,b)=>b.time.localeCompare(a.time)));return;}
        const record=cursor.value as StoredCheckpoint;
        if(typeof record.id!=='string'||typeof record.label!=='string'||typeof record.time!=='string'){
          reject(Error('Recovery checkpoint metadata is damaged. Nothing was replaced.'));return;
        }
        entries.push({id:record.id,label:record.label,time:record.time,...(record.backup!==undefined?{backup:record.backup}:{})});
        cursor.continue();
      };
    });
  }
  async readCheckpoint(id:string):Promise<Checkpoint|undefined>{
    const record=await request((await this.transaction('history')).objectStore('history').get(id)) as StoredCheckpoint|undefined;
    return record?{...record,book:await this.readStoredBook(record.book)}:undefined;
  }
  async history(): Promise<Checkpoint[]> {
    const records=(await request((await this.transaction('history')).objectStore('history').getAll()) as StoredCheckpoint[]).sort((a,b)=>b.time.localeCompare(a.time));
    const result:Checkpoint[]=[];
    for(const record of records)result.push({...record,book:await this.readStoredBook(record.book)});
    return result;
  }
  private async readStoredBook(book:Workbook|PackedPrimaryBook):Promise<Workbook>{
    if(!('format'in book))return book;
    if(book.format!=='fnt-primary-book-v1'||typeof book.payload!=='string')throw Error('Unsupported saved workbook encoding. Nothing was replaced.');
    const decoded=await runSyncCodec({kind:'primary-unpack',value:book.payload});
    return readPrimaryState({book,version:0,pending:[],updated:''},()=>decoded)!.book;
  }
  async syncConflict(config:SyncConfig):Promise<{book:Workbook;sha:string;local?:Workbook;draftLogRefusal?:DraftLogRefusal}|undefined>{
    const tx=(await this.transaction(['state','history'])),done=complete(tx),pointer=tx.objectStore('state').get(syncConflictKey(config));
    let result:{book:Workbook;sha:string;local?:Workbook;draftLogRefusal?:DraftLogRefusal}|undefined,failure:unknown;
    pointer.onsuccess=()=>{
      if(!pointer.result)return;
      const saved=pointer.result as {id:string;sha:string;local?:Workbook;draftLogRefusal?:DraftLogRefusal};
      if(typeof saved.id!=='string'||typeof saved.sha!=='string'||!saved.sha){failure=Error('Saved sync conflict metadata is damaged. Use Recovery before continuing.');tx.abort();return;}
      const checkpoint=tx.objectStore('history').get(saved.id);
      checkpoint.onsuccess=()=>{
        try{
          const record=checkpoint.result as Checkpoint|undefined;
          if(!record||record.label!=='Remote conflict - not applied')throw Error('Saved sync conflict copy is unavailable. Use Recovery before continuing.');
          validateBook(record.book);if(saved.local)validateBook(saved.local);
          if(saved.draftLogRefusal!==undefined)validateDraftLogRefusal(saved.draftLogRefusal);
          result={book:record.book,sha:saved.sha,...(saved.local?{local:saved.local}:{}),...(saved.draftLogRefusal?{draftLogRefusal:saved.draftLogRefusal}:{})};
        }catch(error){failure=error;tx.abort();}
      };
    };
    try{await done;}catch(error){throw failure??error;}return result;
  }
  private async backupParts(state:LocalState,additionalPhotos:readonly PhotoBlob[]=[],exact=false):Promise<{archive:Backup;photos:PhotoBlob[]}>{
    if(exact){state=clone(state);additionalPhotos=clone([...additionalPhotos]);}
    const tx=(await this.transaction(['state','originals','photos'])),done=complete(tx),store=tx.objectStore('state'),originals=tx.objectStore('originals').getAll(),photos=tx.objectStore('photos').getAll();
    let result:Backup|undefined,failure:unknown;
    if(!exact)readState(store,(current,head)=>{
      const navigation=store.get(navigationKey(state.book.id));
      navigation.onsuccess=()=>{
        try{
          // Historical and unsaved snapshots remain independent of the durable current view.
          const snapshot=head?.count&&current?.book.id===state.book.id&&current.version===state.version&&state.book.revision<=head.revision?current:state;
          result={format:'fnt-backup',version:1,state:clone(withNavigation(snapshot,navigation.result)),originals:originals.result};
        }catch(e){failure=e;tx.abort();}
      };
    },e=>{failure=e;tx.abort();});
    try{await done;}catch(e){throw failure??e;}
    if(exact)result={format:'fnt-backup',version:1,state,originals:originals.result};
    const required=referencedPhotoIds(result!.state.book),all=new Map([...(photos.result as PhotoBlob[]),...additionalPhotos].map(photo=>[photo.id,photo])),available=[...all.values()].filter(photo=>required.has(photo.id)),found=new Set(available.map(photo=>photo.id));
    if(required.size)result!.missingPhotos=[...required].filter(id=>!found.has(id));
    return{archive:result!,photos:available};
  }
  async backup(state: LocalState,additionalPhotos:readonly PhotoBlob[]=[],options?:{exact?:boolean;omitOriginals?:boolean}): Promise<Backup> {
    const exact=options?.exact===true,omitOriginals=options?.omitOriginals===true,{archive:snapshot,photos}=await this.backupParts(state,additionalPhotos,exact),archive=omitOriginals?omitBackupOriginals(snapshot):snapshot;
    if(archive.missingPhotos)archive.photos=await encodePhotoArchives(photos);
    if(exact)validateBackup(archive);
    return archive;
  }
  async backupBlob(state:LocalState,validationBook=state.book,requirePhotos=false,additionalPhotos:readonly PhotoBlob[]=[],exactSnapshot=false):Promise<Blob>{
    return(await this.backupArchive(state,validationBook,requirePhotos,false,additionalPhotos,exactSnapshot)).blob;
  }
  async fullBackupArchive(state:LocalState,allowMissingPhotos=false):Promise<BackupArchive>{
    return this.backupArchive(state,state.book,!allowMissingPhotos,true);
  }
  private async backupArchive(state:LocalState,validationBook:Workbook,requirePhotos:boolean,omitOriginals=false,additionalPhotos:readonly PhotoBlob[]=[],exactSnapshot=false):Promise<BackupArchive>{
    if(exactSnapshot)return this.exactBackupArchive(state,validationBook,requirePhotos,omitOriginals,additionalPhotos);
    const snapshot=await this.backupParts(state,additionalPhotos,exactSnapshot),archive=omitOriginals?omitBackupOriginals(snapshot.archive):snapshot.archive,photos=snapshot.photos;
    validateBackup({...archive,state:{...archive.state,book:validationBook}});
    if(requirePhotos&&archive.missingPhotos?.length)throw Error(omitOriginals?'Local photo originals are missing. Retrieve them from your private gallery, another device or a complete backup before continuing.':'Local photo originals are missing. Recheck retained the paused review; retrieve a complete photo backup before applying changes.');
    const validatePhoto=backupPhotoValidator(validationBook,archive.missingPhotos);
    const encoder=new ArchiveEncoder();
    const blobParts:BlobPart[]=['{"format":"fnt-backup","version":1,"state":',encoder.partsBlob(encoder.stateParts(archive.state)),',"originals":',new Blob([encoder.stringify(archive.originals)]),',"photos":['];
    for(const [index,photo]of photos.entries()){
      const [encoded]=await encodePhotoArchives([photo]);
      validatePhotoArchives([encoded]);validatePhoto(encoded);
      if(index)blobParts.push(',');
      blobParts.push(new Blob([JSON.stringify(encoded)]));
    }
    blobParts.push(']');
    if(archive.missingPhotos)blobParts.push(',"missingPhotos":',JSON.stringify(archive.missingPhotos));
    blobParts.push('}');
    const blob=encoder.finishBlob(blobParts);
    return{blob,workbook:{id:archive.state.book.id,title:archive.state.book.title},originals:archive.originals.filter(original=>!original.omitted).length,photos:photos.length,...(archive.missingPhotos?.length?{missingPhotos:archive.missingPhotos}:{})};
  }
  private async exactBackupArchive(state:LocalState,validationBook:Workbook,requirePhotos:boolean,omitOriginals:boolean,additionalPhotos:readonly PhotoBlob[]):Promise<BackupArchive>{
    const placeholder=omitBackupOriginals({format:'fnt-backup',version:1,state,originals:[]});
    validateBackup({...placeholder,state:{...state,book:validationBook}});
    const required=referencedPhotoIds(state.book),pending=clone([...additionalPhotos]);
    const metadata=clone({
      id:state.book.id,title:state.book.title,importReport:validationBook.importReport,references:validationBook.references,
      foodCapture:{photos:validationBook.foodCapture?.photos??[]},
    });
    const encoder=new ArchiveEncoder(),body=encoder.partsBlob(encoder.stateParts(state)),header=encoder.header();
    const tx=await this.transaction(['state','originals','photos']),done=complete(tx);
    const originalsRequest=tx.objectStore('originals').getAll(),photosRequest=tx.objectStore('photos').getAll();
    await done;
    const originals=omitOriginals?omitBackupOriginals({...placeholder,originals:originalsRequest.result}).originals:originalsRequest.result as Original[];
    validateOriginals(metadata,originals);
    const available=new Map([...(photosRequest.result as PhotoBlob[]),...pending].map(photo=>[photo.id,photo]));
    const photos=[...available.values()].filter(photo=>required.has(photo.id)),found=new Set(photos.map(photo=>photo.id));
    const missing=[...required].filter(id=>!found.has(id));
    if(requirePhotos&&missing.length)throw Error(omitOriginals?'Local photo originals are missing. Retrieve them from your private gallery, another device or a complete backup before continuing.':'Local photo originals are missing. Recheck retained the paused review; retrieve a complete photo backup before applying changes.');
    const validatePhoto=backupPhotoValidator(metadata,missing);
    const parts:BlobPart[]=['{"format":"fnt-backup","version":1,"state":',body,',"originals":',new Blob([encoder.stringify(originals)]),',"photos":['];
    for(const [index,photo]of photos.entries()){
      const [encoded]=await encodePhotoArchives([photo]);
      validatePhotoArchives([encoded]);validatePhoto(encoded);
      if(index)parts.push(',');
      parts.push(new Blob([JSON.stringify(encoded)]));
    }
    parts.push(']');
    if(required.size)parts.push(',"missingPhotos":',JSON.stringify(missing));
    parts.push('}');
    return{blob:encoder.finishBlob(parts,header),workbook:{id:metadata.id,title:metadata.title},originals:originals.filter((original:Original)=>!original.omitted).length,photos:photos.length,...(missing.length?{missingPhotos:missing}:{})};
  }
  async restore(backup: Backup, expected: number): Promise<LocalState> {
    validateBackup(backup);
    const photos=await decodePhotoArchives(backup.photos??[]);
    const previous=await this.load();
    if(!previous||previous.version!==expected)throw Error('Another tab changed this workbook. Restore cancelled.');
    const recovery=stringifyArchive(await this.backup(previous));
    const tx = (await this.transaction(['state','history','originals','photos'],'readwrite')), done = complete(tx), store = tx.objectStore('state');
    let result: LocalState, conflict = false,failure:unknown;
    readState(store,previous=>{
      try{
      if (!previous||previous.version !== expected) { conflict = true; tx.abort(); return; }
      tx.objectStore('history').put({id:uid(),label:'Before backup restore',time:new Date().toISOString(),book:previous.book,backup:recovery} satisfies Checkpoint);
      for (const original of backup.originals) putOriginal(tx.objectStore('originals'),original);
      for(const photo of photos){
        const target=tx.objectStore('photos'),existing=target.get(photo.id);
        existing.onsuccess=()=>{
          if(existing.result&&existing.result.digest!==photo.digest){failure=Error('Restored photo identity conflicts with an existing recovery photo. Restore cancelled.');tx.abort();}
          else target.put(photo);
        };
      }
      result = { ...previous, book:clone(backup.state.book), version:expected+1, updated:new Date().toISOString(),
        pending:[...new Map([...previous.pending,...backup.state.pending].map(p=>[p.id,p])).values(), {id:uid(),label:'Restore backup',time:new Date().toISOString()}] };
      if(backup.state.syncDraftLogRefusal)result.syncDraftLogRefusal=clone(backup.state.syncDraftLogRefusal);
      delete result.sync;delete result.remoteSha;
      store.delete(syncCredentialKey);
      putPrimaryState(store,result);
      resetJournal(store,result);
      store.delete(navigationKey(previous.book.id));store.delete(navigationKey(result.book.id));
      store.delete('undo');
      }catch(e){failure=e;tx.abort();}
    },e=>{failure=e;tx.abort();});
    try { await done; } catch (e) { if (conflict) throw Error('Another tab changed the workbook. Restore cancelled.'); throw failure??e; }
    return result!;
  }
  close(): void {
    if(this.closed)return;
    this.closed=true;this.db.close();
    const admitted=[...this.pendingRecoveryWrites];
    if(admitted.length)void Promise.all(admitted).then(()=>this.recovery.close());
    else this.recovery.close();
  }
}
export function encode64(text: string): string {
  const bytes = new TextEncoder().encode(text); let binary = '';
  for (let i=0;i<bytes.length;i+=32768) binary += String.fromCharCode(...bytes.subarray(i,i+32768));
  return btoa(binary);
}
export const decode64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')), c => c.charCodeAt(0)));
export class SyncConflict extends Error {
  confirmed?:SyncResult;
  constructor(public remote: Workbook, public sha: string,public originals:Original[]=[],public local?:Workbook,public base?:Workbook,public originalRemote:Workbook=remote,public conflicts:string[]=[],public draftLogRefusal?:DraftLogRefusal) { super(draftLogRefusal?draftLogRefusalMessage:'Concurrent incompatible changes found. Both versions are preserved in recovery. Review the conflicting changes before syncing.'); }
}
export class SyncPaused extends Error {}
export interface SyncPlan{sha:string;local:Workbook;remote:Workbook;originalRemote:Workbook;originals:Original[];conflicts:string[];base?:Workbook;draftLogRefusal?:DraftLogRefusal}
export interface SyncResult{sha:string;remote?:Workbook;confirmed?:Workbook;originals?:Original[];readPath?:string;acknowledged?:string[];plan?:SyncPlan}
function requireFileRevision(sha:unknown):string{
  if(typeof sha!=='string'||!sha)throw Error('GitHub did not return a file revision. Nothing overwritten.');
  return sha;
}
function privateWorkbookBackup(source:PrivateWorkbookSource):Blob{
  const {config,sha,book,originals}=source;
  validateSyncConfig(config);requireFileRevision(sha);validateBook(book);validateOriginals(book,originals);
  const snapshot:Backup={format:'fnt-backup',version:1,state:{book,version:0,pending:[],updated:new Date().toISOString(),sync:config,remoteSha:sha,syncPaused:true},originals};
  const missing=[...referencedPhotoIds(book)];if(missing.length)snapshot.missingPhotos=missing;
  validateBackup(snapshot);
  return new Blob([new ArchiveEncoder().stringify(snapshot)],{type:'application/json'});
}
async function readSyncFile(client:PrivateGitHubClient,tryRenamed:boolean):Promise<{response:Response;readPath:string}>{
  let readPath=client.config.path,response=await client.request(client.contentURL(readPath),{headers:client.headers,cache:'no-store',redirect:'error'});
  if(tryRenamed&&response.status===404){
    const renamed=githubFormDefaults(client.config).path;
    if(renamed!==readPath){
      readPath=renamed;
      response=await client.request(client.contentURL(readPath),{headers:client.headers,cache:'no-store',redirect:'error'});
    }
  }
  return{response,readPath};
}
interface SyncFileData{sha:string;content:string;encoding?:string;size?:number}
async function decodeSyncFile(client:PrivateGitHubClient,sha:string,data:SyncFileData):Promise<{remote:Workbook;originals:Original[];operations:string[];receipts:Record<string,string>}>{
  if(data.encoding==='none'||(!data.content&&data.size)){
    const response=await client.request(`${client.root}/git/blobs/${encodeURIComponent(sha)}`,{headers:{...client.headers,Accept:'application/vnd.github.raw+json'},cache:'no-store',redirect:'error'});
    if(!response.ok)throw Error(`Cannot read larger remote workbook (${response.status}). Nothing overwritten.`);
    const blob=await readGitHubBlob(response);
    return validatedSyncEnvelope(await runSyncCodec({kind:'unpack-blob',blob,sha}) as SyncEnvelope);
  }
  if(typeof data.content!=='string')throw Error('GitHub did not return file content. Nothing overwritten.');
  return validatedSyncEnvelope(await runSyncCodec({kind:'unpack',value:data.content}) as SyncEnvelope);
}
interface SyncEnvelope{format:string;book:Workbook;operations:string[];originals?:Original[];receipts?:Record<string,string>}
function validatedSyncEnvelope(envelope:SyncEnvelope):{remote:Workbook;originals:Original[];operations:string[];receipts:Record<string,string>}{
  if(!envelope||envelope.format!=='fnt-sync-v1')throw Error('Remote file is not an Fnt sync file. Nothing overwritten.');
  const remote=envelope.book,originals=envelope.originals??[];
  validateOriginals(remote,originals);
  const operations=Array.isArray(envelope.operations)?envelope.operations.filter((id):id is string=>typeof id==='string'):[],receipts=envelope.receipts;
  if(receipts!==undefined&&(!receipts||typeof receipts!=='object'||Array.isArray(receipts)||Object.entries(receipts).some(([device,id])=>!device||typeof id!=='string'||!id)))throw Error('Remote sync transfer receipts are invalid. Local edits retained.');
  return{remote,originals,operations,receipts:receipts??{}};
}
export async function readPrivateWorkbookRevision(client:PrivateGitHubClient,sha:string):Promise<PrivateWorkbookSource>{
  if(!/^[a-f0-9]{40}$/i.test(sha))throw Error('The saved GitHub workbook revision is invalid. Nothing was restored.');
  const response=await client.request(`${client.root}/git/blobs/${sha}`,{headers:{...client.headers,Accept:'application/vnd.github.raw+json'},cache:'no-store',redirect:'error'});
  if(!response.ok)throw Error(`Cannot read saved GitHub workbook (${response.status}). Nothing was restored.`);
  const blob=await readGitHubBlob(response);
  const decoded=validatedSyncEnvelope(await runSyncCodec({kind:'unpack-blob',blob,sha}) as SyncEnvelope);
  return{config:clone(client.config),sha,book:decoded.remote,originals:decoded.originals};
}
export async function readPrivateWorkbook(config:SyncConfig,token:string,fetcher:typeof fetch=fetch):Promise<PrivateWorkbookSource>{
  return withPrivateGitHub(clone(config),token,fetcher,async client=>{
    const {response,readPath}=await readSyncFile(client,true);
    if(response.status===404)throw Error(`No saved GitHub workbook exists at ${readPath}. Check the private repository, branch and path. Nothing was created or uploaded.`);
    if(!response.ok)throw Error(`Cannot read private workbook (${response.status}). Nothing was saved or uploaded.`);
    const data=await response.json() as SyncFileData,sha=requireFileRevision(data.sha),decoded=await decodeSyncFile(client,sha,data);
    return{config:{...client.config,path:readPath},sha,book:decoded.remote,originals:decoded.originals};
  });
}
export function compactPrivateSyncEnvelope(value:unknown):Omit<PackedPrivateWorkbookSource,'config'|'sha'>{
  if(!value||typeof value!=='object'||!('book'in value))throw Error('Remote file is not an Fnt sync file. Nothing overwritten.');
  validateBook(value.book);
  const {remote:book,originals}=validatedSyncEnvelope(value as SyncEnvelope);
  return{
    book:clone({schema:book.schema,id:book.id,title:book.title,revision:book.revision,importReport:book.importReport,references:book.references}),
    packedBook:packPrimaryBook(book),photos:clone(book.foodCapture?.photos??[]),originals,
  };
}
export async function readReplacementWorkbook(config:SyncConfig,token:string,fetcher:typeof fetch=fetch):Promise<PackedPrivateWorkbookSource>{
  return withPrivateGitHub(clone(config),token,fetcher,async client=>{
    const {response,readPath}=await readSyncFile(client,true);
    if(response.status===404)throw Error(`No saved GitHub workbook exists at ${readPath}. Check the private repository, branch and path. Nothing was created or uploaded.`);
    if(!response.ok)throw Error(`Cannot read private workbook (${response.status}). Nothing was saved or uploaded.`);
    const data=await response.json() as SyncFileData,sha=requireFileRevision(data.sha);
    let decoded:unknown;
    if(data.encoding==='none'||(!data.content&&data.size)){
      const response=await client.request(`${client.root}/git/blobs/${encodeURIComponent(sha)}`,{headers:{...client.headers,Accept:'application/vnd.github.raw+json'},cache:'no-store',redirect:'error'});
      if(!response.ok)throw Error(`Cannot read larger remote workbook (${response.status}). Nothing overwritten.`);
      decoded=await runSyncCodec({kind:'unpack-blob',blob:await readGitHubBlob(response),sha,compact:true});
    }else{
      if(typeof data.content!=='string')throw Error('GitHub did not return file content. Nothing overwritten.');
      decoded=await runSyncCodec({kind:'unpack',value:data.content,compact:true});
    }
    if(!decoded||typeof decoded!=='object'||!('book'in decoded)||!('packedBook'in decoded)||!('photos'in decoded)||!('originals'in decoded))throw Error('Invalid verified replacement response. Nothing was replaced.');
    const snapshot=decoded as Omit<PackedPrivateWorkbookSource,'config'|'sha'>;
    if(!snapshot.book||typeof snapshot.book!=='object'||typeof snapshot.book.id!=='string'||typeof snapshot.book.title!=='string'||
      ![1,2,3].includes(snapshot.book.schema)||!Number.isSafeInteger(snapshot.book.revision)||
      snapshot.packedBook?.format!=='fnt-primary-book-v1'||typeof snapshot.packedBook.payload!=='string'||
      !Array.isArray(snapshot.photos)||!Array.isArray(snapshot.originals))throw Error('Invalid verified replacement response. Nothing was replaced.');
    validateOriginals(snapshot.book,snapshot.originals);
    return{...snapshot,config:{...client.config,path:readPath},sha};
  });
}
export async function readPrivateWorkbookMetadata(config:SyncConfig,token:string,fetcher:typeof fetch=fetch):Promise<Pick<PrivateWorkbookSource,'config'|'sha'>>{
  return withPrivateGitHub(clone(config),token,fetcher,async client=>{
    const {response,readPath}=await readSyncFile(client,true);
    if(!response.ok)throw Error(`Cannot verify private workbook revision (${response.status}). Neither copy was replaced.`);
    const data=await response.json() as SyncFileData;
    return{config:{...client.config,path:readPath},sha:requireFileRevision(data.sha)};
  });
}
export async function readCanonicalWorkbook(config:SyncConfig,token:string,fetcher:typeof fetch=fetch):Promise<PrivateWorkbookSource|undefined>{
  return withPrivateGitHub(canonicalSyncConfig(config),token,fetcher,async client=>{
    const {response}=await readSyncFile(client,false);
    if(response.status===404)return;
    if(!response.ok)throw Error(`Cannot read canonical workbook (${response.status}). Its absence was not established; nothing was created.`);
    const data=await response.json() as SyncFileData,sha=requireFileRevision(data.sha),decoded=await decodeSyncFile(client,sha,data);
    return{config:client.config,sha,book:decoded.remote,originals:decoded.originals};
  });
}
export class CanonicalWorkbookExists extends Error{
  constructor(public source:PrivateWorkbookSource){
    super('fnt-data.json already exists. Review it before choosing which copy to use; neither GitHub file was replaced.');
    this.name='CanonicalWorkbookExists';
  }
}
export class CanonicalMigrationUncertain extends Error{
  constructor(public original:unknown){
    super('GitHub may already contain the new fnt-data.json, but this migration was not confirmed. Local edits and the legacy file are retained. Read both GitHub copies before retrying; do not create or replace either blindly.');
    this.name='CanonicalMigrationUncertain';
  }
}
export async function createCanonicalWorkbook(
  state:LocalState,migration:CanonicalMigration,token:string,fetcher:typeof fetch=fetch,originals:Original[]=[],
  options?:{assertCurrent:()=>Promise<void>;canUpload:()=>boolean;beforeUpload?:(attempt:SyncAttempt)=>Promise<void>},
):Promise<CanonicalMigrationResult>{
  migration=clone(migration);validateCanonicalMigration(migration);
  if(state.version!==migration.version||state.book.id!==migration.book||state.syncPaused!==true||migration.pending.some(id=>!state.pending.some(operation=>operation.id===id)))throw Error('The saved canonical migration does not match this local copy. Nothing was created.');
  if(!options||typeof options.assertCurrent!=='function'||typeof options.canUpload!=='function')throw Error('Canonical migration requires current-version and cancellation guards. Nothing was created.');
  const guards=options,attachments=clone(originals),book=await runSyncCodec({kind:'capture',book:state.book}) as Workbook;
  validateBook(book);validateOriginals(book,attachments);
  const guard=async()=>{await guards.assertCurrent();if(!guards.canUpload())throw new SyncPaused('Canonical migration paused. No further request was sent.');};
  let sent=false;
  const guardedFetch:typeof fetch=async(input,init)=>{
    await guard();
    if(init?.method==='PUT')sent=true;
    return fetcher(input,init);
  };
  await guard();
  // The client's overall deadline can reject outside its operation callback.
  try{return await withPrivateGitHub(migration.source.config,token,guardedFetch,async client=>{
    const assertSource=async()=>{
      const {response}=await readSyncFile(client,false);
      if(!response.ok)throw Error(`Cannot revalidate the legacy workbook (${response.status}). Migration was not confirmed.`);
      const data=await response.json() as SyncFileData;
      if(requireFileRevision(data.sha)!==migration.source.sha)throw Error('The legacy GitHub copy changed. Read both latest copies and confirm again.');
    };
    await assertSource();
    const response=await client.request(client.contentURL(migration.target.path),{headers:client.headers,cache:'no-store',redirect:'error'});
    if(response.ok){
      const data=await response.json() as SyncFileData,sha=requireFileRevision(data.sha),decoded=await decodeSyncFile(client,sha,data);
      throw new CanonicalWorkbookExists({config:clone(migration.target),sha,book:decoded.remote,originals:decoded.originals});
    }
    if(response.status!==404)throw Error(`Cannot establish that fnt-data.json is absent (${response.status}). Nothing was created.`);
    const transfer:SyncAttempt={id:uid(),device:uid(),book};
    const content=await runSyncCodec({kind:'pack',value:{format:'fnt-sync-v1',book,operations:[...migration.pending,transfer.id],receipts:{[transfer.device!]:transfer.id},originals:attachments}});
    await guard();
    await guards.beforeUpload?.(clone(transfer));
    await assertSource();
      const upload=await client.request(client.contentURL(migration.target.path),{method:'PUT',headers:{...client.headers,'Content-Type':'application/json'},redirect:'error',body:JSON.stringify({message:'Fnt: create canonical workbook without replacing either existing copy',branch:migration.target.branch,content})});
      if(upload.status===409||upload.status===422)throw Error('fnt-data.json appeared or changed before creation. Review the latest canonical copy; no existing file was overwritten.');
      if(!upload.ok)throw Error(`Canonical creation was not acknowledged (${upload.status}).`);
      const ack=await upload.json() as {content?:{sha?:string}},sha=requireFileRevision(ack.content?.sha);
      const readback=await client.request(client.contentURL(migration.target.path),{headers:client.headers,cache:'no-store',redirect:'error'});
      if(!readback.ok)throw Error(`Canonical readback failed (${readback.status}).`);
      const data=await readback.json() as SyncFileData;
      if(requireFileRevision(data.sha)!==sha)throw Error('The canonical file moved after creation.');
      const decoded=await decodeSyncFile(client,sha,data);
      if(decoded.receipts[transfer.device!]!==transfer.id||JSON.stringify(decoded.originals)!==JSON.stringify(attachments)||!await runSyncCodec({kind:'equal',local:book,remote:decoded.remote},{snapshots:true}))throw Error('The canonical readback did not confirm this transfer.');
      await assertSource();await guard();
      return{migration:migration.id,config:clone(migration.target),sha,confirmed:book,originals:attachments,acknowledged:[...migration.pending]};
  });}catch(error){
    if(sent)throw new CanonicalMigrationUncertain(error);
    throw error;
  }
}
export async function mergeForSync(base:Workbook,local:Workbook,remote:Workbook):Promise<SyncMerge&{unchangedLocal:boolean;unchangedRemote:boolean}>{
  return await runSyncCodec({kind:'merge',base,local,remote},{snapshots:true}) as SyncMerge&{unchangedLocal:boolean;unchangedRemote:boolean};
}
export interface PrivateReplacement{sha:string;preserve:(source:PrivateWorkbookSource)=>Promise<void>;preserveRevision?:(source:Pick<PrivateWorkbookSource,'config'|'sha'>)=>Promise<void>;progress?:(message:string)=>void}
export async function syncGitHub(state: LocalState, token: string, fetcher: typeof fetch = fetch, originals:Original[]=[],options?:{readOnly?:boolean;planOnly?:boolean;canUpload?:()=>boolean;base?:Workbook;attempt?:SyncAttempt;beforeUpload?:(attempt:SyncAttempt)=>Promise<void>;replaceRemote?:PrivateReplacement;loadOriginals?:()=>Promise<Original[]>}): Promise<SyncResult> {
  if(state.syncDraftLogRefusal!==undefined)validateDraftLogRefusal(state.syncDraftLogRefusal);
  if(!options?.readOnly&&!options?.planOnly&&!options?.replaceRemote)assertDraftLogAdmission(state.syncDraftLogRefusal);
  const replacement=options?.replaceRemote?{...options.replaceRemote}:undefined;
  if(replacement){
    requireFileRevision(replacement.sha);
    if(options?.readOnly||options?.planOnly||typeof replacement.preserve!=='function')throw Error('GitHub replacement needs a confirmed revision and a recovery callback, not a read or merge preflight.');
    validateOriginals(state.book,originals);
  }
  const attachments=replacement?clone(originals):originals;
  const captured={...state,pending:clone(state.pending),sync:state.sync?clone(state.sync):undefined};
  captured.book=await runSyncCodec({kind:'capture',book:state.book}) as Workbook;
  if(options?.readOnly&&options.planOnly)throw Error('Choose either a remote read or a merge preflight.');
  return privateSync(captured,token,fetcher,attachments,options?.readOnly===true,options?.canUpload,options?.base,options?.attempt,options?.beforeUpload,options?.planOnly===true,replacement,options?.loadOriginals);
}
async function privateSync(state:LocalState,token:string,fetcher:typeof fetch,originals:Original[],readOnly:boolean,canUpload?:()=>boolean,base?:Workbook,previousAttempt?:SyncAttempt,beforeUpload?:(attempt:SyncAttempt)=>Promise<void>,planOnly=false,replacement?:PrivateReplacement,loadOriginals?:()=>Promise<Original[]>):Promise<SyncResult>{
  let replacementUpload:SyncResult|undefined;
  return withPrivateGitHub(state.sync,token,fetcher,async client=>{
  const {root,headers,request,config:cfg}=client;
  const url = `${root}/contents/${cfg.path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(cfg.branch)}`;
  const captured=state.book,pendingIds=state.pending.map(operation=>operation.id),pendingContent=hasPendingContent(state)||planOnly&&state.syncReview;
  let ancestor=base;
  for(let attempt=0;attempt<3;attempt++){
  const {response,readPath}=await readSyncFile(client,readOnly);
  let sha: string | undefined, remote: Workbook | undefined,book=captured,attachments=originals,operations:string[]=[],receipts:Record<string,string>={},proven:SyncReceipt|undefined,changed=false;
  if (response.ok) {
    const data = await response.json() as SyncFileData;
    sha = requireFileRevision(data.sha);
    if(replacement&&sha!==replacement.sha)throw Error('GitHub changed since the copy you confirmed. Read its latest copy and confirm again; no replacement was uploaded.');
    if(!replacement&&!readOnly&&!planOnly&&sha===state.remoteSha&&!pendingContent&&ancestor&&await runSyncCodec({kind:'equal',local:captured,remote:ancestor},{snapshots:true}))return{sha};
    if(replacement?.preserveRevision){
      await replacement.preserveRevision({config:clone(cfg),sha});
    }else{
      const decoded=await decodeSyncFile(client,sha,data),remoteOriginals=decoded.originals;
      remote=decoded.remote;operations=decoded.operations;receipts=decoded.receipts;
      if(readOnly)return{sha,remote,originals:remoteOriginals,readPath};
      if(planOnly&&state.syncDraftLogRefusal){
        if(remote.id!==captured.id)throw Error('GitHub contains a different workbook. The paused review and both copies were retained.');
        return{sha,plan:{sha,local:captured,remote,originalRemote:remote,originals:mergeOriginals(remoteOriginals,originals),conflicts:[draftLogConflict],draftLogRefusal:state.syncDraftLogRefusal}};
      }
      if(replacement){
        await replacement.preserve({config:clone(cfg),sha,book:clone(remote),originals:clone(remoteOriginals)});
      }else{
      attachments=mergeOriginals(remoteOriginals,originals);
      if(planOnly&&remote.id!==captured.id)throw Error('GitHub contains a different workbook. The paused review and both copies were retained.');
      if(sha===state.remoteSha)ancestor=remote;
      else if(previousAttempt){
        for(const candidate of [previousAttempt,...(previousAttempt.ancestor?[previousAttempt.ancestor]:[])]){
          if(candidate.book.id===captured.id&&(operations.includes(candidate.id)||candidate.device&&receipts[candidate.device]===candidate.id)){
            // Publication proves the upload, not local adoption of its merged values.
            if(candidate.input&&candidate.input.sha===state.remoteSha)ancestor=candidate.input.book;
            proven={id:candidate.id,book:candidate.book,device:candidate.device,input:candidate.input};break;
          }
        }
      }
      if(!pendingContent||!ancestor){
        const equivalent=await runSyncCodec({kind:'equal',local:captured,remote},{snapshots:true}) as boolean;
        if(planOnly&&equivalent)return{sha,plan:{sha,local:captured,remote:captured,originalRemote:remote,originals:attachments,conflicts:[]}};
        if(equivalent)return{sha,confirmed:remote,originals:attachments,acknowledged:pendingIds};
      }
      if(!ancestor&&state.remoteSha&&/^(?:[a-f\d]{40}|[a-f\d]{64})$/i.test(state.remoteSha)&&captured.id===remote.id){
        const previous=await request(`${root}/git/blobs/${encodeURIComponent(state.remoteSha)}`,{headers,cache:'no-store',redirect:'error'});
        if(previous.ok){
          const blob=await previous.json() as {sha?:string;encoding?:string;content?:string};
          if(blob.sha!==state.remoteSha||blob.encoding!=='base64'||typeof blob.content!=='string')throw Error('GitHub did not return the saved sync revision. Local edits retained; nothing overwritten.');
          const baseline=await runSyncCodec({kind:'unpack',value:blob.content}) as {format?:string;book?:Workbook};
          if(baseline.format!=='fnt-sync-v1'||!baseline.book)throw Error('The saved sync revision is not an Fnt sync file. Local edits retained.');
          if(baseline.book.id===captured.id)ancestor=baseline.book;
        }else if(![404,410,422].includes(previous.status))throw Error(`Cannot read saved sync revision (${previous.status}). Local edits retained.`);
      }
      if(!ancestor){
        const conflict=new SyncConflict(remote,sha,remoteOriginals);
        conflict.message='This browser and GitHub contain different data, but a shared sync revision could not be verified. Neither copy was replaced. Compare the copies before resuming sync.';
        throw conflict;
      }
      const merged=await mergeForSync(ancestor,captured,remote);
      if(planOnly)return{sha,plan:{sha,local:merged.local,remote:merged.remote,originalRemote:remote,originals:attachments,conflicts:merged.conflicts,base:ancestor,...(merged.draftLogRefusal?{draftLogRefusal:merged.draftLogRefusal}:{})}};
      if(merged.conflicts.length)throw new SyncConflict(merged.remote,sha,attachments,merged.local,ancestor,remote,merged.conflicts,merged.draftLogRefusal);
      book=merged.local;changed=!merged.unchangedLocal;
      if(merged.unchangedRemote)return{sha,...(!merged.unchangedLocal?{remote:book}:{}),confirmed:remote,originals:attachments,acknowledged:pendingIds};
      }
    }
  } else if (response.status !== 404) throw Error(`Cannot read sync file (${response.status}). Local edits retained.`);
  else if (replacement||!readOnly&&state.remoteSha) throw Error('Remote file was removed. Local edits retained; refusing to recreate it silently.');
  if(readOnly||planOnly)throw Error(`No saved GitHub workbook exists at ${readPath}${readPath!==cfg.path?` (saved destination: ${cfg.path})`:''}. Check the path in Recovery > Private GitHub sync. Comparison did not upload anything.`);
  if(!replacement&&state.syncReview||canUpload&&!canUpload())throw new SyncPaused('Sync paused for comparison review. No upload was made.');
  if(!replacement&&!pendingContent&&loadOriginals)attachments=mergeOriginals(attachments,await loadOriginals());
  validateOriginals(book,attachments);
  const device=previousAttempt?.device??uid(),transfer:SyncAttempt={id:uid(),device,book,input:{book:captured,sha:state.remoteSha},...(proven?{ancestor:proven}:{})};
  const content=await runSyncCodec({kind:'pack',value:{format:'fnt-sync-v1',book,operations:[...new Set([...operations,...pendingIds,transfer.id])].slice(-10000),receipts:{...receipts,[device]:transfer.id},originals:attachments}});
  const replacementSha=replacement?await gitBlobSHA(unbase64(String(content))):undefined;
  client.assertActive();
  await beforeUpload?.(transfer);
  client.assertActive();
  if(canUpload&&!canUpload())throw new SyncPaused('Sync paused for comparison review. No upload was made.');
  replacement?.progress?.('Writing replacement to GitHub...');
  if(replacementSha)replacementUpload={sha:replacementSha,confirmed:book,originals:attachments,acknowledged:pendingIds};
  const upload = await request(url,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},redirect:'error',body:JSON.stringify({
    message:replacement?'Fnt: explicitly replace GitHub workbook with this device':`Fnt: save ${state.pending.length} local changes`, branch:cfg.branch, ...(sha ? {sha} : {}),
    content,
  })});
  if(!upload.ok){
    if(upload.status===409||upload.status===422){
      if(replacement)throw Error('GitHub changed before replacement completed. Read its latest copy and confirm again; the newer revision was not overwritten.');
      if(!ancestor&&sha===state.remoteSha&&remote)ancestor=remote;
      if(attempt<2)continue;
      throw Error('Remote kept changing during upload. Local edits retained; automatic sync will retry.');
    }
    throw Error(`Sync failed (${upload.status}). Local edits retained.`);
  }
  replacement?.progress?.('Verifying GitHub acknowledgement...');
  const ack = await upload.json() as {content:{sha:string}};
  if (!ack.content?.sha) throw Error('GitHub did not acknowledge a file revision. Sync not confirmed.');
  if(replacement){
    if(ack.content.sha!==replacementSha)throw Error('GitHub did not acknowledge the exact replacement bytes. Check GitHub before retrying; local edits were not acknowledged.');
    const checked=await readSyncFile(client,false);
    if(!checked.response.ok)throw Error(`Replacement may have succeeded, but read-back failed (${checked.response.status}). Check GitHub before retrying; local edits were not acknowledged.`);
    const verified=await checked.response.json() as SyncFileData;
    if(verified.sha!==ack.content.sha)throw Error('GitHub changed after replacement. Check its current copy before retrying; local edits were not acknowledged.');
  }
  return {sha:ack.content.sha,confirmed:book,...(changed?{remote:book}:{}),originals:attachments,acknowledged:pendingIds};
  }
  throw Error('Private sync retry limit reached. Local edits retained.');
  }).catch(async error=>{
    if(!replacementUpload||!(error instanceof GitHubTimeoutError||error instanceof TypeError||error instanceof Error&&error.cause instanceof TypeError))throw error;
    const expected=replacementUpload;
    replacement?.progress?.('Verifying GitHub acknowledgement...');
    return withPrivateGitHub(state.sync,token,fetcher,async client=>{
      const response=await client.request(client.contentURL(client.config.path),{headers:client.headers,cache:'no-store',redirect:'error'});
      if(!response.ok)throw Error(`Replacement remains unconfirmed (${response.status}). No write was retried; local edits were not acknowledged.`,{cause:error});
      const verified=await response.json() as SyncFileData;
      if(verified.sha!==expected.sha)throw Error('The exact replacement bytes were not verified. No write was retried; local edits were not acknowledged.',{cause:error});
      if(canUpload&&!canUpload())throw new SyncPaused('Replacement verified on GitHub, but the local session changed. Local edits were not acknowledged.');
      return expected;
    });
  });
}
import {validatePagination} from './date-pagination';
import {validateSheetSpace} from './sheet-space';
import {validateDayLogging} from './day-logging';
