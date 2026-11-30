import './frozen/src/style.css';
import './prototype.css';
import {mountMealLog,type MealLogView} from './frozen/src/meal-log-ui';
import {mountDraftPanel} from './frozen/src/draft-ui';
import {mountIngredientsPanel} from './frozen/src/ingredients-ui';
import {captureData,scaledDraft,type DraftFood,type FoodValues} from './frozen/src/food-capture';
import {Engine} from './frozen/src/formula';
import {clone,setInput} from './frozen/src/model';
import {parseDateInput} from './frozen/src/dates';
import {toolbarIcon} from './frozen/src/icons';
import {productShellHtml} from './product-shell';
import {isLoggingIcon,loggingIcon,type LoggingIcon} from './logging-icons';
import {completeOatsNutrition,createDemoState,dateText,demoDay,destination,outstanding,readiness,simulateLog,validDate,type DemoState,type LoggedDraft} from './state';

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
    state=parsed;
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
draft=mountDraftPanel({
  book:()=>state.book,engine:()=>new Engine(state.book),
  write:(_label,_paths,change)=>commitChange(change),historyState:()=>({undo:false,redo:false}),loggingTarget:()=>destination,dialog,error,
  addIngredient:()=>{error('This prototype keeps the existing Ingredient links. Ingredient creation is outside this review.');return false;},
  linkIngredient:(id,identity)=>commitChange(()=>{food(id).ingredient=identity;}),
});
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
  add:()=>{panel.showTab('draft');draft.element.querySelector<HTMLButtonElement>('[data-draft-add]')!.click();},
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
const dateChoice=document.createElement('button');dateChoice.type='button';dateChoice.className='icon-button group-control summary-chevron outline-text';dateChoice.dataset.draftDateChoice='';dateChoice.setAttribute('aria-label','Choose draft date');
const outstandingButton=document.createElement('button');outstandingButton.type='button';outstandingButton.className='icon-button group-control summary-chevron outline-text outstanding-toggle';outstandingButton.dataset.scope='outstanding';outstandingButton.setAttribute('aria-pressed','false');
dayBar.append(dateChoice,outstandingButton);
const list=document.createElement('section');list.className='outstanding-view';list.setAttribute('aria-label','Outstanding drafts');list.hidden=true;
dayBar.after(list);
const receipt=document.createElement('div');receipt.className='draft-receipt';receipt.setAttribute('role','status');receipt.hidden=true;dayBar.after(receipt);
const nativeList=draft.element.querySelector<HTMLElement>('.capture-foods')!;
outstandingButton.onclick=()=>{
  view=view==='outstanding'?'day':'outstanding';refresh();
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
function editItem(id:string){
  const item=food(id);
  dialog('Prepare draft for logging',`<p>${esc(name(item))} · ${esc(restaurant(item))}</p><p class="muted">Synthetic draft only. Ingredient and restaurant identities stay linked.</p><label>Consumed grams<input data-grams inputmode="decimal" value="${esc(item.values.weight)}"></label><label>Destination<select data-target><option value="">Choose destination</option><option value="master">Master · Food journal</option></select></label><p data-edit-error role="alert"></p><div class="button-row"><button type="button" data-edit-cancel>Cancel</button><button type="button" class="primary" data-save-draft>Save draft</button></div>`,surface=>{
    surface.querySelector<HTMLSelectElement>('[data-target]')!.value=item.loggingTarget?.table===destination.table?'master':'';
    surface.querySelector<HTMLButtonElement>('[data-edit-cancel]')!.onclick=()=>surface.close();
    surface.querySelector<HTMLButtonElement>('[data-save-draft]')!.onclick=()=>{
      const weight=surface.querySelector<HTMLInputElement>('[data-grams]')!.value.trim();
      if(weight&&(!Number.isFinite(Number(weight))||Number(weight)<=0)){surface.querySelector('[data-edit-error]')!.textContent='Enter positive consumed grams.';return;}
      item.values.weight=weight;item.loggingTarget=surface.querySelector<HTMLSelectElement>('[data-target]')!.value?clone(destination):undefined;
      state.book.revision++;persist();surface.close();refresh();
    };
  });
}
function openReview(ids:string[]){
  const unique=[...new Set(ids)];
  if(!unique.length)return;
  const rows=unique.map(id=>({draftId:id,date:food(id).date,target:clone(food(id).loggingTarget??destination)}));
  const surface=dialog('Review logging',`<p>Review dates and destination before logging. <strong>Simulation only</strong> · no real Master rows will be created.</p><div data-review-items></div><p data-review-status role="status"></p><div class="button-row"><button type="button" data-review-cancel>Back to drafts</button><button type="button" class="primary" data-confirm-log>Log selected foods</button></div>`,surface=>{
    const items=surface.querySelector<HTMLElement>('[data-review-items]')!,confirm=surface.querySelector<HTMLButtonElement>('[data-confirm-log]')!;
    const update=()=>{
      let eligible=0;
      for(const row of rows){
        const check=readiness(state,food(row.draftId),row.target),previous=state.logged.find(entry=>entry.draftId===row.draftId);
        const section=items.querySelector<HTMLElement>(`[data-review-id="${row.draftId}"]`)!;
        const issues=[...check.issues,...(!validDate(row.date)?['Choose a valid date.']:[])];
        section.querySelector('[data-review-issue]')!.textContent=previous?'Already logged. No duplicate will be created.':issues.join(' ');
        if(!previous&&!issues.length)eligible++;
      }
      confirm.disabled=!eligible;confirm.textContent=`Log ${eligible} ${eligible===1?'food':'foods'} · simulated`;
    };
    items.innerHTML=rows.map(row=>{
      const item=food(row.draftId),check=readiness(state,item);
      return`<section class="review-draft-item" data-review-id="${esc(item.id)}"><strong>${esc(name(item))}</strong><p class="muted">${esc(restaurant(item))} · ${esc(quantity(check.values))} · ${check.values.calories?Number(check.values.calories).toFixed(1):'—'} kcal</p><div class="review-draft-fields"><label>Log date<input type="date" data-log-date value="${dateText(row.date)}" min="1900-01-01" max="9999-12-31"></label><label>Destination<select data-log-target><option value="master" ${row.target.table===destination.table?'selected':''}>Master · Food journal</option><option value="" ${row.target.table!==destination.table?'selected':''}>Choose destination</option></select></label></div><p class="muted" data-review-issue></p></section>`;
    }).join('');
    items.onchange=()=>{
      for(const row of rows){
        const section=items.querySelector<HTMLElement>(`[data-review-id="${row.draftId}"]`)!;
        const parsed=parseDateInput(section.querySelector<HTMLInputElement>('[data-log-date]')!.value);
        row.date=typeof parsed==='number'?parsed:NaN;
        row.target=section.querySelector<HTMLSelectElement>('[data-log-target]')!.value==='master'?clone(destination):{sheet:'',table:''};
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
function drawOutstanding(){
  const foods=outstanding(state),visible=foods.filter(food=>filter==='all'||readiness(state,food).ready===(filter==='ready'));
  const currentSelected=selectedIds();selected=new Set(currentSelected);
  const scroll=list.querySelector<HTMLElement>('[data-outstanding-list]')?.scrollTop??0;
  list.innerHTML=`<div class="capture-toolbar"><div class="panel-tabs" aria-label="Outstanding filter">${[['all','All'],['ready','Ready to log'],['attention','Needs attention']].map(([value,label])=>`<button type="button" data-filter="${value}" aria-pressed="${filter===value}">${label} <span class="count">${value==='all'?foods.length:foods.filter(food=>readiness(state,food).ready===(value==='ready')).length}</span></button>`).join('')}</div></div><div class="outstanding-bulk"><label class="inline"><input type="checkbox" data-select-visible ${visible.length&&visible.every(food=>selected.has(food.id))?'checked':''} ${!visible.length?'disabled':''}>Select visible (${visible.length})</label><span>${currentSelected.length} selected</span><button type="button" data-review-selection ${currentSelected.length?'':'disabled'}>Review logging</button></div><div class="capture-foods" data-outstanding-list></div><p class="muted outstanding-caption">All dates · only unlogged drafts. Completed foods stay available from their logged-entry links.</p>`;
  const grouped=list.querySelector<HTMLElement>('[data-outstanding-list]')!;
  const days=[...new Set(visible.map(food=>food.date))].sort((a,b)=>a-b);
  grouped.innerHTML=days.map(day=>`<section class="outstanding-date-group" aria-label="${dateText(day)}"><h2>${dateText(day)}</h2>${visible.filter(food=>food.date===day).map(item=>{
    const check=readiness(state,item);
    return`<article class="meal-log-card outstanding-card" data-outstanding-id="${esc(item.id)}"><div class="outstanding-item-heading"><label class="inline"><input type="checkbox" data-select-id="${item.id}" aria-label="Select ${esc(name(item))}" ${selected.has(item.id)?'checked':''}><strong>${esc(name(item))}</strong></label><span class="count">${check.ready?'Ready to log':'Needs attention'}</span></div><p class="muted">${esc(restaurant(item))} · ${esc(quantity(check.values))}${check.ready?` · ${Number(check.values.calories).toFixed(0)} kcal`:''}</p>${check.issues.length?`<p class="outstanding-issue">${esc(check.issues.join(' '))}</p>`:''}<div class="button-row"><button type="button" class="icon-button group-control summary-chevron" data-item-log="${item.id}" aria-label="Log ${esc(name(item))}" title="Add this food as a logged entry in Master">${loggingIcon(selectedIcon)}</button><button type="button" data-edit-item="${item.id}">Edit draft</button>${check.issues.some(issue=>issue.startsWith('Needs nutrition'))?`<button type="button" data-edit-nutrition>Open Ingredients</button>`:''}</div></article>`;
  }).join('')}</section>`).join('')||'<p class="muted">No outstanding drafts in this filter.</p>';
  grouped.scrollTop=scroll;
  list.querySelector<HTMLButtonElement>('[data-review-selection]')!.onclick=()=>openReview(selectedIds());
  list.querySelector<HTMLInputElement>('[data-select-visible]')!.onchange=event=>{
    const checked=(event.currentTarget as HTMLInputElement).checked;
    for(const item of visible)if(checked)selected.add(item.id);else selected.delete(item.id);
    drawOutstanding();
  };
  for(const checkbox of list.querySelectorAll<HTMLInputElement>('[data-select-id]'))checkbox.onchange=()=>{
    if(checkbox.checked)selected.add(checkbox.dataset.selectId!);else selected.delete(checkbox.dataset.selectId!);drawOutstanding();
  };
  for(const button of list.querySelectorAll<HTMLButtonElement>('[data-filter]'))button.onclick=()=>{filter=button.dataset.filter!;drawOutstanding();};
  for(const button of list.querySelectorAll<HTMLButtonElement>('[data-item-log]'))button.onclick=()=>openReview([button.dataset.itemLog!]);
  for(const button of list.querySelectorAll<HTMLButtonElement>('[data-edit-item]'))button.onclick=()=>editItem(button.dataset.editItem!);
  for(const button of list.querySelectorAll<HTMLButtonElement>('[data-edit-nutrition]'))button.onclick=()=>panel.showTab('ingredients');
}
function refresh(){
  draft.refresh();ingredients.refresh();panel.refresh();
  nativeList.hidden=view!=='day';list.hidden=view!=='outstanding';
  for(const control of dayBar.querySelectorAll<HTMLInputElement|HTMLButtonElement>('input,button')){
    if(control!==outstandingButton)control.disabled=view==='outstanding';
  }
  dateChoice.textContent=compactDate(captureData(state.book).selectedDate??demoDay);
  dateChoice.title=dateText(captureData(state.book).selectedDate??demoDay);
  outstandingButton.textContent=`Outstanding drafts (${outstanding(state).length})`;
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
  const headings=['Date','Food','Calories','Protein','Grams','Notes'];
  const values=state.logged.map(entry=>[dateText(entry.date),entry.values.food,entry.values.calories?Number(entry.values.calories).toFixed(1):'',entry.values.protein?Number(entry.values.protein).toFixed(1):'',entry.values.weight,entry.values.notes]);
  root.querySelector('[data-master-context]')!.innerHTML=`<tr><th>1</th>${headings.map(label=>`<td class="table-header">${label}</td>`).join('')}</tr>`+Array.from({length:Math.max(7,values.length)},(_,index)=>`<tr><th>${index+2}</th>${headings.map((_,column)=>`<td>${esc(values[index]?.[column])}</td>`).join('')}</tr>`).join('');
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
    else notice=simulateLog(state,[{draftId:entry.draftId,date:entry.date,target:entry.target}])[0].message;
  }
  persist();refresh();
});
refresh();
