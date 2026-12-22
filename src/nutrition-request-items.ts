import type {NutritionRequestItem,PendingNutritionItem} from './food-capture';

export function validateNameLineIds(name:string,value:unknown,seen=new Set<string>()):void{
  if(value===undefined)return;
  if(!Array.isArray(value)||value.length>100000||value.length!==name.split(/\r\n|\r|\n/).length)throw Error('Invalid nutrition name-line mapping.');
  for(const id of value){
    if(typeof id!=='string'||!/^[\w.-]{1,128}$/.test(id)||seen.has(id))throw Error('Duplicate or invalid nutrition name-line identity.');
    seen.add(id);
  }
}
export function isPendingNutritionItem(item:NutritionRequestItem):item is PendingNutritionItem{
  return item.kind==='pending-ingredient'||item.kind==='pending-dish'||item.kind==='pending-meal';
}
export function nutritionItemInDays(item:NutritionRequestItem,days:ReadonlySet<number>):boolean{
  return isPendingNutritionItem(item)||item.date===undefined||days.has(item.date);
}
