import './meal-log.css';
import {createPanelContainer,createPanelPosition,panelHeaderHtml,panelBodyHtml,panelFooterHtml} from './panel-ui';
import {dropdownArrowHtml} from './dropdown-ui';
import {navigationIcon,toolbarIcon} from './icons';
import {foodActionButtons} from './food-actions';
import {horizontalPanelNavigation} from './navigation-ui';
import {renderPanelDateControl} from './panel-date-ui';
import {mealFields,type MealField,type MealLogTextField} from './meal-log';
import {rawValue} from './meal-fields';
import {mountNutritionDisplay,nutritionFieldText} from './display-values';
import {mountFieldKeyboards,touchNavigationButtonsHtml,virtualKeyboard} from './touch-keyboard';
import type {RestaurantField} from './restaurant-ui';
import type {mountIngredientPicker} from './ingredient-picker-ui';
import {TextEditGroups,type TextEditState} from './text-edit-groups';
import {restoreTextSelection,trackTextInput,type TextInputChange} from './text-input-history';
import {snapshotControls,guardSnapshotEvents} from './snapshot-controls';

export interface MealLogView{
  header:string;date:string;dateValue?:number;totals:string;undo:boolean;redo:boolean;busy:boolean;
  weight:{value:string;numeric:boolean;calculated:boolean};
  exercise?:{value:string;calculated:boolean};
  fields:Partial<Record<MealField,{name:string;numeric:boolean}>>;
  rowCount?:number;page?:number;
  rows:{id:string;values:Partial<Record<MealField,string>>;calculated:MealField[];manual:boolean;  meal?:string;
  ingredient?:string;needsNutrition:boolean;totals:string;day?:string;date?:string;dateValue?:number}[];
}
export type MealLogInputField=MealLogTextField;
export interface MealLogTextChange extends TextInputChange {input:HTMLInputElement|HTMLTextAreaElement}
export type MealLogTab='formal'|'draft'|'ingredients'|'table'|'nutrition'|'gallery';
export interface FoodPanel{element:HTMLElement;refresh:()=>void;dispose:()=>void;prepareToLeave?:()=>boolean;last?:()=>void;commit?:()=>boolean;incomingEditor?:(input:HTMLElement,preserve?:boolean)=>((publish?:boolean)=>void)|undefined}
export interface MealLogHost{
  snapshot?:true;
  view:()=>MealLogView;close:()=>void;today:()=>void;day:(direction:-1|1)=>void;
  pendingView?:(retainedRow?:string,page?:number,pageSize?:number)=>MealLogView;
  read?:(row:string,field:Exclude<MealField,'raw'>,day:string)=>string;
  activateTab:(tab:MealLogTab,requestedWorkflow?:'builder')=>boolean;tabChanged:()=>void;
  date:(button:HTMLButtonElement)=>void;write:(row:string,field:MealLogInputField,value:string,change?:MealLogTextChange)=>boolean;
  continueTextEdit?:(input:HTMLInputElement|HTMLTextAreaElement,row:string,field:MealLogInputField)=>boolean;
  prepareTextEdit?:()=>boolean;
  leaveBlocked?:(message:string)=>void;
  restoreTextTarget?:(day:string,row:string,field:Exclude<MealLogInputField,'raw'>)=>void;
  textEditCompleted?:()=>void;
  select:(row:string,field:MealLogInputField)=>void;dropdown:(row:string,field:MealField,anchor:HTMLElement)=>void;
  add:(after?:string)=>void;move:(row:string,direction:-1|1)=>void;remove:(row:string,day?:string)=>void;
  copy:(row:string)=>void;paste:(row:string)=>void;canPaste:()=>boolean;
  dialog:(title:string,html:string,mount:(dialog:HTMLDialogElement)=>void)=>HTMLDialogElement;
  ingredient:(row:string)=>void;history:(action:'undo'|'redo')=>void;error:(error:unknown)=>void;
  restaurant?:(row:string,element:HTMLElement)=>RestaurantField;restaurants?:()=>void;
  nutritionReview?:{count:()=>number;open:()=>void};
  revealIngredientSelection?:(tab:'ingredients'|'table')=>boolean|undefined;
  draft?:FoodPanel;ingredients?:FoodPanel&{navigate?:(direction:-1|1)=>void;picker?:(trigger:HTMLButtonElement)=>ReturnType<typeof mountIngredientPicker>};nutrition?:FoodPanel;gallery?:FoodPanel;
  table?:FoodPanel&{navigate:(direction:-1|1)=>void;picker?:(trigger:HTMLButtonElement)=>ReturnType<typeof mountIngredientPicker>;last:()=>void;commit:()=>boolean;rememberScroll:()=>void;restoreScroll:()=>void;restoreFocus:()=>void};
}
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const captions:Record<MealField,string>={food:'Food',calories:'Calories',protein:'Protein (g)',fat:'Fat (g)',carbs:'Carbs (g)',sugar:'Sugar (g)',sodium:'Sodium (mg)',weight:'Grams',amount:'Amount',unit:'Unit',notes:'Notes',raw:'Raw'};
const icon=(label:string,svg:string,disabled=false,attributes='')=>`<button type="button" class="icon-button" aria-label="${label}" title="${label}" ${disabled?'disabled data-log-boundary':''} ${attributes}>${svg}</button>`;
export function mealLogNotesHtml(field:string,open=false,attributes=''):string{
  return`<details class="meal-log-notes" ${attributes} ${open?'open':''}><summary><span class="meal-log-macro-label"><span class="format-caret">${dropdownArrowHtml}</span>Notes</span></summary>${field}</details>`;
}
export function mealLogFoodCardHtml(fields:MealLogView['fields'],row:MealLogView['rows'][number],index:number,options:{expanded?:boolean;notes?:boolean;quantities?:boolean;checked?:boolean}={}):string{
  const field=(name:MealField)=>{
    const info=fields[name];if(!info)return'';
    const include=name==='food'&&options.checked!==undefined,id=include?`new-day-food-${row.id}`:undefined;
    const attributes=`data-log-row="${row.id}" data-log-field="${name}" ${row.day?`data-log-day="${esc(row.day)}"`:''} aria-label="${captions[name]}" autocomplete="off" enterkeyhint="next" ${name==='unit'?'autocapitalize="off"':''} ${id?`id="${id}"`:''}`;
    const input=name==='notes'?`<textarea ${attributes} rows="3">${esc(row.values[name])}</textarea>`:`<input ${attributes} inputmode="${name!=='amount'&&name!=='unit'&&(info.numeric||mealFields.slice(1,7).includes(name))?'decimal':'text'}" value="${esc(row.values[name])}" ${name==='food'?`data-log-manual="${row.manual}" ${row.manual?'placeholder="Manual input"':'readonly'}`:''}>`;
    return`<label class="meal-log-field" title="${esc(info.name)}" ${id?`for="${id}"`:''}>${name==='notes'?'':`<span>${captions[name]}${name==='food'?' <span class="count" data-log-needs-nutrition hidden>Needs nutrition</span>':''}</span>`}<span class="meal-log-input">${include?`<span class="inline"><input type="checkbox" data-new-day-checked="${row.id}" aria-label="Include food ${index+1}" ${options.checked?'checked':''}></span>`:''}${input}${name==='food'?`<button type="button" class="icon-button" data-log-dropdown="food" aria-label="Choose Food" title="Choose Food"><span class="format-caret">${dropdownArrowHtml}</span></button>`:''}</span></label>`;
  };
  const quantities=`<div class="meal-log-fields">${(['weight','amount','unit'] as const).map(field).join('')}</div>`,quantityKey=row.id+':'+row.meal;
  return`<section class="meal-log-card" data-log-card="${row.id}" aria-label="Food ${index+1}">${field('food')}<details class="meal-log-macros" ${options.expanded?'open':''}><summary><span class="meal-log-macro-label"><span class="format-caret">${dropdownArrowHtml}</span>Macros</span><span data-log-totals></span></summary><div class="meal-log-fields">${mealFields.slice(1,7).map(field).join('')}</div></details>${row.meal?`<details class="meal-log-quantities" data-quantity-key="${quantityKey}" ${options.quantities?'open':''}><summary><span class="meal-log-macro-label"><span class="format-caret">${dropdownArrowHtml}</span>Amount</span></summary>${quantities}</details>`:quantities}<label class="inline"><input type="checkbox" data-log-raw aria-label="Raw">Raw</label>${fields.notes?mealLogNotesHtml(field('notes'),options.notes,'data-log-notes'):''}<div class="meal-log-row-actions">${foodActionButtons('log')}</div></section>`;
}
export function mountMealLog(host:MealLogHost,initialTab:MealLogTab='formal',initialNutritionOrigin?:MealLogTab){
  const element=createPanelContainer('Meal log','panel'),controller=new AbortController(),expanded=new Set<string>(),notesExpanded=new Set<string>(),quantitiesExpanded=new Set<string>(),dirty=new WeakSet<HTMLInputElement|HTMLTextAreaElement>();
  if(host.snapshot)guardSnapshotEvents(element,controller.signal);
  element.innerHTML=`${panelHeaderHtml(`<nav class="panel-tabs" role="tablist" aria-label="Meal logging mode"><button type="button" role="tab" id="meal-log-formal-tab" data-log-tab="formal" aria-controls="meal-log-formal">Logged</button><button type="button" role="tab" id="meal-log-draft-tab" data-log-tab="draft" aria-controls="meal-log-draft">Draft</button>${host.ingredients?'<button type="button" role="tab" id="meal-log-ingredients-tab" data-log-tab="ingredients" aria-controls="meal-log-ingredients">Ingredients</button>':''}</nav><button type="button" class="icon-button" data-log-unavailable disabled aria-label="Get nutrition" title="Get nutrition is not available yet">${toolbarIcon('get-nutrition')}</button>`,{close:{label:'Close Meal log'}})}<div class="meal-log-day-bar">${icon('Today',toolbarIcon('today'),false,'data-log-today')}${icon('Previous day',toolbarIcon('previous'))}${icon('Next day',toolbarIcon('next'))}<button type="button" data-log-date aria-label="Choose log date"></button><span class="meal-log-day-totals"></span></div>${panelBodyHtml('',{logged:true,attributes:'id="meal-log-formal" role="tabpanel" aria-labelledby="meal-log-formal-tab"'})}<section class="meal-log-draft" id="meal-log-draft" role="tabpanel" aria-labelledby="meal-log-draft-tab" tabindex="0"><p class="muted">Draft capture is not available yet.</p></section>${panelFooterHtml(`${icon('+ Food',toolbarIcon('add-food'),false,'data-log-add')}<span class="panel-footer-controls">${icon('Undo',toolbarIcon('undo'))}${icon('Redo',toolbarIcon('redo'))}${icon('Next field',toolbarIcon('next-field'))}</span>`,{kind:'logged'})}`;
  const scroll=element.querySelector<HTMLElement>('.meal-log-scroll')!,footer=element.querySelector<HTMLElement>('.meal-log-footer')!;
  footer.querySelector('.panel-footer-controls')!.insertAdjacentHTML('beforeend',touchNavigationButtonsHtml());
  let flat=false,page=0;
  const pageSize=30,groups=new Map<string,HTMLDetailsElement>(),collapsedDates=new Set<string>();
  const flatButton=document.createElement('button');
  flatButton.type='button';flatButton.className='icon-button';flatButton.dataset.logFlat='';
  flatButton.title='Flat view';flatButton.setAttribute('aria-label','Flat view');flatButton.setAttribute('aria-pressed','false');
  flatButton.innerHTML=toolbarIcon('flat-list');flatButton.hidden=!host.pendingView;
  element.querySelector('[data-log-date]')!.after(flatButton);
  const currentView=()=>{
    const input=active&&fieldInput(active.row,active.field);
    return flat&&host.pendingView?host.pendingView(input&&(input===document.activeElement||dirty.has(input))?active?.row:undefined,page,pageSize):host.view();
  };
  const pagination=document.createElement('div');pagination.className='button-row';
  pagination.innerHTML='<button type="button" data-log-page="-1">Previous foods</button><span></span><button type="button" data-log-page="1">Next foods</button>';
  const previousPage=pagination.querySelector<HTMLButtonElement>('[data-log-page="-1"]')!;
  const nextPage=pagination.querySelector<HTMLButtonElement>('[data-log-page="1"]')!;
  const pageCount=pagination.querySelector('span')!;
  const keyboards=mountFieldKeyboards(scroll,host.error,controller.signal);
  mountNutritionDisplay(scroll,'[data-log-row][data-log-field]','logField',(input,field)=>{
    if(flat&&host.read){
      const name=mealFields.find(name=>name===field),day=input.dataset.logDay;
      if(!name||name==='raw'||!day)throw Error('The Meal log field lost its original day. Reopen the field before editing.');
      return host.read(input.dataset.logRow!,name,day);
    }
    const view=flat&&host.pendingView?host.pendingView(input.dataset.logRow,0,pageSize):host.view();if(field==='dayWeight')return view.weight.value;if(field==='dayExercise')return view.exercise?.value??'';
    const row=view.rows.find(row=>row.id===input.dataset.logRow);if(!row||row.day&&row.day!==input.dataset.logDay)throw Error('The Meal log row changed. Reopen the day before editing.');
    return row.values[field as MealField]??'';
  },host.error,controller.signal);
  if(host.draft)element.querySelector('.meal-log-draft')!.replaceChildren(host.draft.element);
  const panels={draft:host.draft,ingredients:host.ingredients,table:host.table,nutrition:host.nutrition,gallery:host.gallery};
  const labels={ingredients:'Ingredients',table:'Ingredients TABLE',nutrition:'Get nutrition',gallery:'Photos'};
  const more=document.createElement('button');more.type='button';more.className='icon-button';more.setAttribute('aria-label','Photos');more.title='Photos';more.innerHTML=toolbarIcon('photos');
  const nutrition=element.querySelector<HTMLButtonElement>('[data-log-unavailable]')!;
  nutrition.before(more);more.hidden=!host.gallery;
  const review=document.createElement('button');review.type='button';review.className='icon-button';review.setAttribute('aria-label','Review nutrition changes');review.innerHTML=toolbarIcon('find');review.hidden=!host.nutritionReview?.count();
  nutrition.before(review);review.onclick=()=>host.nutritionReview?.open();
  for(const name of ['ingredients','table','nutrition','gallery'] as const)if(panels[name]){
    const section=document.createElement('section');section.className='capture-wrapper';section.dataset.captureView=name;section.setAttribute('aria-label',labels[name]);section.hidden=true;section.append(panels[name]!.element);footer.before(section);
    if(name==='ingredients'){section.id='meal-log-ingredients';section.setAttribute('role','tabpanel');section.setAttribute('aria-labelledby','meal-log-ingredients-tab');}
  }
  if(host.nutrition){nutrition.removeAttribute('data-log-unavailable');nutrition.title='Get nutrition';nutrition.disabled=false;nutrition.dataset.logOpen='nutrition';}
  more.onclick=()=>{
    const gallery=host.gallery;if(!gallery)return;
    const parent=gallery.element.parentElement!,next=gallery.element.nextSibling;
    host.dialog('Photos','<div data-food-gallery></div>',dialog=>{
      dialog.querySelector('[data-food-gallery]')!.append(gallery.element);gallery.refresh();
      dialog.addEventListener('close',()=>{if(parent.isConnected)parent.insertBefore(gallery.element,next);if(more.isConnected)more.focus({preventScroll:true});},{once:true});
    });
  };
  const button=(label:string)=>(footer.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)??element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`))!;
  const tableMode=initialTab==='table',tableNav=document.createElement('nav');
  tableNav.className=tableMode?'panel-navigation navigation-strip':'meal-log-day-bar';tableNav.setAttribute('aria-label','Ingredient navigation');
  tableNav.innerHTML=icon('Previous Ingredient',toolbarIcon('chevron-up'))+icon('Next Ingredient',toolbarIcon('chevron-down'))+icon('Jump to bottom',toolbarIcon('double-chevron-down'))+icon('Jump to Ingredient',toolbarIcon('find'));
  const pickerButton=tableNav.querySelector<HTMLButtonElement>('[aria-label="Jump to Ingredient"]')!;
  let pickerOwner:typeof host.ingredients,ingredientPicker:ReturnType<typeof mountIngredientPicker>|undefined;
  if(tableMode)element.querySelector('.meal-log-header')!.prepend(tableNav);
  else if(host.ingredients)element.querySelector('.meal-log-day-bar')!.after(tableNav);
  if(tableMode){
    element.setAttribute('aria-label','Ingredients TABLE');
    element.querySelector<HTMLElement>('[aria-label="Meal logging mode"]')!.hidden=true;
    more.hidden=true;
    button('Close Meal log').setAttribute('aria-label','Close Ingredients TABLE');
  }
  horizontalPanelNavigation(element);
  const ingredientFilters=[host.ingredients,host.table].flatMap(owner=>{
    const filter=owner?.element.querySelector<HTMLElement>('[aria-label="Ingredient filter"]');
    if(!owner||!filter)return[];
    const hidden=filter.hidden;
    filter.classList.add('panel-footer-controls');tableNav.append(filter);
    return[{owner,filter,hidden}];
  });
  for(const control of element.querySelectorAll('button:not([role="tab"]):not(.icon-button):not(.navigation-choice):not(.panel-date-control):not([data-log-date])'))if(!control.closest('.photo-strip')&&!control.hasAttribute('data-draft-photo'))control.classList.add('group-control','summary-chevron');
  let shape='',active:{row:string;field:MealLogInputField}|undefined,lastHeader='',focusMode=false,writing=false,restoringText=false,savedScroll=0,pendingBottom=true,atBottom=true,scrollFrame=0;
  let tab=initialTab,nutritionOrigin:MealLogTab=initialNutritionOrigin??(initialTab==='nutrition'?'draft':initialTab);
  const ingredientPanel=()=>tab==='table'?host.table:tab==='ingredients'?host.ingredients:undefined;
  const drawTab=()=>{
    element.querySelector<HTMLElement>('.meal-log-header')!.hidden=tab==='nutrition';
    for(const button of element.querySelectorAll<HTMLButtonElement>('[data-log-tab]')){
      const selected=button.dataset.logTab===tab;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;
    }
    for(const section of [scroll,footer,element.querySelector<HTMLElement>('.meal-log-day-bar')!])section.hidden=tab!=='formal';
    element.querySelector<HTMLElement>('.meal-log-draft')!.hidden=tab!=='draft';
    for(const section of element.querySelectorAll<HTMLElement>('[data-capture-view]'))section.hidden=section.dataset.captureView!==tab;
    more.hidden=!host.gallery||tableMode||tab==='formal';
    more.setAttribute('aria-pressed',String(tab==='gallery'));
    nutrition.setAttribute('aria-pressed',String(tab==='nutrition'));
    const panel=ingredientPanel();
    for(const entry of ingredientFilters)entry.filter.hidden=entry.hidden||entry.owner!==panel;
    tableNav.hidden=!panel?.navigate;
    pickerButton.hidden=!panel?.picker;
    if(panel!==pickerOwner){
      ingredientPicker?.dispose();ingredientPicker=undefined;pickerOwner=panel;
      if(panel?.picker)ingredientPicker=panel.picker(pickerButton);
    }
  };
  drawTab();
  let weightEdit:{row:string;value:string}|undefined;
  const touch=()=>document.body.classList.contains('touch-input-device');
  const cards=new Map<string,HTMLElement>(),inputs=new Map<string,HTMLInputElement|HTMLTextAreaElement>(),cardShapes=new Map<string,string>();
  const cardControls=new Map<string,{
    up:HTMLButtonElement;down:HTMLButtonElement;totals:HTMLElement;needs:HTMLElement;actions:HTMLElement;buttons:HTMLButtonElement[];
    ingredient?:{element:HTMLLabelElement;checkbox:HTMLInputElement};
  }>();
  const empty=document.createElement('p');empty.className='muted';empty.textContent='No foods in this day. Use + Food to start logging.';
  const fieldInput=(row:string,field:MealLogInputField)=>inputs.get(row+':'+field);
  interface TextBinding{
    groups:TextEditGroups;change?:MealLogTextChange;failure?:{error:unknown};
    dispose:()=>void;flush:()=>void;reset:()=>void;
  }
  const textBindings=new Map<HTMLInputElement|HTMLTextAreaElement,TextBinding>();
  const syncTextBindings=()=>{
    const canContinue=host.continueTextEdit;if(!canContinue)return;
    for(const [input,binding]of textBindings)if(!element.contains(input)){binding.dispose();textBindings.delete(input);}
    for(const input of inputs.values()){
      if(textBindings.has(input))continue;
      const row=input.dataset.logRow!,field=input.dataset.logField as MealLogInputField;
      const binding:TextBinding={groups:new TextEditGroups(),dispose:()=>observer.dispose(),flush:()=>observer.flush(),reset:()=>observer.reset()};
      const observer=trackTextInput(input,{
        groups:()=>{delete binding.change;if(!canContinue(input,row,field))binding.groups.boundary();return binding.groups;},
        capture:()=>{
          const refresh=()=>{
            const view=host.view();button('Undo').disabled=view.busy||!view.undo;button('Redo').disabled=view.busy||!view.redo;
            host.textEditCompleted?.();
          };
          if(binding.groups.composing)refresh();
          return change=>{if(change.inputType==='insertFromComposition')refresh();};
        },
        prepare:change=>{binding.change={...change,input};delete binding.failure;},
        error:error=>{binding.failure={error};host.error(error);}
      },controller.signal);
      textBindings.set(input,binding);
    }
  };
  const prepareToLeave=()=>{
    if(tab==='formal'&&[...textBindings.values()].some(binding=>binding.groups.composing)){(host.leaveBlocked??host.error)('Finish the active text composition before leaving this field.');return false;}
    return tab==='formal'?true:panels[tab]?.prepareToLeave?.()??true;
  };
  const prepareHistory=()=>{
    if(!prepareToLeave())return false;
    for(const binding of textBindings.values())binding.flush();
    if([...textBindings.values()].some(binding=>binding.groups.composing)){host.error('Finish the active text composition before using Undo or Redo.');return false;}
    for(const binding of textBindings.values())if(binding.failure){host.error(binding.failure.error);return false;}
    return true;
  };
  const history=(action:'undo'|'redo')=>{
    if(!prepareHistory())return;
    for(const binding of textBindings.values()){binding.groups.boundary();delete binding.change;}
    host.history(action);
  };
  controller.signal.addEventListener('abort',()=>{for(const binding of textBindings.values())binding.dispose();textBindings.clear();},{once:true});
  const exerciseSizes=new WeakMap<HTMLTextAreaElement,{value:string;width:number;maximum:number}>();
  let exerciseResizeFrame=0,pendingExerciseResize:HTMLTextAreaElement|undefined;
  const resizeExercise=(input:HTMLInputElement|HTMLTextAreaElement,force=false)=>{
    if(!(input instanceof HTMLTextAreaElement)||input.dataset.logField!=='dayExercise'||!input.isConnected)return;
    const previous=exerciseSizes.get(input);
    if(!force&&previous?.value===input.value)return;
    const viewport=window.visualViewport,top=Math.max(viewport?.offsetTop??0,element.getBoundingClientRect().top);
    const viewportBottom=(viewport?.offsetTop??0)+(viewport?.height??innerHeight),bounds=virtualKeyboard?.boundingRect;
    const bottom=bounds&&bounds.height>0&&bounds.top<viewportBottom&&bounds.bottom>top?Math.max(top,bounds.top):viewportBottom;
    const width=input.clientWidth,maximum=Math.max(80,(bottom-top)/2);
    if(!width||previous?.value===input.value&&previous.width===width&&previous.maximum===maximum)return;
    input.enterKeyHint='enter';input.style.height='auto';
    input.style.height=Math.min(input.scrollHeight+input.offsetHeight-input.clientHeight,maximum)+'px';
    exerciseSizes.set(input,{value:input.value,width,maximum});
  };
  const queueExerciseResize=(input:HTMLInputElement|HTMLTextAreaElement)=>{
    if(!(input instanceof HTMLTextAreaElement)||input.dataset.logField!=='dayExercise'||!input.isConnected)return;
    pendingExerciseResize=input;
    if(exerciseResizeFrame)return;
    exerciseResizeFrame=requestAnimationFrame(()=>{
      exerciseResizeFrame=0;
      const target=pendingExerciseResize;pendingExerciseResize=undefined;
      if(target)resizeExercise(target);
    });
  };
  controller.signal.addEventListener('abort',()=>{
    cancelAnimationFrame(exerciseResizeFrame);exerciseResizeFrame=0;pendingExerciseResize=undefined;
  },{once:true});
  scroll.addEventListener('scroll',()=>{savedScroll=scroll.scrollTop;atBottom=scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop<1;},{signal:controller.signal});
  const restoreScroll=()=>{
    cancelAnimationFrame(scrollFrame);
    scrollFrame=requestAnimationFrame(()=>{if(!element.isConnected||tab!=='formal')return;position();scroll.scrollTop=pendingBottom?scroll.scrollHeight:savedScroll;pendingBottom=false;});
  };
  const position=createPanelPosition(element,()=>focusMode,()=>resize);
  const resize=new ResizeObserver(()=>{
    if(!element.isConnected)return;
    if(tab!=='formal'){position();return;}
    if(atBottom){pendingBottom=true;restoreScroll();}else position();
    const exercise=element.querySelector<HTMLTextAreaElement>('[data-log-field="dayExercise"]');if(exercise)resizeExercise(exercise,true);
  });
  resize.observe(scroll);
  const appFrame=document.querySelector('#app');if(appFrame)resize.observe(appFrame);
  const reveal=(row:string,field?:MealLogInputField,focus=false)=>{
    if(tab!=='formal')return;
    const card=field==='dayWeight'?element.querySelector<HTMLElement>('.meal-log-day-weight'):field==='dayExercise'?element.querySelector<HTMLElement>('.meal-log-day-exercise'):element.querySelector<HTMLElement>(`[data-log-card="${row}"]`);
    if(!card)return;
    if(field&&field!=='dayWeight'&&field!=='dayExercise'&&mealFields.slice(1,7).includes(field))expanded.add(row);
    const details=card.querySelector<HTMLDetailsElement>('.meal-log-macros');
    if(details&&expanded.has(row))details.open=true;
    if(field==='notes'){notesExpanded.add(row);card.querySelector<HTMLDetailsElement>('.meal-log-notes')!.open=true;}
    const quantities=card.querySelector<HTMLDetailsElement>('.meal-log-quantities');
    if(quantities&&field&&['weight','amount','unit'].includes(field)){quantitiesExpanded.add(quantities.dataset.quantityKey!);quantities.open=true;}
    cancelAnimationFrame(scrollFrame);pendingBottom=false;atBottom=false;
    card.scrollIntoView({block:'nearest'});
    if(field){
      const input=fieldInput(row,field);
      input?.scrollIntoView({block:'nearest'});
      if(focus)input?.focus({preventScroll:true});
    }
    savedScroll=scroll.scrollTop;
    scrollFrame=requestAnimationFrame(()=>{
      if(!card.isConnected||tab!=='formal')return;
      (field?fieldInput(row,field)??card:card).scrollIntoView({block:'nearest'});
      savedScroll=scroll.scrollTop;
    });
  };
  const openPicker=(row:string,field:MealField,anchor:HTMLElement)=>{
    if(host.prepareTextEdit?.()===false)return;
    active={row,field};host.dropdown(row,field,anchor);
  };
  const startFood=(row:string)=>{
    reveal(row,'food',true);
    const input=fieldInput(row,'food');
    if(input&&!input.disabled&&input.dataset.logManual!=='true')openPicker(row,'food',input.closest<HTMLElement>('.meal-log-input')!);
  };
  const update=()=>{
    review.hidden=!host.nutritionReview?.count();
    if(tab!=='formal'){
      panels[tab]?.refresh();position();
      if(host.snapshot)snapshotControls(element,'.capture-day-bar button:not([data-draft-outstanding]),[data-draft-page],[data-workflow],[data-page],[data-filter],[data-previous],[data-next],[data-convert="previous"],[data-convert="next"],[data-convert="expand-review"],[data-convert-dialog-close]');
      return;
    }
    const all=currentView();
    const total=all.rowCount??all.rows.length;
    page=all.page??Math.min(page,Math.max(0,Math.ceil(total/pageSize)-1));
    const view=flat&&all.rowCount===undefined?{...all,rows:all.rows.slice(page*pageSize,(page+1)*pageSize)}:all;
    const before=active&&fieldInput(active.row,active.field),focused=before===document.activeElement,caret=before?[before.selectionStart,before.selectionEnd]:undefined;
    if(writing&&focused&&active?.field==='dayWeight')weightEdit={row:view.header,value:view.weight.value};
    const keepWeight=focused&&active?.field==='dayWeight'&&weightEdit?.row===view.header&&weightEdit.value===view.weight.value;
    if(!keepWeight)weightEdit=undefined;
    const currentShape=JSON.stringify([flat,flat?undefined:view.header,view.fields,!!view.exercise]);
    if(currentShape!==shape){
      shape=currentShape;
      cards.clear();inputs.clear();cardShapes.clear();cardControls.clear();groups.clear();
      scroll.innerHTML=flat?'':`<label class="meal-log-field meal-log-day-weight"><span>Weight</span><span class="meal-log-input"><input data-log-row="${view.header}" data-log-field="dayWeight" aria-label="Weight" autocomplete="off" enterkeyhint="next" inputmode="${view.weight.numeric?'decimal':'text'}" value="${esc(view.weight.value)}"></span></label>${view.exercise?`<label class="meal-log-field meal-log-day-exercise"><span>Exercise</span><textarea data-log-row="${view.header}" data-log-field="dayExercise" aria-label="Exercise" rows="3">${esc(view.exercise.value)}</textarea></label>`:''}`;
      const weight=scroll.querySelector<HTMLInputElement>('[data-log-field="dayWeight"]');
      if(weight)inputs.set(view.header+':dayWeight',weight);
      const exercise=scroll.querySelector<HTMLTextAreaElement>('[data-log-field="dayExercise"]');
      if(exercise)inputs.set(view.header+':dayExercise',exercise);
    }
    const rows=new Set(view.rows.map(row=>row.id));
    const removeCard=(row:string)=>{
      cards.get(row)?.remove();cards.delete(row);cardShapes.delete(row);cardControls.delete(row);
      for(const field of mealFields)inputs.delete(row+':'+field);
    };
    for(const row of cards.keys())if(!rows.has(row))removeCard(row);
    for(const [i,row] of view.rows.entries()){
      const cardShape=JSON.stringify([row.meal,row.day]);
      if(cards.has(row.id)&&cardShapes.get(row.id)!==cardShape)removeCard(row.id);
      if(!cards.has(row.id)){
        const template=document.createElement('template');
        template.innerHTML=mealLogFoodCardHtml(view.fields,row,i,{expanded:expanded.has(row.id),notes:notesExpanded.has(row.id),quantities:quantitiesExpanded.has(row.id+':'+row.meal)});
        const card=template.content.querySelector<HTMLElement>('[data-log-card]')!;
        cards.set(row.id,card);cardShapes.set(row.id,cardShape);
        for(const input of card.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('[data-log-row][data-log-field]'))inputs.set(row.id+':'+input.dataset.logField,input);
        cardControls.set(row.id,{
          up:card.querySelector<HTMLButtonElement>('[aria-label="Move food up"]')!,
          down:card.querySelector<HTMLButtonElement>('[aria-label="Move food down"]')!,
          totals:card.querySelector<HTMLElement>('[data-log-totals]')!,
          needs:card.querySelector<HTMLElement>('[data-log-needs-nutrition]')!,
          actions:card.querySelector<HTMLElement>('.meal-log-row-actions')!,
          buttons:[...card.querySelectorAll<HTMLButtonElement>('button')]
        });
        for(const details of card.querySelectorAll<HTMLDetailsElement>('details'))details.ontoggle=()=>{const state=details.classList.contains('meal-log-notes')?notesExpanded:details.classList.contains('meal-log-quantities')?quantitiesExpanded:expanded,id=details.dataset.quantityKey??row.id;if(details.open)state.add(id);else state.delete(id);};
      }
      const card=cards.get(row.id)!,controls=cardControls.get(row.id)!,label=`Food ${i+1}`;
      const raw=card.querySelector<HTMLInputElement>('[data-log-raw]')!;
      raw.checked=rawValue(row.values.raw);raw.disabled=view.busy;
      raw.closest<HTMLElement>('label')!.hidden=!!row.meal||!!row.ingredient;
      const quantities=card.querySelector<HTMLElement>('.meal-log-quantities');if(quantities)quantities.hidden=!!row.meal;
      if(card.getAttribute('aria-label')!==label)card.setAttribute('aria-label',label);
      controls.up.toggleAttribute('data-log-boundary',flat||i===0);
      controls.down.toggleAttribute('data-log-boundary',flat||i===view.rows.length-1);
      card.querySelector<HTMLButtonElement>('[data-log-insert]')!.hidden=flat;
      card.querySelector<HTMLButtonElement>('[data-log-paste]')!.toggleAttribute('data-log-unavailable',!host.canPaste());
    }
    empty.textContent=flat?'No logged foods need nutrition.':'No foods in this day. Use + Food to start logging.';
    if(view.rows.length)empty.remove();else scroll.append(empty);
    if(flat){
      const used=new Set<string>();
      for(const row of view.rows){
        const key=String(row.dateValue??'undated');used.add(key);
        let group=groups.get(key);
        if(!group){
          group=document.createElement('details');group.className='outstanding-date-group bulk-disclosure';group.open=!collapsedDates.has(key);
          group.innerHTML=`<summary>${navigationIcon('next')}<span class="bulk-summary-title">${esc(row.date??'Undated')}</span></summary>`;
          group.ontoggle=()=>{if(!group?.isConnected)return;if(group.open)collapsedDates.delete(key);else collapsedDates.add(key);};
          groups.set(key,group);
        }
      }
      for(const[key,group]of groups)if(!used.has(key)){group.remove();groups.delete(key);}
      for(const key of used){
        const group=groups.get(key)!;
        let following:HTMLElement|null=null;
        for(const row of view.rows.filter(row=>String(row.dateValue??'undated')===key).reverse()){
          const card=cards.get(row.id)!;
          if(card.parentElement!==group||card.nextSibling!==following)group.insertBefore(card,following);
          following=card;
        }
      }
      let following:HTMLElement|null=pagination.parentElement===scroll?pagination:null;
      for(const key of [...used].reverse()){
        const group=groups.get(key)!;
        if(group.parentElement!==scroll||group.nextSibling!==following)scroll.insertBefore(group,following);
        following=group;
      }
      if(total>pageSize){
        previousPage.disabled=view.busy||page===0;
        nextPage.disabled=view.busy||(page+1)*pageSize>=total;
        pageCount.textContent=`${page*pageSize+1}–${Math.min(total,(page+1)*pageSize)} of ${total}`;
        scroll.append(pagination);
      }else pagination.remove();
    }else{
      pagination.remove();
      let following:HTMLElement|null=null;
      for(let i=view.rows.length-1;i>=0;i--){const card=cards.get(view.rows[i].id)!;if(card.parentElement!==scroll||card.nextSibling!==following)scroll.insertBefore(card,following);following=card;}
    }
    if(focused&&active&&document.activeElement!==fieldInput(active.row,active.field)){const input=fieldInput(active.row,active.field);if(input&&keepWeight&&before)input.value=before.value;input?.focus({preventScroll:true});if(input&&caret?.[0]!=null&&caret[1]!=null)input.setSelectionRange(caret[0],caret[1]);}
    const weight=fieldInput(view.header,'dayWeight');
    if(weight){
      if(!keepWeight&&weight.value!==view.weight.value)weight.value=view.weight.value;
      if(weight.disabled!==view.busy)weight.disabled=view.busy;
      weight.classList.toggle('calculated',view.weight.calculated);
    }
    const exercise=fieldInput(view.header,'dayExercise');
    if(exercise&&view.exercise){
      if((!writing||exercise!==document.activeElement)&&exercise.value!==view.exercise.value)exercise.value=view.exercise.value;
      if(exercise.disabled!==view.busy)exercise.disabled=view.busy;
      exercise.classList.toggle('calculated',view.exercise.calculated);
      if(writing)queueExerciseResize(exercise);else resizeExercise(exercise);
    }
    for(const row of view.rows){
      const controls=cardControls.get(row.id)!,{totals,needs}=controls;
      if(totals.textContent!==row.totals)totals.textContent=row.totals;
      if(needs.hidden!==!row.needsNutrition)needs.hidden=!row.needsNutrition;
      const food=fieldInput(row.id,'food')!;
      if(food.dataset.logManual!==String(row.manual))food.dataset.logManual=String(row.manual);
      if(food.readOnly!==!row.manual)food.readOnly=!row.manual;
      const placeholder=row.manual?'Manual input':'';if(food.placeholder!==placeholder)food.placeholder=placeholder;
      if(row.manual&&!controls.ingredient){
        const element=document.createElement('label');element.className='inline meal-log-ingredient';
        element.innerHTML='<input type="checkbox" data-log-ingredient>Add to Ingredients';
        controls.ingredient={element,checkbox:element.querySelector<HTMLInputElement>('input')!};controls.actions.before(element);
      }else if(!row.manual&&controls.ingredient){controls.ingredient.element.remove();controls.ingredient=undefined;}
      const checkbox=controls.ingredient?.checkbox;if(checkbox&&checkbox.disabled!==view.busy)checkbox.disabled=view.busy;
      for(const field of mealFields){const input=fieldInput(row.id,field),raw=row.values[field]??'',value=input===document.activeElement?raw:nutritionFieldText(field,raw);if(input&&(!writing||input!==document.activeElement)&&input.value!==value)input.value=value;if(input){if(input.disabled!==view.busy)input.disabled=view.busy;input.classList.toggle('calculated',row.calculated.includes(field));}}
    }
    const date=element.querySelector<HTMLButtonElement>('[data-log-date]')!,totals=element.querySelector<HTMLElement>('.meal-log-day-totals')!,undoButton=button('Undo'),redoButton=button('Redo'),closeButton=button('Close Meal log');
    renderPanelDateControl(date,view.dateValue,view.date);
    if(totals.textContent!==view.totals)totals.textContent=view.totals;
    const refreshButton=(control:HTMLButtonElement)=>{
      if(control.hasAttribute('data-log-tab'))return;
      const disabled=control===closeButton?false:view.busy||control.hasAttribute('data-log-boundary')||control.hasAttribute('data-log-unavailable')||flat&&(control===date||['Previous day','Next day','Today'].includes(control.getAttribute('aria-label')??''))||control===undoButton&&!view.undo||control===redoButton&&!view.redo;
      if(control.disabled!==disabled)control.disabled=disabled;
    };
    for(const region of element.children){
      if(region===scroll)for(const row of view.rows)cardControls.get(row.id)!.buttons.forEach(refreshButton);
      else region.querySelectorAll<HTMLButtonElement>('button').forEach(refreshButton);
    }
    const next=button('Next field'),hideNext=!touch()||!focusMode;if(next.hidden!==hideNext)next.hidden=hideNext;
    flatButton.setAttribute('aria-pressed',String(flat));
    button('+ Food').hidden=flat;
    for(const control of pagination.querySelectorAll<HTMLButtonElement>('button'))if(view.busy)control.disabled=true;
    if(!flat&&lastHeader!==view.header){lastHeader=view.header;pendingBottom=true;restoreScroll();}
    syncTextBindings();keyboards.refresh();refreshArrows();position();
  };
  const write=(input:HTMLInputElement|HTMLTextAreaElement)=>{
    writing=true;
    try{
      const binding=textBindings.get(input);binding?.flush();
      if(binding?.failure){host.error(binding.failure.error);return false;}
      if(binding?.groups.composing&&binding.change?.inputType!=='insertFromComposition'){host.error('Finish the active text composition before writing this field.');return false;}
      const change=binding?.change;if(binding)delete binding.change;
      const saved=host.write(input.dataset.logRow!,input.dataset.logField as MealLogInputField,input.value,change);
      if(saved)dirty.delete(input);
      return saved;
    }
    finally{writing=false;}
  };
  const revealIngredientsSelection=(next:'ingredients'|'table')=>{
    const revealed=host.revealIngredientSelection?.(next);
    if(revealed===undefined)panels[next]?.last?.();
    return revealed;
  };
  const showTab=(next:MealLogTab,requestedWorkflow?:'builder')=>{
    if(next===tab&&!requestedWorkflow)return;
    try{
      if(!prepareToLeave())return;
      const input=active&&fieldInput(active.row,active.field);
      if(input&&dirty.has(input)&&!write(input))return;
      if(ingredientPanel()?.commit?.()===false)return;
      if(!host.activateTab(next,requestedWorkflow))return;
      if(next===tab){host.nutrition?.refresh();return;}
      if(tab==='formal')savedScroll=scroll.scrollTop;
      if(next==='nutrition')nutritionOrigin=tab;
      tab=next;focusMode=false;document.body.classList.remove('meal-log-keyboard');
      drawTab();update();if(tab==='formal')restoreScroll();else if(tab==='ingredients'||tab==='table')revealIngredientsSelection(tab);host.tabChanged();
    }catch(error){host.error(error);}
  };
  const restoreTextEditor=(day:string,row:string,field:Exclude<MealLogInputField,'raw'>,state:TextEditState,refused=false)=>{
    if(!prepareHistory())throw Error('The active Meal log edit could not finish before restoring its text editor.');
    if(!host.restoreTextTarget)throw Error('This Meal log cannot restore a saved text target.');
    restoringText=true;
    try{
      if(flat){flat=false;page=0;active=undefined;}
      host.restoreTextTarget(day,row,field);
      const previous=active&&fieldInput(active.row,active.field);if(previous)dirty.delete(previous);
      if(tab!=='formal'){tab='formal';focusMode=false;drawTab();host.tabChanged();}
      update();reveal(row,field);
      const input=fieldInput(row,field);
      if(!input)throw Error('The saved Meal log editor is no longer available.');
      input.value=state.value;
      if(field==='dayWeight')weightEdit={row,value:host.view().weight.value};
      if(refused)dirty.add(input);else dirty.delete(input);
      const binding=textBindings.get(input);
      if(binding){binding.groups=new TextEditGroups();delete binding.change;delete binding.failure;binding.reset();}
      resizeExercise(input);restoreTextSelection(input,state);
    }finally{restoringText=false;}
  };
  const next=()=>{
    const focused=document.activeElement,current=(focused instanceof HTMLInputElement||focused instanceof HTMLTextAreaElement)&&scroll.contains(focused)?focused:active&&fieldInput(active.row,active.field);
    if(!current)return;
    const inputs=[...scroll.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('[data-log-field]')].filter(input=>!input.disabled&&input.checkVisibility()),at=inputs.indexOf(current);
    if(current&&dirty.has(current)&&!write(current))return;
    const target=inputs[at+1];if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}else current?.blur();
  };
  const arrowInput=()=>{
    const focused=document.activeElement;
    return(focused instanceof HTMLInputElement||focused instanceof HTMLTextAreaElement)&&scroll.contains(focused)
      ?focused:active&&fieldInput(active.row,active.field);
  };
  const arrowTarget=(direction:'right'|'down',current:HTMLInputElement|HTMLTextAreaElement)=>{
    const available=[...scroll.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('[data-log-field]')]
      .filter(input=>!input.disabled&&input.checkVisibility());
    const currentIndex=available.indexOf(current);if(currentIndex<0)return;
    if(direction==='right')return available[currentIndex+1];
    const rows=currentView().rows,index=rows.findIndex(row=>row.id===current.dataset.logRow);
    const row=index>=0?rows[index+1]:undefined,target=row&&fieldInput(row.id,current.dataset.logField as MealLogInputField);
    return target&&available.includes(target)?target:undefined;
  };
  const refreshArrows=()=>{
    const current=arrowInput(),hidden=tab!=='formal'||!touch()||!focusMode;
    for(const control of footer.querySelectorAll<HTMLButtonElement>('[data-touch-navigation]')){
      control.hidden=hidden;
      control.disabled=hidden||currentView().busy||!current||!!textBindings.get(current)?.groups.composing||
        !arrowTarget(control.dataset.touchNavigation as 'right'|'down',current);
    }
  };
  const navigateField=(direction:'right'|'down')=>{
    const current=arrowInput();
    if(!current||textBindings.get(current)?.groups.composing||currentView().busy||!arrowTarget(direction,current)||!prepareToLeave())return;
    if(dirty.has(current)&&!write(current))return;
    const binding=textBindings.get(current);binding?.flush();
    if(binding?.failure){host.error(binding.failure.error);return;}
    binding?.groups.boundary();
    if(currentView().busy)return;
    const retained=current.isConnected?current:fieldInput(current.dataset.logRow!,current.dataset.logField as MealLogInputField);
    const target=retained&&arrowTarget(direction,retained);
    if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}
    refreshArrows();position();
  };
  element.addEventListener('focusin',event=>{
    const input=event.target;if(!(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)||!input.dataset.logField)return;
    if(!restoringText&&host.prepareTextEdit?.()===false){if(document.activeElement===input)input.blur();return;}
    active={row:input.dataset.logRow!,field:input.dataset.logField as MealLogInputField};focusMode=true;
    host.select(active.row,active.field);button('Next field').hidden=!touch();
    input.scrollIntoView({block:'nearest'});refreshArrows();position();
  });
  element.addEventListener('input',event=>{
    const input=event.target;if(!(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)||!input.dataset.logField)return;
    queueExerciseResize(input);
    dirty.add(input);if(event instanceof InputEvent&&event.isComposing)return;
    write(input);
  });
  const syncFocus=()=>{
    const target=document.activeElement;
    focusMode=element.isConnected&&((target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement)&&(element.contains(target)||!!target.closest('[data-meal-log-picker]'))||target instanceof HTMLButtonElement&&footer.contains(target)&&!!active);
    button('Next field').hidden=!touch()||!focusMode;refreshArrows();position();
  };
  document.addEventListener('focusin',syncFocus,{signal:controller.signal});
  document.addEventListener('focusout',()=>queueMicrotask(syncFocus),{signal:controller.signal});
  element.addEventListener('compositionend',event=>{const input=event.target;if((input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)&&input.dataset.logField)write(input);});
  element.addEventListener('pointerdown',event=>{
    const target=event.target;if(!(target instanceof Element))return;
    if(touch()&&target.closest('[data-log-add],[data-log-insert],[data-log-dropdown]'))event.preventDefault();
    if(target.closest('button'))return;
    const input=target.closest('.meal-log-field')?.querySelector<HTMLInputElement>('input[data-log-field="food"]');
    if(input&&!input.disabled&&input.dataset.logManual!=='true')event.preventDefault();
  });
  element.addEventListener('keydown',event=>{
    if(event.isComposing)return;
    if(event.target instanceof Element&&event.target.closest('[aria-label="Meal logging mode"]')&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();
      const tabs=[...element.querySelectorAll<HTMLButtonElement>('[data-log-tab]')],current=event.target.closest<HTMLButtonElement>('[data-log-tab]'),at=tabs.findIndex(button=>button===current);
      const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(at+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      showTab(tabs[next].dataset.logTab as MealLogTab);
      if(element.isConnected)element.querySelector<HTMLButtonElement>(`[data-log-tab="${tab}"]`)!.focus();
    }
    else if(event.key==='Escape'){event.preventDefault();host.close();}
    else if(tab==='formal'&&event.key==='Enter'&&event.target instanceof HTMLInputElement){event.preventDefault();next();}
    else if(tab==='formal'&&(event.ctrlKey||event.metaKey)&&['z','y'].includes(event.key.toLowerCase())){event.preventDefault();history(event.key.toLowerCase()==='y'||event.shiftKey?'redo':'undo');}
    event.stopPropagation();
  });
  footer.addEventListener('pointerdown',event=>{if(touch()&&focusMode)event.preventDefault();});
  element.addEventListener('click',event=>{
    const source=event.target instanceof Element?event.target:null,target=source?.closest<HTMLButtonElement>('button');
    if(target?.hasAttribute('data-touch-navigation')){
      if(!target.disabled)navigateField(target.dataset.touchNavigation as 'right'|'down');
      return;
    }
    if(!target){
      const input=source?.closest('.meal-log-field')?.querySelector<HTMLInputElement>('input[data-log-field="food"]');
      if(input&&!input.disabled&&input.dataset.logManual!=='true'){
        event.preventDefault();openPicker(input.dataset.logRow!,'food',input.closest<HTMLElement>('.meal-log-input')!);
      }
      return;
    }
    const row=target.closest<HTMLElement>('[data-log-card]')?.dataset.logCard;
    if(target.hasAttribute('data-log-flat')||target.hasAttribute('data-log-page')){
      try{
        const focused=target===document.activeElement;
        if(!prepareHistory())return;
        const input=active&&fieldInput(active.row,active.field);
        if(input&&dirty.has(input)&&!write(input))return;
        active=undefined;
        if(target.hasAttribute('data-log-flat')){flat=!flat;page=0;}
        else page+=Number(target.dataset.logPage);
        update();scroll.scrollTop=0;savedScroll=0;pendingBottom=false;
        if(focused){
          const control=target.disabled?(target===nextPage?previousPage:nextPage):target;
          (control.isConnected&&!control.disabled?control:flatButton).focus({preventScroll:true});
        }
      }catch(error){host.error(error);}
      return;
    }
    if(target.closest('[data-capture-view="table"]'))return;
    if(target.dataset.logTab){showTab(target.dataset.logTab as MealLogTab);return;}
    if(target.dataset.logOpen){showTab(target.dataset.logOpen as MealLogTab,target.dataset.logOpen==='nutrition'?'builder':undefined);return;}
    if(target.dataset.logDropdown&&row){event.preventDefault();openPicker(row,target.dataset.logDropdown as MealField,target.closest<HTMLElement>('.meal-log-input')!);return;}
    if(target.hasAttribute('data-log-insert')&&row){host.add(row);return;}
    if(target.hasAttribute('data-log-add')){host.add();return;}
    if(target.hasAttribute('data-log-today')){host.today();return;}
    if(target.hasAttribute('data-log-date')){host.date(target);return;}
    switch(target.getAttribute('aria-label')){
      case 'Close Meal log':case 'Close Ingredients TABLE':host.close();break;
      case 'Previous Ingredient':ingredientPanel()?.navigate?.(-1);break;case 'Next Ingredient':ingredientPanel()?.navigate?.(1);break;
      case 'Jump to bottom':ingredientPanel()?.last?.();break;
      case 'Previous day':host.day(-1);break;case 'Next day':host.day(1);break;
      case 'Undo':history('undo');break;case 'Redo':history('redo');break;
      case 'Next field':next();break;
      case 'Move food up':if(row)host.move(row,-1);break;case 'Move food down':if(row)host.move(row,1);break;
      case 'Delete food':if(row)host.remove(row,fieldInput(row,'food')?.dataset.logDay);break;
      case 'Copy food':if(row)host.copy(row);break;
      case 'Paste food':if(row)host.paste(row);break;
    }
  });
  element.addEventListener('change',event=>{
    const checkbox=event.target;if(!(checkbox instanceof HTMLInputElement))return;
    if(checkbox.hasAttribute('data-log-raw')){
      host.write(checkbox.closest<HTMLElement>('[data-log-card]')!.dataset.logCard!,'raw',checkbox.checked?'TRUE':'FALSE');update();return;
    }
    if(!checkbox.hasAttribute('data-log-ingredient'))return;
    host.ingredient(checkbox.closest<HTMLElement>('[data-log-card]')!.dataset.logCard!);
    if(checkbox.isConnected)checkbox.checked=false;
  });
  const viewportChanged=()=>{
    position();
    const exercise=element.querySelector<HTMLTextAreaElement>('[data-log-field="dayExercise"]');if(exercise)resizeExercise(exercise,true);
  };
  window.addEventListener('resize',viewportChanged,{signal:controller.signal});
  window.visualViewport?.addEventListener('resize',()=>{viewportChanged();if(active)reveal(active.row,active.field);},{signal:controller.signal});
  window.visualViewport?.addEventListener('scroll',viewportChanged,{signal:controller.signal});
  virtualKeyboard?.addEventListener('geometrychange',viewportChanged,{signal:controller.signal});
  const foodMode=(row:string,manual:boolean)=>{
    if(manual)expanded.delete(row);
    for(const key of quantitiesExpanded)if(key.startsWith(row+':'))quantitiesExpanded.delete(key);
    const card=element.querySelector<HTMLElement>(`[data-log-card="${row}"]`);
    for(const details of card?.querySelectorAll<HTMLDetailsElement>(manual?'.meal-log-macros,.meal-log-quantities':'.meal-log-quantities')??[])details.open=false;
  };
  if(initialTab==='ingredients'&&!host.revealIngredientSelection)host.ingredients?.last?.();
  return{element,restoreTextEditor,prepareHistory,prepareToLeave,composing:()=>[...textBindings.values()].some(binding=>binding.groups.composing),get tab(){return tab;},get nutritionOrigin(){return nutritionOrigin;},tableMode,commit:()=>ingredientPanel()?.commit?.()??true,showTab,refresh:()=>{try{update();}catch(error){host.error(error);}},incomingEditor:(input:HTMLElement,preserve?:boolean)=>tab==='draft'?host.draft?.incomingEditor?.(input):tab==='nutrition'?host.nutrition?.incomingEditor?.(input,preserve):undefined,reveal,startFood,foodMode,revealIngredientsSelection,tableLast:()=>host.table?.last(),bottom:()=>{pendingBottom=true;restoreScroll();},rememberScroll:()=>{if(element.isConnected&&tab==='formal')savedScroll=scroll.scrollTop;if(element.isConnected&&tab==='table')host.table?.rememberScroll();},restoreScroll:()=>{if(tab==='table')host.table?.restoreScroll();else restoreScroll();},dispose:()=>{ingredientPicker?.dispose();resize.disconnect();for(const panel of Object.values(panels))panel?.dispose();cards.clear();inputs.clear();cardShapes.clear();cardControls.clear();controller.abort();cancelAnimationFrame(scrollFrame);element.remove();document.body.classList.remove('meal-log-keyboard');},restoreFocus:()=>{
    if(tab==='formal'&&active&&focusMode)fieldInput(active.row,active.field)?.focus({preventScroll:true});
    else if(tab==='table')host.table?.restoreFocus();
  }};
}
