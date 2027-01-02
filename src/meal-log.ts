import {masterDayBlocks,masterLogging} from './day-logging';
import {compile,Engine,scalar,type Ast} from './formula';
import {addRow,allSheets,allTables,clone,getCell,isFault,key,linkedCellInput,moveRows,setInput,translateCell,uid,type Cell,type Sheet,type Table,type Workbook} from './model';
import {validationChoiceGroups} from './references';
import {captureData,ensureIngredientFields,homeCookedRestaurant,ingredientKey,nutrients,restaurantName,type RestaurantLink} from './food-capture';
import {promotedIngredientValues,confirmedIngredientValues,type IngredientReference} from './ingredient-promotion';
import {ingredientConsumptionCalculations,ingredientConsumptionOwner} from './ingredient-calculation';
import {writeGridCell} from './reference-grid';
import {assertCalculationTarget,restoreCalculation} from './calculation';
import {assertMealDetailTarget,mapMealFields,mealFields,type MealField} from './meal-fields';
import {quantityInputText} from './quantity';
import type {RecipePickerSource} from './recipe-picker';
import {equalValues} from './value-equality';
export {mapMealFields,mealFields,type MealField} from './meal-fields';
export type MealLogTextField=MealField|'dayWeight'|'dayExercise';
export type MealCalculationSnapshot=Map<string,{calculation:string;value:Cell['value']}>;
export function useManualMealFood(book:Workbook,sheet:Sheet,row:string,engine:Engine):MealCalculationSnapshot{
  const context=mealLogContext(book,sheet,engine),food=context.fields.get('food')!;
  const value=scalar(engine.cell(sheet.id,row,food.column)),calculated:MealCalculationSnapshot=new Map();
  for(const metric of mealFields.slice(1,7)){
    const column=context.fields.get(metric);if(!column)continue;
    const current=getCell(sheet,row,column.column);
    if(current.formula){
      const result=value===null||value===''?null:scalar(engine.cell(sheet.id,row,column.column));
      if(isFault(result))throw Error(`Fix the ${column.name} error before using manual nutrition.`);
      writeGridCell(book,sheet,row,column.column,value===null||value===''?'':String(result??''));
      calculated.set(column.column,{calculation:JSON.stringify(current.formula),value:getCell(sheet,row,column.column).value});
    }
  }
  writeGridCell(book,sheet,row,food.column,String(value??''),true);
  markMealNeedsNutrition(book,sheet,row);
  return calculated;
}
export function restoreMealFoodCalculations(book:Workbook,sheet:Sheet,row:string,calculated:ReadonlyMap<string,{calculation:string;value:Cell['value']}>):void{
  for(const [column,snapshot]of calculated){
    const current=getCell(sheet,row,column);
    if(current.calculation&&!current.formula&&!current.binding&&JSON.stringify(current.calculation)===snapshot.calculation&&current.value===snapshot.value)restoreCalculation(book,sheet,row,column,current.calculation);
  }
}
export function writeMealLogText(book:Workbook,sheet:Sheet,row:string,column:string,field:MealLogTextField,text:string,engine:Engine):void{
  if(field==='raw')assertMealDetailTarget(book,sheet,row,column,'raw');
  if(field==='dayWeight')editMealDayWeight(book,sheet,row,text,engine);
  else if(field==='dayExercise')editMealDayExercise(book,sheet,row,text,engine);
  else writeGridCell(book,sheet,row,column,text,field==='food'||field==='unit'||field==='notes');
}
export function assertMealLogTextTarget(book:Workbook,sheet:Sheet,row:string,column:string,field:MealLogTextField,day:string):void{
  const context=mealLogContext(book,sheet,new Engine(book)),block=context.blocks.find(block=>block.header===day);
  const dayField=field==='dayWeight'||field==='dayExercise';
  const mapped=field==='dayWeight'?masterLogging(book,sheet).label:context.fields.get(field==='dayExercise'?'notes':field);
  if(!block||(dayField?row!==block.header:!block.rows.slice(1).includes(row))){
    throw Error('The saved Meal log field no longer belongs to its original day. Reopen the day before editing.');
  }
  if(!mapped||mapped.column!==column)throw Error('The saved Meal log field mapping changed. Restore it before editing.');
}
export interface MealLogConfig{
  table:string;fields:Partial<Record<MealField,string>>;
  ingredients?:{table:string;fields:Partial<Record<MealField,string>>};
  meals?:string;
}
export function validateMealLog(config:MealLogConfig):void{
  const id=(value:unknown)=>typeof value==='string'&&/^[a-zA-Z0-9_.-]{1,128}$/.test(value);
  const valid=(target:MealLogConfig|NonNullable<MealLogConfig['ingredients']>)=>target&&id(target.table)&&target.fields&&typeof target.fields==='object'&&!Array.isArray(target.fields)&&Object.entries(target.fields).every(([field,value])=>mealFields.includes(field as MealField)&&id(value));
  if(!valid(config)||config.ingredients!==undefined&&!valid(config.ingredients)||config.meals!==undefined&&!id(config.meals))throw Error('Invalid Meal log field identities.');
}
export function mealLogConfig(book:Workbook,sheet:Sheet):MealLogConfig{
  const meals=sheet.mealLog?.meals??allTables(book).find(table=>table.name.toLowerCase()==='meals')?.id;
  if(sheet.mealLog){
    validateMealLog(sheet.mealLog);
    const saved=sheet.mealLog,table=allTables(book).find(table=>table.id===saved.table);
    const ingredients=allTables(book).find(table=>saved.ingredients?table.id===saved.ingredients.table:table.name.toLowerCase()==='ingredients');
    const target=saved.ingredients??(ingredients?{table:ingredients.id,fields:mapMealFields(ingredients,true)}:undefined);
    return{...saved,...(meals?{meals}:{}),fields:{...(table?mapMealFields(table):{}),...saved.fields},...(target?{ingredients:{...target,fields:{...(ingredients?mapMealFields(ingredients,true):{}),...target.fields}}}:{})};
  }
  const {table,food}=masterLogging(book,sheet),ingredients=allTables(book).find(table=>table.name.toLowerCase()==='ingredients');
  return{table:table.id,...(meals?{meals}:{}),fields:{...mapMealFields(table),...(food?{food:food.id}:{})},...(ingredients?{ingredients:{table:ingredients.id,fields:mapMealFields(ingredients,true)}}:{})};
}
export function createMealExerciseCellReader(book:Workbook,sheet:Sheet):(row:string,column:string)=>boolean{
  const tables=allTables(book),table=tables.find(table=>table.sheet===sheet.id&&(sheet.mealLog?table.id===sheet.mealLog.table:sheet.dayLogging?table.id===sheet.dayLogging.table:table.name.toLowerCase()==='master'));
  if(!table)return()=>false;
  const config=mealLogConfig(book,sheet),column=table.columns.find(column=>column.id===config.fields.notes);
  if(!column)return()=>false;
  const logging=masterLogging(book,sheet).config;
  if([logging.date,logging.marker,logging.label].includes(column.id))return()=>false;
  const rows=new Set(table.rows),headers=new Set(tables.filter(table=>table.sheet===sheet.id&&table.columns.some(field=>field.column===column.column)).map(table=>table.header));
  return(row,physicalColumn)=>physicalColumn===column.column&&rows.has(row)&&!headers.has(row);
}
export function createMealExerciseWrapReader(sheet:Sheet,table:string,exercise:(row:string,column:string)=>boolean,daySummary:(row:string)=>boolean=()=>false):(row:string,column:string)=>boolean{
  const summaries=new Set(sheet.groups.filter(group=>group.axis==='row'&&group.kind==='summary'&&(!group.table||group.table===table)).map(group=>group.members[0]));
  const days=new Map<string,boolean>();
  return(row,column)=>{
    const explicit=getCell(sheet,row,column).format?.wrap;
    if(explicit!==undefined)return explicit;
    if(!exercise(row,column))return false;
    if(summaries.has(row))return true;
    const cached=days.get(row);if(cached!==undefined)return cached;
    const day=daySummary(row);days.set(row,day);return day;
  };
}
export function editMealExerciseCellText(book:Workbook,sheet:Sheet,row:string,column:string,value:string):void{
  if(!createMealExerciseCellReader(book,sheet)(row,column))throw Error('Restore the mapped Master Exercise body cell before editing.');
  setInput(book,sheet,row,column,"'"+value);
}
function calculationFields(table:Table,mapping:MealLogConfig['fields']):Map<MealField,string>{
  return new Map(mealFields.flatMap(field=>{
    const column=table.columns.find(column=>column.id===mapping[field]);
    return column?[[field,column.column] as const]:[];
  }));
}
function mealNutritionReader(book:Workbook,sheet:Sheet,engine:Engine,contains:(table:Table,row:string)=>boolean):(row:string)=>boolean{
  const config=mealLogConfig(book,sheet),tables=allTables(book),table=tables.find(table=>table.id===config.table);
  const foodColumn=table?.columns.find(column=>column.id===config.fields.food);
  const target=config.ingredients,ingredients=target?tables.find(table=>table.id===target.table):undefined;
  const source=ingredients?allSheets(book).find(sheet=>sheet.id===ingredients.sheet):undefined;
  return row=>{
    if(!foodColumn||!table||!contains(table,row))return false;
    const food=getCell(sheet,row,foodColumn.column),name=scalar(engine.cell(sheet.id,row,foodColumn.column));
    if(name===null||typeof name==='string'&&!name.trim())return false;
    const binding=food.binding,linked=!!binding&&binding.table===target?.table;
    if(linked&&(!ingredients||!source||!contains(ingredients,binding.row)))return true;
    const fields=linked?target!.fields:config.fields,sourceTable=linked?ingredients!:table,sourceSheet=linked?source!:sheet,sourceRow=linked?binding!.row:row;
    return (['calories','protein','fat','carbs','sugar','sodium'] as const).some(field=>{
      const column=sourceTable.columns.find(column=>column.id===fields[field]);
      const value=column?scalar(engine.cell(sourceSheet.id,sourceRow,column.column)):null;
      return typeof value==='number'?!Number.isFinite(value):typeof value!=='string'||!value.trim()||!Number.isFinite(Number(value));
    });
  };
}
export function createMealNutritionReader(book:Workbook,sheet:Sheet,engine=new Engine(book)):(row:string)=>boolean{
  // Recreate after structural edits; this reader belongs to one synchronous view.
  const rows=new Map<Table,Set<string>>();
  return mealNutritionReader(book,sheet,engine,(table,row)=>{
    let members=rows.get(table);if(!members)rows.set(table,members=new Set(table.rows));
    return members.has(row);
  });
}
export function mealNeedsNutrition(book:Workbook,sheet:Sheet,row:string,engine=new Engine(book)):boolean{
  return mealNutritionReader(book,sheet,engine,(table,row)=>table.rows.includes(row))(row);
}
export function markMealNeedsNutrition(book:Workbook,sheet:Sheet,row:string,read?:(row:string)=>boolean):void{
  const config=mealLogConfig(book,sheet),table=allTables(book).find(table=>table.id===config.table),foodColumn=table?.columns.find(column=>column.id===config.fields.food);
  if(!foodColumn||!table?.rows.includes(row))return;
  const food=getCell(sheet,row,foodColumn.column),incomplete=read?read(row):mealNeedsNutrition(book,sheet,row);
  if(incomplete)sheet.cells[key(row,foodColumn.column)]={...food,foodDraft:true};
  else if(food.foodDraft){const cell={...food};delete cell.foodDraft;sheet.cells[key(row,foodColumn.column)]=cell;}
}
export function mealLogTable(book:Workbook,sheet:Sheet,config=mealLogConfig(book,sheet)){
  const table=allTables(book).find(table=>table.id===config.table&&table.sheet===sheet.id);
  if(!table)throw Error('Restore the Meal log table before logging.');
  return table;
}
export function mealLogFieldContext(book:Workbook,sheet:Sheet){
  const config=mealLogConfig(book,sheet),table=mealLogTable(book,sheet,config);
  const fields=new Map(mealFields.flatMap(field=>{
    const column=table.columns.find(column=>column.id===config.fields[field]);
    return column?[[field,column] as const]:[];
  }));
  if(!fields.has('food'))throw Error('Restore the Meal log Food field before logging.');
  return{table,fields};
}
export function mealLogContext(book:Workbook,sheet:Sheet,engine?:Engine){
  return{...mealLogFieldContext(book,sheet),blocks:masterDayBlocks(book,sheet,engine).filter(block=>block.isDay)};
}
export interface MealFoodCopy{
  book:string;sheet:string;table:string;row:string;
  cells:{field:MealField;column:string;cell:Cell}[];
  restaurant?:RestaurantLink;
}
export function copyMealFood(book:Workbook,sheet:Sheet,row:string):MealFoodCopy{
  const context=mealLogContext(book,sheet),logging=masterLogging(book,sheet);
  if(!context.blocks.some(block=>block.rows.slice(1).includes(row)))throw Error('Choose a food row, not a day header, to copy.');
  const protectedColumns=new Set([logging.date.column,logging.marker.column,logging.label.column]);
  return clone({book:book.id,sheet:sheet.id,table:context.table.id,row,
    cells:[...context.fields].filter(([,column])=>!protectedColumns.has(column.column)).map(([field,column])=>({field,column:column.column,cell:getCell(sheet,row,column.column)})),
    restaurant:book.foodCapture?.loggedDetails?.[`${context.table.id}:${row}`]});
}
export function pasteMealFood(book:Workbook,sheet:Sheet,row:string,copy:MealFoodCopy):void{
  if(copy.book!==book.id)throw Error('Copy a food from this workbook before pasting.');
  const context=mealLogContext(book,sheet),source=allSheets(book).find(sheet=>sheet.id===copy.sheet);
  if(!source?.rows.some(row=>row.id===copy.row)||!allTables(book).some(table=>table.id===copy.table&&table.rows.includes(copy.row)))throw Error('The copied food was removed. Copy another food before pasting.');
  if(!context.blocks.some(block=>block.rows.slice(1).includes(row)))throw Error('Paste into a food row, not a day header.');
  if(copy.restaurant?.restaurant&&!book.foodCapture?.restaurants.some(restaurant=>restaurant.id===copy.restaurant!.restaurant))throw Error('The copied restaurant was removed. Copy this food again before pasting.');
  const logging=masterLogging(book,sheet),protectedColumns=new Set([logging.date.column,logging.marker.column,logging.label.column]);
  const changes=copy.cells.map(value=>{
    const column=context.fields.get(value.field);
    if(!column||protectedColumns.has(column.column))throw Error(`Restore the ${value.field} food field before pasting.`);
    const cell=translateCell(value.cell,book,source.id,copy.row,value.column,row,column.column,sheet.id);
    return{column:column.column,cell};
  });
  for(const change of changes)sheet.cells[key(row,change.column)]=change.cell;
  const details=book.foodCapture?.loggedDetails,id=`${context.table.id}:${row}`;
  if(copy.restaurant)(captureData(book).loggedDetails??={})[id]=clone(copy.restaurant);
  else if(details)delete details[id];
  markMealNeedsNutrition(book,sheet,row);
}
export function editMealDayExercise(book:Workbook,sheet:Sheet,row:string,value:string,engine=new Engine(book)):void{
  const context=mealLogContext(book,sheet,engine),column=context.fields.get('notes'),logging=masterLogging(book,sheet);
  if(!context.blocks.some(block=>block.header===row))throw Error('The selected logging day changed. Reopen its Exercise field before editing.');
  if(!column||[logging.config.date,logging.config.marker,logging.config.label].includes(column.id))throw Error('Restore the mapped Master Exercise column before editing.');
  if(allTables(book).some(table=>table.sheet===sheet.id&&table.header===row&&table.columns.some(field=>field.column===column.column)))throw Error('This Exercise cell is a table header. Choose a different Exercise mapping before editing.');
  setInput(book,sheet,row,column.column,"'"+value);
}
export function mealLogFieldText(sheet:Sheet,row:string,field:MealField,fields:ReturnType<typeof mealLogContext>['fields'],engine:Engine):string{
  const column=fields.get(field);if(!column)return'';
  const cell=getCell(sheet,row,column.column),result=cell.formula||cell.binding?scalar(engine.cell(sheet.id,row,column.column)):cell.value??null;
  if(field==='weight'&&cell.formula&&result===0){
    const amount=fields.get('amount'),value=amount?scalar(engine.cell(sheet.id,row,amount.column)):undefined;
    if(amount&&(value===null||typeof value==='string'&&!value.trim()))return'';
  }
  return isFault(result)?result.error:quantityInputText(result,cell.fractionInput);
}
export function editMealDayWeight(book:Workbook,sheet:Sheet,row:string,value:string,engine=new Engine(book)):void{
  const blocks=mealLogContext(book,sheet,engine).blocks;
  if(!blocks.some(block=>block.header===row))throw Error('This Meal log day header changed. Undo the change or reopen the correct day before editing Weight.');
  const {label}=masterLogging(book,sheet),address=key(row,label.column),previous=sheet.cells[address],reference=`${sheet.id}:${address}`;
  try{
    setInput(book,sheet,row,label.column,value.trim()?value:'x');engine.invalidate([reference]);
    const after=mealLogContext(book,sheet,engine).blocks;
    if(after.length!==blocks.length||after.some((block,i)=>block.header!==blocks[i].header||block.rows.length!==blocks[i].rows.length||block.rows.some((row,j)=>row!==blocks[i].rows[j])))throw Error('Weight would change day grouping. Clear the field to leave this day unmeasured instead.');
  }catch(error){
    if(previous)sheet.cells[address]=previous;else delete sheet.cells[address];
    engine.invalidate([reference]);throw error;
  }
}
export function moveMealFood(book:Workbook,sheet:Sheet,row:string,direction:-1|1,engine?:Engine):void{
  const {table,blocks}=mealLogContext(book,sheet,engine),block=blocks.find(block=>block.rows.slice(1).includes(row));
  if(!block)throw Error('This food no longer belongs to a day.');
  const foods=block.rows.slice(1),at=foods.indexOf(row),neighbor=foods[at+direction];
  if(!neighbor)return;
  if(sheet.groups.some(group=>group.axis==='row'&&group.kind==='summary'&&group.members[0]===row))throw Error('Move this food’s nested summary group in the spreadsheet instead.');
  const boundary=sheet.rows.findIndex(item=>item.id===neighbor)+(direction===1?1:0);
  moveRows(book,sheet,[row],boundary,table);
}
export function refreshMealIngredientCalculations(book:Workbook,sheet:Sheet,row:string,context=mealLogContext(book,sheet)):void{
  const config=mealLogConfig(book,sheet),food=context.fields.get('food');
  if(!food||!context.blocks.some(block=>block.rows.slice(1).includes(row)))return;
  const source=config.ingredients,table=allTables(book).find(table=>table.id===source?.table),origin=allSheets(book).find(item=>item.id===table?.sheet);
  if(!source||!table||!origin)return;
  const targetFields=new Map([...context.fields].map(([field,column])=>[field,column.column]));
  const sourceFields=calculationFields(table,source.fields);
  const owner=ingredientConsumptionOwner({sheet:sheet.id,fields:targetFields},{sheet:origin.id,fields:sourceFields},sourceRow=>table.rows.includes(sourceRow));
  const binding=getCell(sheet,row,food.column).binding;
  const next=binding?.table===table.id&&binding.column===source.fields.food?owner.calculations(row,binding.row):undefined;
  const changes:{column:string;cell:Cell}[]=[];
  for(const field of ['weight',...nutrients] as const){
    const column=context.fields.get(field);if(!column)continue;
    const cell=getCell(sheet,row,column.column),formula=field==='weight'?next?.weight:next?.nutrition.get(field);
    const owned=(ast:Ast|undefined)=>owner.owns(ast,row,field,binding?.row)||
      field!=='weight'&&!getCell(sheet,row,food.column).recipeSelection&&!cell.original&&
      ownsMealRecipeCalculation(ast,sheet.id,row,food.column,context.fields.get('amount')?.column);
    let replacement:Cell|undefined;
    if(owned(cell.formula))
      replacement={...cell,value:undefined,formula,calculation:owned(cell.calculation)?formula:cell.calculation};
    else if(!cell.formula&&!cell.binding){
      const calculation=owned(cell.calculation)?formula:cell.calculation;
      if(formula&&(cell.value===null||cell.value===undefined||cell.value===''))
        replacement={...cell,value:undefined,formula:calculation??formula,calculation};
      else if(calculation!==cell.calculation)replacement={...cell,calculation};
    }
    if(replacement){assertCalculationTarget(book,sheet,row,column.column);changes.push({column:column.column,cell:replacement});}
  }
  for(const change of changes)sheet.cells[key(row,change.column)]=change.cell;
}
function mealRecipeCalculation(sheet:string,row:string,food:string,table:string,field:string):Ast{
  return{kind:'call',name:'RECIPEPORTIONS',args:[
    {kind:'ref',sheet,row,column:food,absRow:false,absCol:true},
    {kind:'structured',table,columns:[field],mode:'data'},
  ]};
}
function mealSingleRecipeCalculation(sheet:string,row:string,food:string,amount:string|undefined,table:string,label:string,field:string):Ast{
  const input:Ast={kind:'ref',sheet,row,column:food,absRow:false,absCol:true};
  const value:Ast=amount?{kind:'ref',sheet,row,column:amount,absRow:false,absCol:true}:{kind:'literal',value:1};
  const quantity:Ast=amount?{kind:'call',name:'IF',args:[{kind:'binary',op:'=',left:value,right:{kind:'literal',value:''}},{kind:'literal',value:1},value]}:value;
  return{kind:'binary',op:'*',left:{kind:'call',name:'XLOOKUP',args:[input,
    {kind:'structured',table,columns:[label],mode:'data'},{kind:'structured',table,columns:[field],mode:'data'},
  ]},right:quantity};
}
function ownsMealRecipeCalculation(ast:Ast|undefined,sheet:string,row:string,food:string,amount:string|undefined):boolean{
  const call=ast?.kind==='binary'&&ast.op==='*'?ast.left:ast;
  if(call?.kind!=='call'||!['RECIPEPORTIONS','XLOOKUP'].includes(call.name))return false;
  const values=call.args[call.name==='RECIPEPORTIONS'?1:2];
  if(values?.kind!=='structured'||values.mode!=='data'||values.columns.length!==1)return false;
  let expected:Ast;
  if(call.name==='RECIPEPORTIONS')expected=mealRecipeCalculation(sheet,row,food,values.table,values.columns[0]);
  else{
    const labels=call.args[1];
    if(labels?.kind!=='structured'||labels.mode!=='data'||labels.table!==values.table||labels.columns.length!==1)return false;
    expected=mealSingleRecipeCalculation(sheet,row,food,amount,values.table,labels.columns[0],values.columns[0]);
  }
  return JSON.stringify(ast)===JSON.stringify(expected);
}
export function applyMealRecipeCalculations(book:Workbook,sheet:Sheet,row:string,plainSource?:RecipePickerSource):void{
  const context=mealLogContext(book,sheet),food=context.fields.get('food');
  if(!food||!context.blocks.some(block=>block.rows.slice(1).includes(row)))throw Error('The recipe no longer belongs to a food row.');
  const input=getCell(sheet,row,food.column),entry=input.recipeSelection,binding=entry?.main.binding??input.binding;
  if(!binding||!entry&&(!plainSource||plainSource.table.id!==binding.table))throw Error('Choose the recipe before calculating its nutrition.');
  const source=allTables(book).find(table=>table.id===binding.table);
  if(!source)throw Error('The recipe source is missing. Reopen its dropdown.');
  const mapping=mapMealFields(source);
  const amount=context.fields.get('amount');
  const ordinary=(field:string)=>mealSingleRecipeCalculation(sheet.id,row,food.column,amount?.column,source.id,binding.column,field);
  const changes:{column:string;formula:Ast;retained:Ast|undefined}[]=[];
  for(const field of nutrients){
    const column=context.fields.get(field);
    if(!column)throw Error(`Restore the ${field} food field before selecting recipe add-ons.`);
    const cell=getCell(sheet,row,column.column);
    const retainedSource=[cell.formula,cell.calculation].flatMap(ast=>{
      const call=ast?.kind==='binary'&&ast.op==='*'&&ast.left.kind==='call'&&ast.left.name==='XLOOKUP'?ast.left:ast;
      if(call?.kind!=='call'||!['RECIPEPORTIONS','XLOOKUP'].includes(call.name)||call.args.length!==(call.name==='RECIPEPORTIONS'?2:3))return[];
      const input=call.args[0],values=call.args[call.name==='RECIPEPORTIONS'?1:2];
      return input.kind==='ref'&&input.sheet===sheet.id&&input.row===row&&input.column===food.column&&
        input.absRow===false&&input.absCol===true&&values.kind==='structured'&&values.table===source.id&&
        values.mode==='data'&&values.columns.length===1&&source.columns.some(column=>column.id===values.columns[0])?[values.columns[0]]:[];
    })[0];
    const sourceId=retainedSource??mapping[field];
    if(!sourceId||!source.columns.some(column=>column.id===sourceId))throw Error(`Restore the recipe ${field} mapping before selecting add-ons.`);
    const associated=mealRecipeCalculation(sheet.id,row,food.column,source.id,sourceId),single=ordinary(sourceId),formula=entry?associated:single;
    const owned=(ast:Ast|undefined)=>!!ast&&(JSON.stringify(ast)===JSON.stringify(associated)||JSON.stringify(ast)===JSON.stringify(single));
    if(cell.binding||cell.recipeSelection||cell.formula&&(cell.original||!owned(cell.formula)))continue;
    assertCalculationTarget(book,sheet,row,column.column);
    changes.push({column:column.column,formula,retained:owned(cell.calculation)?undefined:cell.calculation});
  }
  for(const change of changes){
    const before=getCell(sheet,row,change.column);
    restoreCalculation(book,sheet,row,change.column,change.formula);
    // Authored originals remain protected; this formula is factory-owned.
    delete sheet.cells[key(row,change.column)].original;
    if(change.retained)sheet.cells[key(row,change.column)].calculation=change.retained;
    if(equalValues(before,getCell(sheet,row,change.column)))sheet.cells[key(row,change.column)]=before;
  }
  const engine=new Engine(book);
  for(const change of changes){
    const value=scalar(engine.cell(sheet.id,row,change.column));
    if(isFault(value))throw Error(`The selected recipe nutrition cannot be verified: ${value.error}${value.detail?' '+value.detail:''}`);
    if(typeof value!=='number'||!Number.isFinite(value))throw Error('Selected recipes require finite numeric nutrition.');
  }
}
export function mealIngredientWeightRestoration(book:Workbook,sheet:Sheet,row:string,column:string):{column:string;formula:Ast}|undefined{
  const saved=sheet.mealLog;if(!saved)return;
  const tables=allTables(book),table=tables.find(table=>table.id===saved.table&&table.sheet===sheet.id);
  if(!table)return;
  const inferred=!saved.fields.amount||!saved.fields.unit?mapMealFields(table):undefined;
  const amount=saved.fields.amount??inferred?.amount,unit=saved.fields.unit??inferred?.unit;
  if(!table.columns.some(field=>field.column===column&&(field.id===amount||field.id===unit)))return;
  const knownWeight=table.columns.find(field=>field.id===saved.fields.weight),retained=knownWeight?getCell(sheet,row,knownWeight.column):undefined;
  if(retained&&(retained.formula||retained.binding||!retained.calculation))return;
  const config=mealLogConfig(book,sheet);
  const weight=knownWeight??table.columns.find(field=>field.id===config.fields.weight),food=table.columns.find(field=>field.id===config.fields.food);
  if(!weight||!food)return;
  const cell=retained??getCell(sheet,row,weight.column);
  if(cell.formula||cell.binding||!cell.calculation)return;
  if(!table.rows.includes(row))return;
  const target=config.ingredients,source=tables.find(table=>table.id===target?.table);
  const origin=allSheets(book).find(sheet=>sheet.id===source?.sheet),binding=getCell(sheet,row,food.column).binding;
  if(!target||!source||!origin||binding?.table!==source.id||binding.column!==target.fields.food||!source.rows.includes(binding.row))return;
  const owner=ingredientConsumptionOwner(
    {sheet:sheet.id,fields:calculationFields(table,config.fields)},
    {sheet:origin.id,fields:calculationFields(source,target.fields)},
    sourceRow=>source.rows.includes(sourceRow),
  );
  if(owner.owns(cell.calculation,row,'weight',binding.row)){
    assertCalculationTarget(book,sheet,row,weight.column);
    const formulas=owner.calculations(row,binding.row);
    if(!formulas)throw Error('The Ingredient link changed. Choose it again before editing the quantity.');
    return{column:weight.column,formula:formulas.weight};
  }
}
export function mealQuantityMutationColumns(book:Workbook,sheet:Sheet,row:string,column:string):string[]{
  const restoration=mealIngredientWeightRestoration(book,sheet,row,column);
  return restoration?[column,restoration.column]:[column];
}
export function restoreMealIngredientWeight(book:Workbook,sheet:Sheet,row:string,column:string):void{
  const restoration=mealIngredientWeightRestoration(book,sheet,row,column);
  if(restoration)restoreCalculation(book,sheet,row,restoration.column,restoration.formula);
}
export function addMealIngredient(book:Workbook,sheet:Sheet,row:string,reference?:IngredientReference):{table:string;row:string}{
  const config=mealLogConfig(book,sheet),context=mealLogContext(book,sheet);
  if(!context.blocks.some(block=>block.rows.slice(1).includes(row)))throw Error('This food no longer belongs to a day.');
  const target=config.ingredients,table=allTables(book).find(table=>table.id===target?.table),destination=allSheets(book).find(sheet=>sheet.id===table?.sheet);
  if(!target||!table||!destination)throw Error('Restore the Ingredients table before adding an ingredient.');
  const linked=context.fields.get('food'),binding=linked?getCell(sheet,row,linked.column).binding:undefined;
  if(binding?.table===table.id&&table.rows.includes(binding.row))throw Error('An Ingredient link already exists. Choose another Ingredient from the Food dropdown instead.');
  const engine=new Engine(book),values=new Map<MealField,string>();
  for(const [field,column]of context.fields){
    const value=scalar(engine.cell(sheet.id,row,column.column));
    if(isFault(value))throw Error(`Fix the ${column.name} error before adding this ingredient.`);
    values.set(field,value===null?'':String(value));
  }
  if(!values.get('food')?.trim())throw Error('Enter the food name before adding it to Ingredients.');
  const details=book.foodCapture?.loggedDetails?.[`${context.table.id}:${row}`]??{},restaurant=restaurantName(book,details);
  const promotion=promotedIngredientValues(Object.fromEntries(values),details.restaurant&&restaurant!==homeCookedRestaurant?restaurant:''),referenceValues=confirmedIngredientValues(promotion.values,reference);
  if(reference&&(reference.weight.trim()||reference.amount.trim())&&!['weight','amount'].some(field=>values.get(field as MealField)?.trim()))promotion.serving=reference.unit==='g'?'grams':'pieces';
  const name=referenceValues.food!.trim();
  const columns=new Map(mealFields.flatMap(field=>{
    const column=table.columns.find(column=>column.id===target.fields[field]);
    return column?[[field,column] as const]:[];
  }));
  if(['food','weight','amount','unit',...mealFields.slice(1,7)].some(field=>!columns.has(field as MealField)))throw Error('Restore the Ingredients nutrition and serving fields before adding an ingredient.');
  const label=columns.get('food')!;
  if(table.rows.some(row=>String(scalar(engine.cell(destination.id,row,label.column))??'').trim().toLowerCase()===name.toLowerCase()))throw Error('An ingredient with this name already exists. Choose it from the Food dropdown or use a different name.');
  const amount=values.get('amount')??'',unit=values.get('unit')??'',weight=values.get('weight')??'';
  const amountColumn=context.fields.get('amount'),unitColumn=context.fields.get('unit'),quantityFields=!!(amountColumn&&unitColumn);
  const parsedQuantity:{column:string;value:string;literal:boolean}[]=[];
  let retainedGrams=false;
  if(promotion.serving&&![weight,amount].some(value=>value.trim())){
    const fields=quantityFields?['amount','unit'] as const:['weight'] as const;
    retainedGrams=fields[0]==='weight';
    for(const field of fields){
      if(values.get(field)?.trim())continue;
      const column=context.fields.get(field);
      if(!column)throw Error('Restore the Meal log quantity fields before promoting this described serving.');
      const cell=getCell(sheet,row,column.column);
      if(cell.formula||cell.binding)throw Error('Enter the consumed quantity without replacing its calculation or linked value before adding this Ingredient.');
      parsedQuantity.push({column:column.column,value:referenceValues[field]??'',literal:field==='unit'});
    }
  }
  const fillQuantity=!promotion.serving&&weight&&!amount&&!unit&&amountColumn&&unitColumn&&!getCell(sheet,row,amountColumn.column).formula&&!getCell(sheet,row,amountColumn.column).binding&&!getCell(sheet,row,unitColumn.column).formula&&!getCell(sheet,row,unitColumn.column).binding
    ?{amount:amountColumn.column,unit:unitColumn.column}:undefined;
  const referenceWeight=Number(weight),referenceAmount=Number(amount);
  const promotesWeight=!retainedGrams&&quantityFields&&(!weight||!!fillQuantity||Number.isFinite(referenceWeight)&&referenceWeight>0&&Number.isFinite(referenceAmount)&&referenceAmount>0&&!!unit.trim());
  const promotes=(field:MealField)=>field==='weight'?promotesWeight:context.fields.has('weight')||quantityFields;
  const owner=ingredientConsumptionOwner(
    {sheet:sheet.id,fields:new Map([...context.fields].map(([field,column])=>[field,column.column]))},
    {sheet:destination.id,fields:new Map([...columns].map(([field,column])=>[field,column.column]))},
    sourceRow=>table.rows.includes(sourceRow),
  );
  assertCalculationTarget(book,sheet,row,context.fields.get('food')!.column);
  for(const field of ['weight',...nutrients] as const){
    const column=context.fields.get(field);if(!column)continue;
    const cell=getCell(sheet,row,column.column);
    const manual=!cell.formula&&!cell.binding;
    if(owner.owns(cell.formula,row,field)||manual&&(promotes(field)||cell.value==null||cell.value===''||owner.owns(cell.calculation,row,field)))
      assertCalculationTarget(book,sheet,row,column.column);
  }
  if(fillQuantity){
    assertCalculationTarget(book,sheet,row,fillQuantity.amount);
    assertCalculationTarget(book,sheet,row,fillQuantity.unit);
  }
  for(const entry of parsedQuantity)assertCalculationTarget(book,sheet,row,entry.column);
  const detailMapping=ensureIngredientFields(book,{table:table.id,fields:{...target.fields}});
  for(const field of ['notes','raw'] as const){
    columns.set(field,table.columns.find(column=>column.id===detailMapping.fields[field])!);
    target.fields[field]=detailMapping.fields[field];
  }
  const next=addRow(book,destination,table.rows.length?destination.rows.findIndex(row=>row.id===table.rows.at(-1))+1:destination.rows.findIndex(row=>row.id===table.header)+1,table);
  for(const [field,column]of columns){
    const referenceAmount=referenceValues.amount??'',referenceUnit=referenceValues.unit??'',referenceWeight=referenceValues.weight??'';
    const fallback=!referenceAmount&&!referenceUnit;
    const value=field==='food'?name:field==='amount'&&fallback?referenceWeight:field==='unit'&&fallback?(referenceWeight?'g':''):referenceValues[field]??'';
    setInput(book,destination,next.id,column.column,['food','unit','notes'].includes(field)?"'"+value:value);
  }
  const data=captureData(book),mapping=data.ingredientMappings.find(mapping=>mapping.table===table.id);
  const type=table.columns.find(column=>mapping?.fields.type?column.id===mapping.fields.type:column.name.toLowerCase()==='type');
  if(type)setInput(book,destination,next.id,type.column,"'Premade");
  if(!mapping)data.ingredientMappings.push({table:table.id,fields:{...target.fields,...(type?{type:type.id}:{})}});
  else if(type&&!mapping.fields.type)mapping.fields.type=type.id;
  if(data.schema<4)data.schema=4;
  data.ingredientDetails[ingredientKey({table:table.id,row:next.id})]={notes:referenceValues.notes??'',photos:[],origin:{kind:'logged',food:values.get('food')??'',restaurant}};
  const food=context.fields.get('food')!,previous=getCell(sheet,row,food.column);
  sheet.cells[key(row,food.column)]={...linkedCellInput(previous,{table:table.id,row:next.id,column:label.id}),foodDraft:undefined};
  sheet.mealLog=config;
  for(const entry of parsedQuantity)setInput(book,sheet,row,entry.column,(entry.literal?"'":'')+entry.value);
  if(fillQuantity){
    setInput(book,sheet,row,fillQuantity.amount,weight);
    setInput(book,sheet,row,fillQuantity.unit,"'g");
  }
  const formulas=ingredientConsumptionCalculations(
    {sheet:sheet.id,row,fields:new Map([...context.fields].map(([field,column])=>[field,column.column]))},
    {sheet:destination.id,row:next.id,fields:new Map([...columns].map(([field,column])=>[field,column.column]))},
  );
  for(const field of ['weight',...nutrients] as const){
    const column=context.fields.get(field);if(!column)continue;
    const cell=getCell(sheet,row,column.column),formula=field==='weight'?formulas.weight:formulas.nutrition.get(field);
    if(promotes(field)&&formula&&!cell.formula&&!cell.binding){
      restoreCalculation(book,sheet,row,column.column,formula);
      if(cell.calculation)sheet.cells[key(row,column.column)].calculation=cell.calculation;
    }
  }
  refreshMealIngredientCalculations(book,sheet,row,context);
  markMealNeedsNutrition(book,sheet,row);
  const validation=sheet.validations.find(source=>source.rows.includes(row)&&source.columns.includes(food.column));
  if(!validation||!validationChoiceGroups(book,validation,row,food.column,new Engine(book)).some(group=>group.target?.table===table.id&&group.target.column===label.id)){
    const source:Ast={kind:'structured',table:table.id,columns:[label.id],mode:'data'};
    const original=validation?(validation.source.startsWith('{')?JSON.parse(validation.source) as Ast:compile(validation.source,book,validation.sheet,row,food.column)):undefined;
    if(validation)sheet.validations=sheet.validations.flatMap(item=>{
      if(item!==validation)return[item];
      const rows=item.rows.filter(id=>id!==row),columns=item.columns.filter(id=>id!==food.column);
      return[...(rows.length?[{...item,rows}]:[]),...(columns.length?[{...item,id:uid(),rows:[row],columns}]:[])];
    });
    sheet.validations.push({id:uid(),rows:[row],columns:[food.column],sheet:sheet.id,source:JSON.stringify(original?{kind:'call',name:'VSTACK',args:[original,source]}:source)});
  }
  return{table:table.id,row:next.id};
}
