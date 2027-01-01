import {captureData,changedLinkedNutritionIntents,createFoodCaptureContext,draftLogReceipt,ingredientKey,ingredientRecord,ingredientSource,linkedNutritionIntents,nutrients,nutritionBatchCandidates,nutritionIngredientTypeTarget,nutritionSourceFingerprint,nutritionSourceNamePayload,numberValue,rememberNutritionConversions,restaurantName,scaledDraft,setRestaurant,validateFoodCapture,type DraftFood,type FoodCaptureContext,type FoodValues,type LinkedNutritionIntent,type NutritionBatch,type NutritionItem,type NutritionRequestItem,type NutritionTarget,type PendingNutritionItem,type RestaurantLink} from './food-capture';
import {captureNutritionReview,queueNutritionReview,writeIngredientValues} from './ingredient-edit';
import {addMasterFood,createMasterDay,masterDayBlocks,masterLogging} from './day-logging';
import {mealFields,mealLogConfig,mealLogContext,markMealNeedsNutrition,type MealField} from './meal-log';
import {Engine,scalar} from './formula';
import {allSheets,allTables,assertNewRowIdentities,clone,getCell,isFault,key,linkedCellInput,setInput,uid,validateTableRowTemplates,type Cell,type Sheet,type Workbook} from './model';
import {converterWriteChoices,hasConverterValues,newConverterState,reviewNutritionTable,validateConverterState,type ConverterChoice,type ConverterIssue,type ConverterReview,type ReviewedNutrition} from './nutrition-converter';
import {nutritionRequestBatch,nutritionRequestSources,sameNutritionRequest} from './nutrition-requests';
import {strictNutritionNumber,type ConverterRow} from './nutrition-table';
import {ingredientConsumptionCalculations} from './ingredient-calculation';
import {resolveIngredientTypeSelection,validateIngredientTypeSelection} from './ingredient-type';
import {applyImportTableChoices,importTableServingFields,reviewedImportTableReference,validateImportTableChoices,validateImportTableFoodValues,validateImportTableReceiptValues,validateImportedIngredients,type ImportTableEntry,type ImportedIngredient,type ImportTableChoices} from './import-table-review';
import type {IngredientTypeSelection} from './ingredient-type';
import {isPendingNutritionItem} from './nutrition-request-items';
import {validatePendingNutritionItems} from './nutrition-pending-validation';
import {certifyPendingNutritionItems} from './nutrition-freeform-request';
import {nutritionTableDestination} from './nutrition-converter-import';
import {addIngredientTableRows} from './ingredient-table';
import {hypotheticalProjection} from './grouping';
import {mapMealFields} from './meal-fields';
import {addNutritionMealRows,reviewNutritionMealInsertion,type NutritionMealPosition} from './nutrition-meals';

export interface ConverterReceiptEntry{
  key:string;item?:string;kind:NutritionRequestItem['kind']|'linked';
  target:{table:string;row:string};source:NutritionRequestItem|LinkedNutritionIntent;
  originalDraft?:DraftFood;values:FoodValues;removedDescription?:string;
  type?:string;typeBinding?:Cell['binding'];
  reviewedTypeSelection?:IngredientTypeSelection|null;
  sourceValues?:FoodValues;
  meal?:NutritionMealPosition;
}
export interface ConverterReceipt{
  schema:1|2;id:string;batch:string;signature:string;created:string;
  scope?:NutritionBatch['scope'];
  entries:ConverterReceiptEntry[];
  response?:ConverterReview['source'];
  ingredientAdditions?:ImportedIngredient[];
  preview?:ImportTableChoices;
}
export interface ConverterPlan{
  batch:string;revision:number;signature:string;items:ReviewedNutrition[];
  linked:{intent:LinkedNutritionIntent;choice:ConverterChoice}[];
}
export interface PreparedNutritionApply{
  book:Workbook;receipt:ConverterReceipt;plan:ConverterPlan;alreadyApplied:boolean;
}
export function nutritionReceiptTargetSnapshot(book:Workbook,receipt:Pick<ConverterReceipt,'entries'|'ingredientAdditions'>|{entries:readonly {target:{table:string;row:string}}[];ingredientAdditions?:readonly ImportedIngredient[]},reader?:Engine):string{
  if(reader&&reader.book!==book)throw Error('The staged Add reader belongs to a different workbook.');
  const tables=new Map(allTables(book).map(table=>[table.id,table])),sheets=new Map(allSheets(book).map(sheet=>[sheet.id,sheet]));
  const rows=new Map<string,Set<string>>(),sheetRows=new Map<string,Set<string>>(),writable=new Set(book.sheets.map(sheet=>sheet.id)),engine=reader??new Engine(book);
  const entries=[...receipt.entries,...(receipt.ingredientAdditions??[])];
  if(!entries.length)throw Error('The staged Add has no receipt targets.');
  return JSON.stringify(entries.map(({target})=>{
    const table=tables.get(target.table),sheet=table?sheets.get(table.sheet):undefined;
    if(!table||!sheet||!writable.has(sheet.id))throw Error('A staged Add destination was removed. Nothing will be reapplied.');
    let membership=rows.get(table.id);if(!membership){membership=new Set(table.rows);rows.set(table.id,membership);}
    let physical=sheetRows.get(sheet.id);if(!physical){physical=new Set(sheet.rows.map(row=>row.id));sheetRows.set(sheet.id,physical);}
    if(!membership.has(target.row)||!physical.has(target.row))throw Error('A staged Add row was removed. Nothing will be recreated.');
    const ingredient=book.foodCapture?.ingredientMappings.find(mapping=>mapping.table===table.id);
    const mapping=ingredient?.fields??(sheet.mealLog?.table===table.id?sheet.mealLog.fields:mapMealFields(table));
    const resolvedFields=new Set([...Object.values(mapping),...(sheet.dayLogging?.table===table.id?[sheet.dayLogging.date]:[]),...table.columns.filter(column=>column.name.toLowerCase()==='type').map(column=>column.id)]);
    return{table:table.id,sheet:sheet.id,row:target.row,fields:[...resolvedFields].sort(),cells:[...table.columns].sort((a,b)=>a.id.localeCompare(b.id)).map(column=>{
      const cell=getCell(sheet,target.row,column.column);
      return{id:column.id,column:column.column,value:cell.value,original:cell.original,formula:cell.formula,calculation:cell.calculation,binding:cell.binding,dateLiteral:cell.dateLiteral,
        resolved:resolvedFields.has(column.id)?scalar(engine.cell(sheet.id,target.row,column.column)):undefined};
    }),details:book.foodCapture?.loggedDetails?.[`${table.id}:${target.row}`]};
  }));
}
const describe=(error:unknown)=>error instanceof Error?error.message:String(error);
const normalized=(value:unknown):unknown=>{
  if(Array.isArray(value))return value.map(normalized);
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>[key,normalized(value)]));
  return value;
};
export const converterSignature=(review:ConverterReview)=>{
  const {source,...request}=review;
  const linkedChoices=review.linkedChoices&&Object.fromEntries(Object.entries(review.linkedChoices).map(([key,choice])=>{
    if(choice.include||choice.values===undefined)return[key,choice];
    const {values,...inactive}=choice;return[key,inactive];
  }));
  return JSON.stringify(normalized({...request,...(linkedChoices?{linkedChoices}:{}),choices:converterWriteChoices(review.choices),rows:[...review.rows].sort((a,b)=>a.id.localeCompare(b.id))}));
};
function savedConverterSignature(signature:string):string{
  const signed:unknown=JSON.parse(signature);
  if(!signed||typeof signed!=='object'||Array.isArray(signed)||!('choices'in signed))throw Error('The saved nutrition receipt has an invalid review signature.');
  const state={...newConverterState(),choices:signed.choices,...('linkedChoices'in signed?{linkedChoices:signed.linkedChoices}:{})};
  validateConverterState(state);
  return JSON.stringify(normalized({...signed,choices:converterWriteChoices(state.choices)}));
}
export function nutritionLogDestination(book:Workbook,target:NutritionTarget|undefined,engine?:Engine){
  if(engine&&engine.book!==book)throw Error('The logging Engine belongs to a different workbook.');
  if(!target)throw Error('Choose and review an explicit destination for this legacy Draft. No default table is assumed.');
  const table=allTables(book).find(table=>table.id===target.table),sheet=table?allSheets(book).find(sheet=>sheet.id===table.sheet):undefined;
  if(!table||!sheet||!book.sheets.some(item=>item.id===sheet.id))throw Error('The captured destination table was removed or is not a writable logging table.');
  const context=mealLogContext(book,sheet,engine),day=masterLogging(book,sheet);
  if(context.table.id!==table.id||day.table.id!==table.id)throw Error('The captured destination is no longer the configured dated logging table.');
  return{table,sheet,context};
}
function targetFor(item:NutritionItem,choice:ConverterChoice|undefined):NutritionTarget|undefined{
  if(item.loggingTarget&&choice?.target&&choice.target.table!==item.loggingTarget.table)throw Error('A captured Draft destination cannot be diverted to another table.');
  return item.loggingTarget??choice?.target;
}
function mappedFields(book:Workbook,sheet:Sheet,tableId:string){
  const config=mealLogConfig(book,sheet),table=allTables(book).find(table=>table.id===tableId&&table.sheet===sheet.id);
  if(!table||config.table!==table.id)throw Error('The source logging table or configured mapping changed.');
  const fields=new Map<MealField,string>();
  for(const field of mealFields){const column=table.columns.find(column=>column.id===config.fields[field]);if(column)fields.set(field,column.column);}
  return{table,fields};
}
export function assertNutritionLogFields(fields:Map<MealField,string>,values:FoodValues):void{
  for(const [field,text]of Object.entries(values))if(text!==undefined&&text!==''&&!fields.has(field as MealField))throw Error(`Restore the configured ${field} destination column before applying; no values will be dropped.`);
}
function literalWrite(book:Workbook,sheet:Sheet,row:string,field:MealField,column:string,value:string){
  setInput(book,sheet,row,column,['food','unit','notes'].includes(field)?"'"+value:value);
}
function draftValues(item:ReviewedNutrition):FoodValues{
  return{...item.values,...(item.item.values.notes!==undefined?{notes:item.item.values.notes}:{})};
}
export function nutritionLogConsumedValues(values:FoodValues,captured?:FoodValues):FoodValues{
  const result={...values};
  delete result.raw;
  // A reference Unit displayed for a grams-only Draft is not a captured quantity pair.
  if(captured&&!captured.amount?.trim()&&!captured.unit?.trim())delete result.unit;
  for(const field of ['weight','amount'] as const)if(values[field]?.trim()){
    const number=numberValue(values[field]);
    if(number===undefined||number<0)throw Error(`Captured ${field} must be finite and nonnegative. Correct the source before applying.`);
    result[field]=String(number);
  }
  return result;
}
function sameRequestPayload(current:NutritionItem,captured:NutritionItem):boolean{
  const payload=(item:NutritionItem)=>({key:item.key,kind:item.kind,...nutritionSourceNamePayload(item),date:item.date,reference:item.reference,source:item.source,photos:item.photos,loggingTarget:item.loggingTarget,...(item.ingredientOrigin?{ingredientOrigin:item.ingredientOrigin}:{}),...(item.mealTarget?{mealTarget:item.mealTarget}:{})});
  return JSON.stringify(normalized(payload(current)))===JSON.stringify(normalized(payload(captured)));
}
function reviewedCurrentLoggingQuantity(current:NutritionItem,captured:NutritionItem,row:ConverterRow):boolean{
  if(!['logged','draft'].includes(current.kind)||current.kind!==captured.kind||nutritionSourceFingerprint(captured)!==captured.fingerprint)return false;
  const fields=['weight','amount','unit'] as const;
  if(!fields.some(field=>row[field].trim()))return false;
  for(const field of fields){
    const returned=row[field].trim(),existing=current.values[field]?.trim()??'';
    if(field==='unit'){
      if(returned.toLowerCase()!==existing.toLowerCase())return false;
    }else if(!returned||!existing){
      if(returned!==existing)return false;
    }else if(numberValue(returned)===undefined||numberValue(returned)!==numberValue(existing))return false;
  }
  const original={...current,values:{...current.values}};
  for(const field of fields){
    if(Object.hasOwn(captured.values,field))original.values[field]=captured.values[field];
    else delete original.values[field];
  }
  return sameRequestPayload(original,captured)&&JSON.stringify(normalized(JSON.parse(nutritionSourceFingerprint(original))))===JSON.stringify(normalized(JSON.parse(captured.fingerprint)));
}
function linkedFood(intent:LinkedNutritionIntent,manual:'keep'|'reference'):DraftFood{
  const values={...intent.values};
  if(manual==='reference')for(const nutrient of nutrients)delete values[nutrient];
  return{id:intent.source.row,date:intent.date,mode:intent.mode,values,parts:[],photos:[...intent.photos],ingredient:{...intent.ingredient}};
}
function scaledIntent(book:Workbook,intent:LinkedNutritionIntent,choice:ConverterChoice):FoodValues{
  const edits=choice.values??{},serving=Object.fromEntries(importTableServingFields.filter(field=>Object.hasOwn(edits,field)).map(field=>[field,edits[field]]));
  if(Object.hasOwn(edits,'food')&&!edits.food?.trim())throw Error('Enter a name for the reviewed linked food.');
  for(const field of nutrients)if(Object.hasOwn(edits,field))strictNutritionNumber(edits[field]??'',`Reviewed linked ${field}`);
  for(const field of ['weight','amount'] as const)if(Object.hasOwn(edits,field)&&edits[field]?.trim())strictNutritionNumber(edits[field]!,`Reviewed linked ${field}`,false);
  if(choice.manual==='reference'&&nutrients.some(field=>Object.hasOwn(edits,field)))throw Error('Reviewed nutrient literals conflict with Use reference. Choose Keep manual or remove those edits.');
  const referenceFood=linkedFood(intent,'reference');referenceFood.values={...referenceFood.values,...serving};
  const calculated=scaledDraft(book,referenceFood);
  if(calculated.issue)throw Error(calculated.issue);
  for(const nutrient of nutrients)strictNutritionNumber(calculated.values[nutrient]??'',`${intent.key} ${nutrient}`);
  const conflicts=nutrients.filter(field=>!Object.hasOwn(edits,field)&&intent.overrides[field]?.trim()&&Number(intent.overrides[field])!==Number(calculated.values[field]));
  if(conflicts.length&&!choice.manual)throw Error(`Review linked Draft manual ${conflicts.join(', ')} overrides and choose Keep manual or Use reference.`);
  const food=linkedFood(intent,choice.manual??'keep');food.values={...food.values,...edits};
  const result=scaledDraft(book,food);
  if(result.issue)throw Error(result.issue);
  for(const nutrient of nutrients)strictNutritionNumber(result.values[nutrient]??'',`${intent.key} ${nutrient}`);
  if(result.missing.length)throw Error('The linked Ingredient still has missing nutrition.');
  return{...result.values,...edits};
}
function linkedTarget(intent:LinkedNutritionIntent,choice:ConverterChoice){
  if(intent.target&&choice.target&&choice.target.table!==intent.target.table)throw Error('A captured linked Draft destination cannot be diverted to another table.');
  return intent.target??choice.target;
}
export function preflightNutritionApply(book:Workbook,batch:NutritionBatch,review:ConverterReview):{plan:ConverterPlan;issues:ConverterIssue[]}{
  const checked=reviewNutritionTable(batch,review),issues=[...checked.issues];
  const plan:ConverterPlan={batch:batch.id,revision:book.revision,signature:converterSignature(review),items:checked.items,linked:[]};
  const request=nutritionRequestBatch(book,batch.id,batch.scope??'master');
  if(!request||!sameNutritionRequest(request,batch))issues.push({message:'The captured nutrition request changed or is unknown. Reopen its matching review before applying.'});
  const candidates=new Map(nutritionBatchCandidates(book,batch).map(item=>[item.key,item]));
  const sources=nutritionRequestSources(book,batch);
  const context=createFoodCaptureContext(book);
  const pending=batch.items.filter(isPendingNutritionItem),pendingRows=checked.items.flatMap(({item})=>isPendingNutritionItem(item)?[item.row]:[]);
  try{
    validatePendingNutritionItems(pending,batch.scope??'master');
  }catch(error){issues.push({message:describe(error)});}
  const destinations=new Map<string,ReturnType<typeof nutritionTableDestination>>();
  const mealPlacements=new Map<string,{count:number;checked?:boolean;issue?:string}>(),mealRowCounts=new Map<string,number>();
  const mealKey=(item:PendingNutritionItem)=>JSON.stringify([item.target,review.choices[item.id]?.meal]);
  for(const {item}of checked.items)if(item.kind==='pending-meal'){
    const identity=mealKey(item),placement=mealPlacements.get(identity)??{count:0};
    placement.count++;mealPlacements.set(identity,placement);
    mealRowCounts.set(item.target.sheet,(mealRowCounts.get(item.target.sheet)??0)+1);
  }
  const hasPendingDishes=checked.items.some(({item})=>item.kind==='pending-dish');
  const plannedDays=new Map<string,Set<number>>(),reservedGroups=hasPendingDishes?new Set(allSheets(book).flatMap(sheet=>sheet.groups.map(group=>group.id))):new Set<string>();
  const daysFor=(sheet:Sheet,table:string)=>{
    let days=plannedDays.get(table);
    if(!days){
      const {date}=masterLogging(book,sheet),hypothetical=hypotheticalProjection(book,sheet,'row');
      days=new Set(masterDayBlocks(book,sheet).flatMap(block=>block.isDay&&block.date!==undefined&&!hypothetical(block.header,date.column)?[block.date]:[]));
      plannedDays.set(table,days);
    }
    return days;
  };
  for(const reviewed of checked.items){
    const item=reviewed.item;
    try{
      if(isPendingNutritionItem(item)){
        const key=JSON.stringify(item.target);
        let target=destinations.get(key);
        if(!target){
          target=nutritionTableDestination(book,item.target);
          if(item.kind==='pending-ingredient')validateTableRowTemplates(book,target.sheet,target.table);
          destinations.set(key,target);
        }
        for(const [field,value]of Object.entries(reviewed.values))if(value!==undefined&&value!==''&&!target.table.columns.some(column=>column.id===target.fields[field as MealField]))throw Error(`Restore the captured ${field} destination column before applying; no values will be dropped.`);
        const choice=review.choices[item.id];
        if(choice?.target&&(choice.target.table!==item.target.table||choice.target.sheet!==undefined&&choice.target.sheet!==item.target.sheet))throw Error('A captured freeform destination cannot be diverted to another table.');
        if(item.kind==='pending-meal'){
          const placement=mealPlacements.get(mealKey(item))!;
          if(!placement.checked){
            try{
              const {sheet}=reviewNutritionMealInsertion(book,{...item.target,meal:choice?.meal},placement.count);
              if(sheet.rows.length+(mealRowCounts.get(sheet.id)??0)>100000)throw Error('There is not enough worksheet space to add the meal rows.');
            }catch(error){placement.issue=describe(error);}
            placement.checked=true;
          }
          if(placement.issue)throw Error(placement.issue);
          const extra=review.preview?.[item.key];
          if(extra&&(extra.ingredient||extra.overwriteMaster||extra.reference||extra.typeSelection!==undefined))throw Error('Meals imports cannot apply Ingredient replacement or reference choices.');
        }
        if(item.kind==='pending-dish'){
          const days=daysFor(target.sheet,target.table.id);
          if(!days.has(item.date)){
            const group=item.row+'.group';
            if(reservedGroups.has(group))throw Error('New day identities must be distinct, valid and unused.');
            pendingRows.push(item.row+'.day');reservedGroups.add(group);days.add(item.date);
          }
        }
        continue;
      }
      if(item.kind==='draft'&&draftLogReceipt(book,item.source.row))throw Error('This Draft has already been logged. This captured result cannot log or remove it again.');
      const current=candidates.get(item.key),source=sources.get(item.id);
      if(!current||!source||isPendingNutritionItem(source))throw Error('Captured source changed, was removed, or its saved identity/payload is inconsistent. Reset/review a fresh batch rather than overwriting newer values.');
      if(current.fingerprint!==source.fingerprint||!sameRequestPayload(current,source)){
        if(!reviewedCurrentLoggingQuantity(current,source,reviewed.row))throw Error('Captured source changed, was removed, or its saved identity/payload is inconsistent. Reset/review a fresh batch rather than overwriting newer values.');
        for(const field of ['weight','amount','unit'] as const)reviewed.values[field]=current.values[field]??'';
      }
      if(item.kind==='ingredient'){
        if(!item.reference||item.reference.table!==item.source.table||item.reference.row!==item.source.row)throw Error('Ingredient source identities do not match.');
        const source=ingredientSource(context,item.reference);
        for(const [field,text]of Object.entries(reviewed.values))if(text!==undefined&&text!==''&&!source.table.columns.some(column=>column.id===source.mapping.fields[field as MealField]))throw Error(`Restore the Ingredients ${field} field before applying.`);
        const pending=book.foodCapture?.ingredientEdits[ingredientKey(item.reference)];
        if(pending){
          const current={...ingredientRecord(book,item.reference,context).values,notes:book.foodCapture?.ingredientDetails[ingredientKey(item.reference)]?.notes??''};
          const fields=Object.entries(pending.values).filter(([field,value])=>{
            const column=source.columns.get(field),cell=field!=='notes'&&column?getCell(source.sheet,item.reference!.row,column.column):undefined;
            const bindingChanged=field==='type'?cell?.binding?.table!==pending.typeBinding?.table||cell?.binding?.row!==pending.typeBinding?.row||cell?.binding?.column!==pending.typeBinding?.column:!!cell?.binding;
            return value!==(current[field as keyof typeof current]??'')||!!cell?.formula||bindingChanged;
          }).map(([field])=>field==='notes'?'Notes':source.columns.get(field)?.name??field);
          if(fields.length)throw Error(`Ingredient "${current.food??item.name}" has pending editor changes (${fields.join(', ')}). Open Ingredients and choose Apply to keep them or Discard draft edits, then review this conversion again.`);
        }
        if(item.typeSelection)reviewed.type=resolveIngredientTypeSelection(book,item.typeSelection,nutritionIngredientTypeTarget(book,item),item.reference.row,context.engine);
      }else if(item.kind==='meal'){
        if(!item.mealTarget)throw Error('The selected Meals row has no captured destination.');
        const target=nutritionTableDestination(book,item.mealTarget);
        for(const [field,value]of Object.entries(reviewed.values))if(value!==undefined&&value!==''&&!target.table.columns.some(column=>column.id===target.fields[field as MealField]))throw Error(`Restore the captured Meals ${field} column before applying.`);
        const extra=review.preview?.[item.key];
        if(extra&&(extra.ingredient||extra.overwriteMaster||extra.reference||extra.typeSelection!==undefined))throw Error('Selected Meals rows cannot apply Ingredient replacement or reference choices.');
      }else if(item.kind==='logged'){
        const source=allTables(book).find(table=>table.id===item.source.table),sheet=source?allSheets(book).find(sheet=>sheet.id===source.sheet):undefined;
        if(!source||!sheet||!source.rows.includes(item.source.row))throw Error('The original logged source row was removed.');
        const {fields}=mappedFields(book,sheet,source.id);assertNutritionLogFields(fields,nutritionLogConsumedValues(reviewed.values));
      }else{
        if(item.date===undefined)throw Error('The captured Draft date is missing.');
        const target=nutritionLogDestination(book,targetFor(item,review.choices[item.id]));assertNutritionLogFields(target.context.fields.size?new Map([...target.context.fields].map(([field,column])=>[field,column.column])):new Map(),nutritionLogConsumedValues(draftValues(reviewed)));
        if(!book.foodCapture?.foods.some(food=>food.id===item.source.row))throw Error('The original Draft was removed.');
        if(hasPendingDishes)daysFor(target.sheet,target.table.id).add(item.date);
      }
    }catch(error){issues.push({item:item.id,message:describe(error)});}
  }
  try{if(pendingRows.length)assertNewRowIdentities(book,pendingRows,pendingRows.length);}
  catch(error){issues.push({message:describe(error)});}
  const intents=new Map(batch.linkedIntents?.map(intent=>[intent.key,intent])??[]);
  const currentIntents=new Map(linkedNutritionIntents(book,batch.days).map(intent=>[intent.key,intent]));
  const changed=new Set(changedLinkedNutritionIntents(book,batch));
  for(const [intentKey,choice]of Object.entries(review.linkedChoices??{})){
    if(!choice.include)continue;
    const intent=intents.get(intentKey);
    try{
      if(!intent||!batch.days.includes(intent.date))throw Error('This linked Draft was not captured for the selected days. Reset/review the batch.');
      if(draftLogReceipt(book,intent.source.row))throw Error('This Draft has already been logged. This captured result cannot log or remove it again.');
      if(changed.has(intentKey)||JSON.stringify(normalized(currentIntents.get(intentKey)))!==JSON.stringify(normalized(intent)))throw Error('Captured linked Draft source, consumption, reference or destination changed, or its saved payload is inconsistent. Review a fresh batch.');
      const target=nutritionLogDestination(book,linkedTarget(intent,choice));
      const {raw,...consumedValues}=intent.values;
      assertNutritionLogFields(new Map([...target.context.fields].map(([field,column])=>[field,column.column])),consumedValues);
      ingredientSource(context,intent.ingredient);
      const request=batch.items.find(item=>item.kind==='ingredient'&&item.reference&&ingredientKey(item.reference)===ingredientKey(intent.ingredient));
      const reference=request?candidates.get(request.key):undefined;
      const source=request?sources.get(request.id):undefined;
      if(!source||isPendingNutritionItem(source)||!reference||reference.fingerprint!==source.fingerprint||!sameRequestPayload(reference,source))throw Error('The captured Ingredient reference changed or was not captured. Review a fresh batch before logging linked consumption.');
      plan.linked.push({intent,choice});
    }catch(error){issues.push({item:intentKey,message:describe(error)});}
  }
  if(!plan.items.length&&!plan.linked.length&&!issues.length)issues.push({message:'Select at least one captured result or linked Draft.'});
  return{plan,issues};
}
function linkNutrition(book:Workbook,sheet:Sheet,row:string,fields:Map<MealField,string>,intent:LinkedNutritionIntent,choice:ConverterChoice,context?:FoodCaptureContext):void{
  const source=ingredientSource(context??createFoodCaptureContext(book),intent.ingredient),consumed={...intent.values,...choice.values};
  const fieldFor=(field:MealField)=>source.table.columns.find(column=>column.id===source.mapping.fields[field])?.column;
  for(const field of ['weight','amount','unit'] as const){
    if(!fields.has(field))throw Error(`Restore the consumed ${field} mapping before linked logging.`);
    if(!fieldFor(field))throw Error(`Restore the Ingredient ${field} mapping before linked logging.`);
  }
  const sourceFields=new Map(mealFields.flatMap(field=>{const column=fieldFor(field);return column?[[field,column] as const]:[];}));
  const formulas=ingredientConsumptionCalculations({sheet:sheet.id,row,fields},{sheet:source.sheet.id,row:intent.ingredient.row,fields:sourceFields});
  const weightColumn=fields.get('weight')!,weightCell=getCell(sheet,row,weightColumn);
  if(!Object.hasOwn(choice.values??{},'weight')&&!consumed.weight?.trim()&&consumed.amount?.trim()){
    sheet.cells[key(row,weightColumn)]={...weightCell,value:undefined,calculation:undefined,formula:formulas.weight};
  }
  for(const nutrient of nutrients){
    const column=fields.get(nutrient),sourceColumn=fieldFor(nutrient);
    if(!column||!sourceColumn)throw Error(`Restore the ${nutrient} mapping before linked logging.`);
    const previous=getCell(sheet,row,column),formula=formulas.nutrition.get(nutrient)!;
    sheet.cells[key(row,column)]=Object.hasOwn(choice.values??{},nutrient)||choice.manual!=='reference'&&intent.overrides[nutrient]?.trim()?{...previous,calculation:formula}:{...previous,value:undefined,calculation:undefined,formula};
  }
}
export function writeNutritionLogRow(book:Workbook,sheet:Sheet,row:string,fields:Map<MealField,string>,values:FoodValues,linked?:{intent:LinkedNutritionIntent;choice:ConverterChoice},context?:FoodCaptureContext):void{
  if(context&&context.book!==book)throw Error('The nutrition logging context belongs to a different workbook.');
  assertNutritionLogFields(fields,values);
  for(const [field,value]of Object.entries(values)){
    const column=fields.get(field as MealField);if(column&&value!==undefined)literalWrite(book,sheet,row,field as MealField,column,value);
  }
  if(linked){
    const reader=context??createFoodCaptureContext(book),ingredient=linked.intent.ingredient,source=ingredientSource(reader,ingredient),name=source.table.columns.find(column=>column.id===source.mapping.fields.food);
    if(!name)throw Error('Restore the Ingredient name mapping before logging.');
    const foodColumn=fields.get('food')!,cell=getCell(sheet,row,foodColumn);
    if(!Object.hasOwn(linked.choice.values??{},'food'))sheet.cells[key(row,foodColumn)]=linkedCellInput(cell,{table:ingredient.table,row:ingredient.row,column:name.id});
    linkNutrition(book,sheet,row,fields,linked.intent,linked.choice,reader);
  }
}
function logValues(book:Workbook,target:NutritionTarget|undefined,date:number,values:FoodValues,linked?:{intent:LinkedNutritionIntent;choice:ConverterChoice},rowId?:string){
  values=nutritionLogConsumedValues(values,linked?{...linked.intent.values,...linked.choice.values}:undefined);
  const {table,sheet}=nutritionLogDestination(book,target);
  const day=createMasterDay(book,sheet,false,false,{date,advance:false,...(rowId?{identities:{header:rowId+'.day',detail:rowId,group:rowId+'.group'}}:{})});
  const row=day.created?mealLogContext(book,sheet).blocks.find(block=>block.header===day.row)!.rows[1]:addMasterFood(book,sheet,day.row,rowId?{rowId}:undefined),{fields}=mappedFields(book,sheet,table.id);
  writeNutritionLogRow(book,sheet,row,fields,values,linked);
  markMealNeedsNutrition(book,sheet,row);return{table:table.id,row};
}
function removeDraftSource(book:Workbook,source:NutritionItem['source']):void{
  const data=captureData(book),food=data.foods.find(food=>food.id===source.row);
  if(!food)throw Error('The original Draft disappeared during conversion.');
  if(food.mode==='multi'){
    if(!source.part||!food.parts.some(part=>part.id===source.part))throw Error('The original Multi part disappeared during conversion.');
    food.parts=food.parts.filter(part=>part.id!==source.part);
    if(food.parts.some(part=>part.text.trim())){food.values.food=food.parts.map(part=>part.text).join('\n');return;}
  }
  data.foods=data.foods.filter(item=>item.id!==food.id);
  if(data.nutritionConflicts)data.nutritionConflicts=data.nutritionConflicts.filter(conflict=>conflict.kind==='logged'||conflict.food!==food.id);
}
function logRestaurant(book:Workbook,target:{table:string;row:string},name:string,original:RestaurantLink):void{
  const link:RestaurantLink={};
  if(name===restaurantName(book,original)){
    if(original.restaurant!==undefined)link.restaurant=original.restaurant;
    if(original.restaurantText!==undefined)link.restaurantText=original.restaurantText;
  }else setRestaurant(book,link,name);
  if(link.restaurant!==undefined||link.restaurantText!==undefined)(captureData(book).loggedDetails??={})[`${target.table}:${target.row}`]=link;
}
function cloneNutritionPreviewBook(book:Workbook,plan:ConverterPlan,review:ConverterReview):Workbook{
  // Shared-text aliases can redirect writes outside the selected destination sheets.
  for(const sheet of allSheets(book))for(const address in sheet.cells)if(sheet.cells[address].binding?.writeThrough)return clone(book);
  const tables=new Map(allTables(book).map(table=>[table.id,table])),destinations=new Set<string>();
  const destination=(id:string|undefined)=>{
    const table=id?tables.get(id):undefined;
    if(!table)throw Error('A nutrition preview destination is unavailable.');
    destinations.add(table.sheet);
  };
  for(const {item}of plan.items){
    if(isPendingNutritionItem(item))destination(item.target.table);
    else if(item.kind==='draft')destination(targetFor(item,review.choices[item.id])?.table);
    else destination(item.source.table);
  }
  for(const {intent,choice}of plan.linked)destination(linkedTarget(intent,choice)?.table);
  if(plan.items.some(({item})=>item.kind==='ingredient'||item.kind==='pending-ingredient')||Object.values(review.preview??{}).some(choice=>choice.ingredient)){
    for(const mapping of book.foodCapture?.ingredientMappings??[]){
      const table=tables.get(mapping.table);if(table)destinations.add(table.sheet);
    }
  }
  const next=clone({...book,sheets:book.sheets.map(sheet=>({...sheet,cells:destinations.has(sheet.id)?sheet.cells:{}}))});
  // Unwritten cells are read-only during preparation; the preview never returns this workbook.
  for(const [index,sheet]of book.sheets.entries())if(!destinations.has(sheet.id))next.sheets[index].cells=sheet.cells;
  return next;
}
export type PreparedNutritionPreview=Omit<PreparedNutritionApply,'book'>;
export function prepareNutritionPreview(book:Workbook,batch:NutritionBatch,review:ConverterReview,receipts:readonly ConverterReceipt[]=[]):PreparedNutritionPreview{
  const {book:projected,...preview}=prepareNutritionApplyInternal(book,batch,review,receipts,true);
  return preview;
}
export function prepareNutritionApply(book:Workbook,batch:NutritionBatch,review:ConverterReview,receipts:readonly ConverterReceipt[]=[]):PreparedNutritionApply{
  return prepareNutritionApplyInternal(book,batch,review,receipts);
}
function prepareNutritionApplyInternal(book:Workbook,batch:NutritionBatch,review:ConverterReview,receipts:readonly ConverterReceipt[],previewOnly=false):PreparedNutritionApply{
  validateConverterState({...newConverterState(review.batch),choices:review.choices,linkedChoices:review.linkedChoices??{}});
  const capturedLinked=new Set(batch.linkedIntents?.map(intent=>intent.key));
  for(const [key,choice]of Object.entries(review.linkedChoices??{}))if(choice.values&&Object.keys(choice.values).length){
    if(!capturedLinked.has(key))throw Error('Reviewed cell overrides have no authentic captured linked intent.');
    if(review.preview?.[key]?.overwriteMaster&&importTableServingFields.some(field=>Object.hasOwn(choice.values!,field)))throw Error('Reviewed consumed quantities conflict with Overwrite Master serving. Uncheck it or remove those edits.');
  }
  validateImportTableChoices(review.preview);
  const request=nutritionRequestBatch(book,batch.id,batch.scope??'master');
  if(!request||!sameNutritionRequest(request,batch)||review.batch!==batch.id)throw Error('The captured nutrition request changed or is unknown. Reopen the matching review before applying.');
  const signature=converterSignature(review),prior=receipts.find(receipt=>receipt.batch===batch.id&&(receipt.signature===signature||savedConverterSignature(receipt.signature)===signature));
  if(prior){
    for(const entry of prior.entries)if(entry.item){
      const current=batch.items.find(item=>item.id===entry.item);
      if(JSON.stringify(normalized(current?.kind==='ingredient'?current.typeSelection:undefined))!==JSON.stringify(normalized('typeSelection'in entry.source?entry.source.typeSelection:undefined)))throw Error('The captured Type selection changed after this response was applied. Reopen the original review instead of applying it again.');
    }
    if(batch.items.some(isPendingNutritionItem)){
      validateConverterReceipt(prior);
      if(prior.scope!==batch.scope)throw Error('The applied freeform receipt belongs to a different nutrition flow.');
      const checked=reviewNutritionTable(batch,review),expected=new Map(checked.items.flatMap(reviewed=>isPendingNutritionItem(reviewed.item)?[[reviewed.item.id,reviewed] as const]:[]));
      const applied=prior.entries.filter(entry=>entry.kind==='pending-ingredient'||entry.kind==='pending-dish'||entry.kind==='pending-meal');
      if(checked.issues.length||applied.length!==expected.size||applied.some(entry=>{
        const reviewed=expected.get(entry.item??'');
        return!reviewed||JSON.stringify(normalized(entry.source))!==JSON.stringify(normalized(reviewed.item))||
          JSON.stringify(normalized(entry.sourceValues??entry.values))!==JSON.stringify(normalized(reviewed.values));
      }))throw Error('The applied freeform receipt does not match the captured request and reviewed response.');
    }
    return{book:previewOnly?book:clone(book),receipt:clone(prior),plan:{batch:batch.id,revision:book.revision,signature,items:[],linked:[]},alreadyApplied:true};
  }
  const {plan,issues}=preflightNutritionApply(book,batch,review);
  if(issues.length)throw Error(issues.map(issue=>`${issue.item?issue.item+': ':''}${issue.message}`).join('\n'));
  const requested=[...plan.items.map(({item})=>({key:item.key,kind:item.kind})),...plan.linked.map(({intent})=>({key:intent.key,kind:'draft'}))];
  const crossBatchKind=(kind:string)=>kind==='draft'||kind==='pending-ingredient'||kind==='pending-dish'||kind==='pending-meal';
  const crossBatch=requested.some(request=>crossBatchKind(request.kind)),allHistoryKeys=new Set<string>(),batchKeys=new Set<string>();
  for(const receipt of receipts){
    const sameBatch=receipt.batch===batch.id;
    if(!sameBatch&&!crossBatch)continue;
    for(const entry of receipt.entries){
      if(crossBatch)allHistoryKeys.add(entry.key);
      if(sameBatch)batchKeys.add(entry.key);
    }
  }
  for(const request of requested)if((crossBatchKind(request.kind)?allHistoryKeys:batchKeys).has(request.key))throw Error(`${request.key} was already applied. Undo that operation or create a fresh request; retry cannot log it twice.`);
  const next=previewOnly?cloneNutritionPreviewBook(book,plan,review):clone(book),entries:ConverterReceiptEntry[]=[];
  if(hasConverterValues(review))captureData(next).schema=6;
  rememberNutritionConversions(next);
  const before=captureNutritionReview(next);
  let ingredientEngine:Engine|undefined;
  const pendingIngredients=plan.items.filter(({item})=>item.kind==='pending-ingredient'),pendingIngredientTargets=new Map<string,ConverterReceiptEntry['target']>();
  if(pendingIngredients.length){
    const first=pendingIngredients[0].item;
    if(first.kind!=='pending-ingredient')throw Error('The prepared freeform Ingredient changed kind.');
    const target=nutritionTableDestination(next,first.target),fields=new Map<MealField,string>();
    for(const field of mealFields){
      const column=target.table.columns.find(column=>column.id===target.fields[field]);
      if(column)fields.set(field,column.column);
    }
    const type=target.table.columns.find(column=>column.id===target.fields.type);
    if(target.fields.type&&!type)throw Error('Restore the captured Ingredients Type column before creating rows.');
    addIngredientTableRows(next,pendingIngredients.length,(identity,index)=>{
      const {item,values}=pendingIngredients[index];
      if(item.kind!=='pending-ingredient'||identity.table!==target.table.id)throw Error('The prepared freeform Ingredient creation destination changed.');
      writeNutritionLogRow(next,target.sheet,identity.row,fields,values);
      if(type)setInput(next,target.sheet,identity.row,type.column,"'");
      pendingIngredientTargets.set(item.id,identity);
    },{rowIds:pendingIngredients.map(({item})=>{
      if(item.kind!=='pending-ingredient')throw Error('The prepared freeform Ingredient changed kind.');
      return item.row;
    })});
  }
  const mealGroups=new Map<string,ReviewedNutrition[]>(),pendingMealTargets=new Map<string,ConverterReceiptEntry['target']>();
  for(const reviewed of plan.items)if(reviewed.item.kind==='pending-meal'){
    const key=JSON.stringify([reviewed.item.target,review.choices[reviewed.item.id]?.meal]),group=mealGroups.get(key)??[];
    group.push(reviewed);mealGroups.set(key,group);
  }
  for(const group of mealGroups.values()){
    const first=group[0].item;
    if(first.kind!=='pending-meal')throw Error('The prepared meal ingredient changed kind.');
    const target=nutritionTableDestination(next,first.target),fields=new Map<MealField,string>();
    for(const field of mealFields){
      const column=target.table.columns.find(column=>column.id===target.fields[field]);if(column)fields.set(field,column.column);
    }
    addNutritionMealRows(next,{...first.target,meal:review.choices[first.id]?.meal},group.length,(row,index)=>{
      const {item,values}=group[index];writeNutritionLogRow(next,target.sheet,row,fields,values);
      pendingMealTargets.set(item.id,{table:target.table.id,row});
    },group.map(({item})=>{
      if(item.kind!=='pending-meal')throw Error('The prepared meal creation identity changed.');
      return item.row;
    }));
  }
  for(const reviewed of plan.items){
    const {item,values,description}=reviewed;
    if(item.kind!=='ingredient')continue;
    // Preflight rejects real edits; retire no-op drafts so they cannot mask the new nutrition.
    delete captureData(next).ingredientEdits[ingredientKey(item.reference!)];
    const context=createFoodCaptureContext(next,()=>ingredientEngine??=new Engine(next)),source=ingredientSource(context,item.reference!);
    const columns=source.sheet.columns.length,fields=source.table.columns.length;
    const preview=review.preview?.[item.key],imported=preview?reviewedImportTableReference(values,preview):values;
    let type=item.typeSelection?resolveIngredientTypeSelection(next,item.typeSelection,nutritionIngredientTypeTarget(next,item),item.reference!.row,context.engine):undefined;
    if(preview?.typeSelection!==undefined)type=preview.typeSelection===null?{value:''}:resolveIngredientTypeSelection(next,preview.typeSelection,nutritionIngredientTypeTarget(next,item),item.reference!.row,context.engine);
    writeIngredientValues(next,item.reference!,{...imported,...(type?{type:type.value}:{})},context,type?.binding);
    if(ingredientEngine){
      if(source.sheet.columns.length!==columns||source.table.columns.length!==fields)ingredientEngine=undefined;
      else ingredientEngine.invalidate(source.table.columns.map(column=>`${source.sheet.id}:${item.reference!.row}:${column.column}`));
    }
    entries.push({key:item.key,item:item.id,kind:'ingredient',target:{...item.reference!},source:clone(item),values:{...imported},...(preview?{sourceValues:{...values}}:{}),...(preview?.typeSelection!==undefined?{reviewedTypeSelection:clone(preview.typeSelection)}:{}),...(description?{removedDescription:description}:{}),...(type?{type:type.value,...(type.binding?{typeBinding:clone(type.binding)}:{})}:{})});
  }
  for(const reviewed of plan.items){
    const {item,values,description}=reviewed;
    if(item.kind==='ingredient')continue;
    let target:ConverterReceiptEntry['target'],originalDraft:DraftFood|undefined;
    if(item.kind==='pending-ingredient'){
      const created=pendingIngredientTargets.get(item.id);
      if(!created)throw Error('The prepared freeform Ingredient creation identity is missing.');
      target=created;
    }else if(item.kind==='pending-meal'){
      const created=pendingMealTargets.get(item.id);
      if(!created)throw Error('The prepared meal creation identity is missing.');
      target=created;
    }else if(item.kind==='pending-dish'){
      target=logValues(next,item.target,item.date,values,undefined,item.row);
      logRestaurant(next,target,item.restaurant,{});
    }else if(item.kind==='meal'){
      const destination=nutritionTableDestination(next,item.mealTarget!),columns=new Map(destination.table.columns.map(column=>[column.id,column.column]));
      for(const [field,value]of Object.entries(values)){
        const id=destination.fields[field as MealField],column=id?columns.get(id):undefined;
        if(column&&value!==undefined&&value!==(item.values[field as MealField]??''))literalWrite(next,destination.sheet,item.source.row,field as MealField,column,value);
      }
      target={table:destination.table.id,row:item.source.row};
    }else if(item.kind==='logged'){
      const table=allTables(next).find(table=>table.id===item.source.table)!,sheet=allSheets(next).find(sheet=>sheet.id===table.sheet)!;
      const {fields}=mappedFields(next,sheet,table.id);
      for(const [field,value]of Object.entries(values)){
        const column=fields.get(field as MealField);
        if(column&&value!==undefined)literalWrite(next,sheet,item.source.row,field as MealField,column,value);
      }
      markMealNeedsNutrition(next,sheet,item.source.row);target={table:table.id,row:item.source.row};
    }else if(item.kind==='draft'){
      originalDraft=clone(captureData(next).foods.find(food=>food.id===item.source.row)!);
      target=logValues(next,targetFor(item,review.choices[item.id]),item.date!,draftValues(reviewed));
      logRestaurant(next,target,item.restaurant,originalDraft);
    }else throw Error('Unsupported captured nutrition item kind.');
    entries.push({key:item.key,item:item.id,kind:item.kind,target,source:clone(item),originalDraft,values:{...values},...(item.kind==='pending-meal'?{meal:clone(review.choices[item.id].meal!)}:{}),...(description?{removedDescription:description}:{})});
  }
  for(const {intent,choice}of plan.linked){
    const reference=review.preview?.[intent.key]?.overwriteMaster?entries.find(entry=>entry.kind==='ingredient'&&entry.target.table===intent.ingredient.table&&entry.target.row===intent.ingredient.row)?.values:undefined;
    const consumed=reference?{...intent,values:{...intent.values,...Object.fromEntries(importTableServingFields.map(field=>[field,reference[field]??'']))}}:intent;
    const values=scaledIntent(next,consumed,choice),originalDraft=clone(captureData(next).foods.find(food=>food.id===intent.source.row)!);
    const target=logValues(next,linkedTarget(intent,choice),intent.date,values,{intent:consumed,choice});
    logRestaurant(next,target,intent.restaurant,originalDraft);
    entries.push({key:intent.key,kind:'linked',target,source:clone(intent),originalDraft,values:{...values}});
  }
  const previewEntries:ImportTableEntry[]=entries.map(entry=>({...entry,kind:entry.kind==='ingredient'||entry.kind==='pending-ingredient'?'ingredient':entry.kind==='linked'?'linked':'master'}));
  const existingIngredients=new Set(entries.filter(entry=>entry.kind==='ingredient').map(entry=>entry.key));
  const remainingChoices=review.preview?Object.fromEntries(Object.entries(review.preview).filter(([id])=>!existingIngredients.has(id))):undefined;
  const ingredientAdditions=batch.scope==='meals'?[]:applyImportTableChoices(next,previewEntries,remainingChoices,book);
  for(const [index,entry]of previewEntries.entries()){
    Object.assign(entries[index],{values:entry.values,...(entry.sourceValues?{sourceValues:entry.sourceValues}:{})});
    if(entry.kind==='ingredient'&&entry.reviewedTypeSelection!==undefined){entries[index].reviewedTypeSelection=entry.reviewedTypeSelection;entries[index].type=entry.type;entries[index].typeBinding=entry.typeBinding;}
  }
  // Remove only after every route has succeeded on the private clone.
  for(const entry of entries)if(entry.kind==='draft'||entry.kind==='linked'){
    if(!('source'in entry.source))throw Error('A captured Draft source identity is missing.');
    removeDraftSource(next,entry.source.source);
  }
  queueNutritionReview(next,before);
  const receipt:ConverterReceipt={schema:hasConverterValues(review)?2:1,id:uid(),batch:batch.id,signature,created:new Date().toISOString(),...(batch.scope?{scope:batch.scope}:{}),entries,...(review.source?{response:clone(review.source)}:{}),...(ingredientAdditions.length?{ingredientAdditions}:{}),...(review.preview?{preview:clone(review.preview)}:{})};
  return{book:next,receipt,plan,alreadyApplied:false};
}
export async function prepareCertifiedNutritionApply(book:Workbook,batch:NutritionBatch,review:ConverterReview,receipts:readonly ConverterReceipt[]=[]):Promise<PreparedNutritionApply>{
  const pending=batch.items.filter(isPendingNutritionItem);
  if(!pending.length)return prepareNutritionApply(book,batch,review,receipts);
  validatePendingNutritionItems(pending,batch.scope??'master');
  const revision=book.revision,capturedBatch=clone(batch),capturedReview=clone(review),capturedReceipts=clone(receipts);
  const certified=await certifyPendingNutritionItems(capturedBatch.items.filter(isPendingNutritionItem),capturedBatch.scope??'master');
  if(book.revision!==revision||!sameNutritionRequest(batch,capturedBatch)||JSON.stringify(review)!==JSON.stringify(capturedReview)||JSON.stringify(receipts)!==JSON.stringify(capturedReceipts)||JSON.stringify(book.foodCapture?.nutritionReceipts??[])!==JSON.stringify(capturedReceipts))throw Error('The nutrition source, request, review or receipts changed during certification. Review the current response again.');
  const byId=new Map(certified.map(item=>[item.id,item]));
  capturedBatch.items=capturedBatch.items.map(item=>isPendingNutritionItem(item)?byId.get(item.id)!:item);
  return prepareNutritionApply(book,capturedBatch,capturedReview,capturedReceipts);
}
export function validateConverterReceipt(value:unknown):asserts value is ConverterReceipt{
  const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const text=(value:unknown)=>typeof value==='string'&&value.length<=2_000_000;
  const id=(value:unknown)=>typeof value==='string'&&/^[a-zA-Z0-9_.-]{1,128}$/.test(value);
  if(!record(value)||value.schema!==1&&value.schema!==2||!id(value.id)||!id(value.batch)||!text(value.signature)||!value.signature||!text(value.created)||value.scope!==undefined&&value.scope!=='ingredients'&&value.scope!=='meals'||!Array.isArray(value.entries)||!value.entries.length||value.entries.length>10000)throw Error('Invalid nutrition apply receipt.');
  const signed:unknown=JSON.parse(String(value.signature));
  if(!record(signed)||!record(signed.choices)||signed.linkedChoices!==undefined&&!record(signed.linkedChoices))throw Error('Invalid signed nutrition choices.');
  const signedState={...newConverterState(),choices:signed.choices,linkedChoices:signed.linkedChoices??{}};
  validateConverterState(signedState);
  if(hasConverterValues(signedState)&&value.schema!==2)throw Error('Reviewed cell overrides require an updated nutrition receipt reader.');
  for(const [key,choice]of Object.entries(signedState.linkedChoices))if(choice.values&&Object.keys(choice.values).length){
    if(!choice.include)throw Error('Unselected linked cell overrides are review-local, not signed applied values.');
    const entry=value.entries.find(entry=>record(entry)&&entry.kind==='linked'&&entry.key===key);
    if(!record(entry)||!record(entry.values))throw Error('Reviewed cell values do not match their captured linked receipt result.');
    const result=entry.values;
    if(Object.entries(choice.values).some(([field,expected])=>result[field]!==expected))throw Error('Reviewed cell values do not match their captured linked receipt result.');
  }
  validateImportTableChoices(value.preview);
  const previewChoices=value.preview;
  if(value.preview!==undefined){
    const signed:unknown=JSON.parse(String(value.signature));
    if(!record(signed)||JSON.stringify(normalized(signed.preview))!==JSON.stringify(normalized(value.preview)))throw Error('Imported receipt choices do not match its signed review.');
  }
  const items:unknown[]=[],linked:unknown[]=[],drafts=new Map<string,unknown>(),keys=new Set<string>();
  for(const entry of value.entries){
    if(!record(entry)||!text(entry.key)||keys.has(String(entry.key))||typeof entry.kind!=='string'||!['ingredient','logged','draft','meal','linked','pending-ingredient','pending-dish','pending-meal'].includes(entry.kind)||!record(entry.target)||!id(entry.target.table)||!id(entry.target.row)||!record(entry.source)||!record(entry.values)||Object.entries(entry.values).some(([field,text])=>!mealFields.includes(field as MealField)||typeof text!=='string')||entry.removedDescription!==undefined&&!text(entry.removedDescription))throw Error('Invalid nutrition apply receipt entry.');
    if(entry.kind==='meal'&&(value.scope!=='meals'||!record(entry.source.source)||entry.target.table!==entry.source.source.table||entry.target.row!==entry.source.source.row))throw Error('The selected Meals receipt does not match its original source row.');
    keys.add(String(entry.key));
    if(entry.source.key!==entry.key)throw Error('Receipt source identities do not match.');
    if(entry.sourceValues!==undefined){
      validateImportTableFoodValues(entry.sourceValues);validateImportTableFoodValues(entry.values);
      if(!value.preview)throw Error('Imported receipt source values require an explicit review.');
      let choice=value.preview[String(entry.key)];
      if(entry.kind==='linked'&&record(entry.source.ingredient)){
        const identity=entry.source.ingredient;
        const ingredient=value.entries.find(candidate=>record(candidate)&&candidate.kind==='ingredient'&&record(candidate.target)&&candidate.target.table===identity.table&&candidate.target.row===identity.row);
        if(ingredient&&record(ingredient)&&value.preview[String(ingredient.key)]?.reference)choice={...choice,ingredient:true};
      }
      validateImportTableReceiptValues(entry.values,entry.sourceValues,choice,entry.kind==='ingredient'||entry.kind==='pending-ingredient'?'ingredient':'master');
    }
    if(entry.reviewedTypeSelection!==undefined&&JSON.stringify(normalized(entry.reviewedTypeSelection))!==JSON.stringify(normalized(value.preview?.[String(entry.key)]?.typeSelection)))throw Error('Imported Type does not match its explicit review.');
    const typeSelection=entry.reviewedTypeSelection!==undefined?entry.reviewedTypeSelection:entry.source.typeSelection;
    if(entry.reviewedTypeSelection!==undefined&&entry.reviewedTypeSelection!==null)validateIngredientTypeSelection(entry.reviewedTypeSelection);
    if(typeSelection!==undefined||entry.type!==undefined||entry.typeBinding!==undefined){
      if(entry.kind!=='ingredient'&&entry.kind!=='pending-ingredient'||!text(entry.type))throw Error('Invalid applied Ingredient Type receipt.');
      if(typeSelection===null){
        if(entry.type!==''||entry.typeBinding!==undefined)throw Error('Invalid cleared Ingredient Type receipt.');
      }else{
        if(!typeSelection||!String(entry.type).trim())throw Error('Invalid applied Ingredient Type receipt.');
        validateIngredientTypeSelection(typeSelection);
        const binding=entry.typeBinding;
        if(binding!==undefined&&(!record(binding)||!id(binding.table)||!id(binding.row)||!id(binding.column)))throw Error('Invalid applied Ingredient Type link.');
        if(JSON.stringify(normalized(binding))!==JSON.stringify(normalized(typeSelection.binding)))throw Error('Applied Type link does not match its reviewed selection.');
        if(!typeSelection.binding&&entry.type!==typeSelection.value)throw Error('Applied Type value does not match its reviewed selection.');
      }
    }
    if(entry.kind==='linked')linked.push(entry.source);
    else{
      if(entry.kind!==entry.source.kind||entry.item!==entry.source.id)throw Error('Receipt request identities do not match.');
      items.push(entry.source);
    }
    if(entry.kind==='pending-ingredient'||entry.kind==='pending-dish'||entry.kind==='pending-meal'){
      if(entry.originalDraft!==undefined||!record(entry.source.target)||entry.target.table!==entry.source.target.table||entry.target.row!==entry.source.row)throw Error('The freeform receipt does not match its captured creation destination.');
      const sourceValues=entry.sourceValues??entry.values;
      validateImportTableFoodValues(sourceValues);
      if(!sourceValues.food?.trim())throw Error('The freeform receipt is missing its reviewed food name.');
      for(const field of nutrients)strictNutritionNumber(sourceValues[field]??'',`Freeform receipt ${field}`,true,entry.kind==='pending-meal');
      for(const field of ['weight','amount'] as const)strictNutritionNumber(sourceValues[field]??'',`Freeform receipt ${field}`,false,entry.kind==='pending-meal');
      if(entry.kind==='pending-ingredient'||entry.kind==='pending-meal'){
        if(!record(entry.source.values)||!record(entry.source.reference)||(entry.kind==='pending-meal'&&entry.source.reference.mode==='description'?!Number(sourceValues.weight):!(Number(sourceValues.weight)>0))||
          entry.source.reference.mode==='grams'&&Number(sourceValues.weight)!==(typeof entry.source.values.weight==='string'?numberValue(entry.source.values.weight):undefined)||
          entry.source.reference.mode!=='description'&&(String(sourceValues.amount??'')!==String(entry.source.values.amount??'')||String(sourceValues.unit??'')!==String(entry.source.values.unit??'')))throw Error('The freeform Ingredient receipt does not preserve its captured reference.');
      }
    }
    if(entry.kind==='pending-meal'){
      const signed:unknown=JSON.parse(String(value.signature));
      const choice=record(signed)&&record(signed.choices)?signed.choices[String(entry.item)]:undefined;
      if(!record(entry.meal)||Object.keys(entry.meal).some(key=>key!=='recipe'&&key!=='after')||!id(entry.meal.recipe)||entry.meal.after!==undefined&&!id(entry.meal.after)||!record(choice)||JSON.stringify(normalized(choice.meal))!==JSON.stringify(normalized(entry.meal)))throw Error('The meal receipt does not match its signed insertion position.');
    }else if(entry.meal!==undefined)throw Error('Only Meals nutrition receipts may retain a meal insertion position.');
    if(entry.originalDraft!==undefined){
      const food=entry.originalDraft;
      if(!record(food)||typeof food.id!=='string'||drafts.has(food.id)&&JSON.stringify(normalized(drafts.get(food.id)))!==JSON.stringify(normalized(food)))throw Error('Invalid receipt Draft context.');
      drafts.set(food.id,food);
    }
  }
  validateImportedIngredients(value.ingredientAdditions,new Set(value.entries.filter(entry=>record(entry)&&['logged','draft','pending-dish'].includes(String(entry.kind))&&previewChoices?.[String(entry.key)]?.ingredient).map(entry=>String(entry.key))),previewChoices);
  const builder={id:value.batch,created:value.created,days:[],multiDay:false,items,linkedIntents:linked,generated:true,selectOpen:false,reviewNames:false,promptOpen:false,template:'',prompt:'',...(value.scope?{scope:value.scope}:{})};
  const data={schema:value.schema===2?6:items.some(item=>record(item)&&(item.kind==='meal'||item.kind==='pending-meal'&&record(item.reference)&&item.reference.mode==='description'))?5:items.some(item=>record(item)&&item.ingredientOrigin!==undefined)?4:value.scope==='meals'?3:1,foods:[...drafts.values()],restaurants:[],photos:[],ingredientMappings:[],ingredientDetails:{},ingredientEdits:{},nameVersions:[],...(value.scope?{[value.scope==='ingredients'?'ingredientNutrition':'mealNutrition']:{builder}}:{builder})};
  validateFoodCapture(data);
  if(value.response!==undefined){
    const response=value.response;
    if(!record(response)||!text(response.raw)||!text(response.html))throw Error('Invalid receipt response context.');
    validateConverterState({...newConverterState(String(value.batch)),raw:response.raw,html:response.html,...(response.table!==undefined?{parsed:response.table}:{})});
  }
}
