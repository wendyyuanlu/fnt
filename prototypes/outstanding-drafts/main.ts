import './frozen/src/style.css';
import './prototype.css';
import {mountMealLog,type MealLogView} from './frozen/src/meal-log-ui';
import {mountDraftPanel,type DraftPanelHost} from './frozen/src/draft-ui';
import {mountIngredientsPanel} from './frozen/src/ingredients-ui';
import {captureData,scaledDraft,type DraftFood,type FoodValues} from './frozen/src/food-capture';
import {Engine} from './frozen/src/formula';
import {getCell,setInput,type Workbook} from './frozen/src/model';
import {mountSelectDropdown} from './frozen/src/dropdown-ui';
import {parseDateInput} from './frozen/src/dates';
import {toolbarIcon} from './frozen/src/icons';
import {productShellHtml} from './product-shell';
import {isLoggingIcon,loggingIcon,type LoggingIcon} from './logging-icons';
import {completeOatsNutrition,createDemoState,dateText,demoDay,destination,nutritionMetadata,outstanding,readiness,simulateLog,upgradeMasterPreview,validDate,type DemoState,type LoggedDraft} from './state';

const storageKey='fnt-outstanding-drafts-review-v1';
document.documentElement.classList.toggle('touch-input-device',matchMedia('(pointer: coarse)').matches);
document.body.classList.toggle('touch-input-device',matchMedia('(pointer: coarse)').matches);
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
let state=createDemoState(),storageIssue='';
try{
  const saved=localStorage.getItem(storageKey);
  if(saved){
    const parsed:DemoState=JSON.parse(saved);
    if(parsed.schema!==1||parsed.book?.id!=='outstanding-drafts-synthetic'||!Array.isArray(parsed.logged)||!Array.isArray(parsed.book.foodCapture?.foods))throw Error('Synthetic review state is invalid. Use Reset demo in the review tools.');
    state=parsed;upgradeMasterPreview(state);
  }
}catch(error){storageIssue=error instanceof Error?error.message:String(error);}
let view:'day'|'outstanding'='day',filter='all',logDate=demoDay,notice='',selected=new Set<string>();
let selectedIcon:LoggingIcon='table-entry';
const compactDate=(day:number)=>dateText(day).slice(5).replace('-','/');
let panel:ReturnType<typeof mountMealLog>,draft:ReturnType<typeof mountDraftPanel>,ingredients:ReturnType<typeof mountIngredientsPanel>;
const root=document.querySelector<HTMLElement>('#app')!;
root.innerHTML=productShellHtml();
const error=(reason:unknown)=>{
  const alert=root.querySelector<HTMLElement>('#error')!;alert.querySelector('.error-message')!.textContent=reason instanceof Error?reason.message:String(reason);alert.hidden=false;
};
if(storageIssue)error(storageIssue);
const persist=()=>{
  try{localStorage.setItem(storageKey,JSON.stringify(state));}
  catch(reason){error(`Could not persist synthetic review state: ${String(reason)}. Keep this page open or reset the demo.`);}
};
function dialog(title:string,html:string,mount:(surface:HTMLDialogElement)=>void){
  const surface=document.createElement('dialog');surface.className='dialog-surface';surface.setAttribute('aria-label',title);
  surface.innerHTML=`<div class="dialog-heading"><h1 class="dialog-title">${esc(title)}</h1><button type="button" class="icon-button close" aria-label="Close dialog">${toolbarIcon('close')}</button></div>${html}`;
  root.append(surface);surface.querySelector<HTMLButtonElement>('.close')!.onclick=()=>surface.close();
  surface.addEventListener('close',()=>surface.remove(),{once:true});mount(surface);surface.showModal();return surface;
}
const food=(id:string)=>{const value=captureData(state.book).foods.find(food=>food.id===id);if(!value)throw Error('Draft no longer exists.');return value;};
const name=(value:DraftFood)=>{try{return scaledDraft(state.book,value).values.food||'Untitled food';}catch{return value.values.food||'Linked Ingredient unavailable';}};
const restaurant=(value:DraftFood)=>captureData(state.book).restaurants.find(item=>item.id===value.restaurant)?.name||value.restaurantText||'No restaurant';
const quantity=(values:FoodValues)=>values.weight?`${values.weight} g`:[values.amount,values.unit].filter(Boolean).join(' ')||'Quantity missing';
const showEntry=(entry:LoggedDraft)=>{
  logDate=entry.date;panel.showTab('formal');panel.refresh();panel.reveal(entry.id,undefined,false);
};
function loggedView():MealLogView{
  const entries=state.logged.filter(entry=>entry.date===logDate);
  return{header:dateText(logDate),date:compactDate(logDate),totals:`${entries.reduce((sum,entry)=>sum+Number(entry.values.calories||0),0).toFixed(0)} kcal · simulated`,undo:false,redo:false,busy:false,weight:{value:'',numeric:false,calculated:false},
    fields:{food:{name:'Food',numeric:false},calories:{name:'Calories',numeric:true},protein:{name:'Protein (g)',numeric:true},fat:{name:'Fat (g)',numeric:true},carbs:{name:'Carbs (g)',numeric:true},sugar:{name:'Sugar (g)',numeric:true},sodium:{name:'Sodium (mg)',numeric:true},weight:{name:'Grams',numeric:true},amount:{name:'Amount',numeric:true},unit:{name:'Unit',numeric:false},notes:{name:'Notes',numeric:false},raw:{name:'Raw',numeric:false}},
    rows:entries.map(entry=>({id:entry.id,values:entry.values,calculated:[],manual:true,needsNutrition:false,totals:`${Number(entry.values.calories||0).toFixed(0)} kcal · ${quantity(entry.values)}`}))};
}
const commitChange=(change:()=>void)=>{
  try{change();state.book.revision++;persist();queueMicrotask(refresh);return true;}
  catch(reason){error(reason);return false;}
};
const draftHost:DraftPanelHost={
  book:()=>state.book,engine:()=>new Engine(state.book),
  write:(_label,_paths,change)=>commitChange(change),historyState:()=>({undo:false,redo:false}),loggingTarget:()=>destination,dialog,error,
  addIngredient:()=>{error('This prototype keeps the existing Ingredient links. Ingredient creation is outside this review.');return false;},
  linkIngredient:(id,identity)=>commitChange(()=>{food(id).ingredient=identity;}),
};
draft=mountDraftPanel(draftHost);
ingredients=mountIngredientsPanel({
  book:()=>state.book,engine:()=>new Engine(state.book),sourceVersion:()=>state.book.revision,
  write:(_label,_paths,change)=>commitChange(change),
  apply:(identity,values)=>commitChange(()=>{
    const table=state.book.tables.find(table=>table.id===identity.table),sheet=state.book.sheets.find(sheet=>sheet.id===table?.sheet);
    if(!table||!sheet)throw Error('The Ingredient source is no longer available.');
    for(const [field,value]of Object.entries(values)){
      const column=table.columns.find(column=>column.id===field);
      if(column)setInput(state.book,sheet,identity.row,column.column,field==='food'||field==='unit'?"'"+value:value??'');
    }
  }),
  add:()=>error('Ingredient creation is outside this logging review.'),review:()=>error('Nutrition conflict review is outside this prototype.'),error,
});
panel=mountMealLog({
  view:loggedView,close:()=>{panel.element.hidden=true;document.body.classList.remove('meal-log-open');},
  today:()=>{logDate=demoDay;panel.refresh();},day:direction=>{logDate+=direction;panel.refresh();},
  activateTab:()=>true,tabChanged:()=>{refresh();},
  date:button=>openDateChooser(button,logDate,day=>{logDate=day;panel.refresh();}),
  write:(row,field,value)=>commitChange(()=>{if(field==='dayWeight')throw Error('Day weight is outside this review.');const entry=state.logged.find(entry=>entry.id===row);if(!entry)throw Error('Simulated entry no longer exists.');entry.values[field]=value;}),
  select:()=>{},dropdown:()=>error('Logged dropdown editing is outside this review.'),
  add:()=>{
    if(outstandingActive()){openReview(selectedIds());return;}
    panel.showTab('draft');draft.element.querySelector<HTMLButtonElement>('[data-draft-add]')!.click();
  },
  move:()=>error('Logged row ordering is outside this review.'),remove:()=>error('Logged deletion is outside this review; Reset demo restores the synthetic fixtures.'),
  ingredient:()=>panel.showTab('ingredients'),history:()=>{},error,draft,ingredients,
},'draft');
root.querySelector('.meal-log-slot')!.append(panel.element);
document.body.classList.add('meal-log-open');
const openPanel=(tab:'draft'|'formal'|'ingredients')=>{panel.element.hidden=false;document.body.classList.add('meal-log-open');panel.showTab(tab);refresh();};
root.querySelector<HTMLButtonElement>('[data-action=meal-draft]')!.onclick=()=>openPanel('draft');
root.querySelector<HTMLButtonElement>('[data-action=meal-log]')!.onclick=()=>openPanel('formal');
root.querySelector<HTMLButtonElement>('[data-open-ingredients]')!.onclick=()=>openPanel('ingredients');
root.querySelector<HTMLButtonElement>('[data-action=add-food]')!.onclick=()=>{openPanel('draft');draft.element.querySelector<HTMLButtonElement>('[data-draft-add]')!.click();};
root.querySelector<HTMLButtonElement>('[data-action=save]')!.onclick=()=>persist();
root.querySelector<HTMLButtonElement>('.error-dismiss')!.onclick=()=>{root.querySelector<HTMLElement>('#error')!.hidden=true;};
root.querySelector<HTMLFormElement>('#formula-form')!.onsubmit=event=>event.preventDefault();
const dayBar=draft.element.querySelector<HTMLElement>('.capture-day-bar')!;
const nativeDate=dayBar.querySelector<HTMLInputElement>('[type=date]')!;
nativeDate.closest<HTMLLabelElement>('label')!.hidden=true;
const dateChoice=document.createElement('button');dateChoice.type='button';dateChoice.className='group-control summary-chevron';dateChoice.dataset.draftDateChoice='';dateChoice.setAttribute('aria-label','Choose draft date');
const outstandingButton=document.createElement('button');outstandingButton.type='button';outstandingButton.className='group-control summary-chevron outstanding-toggle';outstandingButton.dataset.scope='outstanding';outstandingButton.setAttribute('aria-pressed','false');
dayBar.append(dateChoice,outstandingButton);
const list=document.createElement('section');list.className='outstanding-view';list.setAttribute('aria-label','Outstanding drafts');list.hidden=true;
dayBar.after(list);
const receipt=document.createElement('div');receipt.className='draft-receipt';receipt.setAttribute('role','status');receipt.hidden=true;dayBar.after(receipt);
const nativeList=draft.element.querySelector<HTMLElement>('.capture-foods')!;
outstandingButton.onclick=()=>{
  filterPicker.close();view=view==='outstanding'?'day':'outstanding';refresh();
};
let closeDateChooser:(()=>void)|undefined;
function openDateChooser(button:HTMLButtonElement,day:number,choose:(day:number)=>void){
  closeDateChooser?.();
  const popup=document.createElement('div'),controller=new AbortController();
  popup.className='cell-dropdown cell-date-picker';popup.setAttribute('aria-label','Meal log date picker');
  popup.innerHTML=`<div class="dropdown-panel"><form><div class="button-row"><input type="date" aria-label="Choose date" min="1900-01-01" max="9999-12-31" value="${dateText(day)}" required><button type="button" class="icon-button group-control summary-chevron" aria-label="Close date picker">${toolbarIcon('close')}</button></div><p class="dropdown-source-error" role="alert" hidden></p></form></div>`;
  const close=()=>{controller.abort();popup.remove();closeDateChooser=undefined;button.focus({preventScroll:true});};closeDateChooser=close;
  const position=()=>{const rect=button.getBoundingClientRect();popup.style.width=Math.min(336,innerWidth-20)+'px';popup.style.left=Math.max(10,Math.min(rect.left,innerWidth-popup.offsetWidth-10))+'px';popup.style.top=Math.max(10,Math.min(rect.bottom+4,innerHeight-popup.offsetHeight-10))+'px';};
  const input=popup.querySelector<HTMLInputElement>('input')!,message=popup.querySelector<HTMLElement>('[role=alert]')!;
  const apply=()=>{const parsed=parseDateInput(input.value);if(typeof parsed!=='number'||!input.reportValidity()){message.hidden=false;message.textContent='Choose a valid date.';return;}close();choose(parsed);};
  input.onchange=apply;popup.querySelector('form')!.onsubmit=event=>{event.preventDefault();apply();};popup.querySelector<HTMLButtonElement>('button')!.onclick=close;
  popup.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();close();}event.stopPropagation();};
  document.body.append(popup);position();input.focus({preventScroll:true});
  document.addEventListener('pointerdown',event=>{if(event.target instanceof Node&&!popup.contains(event.target)&&!button.contains(event.target))close();},{capture:true,signal:controller.signal});
  window.addEventListener('resize',position,{signal:controller.signal});
}
dateChoice.onclick=()=>openDateChooser(dateChoice,captureData(state.book).selectedDate??demoDay,day=>{
  captureData(state.book).selectedDate=day;view='day';persist();refresh();
});
const selectedIds=()=>[...selected].filter(id=>outstanding(state).some(food=>food.id===id));
function openReview(ids:string[]){
  const unique=[...new Set(ids)];
  if(!unique.length)return;
  const rows=unique.map(id=>({draftId:id,date:food(id).date}));
  const surface=dialog('Add to Master',`<p>Review dates. Existing day summary groups are preserved. <strong>Simulation only.</strong></p><div data-review-items></div><p data-review-status role="status"></p><div class="button-row"><button type="button" data-review-cancel>Back to drafts</button><button type="button" class="primary" data-confirm-log>Add to Master</button></div>`,surface=>{
    const items=surface.querySelector<HTMLElement>('[data-review-items]')!,confirm=surface.querySelector<HTMLButtonElement>('[data-confirm-log]')!;
    const update=()=>{
      let eligible=0;
      for(const row of rows){
        const check=readiness(state,food(row.draftId)),previous=state.logged.find(entry=>entry.draftId===row.draftId);
        const section=items.querySelector<HTMLElement>(`[data-review-id="${row.draftId}"]`)!;
        const issues=[...check.issues,...(!validDate(row.date)?['Choose a valid date.']:[])];
        section.querySelector('[data-review-issue]')!.textContent=previous?'Already logged. No duplicate will be created.':issues.join(' ');
        if(!previous&&!issues.length)eligible++;
      }
      confirm.disabled=!eligible;confirm.textContent=`Log ${eligible} ${eligible===1?'food':'foods'} · simulated`;
    };
    items.innerHTML=rows.map(row=>{
      const item=food(row.draftId),check=readiness(state,item);
      return`<section class="review-draft-item" data-review-id="${esc(item.id)}"><strong>${esc(name(item))}</strong><p class="muted">${esc(restaurant(item))} · ${esc(quantity(check.values))} · ${check.values.calories?Number(check.values.calories).toFixed(1):'—'} kcal</p><label>Log date<input type="date" data-log-date value="${dateText(row.date)}" min="1900-01-01" max="9999-12-31"></label><p class="muted" data-review-issue></p></section>`;
    }).join('');
    items.onchange=()=>{
      for(const row of rows){
        const section=items.querySelector<HTMLElement>(`[data-review-id="${row.draftId}"]`)!;
        const parsed=parseDateInput(section.querySelector<HTMLInputElement>('[data-log-date]')!.value);
        row.date=typeof parsed==='number'?parsed:NaN;
      }
      update();
    };
    surface.querySelector<HTMLButtonElement>('[data-review-cancel]')!.onclick=()=>surface.close();
    confirm.onclick=()=>{
      confirm.disabled=true;
      const results=simulateLog(state,rows);
      for(const result of results)if(result.kind!=='error')selected.delete(result.draftId);
      persist();refresh();
      const successes=results.filter(item=>item.kind==='logged'),failures=results.filter(item=>item.kind==='error'),duplicates=results.filter(item=>item.kind==='duplicate');
      notice=`${successes.length} ${successes.length===1?'food':'foods'} logged in this simulation.${failures.length?` ${failures.length} retained in Outstanding; retry only failed foods.`:''}${duplicates.length?` ${duplicates.length} already logged; no duplicate created.`:''}`;
      const status=surface.querySelector<HTMLElement>('[data-review-status]')!;
      status.textContent=notice;
      for(const result of results){
        const section=items.querySelector<HTMLElement>(`[data-review-id="${result.draftId}"]`)!;
        section.querySelector('[data-review-issue]')!.textContent=result.message;
        for(const input of section.querySelectorAll<HTMLInputElement|HTMLSelectElement>('input,select'))input.disabled=result.kind!=='error';
        if(result.entry&&!section.querySelector('[data-view-result]')){
          const link=document.createElement('button');link.type='button';link.dataset.viewResult='';link.textContent='View logged entry';
          link.onclick=()=>{surface.close();showEntry(result.entry!);};section.append(link);
        }
      }
      const errors=new Set(failures.map(item=>item.draftId));const retryRows=rows.filter(row=>errors.has(row.draftId));
      rows.splice(0,rows.length,...retryRows);
      confirm.textContent=failures.length?'Retry failed foods · simulated':'All selected foods handled';confirm.disabled=!failures.length;
      if(!storageIssue)persist();
      refresh();
    };
    update();
  });
  return surface;
}
const outstandingActive=()=>view==='outstanding'&&panel.element.querySelector('[data-log-tab=draft]')?.getAttribute('aria-selected')==='true';
const footer=panel.element.querySelector<HTMLElement>('.meal-log-footer')!,footerAdd=footer.querySelector<HTMLButtonElement>('[data-log-add]')!;
const datePanels=new Map<number,{source:{book:Workbook};panel:ReturnType<typeof mountDraftPanel>}>();
let outstandingShape='';
list.innerHTML=`<div class="capture-toolbar"><label class="inline"><input type="checkbox" data-select-visible aria-label="Select visible drafts"><span data-selection-count>0 selected</span></label><select id="outstanding-filter" aria-label="Outstanding filter" data-outstanding-filter></select></div><div class="capture-foods" data-outstanding-list></div><p class="muted outstanding-caption">Unlogged · all dates.</p>`;
const grouped=list.querySelector<HTMLElement>('[data-outstanding-list]')!,filterChoice=list.querySelector<HTMLSelectElement>('[data-outstanding-filter]')!,selectVisible=list.querySelector<HTMLInputElement>('[data-select-visible]')!;
const filterPicker=mountSelectDropdown(filterChoice,{fitOptions:true});
list.querySelector('#outstanding-filter-trigger')!.classList.add('group-control','summary-chevron');
filterChoice.onchange=()=>{filter=filterChoice.value;drawOutstanding();};
selectVisible.onchange=()=>{
  for(const item of outstanding(state).filter(item=>filter==='all'||readiness(state,item).ready===(filter==='ready')))if(selectVisible.checked)selected.add(item.id);else selected.delete(item.id);
  drawOutstanding();
};
function drawOutstanding(){
  const foods=outstanding(state),visible=foods.filter(food=>filter==='all'||readiness(state,food).ready===(filter==='ready'));
  selected=new Set(selectedIds());
  filterChoice.innerHTML=[['all','All'],['ready','Ready to log'],['attention','Needs attention']].map(([value,label])=>`<option value="${value}">${label} (${value==='all'?foods.length:foods.filter(food=>readiness(state,food).ready===(value==='ready')).length})</option>`).join('');
  filterChoice.value=filter;
  filterPicker.refresh();
  selectVisible.checked=!!visible.length&&visible.every(food=>selected.has(food.id));selectVisible.disabled=!visible.length;
  selectVisible.indeterminate=visible.some(food=>selected.has(food.id))&&!selectVisible.checked;
  list.querySelector('[data-selection-count]')!.textContent=selected.size?`${selected.size} selected`:'Select all';
  const shape=JSON.stringify(visible.map(food=>[food.id,food.date]));
  if(shape!==outstandingShape){
    outstandingShape=shape;
    for(const group of datePanels.values())group.panel.dispose();datePanels.clear();
    grouped.replaceChildren();
    for(const day of [...new Set(visible.map(food=>food.date))].sort((a,b)=>a-b)){
      const section=document.createElement('section');section.className='outstanding-date-group';section.setAttribute('aria-label',dateText(day));
      section.innerHTML=`<h2>${dateText(day)}</h2>`;
      const scope={...state.book,foodCapture:{...captureData(state.book),selectedDate:day,foods:visible.filter(food=>food.date===day)}};
      const group={book:scope};
      const native=mountDraftPanel({...draftHost,book:()=>group.book,engine:()=>new Engine(group.book),
        write:(_label,_paths,change)=>commitChange(()=>{
          const ids=new Set(captureData(group.book).foods.map(food=>food.id));change();
          const replacements=[...captureData(group.book).foods];
          captureData(state.book).foods=captureData(state.book).foods.flatMap(food=>ids.has(food.id)?replacements.filter(replacement=>replacement.id===food.id):[food]).concat(replacements.filter(food=>!ids.has(food.id)));
          captureData(state.book).restaurants=captureData(group.book).restaurants;
        }),
        dialog:(title,html,mount)=>dialog(title,html.replace('Undo remains available.','Reset demo restores synthetic drafts.'),mount),
      });
      // Do not run the enclosing Draft panel's delegated handlers a second time.
      for(const type of ['input','change','click','compositionend','keydown'])native.element.addEventListener(type,event=>event.stopPropagation());
      datePanels.set(day,{source:group,panel:native});
      section.append(native.element);grouped.append(section);
    }
    if(!visible.length)grouped.innerHTML='<p class="muted">No outstanding drafts.</p>';
  }
  for(const [day,group]of datePanels){
    group.source.book={...state.book,foodCapture:{...captureData(state.book),selectedDate:day,foods:visible.filter(food=>food.date===day)}};
    group.panel.refresh();
    for(const button of group.panel.element.querySelectorAll('button:not([role=tab])'))button.classList.add('group-control','summary-chevron');
    group.panel.element.querySelector<HTMLElement>('.capture-day-bar')!.hidden=true;
    group.panel.element.querySelector<HTMLElement>('.capture-footer')!.hidden=true;
    for(const card of group.panel.element.querySelectorAll<HTMLElement>('[data-draft-card]')){
      const id=card.dataset.draftCard!,item=food(id);
      card.dataset.outstandingId=id;
      let choice=card.querySelector<HTMLInputElement>('[data-select-id]');
      if(!choice){
        const label=document.createElement('label');label.className='inline outstanding-food-heading';label.dataset.outstandingHeading='';
        label.innerHTML=`<input type="checkbox" data-select-id="${id}" aria-label="Select ${esc(name(item))}"><strong>${esc(name(item))}</strong>`;
        card.prepend(label);choice=label.querySelector('input')!;
        choice.onchange=()=>{if(choice!.checked)selected.add(id);else selected.delete(id);drawOutstanding();};
      }
      choice.checked=selected.has(id);
      choice.setAttribute('aria-label','Select '+name(item));
      choice.parentElement!.querySelector('strong')!.textContent=name(item);
      if(!card.querySelector('[data-draft-field=weight]')){
        const quantities=document.createElement('div');quantities.className='meal-log-fields';
        quantities.innerHTML=[['weight','Grams'],['amount','Amount'],['unit','Unit']].map(([field,label])=>`<label class="meal-log-field"><span>${label}</span><input data-draft-field="${field}" aria-label="Draft ${label}" autocomplete="off" inputmode="${field==='unit'?'text':'decimal'}" value="${esc(item.values[field as keyof FoodValues])}"></label>`).join('');
        card.querySelector('.meal-log-macros')!.after(quantities);
      }
      const check=readiness(state,item),diagnostic=card.querySelector<HTMLElement>('[data-draft-diagnostic]')!;
      diagnostic.textContent=nutritionMetadata(check);
      diagnostic.setAttribute('aria-label',`Nutrition: ${(['calories','protein','fat','carbs','sugar','sodium'] as const).filter(field=>check.values[field]?.trim()).map(field=>`${field} ${check.values[field]}`).join(', ')}${check.issues.length?'. '+check.issues.join(' '):''}`);
      diagnostic.title=check.issues.join(' ');
      let log=card.querySelector<HTMLButtonElement>('[data-item-log]');
      if(!log){log=document.createElement('button');log.type='button';log.dataset.itemLog=id;log.className='icon-button group-control summary-chevron';card.querySelector('[data-draft-paste]')!.after(log);}
      log.innerHTML=loggingIcon(selectedIcon);log.setAttribute('aria-label','Log '+name(item));log.title='Add this food as a logged entry in Master';log.onclick=()=>openReview([id]);
    }
  }
  footerAdd.disabled=!selected.size;
}
function refresh(){
  draft.refresh();ingredients.refresh();panel.refresh();
  nativeList.hidden=view!=='day';list.hidden=view!=='outstanding';
  for(const control of dayBar.querySelectorAll<HTMLInputElement|HTMLButtonElement>('input,button')){
    if(control!==outstandingButton)control.disabled=view==='outstanding';
  }
  dateChoice.textContent=compactDate(captureData(state.book).selectedDate??demoDay);
  dateChoice.title=dateText(captureData(state.book).selectedDate??demoDay);
  outstandingButton.textContent=`Outstanding (${outstanding(state).length})`;
  outstandingButton.setAttribute('aria-pressed',String(view==='outstanding'));
  outstandingButton.title=view==='outstanding'?'Return to the selected draft day':'Show unlogged drafts from all dates';
  draft.element.querySelector<HTMLElement>('.capture-footer')!.hidden=view!=='day';
  receipt.hidden=!notice;
  if(notice)receipt.textContent=notice;
  for(const card of nativeList.querySelectorAll<HTMLElement>('[data-draft-card]')){
    const id=card.dataset.draftCard!,entry=state.logged.find(entry=>entry.draftId===id);
    let button=card.querySelector<HTMLButtonElement>('[data-draft-log]');
    if(!button){
      button=document.createElement('button');button.type='button';button.dataset.draftLog=id;
      card.querySelector('[data-draft-paste]')!.after(button);
    }
    button.className='icon-button group-control summary-chevron';
    button.innerHTML=entry?toolbarIcon('tables'):loggingIcon(selectedIcon);
    button.setAttribute('aria-label',`${entry?'View logged entry for':'Log'} ${name(food(id))}`);
    button.title=entry?'View logged entry':'Add this food as a logged entry in Master';
    button.onclick=()=>entry?showEntry(entry):openReview([id]);
    let status=card.querySelector<HTMLElement>('[data-log-readiness]');
    if(!status){status=document.createElement('p');status.className='muted';status.dataset.logReadiness='';button.closest('.meal-log-row-actions')!.before(status);}
    status.textContent=entry?`Logged · ${dateText(entry.date)} · Master. Original draft and links retained.`:readiness(state,food(id)).ready?'Ready to log':readiness(state,food(id)).issues.join(' ');
  }
  if(view==='outstanding')drawOutstanding();
  if(outstandingActive()){footer.hidden=false;footerAdd.textContent='Add to Master';footerAdd.disabled=!selectedIds().length;}
  else{footerAdd.textContent='+ Food';footerAdd.disabled=false;}
  const headings=['Date','Food','Calories','Protein','Grams','Notes'];
  const master=state.book.sheets.find(sheet=>sheet.id===destination.sheet)!,table=state.book.tables.find(table=>table.id===destination.table)!;
  root.querySelector('[data-master-context]')!.innerHTML=`<tr><th>1</th>${headings.map(label=>`<td class="table-header">${label}</td>`).join('')}</tr>`+table.rows.map((row,index)=>{
    const header=row.startsWith('demo-master-day-'),member=master.groups.some(group=>group.kind==='summary'&&group.members.slice(1).includes(row));
    return`<tr ${header?'class="table-header"':''} data-master-row="${row}" ${member?'data-summary-member':''}><th>${index+2}</th>${table.columns.map(column=>`<td>${esc(getCell(master,row,column.column).value)}</td>`).join('')}</tr>`;
  }).join('');
  if(parent!==window)parent.postMessage({type:'outstanding-drafts-state',notice,failSoup:state.failSoup},location.origin);
}
window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='outstanding-drafts-control')return;
  const action=event.data.action;
  if(action==='logging-icon'&&isLoggingIcon(event.data.value)){selectedIcon=event.data.value;refresh();return;}
  if(action==='reset'){localStorage.removeItem(storageKey);location.reload();return;}
  if(action==='complete-oats'){completeOatsNutrition(state);state.book.revision++;notice='Demo Ingredient nutrition completed. Linked older drafts can now become ready without conversion or import.';}
  if(action==='partial-error'){state.failSoup=Boolean(event.data.value);notice=state.failSoup?'Demo: Tomato soup will fail on Log; other ready foods can succeed.':'Demo save error cleared. Failed drafts can be retried.';}
  if(action==='duplicate'){
    const entry=state.logged[0];
    if(!entry)notice='Log one food first, then try the duplicate-prevention demo.';
    else notice=simulateLog(state,[{draftId:entry.draftId,date:entry.date}])[0].message;
  }
  persist();refresh();
});
refresh();
