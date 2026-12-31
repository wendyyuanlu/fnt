import {addMasterFood,addMasterFoods,createMasterDay,masterDayBlocks,masterLogging,type NewDayFood} from './day-logging';
import {mealFields,mealLogConfig,mealLogFieldContext} from './meal-log';
import {allTables,assertNewRowIdentities,clone,createTranslationContext,getCell,key,translateCell,uid,type Sheet,type Workbook} from './model';
import {editSnapshot} from './undo-history';

export function editNewDayFoods(book:Workbook,sheet:Sheet){
  const foods=clone(masterLogging(book,sheet).config.foods??[]);
  if(foods.length)assertNewRowIdentities(book,foods.map(food=>food.id),foods.length);
  const working=editSnapshot(book,new Set([sheet.id])),page=working.sheets.find(page=>page.id===sheet.id)!;
  page.mealLog=mealLogConfig(working,page);
  const day=createMasterDay(working,page,true,false,{advance:false,identities:{header:uid(),detail:foods[0]?.id??uid(),group:uid()}});
  const first=masterDayBlocks(working,page).find(block=>block.header===day.row)!.rows[1];
  if(foods.length>1)addMasterFoods(working,page,foods.length-1,day.row,()=>{},{rowIds:foods.slice(1).map(food=>food.id)});
  const {fields}=mealLogFieldContext(working,page);
  for(const food of foods)for(const [field,cell]of Object.entries(food.cells)){
    const column=fields.get(field as typeof mealFields[number]);
    if(!column)throw Error(`Restore the mapped ${field} field before editing New day foods.`);
    page.cells[key(food.id,column.column)]=clone(cell);
  }
  const entries=foods.map(({id,checked})=>({id,checked}));
  let spare=foods.length?undefined:first;
  return{
    book:working,sheet:page,header:day.row,entries,
    add(after?:string){
      if(entries.length>=1000)throw Error('New day settings allow up to 1000 foods.');
      const at=after===undefined?entries.length:entries.findIndex(entry=>entry.id===after)+1;
      if(after!==undefined&&!at)throw Error('Choose an existing food before inserting below it.');
      const id=spare??addMasterFood(working,page,day.row,after?{after}:undefined);spare=undefined;
      entries.splice(at,0,{id,checked:true});return id;
    },
    capture():NewDayFood[]{
      const {fields}=mealLogFieldContext(working,page);
      return entries.map(({id,checked})=>({id,checked,cells:Object.fromEntries([...fields].map(([field,column])=>[field,clone(getCell(page,id,column.column))]))}));
    }
  };
}

export function createMasterDayWithFoods(book:Workbook,sheet:Sheet,hypothetical=false,tableScope=false){
  const templates=masterLogging(book,sheet).config.foods??[],foods=templates.filter(food=>food.checked);
  if(!foods.length)return createMasterDay(book,sheet,hypothetical,tableScope);
  assertNewRowIdentities(book,templates.map(food=>food.id),templates.length);
  const {fields,table}=mealLogFieldContext(book,sheet);
  for(const food of foods){
    for(const field of Object.keys(food.cells))if(!fields.has(field as typeof mealFields[number]))throw Error(`Restore the mapped ${field} field before creating a day.`);
    const cell=food.cells.food,selection=cell?.recipeSelection;
    for(const binding of [cell?.binding,selection?.main.binding,...selection?.addons.map(addon=>addon.binding)??[]]){
      if(!binding)continue;
      const source=allTables(book).find(table=>table.id===binding.table);
      if(!source?.rows.includes(binding.row)||!source.columns.some(column=>column.id===binding.column))throw Error('A saved New day food source was removed. Choose another source or uncheck this food in New day settings.');
    }
  }
  const result=createMasterDay(book,sheet,hypothetical,tableScope);
  if(!result.created)return result;
  const first=masterDayBlocks(book,sheet).find(block=>block.header===result.row)!.rows[1],rows=[first];
  if(foods.length>1)rows.push(...addMasterFoods(book,sheet,foods.length-1,result.row,()=>{}));
  const source=editSnapshot(book,new Set()),page=source.sheets.find(page=>page.id===sheet.id)!;
  const sourceTable=allTables(source).find(source=>source.id===table.id)!;
  // Keep destination positions exact while materializing stable template row identities.
  page.rows.push(...templates.map(food=>({id:food.id})));
  sourceTable.rows.push(...templates.map(food=>food.id));
  const context=createTranslationContext(source);
  for(const [index,food]of foods.entries())for(const [field,cell]of Object.entries(food.cells)){
    const column=fields.get(field as typeof mealFields[number])!;
    sheet.cells[key(rows[index],column.column)]=translateCell(cell,source,sheet.id,food.id,column.column,rows[index],column.column,sheet.id,context);
  }
  return result;
}
