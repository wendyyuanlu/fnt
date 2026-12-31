import {strict as assert} from 'node:assert';
import {createHash} from 'node:crypto';
import type {Backup,SyncConfig} from '../src/storage';
import type {BackupIdentity} from '../src/device-identity';

export const backupConfig:SyncConfig={owner:'synthetic',repo:'private-full-backups',branch:'main',path:'data/fnt-data.json'};
const digest=(bytes:Buffer)=>createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
export function backupServer(){
  const live=digest(Buffer.from('LIVE_SYNC_UNCHANGED')),blobs=new Map<string,Buffer>([[live,Buffer.from('LIVE_SYNC_UNCHANGED')]]);
  const trees=new Map<string,Map<string,string>>([['a'.repeat(40),new Map([[backupConfig.path,live]])]]);
  const commits=new Map<string,{tree:string;parent?:string}>([['b'.repeat(40),{tree:'a'.repeat(40)}]]);
  const views=new Map<string,{files:Map<string,string>;prefix:string}>();
  let head='b'.repeat(40),counter=100;
  const revision=()=>String(++counter).padStart(40,'0');
  const settings={private:true,pages:false,race:0,reject:0,badBlobAck:false,corruptRead:false,truncated:false,wrongPublished:false,duplicatePublished:false};
  const writes:string[]=[],requests:string[]=[];
  const fetcher:typeof fetch=async(input,init)=>{
    const url=new URL(String(input)),suffix=url.pathname.split('/private-full-backups')[1],method=init?.method??'GET',body=init?.body?JSON.parse(String(init.body)):undefined;
    requests.push(`${method} ${suffix}`);
    assert.equal(new Headers(init?.headers).get('authorization'),'Bearer invented');
    assert.equal(init?.redirect,'error');
    if(!suffix)return Response.json({private:settings.private,has_pages:settings.pages});
    if(suffix.startsWith('/contents/')){
      const path=suffix.slice('/contents/'.length).split('/').map(decodeURIComponent).join('/');
      const current=trees.get(commits.get(head)!.tree)!,sha=current.get(path);
      if(method==='GET'){
        const bytes=sha?blobs.get(sha):undefined;
        if(!bytes)return new Response(null,{status:404});
        return Response.json({sha,size:bytes.length,encoding:bytes.length>1024*1024?'none':'base64',content:bytes.length>1024*1024?'':bytes.toString('base64')});
      }
      if(method==='PUT'){
        if(body.sha!==sha)return new Response(null,{status:409});
        const bytes=Buffer.from(body.content,'base64'),next=digest(bytes),files=new Map(current),tree=revision(),commit=revision();
        blobs.set(next,bytes);files.set(path,next);trees.set(tree,files);commits.set(commit,{tree,parent:head});head=commit;writes.push('contents');
        return Response.json({content:{sha:next}});
      }
    }
    if(method==='POST'&&suffix==='/git/blobs'){
      const bytes=Buffer.from(body.content,'base64'),sha=digest(bytes);blobs.set(sha,bytes);writes.push('blob');
      return Response.json({sha:settings.badBlobAck?'c'.repeat(40):sha});
    }
    if(method==='GET'&&suffix.startsWith('/git/blobs/')){
      const bytes=blobs.get(suffix.split('/').at(-1)!);if(!bytes)return new Response(null,{status:404});
      if(new Headers(init?.headers).get('accept')==='application/vnd.github.raw+json')return new Response(new Uint8Array(settings.corruptRead?Buffer.from('CORRUPT'):bytes));
      return Response.json({sha:suffix.split('/').at(-1),encoding:'base64',size:bytes.length,content:(settings.corruptRead?Buffer.from('CORRUPT'):bytes).toString('base64')});
    }
    if(method==='GET'&&suffix==='/git/ref/heads/main')return Response.json({object:{sha:head}});
    if(method==='GET'&&suffix.startsWith('/git/commits/'))return Response.json({tree:{sha:commits.get(suffix.split('/').at(-1)!)!.tree}});
    if(method==='POST'&&suffix==='/git/trees'){
      const files=new Map(trees.get(body.base_tree));for(const file of body.tree){assert.equal(file.mode,'100644');assert.equal(file.type,'blob');if(!blobs.has(file.sha))return new Response(null,{status:422});files.set(file.path,file.sha);}
      const sha=revision();trees.set(sha,files);return Response.json({sha});
    }
    if(method==='POST'&&suffix==='/git/commits'){
      const sha=revision();commits.set(sha,{tree:body.tree,parent:body.parents[0]});return Response.json({sha});
    }
    if(method==='PATCH'&&suffix==='/git/refs/heads/main'){
      assert.equal(body.force,false);writes.push('ref');
      if(settings.reject)return new Response(null,{status:settings.reject});
      if(settings.race){
        settings.race--;
        const files=new Map(trees.get(commits.get(head)!.tree));files.set('OTHER_DEVICE_KEEP',live);
        const tree=revision(),next=revision();trees.set(tree,files);commits.set(next,{tree,parent:head});head=next;
        return new Response(null,{status:422});
      }
      if(commits.get(body.sha)!.parent!==head)return new Response(null,{status:422});
      head=body.sha;return Response.json({object:{sha:head}});
    }
    if(method==='GET'&&suffix==='/git/trees/main')return Response.json({truncated:settings.truncated,tree:[...trees.get(commits.get(head)!.tree)!].map(([path,sha])=>({path,sha,type:'blob'}))});
    if(method==='GET'&&suffix.startsWith('/git/trees/')){
      const id=suffix.split('/').at(-1)!,view=views.get(id)??{files:trees.get(id)!,prefix:''},nodes=new Map<string,object>();
      for(const [path,sha]of view.files){
        if(!path.startsWith(view.prefix))continue;
        const rest=path.slice(view.prefix.length),[name,...remaining]=rest.split('/');
        if(remaining.length){
          const prefix=view.prefix+name+'/',tree=createHash('sha1').update(id+prefix).digest('hex');
          views.set(tree,{files:view.files,prefix});nodes.set(name,{path:name,sha:tree,type:'tree'});
        }else nodes.set(name,{path:name,sha,type:'blob',size:settings.wrongPublished?0:blobs.get(sha)!.length});
      }
      const listing=[...nodes.values()];
      if(settings.duplicatePublished&&listing.length>1&&listing.every(node=>Reflect.get(node,'type')==='blob'))listing[listing.length-1]=listing[0];
      return Response.json({truncated:false,tree:listing});
    }
    throw Error(`Unexpected fake GitHub request ${method} ${suffix}`);
  };
  const seedFullBackup=(backup:Backup,identity:BackupIdentity)=>{
    const bytes=Buffer.from(JSON.stringify(backup)),part=digest(bytes);
    const manifest=Buffer.from(JSON.stringify({...identity,format:'fnt-github-full-backup',version:1,workbook:{id:backup.state.book.id,title:backup.state.book.title},bytes:bytes.length,originals:backup.originals.length,photos:backup.photos?.length??0,parts:[{sha:part,bytes:bytes.length}],source:{kind:'file',name:'synthetic-candidate2.fnt.json'}}));
    const sha=digest(manifest),path=`data/fnt-full-backups/${Date.parse(identity.time)}_${crypto.randomUUID()}/${identity.filename}.manifest.json`;
    blobs.set(part,bytes);blobs.set(sha,manifest);trees.get(commits.get(head)!.tree)!.set(path,sha);
    return{path,sha,time:identity.time,filename:identity.filename};
  };
  const seedWorkbook=(bytes:Buffer)=>{
    const sha=digest(bytes);blobs.set(sha,bytes);trees.get(commits.get(head)!.tree)!.set(backupConfig.path,sha);
    return sha;
  };
  return{fetcher,settings,writes,requests,blobs,files:()=>trees.get(commits.get(head)!.tree)!,seedFullBackup,seedWorkbook,live};
}
