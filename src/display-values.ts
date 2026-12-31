import {scalar,type Engine} from './formula';
import {allSheets,allTables,isFault,key,type Cell,type Format,type Sheet,type Value,type Workbook} from './model';
import {displayExcelDate,isDateFormat} from './dates';
import {nutrients} from './nutrition-values';

const textCaches=new WeakMap<Engine,Map<string,{cell:Cell;value:Value;text:string;context?:string}>>();
const numberFormats=new Map<string,Intl.NumberFormat>();
const nutritionColumns=new WeakMap<Workbook,{revision:number;sheets:Map<string,Map<string,Set<string>>>;precision:Map<string,Map<string,{rows:Set<string>;decimals:number}[]>>}>();
const numericText=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const nutrientName=/(?:^|[^a-z])(?:calories\d*|kcal|protein|fat|carbs?|carbohydrates?|sugars?|sodium)(?:$|[^a-z])/i;
const nutritionNumberPattern=String.raw`(?<![\w./])[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?(?![\d./])`;
const nutritionSuffix=new RegExp(`(${nutritionNumberPattern})(?=\\s*([kK][cC][aA][lL]|[cC][aA][lL](?:ories)?|P|F|C|So|Su|S)\\b)`,'g');
const nutritionPrefix=new RegExp(`(\\b(?:calories|protein|fat|carbs|carbohydrates|sugar|sodium)\\s*(?:\\([^)]*\\))?\\s*[:=]?\\s*)(${nutritionNumberPattern})`,'gi');
export const nutritionDisplayPrecision={calories:0,macros:1} as const;
export function needsNutritionBadgeHtml(kind:'log'|'draft'|'ingredient'):string{
  return`<span class="count" data-${kind}-needs-nutrition hidden>Needs nutrition</span>`;
}
const nutrientSuffix:Record<typeof nutrients[number],string>={calories:'Cal',protein:'P',fat:'F',carbs:'C',sugar:'S',sodium:'So'};
// Compose display-ready values without overriding a caller's cell precision.
export function nutritionMetadata(values:Partial<Record<typeof nutrients[number],string>>,fields:readonly typeof nutrients[number][]=nutrients,unavailable:readonly typeof nutrients[number][]=[]):string{
  const ordered=nutrients.filter(field=>fields.includes(field)),missing=ordered.filter(field=>!values[field]?.trim()||unavailable.includes(field));
  const available=ordered.filter(field=>!missing.includes(field)).map(field=>values[field]+nutrientSuffix[field]).join(' · ');
  const absent=missing.map(field=>field+(values[field]?.trim()?` (${values[field]})`:''));
  return[absent.length?'Missing '+absent.join(', '):'',available].filter(Boolean).join(' | ');
}
const calorieName=/(?:^|[^a-z])(?:calories\d*|kcal|cal)(?:$|[^a-z])/i;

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
  return /^(calories|protein|fat|carbs|sugar|sodium)$/.test(field)&&numericText.test(value.trim())&&Number.isFinite(Number(value))?displayNumber(Number(value),field==='calories'?nutritionDisplayPrecision.calories:nutritionDisplayPrecision.macros):nutritionText(value);
}
export function mountNutritionDisplay(root:HTMLElement,selector:string,fieldKey:string,read:(input:HTMLInputElement|HTMLTextAreaElement,field:string)=>string,error:(error:unknown)=>void,signal:AbortSignal):void{
  const composing=new WeakSet<HTMLInputElement|HTMLTextAreaElement>();
  const update=(target:EventTarget|null,editing:boolean)=>{
    if(!(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement)||!target.isConnected||!target.matches(selector)||composing.has(target))return;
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
  root.addEventListener('compositionstart',event=>{
    if((event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement)&&event.target.matches(selector))composing.add(event.target);
  },{signal,capture:true});
  root.addEventListener('compositionend',event=>{
    if(!(event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement)||!event.target.matches(selector))return;
    const target=event.target;composing.delete(target);
    queueMicrotask(()=>{if(!signal.aborted&&target!==document.activeElement)update(target,false);});
  },{signal,capture:true});
  root.addEventListener('focusin',event=>queueMicrotask(()=>{if(!signal.aborted&&event.target===document.activeElement)update(event.target,true);}),{signal});
  root.addEventListener('focusout',event=>queueMicrotask(()=>{if(!signal.aborted&&event.target!==document.activeElement)update(event.target,false);}),{signal});
}
export function nutritionText(value:string):string{
  return value
    .replace(nutritionSuffix,(text,_number:string,suffix:string)=>Number.isFinite(Number(text))?displayNumber(Number(text),calorieName.test(suffix)?nutritionDisplayPrecision.calories:nutritionDisplayPrecision.macros):text)
    .replace(nutritionPrefix,(_match,prefix:string,text:string)=>prefix+(Number.isFinite(Number(text))?displayNumber(Number(text),calorieName.test(prefix)?nutritionDisplayPrecision.calories:nutritionDisplayPrecision.macros):text));
}
export interface EditorTextSelection{anchor:number;focus:number;length:number}
export function editorTextSelection(editor:HTMLElement):EditorTextSelection|undefined{
  const selection=editor.ownerDocument.getSelection();if(!selection)return;
  const offset=(point:Node|null,at:number)=>{
    if(!point||!editor.contains(point))return undefined;
    const range=editor.ownerDocument.createRange();range.selectNodeContents(editor);range.setEnd(point,at);return range.toString().length;
  };
  const anchor=offset(selection.anchorNode,selection.anchorOffset),focus=offset(selection.focusNode,selection.focusOffset);
  if(anchor!==undefined&&focus!==undefined)return{anchor,focus,length:editor.textContent?.length??0};
}
export function restoreEditorTextSelection(editor:HTMLElement,state:EditorTextSelection):void{
  const point=(offset:number)=>{
    let remaining=Math.max(0,Math.min(offset,editor.textContent?.length??0));
    const walker=editor.ownerDocument.createTreeWalker(editor,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode,length=node.nodeValue?.length??0;
      if(remaining<=length)return{node,offset:remaining};
      remaining-=length;
    }
    return{node:editor,offset:editor.childNodes.length};
  };
  const anchor=point(state.anchor),focus=point(state.focus);
  editor.ownerDocument.getSelection()?.setBaseAndExtent(anchor.node,anchor.offset,focus.node,focus.offset);
}
export function mountNutritionEditorDisplay(root:HTMLElement,selector:string,fieldKey:string,read:(editor:HTMLElement,field:string)=>string,error:(error:unknown)=>void,signal:AbortSignal):void{
  const composing=new WeakSet<HTMLElement>();
  const update=(target:EventTarget|null,editing:boolean)=>{
    if(!(target instanceof HTMLElement)||!target.isConnected||!target.matches(selector)||composing.has(target))return;
    const field=target.dataset[fieldKey];if(!field)return;
    try{
      const raw=read(target,field),value=editing?raw:nutritionFieldText(field,raw),before=target.textContent??'';
      if(value===before)return;
      const selection=editing?editorTextSelection(target):undefined;
      target.textContent=value;
      if(selection){
        const position=(at:number)=>at===before.length?value.length:Math.min(at,value.length);
        restoreEditorTextSelection(target,{anchor:position(selection.anchor),focus:position(selection.focus),length:value.length});
      }
    }catch(reason){error(reason);}
  };
  root.addEventListener('compositionstart',event=>{if(event.target instanceof HTMLElement&&event.target.matches(selector))composing.add(event.target);},{signal,capture:true});
  root.addEventListener('compositionend',event=>{
    if(!(event.target instanceof HTMLElement)||!event.target.matches(selector))return;
    const target=event.target;composing.delete(target);
    queueMicrotask(()=>{if(!signal.aborted&&target!==document.activeElement)update(target,false);});
  },{signal,capture:true});
  root.addEventListener('focusin',event=>queueMicrotask(()=>{if(!signal.aborted&&event.target===document.activeElement)update(event.target,true);}),{signal,capture:true});
  root.addEventListener('focusout',event=>queueMicrotask(()=>{if(!signal.aborted&&event.target!==document.activeElement)update(event.target,false);}),{signal});
}
export function nutritionCell(book:Workbook,sheet:Sheet,row:string,column:string):boolean{
  let cached=nutritionColumns.get(book);
  if(!cached||cached.revision!==book.revision){
    cached={revision:book.revision,sheets:new Map(),precision:new Map()};nutritionColumns.set(book,cached);
    const sheets=new Map(allSheets(book).map(sheet=>[sheet.id,sheet]));
    const mapped=new Map<string,Set<string>>(),calories=new Map<string,Set<string>>(),mappings=[...sheets.values()].flatMap(sheet=>sheet.mealLog?[sheet.mealLog,...(sheet.mealLog.ingredients?[sheet.mealLog.ingredients]:[])]:[]);
    for(const mapping of [...mappings,...book.foodCapture?.ingredientMappings??[]]){
      let fields=mapped.get(mapping.table);if(!fields)mapped.set(mapping.table,fields=new Set());
      for(const [name,id]of Object.entries(mapping.fields))if(id&&nutrientName.test(name))fields.add(id);
      if(mapping.fields.calories){let fields=calories.get(mapping.table);if(!fields)calories.set(mapping.table,fields=new Set());fields.add(mapping.fields.calories);}
    }
    for(const table of allTables(book)){
      const owner=sheets.get(table.sheet);if(!owner)continue;
      let columns=cached.sheets.get(owner.id);if(!columns)cached.sheets.set(owner.id,columns=new Map());
      let precision=cached.precision.get(owner.id);if(!precision)cached.precision.set(owner.id,precision=new Map());
      const rows=new Set(table.rows);
      for(const field of table.columns){
        const index=owner.columns.findIndex(column=>column.id===field.column);
        const helper=table.name.toLowerCase()==='ingredients'&&index>=14&&index<=19&&['Calories2','Fat','Carbs','Sugar','Protein','Sodium'][index-14].toLowerCase()===field.name.toLowerCase();
        if(nutrientName.test(field.name)||mapped.get(table.id)?.has(field.id)){
          let ranges=precision.get(field.column);if(!ranges)precision.set(field.column,ranges=[]);
          ranges.push({rows,decimals:calories.get(table.id)?.has(field.id)||calorieName.test(field.name)?nutritionDisplayPrecision.calories:nutritionDisplayPrecision.macros});
        }
        if(!helper&&(nutrientName.test(field.name)||mapped.get(table.id)?.has(field.id))){
          const previous=columns.get(field.column);
          columns.set(field.column,previous?new Set([...previous,...rows]):rows);
        }
      }
    }
  }
  return cached.sheets.get(sheet.id)?.get(column)?.has(row)??false;
}
export function nutritionCellDecimals(book:Workbook,sheet:Sheet,row:string,column:string):number|undefined{
  nutritionCell(book,sheet,row,column);
  return nutritionColumns.get(book)?.precision.get(sheet.id)?.get(column)?.find(range=>range.rows.has(row))?.decimals;
}
export function numericCellText(value:number,format:Format|undefined,nutrition:boolean|number=false):string{
  if(format?.number==='percent')return displayNumber(value*100,format.decimals??2,format.decimals!==undefined)+'%';
  if(format?.decimals!==undefined)return displayNumber(value,format.decimals,format.decimals!==2);
  if(typeof nutrition==='number')return displayNumber(value,nutrition);
  if(format?.number==='decimal')return displayNumber(value,2);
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
  const date=isDateFormat(cell.format?.number)?dateFormatContext(engine,book,sheet,row,cell):undefined;
  return !!date?.error||typeof value==='number'&&(!Number.isFinite(value)||!!date?.enabled&&displayExcelDate(value,date.year)===undefined);
}
