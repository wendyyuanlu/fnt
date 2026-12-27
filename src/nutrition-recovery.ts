import {clone,uid,type Workbook} from './model';
import {nutritionCandidates,nutritionFlow,nutritionFlows,validateFoodCapture,type NutritionBatch,type NutritionFlow,type NutritionRequestItem} from './food-capture';
import {mapNutritionTable,type ParsedNutritionTable} from './nutrition-table';
import {certifyPendingNutritionItems,prepareFreeformNutritionItems,prepareRecoveredNutritionItem} from './nutrition-freeform-request';
import {resolveNutritionRequestTargets,nutritionRequestBatch,nutritionResponseRequest,stageNutritionRequestReview} from './nutrition-requests';
import {newConverterState,validateNutritionRecoveryDraft,type ConverterState,type NutritionRecoveryDraft} from './nutrition-converter';
import {standaloneDestinations} from './nutrition-converter-import';
import {parseDateInput} from './dates';
import {mealLogContext} from './meal-log';
import {isPendingNutritionItem} from './nutrition-request-items';
export function nutritionRecoveryIds(table:ParsedNutritionTable):string[]{
  const columns=table.mapping.flatMap((field,index)=>field==='id'?[index]:[]);
  if(columns.length!==1)throw Error('Choose exactly one Item ID column before recovering the response.');
  const ids=table.rows.map(row=>row[columns[0]].trim());
  if(!ids.length||ids.some(id=>!/^[\w.:-]{1,512}$/.test(id)))throw Error('Every recovered row needs a complete Item ID.');
  if(new Set(ids).size!==ids.length)throw Error('Keep exactly one returned row per Item ID before recovering.');
  return ids;
}
export function nutritionRecoveryCandidates(book:Workbook,flow:NutritionFlow){
  if(flow==='meals')return[];
  if(flow!=='master')return nutritionCandidates(book,[],undefined,flow);
  const days=new Set<number>();
  for(const food of book.foodCapture?.foods??[])days.add(food.date);
  // Collect dated rows through the same candidate reader; this does not use names as identities.
  for(const sheet of book.sheets){
    if(!sheet.mealLog&&!book.tables.some(table=>table.sheet===sheet.id&&table.name.toLowerCase()==='master'))continue;
    for(const block of mealLogContext(book,sheet).blocks)if(block.date!==undefined)days.add(block.date);
  }
  return nutritionCandidates(book,[...days],undefined,flow);
}
export function nutritionRecoveryDestinations(book:Workbook,flow:NutritionFlow){
  return standaloneDestinations(book,flow==='meals').filter(target=>flow==='master'||target.kind===flow);
}
export async function prepareNutritionRecovery(book:Workbook,table:ParsedNutritionTable,draft:NutritionRecoveryDraft,flow:NutritionFlow='master'):Promise<{batch:NutritionBatch;review:ConverterState}>{
  validateNutritionRecoveryDraft(draft);
  const returned=nutritionRecoveryIds(table),rows=mapNutritionTable(table);
  if(table.batch&&nutritionRequestBatch(book,table.batch,flow))throw Error('This Batch ID already has a captured request. Use its saved review.');
  for(const scope of nutritionFlows){
    const state=nutritionFlow(book,scope);
    if(table.batch&&(state?.builder?.id===table.batch||state?.requestHistory?.some(entry=>entry.id===table.batch)))throw Error('This Batch ID belongs to an existing request; its flow cannot be reassigned.');
  }
  if(table.batch&&book.foodCapture?.nutritionReceipts?.some(receipt=>receipt.batch===table.batch))throw Error('This Batch ID has already been applied. Restore its saved review or Undo it; recovery will not add it again.');
  const destinations=returned.map(id=>Object.hasOwn(draft.choices,id)?draft.choices[id].destination:'');
  const candidates=new Map((destinations.some(value=>value.startsWith('source:'))?nutritionRecoveryCandidates(book,flow):[]).map(item=>[item.key,item]));
  const targets=destinations.some(value=>value.startsWith('new:'))?nutritionRecoveryDestinations(book,flow):[];
  const state=nutritionFlow(book,flow),exact=new Map<string,NutritionRequestItem>();
  for(const item of state?.builder?.items??[])exact.set(item.id,item);
  const inputs=state?.freeform;
  if(inputs&&returned.some(id=>draft.choices[id]?.destination==='verified'&&!exact.has(id))){
    const targets=resolveNutritionRequestTargets(book,inputs.master,undefined,flow),generated=await prepareFreeformNutritionItems(inputs,flow,targets,new Date().getFullYear());
    for(const item of generated)exact.set(item.id,item);
  }
  const items:NutritionRequestItem[]=[],aliases:Record<string,string>=Object.create(null),keys=new Set<string>(),days=new Set<number>();
  for(const [index,id]of returned.entries()){
    const choice=Object.hasOwn(draft.choices,id)?draft.choices[id]:undefined;
    if(!choice?.destination)throw Error(`Choose a destination for ${id}; no name or row-order match is assumed.`);
    let item:NutritionRequestItem;
    if(choice.destination==='verified'){
      const captured=exact.get(id);
      if(!captured||!/^F[a-f0-9]{64}$/.test(id)||!isPendingNutritionItem(captured))throw Error(`The original stable source for ${id} is no longer available. Choose its destination explicitly.`);
      await certifyPendingNutritionItems([captured],flow);
      item=clone(captured);
    }else if(choice.destination.startsWith('source:')){
      const source=candidates.get(choice.destination.slice(7));
      if(!source)throw Error(`The selected source for ${id} changed or was removed. Choose it again.`);
      item={...clone(source),id:id.length<=128&&/^(?:I\d{5,}|F[a-f0-9]{64})$/.test(id)?id:uid()};
    }else{
      const target=targets.find(target=>'new:'+target.table===choice.destination);
      if(!target)throw Error(`Choose a current ${flow==='meals'?'Meals':'Master or Ingredients'} recovery destination for ${id}.`);
      const row=rows[index],date=target.kind==='master'?parseDateInput(choice.date):undefined;
      if(target.kind==='master'&&date===undefined)throw Error(`Choose the date for ${id}; a date will not be inferred from its name or position.`);
      const reference=target.kind!=='master'
        ?row.amount.trim()&&row.unit.trim()?{mode:'quantity' as const,text:row.amount.trim()+' '+row.unit.trim()}:{mode:'grams' as const,text:row.weight.trim()+'g'}
        :undefined;
      item=await prepareRecoveredNutritionItem({name:row.name,target:{kind:target.kind,sheet:target.sheet,table:target.table,fields:{...target.fields}},date,reference},flow);
    }
    if(keys.has(item.key))throw Error('Two returned rows cannot write to the same recovered source.');
    keys.add(item.key);item.selected=true;items.push(item);aliases[id]=item.id;
    if('date'in item&&item.date!==undefined)days.add(item.date);
  }
  const batch:NutritionBatch={id:table.batch||uid(),created:new Date().toISOString(),items,days:flow==='master'?[...days]:[],multiDay:flow==='master'&&days.size>1,generated:true,selectOpen:false,reviewNames:false,promptOpen:false,template:'',prompt:'',workflow:'converter',recovery:{responseBatch:table.batch,itemIds:aliases},...(flow!=='master'?{scope:flow}:{})};
  const parsed=recoveredNutritionTable(batch,table),review=newConverterState(batch.id);
  Object.assign(review,{raw:draft.raw,html:draft.html,parsed,rows:mapNutritionTable(parsed),processedRaw:draft.raw});
  return{batch,review};
}
export function recoveredNutritionTable(batch:NutritionBatch,table:ParsedNutritionTable):ParsedNutritionTable{
  if(!batch.recovery)return table;
  const ids=nutritionRecoveryIds(table),column=table.mapping.indexOf('id'),copy=clone(table);
  if(table.batch&&table.batch!==batch.recovery.responseBatch&&table.batch!==batch.id)throw Error('This response belongs to a different recovered Batch ID.');
  copy.batch=batch.id;
  copy.rows.forEach((row,index)=>{
    const captured=Object.hasOwn(batch.recovery!.itemIds,ids[index])?batch.recovery!.itemIds[ids[index]]:undefined;
    if(!captured)throw Error('This Item ID was not included in the confirmed recovery mapping.');
    row[column]=captured;
  });
  return copy;
}
export function stageNutritionRecovery(book:Workbook,batch:NutritionBatch,review:ConverterState,flow:NutritionFlow='master'):void{
  if(!batch.recovery||(batch.scope??'master')!==flow||review.batch!==batch.id)throw Error('The recovered request belongs to a different flow or review.');
  for(const scope of nutritionFlows)if(nutritionRequestBatch(book,batch.id,scope))throw Error('This response was already recovered. Reopen its saved review.');
  if(book.foodCapture?.nutritionReceipts?.some(receipt=>receipt.batch===batch.id))throw Error('This response was already applied; recovery cannot add it twice.');
  const candidate:Workbook={...book,foodCapture:clone(book.foodCapture)};
  const state=nutritionFlow(candidate,flow);
  if(!state)throw Error('Open Import table before recovering a response.');
  if(candidate.foodCapture!.schema<5&&batch.items.some(item=>item.kind==='meal'||item.kind==='pending-meal'&&item.reference.mode==='description'))candidate.foodCapture!.schema=5;
  state.templateSelection={...(state.templateSelection??{kind:'builtin'}),recovery:1};
  state.requestHistory=[...(state.requestHistory??[]),{id:batch.id,batch:clone(batch)}];
  const next=clone(review);
  if(state.converter?.standalone)next.standalone=clone(state.converter.standalone);
  if(state.converter&&!nutritionResponseRequest(candidate,state.converter.batch))delete state.converter;
  stageNutritionRequestReview(candidate,next,flow);
  validateFoodCapture(candidate.foodCapture);
  book.foodCapture=candidate.foodCapture;
}
