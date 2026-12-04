import 'fake-indexeddb/auto';
import {Gunzip,gzipSync,strToU8} from 'fflate';
import {describe,expect,it,vi} from 'vitest';
import {bytes64,compressArchive,parseArchive,stringifyArchive} from '../src/archive';
import {backupIdentity} from '../src/device-identity';
import {captureData} from '../src/food-capture';
import {inspectPhoto} from '../src/food-photos';
import {githubBackupDecodeLimit,listFullBackups,prepareCurrentFullBackup,prepareExistingFullBackup,readFullBackup,uploadFullBackup} from '../src/github-backups';
import {createDemo,key,uid} from '../src/model';
import type {Ast} from '../src/formula';
import {Store,type SyncConfig} from '../src/storage';
import {backupConfig,backupServer} from './github-backup-fixture';

const config:SyncConfig=backupConfig;
const identity=()=>backupIdentity('Pixel - Chrome',new Date(2026,10,28,14,13,40));
const server=backupServer;
async function fixture(originalData?:string){
  const name=uid(),store=await Store.open(name),book=createDemo(),photo=await inspectPhoto(uid(),new Blob([new Uint8Array([137,80,78,71,13,10,26,10,7])],{type:'image/png'}));
  captureData(book).photos.push({id:photo.id,name:'Invented.png',date:46000,digest:photo.digest,mime:photo.mime,bytes:photo.bytes});
  const original={id:uid(),name:'Original synthetic.xlsx',data:originalData??btoa('ORIGINAL_BYTES')};
  if(originalData!==undefined)book.importReport={entries:[],formulaCount:0,unsupported:{},originalId:original.id};
  let state=await store.save(book,0,'Unsent synthetic workbook',false,original,{photos:[photo]});
  state=await store.metadata(state.version,state=>({...state,sync:config,remoteSha:'d'.repeat(40)}));
  await store.rememberSyncToken(config,'not-in-backup');
  return{store,state,photo,original,name};
}
describe('complete GitHub backups',()=>{
  it('packs and transfers a workbook whose repeated formula expansion exceeds 380 MiB without expanding its archive',async()=>{
    const {store,state}=await fixture(),remote=server(),volatile=structuredClone(state),sheet=volatile.book.sheets[0];
    const formula:Ast={kind:'literal',value:'Synthetic repeated expression '.repeat(2400)},rows=Array.from({length:6100},()=>({id:uid()}));
    expect(new TextEncoder().encode(JSON.stringify(formula)).byteLength*rows.length).toBeGreaterThan(380*1024*1024);
    sheet.rows.push(...rows);
    for(const row of rows)sheet.cells[key(row.id,sheet.columns[0].id)]={formula};
    try{
      const archive=await prepareCurrentFullBackup(store,volatile,true,{withoutPhotos:true,recovery:{capturedAt:new Date().toISOString(),localSaveConfirmed:false,editor:{sheet:sheet.id,row:rows[0].id,column:sheet.columns[0].id,text:'Uncommitted newest text',literal:true}}});
      expect(archive.data!.byteLength).toBeLessThan(2*1024*1024);
      const saved=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher),received=await readFullBackup(config,'invented',saved,remote.fetcher);
      expect(received.state.book.sheets[0].cells[key(rows.at(-1)!.id,sheet.columns[0].id)].formula).toEqual(formula);
      expect(received.recovery?.editor?.text).toBe('Uncommitted newest text');
      expect(received.recovery?.localSaveConfirmed).toBe(false);
    }finally{store.close();}
  });
  it('uploads the frozen unsaved workbook without any local write or browser Blob read during publication',async()=>{
    const {store,state}=await fixture(),remote=server(),volatile=structuredClone(state);
    volatile.book.title='Volatile edits not saved locally';volatile.book.revision++;
    const write=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(()=>{throw new DOMException('Synthetic full local storage','QuotaExceededError');});
    let blobRead:ReturnType<typeof vi.spyOn>|undefined;
    try{
      const archive=await prepareCurrentFullBackup(store,volatile);
      blobRead=vi.spyOn(Blob.prototype,'arrayBuffer').mockRejectedValue(new DOMException('Synthetic inaccessible Blob backing file','NotReadableError'));
      const saved=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher);
      expect(write).not.toHaveBeenCalled();expect(blobRead).not.toHaveBeenCalled();
      blobRead.mockRestore();blobRead=undefined;
      const received=await readFullBackup(config,'invented',saved,remote.fetcher);
      expect(received.state.book.title).toBe(volatile.book.title);
      expect(received.state.pending).toEqual(state.pending);
      expect((await store.load())!.book.title).toBe(state.book.title);
      expect(remote.files().get(config.path)).toBe(remote.live);
    }finally{blobRead?.mockRestore();write.mockRestore();store.close();}
  });
  it('can explicitly publish a workbook-only rescue copy when local reads and Blob reads are unavailable',async()=>{
    const {store,state,photo}=await fixture(),remote=server();
    const reads=vi.spyOn(store,'backup').mockRejectedValue(Error('Synthetic unavailable local archive'));
    const blobRead=vi.spyOn(Blob.prototype,'arrayBuffer').mockRejectedValue(new DOMException('Synthetic inaccessible Blob','NotReadableError'));
    try{
      const archive=await prepareCurrentFullBackup(store,state,true,{withoutPhotos:true});
      expect(archive.missingPhotos).toContain(photo.id);expect(archive.photos).toBe(0);
      const saved=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher);
      expect(reads).not.toHaveBeenCalled();expect(blobRead).not.toHaveBeenCalled();
      blobRead.mockRestore();
      const received=await readFullBackup(config,'invented',saved,remote.fetcher);
      expect(received.state.book).toEqual(state.book);expect(received.missingPhotos).toContain(photo.id);
      expect(remote.files().get(config.path)).toBe(remote.live);
    }finally{blobRead.mockRestore();reads.mockRestore();store.close();}
  });
  it('includes queued unsaved photo originals but retains strict photo-completeness consent',async()=>{
    const {store,state}=await fixture(),queued=await inspectPhoto(uid(),new Blob([new Uint8Array([137,80,78,71,13,10,26,10,9])],{type:'image/png'}));
    const volatile=structuredClone(state);
    captureData(volatile.book).photos.push({id:queued.id,name:'Queued.png',date:46000,digest:queued.digest,mime:queued.mime,bytes:queued.bytes});
    try{
      const archive=await prepareCurrentFullBackup(store,volatile,false,{photos:[queued]});
      const backup=parseArchive(new TextDecoder().decode(archive.data!)) as Awaited<ReturnType<Store['backup']>>;
      expect(backup.photos?.map(photo=>photo.id)).toContain(queued.id);
      expect(await store.missingPhotoIds(volatile.book)).toContain(queued.id);
      await expect(prepareCurrentFullBackup(store,volatile,false,{withoutPhotos:true})).rejects.toThrow('Photo originals are missing');
    }finally{store.close();}
  });
  it('uses the exact requested local-clock filename and preserves one identity for upload plus download',()=>{
    expect(identity().filename).toBe('pixel-chrome_26-11-28_14-13-40.fnt.json');
    expect(backupIdentity(' Desktop / Edge ',new Date(2026,0,2,3,4,5)).filename).toBe('desktop-edge_26-01-02_03-04-05.fnt.json');
  });
  it('uploads, lists, verifies and restores parsed data without original Excel bytes, acknowledging local edits or replacing the live sync file',async()=>{
    const {store,state,photo,original}=await fixture(),remote=server(),target=await Store.open(uid());
    try{
      const archive=await prepareCurrentFullBackup(store,state),before=await store.load(),saved=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher);
      expect(saved.filename).toBe(identity().filename);expect(saved.path).toContain(saved.filename+'.manifest.json');
      expect(remote.files().get(config.path)).toBe(remote.live);
      expect(await store.load()).toEqual(before);expect(await store.syncToken(config)).toBe('not-in-backup');
      expect(await listFullBackups(config,'invented',remote.fetcher)).toEqual([saved]);
      const backup=await readFullBackup(config,'invented',saved,remote.fetcher);
      expect(backup.state).toEqual(state);expect(backup.originals).toEqual([{id:original.id,name:original.name,data:'',omitted:true}]);expect(backup.photos).toHaveLength(1);
      expect(archive.originals).toBe(0);expect(await store.originals()).toEqual([original]);
      expect(stringifyArchive(backup)).not.toContain('not-in-backup');
      const previous=await target.save(createDemo(),0,'Target pending edit');
      const restored=await target.restore(backup,previous.version);
      expect(restored.book).toEqual(state.book);expect(restored.sync).toBeUndefined();expect(restored.remoteSha).toBeUndefined();
      expect(restored.pending.map(op=>op.id)).toEqual(expect.arrayContaining([...state.pending,...previous.pending].map(op=>op.id)));
      expect(await target.photo(photo.id,photo)).toEqual(photo);
      expect((await target.history()).some(item=>item.label==='Before backup restore'&&!!item.backup)).toBe(true);
    }finally{store.close();target.close();}
  });
  it('preserves selected file bytes and provenance, and never reads or replaces the current workbook',async()=>{
    const {store,state}=await fixture(),remote=server();
    try{
      const backup=await store.backup(state),file=new File([JSON.stringify({format:'fnt-compressed-v1',payload:compressArchive(backup)})],'older-device-backup.json');
      const current=await store.load(),archive=await prepareExistingFullBackup(file);
      expect(archive.source).toEqual({kind:'file',name:file.name});
      const saved=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher),manifest=JSON.parse(remote.blobs.get(saved.sha)!.toString());
      const bytes=Buffer.concat(manifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!));
      expect(bytes).toEqual(Buffer.from(await file.arrayBuffer()));expect(manifest.source.name).toBe(file.name);
      expect((await readFullBackup(config,'invented',saved,remote.fetcher)).state).toEqual(backup.state);
      expect(await store.load()).toEqual(current);expect(remote.files().get(config.path)).toBe(remote.live);
    }finally{store.close();}
  });
  it.each(['valid','empty','malformed'] as const)('omits current original bytes but preserves legacy file/repository encoding checks: %s',async kind=>{
    const data={valid:' \n'+btoa('ORIGINAL_BYTES')+'\t',empty:'',malformed:'@@'}[kind],{store,state,original}=await fixture(data),remote=server();
    try{
      const backup=await store.backup(state),native=parseArchive(await(await store.backupBlob(state)).text()) as typeof backup;
      expect(native.originals).toEqual([original]);
      const file=new File([stringifyArchive(backup)],'synthetic-original.fnt.json');
      const current=await prepareCurrentFullBackup(store,state);
      expect((parseArchive(await current.blob.text()) as typeof backup).originals).toEqual([{id:original.id,name:original.name,data:'',omitted:true}]);
      expect(await store.originals()).toEqual([original]);
      if(kind==='valid'){
        const existing=await prepareExistingFullBackup(file);
        expect(existing.blob).toBe(file);
        const uploaded=await uploadFullBackup(config,'invented',existing,identity(),remote.fetcher);
        expect((await readFullBackup(config,'invented',uploaded,remote.fetcher)).originals[0].data).toBe(data);
        const manifest=JSON.parse(remote.blobs.get(uploaded.sha)!.toString());
        expect(Buffer.concat(manifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!)).equals(Buffer.from(await file.arrayBuffer()))).toBe(true);
      }else{
        await expect((async()=>uploadFullBackup(config,'invented',await prepareExistingFullBackup(file),identity(),remote.fetcher))()).rejects.toThrow(/original.*encoding/i);
        expect(remote.requests).toEqual([]);
      }
      const selected=remote.seedFullBackup(backup,identity()),writes=remote.writes.length;
      if(kind==='valid')expect((await readFullBackup(config,'invented',selected,remote.fetcher)).originals[0].data).toBe(data);
      else await expect((async()=>store.restore(await readFullBackup(config,'invented',selected,remote.fetcher),state.version))()).rejects.toThrow(/original.*encoding/i);
      expect(remote.writes).toHaveLength(writes);expect(await store.load()).toEqual(state);
      expect(remote.files().get(config.path)).toBe(remote.live);
    }finally{store.close();}
  });
  it('preserves valid unpadded original-byte encoding without normalizing the selected file',async()=>{
    const data=btoa('ORIGINAL_BYTES').replace(/=+$/,''),{store,state}=await fixture(data);
    try{
      const file=new Blob([stringifyArchive(await store.backup(state))]),prepared=await prepareExistingFullBackup(file);
      expect(prepared.blob).toBe(file);
    }finally{store.close();}
  });
  it('creates distinct snapshots on same-second collisions and retries a raced branch without deleting another device edit',async()=>{
    const {store,state}=await fixture(),remote=server();
    try{
      remote.settings.race=1;const archive=await prepareCurrentFullBackup(store,state);
      const first=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher),second=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher);
      expect(first.filename).toBe(second.filename);expect(first.path).not.toBe(second.path);
      expect(await listFullBackups(config,'invented',remote.fetcher)).toHaveLength(2);
      expect(remote.files().get('OTHER_DEVICE_KEEP')).toBe(remote.live);expect(remote.files().get(config.path)).toBe(remote.live);
    }finally{store.close();}
  });
  it('roundtrips UTF-8 bytes split across multiple Git objects without truncating extra native backup content',async()=>{
    const {store,state}=await fixture(),remote=server();
    try{
      const backup=await store.backup(state),file=new Blob([JSON.stringify({...backup,syntheticExtra:'é'.repeat(600000)})]);
      const archive=await prepareExistingFullBackup(file),saved=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher);
      const manifest=JSON.parse(remote.blobs.get(saved.sha)!.toString());
      expect(manifest.parts).toHaveLength(2);expect(manifest.parts[0].bytes).toBe(1024*1024);
      expect(Buffer.concat(manifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!)).equals(Buffer.from(await file.arrayBuffer()))).toBe(true);
      expect((await readFullBackup(config,'invented',saved,remote.fetcher)).state.book).toEqual(state.book);
    }finally{store.close();}
  });
  it('bounds new index overhead before network writes, without imposing that index limit on the native archive',async()=>{
    const {store,state}=await fixture(),remote=server();
    try{
      const backup=await store.backup(state);backup.state.book.title='x'.repeat(1024*1024);
      const archive=await prepareExistingFullBackup(new Blob([stringifyArchive(backup)]));
      expect(archive.blob.size).toBeGreaterThan(1024*1024);
      await expect(uploadFullBackup(config,'invented',archive,identity(),remote.fetcher)).rejects.toThrow('index size');
      expect(remote.requests).toEqual([]);
    }finally{store.close();}
  });
  it('retains the one device-local name through reconnect, restore and storage reopen, never embedding it as a workbook preference',async()=>{
    const {store,state,name}=await fixture();
    try{
      await store.rememberComparisonDeviceName('Pixel - Chrome');
      await store.rememberSyncToken();expect(await store.comparisonDeviceName()).toBe('Pixel - Chrome');
      await store.rememberSyncToken(config,'reconnected');
      const backup=await store.backup(state);expect(stringifyArchive(backup)).not.toContain('Pixel - Chrome');
      const restored=await store.restore(backup,state.version);
      expect(restored.sync).toBeUndefined();expect(await store.comparisonDeviceName()).toBe('Pixel - Chrome');
      expect(await store.syncToken(config)).toBeUndefined();
      const reopened=await Store.open(name);
      try{expect(await reopened.comparisonDeviceName()).toBe('Pixel - Chrome');}finally{reopened.close();}
    }finally{store.close();}
  });
  it.each(['missing','damaged'] as const)('rejects %s photo originals without missing-image consent, without dropping any content',async kind=>{
    const {store,state}=await fixture(),remote=server();
    try{
      const backup=await store.backup(state);
      if(kind==='missing')backup.photos=[];
      else backup.photos![0].digest='f'.repeat(64);
      await expect(prepareExistingFullBackup(new Blob([stringifyArchive(backup)]))).rejects.toThrow(/photo|Photo/);
      expect(remote.writes).toEqual([]);
      if(kind==='missing'){
        const other=await Store.open(uid());
        try{const saved=await other.save(state.book,0,'Metadata only');await expect(prepareCurrentFullBackup(other,saved)).rejects.toThrow('Upload without images');}
        finally{other.close();}
      }
    }finally{store.close();}
  });
  it.each(['current','file'] as const)('uploads %s data with explicit missing-image consent, preserving available bytes, references and recovery',async source=>{
    const {store,state,photo,original}=await fixture(),remote=server(),target=await Store.open(uid());
    try{
      const missing={...state.book.foodCapture!.photos[0],id:uid(),name:'Missing invented.png'};
      captureData(state.book).photos.push(missing);
      const saved=await store.save(state.book,state.version,'Missing photo reference'),before=await store.load();
      const file=new File([stringifyArchive(await store.backup(saved))],'missing-invented.fnt.json');
      const prepare=(allow:boolean)=>source==='current'?prepareCurrentFullBackup(store,saved,allow):prepareExistingFullBackup(file,allow);
      await expect(prepare(false)).rejects.toThrow('Upload without images');
      expect(remote.requests).toEqual([]);
      const archive=await prepare(true);
      expect(archive.missingPhotos).toEqual([missing.id]);expect(archive.photos).toBe(1);
      if(source==='file')expect(archive.blob).toBe(file);
      const uploaded=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher);
      const restored=await readFullBackup(config,'invented',uploaded,remote.fetcher);
      expect(restored.state.book).toEqual(saved.book);expect(restored.originals).toEqual(source==='current'?[{id:original.id,name:original.name,data:'',omitted:true}]:[original]);
      expect(restored.missingPhotos).toEqual([missing.id]);expect(restored.photos?.map(photo=>photo.id)).toEqual([photo.id]);
      const initial=await target.save(createDemo(),0,'Retained pending target');
      const adopted=await target.restore(restored,initial.version);
      expect(adopted.book).toEqual(saved.book);expect(await target.photo(photo.id,photo)).toEqual(photo);
      expect(adopted.pending.map(item=>item.id)).toEqual(expect.arrayContaining(saved.pending.map(item=>item.id)));
      expect(await store.load()).toEqual(before);expect(remote.files().get(config.path)).toBe(remote.live);
      const manifest=JSON.parse(remote.blobs.get(uploaded.sha)!.toString());
      expect(Buffer.concat(manifest.parts.map((part:{sha:string})=>remote.blobs.get(part.sha)!))).toEqual(Buffer.from(await archive.blob.arrayBuffer()));
    }finally{store.close();target.close();}
  });
  it('accepts legacy missing references without rewriting selected bytes and still rejects damaged images and attachments with consent',async()=>{
    const {store,state}=await fixture();
    try{
      const backup=await store.backup(state);backup.photos=[];
      const file=new Blob([stringifyArchive(backup)]),archive=await prepareExistingFullBackup(file,true),remote=server();
      expect(archive.missingPhotos).toEqual(state.book.foodCapture!.photos.map(photo=>photo.id));
      expect(archive.blob).toBe(file);
      const uploaded=await uploadFullBackup(config,'invented',archive,identity(),remote.fetcher);
      expect((await readFullBackup(config,'invented',uploaded,remote.fetcher)).missingPhotos).toEqual(archive.missingPhotos);
      const damaged=await store.backup(state);damaged.photos![0].digest='f'.repeat(64);
      await expect(prepareExistingFullBackup(new Blob([stringifyArchive(damaged)]),true)).rejects.toThrow(/photo|Photo/);
      damaged.photos=[];damaged.originals[0].data='@@';
      await expect(prepareExistingFullBackup(new Blob([stringifyArchive(damaged)]),true)).rejects.toThrow(/original.*encoding/i);
    }finally{store.close();}
  });
  it('copies a newly original-free file byte-for-byte, restores its references, and rejects forged omission markers',async()=>{
    const {store,state,original}=await fixture(btoa('UNIQUE_ORIGINAL_BYTES')),target=await Store.open(uid()),remote=server();
    try{
      const current=await prepareCurrentFullBackup(store,state),file=new File([current.blob],'without-excel.fnt.json'),copy=await prepareExistingFullBackup(file);
      expect(copy.blob).toBe(file);expect(copy.originals).toBe(0);
      const uploaded=await uploadFullBackup(config,'invented',copy,identity(),remote.fetcher),backup=await readFullBackup(config,'invented',uploaded,remote.fetcher);
      expect(backup.state).toEqual(state);expect(backup.originals).toEqual([{id:original.id,name:original.name,data:'',omitted:true}]);
      const prior=await target.save(createDemo(),0,'Prior target'),restored=await target.restore(backup,prior.version);
      expect(restored.book).toEqual(state.book);expect((await target.backup(restored,[],{exact:true})).originals).toEqual(backup.originals);
      const invalid=structuredClone(backup);invalid.originals[0].data=original.data;
      await expect(prepareExistingFullBackup(new Blob([stringifyArchive(invalid)]))).rejects.toThrow('original-package');
      delete invalid.originals[0].omitted;invalid.originals[0].data='';
      await expect(prepareExistingFullBackup(new Blob([stringifyArchive(invalid)]))).rejects.toThrow(/original.*encoding/i);
      invalid.originals=[];
      await expect(prepareExistingFullBackup(new Blob([stringifyArchive(invalid)]))).rejects.toThrow('preserved original');
      expect(await store.originals()).toEqual([original]);
    }finally{store.close();target.close();}
  });
  it('rejects comparison JSON, empty files and nested compressed wrappers before upload',async()=>{
    await expect(prepareExistingFullBackup(new Blob(['{"format":"fnt-comparison-snapshot","version":1}']))).rejects.toThrow('Invalid workbook backup');
    const empty=new Blob([]),read=vi.spyOn(empty,'text');
    await expect(prepareExistingFullBackup(empty)).rejects.toThrow('nonempty');expect(read).not.toHaveBeenCalled();
    const {store,state}=await fixture(),remote=server();
    try{
      const backup=await store.backup(state),inner={format:'fnt-compressed-v1',payload:compressArchive(backup)};
      const source=JSON.stringify({format:'fnt-compressed-v1',payload:bytes64(gzipSync(strToU8(JSON.stringify(inner))))});
      expect(parseArchive(source)).toEqual(backup);
      await expect((async()=>uploadFullBackup(config,'invented',await prepareExistingFullBackup(new Blob([source])),identity(),remote.fetcher))()).rejects.toThrow('Nested compressed');
      expect(remote.requests).toEqual([]);expect(await store.load()).toEqual(state);
    }finally{store.close();}
  });
  it('rejects excessive legacy decoded output before retaining it, uploading or restoring, without a large allocation',async()=>{
    const {store,state}=await fixture(),remote=server();
    const reported=new Uint8Array(0);
    Object.defineProperty(reported,'byteLength',{value:githubBackupDecodeLimit+1});
    const inflate=vi.spyOn(Gunzip.prototype,'push').mockImplementation(function(this:Gunzip){this.ondata(reported,false);});
    try{
      const file=new Blob([JSON.stringify({format:'fnt-compressed-v1',payload:bytes64(gzipSync(strToU8('{}')))})]);
      await expect((async()=>uploadFullBackup(config,'invented',await prepareExistingFullBackup(file),identity(),remote.fetcher))()).rejects.toThrow('64 MiB of decoded JSON');
      expect(inflate).toHaveBeenCalledOnce();expect(remote.requests).toEqual([]);expect(await store.load()).toEqual(state);
    }finally{inflate.mockRestore();store.close();}
  });
  it.each(['public','pages','ack','readback','duplicate','failed','races'] as const)('reports %s failures without success or live-file replacement',async mode=>{
    const {store,state}=await fixture(),remote=server();
    try{
      if(mode==='public')remote.settings.private=false;if(mode==='pages')remote.settings.pages=true;
      if(mode==='ack')remote.settings.badBlobAck=true;if(mode==='readback')remote.settings.wrongPublished=true;
      if(mode==='duplicate')remote.settings.duplicatePublished=true;
      if(mode==='failed')remote.settings.reject=503;if(mode==='races')remote.settings.race=3;
      const before=await store.load(),archive=await prepareCurrentFullBackup(store,state);
      await expect(uploadFullBackup(config,'invented',archive,identity(),remote.fetcher)).rejects.toThrow();
      expect(await store.load()).toEqual(before);expect(remote.files().get(config.path)).toBe(remote.live);
      if(mode==='public'||mode==='pages')expect(remote.writes).toEqual([]);
      if(mode==='races')expect(remote.writes.filter(write=>write==='ref')).toHaveLength(3);
    }finally{store.close();}
  });
  it('rejects partial listings and corrupted selected bytes before restoring anything',async()=>{
    const {store,state}=await fixture(),remote=server();
    try{
      const saved=await uploadFullBackup(config,'invented',await prepareCurrentFullBackup(store,state),identity(),remote.fetcher);
      remote.settings.truncated=true;await expect(listFullBackups(config,'invented',remote.fetcher)).rejects.toThrow('complete backup listing');
      remote.settings.truncated=false;remote.settings.corruptRead=true;
      await expect(readFullBackup(config,'invented',saved,remote.fetcher)).rejects.toThrow(/bytes|checksum/);
      expect(await store.load()).toEqual(state);
    }finally{store.close();}
  });
});
