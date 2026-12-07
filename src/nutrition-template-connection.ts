import type {SyncConfig} from './storage';
import {GitHubAuthenticationError,sameGitHubDestination} from './github-client';
import type {NutritionTemplateConnection} from './nutrition-template-provider';
import {NutritionTemplateSaveUncertain} from './nutrition-template-library';

type Connection={config:SyncConfig;token:string};
const destination=(config:SyncConfig)=>JSON.stringify([config.owner,config.repo,config.branch,config.path]);
export function createNutritionTemplateConnection(read:()=>Connection|undefined){
  let previous:{destination:string;token:string}|undefined,epoch:object={};
  return{
    replace:()=>{previous=undefined;epoch={};},
    current:()=>{
      const connection=read();
      if(!connection?.token){
        if(previous)epoch={};
        previous=undefined;return undefined;
      }
      const key=destination(connection.config);
      if(!previous||previous.destination!==key||previous.token!==connection.token)epoch={};
      previous={destination:key,token:connection.token};
      return{config:{...connection.config},token:connection.token,epoch};
    }
  };
}
export async function rejectNutritionTemplateAuthentication(error:unknown,captured:NutritionTemplateConnection|undefined,current:NutritionTemplateConnection|undefined,reject:(config:SyncConfig,credential:string)=>Promise<void>):Promise<void>{
  if(!captured||!current||current.epoch!==captured.epoch||current.token!==captured.token||!sameGitHubDestination(current.config,captured.config))return;
  const seen=new Set<unknown>();
  for(let cause=error;cause instanceof Error&&!seen.has(cause);cause=cause instanceof NutritionTemplateSaveUncertain?cause.original:cause.cause){
    seen.add(cause);
    if(!(cause instanceof GitHubAuthenticationError))continue;
    try{await reject(captured.config,captured.token);}
    catch(cleanup){
      const message=error instanceof Error?error.message:String(error);
      throw new AggregateError([error,cleanup],`${message} The rejected sign-in could not be removed from remembered storage. Disconnect it before reconnecting.`,{cause:error});
    }
    return;
  }
}
