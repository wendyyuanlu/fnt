import {comparisonDeviceName} from './github-snapshots';
import type {Store} from './storage';

export function backupFilename(device:string,capturedAt:Date):string{
  const name=comparisonDeviceName(device);
  if(!Number.isFinite(capturedAt.getTime()))throw Error('The backup capture time is invalid. No backup was downloaded.');
  const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'this-device';
  const pad=(value:number)=>String(value).padStart(2,'0');
  return `${slug}_${pad(capturedAt.getFullYear()%100)}-${pad(capturedAt.getMonth()+1)}-${pad(capturedAt.getDate())}_${pad(capturedAt.getHours())}-${pad(capturedAt.getMinutes())}-${pad(capturedAt.getSeconds())}.fnt.json`;
}

type DeviceNameInput=Pick<HTMLInputElement,'value'|'isConnected'|'disabled'|'setCustomValidity'|'addEventListener'>;
type DeviceNameStore=Pick<Store,'comparisonDeviceName'|'rememberComparisonDeviceName'>;

export function bindBackupDeviceName(input:DeviceNameInput,store:DeviceNameStore,changed:(name:string)=>void,error:(cause:unknown)=>void,open:()=>boolean):Promise<void>{
  let revision=0;
  const current=(expected:number)=>revision===expected&&input.isConnected&&!input.disabled&&open();
  const update=()=>{
    try{
      const name=comparisonDeviceName(input.value);input.setCustomValidity('');changed(name);return name;
    }catch(cause){input.setCustomValidity(cause instanceof Error?cause.message:String(cause));error(cause);}
  };
  input.addEventListener('input',()=>{
    const edit=++revision;if(!current(edit))return;
    const name=update();if(name===undefined)return;
    void store.rememberComparisonDeviceName(name).then(()=>{
      if(current(edit))changed(name);
    }).catch(cause=>{if(current(edit))error(cause);});
  });
  return store.comparisonDeviceName().then(name=>{
    if(current(0)){
      input.value=name??input.value;
      if(name!==undefined||input.value)update();
    }
  }).catch(cause=>{if(current(0))error(cause);});
}
