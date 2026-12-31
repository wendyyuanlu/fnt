import {clone,uid,type Workbook} from './model';
import {captureData,ensureNutritionFlow,generateNutritionPrompt,nutritionCandidates,nutritionFlow,nutritionFlows,sameNutritionRequest,validateFoodCapture,withSavedNutritionSourceName,type FoodCapture,type NutritionBatch,type NutritionFlow,type NutritionRequestItem,type NutritionRequestHistory,type NutritionTarget,type PendingNutritionTarget} from './food-capture';
import {appliedConverterPayload,hasConverterValues,missingNutritionItems,newConverterState,selectedNutritionItems,validateConverterState,type ConverterState} from './nutrition-converter';
import {ensureNameLineIds} from './nutrition-names';
import {isPendingNutritionItem} from './nutrition-request-items';
import {equalValues as syncEqual} from './value-equality';
import {validateNutritionFreeformInputs} from './nutrition-freeform-inputs';
import {prepareFreeformNutritionItems} from './nutrition-freeform-request';
import {capturedPendingRestaurant,validatePendingNutritionItems} from './nutrition-pending-validation';
import {standaloneDestinations} from './nutrition-converter-import';
import {mapNutritionTable,type ParsedNutritionTable} from './nutrition-table';
import {nutritionMealDestinations} from './nutrition-meals';
export {sameNutritionRequest} from './food-capture';

export function resolveNutritionRequestTargets(book:Workbook,master?:NutritionTarget,meals?:NutritionTarget,flow:NutritionFlow='master'):{ingredients?:PendingNutritionTarget;master?:PendingNutritionTarget;meals?:PendingNutritionTarget}{
  if(flow==='meals'){
    const destinations=nutritionMealDestinations(book),target=meals?destinations.find(target=>target.table===meals.table&&(meals.sheet===undefined||target.sheet===meals.sheet)):destinations.length===1?destinations[0]:undefined;
    if(!target)throw Error('Choose a current Meals table before generating meal ingredients.');
    return{meals:{kind:'meals',sheet:target.sheet,table:target.table,fields:{...target.fields}}};
  }
  const destinations=standaloneDestinations(book),ingredients=destinations.find(target=>target.kind==='ingredients'),masters=destinations.filter(target=>target.kind==='master');
  const target=master?masters.find(target=>target.table===master.table&&(master.sheet===undefined||target.sheet===master.sheet)):masters.length===1?masters[0]:undefined;
  return{
    ...(ingredients?{ingredients:{kind:'ingredients',sheet:ingredients.sheet,table:ingredients.table,fields:{...ingredients.fields}}}:{}),
    ...(target?{master:{kind:'master',sheet:target.sheet,table:target.table,fields:{...target.fields}}}:{})
  };
}
export function requiresRestaurantContextUpgrade(book:Workbook,batch:NutritionBatch):boolean{
  const usesContext=(batch:NutritionBatch)=>batch.items.some(item=>isPendingNutritionItem(item)&&!!capturedPendingRestaurant(item));
  if(!usesContext(batch))return false;
  for(const flow of nutritionFlows){
    const state=nutritionFlow(book,flow);
    if(state?.builder&&usesContext(state.builder)||state?.requestHistory?.some(entry=>usesContext(entry.batch)))return false;
  }
  return true;
}
export async function prepareNutritionRequest(book:Workbook,flow:NutritionFlow,options:{currentYear:number;master?:NutritionTarget;meals?:NutritionTarget}):Promise<{foodCapture:FoodCapture;batch:NutritionBatch}>{
  const state=nutritionFlow(book,flow),source=state?.builder,inputs=state?.freeform;
  if(!source||!book.foodCapture)throw Error('Open a nutrition batch first.');
  if(inputs)validateNutritionFreeformInputs(inputs);
  validatePendingNutritionItems(source.items.filter(isPendingNutritionItem),flow);
  const foodCapture=clone(book.foodCapture),candidate:Workbook={...book,foodCapture},working=nutritionFlow(candidate,flow)!.builder!;
  const generate=()=>{
    if(flow==='meals')working.reviewNames=false;
    const batch=generateNutritionRequest(candidate,flow);
    return{foodCapture:candidate.foodCapture!,batch};
  };
  if(!inputs||working.followupOf||working.promptMode==='photo'&&!working.photoFreeform)return generate();
  const capturedInputs=nutritionFlow(candidate,flow)!.freeform!,revision=book.revision,currentYear=options.currentYear,master=options.master?clone(options.master):undefined,meals=options.meals?clone(options.meals):undefined;
  const hasText=(flow==='meals'||capturedInputs.ingredients.selected!==false)&&capturedInputs.ingredients.lines.some(line=>line.text.trim())||
    flow==='master'&&capturedInputs.dishes.selected!==false&&capturedInputs.dishes.lines.some(line=>line.text.trim());
  const targets=hasText?resolveNutritionRequestTargets(book,master,meals,flow):{};
  const count=working.promptMode==='photo'?0:selectedNutritionItems(working).filter(item=>!isPendingNutritionItem(item)).length;
  const pending=await prepareFreeformNutritionItems(capturedInputs,flow,targets,currentYear,count);
  if(foodCapture.schema<5&&pending.some(item=>item.kind==='pending-meal'&&item.reference.mode==='description'))foodCapture.schema=5;
  const current=nutritionFlow(book,flow);
  if(book.revision!==revision||!current||current.builder!==source||current.freeform!==inputs||!sameNutritionRequest(source,working)||!syncEqual(inputs,capturedInputs)||
    hasText&&!syncEqual(targets,resolveNutritionRequestTargets(book,master,meals,flow)))throw Error('The nutrition request, freeform inputs or destination changed during preparation. Generate the current inputs again.');
  const previous=new Map(working.items.filter(isPendingNutritionItem).map(item=>[item.id,item]));
  const prepared=pending.map(item=>{
    const old=previous.get(item.id);
    if(!old)return item;
    if(old.fingerprint!==item.fingerprint)throw Error('A freeform creation identity was reused for different source context.');
    return{...item,name:old.name,restaurant:old.restaurant,includeNotes:old.includeNotes,...(old.nameLineIds?{nameLineIds:[...old.nameLineIds]}:{})};
  });
  validatePendingNutritionItems(prepared,flow);
  working.items=[...working.items.filter(item=>!isPendingNutritionItem(item)),...prepared];
  return generate();
}
export function generateMissingNutritionRequest(book:Workbook,review:ConverterState,flow:NutritionFlow='master'):NutritionBatch{
  validateConverterState(review);
  const original=nutritionResponseRequest(book,review.batch);
  if(!original?.generated||original.promptMode==='photo'&&!original.photoFreeform)throw Error('Open the original tracked request before generating missing items.');
  const origin=original.scope??'master';
  const items=missingNutritionItems(review,original).filter(item=>review.choices[item.id]?.followup?.selected).map(item=>{
    const name=review.choices[item.id].followup!.name.trim();
    if(!name)throw Error('Enter a dish name for every selected missing item.');
    const next={...clone(item),name,selected:true};
    if(next.nameLineIds){delete next.nameLineIds;ensureNameLineIds(next);}
    return next;
  });
  if(!items.length)throw Error('Select at least one missing item. The full batch will not be substituted.');
  const candidate:Workbook={...book,foodCapture:clone(book.foodCapture)},target=ensureNutritionFlow(candidate,origin);
  target.templateSelection={...(target.templateSelection??{kind:'builtin'}),followup:1};
  stageNutritionRequestReview(candidate,review,flow);
  const {items:originalItems,linkedIntents:originalLinked,prompt:originalPrompt,recovery:originalRecovery,...configuration}=original;
  const next:NutritionBatch={...clone(configuration),id:uid(),created:new Date().toISOString(),items,linkedIntents:[],followupOf:original.id,workflow:'builder',reviewNames:false,selectOpen:false,promptOpen:true,prompt:''};
  delete next.promptIssue;
  next.prompt=generateNutritionPrompt(next);
  if(JSON.stringify(next).length>2_000_000)throw Error('The missing-item request exceeds the 2 MB text limit.');
  replaceNutritionRequest(candidate,next,origin);
  const state=ensureNutritionFlow(candidate,origin);
  state.requestHistory=retain(state.requestHistory??[],next,state.converter);
  state.builderRequest=next.id;
  validateFoodCapture(candidate.foodCapture);
  book.foodCapture=candidate.foodCapture;
  return state.builder!;
}
export function nutritionRequestBatch(book:Workbook,id:string,flow:NutritionFlow='master'):NutritionBatch|undefined{
  const state=nutritionFlow(book,flow);
  return capturedNutritionRequest(state,id,flow,key=>state?.requestHistory?.find(entry=>entry.id===key)?.batch);
}
export function nutritionResponseRequest(book:Workbook,id:string):NutritionBatch|undefined{
  let found:NutritionBatch|undefined;
  for(const flow of nutritionFlows){
    const batch=nutritionRequestBatch(book,id,flow);
    if(batch){
      if(found)throw Error('This Batch ID belongs to more than one nutrition flow. Its request will not be guessed.');
      found=batch;
    }
  }
  return found;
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
  const request=nutritionResponseRequest(book,id),origin=request?nutritionFlow(book,request.scope??'master'):undefined;
  const reviews=[state?.converter,origin?.converter,origin?.requestHistory?.find(entry=>entry.id===id)?.converter].filter((review):review is ConverterState=>review?.batch===id);
  return reviews.find(review=>review.status==='applied')??reviews[0];
}
export class UncapturedNutritionResponseError extends Error{
  constructor(message:string,readonly missingRequest=false){super(message);}
}
export function resolveNutritionResponseBatch(book:Workbook,table:ParsedNutritionTable,flow:NutritionFlow='master'):NutritionBatch{
  if(table.batch){
    const batch=nutritionResponseRequest(book,table.batch);
    if(!batch){
      throw new UncapturedNutritionResponseError('The original request is missing. Process the returned nutrition as a new table.',true);
    }
    if(batch.promptMode==='photo'&&!batch.photoFreeform)throw Error('Photo prompts do not track Item IDs. Use a Text request or import the photo results without tracked IDs.');
    return batch;
  }
  const columns=table.mapping.flatMap((field,index)=>field==='id'?[index]:[]);
  if(columns.length!==1)throw Error('Tracked IDs requires one Item ID column. Include the original Batch ID when available.');
  const ids=table.rows.map(row=>row[columns[0]]?.trim()??'');
  if(!ids.length||ids.some(id=>!id))throw Error('Every tracked response row needs its original Item ID.');
  if(new Set(ids).size!==ids.length)throw Error('Duplicate Item IDs. Keep exactly one result per request.');
  const matches:NutritionBatch[]=[],returned=new Set<string>(),batches=new Set<string>();
  for(const scope of [flow,...nutritionFlows.filter(candidate=>candidate!==flow)]){
    const state=nutritionFlow(book,scope),history=new Map<string,NutritionBatch>();
    for(const entry of state?.requestHistory??[])if(!history.has(entry.id))history.set(entry.id,entry.batch);
    const known=new Set(history.keys());
    if(state?.builder)known.add(state.builder.id);
    for(const id of known){
      const batch=capturedNutritionRequest(state,id,scope,key=>history.get(key));
      if(!batch?.generated||batch.promptMode==='photo'&&!batch.photoFreeform)continue;
      if(batches.has(id))throw Error('This Batch ID belongs to more than one nutrition flow. Its request will not be guessed.');
      batches.add(id);
      const selected=new Set(batch.recovery?Object.keys(batch.recovery.itemIds):selectedNutritionItems(batch).map(item=>item.id));
      for(const id of selected)returned.add(id);
      if(ids.every(id=>selected.has(id)))matches.push(batch);
    }
  }
  if(matches.length>1){
    const identities=(batch:NutritionBatch)=>{
      const byId=new Map(batch.items.map(item=>[item.id,item]));
      return ids.map(id=>{
        const item=byId.get(id);
        return item?.kind==='logged'&&item.source.sheet&&item.source.table
          ?[item.source.sheet,item.source.table,item.source.row]:undefined;
      });
    };
    const first=identities(matches[0]);
    if(first.every(Boolean)&&matches.every(batch=>syncEqual(identities(batch),first)))return matches.at(-1)!;
  }
  if(matches.length>1)throw new UncapturedNutritionResponseError('These Item IDs belong to more than one captured request. Include the original Batch ID; the request will not be guessed.');
  if(!matches.length){
    if(ids.every(id=>returned.has(id)))throw new UncapturedNutritionResponseError('These Item IDs belong to different captured requests. Import each request separately; their rows will not be combined.');
    throw new UncapturedNutritionResponseError('The original request is missing. Process the returned nutrition as a new table.',true);
  }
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
  if(classified){delete classified.paste;delete classified.recoveryDraft;}
  const entry:NutritionRequestHistory={
    ...previous,id:batch.id,batch:previous?.batch??clone(batch),
    ...(classified?{converter:clone(classified)}:previous?.converter?{converter:previous.converter}:{})
  };
  const next=history.slice();
  if(index<0)next.push(entry);else next[index]=entry;
  return next;
}
export function isLoggedNutritionCorrection(batch:NutritionBatch,table:ParsedNutritionTable):boolean{
  if((batch.scope??'master')!=='master')return false;
  const items=new Map(selectedNutritionItems(batch).map(item=>[item.id,item]));
  return mapNutritionTable(table).every(row=>{
    const item=items.get(row.id);
    return !item||item.kind==='logged';
  });
}
export function beginLoggedNutritionCorrection(book:Workbook,table:ParsedNutritionTable,input:{raw:string;html:string},flow:NutritionFlow='master'):ConverterState{
  const original=resolveNutritionResponseBatch(book,table,flow),origin=original.scope??'master';
  if(origin!=='master')throw Error('Only existing logged rows can be corrected through this response.');
  const state=nutritionFlow(book,origin),entry=nutritionFlow(book,flow);
  const saved=nutritionRequestReview(book,original.id,flow);
  if(!state||!entry||saved?.status!=='applied')throw Error('Open the saved applied response before correcting its logged rows.');
  const rows=mapNutritionTable(table),byId=new Map(selectedNutritionItems(original).map(item=>[item.id,item])),seen=new Set<string>();
  const applied=new Set(book.foodCapture?.nutritionReceipts?.filter(receipt=>receipt.batch===original.id).flatMap(receipt=>
    receipt.entries.filter(entry=>entry.kind==='logged').map(entry=>JSON.stringify([entry.item,entry.key,entry.target.table,entry.target.row]))));
  const requested=rows.map(row=>{
    const item=byId.get(row.id);
    if(!item||item.kind!=='logged'||!item.source.sheet||!item.source.table)throw Error('A correction can only update known logged rows. Drafts and new Ingredients cannot be created again through an applied response.');
    if(seen.has(row.id))throw Error('Duplicate Item IDs. Keep exactly one result per logged row.');
    seen.add(row.id);
    if(!applied.has(JSON.stringify([item.id,item.key,item.source.table,item.source.row])))throw Error('This logged row has no matching applied receipt in the captured request.');
    return item;
  });
  if(!requested.length)throw Error('Paste at least one logged result row to correct.');
  const sameTargets=(batch:NutritionBatch)=>{
    if(batch.items.length!==requested.length)return false;
    const byId=new Map(batch.items.map(item=>[item.id,item]));
    return requested.every(item=>{
      const other=byId.get(item.id);
      return other?.kind==='logged'&&other.key===item.key&&syncEqual(other.source,item.source);
    });
  };
  const historyReviews=state.requestHistory??[];
  let previous:NutritionRequestHistory|undefined;
  for(let index=historyReviews.length-1;index>=0;index--){
    const entry=historyReviews[index],review=entry.converter;
    if(review?.raw===input.raw&&review.processedRaw===input.raw&&review.html===input.html&&review.parsed?.batch===entry.id&&sameTargets(entry.batch)){
      previous=entry;break;
    }
  }
  if(previous?.converter){
    const resumed={...clone(previous.converter),standalone:entry.converter?.standalone?clone(entry.converter.standalone):undefined};
    delete resumed.paste;stageNutritionRequestReview(book,resumed,flow);return resumed;
  }
  const current=new Map(nutritionCandidates(book,original.days,undefined,origin).map(item=>[item.key,item]));
  const items=requested.map(item=>{
    const source=current.get(item.key);
    if(!source||source.kind!=='logged'||!syncEqual(source.source,item.source))throw Error('The original logged row was removed, moved outside the captured days, linked to an Ingredient or is no longer available. Review its current source before importing.');
    return{...clone(source),id:item.id,selected:true};
  });
  const batch:NutritionBatch={...clone(original),id:uid(),created:new Date().toISOString(),items,linkedIntents:[],prompt:'',selectOpen:false,reviewNames:false,promptOpen:false};
  delete batch.recovery;
  const converter:ConverterState={...newConverterState(batch.id,state.converter?.standalone),raw:input.raw,html:input.html,
    processedRaw:input.raw,parsed:{...clone(table),batch:batch.id},rows};
  let history=state.requestHistory??[];
  if(state.converter?.batch){
    const outgoing=nutritionResponseRequest(book,state.converter.batch);
    if(!outgoing)throw Error('The current nutrition review has no known captured request.');
    if((outgoing.scope??'master')===origin)history=retain(history,outgoing,state.converter);
  }
  history=retain(history,batch,converter);
  const candidate:Workbook={...book,foodCapture:clone(book.foodCapture)},target=ensureNutritionFlow(candidate,origin);
  target.requestHistory=history;target.converter=converter;
  const next=flow===origin?converter:{...clone(converter),standalone:entry.converter?.standalone?clone(entry.converter.standalone):undefined};
  if(flow!==origin)stageNutritionRequestReview(candidate,next,flow);
  validateFoodCapture(candidate.foodCapture);
  book.foodCapture=candidate.foodCapture;
  return clone(next);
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
    const previous=nutritionResponseRequest(book,state.converter.batch);
    if(!previous)throw Error('The current nutrition review has no known captured request.');
    if((previous.scope??'master')===flow)history=retain(history,previous,state.converter);
  }
  const builder=clone(next),converter=newConverterState(builder.id,state?.converter?.standalone,state?.converter?.paste);
  const candidate:Workbook={...book,foodCapture:book.foodCapture?{...book.foodCapture,...(flow!=='master'?{[flow==='ingredients'?'ingredientNutrition':'mealNutrition']:{...state}}:{})}:undefined};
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
  if(next.promptMode==='photo')next.linkedIntents=[];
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
    const previous=nutritionResponseRequest(book,state.converter.batch);
    if(!previous)throw Error('The current nutrition review has no known captured request.');
    if(previous.id!==next.id&&(previous.scope??'master')===flow)history=retain(history,previous,state.converter);
  }
  const saved=state.converter?.batch===next.id?state.converter:history.find(entry=>entry.id===next.id)?.converter;
  const converter=saved?{...clone(saved),standalone:state.converter?.standalone?clone(state.converter.standalone):undefined,paste:state.converter?.paste?clone(state.converter.paste):undefined}:newConverterState(next.id,state.converter?.standalone,state.converter?.paste);
  validateConverterState(converter);
  history=retain(history,next,converter);
  const candidate:Workbook={...book,foodCapture:book.foodCapture?{...book.foodCapture,...(flow!=='master'?{[flow==='ingredients'?'ingredientNutrition':'mealNutrition']:{...state}}:{})}:undefined};
  const target=ensureNutritionFlow(candidate,flow);
  target.builder=next;target.builderRequest=next.id;target.converter=converter;target.requestHistory=history;
  validateFoodCapture(candidate.foodCapture);
  book.foodCapture=candidate.foodCapture;
  return next;
}
export function stageNutritionRequestReview(book:Workbook,next:ConverterState,flow:NutritionFlow='master'):void{
  validateConverterState(next);
  const state=nutritionFlow(book,flow),request=nutritionResponseRequest(book,next.batch);
  if(!state||!request)throw Error('This review has no known captured nutrition request.');
  if(hasConverterValues(next)){
    const keys=new Set(request.linkedIntents?.map(intent=>intent.key));
    for(const [key,choice]of Object.entries(next.linkedChoices))if(choice.values&&Object.keys(choice.values).length&&!keys.has(key))throw Error('Reviewed cell overrides have no authentic captured linked intent.');
  }
  if(request.promptMode==='photo'&&!request.photoFreeform&&next.mode==='tracked'&&(next.parsed||next.rows.length||Object.keys(next.linkedChoices).length))throw Error('Photo prompts do not track Item IDs. Import the photo results without tracked IDs.');
  const updates=new Map<NutritionFlow,{history:NutritionRequestHistory[];converter?:ConverterState}>();
  const remember=(review:ConverterState,outgoing=false)=>{
    const batch=nutritionResponseRequest(book,review.batch);
    if(!batch)throw Error('The current nutrition review has no known captured request.');
    const scope=batch.scope??'master',origin=nutritionFlow(book,scope)!;
    if(outgoing&&(request.scope??'master')!==flow&&!batch.generated&&scope===flow&&origin.builder?.id===batch.id&&origin.builderRequest===undefined&&!origin.requestHistory?.some(entry=>entry.id===batch.id))return;
    const previous=nutritionRequestReview(book,batch.id,flow);
    if(previous?.status==='applied'&&!syncEqual(appliedConverterPayload(previous),appliedConverterPayload(review)))throw Error('This review was already applied. Undo it or start a new batch before editing.');
    const update:{history:NutritionRequestHistory[];converter?:ConverterState}=updates.get(scope)??{history:origin.requestHistory??[]};
    const local=origin.converter?.batch===batch.id?origin.converter:origin.requestHistory?.find(entry=>entry.id===batch.id)?.converter;
    const captured:ConverterState=scope===flow?review:{...clone(review),mode:local?.mode??'tracked',standalone:local?.standalone?clone(local.standalone):undefined,paste:local?.paste?clone(local.paste):undefined,recoveryDraft:local?.recoveryDraft?clone(local.recoveryDraft):undefined};
    if(outgoing||scope!==flow||update.history.some(entry=>entry.id===batch.id))update.history=retain(update.history,batch,captured);
    if(origin.converter?.batch===batch.id)update.converter=clone(captured);
    updates.set(scope,update);
  };
  if(state.converter&&state.converter.batch!==next.batch&&(state.converter.batch!==''||state.builder))remember(state.converter,true);
  remember(next);
  for(const [scope,update]of updates){
    const origin=ensureNutritionFlow(book,scope);
    if(update.history.length)origin.requestHistory=update.history;
    if(update.converter)origin.converter=update.converter;
  }
  const target=ensureNutritionFlow(book,flow);
  if(next.recoveryDraft)target.templateSelection={...(target.templateSelection??{kind:'builtin'}),recovery:1};
  target.converter=clone(next);
  if(hasConverterValues(next))captureData(book).schema=6;
}
