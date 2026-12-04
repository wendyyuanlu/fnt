import {stringifyArchive} from '../../src/archive';
import {captureData} from '../../src/food-capture';
import {inspectPhoto} from '../../src/food-photos';
import {createDemo,uid} from '../../src/model';
import {Store,type SyncConfig} from '../../src/storage';

export async function seed(config:SyncConfig,name='Pixel - Chrome',missingPhotos=false){
  const store=await Store.open(),book=createDemo(),photo=await inspectPhoto(uid(),new Blob([new Uint8Array([137,80,78,71,13,10,26,10,1])],{type:'image/png'}));
  book.title='CURRENT_APP_SENTINEL';
  captureData(book).photos.push({id:photo.id,name:'Invented backup.png',date:46000,digest:photo.digest,mime:photo.mime,bytes:photo.bytes});
  if(missingPhotos)captureData(book).photos.push({id:uid(),name:'Missing invented.png',date:46000,digest:photo.digest,mime:photo.mime,bytes:photo.bytes});
  const original={id:uid(),name:'Invented unchanged.xlsx',data:btoa('INVENTED_ORIGINAL_BYTES')};
  try{
    const saved=await store.save(book,0,'Synthetic pending edits',false,original,{photos:[photo]});
    await store.metadata(saved.version,state=>({...state,sync:config,syncPaused:true,remoteSha:'e'.repeat(40)}));
    await store.rememberSyncToken(config,'invented');
    if(name)await store.rememberComparisonDeviceName(name);
  }finally{store.close();}
}
export async function existingMissingFile(){
  const store=await Store.open();
  try{
    const backup=await store.backup((await store.load())!);
    backup.state.book.title='EXISTING_FILE_SENTINEL';
    return stringifyArchive(backup);
  }finally{store.close();}
}
export async function local(){
  const store=await Store.open();
  try{return{state:await store.load(),device:await store.comparisonDeviceName(),history:(await store.history()).map(item=>({label:item.label,backup:!!item.backup})),originals:await store.originals()};}
  finally{store.close();}
}
export function existingFile(){
  const book=createDemo();book.title='EXISTING_FILE_SENTINEL';
  return stringifyArchive({format:'fnt-backup',version:1,state:{book,version:3,pending:[{id:'existing-file-change',label:'Existing file edit',time:'2026-11-27T00:00:00Z'}],updated:'2026-11-27T00:00:00Z'},originals:[]});
}
