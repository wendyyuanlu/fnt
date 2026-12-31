import type {NutritionFlow,PendingNutritionItem,PendingNutritionTarget} from './food-capture';
import {mealFields,nutrients} from './nutrition-values';
import {parseFreeformIngredientReference} from './nutrition-freeform';
import {equalValues} from './value-equality';
import {validateNameLineIds} from './nutrition-request-items';

export function capturePendingNutritionTarget(target:unknown,kind:PendingNutritionTarget['kind']):PendingNutritionTarget{
  const identity=(value:unknown):value is string=>typeof value==='string'&&/^[\w.-]{1,128}$/.test(value);
  const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
  if(!record(target)||target.kind!==kind||!identity(target.sheet)||!identity(target.table)||!record(target.fields)||Object.entries(target.fields).some(([field,id])=>![...mealFields,'type'].includes(field)||id!==undefined&&!identity(id)))throw Error(`Choose a valid captured ${kind==='master'?'Master':kind==='meals'?'Meals':'Ingredients'} destination before generating freeform requests.`);
  for(const field of ['food',...nutrients])if(!target.fields[field as keyof typeof target.fields])throw Error(`Restore the destination ${field} field before generating freeform requests.`);
  return{kind,sheet:target.sheet,table:target.table,fields:Object.fromEntries(Object.entries(target.fields).filter(([,id])=>id!==undefined).sort(([a],[b])=>a.localeCompare(b)))};
}
function validatePendingShape(value:unknown):asserts value is PendingNutritionItem{
  const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const text=(value:unknown):value is string=>typeof value==='string'&&value.length<=1_000_000;
  const id=(value:unknown):value is string=>typeof value==='string'&&/^[\w.-]{1,128}$/.test(value);
  const keys=['id','key','row','fingerprint','kind','origin','target','name','originalName','values','reference','date','currentYear','selected','includeNotes','restaurant','photos','basis','missing','nameLineIds'];
  if(!record(value)||Object.keys(value).some(key=>!keys.includes(key))||
    typeof value.id!=='string'||!/^F[a-f0-9]{64}$/.test(value.id)||typeof value.key!=='string'||typeof value.row!=='string'||
    typeof value.fingerprint!=='string'||value.fingerprint.length>2_000_000||
    !text(value.name)||!text(value.originalName)||!value.originalName.trim()||/[\r\n]/.test(value.originalName)||
    !text(value.restaurant)||!text(value.basis)||typeof value.selected!=='boolean'||typeof value.includeNotes!=='boolean'||
    !Array.isArray(value.photos)||value.photos.length!==0||!equalValues(value.missing,nutrients)||
    !record(value.values)||Object.entries(value.values).some(([field,text])=>!['food','weight','amount','unit'].includes(field)||typeof text!=='string'||text.length>1_000_000)||
    !record(value.origin)||Object.keys(value.origin).some(key=>!['flow','line'].includes(key))||value.origin.flow!=='master'&&value.origin.flow!=='ingredients'&&value.origin.flow!=='meals'||!id(value.origin.line)||
    !record(value.target)||Object.keys(value.target).some(key=>!['kind','sheet','table','fields'].includes(key))||!id(value.target.sheet)||!id(value.target.table)||!record(value.target.fields)||
    Object.entries(value.target.fields).some(([field,column])=>![...mealFields,'type'].includes(field)||!id(column)))throw Error('Invalid captured freeform request.');
  if(value.kind==='pending-ingredient'||value.kind==='pending-meal'){
    if(value.target.kind!==(value.kind==='pending-meal'?'meals':'ingredients')||value.date!==undefined||value.currentYear!==undefined||!record(value.reference)||Object.keys(value.reference).some(key=>!['mode','text'].includes(key))||
      value.reference.mode!=='grams'&&value.reference.mode!=='quantity'&&(value.kind!=='pending-meal'||value.reference.mode!=='description')||!text(value.reference.text))throw Error('Invalid captured freeform Ingredient reference.');
  }else if(value.kind!=='pending-dish'||value.target.kind!=='master'||value.reference!==undefined||!Number.isInteger(value.date)||Number(value.date)<1||Number(value.date)>2958465||
    !Number.isInteger(value.currentYear)||Number(value.currentYear)<1900||Number(value.currentYear)>9999)throw Error('Invalid captured freeform Dish date or Master destination.');
}
export function capturedPendingRestaurant(item:Pick<PendingNutritionItem,'fingerprint'>):string{
  if(typeof item.fingerprint!=='string'||item.fingerprint.length>2_000_000)throw Error('Invalid captured freeform source fingerprint.');
  let captured:unknown;
  try{captured=JSON.parse(item.fingerprint);}catch{throw Error('The captured freeform source fingerprint is not valid JSON.');}
  if(!captured||typeof captured!=='object'||!('restaurant'in captured)||typeof captured.restaurant!=='string'||captured.restaurant.length>1_000_000)throw Error('The captured freeform restaurant context changed.');
  return captured.restaurant;
}
// Persistence checks captured context, not SHA correspondence or current live targets.
export function validatePendingNutritionItems(value:unknown,flow:NutritionFlow):asserts value is PendingNutritionItem[]{
  if(flow!=='master'&&flow!=='ingredients'&&flow!=='meals'||!Array.isArray(value)||value.length>5000)throw Error('Invalid captured freeform request list.');
  const origins=new Set<string>(),ids=new Set<string>(),nameLineIds=new Set<string>();let length=0,reviewLength=0;
  for(const item of value){
    validatePendingShape(item);
    if((flow==='meals')!==(item.kind==='pending-meal'))throw Error('Meals freeform requests must retain their separate Meals destination.');
    length+=item.fingerprint.length;
    reviewLength+=item.name.length+item.restaurant.length;
    if(length>2_000_000)throw Error('The complete freeform request exceeds the supported 2 MB text limit.');
    if(reviewLength>2_000_000)throw Error('The reviewed freeform request text exceeds the supported 2 MB text limit.');
    if(item.nameLineIds!==undefined){
      if(!Array.isArray(item.nameLineIds)||item.nameLineIds.length>100000)throw Error('Invalid nutrition name-line mapping.');
      for(const id of item.nameLineIds){
        if(typeof id!=='string')throw Error('Duplicate or invalid nutrition name-line identity.');
        reviewLength+=id.length;
        if(reviewLength>2_000_000)throw Error('The reviewed freeform request text exceeds the supported 2 MB text limit.');
      }
    }
    validateNameLineIds(item.name,item.nameLineIds,nameLineIds);
    const digest=item.id.slice(1),origin=JSON.stringify([item.origin.flow,item.origin.line]);
    if(item.origin.flow!==flow||origins.has(origin)||ids.has(item.id)||item.key!==`freeform:${flow}:${digest}`||item.row!==`freeform.${digest}`)throw Error('Invalid or duplicate captured freeform request identity.');
    origins.add(origin);ids.add(item.id);
    const target=capturePendingNutritionTarget(item.target,item.kind==='pending-dish'?'master':item.kind==='pending-meal'?'meals':'ingredients');
    const common={origin:{flow:item.origin.flow,line:item.origin.line},target,name:item.originalName.trim(),originalName:item.originalName};
    const defaults={selected:true,includeNotes:false,restaurant:capturedPendingRestaurant(item),photos:[],basis:item.kind!=='pending-dish'?item.reference.text:'',missing:[...nutrients]};
    const values=item.kind!=='pending-dish'?{food:item.originalName.trim(),...parseFreeformIngredientReference(item.reference.mode,item.reference.text)}:{food:item.originalName.trim()};
    if(!equalValues(item.values,values)||item.basis!==defaults.basis)throw Error('The captured freeform reference values changed.');
    const original=item.kind!=='pending-dish'
      ?{kind:item.kind,...common,values,reference:{mode:item.reference.mode,text:item.reference.text},...defaults}
      :{kind:item.kind,...common,values,date:item.date,currentYear:item.currentYear,...defaults};
    if(item.fingerprint!==JSON.stringify(original))throw Error('The captured freeform source fingerprint changed.');
  }
}
