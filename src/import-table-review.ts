import {allSheets,allTables,getCell,isFault,key,setInput,type Validation,type Workbook} from './model';
import {createFoodCaptureContext,ingredientMapping,ingredientSource,nutrients,type FoodValues,type FoodCaptureContext} from './food-capture';
import {mealLogConfig,type MealField} from './meal-log';
import {mealFields} from './meal-fields';
import {Engine,scalar} from './formula';
import {addIngredientTableRows} from './ingredient-table';
import {writeIngredientValues} from './ingredient-edit';
import {ingredientConsumptionCalculations} from './ingredient-calculation';
import {ingredientTypeDropdown,resolveIngredientTypeSelection,resolveIngredientTypeSelectionInContext,validateIngredientTypeSelection,type IngredientTypeSelection} from './ingredient-type';
import {strictNutritionNumber} from './nutrition-table';

export const importTableServingFields=['weight','amount','unit'] as const;
export interface ImportTableChoice{
  ingredient?:boolean;
  overwriteMaster?:boolean;
  reference?:Partial<Record<typeof importTableServingFields[number],string>>;
  typeSelection?:IngredientTypeSelection|null;
}
export type ImportTableChoices=Record<string,ImportTableChoice>;
export interface ImportTableEntry{
  key:string;kind:'ingredient'|'master'|'linked';
  target:{table:string;row:string};values:FoodValues;
  reviewedTypeSelection?:IngredientTypeSelection|null;
  sourceValues?:FoodValues;type?:string;typeBinding?:IngredientTypeSelection['binding'];
}
export interface ImportedIngredient{key:string;target:{table:string;row:string};values:FoodValues;typeSelection?:IngredientTypeSelection|null}
export function validateImportTableChoices(value:unknown):asserts value is ImportTableChoices|undefined{
  if(value===undefined)return;
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length>10000)throw Error('Invalid saved Import table choices.');
  for(const [id,choice]of Object.entries(value)){
    if(!id||id.length>1024||!choice||typeof choice!=='object'||Array.isArray(choice)||
      Object.keys(choice).some(field=>!['ingredient','overwriteMaster','reference','typeSelection'].includes(field))||
      choice.ingredient!==undefined&&typeof choice.ingredient!=='boolean'||choice.overwriteMaster!==undefined&&typeof choice.overwriteMaster!=='boolean')throw Error('Invalid saved Import table row choice.');
    if(choice.reference!==undefined){
      if(!choice.reference||typeof choice.reference!=='object'||Array.isArray(choice.reference)||
        Object.entries(choice.reference).some(([field,text])=>!importTableServingFields.includes(field as typeof importTableServingFields[number])||typeof text!=='string'||text.length>2_000_000))throw Error('Invalid saved Import table reference.');
    }
    if(choice.typeSelection!==undefined&&choice.typeSelection!==null)validateIngredientTypeSelection(choice.typeSelection);
  }
}
function mapped(book:Workbook,identity:{table:string;row:string},isIngredient=false){
  const table=allTables(book).find(table=>table.id===identity.table),sheet=table&&allSheets(book).find(sheet=>sheet.id===table.sheet);
  if(!table||!sheet||!table.rows.includes(identity.row))throw Error('The exact reviewed table row was removed.');
  const fields=new Map<MealField|'type',string>();
  if(isIngredient){
    const ingredient=ingredientMapping(book);
    if(ingredient.table!==table.id)throw Error('Restore the reviewed Ingredients table mapping.');
    for(const [field,id]of Object.entries(ingredient.fields)){
      const column=table.columns.find(column=>column.id===id);if(column)fields.set(field as MealField|'type',column.column);
    }
  }else{
    const config=mealLogConfig(book,sheet);
    if(config.table!==table.id)throw Error('Restore the reviewed Master table mapping.');
    for(const [field,id]of Object.entries(config.fields)){
      const column=table.columns.find(column=>column.id===id);if(column)fields.set(field as MealField,column.column);
    }
  }
  return{table,sheet,fields};
}
export function reviewedImportTableReference(values:FoodValues,choice:ImportTableChoice):FoodValues{
  const reference={...values,...choice.reference};
  const weight=strictNutritionNumber(reference.weight??'','Reference grams',false),amount=strictNutritionNumber(reference.amount??'','Reference amount',false);
  if(!((weight??0)>0)&&!((amount??0)>0))throw Error('Enter positive reference grams or a positive reference amount.');
  if(!!reference.amount?.trim()!==!!reference.unit?.trim())throw Error('Reference amount and unit must be supplied together.');
  return reference;
}
export function reviewImportTableChoices(book:Workbook,entries:{key:string;kind:'ingredient'|'master';values:FoodValues}[],choices:ImportTableChoices|undefined):void{
  validateImportTableChoices(choices);if(!choices)return;
  const rows=new Map(entries.map(entry=>[entry.key,entry]));
  let context:FoodCaptureContext|undefined;
  for(const [id,choice]of Object.entries(choices)){
    const entry=rows.get(id);if(!entry)throw Error('The Import table review rows changed. Process and review the current table again.');
    if(choice.overwriteMaster)throw Error('Overwrite Master is available only for tracked rows.');
    if(entry.kind!=='ingredient'&&!choice.ingredient)continue;
    reviewedImportTableReference(entry.values,choice);
    const mapping=ingredientMapping(book);
    if(choice.typeSelection){
      const column=mapping.fields.type;
      if(!column)throw Error('Restore the mapped Ingredients Type field.');
      context??=createFoodCaptureContext(book);
      resolveIngredientTypeSelection(book,choice.typeSelection,{table:mapping.table,column},undefined,context.engine);
    }
  }
}
export function applyImportTableChoices(book:Workbook,entries:ImportTableEntry[],choices:ImportTableChoices|undefined,beforeCreation?:Workbook):ImportedIngredient[]{
  validateImportTableChoices(choices);
  if(!choices||!Object.keys(choices).length)return[];
  const byKey=new Map(entries.map(entry=>[entry.key,entry]));
  for(const id of Object.keys(choices))if(!byKey.has(id))throw Error('The Import table review rows changed. Process and review the current table again.');
  const additions:ImportedIngredient[]=[];
  for(const entry of entries)entry.sourceValues??={...entry.values};
  const references=new Map<string,{identity:{table:string;row:string};values:FoodValues;overwrite:boolean}>();
  const inheritedTypes=new Map<string,{source:string;columns:ReadonlySet<string>;definition:string;donor?:{id:string;rows:ReadonlySet<string>}}>(),existingTypeRules=new Set<string>(),createdRows=new Set<string>(),inheritedRules=new Set<string>();
  const ruleSource=(validation:Validation)=>JSON.stringify(Object.fromEntries(Object.entries(validation).filter(([field])=>!['id','rows','columns'].includes(field))));
  let writeContext:FoodCaptureContext|undefined;
  const captureTypes=(sourceBook:Workbook,createdEntries:ImportTableEntry[])=>{
    if(!createdEntries.some(entry=>choices[entry.key].typeSelection))return;
    const mapping=ingredientMapping(sourceBook),column=mapping.fields.type;
    if(!column)throw Error('Restore the mapped Ingredients Type field.');
    const engine=(sourceBook===book?writeContext??=createFoodCaptureContext(book):createFoodCaptureContext(sourceBook)).engine;
    const context=ingredientTypeDropdown(sourceBook,{table:mapping.table,column},undefined,engine);
    const table=allTables(sourceBook).find(table=>table.id===mapping.table)!,sheet=allSheets(sourceBook).find(sheet=>sheet.id===table.sheet)!;
    for(const validation of sheet.validations)existingTypeRules.add(validation.id);
    const anchor=table.rows.at(-1);
    const donor=anchor?ingredientTypeDropdown(sourceBook,{table:mapping.table,column},anchor,engine):context;
    const source=ruleSource(context.validation);
    const equivalentDonor=donor.definition===context.definition&&ruleSource(donor.validation)===source;
    const inherited={source,columns:new Set(context.validation.columns),definition:context.definition,
      ...(equivalentDonor?{donor:{id:donor.validation.id,rows:new Set(donor.validation.rows)}}:{})};
    for(const entry of createdEntries){
      const selected=choices[entry.key].typeSelection;
      if(!selected)continue;
      resolveIngredientTypeSelectionInContext(context,selected);
      if(equivalentDonor)resolveIngredientTypeSelectionInContext(donor,{...selected,validation:donor.validation.id});
      inheritedTypes.set(entry.key,inherited);
    }
  };
  if(beforeCreation){
    const originalRows=new Map(allTables(beforeCreation).map(table=>[table.id,new Set(table.rows)]));
    const createdEntries=entries.filter(entry=>entry.kind==='ingredient'&&!originalRows.get(entry.target.table)?.has(entry.target.row));
    for(const entry of createdEntries)createdRows.add(entry.target.row);
    captureTypes(beforeCreation,createdEntries.filter(entry=>choices[entry.key]));
  }
  const writeReference=(entry:ImportTableEntry,choice:ImportTableChoice,identity=entry.target)=>{
    const values=reviewedImportTableReference(entry.values,choice);
    writeContext??=createFoodCaptureContext(book);
    const source=ingredientSource(writeContext,identity),columnCount=source.table.columns.length,sheetColumnCount=source.sheet.columns.length;
    let type:string|undefined=entry.kind==='ingredient'||!source.mapping.fields.type?undefined:'',binding:IngredientTypeSelection['binding'];
    if(choice.typeSelection!==undefined){
      if(choice.typeSelection===null)type='';
      else{
        const column=source.table.columns.find(column=>column.id===source.mapping.fields.type);
        if(!column)throw Error('Restore the mapped Ingredients Type field.');
        const context=ingredientTypeDropdown(book,{table:identity.table,column:column.id},identity.row,writeContext.engine),original=inheritedTypes.get(entry.key);
        let selection=choice.typeSelection;
        if(original&&context.validation.id!==selection.validation){
          const inherited=context.validation;
          // Native append may extend its existing donor or split a new rule from it.
          const donor=original.donor;
          const extendedDonor=!!donor&&inherited.id===donor.id&&inherited.rows.every(row=>createdRows.has(row)||donor.rows.has(row));
          const createdRule=!existingTypeRules.has(inherited.id)&&inherited.rows.every(row=>createdRows.has(row));
          if(context.definition!==original.definition||!inherited.columns.every(column=>original.columns.has(column))||
            ruleSource(inherited)!==original.source||!inheritedRules.has(inherited.id)&&!extendedDonor&&!createdRule)
            throw Error('The Ingredients Type dropdown source changed. Choose its Type again.');
          inheritedRules.add(inherited.id);
          selection={...selection,validation:inherited.id};
        }
        const selected=resolveIngredientTypeSelectionInContext(context,selection);
        type=selected.value;binding=selected.binding;
      }
      entry.reviewedTypeSelection=choice.typeSelection;
      if(entry.kind==='ingredient'){entry.type=type;entry.typeBinding=binding;}
    }
    writeIngredientValues(book,identity,{...values,...(type!==undefined?{type}:{})},writeContext,binding);
    if(source.table.columns.length!==columnCount||source.sheet.columns.length!==sheetColumnCount)writeContext=undefined;
    else writeContext.engine.invalidate(source.table.columns.map(column=>`${source.sheet.id}:${identity.row}:${column.column}`));
    references.set(entry.key,{identity,values,overwrite:!!choice.overwriteMaster});
  };
  for(const entry of entries)if(entry.kind==='ingredient'&&choices[entry.key])writeReference(entry,choices[entry.key]);
  const newEntries=entries.filter(entry=>entry.kind==='master'&&choices[entry.key]?.ingredient);
  captureTypes(book,newEntries);
  const newRows=newEntries.length?addIngredientTableRows(book,newEntries.length):[];
  for(const identity of newRows)createdRows.add(identity.row);
  if(newRows.length)writeContext=undefined;
  for(const [index,entry]of newEntries.entries()){
    const choice=choices[entry.key],identity=newRows[index];
    writeReference(entry,choice,identity);
    additions.push({key:entry.key,target:identity,values:{...references.get(entry.key)!.values},typeSelection:choice.typeSelection??null});
    const target=mapped(book,entry.target),source=mapped(book,identity,true);
    const sourceFood=source.table.columns.find(column=>column.column===source.fields.get('food')),food=target.fields.get('food');
    if(!sourceFood||!food)throw Error('Restore the mapped Ingredient and Master name fields.');
    target.sheet.cells[key(entry.target.row,food)]={...getCell(target.sheet,entry.target.row,food),value:undefined,formula:undefined,binding:{table:identity.table,row:identity.row,column:sourceFood.id}};
    const calculations=ingredientConsumptionCalculations({sheet:target.sheet.id,row:entry.target.row,fields:target.fields},{sheet:source.sheet.id,row:identity.row,fields:source.fields});
    for(const field of nutrients){
      const column=target.fields.get(field);
      if(!column)throw Error(`Restore the mapped Master ${field} field.`);
      target.sheet.cells[key(entry.target.row,column)]={...getCell(target.sheet,entry.target.row,column),value:undefined,calculation:undefined,formula:calculations.nutrition.get(field)};
    }
    const reference=references.get(entry.key)!;
    const portion=choice.overwriteMaster?reference.values:entry.values,column=target.fields.get('weight');
    if(column&&!portion.weight?.trim()&&portion.amount?.trim())target.sheet.cells[key(entry.target.row,column)]={...getCell(target.sheet,entry.target.row,column),value:undefined,calculation:undefined,formula:calculations.weight};
  }
  let referenceEngine:Engine|undefined;
  for(const entry of entries){
    const choice=choices[entry.key];
    if(entry.kind==='ingredient'||!choice?.overwriteMaster)continue;
    if(!choice.ingredient&&entry.kind!=='linked')throw Error('Choose an Ingredient reference before overwriting Master serving values.');
    const target=mapped(book,entry.target),foodColumn=target.fields.get('food'),binding=foodColumn?getCell(target.sheet,entry.target.row,foodColumn)?.binding:undefined;
    const linked=binding?mapped(book,binding,true):undefined;
    const reference=references.get(entry.key)?.values??(linked?Object.fromEntries(importTableServingFields.map(field=>{
      const column=linked.fields.get(field),value=column?scalar((referenceEngine??=new Engine(book)).cell(linked.sheet.id,binding!.row,column)):'';
      if(isFault(value))throw Error(`The Ingredient reference ${field} could not be calculated.`);
      return[field,value==null?'':String(value)];
    })):{...entry.values,...choice.reference});
    const linkedSource=entry.kind==='linked'&&binding?entries.find(source=>source.kind==='ingredient'&&source.target.table===binding.table&&source.target.row===binding.row):undefined;
    const original=entry.kind==='linked'?linkedSource?.sourceValues:entry.sourceValues;
    if(!original||!importTableServingFields.some(field=>{
      const before=String(original[field]??'').trim(),after=String(reference[field]??'').trim();
      return field==='unit'?before.toLowerCase()!==after.toLowerCase():before===''||after===''?before!==after:Number(before)!==Number(after);
    }))throw Error('The Ingredient reference no longer differs. Review the current serving values before overwriting Master.');
    for(const field of importTableServingFields){
      const column=target.fields.get(field);
      if(!column)throw Error(`Restore the mapped Master ${field} field.`);
      setInput(book,target.sheet,entry.target.row,column,field==='unit'?"'"+(reference[field]??''):reference[field]??'');
    }
    referenceEngine?.invalidate(importTableServingFields.flatMap(field=>{const column=target.fields.get(field);return column?[`${target.sheet.id}:${entry.target.row}:${column}`]:[];}));
  }
  const engine=new Engine(book);
  for(const entry of entries){
    const target=mapped(book,entry.target,entry.kind==='ingredient');
    for(const field of ['food',...importTableServingFields,...nutrients] as const){
      const column=target.fields.get(field);if(!column)continue;
      const value=scalar(engine.cell(target.sheet.id,entry.target.row,column));
      if(isFault(value))throw Error(`The reviewed ${field} could not be calculated: ${value.error}`);
      entry.values[field]=value==null?'':String(value);
    }
  }
  return additions;
}
export function validateImportTableReceiptValues(actual:FoodValues,expected:FoodValues,choice:ImportTableChoice|undefined,kind:'ingredient'|'master'):void{
  for(const [field,value]of Object.entries(expected)){
    if(actual[field as keyof FoodValues]===value)continue;
    if(kind==='ingredient'&&importTableServingFields.includes(field as typeof importTableServingFields[number])&&choice?.reference?.[field as typeof importTableServingFields[number]]!==undefined){
      const reference=choice.reference[field as typeof importTableServingFields[number]]!;
      if(field==='unit'?actual.unit!==reference:Number(actual[field as keyof FoodValues])!==Number(reference))throw Error('Imported reference values do not match the reviewed input.');
    }else if(kind==='master'&&choice?.ingredient&&(nutrients.includes(field as typeof nutrients[number])||field==='weight'&&!expected.weight?.trim())){
      strictNutritionNumber(actual[field as keyof FoodValues]??'',`Imported ${field}`);
    }else if(kind==='master'&&choice?.overwriteMaster&&importTableServingFields.includes(field as typeof importTableServingFields[number])){
      if(field!=='unit')strictNutritionNumber(actual[field as keyof FoodValues]??'',`Imported ${field}`,false);
    }else throw Error('Imported receipt values do not match the reviewed input.');
  }
}
export function validateImportTableFoodValues(value:unknown):asserts value is FoodValues{
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.entries(value).some(([field,text])=>!mealFields.includes(field as MealField)||typeof text!=='string'||text.length>2_000_000))throw Error('Invalid imported receipt values.');
}
export function validateImportedIngredients(value:unknown,keys:ReadonlySet<string>,choices:ImportTableChoices|undefined):asserts value is ImportedIngredient[]|undefined{
  if(value===undefined){if(keys.size)throw Error('Missing imported Ingredient additions.');return;}
  if(!Array.isArray(value)||value.length>5000||value.length!==keys.size)throw Error('Invalid imported Ingredient additions.');
  const seen=new Set<string>(),targets=new Set<string>();
  for(const entry of value){
    if(!entry||typeof entry!=='object'||typeof entry.key!=='string'||!keys.has(entry.key)||seen.has(entry.key)||!entry.target||typeof entry.target.table!=='string'||!entry.target.table||typeof entry.target.row!=='string'||!entry.target.row||targets.has(`${entry.target.table}:${entry.target.row}`))throw Error('Invalid imported Ingredient addition identity.');
    validateImportTableFoodValues(entry.values);
    if(entry.typeSelection!==undefined&&entry.typeSelection!==null)validateIngredientTypeSelection(entry.typeSelection);
    if(JSON.stringify(entry.typeSelection)!==JSON.stringify(choices?.[entry.key]?.typeSelection??null))throw Error('Imported Ingredient Type does not match its reviewed choice.');
    if(entry.typeSelection&&entry.typeSelection.target.table!==entry.target.table)throw Error('Imported Ingredient Type targets a different table.');
    seen.add(entry.key);targets.add(`${entry.target.table}:${entry.target.row}`);
  }
}
