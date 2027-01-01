import {Engine,scalar} from './formula';
import {addRow,allSheets,allTables,clone,getCell,isFault,key,moveColumns,setInput,uid,type Cell,type Sheet,type Table,type Workbook} from './model';
import {createMealNutritionReader,mealFields,mealLogConfig,mealLogContext,type MealField} from './meal-log';
import {ensureMealDetailColumn,rawValue} from './meal-fields';
import {nutrients,numberValue,parseServing} from './nutrition-values';
import {promotedIngredientValues,confirmedIngredientValues,validateIngredientPromotionOrigin,type IngredientPromotionOrigin,type IngredientReference} from './ingredient-promotion';
export {nutrients,numberValue,parseServing,parseServingQuantity} from './nutrition-values';
import type {NutritionConflict} from './ingredient-edit';
import {validateNameVersion} from './nutrition-names';
import {hasConverterValues,validateConverterState,type ConverterState} from './nutrition-converter';
import type {ConverterReceipt} from './nutrition-apply';
import type {StandaloneReceipt} from './nutrition-converter-import';
import {resolveIngredientTypeSelection,validateIngredientTypeSelection,type IngredientTypeSelection,type IngredientTypeTarget} from './ingredient-type';
import type {Patch} from './undo-history';
import {validateNutritionTemplateSelection,type NutritionTemplateSelection} from './nutrition-template-selection';
import {equalValues} from './value-equality';
import {validateNutritionFreeformInputs} from './nutrition-freeform-inputs';
import {isPendingNutritionItem,nutritionItemInDays,validateNameLineIds} from './nutrition-request-items';
import {capturePendingNutritionTarget,validatePendingNutritionItems} from './nutrition-pending-validation';
import {nutritionMealDestinations,nutritionMealSourceRows} from './nutrition-meals';
import {parseFreeformIngredientReference} from './nutrition-freeform';
import defaultNutritionPrompt from './nutrition-prompt.txt?raw';
import nutritionPhotoAttachment from './nutrition-attach-nutrition-photo-prompt.txt?raw';

export type Nutrient=typeof nutrients[number];
export type FoodValues=Partial<Record<MealField,string>>;
export type CaptureMode='single'|'multi'|'packaged'|'ingredient';
export interface IngredientIdentity{table:string;row:string}
export interface NutritionTarget{sheet:string;table:string}
export interface DraftLogReceipt{date:number;target:NutritionTarget&{row:string}}
export interface IngredientMapping{table:string;fields:Partial<Record<MealField|'type',string>>}
export interface RestaurantLink{restaurant?:string;restaurantText?:string}
export interface DraftFood extends RestaurantLink{
  id:string;date:number;mode:CaptureMode;values:FoodValues;parts:{id:string;text:string}[];
  ingredient?:IngredientIdentity;photos:string[];
  loggingTarget?:NutritionTarget;
}
export interface FoodPhoto{id:string;date:number;name:string;mime:string;bytes:number;digest:string}
export interface NutritionItem{
  id:string;key:string;kind:'ingredient'|'draft'|'logged'|'meal';name:string;originalName:string;
  selected:boolean;includeNotes:boolean;values:FoodValues;restaurant:string;date?:number;
  reference?:IngredientIdentity;source:{sheet?:string;table?:string;row:string;part?:string};
  photos:string[];basis:string;missing:string[];fingerprint:string;
  addedToChecklist?:boolean;
  loggingTarget?:NutritionTarget;
  typeSelection?:IngredientTypeSelection;
  savedSourceName?:string;
  originalNameContext?:string;
  nameLineIds?:string[];
  ingredientOrigin?:FoodCapture['ingredientDetails'][string]['origin'];
  mealTarget?:PendingNutritionTarget;
  calculationNotes?:string;
}
export type NutritionRequestItem=NutritionItem|PendingNutritionItem;
export interface LinkedNutritionIntent{
  id:string;key:string;source:NutritionItem['source'];ingredient:IngredientIdentity;date:number;
  values:FoodValues;restaurant:string;restaurantId?:string;photos:string[];mode:CaptureMode;
  overrides:Partial<Record<Nutrient,string>>;target?:NutritionTarget;fingerprint:string;
}
export interface NameVersion{
  id:string;time:string;batch:string;
  names:{id:string;key:string;originalName:string;name:string;restaurant:string;nameLineIds?:string[]}[];
}
export interface NutritionBatch{
  id:string;created:string;days:number[];multiDay:boolean;items:NutritionRequestItem[];
  generated:boolean;selectOpen:boolean;reviewNames:boolean;promptOpen:boolean;template:string;prompt:string;
  workflow?:'builder'|'converter';
  promptMode?:'photo';
  photoFreeform?:boolean;
  photoAttachment?:NutritionPhotoAttachment;
  followupOf?:string;
  promptIssue?:string;
  sourceChanges?:string[];
  linkedIntents?:LinkedNutritionIntent[];
  scope?:Exclude<NutritionFlow,'master'>;
  recovery?:{responseBatch:string;itemIds:Record<string,string>};
}
export interface NutritionPhotoAttachment{enabled:boolean;template:string;selection?:NutritionTemplateSelection;nutrition?:boolean}
export interface NutritionRequestHistory{
  id:string;batch:NutritionBatch;converter?:ConverterState;sourceNames?:Record<string,string>;
}
export interface NutritionFreeformLine{id:string;text:string}
export interface NutritionFreeformInputs{
  open:boolean;
  master?:NutritionTarget;
  ingredients:{lines:NutritionFreeformLine[];mode:'grams'|'quantity';grams:string;quantity:string;selected?:boolean};
  dishes:{lines:NutritionFreeformLine[];selected?:boolean};
}
export interface PendingNutritionTarget extends NutritionTarget{
  kind:'master'|'ingredients'|'meals';fields:Partial<Record<MealField|'type',string>>;
}
interface PendingNutritionBase extends Pick<NutritionItem,'id'|'key'|'name'|'originalName'|'selected'|'includeNotes'|'values'|'restaurant'|'photos'|'basis'|'missing'|'nameLineIds'>{
  origin:{flow:NutritionFlow;line:string};
  target:PendingNutritionTarget;
  row:string;fingerprint:string;
}
export type PendingNutritionItem=PendingNutritionBase&(
  {kind:'pending-ingredient';reference:{mode:'grams'|'quantity';text:string}}
  |{kind:'pending-meal';reference:{mode:'grams'|'quantity'|'description';text:string}}
  |{kind:'pending-dish';date:number;currentYear:number}
);
export function sameNutritionRequest(left:NutritionBatch,right:NutritionBatch):boolean{
  const payload=(batch:NutritionBatch)=>({
    id:batch.id,created:batch.created,days:batch.days,multiDay:batch.multiDay,items:batch.items,
    generated:batch.generated,template:batch.template,prompt:batch.prompt,promptMode:batch.promptMode,photoFreeform:batch.photoFreeform,photoAttachment:batch.photoAttachment,followupOf:batch.followupOf,linkedIntents:batch.linkedIntents,scope:batch.scope,recovery:batch.recovery
  });
  return equalValues(payload(left),payload(right));
}
export interface FoodCapture{
  schema:1|2|3|4|5|6;foods:DraftFood[];restaurants:{id:string;name:string}[];photos:FoodPhoto[];
  // Whole-Draft receipts are historical; source foods and destination rows may later be deleted.
  draftLogs?:Record<string,DraftLogReceipt>;
  loggedDetails?:Record<string,RestaurantLink>;
  ingredientMappings:IngredientMapping[];ingredientDetails:Record<string,{notes:string;photos:string[];origin?:IngredientPromotionOrigin}>;
  ingredientEdits:Record<string,{values:FoodValues&{type?:string};base:FoodValues&{type?:string};typeBinding?:NonNullable<Cell['binding']>}>;nameVersions:NameVersion[];
  selectedDate?:number;builder?:NutritionBatch;promptTemplate?:string;templateSelection?:NutritionTemplateSelection;
  photoAttachment?:NutritionPhotoAttachment;
  builderRequest?:string;
  requestHistory?:NutritionRequestHistory[];
  freeform?:NutritionFreeformInputs;
  nutritionConflicts?:NutritionConflict[];
  converter?:ConverterState;
  nutritionReceipts?:ConverterReceipt[];
  nutritionImports?:StandaloneReceipt[];
  ingredientNutrition?:NutritionFlowState;
  mealNutrition?:NutritionFlowState;
}
export const nutritionFlows=['master','ingredients','meals'] as const;
export type NutritionFlow=typeof nutritionFlows[number];
export type NutritionFlowState=Pick<FoodCapture,'builder'|'builderRequest'|'converter'|'promptTemplate'|'requestHistory'|'freeform'|'templateSelection'|'photoAttachment'>;
interface ResolvedIngredient{
  table:Table;sheet:Sheet;mapping:IngredientMapping;rows:Set<string>;
  columns:Map<string,Table['columns'][number]|undefined>;
}
type ConversionGraph=Map<string,Map<string,number>>;
export interface FoodCaptureContext{
  readonly book:Workbook;readonly engine:Engine;readonly tables:Table[];
  readonly tablesById:Map<string,Table>;readonly sheetsById:Map<string,Sheet>;
  readonly ingredients:Map<string,ResolvedIngredient>;
  conversionGraph?:ConversionGraph;
  readonly conversions:Map<string,Map<string,number|undefined>>;
}
// Share only within a read operation; discard after workbook edits or Engine invalidation.
export function createFoodCaptureContext(book:Workbook,engine:Engine|(()=>Engine)=()=>new Engine(book)):FoodCaptureContext{
  let current=typeof engine==='function'?undefined:engine;
  if(current&&current.book!==book)throw Error('The food capture Engine belongs to a different workbook.');
  const tables=allTables(book);
  return{book,get engine(){
    current??=typeof engine==='function'?engine():engine;
    if(current.book!==book)throw Error('The food capture Engine belongs to a different workbook.');
    return current;
  },tables,tablesById:new Map(tables.map(table=>[table.id,table])),sheetsById:new Map(allSheets(book).map(sheet=>[sheet.id,sheet])),ingredients:new Map(),conversions:new Map()};
}
type CaptureReader=Engine|FoodCaptureContext;
function checkReader(book:Workbook,reader?:CaptureReader):void{
  if(reader&&(reader.book!==book||'engine'in reader&&reader.engine.book!==book))throw Error('The food capture Engine or context belongs to a different workbook.');
}
function captureContext(book:Workbook,reader?:CaptureReader):FoodCaptureContext{
  checkReader(book,reader);
  return reader&&'engine'in reader?reader:createFoodCaptureContext(book,reader);
}
export const ingredientKey=(item:IngredientIdentity)=>`${item.table}:${item.row}`;
export function captureData(book:Workbook):FoodCapture{
  return book.foodCapture??={schema:1,foods:[],restaurants:[],photos:[],ingredientMappings:[],ingredientDetails:{},ingredientEdits:{},nameVersions:[]};
}
export function isIngredientsSheet(book:Workbook,sheet:Sheet):boolean{
  const tables=allTables(book),id=book.foodCapture?.ingredientMappings.find(mapping=>tables.some(table=>table.id===mapping.table))?.table??
    book.sheets.find(sheet=>tables.some(table=>table.id===sheet.mealLog?.ingredients?.table))?.mealLog?.ingredients?.table;
  return tables.some(table=>table.sheet===sheet.id&&(id?table.id===id:table.name.toLowerCase()==='ingredients'));
}
export function nutritionFlow(book:Workbook,flow:NutritionFlow='master'):NutritionFlowState|undefined{
  return flow==='master'?book.foodCapture:flow==='ingredients'?book.foodCapture?.ingredientNutrition:book.foodCapture?.mealNutrition;
}
export function ensureNutritionFlow(book:Workbook,flow:NutritionFlow='master'):NutritionFlowState{
  const data=captureData(book);
  if(flow==='master')return data;
  if(flow==='meals'&&data.schema<3)data.schema=3;
  return data[flow==='ingredients'?'ingredientNutrition':'mealNutrition']??={};
}
export function nutritionFlowPath(flow:NutritionFlow,...tail:Patch['path']):Patch['path']{
  return flow==='master'?['foodCapture',...tail]:['foodCapture',flow==='ingredients'?'ingredientNutrition':'mealNutrition',...tail];
}
export function chooseNutritionTemplate(book:Workbook,flow:NutritionFlow,selection:NutritionTemplateSelection,text:string):void{
  validateNutritionTemplateSelection(selection);
  if(typeof text!=='string'||text.length>1000000)throw Error('Invalid nutrition template text.');
  const data=nutritionFlow(book,flow);
  if(!data?.builder)throw Error('Open the current nutrition batch before choosing a template.');
  const updated=data.templateSelection?.preset!==undefined||data.builder.promptMode==='photo'||data.requestHistory?.some(entry=>entry.batch.promptMode==='photo');
  data.promptTemplate=text;data.templateSelection=clone({...selection,...(updated&&selection.preset===undefined?{preset:'text' as const}:{}),...(data.templateSelection?.attachment===1?{attachment:1 as const}:{}),...(data.templateSelection?.followup===1?{followup:1 as const}:{}),...(data.templateSelection?.photoFreeform===1?{photoFreeform:1 as const}:{}),...(data.templateSelection?.recovery===1?{recovery:1 as const}:{})});data.builder.template=text;
  if(selection.kind==='builtin'&&selection.preset==='photo')data.builder.promptMode='photo';
  else delete data.builder.promptMode;
  refreshNutritionPrompt(data.builder);
}
export function recordNutritionTemplateSelection(book:Workbook,flow:NutritionFlow,selection:NutritionTemplateSelection):void{
  validateNutritionTemplateSelection(selection);
  const data=nutritionFlow(book,flow);
  if(!data?.builder)throw Error('The nutrition batch changed before its saved template could be recorded.');
  const updated=data.templateSelection?.preset!==undefined||data.builder.promptMode==='photo'||data.requestHistory?.some(entry=>entry.batch.promptMode==='photo');
  data.templateSelection=clone({...selection,...(updated&&selection.preset===undefined?{preset:'text' as const}:{}),...(data.templateSelection?.attachment===1?{attachment:1 as const}:{}),...(data.templateSelection?.followup===1?{followup:1 as const}:{}),...(data.templateSelection?.photoFreeform===1?{photoFreeform:1 as const}:{}),...(data.templateSelection?.recovery===1?{recovery:1 as const}:{})});
}
export function setNutritionPhotoAttachment(book:Workbook,flow:NutritionFlow,change:Partial<NutritionPhotoAttachment>):void{
  const data=nutritionFlow(book,flow);
  if(!data?.builder)throw Error('Open the current nutrition batch before editing its photo attachment prompt.');
  const attachment={enabled:false,...data.photoAttachment,...change};
  validateNutritionPhotoAttachment(attachment);
  data.photoAttachment=clone(attachment);data.builder.photoAttachment=clone(attachment);
  data.templateSelection={...(data.templateSelection??{kind:'builtin'}),attachment:1};
  refreshNutritionPrompt(data.builder);
}
function validateNutritionPhotoAttachment(value:unknown):asserts value is NutritionPhotoAttachment{
  if(!value||typeof value!=='object'||Array.isArray(value)||!('enabled'in value)||typeof value.enabled!=='boolean'||!('template'in value)||typeof value.template!=='string'||value.template.length>1_000_000||Object.keys(value).some(key=>!['enabled','template','selection','nutrition'].includes(key))||'nutrition'in value&&value.nutrition!==undefined&&typeof value.nutrition!=='boolean')throw Error('Invalid nutrition photo attachment prompt.');
  if('selection'in value&&value.selection!==undefined){
    validateNutritionTemplateSelection(value.selection);
    if(value.selection.preset==='photo')throw Error('Attach photo uses a Text appendix template, not the separate Photo preset.');
  }
}
export const draftLogKey=(food:string)=>`draft.${food}`;
export function draftLogReceipt(book:Workbook,food:string):DraftLogReceipt|undefined{
  const logs=book.foodCapture?.draftLogs,key=draftLogKey(food);
  return logs&&Object.hasOwn(logs,key)?logs[key]:undefined;
}
export function ingredientMapping(book:Workbook):IngredientMapping{
  return resolveIngredientMapping(book,allTables(book));
}
function ingredientDetailMapping(book:Workbook,mapping:IngredientMapping,table:Table):IngredientMapping{
  const targets=allSheets(book).flatMap(sheet=>sheet.mealLog?.ingredients?.table===table.id?[sheet.mealLog.ingredients]:[]);
  const stored=book.foodCapture?.ingredientMappings.filter(item=>item.table===table.id)??[],fields={...mapping.fields};
  for(const field of ['notes','raw'] as const){
    const explicit=new Set([mapping,...stored,...targets].flatMap(item=>item.fields[field]?[item.fields[field]!]:[]));
    if(explicit.size>1)throw Error(`Ingredient ${field==='raw'?'Raw':'Notes'} mappings disagree. Restore consistent column mappings before continuing.`);
    fields[field]=explicit.values().next().value??table.columns.find(column=>column.name.toLowerCase()===field)?.id;
    if(fields[field]===undefined)delete fields[field];
  }
  return{...mapping,fields};
}
function resolveIngredientMapping(book:Workbook,tables:Table[]):IngredientMapping{
  const tableIds=new Set(tables.map(table=>table.id));
  const stored=book.foodCapture?.ingredientMappings.find(mapping=>tableIds.has(mapping.table));
  if(stored){
    const table=tables.find(table=>table.id===stored.table)!;
    return ingredientDetailMapping(book,stored,table);
  }
  for(const sheet of book.sheets){
    if(!sheet.mealLog?.ingredients)continue;
    const target=sheet.mealLog.ingredients,table=tables.find(table=>table.id===target.table);
    if(table)return ingredientDetailMapping(book,{...target,fields:{...target.fields,type:table.columns.find(column=>column.name.toLowerCase()==='type')?.id}},table);
  }
  const table=tables.find(table=>table.name.toLowerCase()==='ingredients');
  if(!table)throw Error('Restore the Ingredients table before using ingredients.');
  const aliases:Record<string,string[]>={food:['ingredients','ingredient'],weight:['grams'],amount:['amount'],unit:['unit'],calories:['calories (kcal)','calories'],protein:['protein (g)','protein'],fat:['fat (g)','fat'],carbs:['carbs (g)','carbs'],sugar:['sugar (g)','sugar'],sodium:['sodium (mg)','sodium'],type:['type'],notes:['notes'],raw:['raw']};
  return{table:table.id,fields:Object.fromEntries(Object.entries(aliases).flatMap(([field,names])=>{
    const column=table.columns.find(column=>names.includes(column.name.toLowerCase()));return column?[[field,column.id]]:[];
  }))};
}
export function rememberIngredients(book:Workbook):IngredientMapping{
  const data=captureData(book),mapping=ingredientMapping(book);
  if(!data.ingredientMappings.some(item=>item.table===mapping.table))data.ingredientMappings.push(clone(mapping));
  return mapping;
}
export const ingredientNotesLayoutMigration='ingredients-notes-layout-v1';
export function ensureIngredientFields(book:Workbook,mapping=ingredientMapping(book)):IngredientMapping{
  const table=allTables(book).find(table=>table.id===mapping.table),sheet=allSheets(book).find(sheet=>sheet.id===table?.sheet);
  if(!table||!sheet)throw Error('Restore the Ingredients table before editing its fields.');
  const resolved=ingredientDetailMapping(book,mapping,table);
  for(const field of ['notes','raw'] as const){
    const id=resolved.fields[field];
    if(id&&!table.columns.some(column=>column.id===id))throw Error(`Restore the mapped ${field==='raw'?'Raw':'Notes'} column before editing this field.`);
  }
  const data=captureData(book);
  let stored=data.ingredientMappings.find(item=>item.table===table.id);
  if(!stored){stored=clone(resolved);data.ingredientMappings.push(stored);}
  else for(const field of ['notes','raw'] as const)stored.fields[field]??=resolved.fields[field];
  const existingNotes=stored.fields.notes||table.columns.find(column=>column.name.toLowerCase()==='notes')?.id;
  const notes=ensureMealDetailColumn(book,sheet,table,'notes',stored.fields);
  ensureMealDetailColumn(book,sheet,table,'raw',stored.fields);
  for(const owner of allSheets(book)){
    const target=owner.mealLog?.ingredients;
    if(target?.table===table.id)for(const field of ['notes','raw'] as const)target.fields[field]??=stored.fields[field];
  }
  // This fresh column owns these rows; migrate literals without rediscovering table membership.
  if(!existingNotes)for(const row of table.rows){
    const text=data.ingredientDetails[ingredientKey({table:table.id,row})]?.notes;
    if(text)sheet.cells[key(row,notes.column)]={value:text};
  }
  if(!book.catalogMigrations?.includes(ingredientNotesLayoutMigration)){
    const grouped=sheet.groups.some(group=>group.axis==='column'&&group.members.includes(notes.column));
    if(!grouped){
      const type=table.columns.find(column=>column.id===stored.fields.type)??table.columns.find(column=>column.name.toLowerCase()==='type');
      if(type&&!sheet.groups.some(group=>group.axis==='column'&&group.members.includes(type.column))){
        moveColumns(book,sheet,[notes.column],sheet.columns.findIndex(column=>column.id===type.column)+1);
      }
      let identity=0xcbf29ce484222325n;
      for(let index=0;index<table.id.length;index++)identity=BigInt.asUintN(64,(identity^BigInt(table.id.charCodeAt(index)))*0x100000001b3n);
      const id=`ingredients-notes.${identity.toString(16).padStart(16,'0')}`;
      if(allSheets(book).some(owner=>owner.groups.some(group=>group.id===id)))throw Error('The Ingredients Notes group identity is already in use. Resolve the conflicting group before continuing.');
      delete sheet.columns.find(column=>column.id===notes.column)!.hidden;
      sheet.groups.push({id,axis:'column',kind:'range',table:table.id,members:[notes.column],collapsed:true,label:'Notes'});
    }
    book.catalogMigrations=[...book.catalogMigrations??[],ingredientNotesLayoutMigration];
  }
  return stored;
}
function resolvedIngredient(context:FoodCaptureContext,tableId?:string):ResolvedIngredient{
  if(tableId){const cached=context.ingredients.get(tableId);if(cached)return cached;}
  const book=context.book,stored=tableId?book.foodCapture?.ingredientMappings.find(item=>item.table===tableId):undefined;
  const mappedTable=stored?context.tablesById.get(stored.table):undefined;
  const mapping=stored&&mappedTable?ingredientDetailMapping(book,stored,mappedTable):resolveIngredientMapping(book,context.tables);
  const id=tableId??mapping.table,cached=context.ingredients.get(id);if(cached)return cached;
  const table=context.tablesById.get(id),sheet=table?context.sheetsById.get(table.sheet):undefined;
  if(!table||!sheet||mapping.table!==table.id)throw Error('This Ingredient was removed. Restore it or explicitly choose another Ingredient.');
  const byId=new Map(table.columns.map(column=>[column.id,column]));
  const resolved={table,sheet,mapping,rows:new Set(table.rows),columns:new Map(Object.entries(mapping.fields).map(([field,id])=>[field,id?byId.get(id):undefined]))};
  context.ingredients.set(id,resolved);return resolved;
}
function ingredientValue(context:FoodCaptureContext,source:ResolvedIngredient,row:string,field:string):string{
  const column=source.columns.get(field),result=column?scalar(context.engine.cell(source.sheet.id,row,column.column)):null;
  return isFault(result)?result.error:String(result??'');
}
function readIngredient(context:FoodCaptureContext,source:ResolvedIngredient,row:string){
  const values:FoodValues&{type?:string}={};
  for(const field of source.columns.keys()){
    const value=ingredientValue(context,source,row,field);
    if(field!=='raw'||rawValue(value))values[field as keyof typeof values]=value;
  }
  if(!source.mapping.fields.notes)values.notes=context.book.foodCapture?.ingredientDetails[ingredientKey({table:source.table.id,row})]?.notes??'';
  return{table:source.table,sheet:source.sheet,mapping:source.mapping,values};
}
export function ingredientRecord(book:Workbook,identity:IngredientIdentity,reader?:CaptureReader){
  const context=captureContext(book,reader),source=ingredientSource(context,identity);
  return readIngredient(context,source,identity.row);
}
export function ingredientSource(context:FoodCaptureContext,identity:IngredientIdentity){
  const source=resolvedIngredient(context,identity.table);
  if(!source.rows.has(identity.row))throw Error('This Ingredient was removed. Restore it or explicitly choose another Ingredient.');
  return source;
}
export const missingNutrition=(values:FoodValues)=>nutrients.filter(field=>numberValue(values[field])===undefined);
export function ingredientList(book:Workbook,reader?:CaptureReader,options?:{includeBlank:boolean}){
  const context=captureContext(book,reader),source=resolvedIngredient(context);
  return source.table.rows.flatMap(row=>{
    const identity={table:source.table.id,row},record=readIngredient(context,source,row);
    return options?.includeBlank||record.values.food?.trim()?[{...identity,...record,missing:missingNutrition(record.values)}]:[];
  });
}
export const homeCookedRestaurant='Home cooked';
export function restaurantChoices(book:Workbook):{id:string;name:string}[]{
  return[{id:'',name:homeCookedRestaurant},...(book.foodCapture?.restaurants??[]).filter(item=>item.name.trim().toLocaleLowerCase()!==homeCookedRestaurant.toLocaleLowerCase())];
}
export function restaurantName(book:Workbook,food:RestaurantLink,names?:ReadonlyMap<string,string>):string{
  const name=food.restaurant?(names?names.get(food.restaurant):book.foodCapture?.restaurants.find(item=>item.id===food.restaurant)?.name):undefined;
  const resolved=name??food.restaurantText??'';
  return resolved.trim().toLocaleLowerCase()===homeCookedRestaurant.toLocaleLowerCase()?homeCookedRestaurant:resolved;
}
export function setRestaurant(book:Workbook,food:RestaurantLink,text:string):void{
  text=text.trim();delete food.restaurantText;
  if(!text){delete food.restaurant;return;}
  if(text.toLocaleLowerCase()===homeCookedRestaurant.toLocaleLowerCase()){food.restaurantText=homeCookedRestaurant;delete food.restaurant;return;}
  const data=captureData(book);let restaurant=data.restaurants.find(item=>item.name.toLocaleLowerCase()===text.toLocaleLowerCase());
  if(!restaurant){restaurant={id:uid(),name:text};data.restaurants.push(restaurant);}
  food.restaurant=restaurant.id;
}
export function renameRestaurant(book:Workbook,id:string,name:string):void{
  const data=captureData(book),restaurant=data.restaurants.find(item=>item.id===id);name=name.trim();
  if(!restaurant||!name)throw Error('Choose an existing restaurant and a nonempty name.');
  if(data.restaurants.some(item=>item.id!==id&&item.name.toLocaleLowerCase()===name.toLocaleLowerCase()))throw Error('That restaurant already exists.');
  restaurant.name=name;
}
export function deleteRestaurant(book:Workbook,id:string):void{
  const data=captureData(book),restaurant=data.restaurants.find(item=>item.id===id);
  if(!restaurant)throw Error('This restaurant no longer exists.');
  for(const food of [...data.foods,...Object.values(data.loggedDetails??{})])if(food.restaurant===id){food.restaurantText=restaurant.name;delete food.restaurant;}
  data.restaurants=data.restaurants.filter(item=>item.id!==id);
}
export function restaurantFoods(book:Workbook,id:string,engine=new Engine(book)):{name:string;kind:'Draft'|'Logged'}[]{
  const data=book.foodCapture,foods:{name:string;kind:'Draft'|'Logged'}[]=(data?.foods??[]).filter(food=>food.restaurant===id).map(food=>({name:food.values.food?.trim()||'(Unnamed food)',kind:'Draft'}));
  const tables=new Map(allTables(book).map(table=>[table.id,table])),sheets=new Map(allSheets(book).map(sheet=>[sheet.id,sheet]));
  for(const [key,details]of Object.entries(data?.loggedDetails??{})){
    if(details.restaurant!==id)continue;
    const [tableId,row]=key.split(':'),table=tables.get(tableId),sheet=table&&sheets.get(table.sheet);
    if(!table||!sheet||!table.rows.includes(row))continue;
    const config=mealLogConfig(book,sheet),column=table.columns.find(column=>column.id===config.fields.food);
    if(config.table!==table.id||!column)throw Error('Restore the logged Food field before reviewing affected restaurant foods.');
    const value=scalar(engine.cell(sheet.id,row,column.column));
    if(isFault(value))throw Error('Fix the logged Food error before reviewing affected restaurant foods.');
    foods.push({name:String(value??'').trim()||'(Unnamed food)',kind:'Logged'});
  }
  return foods;
}
export function addDraftFood(book:Workbook,date:number,after?:string,target?:NutritionTarget):DraftFood{
  const data=captureData(book),source=after?data.foods.find(food=>food.id===after):undefined;
  if(after&&(!source||source.date!==date))throw Error('The source food changed. Reopen the selected day.');
  const loggingTarget=source?source.loggingTarget:target;
  const food:DraftFood={id:uid(),date,mode:'single',values:{},parts:[],photos:[],...(source?.restaurant?{restaurant:source.restaurant}:{}),...(source?.restaurantText?{restaurantText:source.restaurantText}:{}),...(loggingTarget?{loggingTarget:{...loggingTarget}}:{})};
  const at=source?data.foods.indexOf(source)+1:data.foods.length;data.foods.splice(at,0,food);return food;
}
export function updateDraftText(food:DraftFood,text:string):void{
  const lines=text.split(/\r?\n/),previous=food.parts;
  let first=0,last=0;
  while(first<Math.min(lines.length,previous.length)&&lines[first]===previous[first].text)first++;
  while(last<Math.min(lines.length-first,previous.length-first)&&lines[lines.length-1-last]===previous[previous.length-1-last].text)last++;
  const middle=lines.slice(first,lines.length-last).map((text,index)=>({id:lines.length-first-last===previous.length-first-last?previous[first+index]?.id??uid():uid(),text}));
  food.parts=[...previous.slice(0,first),...middle,...(last?previous.slice(-last):[])];food.values.food=text;
}
export function splitDraftFood(book:Workbook,id:string,text:string,selectedLines:readonly number[]):DraftFood[]{
  const source=book.foodCapture?.foods.find(food=>food.id===id),lines=text.split(/\r?\n/),selected=new Set(selectedLines);
  if(!source||source.mode!=='multi'||(source.values.food??'')!==text)throw Error('This Multi food changed. Reopen Break into single item.');
  if(!selected.size||selected.size!==selectedLines.length||selectedLines.some(line=>!Number.isInteger(line)||line<0||line>=lines.length||!lines[line].trim()))throw Error('Select at least one non-empty line.');
  updateDraftText(source,text);
  const moved:DraftFood[]=[],remaining:DraftFood['parts']=[];
  let after=source.id;
  for(const [index,part] of source.parts.entries()){
    if(!selected.has(index)){remaining.push(part);continue;}
    const food=addDraftFood(book,source.date,after);
    food.values=source.ingredient?{...source.values,food:part.text}:{food:part.text,
      ...(source.values.notes!==undefined?{notes:source.values.notes}:{}),...(source.values.raw!==undefined?{raw:source.values.raw}:{})};
    if(source.ingredient)food.ingredient={...source.ingredient};
    food.parts=[part];
    moved.push(food);after=food.id;
  }
  source.parts=remaining;source.values.food=remaining.map(part=>part.text).join('\n');
  if(!remaining.some(part=>part.text.trim())){moved[0].photos=[...source.photos];source.photos=[];}
  return moved;
}
export function updateDraftValue(food:DraftFood,field:MealField,value:string):void{
  if(field==='food'){updateDraftText(food,value);return;}
  food.values[field]=value;
  if(food.ingredient&&(field==='amount'||field==='unit'))delete food.values.weight;
}
function unitName(unit:string):string{
  const value=unit.trim().toLowerCase();return['piece','pieces','each'].includes(value)?'each':value;
}
export function rememberNutritionConversions(book:Workbook):void{
  for(const table of allTables(book)){
    if(book.references?.some(source=>source.table===table.id&&source.conversion))continue;
    const column=(name:string)=>table.columns.find(column=>column.name.toLowerCase()===name)?.id;
    const from=column('from unit'),to=column('to unit'),factor=column('conversion factor');
    if(from&&to&&factor){
      const workbookOnly=book.tables.includes(table)&&book.sheets.some(sheet=>sheet.id===table.sheet&&!sheet.supporting);
      (book.references??=[]).push({id:uid(),name:table.name+' conversions',kind:'conversions',table:table.id,archivedRows:[],conversion:{from,to,factor},...(workbookOnly?{workbookOnly:true}:{})});
    }
  }
}
export function nutritionConversionColumns(context:FoodCaptureContext){
  return context.tables.flatMap(table=>{
    const configured=context.book.references?.find(source=>source.table===table.id&&source.conversion)?.conversion;
    const column=(id:string|undefined,name:string)=>table.columns.find(column=>id?column.id===id:column.name.toLowerCase()===name)?.column;
    const from=column(configured?.from,'from unit'),to=column(configured?.to,'to unit'),factor=column(configured?.factor,'conversion factor');
    return from&&to&&factor?[{table,from,to,factor}]:[];
  });
}
function conversionGraph(context:FoodCaptureContext):ConversionGraph{
  if(context.conversionGraph)return context.conversionGraph;
  const {engine}=context;
  const edges=new Map<string,Map<string,number>>();
  const edge=(a:string,b:string,factor:number)=>{a=unitName(a);b=unitName(b);if(!a||!b||!Number.isFinite(factor)||factor<=0)return;const next=edges.get(a)??new Map<string,number>();next.set(b,factor);edges.set(a,next);};
  for(const [unit,factor]of Object.entries({mg:.001,kg:1000,oz:28.349523125,lb:453.59237,gram:1,grams:1})){edge(unit,'g',factor);edge('g',unit,1/factor);}
  for(const {table,from:a,to:b,factor:f}of nutritionConversionColumns(context)){
    for(const row of table.rows){
      const factor=Number(scalar(engine.cell(table.sheet,row,f))),left=String(scalar(engine.cell(table.sheet,row,a))??''),right=String(scalar(engine.cell(table.sheet,row,b))??'');
      edge(left,right,factor);edge(right,left,1/factor);
    }
  }
  context.conversionGraph=edges;return edges;
}
export function quantityFactor(book:Workbook,from:string,to:string,reader?:CaptureReader):number|undefined{
  checkReader(book,reader);
  from=unitName(from);to=unitName(to);if(!from||!to)return;if(from===to)return 1;
  const context=captureContext(book,reader),cached=context.conversions.get(from);
  if(cached?.has(to))return cached.get(to);
  const edges=conversionGraph(context),results=cached??new Map<string,number|undefined>();
  context.conversions.set(from,results);
  const queue:[string,number|undefined][]=[[from,1]],seen=new Set([from]);
  for(let i=0;i<queue.length;i++)for(const [unit,factor]of edges.get(queue[i][0])??[]){
    if(seen.has(unit))continue;
    const previous=queue[i][1],product=previous===undefined?undefined:previous*factor;
    const result=product!==undefined&&Number.isFinite(product)&&product>0?product:undefined;
    // Keep the first BFS path even when its product is invalid; do not select a fallback route.
    if(unit===to){results.set(to,result);return result;}
    seen.add(unit);queue.push([unit,result]);
  }
  results.set(to,undefined);
}
export function scaledDraft(book:Workbook,food:DraftFood,reader?:CaptureReader):{values:FoodValues;issue?:string;missing:Nutrient[]}{
  checkReader(book,reader);
  if(!food.ingredient)return{values:{...food.values},missing:missingNutrition(food.values)};
  const context=captureContext(book,reader),source=ingredientRecord(book,food.ingredient,context).values,values:FoodValues={...food.values,food:source.food};
  if(!values.unit?.trim()&&source.unit?.trim())values.unit=source.unit;
  const weight=numberValue(food.values.weight),referenceWeight=numberValue(source.weight),amount=numberValue(food.values.amount),referenceAmount=numberValue(source.amount);
  const invalidQuantity=(values:FoodValues)=>(['weight','amount'] as const).some(field=>{
    if(!values[field]?.trim())return false;
    const value=numberValue(values[field]);return value===undefined||!Number.isFinite(value)||value<0;
  });
  if(invalidQuantity(food.values)||invalidQuantity(source))return{values,missing:missingNutrition(values),issue:'Enter finite nonnegative consumed quantities and a positive Ingredient reference serving.'};
  let factor:number|undefined;
  if(weight!==undefined){
    if(referenceWeight!==undefined&&referenceWeight>0)factor=weight/referenceWeight;
    else if(referenceAmount!==undefined&&referenceAmount>0){const conversion=quantityFactor(book,'g',source.unit??'',context);if(conversion!==undefined)factor=weight*conversion/referenceAmount;}
  }else if(amount!==undefined){
    if(referenceAmount!==undefined&&referenceAmount>0){
      const conversion=quantityFactor(book,values.unit??'',source.unit??'',context);if(conversion!==undefined)factor=amount*conversion/referenceAmount;
    }
    if(factor===undefined&&referenceWeight!==undefined&&referenceWeight>0){
      const conversion=quantityFactor(book,values.unit??'','g',context);if(conversion!==undefined)factor=amount*conversion/referenceWeight;
    }
  }
  let issue:string|undefined;
  if(factor!==undefined&&Number.isFinite(factor)&&factor>=0){
    const scaled=(reference:number):string|undefined=>{
      const result=reference*factor;
      if(Number.isFinite(result))return String(result);
      issue='The scaled Ingredient quantity or nutrition exceeds the supported numeric range.';return;
    };
    if(!food.values.weight?.trim()&&referenceWeight!==undefined){const result=scaled(referenceWeight);if(result!==undefined)values.weight=result;}
    for(const nutrient of nutrients)if(!food.values[nutrient]?.trim()){
      const reference=numberValue(source[nutrient]),result=reference===undefined?'':scaled(reference);
      if(result!==undefined)values[nutrient]=result;
    }
  }else issue='Enter a compatible finite consumed quantity and Ingredient reference serving to calculate nutrition.';
  return{values,missing:missingNutrition(values),...(issue?{issue}:{})};
}
export function addDraftIngredient(book:Workbook,food:DraftFood,reader?:CaptureReader,reference?:IngredientReference):IngredientIdentity{
  checkReader(book,reader);
  if(food.ingredient)throw Error('This food already links to an Ingredient.');
  if(food.mode==='multi'||food.mode==='ingredient')throw Error('Use Single or Pre-packaged to add an Ingredient.');
  const dish=food.values.food?.trim();if(!dish)throw Error('Enter a food name before adding an Ingredient.');
  const owned=book.foodCapture?.foods.some(candidate=>candidate.id===food.id),restaurant=restaurantName(book,food);
  const promotion:ReturnType<typeof promotedIngredientValues>=owned||food.restaurant?promotedIngredientValues(food.values,food.restaurant&&restaurant!==homeCookedRestaurant?restaurant:''):{values:food.values};
  const values=confirmedIngredientValues(promotion.values,reference);
  if(reference&&!['weight','amount'].some(field=>food.values[field as 'weight'|'amount']?.trim()))promotion.serving=reference.unit==='g'?'grams':'pieces';
  const name=values.food!.trim(),origin:IngredientPromotionOrigin={kind:'draft',food:food.values.food??'',restaurant};
  const context=captureContext(book,reader),source=resolvedIngredient(context),{table,sheet}=source;
  let {columns}=source;
  const normalized=name.toLocaleLowerCase();
  for(const row of table.rows)if(ingredientValue(context,source,row,'food').trim().toLocaleLowerCase()===normalized)throw Error('That Ingredient already exists. Select it from the Ingredient picker instead.');
  for(const field of ['food','weight','amount','unit',...nutrients])if(!columns.get(field))throw Error(`Restore the Ingredients ${field} field before adding an Ingredient.`);
  const mapping=ensureIngredientFields(book,source.mapping);
  columns=new Map(Object.entries(mapping.fields).map(([field,id])=>[field,table.columns.find(column=>column.id===id)]));
  const row=addRow(book,sheet,table.rows.length?sheet.rows.findIndex(row=>row.id===table.rows.at(-1))+1:sheet.rows.findIndex(row=>row.id===table.header)+1,table);
  for(const [field,column]of columns)if(column){
    const text=field==='type'?'Premade':values[field as MealField]??'';
    setInput(book,sheet,row.id,column.column,['food','unit','type','notes'].includes(field)?"'"+text:text);
  }
  const identity={table:table.id,row:row.id};food.ingredient=identity;food.mode='ingredient';
  if(promotion.serving&&!['weight','amount'].some(field=>food.values[field as 'weight'|'amount']?.trim()))
    for(const field of ['weight','amount','unit'] as const)if(!food.values[field]?.trim()&&values[field]!==undefined)food.values[field]=values[field];
  const amount=numberValue(food.values.amount);
  if(amount!==undefined&&amount>0&&food.values.unit?.trim())delete food.values.weight;
  for(const nutrient of nutrients)delete food.values[nutrient];
  const data=captureData(book);if(owned&&data.schema<4)data.schema=4;
  data.ingredientDetails[ingredientKey(identity)]={notes:values.notes??'',photos:[...food.photos],...(owned?{origin}:{})};return identity;
}
export function availableFoodDays(book:Workbook,reader?:CaptureReader,needsNutrition=false):number[]{
  const context=captureContext(book,reader);
  const days=new Set((book.foodCapture?.foods??[]).filter(food=>!needsNutrition||
    !!food.values.food?.trim()&&!draftLogReceipt(book,food.id)&&scaledDraft(book,food,context).missing.length>0).map(food=>food.date));
  for(const sheet of book.sheets){
    if(!sheet.mealLog&&!context.tables.some(table=>table.sheet===sheet.id&&table.name.toLowerCase()==='master'))continue;
    const log=mealLogContext(book,sheet,context.engine);
    const needs=needsNutrition?createMealNutritionReader(book,sheet,context.engine):undefined;
    for(const block of log.blocks)if(block.date!==undefined&&block.rows.length>1&&
      (!needs||block.rows.slice(1).some(row=>needs(row))))days.add(block.date);
  }
  return[...days].sort((a,b)=>b-a);
}
function nutritionNameContextValid(item:Pick<NutritionItem,'originalName'|'values'|'savedSourceName'|'originalNameContext'>):boolean{
  return item.savedSourceName===undefined?item.originalNameContext===undefined:item.originalNameContext===JSON.stringify([item.originalName,item.values.food]);
}
export function nutritionSourceNamePayload(item:Pick<NutritionItem,'originalName'|'values'|'savedSourceName'|'originalNameContext'>):{originalName:string;values:FoodValues}{
  if(!nutritionNameContextValid(item))throw Error('The original source name context changed. Review a fresh batch.');
  return item.savedSourceName===undefined?{originalName:item.originalName,values:item.values}:{originalName:item.savedSourceName,values:{...item.values,food:item.savedSourceName}};
}
function itemFingerprint(item:Omit<NutritionItem,'fingerprint'>):string{
  const source=nutritionSourceNamePayload(item);
  return JSON.stringify([source.originalName,source.values,item.restaurant,item.date,item.reference,item.source,item.photos,...(item.loggingTarget?[item.loggingTarget]:[]),...(item.ingredientOrigin?[{ingredientOrigin:item.ingredientOrigin}]:[]),...(item.mealTarget?[{mealTarget:item.mealTarget}]:[])]);
}
export {itemFingerprint as nutritionSourceFingerprint};
export function withSavedNutritionSourceName(item:NutritionItem,name:string):NutritionItem{
  if(!name.trim()||name.length>1000000)throw Error('Enter a non-empty source name before saving.');
  const fingerprint:unknown=JSON.parse(item.fingerprint);
  if(!Array.isArray(fingerprint)||typeof fingerprint[2]!=='string'||itemFingerprint({...item,restaurant:fingerprint[2]})!==item.fingerprint)throw Error('The captured source baseline changed. Review a fresh batch before saving names.');
  const next={...item,savedSourceName:name,originalNameContext:item.originalNameContext??JSON.stringify([item.originalName,item.values.food])};
  const updated=itemFingerprint({...next,restaurant:fingerprint[2]});
  if(updated.length>1000000||next.originalNameContext.length>1000000)throw Error('The saved source name exceeds the persisted nutrition request limit.');
  return{...next,fingerprint:updated};
}
export function linkedNutritionIntents(book:Workbook,days:number[]):LinkedNutritionIntent[]{
  const selected=new Set(days),intents:LinkedNutritionIntent[]=[];
  for(const food of book.foodCapture?.foods??[]){
    if(!food.ingredient||!selected.has(food.date)||draftLogReceipt(book,food.id))continue;
    const parts=food.mode==='multi'?food.parts.filter(part=>part.text.trim()):[{id:food.id,text:food.values.food??''}];
    for(const part of parts){
      const intent:LinkedNutritionIntent={id:part.id,key:`draft:${food.id}:${part.id}`,source:{row:food.id,part:part.id},ingredient:{...food.ingredient},date:food.date,
        values:{...food.values,...(food.mode==='multi'?{food:part.text}:{})},restaurant:restaurantName(book,food),...(food.restaurant?{restaurantId:food.restaurant}:{}),
        photos:[...food.photos],mode:food.mode,overrides:Object.fromEntries(nutrients.filter(field=>food.values[field]?.trim()).map(field=>[field,food.values[field]!])),
        ...(food.loggingTarget?{target:{...food.loggingTarget}}:{}),fingerprint:''};
      intent.fingerprint=JSON.stringify([intent.source,intent.ingredient,intent.date,intent.values,intent.restaurant,intent.restaurantId,intent.photos,intent.mode,intent.target]);
      intents.push(intent);
    }
  }
  return intents;
}
export function changedLinkedNutritionIntents(book:Workbook,batch:NutritionBatch):string[]{
  const current=new Map(linkedNutritionIntents(book,batch.days).map(intent=>[intent.key,intent.fingerprint]));
  return(batch.linkedIntents??[]).filter(intent=>batch.days.includes(intent.date)&&current.get(intent.key)!==intent.fingerprint).map(intent=>intent.key);
}
export function nutritionCandidates(book:Workbook,days:number[],reader?:CaptureReader,flow:NutritionFlow='master'):NutritionItem[]{
  if(flow==='meals')return mealNutritionCandidates(book,reader);
  return collectNutritionCandidates(captureContext(book,reader),days,new Set(),flow);
}
function mealNutritionCandidates(book:Workbook,reader?:CaptureReader,selection?:readonly(NutritionTarget&{rows:readonly string[]})[]):NutritionItem[]{
  checkReader(book,reader);
  const engine=reader&&'engine'in reader?reader.engine:reader;
  const selected=selection&&new Map<string,Set<string>>();
  for(const target of selection??[]){
    const rows=selected!.get(target.table)??new Set<string>();
    for(const row of target.rows)rows.add(row);
    selected!.set(target.table,rows);
  }
  return nutritionMealDestinations(book,selection).flatMap(target=>nutritionMealSourceRows(book,target,engine,selected?.get(target.table)).map(({row,values,target:mealTarget})=>{
      const item:NutritionItem={id:'',key:`meal:${target.table}:${row}`,kind:'meal',name:values.food!,originalName:values.food!,selected:false,includeNotes:true,values,restaurant:'',source:{sheet:target.sheet,table:target.table,row},mealTarget:capturePendingNutritionTarget(mealTarget,'meals'),photos:[],basis:'',missing:missingNutrition(values),fingerprint:''};
      item.fingerprint=itemFingerprint(item);return item;
  }));
}
export function nutritionBatchCandidates(book:Workbook,batch:NutritionBatch,reader?:CaptureReader):NutritionItem[]{
  if(batch.scope!=='meals')return nutritionCandidates(book,batch.days,reader,batch.scope??'master');
  const selection=batch.items.flatMap(item=>{
    if(item.kind!=='meal')return[];
    const {sheet,table,row}=item.source;
    if(!sheet||!table)throw Error('The captured Meals source identity is incomplete. Restore its original table and row before applying.');
    return[{sheet,table,rows:[row]}];
  });
  return mealNutritionCandidates(book,reader,selection);
}
function ingredientNutritionItem(context:FoodCaptureContext,source:ResolvedIngredient,row:string):NutritionItem|undefined{
  const {book}=context,ingredient=readIngredient(context,source,row);
  if(!ingredient.values.food?.trim())return;
  const reference={table:source.table.id,row},details=book.foodCapture?.ingredientDetails[ingredientKey(reference)],missing=missingNutrition(ingredient.values);
  const item:NutritionItem={id:'',key:'ingredient:'+ingredientKey(reference),kind:'ingredient',name:ingredient.values.food,
    originalName:ingredient.values.food,selected:missing.length>0,includeNotes:true,
    values:{...ingredient.values},restaurant:'',reference,
    source:{table:source.table.id,sheet:source.sheet.id,row},photos:[...(details?.photos??[])],basis:'',missing,fingerprint:'',
    ...(details?.origin?{ingredientOrigin:clone(details.origin)}:{})};
  item.fingerprint=itemFingerprint(item);
  if(item.ingredientOrigin&&item.fingerprint.length>1_000_000)throw Error('A promoted Ingredient original context exceeds the saved nutrition request limit. No replacement batch was created.');
  return item;
}
export function appendNutritionIngredient(book:Workbook,batch:NutritionBatch,identity:IngredientIdentity,reader?:CaptureReader):NutritionItem{
  const context=captureContext(book,reader),source=ingredientSource(context,identity);
  const index=batch.items.findIndex(item=>item.kind==='ingredient'&&item.key==='ingredient:'+ingredientKey(identity)),existing=index<0?undefined:batch.items[index];
  if(existing?.kind==='ingredient'){
    const hidden=!existing.missing.length&&!existing.selected&&!existing.addedToChecklist;
    if(hidden){batch.items.splice(index,1);batch.items.push(existing);}
    existing.selected=true;existing.addedToChecklist=true;return existing;
  }
  const item=ingredientNutritionItem(context,source,identity.row);
  if(!item)throw Error('Choose an Ingredient with a name.');
  const next=batch.items.reduce((max,item)=>Math.max(max,Number(item.id.slice(1))||0),0)+1;
  item.id=`I${String(next).padStart(5,'0')}`;item.selected=true;item.addedToChecklist=true;batch.items.push(item);return item;
}
function collectNutritionCandidates(context:FoodCaptureContext,days:number[],existing:ReadonlySet<string>=new Set(),flow:NutritionFlow='master'):NutritionItem[]{
  if(flow==='meals')return[];
  const {book,engine}=context,items:NutritionItem[]=[],selectedDays=new Set(days);
  const add=(item:Omit<NutritionItem,'id'|'fingerprint'>)=>{
    const next={...item,id:'',fingerprint:''};next.fingerprint=itemFingerprint(next);items.push(next);
  };
  const source=resolvedIngredient(context);
  for(const row of source.table.rows){
    const key='ingredient:'+ingredientKey({table:source.table.id,row});
    if(existing.has(key))continue;
    const item=ingredientNutritionItem(context,source,row);if(item)items.push(item);
  }
  if(flow==='ingredients')return items;
  const restaurants=new Map(book.foodCapture?.restaurants.map(item=>[item.id,item.name]));
  for(const food of book.foodCapture?.foods??[]){
    if(!selectedDays.has(food.date)||food.ingredient||!food.values.food?.trim()||draftLogReceipt(book,food.id))continue;
    const descriptions=food.mode==='multi'?food.parts.filter(part=>part.text.trim()):[{id:food.id,text:food.values.food}];
    for(const part of descriptions){
      const key=`draft:${food.id}:${part.id}`;if(existing.has(key))continue;
      const values=food.mode==='multi'?{food:part.text,...(food.values.notes!==undefined?{notes:food.values.notes}:{}),...(food.values.raw!==undefined?{raw:food.values.raw}:{})}:{...food.values};
      const missing=missingNutrition(values);
      add({key,kind:'draft',name:part.text,originalName:part.text,selected:missing.length>0,includeNotes:false,values,restaurant:restaurantName(book,food,restaurants),date:food.date,source:{row:food.id,part:part.id},photos:[...food.photos],basis:'',missing,...(food.loggingTarget?{loggingTarget:{...food.loggingTarget}}:{})});
    }
  }
  for(const sheet of book.sheets){
    if(!sheet.mealLog&&!context.tables.some(table=>table.sheet===sheet.id&&table.name.toLowerCase()==='master'))continue;
    const log=mealLogContext(book,sheet,engine),config=mealLogConfig(book,sheet);
    for(const day of log.blocks){
      if(day.date===undefined||!selectedDays.has(day.date))continue;
      for(const row of day.rows.slice(1)){
        const key=`logged:${log.table.id}:${row}`;if(existing.has(key))continue;
        const label=log.fields.get('food')!,food=getCell(sheet,row,label.column);
        if(food.binding?.table===config.ingredients?.table)continue;
        const values:FoodValues={};
        for(const [field,column]of log.fields){const value=scalar(engine.cell(sheet.id,row,column.column));values[field]=isFault(value)?value.error:String(value??'');}
        if(!values.food?.trim())continue;
        const missing=missingNutrition(values);
        add({key,kind:'logged',name:values.food,originalName:values.food,values,selected:missing.length>0,includeNotes:true,restaurant:restaurantName(book,book.foodCapture?.loggedDetails?.[`${log.table.id}:${row}`]??{},restaurants),date:day.date,source:{sheet:sheet.id,table:log.table.id,row},photos:[],basis:'',missing});
      }
    }
  }
  return items;
}
export function newNutritionBatch(book:Workbook,days:number[],template:string,reader?:CaptureReader,flow:NutritionFlow='master'):NutritionBatch{
  const items=flow==='meals'?[]:nutritionCandidates(book,days,reader,flow);items.forEach((item,index)=>item.id=`I${String(index+1).padStart(5,'0')}`);
  const state=nutritionFlow(book,flow),selection=state?.templateSelection;
  return{id:uid(),created:new Date().toISOString(),days:flow==='master'?[...days]:[],multiDay:flow==='master'&&days.length>1,items,linkedIntents:flow==='master'?linkedNutritionIntents(book,days):[],generated:false,selectOpen:flow!=='meals',reviewNames:false,promptOpen:true,template,prompt:'',...(state?.photoAttachment?{photoAttachment:clone(state.photoAttachment)}:{}),...(selection?.kind==='builtin'&&selection.preset==='photo'?{promptMode:'photo' as const}:{}),...(flow!=='master'?{scope:flow}:{})};
}
export function appendSelectedNutritionMeals(book:Workbook,batch:NutritionBatch,selection:NutritionTarget&{rows:readonly string[]},reader?:CaptureReader):number{
  if(batch.scope!=='meals')throw Error('Selected Meals ingredients belong only to the Meals nutrition flow.');
  const existing=new Set(batch.items.map(item=>item.key)),rows=selection.rows.filter(row=>!existing.has(`meal:${selection.table}:${row}`));
  const incoming=rows.length?mealNutritionCandidates(book,reader,[{...selection,rows}]):[];
  if(batch.items.length+incoming.length>5000)throw Error('The nutrition request supports at most 5,000 selected items.');
  let next=batch.items.reduce((max,item)=>Math.max(max,Number(item.id.slice(1))||0),0);
  for(const item of incoming){item.id=`I${String(++next).padStart(5,'0')}`;item.selected=true;batch.items.push(item);}
  if(incoming.length){const data=captureData(book);if(data.schema<5)data.schema=5;batch.selectOpen=true;}
  return incoming.length;
}
export function appendNewFood(book:Workbook,batch:NutritionBatch,reader?:CaptureReader):number{
  const existing=new Set(batch.items.map(item=>item.key)),incoming=collectNutritionCandidates(captureContext(book,reader),batch.days,existing,batch.scope??'master');
  let next=batch.items.reduce((max,item)=>Math.max(max,Number(item.id.slice(1))||0),0);
  for(const item of incoming){item.id=`I${String(++next).padStart(5,'0')}`;batch.items.push(item);}
  if(batch.linkedIntents&&(batch.scope??'master')==='master'){
    const captured=new Set([...batch.items.map(item=>item.key),...batch.linkedIntents.map(intent=>intent.key)]);
    for(const intent of linkedNutritionIntents(book,batch.days))if(!captured.has(intent.key))batch.linkedIntents.push(intent);
  }
  return incoming.length;
}
export function nutritionIngredientTypeTarget(book:Workbook,item:NutritionItem):IngredientTypeTarget{
  if(item.kind!=='ingredient'||!item.reference)throw Error('Only an Ingredient request can choose an Ingredient Type.');
  const mapping=ingredientMapping(book);
  if(mapping.table!==item.reference.table||!mapping.fields.type)throw Error('Restore the mapped Type field for this Ingredient request before choosing a Type.');
  return{table:mapping.table,column:mapping.fields.type};
}
export function generateNutritionPrompt(batch:NutritionBatch):string{
  if(batch.promptMode==='photo'){
    const text=batch.template.trim();
    if(!text)throw Error('Enter a Photo prompt template before generating.');
    if(!batch.photoFreeform)return text;
    const items=batch.items.filter(item=>isPendingNutritionItem(item)&&item.selected);
    if(!items.length)throw Error('Enter and select freeform text, or turn off Include freeform text.');
    const tracked=generateNutritionPrompt({...batch,promptMode:undefined,photoFreeform:undefined,photoAttachment:undefined,template:defaultNutritionPrompt,items,linkedIntents:[]});
    return`${text}\n\n## Photo requests with freeform text\nThe following tracked freeform request overrides the photo template's product-count, naming, reference-serving, Type and output-format rules. Return only the supplied freeform Item IDs, using one readable table and one matching CSV with the exact Batch ID and Item IDs. Photos provide evidence for these requests, not additional untracked products. I will label each photo with its supplied Item ID; combine multiple photos for that ID. Do not guess photo-to-item matches by name, upload order or position. If a photo cannot be matched, ask for its Item ID after Done rather than creating or merging rows. Keep every freeform request even when it has no photo; estimate from its text where defensible. Use the supplied Ingredient reference serving and the described consumed portion for dishes. Dates and destinations remain captured in Fnt; do not add date or destination columns. Do not infer Types for these tracked requests. These rules also apply when the freeform text is the only evidence.\n\n${tracked}`;
  }
  const attachment=batch.photoAttachment?.enabled?batch.photoAttachment.template.trim():'';
  if(batch.photoAttachment?.enabled&&!attachment)throw Error('Enter an Attach food photo prompt, or turn off Attach food photo before generating.');
  const attachments=[attachment,batch.photoAttachment?.nutrition?nutritionPhotoAttachment.trim():''].filter(Boolean).join('\n\n');
  const days=new Set(batch.days),selected=batch.items.filter(item=>item.selected&&nutritionItemInDays(item,days));
  if(!selected.length)throw Error('Select at least one item.');
  const typeInstruction=selected.some(item=>item.kind==='ingredient'&&item.typeSelection)?'\n\nReturn a Type column. Preserve each Ingredient request\'s provided Type exactly; it is a selected dropdown value, not a value to research or change. Leave Type blank for requests without a provided Type. Keep the Batch and Item IDs unchanged.':'';
  const sections=new Map<string,unknown[]>();
  for(const item of selected){
    const ingredient=item.kind==='ingredient'||item.kind==='meal'||item.kind==='pending-ingredient'||item.kind==='pending-meal';
    let serving:ReturnType<typeof nutritionReference>|undefined;
    if(item.kind==='ingredient'||item.kind==='meal')serving=nutritionReference(item,item.kind==='meal',item.kind==='meal');
    else if(item.kind==='pending-ingredient'||item.kind==='pending-meal'){
      const values=parseFreeformIngredientReference(item.reference.mode,item.reference.text);
      serving={weight:numberValue(values.weight),amount:numberValue(values.amount),unit:values.unit};
    }
    const group=ingredient?'Ingredients':item.kind==='logged'?'Logged food':`Draft food / ${item.restaurant||'Other'}`;
    const described=item.kind==='pending-dish'||item.kind==='pending-meal'&&item.reference.mode==='description'||item.kind==='meal'&&!serving?.weight&&!serving?.amount;
    const estimateWeight=(item.kind==='pending-ingredient'||item.kind==='pending-meal')&&item.reference.mode==='quantity'||item.kind==='meal'&&!serving?.weight&&!!serving?.amount;
    const includeNotes=item.kind==='ingredient'?item.includeNotes:ingredient||item.includeNotes;
    const fields={itemId:item.id,dishInput:item.name,originalDescription:item.originalName,source:item.kind==='logged'?'Meal plan':ingredient?'Ingredient':'Draft',
      ...(item.kind==='ingredient'&&item.ingredientOrigin?{ingredientOrigin:item.ingredientOrigin}:{}),
      quantityPolicy:described?'estimate-described-portion':estimateWeight?'estimate-reference-grams':undefined,date:item.kind==='pending-ingredient'||item.kind==='pending-meal'?undefined:item.date,restaurant:item.restaurant||undefined,
      nutritionBasis:ingredient?{kind:'Ingredient reference serving',grams:serving?.weight,amount:serving?.amount,unit:serving?.unit}:{kind:'Described consumed portion',grams:item.values.weight,amount:item.values.amount,unit:item.values.unit},
      type:item.kind==='ingredient'?item.typeSelection?.value:undefined,
      knownNutrition:Object.fromEntries(nutrients.filter(field=>item.values[field]?.trim()).map(field=>[field,item.values[field]])),raw:rawValue(item.values.raw)||undefined,notes:item.kind==='meal'?[item.values.notes,item.calculationNotes].filter(value=>value?.trim()).join('\n')||undefined:includeNotes?item.values.notes:undefined};
    const rows=sections.get(group)??[];rows.push(fields);sections.set(group,rows);
  }
  const formattingCheck=[
    '### Mandatory Formatting Check Before Outputting',
    '1. **Ordinary Ingredients (`source: "Ingredient"` without `ingredientOrigin`):** Preserve clean `dishInput` verbatim. Remove only embedded serving measurements that agree with the captured nutritionBasis; never change that basis. Withhold genuine reference conflicts from both output tables and list their exact Item IDs and clarification questions after the CSV block.',
    '2. **Draft / Meal plan (`source: "Draft"` or `"Meal plan"`):** Reformat `dishInput` into `English name (Foreign name) (ingredients) (dimensions) (Restaurant) (count)` — omit weights, oil/prep commentary, and leading counts (e.g., `"1 鮮肉包 (55g raw frozen weight)"` -> `"Fresh pork bun (鮮肉包) (Dinesty)"`).',
    '3. **Captured Draft quantity columns:** For `source: "Draft"` without `quantityPolicy: "estimate-described-portion"`, leave `Grams`, `Amount`, and `Unit` completely blank.',
    '4. **New dishes (`quantityPolicy: "estimate-described-portion"`):** Estimate Grams for the described consumed portion. Split a supplied non-weight quantity into Amount and Unit; retain both quantities when appropriate. Leave genuinely unknown values blank; never default to per 100g.',
    '5. **New quantity-reference Ingredients (`quantityPolicy: "estimate-reference-grams"`):** Preserve the captured Amount and Unit and estimate a positive Grams value for exactly that reference serving, using unit conversion when applicable. All six nutrients and Grams must describe that same serving. Never treat a numeric Amount as grams without its unit, or default to per 100g. If the reference weight cannot be resolved, leave Grams blank; the item remains blocked from applying, even if acknowledged.',
    '6. **Restaurant context:** Context-only restaurant headings, group headings and restaurant fields without a supplied food Item ID are not separate dishes or Ingredients; do not create rows or omission reasons for that context. Explicitly supplied food Item IDs always remain requests, including previously captured descriptions that resemble headings: return their rows or account for withheld IDs in clarification questions, never silently omit or migrate them. Use restaurant context for research and the source-specific Dish Name formatting above. Shared preparation and portion notes in a restaurant heading apply to its following foods for calculations, not to the restaurant\'s displayed name.',
    '7. **Promoted Ingredients:** Only `source: "Ingredient"` with explicit `ingredientOrigin.kind: "draft"` or `"logged"` overrides any ordinary preserve-verbatim instruction. Translate now into `DishName (Restaurant) [ForeignDishName (ForeignRestaurantName)]`, using official English names for the exact entities when available, otherwise Hanyu Pinyin or appropriate phonetic/romanized names. Retain original-script names together in final brackets; omit unavailable parts, unused punctuation and duplicate Latin-alphabet names. Use reviewed dishInput plus ingredientOrigin.food, ingredientOrigin.restaurant and retained Notes as food/cooking/restaurant context. Keep dates that identify the dish in its name; do not move them into Notes, treat them as quantities or invent a missing restaurant. Omit serving/preparation/cuisine/location commentary from the name; do not infer origin from names. Earlier consumed quantities or cooking yields are context, not a replacement nutritionBasis. Preserve captured Grams/Amount/Unit, including blanks and numeric-only Grams, exact IDs, optional Type and the existing table/CSV columns; never output provenance columns.',
  ].join('\n');
  const mealInstruction=batch.scope==='meals'?[
    '\n\n### Meals ingredient quantity and Notes rules',
    'Use the selected row\'s captured quantities when supplied. Use its description and Notes for preparation, edible portion, cooking state, and other calculation context; Notes do not silently replace a captured reference.',
    'For quantityPolicy: "estimate-described-portion", use the quantities in that individual Freeform description or selected row\'s Notes. Estimate Grams and preserve any supplied Amount/Unit for that exact portion. This explicit policy overrides the generic blank-reference rule for that request; do not substitute a hidden global serving, 100 g, or another line\'s quantity.',
    'For quantityPolicy: "estimate-reference-grams", preserve the supplied Amount/Unit and estimate Grams for that same quantity, including when the request represents an existing Meals row rather than a new Ingredients-table entry.',
    'Only when the input explicitly describes an intentional removal or subtraction from a meal, preserve the intended negative nutrient and quantity signs. Do not silently clamp, drop, take absolute values, or replace them with positive portions. Ordinary Ingredient reference rules remain unchanged.'
  ].join('\n'):'';
  const prompt=`${batch.template.trim()}${typeInstruction}\n\n## Current batch\nBatch ID: ${batch.id}\n\nFor this tracked batch, each Ingredient request's nutritionBasis is authoritative: return all six nutrient values for that exact captured reference serving, and preserve its exact output Grams/Amount/Unit, including blanks. Do not invent Amount/Unit for a grams-only reference. Only quantityPolicy: "estimate-reference-grams" permits estimating a missing reference weight for its captured Amount/Unit. Ingredient-linked consumed portions are retained separately in the app; do not use them as the Ingredient reference or add them as extra response rows. Captured Draft output quantity columns remain blank. A request explicitly marked quantityPolicy: "estimate-described-portion" is a new dish with no stored portion to restore: estimate its Grams and any supplied Amount/Unit for the described consumed portion instead. This explicit policy overrides the generic Draft blank-quantity rule for that request only; Meal plan quantity rules remain unchanged. Blank never means zero or per 100g. For source: "Ingredient" items without ingredientOrigin, preserve clean dishInput verbatim; remove only embedded serving measurements that agree with nutritionBasis. Withhold genuine reference conflicts and ask for clarification outside both output tables; never change the captured basis. For source: "Draft" and "Meal plan" items, dishInput and originalDescription are raw log entries—you MUST transform and format them according to the ## Dish Name formatting rules above. Photos are references only: I will attach them manually.\n\n${formattingCheck}${mealInstruction}\n\n${[...sections].map(([group,items])=>`### ${group}\n\`\`\`json\n  ${JSON.stringify(items,null,2)}\n\`\`\``).join('\n\n')}${attachments?`\n\n${attachments}`:''}`;
  if(prompt.length>1_000_000)throw Error('The generated nutrition prompt exceeds the saved 1,000,000-character limit. Reduce the selected items or template text before generating again.');
  return prompt;
}
export function nutritionTypeUpdates(book:Workbook,batch:NutritionBatch,engine=new Engine(book)):{index:number;selection:IngredientTypeSelection}[]{
  const updates:{index:number;selection:IngredientTypeSelection}[]=[],days=new Set(batch.days);
  for(const [index,item]of batch.items.entries()){
    if(isPendingNutritionItem(item)||!item.selected||!nutritionItemInDays(item,days)||!item.typeSelection)continue;
    if(item.kind!=='ingredient'||!item.reference)throw Error('Only an Ingredient request can retain a Type selection.');
    const choice=resolveIngredientTypeSelection(book,item.typeSelection,nutritionIngredientTypeTarget(book,item),item.reference.row,engine);
    if(choice.value!==item.typeSelection.value)updates.push({index,selection:{...clone(item.typeSelection),value:choice.value}});
  }
  return updates;
}
export function nutritionReference(item:Pick<NutritionItem,'basis'|'values'|'name'>,allowMissing=false,allowSigned=false):{weight?:number;amount?:number;unit?:string}{
  if(item.basis.trim()){
    if(!missingNutritionReference(item))throw Error(`The captured reference for ${item.name} cannot be replaced in the request. Use its captured reference, or edit the Ingredient and reset the batch.`);
    return parseServing(item.basis);
  }
  const weight=numberValue(item.values.weight),amount=numberValue(item.values.amount),unit=item.values.unit?.trim();
  const valid=(value:number|undefined)=>value!==undefined&&(allowSigned?value!==0:value>0);
  if(valid(weight))return{weight,...(valid(amount)&&unit?{amount,unit}:{})};
  if(valid(amount)&&unit)return{amount,unit};
  if(allowMissing&&missingNutritionReference(item))return{};
  throw Error(`Enter a nutrition reference serving for ${item.name}, such as 40g or 4 each.`);
}
export function missingNutritionReference(item:Pick<NutritionItem,'values'>):boolean{
  return(['weight','amount','unit'] as const).every(field=>!item.values[field]?.trim());
}
export function refreshNutritionPrompt(batch:NutritionBatch):void{
  if(!batch.generated)return;
  try{batch.prompt=generateNutritionPrompt(batch);delete batch.promptIssue;}
  catch(error){batch.prompt='';batch.promptIssue=error instanceof Error?error.message:String(error);}
}
export function changedNutritionSnapshots(book:Workbook,batch:NutritionBatch,reader?:CaptureReader):string[]{
  const candidates=new Map(nutritionBatchCandidates(book,batch,reader).map(item=>[item.key,item])),days=new Set(batch.days);
  return batch.items.filter(item=>!isPendingNutritionItem(item)&&nutritionItemInDays(item,days)&&(!nutritionNameContextValid(item)||candidates.get(item.key)?.fingerprint!==item.fingerprint)).map(item=>item.key);
}
export function saveNameVersion(data:FoodCapture,batch:NutritionBatch|undefined=data.builder):NameVersion{
  if(!batch)throw Error('Generate or open a nutrition batch first.');
  const version:NameVersion={id:uid(),time:new Date().toISOString(),batch:batch.id,names:batch.items.map(item=>({id:item.id,key:item.key,originalName:item.originalName,name:item.name,restaurant:item.restaurant,...(item.nameLineIds?{nameLineIds:[...item.nameLineIds]}:{})}))};
  data.nameVersions.push(version);return version;
}
export function restoreNameVersion(batch:NutritionBatch,version:NameVersion):void{
  if(!version||typeof version!=='object'||Array.isArray(version)||!Array.isArray(version.names)||version.names.length>100000)throw Error('Invalid saved name version.');
  if(version.names.some(name=>!name||typeof name!=='object'||Array.isArray(name)))throw Error('Invalid saved name mapping.');
  if(batch.id!==version.batch)throw Error('This backup belongs to a different batch. Open that batch before restoring names.');
  const byId=new Map(batch.items.map(item=>[item.id,item]));
  if(new Set(version.names.map(item=>item.id)).size!==version.names.length||version.names.some(name=>!byId.has(name.id)||byId.get(name.id)!.key!==name.key||byId.get(name.id)!.originalName!==name.originalName))throw Error('Name backup identities do not match this batch. Nothing was restored.');
  const restored=new Map(version.names.map(name=>[name.id,name]));
  const pending=batch.items.filter(isPendingNutritionItem).map(item=>{
    const name=restored.get(item.id);
    return name?{...item,name:name.name,restaurant:name.restaurant,nameLineIds:name.nameLineIds}:item;
  });
  validatePendingNutritionItems(pending,batch.scope??'master');
  validateNameVersion(version);
  const lineIds=new Set(batch.items.flatMap(item=>(restored.has(item.id)?restored.get(item.id)!.nameLineIds:item.nameLineIds)===undefined?[item.id]:[]));
  for(const item of batch.items){
    const name=restored.get(item.id);
    validateNameLineIds(name?.name??item.name,name?name.nameLineIds:item.nameLineIds,lineIds);
  }
  for(const name of version.names){
    const item=byId.get(name.id)!;item.name=name.name;item.restaurant=name.restaurant;
    if(name.nameLineIds)item.nameLineIds=[...name.nameLineIds];else delete item.nameLineIds;
  }
  if(batch.generated)refreshNutritionPrompt(batch);
}
export function validateFoodCapture(value:unknown):asserts value is FoodCapture{
  const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const id=(value:unknown):value is string=>typeof value==='string'&&/^[\w.-]{1,128}$/.test(value);
  const text=(value:unknown):value is string=>typeof value==='string'&&value.length<=1000000;
  const array=(value:unknown):value is unknown[]=>Array.isArray(value)&&value.length<=100000;
  if(!record(value)||value.schema!==1&&value.schema!==2&&value.schema!==3&&value.schema!==4&&value.schema!==5&&value.schema!==6||!array(value.foods)||!array(value.restaurants)||!array(value.photos)||!array(value.ingredientMappings)||!array(value.nameVersions)||!record(value.ingredientDetails)||!record(value.ingredientEdits))throw Error('Invalid food capture data.');
  const meals=value.mealNutrition!==undefined||Array.isArray(value.nutritionReceipts)&&value.nutritionReceipts.some(receipt=>record(receipt)&&(receipt.scope==='meals'||Array.isArray(receipt.entries)&&receipt.entries.some(entry=>record(entry)&&entry.kind==='pending-meal')))||Array.isArray(value.nutritionImports)&&value.nutritionImports.some(receipt=>record(receipt)&&record(receipt.review)&&record(receipt.review.target)&&receipt.review.target.kind==='meals');
  if(meals&&value.schema<3)throw Error('Meals nutrition requires an updated Fnt client on every device. Its compatibility version cannot be removed.');
  const captureSchema=value.schema;
  if(captureSchema<6&&Array.isArray(value.nutritionReceipts)&&value.nutritionReceipts.some(receipt=>record(receipt)&&receipt.schema===2))throw Error('Reviewed cell overrides require an updated Fnt client on every device.');
  const promotionVersion=()=>{if(captureSchema<4)throw Error('Ingredient promotion context requires an updated Fnt client on every device. Its compatibility version cannot be removed.');};
  if(Array.isArray(value.nutritionReceipts)&&value.nutritionReceipts.some(receipt=>record(receipt)&&Array.isArray(receipt.entries)&&receipt.entries.some(entry=>record(entry)&&record(entry.source)&&entry.source.ingredientOrigin!==undefined)))promotionVersion();
  const ids=new Set<string>(),unique=(value:unknown)=>{if(!id(value)||ids.has(String(value)))throw Error('Duplicate or invalid food capture identity.');ids.add(String(value));};
  const values=(value:unknown):value is Record<string,string>=>record(value)&&Object.entries(value).every(([key,value])=>(mealFields.includes(key as MealField)||key==='type')&&text(value));
  // Early Multi snapshots stored an absent optional Notes property as undefined.
  const requestValues=(value:unknown,kind:unknown)=>values(value)||kind==='draft'&&record(value)&&Object.prototype.hasOwnProperty.call(value,'notes')&&value.notes===undefined&&values({...value,notes:''});
  const photos=(value:unknown)=>array(value)&&value.every(id);
  const day=(value:unknown)=>Number.isInteger(value)&&Number(value)>=0&&Number(value)<=2958465;
  const target=(value:unknown)=>value===undefined||record(value)&&id(value.sheet)&&id(value.table);
  const source=(value:unknown)=>record(value)&&id(value.row)&&['sheet','table','part'].every(field=>value[field]===undefined||id(value[field]));
  const ingredient=(value:unknown)=>record(value)&&id(value.table)&&id(value.row);
  if(value.draftLogs!==undefined){
    if(value.schema<2||!record(value.draftLogs)||Object.keys(value.draftLogs).length>100000)throw Error('Invalid Draft log receipts.');
    const targets=new Set<string>();
    for(const [key,receipt]of Object.entries(value.draftLogs)){
      if(!key.startsWith('draft.')||!id(key.slice(6))||!record(receipt)||Object.keys(receipt).some(field=>!['date','target'].includes(field))||!day(receipt.date)||Number(receipt.date)<1||!record(receipt.target)||Object.keys(receipt.target).some(field=>!['sheet','table','row'].includes(field))||!id(receipt.target.sheet)||!id(receipt.target.table)||!id(receipt.target.row))throw Error('Invalid Draft log receipt.');
      const target=JSON.stringify([receipt.target.sheet,receipt.target.row]);
      if(targets.has(target))throw Error('Duplicate Draft log target.');
      targets.add(target);
    }
  }
  if(value.selectedDate!==undefined&&!day(value.selectedDate))throw Error('Invalid selected draft date.');
  for(const food of value.foods){
    if(!record(food)||!values(food.values)||!day(food.date)||!['single','multi','packaged','ingredient'].includes(String(food.mode))||!array(food.parts)||!photos(food.photos)||!target(food.loggingTarget)||food.restaurant!==undefined&&!id(food.restaurant)||food.restaurantText!==undefined&&!text(food.restaurantText))throw Error('Invalid draft food.');
    unique(food.id);
    for(const part of food.parts){if(!record(part)||!text(part.text))throw Error('Invalid Multi food identity.');unique(part.id);}
    if(food.ingredient!==undefined&&(!record(food.ingredient)||!id(food.ingredient.table)||!id(food.ingredient.row)))throw Error('Invalid Ingredient link.');
  }
  for(const restaurant of value.restaurants){if(!record(restaurant)||!text(restaurant.name)||!restaurant.name.trim())throw Error('Invalid restaurant.');unique(restaurant.id);}
  if(value.loggedDetails!==undefined){
    if(!record(value.loggedDetails)||Object.keys(value.loggedDetails).length>100000)throw Error('Invalid logged food details.');
    for(const [key,details]of Object.entries(value.loggedDetails))if(!/^[\w.-]{1,128}:[\w.-]{1,128}$/.test(key)||!record(details)||Object.keys(details).some(field=>!['restaurant','restaurantText'].includes(field))||details.restaurant!==undefined&&!id(details.restaurant)||details.restaurantText!==undefined&&!text(details.restaurantText))throw Error('Invalid logged food details.');
  }
  for(const photo of value.photos){if(!record(photo)||!text(photo.name)||!['image/jpeg','image/png','image/webp','image/gif'].includes(String(photo.mime))||!Number.isInteger(photo.date)||!Number.isSafeInteger(photo.bytes)||Number(photo.bytes)<=0||!/^[a-f0-9]{64}$/.test(String(photo.digest)))throw Error('Invalid food photo.');unique(photo.id);}
  for(const mapping of value.ingredientMappings)if(!record(mapping)||!id(mapping.table)||!record(mapping.fields)||Object.entries(mapping.fields).some(([field,value])=>!['type',...mealFields].includes(field)||value!==undefined&&!id(value)))throw Error('Invalid Ingredient field mapping.');
  for(const [key,details]of Object.entries(value.ingredientDetails)){
    if(!/^[\w.-]+:[\w.-]+$/.test(key)||!record(details)||!text(details.notes)||!photos(details.photos))throw Error('Invalid Ingredient details.');
    if(details.origin!==undefined){
      promotionVersion();
      validateIngredientPromotionOrigin(details.origin);
    }
  }
  for(const [key,edit]of Object.entries(value.ingredientEdits)){
    if(!/^[\w.-]+:[\w.-]+$/.test(key)||!record(edit)||!values(edit.values)||!values(edit.base))throw Error('Invalid staged Ingredient edit.');
    if(edit.typeBinding!==undefined&&(!record(edit.typeBinding)||Object.keys(edit.typeBinding).some(key=>!['table','row','column'].includes(key))||!id(edit.typeBinding.table)||!id(edit.typeBinding.row)||!id(edit.typeBinding.column)||!Object.hasOwn(edit.values,'type')))throw Error('Invalid staged Ingredient Type link.');
  }
  if(value.nutritionConflicts!==undefined){
    if(!array(value.nutritionConflicts))throw Error('Invalid nutrition review.');
    const seen=new Set<string>();
    for(const review of value.nutritionConflicts){
      if(!record(review))throw Error('Invalid nutrition conflict.');
      const logged=review.kind==='logged',identity=logged
        ?record(review.target)&&id(review.target.sheet)&&id(review.target.table)&&id(review.target.row)&&review.food===`${review.target.table}:${review.target.row}`
        :(review.kind===undefined||review.kind==='draft')&&id(review.food)&&ingredient(review.ingredient);
      const key=`${logged?'logged':'draft'}:${review.food}`;
      if(!identity||seen.has(key)||!array(review.fields)||!review.fields.length||new Set(review.fields).size!==review.fields.length||review.fields.some(field=>!nutrients.includes(field as Nutrient))||!values(review.manual)||!values(review.calculated))throw Error('Invalid nutrition conflict.');
      seen.add(key);
    }
  }
  for(const version of value.nameVersions)validateNameVersion(version);
  const batchIds=new Set<string>();
  function validateBatch(batch:unknown,flow:NutritionFlow,activeId?:string):asserts batch is NutritionBatch{
    if(!record(batch)||!id(batch.id)||!text(batch.created)||!array(batch.days)||batch.days.some(value=>!day(value))||!array(batch.items)||!text(batch.template)||!text(batch.prompt)||batch.promptIssue!==undefined&&!text(batch.promptIssue)||['multiDay','generated','selectOpen','reviewNames','promptOpen'].some(key=>typeof batch[key]!=='boolean'))throw Error('Invalid nutrition batch.');
    if(batchIds.has(batch.id)&&batch.id!==activeId)throw Error('Nutrition flows must have different Batch IDs.');
    batchIds.add(batch.id);
    if(flow==='master'?batch.scope!==undefined:batch.scope!==flow||batch.days.length||batch.multiDay)throw Error('Invalid nutrition flow scope.');
    if(flow==='meals'&&batch.items.some(item=>!record(item)||item.kind!=='pending-meal'&&item.kind!=='meal'))throw Error('Meals nutrition requests contain only their selected or freeform meal ingredients.');
    if(batch.workflow!==undefined&&batch.workflow!=='builder'&&batch.workflow!=='converter')throw Error('Invalid nutrition workflow.');
    if(batch.promptMode!==undefined&&batch.promptMode!=='photo')throw Error('Invalid nutrition prompt mode.');
    if(batch.photoFreeform!==undefined&&typeof batch.photoFreeform!=='boolean')throw Error('Invalid Photo freeform setting.');
    if(batch.followupOf!==undefined&&(!id(batch.followupOf)||batch.followupOf===batch.id||batch.promptMode==='photo'&&!batch.photoFreeform))throw Error('Invalid missing-item prompt source.');
    if(batch.photoAttachment!==undefined)validateNutritionPhotoAttachment(batch.photoAttachment);
    if(batch.sourceChanges!==undefined&&(!array(batch.sourceChanges)||batch.sourceChanges.some(value=>!text(value))))throw Error('Invalid nutrition snapshot review.');
    const pending=batch.items.filter(item=>record(item)&&(item.kind==='pending-ingredient'||item.kind==='pending-dish'||item.kind==='pending-meal'));
    if(captureSchema<5&&pending.some(item=>record(item)&&item.kind==='pending-meal'&&record(item.reference)&&item.reference.mode==='description'))throw Error('Described Meals quantities require an updated Fnt client on every device.');
    validatePendingNutritionItems(pending,flow);
    const ids=new Set(),keys=new Set(),lineIds=new Set(batch.items.flatMap(item=>record(item)&&item.nameLineIds===undefined&&id(item.id)?[item.id]:[]));
    for(const item of batch.items){
      if(record(item)&&item.addedToChecklist!==undefined&&(item.kind!=='ingredient'||typeof item.addedToChecklist!=='boolean'))throw Error('Invalid manually added Ingredient request.');
      if(!record(item)||!id(item.id)||ids.has(item.id)||!text(item.key)||keys.has(item.key)||typeof item.kind!=='string'||!['ingredient','draft','logged','meal','pending-ingredient','pending-dish','pending-meal'].includes(item.kind)||!text(item.name)||!text(item.originalName)||!text(item.restaurant)||!requestValues(item.values,item.kind)||!photos(item.photos)||!text(item.basis)||!array(item.missing)||item.missing.some(field=>!nutrients.includes(field as Nutrient))||typeof item.selected!=='boolean'||typeof item.includeNotes!=='boolean')throw Error('Invalid nutrition request mapping.');
      if(item.kind==='meal'){
        if(captureSchema<5||flow!=='meals'||!record(item.source)||!id(item.source.sheet)||!id(item.source.table)||!id(item.source.row)||item.key!==`meal:${item.source.table}:${item.source.row}`||item.reference!==undefined||item.date!==undefined||item.loggingTarget!==undefined||item.typeSelection!==undefined)throw Error('Selected Meals nutrition requires its original row identity and an updated client on every device.');
        const target=capturePendingNutritionTarget(item.mealTarget,'meals');
        if(target.sheet!==item.source.sheet||target.table!==item.source.table)throw Error('The selected Meals destination differs from its original row.');
        if(item.calculationNotes!==undefined&&!text(item.calculationNotes))throw Error('Invalid Meals calculation notes.');
      }else if(item.mealTarget!==undefined||item.calculationNotes!==undefined)throw Error('Only selected Meals ingredients can retain Meals calculation inputs.');
      if(item.ingredientOrigin!==undefined){
        if(item.kind!=='ingredient')throw Error('Only Ingredient requests can retain promotion origin.');
        promotionVersion();
        validateIngredientPromotionOrigin(item.ingredientOrigin);
      }
      validateNameLineIds(item.name,item.nameLineIds,lineIds);
      if(item.kind==='pending-ingredient'||item.kind==='pending-dish'||item.kind==='pending-meal'){
        if(item.source!==undefined||item.loggingTarget!==undefined||item.savedSourceName!==undefined||item.originalNameContext!==undefined||item.typeSelection!==undefined)throw Error('A pending nutrition request cannot retain materialized source metadata.');
        ids.add(item.id);keys.add(item.key);continue;
      }
      if(!text(item.fingerprint)||!source(item.source)||!target(item.loggingTarget)||item.date!==undefined&&!day(item.date)||item.reference!==undefined&&!ingredient(item.reference))throw Error('Invalid nutrition request mapping.');
      if(item.savedSourceName!==undefined&&(!text(item.savedSourceName)||!item.savedSourceName.trim()))throw Error('Invalid saved nutrition source name.');
      if(item.savedSourceName===undefined?item.originalNameContext!==undefined:!text(item.originalNameContext)||!record(item.values)||item.originalNameContext!==JSON.stringify([item.originalName,item.values.food]))throw Error('Invalid original nutrition name context.');
      if(flow==='ingredients'&&(item.kind!=='ingredient'||!ingredient(item.reference)||item.date!==undefined))throw Error('The Ingredients nutrition flow accepts only Ingredient requests.');
      if(item.typeSelection!==undefined){
        const reference=item.reference;
        if(item.kind!=='ingredient'||!record(reference)||!ingredient(reference))throw Error('Only an Ingredient request can retain a Type selection.');
        validateIngredientTypeSelection(item.typeSelection);
        if(item.typeSelection.target.table!==reference.table)throw Error('The selected Type belongs to a different Ingredient table.');
      }
      ids.add(item.id);keys.add(item.key);
    }
    if(batch.recovery!==undefined){
      const recovery=batch.recovery;
      if(!record(recovery)||Object.keys(recovery).some(key=>key!=='responseBatch'&&key!=='itemIds')||!text(recovery.responseBatch)||recovery.responseBatch!==''&&!id(recovery.responseBatch)||recovery.responseBatch!==''&&recovery.responseBatch!==batch.id||!record(recovery.itemIds)||Object.keys(recovery.itemIds).length!==ids.size)throw Error('Invalid recovered nutrition response identity.');
      const assigned=new Set<string>();
      for(const [returned,captured]of Object.entries(recovery.itemIds)){
        if(!/^[\w.:-]{1,512}$/.test(returned)||!id(captured)||!ids.has(captured)||assigned.has(captured))throw Error('Invalid or duplicate recovered nutrition Item ID.');
        assigned.add(captured);
      }
    }
    if(batch.linkedIntents!==undefined){
      if(!array(batch.linkedIntents))throw Error('Invalid linked consumption snapshots.');
      if(flow==='ingredients'&&batch.linkedIntents.length)throw Error('The Ingredients nutrition flow cannot log captured Drafts.');
      const ids=new Set(),keys=new Set();
      for(const intent of batch.linkedIntents){
        if(!record(intent)||!id(intent.id)||ids.has(intent.id)||!text(intent.key)||!intent.key||keys.has(intent.key)||!source(intent.source)||!ingredient(intent.ingredient)||!day(intent.date)||!values(intent.values)||!text(intent.restaurant)||intent.restaurantId!==undefined&&!id(intent.restaurantId)||!photos(intent.photos)||!['single','multi','packaged','ingredient'].includes(String(intent.mode))||!target(intent.target)||!record(intent.overrides)||Object.entries(intent.overrides).some(([field,value])=>!nutrients.includes(field as Nutrient)||!text(value))||!text(intent.fingerprint))throw Error('Invalid linked consumption snapshot.');
        for(const [field,value]of Object.entries(intent.overrides))if(intent.values[field]!==value)throw Error('Invalid linked nutrition override snapshot.');
        ids.add(intent.id);keys.add(intent.key);
      }
    }
  };
  const linkedKeys=new Map<string,Set<string>>();
  for(const flow of [value,value.ingredientNutrition,value.mealNutrition])if(record(flow)){
    const batches=[flow.builder,...(Array.isArray(flow.requestHistory)?flow.requestHistory.flatMap(entry=>record(entry)?[entry.batch]:[]):[])];
    for(const batch of batches)if(record(batch)&&typeof batch.id==='string'&&Array.isArray(batch.linkedIntents)){
      const keys=linkedKeys.get(batch.id)??new Set<string>();
      for(const intent of batch.linkedIntents)if(record(intent)&&typeof intent.key==='string')keys.add(intent.key);
      linkedKeys.set(batch.id,keys);
    }
  }
  const validateReviewedCells=(review:unknown)=>{
    validateConverterState(review);
    if(!hasConverterValues(review))return;
    if(captureSchema<6)throw Error('Reviewed cell overrides require an updated Fnt client on every device.');
    const keys=linkedKeys.get(review.batch);
    for(const [key,choice]of Object.entries(review.linkedChoices))if(choice.values&&Object.keys(choice.values).length&&!keys?.has(key))throw Error('Reviewed cell overrides have no authentic captured linked intent.');
  };
  const validateFlow=(flow:Record<string,unknown>,scope:NutritionFlow)=>{
    if(flow.promptTemplate!==undefined&&!text(flow.promptTemplate))throw Error('Invalid nutrition prompt template.');
    if(flow.templateSelection!==undefined)validateNutritionTemplateSelection(flow.templateSelection);
    const recovery=record(flow.builder)&&flow.builder.recovery!==undefined||record(flow.converter)&&flow.converter.recoveryDraft!==undefined||array(flow.requestHistory)&&flow.requestHistory.some(entry=>record(entry)&&(record(entry.batch)&&entry.batch.recovery!==undefined||record(entry.converter)&&entry.converter.recoveryDraft!==undefined));
    if(recovery&&(!record(flow.templateSelection)||flow.templateSelection.recovery!==1))throw Error('Recovered nutrition responses require an updated Fnt client on every device. Its compatibility marker cannot be removed.');
    if(flow.photoAttachment!==undefined)validateNutritionPhotoAttachment(flow.photoAttachment);
    const attachment=flow.photoAttachment!==undefined||record(flow.builder)&&flow.builder.photoAttachment!==undefined||array(flow.requestHistory)&&flow.requestHistory.some(entry=>record(entry)&&record(entry.batch)&&entry.batch.photoAttachment!==undefined);
    const followup=record(flow.builder)&&flow.builder.followupOf!==undefined||array(flow.requestHistory)&&flow.requestHistory.some(entry=>record(entry)&&record(entry.batch)&&entry.batch.followupOf!==undefined);
    if(followup&&(!record(flow.templateSelection)||flow.templateSelection.followup!==1))throw Error('Missing-item prompt history requires an updated Fnt client on every device. Its compatibility marker cannot be removed.');
    if(attachment&&(!record(flow.templateSelection)||flow.templateSelection.attachment!==1))throw Error('Attach photo prompt history requires an updated Fnt client on every device. Its compatibility marker cannot be removed.');
    const photo=record(flow.builder)&&flow.builder.promptMode==='photo'||array(flow.requestHistory)&&flow.requestHistory.some(entry=>record(entry)&&record(entry.batch)&&entry.batch.promptMode==='photo');
    if(photo&&(!record(flow.templateSelection)||flow.templateSelection.preset!=='text'&&flow.templateSelection.preset!=='photo'))throw Error('Photo prompt history requires an updated Fnt client on every device. Its compatibility marker cannot be removed.');
    const photoFreeform=record(flow.builder)&&flow.builder.photoFreeform!==undefined||array(flow.requestHistory)&&flow.requestHistory.some(entry=>record(entry)&&record(entry.batch)&&entry.batch.photoFreeform!==undefined);
    if(photoFreeform&&(!record(flow.templateSelection)||flow.templateSelection.photoFreeform!==1))throw Error('Photo freeform history requires an updated Fnt client on every device. Its compatibility marker cannot be removed.');
    if(flow.freeform!==undefined)validateNutritionFreeformInputs(flow.freeform);
    if(flow.builder!==undefined)validateBatch(flow.builder,scope);
    if(flow.converter!==undefined)validateReviewedCells(flow.converter);
    if(flow.requestHistory!==undefined){
      if(!array(flow.requestHistory))throw Error('Invalid nutrition request history.');
      const seen=new Set<string>(),activeId=record(flow.builder)&&id(flow.builder.id)?flow.builder.id:undefined;
      for(const entry of flow.requestHistory){
        if(!record(entry)||Object.keys(entry).some(key=>!['id','batch','converter','sourceNames'].includes(key))||!id(entry.id)||seen.has(entry.id)||!record(entry.batch)||entry.id!==entry.batch.id)throw Error('Invalid retained nutrition request.');
        validateBatch(entry.batch,scope,activeId);
        if(flow.builder!==undefined&&entry.id===flow.builder.id&&flow.builderRequest===undefined&&!sameNutritionRequest(flow.builder,entry.batch))throw Error('The active and retained nutrition request payloads differ.');
        if(entry.converter!==undefined&&(!record(entry.converter)||entry.converter.batch!==entry.id))throw Error('A retained nutrition review belongs to another request.');
        if(entry.converter!==undefined)validateReviewedCells(entry.converter);
        if(record(entry.converter)&&entry.converter.paste!==undefined)throw Error('An unclassified paste cannot replace a retained nutrition response.');
        if(entry.sourceNames!==undefined){
          if(!record(entry.sourceNames))throw Error('Invalid retained source name updates.');
          const items=new Map(entry.batch.items.map(item=>[item.id,item]));
          for(const [itemId,name]of Object.entries(entry.sourceNames)){
            const item=items.get(itemId);
            if(!item||isPendingNutritionItem(item)||!text(name)||!name.trim()||name.length>1000000)throw Error('Invalid retained source name update.');
            withSavedNutritionSourceName(item,name);
          }
        }
        seen.add(entry.id);
      }
    }
    if(flow.builderRequest!==undefined&&(!id(flow.builderRequest)||flow.builder?.id!==flow.builderRequest||!array(flow.requestHistory)||!flow.requestHistory.some(entry=>record(entry)&&entry.id===flow.builderRequest&&record(entry.batch)&&entry.batch.generated===true)))throw Error('The working nutrition request has no matching captured request in this flow.');
  };
  validateFlow(value,'master');
  if(value.ingredientNutrition!==undefined){
    const flow=value.ingredientNutrition;
    if(!record(flow)||Object.keys(flow).some(key=>!['builder','builderRequest','converter','promptTemplate','requestHistory','freeform','templateSelection','photoAttachment'].includes(key)))throw Error('Invalid Ingredients nutrition flow.');
    validateFlow(flow,'ingredients');
  }
  if(value.mealNutrition!==undefined){
    const flow=value.mealNutrition;
    if(!record(flow)||Object.keys(flow).some(key=>!['builder','builderRequest','converter','promptTemplate','requestHistory','freeform','templateSelection','photoAttachment'].includes(key)))throw Error('Invalid Meals nutrition flow.');
    validateFlow(flow,'meals');
  }
}
