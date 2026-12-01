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

type NumericInputMode='decimal'|'numeric';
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
const refocusingInputs=new WeakSet<object>();
export const isKeyboardRefocus=(input:object):boolean=>refocusingInputs.has(input);
export function setKeyboardMode(input:Pick<HTMLInputElement,'inputMode'>,toggle:Pick<HTMLButtonElement,'textContent'|'setAttribute'>,numeric:boolean,full:boolean,mode:NumericInputMode='decimal'):void{
  const next=numeric&&!full?mode:'text';
  if(input.inputMode!==next)input.inputMode=next;
  toggle.textContent=full?'123':'ABC';
  toggle.setAttribute('aria-label',full?'Use number keyboard':'Use full keyboard');
}
export function refocusKeyboard(input:Pick<HTMLInputElement,'selectionStart'|'selectionEnd'|'selectionDirection'|'blur'|'focus'|'setSelectionRange'>,change:()=>void):void{
  const start=input.selectionStart,end=input.selectionEnd,direction=input.selectionDirection;
  refocusingInputs.add(input);
  try{
    change();input.blur();input.focus({preventScroll:true});
    if(start!==null&&end!==null)input.setSelectionRange(start,end,direction??undefined);
  }finally{refocusingInputs.delete(input);}
}
export function mountFieldKeyboards(root:HTMLElement,error:(error:unknown)=>void,signal?:AbortSignal){
  const controller=new AbortController(),entries=new Map<HTMLInputElement,{mode:NumericInputMode;button:HTMLButtonElement}>(),composing=new WeakSet<HTMLInputElement>();
  signal?.addEventListener('abort',()=>controller.abort(),{once:true});
  if(signal?.aborted)controller.abort();
  const options={signal:controller.signal};
  const refresh=()=>{
    if(controller.signal.aborted)return;
    for(const [input,{button}]of entries)if(!root.contains(input)){button.remove();entries.delete(input);}
    for(const input of root.querySelectorAll<HTMLInputElement>('input')){
      const mode=input.inputMode==='decimal'?'decimal':input.inputMode==='numeric'||input.type==='number'?'numeric':undefined;
      if(!entries.has(input)&&mode&&!input.readOnly){
        let wrapper=input.parentElement;
        if(!wrapper?.classList.contains('meal-log-input')){
          // Wrap before focus; moving an active input would interrupt its edit.
          if(document.activeElement===input)continue;
          wrapper=document.createElement('span');wrapper.className='meal-log-input';input.replaceWith(wrapper);wrapper.append(input);
        }
        if(input.type==='number'||wrapper.querySelector(':scope > button'))wrapper.classList.add('keyboard-inline');
        const button=document.createElement('button');button.type='button';button.className='icon-button touch-keyboard-toggle';
        entries.set(input,{mode,button});wrapper.append(button);
        button.addEventListener('pointerdown',event=>event.preventDefault(),options);
        button.addEventListener('click',()=>{
          if(input.disabled||input.readOnly||composing.has(input))return;
          try{refocusKeyboard(input,()=>setKeyboardMode(input,button,true,input.inputMode!=='text',mode));refresh();}
          catch(cause){error(cause);}
        },options);
      }
    }
    for(const [input,{mode,button}]of entries){
      setKeyboardMode(input,button,true,input.inputMode==='text',mode);
      button.hidden=input.readOnly||!document.body.classList.contains('touch-input-device');
      button.disabled=input.disabled||input.readOnly||composing.has(input);
    }
  };
  root.addEventListener('focusin',refresh,options);
  root.addEventListener('change',refresh,options);
  root.addEventListener('compositionstart',event=>{
    if(event.target instanceof HTMLInputElement){composing.add(event.target);refresh();}
  },options);
  root.addEventListener('compositionend',event=>{
    if(event.target instanceof HTMLInputElement){composing.delete(event.target);refresh();}
  },options);
  controller.signal.addEventListener('abort',()=>{for(const {button}of entries.values())button.remove();entries.clear();},{once:true});
  refresh();
  return{refresh,dispose:()=>controller.abort()};
}
