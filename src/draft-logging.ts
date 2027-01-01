import {captureData,createFoodCaptureContext,draftLogKey,draftLogReceipt,ingredientKey,ingredientSource,nutrients,rememberNutritionConversions,scaledDraft,type DraftFood,type DraftLogReceipt,type FoodCaptureContext,type FoodValues,type LinkedNutritionIntent,type NutritionTarget} from './food-capture';
import {addMasterFoods,createMasterDay,reviewMasterFoods} from './day-logging';
import {createMealNutritionReader,markMealNeedsNutrition,type MealField} from './meal-log';
import {assertNutritionLogFields,nutritionLogConsumedValues,nutritionLogDestination,writeNutritionLogRow} from './nutrition-apply';
import {strictNutritionNumber} from './nutrition-table';
import {clone,type Workbook} from './model';
import {validateBook} from './storage';
import {digest} from './xlsx-native';
import {Engine} from './formula';
import {editSnapshot} from './undo-history';

interface DraftLogBase{id:string;name:string;date:number}
export type DraftLogReview=
  |DraftLogBase&{state:'ready';target:NutritionTarget;values:FoodValues}
  |DraftLogBase&{state:'needs-attention';issue:string;reason?:'missing-nutrition'}
  |DraftLogBase&{state:'logged';receipt:DraftLogReceipt};
export interface DraftLogIssue{id:string;name:string;message:string}
export interface LoggedDraftResult{id:string;name:string;receipt:DraftLogReceipt}
interface DraftLogPreparation{
  sourceRevision:number;
  issues:DraftLogIssue[];alreadyLogged:LoggedDraftResult[];
}
export type PreparedDraftLogGroupData=DraftLogPreparation&(
  |{kind:'prepared';book:Workbook;logged:LoggedDraftResult[]}
  |{kind:'nothing-to-log'}
);
// The live identity belongs to the publisher, never a worker's structured clone.
export type PreparedDraftLogGroup=PreparedDraftLogGroupData&{sourceBook:Workbook};
const describe=(error:unknown)=>error instanceof Error?error.message:String(error);

export function reviewDraftLogging(book:Workbook,fallbackTarget?:NutritionTarget,selected?:ReadonlySet<string>,context?:FoodCaptureContext):DraftLogReview[]{
  if(context&&context.book!==book)throw Error('The Draft logging context belongs to a different workbook.');
  const reader=context??createFoodCaptureContext(book),destinations=new Map<string,ReturnType<typeof nutritionLogDestination>>();
  return(book.foodCapture?.foods??[]).filter(food=>!selected||selected.has(food.id)).map(food=>{
    const base={id:food.id,name:food.values.food?.trim()||'Untitled food',date:food.date},receipt=draftLogReceipt(book,food.id);
    if(receipt)return{...base,state:'logged',receipt:clone(receipt)};
    try{
      if(food.mode==='multi'){
        if(!food.parts.some(part=>part.text.trim()))throw Error('Enter at least one food before logging this Multi.');
        if(food.ingredient)throw Error('Separate or convert the linked Multi parts before logging; one Ingredient cannot represent all its foods.');
      }
      const scaled=scaledDraft(book,food,reader);
      if(scaled.values.food?.trim())base.name=scaled.values.food;
      if(scaled.issue)throw Error(scaled.issue);
      if(!scaled.values.food?.trim())throw Error('Enter a food name before logging.');
      const values=nutritionLogConsumedValues(scaled.values,food.ingredient?food.values:undefined);
      for(const field of nutrients)strictNutritionNumber(values[field]??'',`${base.name} ${field}`,false);
      const target=food.loggingTarget??fallbackTarget;
      if(!target)throw Error('Restore or open the configured Master destination before logging this Draft.');
      let destination=destinations.get(target.table);
      if(!destination){destination=nutritionLogDestination(book,target,reader.engine);destinations.set(target.table,destination);}
      const fields=new Map<MealField,string>([...destination.context.fields].map(([field,column])=>[field,column.column]));
      assertNutritionLogFields(fields,values);
      if(food.ingredient){
        if(book.foodCapture?.ingredientEdits[ingredientKey(food.ingredient)])throw Error('Save or cancel the linked Ingredient edits before logging.');
        const source=ingredientSource(reader,food.ingredient);
        for(const field of ['food','weight','amount','unit',...nutrients] as const){
          if(!fields.has(field))throw Error(`Restore the consumed ${field} mapping before linked logging.`);
          if(!source.table.columns.some(column=>column.id===source.mapping.fields[field]))throw Error(`Restore the Ingredient ${field} mapping before linked logging.`);
        }
      }
      return{...base,state:'ready',target:{sheet:destination.sheet.id,table:destination.table.id},values};
    }catch(error){return{...base,state:'needs-attention',issue:describe(error)};}
  });
}

function linkedLog(food:DraftFood):{intent:LinkedNutritionIntent;choice:{manual:'keep'}}|undefined{
  if(!food.ingredient)return;
  return{intent:{
    id:food.id,key:draftLogKey(food.id),source:{row:food.id},ingredient:{...food.ingredient},
    date:food.date,values:{...food.values},restaurant:'',photos:[...food.photos],mode:food.mode,
    overrides:Object.fromEntries(nutrients.filter(field=>food.values[field]?.trim()).map(field=>[field,food.values[field]!])),
    ...(food.loggingTarget?{target:{...food.loggingTarget}}:{}),fingerprint:'',
  },choice:{manual:'keep'}};
}

export function reviewDraftLogGroup(book:Workbook,ids:readonly string[],scope:{date:number;target:NutritionTarget}){
  if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)throw Error('Select at least one distinct Draft to log.');
  for(const id of ids)if(typeof id!=='string'||!id)throw Error('Select valid Draft identities before logging.');
  if(!Number.isSafeInteger(scope.date)||scope.date<1||scope.date>2958465)throw Error('The captured logging date is invalid.');
  const sourceRevision=book.revision,selected=new Set(ids),review=reviewDraftLogging(book,scope.target,selected);
  const byId=new Map(review.map(item=>[item.id,item])),issues:DraftLogIssue[]=[],alreadyLogged:LoggedDraftResult[]=[];
  const ready:Extract<DraftLogReview,{state:'ready'}>[]=[];
  for(const id of ids){
    const item=byId.get(id);
    if(!item){issues.push({id,name:'Removed Draft',message:'This Draft was removed. Refresh Outstanding before retrying.'});continue;}
    if(item.state==='logged'){alreadyLogged.push({id,name:item.name,receipt:item.receipt});continue;}
    if(item.state==='needs-attention'){issues.push({id,name:item.name,message:item.issue});continue;}
    if(item.date!==scope.date||item.target.table!==scope.target.table){
      issues.push({id,name:item.name,message:'The captured date or destination changed. Refresh Outstanding before retrying.'});continue;
    }
    ready.push(item);
  }
  return{sourceRevision,issues,alreadyLogged,ready};
}

export async function prepareDraftLogGroup(book:Workbook,ids:readonly string[],scope:{date:number;target:NutritionTarget}):Promise<PreparedDraftLogGroup>{
  const {ready,...review}=reviewDraftLogGroup(book,ids,scope),base={...review,sourceBook:book};
  if(!ready.length)return{...base,kind:'nothing-to-log'};

  const next=editSnapshot(book),date=scope.date,target={...ready[0].target},data=captureData(next);
  const foods=new Map(data.foods.map(food=>[food.id,food]));
  const hash=(parts:unknown[])=>digest(new TextEncoder().encode(JSON.stringify(['fnt-draft-log-v1',...parts])));
  const [dayHash,...rowHashes]=await Promise.all([
    hash([next.id,'day',target.table,date]),
    ...ready.map(item=>hash([next.id,'draft',item.id])),
  ]);
  const rowIds=rowHashes.map(hash=>'dlrow.'+hash);
  rememberNutritionConversions(next);
  let destinationEngine:Engine|undefined=new Engine(next);
  const {table,sheet,context}=nutritionLogDestination(next,target,destinationEngine);
  reviewMasterFoods(next,sheet,date,ready.length,destinationEngine);
  const fields=new Map<MealField,string>([...context.fields].map(([field,column])=>[field,column.column]));
  const day=createMasterDay(next,sheet,false,false,{date,advance:false,identities:{header:'dlday.'+dayHash,detail:rowIds[0],group:'dlgroup.'+dayHash},engine:destinationEngine});
  destinationEngine=undefined;
  const reader=createFoodCaptureContext(next);
  const write=(row:string,index:number)=>{
    const item=ready[index],food=foods.get(item.id);
    if(!food)throw Error(`${item.name}: The prepared Draft source is missing.`);
    try{writeNutritionLogRow(next,sheet,row,fields,item.values,linkedLog(food),reader);}
    catch(error){throw Error(`${item.name}: ${describe(error)}`);}
    if(food.restaurant!==undefined||food.restaurantText!==undefined){
      (data.loggedDetails??={})[`${table.id}:${row}`]={
        ...(food.restaurant!==undefined?{restaurant:food.restaurant}:{}),
        ...(food.restaurantText!==undefined?{restaurantText:food.restaurantText}:{}),
      };
    }
  };
  if(day.created)write(rowIds[0],0);
  const start=day.created?1:0;
  if(ready.length>start)addMasterFoods(next,sheet,ready.length-start,day.row,(row,index)=>write(row,index+start),{preserveGroups:true,rowIds:rowIds.slice(start)});
  const nutrition=createMealNutritionReader(next,sheet);
  for(const row of rowIds)markMealNeedsNutrition(next,sheet,row,nutrition);
  if(data.schema<2)data.schema=2;
  const logged=ready.map((item,index)=>{
    const receipt:DraftLogReceipt={date,target:{sheet:sheet.id,table:table.id,row:rowIds[index]}};
    (data.draftLogs??={})[draftLogKey(item.id)]=receipt;
    return{id:item.id,name:item.name,receipt:clone(receipt)};
  });
  validateBook(next);
  return{...base,kind:'prepared',book:next,logged};
}
