import {allTables,insertColumn,renameColumn,type Sheet,type Table,type Workbook} from './model';

export const mealFields=['food','calories','protein','fat','carbs','sugar','sodium','weight','amount','unit','notes','raw'] as const;
export type MealField=typeof mealFields[number];
const names:Record<MealField,string[]>={
  food:['Food'],calories:['Calories','Calories (kcal)'],protein:['Protein (g)','Protein'],
  fat:['Fat (g)','Fat'],carbs:['Carbs (g)','Carbs'],sugar:['Sugar (g)','Sugar'],
  sodium:['Sodium (mg)','Sodium'],weight:['Amount (g)'],amount:['Amount'],unit:['Unit'],notes:['Exercise'],raw:['Raw']
};
const ingredientNames:Partial<Record<MealField,string[]>>={
  food:['Ingredients','Ingredient'],weight:['Serving (g)'],amount:['Conversion Amount'],unit:['Conversion Unit'],calories:['Calories (kcal)','Calories'],notes:['Notes']
};
export function mapMealFields(table:Table,ingredients=false):Partial<Record<MealField,string>>{
  const result:Partial<Record<MealField,string>>={};
  for(const field of mealFields){
    const aliases=ingredients?ingredientNames[field]??names[field]:names[field];
    const found=aliases.map(name=>table.columns.find(column=>column.name.toLowerCase()===name.toLowerCase())).find(Boolean);
    if(found)result[field]=found.id;
  }
  return result;
}
export function rawValue(value:string|undefined):boolean{
  if(value===undefined||!value.trim()||/^(false|0)$/i.test(value.trim()))return false;
  if(/^(true|1)$/i.test(value.trim()))return true;
  throw Error('Raw must be checked or unchecked. Fix the Raw source value before continuing.');
}
export function assertMealDetailTarget(book:Workbook,sheet:Sheet,row:string,column:string,field:MealField|'type'):void{
  if(allTables(book).some(table=>table.sheet===sheet.id&&table.header===row&&table.columns.some(field=>field.column===column))){
    throw Error(`The ${field==='raw'?'Raw':field==='notes'?'Notes':'Ingredient'} field overlaps a table header. Move the overlapping table before editing this field.`);
  }
}
export function ensureMealDetailColumn(book:Workbook,sheet:Sheet,table:Table,field:'notes'|'raw',fields:Partial<Record<MealField,string>>){
  if(fields[field]){
    const column=table.columns.find(column=>column.id===fields[field]);
    if(!column)throw Error(`Restore the mapped ${field==='raw'?'Raw':'Notes'} column before editing this field.`);
    return column;
  }
  const name=field==='raw'?'Raw':'Notes';
  let column=table.columns.find(column=>column.name.toLowerCase()===name.toLowerCase());
  if(!column){
    const boundary=Math.max(...table.columns.map(column=>sheet.columns.findIndex(item=>item.id===column.column)))+1;
    const inserted=insertColumn(book,sheet,boundary,table);
    column=table.columns.find(column=>column.column===inserted.id)!;
    renameColumn(book,table,column.id,name);
  }
  fields[field]=column.id;
  return column;
}
