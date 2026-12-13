import 'fake-indexeddb/auto';
import {describe,expect,it,vi} from 'vitest';
import {backupIdentity} from '../src/device-identity';
import {captureData} from '../src/food-capture';
import {inspectPhoto} from '../src/food-photos';
import {listFullBackups,prepareDisplacedWorkbookBackup,replaceGitHubWorkbook,uploadFullBackup} from '../src/github-backups';
import {createDemo,uid} from '../src/model';
import {Store,type PrivateWorkbookSource,type SyncConfig,syncGitHub,workbookOnlyBackup} from '../src/storage';
import {syncCodec} from '../src/sync-codec';
import {GitHubTimeoutError} from '../src/github-client';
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
describe('GitHub replacement recovery sequencing',()=>{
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
    let sha=source.sha,content=Buffer.from(JSON.stringify({format:'fnt-sync-v1',book:source.book,operations:[]})).toString('base64'),backupCalls=0,writes=0,backupVerified=false;
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
    const fetcher:typeof fetch=async(input,init)=>{
      const url=new URL(String(input));
      if(url.pathname.includes('/contents/')){
        if(init?.method==='PUT'){
          expect(backupVerified).toBe(true);
          const body=JSON.parse(String(init.body)) as {sha:string;content:string};
          expect(body.sha).toBe(sha);writes++;content=body.content;sha='c'.repeat(40);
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
      expect(remote.files().get(config.path)).toBe(remote.live);
      expect(await store.load()).toEqual(before);
    }finally{vi.useRealTimers();store.close();}
  });
  it.each(['backup failure','local edit','remote movement'] as const)('does not replace GitHub after %s while preserving recovery',async reason=>{
    const {store,state}=await fixture(),remote=server(),source:PrivateWorkbookSource={config,sha:'a'.repeat(40),book:state.book,originals:[]};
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
      expect(writes).toBe(0);expect(await store.load()).toEqual(before);expect(remote.files().get(config.path)).toBe(remote.live);
      if(reason!=='backup failure')expect(await listFullBackups(config,'invented',remote.fetcher)).toHaveLength(1);
    }finally{store.close();}
  });
});
