import {GitHubAuthenticationError,withPrivateGitHub,type PrivateGitHubClient} from './github-client';
import {uid} from './model';
import {encode64,type SyncConfig} from './storage';
import type {NutritionTemplateSelection} from './nutrition-template-selection';

export interface NutritionSavedTemplate{id:string;name:string;text:string}
export interface NutritionTemplateFile{format:'fnt-nutrition-templates';version:1;templates:NutritionSavedTemplate[]}
export interface NutritionTemplateSource{
  config:SyncConfig;path:string;sha?:string;file:NutritionTemplateFile;
}
export interface NutritionTemplateChange{id?:string;name:string;text:string}
export interface NutritionTemplateReceipt{
  source:NutritionTemplateSource;id:string;previousSha?:string;commit:string;
}
export interface NutritionTemplateHost{
  defaultTemplate:string;
  // Choose atomically saves text, selection and refreshed prompt in active-flow history.
  // Record saves only selection after a verified remote write; neither may be transient.
  selection:{
    get:()=>NutritionTemplateSelection|undefined;
    choose:(selection:NutritionTemplateSelection,text:string)=>boolean;
    record:(selection:NutritionTemplateSelection)=>boolean;
  };
  name:(initial:string,accept:(name:string)=>void)=>void;
  load:()=>Promise<NutritionTemplateSource>;
  save:(source:NutritionTemplateSource,change:NutritionTemplateChange,assertCurrent:()=>void)=>Promise<NutritionTemplateReceipt>;
}
export const nutritionTemplatePath='nutrition-templates.json';
const fileLimit=10000000,textLimit=1000000;
const revision=(value:unknown):value is string=>typeof value==='string'&&/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value);
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const exactKeys=(value:Record<string,unknown>,keys:string[])=>Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
function validateTemplate(value:unknown):asserts value is NutritionSavedTemplate{
  if(!record(value)||!exactKeys(value,['id','name','text'])||typeof value.id!=='string'||!value.id||value.id.length>128||
    typeof value.name!=='string'||!value.name.trim()||value.name.length>1000||/[\u0000-\u001f\u007f]/.test(value.name)||
    typeof value.text!=='string'||value.text.length>textLimit)throw Error('Invalid saved nutrition template. Names must contain 1-1,000 characters without control characters; template text cannot exceed 1,000,000 characters.');
}
function validateTemplateFile(value:unknown):asserts value is NutritionTemplateFile{
  if(!record(value)||!exactKeys(value,['format','version','templates'])||value.format!=='fnt-nutrition-templates'||value.version!==1||!Array.isArray(value.templates))throw Error('This file is not a supported nutrition template library. Nothing overwritten.');
  const ids=new Set<string>();
  for(const entry of value.templates){
    validateTemplate(entry);
    if(ids.has(entry.id))throw Error('The template library contains duplicate IDs. Nothing overwritten.');
    ids.add(entry.id);
  }
}
export function parseNutritionTemplates(text:string):NutritionTemplateFile{
  if(text.length>fileLimit||new TextEncoder().encode(text).length>fileLimit)throw Error('The saved template library exceeds the supported 10 MB limit.');
  const value:unknown=JSON.parse(text);
  validateTemplateFile(value);
  return value;
}
function validateLocation(config:SyncConfig,path:string):void{
  if(config.repo.toLowerCase()!=='fnt-data')throw Error('Nutrition templates use the intended fnt-data connection, not another repository.');
  if(path!==nutritionTemplatePath)throw Error('Nutrition templates must use the separate nutrition-templates.json file.');
  if(path===config.path.split('/').filter(part=>part&&part!=='.').join('/'))throw Error('Templates must use a separate file, not the synced workbook.');
}
async function decodeFile(client:PrivateGitHubClient,data:unknown,expected?:string):Promise<{sha:string;text:string}>{
  if(!record(data)||!revision(data.sha)||expected!==undefined&&data.sha!==expected)throw Error('GitHub did not return the requested template revision.');
  const sha=data.sha;
  if(typeof data.size!=='number'||!Number.isSafeInteger(data.size)||data.size<0||data.size>fileLimit)throw Error('GitHub returned invalid or oversized template content.');
  if(data.encoding==='none'&&expected===undefined){
    const response=await client.request(`${client.root}/git/blobs/${sha}`,{headers:client.headers,cache:'no-store',redirect:'error'});
    if(!response.ok)throw Error(`Cannot read saved template content (${response.status}). Local template text retained.`);
    return decodeFile(client,await response.json(),sha);
  }
  if(data.encoding!=='base64'||typeof data.content!=='string'||
    data.content.length>Math.ceil(fileLimit/3)*4+Math.ceil(fileLimit/45))throw Error('GitHub returned invalid or oversized template content.');
  const binary=atob(data.content.replace(/\s/g,''));
  if(binary.length!==data.size)throw Error('The saved template size does not match its content.');
  const bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  return{sha,text};
}
async function readFile(client:PrivateGitHubClient,path:string):Promise<NutritionTemplateSource>{
  const branch=await client.request(`${client.root}/branches/${encodeURIComponent(client.config.branch)}`,{headers:client.headers,cache:'no-store',redirect:'error'});
  if(!branch.ok)throw Error(`Cannot verify the existing template branch (${branch.status}). No template file was created.`);
  const info:unknown=await branch.json();
  if(!record(info)||info.name!==client.config.branch)throw Error('GitHub did not verify the configured template branch. Nothing overwritten.');
  const response=await client.request(client.contentURL(path),{headers:client.headers,cache:'no-store',redirect:'error'});
  if(response.status===404)return{config:{...client.config},path,file:{format:'fnt-nutrition-templates',version:1,templates:[]}};
  if(!response.ok)throw Error(`Cannot read saved templates (${response.status}). Local template text retained.`);
  const data:unknown=await response.json();
  if(!record(data)||data.type!=='file'||data.path!==path)throw Error('GitHub did not return the selected template file. Nothing overwritten.');
  const {sha,text}=await decodeFile(client,data);
  return{config:{...client.config},path,sha,file:parseNutritionTemplates(text)};
}
export async function readNutritionTemplates(config:SyncConfig,token:string,fetcher:typeof fetch=fetch):Promise<NutritionTemplateSource>{
  const path=nutritionTemplatePath;
  validateLocation(config,path);
  return withPrivateGitHub({...config},token,fetcher,client=>readFile(client,path));
}
export class NutritionTemplateSaveUncertain extends Error{
  constructor(public original:unknown){
    super('The template save could not be confirmed. It may already be on GitHub. Reload saved templates and check before saving again; your local template text is retained.');
  }
}
export async function saveNutritionTemplate(
  source:NutritionTemplateSource,token:string,change:NutritionTemplateChange,fetcher:typeof fetch=fetch,assertCurrent:()=>void=()=>{},
):Promise<NutritionTemplateReceipt>{
  const config={owner:source.config.owner,repo:source.config.repo,branch:source.config.branch,path:source.config.path},path=source.path,previousSha=source.sha;
  const edit={id:change.id,name:change.name,text:change.text};
  validateLocation(config,path);
  if(previousSha!==undefined&&!revision(previousSha))throw Error('Reload the saved template library before saving.');
  const id=edit.id??uid(),template={id,name:edit.name,text:edit.text};
  validateTemplate(template);
  assertCurrent();
  let mutationPending=false;
  try{return await withPrivateGitHub(config,token,fetcher,async client=>{
    const current=await readFile(client,path);
    assertCurrent();client.assertActive();
    if(current.sha!==previousSha)throw Error('The saved template library changed. Reload it before saving; your local template text is retained.');
    const index=current.file.templates.findIndex(entry=>entry.id===id);
    if(edit.id!==undefined&&index<0)throw Error('The selected saved template no longer exists. Reload the library or save a new template.');
    if(edit.id===undefined&&index>=0)throw Error('A template with this ID already exists. Nothing overwritten.');
    if(index<0)current.file.templates.push(template);else current.file.templates[index]=template;
    validateTemplateFile(current.file);
    const text=JSON.stringify(current.file);
    if(text.length>fileLimit)throw Error('The saved template library exceeds the supported 10 MB limit.');
    const content=encode64(text),bytes=content.length/4*3-(content.endsWith('==')?2:content.endsWith('=')?1:0);
    if(bytes>fileLimit)throw Error('The saved template library exceeds the supported 10 MB limit.');
    const body=JSON.stringify({message:edit.id===undefined?'Fnt: add nutrition template':'Fnt: update nutrition template',branch:config.branch,content,...(previousSha?{sha:previousSha}:{})});
    assertCurrent();client.assertActive();
    let response:Response;
    try{
      mutationPending=true;
      response=await client.request(client.contentURL(path),{method:'PUT',headers:{...client.headers,'Content-Type':'application/json'},redirect:'error',body});
    }catch(error){if(error instanceof GitHubAuthenticationError){mutationPending=false;throw error;}throw new NutritionTemplateSaveUncertain(error);}
    if(!response.ok){mutationPending=false;throw Error(`Template save failed (${response.status}). Reload saved templates before trying again; your local text is retained.`);}
    try{
      const result:unknown=await response.json();
      if(!record(result)||!record(result.content)||!revision(result.content.sha)||!record(result.commit)||!revision(result.commit.sha))throw Error('GitHub did not acknowledge a template revision and commit.');
      const verified=await client.request(`${client.root}/git/blobs/${result.content.sha}`,{headers:client.headers,cache:'no-store',redirect:'error'});
      if(!verified.ok)throw Error(`Cannot verify the saved template (${verified.status}).`);
      const saved=await decodeFile(client,await verified.json(),result.content.sha);
      if(saved.text!==text)throw Error('The saved template content does not match the requested change.');
      assertCurrent();client.assertActive();
      return{source:{config,path,sha:saved.sha,file:current.file},id,previousSha,commit:result.commit.sha};
    }catch(error){throw new NutritionTemplateSaveUncertain(error);}
  });}catch(error){
    if(mutationPending&&!(error instanceof NutritionTemplateSaveUncertain))throw new NutritionTemplateSaveUncertain(error);
    throw error;
  }
}
