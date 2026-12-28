import './meal-log.css';
import './cooking.css';
import {createPanelContainer,createPanelPosition,panelBodyHtml,panelHeaderHtml,panelFooterHtml} from './panel-ui';
import {dropdownOptionsKey,mountDropdownField,mountDropdownOptions,mountDropdownPopup,dropdownManualActionHtml} from './dropdown-ui';
import {disclosureHeader} from './nutrition-converter-ui';
import './import-table-preview.css';
import {toolbarIcon} from './icons';
import {clone,type Cell,type Workbook} from './model';
import type {DropdownChoice} from './references';
import {cookingInputTarget,type cookingContext,type CookingDisplayField,type CookingIngredient,type CookingItem} from './cooking';
import {mountFieldKeyboards,virtualKeyboard} from './touch-keyboard';
import {mountHint} from './hint-ui';
import {textInputState,restoreTextSelection} from './text-input-history';
import {parseFraction} from './quantity';

type Context=ReturnType<typeof cookingContext>;
type EditableField='meal'|'date'|'portions'|'grams'|'amount'|'unit'|'ingredient'|'reheat';
export interface CookingBase {sheet:string;table:string;row:string;field:string;column:string;cell:Cell;input?:ReturnType<typeof cookingInputTarget>}
const fieldBase=(context:Context,row:string,field:CookingDisplayField,cell=context.read(row,field).cell,captureInput=true,detachCell=true):CookingBase=>{
  const column=context.fields.get(field);
  if(!column)throw Error('The Cooking mode field is no longer mapped.');
  return {sheet:context.sheet.id,table:context.table.id,row,field:column.id,column:column.column,cell:detachCell?clone(cell):cell,...(field==='reheat'&&captureInput?{input:cookingInputTarget(context,row,field)}:{})};
};
export interface CookingHost {
  frozenMeals?:boolean;
  initialRecipe?:string;
  context:()=>Context;close:()=>void;error:(error:unknown)=>void;
  book:()=>Workbook;sourceVersion:()=>number;
  write:(row:string,field:EditableField,text:string,base:CookingBase)=>boolean;
  choices:(row:string,field:'ingredient')=>DropdownChoice[];
  choose:(row:string,field:'ingredient',choice:DropdownChoice,base:CookingBase)=>boolean;
  history:(action:'undo'|'redo')=>void;historyState:()=>{undo:boolean;redo:boolean};
}
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]!));
const control=(label:string,svg:string,action:string)=>`<button type="button" class="icon-button" data-cooking-action="${action}" aria-label="${label}" title="${label}">${svg}</button>`;

export function mountCooking(host:CookingHost) {
  const element=createPanelContainer(host.frozenMeals?'Frozen meals':'Cooking mode','panel'),controller=new AbortController();
  const expandedGroups=new Map<string,boolean>(),expandedNotes=new Set<string>(),manualFields=new Set<string>();
  const bases=new WeakMap<HTMLElement,CookingBase>(),savedText=new WeakMap<HTMLElement,string>(),displayedText=new WeakMap<HTMLElement,string>(),failed=new Set<HTMLElement>(),composing=new Set<HTMLElement>();
  const orderedChoices=(context:Context)=>host.frozenMeals?[...context.choices].reverse():context.choices;
  let context=host.context(),choices=orderedChoices(context),selected:string|undefined=choices.find(choice=>choice.row===host.initialRecipe)?.row??choices[0]?.row,editing=false,shape='',writing=false,refreshing=false;
  let choicePositions=new Map(choices.map((choice,index)=>[choice.row,index]));
  let sections:HTMLElement[]=[],scrollFrame=0;
  const textareaSizes=new WeakMap<HTMLTextAreaElement,{value:string;width:number}>();
  let fieldDisposers:(()=>void)[]=[],picker:ReturnType<typeof mountDropdownPopup>|undefined,disposeHint:(()=>void)|undefined;
  let fieldMenu:{current:()=>boolean;matches:(context:Context)=>boolean;close:()=>void}|undefined,menuNotice=false;
  element.innerHTML=panelHeaderHtml(`<nav class="panel-navigation navigation-strip" aria-label="Recipe navigation">${control('Go to top',toolbarIcon('double-chevron-up'),'top')}${control('Previous recipe',toolbarIcon('chevron-up'),'previous')}${control('Next recipe',toolbarIcon('chevron-down'),'next')}${control('Last recipe',toolbarIcon('double-chevron-down'),'bottom')}${control('Search recipes',toolbarIcon('find'),'search')}</nav>`,{kind:'logged',close:{label:'Close Cooking mode',action:'close'}})+
    panelBodyHtml('<p class="muted" data-cooking-error role="alert" hidden></p><div class="entry-content" data-cooking-content></div>',{logged:true})+
    panelFooterHtml(`${control('Edit recipe',toolbarIcon('edit'),'edit')}<span class="panel-footer-controls">${control('Undo',toolbarIcon('undo'),'undo')}${control('Redo',toolbarIcon('redo'),'redo')}</span>`,{kind:'logged'});
  const closeButton=element.querySelector<HTMLButtonElement>('[aria-label="Close Cooking mode"]')!;
  closeButton.removeAttribute('data-action');closeButton.dataset.cookingAction='close';
  element.dataset.cookingPanel='';
  const closeHint=()=>{disposeHint?.();disposeHint=undefined;};
  const scroll=element.querySelector<HTMLElement>('.meal-log-scroll')!,content=element.querySelector<HTMLElement>('[data-cooking-content]')!;
  const focused=()=>!!document.activeElement&&(editing&&content.contains(document.activeElement)||!!document.activeElement.closest('[data-meal-log-picker]'));
  const position=createPanelPosition(element,focused,()=>resize),resize=new ResizeObserver(()=>{resizeTextareas();position();});
  resize.observe(scroll);const appFrame=document.querySelector('#app');if(appFrame)resize.observe(appFrame);
  window.visualViewport?.addEventListener('resize',position,{signal:controller.signal});
  window.visualViewport?.addEventListener('scroll',position,{signal:controller.signal});
  virtualKeyboard?.addEventListener('geometrychange',position,{signal:controller.signal});
  window.addEventListener('resize',position,{signal:controller.signal});
  element.querySelector('.meal-log-footer')!.addEventListener('pointerdown',event=>{
    if(focused())event.preventDefault();
  },{signal:controller.signal});
  mountFieldKeyboards(scroll,host.error,controller.signal);
  const report=(error:unknown)=>{const notice=element.querySelector<HTMLElement>('[data-cooking-error]')!;notice.hidden=false;notice.textContent=error instanceof Error?error.message:String(error);host.error(error);};
  const retireFieldMenu=(error?:Error)=>{
    const menu=fieldMenu;fieldMenu=undefined;menu?.close();
    if(error){menuNotice=true;report(error);}
  };
  const target=(node:Element|null)=>node?.closest<HTMLElement>('[data-cooking-row][data-cooking-text]');
  const fieldKey=(node:HTMLElement)=>`${node.dataset.cookingRow}:${node.dataset.cookingText}`;
  const raw=(node:HTMLElement)=>node instanceof HTMLInputElement||node instanceof HTMLTextAreaElement?node.value:node.innerText;
  function resizeTextareas(){
    const pending:{input:HTMLTextAreaElement;width:number}[]=[];
    for(const input of content.querySelectorAll<HTMLTextAreaElement>('textarea[data-cooking-text="reheat"]')){
      if(!input.isConnected)continue;
      const previous=textareaSizes.get(input),width=input.clientWidth;
      if(!width)continue;
      if(previous?.value===input.value&&previous.width===width)continue;
      pending.push({input,width});
    }
    for(const {input}of pending)input.style.height='auto';
    const heights=pending.map(({input})=>input.scrollHeight+input.offsetHeight-input.clientHeight);
    pending.forEach(({input,width},index)=>{
      input.style.height=heights[index]+'px';
      textareaSizes.set(input,{value:input.value,width});
    });
  }
  const text=(node:HTMLElement,value:string)=>{
    if(raw(node)===value)return;
    displayedText.delete(node);
    const focused=node===document.activeElement;
    if(node instanceof HTMLInputElement||node instanceof HTMLTextAreaElement){
      const selection=focused?textInputState(node):undefined;node.value=value;
      if(selection)restoreTextSelection(node,{...selection,value,start:Math.min(selection.start,value.length),end:Math.min(selection.end,value.length)});
    }else{
      const selection=focused?document.getSelection():null;
      const offset=(point:Node|null,at:number)=>{
        if(!point||!node.contains(point))return undefined;
        const range=document.createRange();range.selectNodeContents(node);range.setEnd(point,at);return range.toString().length;
      };
      const anchor=selection?offset(selection.anchorNode,selection.anchorOffset):undefined,focus=selection?offset(selection.focusNode,selection.focusOffset):undefined;
      node.textContent=value;
      if(selection&&anchor!==undefined&&focus!==undefined){const point=node.firstChild??node;selection.setBaseAndExtent(point,Math.min(anchor,value.length),point,Math.min(focus,value.length));}
    }
  };
  const prepare=(node:HTMLElement)=>{
    const previous=bases.get(node);
    if(!previous||node.dataset.cookingText==='reheat'&&!previous.input){
      const current=host.context(),row=node.dataset.cookingRow!,field=node.dataset.cookingText as CookingDisplayField;
      const base=fieldBase(current,row,field);
      if(field==='reheat'&&previous){
        if(JSON.stringify({...base,input:undefined})!==JSON.stringify({...previous,input:undefined}))
          throw Error('The Reheat field changed. Its newer source is retained; press Escape to discard this stale draft before editing again.');
        const saved=savedText.get(node),latest=current.read(row,field).text;
        if(saved!==undefined&&saved!==latest){
          if(raw(node)!==saved)throw Error('The shared Reheat source changed while this draft was unsaved. Its newer value is retained; keep this draft, or press Escape to discard it.');
          text(node,latest);savedText.set(node,raw(node));
        }
      }
      bases.set(node,base);
    }
  };
  const write=(node:HTMLElement)=>{
    if(!editing||composing.has(node))return true;
    try{
      prepare(node);
      writing=true;
      const field=node.dataset.cookingText as EditableField,input=raw(node),fraction=field==='amount'?parseFraction(input):undefined;
      if((field==='grams'||field==='amount'||field==='reheat')&&!failed.has(node)&&input===savedText.get(node))return true;
      if(fraction?.kind==='invalid')throw Error(fraction.message);
      const ok=host.write(node.dataset.cookingRow!,field,fraction?.kind==='fraction'?String(fraction.value):input,bases.get(node)!);
      if(!ok){failed.add(node);return false;}
      failed.delete(node);menuNotice=false;bases.set(node,fieldBase(host.context(),node.dataset.cookingRow!,node.dataset.cookingText as CookingDisplayField));savedText.set(node,raw(node));
      return true;
    }catch(error){failed.add(node);report(error);return false;}
    finally{writing=false;refresh();}
  };
  const commit=()=>{
    if(composing.size){report(Error('Finish the current text composition before leaving the recipe.'));return false;}
    if(failed.size){report(Error('A recipe draft could not be saved. Keep it here, or press Escape in the field to discard that draft explicitly.'));return false;}
    return true;
  };
  const select=(row:string)=>{
    if(!commit())return false;
    if(!host.context().choices.some(choice=>choice.row===row)){report(Error('This recipe is no longer available. Reopen Search.'));return false;}
    closeHint();retireFieldMenu();menuNotice=false;picker?.close();selected=row;
    if(!host.frozenMeals)shape='';
    refresh();
    const section=sections.find(section=>section.dataset.cookingRecipe===row);
    if(host.frozenMeals&&section)scroll.scrollTop+=section.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
    else scroll.scrollTop=0;
    return true;
  };
  const input=(row:string,field:EditableField,attributes='')=>{
    const binding=`data-field-variant="underline" data-cooking-row="${esc(row)}" data-cooking-text="${field}" aria-label="${{meal:'Meal',date:'Date',portions:'Portions',ingredient:'Ingredient',grams:'Grams',amount:'Amount',unit:'Unit',reheat:'Reheat instructions'}[field]}" autocomplete="off" ${attributes}`;
    return field==='reheat'?`<textarea ${binding} rows="1"></textarea>`:`<input type="text" ${binding}>`;
  };
  const ingredientHtml=(item:CookingIngredient)=>{
    const row=esc(item.row);
    return `<div class="meal-log-fields cooking-mode" data-cooking-ingredient="${row}">
      <label class="meal-log-field">${input(item.row,'grams','inputmode="decimal"')}</label>
      <label class="meal-log-field" data-cooking-field="amount">${input(item.row,'amount','inputmode="text"')}</label>
      <label class="meal-log-field" data-cooking-field="unit">${input(item.row,'unit','autocapitalize="off"')}</label>
      <label class="meal-log-field" data-cooking-field="combined"><input type="text" data-field-variant="underline" data-cooking-combined="${row}" aria-label="Quantity" readonly></label>
      <label class="meal-log-field">${input(item.row,'ingredient')}</label></div>
      ${(['date','portions'] as const).map(field=>`<p class="muted" data-cooking-note data-cooking-row="${row}" data-cooking-text="${field}" role="button" tabindex="0" aria-expanded="false"></p>`).join('')}`;
  };
  const itemsHtml=(items:CookingItem[]):string=>{
    let html='',regular:CookingIngredient[]=[];
    const flush=(followed:boolean)=>{
      if(!regular.length)return;
      html+=`<section class="meal-log-card" data-cooking-regular ${followed?'data-followed-by-group':''}>${regular.map(ingredientHtml).join('')}</section>`;regular=[];
    };
    for(const item of items){
      if(item.kind==='ingredient'){regular.push(item);continue;}
      flush(true);
      html+=`<section class="meal-log-card"><details class="dropdown-section" data-cooking-group="${esc(item.id)}" data-cooking-kind="${item.kind}" data-cooking-group-row="${esc(item.row)}">
        ${disclosureHeader(item.title,item.metadata?`<span class="muted" data-cooking-group-metadata="${esc(item.row)}">${esc(item.metadata)}</span>`:'')}
        <div data-cooking-group-body>${itemsHtml(item.items)}</div></details></section>`;
    }
    flush(false);return html;
  };
  const mountFields=()=>{
    for(const input of content.querySelectorAll<HTMLInputElement>('input[data-cooking-text="ingredient"]')){
      const row=input.dataset.cookingRow!,field='ingredient' as const;
      const dropdown=mountDropdownField(input,'Ingredient',(panel,position,close,popup)=>{
        popup.dataset.mealLogPicker='';
        retireFieldMenu();menuNotice=false;
        try{
          const sourceBook=host.book(),sourceVersion=host.sourceVersion(),recipe=selected;
          const openingContext=host.context(),value=openingContext.read(row,field),base=fieldBase(openingContext,row,field,value.cell);
          const selectedText=value.text,menuController=new AbortController();
          let disposed=false,disposeOptions:(()=>void)|undefined;
          const menu={
            current:()=>!disposed&&!controller.signal.aborted&&host.book()===sourceBook&&host.sourceVersion()===sourceVersion&&
              selected===recipe&&editing&&!manualFields.has(`${row}:${field}`)&&input.isConnected&&content.contains(input)&&
              input.dataset.cookingRow===row&&input.dataset.cookingText===field,
            matches:(current:Context)=>{
              const column=current.fields.get(field);
              return current.sheet.id===base.sheet&&current.table.id===base.table&&column?.id===base.field&&column.column===base.column&&
                current.table.rows.includes(row)&&current.choices.some(choice=>choice.row===recipe);
            },
            close:()=>{dispose();close();}
          };
          const dispose=()=>{
            if(disposed)return;
            disposed=true;menuController.abort();disposeOptions?.();if(fieldMenu===menu)fieldMenu=undefined;
          };
          const current=()=>{
            if(menu.current())return true;
            if(fieldMenu===menu)retireFieldMenu(Error('The recipe or dropdown source changed. Reopen this field before choosing an option.'));
            return false;
          };
          fieldMenu=menu;
          const guard=(event:Event)=>{if(!current()){event.preventDefault();event.stopImmediatePropagation();}};
          for(const type of ['input','keydown','pointerdown','click','scroll','focusin'])
            popup.addEventListener(type,guard,{capture:true,signal:menuController.signal});
          const choices=host.choices(row,field);
          if(!current())return dispose;
          const list=mountDropdownOptions(panel,{choices,name:'Ingredients',
            value:choice=>String(choice.value??''),selected:choice=>current()&&String(choice.value??'')===selectedText,position,
            choose:choice=>{
              if(!current())return;
              try{
                writing=true;
                if(host.choose(row,field,choice,base)){manualFields.delete(`${row}:${field}`);retireFieldMenu();menuNotice=false;bases.delete(input);}
              }catch(error){report(error);}
              finally{writing=false;refresh();}
            }});
          disposeOptions=list.dispose;
          if(disposed){list.dispose();return dispose;}
          const manual=document.createElement('div');manual.innerHTML=dropdownManualActionHtml;panel.append(manual);
          manual.querySelector('button')!.onclick=()=>{
            if(!current())return;
            manualFields.add(`${row}:${field}`);retireFieldMenu();menuNotice=false;refresh();input.focus({preventScroll:true});input.select();
          };
          popup.onkeydown=event=>dropdownOptionsKey(event,list.search,list.list);position();list.search.focus({preventScroll:true});
          return dispose;
        }catch(error){retireFieldMenu();close();report(error);}
      },380);
      const click=input.onclick,key=input.onkeydown;
      input.onclick=event=>{if(editing&&!manualFields.has(`${row}:${field}`)&&commit())click?.call(input,event);};
      input.onkeydown=event=>{if(editing&&!event.isComposing&&!manualFields.has(`${row}:${field}`)&&commit())key?.call(input,event);};
      fieldDisposers.push(dropdown.dispose);
    }
  };
  const updateText=(node:HTMLElement)=>{
    const row=node.dataset.cookingRow!,field=node.dataset.cookingText as EditableField,value=context.read(row,field);
    if(value.cell.link)node.dataset.hyperlink=value.cell.link;else delete node.dataset.hyperlink;
    let shown=value.text,calculated=value.calculated;
    if(host.frozenMeals&&field==='portions'&&!editing&&!shown.trim())shown='1';
    if(field==='grams'&&!editing&&shown)shown+='g';
    if(field==='unit'&&!shown){
      const suggested=context.read(row,'originalUnit');
      shown=suggested.text;calculated=!!shown&&suggested.calculated;
    }
    const captureInput=node===document.activeElement||failed.has(node)||composing.has(node);
    // The comparison base is transient; never retain its live cell.
    const base=fieldBase(context,row,field,value.cell,captureInput,false),changed=JSON.stringify(base)!==JSON.stringify(bases.get(node));
    if((node!==document.activeElement||changed&&raw(node)===savedText.get(node))&&!failed.has(node)&&!composing.has(node)){
      const snapshot=changed?{...base,cell:clone(base.cell)}:undefined;
      if(node===document.activeElement||displayedText.get(node)!==shown){
        text(node,shown);const displayed=raw(node);savedText.set(node,displayed);displayedText.set(node,displayed);
      }
      if(snapshot)bases.set(node,snapshot);
    }
    node.classList.toggle('calculated',calculated);
    if(node.title!==shown)node.title=shown;
    if(node instanceof HTMLInputElement||node instanceof HTMLTextAreaElement){
      const dropdown=node.classList.contains('dropdown-field');
      const readOnly=!editing||dropdown&&!manualFields.has(fieldKey(node));
      if(node.readOnly!==readOnly)node.readOnly=readOnly;
      node.toggleAttribute('data-readonly-mode',!editing);
    }else{
      const editable=String(editing),readonly=String(!editing);
      if(node.contentEditable!==editable)node.contentEditable=editable;
      if(node.getAttribute('aria-readonly')!==readonly)node.setAttribute('aria-readonly',readonly);
      if(node.hasAttribute('data-cooking-note')){
        const expanded=expandedNotes.has(fieldKey(node));node.toggleAttribute('data-expanded',expanded);
        node.hidden=!shown&&node!==document.activeElement;
        const expansion=String(expanded),role=editing?'textbox':'button';
        if(node.getAttribute('aria-expanded')!==expansion)node.setAttribute('aria-expanded',expansion);
        if(node.getAttribute('role')!==role)node.setAttribute('role',role);
      }
    }
  };
  const updateNavigation=()=>{
    const at=selected===undefined?-1:choicePositions.get(selected)??-1;
    const nav=(action:string)=>element.querySelector<HTMLButtonElement>(`[data-cooking-action="${action}"]`)!;
    for(const [action,disabled]of [['previous',at<=0],['next',at<0||at>=choices.length-1],['top',at<=0],
      ['bottom',!choices.length||at===choices.length-1],['search',!choices.length]]as const){
      const button=nav(action);if(button.disabled!==disabled)button.disabled=disabled;
    }
  };
  scroll.addEventListener('scroll',()=>{
    if(!host.frozenMeals||scrollFrame)return;
    scrollFrame=requestAnimationFrame(()=>{
      scrollFrame=0;
      if(!sections.length)return;
      if(scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-2){
        selected=sections.at(-1)!.dataset.cookingRecipe;updateNavigation();return;
      }
      const top=scroll.getBoundingClientRect().top+2;
      let low=0,high=sections.length;
      while(low<high){
        const middle=(low+high)>>>1;
        if(sections[middle].getBoundingClientRect().top<=top)low=middle+1;else high=middle;
      }
      selected=sections[Math.max(0,low-1)].dataset.cookingRecipe;updateNavigation();
    });
  },{passive:true,signal:controller.signal});
  function refresh(){
    if(refreshing||writing)return;
    refreshing=true;
    try{
      context=host.context();
      choices=orderedChoices(context);
      choicePositions=new Map(choices.map((choice,index)=>[choice.row,index]));
      if(host.frozenMeals&&!choices.some(choice=>choice.row===selected)&&!failed.size&&!composing.size)selected=choices[0]?.row;
      if(fieldMenu&&(!fieldMenu.current()||!fieldMenu.matches(context)))
        retireFieldMenu(Error('The recipe or dropdown source changed. Reopen this field before choosing an option.'));
      const nav=(action:string)=>element.querySelector<HTMLButtonElement>(`[data-cooking-action="${action}"]`)!;
      updateNavigation();
      const edit=nav('edit'),pressed=String(editing),title=editing?'Finish editing recipe':'Edit recipe';
      if(edit.getAttribute('aria-pressed')!==pressed)edit.setAttribute('aria-pressed',pressed);
      if(edit.title!==title)edit.title=title;
      const history=host.historyState(),undo=nav('undo'),redo=nav('redo');
      if(undo.disabled!==!history.undo)undo.disabled=!history.undo;
      if(redo.disabled!==!history.redo)redo.disabled=!history.redo;
      if(!selected){shape='';sections=[];content.textContent='There are no visible recipes in this table.';return;}
      const recipes=(host.frozenMeals?choices.map(choice=>choice.row):[selected]).map(row=>context.recipe(row));
      const identity=(items:CookingItem[]):unknown[]=>items.map(item=>item.kind==='ingredient'?
        [item.kind,item.row]:[item.kind,item.id,item.row,identity(item.items)]);
      const nextShape=JSON.stringify(recipes.map(recipe=>[recipe.row,identity(recipe.items)]));
      if(nextShape!==shape){
        if(composing.size){report(Error('Finish the current text composition before refreshing the recipe structure.'));return;}
        if(failed.size){report(Error('The recipe structure changed while an unsaved draft is retained. Resolve that draft before navigating.'));return;}
        const active=target(document.activeElement),inputSelection=active instanceof HTMLInputElement||active instanceof HTMLTextAreaElement?textInputState(active):undefined;
        const selection=document.getSelection(),anchor=selection?.anchorNode,focus=selection?.focusNode,anchorOffset=selection?.anchorOffset,focusOffset=selection?.focusOffset;
        const template=document.createElement('template');
        template.innerHTML=recipes.map(recipe=>{
          const row=esc(recipe.row),date=`<span data-cooking-row="${row}" data-cooking-text="date" role="textbox"></span>`;
          const portions=host.frozenMeals&&!context.fields.has('portions')?
            `<span>1</span><span data-cooking-servings-label></span>`:
            `<span data-cooking-row="${row}" data-cooking-text="portions" role="textbox"></span><span data-cooking-servings-label></span>`;
          const macros=`<span data-cooking-calories></span> cal \u00b7 <span data-cooking-protein></span>P`;
          const metadata=host.frozenMeals?`${date}<span data-cooking-date-separator></span>${macros} | ${portions}`:`${macros} | ${portions}<span data-cooking-date-separator></span>${date}`;
          return `<section data-cooking-recipe="${row}"><div class="dialog-heading"><div><b data-cooking-title data-cooking-row="${row}" data-cooking-text="meal" role="textbox"></b></div></div>
            <p class="muted">${metadata}</p>
            ${host.frozenMeals?`<label class="meal-log-field">${input(recipe.row,'reheat')}</label>`:itemsHtml(recipe.items)}</section>`;
        }).join('');
        const replacement=active?[...template.content.querySelectorAll<HTMLElement>('[data-cooking-row][data-cooking-text]')].find(node=>fieldKey(node)===fieldKey(active)&&node.tagName===active.tagName):undefined;
        if(active&&!replacement){report(Error('Finish editing this field before refreshing the changed recipe structure.'));return;}
        fieldDisposers.forEach(dispose=>dispose());fieldDisposers=[];
        if(active&&replacement)replacement.replaceWith(active);
        content.replaceChildren(template.content);
        sections=[...content.querySelectorAll<HTMLElement>(':scope>section[data-cooking-recipe]')];
        shape=nextShape;mountFields();
        if(active){
          active.focus({preventScroll:true});
          if(inputSelection&&(active instanceof HTMLInputElement||active instanceof HTMLTextAreaElement))restoreTextSelection(active,inputSelection);
          else if(selection&&anchor&&focus&&active.contains(anchor)&&active.contains(focus))selection.setBaseAndExtent(anchor,anchorOffset!,focus,focusOffset!);
        }
      }
      for(const [index,recipe]of recipes.entries()){
        const section=sections[index],calories=context.read(recipe.row,'calories'),protein=context.read(recipe.row,'protein');
        const parts=recipe.metadata.split(' cal \u00b7 ');
        const label=(selector:string,value:string)=>{const node=section.querySelector(selector)!;if(node.textContent!==value)node.textContent=value;};
        label('[data-cooking-calories]',host.frozenMeals?parts[0].split(' | ').at(-1)??calories.text:parts[0]||calories.text);
        label('[data-cooking-protein]',parts[1]?.split('P | ')[0]??protein.text);
        label('[data-cooking-servings-label]',host.frozenMeals||context.read(recipe.row,'portions').text.trim()?' servings':'Servings not set');
        label('[data-cooking-date-separator]',context.read(recipe.row,'date').text.trim()?' | ':'');
      }
      content.querySelectorAll<HTMLElement>('[data-cooking-row][data-cooking-text]').forEach(updateText);
      resizeTextareas();
      content.querySelectorAll<HTMLElement>('[data-cooking-ingredient]').forEach(row=>{
        row.toggleAttribute('data-cooking-readonly',!editing);
        row.querySelectorAll<HTMLElement>('[data-cooking-field]').forEach(field=>field.hidden=field.dataset.cookingField==='combined'?editing:!editing);
        const id=row.dataset.cookingIngredient!,amount=context.read(id,'amount').text,unit=context.read(id,'unit').text||context.read(id,'originalUnit').text;
        row.querySelector<HTMLInputElement>('[data-cooking-combined]')!.value=amount?amount+(unit?' '+unit:''):'';
      });
      content.querySelectorAll<HTMLDetailsElement>('[data-cooking-group]').forEach(group=>{
        const id=group.dataset.cookingGroup!;group.open=expandedGroups.get(id)??group.dataset.cookingKind==='organization';
        const label=group.querySelector(':scope>summary [data-disclosure-label]');
        if(!label)throw Error('The Cooking group heading could not be refreshed.');
        const title=context.read(group.dataset.cookingGroupRow!,'meal').text,first=label.firstChild;
        if(first?.nodeType===Node.TEXT_NODE)first.textContent=title;
        else label.prepend(document.createTextNode(title));
        const metadata=group.querySelector<HTMLElement>(':scope>summary [data-cooking-group-metadata]');
        if(metadata)metadata.textContent=context.recipe(metadata.dataset.cookingGroupMetadata!).metadata;
      });
      const notice=element.querySelector<HTMLElement>('[data-cooking-error]')!;
      if(!failed.size&&!composing.size&&!menuNotice){
        if(!notice.hidden)notice.hidden=true;
        if(notice.textContent!=='')notice.textContent='';
      }
      position();
    }catch(error){retireFieldMenu();report(error);}finally{refreshing=false;}
  }
  picker=mountDropdownPopup(element.querySelector<HTMLButtonElement>('[data-cooking-action="search"]')!,'Meals',(panel,position,close,popup)=>{
    popup.dataset.mealLogPicker='';
    const choices=orderedChoices(host.context());
    const list=mountDropdownOptions(panel,{choices,name:'Meals',value:choice=>choice.title,selected:choice=>choice.row===selected,
      position,choose:choice=>{if(select(choice.row))close();}});
    popup.onkeydown=event=>dropdownOptionsKey(event,list.search,list.list);position();list.search.focus({preventScroll:true});return list.dispose;
  },380);
  element.addEventListener('click',event=>{
    if((event.target as Element).closest('[data-cooking-action="search"]')){
      if(!commit()){event.preventDefault();event.stopImmediatePropagation();}
      else retireFieldMenu();
    }
  },{capture:true,signal:controller.signal});
  element.addEventListener('click',event=>{
    const action=(event.target as Element).closest<HTMLElement>('[data-cooking-action]')?.dataset.cookingAction;
    if(action==='close'){if(commit()){retireFieldMenu();host.close();}}
    else if(action==='edit'){
      if(commit()){
        closeHint();retireFieldMenu();menuNotice=false;editing=!editing;
        if(!editing)element.querySelector<HTMLButtonElement>('[data-cooking-action="edit"]')!.focus({preventScroll:true});
        refresh();
      }
    }
    else if(action==='undo'||action==='redo'){if(commit()){retireFieldMenu();host.history(action);}}
    else if(action==='top'){if(commit()){closeHint();retireFieldMenu();scroll.scrollTop=0;}}
    else if(action==='previous'||action==='next'||action==='bottom'){
      const choices=orderedChoices(host.context()),at=choices.findIndex(choice=>choice.row===selected);
      const next=action==='bottom'?choices.at(-1):choices[at+(action==='previous'?-1:1)];if(next)select(next.row);
    }
    const note=(event.target as Element).closest<HTMLElement>('[data-cooking-note]');
    if(note&&!editing){const key=fieldKey(note);if(expandedNotes.has(key))expandedNotes.delete(key);else expandedNotes.add(key);updateText(note);}
  },{signal:controller.signal});
  element.addEventListener('click',event=>{
    const input=event.target;
    if(!(input instanceof HTMLInputElement)||editing||input.disabled||!input.readOnly)return;
    event.preventDefault();event.stopImmediatePropagation();closeHint();
    if(!input.value)return;
    const style=getComputedStyle(input),canvas=document.createElement('canvas'),measure=canvas.getContext('2d');
    if(!measure)return;measure.font=style.font;
    const available=input.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    if(measure.measureText(input.value).width>available)disposeHint=mountHint(input,input.value);
  },{capture:true,signal:controller.signal});
  content.addEventListener('toggle',event=>{
    const group=event.target;if(group instanceof HTMLDetailsElement&&group.dataset.cookingGroup)expandedGroups.set(group.dataset.cookingGroup,group.open);
  },{capture:true,signal:controller.signal});
  content.addEventListener('focusin',event=>{
    const node=target(event.target as Element);if(!node||writing)return;
    try{prepare(node);}catch(error){failed.add(node);report(error);return;}
    if(editing&&node.hasAttribute('data-cooking-note')){expandedNotes.add(fieldKey(node));refresh();}
  },{signal:controller.signal});
  content.addEventListener('compositionstart',event=>{const node=target(event.target as Element);if(node&&editing){displayedText.delete(node);composing.add(node);}},{signal:controller.signal});
  content.addEventListener('input',event=>{
    closeHint();const node=target(event.target as Element);if(!node)return;
    displayedText.delete(node);if(!editing)return;
    if(node instanceof HTMLTextAreaElement)resizeTextareas();
    if(event instanceof InputEvent&&event.isComposing){composing.add(node);return;}write(node);
  },{signal:controller.signal});
  content.addEventListener('compositionend',event=>{const node=target(event.target as Element);if(node){composing.delete(node);write(node);}},{signal:controller.signal});
  content.addEventListener('keydown',event=>{
    const node=target(event.target as Element);if(!node)return;
    if(event.isComposing||composing.has(node))return;
    if(event.key==='Escape'&&editing){
      event.preventDefault();failed.delete(node);bases.delete(node);displayedText.delete(node);node.blur();refresh();return;
    }
    if(!editing&&node.hasAttribute('data-cooking-note')&&['Enter',' '].includes(event.key)){event.preventDefault();node.click();}
  },{signal:controller.signal});
  element.addEventListener('keydown',event=>{
    if(!editing&&event.target instanceof HTMLInputElement&&['ArrowDown','ArrowUp','Enter',' '].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();}
    if(event.key==='Escape')closeHint();
  },{capture:true,signal:controller.signal});
  element.addEventListener('focusout',()=>{
    closeHint();queueMicrotask(()=>{if(!controller.signal.aborted)refresh();});
  },{signal:controller.signal});
  document.addEventListener('pointerdown',closeHint,{capture:true,signal:controller.signal});
  document.addEventListener('scroll',closeHint,{capture:true,signal:controller.signal});
  window.addEventListener('resize',closeHint,{signal:controller.signal});
  refresh();
  return {element,refresh,commit,hasDraft:()=>failed.size>0||composing.size>0,dispose:()=>{closeHint();retireFieldMenu();controller.abort();cancelAnimationFrame(scrollFrame);resize.disconnect();composing.clear();document.body.classList.remove('meal-log-keyboard');picker?.dispose();fieldDisposers.forEach(dispose=>dispose());}};
}
