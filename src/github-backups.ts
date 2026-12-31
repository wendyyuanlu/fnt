import {Gunzip} from 'fflate';
import {bytes64,parseArchive,stringifyArchive,unbase64} from './archive';
import {inspectPhotoBytes,referencedPhotoIds,type PhotoBlob} from './food-photos';
import {gitBlobSHA,sameGitHubDestination,validateSyncConfig,withPrivateGitHub,type PrivateGitHubClient} from './github-client';
import {uid} from './model';
import {backupFilename,type BackupIdentity} from './device-identity';
import {readPrivateWorkbookRevision,syncGitHub,validateBackup,validateFullBackupOriginalBytes,workbookOnlyBackup,type Backup,type BackupArchive,type LocalState,type PrivateWorkbookSource,type Store,type SyncConfig} from './storage';

export const githubBackupDecodeLimit=64*1024*1024;
const partBytes=1024*1024,prepared=Symbol('validated full backup');
const revision=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{40}$/i.test(value);
export interface PreparedFullBackup extends BackupArchive{readonly [prepared]:true;data?:Uint8Array;source:{kind:'current'|'file';name?:string}}
export interface GitHubBackupEntry{path:string;sha:string;time:string;filename:string}
interface BackupPart{sha:string;bytes:number}
interface BackupManifest extends BackupIdentity{
  format:'fnt-github-full-backup';version:1;time:string;workbook:{id:string;title:string};
  bytes:number;originals:number;photos:number;parts:BackupPart[];source:PreparedFullBackup['source'];
}
interface GitHubWorkbookManifest extends BackupIdentity{
  format:'fnt-github-workbook-backup';version:1;workbook:{id:string;title:string};sha:string;originals:number;config:SyncConfig;
}
const sizeError=()=>Error('Legacy compressed backup wrappers are limited to 64 MiB of decoded JSON. Use a native plain or packed .fnt.json backup instead; nothing was uploaded or restored.');
const indexError=()=>Error('This backup exceeds the supported GitHub index size. Nothing was omitted; the live synced workbook was not replaced.');
const prefix=(config:SyncConfig)=>`${config.path.slice(0,config.path.lastIndexOf('/')+1)}fnt-full-backups/`;
const partName=(index:number)=>`part-${String(index).padStart(4,'0')}`;
function entryFor(path:string,sha:string,config:SyncConfig):GitHubBackupEntry|undefined{
  if(!path.startsWith(prefix(config)))return;
  const match=/^(\d{13})_([a-f0-9-]{36})\/([^/\\]+\.fnt\.json)\.manifest\.json$/iu.exec(path.slice(prefix(config).length));
  if(!match)return;
  const date=new Date(Number(match[1]));
  if(!revision(sha)||!Number.isFinite(date.getTime()))throw Error('A GitHub backup has invalid date or revision metadata.');
  return{path,sha,time:date.toISOString(),filename:match[3]};
}
async function json(response:Response,maxBytes=200000):Promise<unknown>{
  if(!response.ok)throw Error(`GitHub full-backup request failed (${response.status}). Local data was not replaced. Check the backup list before retrying an upload.`);
  const reader=response.body?.getReader();if(!reader)throw Error('GitHub returned an empty backup response.');
  const decoder=new TextDecoder(),parts:string[]=[];let bytes=0;
  try{
    for(;;){
      const part=await reader.read();if(part.done)break;
      bytes+=part.value.byteLength;if(bytes>maxBytes)throw Error('GitHub backup response exceeds its supported size.');
      parts.push(decoder.decode(part.value,{stream:true}));
    }
    parts.push(decoder.decode());return JSON.parse(parts.join('')) as unknown;
  }finally{await reader.cancel();reader.releaseLock();}
}
function boundedArchive(source:string):unknown{
  return parseArchive(source,payload=>{
    if(payload.length>4*Math.ceil(githubBackupDecodeLimit/3))throw sizeError();
    const compressed=unbase64(payload),decoder=new TextDecoder(),parts:string[]=[];let bytes=0;
    const inflater=new Gunzip(chunk=>{
      bytes+=chunk.byteLength;if(bytes>githubBackupDecodeLimit)throw sizeError();
      parts.push(decoder.decode(chunk,{stream:true}));
    });
    for(let offset=0;offset<compressed.length;offset+=1024)inflater.push(compressed.subarray(offset,offset+1024),offset+1024>=compressed.length);
    parts.push(decoder.decode());
    return parseArchive(parts.join(''),()=>{throw Error('Nested compressed backups are not supported. Nothing uploaded or restored.');});
  });
}
function missingPhotoIds(backup:Backup):string[]{
  const found=new Set(backup.photos?.map(photo=>photo.id));
  return[...new Set([...(backup.missingPhotos??[]),...[...referencedPhotoIds(backup.state.book)].filter(id=>!found.has(id))])];
}
async function validatedBackup(blob:Blob):Promise<{backup:Backup;data:Uint8Array}>{
  if(!Number.isSafeInteger(blob.size)||blob.size<1)throw Error('Choose a nonempty native full backup.');
  const data=new Uint8Array(await new Response(blob).arrayBuffer());
  if(data.byteLength!==blob.size)throw Error('The selected backup could not be read completely. Nothing was uploaded.');
  return{backup:await validatedBackupText(new TextDecoder('utf-8',{fatal:true}).decode(data)),data};
}
async function validatedBackupText(text:string):Promise<Backup>{
  const backup=boundedArchive(text) as Backup;validateBackup(backup);
  validateFullBackupOriginalBytes(backup.originals);
  for(const photo of backup.photos??[])await inspectPhotoBytes(photo.id,photo.mime,new Uint8Array(unbase64(photo.data)),photo);
  return backup;
}
function requirePhotoChoice(missing:readonly string[],allowMissingPhotos:boolean):void{
  if(missing.length&&!allowMissingPhotos)throw Error('Photo originals are missing. Check "Upload without images" to upload the available data and images, or retrieve the missing originals before uploading. Nothing was uploaded.');
}
export async function prepareCurrentFullBackup(store:Store,state:LocalState,allowMissingPhotos=false,options?:{photos?:readonly PhotoBlob[];withoutPhotos?:boolean;recovery?:Backup['recovery']}):Promise<PreparedFullBackup>{
  const backup=options?.withoutPhotos?workbookOnlyBackup(state):await store.backup(state,options?.photos,{exact:true,omitOriginals:true});
  if(options?.recovery)backup.recovery=structuredClone(options.recovery);
  requirePhotoChoice(backup.missingPhotos??[],allowMissingPhotos);
  return prepareArchive(backup);
}
function prepareArchive(backup:Backup):PreparedFullBackup{
  validateBackup(backup);validateFullBackupOriginalBytes(backup.originals);
  const data=new TextEncoder().encode(stringifyArchive(backup));
  return{blob:new Blob([data],{type:'application/json'}),data,workbook:{id:backup.state.book.id,title:backup.state.book.title},
    originals:backup.originals.filter(original=>!original.omitted).length,photos:backup.photos?.length??0,...(backup.missingPhotos?.length?{missingPhotos:backup.missingPhotos}:{}),source:{kind:'current'},[prepared]:true};
}
export function prepareDisplacedWorkbookBackup(source:PrivateWorkbookSource):PreparedFullBackup{
  return prepareArchive(displacedWorkbookBackup(source));
}
function displacedWorkbookBackup(source:PrivateWorkbookSource):Backup{
  const missingPhotos=[...referencedPhotoIds(source.book)];
  return{format:'fnt-backup',version:1,state:{book:source.book,version:0,pending:[],updated:new Date().toISOString(),sync:source.config,remoteSha:source.sha,syncPaused:true},
    originals:source.originals,...(missingPhotos.length?{missingPhotos}:{})};
}
async function preserveGitHubWorkbook(source:PrivateWorkbookSource,token:string,identity:BackupIdentity,fetcher:typeof fetch):Promise<GitHubBackupEntry>{
  if(!revision(source.sha))throw Error('The displaced GitHub workbook has no valid blob revision. Nothing was replaced.');
  validateBackup(displacedWorkbookBackup(source));validateFullBackupOriginalBytes(source.originals);
  validateIdentity(identity);
  return withPrivateGitHub(source.config,token,fetcher,async client=>{
    const folder=backupFolder(client.config,identity),path=`${folder}/${identity.filename}.manifest.json`;
    const manifest:GitHubWorkbookManifest={...identity,format:'fnt-github-workbook-backup',version:1,workbook:{id:source.book.id,title:source.book.title},sha:source.sha,originals:source.originals.filter(original=>!original.omitted).length,config:source.config};
    const file=new TextEncoder().encode(JSON.stringify(manifest)),sha=await createBlob(client,file);
    // Both names pin immutable Git objects; no displaced workbook bytes need uploading again.
    await publishBackup(client,folder,[{path,sha,bytes:file.byteLength},{path:`${folder}/workbook-sync.json`,sha:source.sha}],identity.time);
    return{path,sha,time:identity.time,filename:identity.filename};
  },600000);
}
export async function replaceGitHubWorkbook(archive:Backup,source:PrivateWorkbookSource,token:string,identity:BackupIdentity,
  options:{assertCurrent:()=>Promise<void>;canUpload:()=>boolean;beforeUpload:()=>Promise<void>;progress?:(message:string)=>void},fetcher:typeof fetch=fetch){
  validateBackup(archive);
  const state=archive.state;
  await options.assertCurrent();
  if(!options.canUpload()||!sameGitHubDestination(state.sync,source.config))throw Error('The replacement connection changed. No replacement was uploaded.');
  options.progress?.('Preserving the displaced GitHub copy...');
  await preserveGitHubWorkbook(source,token,identity,fetcher);
  await options.assertCurrent();
  const preserveRevision=async(actual:Pick<PrivateWorkbookSource,'config'|'sha'>)=>{
    await options.assertCurrent();
    if(actual.sha!==source.sha||!sameGitHubDestination(actual.config,source.config))throw Error('GitHub changed after its recovery backup was saved. Read the latest copy and confirm again; no replacement was uploaded.');
  };
  return syncGitHub(state,token,fetcher,archive.originals,{
    canUpload:options.canUpload,beforeUpload:options.beforeUpload,
    replaceRemote:{sha:source.sha,progress:options.progress,preserve:preserveRevision,preserveRevision},
  });
}
export async function prepareExistingFullBackup(file:Blob&{name?:string},allowMissingPhotos=false):Promise<PreparedFullBackup>{
  const {backup,data}=await validatedBackup(file),missingPhotos=missingPhotoIds(backup);
  requirePhotoChoice(missingPhotos,allowMissingPhotos);
  return{blob:file,data,workbook:{id:backup.state.book.id,title:backup.state.book.title},originals:backup.originals.filter(original=>!original.omitted).length,photos:backup.photos?.length??0,...(missingPhotos.length?{missingPhotos}:{}),source:{kind:'file',...(file.name?{name:file.name}:{})},[prepared]:true};
}
async function createBlob(client:PrivateGitHubClient,source:Blob|Uint8Array):Promise<string>{
  const bytes=source instanceof Uint8Array?source:new Uint8Array(await source.arrayBuffer());
  if(bytes.byteLength>partBytes)throw indexError();
  const expected=await gitBlobSHA(bytes);
  const result=await json(await client.request(`${client.root}/git/blobs`,{method:'POST',headers:{...client.headers,'Content-Type':'application/json'},redirect:'error',
    body:JSON.stringify({encoding:'base64',content:bytes64(bytes)})})) as {sha?:unknown};
  if(result.sha!==expected)throw Error('GitHub did not acknowledge the exact backup bytes. Check the backup list before retrying; the live synced workbook was not replaced.');
  return expected;
}
function validateIdentity(identity:BackupIdentity):void{
  if(identity.filename!==backupFilename(identity.device,new Date(identity.time),identity.offset))throw Error('Invalid full-backup device name or filename.');
}
const backupFolder=(config:SyncConfig,identity:BackupIdentity)=>`${prefix(config)}${Date.parse(identity.time)}_${uid()}`;
interface PublishedBackupFile{path:string;sha:string;bytes?:number}
export async function uploadFullBackup(config:SyncConfig|undefined,token:string,archive:PreparedFullBackup,identity:BackupIdentity,fetcher:typeof fetch=fetch,progress?:(done:number,total:number)=>void):Promise<GitHubBackupEntry>{
  if(archive[prepared]!==true)throw Error('Validate a complete backup before uploading.');
  const archiveSize=archive.data?.byteLength??archive.blob.size;
  if(!Number.isSafeInteger(archiveSize)||archiveSize<1||archive.data&&archive.blob.size!==archiveSize)throw Error('The prepared full backup is empty or has an invalid size.');
  validateIdentity(identity);
  const count=Math.ceil(archiveSize/partBytes);
  if(count>Math.floor(partBytes/60))throw indexError();
  const plannedParts=Array.from({length:count},(_,index)=>({sha:'0'.repeat(40),bytes:Math.min(partBytes,archiveSize-index*partBytes)}));
  const planned:BackupManifest={...identity,format:'fnt-github-full-backup',version:1,workbook:archive.workbook,bytes:archiveSize,originals:archive.originals,photos:archive.photos,parts:plannedParts,source:archive.source};
  if(new TextEncoder().encode(JSON.stringify(planned)).byteLength>partBytes)throw indexError();
  return withPrivateGitHub(config,token,fetcher,async client=>{
    const time=identity.time,folder=backupFolder(client.config,identity),path=`${folder}/${identity.filename}.manifest.json`,parts:BackupPart[]=[];
    for(let index=0;index<count;index++){
      const start=index*partBytes,end=Math.min((index+1)*partBytes,archiveSize),part=archive.data?archive.data.subarray(start,end):archive.blob.slice(start,end);
      parts.push({sha:await createBlob(client,part),bytes:end-start});progress?.(index+1,count);
    }
    const manifest:BackupManifest={...identity,format:'fnt-github-full-backup',version:1,workbook:archive.workbook,bytes:archiveSize,originals:archive.originals,photos:archive.photos,parts,source:archive.source};
    const file=new TextEncoder().encode(JSON.stringify(manifest)),sha=await createBlob(client,file);
    const files=[{path,sha,bytes:file.byteLength},...parts.map((part,index)=>({path:`${folder}/${partName(index)}`,sha:part.sha,bytes:part.bytes}))];
    await publishBackup(client,folder,files,time);
    return{path,sha,time,filename:identity.filename};
  },600000);
}
async function publishBackup(client:PrivateGitHubClient,folder:string,files:PublishedBackupFile[],time:string):Promise<void>{
    if(files.some(file=>file.path===client.config.path))throw Error('Full backups cannot replace the live sync file.');
    const ref=client.config.branch.split('/').map(encodeURIComponent).join('/');
    for(let attempt=0;attempt<3;attempt++){
      const head=await json(await client.request(`${client.root}/git/ref/heads/${ref}`,{headers:client.headers,cache:'no-store',redirect:'error'})) as {object?:{sha?:unknown}};
      if(!revision(head.object?.sha))throw Error('GitHub did not identify the backup branch revision.');
      const parent=head.object.sha,commit=await json(await client.request(`${client.root}/git/commits/${parent}`,{headers:client.headers,cache:'no-store',redirect:'error'})) as {tree?:{sha?:unknown}};
      if(!revision(commit.tree?.sha))throw Error('GitHub did not identify the current repository tree.');
      const tree=await json(await client.request(`${client.root}/git/trees`,{method:'POST',headers:{...client.headers,'Content-Type':'application/json'},redirect:'error',
        body:JSON.stringify({base_tree:commit.tree.sha,tree:files.map(({path,sha})=>({path,sha,mode:'100644',type:'blob'}))})})) as {sha?:unknown};
      if(!revision(tree.sha))throw Error('GitHub did not identify the full-backup tree.');
      const saved=await json(await client.request(`${client.root}/git/commits`,{method:'POST',headers:{...client.headers,'Content-Type':'application/json'},redirect:'error',
        body:JSON.stringify({message:`Fnt: full backup ${time}`,tree:tree.sha,parents:[parent]})})) as {sha?:unknown};
      if(!revision(saved.sha))throw Error('GitHub did not identify the full-backup commit.');
      const published=await client.request(`${client.root}/git/refs/heads/${ref}`,{method:'PATCH',headers:{...client.headers,'Content-Type':'application/json'},redirect:'error',body:JSON.stringify({sha:saved.sha,force:false})});
      if(published.status===409||published.status===422)continue;
      const confirmed=await json(published) as {object?:{sha?:unknown}};
      if(confirmed.object?.sha!==saved.sha)throw Error('GitHub did not confirm the backup commit. Refresh the backup list before retrying.');
      let directory=tree.sha;
      const readTree=async(sha:string)=>{
        const data=await json(await client.request(`${client.root}/git/trees/${sha}`,{headers:client.headers,cache:'no-store',redirect:'error'}),8*1024*1024) as {truncated?:unknown;tree?:{path?:unknown;sha?:unknown;size?:unknown;type?:unknown}[]};
        if(data.truncated!==false||!Array.isArray(data.tree))throw Error('GitHub returned an incomplete backup readback tree. Check the backup list before retrying.');
        return data.tree;
      };
      for(const component of folder.split('/')){
        const nodes=await readTree(directory),next=nodes.find(node=>node.type==='tree'&&node.path===component);
        if(!revision(next?.sha))throw Error('The published backup directory could not be verified. Check the backup list before retrying.');
        directory=next.sha;
      }
      const listing=await readTree(directory);
      const byPath=new Map<string,typeof listing[number]>(),unverified=()=>Error('The published full backup could not be verified. Check the repository before retrying; local data was not replaced.');
      for(const node of listing){
        if(!node||typeof node.path!=='string'||byPath.has(node.path))throw unverified();
        byPath.set(node.path,node);
      }
      if(byPath.size!==files.length||files.some(file=>{
        const node=byPath.get(file.path.slice(folder.length+1));
        return!node||node.type!=='blob'||node.sha!==file.sha||file.bytes!==undefined&&node.size!==file.bytes;
      }))throw unverified();
      return;
    }
    throw Error('The repository kept changing. Full backup publication was not confirmed; refresh the backup list before trying again.');
}
export async function listFullBackups(config:SyncConfig|undefined,token:string,fetcher:typeof fetch=fetch):Promise<GitHubBackupEntry[]>{
  return withPrivateGitHub(config,token,fetcher,async client=>{
    const data=await json(await client.request(`${client.root}/git/trees/${encodeURIComponent(client.config.branch)}?recursive=1`,{headers:client.headers,cache:'no-store',redirect:'error'}),8*1024*1024) as {truncated?:unknown;tree?:{path?:unknown;sha?:unknown;type?:unknown}[]};
    if(data.truncated!==false||!Array.isArray(data.tree))throw Error('GitHub did not return a complete backup listing. No partial list will be shown.');
    const entries:GitHubBackupEntry[]=[];
    for(const node of data.tree){
      if(node.type!=='blob'||typeof node.path!=='string'||!node.path.startsWith(prefix(client.config)))continue;
      const entry=entryFor(node.path,typeof node.sha==='string'?node.sha:'',client.config);if(entry)entries.push(entry);
    }
    return entries.sort((a,b)=>b.time.localeCompare(a.time)||b.path.localeCompare(a.path));
  });
}
async function readBlob(client:PrivateGitHubClient,sha:string,bytes?:number):Promise<Uint8Array>{
  const data=await json(await client.request(`${client.root}/git/blobs/${sha}`,{headers:client.headers,cache:'no-store',redirect:'error'}),2*partBytes) as {encoding?:unknown;content?:unknown;size?:unknown};
  if(data.encoding!=='base64'||typeof data.content!=='string'||!Number.isSafeInteger(data.size)||Number(data.size)<1||Number(data.size)>(bytes??partBytes)||bytes!==undefined&&data.size!==bytes||data.content.length>Math.ceil(Number(data.size)/3)*4+Math.ceil(Number(data.size)/40))throw Error('GitHub returned invalid full-backup bytes.');
  const contents=new Uint8Array(unbase64(data.content));
  if(contents.byteLength!==data.size||await gitBlobSHA(contents)!==sha)throw Error('GitHub backup checksum mismatch. Nothing was restored.');
  return contents;
}
export async function readFullBackup(config:SyncConfig|undefined,token:string,entry:GitHubBackupEntry,fetcher:typeof fetch=fetch):Promise<Backup>{
  return withPrivateGitHub(config,token,fetcher,async client=>{
    const expected=entryFor(entry.path,entry.sha,client.config);if(!expected||expected.time!==entry.time||expected.filename!==entry.filename)throw Error('Invalid GitHub backup selection.');
    const manifest=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await readBlob(client,entry.sha))) as BackupManifest|GitHubWorkbookManifest;
    if(manifest?.format==='fnt-github-workbook-backup'){
      if(manifest.version!==1||manifest.time!==entry.time||manifest.filename!==entry.filename||!Number.isInteger(manifest.offset)||manifest.filename!==backupFilename(manifest.device,new Date(manifest.time),manifest.offset)||!revision(manifest.sha)||typeof manifest.workbook?.id!=='string'||typeof manifest.workbook.title!=='string'||!Number.isSafeInteger(manifest.originals)||manifest.originals<0)throw Error('Invalid GitHub workbook backup manifest. Nothing was restored.');
      validateSyncConfig(manifest.config);
      const source=await readPrivateWorkbookRevision(client,manifest.sha),backup=displacedWorkbookBackup(source);
      backup.state.sync=manifest.config;backup.state.updated=manifest.time;
      validateBackup(backup);validateFullBackupOriginalBytes(backup.originals);
      if(source.book.id!==manifest.workbook.id||source.book.title!==manifest.workbook.title||source.originals.filter(original=>!original.omitted).length!==manifest.originals)throw Error('GitHub workbook backup contents differ from the selected snapshot. Nothing was restored.');
      return backup;
    }
    if(manifest?.format!=='fnt-github-full-backup'||manifest.version!==1||manifest.time!==entry.time||manifest.filename!==entry.filename||!Number.isInteger(manifest.offset)||manifest.filename!==backupFilename(manifest.device,new Date(manifest.time),manifest.offset)||typeof manifest.workbook?.id!=='string'||typeof manifest.workbook.title!=='string'||!Number.isSafeInteger(manifest.bytes)||manifest.bytes<1||!Array.isArray(manifest.parts)||manifest.parts.length!==Math.ceil(manifest.bytes/partBytes)||!Number.isSafeInteger(manifest.originals)||manifest.originals<0||!Number.isSafeInteger(manifest.photos)||manifest.photos<0||!manifest.source||!['current','file'].includes(manifest.source.kind)||manifest.source.name!==undefined&&typeof manifest.source.name!=='string')throw Error('Invalid full-backup manifest. Nothing was restored.');
    let size=0;
    for(const [index,part]of manifest.parts.entries()){
      if(!part||!revision(part.sha)||!Number.isSafeInteger(part.bytes)||part.bytes!==Math.min(partBytes,manifest.bytes-index*partBytes))throw Error('Invalid full-backup part manifest. Nothing was restored.');
      size+=part.bytes;
    }
    if(size!==manifest.bytes)throw Error('Incomplete full-backup manifest. Nothing was restored.');
    const decoder=new TextDecoder('utf-8',{fatal:true}),parts:string[]=[];
    for(const part of manifest.parts)parts.push(decoder.decode(await readBlob(client,part.sha,part.bytes),{stream:true}));
    parts.push(decoder.decode());
    const backup=await validatedBackupText(parts.join(''));
    if(backup.state.book.id!==manifest.workbook.id||backup.state.book.title!==manifest.workbook.title||backup.originals.filter(original=>!original.omitted).length!==manifest.originals||(backup.photos?.length??0)!==manifest.photos)throw Error('Full-backup contents differ from the selected snapshot. Nothing was restored.');
    const missing=missingPhotoIds(backup);
    if(missing.length)backup.missingPhotos=missing;
    return backup;
  },600000);
}
