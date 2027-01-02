import {compressArchive,decompressArchive} from './archive';
import {rebaseSyncHistory,sameSharedWorkbook} from './sync-merge';
import {validatedSyncMerge} from './sync-merge-validation';
import {compactPrivateSyncEnvelope,validateBook} from './storage';
import {gitBlobByteLimit,gitBlobSHA} from './github-client';
import {captureNutritionReview,queueNutritionReview} from './ingredient-edit';
import {prepareDraftLogGroup,type PreparedDraftLogGroupData} from './draft-logging';
import type {NutritionTarget} from './food-capture';
import type {Workbook} from './model';
import type {UndoHistory} from './undo-history';

export interface DraftLogCodecRequest{kind:'draft-log-prepare';book:Workbook;ids:readonly string[];scope:{date:number;target:NutritionTarget}}
export type SyncCodecRequest=DraftLogCodecRequest|{kind:'capture';book:Workbook}|{kind:'snapshot-pack';book:Workbook;time:string;device:string}|{kind:'pack';value:unknown}|{kind:'unpack';value:string;compact?:boolean}|{kind:'primary-unpack';value:string}|{kind:'unpack-blob';blob:Blob;sha:string;compact?:boolean}|{kind:'equal';local:Workbook;remote:Workbook}|{kind:'merge';base:Workbook;local:Workbook;remote:Workbook}|{kind:'nutrition';before:Workbook;after:Workbook}|{kind:'history';before:Workbook;after:Workbook;history:UndoHistory};
export type SyncCodecMessage={kind:'complete';request:SyncCodecRequest}|{kind:'start';operation:'merge'|'equal'|'history'|'nutrition'}|{kind:'part';field:string;value:unknown}|{kind:'run'};
export function syncCodec(request:SyncCodecRequest):unknown{
  if(request.kind==='primary-unpack')return decompressArchive(request.value);
  if(request.kind==='unpack-blob')return(async()=>{
    if(!/^[a-f0-9]{40}$/i.test(request.sha)||!Number.isSafeInteger(request.blob.size)||request.blob.size<1||request.blob.size>gitBlobByteLimit)throw Error('Invalid saved GitHub blob. Nothing was restored.');
    const bytes=new Uint8Array(await request.blob.arrayBuffer());
    if(bytes.byteLength!==request.blob.size||await gitBlobSHA(bytes)!==request.sha)throw Error('Saved GitHub workbook checksum mismatch. Nothing was restored.');
    const decoded=unpackBytes(bytes);return request.compact?compactPrivateSyncEnvelope(decoded):decoded;
  })();
  if(request.kind==='draft-log-prepare')return prepareDraftLogGroup(request.book,request.ids,request.scope).then((prepared):PreparedDraftLogGroupData=>{
    const {sourceBook,...result}=prepared;return result;
  });
  if(request.kind==='capture')return structuredClone(request.book);
  if(request.kind==='equal')return sameSharedWorkbook(request.local,request.remote);
  if(request.kind==='merge'){
    const merged=validatedSyncMerge(request.base,request.local,request.remote);
    return{...merged,unchangedLocal:sameSharedWorkbook(merged.local,request.local),unchangedRemote:sameSharedWorkbook(merged.local,request.remote)};
  }
  if(request.kind==='history')return rebaseSyncHistory(request.before,request.after,request.history,validatedSyncMerge);
  if(request.kind==='nutrition'){
    const book=structuredClone(request.after),before=captureNutritionReview(request.before),previous=book.foodCapture?.nutritionConflicts;
    queueNutritionReview(book,before);
    return{book,changed:previous!==book.foodCapture?.nutritionConflicts};
  }
  if(request.kind==='pack'||request.kind==='snapshot-pack'){
    const text=JSON.stringify(request.kind==='pack'?{format:'fnt-sync-v2',payload:compressArchive(request.value)}:{
      format:'fnt-comparison-snapshot',version:1,time:request.time,device:request.device,workbook:request.book.id,payload:compressArchive(request.book),
    }),bytes=new TextEncoder().encode(text);
    let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return btoa(binary);
  }
  const bytes=Uint8Array.from(atob(request.value.replace(/\s/g,'')),char=>char.charCodeAt(0));
  const decoded=unpackBytes(bytes);return request.compact?compactPrivateSyncEnvelope(decoded):decoded;
}
function unpackBytes(bytes:Uint8Array):unknown{
  const envelope=JSON.parse(new TextDecoder().decode(bytes)) as {format?:string;payload?:string};
  const decoded=envelope.format==='fnt-sync-v2'&&typeof envelope.payload==='string'?decompressArchive(envelope.payload):envelope;
  if(decoded&&typeof decoded==='object'&&'format'in decoded&&decoded.format==='fnt-sync-v1')validateBook('book'in decoded?decoded.book:undefined);
  return decoded;
}
