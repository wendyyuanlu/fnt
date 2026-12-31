import {allTables,clone,type Workbook} from './model';
import {isPendingNutritionItem} from './nutrition-request-items';
import {nutritionRequestBatch} from './nutrition-requests';

export type ComparisonSemantics='features-v1';
export type FeaturePath=(string|{id:string})[];
export type ComparisonFeature='drafts'|'nutrition'|'converter'|'gallery'|'toolbar'|'food-details';
export interface FeatureTarget{
  kind:'feature';feature:ComparisonFeature;path:FeaturePath;order?:true;
}
export interface FeatureDifference{label:string;left:unknown;right:unknown;target:FeatureTarget}
export const featureNames:Record<ComparisonFeature,string>={
  drafts:'Drafts',nutrition:'Get nutrition',converter:'Import table',gallery:'FNT gallery',toolbar:'Toolbars','food-details':'Food details',
};
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const safe=(key:string)=>{
  if(['__proto__','prototype','constructor'].includes(key))throw Error('Unsafe feature comparison path. Neither source was changed.');
  return key;
};
function identified(items:unknown[]):items is (Record<string,unknown>&{id:string})[]{
  return items.every(item=>record(item)&&typeof item.id==='string'&&!!item.id)&&new Set(items.map(item=>(item as {id:string}).id)).size===items.length;
}
export function comparisonFeature(path:FeaturePath):ComparisonFeature{
  const keys=path.filter((part):part is string=>typeof part==='string');
  if(keys[0]==='toolbarOrder'||keys[0]==='toolbarDividers')return'toolbar';
  if(keys.includes('converter')||keys.includes('nutritionReceipts')||keys.includes('nutritionImports'))return'converter';
  if(keys.includes('builder')||keys.includes('promptTemplate')||keys.includes('nameVersions')||keys.includes('ingredientNutrition'))return'nutrition';
  if(keys[1]==='photos')return'gallery';
  if(['foods','restaurants','draftLogs','selectedDate'].includes(keys[1]))return'drafts';
  return'food-details';
}
const words=(value:string)=>value.replace(/([a-z])([A-Z])/g,'$1 $2').replaceAll('-',' ');
export function featurePathLabel(path:FeaturePath):string{
  return path.filter(part=>part!=='foodCapture').map(part=>typeof part==='string'?words(part):part.id).join(' / ');
}
export function compareFeatures(left:Workbook,right:Workbook,equal:(a:unknown,b:unknown)=>boolean):FeatureDifference[]{
  const changes:FeatureDifference[]=[];
  const add=(path:FeaturePath,a:unknown,b:unknown,order?:true)=>{
    const feature=comparisonFeature(path),target:FeatureTarget={kind:'feature',feature,path,...(order?{order}:{})};
    changes.push({label:`${featureNames[feature]}: ${featurePathLabel(path)}${order?' order':''}`,left:a,right:b,target});
  };
  const walk=(a:unknown,b:unknown,path:FeaturePath)=>{
    if(equal(a,b))return;
    if(Array.isArray(a)&&Array.isArray(b)&&identified(a)&&identified(b)){
      const before=new Map(a.map(item=>[item.id,item])),after=new Map(b.map(item=>[item.id,item]));
      for(const id of new Set([...before.keys(),...after.keys()]))walk(before.get(id),after.get(id),[...path,{id}]);
      const ao=a.map(item=>item.id),bo=b.map(item=>item.id);
      if(!equal(ao,bo))add(path,ao,bo,true);
    }else if(record(a)&&record(b)&&a.id===b.id){
      for(const key of new Set([...Object.keys(a),...Object.keys(b)]))walk(a[safe(key)],b[safe(key)],[...path,key]);
    }else add(path,a,b);
  };
  for(const key of ['foodCapture','toolbarOrder','toolbarDividers'] as const)walk(left[key],right[key],[key]);
  return changes;
}
export function featureValue(book:Workbook,path:FeaturePath):unknown{
  let value:unknown=book;
  for(const part of path){
    if(typeof part==='string')value=record(value)?value[safe(part)]:undefined;
    else value=Array.isArray(value)?value.find(item=>record(item)&&item.id===part.id):undefined;
  }
  return value;
}
export function applyFeature(result:Workbook,source:Workbook,target:FeatureTarget):void{
  if(!['foodCapture','toolbarOrder','toolbarDividers'].includes(String(target.path[0]))||!target.path.length)throw Error('Invalid feature comparison root.');
  const last=target.path.at(-1)!,parent=featureValue(result,target.path.slice(0,-1)),value=featureValue(source,target.path);
  if(target.order){
    const items=featureValue(result,target.path),order=featureValue(source,target.path);
    if(!Array.isArray(items)||!Array.isArray(order)||!identified(items)||!identified(order))throw Error('Feature ordering needs its original entities. Choose their additions or keep the existing order.');
    const byId=new Map(items.map(item=>[item.id,item])),ids=new Set(order.map(item=>item.id));
    items.splice(0,items.length,...order.flatMap(item=>byId.has(item.id)?[byId.get(item.id)!]:[]),...items.filter(item=>!ids.has(item.id)));
    return;
  }
  if(typeof last==='string'){
    if(!record(parent))throw Error('The selected feature field needs its containing entity. Choose the related addition or keep its deletion.');
    if(value===undefined)delete parent[safe(last)];else parent[safe(last)]=clone(value);
  }else{
    if(!Array.isArray(parent)||!identified(parent))throw Error('The selected feature entity needs its containing list.');
    const index=parent.findIndex(item=>item.id===last.id);
    if(value===undefined){if(index>=0)parent.splice(index,1);}
    else{
      if(!record(value)||value.id!==last.id)throw Error('The selected feature identity does not match its saved source.');
      if(index>=0)parent[index]=clone(value) as Record<string,unknown>&{id:string};
      else{
        const sourceList=featureValue(source,target.path.slice(0,-1));
        if(!Array.isArray(sourceList)||!identified(sourceList))throw Error('The selected source list has ambiguous identities.');
        const following=new Set(sourceList.slice(sourceList.findIndex(item=>item.id===last.id)+1).map(item=>item.id));
        const next=parent.findIndex(item=>following.has(item.id));
        parent.splice(next<0?parent.length:next,0,clone(value) as Record<string,unknown>&{id:string});
      }
    }
  }
}
export function featureDependencies(book:Workbook):Set<string>{
      const issues=new Set<string>(),data=book.foodCapture;
      if(!data)return issues;
      const photos=new Set(data.photos.map(photo=>photo.id)),restaurants=new Set(data.restaurants.map(item=>item.id)),foods=new Map(data.foods.map(food=>[food.id,food]));
      const tables=new Map(allTables(book).map(table=>[table.id,table]));
      const photoLinks=(ids:readonly string[],where:string)=>{for(const id of ids)if(!photos.has(id))issues.add(`photo ${id} linked by ${where}`);};
      const ingredient=(value:{table:string;row:string}|undefined,where:string)=>{if(value&&!tables.get(value.table)?.rows.includes(value.row))issues.add(`Ingredient ${value.table}/${value.row} in ${where}`);};
      for(const food of data.foods){
        if(food.restaurant&&!restaurants.has(food.restaurant))issues.add(`restaurant ${food.restaurant} in Draft ${food.id}`);
        photoLinks(food.photos,`Draft ${food.id}`);ingredient(food.ingredient,`Draft ${food.id}`);
      }
      for(const [id,details]of Object.entries(data.ingredientDetails))photoLinks(details.photos,`Ingredient details ${id}`);
      for(const [flow,state]of [['master',data],['ingredients',data.ingredientNutrition]] as const){
        const batch=state?.builder,converter=state?.converter;
        if(batch)for(const item of batch.items){
          photoLinks(item.photos,`nutrition ${flow}/${batch.id}/${item.id}`);
          if(!isPendingNutritionItem(item))ingredient(item.reference,`nutrition ${flow}/${batch.id}/${item.id}`);
          if(item.kind==='draft'&&!foods.has(item.source.row))issues.add(`Draft ${item.source.row} in nutrition ${flow}/${batch.id}/${item.id}`);
        }
        if(batch)for(const intent of batch.linkedIntents??[]){
          ingredient(intent.ingredient,`linked nutrition ${flow}/${batch.id}/${intent.id}`);
          photoLinks(intent.photos,`linked nutrition ${flow}/${batch.id}/${intent.id}`);
        }
        const request=converter?.mode==='tracked'&&converter.batch?nutritionRequestBatch(book,converter.batch,flow):batch;
        if(converter?.mode==='tracked'&&converter.batch&&!request)issues.add(`converter ${flow} requires nutrition batch ${converter.batch}`);
        if(converter?.mode==='tracked'){
          if(converter.parsed&&converter.parsed.batch!==converter.batch)issues.add(`converter ${flow} source requires batch ${converter.parsed.batch}`);
          const items=new Set(request?.items.map(item=>item.id));
          for(const row of converter.rows)if(!items.has(row.id))issues.add(`converter ${flow} requires nutrition item ${row.id}`);
        }
      }
  return issues;
}
