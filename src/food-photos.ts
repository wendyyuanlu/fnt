import {bytes64,unbase64} from './archive';
import {allTables,type Workbook} from './model';
import {ingredientRecord} from './food-capture';

export const photoByteLimit=12*1024*1024;
export interface PhotoBlob{
  id:string;digest:string;mime:string;bytes:number;blob:Blob;
}
export interface PhotoArchive{
  id:string;digest:string;mime:string;bytes:number;data:string;
}
const imageTypes=new Set(['image/jpeg','image/png','image/webp','image/gif']);
const safeId=(value:unknown):value is string=>typeof value==='string'&&/^[\w.-]{1,128}$/.test(value);
export function referencedPhotoIds(book:Workbook):Set<string>{
  const data=book.foodCapture,ids=new Set(data?.photos.map(photo=>photo.id));
  for(const food of data?.foods??[])for(const id of food.photos)ids.add(id);
  for(const details of Object.values(data?.ingredientDetails??{}))for(const id of details.photos)ids.add(id);
  for(const builder of [data?.builder,data?.ingredientNutrition?.builder,data?.mealNutrition?.builder]){
    for(const item of builder?.items??[])for(const id of item.photos)ids.add(id);
    for(const item of builder?.linkedIntents??[])for(const id of item.photos)ids.add(id);
  }
  return ids;
}
export interface MissingPhotoRow{id:string;name:string;date?:number;source:string;food:string}
export function missingPhotoRows(book:Workbook,missing:readonly string[]):MissingPhotoRow[]{
  const data=book.foodCapture,rows:MissingPhotoRow[]=[];
  for(const id of new Set(missing)){
    const photo=data?.photos.find(photo=>photo.id===id),uses:Omit<MissingPhotoRow,'id'|'name'>[]=[];
    for(const food of data?.foods??[])if(food.photos.includes(id))uses.push({date:food.date,source:'Draft',food:food.values.food?.trim()||food.parts.map(part=>part.text).filter(Boolean).join('; ')||'(Unnamed food)'});
    for(const [identity,details]of Object.entries(data?.ingredientDetails??{}))if(details.photos.includes(id)){
      const [table,row]=identity.split(':'),present=allTables(book).some(source=>source.id===table&&source.rows.includes(row))&&data?.ingredientMappings.some(mapping=>mapping.table===table),record=present?ingredientRecord(book,{table,row}):undefined;
      uses.push({source:'Ingredient',food:record?.values.food?.trim()||identity});
    }
    for(const [builder,source]of [[data?.builder,'Nutrition'],[data?.ingredientNutrition?.builder,'Ingredients nutrition'],[data?.mealNutrition?.builder,'Meals nutrition']] as const){
      for(const item of builder?.items??[])if(item.photos.includes(id))uses.push({date:'date'in item?item.date:undefined,source,food:item.name||item.originalName||'(Unnamed food)'});
      for(const item of builder?.linkedIntents??[])if(item.photos.includes(id))uses.push({date:item.date,source,food:item.values.food?.trim()||'(Unnamed food)'});
    }
    const unique=new Map(uses.map(use=>[JSON.stringify(use),use]));
    for(const use of unique.size?unique.values():[{date:photo?.date,source:'Photo library',food:'No linked food'}])rows.push({id,name:photo?.name||id,...use});
  }
  return rows;
}
export function validatePhotoArchives(value:unknown):asserts value is PhotoArchive[]{
  if(!Array.isArray(value)||value.length>100000)throw Error('Invalid photo archive.');
  const seen=new Set<string>();
  for(const photo of value){
    if(!photo||typeof photo!=='object'||!safeId(photo.id)||seen.has(photo.id)||typeof photo.digest!=='string'||!/^[a-f0-9]{64}$/.test(photo.digest)||!imageTypes.has(photo.mime)||!Number.isSafeInteger(photo.bytes)||photo.bytes<=0||photo.bytes>photoByteLimit||typeof photo.data!=='string'||photo.data.length!==4*Math.ceil(photo.bytes/3)||!/^[A-Za-z0-9+/]*={0,2}$/.test(photo.data))throw Error('Invalid photo archive entry.');
    seen.add(photo.id);
  }
}
function imageSignature(bytes:Uint8Array,mime:string):boolean{
  const text=(start:number,length:number)=>String.fromCharCode(...bytes.slice(start,start+length));
  if(mime==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  if(mime==='image/png')return bytes.length>=8&&[137,80,78,71,13,10,26,10].every((value,index)=>bytes[index]===value);
  if(mime==='image/gif')return text(0,6)==='GIF87a'||text(0,6)==='GIF89a';
  return mime==='image/webp'&&text(0,4)==='RIFF'&&text(8,4)==='WEBP';
}
function validatePhotoSource(id:string,mime:string,bytes:number,expected?:Pick<PhotoBlob,'digest'|'mime'|'bytes'>):void{
  if(!safeId(id)||!imageTypes.has(mime))throw Error('Choose a JPEG, PNG, WebP or GIF photo. Other formats must be converted on your device first.');
  if(!bytes||bytes>photoByteLimit)throw Error('Each photo must be nonempty and at most 12 MB.');
  if(expected&&(expected.bytes!==bytes||expected.mime!==mime))throw Error('Photo size or type differs from its saved metadata. Nothing was replaced.');
}
export async function inspectPhoto(id:string,blob:Blob,expected?:Pick<PhotoBlob,'digest'|'mime'|'bytes'>):Promise<PhotoBlob>{
  validatePhotoSource(id,blob.type,blob.size,expected);
  const metadata=await inspectPhotoBytes(id,blob.type,new Uint8Array(await blob.arrayBuffer()),expected);
  return{...metadata,blob};
}
export async function inspectPhotoBytes(id:string,mime:string,data:Uint8Array,expected?:Pick<PhotoBlob,'digest'|'mime'|'bytes'>):Promise<Omit<PhotoBlob,'blob'>>{
  validatePhotoSource(id,mime,data.byteLength,expected);
  if(!imageSignature(data,mime))throw Error('The photo contents do not match its image format.');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(data))),value=>value.toString(16).padStart(2,'0')).join('');
  if(expected&&expected.digest!==digest)throw Error('Photo checksum mismatch. The saved photo was not replaced.');
  return{id,digest,mime,bytes:data.byteLength};
}
export async function encodePhotoArchives(photos:PhotoBlob[]):Promise<PhotoArchive[]>{
  const archives:PhotoArchive[]=[];
  for(const photo of photos){
    validatePhotoSource(photo.id,photo.blob.type,photo.blob.size,photo);
    const bytes=new Uint8Array(await photo.blob.arrayBuffer());
    await inspectPhotoBytes(photo.id,photo.blob.type,bytes,photo);
    archives.push({id:photo.id,digest:photo.digest,mime:photo.mime,bytes:photo.bytes,data:bytes64(bytes)});
  }
  return archives;
}
export async function decodePhotoArchives(photos:PhotoArchive[]):Promise<PhotoBlob[]>{
  validatePhotoArchives(photos);
  const decoded:PhotoBlob[]=[];
  for(const photo of photos){
    const bytes=unbase64(photo.data),metadata=await inspectPhotoBytes(photo.id,photo.mime,bytes,photo);
    decoded.push({...metadata,blob:new Blob([bytes],{type:photo.mime})});
  }
  return decoded;
}
