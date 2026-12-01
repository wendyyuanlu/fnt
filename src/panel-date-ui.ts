import {excelDateParts,excelDateText,parseDateInput} from './dates';
import {dropdownArrowHtml,positionTouchPanelDropdown} from './dropdown-ui';
import {toolbarIcon} from './icons';

export function renderPanelDateControl(button:HTMLButtonElement,value:number|undefined,fallback='Choose date'):void{
  button.classList.add('panel-date-control','group-control');
  const date=value===undefined?undefined:excelDateParts(value),label=date?`${date.month}/${date.day}`:fallback;
  button.title=value===undefined?fallback:excelDateText(value)??fallback;
  if(button.dataset.panelDateLabel===label)return;
  const text=document.createElement('span');text.textContent=label;
  button.replaceChildren(text);button.insertAdjacentHTML('beforeend',`<span class="format-caret">${dropdownArrowHtml}</span>`);
  button.dataset.panelDateLabel=label;
}

export function panelDateInput(label:string,value:number|undefined):HTMLInputElement{
  const input=document.createElement('input');input.type='date';input.setAttribute('aria-label',label);
  input.min='1900-01-01';input.max='9999-12-31';input.required=true;
  input.value=value===undefined?'':excelDateText(value)??'';
  return input;
}

export function openPanelDatePicker(button:HTMLButtonElement,options:{
  label:string;value:number|undefined;choose:(value:number)=>void;error:(error:unknown)=>void;closed?:()=>void;
}):()=>void{
  const popup=document.createElement('div'),panel=document.createElement('div'),form=document.createElement('form');
  const row=document.createElement('div'),message=document.createElement('p'),controller=new AbortController();
  const input=panelDateInput(options.label,options.value),dismiss=document.createElement('button');
  popup.className='cell-dropdown cell-date-picker';popup.setAttribute('aria-label',options.label+' picker');
  if(button.closest('.meal-log-panel'))popup.dataset.mealLogPicker='true';
  panel.className='dropdown-panel';row.className='button-row';
  dismiss.type='button';dismiss.className='icon-button';dismiss.setAttribute('aria-label','Close date picker');dismiss.innerHTML=toolbarIcon('close');
  message.className='dropdown-source-error';message.setAttribute('role','alert');message.hidden=true;
  row.append(input,dismiss);form.append(row,message);panel.append(form);popup.append(panel);
  const close=()=>{controller.abort();popup.remove();options.closed?.();if(button.isConnected)button.focus({preventScroll:true});};
  const position=()=>{
    if(positionTouchPanelDropdown(popup,button,336,close))return;
    const rect=button.getBoundingClientRect(),viewport=visualViewport,top=viewport?.offsetTop??0,height=viewport?.height??innerHeight;
    popup.style.width=Math.min(336,innerWidth-20)+'px';
    popup.style.left=Math.max(10,Math.min(rect.left,innerWidth-popup.offsetWidth-10))+'px';
    popup.style.top=Math.max(top+10,Math.min(rect.bottom+4,top+height-popup.offsetHeight-10))+'px';
  };
  const choose=()=>{
    const value=parseDateInput(input.value);
    if(value===undefined||!input.reportValidity()){options.error(Error('Choose a valid '+options.label.toLowerCase()+'.'));return;}
    close();options.choose(value);
  };
  input.onchange=choose;form.onsubmit=event=>{event.preventDefault();choose();};dismiss.onclick=close;
  popup.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();close();}event.stopPropagation();};
  (button.closest('dialog')??document.body).append(popup);position();
  document.addEventListener('pointerdown',event=>{if(event.target instanceof Node&&!popup.contains(event.target)&&!button.contains(event.target))close();},{capture:true,signal:controller.signal});
  window.addEventListener('resize',position,{signal:controller.signal});
  window.visualViewport?.addEventListener('resize',position,{signal:controller.signal});
  window.visualViewport?.addEventListener('scroll',position,{signal:controller.signal});
  input.focus({preventScroll:true});
  if(input.showPicker)try{input.showPicker();}catch(error){
    message.hidden=false;message.textContent=`Calendar could not open automatically. Use the date field. ${error instanceof Error?error.message:String(error)}`;position();
  }
  return close;
}
