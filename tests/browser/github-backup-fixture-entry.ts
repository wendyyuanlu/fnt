import {stringifyArchive} from '../../src/archive';
import {addDraftFood,captureData,newNutritionBatch} from '../../src/food-capture';
import {newConverterState} from '../../src/nutrition-converter';
import {inspectPhoto} from '../../src/food-photos';
import {blankSheet,createDemo,setInput,uid} from '../../src/model';
import {masterLogging} from '../../src/day-logging';
import {Store,type LocalState,type SyncConfig} from '../../src/storage';
import {syntheticConverterBook} from '../converter-polish-fixture';
export {comparisonSnapshot} from '../../src/github-snapshots';
export {syncCodec} from '../../src/sync-codec';

export async function seed(config:SyncConfig,name='Pixel - Chrome',missingPhotos=false,withPhotoLog=false){
  const store=await Store.open(),book=createDemo(),photo=await inspectPhoto(uid(),new Blob([new Uint8Array([137,80,78,71,13,10,26,10,1])],{type:'image/png'}));
  book.title='CURRENT_APP_SENTINEL';
  captureData(book).photos.push({id:photo.id,name:'Invented backup.png',date:46000,digest:photo.digest,mime:photo.mime,bytes:photo.bytes});
  if(missingPhotos)captureData(book).photos.push({id:uid(),name:'Missing invented.png',date:46000,digest:photo.digest,mime:photo.mime,bytes:photo.bytes});
  const original={id:uid(),name:'Invented unchanged.xlsx',data:btoa('INVENTED_ORIGINAL_BYTES')};
  if(withPhotoLog){
    const sheet=blankSheet('Emergency photo log',8,14);book.sheets.push(sheet);
    const table={id:uid(),name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,6).map(row=>row.id),columns:['Date','Weight','isDay','Food','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Grams','Amount','Unit','Exercise'].map((name,index)=>({id:uid(),name,column:sheet.columns[index].id}))};
    book.tables.push(table);
    for(const column of table.columns)setInput(book,sheet,table.header,column.column,column.name);
    setInput(book,sheet,sheet.rows[1].id,sheet.columns[0].id,'46000');
    setInput(book,sheet,sheet.rows[1].id,sheet.columns[1].id,'80');
    for(const row of table.rows)setInput(book,sheet,row,sheet.columns[2].id,'=[@Weight]<>""');
    sheet.dayLogging=masterLogging(book,sheet).config;
  }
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
export async function seedCapturedRequest(){
  await seed({owner:'synthetic',repo:'private-full-backups',branch:'main',path:'fnt-data.json'});
  const store=await Store.open();
  try{
    const saved=(await store.load())!,book=saved.book,data=captureData(book);
    data.builder=newNutritionBatch(book,[],'Captured request survives interruption');
    data.builder.generated=true;data.builder.prompt='GENERATED_REQUEST_SENTINEL';data.builderRequest=data.builder.id;
    data.converter={...newConverterState(data.builder.id),raw:'RETURNED_GEMINI_RESPONSE_SENTINEL'};
    data.requestHistory=[{id:data.builder.id,batch:structuredClone(data.builder),converter:structuredClone(data.converter)}];
    await store.save(book,saved.version,'Generated synthetic nutrition request',true);
    return{book:book.id,batch:data.builder.id,raw:data.converter.raw,title:book.title};
  }finally{store.close();}
}
export async function seedIndependentRecovery(){
  const captured=await seedCapturedRequest(),store=await Store.open();
  try{
    const saved=(await store.load())!,source={book:saved.book,kind:'Saved',label:'Invented retained source'};
    await store.saveComparisonReview('synthetic-retained-review',{left:source,right:source,baseRevision:saved.book.revision,view:{
      choices:Array.from({length:603},(_,i)=>({key:`synthetic-choice-${i}`,side:i%2?'left':'right'})),
      history:[[]],category:'all',specific:'',region:0,context:'2',firstCell:true,linked:true,choiceScope:'filtered',keepScope:'difference',latest:[],uploads:{},
    }},true);
    return{...captured,pending:saved.pending.map(operation=>operation.id)};
  }finally{store.close();}
}
export async function seedLegacyRecovery(){
  const book=createDemo();book.title='INVENTED_LEGACY_WORKBOOK';
  const updated=new Date().toISOString(),saved:LocalState={book,version:1,pending:[{id:uid(),label:'Synthetic legacy user edit',time:updated}],updated};
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open('fnt-workbook-v1',2);
    request.onupgradeneeded=()=>{
      request.result.createObjectStore('state');
      for(const name of ['history','originals','photos'])request.result.createObjectStore(name,{keyPath:'id'});
    };
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
  try{
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('state','readwrite');tx.objectStore('state').put(saved,'current');
      tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close();}
}
export async function inspectIndependentRecovery(){
  const store=await Store.open();
  try{
    const state=(await store.load())!,review=await store.comparisonReview('synthetic-retained-review');
    const photos=await Promise.all((state.book.foodCapture?.photos??[]).map(async metadata=>{
      const photo=await store.photo(metadata.id);return{id:photo.id,digest:photo.digest,bytes:[...new Uint8Array(await photo.blob.arrayBuffer())]};
    }));
    return{state,history:await store.undoHistory(state.version,state.book.id),review,photos,originals:await store.originals()};
  }finally{store.close();}
}
export async function installStorageGateFixture(){
  const store=await Store.open();
  try{
    const saved=(await store.load())!,book=syntheticConverterBook();
    book.catalogMigrations=saved.book.catalogMigrations;delete book.foodCapture!.builder;
    await store.save(book,saved.version,'Invented strict storage-gate fixture');
    sessionStorage.setItem('fnt-current-sheet',book.sheets[1].id);
  }finally{store.close();}
}
export async function local(){
  const store=await Store.open();
  try{return{state:await store.load(),device:await store.comparisonDeviceName(),history:(await store.history()).map(item=>({label:item.label,backup:!!item.backup})),originals:await store.originals()};}
  finally{store.close();}
}
export async function seedReconnect(config?:SyncConfig){
  const store=await Store.open(),book=createDemo(),original={id:uid(),name:'Reconnect.xlsx',data:btoa('SYNTHETIC_RECONNECT_BYTES')};
  book.title='RECONNECT_BASELINE';
  try{
    let saved=await store.save(book,0,'Synthetic reconnect seed',false,original);
    if(config){
      saved=await store.metadata(saved.version,state=>({...state,sync:config}));
      saved=await store.acceptSync(saved.version,config,{sha:'e'.repeat(40),confirmed:book,acknowledged:saved.pending.map(op=>op.id)},book);
      await store.rememberSyncToken(config,'invented');
    }
    return{state:saved,originals:[original]};
  }finally{store.close();}
}
export async function seedPhotoWarning(config:SyncConfig){
  await seed(config,'Photo warning fixture',true);
  const store=await Store.open();
  try{
    const saved=(await store.load())!,book=saved.book,data=captureData(book),missing=data.photos[1];
    missing.id='missing-soup-photo';missing.name='Invented soup.png';
    const food=addDraftFood(book,46000);food.values.food='Invented soup';food.photos=[missing.id];
    const next=addDraftFood(book,46001);next.values.food='Invented toast';next.photos=[missing.id];
    const changed=await store.save(book,saved.version,'Synthetic food references');
    const accepted=await store.acceptSync(changed.version,config,{sha:'e'.repeat(40),confirmed:book,acknowledged:changed.pending.map(op=>op.id)},book);
    await store.metadata(accepted.version,state=>({...state,syncPaused:true,syncReview:true}));
    return{format:'fnt-sync-v1',book,operations:[]};
  }finally{store.close();}
}
export function existingFile(){
  const book=createDemo();book.title='EXISTING_FILE_SENTINEL';
  return stringifyArchive({format:'fnt-backup',version:1,state:{book,version:3,pending:[{id:'existing-file-change',label:'Existing file edit',time:'2026-11-27T00:00:00Z'}],updated:'2026-11-27T00:00:00Z'},originals:[]});
}
