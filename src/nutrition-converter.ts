import {nutrients,nutritionReference,numberValue,type FoodValues,type NutritionBatch,type NutritionItem,type NutritionRequestItem,type NutritionTarget,type PendingNutritionItem} from './food-capture';
import {isPendingNutritionItem,nutritionItemInDays} from './nutrition-request-items';
import {converterMappingFields,mapNutritionTable,separateDescription,strictNutritionNumber,validConverterRow,type ConverterField,type ConverterRow,type ParsedNutritionTable} from './nutrition-table';
import {validateStandaloneState,type StandaloneConverterState} from './nutrition-converter-import';
import type {DropdownChoice} from './references';
import {validateImportTableChoices,type ImportTableChoices} from './import-table-review';
import type {NutritionMealPosition} from './nutrition-meals';

export interface NutritionRecoveryDraft{raw:string;html:string;choices:Record<string,{destination:string;date:string}>}
export function validateNutritionRecoveryDraft(value:unknown):asserts value is NutritionRecoveryDraft{
  const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const text=(value:unknown):value is string=>typeof value==='string'&&value.length<=2_000_000;
  if(!record(value)||Object.keys(value).some(key=>!['raw','html','choices'].includes(key))||!text(value.raw)||!text(value.html)||value.raw.length+value.html.length>2_000_000||!record(value.choices)||Object.keys(value.choices).length>5000)throw Error('Invalid saved nutrition recovery review.');
  for(const [id,choice]of Object.entries(value.choices)){
    if(!/^[\w.:-]{1,512}$/.test(id)||!record(choice)||Object.keys(choice).some(key=>key!=='destination'&&key!=='date')||!text(choice.destination)||!text(choice.date))throw Error('Invalid saved nutrition recovery destination.');
  }
}

export interface ConverterChoice{
  values?:Partial<Pick<FoodValues,'food'|'weight'|'amount'|'unit'|typeof nutrients[number]>>;
  referenceAcknowledged?:boolean;
  overwrite?:boolean;
  quantityAcknowledged?:boolean;
  missingReason?:string;
  include?:boolean;
  manual?:'keep'|'reference';
  target?:NutritionTarget;
  followup?:{selected:boolean;name:string};
  meal?:NutritionMealPosition;
}
export function hasConverterValues(review:Pick<ConverterReview,'choices'|'linkedChoices'>):boolean{
  return[...Object.values(review.choices),...Object.values(review.linkedChoices??{})].some(choice=>choice.values!==undefined&&Object.keys(choice.values).length>0);
}
export interface ConverterReview{
  batch:string;rows:ConverterRow[];choices:Record<string,ConverterChoice>;linkedChoices?:Record<string,ConverterChoice>;removeDescription:boolean;
  source?:{raw:string;html:string;table?:ParsedNutritionTable};
  preview?:ImportTableChoices;
}
export interface ConverterState{
  schema:1;batch:string;mode:'tracked'|'untracked';raw:string;html:string;parsed?:ParsedNutritionTable;
  rows:ConverterRow[];choices:Record<string,ConverterChoice>;linkedChoices:Record<string,ConverterChoice>;removeDescription:boolean;
  processedRaw?:string;status:'editing'|'saving'|'applying'|'applied'|'failed';error?:string;
  standalone?:StandaloneConverterState;
  pendingMapping?:ParsedNutritionTable['mapping'];
  preview?:ImportTableChoices;
  paste?:{raw:string;html:string};
  recoveryDraft?:NutritionRecoveryDraft;
}
export interface ConverterIssue{item?:string;message:string}
export interface ReviewedNutrition{
  item:NutritionRequestItem;row:ConverterRow;values:FoodValues;description:string;
  type?:DropdownChoice;
}
export interface ConverterReviewResult{issues:ConverterIssue[];items:ReviewedNutrition[]}
export function converterWriteChoices(choices:ConverterReview['choices']){
  return Object.fromEntries(Object.entries(choices).flatMap(([id,choice])=>{
    const {followup,...writeChoice}=choice;
    return Object.keys(writeChoice).length?[[id,writeChoice]]:[];
  }));
}
export function appliedConverterPayload(state:ConverterState){
  return{...state,mode:undefined,standalone:undefined,paste:undefined,recoveryDraft:undefined,choices:converterWriteChoices(state.choices)};
}
export function newConverterState(batch='',standalone?:StandaloneConverterState,paste?:ConverterState['paste']):ConverterState{
  return{schema:1,batch,mode:'tracked',raw:'',html:'',rows:[],choices:{},linkedChoices:{},removeDescription:false,status:'editing',...(standalone?{standalone:structuredClone(standalone)}:{}),...(paste?{paste:structuredClone(paste)}:{})};
}
export function includeCapturedLinkedDrafts(state:ConverterState,batch:NutritionBatch):boolean{
  if(state.mode!=='tracked'||state.batch!==batch.id||state.status==='applied'||batch.promptMode==='photo')return false;
  const days=new Set(batch.days);let changed=false;
  for(const intent of batch.linkedIntents??[]){
    if(!days.has(intent.date)||state.linkedChoices[intent.key]?.include===true)continue;
    state.linkedChoices[intent.key]={...state.linkedChoices[intent.key],include:true};
    changed=true;
  }
  return changed;
}
export function selectedNutritionItems(batch:NutritionBatch):NutritionRequestItem[]{
  const days=new Set(batch.days);
  return batch.items.filter(item=>item.selected&&nutritionItemInDays(item,days)&&(batch.promptMode!=='photo'||batch.photoFreeform&&isPendingNutritionItem(item)));
}
export function converterReview(state:ConverterState):ConverterReview{
  if(state.mode!=='tracked')throw Error('Untracked tables cannot be matched or applied to this nutrition batch.');
  if(state.paste)throw Error('Process the current paste before applying.');
  if(state.pendingMapping)throw Error('Rebuild the pending column mapping before reviewing or applying.');
  if(!state.parsed){
    if(state.raw.trim()||!Object.values(state.linkedChoices).some(choice=>choice.include))throw Error('Process the current paste before applying.');
  }else if(state.processedRaw!==state.raw)throw Error('Process the current paste before applying.');
  if(state.parsed&&state.batch!==state.parsed.batch)throw Error('This review is bound to another Batch ID. Paste a response for the current batch.');
  return{batch:state.batch,rows:structuredClone(state.rows),choices:structuredClone(state.choices),linkedChoices:structuredClone(state.linkedChoices),removeDescription:state.removeDescription,...(state.preview?{preview:structuredClone(state.preview)}:{}),source:{raw:state.raw,html:state.html,...(state.parsed?{table:structuredClone(state.parsed)}:{})}};
}
export function importTableReview(state:ConverterState,batch:NutritionBatch):ConverterReview{
  if(!state.parsed)throw Error('Process the current paste before applying.');
  const eligible=new Set(batch.linkedIntents?.filter(intent=>batch.days.includes(intent.date)).map(intent=>intent.key));
  // Legacy include flags were not an Import table selection; an edited captured row opts in.
  const review=converterReview({...state,linkedChoices:Object.fromEntries(Object.entries(state.linkedChoices).filter(([key,choice])=>eligible.has(key)&&choice.include===true&&choice.values!==undefined&&Object.keys(choice.values).length>0))});
  if(review.batch!==batch.id)throw Error('This review is bound to another Batch ID. Paste a response for the current batch.');
  for(const item of missingNutritionItems(state,batch)){
    review.choices[item.id]={...review.choices[item.id],missingReason:review.choices[item.id]?.missingReason?.trim()||'Not returned in this table; excluded from this import and retained for follow-up.'};
  }
  if(review.preview){
    const linked=new Set(batch.linkedIntents?.map(intent=>intent.key)),selected=new Set(selectedNutritionItems(batch).map(item=>item.key));
    review.preview=Object.fromEntries(Object.entries(review.preview).filter(([key])=>!linked.has(key)||selected.has(key)));
  }
  return review;
}
export function missingNutritionItems(state:ConverterState,batch:NutritionBatch):NutritionRequestItem[]{
  if(state.mode!=='tracked'||state.batch!==batch.id||!state.parsed||state.paste||state.processedRaw!==state.raw)return[];
  const present=new Set(state.rows.map(row=>row.id.trim()));
  return selectedNutritionItems(batch).filter(item=>!present.has(item.id));
}
export function removeConverterRow(state:ConverterState,index:number,batch?:NutritionBatch):void{
  const owner=state.mode==='untracked'?state.standalone:state;
  if(!owner||owner.status==='applied'||state.paste||!owner.parsed||owner.processedRaw!==owner.raw||!Number.isInteger(index)||index<0||index>=owner.rows.length)throw Error('This import review row is no longer editable.');
  const [removed]=owner.rows.splice(index,1);
  if(state.mode==='untracked'){
    const standalone=state.standalone!;
    standalone.types.splice(index,1);standalone.typeSelections?.splice(index,1);
    if(standalone.preview){
      const prefix=standalone.operation+':';
      standalone.preview=Object.fromEntries(Object.entries(standalone.preview).flatMap(([key,value])=>{
        if(!key.startsWith(prefix))return[[key,value]];
        const row=Number(key.slice(prefix.length));
        return row===index?[]:[[prefix+(row>index?row-1:row),value]];
      }));
    }
  }else if(!state.rows.some(row=>row.id.trim()===removed.id.trim())){
    const id=removed.id.trim();
    if(batch?.items.some(item=>item.id===id))state.choices[id]={...state.choices[id],missingReason:'Removed from the import review; existing saved rows were not deleted.'};
    const key=batch?.items.find(item=>item.id===id)?.key;
    if(key&&state.preview)delete state.preview[key];
  }
  owner.status='editing';
}
const quantityFields=['weight','amount','unit'] as const;
export function pendingIngredientResponseValues(item:Extract<PendingNutritionItem,{kind:'pending-ingredient'|'pending-meal'}>,row:ConverterRow,referenceAcknowledged=false):FoodValues{
  if(row.id.trim()!==item.id)throw Error('The returned Item ID does not match the captured freeform Ingredient.');
  if(item.reference.mode!=='grams'&&item.reference.mode!=='quantity'&&(item.kind!=='pending-meal'||item.reference.mode!=='description'))throw Error('The captured freeform reference mode is invalid.');
  if(!row.name.trim())throw Error('Dish Name is required.');
  if(row.type?.trim())throw Error('This freeform request has no captured Ingredient Type selection.');
  const values:FoodValues={food:row.name};
  for(const field of nutrients)values[field]=String(strictNutritionNumber(row[field],field,true,item.kind==='pending-meal'));
  for(const field of ['weight','amount'] as const){
    const value=strictNutritionNumber(row[field],field,false,item.kind==='pending-meal');if(value!==undefined)values[field]=String(value);
  }
  values.unit=row.unit.trim();
  if(!!values.amount!==!!values.unit)throw Error('Amount and Unit must be supplied together.');
  if(item.reference.mode==='description'){
    if(!Number(values.weight))throw Error('Supply nonzero Grams for the described Meals ingredient quantity.');
    values.amount??='';
    return values;
  }
  const fields:readonly typeof quantityFields[number][]=item.reference.mode==='grams'?quantityFields:['amount','unit'];
  const matches=fields.every(field=>{
    const expected=item.values[field]?.trim()??'',actual=row[field].trim();
    return field==='unit'?expected.toLowerCase()===actual.toLowerCase():!expected?!actual:strictNutritionNumber(actual,field,false)===strictNutritionNumber(expected,field);
  });
  if(!matches&&!referenceAcknowledged)throw Error(`Returned quantities differ from the captured reference. Confirm that ALL nutrients${item.reference.mode==='quantity'?' and AI-computed Grams':''} describe the captured Ingredient reference.`);
  if(item.reference.mode==='grams'){
    const weight=strictNutritionNumber(item.values.weight??'','Captured reference Grams');
    if(weight===undefined||weight<=0)throw Error('The captured freeform weight reference must be positive.');
    values.weight=String(weight);values.amount='';values.unit='';
  }else{
    const amount=strictNutritionNumber(item.values.amount??'','Captured reference Amount'),weight=strictNutritionNumber(row.weight,'AI-computed reference Grams');
    if(amount===undefined||amount<=0||!item.values.unit?.trim())throw Error('The captured freeform quantity reference is incomplete.');
    if(weight===undefined||weight<=0)throw Error('Supply positive AI-computed Grams for the captured quantity reference.');
    values.weight=String(weight);values.amount=String(amount);values.unit=item.values.unit.trim();
  }
  return values;
}
function referenceMatches(item:NutritionItem,row:ConverterRow):boolean{
  const reference=nutritionReference(item);
  return quantityFields.every(field=>{
    const expected=reference[field],actual=row[field].trim();
    if(field==='unit')return String(expected??'').trim().toLowerCase()===actual.toLowerCase();
    return expected===undefined?!actual:strictNutritionNumber(actual,field,false)===expected;
  });
}
export function reviewNutritionTable(batch:NutritionBatch,review:ConverterReview):ConverterReviewResult{
  const issues:ConverterIssue[]=[],items:ReviewedNutrition[]=[];
  if(review.rows.length&&!batch.generated)issues.push({message:'Generate a tracked nutrition prompt before applying a response.'});
  if(review.batch!==batch.id)issues.push({message:'Batch ID does not match the open nutrition batch. Paste the complete response, including its original Batch ID.'});
  const selected=selectedNutritionItems(batch),byId=new Map(selected.map(item=>[item.id,item])),seen=new Set<string>();
  for(const [index,row]of review.rows.entries()){
    const id=row.id.trim(),item=byId.get(id);
    if(seen.has(id)){issues.push({item:id,message:`Duplicate Item ID ${id}. Keep exactly one result per request.`});continue;}
    seen.add(id);
    if(!item){issues.push({item:id,message:`Row ${index+1}: unknown or unselected Item ID "${id}". Names and row order are never used for matching.`});continue;}
    try{
      if(!row.name.trim())throw Error('Dish Name is required.');
      const typeSelection=isPendingNutritionItem(item)?undefined:item.typeSelection;
      if(item.kind==='ingredient'&&!typeSelection&&row.type?.trim()&&review.preview?.[item.key]?.typeSelection===undefined)throw Error('Returned Type has no captured selection. Choose an existing Type in the processed table or clear the returned Type.');
      if(typeSelection){
        if(item.kind!=='ingredient')throw Error('Only an Ingredient request can retain a Type selection.');
        if(row.type?.trim()&&row.type!==typeSelection.value)throw Error('Returned Type must match the selected Ingredient Type exactly. Restore the provided Type; AI changes are not accepted.');
      }
      const values:FoodValues=item.kind==='pending-ingredient'||item.kind==='pending-meal'
        ?pendingIngredientResponseValues(item,row,review.choices[id]?.referenceAcknowledged)
        :{food:row.name};
      if(item.kind!=='pending-ingredient'&&item.kind!=='pending-meal'){
        for(const field of nutrients)values[field]=String(strictNutritionNumber(row[field],field,true,item.kind==='meal'));
        if(item.kind==='logged')for(const field of quantityFields)values[field]=item.values[field]??'';
        for(const field of ['weight','amount'] as const){
          const value=strictNutritionNumber(row[field],field,false,item.kind==='meal');if(value!==undefined)values[field]=String(value);
        }
        if(item.kind!=='logged'||row.unit.trim())values.unit=row.unit.trim();
        if(!!values.amount!==!!values.unit)throw Error('Amount and Unit must be supplied together.');
        if(item.kind==='meal'){
          const reference=nutritionReference(item,true,true);
          const fields:readonly typeof quantityFields[number][]=reference.weight!==undefined?quantityFields:reference.amount!==undefined?['amount','unit']:[];
          const matches=fields.every(field=>{
            const expected=reference[field],actual=row[field].trim();
            return field==='unit'?String(expected??'').trim().toLowerCase()===actual.toLowerCase():expected===undefined?!actual:strictNutritionNumber(actual,field,false,true)===expected;
          });
          if(!matches&&!review.choices[id]?.referenceAcknowledged)throw Error('Returned quantities differ from the selected Meals ingredient. Confirm that ALL nutrients describe its captured quantity.');
          for(const field of fields)values[field]=reference[field]===undefined?'':String(reference[field]);
          if(!Number(values.weight))throw Error('Supply nonzero Grams for the selected Meals ingredient quantity.');
        }else if(item.kind==='ingredient'){
          const matches=referenceMatches(item,row);
          if(!matches&&!review.choices[id]?.referenceAcknowledged)throw Error('Returned quantities differ from the captured reference. Confirm that ALL nutrients describe the captured Ingredient reference, not the logging portion.');
          const reference=nutritionReference(item);
          for(const field of quantityFields)values[field]=reference[field]===undefined?'':String(reference[field]);
        }else if(item.kind==='draft'){
          if(!review.choices[id]?.quantityAcknowledged){
            if(quantityFields.some(field=>row[field].trim()))throw Error('Draft response Grams, Amount and Unit must be blank unless explicitly reviewed. Edit the consumed quantities in the review table or approve their replacement.');
            for(const field of quantityFields)values[field]=item.values[field]??'';
          }
        }else if(item.kind==='logged'){
          const changed=quantityFields.filter(field=>{
            const before=item.values[field]?.trim()??'',after=values[field]?.trim()??'';
            return field==='unit'?before.toLowerCase()!==after.toLowerCase():before!==after&&(!before||!after||numberValue(before)!==numberValue(after));
          });
          if(changed.length&&!review.choices[id]?.quantityAcknowledged)throw Error('Returned logging quantities differ from the captured consumed portion. Review the nutrition basis and explicitly approve the changed quantities, or leave these response cells blank to preserve captured quantities.');
        }else if(item.kind!=='pending-dish'){
          const unsupported:never=item.kind;
          throw Error(`Unsupported nutrition request: ${String(unsupported)}.`);
        }
      }
      const conflicts=nutrients.filter(field=>item.values[field]?.trim()&&Number(item.values[field])!==Number(values[field]));
      if(conflicts.length&&!review.choices[id]?.overwrite)throw Error(`Review replacement of existing ${conflicts.join(', ')} values, then explicitly allow these changes.`);
      const separated=review.removeDescription?separateDescription(row.name):{name:row.name,description:''};
      values.food=separated.name;
      items.push({item,row,values,description:separated.description});
    }catch(error){issues.push({item:id,message:error instanceof Error?error.message:String(error)});}
  }
  for(const item of selected)if(!seen.has(item.id)&&!review.choices[item.id]?.missingReason?.trim())issues.push({item:item.id,message:`Missing result for ${item.id}. Paste its row or record an explicit reason for not applying this request.`});
  if(!items.length&&!Object.values(review.linkedChoices??{}).some(choice=>choice.include))issues.push({message:'There are no valid result rows or explicitly selected captured linked Drafts to apply.'});
  return{issues,items};
}
export function remapConverterTable(state:ConverterState,mapping:ParsedNutritionTable['mapping']):ConverterState{
  if(!state.parsed)throw Error('Process a table before changing the mapping.');
  const parsed={...state.parsed,mapping};
  return{...state,parsed,rows:mapNutritionTable(parsed),choices:{},preview:undefined,pendingMapping:undefined,status:'editing',error:undefined};
}
export function validateConverterState(value:unknown):asserts value is ConverterState{
  const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const text=(value:unknown)=>typeof value==='string'&&value.length<=2_000_000;
  if(!record(value)||value.schema!==1||!text(value.batch)||!['tracked','untracked'].includes(String(value.mode))||!text(value.raw)||!text(value.html)||typeof value.removeDescription!=='boolean'||!['editing','saving','applying','applied','failed'].includes(String(value.status))||!Array.isArray(value.rows)||value.rows.length>5000||!value.rows.every(validConverterRow)||!record(value.choices)||!record(value.linkedChoices))throw Error('Invalid saved nutrition converter review.');
  for(const [id,choice]of [...Object.entries(value.choices),...Object.entries(value.linkedChoices)])if(!/^[a-zA-Z0-9_.:-]{1,512}$/.test(id)||!record(choice)||choice.overwrite!==undefined&&typeof choice.overwrite!=='boolean'||choice.quantityAcknowledged!==undefined&&typeof choice.quantityAcknowledged!=='boolean'||choice.referenceAcknowledged!==undefined&&typeof choice.referenceAcknowledged!=='boolean'||choice.include!==undefined&&typeof choice.include!=='boolean'||choice.manual!==undefined&&!['keep','reference'].includes(String(choice.manual))||choice.target!==undefined&&(!record(choice.target)||!text(choice.target.sheet)||!text(choice.target.table))||choice.missingReason!==undefined&&!text(choice.missingReason))throw Error('Invalid saved nutrition converter choices.');
  if(Object.keys(value.choices).length>10000||Object.keys(value.linkedChoices).length>10000)throw Error('Too many saved nutrition converter choices.');
  for(const choice of [...Object.values(value.choices),...Object.values(value.linkedChoices)])if(record(choice)&&choice.values!==undefined){
    if(!record(choice.values)||Object.entries(choice.values).some(([field,value])=>!['food','weight','amount','unit',...nutrients].includes(field)||typeof value!=='string'||value.length>(field==='food'?1000000:1024)))throw Error('Invalid reviewed nutrition cell values.');
  }
  if(Object.values(value.choices).some(choice=>record(choice)&&choice.values!==undefined))throw Error('Reviewed literals must use the captured linked intent key; ordinary response cells use their result row.');
  for(const choice of Object.values(value.choices))if(record(choice)&&choice.followup!==undefined&&(!record(choice.followup)||Object.keys(choice.followup).some(key=>key!=='selected'&&key!=='name')||typeof choice.followup.selected!=='boolean'||!text(choice.followup.name)))throw Error('Invalid missing nutrition item selection.');
  for(const choice of [...Object.values(value.choices),...Object.values(value.linkedChoices)])if(record(choice)&&choice.meal!==undefined&&(!record(choice.meal)||Object.keys(choice.meal).some(key=>key!=='recipe'&&key!=='after')||typeof choice.meal.recipe!=='string'||!/^[\w.-]{1,128}$/.test(choice.meal.recipe)||choice.meal.after!==undefined&&(typeof choice.meal.after!=='string'||!/^[\w.-]{1,128}$/.test(choice.meal.after))))throw Error('Invalid saved meal insertion position.');
  if(value.processedRaw!==undefined&&!text(value.processedRaw)||value.error!==undefined&&!text(value.error))throw Error('Invalid saved converter status.');
  if(value.paste!==undefined&&(!record(value.paste)||Object.keys(value.paste).some(key=>key!=='raw'&&key!=='html')||!text(value.paste.raw)||!text(value.paste.html)||String(value.paste.raw).length+String(value.paste.html).length>2_000_000))throw Error('Invalid saved unclassified converter paste.');
  if(value.standalone!==undefined)validateStandaloneState(value.standalone);
  if(value.recoveryDraft!==undefined){
    validateNutritionRecoveryDraft(value.recoveryDraft);
    if(!record(value.paste)||value.paste.raw!==value.recoveryDraft.raw||value.paste.html!==value.recoveryDraft.html)throw Error('The saved recovery mapping belongs to a different pasted response.');
  }
  validateImportTableChoices(value.preview);
  if(value.parsed!==undefined){
    const parsed=value.parsed;
    if(!record(parsed)||!text(parsed.batch)||!Array.isArray(parsed.headers)||parsed.headers.length>128||!parsed.headers.every(text))throw Error('Invalid saved converter source table.');
    const width=parsed.headers.length;
    if(!Array.isArray(parsed.mapping)||parsed.mapping.length!==width||!parsed.mapping.every(field=>field==='extra'||converterMappingFields.includes(field as ConverterField))||!Array.isArray(parsed.rows)||parsed.rows.length>5000||!parsed.rows.every(row=>Array.isArray(row)&&row.length===width&&row.every(text)))throw Error('Invalid saved converter source table.');
  }
  if(value.pendingMapping!==undefined&&(!record(value.parsed)||!Array.isArray(value.parsed.headers)||!Array.isArray(value.pendingMapping)||value.pendingMapping.length!==value.parsed.headers.length||!value.pendingMapping.every(field=>field==='extra'||converterMappingFields.includes(field as ConverterField))))throw Error('Invalid saved pending converter mapping.');
}
