import {Gunzip} from 'fflate';
import {bytes64,parseArchive,unbase64} from './archive';
import {inspectPhoto,referencedPhotoIds} from './food-photos';
import {withPrivateGitHub,type PrivateGitHubClient} from './github-client';
import {uid} from './model';
import {backupFilename,type BackupIdentity} from './device-identity';
import {validateBackup,validateFullBackupOriginalBytes,type Backup,type BackupArchive,type LocalState,type Store,type SyncConfig} from './storage';

export const githubBackupDecodeLimit=64*1024*1024;
const partBytes=1024*1024,prepared=Symbol('validated full backup');
const revision=(value:unknown):value is string=>typeof value==='string'&&/^[a-f0-9]{40}$/i.test(value);
export interface PreparedFullBackup extends BackupArchive{readonly [prepared]:true;source:{kind:'current'|'file';name?:string}}
export interface GitHubBackupEntry{path:string;sha:string;time:string;filename:string}
interface BackupPart{sha:string;bytes:number}
interface BackupManifest extends BackupIdentity{
  format:'fnt-github-full-backup';version:1;time:string;workbook:{id:string;title:string};
  bytes:number;originals:number;photos:number;parts:BackupPart[];source:PreparedFullBackup['source'];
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
async function gitBlobSHA(blob:Blob):Promise<string>{
  const bytes=await new Blob([`blob ${blob.size}\0`,blob]).arrayBuffer();
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',bytes)),value=>value.toString(16).padStart(2,'0')).join('');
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
async function validatedBackup(blob:Blob):Promise<Backup>{
  if(!Number.isSafeInteger(blob.size)||blob.size<1)throw Error('Choose a nonempty native full backup.');
  const backup=boundedArchive(await blob.text()) as Backup;validateBackup(backup);
  validateFullBackupOriginalBytes(backup.originals);
  for(const photo of backup.photos??[])await inspectPhoto(photo.id,new Blob([new Uint8Array(unbase64(photo.data))],{type:photo.mime}),photo);
  return backup;
}
function requirePhotoChoice(missing:readonly string[],allowMissingPhotos:boolean):void{
  if(missing.length&&!allowMissingPhotos)throw Error('Photo originals are missing. Check "Upload without images" to upload the available data and images, or retrieve the missing originals before uploading. Nothing was uploaded.');
}
export async function prepareCurrentFullBackup(store:Store,state:LocalState,allowMissingPhotos=false):Promise<PreparedFullBackup>{
  const archive=await store.fullBackupArchive(state,true);
  requirePhotoChoice(archive.missingPhotos??[],allowMissingPhotos);
  return{...archive,source:{kind:'current'},[prepared]:true};
}
export async function prepareExistingFullBackup(file:Blob&{name?:string},allowMissingPhotos=false):Promise<PreparedFullBackup>{
  const backup=await validatedBackup(file),missingPhotos=missingPhotoIds(backup);
  requirePhotoChoice(missingPhotos,allowMissingPhotos);
  return{blob:file,workbook:{id:backup.state.book.id,title:backup.state.book.title},originals:backup.originals.filter(original=>!original.omitted).length,photos:backup.photos?.length??0,...(missingPhotos.length?{missingPhotos}:{}),source:{kind:'file',...(file.name?{name:file.name}:{})},[prepared]:true};
}
async function createBlob(client:PrivateGitHubClient,blob:Blob):Promise<string>{
  if(blob.size>partBytes)throw indexError();
  const expected=await gitBlobSHA(blob);
  const result=await json(await client.request(`${client.root}/git/blobs`,{method:'POST',headers:{...client.headers,'Content-Type':'application/json'},redirect:'error',
    body:JSON.stringify({encoding:'base64',content:bytes64(new Uint8Array(await blob.arrayBuffer()))})})) as {sha?:unknown};
  if(result.sha!==expected)throw Error('GitHub did not acknowledge the exact backup bytes. Check the backup list before retrying; the live synced workbook was not replaced.');
  return expected;
}
export async function uploadFullBackup(config:SyncConfig|undefined,token:string,archive:PreparedFullBackup,identity:BackupIdentity,fetcher:typeof fetch=fetch,progress?:(done:number,total:number)=>void):Promise<GitHubBackupEntry>{
  if(archive[prepared]!==true)throw Error('Validate a complete backup before uploading.');
  if(!Number.isSafeInteger(archive.blob.size)||archive.blob.size<1)throw Error('The prepared full backup is empty or has an invalid size.');
  if(identity.filename!==backupFilename(identity.device,new Date(identity.time),identity.offset))throw Error('Invalid full-backup device name or filename.');
  const count=Math.ceil(archive.blob.size/partBytes);
  if(count>Math.floor(partBytes/60))throw indexError();
  const plannedParts=Array.from({length:count},(_,index)=>({sha:'0'.repeat(40),bytes:Math.min(partBytes,archive.blob.size-index*partBytes)}));
  const planned:BackupManifest={...identity,format:'fnt-github-full-backup',version:1,workbook:archive.workbook,bytes:archive.blob.size,originals:archive.originals,photos:archive.photos,parts:plannedParts,source:archive.source};
  if(new Blob([JSON.stringify(planned)]).size>partBytes)throw indexError();
  return withPrivateGitHub(config,token,fetcher,async client=>{
    const time=identity.time,folder=`${prefix(client.config)}${Date.parse(time)}_${uid()}`,path=`${folder}/${identity.filename}.manifest.json`,parts:BackupPart[]=[];
    for(let index=0;index<count;index++){
      const part=archive.blob.slice(index*partBytes,(index+1)*partBytes);
      parts.push({sha:await createBlob(client,part),bytes:part.size});progress?.(index+1,count);
    }
    const manifest:BackupManifest={...identity,format:'fnt-github-full-backup',version:1,workbook:archive.workbook,bytes:archive.blob.size,originals:archive.originals,photos:archive.photos,parts,source:archive.source};
    const file=new Blob([JSON.stringify(manifest)]),sha=await createBlob(client,file);
    const files=[{path,sha,bytes:file.size},...parts.map((part,index)=>({path:`${folder}/${partName(index)}`,sha:part.sha,bytes:part.bytes}))];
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
        return!node||node.type!=='blob'||node.sha!==file.sha||node.size!==file.bytes;
      }))throw unverified();
      return{path,sha,time,filename:identity.filename};
    }
    throw Error('The repository kept changing. Full backup publication was not confirmed; refresh the backup list before trying again.');
  },600000);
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
async function readBlob(client:PrivateGitHubClient,sha:string,bytes?:number):Promise<Blob>{
  const data=await json(await client.request(`${client.root}/git/blobs/${sha}`,{headers:client.headers,cache:'no-store',redirect:'error'}),2*partBytes) as {encoding?:unknown;content?:unknown;size?:unknown};
  if(data.encoding!=='base64'||typeof data.content!=='string'||!Number.isSafeInteger(data.size)||Number(data.size)<1||Number(data.size)>(bytes??partBytes)||bytes!==undefined&&data.size!==bytes||data.content.length>Math.ceil(Number(data.size)/3)*4+Math.ceil(Number(data.size)/40))throw Error('GitHub returned invalid full-backup bytes.');
  const blob=new Blob([new Uint8Array(unbase64(data.content))],{type:'application/json'});
  if(blob.size!==data.size||await gitBlobSHA(blob)!==sha)throw Error('GitHub backup checksum mismatch. Nothing was restored.');
  return blob;
}
export async function readFullBackup(config:SyncConfig|undefined,token:string,entry:GitHubBackupEntry,fetcher:typeof fetch=fetch):Promise<Backup>{
  return withPrivateGitHub(config,token,fetcher,async client=>{
    const expected=entryFor(entry.path,entry.sha,client.config);if(!expected||expected.time!==entry.time||expected.filename!==entry.filename)throw Error('Invalid GitHub backup selection.');
    const manifest=JSON.parse(await(await readBlob(client,entry.sha)).text()) as BackupManifest;
    if(manifest?.format!=='fnt-github-full-backup'||manifest.version!==1||manifest.time!==entry.time||manifest.filename!==entry.filename||!Number.isInteger(manifest.offset)||manifest.filename!==backupFilename(manifest.device,new Date(manifest.time),manifest.offset)||typeof manifest.workbook?.id!=='string'||typeof manifest.workbook.title!=='string'||!Number.isSafeInteger(manifest.bytes)||manifest.bytes<1||!Array.isArray(manifest.parts)||manifest.parts.length!==Math.ceil(manifest.bytes/partBytes)||!Number.isSafeInteger(manifest.originals)||manifest.originals<0||!Number.isSafeInteger(manifest.photos)||manifest.photos<0||!manifest.source||!['current','file'].includes(manifest.source.kind)||manifest.source.name!==undefined&&typeof manifest.source.name!=='string')throw Error('Invalid full-backup manifest. Nothing was restored.');
    let size=0;
    for(const [index,part]of manifest.parts.entries()){
      if(!part||!revision(part.sha)||!Number.isSafeInteger(part.bytes)||part.bytes!==Math.min(partBytes,manifest.bytes-index*partBytes))throw Error('Invalid full-backup part manifest. Nothing was restored.');
      size+=part.bytes;
    }
    if(size!==manifest.bytes)throw Error('Incomplete full-backup manifest. Nothing was restored.');
    const parts:Blob[]=[];
    for(const part of manifest.parts)parts.push(await readBlob(client,part.sha,part.bytes));
    const backup=await validatedBackup(new Blob(parts));
    if(backup.state.book.id!==manifest.workbook.id||backup.state.book.title!==manifest.workbook.title||backup.originals.filter(original=>!original.omitted).length!==manifest.originals||(backup.photos?.length??0)!==manifest.photos)throw Error('Full-backup contents differ from the selected snapshot. Nothing was restored.');
    const missing=missingPhotoIds(backup);
    if(missing.length)backup.missingPhotos=missing;
    return backup;
  },600000);
}
