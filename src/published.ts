import {parseArchive} from './archive';
import {validateBackup,validateBook,validateFullBackupOriginalBytes,type Backup,type LocalState} from './storage';
import {decodePhotoArchives,referencedPhotoIds,type PhotoBlob} from './food-photos';
import type {Workbook} from './model';

export interface PublishedTestingWorkbook {format:'fnt-published-testing';version:1|2;id:string;book:Workbook;originals?:Backup['originals'];photos?:PhotoBlob[];missingPhotos?:string[]}
export async function publishedTestingId(fetcher:typeof fetch=fetch):Promise<string>{
  const response=await fetcher('./testing-workbook-version.json',{cache:'no-store'});
  if(!response.ok)throw Error(`Published testing version could not be loaded (${response.status}).`);
  if(response.headers.get('X-Fnt-Offline-Cache')==='1')throw Error('The network is unavailable; the cached publication is not a verified latest version.');
  const value:unknown=await response.json();
  if(!value||typeof value!=='object'||!('format'in value)||value.format!=='fnt-published-version'||!('version'in value)||value.version!==1||!('id'in value)||typeof value.id!=='string'||!value.id)throw Error('Invalid published testing version.');
  return value.id;
}
export async function loadPublishedTesting(fetcher:typeof fetch=fetch,expectedId?:string):Promise<PublishedTestingWorkbook>{
  const response=await fetcher('./testing-workbook.json',{cache:'no-store'});
  if(!response.ok)throw Error(`Published testing workbook could not be loaded (${response.status}).`);
  const value=parseArchive(await response.text());
  if(!value||typeof value!=='object'||!('format'in value)||value.format!=='fnt-published-testing'||!('version'in value)||(value.version!==1&&value.version!==2)||!('id'in value)||typeof value.id!=='string'||!value.id||!('book'in value))throw Error('Invalid published testing workbook.');
  if(expectedId!==undefined&&value.id!==expectedId)throw Error('Published testing data changed while loading. Reload to try again.');
  if(value.version===2){
    if(!('originals'in value)||!Array.isArray(value.originals))throw Error('Full published workbook is missing its original archive manifest.');
    const photos='photos'in value?value.photos:[],missingPhotos='missingPhotos'in value?value.missingPhotos:[];
    if(!Array.isArray(photos)||!Array.isArray(missingPhotos))throw Error('Invalid published photo archive manifest.');
    const backup:Parameters<typeof validateBackup>[0]={format:'fnt-backup',version:1,state:{book:value.book,version:0,pending:[],updated:''},originals:value.originals,photos,missingPhotos};
    const book=validateBackup(backup);validateFullBackupOriginalBytes(backup.originals);
    if(backup.originals.some(original=>original.omitted))throw Error('Full published workbook cannot omit preserved original workbook bytes.');
    const archives=backup.photos??[],declaredMissing=backup.missingPhotos??[],referenced=referencedPhotoIds(book),available=new Set(archives.map(photo=>photo.id)),missing=new Set(declaredMissing);
    if([...referenced].some(id=>!available.has(id)&&!missing.has(id))||[...missing].some(id=>!referenced.has(id)||available.has(id)))throw Error('Published workbook has undeclared or inconsistent missing photo originals.');
    return{format:'fnt-published-testing',version:2,id:value.id,book,originals:backup.originals,photos:await decodePhotoArchives(archives),missingPhotos:declaredMissing};
  }
  validateBook(value.book);
  if(value.book.importReport||value.book.references?.some(source=>source.origin))throw Error('Published testing data must not require private original attachments.');
  return {format:'fnt-published-testing',version:1,id:value.id,book:value.book};
}
export function untouchedStarter(state:LocalState,originals:number):boolean{
  const labels=new Set(['Create starter workbook','Create starter workbook with original Dropdowns catalogs','Add original Dropdowns catalogs','Move dropdown records into DD storage','Visit table','Load published testing workbook','Initialize Master date pages']);
  return !state.sync&&originals===0&&state.pending.length>0&&state.pending.every(p=>labels.has(p.label));
}
