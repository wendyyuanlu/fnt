import {dropdownArrowHtml,mountSelectDropdown} from './dropdown-ui';
import {mountIngredientPicker} from './ingredient-picker-ui';
import {excelDateText} from './dates';
import {openPanelDatePicker,renderPanelDateControl} from './panel-date-ui';
import {localToday} from './day-logging';
import {navigationIcon,toolbarIcon} from './icons';
import {foodActionButtons} from './food-actions';
import {createPanelContainer,panelBodyHtml,panelFooterHtml} from './panel-ui';
import {addDraftFood,captureData,createFoodCaptureContext,draftLogReceipt,ingredientKey,ingredientList,numberValue,restaurantName,scaledDraft,splitDraftFood,updateDraftText,updateDraftValue,type DraftFood,type DraftLogReceipt,type IngredientIdentity,type NutritionTarget} from './food-capture';
import {reviewDraftLogging,type DraftLogReview,type LoggedDraftResult} from './draft-logging';
import type {DraftLogOutcome} from './draft-log-publication';
import type {Engine} from './formula';
import {getCell,type Workbook} from './model';
import type {MealField} from './meal-log';
import {rawValue} from './meal-fields';
import type {Patch} from './undo-history';
import type {createPhotoUI} from './photo-ui';
import {mountRestaurantField,restaurantFieldHtml,type RestaurantField} from './restaurant-ui';
import {mountFieldKeyboards,mountTouchFieldNavigation} from './touch-keyboard';
import {mountNutritionDisplay,needsNutritionBadgeHtml,nutritionFieldText,nutritionMetadata} from './display-values';
import {snapshotControls,guardSnapshotEvents} from './snapshot-controls';

export interface DraftPanelHost{
  snapshot?:{date?:number};
  book:()=>Workbook;engine:()=>Engine;
  write:(label:string,paths:Patch['path'][],change:()=>void)=>boolean;
  addIngredient:(id:string)=>boolean;
  linkIngredient:(id:string,ingredient:IngredientIdentity|undefined)=>boolean;
  historyState:()=>{undo:boolean;redo:boolean};
  loggingTarget:()=>NutritionTarget|undefined;
  log?:(ids:readonly string[])=>Promise<DraftLogOutcome>;
  loggingEnabled?:()=>boolean;
  viewLogged?:(receipt:DraftLogReceipt)=>void;
  dialog:(title:string,html:string,mount:(dialog:HTMLDialogElement)=>void)=>HTMLDialogElement;
  error:(error:unknown)=>void;
  loggingError?:(error:unknown)=>void;
  photos?:ReturnType<typeof createPhotoUI>;
}
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const titles:Record<MealField,string>={food:'Food',calories:'Calories',protein:'Protein (g)',fat:'Fat (g)',carbs:'Carbs (g)',sugar:'Sugar (g)',sodium:'Sodium (mg)',weight:'Grams',amount:'Amount',unit:'Unit',notes:'Notes',raw:'Raw'};
const glyph=(name:string,svg:string,extra='')=>`<button type="button" class="icon-button" aria-label="${name}" title="${name}" ${extra}>${svg}</button>`;
export function mountDraftPanel(host:DraftPanelHost){
  const element=createPanelContainer('Draft foods'),controller=new AbortController(),popups:{dispose:()=>void}[]=[];
  if(host.snapshot)guardSnapshotEvents(element,controller.signal);
  let snapshotDate=host.snapshot?.date;
  const keyboards=mountFieldKeyboards(element,host.error,controller.signal);
  mountNutritionDisplay(element,'[data-draft-field]','draftField',(input,field)=>{
    const id=input.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard;
    if(!id)throw Error('The Draft row changed. Reopen Draft before editing.');
    return resolveFood(foodById(id)).values[field as MealField]??'';
  },host.error,controller.signal);
  element.innerHTML=`<div class="capture-day-bar">${glyph('Today',toolbarIcon('today'),'data-draft-today')}${glyph('Previous draft day',toolbarIcon('previous'))}${glyph('Next draft day',toolbarIcon('next'))}<button type="button" class="panel-date-control group-control" aria-label="Draft date" data-draft-date></button><button type="button" class="outstanding-toggle icon-button" data-draft-outstanding aria-label="Outstanding" title="Outstanding" aria-pressed="false" ${host.log?'':'hidden'}>${toolbarIcon('checklist')}</button></div><div class="capture-toolbar" data-outstanding-controls hidden><label class="inline"><input type="checkbox" data-select-visible aria-label="Select all matching Drafts"><span data-selection-count>Select all</span></label><select id="outstanding-filter" aria-label="Outstanding filter" data-outstanding-filter><option value="ready">Ready to log</option><option value="all">All</option><option value="attention">Needs attention</option></select></div><div class="capture-notice muted" data-draft-receipt role="status" hidden><span data-draft-log-notice></span><button type="button" data-draft-view-logged hidden>View logged entry</button></div>${panelBodyHtml()}<p class="sr-only" role="status" data-draft-feedback></p>${panelFooterHtml(`${glyph('+ Food',toolbarIcon('add-food'),'data-draft-add')}${glyph('Add to Master',toolbarIcon('log-in-table'),'data-draft-log-selected hidden')}${glyph('Add restaurant',toolbarIcon('add-restaurant'),'data-draft-restaurant')}${host.photos?glyph('Add photo',toolbarIcon('camera'),'data-draft-photo'):''}<span class="panel-footer-controls">${glyph('Undo',toolbarIcon('undo'),'data-draft-history="undo"')}${glyph('Redo',toolbarIcon('redo'),'data-draft-history="redo"')}</span>`)}`;
  const list=element.querySelector<HTMLElement>('.capture-foods')!,date=element.querySelector<HTMLButtonElement>('[data-draft-date]')!;
  const flatButton=document.createElement('button');
  flatButton.type='button';flatButton.className='icon-button';flatButton.dataset.draftFlat='';
  flatButton.title='Flat view';flatButton.setAttribute('aria-label','Flat view');flatButton.setAttribute('aria-pressed','false');
  flatButton.innerHTML=toolbarIcon('flat-list');date.after(flatButton);
  let closeDate:(()=>void)|undefined;
  const filterChoice=element.querySelector<HTMLSelectElement>('[data-outstanding-filter]')!,filterPicker=mountSelectDropdown(filterChoice,{fitOptions:true});
  let shape='',page=0,frame=0;const pageSize=30,expanded=new Set<string>();
  let outstanding=false,flat=false,filter='ready',logging=false,disposed=false,logNotice='',lastLogged:LoggedDraftResult|undefined,selectionBook=host.book().id;
  const selected=new Set<string>(),collapsedDates=new Set<number>(),loggingErrors=new Map<string,string>();
  let matchingIds:readonly string[]=[];
  let matchingDates=new Map<number,string[]>();
  let clipboard:(Pick<DraftFood,'mode'|'values'|'restaurant'|'restaurantText'|'ingredient'|'photos'>&{book:string})|undefined,feedback='';
  const photoPanels:{refresh:()=>void;dispose:()=>void}[]=[];
  const restaurantFields:RestaurantField[]=[],composing=new WeakSet<Element>();
  const data=()=>host.book().foodCapture;
  const draftFoods=()=>data()?.foods.filter(food=>!draftLogReceipt(host.book(),food.id))??[];
  const currentDate=()=>snapshotDate??data()?.selectedDate??localToday();
  const canLog=()=>!!host.log&&!logging&&(host.loggingEnabled?.()??true);
  const foodById=(id:string)=>{const food=data()?.foods.find(food=>food.id===id);if(!food)throw Error('This draft food no longer exists.');return food;};
  const foodPath=(id:string):Patch['path']=>{
    const index=data()?.foods.findIndex(food=>food.id===id)??-1;if(index<0)throw Error('This draft food no longer exists.');
    return['foodCapture','foods',index];
  };
  const save=(label:string,paths:Patch['path'][],change:()=>void)=>host.write(label,paths,change);
  const writeFood=(id:string,field:MealField,value:string)=>{
    const path=foodPath(id),paths=field==='food'?[[...path,'values','food'],[...path,'parts']]:field==='amount'||field==='unit'?[[...path,'values',field],[...path,'values','weight']]:[[...path,'values',field]];
    const changed=save('Edit draft '+titles[field],paths,()=>updateDraftValue(foodById(id),field,value));
    if(changed)loggingErrors.delete(id);return changed;
  };
  const fieldNavigation=mountTouchFieldNavigation(element,{
    fields:'[data-draft-field]',rows:'[data-draft-card]',field:input=>input.dataset.draftField,
    commit:input=>{
      const id=input.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard,field=input.dataset.draftField as MealField;
      if(!id)throw Error('The Draft field changed. Reopen Draft before navigating.');
      return foodById(id).values[field]===input.value||writeFood(id,field,input.value);
    },
    disabled:()=>logging||!(host.loggingEnabled?.()??true),error:host.error,signal:controller.signal,
  });
  const chooseDate=(day:number)=>{
    if(host.snapshot){snapshotDate=day;page=0;refresh();return;}
    if(save('Choose draft date',[['foodCapture','selectedDate']],()=>{captureData(host.book()).selectedDate=day;})){outstanding=false;flat=false;page=0;refresh();}
  };
  const focusRowAction=(id:string|undefined,selector:string)=>{
    const card=id?list.querySelector<HTMLElement>(`[data-draft-card="${id}"]`):null;
    const action=card?.querySelector<HTMLButtonElement>(selector+':not(:disabled)')??card?.querySelector<HTMLButtonElement>('.meal-log-row-actions button:not(:disabled)')??element.querySelector<HTMLButtonElement>(outstanding?'[data-draft-outstanding]':flat?'[data-draft-flat]':'[data-draft-add]');
    card?.scrollIntoView({block:'nearest'});action?.focus({preventScroll:true});
  };
  const add=(after?:string,restaurant=false)=>{
    let id='';const day=after?foodById(after).date:currentDate();
    if(save('Add draft food',[['foodCapture','foods']],()=>{id=addDraftFood(host.book(),day,after,host.loggingTarget()).id;})){
      const foods=flat?draftFoods().sort((a,b)=>b.date-a.date):draftFoods().filter(food=>food.date===day);
      page=Math.floor(foods.findIndex(food=>food.id===id)/pageSize);refresh();
      const card=list.querySelector<HTMLElement>(`[data-draft-card="${id}"]`);
      card?.scrollIntoView({block:'nearest'});card?.querySelector<HTMLInputElement|HTMLTextAreaElement>(restaurant?'[data-restaurant-input]':'[data-draft-field=food]')?.focus({preventScroll:true});
    }
  };
  const closePopups=()=>{for(const popup of popups)popup.dispose();popups.length=0;for(const field of restaurantFields)field.dispose();restaurantFields.length=0;};
  const wirePickers=(card:HTMLElement,food:DraftFood)=>{
    restaurantFields.push(mountRestaurantField({...host,changed:refresh},card,()=>foodById(food.id),()=>foodPath(food.id)));
    const restaurant=card.querySelector<HTMLElement>('.capture-restaurant')!,unlink=restaurant.querySelector<HTMLButtonElement>('[data-unlink-restaurant]')!,row=unlink.parentElement!;
    restaurant.append(unlink);row.remove();
    const ingredientTrigger=card.querySelector<HTMLInputElement>('[data-ingredient-picker]');if(!ingredientTrigger)return;
    popups.push(mountIngredientPicker(ingredientTrigger,{...host,reverseMissing:true,
      selection:()=>{const ingredient=foodById(food.id).ingredient;return ingredient?[ingredient]:[];},
      choose:identity=>{if(!host.linkIngredient(food.id,identity))return false;shape='';refresh();return true;}
    }));
  };
  let editorContext:{book:Workbook;revision:number;engine:Engine;context:ReturnType<typeof createFoodCaptureContext>}|undefined;
  const currentEditorContext=()=>{
    const book=host.book(),engine=host.engine();
    if(editorContext?.book!==book||editorContext.revision!==book.revision||editorContext.engine!==engine)
      editorContext={book,revision:book.revision,engine,context:createFoodCaptureContext(book,engine)};
    return editorContext.context;
  };
  const resolveFood=(food:DraftFood,context=currentEditorContext()):ReturnType<typeof scaledDraft>=>{
    try{return scaledDraft(host.book(),food,context);}
    catch(error){return{values:food.values,missing:[],issue:error instanceof Error?error.message:String(error)};}
  };
  const logDrafts=async(ids:readonly string[],invoker:HTMLButtonElement)=>{
    if(disposed||!canLog()||!ids.length)return;
    const notice=element.querySelector<HTMLElement>('[data-draft-receipt]')!;
    delete notice.dataset.draftLoggingError;
    let failure:{cause:unknown}|undefined;
    const previousFocus=document.activeElement,invokerId=invoker.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard;
    const order=[...list.querySelectorAll<HTMLElement>('[data-draft-card]')].filter(card=>!card.closest('details:not([open])')).map(card=>card.dataset.draftCard!);
    let focusMoved=false;
    const watchFocus=(event:FocusEvent)=>{if(event.target!==invoker&&event.target!==document.body&&event.target!==document.documentElement)focusMoved=true;};
    document.addEventListener('focusin',watchFocus);
    logging=true;
    try{
      refresh();
      const result=await host.log!(ids);
      if('failure'in result)failure={cause:result.failure};
      for(const entry of [...result.logged,...result.alreadyLogged]){selected.delete(entry.id);loggingErrors.delete(entry.id);}
      for(const issue of result.issues)loggingErrors.set(issue.id,issue.message);
      if(result.logged.length)lastLogged=result.logged.at(-1);
      logNotice=[
        ...(result.logged.length?[`${result.logged.length} ${result.logged.length===1?'food':'foods'} logged in Master.`]:[]),
        ...(result.alreadyLogged.length?[`${result.alreadyLogged.length} already logged; no duplicate created.`]:[]),
        ...result.issues.map(issue=>`${issue.name}: ${issue.message}`),
      ].join(' ');
      feedback=logNotice;
    }catch(error){
      const message=error instanceof Error?error.message:String(error);
      for(const id of ids)loggingErrors.set(id,message);
      logNotice=message;feedback=message;failure={cause:error};
    }finally{
      document.removeEventListener('focusin',watchFocus);logging=false;
      if(!disposed){
        refresh();
        if(failure){
          notice.dataset.draftLoggingError=failure.cause instanceof Error?failure.cause.message:String(failure.cause);
          if(host.loggingError)host.loggingError(failure.cause);else host.error(failure.cause);
        }
        const active=document.activeElement,available=(button:HTMLButtonElement|null|undefined)=>button&&!button.disabled&&!button.closest('[hidden],details:not([open])');
        if(!focusMoved&&document.hasFocus()&&(active===document.body||active===invoker||active===previousFocus||!active?.isConnected)){
          if(invoker.isConnected&&available(invoker))invoker.focus({preventScroll:true});
          else{
            const at=invokerId?order.indexOf(invokerId):-1;
            const next=[...order.slice(at+1),...order.slice(0,at).reverse()].find(id=>available(list.querySelector<HTMLButtonElement>(`[data-draft-card="${id}"] [data-draft-log]`)));
            if(next)focusRowAction(next,'[data-draft-log]');
            else{
              const action=element.querySelector<HTMLButtonElement>('[data-draft-view-logged]:not([hidden]):not(:disabled)')??
                (invokerId?list.querySelector<HTMLButtonElement>(`[data-draft-card="${invokerId}"] [data-draft-view-entry]:not([hidden]):not(:disabled)`):null)??
                element.querySelector<HTMLButtonElement>(outstanding?'[data-outstanding-controls] button:not(:disabled)':flat?'[data-draft-flat]':'[data-draft-add]');
              action?.focus({preventScroll:true});
            }
          }
        }
      }else if(failure)host.error(failure.cause);
    }
  };
  const refresh=(incoming=false)=>{
    const book=host.book(),all=data()?.foods??[],context=createFoodCaptureContext(book,host.engine());
    if(selectionBook!==book.id){selectionBook=book.id;selected.clear();collapsedDates.clear();loggingErrors.clear();lastLogged=undefined;logNotice='';}
    const fallback=host.log&&all.some(food=>!food.loggingTarget&&!draftLogReceipt(book,food.id))?host.loggingTarget():undefined;
    const reviews=new Map<string,DraftLogReview>(host.log?reviewDraftLogging(book,fallback,undefined,context).map(item=>[item.id,item]):[]);
    const remaining=all.filter(food=>!draftLogReceipt(book,food.id)),remainingIds=new Set(remaining.map(food=>food.id)),allIds=new Set(all.map(food=>food.id));
    for(const id of selected)if(!remainingIds.has(id))selected.delete(id);
    for(const id of loggingErrors.keys())if(!allIds.has(id))loggingErrors.delete(id);
    const matches=(food:DraftFood)=>filter==='all'||reviews.get(food.id)?.state===(filter==='ready'?'ready':'needs-attention');
    const active=document.activeElement instanceof HTMLInputElement||document.activeElement instanceof HTMLTextAreaElement?document.activeElement:undefined;
    const activeId=active&&element.contains(active)?active.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard:undefined;
    const foods=outstanding?remaining.filter(food=>matches(food)||food.id===activeId).sort((a,b)=>b.date-a.date):flat?[...remaining].sort((a,b)=>b.date-a.date):remaining.filter(food=>food.date===currentDate());
    page=Math.min(page,Math.max(0,Math.ceil(foods.length/pageSize)-1));
    const visible=foods.slice(page*pageSize,(page+1)*pageSize),visibleById=new Map(visible.map(food=>[food.id,food]));
    const inherited=new Set(visible.filter((food,index)=>{const previous=foods[page*pageSize+index-1];return food.restaurant&&food.date===previous?.date&&food.restaurant===previous.restaurant;}).map(food=>food.id));
    const nextShape=JSON.stringify([outstanding,flat,currentDate(),page,visible.map(food=>outstanding?[food.id,food.date]:[food.id,flat?food.date:undefined,food.mode,food.ingredient])]);
    renderPanelDateControl(date,currentDate());
    date.disabled=outstanding||flat||logging;list.inert=logging;element.setAttribute('aria-busy',String(logging));
    for(const button of element.querySelectorAll<HTMLButtonElement>('.capture-day-bar button,[data-draft-add],[data-draft-restaurant],[data-draft-photo]'))button.disabled=logging;
    for(const button of element.querySelectorAll<HTMLButtonElement>('.capture-day-bar button:not([data-draft-outstanding],[data-draft-flat])'))button.disabled=outstanding||flat||logging;
    element.classList.toggle('capture-outstanding',outstanding);
    element.querySelector<HTMLElement>('[data-outstanding-controls]')!.hidden=!outstanding;
    element.querySelector('[data-draft-outstanding]')!.setAttribute('aria-pressed',String(outstanding));
    flatButton.setAttribute('aria-pressed',String(flat));
    for(const control of element.querySelectorAll<HTMLElement>('[data-draft-add],[data-draft-restaurant],[data-draft-photo]'))control.hidden=outstanding||flat;
    const addSelected=element.querySelector<HTMLButtonElement>('[data-draft-log-selected]')!;addSelected.hidden=!outstanding;addSelected.disabled=!canLog()||!selected.size;
    for(const option of filterChoice.options){
      const count=remaining.filter(food=>option.value==='all'||reviews.get(food.id)?.state===(option.value==='ready'?'ready':'needs-attention')).length;
      const label=option.value==='all'?'All':option.value==='ready'?'Ready to log':'Needs attention';option.textContent=`${label} (${count})`;
    }
    filterChoice.value=filter;filterChoice.disabled=logging;filterPicker.refresh();
    const matching=remaining.filter(matches),selectAll=element.querySelector<HTMLInputElement>('[data-select-visible]')!;
    matchingIds=matching.map(food=>food.id);
    matchingDates=new Map();
    for(const food of matching){const ids=matchingDates.get(food.date)??[];ids.push(food.id);matchingDates.set(food.date,ids);}
    selectAll.disabled=logging||!matching.length;selectAll.checked=!!matching.length&&matching.every(food=>selected.has(food.id));
    selectAll.indeterminate=!selectAll.checked&&matching.some(food=>selected.has(food.id));
    element.querySelector('[data-selection-count]')!.textContent=selected.size?`${selected.size} selected`:'Select all';
    const receipt=element.querySelector<HTMLElement>('[data-draft-receipt]')!;receipt.hidden=!logNotice;
    element.querySelector('[data-draft-log-notice]')!.textContent=logNotice;
    const viewLogged=element.querySelector<HTMLButtonElement>('[data-draft-view-logged]')!;
    viewLogged.hidden=!lastLogged||!draftLogReceipt(book,lastLogged.id);viewLogged.disabled=!host.viewLogged||logging;
    const history=host.historyState();
    for(const action of ['undo','redo'] as const)element.querySelector<HTMLButtonElement>(`[data-draft-history="${action}"]`)!.disabled=logging||!history[action];
    if(nextShape!==shape){
      shape=nextShape;closePopups();for(const panel of photoPanels)panel.dispose();photoPanels.length=0;
      list.innerHTML=visible.map((food,index)=>{
        const field=(name:MealField)=>{
          const attributes=`data-draft-field="${name}" aria-label="Draft ${titles[name]}" autocomplete="off" ${name==='unit'?'autocapitalize="off"':''}`;
          const input=name==='food'||name==='notes'?`<textarea ${attributes} rows="${name==='notes'?3:food.mode==='multi'?6:food.mode==='packaged'?2:3}" ${name==='food'&&food.ingredient?'readonly':''}></textarea>`:`<input ${attributes} inputmode="${name==='unit'||name==='amount'?'text':'decimal'}">`;
          return`<label class="meal-log-field">${name==='notes'?'':name==='food'?`<span class="meal-log-macro-label">${titles[name]}${needsNutritionBadgeHtml('draft')}</span>`:`<span>${titles[name]}</span>`}<span class="meal-log-input">${input}</span></label>`;
        };
        const first=(outstanding||flat)&&(index===0||visible[index-1].date!==food.date),last=(outstanding||flat)&&(index===visible.length-1||visible[index+1].date!==food.date);
        const groupStart=first?`<details class="outstanding-date-group bulk-disclosure" data-outstanding-date="${food.date}" ${collapsedDates.has(food.date)?'':'open'}><summary>${navigationIcon('next')}${outstanding?`<input type="checkbox" data-outstanding-date-select="${food.date}" aria-label="${esc('Select drafts on '+excelDateText(food.date))}">`:''}<span class="bulk-summary-title">${esc(excelDateText(food.date))}</span></summary>`:'',groupEnd=last?'</details>':'';
        if(outstanding)return`${groupStart}<section class="meal-log-card" data-draft-card="${food.id}" aria-label="Outstanding Draft"><label class="inline outstanding-food-heading source-description-ui"><input type="checkbox" data-outstanding-select><span class="source-description"><b class="outstanding-food-name"></b><small data-outstanding-metadata></small></span></label><div class="meal-log-fields">${(['weight','amount','unit'] as const).map(field).join('')}</div><div class="meal-log-row-actions">${glyph('Log draft food in Master',toolbarIcon('log-in-table'),'data-draft-log')}${glyph('Delete draft food',toolbarIcon('trash'),'data-draft-delete')}</div><p class="muted bad" data-draft-diagnostic role="status" hidden></p></section>${groupEnd}`;
        const linked=!!food.ingredient;
        const ingredient=linked||food.mode==='ingredient'?'':`<label class="inline meal-log-ingredient"><input type="checkbox" data-draft-ingredient ${food.mode==='multi'?'disabled':''}>Add as ingredient</label>`;
        const notes=`<label class="inline"><input type="checkbox" data-draft-raw aria-label="Draft Raw">Raw</label><details class="meal-log-notes" data-draft-details="notes" ${expanded.has(food.id+':notes')?'open':''}><summary><span class="meal-log-macro-label"><span class="format-caret">${dropdownArrowHtml}</span>Notes</span></summary>${field('notes')}</details>`;
        return`${groupStart}<section class="meal-log-card" data-draft-card="${food.id}" aria-label="Draft food ${foods.indexOf(food)+1}"><div class="capture-restaurant">${restaurantFieldHtml()}<strong data-restaurant-heading ${inherited.has(food.id)?'':'hidden'}></strong></div><div class="panel-tabs capture-mode-tabs" role="tablist" aria-label="Food draft type">${([['single','Single'],['multi','Multi'],['packaged','Pre-packaged'],['ingredient','Ingredient']] as const).map(([mode,label])=>`<button type="button" role="tab" data-draft-mode="${mode}" aria-selected="${food.mode===mode}" tabindex="${mode===food.mode?0:-1}">${label}</button>`).join('')}</div>${food.mode==='ingredient'?`<label class="meal-log-field"><span class="meal-log-macro-label">Ingredient${needsNutritionBadgeHtml('draft')}</span><span class="meal-log-input"><input class="dropdown-field" data-ingredient-picker aria-label="Choose draft Ingredient" readonly></span></label>`:field('food')}${food.mode==='multi'?'<div class="button-row"><button type="button" data-draft-split>Break into single item</button></div>':''}<div data-draft-photos></div><p class="muted" data-draft-diagnostic role="status"></p><details class="meal-log-macros" data-draft-details="macros" ${expanded.has(food.id+':macros')?'open':''}><summary><span class="meal-log-macro-label"><span class="format-caret">${dropdownArrowHtml}</span>Macros</span></summary><div class="meal-log-fields">${(['calories','protein','fat','carbs','sugar','sodium'] as const).map(field).join('')}</div></details>${food.mode!=='multi'?`<div class="meal-log-fields">${(['weight','amount','unit'] as const).map(field).join('')}</div>`:''}${food.mode==='packaged'||food.mode==='single'?ingredient+notes:notes+ingredient}<div class="meal-log-row-actions">${foodActionButtons('draft')}</div></section>${groupEnd}`;
      }).join('')||(outstanding?'<p class="muted">No matching Outstanding Drafts.</p>':flat?'<p class="muted">No draft foods.</p>':'<p class="muted">No draft foods for this day. Use + Food to add a note without creating Master rows.</p>');
      for(const details of list.querySelectorAll<HTMLDetailsElement>('[data-outstanding-date]'))details.ontoggle=()=>{
        if(!element.contains(details))return;
        const day=Number(details.dataset.outstandingDate);if(details.open)collapsedDates.delete(day);else collapsedDates.add(day);
      };
      if(foods.length>pageSize)list.insertAdjacentHTML('beforeend',`<div class="button-row"><button type="button" data-draft-page="-1" ${page===0?'disabled':''}>Previous foods</button><span>${page*pageSize+1}–${Math.min(foods.length,(page+1)*pageSize)} of ${foods.length}</span><button type="button" data-draft-page="1" ${(page+1)*pageSize>=foods.length?'disabled':''}>Next foods</button></div>`);
      for(const card of list.querySelectorAll<HTMLElement>('[data-draft-card]')){
        const food=visibleById.get(card.dataset.draftCard!)!;
        if(outstanding)continue;
        if(host.log)card.querySelector('[data-draft-insert]')!.insertAdjacentHTML('afterend',glyph('Log draft food in Master',toolbarIcon('log-in-table'),'data-draft-log')+glyph('View logged entry',toolbarIcon('tables'),'data-draft-view-entry hidden'));
        wirePickers(card,food);
        if(host.photos){
          const photos=host.photos.strip(()=>({book:host.book().id,date:foodById(food.id).date,target:{kind:'draft',id:food.id}}),()=>foodById(food.id).photos);
          card.querySelector('[data-draft-photos]')!.append(photos.element);photoPanels.push(photos);
        }
        for(const details of card.querySelectorAll<HTMLDetailsElement>('[data-draft-details]'))details.ontoggle=()=>{const key=food.id+':'+details.dataset.draftDetails;if(details.open)expanded.add(key);else expanded.delete(key);};
      }
      if(host.photos&&!outstanding&&!flat&&(page+1)*pageSize>=foods.length){
        const photos=host.photos.strip(()=>({book:host.book().id,date:currentDate()}),()=>{
          const capture=data(),candidates=capture?.photos.filter(photo=>photo.date===currentDate())??[];if(!candidates.length)return[];
          const attached=new Set([...(capture?.foods.flatMap(food=>food.photos)??[]),...Object.values(capture?.ingredientDetails??{}).flatMap(details=>details.photos)]);
          return candidates.filter(photo=>!attached.has(photo.id)).map(photo=>photo.id);
        },false,12);
        list.append(photos.element);photoPanels.push(photos);
      }
    }
    for(const panel of photoPanels)panel.refresh();
    for(const checkbox of list.querySelectorAll<HTMLInputElement>('[data-outstanding-date-select]')){
      const ids=matchingDates.get(Number(checkbox.dataset.outstandingDateSelect))??[];
      checkbox.disabled=logging||!ids.length;checkbox.checked=!!ids.length&&ids.every(id=>selected.has(id));
      checkbox.indeterminate=!checkbox.checked&&ids.some(id=>selected.has(id));
    }
    for(const field of restaurantFields)field.refresh(false,incoming);
    for(const [index,card] of [...list.querySelectorAll<HTMLElement>('[data-draft-card]')].entries()){
      const food=visibleById.get(card.dataset.draftCard!)!;
      if(!outstanding){
      const raw=card.querySelector<HTMLInputElement>('[data-draft-raw]')!;
      raw.closest<HTMLElement>('label')!.hidden=!!food.ingredient;
      if(incoming||raw!==document.activeElement)raw.checked=rawValue(food.values.raw);
      const restaurantInput=card.querySelector<HTMLInputElement>('[data-restaurant-input]')!,heading=card.querySelector<HTMLElement>('[data-restaurant-heading]')!;
      const restaurantLabel=restaurantInput.closest('label')!,grouped=inherited.has(food.id),unlink=card.querySelector<HTMLButtonElement>('[data-unlink-restaurant]')!,hideUnlink=!restaurantInput.value.trim();
      if(restaurantLabel.hidden!==grouped)restaurantLabel.hidden=grouped;if(heading.hidden===grouped)heading.hidden=!grouped;
      if(heading.textContent!==restaurantInput.value)heading.textContent=restaurantInput.value;
      if(unlink.hidden!==hideUnlink)unlink.hidden=hideUnlink;
      const at=page*pageSize+index;
      for(const [selector,disabled]of [['[data-draft-move="-1"]',at===0||foods[at-1]?.date!==food.date],['[data-draft-move="1"]',at===foods.length-1||foods[at+1]?.date!==food.date],['[data-draft-paste]',!clipboard||clipboard.book!==host.book().id]] as const){
        const button=card.querySelector<HTMLButtonElement>(selector)!;if(button.disabled!==disabled)button.disabled=disabled;
      }
      }
      const resolved=resolveFood(food,context);
      const source=food.ingredient?context.ingredients.get(food.ingredient.table):undefined,column=source?.columns.get('food');
      const link=source&&column&&food.ingredient?getCell(source.sheet,food.ingredient.row,column.column).link:undefined;
      for(const name of card.querySelectorAll<HTMLElement>('[data-draft-field="food"],[data-ingredient-picker],.outstanding-food-name')){
        if(link)name.dataset.hyperlink=link;else delete name.dataset.hyperlink;
      }
      const review=reviews.get(food.id),issue=review?.state==='needs-attention'&&review.reason!=='missing-nutrition'?review.issue:undefined;
      const diagnostic=card.querySelector<HTMLElement>('[data-draft-diagnostic]')!,detail=loggingErrors.get(food.id)??issue??resolved.issue??'';
      const message=review?.state==='logged'?`Logged in Master on ${excelDateText(review.receipt.date)}. View the existing entry; it will not be inserted twice.`:detail;
      if(!outstanding)card.querySelector<HTMLElement>('[data-draft-needs-nutrition]')!.hidden=!resolved.missing.length;
      diagnostic.hidden=outstanding?!loggingErrors.has(food.id):!message;
      if(diagnostic.textContent!==message)diagnostic.textContent=message;
      if(outstanding){
        const name=review?.name??resolved.values.food??'Untitled food',choice=card.querySelector<HTMLInputElement>('[data-outstanding-select]')!;
        choice.checked=selected.has(food.id);choice.disabled=logging;choice.setAttribute('aria-label','Select '+name);
        card.querySelector('.outstanding-food-name')!.textContent=name;
        const labels:string[]=[],values:Partial<Record<'calories'|'protein'|'fat'|'carbs'|'sugar'|'sodium',string>>={};
        for(const field of ['calories','protein','fat','carbs','sugar','sodium'] as const){
          const value=numberValue(resolved.values[field]);if(value===undefined)continue;
          const shown=nutritionFieldText(field,String(value)),label=field==='carbs'?'Carbohydrates':titles[field].replace(/ \([^)]+\)$/,'');
          labels.push(`${label} ${shown}${field==='calories'?' kcal':field==='sodium'?' mg':' g'}`);
          values[field]=shown;
        }
        const metadata=card.querySelector<HTMLElement>('[data-outstanding-metadata]')!;metadata.textContent=nutritionMetadata(values);metadata.title=message;
        metadata.setAttribute('aria-label',[resolved.missing.length?'Missing '+resolved.missing.join(', '):'',labels.join(', '),issue].filter(Boolean).join(' | '));
      }
      const log=card.querySelector<HTMLButtonElement>('[data-draft-log]');
      if(log){
        const logged=review?.state==='logged',label=logged?'View logged entry':'Log draft food in Master';
        log.disabled=logged?!host.viewLogged||logging||!(host.loggingEnabled?.()??true):!canLog()||review?.state!=='ready';
        log.title=logged?'Already logged — view the existing Master row':issue??'Log in Master on the captured date';
        log.setAttribute('aria-label',label);
        if(log.dataset.logged!==String(logged)){log.innerHTML=toolbarIcon(logged?'tables':'log-in-table');log.dataset.logged=String(logged);}
      }
      const view=card.querySelector<HTMLButtonElement>('[data-draft-view-entry]');
      if(view){view.hidden=true;view.disabled=!host.viewLogged||logging;}
      for(const input of card.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('[data-draft-field]')){
        const field=input.dataset.draftField as MealField;
        if(incoming||input!==document.activeElement){const raw=resolved.values[field]??'';input.value=input===document.activeElement?raw:nutritionFieldText(field,raw);}
        input.classList.toggle('calculated',!!food.ingredient&&!food.values[field]?.trim()&&!!resolved.values[field]?.trim());
      }
      const ingredient=card.querySelector<HTMLInputElement>('[data-ingredient-picker]');
      const label=food.ingredient?resolved.values.food||'Linked Ingredient':'Choose Ingredient';
      if(ingredient&&ingredient.value!==label)ingredient.value=label;
    }
    if(!incoming&&active&&activeId&&!list.contains(active)){
      const field=active.dataset.draftField,card=[...list.querySelectorAll<HTMLElement>('[data-draft-card]')].find(card=>card.dataset.draftCard===activeId);
      const next=field?card?.querySelector<HTMLInputElement|HTMLTextAreaElement>(`[data-draft-field="${field}"]`):undefined;
      if(next){const start=active.selectionStart,end=active.selectionEnd,direction=active.selectionDirection;next.focus({preventScroll:true});if(start!==null&&end!==null)next.setSelectionRange(Math.min(start,next.value.length),Math.min(end,next.value.length),direction??undefined);}
    }
    const status=element.querySelector<HTMLElement>('[data-draft-feedback]')!;if(status.textContent!==feedback)status.textContent=feedback;
    keyboards.refresh();
    fieldNavigation.refresh();
    refreshSnapshot();
  };
  const incomingEditor=(input:HTMLElement):(()=>void)|undefined=>{
    if(!(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement))return;
    if(!element.contains(input)||composing.has(input))return;
    const id=input.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard;
    const field=input.dataset.draftField,restaurant=input.hasAttribute('data-restaurant-input');
    const checkbox=input instanceof HTMLInputElement&&input.type==='checkbox'&&input.hasAttribute('data-draft-raw')?input:undefined;
    if(!id||!restaurant&&!checkbox&&(!field||!Object.hasOwn(titles,field)))return;
    const food=foodById(id),name=field as MealField;
    const value=(food:DraftFood)=>restaurant?restaurantName(host.book(),food):checkbox?rawValue(food.values.raw)?'TRUE':'FALSE':resolveFood(food).values[name]??'';
    const before=value(food),stored=restaurant?food.restaurantText??before:checkbox?before:food.values[name]??'';
    if(checkbox?checkbox.checked!==rawValue(food.values.raw):input.value!==stored&&input.value!==before)return;
    const text=input.value,start=input.selectionStart,end=input.selectionEnd,direction=input.selectionDirection;
    return(publish=true)=>{
      if(!publish)return;
      const food=data()?.foods.find(food=>food.id===id);if(!food)return;
      const selection=document.activeElement===input?{start:input.selectionStart,end:input.selectionEnd,direction:input.selectionDirection}:{start,end,direction};
      refresh(true);
      const card=[...list.querySelectorAll<HTMLElement>('[data-draft-card]')].find(card=>card.dataset.draftCard===id);
      const next=card?.querySelector<HTMLInputElement|HTMLTextAreaElement>(restaurant?'[data-restaurant-input]':checkbox?'[data-draft-raw]':`[data-draft-field="${name}"]`);
      if(!next||next.disabled||next.closest('[hidden]'))return;
      // Retain committed typing presentation only when this field's accepted value is unchanged.
      if(!checkbox&&value(food)===before)next.value=text;
      next.focus({preventScroll:true});
      if(!checkbox&&selection.start!==null&&selection.end!==null&&next.selectionStart!==null)
        next.setSelectionRange(Math.min(selection.start,next.value.length),Math.min(selection.end,next.value.length),selection.direction??undefined);
    };
  };
  element.addEventListener('compositionstart',event=>{if(event.target instanceof Element)composing.add(event.target);},{signal:controller.signal});
  element.addEventListener('input',event=>{
    const input=event.target;if(!(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)||event instanceof InputEvent&&event.isComposing)return;
    if(input.hasAttribute('data-draft-raw'))return;
    const id=input.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard;if(!id)return;
    try{
      if(input.dataset.draftField)writeFood(id,input.dataset.draftField as MealField,input.value);
      cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{try{refresh();}catch(error){host.error(error);}});
    }catch(error){host.error(error);}
  },{signal:controller.signal});
  element.addEventListener('compositionend',event=>{if(event.target instanceof Element){composing.delete(event.target);if(event.target.hasAttribute('data-draft-field'))event.target.dispatchEvent(new InputEvent('input',{bubbles:true}));}},{signal:controller.signal});
  element.addEventListener('focusout',event=>{
    if(!outstanding||!(event.target instanceof Element)||!event.target.hasAttribute('data-draft-field'))return;
    cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{try{refresh();}catch(error){host.error(error);}});
  },{signal:controller.signal});
  element.addEventListener('change',event=>{
    if(event.target===filterChoice){filter=filterChoice.value;page=0;refresh();list.scrollTop=0;return;}
    const input=event.target;if(!(input instanceof HTMLInputElement))return;
    const id=input.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard;
    try{
      if(input.hasAttribute('data-select-visible')){
        const checked=input.checked;refresh();for(const id of matchingIds)if(checked)selected.add(id);else selected.delete(id);refresh();
      }
      else if(input.hasAttribute('data-outstanding-date-select')){
        const checked=input.checked;refresh();
        for(const id of matchingDates.get(Number(input.dataset.outstandingDateSelect))??[])if(checked)selected.add(id);else selected.delete(id);
        refresh();
      }
      else if(id&&input.hasAttribute('data-outstanding-select')){if(input.checked)selected.add(id);else selected.delete(id);refresh();}
      else if(id&&input.hasAttribute('data-draft-ingredient')){if(host.addIngredient(id)){shape='';refresh();}input.checked=false;}
      else if(id&&input.hasAttribute('data-draft-raw')){if(writeFood(id,'raw',input.checked?'TRUE':'FALSE'))refresh();}
    }catch(error){host.error(error);}
  },{signal:controller.signal});
  element.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('button'):null;
    if(!button||button.disabled)return;
    const id=button.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard;
    try{
      if(button.hasAttribute('data-draft-outstanding')){filterPicker.close();outstanding=!outstanding;if(outstanding)flat=false;page=0;refresh();list.scrollTop=0;}
      else if(button.hasAttribute('data-draft-flat')){filterPicker.close();flat=!flat;if(flat)outstanding=false;page=0;refresh();list.scrollTop=0;}
      else if(button.hasAttribute('data-draft-log-selected'))void logDrafts([...selected],button).catch(host.error);
      else if(button.hasAttribute('data-draft-view-logged')){
        const receipt=lastLogged?draftLogReceipt(host.book(),lastLogged.id):undefined;
        if(!receipt)throw Error('This logging receipt is no longer active. Reopen the current Master entry.');
        host.viewLogged?.(receipt);
      }
      else if(button.hasAttribute('data-draft-add'))add();
      else if(button.hasAttribute('data-draft-photo')){
        page=Math.max(0,Math.ceil(draftFoods().filter(food=>food.date===currentDate()).length/pageSize)-1);refresh();
        host.photos?.capture({book:host.book().id,date:currentDate()},true);
      }
      else if(button.hasAttribute('data-draft-date')){
        closeDate?.();closeDate=openPanelDatePicker(date,{label:'Draft date',value:currentDate(),choose:chooseDate,error:host.error,closed:()=>{closeDate=undefined;}});
      }
      else if(button.hasAttribute('data-draft-today'))chooseDate(localToday());
      else if(button.getAttribute('aria-label')==='Previous draft day')chooseDate(currentDate()-1);
      else if(button.getAttribute('aria-label')==='Next draft day')chooseDate(currentDate()+1);
      else if(button.hasAttribute('data-draft-restaurant'))add(undefined,true);
      else if(button.dataset.draftPage){page+=Number(button.dataset.draftPage);refresh();list.scrollTop=0;}
      else if(id){
        const path=foodPath(id);
        if(button.hasAttribute('data-draft-log')){
          const receipt=draftLogReceipt(host.book(),id);
          if(receipt)host.viewLogged?.(receipt);
          else void logDrafts([id],button).catch(host.error);
        }
        else if(button.hasAttribute('data-draft-view-entry')){
          const receipt=draftLogReceipt(host.book(),id);if(!receipt)throw Error('This logging receipt is no longer active.');
          host.viewLogged?.(receipt);
        }
        else if(button.dataset.draftMode){
          const mode=button.dataset.draftMode as DraftFood['mode'];
          if(foodById(id).mode===mode||save('Change draft mode',[[...path,'mode']],()=>{foodById(id).mode=mode;})){
            refresh();if(mode==='ingredient')element.querySelector<HTMLInputElement>(`[data-draft-card="${id}"] [data-ingredient-picker]`)?.click();
          }
        }
        else if(button.hasAttribute('data-draft-copy')){
          const food=foodById(id);
          clipboard=structuredClone({book:host.book().id,mode:food.mode,values:food.values,restaurant:food.restaurant,restaurantText:food.restaurantText,ingredient:food.ingredient,photos:food.photos});
          feedback='Draft food copied. Paste replaces another food’s fields, not its date or identity.';refresh();
        }
        else if(button.hasAttribute('data-draft-paste')){
          const copy=clipboard,book=host.book();
          if(!copy||copy.book!==book.id)throw Error('Copy a draft food from this workbook before pasting.');
          if(copy.restaurant&&!data()?.restaurants.some(restaurant=>restaurant.id===copy.restaurant))throw Error('The copied restaurant was removed. Copy this food again before pasting.');
          if(copy.ingredient&&!ingredientList(book,host.engine()).some(item=>item.table.id===copy.ingredient!.table&&item.row===copy.ingredient!.row))throw Error('The copied Ingredient was removed. Copy this food again before pasting.');
          if(copy.photos.some(id=>!data()?.photos.some(photo=>photo.id===id)))throw Error('A copied photo was removed. Copy this food again before pasting.');
          if(save('Paste draft food',[path],()=>{
            const food=foodById(id);food.mode=copy.mode;food.values={...copy.values};food.photos=[...copy.photos];food.parts=[];
            if(copy.restaurant)food.restaurant=copy.restaurant;else delete food.restaurant;
            if(copy.restaurantText)food.restaurantText=copy.restaurantText;else delete food.restaurantText;
            if(copy.ingredient)food.ingredient={...copy.ingredient};else delete food.ingredient;
            updateDraftText(food,copy.values.food??'');
          })){feedback='Draft food pasted. Its date, identity and logging destination are unchanged.';shape='';refresh();focusRowAction(id,'[data-draft-paste]');}
        }
        else if(button.hasAttribute('data-draft-split')){
          const text=foodById(id).values.food??'',lines=text.split(/\r?\n/).map((text,index)=>({text,index})).filter(line=>line.text.trim());
          if(!lines.length)throw Error('Enter a non-empty line before splitting.');
          host.dialog('Break into single item',`<p>Selected lines move into Single foods below this Multi food. Unselected lines stay here. Photos stay here unless every food line is moved; then only the first Single keeps them.</p><div><label class="inline"><input type="checkbox" data-select-all checked>Select all</label></div>${lines.map(line=>`<div><label class="inline"><input type="checkbox" data-draft-line value="${line.index}" checked><span class="capture-original">${esc(line.text)}</span></label></div>`).join('')}<div class="button-row"><button type="button" data-confirm>Turn into single item</button></div>`,dialog=>{
            const all=dialog.querySelector<HTMLInputElement>('[data-select-all]')!,choices=[...dialog.querySelectorAll<HTMLInputElement>('[data-draft-line]')],confirm=dialog.querySelector<HTMLButtonElement>('[data-confirm]')!;
            const update=()=>{const count=choices.filter(choice=>choice.checked).length;all.checked=count===choices.length;all.indeterminate=count>0&&count<choices.length;confirm.disabled=!count;};
            all.onchange=()=>{for(const choice of choices)choice.checked=all.checked;update();};
            for(const choice of choices)choice.onchange=update;
            confirm.onclick=()=>{
              try{
                let first:string|undefined;
                if(save('Break draft into single items',[['foodCapture','foods']],()=>{first=splitDraftFood(host.book(),id,text,choices.filter(choice=>choice.checked).map(choice=>Number(choice.value)))[0]?.id;})){
                  const foods=flat?draftFoods().sort((a,b)=>b.date-a.date):draftFoods().filter(food=>food.date===currentDate());
                  dialog.close();page=Math.max(0,Math.floor(foods.findIndex(food=>food.id===first)/pageSize));
                  feedback='Selected lines moved to Single foods. Remaining lines and the original Multi food are retained.';shape='';refresh();focusRowAction(first,'[data-draft-copy]');
                }
              }catch(error){host.error(error);}
            };
          });
        }
        else if(button.hasAttribute('data-draft-insert'))add(id);
        else if(button.hasAttribute('data-draft-delete')){
          host.dialog('Delete draft food?',`<p>Delete ${esc(foodById(id).values.food||'this draft food')}? Undo remains available.</p><button type="button" class="danger" data-confirm>Delete food</button>`,dialog=>{
            dialog.querySelector<HTMLButtonElement>('[data-confirm]')!.onclick=()=>{
              const foods=outstanding||flat?[...list.querySelectorAll<HTMLElement>('[data-draft-card]')].filter(card=>card.closest<HTMLDetailsElement>('details')?.open!==false).map(card=>foodById(card.dataset.draftCard!)):draftFoods().filter(food=>food.date===currentDate()),at=foods.findIndex(food=>food.id===id),next=foods[at+1]??foods[at-1];
              if(save('Delete draft food',[['foodCapture','foods']],()=>{captureData(host.book()).foods=captureData(host.book()).foods.filter(food=>food.id!==id);})){selected.delete(id);loggingErrors.delete(id);dialog.close();refresh();focusRowAction(next?.id,'[data-draft-delete]');}
            };
          });
        }else if(button.dataset.draftMove){
          const day=foodById(id).date,foods=draftFoods().filter(food=>food.date===day),at=foods.findIndex(food=>food.id===id),other=foods[at+Number(button.dataset.draftMove)];
          if(other&&save('Move draft food',[['foodCapture','foods']],()=>{const all=captureData(host.book()).foods,a=all.findIndex(food=>food.id===id),b=all.findIndex(food=>food.id===other.id);[all[a],all[b]]=[all[b],all[a]];})){
            const ordered=flat?draftFoods().sort((a,b)=>b.date-a.date):draftFoods().filter(food=>food.date===day);
            page=Math.floor(ordered.findIndex(food=>food.id===id)/pageSize);refresh();focusRowAction(id,`[data-draft-move="${button.dataset.draftMove}"]`);
          }
        }
      }
    }catch(error){host.error(error);}
  },{signal:controller.signal});
  element.addEventListener('keydown',event=>{
    if(event.isComposing)return;
    if(event.target instanceof HTMLInputElement&&event.key==='Enter'){event.preventDefault();event.target.blur();}
    if(event.target instanceof HTMLButtonElement&&event.target.dataset.draftMode&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();const controls=[...event.target.parentElement!.querySelectorAll<HTMLButtonElement>('[data-draft-mode]')],at=controls.indexOf(event.target),next=event.key==='Home'?0:event.key==='End'?controls.length-1:(at+(event.key==='ArrowRight'?1:-1)+controls.length)%controls.length;
      const id=event.target.closest<HTMLElement>('[data-draft-card]')!.dataset.draftCard!;controls[next].click();if(controls[next].dataset.draftMode!=='ingredient')element.querySelector<HTMLButtonElement>(`[data-draft-card="${id}"] [aria-selected=true]`)?.focus({preventScroll:true});
    }
  },{signal:controller.signal});
  function refreshSnapshot(){if(host.snapshot)snapshotControls(element,'.capture-day-bar button:not([data-draft-outstanding]),[data-draft-page]');}
  refresh();return{element,refresh,incomingEditor,dispose:()=>{disposed=true;cancelAnimationFrame(frame);closeDate?.();filterPicker.close();closePopups();for(const panel of photoPanels)panel.dispose();controller.abort();}};
}
