import {allSheets,allTables,type Workbook} from './model';

export const virtualKeyboard=typeof navigator==='undefined'?undefined:(navigator as Navigator&{virtualKeyboard?:EventTarget&{readonly boundingRect:DOMRectReadOnly}}).virtualKeyboard;

const numericFields=new Map<string,ReadonlySet<string>>([
  ['master',new Set(['weight','amount (g)','amount'])],
  ['meals',new Set(['amount (g)','amount'])],
  ['ingredients',new Set(['serving (g)','conversion amount','calories (kcal)','protein (g)','fat (g)','carbs (g)','sugar (g)','sodium (mg)'])],
]);
export function numericKeyboardFields(book:Workbook,remembered:ReadonlySet<string>=new Set()):Set<string>{
  const fields=new Set<string>();
  for(const table of allTables(book)){
    const logging=book.sheets.find(sheet=>sheet.dayLogging?.table===table.id)?.dayLogging;
    const defaults=numericFields.get(logging?'master':table.name.trim().toLowerCase());
    for(const field of table.columns){
      const id=`${table.id}:${field.id}`;
      if(remembered.has(id)||defaults?.has(field.name.trim().toLowerCase().replace(/\s+/g,' '))||logging?.label===field.id)fields.add(id);
    }
  }
  return fields;
}
export function numericKeyboardCell(book:Workbook,sheet:string,row:string,column:string,fields:ReadonlySet<string>):boolean{
  return allTables(book).some(table=>table.sheet===sheet&&table.header!==row&&table.rows.includes(row)&&table.columns.some(field=>field.column===column&&fields.has(`${table.id}:${field.id}`)));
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
      if(!input.readOnly&&(input.type==='number'||input.inputMode==='decimal'||input.inputMode==='numeric'))input.inputMode='text';
    }
  };
  root.addEventListener('focusin',refresh,options);
  root.addEventListener('change',refresh,options);
  refresh();
  return{refresh,dispose:()=>controller.abort()};
}
