import {comparisonDeviceName} from './github-snapshots';
import type {Store} from './storage';

export interface BackupIdentity{device:string;filename:string;time:string;offset:number}
export function backupFilename(device:string,time:Date,offset=time.getTimezoneOffset()):string{
  const name=comparisonDeviceName(device),slug=name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');
  if(!slug)throw Error('Include a letter or number in the device name for backup filenames.');
  if(!Number.isFinite(time.getTime())||!Number.isInteger(offset)||Math.abs(offset)>14*60)throw Error('Invalid backup timestamp.');
  const local=new Date(time.getTime()-offset*60000),pad=(value:number)=>String(value).padStart(2,'0');
  return`${slug}_${pad(local.getUTCFullYear()%100)}-${pad(local.getUTCMonth()+1)}-${pad(local.getUTCDate())}_${pad(local.getUTCHours())}-${pad(local.getUTCMinutes())}-${pad(local.getUTCSeconds())}.fnt.json`;
}
export function backupIdentity(device:string,time=new Date()):BackupIdentity{
  device=comparisonDeviceName(device);
  return{device,time:time.toISOString(),offset:time.getTimezoneOffset(),filename:backupFilename(device,time)};
}
export function mountDeviceName(store:Pick<Store,'comparisonDeviceName'|'rememberComparisonDeviceName'>,input:HTMLInputElement,onError:(error:unknown)=>void,requireRemembered=true):()=>Promise<string>{
  let edited=false;
  const loaded=store.comparisonDeviceName().then(name=>{if(input.isConnected&&!edited&&(!input.value||input.value==='This device')&&name)input.value=name;}).catch(onError);
  input.addEventListener('input',()=>{
    edited=true;let name:string;
    try{name=comparisonDeviceName(input.value);}catch{return;}
    void store.rememberComparisonDeviceName(name).catch(onError);
  });
  return async()=>{
    if(requireRemembered)await loaded;
    const name=comparisonDeviceName(input.value);
    if(!requireRemembered){void store.rememberComparisonDeviceName(name).catch(onError);return name;}
    try{await store.rememberComparisonDeviceName(name);}catch(cause){if(requireRemembered)throw cause;onError(cause);}
    return name;
  };
}
