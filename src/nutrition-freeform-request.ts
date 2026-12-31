import {clone,uid} from './model';
import type {NutritionFlow,NutritionFreeformInputs,PendingNutritionItem,PendingNutritionTarget} from './food-capture';
import {nutrients} from './nutrition-values';
import {nutritionFreeformText,validateNutritionFreeformInputs} from './nutrition-freeform-inputs';
import {parseFreeformDishes,parseFreeformIngredients,parseFreeformIngredientReference} from './nutrition-freeform';
import {capturePendingNutritionTarget,validatePendingNutritionItems} from './nutrition-pending-validation';
export {validatePendingNutritionItems} from './nutrition-pending-validation';

type PendingDraft<T=PendingNutritionItem>=T extends PendingNutritionItem?Omit<T,'id'|'key'|'row'|'fingerprint'>:never;
function boundedPendingFingerprint(item:PendingDraft,capacity:number):string{
  let length=0;
  const add=(count:number)=>{length+=count;if(length>capacity)throw Error('The complete freeform request exceeds the supported 2 MB text limit.');};
  function count(value:unknown):void{
    if(typeof value==='string'){
      add(2);
      for(let start=0;start<value.length;){
        let end=Math.min(start+4096,value.length);
        const left=value.charCodeAt(end-1),right=value.charCodeAt(end);
        // Keep pairs together so native JSON escaping counts the same UTF-16 text.
        if(end<value.length&&left>=0xd800&&left<=0xdbff&&right>=0xdc00&&right<=0xdfff)end++;
        add(JSON.stringify(value.slice(start,end)).length-2);start=end;
      }
    }else if(Array.isArray(value)){
      add(2+Math.max(0,value.length-1));for(const item of value)count(item);
    }else if(value&&typeof value==='object'){
      const entries=Object.entries(value).filter(([,value])=>value!==undefined);
      add(2+Math.max(0,entries.length-1));
      for(const [key,value]of entries){count(key);add(1);count(value);}
    }else{
      const encoded=JSON.stringify(value);
      if(encoded===undefined)throw Error('The captured freeform source contains an unsupported JSON value.');
      add(encoded.length);
    }
  }
  count(item);
  const fingerprint=JSON.stringify(item);
  if(fingerprint.length!==length)throw Error('The captured freeform fingerprint size changed during preparation.');
  return fingerprint;
}
async function pendingDigest(fingerprint:string):Promise<string>{
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(fingerprint));
  return[...new Uint8Array(bytes)].map(value=>value.toString(16).padStart(2,'0')).join('');
}
export async function prepareRecoveredNutritionItem(input:{name:string;target:PendingNutritionTarget;date?:number;reference?:{mode:'grams'|'quantity';text:string}},flow:NutritionFlow):Promise<PendingNutritionItem>{
  const name=input.name.replace(/\r\n|\r|\n/g,' ').trim(),target=capturePendingNutritionTarget(input.target,input.target.kind);
  if(!name)throw Error('Enter a name for the recovered new row.');
  const common={origin:{flow,line:uid()},target,name,originalName:name};
  const defaults={selected:true,includeNotes:false,restaurant:'',photos:[],basis:input.reference?.text??'',missing:[...nutrients]};
  let item:PendingDraft;
  if(target.kind==='ingredients'||target.kind==='meals'){
    if(!input.reference)throw Error('Choose a reference serving for the recovered Ingredient.');
    item={kind:target.kind==='meals'?'pending-meal':'pending-ingredient',...common,values:{food:name,...parseFreeformIngredientReference(input.reference.mode,input.reference.text)},reference:clone(input.reference),...defaults};
  }else{
    if(input.date===undefined)throw Error('Choose a date for the recovered new food.');
    item={kind:'pending-dish',...common,values:{food:name},date:input.date,currentYear:new Date().getFullYear(),...defaults};
  }
  const fingerprint=boundedPendingFingerprint(item,2_000_000),digest=await pendingDigest(fingerprint);
  const result={...item,id:`F${digest}`,key:`freeform:${flow}:${digest}`,row:`freeform.${digest}`,fingerprint};
  validatePendingNutritionItems([result],flow);
  return result;
}
export async function certifyPendingNutritionItems(value:unknown,flow:NutritionFlow):Promise<PendingNutritionItem[]>{
  validatePendingNutritionItems(value,flow);
  const captured=clone(value);
  for(const item of captured){
    if(item.id!==`F${await pendingDigest(item.fingerprint)}`)throw Error('The captured freeform creation digest does not match its original source.');
  }
  return captured;
}
export async function prepareFreeformNutritionItems(inputs:NutritionFreeformInputs,flow:NutritionFlow,targets:{ingredients?:PendingNutritionTarget;master?:PendingNutritionTarget;meals?:PendingNutritionTarget},currentYear:number,existingSelected=0):Promise<PendingNutritionItem[]>{
  validateNutritionFreeformInputs(inputs);
  if(flow!=='master'&&flow!=='ingredients'&&flow!=='meals')throw Error('Choose a valid nutrition flow before generating freeform requests.');
  if(!Number.isInteger(existingSelected)||existingSelected<0||existingSelected>5000)throw Error('The nutrition request supports at most 5,000 selected items.');
  const ingredientInput=inputs.ingredients,reference=ingredientInput.mode==='grams'?ingredientInput.grams:ingredientInput.quantity;
  const ingredients=ingredientInput.selected===false&&flow!=='meals'?[]:parseFreeformIngredients(nutritionFreeformText(ingredientInput.lines),flow==='meals'?'description':ingredientInput.mode,reference,ingredientInput.lines.map(line=>line.id));
  const dishes=flow!=='master'||inputs.dishes.selected===false?[]:parseFreeformDishes(nutritionFreeformText(inputs.dishes.lines),currentYear,inputs.dishes.lines.map(line=>line.id));
  if(existingSelected+ingredients.length+dishes.length>5000)throw Error('The nutrition request supports at most 5,000 selected items.');
  const ingredientTarget=ingredients.length?capturePendingNutritionTarget(flow==='meals'?targets.meals:targets.ingredients,flow==='meals'?'meals':'ingredients'):undefined;
  const masterTarget=dishes.length?capturePendingNutritionTarget(targets.master,'master'):undefined;
  const planned:PendingDraft[]=[],fingerprints:string[]=[];let capacity=2_000_000;
  const add=(item:PendingDraft)=>{
    const fingerprint=boundedPendingFingerprint(item,capacity);
    capacity-=fingerprint.length;planned.push(item);fingerprints.push(fingerprint);
  };
  for(const line of ingredients){
    if(!line.lineId||!ingredientTarget)throw Error('The captured freeform Ingredient identity or destination is missing.');
    const capturedReference=flow==='meals'?{mode:'description' as const,text:line.originalName.trim()}:{mode:ingredientInput.mode,text:reference};
    const common={origin:{flow,line:line.lineId},target:clone(ingredientTarget),name:line.name,originalName:line.originalName,values:{...line.values}};
    const defaults={selected:true,includeNotes:false,restaurant:line.restaurant??'',photos:[],basis:capturedReference.text,missing:[...nutrients]};
    if(flow==='meals')add({kind:'pending-meal',...common,reference:capturedReference,...defaults});
    else add({kind:'pending-ingredient',...common,reference:{mode:ingredientInput.mode,text:reference},...defaults});
  }
  for(const line of dishes){
    if(!line.lineId||!masterTarget)throw Error('The captured freeform Dish identity or Master destination is missing.');
    add({kind:'pending-dish',origin:{flow,line:line.lineId},target:clone(masterTarget),name:line.name,originalName:line.originalName,values:{food:line.name},date:line.date,currentYear,selected:true,includeNotes:false,restaurant:line.restaurant??'',photos:[],basis:'',missing:[...nutrients]});
  }
  const result:PendingNutritionItem[]=[];
  for(const [index,item]of planned.entries()){
    const fingerprint=fingerprints[index],digest=await pendingDigest(fingerprint);
    result.push({...item,id:`F${digest}`,key:`freeform:${flow}:${digest}`,row:`freeform.${digest}`,fingerprint});
  }
  validatePendingNutritionItems(result,flow);
  return result;
}
