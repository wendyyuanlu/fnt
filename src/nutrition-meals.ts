import {createCookingConfig,cookingContext} from './cooking';
import {truth} from './formula';
import {allSheets,allTables,insertTableRows,setInput,validateTableRowTemplates,type Workbook} from './model';
import {mapMealFields,type MealField} from './meal-fields';
import {recipeGroupIndex} from './recipe-groups';
import type {NutritionTarget} from './food-capture';

export interface NutritionMealPosition{recipe:string;after?:string}
type MealTarget=NutritionTarget&{meal?:NutritionMealPosition};

function mealContext(book:Workbook,target:NutritionTarget){
  const table=allTables(book).find(table=>table.id===target.table),sheet=allSheets(book).find(sheet=>sheet.id===table?.sheet);
  if(!table||!sheet||target.sheet!==sheet.id)throw Error('The selected Meals table was removed or moved. Choose its destination again.');
  const config=sheet.cooking?.table===table.id?sheet.cooking:createCookingConfig(table);
  const context=cookingContext(book,config);
  const recipes=new Set(table.rows.filter(row=>truth(context.read(row,'marker').value)===true));
  const index=recipeGroupIndex(sheet,table,recipes),order=new Map(table.rows.map((row,index)=>[row,index])),ends=new Map<string,string>();
  const lastRow=(row:string):string=>{
    const saved=ends.get(row);if(saved!==undefined)return saved;
    const group=index.get(row)!;let end=row;
    for(const member of group.ingredients)if(order.get(member)!>order.get(end)!)end=member;
    for(const child of group.children){const member=lastRow(child);if(order.get(member)!>order.get(end)!)end=member;}
    ends.set(row,end);return end;
  };
  return{...context,index,recipes,order,lastRow,availableRecipes:new Set(context.choices.map(choice=>choice.row))};
}
export function nutritionMealFields(book:Workbook,target:NutritionTarget):Partial<Record<MealField,string>>{
  const table=allTables(book).find(table=>table.id===target.table),sheet=allSheets(book).find(sheet=>sheet.id===table?.sheet);
  if(!table||!sheet||target.sheet!==sheet.id)throw Error('Restore the selected Meals table before importing.');
  const config=sheet.cooking?.table===table.id?sheet.cooking:createCookingConfig(table);
  return{...mapMealFields(table),food:config.fields.ingredient,weight:config.fields.grams,amount:config.fields.amount,unit:config.fields.unit,calories:config.fields.calories,protein:config.fields.protein};
}
export function nutritionMealDestinations(book:Workbook){
  return allTables(book).filter(table=>{
    const sheet=allSheets(book).find(sheet=>sheet.id===table.sheet);
    return sheet?.cooking?.table===table.id||table.name.trim().toLowerCase()==='meals';
  }).map(table=>({kind:'meals' as const,sheet:table.sheet,table:table.id,fields:nutritionMealFields(book,{sheet:table.sheet,table:table.id}),label:`Meals - ${allSheets(book).find(sheet=>sheet.id===table.sheet)!.name}`}));
}
function positions(context:ReturnType<typeof mealContext>,recipe:string){
  if(!context.availableRecipes.has(recipe))throw Error('The selected meal is no longer available. Choose a current meal.');
  const own=context.index.get(recipe)!,order=context.order,end=context.lastRow(recipe);
  return[
    {row:recipe,label:'At start'},
    ...own.ingredients.map(row=>({row,label:`After ${context.read(row,'ingredient').text||`row ${order.get(row)!+1}`}`})),
    ...(!own.ingredients.includes(end)&&end!==recipe?[{row:end,label:'At end'}]:[])
  ];
}
export function nutritionMealChoices(book:Workbook,target:NutritionTarget){
  const context=mealContext(book,target);
  return context.choices.map(choice=>({row:choice.row,label:choice.title||'Untitled meal',positions:positions(context,choice.row)}));
}
export function reviewNutritionMealInsertion(book:Workbook,target:MealTarget,count:number){
  const context=mealContext(book,target),selected=target.meal;
  if(!selected||!positions(context,selected.recipe).some(position=>position.row===selected.after))throw Error('Choose a meal and a current position within that meal.');
  if(!Number.isInteger(count)||count<1||count>5000)throw Error('Import between 1 and 5,000 meal rows.');
  if(context.sheet.rows.length+count>100000)throw Error('There is not enough worksheet space to add the meal rows.');
  validateTableRowTemplates(book,context.sheet,context.table);
  return{...context,selected,at:context.sheet.rows.findIndex(row=>row.id===selected.after)+1};
}
export function addNutritionMealRows(book:Workbook,target:MealTarget,count:number,initialize:(row:string,index:number)=>void,rowIds?:readonly string[]):string[]{
  const context=reviewNutritionMealInsertion(book,target,count),ancestors=new Set<string>();
  for(let row:string|undefined=context.selected.recipe;row;row=context.index.get(row)?.parent)ancestors.add(row);
  const owners=new Map(context.sheet.groups.filter(group=>group.axis==='row'&&(!group.table||group.table===context.table.id))
    .map(group=>[group.id,context.recipeForRow(group.members[0])]));
  const inserted=insertTableRows(book,context.sheet,context.at,count,context.table,(row,index)=>{
    for(const role of ['meal','portions'] as const)setInput(book,context.sheet,row.id,context.fields.get(role)!.column,'');
    initialize(row.id,index);
  },rowIds).map(row=>row.id);
  const added=new Set(inserted),order=new Map(context.table.rows.map((row,index)=>[row,index]));
  for(const group of context.sheet.groups){
    if(!owners.has(group.id))continue;
    const root=group.members[0],owner=owners.get(group.id);
    if(context.recipes.has(root)&&ancestors.has(root))
      group.members=[...new Set([...group.members,...inserted])].sort((a,b)=>order.get(a)!-order.get(b)!);
    else if(owner&&!ancestors.has(owner))group.members=group.members.filter(row=>!added.has(row));
  }
  const current=mealContext(book,target);
  if(inserted.some(row=>current.recipeForRow(row)!==context.selected.recipe))throw Error('The inserted rows did not retain the selected meal ownership. Existing data was not accepted.');
  return inserted;
}
