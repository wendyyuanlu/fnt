import type {SyncConfig} from './storage';

export type NutritionTemplateSelection=(
  |{kind:'builtin';preset?:'text'|'photo'}
  |{kind:'saved';id:string;sha:string;owner:string;repo:string;branch:string;preset?:'text'}
)&{attachment?:1;followup?:1;photoFreeform?:1;recovery?:1};

function record(value:unknown):value is Record<string,unknown>{
  return !!value&&typeof value==='object'&&!Array.isArray(value);
}
export function validateNutritionTemplateSelection(value:unknown):asserts value is NutritionTemplateSelection{
  if(record(value)){
    if(Object.hasOwn(value,'attachment')&&value.attachment!==1)throw Error('Invalid nutrition photo attachment compatibility marker.');
    if(Object.hasOwn(value,'followup')&&value.followup!==1)throw Error('Invalid missing-item prompt compatibility marker.');
    if(Object.hasOwn(value,'photoFreeform')&&value.photoFreeform!==1)throw Error('Invalid Photo freeform compatibility marker.');
    if(Object.hasOwn(value,'recovery')&&value.recovery!==1)throw Error('Invalid recovered nutrition response compatibility marker.');
    const keys=Object.keys(value).filter(key=>key!=='attachment'&&key!=='followup'&&key!=='photoFreeform'&&key!=='recovery');
    if(value.kind==='builtin'&&keys.length===1&&keys[0]==='kind')return;
    if(value.kind==='builtin'&&keys.length===2&&keys.includes('kind')&&keys.includes('preset')&&(value.preset==='text'||value.preset==='photo'))return;
    if(value.kind==='saved'&&(keys.length===6||keys.length===7&&value.preset==='text')&&['kind','id','sha','owner','repo','branch'].every(key=>Object.hasOwn(value,key))&&
      typeof value.id==='string'&&value.id.length>0&&value.id.length<=128&&
      typeof value.sha==='string'&&/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value.sha)&&
      typeof value.owner==='string'&&/^[\w.-]+$/.test(value.owner)&&
      typeof value.repo==='string'&&value.repo.toLowerCase()==='fnt-data'&&
      typeof value.branch==='string'&&value.branch.length>0&&value.branch.length<=1000&&!/[\u0000-\u001f\u007f]/.test(value.branch))return;
  }
  throw Error('Invalid saved nutrition template selection. Local template text was not replaced.');
}
export function sameTemplateDestination(a:Pick<SyncConfig,'owner'|'repo'|'branch'>,b:Pick<SyncConfig,'owner'|'repo'|'branch'>):boolean{
  return a.owner.toLowerCase()===b.owner.toLowerCase()&&a.repo.toLowerCase()===b.repo.toLowerCase()&&a.branch===b.branch;
}
