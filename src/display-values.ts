import {scalar,type Engine} from './formula';
import {allSheets,allTables,isFault,key,type Cell,type Format,type Sheet,type Value,type Workbook} from './model';
import {displayExcelDate} from './dates';

const textCaches=new WeakMap<Engine,Map<string,{cell:Cell;value:Value;text:string;context?:string}>>();
const numberFormats=new Map<string,Intl.NumberFormat>();
const nutritionColumns=new WeakMap<Workbook,{revision:number;sheets:Map<string,Map<string,Set<string>>>}>();
const numericText=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const nutrientName=/(?:^|[^a-z])(?:calories\d*|kcal|protein|fat|carbs?|carbohydrates?|sugars?|sodium)(?:$|[^a-z])/i;
const nutritionNumberPattern=String.raw`(?<![\w./])[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?(?![\d./])`;
const nutritionSuffix=new RegExp(`(${nutritionNumberPattern})(?=\\s*(?:[kK][cC][aA][lL]|[cC][aA][lL](?:ories)?|P|F|C|Su|S)\\b)`,'g');
const nutritionPrefix=new RegExp(`(\\b(?:calories|protein|fat|carbs|carbohydrates|sugar|sodium)\\s*(?:\\([^)]*\\))?\\s*[:=]?\\s*)(${nutritionNumberPattern})`,'gi');

export function validDecimals(value:number):boolean{return Number.isInteger(value)&&value>=0&&value<=100;}
export function displayNumber(value:number,decimals=2,fixed=false):string{
  if(!validDecimals(decimals))throw Error('Decimals must be a whole number from 0 to 100.');
  const key=`${decimals}:${fixed}`;let formatter=numberFormats.get(key);
  if(!formatter){formatter=new Intl.NumberFormat('en-US',{useGrouping:false,maximumFractionDigits:decimals,minimumFractionDigits:fixed?decimals:0,signDisplay:'exceptZero'});numberFormats.set(key,formatter);}
  return formatter.format(value).replace(/^\+/,'');
}
export function displayedDecimals(text:string):number{
  const [mantissa,exponent='0']=text.toLowerCase().split('e');
  return Math.max(0,(mantissa.split('.')[1]?.length??0)-Number(exponent));
}
export function nutritionFieldText(field:string,value:string):string{
  return /^(calories|protein|fat|carbs|sugar|sodium)$/.test(field)&&numericText.test(value.trim())&&Number.isFinite(Number(value))?displayNumber(Number(value)):nutritionText(value);
}
export function mountNutritionDisplay(root:HTMLElement,selector:string,fieldKey:string,read:(input:HTMLInputElement|HTMLTextAreaElement,field:string)=>string,error:(error:unknown)=>void,signal:AbortSignal):void{
  const update=(target:EventTarget|null,editing:boolean)=>{
    if(!(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement)||!target.isConnected||!target.matches(selector))return;
    const field=target.dataset[fieldKey];if(!field)return;
    try{
      const raw=read(target,field),value=editing?raw:nutritionFieldText(field,raw);if(value===target.value)return;
      const length=target.value.length,start=target.selectionStart,end=target.selectionEnd,direction=target.selectionDirection;
      target.value=value;
      if(editing&&start!==null&&end!==null){
        const position=(at:number)=>at===length?value.length:Math.min(at,value.length);
        target.setSelectionRange(position(start),position(end),direction??undefined);
      }
    }catch(reason){error(reason);}
  };
  root.addEventListener('focusin',event=>queueMicrotask(()=>{if(!signal.aborted&&event.target===document.activeElement)update(event.target,true);}),{signal});
  root.addEventListener('focusout',event=>queueMicrotask(()=>{if(!signal.aborted&&event.target!==document.activeElement)update(event.target,false);}),{signal});
}
export function nutritionText(value:string):string{
  return value
    .replace(nutritionSuffix,text=>Number.isFinite(Number(text))?displayNumber(Number(text)):text)
    .replace(nutritionPrefix,(_match,prefix:string,text:string)=>prefix+(Number.isFinite(Number(text))?displayNumber(Number(text)):text));
}
export function nutritionCell(book:Workbook,sheet:Sheet,row:string,column:string):boolean{
  let cached=nutritionColumns.get(book);
  if(!cached||cached.revision!==book.revision){
    cached={revision:book.revision,sheets:new Map()};nutritionColumns.set(book,cached);
    const sheets=new Map(allSheets(book).map(sheet=>[sheet.id,sheet]));
    const mapped=new Map<string,Set<string>>(),mappings=[...sheets.values()].flatMap(sheet=>sheet.mealLog?[sheet.mealLog,...(sheet.mealLog.ingredients?[sheet.mealLog.ingredients]:[])]:[]);
    for(const mapping of [...mappings,...book.foodCapture?.ingredientMappings??[]]){
      let fields=mapped.get(mapping.table);if(!fields)mapped.set(mapping.table,fields=new Set());
      for(const [name,id]of Object.entries(mapping.fields))if(id&&nutrientName.test(name))fields.add(id);
    }
    for(const table of allTables(book)){
      const owner=sheets.get(table.sheet);if(!owner)continue;
      let columns=cached.sheets.get(owner.id);if(!columns)cached.sheets.set(owner.id,columns=new Map());
      const rows=new Set(table.rows);
      for(const field of table.columns){
        const index=owner.columns.findIndex(column=>column.id===field.column);
        const helper=table.name.toLowerCase()==='ingredients'&&index>=14&&index<=19&&['Calories2','Fat','Carbs','Sugar','Protein','Sodium'][index-14].toLowerCase()===field.name.toLowerCase();
        if(!helper&&(nutrientName.test(field.name)||mapped.get(table.id)?.has(field.id))){
          const previous=columns.get(field.column);
          columns.set(field.column,previous?new Set([...previous,...rows]):rows);
        }
      }
    }
  }
  return cached.sheets.get(sheet.id)?.get(column)?.has(row)??false;
}
export function numericCellText(value:number,format:Format|undefined,nutrition=false):string{
  if(format?.number==='percent')return displayNumber(value*100,format.decimals??2,format.decimals!==undefined)+'%';
  if(format?.decimals!==undefined)return displayNumber(value,format.decimals,true);
  if(format?.number==='decimal')return displayNumber(value,2,true);
  return nutrition?displayNumber(value):String(+value.toPrecision(11));
}

export function cachedCellText(engine:Engine,sheet:string,row:string,column:string,cell:Cell,format:(value:Value)=>string,context?:string):string{
  let cache=textCaches.get(engine);
  if(!cache){cache=new Map();textCaches.set(engine,cache);}
  const address=`${sheet}:${key(row,column)}`,previous=cache.get(address);
  if(previous?.cell===cell&&previous.context===context&&engine.cache.has(address)&&Object.is(previous.value,engine.cache.get(address)))return previous.text;
  const value=engine.cell(sheet,row,column),text=format(value);
  cache.set(address,{cell,value,text,context});return text;
}
export function dateFormatContext(engine:Engine,book:Workbook,sheet:string,row:string,cell:Cell,year=new Date().getFullYear()){
  const when=cell.format?.dateWhen;let enabled=true,error:string|undefined;
  if(when){
    const table=allTables(book).find(table=>table.id===when.table),field=table?.columns.find(field=>field.id===when.column);
    if(!table||!field||table.sheet!==sheet||!table.rows.includes(row)){enabled=false;error='#REF!';}
    else{
      const value=scalar(engine.cell(sheet,row,field.column));
      if(isFault(value)){enabled=false;error=value.error;}
      else enabled=typeof value==='string'?!!value.trim():value!==null;
    }
  }
  return{enabled,error,year,key:`${year}:${enabled}:${error??''}`};
}
export function cellDisplayError(engine:Engine,book:Workbook,sheet:string,row:string,column:string,cell:Cell):boolean{
  const value=scalar(engine.cell(sheet,row,column));
  if(isFault(value))return true;
  const number=cell.format?.number,date=number==='date'||number==='date-compact'?dateFormatContext(engine,book,sheet,row,cell):undefined;
  return !!date?.error||typeof value==='number'&&(!Number.isFinite(value)||!!date?.enabled&&displayExcelDate(value,date.year,true)===undefined);
}
