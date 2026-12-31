import 'fake-indexeddb/auto';
import {describe,expect,it,vi} from 'vitest';
import {backupIdentity} from '../src/device-identity';
import {captureData} from '../src/food-capture';
import {inspectPhoto} from '../src/food-photos';
import {listFullBackups,prepareDisplacedWorkbookBackup,readFullBackup,replaceGitHubWorkbook,uploadFullBackup} from '../src/github-backups';
import {createDemo,uid} from '../src/model';
import {Store,type PrivateWorkbookSource,type SyncConfig,syncGitHub,workbookOnlyBackup} from '../src/storage';
import {syncCodec,type SyncCodecMessage,type SyncCodecRequest} from '../src/sync-codec';
import {GitHubTimeoutError} from '../src/github-client';
import {backupConfig,backupServer} from './github-backup-fixture';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const config:SyncConfig=backupConfig;
const identity=()=>backupIdentity('Pixel - Chrome',new Date(2026,10,28,14,13,40));
const server=backupServer;
const contentSHA=(content:string)=>{const bytes=Buffer.from(content,'base64');return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');};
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
describe('GitHub replacement recovery sequencing',()=>{
  it('replaces from a preserved immutable source without downloading its workbook again',async()=>{
    const {store,state}=await fixture(),remote=server(),archive=workbookOnlyBackup(state);
    const source:PrivateWorkbookSource={config,sha:'',book:{...state.book,title:'Displaced'},originals:[]};
    source.sha=remote.seedWorkbook(Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:source.book,operations:[]})));
    let sha=source.sha,writes=0;
    const fetcher:typeof fetch=async(input,init)=>{
      const url=String(input);
      if(!url.includes('/contents/'))return remote.fetcher(input,init);
      if(init?.method==='PUT'){
        writes++;const body=JSON.parse(String(init.body)) as {sha:string;content:string};
        expect(body.sha).toBe(source.sha);sha=contentSHA(body.content);
        return Response.json({content:{sha}});
      }
      return Response.json({sha,size:30*1024*1024,encoding:'none',content:''});
    };
    try{
      const before=await store.load();
      await expect(replaceGitHubWorkbook(archive,source,'invented',identity(),{
        assertCurrent:async()=>{},canUpload:()=>true,beforeUpload:async()=>{},
      },fetcher)).resolves.toHaveProperty('confirmed',archive.state.book);
      expect(writes).toBe(1);
      expect(remote.requests).not.toContain(`GET /git/blobs/${source.sha}`);
      expect(await store.load()).toEqual(before);
      expect(await listFullBackups(config,'invented',remote.fetcher)).toHaveLength(1);
    }finally{store.close();}
  });
  it.each(['confirmed','bad acknowledgement','changed readback','readback failure','aborted','backup failure','uncertain write','interrupted acknowledgement body','unaccepted write'] as const)('checks exact replacement bytes and phase order with metadata-only readback: %s',async mode=>{
    const {store,state}=await fixture(),remote=server(),archive=workbookOnlyBackup(state);
    const source:PrivateWorkbookSource={config,sha:'',book:{...state.book,title:'Displaced'},originals:[]};
    let content=Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:source.book,originals:[],operations:[]})).toString('base64');
    let sha=source.sha=remote.seedWorkbook(Buffer.from(content,'base64')),puts=0,reads=0;
    const phases:string[]=[];
    if(mode==='backup failure')remote.settings.reject=503;
    const fetcher:typeof fetch=async(input,init)=>{
      if(!String(input).includes('/contents/'))return remote.fetcher(input,init);
      if(init?.method==='PUT'){
        expect(phases.at(-1)).toBe('Writing replacement to GitHub...');
        puts++;
        if(mode==='unaccepted write')throw new TypeError('Invented request lost before acceptance');
        content=(JSON.parse(String(init.body)) as {content:string}).content;sha=contentSHA(content);
        if(mode==='uncertain write')throw new TypeError('Failed to fetch');
        if(mode==='interrupted acknowledgement body')return new Response(new ReadableStream({start(controller){controller.error(new TypeError('Invented interrupted acknowledgement body'));}}));
        return Response.json({content:{sha:mode==='bad acknowledgement'?'f'.repeat(40):sha}});
      }
      reads++;
      if(puts){
        expect(phases.at(-1)).toBe('Verifying GitHub acknowledgement...');
        if(mode==='readback failure')return Response.json({},{status:503});
        return Response.json({sha:mode==='changed readback'?'f'.repeat(40):sha,size:Buffer.from(content,'base64').length,encoding:'none',content:''});
      }
      return Response.json({sha,content,encoding:'base64'});
    };
    try{
      const before=await store.load();
      const operation=replaceGitHubWorkbook(archive,source,'invented',identity(),{
        assertCurrent:async()=>{},canUpload:()=>true,
        progress:phase=>phases.push(phase),
        beforeUpload:async()=>{if(mode==='aborted')throw Error('Invented cancelled operation');},
      },fetcher);
      if(mode==='confirmed'||mode==='uncertain write'||mode==='interrupted acknowledgement body')await expect(operation).resolves.toHaveProperty('confirmed',archive.state.book);
      else await expect(operation).rejects.toThrow();
      expect(puts).toBe(mode==='aborted'||mode==='backup failure'?0:1);
      expect(reads).toBe(mode==='backup failure'?0:mode==='aborted'||mode==='bad acknowledgement'?1:2);
      expect(phases).toEqual(['Preserving the displaced GitHub copy...',...(mode==='aborted'||mode==='backup failure'?[]:['Writing replacement to GitHub...','Verifying GitHub acknowledgement...',...(mode==='interrupted acknowledgement body'?['Verifying GitHub acknowledgement...']:[])])]);
      expect(await store.load()).toEqual(before);
      if(mode==='backup failure')remote.settings.reject=0;
      expect(await listFullBackups(config,'invented',remote.fetcher)).toHaveLength(mode==='backup failure'?0:1);
    }finally{store.close();}
  });
  it('measures representative replacement stages without a real repository or transfer',async()=>{
    const bytes=Buffer.alloc(16*1024*1024);
    let random=47;
    for(let i=0;i<bytes.length;i++){random^=random<<13;random^=random>>>17;random^=random<<5;bytes[i]=random&255;}
    const {store,state,original}=await fixture(bytes.toString('base64')),remote=server();
    const source:PrivateWorkbookSource={config,sha:'',book:{...state.book,title:'Displaced representative copy'},originals:[original]};
    const raw=Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:source.book,originals:source.originals,operations:[]}));
    source.sha=remote.seedWorkbook(raw);
    let sha=source.sha,content=raw.toString('base64'),liveWrites=0,stage='recovery';
    const stages:Record<string,{requests:number;sentBytes:number;receivedBytes:number;wallMs:number}>={};
    const fetcher:typeof fetch=async(input,init)=>{
      const start=performance.now(),url=String(input),current=stages[stage]??={requests:0,sentBytes:0,receivedBytes:0,wallMs:0};
      current.requests++;current.sentBytes+=Buffer.byteLength(String(init?.body??''));
      let response:Response;
      if(url.includes('/contents/')){
        if(init?.method==='PUT'){
          const body=JSON.parse(String(init.body)) as {sha:string;content:string};expect(body.sha).toBe(sha);
          liveWrites++;content=body.content;sha=contentSHA(content);response=Response.json({content:{sha}});
        }else response=Response.json({sha,content,encoding:'base64'});
      }else response=await remote.fetcher(input,init);
      current.receivedBytes+=Buffer.byteLength(await response.clone().text());current.wallMs+=performance.now()-start;
      return response;
    };
    const start=performance.now();
    try{
      const before=await store.load(),archive=workbookOnlyBackup(state),archiveReady=performance.now();
      const result=await replaceGitHubWorkbook(archive,source,'invented',identity(),{
        assertCurrent:async()=>{if(remote.writes.includes('ref'))stage='live-preflight';},
        canUpload:()=>true,beforeUpload:async()=>{stage='live-write-and-readback';},
      },fetcher);
      expect(result.confirmed).toEqual(archive.state.book);expect(liveWrites).toBe(1);expect(await store.load()).toEqual(before);
      const elapsed=performance.now()-start;
      const report={sourceBaseline:{app:'e5a651af7be70ef19bb7c577b628c64fbbe16770a511980e5305697c954bd824',storage:'dc999c9cb918662ad6256abade02ad4da219ec4acb06da719ff1a6c48778451e'},fixture:'16 MiB deterministic invented original attachment; real serialization and fake GitHub transport; no wall-clock network delay',
        attachmentBytes:bytes.length,remoteSyncBytes:raw.length,archivePreparationWallMs:archiveReady-start,totalWallMs:elapsed,stages,
        networkModel:{note:'Illustrative byte/latency cost, not a measured real-user duration. Serial 1 Mbit/s upload, 20 Mbit/s download, 150 ms RTT per request.',
          stageSeconds:Object.fromEntries(Object.entries(stages).map(([name,value])=>[name,value.sentBytes*8/1000000+value.receivedBytes*8/20000000+value.requests*0.15]))}};
      console.log('REPLACEMENT_STAGE_MEASUREMENT '+JSON.stringify(report));
      if(process.env.FNT_REPLACEMENT_MEASUREMENT)writeFileSync(process.env.FNT_REPLACEMENT_MEASUREMENT,JSON.stringify(report,null,2));
      const entries=await listFullBackups(config,'invented',remote.fetcher);
      expect(entries).toHaveLength(1);
      const recovered=await readFullBackup(config,'invented',entries[0],remote.fetcher);
      expect(recovered.state.book).toEqual(source.book);expect(recovered.originals).toEqual(source.originals);
      expect(recovered.missingPhotos).toEqual(source.book.foodCapture!.photos.map(photo=>photo.id));
      expect(recovered.state.syncPaused).toBe(true);
    }finally{store.close();}
  },30000);
  it('reproduces the old nested recovery deadline before any replacement upload',async()=>{
    const {store,state}=await fixture(),remote=server(),source:PrivateWorkbookSource={config,sha:'a'.repeat(40),book:state.book,originals:[]};
    let writes=0,backupCalls=0;
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
    const fetcher:typeof fetch=async(input,init)=>{
      if(String(input).includes('/contents/')){
        if(init?.method==='PUT')writes++;
        return Response.json({sha:source.sha,content:Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:state.book,operations:[]})).toString('base64'),encoding:'base64'});
      }
      backupCalls++;
      await new Promise(resolve=>setTimeout(resolve,10000));
      return remote.fetcher(input,init);
    };
    try{
      const archive=workbookOnlyBackup(state);
      const old=syncGitHub(archive.state,'invented',fetcher,archive.originals,{
        replaceRemote:{sha:source.sha,preserve:actual=>uploadFullBackup(actual.config,'invented',prepareDisplacedWorkbookBackup(actual),identity(),fetcher).then(()=>{})},
        canUpload:()=>true,
      });
      let settled=false;const observed=old.then(value=>({value}),error=>({error})).finally(()=>{settled=true;});
      for(let i=0;i<100&&!settled;i++){await new Promise<void>(resolve=>setImmediate(resolve));await vi.advanceTimersByTimeAsync(10000);}
      const result=await observed;
      expect(result).toHaveProperty('error');
      expect('error'in result&&result.error).toBeInstanceOf(GitHubTimeoutError);
      expect('error'in result&&result.error.message).toContain('operation timed out while transferring data');
      expect(backupCalls).toBeGreaterThan(1);expect(writes).toBe(0);
      for(let i=0;i<100&&vi.getTimerCount();i++){await new Promise<void>(resolve=>setImmediate(resolve));await vi.advanceTimersByTimeAsync(10000);}
      expect(writes).toBe(0);expect(remote.files().get(config.path)).toBe(remote.live);
    }finally{vi.useRealTimers();store.close();}
  });
  it('finishes a progressing recovery backup beyond ninety seconds before starting the replacement transfer',async()=>{
    const {store,state}=await fixture(),remote=server();
    const source:PrivateWorkbookSource={config,sha:'a'.repeat(40),book:{...state.book,title:'Displaced GitHub copy'},originals:[]};
    source.sha=remote.seedWorkbook(Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:source.book,originals:source.originals,operations:[]})));
    let sha=source.sha,content=Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:source.book,operations:[]})).toString('base64'),backupCalls=0,writes=0,backupVerified=false;
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
    const fetcher:typeof fetch=async(input,init)=>{
      const url=new URL(String(input));
      if(url.pathname.includes('/contents/')){
        if(init?.method==='PUT'){
          expect(backupVerified).toBe(true);
          const body=JSON.parse(String(init.body)) as {sha:string;content:string};
          expect(body.sha).toBe(sha);writes++;content=body.content;sha=contentSHA(content);
          return Response.json({content:{sha}});
        }
        return Response.json({sha,content,encoding:'base64'});
      }
      backupCalls++;
      await new Promise(resolve=>setTimeout(resolve,10000));
      return remote.fetcher(input,init);
    };
    try{
      const archive=workbookOnlyBackup(state),before=await store.load();
      const operation=replaceGitHubWorkbook(archive,source,'invented',identity(),{
        assertCurrent:async()=>{
          if(remote.writes.includes('ref'))backupVerified=true;
          expect(await store.load()).toEqual(before);
        },canUpload:()=>true,beforeUpload:async()=>{expect(backupVerified).toBe(true);},
      },fetcher);
      let settled=false;const observed=operation.then(value=>({value}),error=>({error})).finally(()=>{settled=true;});
      for(let i=0;i<100&&!settled;i++){await new Promise<void>(resolve=>setImmediate(resolve));await vi.advanceTimersByTimeAsync(10000);}
      const result=await observed;
      expect(result).toHaveProperty('value.confirmed.title',archive.state.book.title);
      expect(backupCalls).toBeGreaterThan(9);expect(writes).toBe(1);
      expect((syncCodec({kind:'unpack',value:content}) as {book:{title:string}}).book.title).toBe(archive.state.book.title);
      expect(remote.files().get(config.path)).toBe(source.sha);
      expect(await store.load()).toEqual(before);
    }finally{vi.useRealTimers();store.close();}
  });
  it.each(['backup failure','local edit','remote movement'] as const)('does not replace GitHub after %s while preserving recovery',async reason=>{
    const {store,state}=await fixture(),remote=server(),source:PrivateWorkbookSource={config,sha:'a'.repeat(40),book:state.book,originals:[]};
    source.sha=remote.seedWorkbook(Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:source.book,originals:source.originals,operations:[]})));
    let writes=0;
    if(reason==='backup failure')remote.settings.reject=503;
    const fetcher:typeof fetch=async(input,init)=>{
      if(String(input).includes('/contents/')){
        if(init?.method==='PUT')writes++;
        return Response.json({sha:'b'.repeat(40),content:Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:state.book,operations:[]})).toString('base64'),encoding:'base64'});
      }
      return remote.fetcher(input,init);
    };
    try{
      const before=await store.load();
      await expect(replaceGitHubWorkbook(workbookOnlyBackup(state),source,'invented',identity(),{
        assertCurrent:async()=>{if(reason==='local edit'&&remote.writes.includes('ref'))throw Error('Local data changed');},
        canUpload:()=>true,beforeUpload:async()=>{throw Error('Must not reach replacement PUT');},
      },fetcher)).rejects.toThrow(reason==='backup failure'?'503':reason==='local edit'?'Local data changed':'GitHub changed');
      expect(writes).toBe(0);expect(await store.load()).toEqual(before);expect(remote.files().get(config.path)).toBe(source.sha);
      if(reason!=='backup failure')expect(await listFullBackups(config,'invented',remote.fetcher)).toHaveLength(1);
    }finally{store.close();}
  });
  it.each(['race','bad readback','uncertain publication','corrupt saved bytes','packed remote','late local edit','late remote edit','uncertain live write'] as const)('retains recoverable immutable bytes and refuses unsafe replacement after %s',async mode=>{
    const {store,state}=await fixture(),remote=server(),source:PrivateWorkbookSource={config,sha:'',book:{...state.book,title:'Exact displaced workbook'},originals:[]};
    const envelope={format:'fnt-sync-v1',book:source.book,originals:source.originals,operations:[]};
    const content=mode==='packed remote'?String(syncCodec({kind:'pack',value:envelope})):Buffer.from(JSON.stringify(envelope)).toString('base64');
    source.sha=remote.seedWorkbook(Buffer.from(content,'base64'));
    if(mode==='race')remote.settings.race=1;
    if(mode==='bad readback')remote.settings.wrongPublished=true;
    let puts=0,patches=0,sha=source.sha,current=content;
    const fetcher:typeof fetch=async(input,init)=>{
      if(String(input).includes('/contents/')){
        if(init?.method==='PUT'){
          puts++;current=(JSON.parse(String(init.body)) as {content:string}).content;sha=remote.seedWorkbook(Buffer.from(current,'base64'));
          if(mode==='uncertain live write')throw Error('Connection lost after live write');
          return Response.json({content:{sha}});
        }
        return Response.json({sha,content:current,encoding:'base64'});
      }
      if(init?.method==='PATCH'){
        patches++;
        const result=await remote.fetcher(input,init);
        if(mode==='uncertain publication')throw Error('Connection lost after publication');
        if(mode==='late remote edit'){
          const bytes=Buffer.from(JSON.stringify({...envelope,book:{...source.book,title:'Newest remote edit'}}));
          current=bytes.toString('base64');sha=remote.seedWorkbook(bytes);
        }
        if(mode==='late local edit')await store.save({...state.book,title:'Newest local edit'},state.version,'Concurrent local change');
        return result;
      }
      return remote.fetcher(input,init);
    };
    try{
      const before=await store.load(),operation=replaceGitHubWorkbook(workbookOnlyBackup(state),source,'invented',identity(),{
        assertCurrent:async()=>{if(mode==='late local edit')await store.assertVersion(state.version);},canUpload:()=>true,beforeUpload:async()=>{},
      },fetcher);
      if(['bad readback','uncertain publication','late local edit','late remote edit','uncertain live write'].includes(mode)){
        await expect(operation).rejects.toThrow();
        expect(puts).toBe(mode==='uncertain live write'?1:0);expect(patches).toBe(1);
      }else{
        await expect(operation).resolves.toHaveProperty('confirmed.title',state.book.title);
        expect(puts).toBe(1);expect(patches).toBe(mode==='race'?2:1);
      }
      const after=await store.load();
      if(mode==='late local edit'){
        expect(after!.book.title).toBe('Newest local edit');
        expect(after!.pending.map(item=>item.label)).toContain('Concurrent local change');
        expect(after!.pending.map(item=>item.id)).toEqual(expect.arrayContaining(before!.pending.map(item=>item.id)));
      }else expect(after).toEqual(before);
      const entries=await listFullBackups(config,'invented',remote.fetcher);expect(entries).toHaveLength(1);
      const manifest=JSON.parse(remote.blobs.get(entries[0].sha)!.toString()) as {sha:string};
      expect(manifest.sha).toBe(source.sha);
      expect([...remote.files()].some(([path,sha])=>path.endsWith('/workbook-sync.json')&&sha===source.sha)).toBe(true);
      if(puts||mode==='late remote edit')expect(remote.files().get(config.path)).not.toBe(source.sha);
      if(mode==='late remote edit')expect(JSON.parse(remote.blobs.get(remote.files().get(config.path)!)!.toString()).book.title).toBe('Newest remote edit');
      expect(remote.writes.filter(write=>write==='blob')).toHaveLength(1);
      if(mode==='race')expect(remote.files().get('OTHER_DEVICE_KEEP')).toBe(remote.live);
      if(mode==='corrupt saved bytes')remote.blobs.set(source.sha,Buffer.from(JSON.stringify({...envelope,book:{...source.book,title:'Corrupt'}})));
      const workerRequests:SyncCodecRequest[]=[];
      if(mode==='packed remote'){
        class ReplyWorker{
          onmessage:(event:{data:unknown})=>void=()=>{};
          postMessage(message:SyncCodecMessage){
            if(message.kind!=='complete')throw Error('Unexpected non-complete saved-blob worker request.');
            workerRequests.push(message.request);
            void Promise.resolve(syncCodec(message.request)).then(value=>this.onmessage({data:{value}}),error=>this.onmessage({data:{error:error instanceof Error?error.message:String(error)}}));
          }
          terminate(){}
        }
        vi.stubGlobal('Worker',ReplyWorker);
      }
      const read=readFullBackup(config,'invented',entries[0],remote.fetcher);
      if(mode==='corrupt saved bytes')await expect(read).rejects.toThrow('checksum');
      else{
        const recovered=await read;expect(recovered.state.book).toEqual(source.book);
        expect(recovered.state.remoteSha).toBe(source.sha);expect(recovered.state.syncPaused).toBe(true);
        expect(recovered.state.sync).toEqual(config);expect(recovered.state.updated).toBe(identity().time);
        if(mode==='packed remote'){
          expect(workerRequests).toHaveLength(1);
          const request=workerRequests[0];
          expect(request.kind).toBe('unpack-blob');
          if(request.kind!=='unpack-blob')throw Error('Saved blob bypassed the existing codec worker.');
          expect(request.blob).toBeInstanceOf(Blob);expect(request.sha).toBe(source.sha);
          expect(request.blob.size).toBe(Buffer.from(content,'base64').length);
          const target=await Store.open(uid());
          try{
            const prior=await target.save(createDemo(),0,'Current target edit'),restored=await target.restore(recovered,prior.version);
            expect(restored.book).toEqual(source.book);expect(restored.sync).toBeUndefined();
            expect((await target.history()).some(item=>item.label==='Before backup restore'&&!!item.backup)).toBe(true);
            expect((await target.load())!.book).toEqual(source.book);
          }finally{target.close();}
        }
      }
    }finally{vi.unstubAllGlobals();store.close();}
  });
});
