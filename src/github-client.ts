import type {SyncConfig} from './storage';

export const gitBlobByteLimit=100*1024*1024;
export async function readGitHubBlob(response:Response):Promise<Blob>{
  const reader=response.body?.getReader();
  if(!reader)throw Error('GitHub returned an empty saved workbook. Nothing was restored.');
  const parts:Uint8Array<ArrayBuffer>[]=[];let bytes=0;
  try{
    for(;;){
      const part=await reader.read();if(part.done)break;
      bytes+=part.value.byteLength;
      if(bytes>gitBlobByteLimit)throw Error('The saved GitHub blob exceeds the GitHub API 100 MiB transport limit. Nothing was restored.');
      parts.push(new Uint8Array(part.value));
    }
    if(!bytes)throw Error('GitHub returned an empty saved workbook. Nothing was restored.');
    return new Blob(parts);
  }finally{await reader.cancel();reader.releaseLock();}
}
export async function gitBlobSHA(bytes:Uint8Array):Promise<string>{
  const header=new TextEncoder().encode(`blob ${bytes.byteLength}\0`),framed=new Uint8Array(header.byteLength+bytes.byteLength);
  framed.set(header);framed.set(bytes,header.byteLength);
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',framed)),value=>value.toString(16).padStart(2,'0')).join('');
}

export function githubFormDefaults(config?:Partial<SyncConfig>):SyncConfig{
  const defaults={owner:config?.owner??'wendyyuanlu',repo:config?.repo??'fnt-data',branch:config?.branch??'main',path:config?.path??'fnt-data.json'};
  if(defaults.owner.toLowerCase()==='wendyyuanlu'&&defaults.repo.toLowerCase()==='fnt-data'&&defaults.branch==='main'&&['workbook.json','personal-workbook.json'].includes(defaults.path))defaults.path='fnt-data.json';
  return defaults;
}

export interface PrivateGitHubClient {
  config:SyncConfig;
  root:string;
  headers:Record<string,string>;
  request:(url:string,init:RequestInit)=>Promise<Response>;
  assertActive:()=>void;
  contentURL:(path:string)=>string;
}

export function sameGitHubDestination(a:SyncConfig|undefined,b:SyncConfig|undefined):boolean{
  return !!a&&!!b&&(['owner','repo','branch','path'] as const).every(field=>a[field]===b[field]);
}

export class GitHubAuthenticationError extends Error{
  constructor(){super('Private GitHub sign-in is no longer valid. Enter a new token to reconnect; your local edits and saved destination are retained.');}
}

export class GitHubTimeoutError extends Error{
  constructor(operation=false){
    super(operation?'Private GitHub operation timed out while transferring data. Check the repository before retrying; local edits are retained.':'Private GitHub request timed out. Local edits are retained.');
  }
}

export function validateSyncConfig(config:SyncConfig|undefined):asserts config is SyncConfig{
  if(!config||!/^[\w.-]+$/.test(config.owner)||!/^[\w.-]+$/.test(config.repo)||typeof config.branch!=='string'||!config.branch||typeof config.path!=='string'||!config.path.endsWith('.json')||config.path.split('/').some(s=>s==='..'))throw Error('Invalid sync destination. Use a JSON file in a private data repository.');
  if(`${config.owner}/${config.repo}`.toLowerCase()==='wendyyuanlu/fnt')throw Error('The website source repository cannot be used for nutrition data. Choose a separate private data repository with no Pages publishing.');
}

export async function withPrivateGitHub<T>(config:SyncConfig|undefined,token:string,fetcher:typeof fetch,run:(client:PrivateGitHubClient)=>Promise<T>,operationTimeout=90000):Promise<T>{
  if(!config||!token)throw Error('Connect a private repository and enter a token for this browser session.');
  validateSyncConfig(config);
  const root=`https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}`;
  const headers={Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
  const controller=new AbortController();let deadline:ReturnType<typeof setTimeout>|undefined;
  let expire!:()=>void;
  const timeout=new Promise<never>((_,reject)=>{
    expire=()=>{
      const failure=new GitHubTimeoutError(true);controller.abort(failure);reject(failure);
    };
  });
  function renewDeadline(){
    controller.signal.throwIfAborted();
    clearTimeout(deadline);
    deadline=setTimeout(expire,operationTimeout);
  }
  const requestStage=(url:string,method:string)=>{
    if(url===root)return'verifying the private repository';
    if(url.startsWith(`${root}/contents/`))return method==='PUT'?'uploading the workbook':'reading the current workbook revision';
    if(url.startsWith(`${root}/git/refs/`))return'publishing the recovery backup commit';
    if(url.startsWith(`${root}/git/ref/`))return'reading the recovery backup branch revision';
    if(url.startsWith(`${root}/git/commits`))return method==='POST'?'creating the recovery backup commit':'reading the recovery backup parent commit';
    if(url.startsWith(`${root}/git/trees`))return method==='POST'?'preparing the recovery backup tree':'verifying recovery backup files';
    if(url.startsWith(`${root}/git/blobs`))return method==='POST'?'uploading recovery backup data':'reading saved workbook or backup bytes';
    return'contacting GitHub';
  };
  const request=async(url:string,init:RequestInit)=>{
    let timer:ReturnType<typeof setTimeout>|undefined;
    try{
      // Recovery and packing must not consume a later request's timeout budget.
      renewDeadline();
      const response=await Promise.race([fetcher(url,{...init,signal:controller.signal}),new Promise<never>((_,reject)=>{
        timer=setTimeout(()=>{
          const failure=new GitHubTimeoutError();controller.abort(failure);reject(failure);
        },init.method==='PUT'?operationTimeout:30000);
      })]);
      if(response.status===401)throw new GitHubAuthenticationError();
      if(response.body){
        const reader=response.body.getReader();
        const body=new ReadableStream<Uint8Array>({
          async pull(stream){
            try{
              const part=await reader.read();
              controller.signal.throwIfAborted();
              if(part.done){reader.releaseLock();stream.close();}
              else{if(part.value.byteLength)renewDeadline();stream.enqueue(part.value);}
            }catch(error){stream.error(error);}
          },
          cancel:reason=>reader.cancel(reason),
        });
        return new Response(body,{status:response.status,statusText:response.statusText,headers:response.headers});
      }
      return response;
    }catch(error){
      if(controller.signal.reason instanceof GitHubTimeoutError)throw controller.signal.reason;
      if(error instanceof TypeError)throw Error(`Network request failed while ${requestStage(url,init.method??'GET')}. No usable response was received. Check GitHub before retrying; this does not prove that an earlier write failed.`,{cause:error});
      throw error;
    }finally{
      clearTimeout(timer);
      if(!controller.signal.aborted)renewDeadline();
    }
  };
  const operation=async()=>{
    const repo=await request(root,{headers,cache:'no-store',redirect:'error'});
    if(!repo.ok)throw Error(`Cannot verify private repository (${repo.status}). Nothing uploaded.`);
    const info=await repo.json() as {private?:boolean;has_pages?:boolean};
    if(info.private!==true)throw Error('Sync requires a PRIVATE repository. Nothing uploaded.');
    if(info.has_pages!==false)throw Error('Sync requires a private data repository with GitHub Pages disabled. Nothing uploaded.');
    return run({config,root,headers,request,assertActive:()=>controller.signal.throwIfAborted(),contentURL:path=>`${root}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(config.branch)}`});
  };
  try{
    renewDeadline();
    return await Promise.race([operation(),timeout]);
  }finally{clearTimeout(deadline);controller.abort();}
}
