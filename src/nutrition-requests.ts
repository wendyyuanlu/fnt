import {clone,uid,type Workbook} from './model';
import {ensureNutritionFlow,generateNutritionPrompt,nutritionFlow,sameNutritionRequest,validateFoodCapture,withSavedNutritionSourceName,type FoodCapture,type NutritionBatch,type NutritionFlow,type NutritionRequestItem,type NutritionRequestHistory,type NutritionTarget,type PendingNutritionTarget} from './food-capture';
import {newConverterState,selectedNutritionItems,validateConverterState,type ConverterState} from './nutrition-converter';
import {isPendingNutritionItem} from './nutrition-request-items';
import {equalValues as syncEqual} from './value-equality';
import {validateNutritionFreeformInputs} from './nutrition-freeform-inputs';
import {prepareFreeformNutritionItems} from './nutrition-freeform-request';
import {validatePendingNutritionItems} from './nutrition-pending-validation';
import {standaloneDestinations} from './nutrition-converter-import';
import type {ParsedNutritionTable} from './nutrition-table';
export {sameNutritionRequest} from './food-capture';

export function resolveNutritionRequestTargets(book:Workbook,master?:NutritionTarget):{ingredients?:PendingNutritionTarget;master?:PendingNutritionTarget}{
  const destinations=standaloneDestinations(book),ingredients=destinations.find(target=>target.kind==='ingredients'),masters=destinations.filter(target=>target.kind==='master');
  const target=master?masters.find(target=>target.table===master.table&&(master.sheet===undefined||target.sheet===master.sheet)):masters.length===1?masters[0]:undefined;
  return{
    ...(ingredients?{ingredients:{kind:'ingredients',sheet:ingredients.sheet,table:ingredients.table,fields:{...ingredients.fields}}}:{}),
    ...(target?{master:{kind:'master',sheet:target.sheet,table:target.table,fields:{...target.fields}}}:{})
  };
}
export async function prepareNutritionRequest(book:Workbook,flow:NutritionFlow,options:{currentYear:number;master?:NutritionTarget}):Promise<{foodCapture:FoodCapture;batch:NutritionBatch}>{
  const state=nutritionFlow(book,flow),source=state?.builder,inputs=state?.freeform;
  if(!source||!book.foodCapture)throw Error('Open a nutrition batch first.');
  if(inputs)validateNutritionFreeformInputs(inputs);
  validatePendingNutritionItems(source.items.filter(isPendingNutritionItem),flow);
  const foodCapture=clone(book.foodCapture),candidate:Workbook={...book,foodCapture},working=nutritionFlow(candidate,flow)!.builder!;
  const generate=()=>{
    const batch=generateNutritionRequest(candidate,flow);
    return{foodCapture:candidate.foodCapture!,batch};
  };
  if(!inputs)return generate();
  const capturedInputs=nutritionFlow(candidate,flow)!.freeform!,revision=book.revision,currentYear=options.currentYear,master=options.master?clone(options.master):undefined;
  const hasText=capturedInputs.ingredients.lines.some(line=>line.text.trim())||capturedInputs.dishes.lines.some(line=>line.text.trim());
  const targets=hasText?resolveNutritionRequestTargets(book,master):{};
  const count=selectedNutritionItems(working).filter(item=>!isPendingNutritionItem(item)).length;
  const pending=await prepareFreeformNutritionItems(capturedInputs,flow,targets,currentYear,count);
  const current=nutritionFlow(book,flow);
  if(book.revision!==revision||!current||current.builder!==source||current.freeform!==inputs||!sameNutritionRequest(source,working)||!syncEqual(inputs,capturedInputs)||
    hasText&&!syncEqual(targets,resolveNutritionRequestTargets(book,master)))throw Error('The nutrition request, freeform inputs or destination changed during preparation. Generate the current inputs again.');
  const previous=new Map(working.items.filter(isPendingNutritionItem).map(item=>[item.id,item]));
  const prepared=pending.map(item=>{
    const old=previous.get(item.id);
    if(!old)return item;
    if(old.fingerprint!==item.fingerprint)throw Error('A freeform creation identity was reused for different source context.');
    return{...item,name:old.name,restaurant:old.restaurant,selected:old.selected,includeNotes:old.includeNotes,...(old.nameLineIds?{nameLineIds:[...old.nameLineIds]}:{})};
  });
  validatePendingNutritionItems(prepared,flow);
  working.items=[...working.items.filter(item=>!isPendingNutritionItem(item)),...prepared];
  return generate();
}
export function nutritionRequestBatch(book:Workbook,id:string,flow:NutritionFlow='master'):NutritionBatch|undefined{
  const state=nutritionFlow(book,flow);
  return capturedNutritionRequest(state,id,flow,key=>state?.requestHistory?.find(entry=>entry.id===key)?.batch);
}
function capturedNutritionRequest(state:ReturnType<typeof nutritionFlow>,id:string,flow:NutritionFlow,lookup:(id:string)=>NutritionBatch|undefined):NutritionBatch|undefined{
  const retained=lookup(id),active=state?.builder?.id===id?state.builder:undefined;
  const found=retained??active;
  if(found&&(found.id!==id||(found.scope??'master')!==flow))throw Error('The nutrition request belongs to another flow or identity.');
  if(state?.builderRequest!==undefined){
    const bound=lookup(state.builderRequest);
    if(state.builder?.id!==state.builderRequest||!bound?.generated||bound.id!==state.builderRequest||(bound.scope??'master')!==flow)throw Error('The working nutrition request has no matching captured request in this flow.');
    if(active)return bound;
  }
  if(retained&&active&&!sameNutritionRequest(retained,active))throw Error('The active and retained nutrition request payloads differ.');
  return retained??active;
}
export function nutritionRequestReview(book:Workbook,id:string,flow:NutritionFlow='master'):ConverterState|undefined{
  const state=nutritionFlow(book,flow);
  return state?.converter?.batch===id?state.converter:state?.requestHistory?.find(entry=>entry.id===id)?.converter;
}
export function resolveNutritionResponseBatch(book:Workbook,table:ParsedNutritionTable,flow:NutritionFlow='master'):NutritionBatch{
  if(table.batch){
    const batch=nutritionRequestBatch(book,table.batch,flow);
    if(!batch)throw Error('This Batch ID has no known captured nutrition request in this flow.');
    return batch;
  }
  const columns=table.mapping.flatMap((field,index)=>field==='id'?[index]:[]);
  if(columns.length!==1)throw Error('Tracked IDs requires one Item ID column. Include the original Batch ID when available.');
  const ids=table.rows.map(row=>row[columns[0]]?.trim()??'');
  if(!ids.length||ids.some(id=>!id))throw Error('Every tracked response row needs its original Item ID.');
  if(new Set(ids).size!==ids.length)throw Error('Duplicate Item IDs. Keep exactly one result per request.');
  const state=nutritionFlow(book,flow),history=new Map<string,NutritionBatch>();
  for(const entry of state?.requestHistory??[])if(!history.has(entry.id))history.set(entry.id,entry.batch);
  const known=new Set(history.keys());
  if(state?.builder)known.add(state.builder.id);
  const matches=[...known].flatMap(id=>{
    const batch=capturedNutritionRequest(state,id,flow,key=>history.get(key));
    if(!batch?.generated)return[];
    const selected=new Set(selectedNutritionItems(batch).map(item=>item.id));
    return ids.every(id=>selected.has(id))?[batch]:[];
  });
  if(matches.length!==1)throw Error(matches.length
    ?'These Item IDs belong to more than one captured request. Include the original Batch ID; the request will not be guessed.'
    :'No captured nutrition request in this flow matches these Item IDs. Include the original Batch ID and check the selected items.');
  return matches[0];
}
export function nutritionRequestSources(book:Workbook,batch:NutritionBatch):Map<string,NutritionRequestItem>{
  const names=nutritionFlow(book,batch.scope??'master')?.requestHistory?.find(entry=>entry.id===batch.id)?.sourceNames;
  return new Map<string,NutritionRequestItem>(batch.items.map(item=>{
    const name=names&&Object.hasOwn(names,item.id)?names[item.id]:undefined;
    if(name===undefined)return[item.id,item];
    if(isPendingNutritionItem(item))throw Error('A pending freeform request has no materialized source name to replace.');
    return[item.id,withSavedNutritionSourceName(item,name)];
  }));
}
function retain(history:readonly NutritionRequestHistory[],batch:NutritionBatch,converter?:ConverterState):NutritionRequestHistory[]{
  if(converter&&converter.batch!==batch.id)throw Error('The nutrition review belongs to another request.');
  const index=history.findIndex(entry=>entry.id===batch.id),previous=history[index];
  if(previous&&!sameNutritionRequest(previous.batch,batch))throw Error('This retained nutrition request changed. Generate a new Batch ID instead of replacing its captured foods.');
  const classified=converter?{...converter}:undefined;
  if(classified)delete classified.paste;
  const entry:NutritionRequestHistory={
    ...previous,id:batch.id,batch:previous?.batch??clone(batch),
    ...(classified?{converter:clone(classified)}:previous?.converter?{converter:previous.converter}:{})
  };
  const next=history.slice();
  if(index<0)next.push(entry);else next[index]=entry;
  return next;
}
export function replaceNutritionRequest(book:Workbook,next:NutritionBatch,flow:NutritionFlow='master'):void{
  const state=nutritionFlow(book,flow);
  if(state?.builderRequest!==undefined)nutritionRequestBatch(book,state.builderRequest,flow);
  if((next.scope??'master')!==flow)throw Error('The new nutrition request belongs to another flow.');
  if(state?.builder?.id===next.id||state?.requestHistory?.some(entry=>entry.id===next.id))throw Error('A new nutrition request needs a new Batch ID.');
  let history=state?.requestHistory??[];
  if(state?.builder){
    const previous=state.builderRequest!==undefined?nutritionRequestBatch(book,state.builder.id,flow)!:state.builder;
    history=retain(history,previous,state.converter?.batch===previous.id?state.converter:undefined);
  }
  if(state?.converter&&state.converter.batch!==state.builder?.id&&(state.converter.batch!==''||state.builder)){
    const previous=nutritionRequestBatch(book,state.converter.batch,flow);
    if(!previous)throw Error('The current nutrition review has no known captured request.');
    history=retain(history,previous,state.converter);
  }
  const builder=clone(next),converter=newConverterState(builder.id,state?.converter?.standalone,state?.converter?.paste);
  const candidate:Workbook={...book,foodCapture:book.foodCapture?{...book.foodCapture,...(flow==='ingredients'?{ingredientNutrition:{...state}}:{})}:undefined};
  const target=ensureNutritionFlow(candidate,flow);
  if(history.length)target.requestHistory=history;
  target.builder=builder;target.converter=converter;delete target.builderRequest;
  validateFoodCapture(candidate.foodCapture);
  book.foodCapture=candidate.foodCapture;
}
export function generateNutritionRequest(book:Workbook,flow:NutritionFlow='master'):NutritionBatch{
  const state=nutritionFlow(book,flow);
  if(!state?.builder)throw Error('Open a nutrition batch first.');
  const next=clone(state.builder);
  next.prompt='';
  if(selectedNutritionItems(next).length>5000)throw Error('A nutrition request supports at most 5,000 selected items.');
  if(JSON.stringify(next).length>2_000_000)throw Error('The nutrition request exceeds the 2 MB text limit. Reduce its inputs before generating.');
  next.generated=true;next.promptOpen=true;next.selectOpen=false;delete next.promptIssue;
  next.prompt=generateNutritionPrompt(next);
  const existing=state.requestHistory?.find(entry=>entry.id===next.id)?.batch;
  nutritionRequestBatch(book,next.id,flow);
  if(state.builderRequest===undefined||existing&&!sameNutritionRequest(existing,next)){
    next.id=uid();next.created=new Date().toISOString();next.prompt=generateNutritionPrompt(next);
  }
  if(next.prompt.length>2_000_000)throw Error('The generated nutrition prompt exceeds the 2 MB text limit. Reduce its inputs before generating.');
  let history=state.requestHistory??[];
  if(state.converter?.batch){
    const previous=nutritionRequestBatch(book,state.converter.batch,flow);
    if(!previous)throw Error('The current nutrition review has no known captured request.');
    if(previous.id!==next.id)history=retain(history,previous,state.converter);
  }
  const saved=state.converter?.batch===next.id?state.converter:history.find(entry=>entry.id===next.id)?.converter;
  const converter=saved?{...clone(saved),standalone:state.converter?.standalone?clone(state.converter.standalone):undefined,paste:state.converter?.paste?clone(state.converter.paste):undefined}:newConverterState(next.id,state.converter?.standalone,state.converter?.paste);
  validateConverterState(converter);
  history=retain(history,next,converter);
  const candidate:Workbook={...book,foodCapture:book.foodCapture?{...book.foodCapture,...(flow==='ingredients'?{ingredientNutrition:{...state}}:{})}:undefined};
  const target=ensureNutritionFlow(candidate,flow);
  target.builder=next;target.builderRequest=next.id;target.converter=converter;target.requestHistory=history;
  validateFoodCapture(candidate.foodCapture);
  book.foodCapture=candidate.foodCapture;
  return next;
}
export function stageNutritionRequestReview(book:Workbook,next:ConverterState,flow:NutritionFlow='master'):void{
  validateConverterState(next);
  const state=nutritionFlow(book,flow),request=nutritionRequestBatch(book,next.batch,flow);
  if(!state||!request)throw Error('This review has no known captured nutrition request.');
  const previous=state.converter?.batch===next.batch?state.converter:state.requestHistory?.find(entry=>entry.id===next.batch)?.converter;
  if(previous?.status==='applied'){
    const tracked=(review:ConverterState)=>({...review,mode:undefined,standalone:undefined,paste:undefined});
    if(!syncEqual(tracked(previous),tracked(next)))throw Error('This review was already applied. Undo it or start a new batch before editing.');
  }
  let history=state.requestHistory??[];
  if(state.converter&&state.converter.batch!==next.batch){
    const current=nutritionRequestBatch(book,state.converter.batch,flow);
    if(!current)throw Error('The current nutrition review has no known captured request.');
    history=retain(history,current,state.converter);
  }
  if(history.some(entry=>entry.id===next.batch))history=retain(history,request,next);
  const converter=clone(next),target=ensureNutritionFlow(book,flow);
  if(history.length)target.requestHistory=history;
  target.converter=converter;
}
