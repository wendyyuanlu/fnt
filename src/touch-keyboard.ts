import {allSheets,allTables,type Workbook} from './model';
import {navigationIcon,toolbarIcon} from './icons';

export function touchNavigationButtonsHtml():string{
  return`<button type="button" class="icon-button" data-touch-navigation="right" aria-label="Next field to the right" title="Next field to the right" hidden>${toolbarIcon('next-field')}</button><button type="button" class="icon-button" data-touch-navigation="down" aria-label="Same field in next row" title="Same field in next row" hidden>${navigationIcon('down','toolbar')}</button><button type="button" class="icon-button" data-touch-navigation="left" aria-label="Previous field to the left" title="Previous field to the left" hidden>${toolbarIcon('next-field').replace('<path ','<path transform="rotate(180 12 12)" ')}</button>`;
}

export function prefersTouchInput(touchPoints:number,coarse:boolean,fine:boolean):boolean{
  return touchPoints>0&&coarse&&!fine;
}

export function mountTouchFieldNavigation(root:HTMLElement,options:{
  fields:string;rows:string;field:(input:HTMLInputElement|HTMLTextAreaElement)=>string|undefined;
  commit:(input:HTMLInputElement|HTMLTextAreaElement)=>boolean;disabled:()=>boolean;
  error:(error:unknown)=>void;signal:AbortSignal;
}){
  const controls=root.querySelector<HTMLElement>('.panel-footer-controls');
  if(!controls)return{refresh:()=>{}};
  controls.querySelectorAll('[data-touch-navigation]').forEach(button=>button.remove());
  controls.insertAdjacentHTML('beforeend',touchNavigationButtonsHtml());
  const buttons=[...controls.querySelectorAll<HTMLButtonElement>('[data-touch-navigation]')];
  let active:HTMLInputElement|HTMLTextAreaElement|undefined,composing=false;
  const target=(direction:string)=>{
    if(!active?.isConnected)return;
    const fields=[...root.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>(options.fields)]
      .filter(input=>!input.disabled&&!input.readOnly&&input.checkVisibility());
    const index=fields.indexOf(active);if(index<0)return;
    if(direction==='right')return fields[index+1];
    if(direction==='left')return fields[index-1];
    const row=active.closest(options.rows);if(!row)return;
    const rows=[...root.querySelectorAll(options.rows)],rowIndex=rows.indexOf(row);if(rowIndex<0)return;
    const next=rows[rowIndex+1];
    return next?[...next.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>(options.fields)]
      .find(input=>options.field(input)===options.field(active!)&&fields.includes(input)):undefined;
  };
  const refresh=()=>{
    const hidden=!document.body.classList.contains('touch-input-device')||!active?.isConnected||
      !(document.activeElement===active||controls.contains(document.activeElement));
    for(const button of buttons){button.hidden=hidden;button.disabled=hidden||composing||options.disabled()||!target(button.dataset.touchNavigation!);}
  };
  root.addEventListener('focusin',event=>{
    if((event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement)&&event.target.matches(options.fields))active=event.target;
    refresh();
  },{signal:options.signal});
  root.addEventListener('focusout',()=>queueMicrotask(refresh),{signal:options.signal});
  root.addEventListener('compositionstart',()=>{composing=true;refresh();},{signal:options.signal});
  root.addEventListener('compositionend',()=>{composing=false;refresh();},{signal:options.signal});
  window.addEventListener('resize',refresh,{signal:options.signal});
  for(const button of buttons){
    button.addEventListener('pointerdown',event=>event.preventDefault(),{signal:options.signal});
    button.addEventListener('click',event=>{
      event.stopPropagation();
      try{
        if(button.disabled||composing||!active||options.disabled())return;
        const next=target(button.dataset.touchNavigation!);
        if(!next||!options.commit(active)||options.disabled()||!next.isConnected)return;
        next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'});refresh();
      }catch(error){options.error(error);}
    },{signal:options.signal});
  }
  return{refresh};
}

export const virtualKeyboard=typeof navigator==='undefined'?undefined:(navigator as Navigator&{virtualKeyboard?:EventTarget&{readonly boundingRect:DOMRectReadOnly}}).virtualKeyboard;

const numericFields=new Map<string,ReadonlySet<string>>([
  ['master',new Set(['weight'])],
  ['meals',new Set<string>()],
  ['ingredients',new Set(['grams','calories (kcal)','protein (g)','fat (g)','carbs (g)','sugar (g)','sodium (mg)'])],
]);
export function amountKeyboardField(name:string):boolean{
  return name.trim().toLowerCase()==='amount';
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
    if(field.name.trim().toLowerCase()==='grams')fields.add(`${table.id}:${field.id}`);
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
  return allTables(book).some(table=>table.sheet===sheet&&table.header!==row&&table.rows.includes(row)&&table.columns.some(field=>field.column===column&&(field.name.trim().toLowerCase()==='unit'||fields.has(`${table.id}:${field.id}`))));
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
