import {ingredientMapping,type IngredientMapping} from './food-capture';
import {mapMealFields,mealFields,type MealField} from './meal-fields';
import {allSheets,allTables,type Table,type Workbook} from './model';
import type {IngredientAmountLink} from './ingredient-links';
import type {MealIngredientLink} from './meal-ingredient';

export interface IngredientRelationships{
  meals:string;ingredients:string;
  target:Partial<Record<MealField,string>>;origin:IngredientMapping['fields'];
  ingredientLinks:IngredientAmountLink[];mealIngredients:MealIngredientLink[];
}
export function meals(book:Workbook){
  const state=book.ingredientRelationships,tables=allTables(book),sheets=allSheets(book);
  const candidates=tables.filter(table=>state?table.id===state.meals:table.name.trim().toLowerCase()==='meals');
  if(candidates.length!==1)throw Error('Choose one Meals table before linking ingredients.');
  const table=candidates[0],sheet=sheets.find(sheet=>sheet.id===table.sheet);
  const mapping=state?{table:state.ingredients,fields:state.origin}:ingredientMapping(book);
  const ingredients=tables.find(table=>table.id===mapping.table),source=sheets.find(sheet=>sheet.id===ingredients?.sheet);
  if(!sheet||!ingredients||!source)throw Error('Restore the original Meals and Ingredients tables before editing their links.');
  const targetIds=state?.target??{...mapMealFields(table),...sheet.mealLog?.fields};
  if(!targetIds.food)targetIds.food=table.columns.find(column=>column.name.toLowerCase()==='ingredient')?.id;
  const originIds=state?.origin??{...mapMealFields(ingredients,true),...mapping.fields};
  const fields=(owner:Table,ids:Partial<Record<MealField,string>>)=>new Map<string,string>(mealFields.flatMap(field=>{
    const column=owner.columns.find(column=>column.id===ids[field]);return column?[[field,column.column] as const]:[];
  }));
  const target=fields(table,targetIds),origin=fields(ingredients,originIds);
  for(const field of ['food','weight','amount','unit','calories','protein','fat','carbs','sugar','sodium'] as const)
    if(!target.has(field)||!origin.has(field))throw Error(`Restore the ${field} field mapping in Meals and Ingredients before linking.`);
  return{table,sheet,ingredients,source,target,origin,targetIds,originIds};
}
export function relationshipState(book:Workbook):IngredientRelationships{
  if(book.ingredientRelationships)return book.ingredientRelationships;
  const c=meals(book);
  return book.ingredientRelationships={meals:c.table.id,ingredients:c.ingredients.id,target:c.targetIds,origin:c.originIds,ingredientLinks:[],mealIngredients:[]};
}
export function validateIngredientRelationships(value:unknown):asserts value is IngredientRelationships{
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid ingredient relationships.');
  const state=value as Record<string,unknown>,id=(value:unknown)=>typeof value==='string'&&/^[a-zA-Z0-9_.-]{1,128}$/.test(value);
  const fields=(value:unknown,ingredient=false)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&
    Object.entries(value).every(([field,column])=>(mealFields.includes(field as MealField)||ingredient&&field==='type')&&id(column));
  if(!id(state.meals)||!id(state.ingredients)||!fields(state.target)||!fields(state.origin,true)||
    !Array.isArray(state.ingredientLinks)||state.ingredientLinks.length>100000||
    !Array.isArray(state.mealIngredients)||state.mealIngredients.length>100000)throw Error('Invalid ingredient relationship mapping.');
  const rows=new Set<string>();
  const parents=new Map<string,string>();
  for(const link of state.ingredientLinks){
    if(!link||typeof link!=='object'||!id(link.row)||!id(link.base)||link.row===link.base||rows.has(link.row)||
      link.ratio!==undefined&&(!Number.isFinite(link.ratio)||link.ratio<0)||
      link.quantity!==undefined&&(!link.quantity||!Number.isFinite(link.quantity.ratio)||link.quantity.ratio<0||typeof link.quantity.converted!=='boolean'))
      throw Error('Invalid ingredient amount link.');
    rows.add(link.row);
    parents.set(link.row,link.base);
  }
  const checked=new Set<string>();
  for(const row of rows){
    if(checked.has(row))continue;
    const seen=new Set<string>();let current:string|undefined=row;
    while(current&&!checked.has(current)){
      if(seen.has(current))throw Error('Invalid circular ingredient amount link.');
      seen.add(current);current=parents.get(current);
    }
    for(const id of seen)checked.add(id);
  }
  rows.clear();
  for(const link of state.mealIngredients){
    if(!link||typeof link!=='object'||!id(link.meal)||!id(link.ingredient)||rows.has(link.ingredient))throw Error('Invalid meal ingredient link.');
    rows.add(link.ingredient);
  }
}
