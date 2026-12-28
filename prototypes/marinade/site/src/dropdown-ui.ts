import {virtualKeyboard} from './touch-keyboard';
import {parseFraction} from './quantity';

export const dropdownManualActionHtml='<button type="button" class="dropdown-manual-action" aria-label="Custom" aria-pressed="false"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1"><path class="pencil-body" vector-effect="non-scaling-stroke" d="M4 20h4L20 8l-4-4L4 16v4Z"/><path class="pencil-detail" vector-effect="non-scaling-stroke" d="m14 6 4 4"/></svg><span>Custom</span></button>';
export const dropdownArrowHtml='<svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(0 0.5)"><path vector-effect="non-scaling-stroke" d="m3 4 3 3 3-3"/></g></svg>';
export const dropdownRightArrowHtml='<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(0.5 0)"><g transform="rotate(-90 6 6)"><path vector-effect="non-scaling-stroke" d="m3 4 3 3 3-3"/></g></g></svg>';
export const sourcePickerControlsHtml='<div class="button-row dropdown-view-controls"><button type="button" id="dropdown-list-view">List view</button><button type="button" id="dropdown-grid-view">Grid view</button></div>';
export const sourcePickerBodyHtml='<input class="dropdown-source-search" type="search" aria-label="Search dropdown sources" placeholder="Search sources…"><div id="dropdown-source-cards" class="dropdown-source-cards"></div>';
export type SourcePage=<T>(items:T[])=>T[];
const optionNavigation=new WeakMap<HTMLElement,(key:string,focused:Element|null)=>void>();
const unavailableDropdowns=new WeakSet<HTMLElement>();

export function renderDropdownTrigger(trigger:HTMLButtonElement,label:string,renderContent?:()=>void):void{
  const text=document.createElement('span');text.textContent=label;trigger.replaceChildren(text);
  renderContent?.();trigger.insertAdjacentHTML('beforeend',dropdownArrowHtml);
}
export function createCellDropdownTrigger():HTMLButtonElement{
  const button=document.createElement('button');button.type='button';button.className='cell-dropdown-trigger';button.dataset.cellDropdown='';button.setAttribute('aria-label','Open cell dropdown');button.setAttribute('aria-haspopup','listbox');
  button.innerHTML=dropdownArrowHtml;return button;
}

export function createDropdownFieldChevron(label:string):HTMLButtonElement{
  const button=document.createElement('button');button.type='button';button.className='icon-button';button.tabIndex=-1;
  button.setAttribute('aria-label',label);button.innerHTML=`<span class="format-caret">${dropdownArrowHtml}</span>`;
  return button;
}

export function findSheetHeaderHtml(label:string,columns?:number):string{
  const header=document.createElement(columns?'tr':'div');header.className='find-sheet-header';
  if(columns){const cell=document.createElement('th');cell.colSpan=columns;cell.textContent=label;header.append(cell);}else header.textContent=label;
  return header.outerHTML;
}
export function dropdownSectionHeader(label:string):HTMLElement{
  const template=document.createElement('template');template.innerHTML=findSheetHeaderHtml(label);
  const summary=document.createElement('summary');summary.className='find-sheet-header dropdown-section-header';
  summary.insertAdjacentHTML('beforeend',`<span class="format-caret">${dropdownArrowHtml}</span>`);summary.append(...template.content.firstChild!.childNodes);
  return summary;
}
export const disclosureHeader=(label:string,secondaryHtml?:string,options?:{
  checkboxHtml?:string;countHtml?:string;labelAttribute?:'data-group-label';
})=>{
  const escaped=String(label??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
  const text=options?.labelAttribute?`<span ${options.labelAttribute}>${escaped}</span>`:escaped;
  const title=secondaryHtml===undefined?text:`<span data-disclosure-label>${text}${secondaryHtml?`<br>${secondaryHtml}`:''}</span>`;
  return `<summary class="dropdown-section-header">${options?.checkboxHtml??''}<span class="meal-log-macro-label"><span class="format-caret">${dropdownArrowHtml}</span>${title}</span>${options?.countHtml??''}</summary>`;
};
export function mountDropdownPanel(panel:HTMLElement,name:string,searchLabel?:string,sharedInput?:HTMLInputElement|HTMLTextAreaElement):{search:HTMLInputElement|HTMLTextAreaElement;list:HTMLDivElement}{
  const search=sharedInput??document.createElement('input'),list=document.createElement('div');
  if(!sharedInput){search.setAttribute('type','search');search.setAttribute('aria-label',searchLabel??'Search dropdown options');search.placeholder='Search options…';search.autocomplete='off';}
  panel.classList.add('dropdown-panel');list.className='cell-dropdown-options';list.setAttribute('role','listbox');list.setAttribute('aria-label',name+' options');
  const optionsId=panel.closest<HTMLElement>('[data-dropdown-options-id]')?.dataset.dropdownOptionsId;if(optionsId)list.id=optionsId;
  panel.replaceChildren(...sharedInput?[list]:[search,list]);return{search,list};
}
export function positionTouchPanelDropdown(popup:HTMLElement,anchor:HTMLElement,width:number,unavailable:()=>void):boolean{
  const surface=anchor.closest<HTMLElement>('.meal-log-panel');
  if(!surface||!document.body.classList.contains('touch-input-device'))return false;
  const viewport=window.visualViewport,left=viewport?.offsetLeft??0,viewportTop=viewport?.offsetTop??0;
  const viewportWidth=viewport?.width??innerWidth,viewportBottom=viewportTop+(viewport?.height??innerHeight);
  const bounds=surface.getBoundingClientRect();
  const headers=[...surface.querySelectorAll<HTMLElement>('.meal-log-header,.meal-log-day-bar,.capture-day-bar')].filter(element=>element.checkVisibility());
  const top=Math.max(viewportTop,bounds.top,...headers.map(element=>element.getBoundingClientRect().bottom));
  const keyboard=virtualKeyboard?.boundingRect,keyboardOverlaps=!!keyboard&&keyboard.height>0&&keyboard.top<viewportBottom&&keyboard.bottom>top;
  const footer=[...surface.querySelectorAll<HTMLElement>('.meal-log-footer,.capture-footer')].find(element=>element.checkVisibility());
  const bottom=Math.min(viewportBottom,bounds.bottom,footer?.getBoundingClientRect().top??Infinity,keyboardOverlaps?keyboard.top:Infinity);
  const available=bottom-top-20;
  const dismiss=()=>{
    unavailableDropdowns.add(popup);
    queueMicrotask(()=>{if(unavailableDropdowns.delete(popup)&&popup.isConnected)unavailable();});
  };
  if(available<=0||viewportWidth<=20){dismiss();return true;}
  popup.style.width=Math.max(0,Math.min(width,viewportWidth-20))+'px';
  const before=popup.getBoundingClientRect(),list=popup.querySelector<HTMLElement>('[role=listbox]');
  const activeOption=list?.querySelector<HTMLElement>('[role=option][tabindex="0"]');
  const option=activeOption??list?.querySelector<HTMLElement>('[role=option]'),listHeight=list?.clientHeight??0;
  const minimum=list?Math.max(0,before.height-list.getBoundingClientRect().height)+(option?.getBoundingClientRect().height??list.scrollHeight):popup.scrollHeight+before.height-popup.clientHeight;
  if(Math.min(360,available)<minimum){dismiss();return true;}
  unavailableDropdowns.delete(popup);popup.style.maxHeight=Math.min(360,available)+'px';
  const rect=anchor.getBoundingClientRect(),placed=popup.getBoundingClientRect();
  popup.style.left=Math.max(left+10,Math.min(rect.left,left+viewportWidth-placed.width-10))+'px';
  popup.style.top=Math.max(top+10,Math.min(rect.bottom+4,bottom-placed.height-10))+'px';
  if(list&&activeOption&&list.clientHeight<listHeight){
    const listTop=list.getBoundingClientRect().top+list.clientTop,listBottom=listTop+list.clientHeight,optionBounds=activeOption.getBoundingClientRect();
    if(optionBounds.bottom>listBottom)list.scrollTop+=optionBounds.bottom-listBottom;
    else if(optionBounds.top<listTop)list.scrollTop-=listTop-optionBounds.top;
  }
  return true;
}
export function mountDropdownPopup(trigger:HTMLElement,name:string,render:(panel:HTMLElement,position:()=>void,close:()=>void,popup:HTMLDivElement)=>void|(()=>void),width?:number,region:HTMLElement=trigger):{close:()=>void;dispose:()=>void}{
  let closePopup:(()=>void)|undefined;
  if(trigger instanceof HTMLButtonElement)trigger.type='button';
  trigger.setAttribute('role','combobox');trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
  const click=()=>{
    if(trigger instanceof HTMLButtonElement||trigger instanceof HTMLInputElement?trigger.disabled:trigger.getAttribute('aria-disabled')==='true')return;
    if(closePopup){closePopup();return;}
    const popup=document.createElement('div'),panel=document.createElement('div'),controller=new AbortController();
    popup.className='cell-dropdown';popup.setAttribute('aria-label',name+' dropdown');panel.className='dropdown-panel';popup.append(panel);
    if(region.closest('.meal-log-panel'))popup.dataset.mealLogPicker='true';
    let dispose:void|(()=>void);
    const close=()=>{dispose?.();controller.abort();popup.remove();trigger.setAttribute('aria-expanded','false');closePopup=undefined;};
    const position=()=>{
      if(!popup.isConnected)return;
      if(positionTouchPanelDropdown(popup,region,width??region.getBoundingClientRect().width,()=>{close();trigger.focus({preventScroll:true});}))return;
      const rect=region.getBoundingClientRect(),viewport=window.visualViewport,left=viewport?.offsetLeft??0,top=viewport?.offsetTop??0,w=viewport?.width??innerWidth,h=viewport?.height??innerHeight;
      popup.style.width=Math.min(width??rect.width,w-12)+'px';popup.style.maxHeight=Math.min(360,h-12)+'px';
      const bounds=popup.getBoundingClientRect();popup.style.left=Math.max(left+6,Math.min(rect.left,left+w-bounds.width-6))+'px';popup.style.top=Math.max(top+6,Math.min(rect.bottom+3,top+h-bounds.height-6))+'px';
    };
    closePopup=close;(trigger.closest('dialog')??document.body).append(popup);trigger.setAttribute('aria-expanded','true');
    dispose=render(panel,position,close,popup);position();
    popup.addEventListener('keydown',event=>{if(!event.isComposing&&(event.key==='Escape'||event.key==='Tab')){if(event.key==='Escape')event.preventDefault();trigger.focus({preventScroll:true});close();}event.stopPropagation();});
    popup.addEventListener('focusout',event=>{if(event.relatedTarget instanceof Node&&!popup.contains(event.relatedTarget)&&!region.contains(event.relatedTarget))close();});
    document.addEventListener('pointerdown',event=>{if(event.target instanceof Node&&!popup.contains(event.target)&&!region.contains(event.target))close();},{capture:true,signal:controller.signal});
    window.addEventListener('resize',position,{signal:controller.signal});window.visualViewport?.addEventListener('resize',position,{signal:controller.signal});
    window.visualViewport?.addEventListener('scroll',position,{signal:controller.signal});
    virtualKeyboard?.addEventListener('geometrychange',position,{signal:controller.signal});
    document.addEventListener('scroll',event=>{if(event.target instanceof Node&&!popup.contains(event.target))position();},{capture:true,signal:controller.signal});
  };
  const keydown=(event:KeyboardEvent)=>{
    if(event.isComposing){if(trigger instanceof HTMLInputElement)event.stopPropagation();return;}
    if(['ArrowDown','ArrowUp'].includes(event.key)||!(trigger instanceof HTMLButtonElement)&&['Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();if(!closePopup)trigger.click();}
    else if(closePopup&&(event.key==='Escape'||event.key==='Tab')){if(event.key==='Escape'){event.preventDefault();event.stopPropagation();}closePopup();}
  };
  const dialog=trigger.closest('dialog'),close=()=>closePopup?.();
  trigger.onclick=click;trigger.onkeydown=keydown;dialog?.addEventListener('close',close);
  return{close,dispose:()=>{close();dialog?.removeEventListener('close',close);if(trigger.onclick===click)trigger.onclick=null;if(trigger.onkeydown===keydown)trigger.onkeydown=null;}};
}

export function mountDropdownField(input:HTMLInputElement,name:string,render:Parameters<typeof mountDropdownPopup>[2],width?:number){
  const element=document.createElement('span'),caret=document.createElement('button'),controller=new AbortController();
  element.className='meal-log-input dropdown-input-field';input.replaceWith(element);element.append(input,caret);
  input.type='text';input.readOnly=true;input.autocomplete='off';input.classList.add('dropdown-field');
  input.id||='dropdown-field-'+crypto.randomUUID();if(!input.hasAttribute('aria-label'))input.setAttribute('aria-label',name);input.setAttribute('aria-autocomplete','none');
  const optionsId=input.getAttribute('aria-controls')??input.id+'-options';input.setAttribute('aria-controls',optionsId);
  caret.type='button';caret.className='icon-button';caret.tabIndex=-1;caret.setAttribute('aria-label','Choose '+name);caret.innerHTML=`<span class="format-caret">${dropdownArrowHtml}</span>`;
  const popup=mountDropdownPopup(input,name,(panel,position,close,overlay)=>{
    panel.dataset.dropdownOptionsId=optionsId;
    const dispose=render(panel,position,close,overlay);
    overlay.addEventListener('keydown',event=>{
      if(event.defaultPrevented||event.isComposing)return;
      const search=panel.querySelector<HTMLInputElement>('input'),list=panel.querySelector<HTMLElement>('[role=listbox]');
      if(search&&list)dropdownOptionsKey(event,search,list);
    });
    return dispose;
  },width,element);
  caret.addEventListener('pointerdown',event=>event.preventDefault(),{signal:controller.signal});
  caret.addEventListener('click',()=>{if(!input.disabled){input.focus({preventScroll:true});input.click();}},{signal:controller.signal});
  const refresh=()=>{caret.disabled=input.disabled;if(input.disabled)popup.close();};
  refresh();return{element,refresh,close:popup.close,dispose:()=>{controller.abort();popup.dispose();}};
}

export function isClosedDropdownField(element:Element|null):boolean{
  return element instanceof HTMLInputElement&&element.readOnly&&element.matches('.dropdown-input-field>input.dropdown-field[role="combobox"][aria-autocomplete="none"][aria-expanded="false"]');
}

export function mountSourcePicker(dialog:HTMLDialogElement,options:{
  grid:boolean;viewControls?:boolean;searchLabel?:string;placeholder?:string;changeView?:(grid:boolean)=>void;render:(grid:boolean,query:string,page:SourcePage)=>void;
}):{refresh:()=>void}{
  const cards=dialog.querySelector<HTMLElement>('#dropdown-source-cards')!,search=dialog.querySelector<HTMLInputElement>('.dropdown-source-search')!;
  if(options.searchLabel)search.setAttribute('aria-label',options.searchLabel);
  if(options.placeholder)search.placeholder=options.placeholder;
  let grid=options.grid,page=0,total=0;
  const pagination=document.createElement('div'),previous=document.createElement('button'),next=document.createElement('button'),count=document.createElement('span');
  pagination.className='find-pagination';previous.type=next.type='button';previous.textContent='Previous';next.textContent='Next';
  previous.setAttribute('aria-label','Previous sources page');next.setAttribute('aria-label','Next sources page');pagination.append(previous,count,next);cards.after(pagination);
  const refresh=()=>{
    cards.classList.toggle('dropdown-source-checklist',!grid);
    if(options.viewControls!==false){
      dialog.querySelector('#dropdown-grid-view')!.setAttribute('aria-pressed',String(grid));
      dialog.querySelector('#dropdown-list-view')!.setAttribute('aria-pressed',String(!grid));
    }
    total=0;
    options.render(grid,search.value.toLowerCase(),items=>{
      total=items.length;page=Math.min(page,Math.max(0,Math.ceil(total/40)-1));return items.slice(page*40,page*40+40);
    });
    pagination.hidden=total<=40;count.textContent=`${page*40+1}-${Math.min(total,page*40+40)} of ${total}`;
    previous.disabled=page===0;next.disabled=(page+1)*40>=total;
  };
  search.oninput=()=>{page=0;refresh();};
  previous.onclick=()=>{page--;refresh();cards.scrollTop=0;};next.onclick=()=>{page++;refresh();cards.scrollTop=0;};
  if(options.viewControls!==false)for(const [id,value]of [['dropdown-grid-view',true],['dropdown-list-view',false]] as const)dialog.querySelector<HTMLButtonElement>('#'+id)!.onclick=()=>{grid=value;options.changeView?.(grid);refresh();};
  refresh();return{refresh};
}

export function mountSelectDropdown(select:HTMLSelectElement,options?:{renderOption?:(button:HTMLButtonElement,option:HTMLOptionElement)=>void;separatorBefore?:(option:HTMLOptionElement,previous:HTMLOptionElement|undefined)=>boolean;fitOptions?:boolean}):{refresh:()=>void;close:()=>void;dispose:()=>void}{
  const label=select.labels?.[0],trigger=document.createElement('input'),wasHidden=select.hidden,previousFor=label?.htmlFor;
  const name=select.getAttribute('aria-label')??[...label?.childNodes??[]].filter(node=>node.nodeType===Node.TEXT_NODE).map(node=>node.textContent).join('').trim();
  trigger.id=(select.id||'dropdown-field-'+crypto.randomUUID())+'-trigger';
  trigger.setAttribute('aria-controls',(select.id||trigger.id)+'-options');
  select.hidden=true;select.after(trigger);if(label)label.htmlFor=trigger.id;
  const refresh=()=>{
    trigger.title=select.title;
    const description=select.getAttribute('aria-description');
    if(description)trigger.setAttribute('aria-description',description);else trigger.removeAttribute('aria-description');
    trigger.value=select.selectedOptions[0]?.textContent??'';
    field.element.querySelectorAll('.dropdown-option-size').forEach(size=>size.remove());
    if(options?.fitOptions)for(const option of select.options){
      const size=document.createElement('span');size.className='dropdown-option-size';size.setAttribute('aria-hidden','true');size.textContent=option.textContent;field.element.append(size);
    }
    trigger.disabled=select.disabled;field.refresh();
  };
  const field=mountDropdownField(trigger,name,(panel,position,close,popup)=>{
    const {search,list,dispose}=mountDropdownOptions(panel,{choices:[...select.options].filter(option=>!option.disabled),value:option=>option.text,selected:option=>option.value===select.value,name,position,renderOption:options?.renderOption,separatorBefore:options?.separatorBefore,
      choose:option=>{select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));refresh();close();trigger.focus({preventScroll:true});}});
    search.hidden=true;
    popup.onkeydown=e=>dropdownOptionsKey(e,search,list);
    position();(list.querySelector<HTMLButtonElement>('[aria-selected=true]')??list.querySelector<HTMLButtonElement>('button'))?.focus({preventScroll:true});
    return dispose;
  });
  field.element.classList.toggle('dropdown-fit-options',options?.fitOptions===true);
  select.addEventListener('change',refresh);refresh();
  return{refresh,close:field.close,dispose:()=>{field.dispose();select.removeEventListener('change',refresh);field.element.remove();select.hidden=wasHidden;if(label&&label.htmlFor===trigger.id)label.htmlFor=previousFor??'';}};
}

export function mountDropdownOptions<T>(panel:HTMLElement,options:{
  /** Option text only; field and source names belong to external labels or navigation. */
  choices:T[];value:(choice:T)=>string;selected:(choice:T)=>boolean;choose:(choice:T)=>void;
  name:string;searchLabel?:string;empty?:string;position:()=>void;sharedInput?:HTMLInputElement|HTMLTextAreaElement;initialQuery?:string;renderOption?:(button:HTMLButtonElement,choice:T)=>void;
  separatorBefore?:(choice:T,previous:T|undefined)=>boolean;
  group?:{
    children:(choice:T)=>readonly DropdownGroupChoice<T>[]|undefined;
    initial:(choice:T)=>{quantity:number|string;addons:readonly {choice:T;quantity:number}[]};
    apply:(choice:T,quantity:number,addons:readonly {choice:T;quantity:number}[])=>boolean;
    close:()=>void;start?:()=>void;cancel?:()=>void;error:(error:unknown)=>void;
  };
}):{search:HTMLInputElement|HTMLTextAreaElement;list:HTMLDivElement;refresh:()=>void;dispose:()=>void}{
  const {search,list}=mountDropdownPanel(panel,options.name,options.searchLabel,options.sharedInput);
  type Entry={choice:T;value:string;lower:string;depth:number;root:T;parent?:T};
  const entry=(choice:T,depth=0,root=choice,parent?:T):Entry=>{
    const value=options.value(choice);return{choice,value,lower:value.toLowerCase(),depth,root,parent};
  };
  const normalized=options.choices.map(choice=>entry(choice));
  let matches=normalized,start=0,active=0,frame=0,groupOpen=false,groupApplied=false;
  const searchDisabled=search.disabled;
  const expanded=new Set<T>(),searchExpanded=new Set<T>(),searchCollapsed=new Set<T>();
  const childrenCache=new Map<T,readonly DropdownGroupChoice<T>[]>();
  const savedCache=new Map<T,ReturnType<NonNullable<typeof options.group>['initial']>>();
  const children=(choice:T):readonly DropdownGroupChoice<T>[]=>{
    let nodes=childrenCache.get(choice);
    if(!nodes){nodes=options.group?.children(choice)??[];childrenCache.set(choice,nodes);}
    return nodes;
  };
  const childEntry=(node:DropdownGroupChoice<T>,parent:Entry)=>{
    childrenCache.set(node.choice,node.children);return entry(node.choice,parent.depth+1,parent.root,parent.choice);
  };
  let stagedRoot:T|undefined,mainQuantity:number|string=1;
  const selected=new Map<T,number>(),quantities=new Map<T,number>();
  let footer:HTMLDivElement|undefined;
  const leaveStage=()=>{
    if(groupOpen&&!groupApplied)options.group?.cancel?.();
    groupOpen=false;stagedRoot=undefined;selected.clear();quantities.clear();footer?.remove();footer=undefined;
    search.disabled=searchDisabled;delete panel.dataset.dropdownStaged;list.removeAttribute('aria-multiselectable');
  };
  const selectedEntry=(item:Entry)=>{
    if(groupOpen)return item.choice===stagedRoot||selected.has(item.choice);
    if(!item.depth)return options.selected(item.choice);
    if(!options.selected(item.root)||!options.group)return false;
    let saved=savedCache.get(item.root);
    if(!saved){saved=options.group.initial(item.root);savedCache.set(item.root,saved);}
    return saved.addons.some(addon=>addon.choice===item.choice);
  };
  const chooseTopping=(item:Entry)=>{
    const group=options.group!;
    const transferFocus=options.sharedInput===document.activeElement;
    try{
      if(!groupOpen||stagedRoot!==item.root){
        const initial=group.initial(item.root);
        leaveStage();group.start?.();groupOpen=true;groupApplied=false;stagedRoot=item.root;mainQuantity=initial.quantity;
        for(const addon of initial.addons){selected.set(addon.choice,addon.quantity);quantities.set(addon.choice,addon.quantity);}
        if(options.sharedInput){
          if(transferFocus)focus(matches.findIndex(match=>match.choice===item.choice&&match.root===item.root));
          search.disabled=true;
        }
        panel.dataset.dropdownStaged='true';list.setAttribute('aria-multiselectable','true');
        footer=document.createElement('div');footer.className='dropdown-footer';
        const cancel=document.createElement('button'),apply=document.createElement('button');
        cancel.type=apply.type='button';cancel.textContent='Cancel';apply.textContent='Apply';cancel.onclick=group.close;
        apply.onclick=()=>{
          const fraction=parseFraction(String(mainQuantity)),amount=fraction.kind==='fraction'?fraction.value:Number(mainQuantity);
          groupApplied=true;
          try{
            if(group.apply(item.root,amount,[...selected].map(([choice,quantity])=>({choice,quantity}))))group.close();
            else groupApplied=false;
          }catch(error){groupApplied=false;group.error(error);}
        };
        footer.append(cancel,apply);panel.append(footer);
      }
      if(selected.has(item.choice))selected.delete(item.choice);
      else selected.set(item.choice,quantities.get(item.choice)??1);
      draw();
      if(transferFocus)focus(matches.findIndex(match=>match.choice===item.choice&&match.root===item.root));
    }catch(error){group.error(error);}
  };
  const heights=new Map<T,number>(),separatorHeights=new Map<T,number>();
  let offsets:number[]=[];
  const separates=(index:number)=>options.separatorBefore?.(matches[index].choice,index>0?matches[index-1].choice:undefined)??false;
  const measureOffsets=()=>{offsets=[0];for(let i=0;i<matches.length;i++)offsets.push(offsets.at(-1)!+(heights.get(matches[i].choice)??28)+(separates(i)?separatorHeights.get(matches[i].choice)??18:0));};
  const spacer=(height:number)=>{const element=document.createElement('div');element.setAttribute('role','presentation');element.style.height=Math.max(0,height)+'px';element.style.flexShrink='0';return element;};
  const pressAction=(button:HTMLButtonElement,action:()=>void)=>{
    let press:{pointer:number;x:number;y:number;released:boolean}|undefined;
    button.onpointerdown=event=>{press=event.isPrimary&&event.button===0?{pointer:event.pointerId,x:event.clientX,y:event.clientY,released:false}:undefined;};
    button.onpointermove=event=>{if(press&&event.pointerId===press.pointer&&Math.hypot(event.clientX-press.x,event.clientY-press.y)>8)press=undefined;};
    button.onpointercancel=()=>{press=undefined;};
    button.onpointerup=event=>{if(press&&event.pointerId===press.pointer)press.released=Math.hypot(event.clientX-press.x,event.clientY-press.y)<=8;};
    button.onclick=event=>{
      const intentional=event.detail===0||press?.released&&(!(event instanceof PointerEvent)||event.pointerId===press.pointer);
      press=undefined;if(intentional)action();
    };
  };
  const isExpanded=(choice:T)=>expanded.has(choice)||searchExpanded.has(choice)&&!searchCollapsed.has(choice);
  const toggle=(item:Entry,keyboard=false)=>{
    if(isExpanded(item.choice)){expanded.delete(item.choice);searchCollapsed.add(item.choice);}
    else{expanded.add(item.choice);searchCollapsed.delete(item.choice);}
    filter(search.value,false);
    if(keyboard)focus(matches.findIndex(match=>match.choice===item.choice));
  };
  const draw=()=>{
    const end=Math.min(matches.length,start+80),focused=document.activeElement as HTMLElement|null,focusedIndex=focused&&list.contains(focused)&&focused.getAttribute('role')==='option'?Number(focused.dataset.optionIndex):undefined;
    list.replaceChildren();
    const top=spacer(offsets[start]??0),bottom=spacer((offsets.at(-1)??0)-(offsets[end]??0));
    list.append(top);
    for(let i=start;i<end;i++){
      const item=matches[i],{choice,value}=item,button=document.createElement('button');button.type='button';button.setAttribute('role','option');button.tabIndex=i===active?0:-1;button.dataset.optionIndex=String(i);
      if(separates(i)){const separator=document.createElement('hr');separator.dataset.beforeOptionIndex=String(i);list.append(separator);}
      button.setAttribute('aria-posinset',String(i+1));button.setAttribute('aria-setsize',String(matches.length));
      button.textContent=value===''?'(Blank)':value===' '?'(Space)':value;options.renderOption?.(button,choice);button.title=value;button.setAttribute('aria-selected',String(selectedEntry(item)));
      pressAction(button,()=>{if(item.depth){chooseTopping(item);return;}leaveStage();options.choose(choice);});
      const grouped=!!children(choice).length;
      if(grouped||item.depth){
        const row=document.createElement('div');row.setAttribute('role','presentation');
        if(grouped)row.className='meal-log-input';
        if(item.depth)row.style.marginLeft=item.depth*10+'px';
        row.append(button);
        if(grouped){
          button.style.paddingRight='var(--field-padding-right)';
          const caret=createDropdownFieldChevron((isExpanded(choice)?'Collapse ':'Expand ')+value);
          caret.setAttribute('aria-expanded',String(isExpanded(choice)));pressAction(caret,()=>toggle(item));row.append(caret);
        }
        list.append(row);
      }else list.append(button);
    }
    list.append(bottom);
    if(!matches.length)list.textContent=options.choices.length?'No matching options.':options.empty??'No available options.';
    options.position();
    let changed=false;
    for(const separator of list.querySelectorAll<HTMLElement>('hr[data-before-option-index]')){
      const match=matches[Number(separator.dataset.beforeOptionIndex)],style=getComputedStyle(separator);
      const height=separator.getBoundingClientRect().height+parseFloat(style.marginTop)+parseFloat(style.marginBottom);
      if(separatorHeights.get(match.choice)!==height){separatorHeights.set(match.choice,height);changed=true;}
    }
    for(const button of list.querySelectorAll<HTMLElement>('[role=option]')){
      const match=matches[Number(button.dataset.optionIndex)],height=button.getBoundingClientRect().height;
      if(height&&heights.get(match.choice)!==height){heights.set(match.choice,height);changed=true;}
    }
    if(changed){measureOffsets();top.style.height=offsets[start]+'px';bottom.style.height=(offsets.at(-1)!-offsets[end])+'px';}
    if(focusedIndex!==undefined&&focusedIndex>=start&&focusedIndex<end)list.querySelector<HTMLButtonElement>(`[data-option-index="${focusedIndex}"]`)?.focus({preventScroll:true});
  };
  const focus=(index:number)=>{
    if(!matches.length||index<0)return;
    active=index;
    if(index<start||index>=start+80){start=Math.max(0,Math.min(index-8,matches.length-80));draw();}
    list.querySelectorAll<HTMLButtonElement>('[role=option]').forEach(button=>button.tabIndex=Number(button.dataset.optionIndex)===index?0:-1);
    const button=list.querySelector<HTMLButtonElement>(`[data-option-index="${index}"]`)!;button.focus({preventScroll:true});button.scrollIntoView({block:'nearest'});
  };
  const onScroll=()=>{
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      let low=0,high=matches.length;
      while(low<high){const middle=(low+high)>>>1;if(offsets[middle+1]<=list.scrollTop)low=middle+1;else high=middle;}
      const next=Math.max(0,Math.min(low-8,matches.length-80));
      if(start!==next){start=next;draw();}
    });
  };
  list.addEventListener('scroll',onScroll);
  optionNavigation.set(list,(key,focused)=>{
    const at=focused===search?-1:Number((focused as HTMLElement)?.dataset.optionIndex??active);
    if(key==='ArrowRight'||key==='ArrowLeft'){
      const item=matches[at];if(!item)return;
      if(key==='ArrowRight'){if(children(item.choice).length&&!isExpanded(item.choice))toggle(item,true);}
      else if(isExpanded(item.choice))toggle(item,true);
      else if(item.parent!==undefined)focus(matches.findIndex(match=>match.choice===item.parent));
      return;
    }
    focus(key==='Home'?0:key==='End'?matches.length-1:key==='ArrowDown'?(at+1)%matches.length:at<0?matches.length-1:(at-1+matches.length)%matches.length);
  });
  const filter=(value:string,reset=true)=>{
    const query=value.toLowerCase(),previous=matches[active]?.choice,scroll=list.scrollTop;
    if(reset)searchCollapsed.clear();searchExpanded.clear();
    const nested=new Set<T>();
    const descendants=(nodes:readonly DropdownGroupChoice<T>[])=>{
      for(const node of nodes){nested.add(node.choice);descendants(node.children);}
    };
    for(const item of normalized)if(expanded.has(item.choice))descendants(children(item.choice));
    const roots=normalized.filter(item=>!nested.has(item.choice)),rootChoices=new Set(roots.map(item=>item.choice));
    const visit=(item:Entry,all=false):Entry[]=>{
      if(item.depth&&rootChoices.has(item.choice))return[];
      if(!query||all||item.lower.includes(query))
        return[item,...expanded.has(item.choice)?children(item.choice).flatMap(node=>visit(childEntry(node,item),true)):[]];
      const found=children(item.choice).flatMap(node=>visit(childEntry(node,item)));
      if(!found.length)return[];
      searchExpanded.add(item.choice);return[item,...searchCollapsed.has(item.choice)?[]:found];
    };
    matches=roots.flatMap(item=>visit(item));
    active=Math.max(0,matches.findIndex(item=>reset?options.selected(item.choice):item.choice===previous));
    start=reset?Math.max(0,Math.min(active-8,matches.length-80)):Math.max(0,Math.min(start,matches.length-80));
    measureOffsets();draw();list.scrollTop=reset?offsets[active]??0:scroll;
  };
  const onInput=()=>filter(search.value);
  if(options.initialQuery!==undefined&&!options.sharedInput)search.value=options.initialQuery;
  search.addEventListener('input',onInput);filter(options.initialQuery??search.value);
  return{search,list,refresh:onInput,dispose:()=>{search.removeEventListener('input',onInput);list.removeEventListener('scroll',onScroll);cancelAnimationFrame(frame);optionNavigation.delete(list);leaveStage();}};
}
export interface DropdownGroupChoice<T>{choice:T;children:readonly DropdownGroupChoice<T>[]}
export function dropdownOptionsKey(e:KeyboardEvent,search:HTMLInputElement|HTMLTextAreaElement,list:HTMLElement):void{
  if(e.isComposing)return;
  const focused=document.activeElement;
  if((focused===search&&['ArrowDown','ArrowUp'].includes(e.key))||(focused?.getAttribute('role')==='option'&&['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(e.key))){
    const navigate=optionNavigation.get(list);if(navigate){e.preventDefault();navigate(e.key,focused);return;}
    e.preventDefault();const entries=[...list.querySelectorAll<HTMLButtonElement>('[role="option"]')].filter(entry=>entry.checkVisibility()),at=entries.indexOf(focused as HTMLButtonElement);
    const next=e.key==='Home'?0:e.key==='End'?entries.length-1:(at+(e.key==='ArrowDown'?1:at<0?0:-1)+entries.length)%entries.length;
    if(entries.length){entries.forEach((entry,i)=>entry.tabIndex=i===next?0:-1);entries[next].focus({preventScroll:true});entries[next].scrollIntoView({block:'nearest'});}
  }else if(e.key==='Enter'&&focused===search){e.preventDefault();[...list.querySelectorAll<HTMLButtonElement>('[role="option"]')].find(entry=>entry.checkVisibility())?.click();}
}

