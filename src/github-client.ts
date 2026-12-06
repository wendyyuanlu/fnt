import type {SyncConfig} from './storage';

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
      return response;
    }catch(error){
      if(controller.signal.reason instanceof GitHubTimeoutError)throw controller.signal.reason;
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
