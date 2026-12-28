import type {NameVersion,NutritionItem} from './food-capture';
import {uid} from './model';
import {validateNameLineIds} from './nutrition-request-items';
export {validateNameLineIds} from './nutrition-request-items';

type NameLines=Pick<NutritionItem,'name'|'nameLineIds'>;
const maxNameLength=1000000;
export function ensureNameLineIds(item:NameLines):void{
  if(item.nameLineIds!==undefined){validateNameLineIds(item.name,item.nameLineIds);return;}
  const count=item.name.split(/\r\n|\r|\n/).length;
  if(count>100000)throw Error('The nutrition name exceeds the supported line count.');
  item.nameLineIds=Array.from({length:count},()=>uid());
}
export function nutritionNameLines(item:NameLines):{id:string;name:string}[]{
  validateNameLineIds(item.name,item.nameLineIds);
  const ids=item.nameLineIds;
  if(!ids)throw Error('Reopen Review dish names to restore its line identities.');
  return item.name.split(/\r\n|\r|\n/).map((name,index)=>({id:ids[index],name}));
}
export function editNutritionNameLine(item:NameLines,id:string,expected:string,name:string):void{
  if(/[\r\n]/.test(name))throw Error('Use one dish-name line per input.');
  const lines=nutritionNameLines(item),index=lines.findIndex(line=>line.id===id);
  if(index<0||lines[index].name!==expected)throw Error('This dish-name line changed. Reopen Review dish names before editing it.');
  const segments=item.name.split(/(\r\n|\r|\n)/);segments[index*2]=name;
  const joined=segments.join('');
  if(joined.length>maxNameLength)throw Error('The combined dish name exceeds the supported 1,000,000-character limit.');
  item.name=joined;
}
export function validateNameVersion(value:unknown):asserts value is NameVersion{
  const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const id=(value:unknown):value is string=>typeof value==='string'&&/^[\w.-]{1,128}$/.test(value);
  const text=(value:unknown):value is string=>typeof value==='string'&&value.length<=maxNameLength;
  if(!record(value)||!id(value.id)||!id(value.batch)||!text(value.time)||!Number.isFinite(Date.parse(value.time))||!Array.isArray(value.names)||value.names.length>100000)throw Error('Invalid saved name version.');
  const seen=new Set<string>(),lineIds=new Set<string>();
  for(const name of value.names){
    if(!record(name)||!id(name.id)||seen.has(name.id)||!text(name.key)||!name.key||!text(name.originalName)||!text(name.name)||!text(name.restaurant))throw Error('Invalid saved name mapping.');
    validateNameLineIds(name.name,name.nameLineIds,lineIds);
    seen.add(name.id);
  }
}
export function parseNameBackup(text:string):NameVersion{
  if(text.length>10000000)throw Error('Name backup exceeds the supported 10 MB limit.');
  const data:unknown=JSON.parse(text);
  if(!data||typeof data!=='object'||!('format'in data)||data.format!=='fnt-nutrition-names'||!('version'in data)||data.version!==1||!('names'in data))throw Error('Choose an fnt nutrition-name backup, not a workbook or nutrition-response file.');
  validateNameVersion(data.names);return data.names;
}
export function encodeNameBackup(version:NameVersion):string{
  validateNameVersion(version);return JSON.stringify({format:'fnt-nutrition-names',version:1,names:version},null,2);
}
