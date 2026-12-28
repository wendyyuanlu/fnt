import {allSheets,allTables,type Workbook} from './model';

export const virtualKeyboard=typeof navigator==='undefined'?undefined:(navigator as Navigator&{virtualKeyboard?:EventTarget&{readonly boundingRect:DOMRectReadOnly}}).virtualKeyboard;

const numericFields=new Map<string,ReadonlySet<string>>([
  ['master',new Set(['weight'])],
  ['meals',new Set<string>()],
  ['ingredients',new Set(['serving (g)','calories (kcal)','protein (g)','fat (g)','carbs (g)','sugar (g)','sodium (mg)'])],
]);
export function amountKeyboardField(name:string):boolean{
  return ['amount','amount (g)','amount(g)','conversion amount','conversionamount'].includes(name.trim().toLowerCase().replace(/\s+/g,' '));
}
function amountKeyboardFields(book:Workbook):Set<string>{
  const fields=new Set<string>();
  const mapped=(table:string,amount?:string)=>{if(amount)fields.add(`${table}:${amount}`);};
  for(const mapping of book.foodCapture?.ingredientMappings??[])mapped(mapping.table,mapping.fields.amount);
  for(const source of allSheets(book)){
    const config=source.mealLog;
    if(config)mapped(config.table,config.fields.amount);
    if(config?.ingredients)mapped(config.ingredients.table,config.ingredients.fields.amount);
  }
  for(const table of allTables(book))for(const field of table.columns)if(amountKeyboardField(field.name))fields.add(`${table.id}:${field.id}`);
  return fields;
}
export function numericKeyboardFields(book:Workbook,remembered:ReadonlySet<string>=new Set()):Set<string>{
  const fields=new Set<string>(),amounts=amountKeyboardFields(book);
  for(const table of allTables(book)){
    const logging=book.sheets.find(sheet=>sheet.dayLogging?.table===table.id)?.dayLogging;
    const defaults=numericFields.get(logging?'master':table.name.trim().toLowerCase());
    for(const field of table.columns){
      const id=`${table.id}:${field.id}`;
      if(!amounts.has(id)&&(remembered.has(id)||defaults?.has(field.name.trim().toLowerCase().replace(/\s+/g,' '))||logging?.label===field.id))fields.add(id);
    }
  }
  return fields;
}
export function numericKeyboardCell(book:Workbook,sheet:string,row:string,column:string,fields:ReadonlySet<string>):boolean{
  return allTables(book).some(table=>table.sheet===sheet&&table.header!==row&&table.rows.includes(row)&&table.columns.some(field=>field.column===column&&fields.has(`${table.id}:${field.id}`)));
}

export function quantityKeyboardCell(book:Workbook,sheet:string,row:string,column:string):boolean{
  if(numericKeyboardCell(book,sheet,row,column,amountKeyboardFields(book)))return false;
  const fields=new Set<string>();
  const mapped=(table:string,mapping:{weight?:string})=>{
    if(mapping.weight)fields.add(`${table}:${mapping.weight}`);
  };
  for(const mapping of book.foodCapture?.ingredientMappings??[])mapped(mapping.table,mapping.fields);
  for(const source of allSheets(book)){
    const config=source.mealLog;
    if(config)mapped(config.table,config.fields);
    if(config?.ingredients)mapped(config.ingredients.table,config.ingredients.fields);
  }
  for(const table of allTables(book))for(const field of table.columns){
    if(['grams','serving (g)'].includes(field.name.trim().toLowerCase().replace(/\s+/g,' ')))fields.add(`${table.id}:${field.id}`);
  }
  return numericKeyboardCell(book,sheet,row,column,fields);
}

export function unitKeyboardCell(book:Workbook,sheet:string,row:string,column:string):boolean{
  const fields=new Set<string>();
  for(const mapping of book.foodCapture?.ingredientMappings??[])if(mapping.fields.unit)fields.add(`${mapping.table}:${mapping.fields.unit}`);
  for(const source of allSheets(book)){
    const config=source.mealLog;
    if(config?.fields.unit)fields.add(`${config.table}:${config.fields.unit}`);
    if(config?.ingredients?.fields.unit)fields.add(`${config.ingredients.table}:${config.ingredients.fields.unit}`);
  }
  return allTables(book).some(table=>table.sheet===sheet&&table.header!==row&&table.rows.includes(row)&&table.columns.some(field=>field.column===column&&(['unit','conversion unit'].includes(field.name.trim().toLowerCase().replace(/\s+/g,' '))||fields.has(`${table.id}:${field.id}`))));
}
export function mountFieldKeyboards(root:HTMLElement,_error:(error:unknown)=>void,signal?:AbortSignal){
  const controller=new AbortController();
  signal?.addEventListener('abort',()=>controller.abort(),{once:true});
  if(signal?.aborted)controller.abort();
  const options={signal:controller.signal};
  const refresh=()=>{
    if(controller.signal.aborted)return;
    for(const input of root.querySelectorAll<HTMLInputElement>('input')){
      if(input.readOnly)continue;
      const field=input.dataset.logField??input.dataset.draftField??input.dataset.convertField??input.dataset.cookingText??input.dataset.field;
      if(amountKeyboardField(field??'')||amountKeyboardField(input.getAttribute('aria-label')??''))input.inputMode='text';
      else if(field&&['weight','grams'].includes(field))input.inputMode='decimal';
      else if(input.type==='number'||input.inputMode==='decimal'||input.inputMode==='numeric')input.inputMode='text';
    }
  };
  root.addEventListener('focusin',refresh,options);
  root.addEventListener('change',refresh,options);
  refresh();
  return{refresh,dispose:()=>controller.abort()};
}
