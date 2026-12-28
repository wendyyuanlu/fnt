import {compile,Engine} from './formula';
import {allSheets,allTables,clone,type Validation,type Workbook} from './model';
import {validationChoiceGroups,type DropdownChoice} from './references';

export interface IngredientTypeTarget{table:string;column:string}
export interface IngredientTypeSelection extends Pick<DropdownChoice,'value'|'binding'|'source'>{
  target:IngredientTypeTarget;validation:string;group:string;definition:string;
}
export function ingredientTypeLabel(value:string):string{
  return /^(premade|seasoning|whole|staple)$/.test(value)?value[0].toUpperCase()+value.slice(1):value;
}
export function sameIngredientTypeSelection(left:IngredientTypeSelection|null|undefined,right:IngredientTypeSelection|null|undefined):boolean{
  if(!left||!right)return !left&&!right;
  return left.value===right.value&&left.target.table===right.target.table&&left.target.column===right.target.column&&
    left.validation===right.validation&&left.group===right.group&&left.definition===right.definition&&
    left.binding?.table===right.binding?.table&&left.binding?.row===right.binding?.row&&left.binding?.column===right.binding?.column;
}
const contextChoices=new WeakMap<object,Map<string,Map<string,DropdownChoice|null>|null>>();
const contextLabels=new WeakMap<object,Map<string,IngredientTypeSelection|null>>();
function choiceKey(choice:Pick<DropdownChoice,'value'|'binding'>):string{
  return JSON.stringify(choice.binding?['binding',choice.binding.table,choice.binding.row,choice.binding.column]:['value',choice.value]);
}
function definition(book:Workbook,validation:Validation,row:string,column:string):string{
  const source:unknown=validation.values??(validation.source.startsWith('{')?JSON.parse(validation.source):compile(validation.source,book,validation.sheet,row,column));
  return JSON.stringify([validation.sheet,source]);
}
export function ingredientTypeDropdown(book:Workbook,target:IngredientTypeTarget,row?:string,engine=new Engine(book)){
  const table=allTables(book).find(table=>table.id===target.table),sheet=table&&allSheets(book).find(sheet=>sheet.id===table.sheet),column=table?.columns.find(column=>column.id===target.column);
  if(!table||!sheet||!column)throw Error('Restore the mapped Ingredients Type field before choosing a Type.');
  if(row!==undefined&&!table.rows.includes(row))throw Error('The Ingredient row changed. Reopen its Type dropdown.');
  const next=table.rows.length?undefined:sheet.rows[sheet.rows.findIndex(row=>row.id===table.header)+1]?.id;
  const occupied=next&&allTables(book).some(other=>other.id!==table.id&&other.sheet===sheet.id&&[other.header,...other.rows].includes(next)&&other.columns.some(field=>field.column===column.column));
  const assigned=new Set(row?[row]:table.rows.length?table.rows:[table.header,...(next&&!occupied?[next]:[])]);
  const validations=sheet.validations.filter(validation=>validation.columns.includes(column.column)&&validation.rows.some(row=>assigned.has(row)));
  if(!validations.length)throw Error('Restore the Ingredients Type dropdown; no Type options are invented.');
  const validation=validations[0],origin=row??validation.rows.find(row=>assigned.has(row))!,signature=definition(book,validation,origin,column.column);
  if(validations.some(validation=>definition(book,validation,row??validation.rows.find(row=>assigned.has(row))!,column.column)!==signature))throw Error('The mapped Ingredients Type field has conflicting dropdown sources.');
  const groups=validationChoiceGroups(book,validation,origin,column.column,engine).map(group=>({...group,choices:group.choices.filter(choice=>choice.value.trim())}));
  if(!groups.some(group=>group.choices.length))throw Error('The Ingredients Type dropdown has no resolvable nonblank options.');
  const context={target:{...target},validation,row:origin,column,definition:signature,groups},index=new Map<string,Map<string,DropdownChoice|null>|null>();
  for(const group of groups){
    if(index.has(group.id)){index.set(group.id,null);continue;}
    const choices=new Map<string,DropdownChoice|null>();
    for(const choice of group.choices){const key=choiceKey(choice);choices.set(key,choices.has(key)?null:choice);}
    index.set(group.id,choices);
  }
  contextChoices.set(context,index);return context;
}
function findChoice(context:ReturnType<typeof ingredientTypeDropdown>,groupId:string,selected:Pick<DropdownChoice,'value'|'binding'>):DropdownChoice{
  const group=contextChoices.get(context)?.get(groupId);
  if(!group)throw Error('The selected Type dropdown source is missing or ambiguous. Choose its Type again.');
  const choice=group.get(choiceKey(selected));
  if(!choice)throw Error('The selected Type option no longer belongs to its mapped dropdown or is ambiguous. Choose its Type again.');
  return choice;
}
function selection(context:ReturnType<typeof ingredientTypeDropdown>,group:string,choice:DropdownChoice):IngredientTypeSelection{
  return{value:choice.value,...(choice.binding?{binding:clone(choice.binding)}:{}),...(choice.source!==undefined?{source:choice.source}:{}),
    target:{...context.target},validation:context.validation.id,group,definition:context.definition};
}
export function ingredientTypeOptions(context:ReturnType<typeof ingredientTypeDropdown>):{group:string;name:string;selection:IngredientTypeSelection}[]{
  return context.groups.flatMap(group=>group.choices.map(choice=>({group:group.id,name:group.name,selection:selection(context,group.id,findChoice(context,group.id,choice))})));
}
export function matchIngredientTypeLabel(context:ReturnType<typeof ingredientTypeDropdown>,label:string):IngredientTypeSelection|undefined{
  const normalized=label.trim().toLowerCase();
  if(!normalized)return;
  let labels=contextLabels.get(context);
  if(!labels){
    labels=new Map();
    for(const option of ingredientTypeOptions(context)){
      const key=option.selection.value.trim().toLowerCase();
      labels.set(key,labels.has(key)?null:option.selection);
    }
    contextLabels.set(context,labels);
  }
  const selected=labels.get(normalized);
  return selected?clone(selected):undefined;
}
export function selectIngredientType(book:Workbook,target:IngredientTypeTarget,row:string|undefined,group:string,choice:DropdownChoice,engine?:Engine):IngredientTypeSelection{
  const context=ingredientTypeDropdown(book,target,row,engine);
  return selection(context,group,findChoice(context,group,choice));
}
export function resolveIngredientTypeSelection(book:Workbook,selection:IngredientTypeSelection,target:IngredientTypeTarget,row?:string,engine?:Engine):DropdownChoice{
  validateIngredientTypeSelection(selection);
  if(selection.target.table!==target.table||selection.target.column!==target.column)throw Error('The Ingredients Type field mapping changed. Choose its Type again.');
  return resolveIngredientTypeSelectionInContext(ingredientTypeDropdown(book,target,row,engine),selection);
}
export function resolveIngredientTypeSelectionInContext(context:ReturnType<typeof ingredientTypeDropdown>,selection:IngredientTypeSelection):DropdownChoice{
  validateIngredientTypeSelection(selection);
  if(selection.target.table!==context.target.table||selection.target.column!==context.target.column)throw Error('The Ingredients Type field mapping changed. Choose its Type again.');
  if(context.validation.id!==selection.validation||context.definition!==selection.definition)throw Error('The Ingredients Type dropdown source changed. Choose its Type again.');
  return clone(findChoice(context,selection.group,selection));
}
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const text=(value:unknown):value is string=>typeof value==='string'&&value.length<=1_000_000;
const identity=(value:unknown)=>typeof value==='string'&&value.length>0&&value.length<=512;
export function validateIngredientTypeSelection(value:unknown):asserts value is IngredientTypeSelection{
  if(!record(value)||Object.keys(value).some(key=>!['value','binding','source','target','validation','group','definition'].includes(key))||!text(value.value)||!value.value.trim()||
    !identity(value.validation)||!text(value.group)||!value.group||!text(value.definition)||!value.definition||
    !record(value.target)||Object.keys(value.target).some(key=>!['table','column'].includes(key))||!identity(value.target.table)||!identity(value.target.column)||
    value.source!==undefined&&!text(value.source)||
    value.binding!==undefined&&(!record(value.binding)||Object.keys(value.binding).some(key=>!['table','row','column'].includes(key))||!identity(value.binding.table)||!identity(value.binding.row)||!identity(value.binding.column))){
    throw Error('Invalid saved Ingredient Type selection.');
  }
}
