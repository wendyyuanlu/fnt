import {dropdownArrowHtml} from './dropdown-ui';
import {mountIngredientPicker} from './ingredient-picker-ui';
import {excelDateText,parseDateInput} from './dates';
import {localToday} from './day-logging';
import {navigationIcon,toolbarIcon} from './icons';
import {addDraftFood,captureData,createFoodCaptureContext,ingredientKey,ingredientList,restaurantName,scaledDraft,splitDraftFood,updateDraftText,updateDraftValue,type DraftFood,type IngredientIdentity,type NutritionTarget} from './food-capture';
import type {Engine} from './formula';
import type {Workbook} from './model';
import type {MealField} from './meal-log';
import {rawValue} from './meal-fields';
import type {Patch} from './undo-history';
import type {createPhotoUI} from './photo-ui';
import {mountRestaurantField,restaurantFieldHtml,type RestaurantField} from './restaurant-ui';
import {mountFieldKeyboards} from './touch-keyboard';

export interface DraftPanelHost{
  book:()=>Workbook;engine:()=>Engine;
  write:(label:string,paths:Patch['path'][],change:()=>void)=>boolean;
  addIngredient:(id:string)=>boolean;
  linkIngredient:(id:string,ingredient:IngredientIdentity|undefined)=>boolean;
  historyState:()=>{undo:boolean;redo:boolean};
  loggingTarget:()=>NutritionTarget|undefined;
  dialog:(title:string,html:string,mount:(dialog:HTMLDialogElement)=>void)=>HTMLDialogElement;
  error:(error:unknown)=>void;
  photos?:ReturnType<typeof createPhotoUI>;
}
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const titles:Record<MealField,string>={food:'Food',calories:'Calories',protein:'Protein (g)',fat:'Fat (g)',carbs:'Carbs (g)',sugar:'Sugar (g)',sodium:'Sodium (mg)',weight:'Grams',amount:'Amount',unit:'Unit',notes:'Notes',raw:'Raw'};
const glyph=(name:string,svg:string,extra='')=>`<button type="button" class="icon-button" aria-label="${name}" title="${name}" ${extra}>${svg}</button>`;
export function mountDraftPanel(host:DraftPanelHost){
  const element=document.createElement('section'),controller=new AbortController(),popups:{dispose:()=>void}[]=[];
  element.className='capture-pane';element.setAttribute('aria-label','Draft foods');
  const keyboards=mountFieldKeyboards(element,host.error,controller.signal);
  element.innerHTML=`<div class="capture-day-bar"><button type="button" data-draft-today>Today</button>${glyph('Previous draft day',toolbarIcon('previous'))}${glyph('Next draft day',toolbarIcon('next'))}<label class="capture-date"><span class="sr-only">Draft date</span><input type="date" aria-label="Draft date" min="1900-01-01" max="9999-12-31"></label></div><div class="capture-foods"></div><p class="sr-only" role="status" data-draft-feedback></p><footer class="capture-footer">${glyph('+ Food',toolbarIcon('add-food'),'data-draft-add')}${glyph('Add restaurant',toolbarIcon('add-restaurant'),'data-draft-restaurant')}${host.photos?glyph('Add photo',toolbarIcon('camera'),'data-draft-photo'):''}<span class="panel-footer-controls">${glyph('Undo',toolbarIcon('undo'),'data-draft-history="undo"')}${glyph('Redo',toolbarIcon('redo'),'data-draft-history="redo"')}</span></footer>`;
  const list=element.querySelector<HTMLElement>('.capture-foods')!,date=element.querySelector<HTMLInputElement>('[type=date]')!;
  let shape='',page=0,frame=0;const pageSize=30,expanded=new Set<string>();
  let clipboard:(Pick<DraftFood,'mode'|'values'|'restaurant'|'restaurantText'|'ingredient'|'photos'>&{book:string})|undefined,feedback='';
  const photoPanels:{refresh:()=>void;dispose:()=>void}[]=[];
  const restaurantFields:RestaurantField[]=[],composing=new WeakSet<Element>();
  const data=()=>host.book().foodCapture;
  const currentDate=()=>data()?.selectedDate??localToday();
  const foodById=(id:string)=>{const food=data()?.foods.find(food=>food.id===id);if(!food)throw Error('This draft food no longer exists.');return food;};
  const foodPath=(id:string):Patch['path']=>{
    const index=data()?.foods.findIndex(food=>food.id===id)??-1;if(index<0)throw Error('This draft food no longer exists.');
    return['foodCapture','foods',index];
  };
  const save=(label:string,paths:Patch['path'][],change:()=>void)=>host.write(label,paths,change);
  const writeFood=(id:string,field:MealField,value:string)=>{
    const path=foodPath(id),paths=field==='food'?[[...path,'values','food'],[...path,'parts']]:field==='amount'||field==='unit'?[[...path,'values',field],[...path,'values','weight']]:[[...path,'values',field]];
    return save('Edit draft '+titles[field],paths,()=>updateDraftValue(foodById(id),field,value));
  };
  const chooseDate=(day:number)=>{
    if(save('Choose draft date',[['foodCapture','selectedDate']],()=>{captureData(host.book()).selectedDate=day;})){page=0;refresh();}
  };
  const focusRowAction=(id:string|undefined,selector:string)=>{
    const card=id?list.querySelector<HTMLElement>(`[data-draft-card="${id}"]`):null;
    const action=card?.querySelector<HTMLButtonElement>(selector+':not(:disabled)')??card?.querySelector<HTMLButtonElement>('.meal-log-row-actions button:not(:disabled)')??element.querySelector<HTMLButtonElement>('[data-draft-add]');
    card?.scrollIntoView({block:'nearest'});action?.focus({preventScroll:true});
  };
  const add=(after?:string,restaurant=false)=>{
    let id='';
    if(save('Add draft food',[['foodCapture','foods']],()=>{id=addDraftFood(host.book(),currentDate(),after,host.loggingTarget()).id;})){
      const foods=data()!.foods.filter(food=>food.date===currentDate());page=Math.floor(foods.findIndex(food=>food.id===id)/pageSize);refresh();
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
  const refresh=(incoming=false)=>{
    const foods=(data()?.foods??[]).filter(food=>food.date===currentDate());page=Math.min(page,Math.max(0,Math.ceil(foods.length/pageSize)-1));
    const visible=foods.slice(page*pageSize,(page+1)*pageSize),visibleById=new Map(visible.map(food=>[food.id,food]));
    const inherited=new Set(visible.filter((food,index)=>food.restaurant&&food.restaurant===foods[page*pageSize+index-1]?.restaurant).map(food=>food.id));
    const nextShape=JSON.stringify([currentDate(),page,visible.map(food=>[food.id,food.mode,food.ingredient])]);
    date.value=excelDateText(currentDate())??'';
    const history=host.historyState();
    for(const action of ['undo','redo'] as const)element.querySelector<HTMLButtonElement>(`[data-draft-history="${action}"]`)!.disabled=!history[action];
    if(nextShape!==shape){
      shape=nextShape;closePopups();for(const panel of photoPanels)panel.dispose();photoPanels.length=0;
      list.innerHTML=visible.map(food=>{
        const field=(name:MealField)=>{
          const attributes=`data-draft-field="${name}" aria-label="Draft ${titles[name]}" autocomplete="off" ${name==='unit'?'autocapitalize="off"':''}`;
          const input=name==='food'||name==='notes'?`<textarea ${attributes} rows="${name==='notes'?3:food.mode==='multi'?6:food.mode==='packaged'?2:3}" ${name==='food'&&food.ingredient?'readonly':''}></textarea>`:`<input ${attributes} inputmode="${name==='unit'?'text':'decimal'}">`;
          return`<label class="meal-log-field">${name==='notes'?'':`<span>${titles[name]}</span>`}<span class="meal-log-input">${input}</span></label>`;
        };
        const linked=!!food.ingredient;
        const ingredient=linked||food.mode==='ingredient'?'':`<label class="inline meal-log-ingredient"><input type="checkbox" data-draft-ingredient ${food.mode==='multi'?'disabled':''}>Add as ingredient</label>`;
        const notes=`<label class="inline"><input type="checkbox" data-draft-raw aria-label="Draft Raw">Raw</label><details class="meal-log-notes" data-draft-details="notes" ${expanded.has(food.id+':notes')?'open':''}><summary><span class="meal-log-macro-label"><span class="format-caret">${dropdownArrowHtml}</span>Notes</span></summary>${field('notes')}</details>`;
        return`<section class="meal-log-card" data-draft-card="${food.id}" aria-label="Draft food ${foods.indexOf(food)+1}"><div class="capture-restaurant">${restaurantFieldHtml()}<strong data-restaurant-heading ${inherited.has(food.id)?'':'hidden'}></strong></div><div class="panel-tabs capture-mode-tabs" role="tablist" aria-label="Food draft type">${([['single','Single'],['multi','Multi'],['packaged','Pre-packaged'],['ingredient','Ingredient']] as const).map(([mode,label])=>`<button type="button" role="tab" data-draft-mode="${mode}" aria-selected="${food.mode===mode}" tabindex="${food.mode===mode?0:-1}">${label}</button>`).join('')}</div>${food.mode==='ingredient'?`<div class="button-row"><input class="dropdown-field" data-ingredient-picker aria-label="Choose draft Ingredient" readonly>${linked?glyph('Unlink Ingredient',toolbarIcon('unlink'),'data-unlink-ingredient'):''}</div>`:field('food')}${food.mode==='multi'?'<div class="button-row"><button type="button" data-draft-split>Break into single item</button></div>':''}<div data-draft-photos></div><p class="muted" data-draft-diagnostic role="status"></p><details class="meal-log-macros" data-draft-details="macros" ${expanded.has(food.id+':macros')?'open':''}><summary><span class="meal-log-macro-label"><span class="format-caret">${dropdownArrowHtml}</span>Macros</span></summary><div class="meal-log-fields">${(['calories','protein','fat','carbs','sugar','sodium'] as const).map(field).join('')}</div></details>${food.mode!=='multi'?`<div class="meal-log-fields">${(['weight','amount','unit'] as const).map(field).join('')}</div>`:''}${food.mode==='packaged'||food.mode==='single'?ingredient+notes:notes+ingredient}<div class="meal-log-row-actions">${glyph('Move draft food up',navigationIcon('up'),'data-draft-move="-1"')}${glyph('Move draft food down',navigationIcon('down'),'data-draft-move="1"')}${glyph('+ Food',toolbarIcon('add-food'),'data-draft-insert')}${glyph('Copy draft food',toolbarIcon('copy'),'data-draft-copy')}${glyph('Paste draft food',toolbarIcon('paste'),'data-draft-paste')}${glyph('Delete draft food',toolbarIcon('trash'),'data-draft-delete')}</div></section>`;
      }).join('')||'<p class="muted">No draft foods for this day. Use + Food to add a note without creating Master rows.</p>';
      if(foods.length>pageSize)list.insertAdjacentHTML('beforeend',`<div class="button-row"><button type="button" data-draft-page="-1" ${page===0?'disabled':''}>Previous foods</button><span>${page*pageSize+1}–${Math.min(foods.length,(page+1)*pageSize)} of ${foods.length}</span><button type="button" data-draft-page="1" ${(page+1)*pageSize>=foods.length?'disabled':''}>Next foods</button></div>`);
      for(const card of list.querySelectorAll<HTMLElement>('[data-draft-card]')){
        const food=visibleById.get(card.dataset.draftCard!)!;wirePickers(card,food);
        if(host.photos){
          const photos=host.photos.strip(()=>({book:host.book().id,date:foodById(food.id).date,target:{kind:'draft',id:food.id}}),()=>foodById(food.id).photos);
          card.querySelector('[data-draft-photos]')!.append(photos.element);photoPanels.push(photos);
        }
        for(const details of card.querySelectorAll<HTMLDetailsElement>('[data-draft-details]'))details.ontoggle=()=>{const key=food.id+':'+details.dataset.draftDetails;if(details.open)expanded.add(key);else expanded.delete(key);};
      }
      if(host.photos&&(page+1)*pageSize>=foods.length){
        const photos=host.photos.strip(()=>({book:host.book().id,date:currentDate()}),()=>{
          const capture=data(),candidates=capture?.photos.filter(photo=>photo.date===currentDate())??[];if(!candidates.length)return[];
          const attached=new Set([...(capture?.foods.flatMap(food=>food.photos)??[]),...Object.values(capture?.ingredientDetails??{}).flatMap(details=>details.photos)]);
          return candidates.filter(photo=>!attached.has(photo.id)).map(photo=>photo.id);
        },false,12);
        list.append(photos.element);photoPanels.push(photos);
      }
    }
    for(const panel of photoPanels)panel.refresh();
    for(const field of restaurantFields)field.refresh(false,incoming);
    const context=createFoodCaptureContext(host.book(),host.engine());
    for(const [index,card] of [...list.querySelectorAll<HTMLElement>('[data-draft-card]')].entries()){
      const food=visibleById.get(card.dataset.draftCard!)!;
      const raw=card.querySelector<HTMLInputElement>('[data-draft-raw]')!;
      if(incoming||raw!==document.activeElement)raw.checked=rawValue(food.values.raw);
      const restaurantInput=card.querySelector<HTMLInputElement>('[data-restaurant-input]')!,heading=card.querySelector<HTMLElement>('[data-restaurant-heading]')!;
      const restaurantLabel=restaurantInput.closest('label')!,grouped=inherited.has(food.id),unlink=card.querySelector<HTMLButtonElement>('[data-unlink-restaurant]')!,hideUnlink=!restaurantInput.value.trim();
      if(restaurantLabel.hidden!==grouped)restaurantLabel.hidden=grouped;if(heading.hidden===grouped)heading.hidden=!grouped;
      if(heading.textContent!==restaurantInput.value)heading.textContent=restaurantInput.value;
      if(unlink.hidden!==hideUnlink)unlink.hidden=hideUnlink;
      const at=page*pageSize+index;
      for(const [selector,disabled]of [['[data-draft-move="-1"]',at===0],['[data-draft-move="1"]',at===foods.length-1],['[data-draft-paste]',!clipboard||clipboard.book!==host.book().id]] as const){
        const button=card.querySelector<HTMLButtonElement>(selector)!;if(button.disabled!==disabled)button.disabled=disabled;
      }
      const resolved=resolveFood(food,context);
      const diagnostic=card.querySelector<HTMLElement>('[data-draft-diagnostic]')!,message=resolved.issue??(resolved.missing.length?'Needs nutrition':'');
      if(diagnostic.textContent!==message)diagnostic.textContent=message;
      for(const input of card.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('[data-draft-field]')){
        const field=input.dataset.draftField as MealField;
        if(incoming||input!==document.activeElement)input.value=resolved.values[field]??'';
        input.classList.toggle('calculated',!!food.ingredient&&!food.values[field]?.trim()&&!!resolved.values[field]?.trim());
      }
      const ingredient=card.querySelector<HTMLInputElement>('[data-ingredient-picker]');
      const label=food.ingredient?resolved.values.food||'Linked Ingredient':'Choose Ingredient';
      if(ingredient&&ingredient.value!==label)ingredient.value=label;
    }
    const status=element.querySelector<HTMLElement>('[data-draft-feedback]')!;if(status.textContent!==feedback)status.textContent=feedback;
    keyboards.refresh();
  };
  const incomingEditor=(input:HTMLInputElement|HTMLTextAreaElement):(()=>void)|undefined=>{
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
    return()=>{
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
  element.addEventListener('change',event=>{
    const input=event.target;if(!(input instanceof HTMLInputElement))return;
    const id=input.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard;
    try{
      if(input===date){const day=parseDateInput(date.value);if(typeof day!=='number')throw Error('Choose a valid draft date.');chooseDate(day);}
      else if(id&&input.hasAttribute('data-draft-ingredient')){if(host.addIngredient(id)){shape='';refresh();}input.checked=false;}
      else if(id&&input.hasAttribute('data-draft-raw')){if(writeFood(id,'raw',input.checked?'TRUE':'FALSE'))refresh();}
    }catch(error){host.error(error);}
  },{signal:controller.signal});
  element.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('button'):null;
    if(!button||button.disabled)return;
    const id=button.closest<HTMLElement>('[data-draft-card]')?.dataset.draftCard;
    try{
      if(button.hasAttribute('data-draft-add'))add();
      else if(button.hasAttribute('data-draft-photo')){
        page=Math.max(0,Math.ceil((data()?.foods.filter(food=>food.date===currentDate()).length??0)/pageSize)-1);refresh();
        host.photos?.capture({book:host.book().id,date:currentDate()},true);
      }
      else if(button.hasAttribute('data-draft-today'))chooseDate(localToday());
      else if(button.getAttribute('aria-label')==='Previous draft day')chooseDate(currentDate()-1);
      else if(button.getAttribute('aria-label')==='Next draft day')chooseDate(currentDate()+1);
      else if(button.hasAttribute('data-draft-restaurant'))add(undefined,true);
      else if(button.dataset.draftPage){page+=Number(button.dataset.draftPage);refresh();list.scrollTop=0;}
      else if(id){
        const path=foodPath(id);
        if(button.dataset.draftMode){
          const mode=button.dataset.draftMode as DraftFood['mode'];
          if(foodById(id).mode===mode||save('Change draft mode',[[...path,'mode']],()=>{foodById(id).mode=mode;})){
            refresh();if(mode==='ingredient')element.querySelector<HTMLInputElement>(`[data-draft-card="${id}"] [data-ingredient-picker]`)?.click();
          }
        }
        else if(button.hasAttribute('data-unlink-ingredient')){if(host.linkIngredient(id,undefined)){shape='';refresh();}}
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
          host.dialog('Break into single item',`<p>Selected lines move into Single foods below this Multi food. Unselected lines stay here.</p><div><label class="inline"><input type="checkbox" data-select-all checked>Select all</label></div>${lines.map(line=>`<div><label class="inline"><input type="checkbox" data-draft-line value="${line.index}" checked><span class="capture-original">${esc(line.text)}</span></label></div>`).join('')}<div class="button-row"><button type="button" data-confirm>Turn into single item</button></div>`,dialog=>{
            const all=dialog.querySelector<HTMLInputElement>('[data-select-all]')!,choices=[...dialog.querySelectorAll<HTMLInputElement>('[data-draft-line]')],confirm=dialog.querySelector<HTMLButtonElement>('[data-confirm]')!;
            const update=()=>{const count=choices.filter(choice=>choice.checked).length;all.checked=count===choices.length;all.indeterminate=count>0&&count<choices.length;confirm.disabled=!count;};
            all.onchange=()=>{for(const choice of choices)choice.checked=all.checked;update();};
            for(const choice of choices)choice.onchange=update;
            confirm.onclick=()=>{
              try{
                let first:string|undefined;
                if(save('Break draft into single items',[['foodCapture','foods']],()=>{first=splitDraftFood(host.book(),id,text,choices.filter(choice=>choice.checked).map(choice=>Number(choice.value)))[0]?.id;})){
                  dialog.close();page=Math.max(0,Math.floor((data()!.foods.filter(food=>food.date===currentDate()).findIndex(food=>food.id===first))/pageSize));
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
              const foods=data()!.foods.filter(food=>food.date===currentDate()),at=foods.findIndex(food=>food.id===id),next=foods[at+1]??foods[at-1];
              if(save('Delete draft food',[['foodCapture','foods']],()=>{captureData(host.book()).foods=captureData(host.book()).foods.filter(food=>food.id!==id);})){dialog.close();refresh();focusRowAction(next?.id,'[data-draft-delete]');}
            };
          });
        }else if(button.dataset.draftMove){
          const foods=data()!.foods.filter(food=>food.date===currentDate()),at=foods.findIndex(food=>food.id===id),other=foods[at+Number(button.dataset.draftMove)];
          if(other&&save('Move draft food',[['foodCapture','foods']],()=>{const all=captureData(host.book()).foods,a=all.findIndex(food=>food.id===id),b=all.findIndex(food=>food.id===other.id);[all[a],all[b]]=[all[b],all[a]];})){
            page=Math.floor(foods.findIndex(food=>food.id===other.id)/pageSize);refresh();focusRowAction(id,`[data-draft-move="${button.dataset.draftMove}"]`);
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
  refresh();return{element,refresh,incomingEditor,dispose:()=>{cancelAnimationFrame(frame);closePopups();for(const panel of photoPanels)panel.dispose();controller.abort();}};
}
