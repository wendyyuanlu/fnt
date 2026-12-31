import {allSheets,allTables,clone,getCell,key,setInput,uid,validateTableRowTemplates,type Validation,type Workbook} from './model';
import {captureData,ingredientMapping,nutrients,type FoodValues,type NutritionTarget} from './food-capture';
import {addIngredientTableRows} from './ingredient-table';
import {addMasterFood,addMasterFoods,createMasterDay,masterLogging,reviewMasterFoods} from './day-logging';
import {mealLogConfig,mealLogContext,markMealNeedsNutrition,type MealField} from './meal-log';
import {compile,Engine} from './formula';
import {validationChoiceGroups} from './references';
import {excelDateText,parseDateInput} from './dates';
import {converterMappingFields,hasNutritionTableIdentity,mapNutritionTable,separateDescription,strictNutritionNumber,validConverterRow,type ConverterRow,type ParsedNutritionTable} from './nutrition-table';
import {ingredientTypeDropdown,ingredientTypeOptions,matchIngredientTypeLabel,resolveIngredientTypeSelectionInContext,validateIngredientTypeSelection,type IngredientTypeSelection} from './ingredient-type';
import type {DropdownChoice} from './references';
import {applyImportTableChoices,reviewImportTableChoices,validateImportTableChoices,validateImportTableReceiptValues,validateImportTableFoodValues,validateImportedIngredients,type ImportTableChoices,type ImportTableEntry,type ImportedIngredient} from './import-table-review';
import {addNutritionMealRows,nutritionMealDestinations,reviewNutritionMealInsertion,type NutritionMealPosition} from './nutrition-meals';

export interface StandaloneDestination extends NutritionTarget{
  kind:'master'|'ingredients'|'meals';fields:Partial<Record<MealField|'type',string>>;
  meal?:NutritionMealPosition;
}
export interface StandaloneConverterState{
  schema:1;operation:string;raw:string;html:string;parsed?:ParsedNutritionTable;rows:ConverterRow[];
  processedRaw?:string;removeDescription:boolean;target?:StandaloneDestination;date:string;types:string[];
  typeSelections?:(IngredientTypeSelection|null)[];
  status:'editing'|'applying'|'applied'|'failed';
  pendingMapping?:ParsedNutritionTable['mapping'];
  preview?:ImportTableChoices;
}
export interface StandaloneReview{
  operation:string;raw:string;html:string;parsed:ParsedNutritionTable;rows:ConverterRow[];
  removeDescription:boolean;target:StandaloneDestination;date:string;types:string[];
  typeSelections?:(IngredientTypeSelection|null)[];
  preview?:ImportTableChoices;
}
export interface StandaloneReceipt{
  schema:1;id:string;operation:string;signature:string;created:string;review:StandaloneReview;
  entries:{target:{table:string;row:string};values:FoodValues;sourceValues?:FoodValues;type?:string;typeSelection?:IngredientTypeSelection;reviewedTypeSelection?:IngredientTypeSelection|null;removedDescription?:string}[];
  ingredientAdditions?:ImportedIngredient[];
}
export interface StandaloneImportPlan{
  signature:string;alreadyApplied:boolean;date?:number;
  entries:{values:FoodValues;type?:string;typeSelection?:IngredientTypeSelection;typeChoice?:DropdownChoice;removedDescription?:string}[];
}
export function newStandaloneConverterState():StandaloneConverterState{
  return{schema:1,operation:uid(),raw:'',html:'',rows:[],removeDescription:false,date:'',types:[],status:'editing'};
}
function orderedFields(fields:StandaloneDestination['fields']){
  return Object.fromEntries(Object.entries(fields).sort(([a],[b])=>a.localeCompare(b)));
}
export function standaloneTypeSelectionKey(selection:IngredientTypeSelection):string{
  return JSON.stringify({value:selection.value,target:{table:selection.target.table,column:selection.target.column},validation:selection.validation,group:selection.group,definition:selection.definition,
    ...(selection.binding?{binding:{table:selection.binding.table,row:selection.binding.row,column:selection.binding.column}}:{}),...(selection.source!==undefined?{source:selection.source}:{})});
}
export function standaloneSignature(review:StandaloneReview):string{
  return JSON.stringify({operation:review.operation,rows:review.rows,removeDescription:review.removeDescription,target:{kind:review.target.kind,sheet:review.target.sheet,table:review.target.table,fields:orderedFields(review.target.fields),...(review.target.meal?{meal:review.target.meal}:{})},date:review.date,types:review.types,
    ...(review.typeSelections?{typeSelections:review.typeSelections.map(selection=>selection?standaloneTypeSelectionKey(selection):null)}:{}),...(review.preview?{preview:review.preview}:{})});
}
export function standaloneReview(state:StandaloneConverterState):StandaloneReview{
  validateStandaloneState(state);
  if(state.pendingMapping)throw Error('Rebuild the pending column mapping before reviewing or adding.');
  if(!state.parsed||state.processedRaw!==state.raw)throw Error('Process the current table before reviewing an Add.');
  if(!state.target)throw Error('Choose Master or Ingredients explicitly before reviewing an Add.');
  return clone({operation:state.operation,raw:state.raw,html:state.html,parsed:state.parsed,rows:state.rows,removeDescription:state.removeDescription,target:state.target,date:state.date,types:state.types,...(state.typeSelections?{typeSelections:state.typeSelections}:{}),...(state.preview?{preview:state.preview}:{})});
}
export function remapStandaloneTable(state:StandaloneConverterState,mapping:ParsedNutritionTable['mapping']):StandaloneConverterState{
  if(!state.parsed)throw Error('Process a table before changing the mapping.');
  const parsed={...state.parsed,mapping},rows=mapNutritionTable(parsed);
  return{...state,parsed,rows,types:rows.map(row=>row.type??''),typeSelections:undefined,preview:undefined,pendingMapping:undefined,status:'editing'};
}
export function mapStandaloneTypeLabels<T extends StandaloneConverterState|StandaloneReview>(book:Workbook,state:T):T{
  if(state.target?.kind!=='ingredients'||!state.types.some(value=>value.trim())||state.typeSelections?.every(Boolean))return state;
  const context=ingredientTypeDropdown(book,{table:state.target.table,column:state.target.fields.type!});
  let next=state;
  for(const [index,value]of state.types.entries()){
    if(state.typeSelections?.[index]||!value.trim())continue;
    const selected=matchIngredientTypeLabel(context,value);
    if(!selected||!selected.binding&&selected.value===value)continue;
    if(next===state)next={...state,rows:[...state.rows],types:[...state.types],
      typeSelections:state.typeSelections?[...state.typeSelections]:state.rows.map(()=>null)};
    next.typeSelections![index]=selected;next.types[index]=selected.value;
    if(next.rows[index].type!==undefined)next.rows[index]={...next.rows[index],type:selected.value};
  }
  return next;
}
export function standaloneDestinations(book:Workbook,includeMeals=false):(StandaloneDestination&{label:string})[]{
  const result:(StandaloneDestination&{label:string})[]=[];
  for(const sheet of book.sheets){
    if(!sheet.dayLogging&&!sheet.mealLog&&!book.tables.some(table=>table.sheet===sheet.id&&table.name==='Master'))continue;
    const context=mealLogContext(book,sheet),day=masterLogging(book,sheet);
    if(day.table.id!==context.table.id)throw Error('The Master logging and Meal log mappings disagree. Restore them before adding a table.');
    result.push({kind:'master',sheet:sheet.id,table:context.table.id,fields:Object.fromEntries([...context.fields].map(([field,column])=>[field,column.id])),label:`Master - ${sheet.name}`});
  }
  if(allTables(book).some(table=>table.name.toLowerCase()==='ingredients')||book.foodCapture?.ingredientMappings.length||book.sheets.some(sheet=>sheet.mealLog?.ingredients)){
    const mapping=ingredientMapping(book),table=allTables(book).find(table=>table.id===mapping.table);
    if(!table||!book.sheets.some(sheet=>sheet.id===table.sheet))throw Error('The configured Ingredients table is not writable.');
    result.push({kind:'ingredients',sheet:table.sheet,table:table.id,fields:{...mapping.fields},label:'Ingredients'});
  }
  if(includeMeals)result.push(...nutritionMealDestinations(book));
  return result;
}
export function nutritionTableDestination(book:Workbook,target:StandaloneDestination){
  const current=standaloneDestinations(book,target.kind==='meals').find(item=>item.kind===target.kind&&item.sheet===target.sheet&&item.table===target.table);
  const fields={...current?.fields};
  if(target.kind==='ingredients')for(const field of ['notes','raw'] as const)if(target.fields[field]===undefined)delete fields[field];
  if(!current||JSON.stringify(orderedFields(fields))!==JSON.stringify(orderedFields(target.fields)))throw Error('The chosen destination or field mapping changed. Choose it again and review before adding.');
  const table=allTables(book).find(table=>table.id===current.table)!,sheet=allSheets(book).find(sheet=>sheet.id===current.sheet)!;
  return{table,sheet,fields:current.fields};
}
function standaloneTypeDropdown(book:Workbook,target:StandaloneDestination){
  const {table,sheet,fields}=nutritionTableDestination(book,target),column=table.columns.find(column=>column.id===fields.type);
  if(!column)throw Error('Restore the Ingredients Type field before adding Ingredients.');
  const next=table.rows.length?undefined:sheet.rows[sheet.rows.findIndex(row=>row.id===table.header)+1]?.id;
  const occupied=next&&allTables(book).some(other=>other.id!==table.id&&other.sheet===sheet.id&&[other.header,...other.rows].includes(next)&&other.columns.some(field=>field.column===column.column));
  const assigned=new Set(table.rows.length?table.rows:[table.header,...(next&&!occupied?[next]:[])]);
  const validations=sheet.validations.filter(validation=>validation.columns.includes(column.column)&&validation.rows.some(row=>assigned.has(row)));
  if(!validations.length)throw Error('Restore the Ingredients Type dropdown before adding Ingredients; no Type options are invented. For an empty table, assign it to the Type header or the first available row directly below it.');
  const source=(validation:typeof validations[number])=>JSON.stringify([validation.sheet,validation.source,validation.values]);
  if(validations.some(validation=>source(validation)!==source(validations[0])))throw Error('The Ingredients Type column has different dropdown sources. Make them consistent before adding Ingredients.');
  const validation=validations[0],row=validation.rows.find(row=>assigned.has(row))!;
  return{validation,row,column};
}
export function standaloneTypeChoices(book:Workbook,target:StandaloneDestination):string[]{
  if(target.kind!=='ingredients')return[];
  const {validation,row,column}=standaloneTypeDropdown(book,target),engine=new Engine(book);
  const choices=[...new Set(validationChoiceGroups(book,validation,row,column.column,engine).flatMap(group=>group.choices.map(choice=>choice.value)).filter(value=>value.trim()))];
  if(!choices.length)throw Error('The Ingredients Type dropdown has no resolvable nonblank options. Restore its assigned source before adding Ingredients.');
  return choices;
}
export function standaloneTypeSelections(book:Workbook,target:StandaloneDestination):IngredientTypeSelection[]{
  if(target.kind!=='ingredients'||!target.fields.type)return[];
  const mapped={table:target.table,column:target.fields.type},engine=new Engine(book),context=ingredientTypeDropdown(book,mapped,undefined,engine);
  return ingredientTypeOptions(context).map(option=>option.selection);
}
function reviewedType(context:ReturnType<typeof ingredientTypeDropdown>,literals:ReadonlyMap<string,DropdownChoice|null>,review:StandaloneReview,index:number):{selection?:IngredientTypeSelection;choice:DropdownChoice}{
  const selected=review.typeSelections?.[index],value=review.types[index];
  if(selected){
    if(selected.value!==value)throw Error(`Row ${index+1}: saved Type value and selection disagree. Choose its Type again.`);
    return{selection:selected,choice:resolveIngredientTypeSelectionInContext(context,selected)};
  }
  if(value==='')return{choice:{value:''}};
  const choice=literals.get(value);
  if(!choice)throw Error(`Row ${index+1}: this label has no unique existing Type option. Choose an existing Type or leave it blank.`);
  return{choice};
}
function reviewedValues(review:StandaloneReview){
  if(hasNutritionTableIdentity(review.parsed)||review.rows.some(row=>row.id.trim())){
    throw Error('This table contains Batch or Item IDs. Process it again to match its saved nutrition request; tracked responses cannot be added as untracked new rows.');
  }
  if(!review.rows.length)throw Error('Process at least one result row before adding.');
  if(review.target.kind==='master'&&review.typeSelections?.some(Boolean))throw Error('Ingredient Type selections belong to Ingredients. Choose the Master destination again to clear its dropdown selections.');
  return review.rows.map((row,index)=>{
    if(review.target.kind==='ingredients'&&row.type?.trim()&&row.type!==review.types[index])throw Error(`Row ${index+1}: returned Type must match its selected Type exactly.`);
    if(!row.name.trim())throw Error(`Row ${index+1}: Dish Name is required.`);
    const separated=review.removeDescription?separateDescription(row.name):{name:row.name,description:''};
    const values:FoodValues={food:separated.name,weight:'',amount:'',unit:''};
    for(const field of nutrients)values[field]=String(strictNutritionNumber(row[field],`Row ${index+1} ${field}`,true,review.target.kind==='meals'));
    for(const field of ['weight','amount'] as const){
      const value=strictNutritionNumber(row[field],`Row ${index+1} ${field}`,false,review.target.kind==='meals');
      if(value!==undefined)values[field]=String(value);
    }
    if(row.unit.trim())values.unit=row.unit.trim();
    if(!!values.amount!==!!values.unit)throw Error(`Row ${index+1}: Amount and Unit must be supplied together.`);
    return{values,description:separated.description};
  });
}
export function preflightStandaloneImport(book:Workbook,review:StandaloneReview){
  review=mapStandaloneTypeLabels(book,review);
  const checked=standaloneReview({...review,schema:1,status:'editing',processedRaw:review.raw});
  const target=nutritionTableDestination(book,checked.target),rows=reviewedValues(checked);
  let date:number|undefined;
  let types:ReturnType<typeof reviewedType>[]|undefined;
  if(checked.target.kind==='master'){
    date=/^\d{4}-\d{2}-\d{2}$/.test(checked.date)?parseDateInput(checked.date):undefined;
    if(date===undefined||date<1||excelDateText(date)!==checked.date)throw Error('Choose a valid calendar date for Master.');
  }else if(checked.target.kind==='ingredients'){
    if(checked.types.length!==rows.length)throw Error('Choose a Type dropdown option or leave it blank for every Ingredient.');
    if(checked.types.every(value=>!value)&&!checked.typeSelections?.some(Boolean)){
      types=rows.map(()=>({choice:{value:''}}));
    }else{
      const context=ingredientTypeDropdown(book,{table:checked.target.table,column:checked.target.fields.type!}),literals=new Map<string,DropdownChoice|null>();
      for(const group of context.groups)for(const choice of group.choices)if(!choice.binding&&matchIngredientTypeLabel(context,choice.value))literals.set(choice.value,literals.has(choice.value)?null:choice);
      types=rows.map((_,index)=>reviewedType(context,literals,checked,index));
    }
  }else{
    reviewNutritionMealInsertion(book,checked.target,rows.length);
    if(checked.typeSelections?.some(Boolean)||Object.values(checked.preview??{}).some(choice=>choice.ingredient||choice.overwriteMaster||choice.reference||choice.typeSelection!==undefined))
      throw Error('Meals imports cannot apply Ingredient replacement or reference choices. Review the current Meals destination.');
  }
  const fields={...target.fields};
  for(const {values}of rows)for(const [field,value]of Object.entries(values)){
    if(value&&!target.table.columns.some(column=>column.id===fields[field as MealField]))throw Error(`Restore the destination ${field} field before adding; no values will be dropped.`);
  }
  return{rows,date,types};
}
export function reviewStandaloneImport(book:Workbook,review:StandaloneReview,receipts:readonly StandaloneReceipt[]=[]):StandaloneImportPlan{
  const signature=standaloneSignature(review),prior=receipts.find(receipt=>receipt.operation===review.operation);
  if(prior){
    reviewedValues(review);
    if(prior.signature!==signature)throw Error('This Add was already applied with different values. Start a new table instead.');
    return{signature,alreadyApplied:true,entries:prior.entries.map(({values,type,typeSelection,removedDescription})=>({values:clone(values),...(type!==undefined?{type}:{}),...(typeSelection?{typeSelection:clone(typeSelection)}:{}),...(removedDescription?{removedDescription}:{})}))};
  }
  review=mapStandaloneTypeLabels(book,review);
  const checked=preflightStandaloneImport(book,review);
  if(review.target.kind!=='meals')reviewImportTableChoices(book,checked.rows.map(({values},index)=>({key:`${review.operation}:${index}`,kind:review.target.kind==='ingredients'?'ingredient':'master',values})),review.preview);
  const sheet=allSheets(book).find(sheet=>sheet.id===review.target.sheet)!;
  if(review.target.kind==='master')reviewMasterFoods(book,sheet,checked.date!,checked.rows.length);
  else if(review.target.kind==='ingredients'){
    if(sheet.rows.length+checked.rows.length>100000)throw Error('There is not enough worksheet space to add the Ingredients.');
    validateTableRowTemplates(book,sheet,allTables(book).find(table=>table.id===review.target.table)!);
  }
  return{signature,alreadyApplied:false,date:checked.date,entries:checked.rows.map(({values,description},index)=>{
    const type=checked.types?.[index];
    return{values,...(type?{type:type.choice.value,...(type.selection?{typeSelection:clone(type.selection),typeChoice:clone(type.choice)}:{})}:{}),...(description?{removedDescription:description}:{})};
  })};
}
export function prepareStandaloneImport(book:Workbook,review:StandaloneReview,receipts:readonly StandaloneReceipt[]=[]){
  const plan=reviewStandaloneImport(book,review,receipts);
  if(plan.alreadyApplied)return{book:clone(book),receipt:clone(receipts.find(receipt=>receipt.operation===review.operation)!),alreadyApplied:true};
  const next=clone(book),target=nutritionTableDestination(next,review.target),entries:StandaloneReceipt['entries']=[];
  if(review.target.kind==='meals'&&captureData(next).schema<5)captureData(next).schema=5;
  const master=review.target.kind==='master'?masterLogging(next,target.sheet):undefined;
  const meal=master?mealLogConfig(next,target.sheet):undefined;
  const completeMaster=!!master&&meal?.table===target.table.id&&meal.fields.food===target.fields.food&&nutrients.every(field=>meal.fields[field]===target.fields[field])&&
    Object.values(target.fields).every(id=>id===undefined||![master.config.date,master.config.marker,master.config.label].includes(id));
  const nutritionComplete=()=>false;
  const emptyType=review.target.kind==='ingredients'&&!target.table.rows.length&&plan.entries.some(entry=>entry.type?.trim())?standaloneTypeDropdown(next,review.target):undefined;
  const typeValidation:Validation|undefined=emptyType?{...clone(emptyType.validation),id:uid(),rows:[],columns:[emptyType.column.column],
    source:emptyType.validation.values||emptyType.validation.source.startsWith('{')?emptyType.validation.source:JSON.stringify(compile(emptyType.validation.source,next,emptyType.validation.sheet,emptyType.row,emptyType.column.column))}:undefined;
  const write=(row:string,index:number)=>{
    const {values,removedDescription}=plan.entries[index];
    for(const [field,value]of Object.entries(values)){
      const column=target.table.columns.find(column=>column.id===target.fields[field as MealField]);
      if(column&&value!==undefined)setInput(next,target.sheet,row,column.column,['food','unit'].includes(field)?"'"+value:value);
    }
    if(review.target.kind==='ingredients'){
      const column=target.table.columns.find(column=>column.id===target.fields.type);
      const entry=plan.entries[index];
      if(column&&entry.typeChoice?.binding){
        const previous=getCell(target.sheet,row,column.column);
        target.sheet.cells[key(row,column.column)]={...previous,value:undefined,formula:undefined,original:undefined,calculation:previous.formula??previous.calculation,binding:clone(entry.typeChoice.binding)};
      }else if(column)setInput(next,target.sheet,row,column.column,"'"+entry.type);
    }else if(review.target.kind==='master')markMealNeedsNutrition(next,target.sheet,row,completeMaster?nutritionComplete:undefined);
    entries[index]={target:{table:target.table.id,row},values:clone(values),...(review.target.kind==='ingredients'?{type:plan.entries[index].type,...(plan.entries[index].typeSelection?{typeSelection:clone(plan.entries[index].typeSelection)}:{})}:{}),...(removedDescription?{removedDescription}:{})};
  };
  if(review.target.kind==='ingredients')addIngredientTableRows(next,plan.entries.length,(identity,index)=>write(identity.row,index));
  else if(review.target.kind==='meals')addNutritionMealRows(next,review.target,plan.entries.length,write);
  else{
    const day=createMasterDay(next,target.sheet,false,false,{date:plan.date!,advance:false});
    const offset=day.created?1:0;
    if(day.created)write(mealLogContext(next,target.sheet).blocks.find(block=>block.header===day.row)!.rows[1],0);
    if(plan.entries.length>offset){
      if(completeMaster)addMasterFoods(next,target.sheet,plan.entries.length-offset,day.row,(row,index)=>write(row,index+offset));
      else for(let index=offset;index<plan.entries.length;index++)write(addMasterFood(next,target.sheet,day.row),index);
    }
  }
  if(typeValidation){typeValidation.rows=entries.map(entry=>entry.target.row);target.sheet.validations.push(typeValidation);}
  if(review.target.kind==='ingredients'&&plan.entries.some(entry=>entry.typeSelection)){
    const context=ingredientTypeDropdown(next,{table:review.target.table,column:review.target.fields.type!});
    for(const [index,entry]of plan.entries.entries())if(entry.typeSelection){
      const selected=typeValidation&&entry.typeSelection.validation===emptyType!.validation.id&&context.validation.id===typeValidation.id
        ?{...entry.typeSelection,validation:typeValidation.id}:entry.typeSelection;
      entries[index].type=resolveIngredientTypeSelectionInContext(context,selected).value;
    }
  }
  const previewEntries:ImportTableEntry[]=entries.map((entry,index)=>({...entry,key:`${review.operation}:${index}`,kind:review.target.kind==='ingredients'?'ingredient':'master'}));
  const ingredientAdditions=review.target.kind==='meals'?[]:applyImportTableChoices(next,previewEntries,review.preview);
  for(const [index,entry]of previewEntries.entries()){
    Object.assign(entries[index],{values:entry.values,...(entry.sourceValues?{sourceValues:entry.sourceValues}:{})});
    if(entry.kind==='ingredient'&&entry.reviewedTypeSelection!==undefined){entries[index].reviewedTypeSelection=entry.reviewedTypeSelection;entries[index].type=entry.type;}
  }
  const receipt:StandaloneReceipt={schema:1,id:uid(),operation:review.operation,signature:plan.signature,created:new Date().toISOString(),review:clone(review),entries,...(ingredientAdditions.length?{ingredientAdditions}:{})};
  return{book:next,receipt,alreadyApplied:false};
}
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const text=(value:unknown):value is string=>typeof value==='string'&&value.length<=2_000_000;
const identity=(value:unknown):value is string=>typeof value==='string'&&/^[a-zA-Z0-9_.:-]{1,512}$/.test(value);
export function validateStandaloneState(value:unknown):asserts value is StandaloneConverterState{
  if(!record(value)||value.schema!==1||!identity(value.operation)||!text(value.raw)||!text(value.html)||!text(value.date)||typeof value.removeDescription!=='boolean'||!['editing','applying','applied','failed'].includes(String(value.status))||
    !Array.isArray(value.rows)||value.rows.length>5000||!value.rows.every(validConverterRow)||
    !Array.isArray(value.types)||value.types.length>5000||!value.types.every(text)||value.processedRaw!==undefined&&!text(value.processedRaw))throw Error('Invalid saved standalone converter state.');
  validateImportTableChoices(value.preview);
  if(value.target!==undefined&&(!record(value.target)||!['master','ingredients','meals'].includes(String(value.target.kind))||!identity(value.target.sheet)||!identity(value.target.table)||!record(value.target.fields)||!Object.entries(value.target.fields).every(([field,id])=>['food',...nutrients,'weight','amount','unit','notes','raw','type'].includes(field)&&identity(id))))throw Error('Invalid standalone destination identities.');
  if(record(value.target)&&value.target.meal!==undefined&&(value.target.kind!=='meals'||!record(value.target.meal)||Object.keys(value.target.meal).some(key=>key!=='recipe'&&key!=='after')||!identity(value.target.meal.recipe)||value.target.meal.after!==undefined&&!identity(value.target.meal.after)))throw Error('Invalid saved meal insertion position.');
  if(value.typeSelections!==undefined){
    if(!Array.isArray(value.typeSelections)||value.typeSelections.length!==value.rows.length)throw Error('Invalid saved standalone Type selections.');
    for(const [index,selection]of value.typeSelections.entries())if(selection!==null){
      validateIngredientTypeSelection(selection);
      if(selection.value!==value.types[index]||!record(value.target)||value.target.kind!=='ingredients'||selection.target.table!==value.target.table||
        !record(value.target.fields)||selection.target.column!==value.target.fields.type)throw Error('Saved standalone Type selection does not match its destination or value.');
    }
  }
  if(value.parsed!==undefined){
    const parsed=value.parsed;
    if(!record(parsed)||!text(parsed.batch)||!Array.isArray(parsed.headers)||parsed.headers.length>128||!parsed.headers.every(text)||!Array.isArray(parsed.mapping)||parsed.mapping.length!==parsed.headers.length||!parsed.mapping.every(field=>field==='extra'||converterMappingFields.includes(field as typeof converterMappingFields[number]))||
      !Array.isArray(parsed.rows)||parsed.rows.length>5000||!parsed.rows.every(row=>Array.isArray(row)&&row.length===(parsed.headers as unknown[]).length&&row.every(text)))throw Error('Invalid standalone source table.');
  }
  if(value.pendingMapping!==undefined&&(!record(value.parsed)||!Array.isArray(value.parsed.headers)||!Array.isArray(value.pendingMapping)||value.pendingMapping.length!==value.parsed.headers.length||!value.pendingMapping.every(field=>field==='extra'||converterMappingFields.includes(field as typeof converterMappingFields[number]))))throw Error('Invalid saved pending standalone mapping.');
}
export function validateStandaloneReceipt(value:unknown):asserts value is StandaloneReceipt{
  if(!record(value)||value.schema!==1||!identity(value.id)||!identity(value.operation)||typeof value.signature!=='string'||value.signature.length>8_000_000||!text(value.created)||!record(value.review)||!Array.isArray(value.entries)||!value.entries.length||value.entries.length>5000)throw Error('Invalid standalone converter receipt.');
  const candidate={...value.review,schema:1,status:'applied',processedRaw:value.review.raw};
  validateStandaloneState(candidate);
  const review=standaloneReview(candidate);
  if(review.target.kind==='meals'&&(!review.target.meal?.recipe||Object.values(review.preview??{}).some(choice=>choice.ingredient||choice.reference||choice.overwriteMaster||choice.typeSelection!==undefined)))throw Error('A Meals receipt requires its chosen meal without Ingredient reference or replacement choices.');
  if(review.operation!==value.operation||standaloneSignature(review)!==value.signature||value.entries.length!==review.rows.length)throw Error('Inconsistent standalone converter receipt.');
  const expected=reviewedValues(review);
  const seen=new Set<string>();
  for(const [index,entry]of value.entries.entries()){
    if(!record(entry)||!record(entry.target)||!identity(entry.target.table)||!identity(entry.target.row)||entry.target.table!==review.target.table||seen.has(key(entry.target.table,entry.target.row))||
      !record(entry.values)||!Object.entries(entry.values).every(([field,value])=>['food',...nutrients,'weight','amount','unit'].includes(field)&&text(value))||
      entry.type!==undefined&&!text(entry.type)||entry.removedDescription!==undefined&&!text(entry.removedDescription))throw Error('Invalid standalone converter receipt entry.');
    if(entry.sourceValues!==undefined){
      if(!review.preview)throw Error('Invalid Import table receipt source values.');
      validateImportTableFoodValues(entry.sourceValues);validateImportTableFoodValues(entry.values);
      validateImportTableReceiptValues(entry.values,entry.sourceValues,review.preview[`${review.operation}:${index}`],review.target.kind==='ingredients'?'ingredient':'master');
    }
    validateImportTableFoodValues(entry.values);
    const values=entry.sourceValues??entry.values;
    const selection=review.typeSelections?.[index];
    if(entry.typeSelection!==undefined)validateIngredientTypeSelection(entry.typeSelection);
    const inferred=!selection&&entry.typeSelection!==undefined&&review.target.kind==='ingredients'&&
      entry.typeSelection.target.table===review.target.table&&entry.typeSelection.target.column===review.target.fields.type&&
      entry.typeSelection.value.trim().toLowerCase()===review.types[index].trim().toLowerCase();
    if(!inferred&&(entry.typeSelection?standaloneTypeSelectionKey(entry.typeSelection):undefined)!==(selection?standaloneTypeSelectionKey(selection):undefined))throw Error('Standalone receipt Type selection does not match its reviewed input.');
    const reviewedType=entry.reviewedTypeSelection;
    if(reviewedType!==undefined){
      if(JSON.stringify(reviewedType)!==JSON.stringify(review.preview?.[`${review.operation}:${index}`]?.typeSelection))throw Error('Imported Type does not match its reviewed choice.');
      if(reviewedType===null){if(entry.type!=='')throw Error('Invalid cleared Import table Type.');}
      else{validateIngredientTypeSelection(reviewedType);if(!reviewedType.binding&&entry.type!==reviewedType.value)throw Error('Imported Type does not match its reviewed value.');}
    }
    if(Object.entries(expected[index].values).some(([field,text])=>values[field as keyof FoodValues]!==text)||entry.removedDescription!==(expected[index].description||undefined)||
      reviewedType===undefined&&((selection?.binding||inferred)?typeof entry.type!=='string'||!entry.type.trim()||
        inferred&&entry.type!==entry.typeSelection!.value:entry.type!==(review.target.kind==='ingredients'?review.types[index]:undefined)))throw Error('Standalone receipt values do not match its reviewed input.');
    seen.add(key(entry.target.table,entry.target.row));
  }
  validateImportedIngredients(value.ingredientAdditions,new Set(review.target.kind==='master'?review.rows.flatMap((_,index)=>review.preview?.[`${review.operation}:${index}`]?.ingredient?[`${review.operation}:${index}`]:[]):[]),review.preview);
}
