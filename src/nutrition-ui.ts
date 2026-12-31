import {appendNutritionIngredient,availableFoodDays,captureData,chooseNutritionTemplate,setNutritionPhotoAttachment,ensureNutritionFlow,missingNutrition,missingNutritionReference,nutritionFlow,nutritionFlowPath,nutritionTypeUpdates,nutrients,refreshNutritionPrompt,saveNameVersion,type NutritionFlow,type NutritionItem,type NutritionRequestItem,type NutritionFreeformInputs,type NutritionTarget} from './food-capture';
import {isPendingNutritionItem,nutritionItemInDays} from './nutrition-request-items';
import {mountIngredientPicker} from './ingredient-picker-ui';
import {displayPanelDate,excelDateText,parseDateInput} from './dates';
import {panelDateInput,renderPanelDateControl} from './panel-date-ui';
import type {Engine} from './formula';
import type {Workbook} from './model';
import type {Patch} from './undo-history';
import {mountConverterPanel,type ConverterPanelHost} from './nutrition-converter-ui';
import {generateMissingNutritionRequest,nutritionResponseRequest} from './nutrition-requests';
import {toolbarIcon} from './icons';
import {createPanelContainer,panelHeaderHtml,panelBodyHtml,panelFooterHtml} from './panel-ui';
import {disclosureHeader,dropdownArrowHtml,dropdownOptionsKey,mountDropdownField,mountDropdownOptions,mountDropdownPopup} from './dropdown-ui';
import defaultNutritionPrompt from './nutrition-prompt.txt?raw';
import defaultPhotoAttachment from './nutrition-attach-photo-prompt.txt?raw';
import photoNutritionPrompt from './nutrition-photos-prompt.txt?raw';
import {nutritionFieldText,nutritionMetadata} from './display-values';
import './nutrition-ui.css';
import {snapshotControls,guardSnapshotEvents} from './snapshot-controls';
import {editNutritionNameLine,ensureNameLineIds,nutritionNameLines} from './nutrition-names';
import {newNutritionFreeformInputs,nutritionFreeformText,validateNutritionFreeformInputs} from './nutrition-freeform-inputs';
import {NutritionFreeformEdit} from './nutrition-freeform-edit';
import {restoreTextSelection,textInputState} from './text-input-history';
import type {TextEditState} from './text-edit-groups';
import type {NutritionSavedTemplate,NutritionTemplateHost,NutritionTemplateSource} from './nutrition-template-library';
import {sameTemplateDestination,validateNutritionTemplateSelection,type NutritionTemplateSelection} from './nutrition-template-selection';
import {mealLogNotesHtml} from './meal-log-ui';
import {mountNutritionPromptParts} from './nutrition-prompt-ui';

export interface NutritionPanelHost{
  snapshot?:true;
  flow?:NutritionFlow;
  book:()=>Workbook;engine:()=>Engine;sourceVersion:()=>number;
  converter:ConverterPanelHost;
  templates?:NutritionTemplateHost;
  attachmentTemplates?:NutritionTemplateHost;
  confirmPresetUpgrade?:(accept:()=>void)=>void;
  confirmAttachmentUpgrade?:(accept:()=>void)=>void;
  confirmMissingUpgrade?:(accept:()=>void)=>void;
  showFlow?:(flow:NutritionFlow)=>void;
  write:(label:string,paths:Patch['path'][],change:()=>void)=>boolean;
  days:(days:number[])=>boolean;checkNew:()=>void;generate:(options?:{master?:NutritionTarget})=>Promise<void>;flush:()=>Promise<void>;reset:()=>void;back:()=>void;
  close:()=>void;exportNames:()=>void;importNames:(file:File)=>Promise<void>;versions:()=>void;saveNames:()=>Promise<void>;error:(error:unknown)=>void;
}
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
export function mountNutritionPanel(host:NutritionPanelHost){
  const flow=host.flow??'master',path=(...tail:Patch['path'])=>nutritionFlowPath(flow,...tail);
  if((host.converter.flow??'master')!==flow)throw Error('The nutrition builder and converter must use the same flow.');
  const element=createPanelContainer('Nutrition builder'),controller=new AbortController();
  element.dataset.nutritionFlow=flow;
  if(host.snapshot)guardSnapshotEvents(element,controller.signal);
  element.innerHTML=`${panelHeaderHtml(`${flow!=='master'?'':'<button type="button" data-action="back">Back</button>'}<nav class="panel-tabs" aria-label="Nutrition workflow"><button type="button" data-workflow="builder" aria-pressed="true">Get nutrition</button><button type="button" data-workflow="converter" aria-pressed="false">Import table</button></nav>`,{kind:'workflow',close:{label:'Close nutrition',action:'close'}})}
    <section data-converter hidden></section>
    ${panelBodyHtml(`
      <details class="dropdown-section" data-items>${disclosureHeader('Select',undefined,{checkboxHtml:'<input type="checkbox" data-select-all aria-label="Select all nutrition items">',countHtml:'<span data-selection-count></span>'})}
        <div data-item-list>
          <div data-item-section="ingredient"></div>
          <div class="button-row" data-ingredient-add-row><input class="calculated" data-add-ingredient aria-label="Add ingredient to nutrition list" value="Add ingredient"></div>
          <label class="inline nutrition-default-reference"><input type="checkbox" data-100g>Set 100g for missing reference servings</label>
          <div class="nutrition-day-bar"><div class="panel-tabs capture-mode-tabs" role="group" aria-label="Nutrition day mode"><button type="button" data-day-mode="single">Single day</button><button type="button" data-day-mode="multi">Multi days</button></div><button type="button" class="dropdown-field" data-day-picker aria-label="Choose nutrition dates"></button></div>
          <div data-item-section="draft"></div><div data-item-section="logged"></div>
        </div>
      </details>
      <details class="dropdown-section" data-freeform>${disclosureHeader('Add freeform',undefined,flow==='meals'?undefined:{checkboxHtml:'<input type="checkbox" data-freeform-all aria-label="Include all freeform items">'})}
        <div class="meal-log-field">${flow==='meals'?'':'<label class="inline"><input type="checkbox" data-freeform-selected="ingredients" aria-label="Include freeform Ingredients">Ingredients</label>'}<textarea rows="5" maxlength="1000000" aria-label="Freeform Ingredients" data-freeform-lines="ingredients"></textarea></div>
        ${flow==='meals'?'':`<div class="button-row" role="group" aria-label="Ingredient reference">
          <div class="button-row">
            <label class="inline"><input type="radio" name="${flow}-freeform-reference" value="grams" aria-label="Use grams" data-freeform-mode></label>
            <label class="meal-log-field"><input type="text" maxlength="1000000" aria-label="Grams reference" data-freeform-reference="grams"></label>
          </div>
          <div class="button-row">
            <label class="inline"><input type="radio" name="${flow}-freeform-reference" value="quantity" aria-label="Use quantity" data-freeform-mode></label>
            <label class="meal-log-field"><input type="text" maxlength="1000000" aria-label="Quantity reference" data-freeform-reference="quantity"></label>
          </div>
        </div>
        <p class="muted">Quantity references ask Gemini to put the calculated serving weight in the Grams column.</p>`}
        ${flow!=='master'?'':'<div class="meal-log-field"><label class="inline"><input type="checkbox" data-freeform-selected="dishes" aria-label="Include freeform dishes">Dishes (Master table only)</label><textarea rows="8" maxlength="1000000" aria-label="Freeform dated dishes" data-freeform-lines="dishes"></textarea></div>'}
      </details>
      <p class="muted" role="status" data-prompt-issue></p>
      <details class="dropdown-section" data-prompt><summary class="dropdown-section-header nutrition-prompt-heading"><span class="meal-log-macro-label"><span class="format-caret">${dropdownArrowHtml}</span>Prompt</span><span class="button-row"><label class="meal-log-field"><input class="calculated" data-template-picker aria-label="Nutrition template"></label>${flow==='meals'?'':'<button type="button" data-action="review" data-review-names aria-pressed="false">Review dish names</button>'}</span></summary>
        <label class="inline" data-attach-photo-row><input type="checkbox" data-attach-photo>Attach food photo</label>
        <label class="inline" data-attach-nutrition-photo-row><input type="checkbox" data-attach-nutrition-photo>Attach nutrition photo</label>
        <label class="inline" data-photo-freeform-row hidden><input type="checkbox" data-photo-freeform>Include freeform text</label>
        <p class="muted" data-photo-freeform-help hidden>Label photos with the generated Item IDs. Only selected freeform items are requested; their dates and destinations stay linked.</p>
        <details class="dropdown-section" data-attachment-template hidden>${disclosureHeader('Edit photo attachment template')}
          <label class="meal-log-field"><input class="calculated" data-template-picker aria-label="Photo attachment template"></label>
          ${host.attachmentTemplates?`<div class="button-row"><button type="button" data-template-action="load">Load saved templates</button><button type="button" data-template-action="update" disabled>Save changes to selected template</button><button type="button" data-template-action="create" disabled>Save as new template</button></div><p class="muted" role="status" data-template-status></p>`:''}
          <label class="meal-log-field"><span>Photo attachment prompt</span><textarea rows="12" maxlength="1000000" aria-label="Photo attachment prompt" data-attachment-input></textarea></label>
        </details>
        <div data-name-review hidden></div>
        <label class="meal-log-field"><textarea rows="14" aria-label="Generated nutrition prompt" readonly data-prompt-text></textarea></label><p class="muted" data-copy-status role="status"></p>
      </details>
      <details class="dropdown-section" data-template>${disclosureHeader('Edit prompt template')}
        ${host.templates?`<div class="button-row"><button type="button" data-template-action="load">Load saved templates</button><button type="button" data-template-action="update" disabled>Save changes to selected template</button><button type="button" data-template-action="create" disabled>Save as new template</button></div>
        <p class="muted" role="status" data-template-status></p>`:''}
        <label class="meal-log-field"><span>Prompt template</span><textarea rows="12" aria-label="Prompt template" data-template-input></textarea></label>
      </details>
    `,{attributes:'data-builder'})}
    ${panelFooterHtml('<button type="button" class="icon-button" data-action="generate">Generate prompt</button><button type="button" data-action="copy" disabled>Copy prompt</button><button type="button" data-action="gemini">Open Gemini</button><button type="button" data-action="save-names" hidden>Save modified names</button><button type="button" data-action="new">Check for new food</button><span class="panel-footer-controls"><button type="button" data-action="reset">Reset batch</button></span>',{kind:'workflow'})}`;
  if(flow==='ingredients'){
    element.querySelector('[data-action="new"]')!.textContent='Check for new ingredients';
  }
  if(flow==='meals')element.querySelector<HTMLElement>('[data-action="new"]')!.hidden=true;
  for(const [action,icon,label]of [['back','previous','Back'],['reset','trash','Reset batch'],['generate','generate-prompt','Generate prompt'],['copy','copy','Copy prompt'],['gemini','gemini','Open Gemini']] as const){
    const button=element.querySelector<HTMLButtonElement>(`[data-action="${action}"]`);if(!button)continue;button.classList.add('icon-button');button.setAttribute('aria-label',label);button.title=label;button.innerHTML=toolbarIcon(icon);
  }
  let converter:ReturnType<typeof mountConverterPanel>|undefined,refreshingConverter=false;
  const converterRoot=element.querySelector<HTMLElement>('[data-converter]')!;
  const converterPanel=()=>{
    if(converter)return converter;
    converter=mountConverterPanel({...host.converter,generateMissing:async review=>{
    await host.flush();
    const book=host.book(),version=host.sourceVersion();
    const request=nutritionResponseRequest(book,review.batch);
    if(!request)throw Error('The original nutrition request is no longer available.');
    const origin=request.scope??'master',ownerPath=(...tail:Patch['path'])=>nutritionFlowPath(origin,...tail);
    if(origin!==flow&&!host.showFlow)throw Error('Open the original Get nutrition panel before generating its missing items.');
    const accept=()=>{
      try{
        if(host.book()!==book||host.sourceVersion()!==version)throw Error('The nutrition review changed. Generate from its current missing items.');
        const paths=[ownerPath('builder'),ownerPath('builderRequest'),ownerPath('converter'),ownerPath('requestHistory'),ownerPath('templateSelection'),...(origin!==flow?[path('converter'),path('requestHistory')]:[])];
        if(!host.write('Generate missing nutrition items',paths,()=>generateMissingNutritionRequest(book,review,flow)))throw Error('The missing-item prompt could not be saved.');
        if(origin!==flow)host.showFlow!(origin);else refresh();
      }catch(error){host.error(error);}
    };
    if(nutritionFlow(book,origin)?.templateSelection?.followup!==1){
      if(!host.confirmMissingUpgrade)throw Error('Update every Fnt client before creating a missing-item follow-up prompt.');
      host.confirmMissingUpgrade(accept);
    }else accept();
    }});
    converterRoot.classList.remove('capture-notice');converterRoot.classList.add('capture-pane');converterRoot.replaceChildren(converter.element);
    return converter;
  };
  const builder=element.querySelector<HTMLElement>('[data-builder]')!,list=element.querySelector<HTMLElement>('[data-item-list]')!;
  const kinds=['ingredient','draft','logged'] as const,pages=new Map<string,number>(),openGroups=new Map<string,boolean>(),groups=new Map<string,NutritionRequestItem[]>();
  const sectionKind=(item:NutritionRequestItem):typeof kinds[number]=>item.kind==='ingredient'||item.kind==='meal'||item.kind==='pending-ingredient'||item.kind==='pending-meal'?'ingredient':item.kind==='pending-dish'?'draft':item.kind;
  const nameLineValues=new WeakMap<HTMLInputElement,string>();
  let restaurantGroups:{id:string;members:string[];editable:boolean}[]=[],restaurantBatch='',restaurantMembers:string[]=[];
  const dayTrigger=element.querySelector<HTMLButtonElement>('[data-day-picker]')!;
  let shape='',dayKey='',reviewBatch='',savingNames=false,savingFreeform=false,days:number[]=[],frame=0,copiedPrompt:string|undefined,snapshotWorkflow:string|undefined;
  const snapshotDisclosures=new Map<string,boolean>();
  const current=()=>{const batch=nutritionFlow(host.book(),flow)?.builder;if(!batch)throw Error('This nutrition batch no longer exists. Reopen Get nutrition to start a batch.');if((batch.scope??'master')!==flow)throw Error('This nutrition batch belongs to a different flow.');return batch;};
  const promptParts=mountNutritionPromptParts(element,{read:()=>{
    const batch=current();
    if(!batch.generated||!batch.prompt||batch.promptIssue||!validateSavedPrompt(true))throw Error('Generate a valid current prompt before splitting or copying.');
    return{prompt:batch.prompt,batch:batch.id};
  },error:host.error,signal:controller.signal});
  type RawField='ingredients'|'dishes';
  type RawContext={book:Workbook;batch:ReturnType<typeof current>;inputs:NutritionFreeformInputs;version:number;revision:number};
  let defaultInputs=newNutritionFreeformInputs(flow),rawOwner=host.book(),lastRaw=nutritionFlow(host.book(),flow)?.freeform,rawWriting=false,navigationEpoch=0;
  let rawDisclosureOpen:boolean|undefined,rawDisclosureBatch:ReturnType<typeof current>|undefined;
  const rawInputs=()=>nutritionFlow(host.book(),flow)?.freeform??defaultInputs;
  const rawContext=():RawContext=>({book:host.book(),batch:current(),inputs:rawInputs(),version:host.sourceVersion(),revision:host.book().revision});
  const assertRawContext=(saved:RawContext)=>{
    if(controller.signal.aborted||host.book()!==saved.book||current()!==saved.batch||rawInputs()!==saved.inputs||host.sourceVersion()!==saved.version||host.book().revision!==saved.revision)throw Error('The nutrition inputs changed while this edit was active. No new inputs were saved.');
  };
  const writeRaw=(saved:RawContext,label:string,tail:Patch['path'],change:(inputs:NutritionFreeformInputs)=>void)=>{
    assertRawContext(saved);
    const prospective={...saved.inputs,ingredients:{...saved.inputs.ingredients},dishes:{...saved.inputs.dishes}};
    change(prospective);validateNutritionFreeformInputs(prospective);
    const exists=nutritionFlow(saved.book,flow)?.freeform!==undefined;
    rawWriting=true;
    try{
      const written=host.write(label,[exists?path('freeform',...tail):path('freeform')],()=>{
        assertRawContext(saved);
        if(exists)change(saved.inputs);else ensureNutritionFlow(saved.book,flow).freeform=prospective;
      });
      if(written)lastRaw=nutritionFlow(host.book(),flow)?.freeform;
      return written;
    }finally{rawWriting=false;}
  };
  type RawBinding={field:RawField;journal:NutritionFreeformEdit;before?:TextEditState;scope?:RawContext;last:TextEditState};
  const rawBindings=new Map<HTMLTextAreaElement,RawBinding>();
  const referenceValues=new WeakMap<HTMLInputElement,string>();
  const referenceScopes=new WeakMap<HTMLInputElement,RawContext>(),referenceComposing=new Set<HTMLInputElement>();
  const notesValues=new WeakMap<HTMLTextAreaElement,string>(),notesScopes=new WeakMap<HTMLTextAreaElement,RawContext>(),notesComposing=new Set<HTMLTextAreaElement>(),rejectedNotes=new Set<HTMLTextAreaElement>();
  const prepareToLeave=()=>{
    if(referenceComposing.size||notesComposing.size||[...rawBindings.values()].some(binding=>binding.journal.composing)){host.error(Error('Finish the active text composition before leaving these nutrition inputs.'));return false;}
    if(rejectedNotes.size){host.error(Error('The unsaved Meals notes remain in their fields. Copy them, then undo those field edits before reopening the current items.'));return false;}
    return true;
  };
  window.addEventListener('beforeunload',event=>{if(notesComposing.size||rejectedNotes.size){event.preventDefault();event.returnValue='';}},{signal:controller.signal});
  const syncRawInputs=()=>{
    if(rawWriting)return;
    const stored=nutritionFlow(host.book(),flow)?.freeform;
    if(rawOwner!==host.book()||lastRaw!==undefined&&stored===undefined){
      rawOwner=host.book();defaultInputs=newNutritionFreeformInputs(flow);
      rawDisclosureOpen=undefined;
      for(const binding of rawBindings.values()){if(!binding.journal.composing){binding.journal.reset();delete binding.before;delete binding.scope;}}
    }
    lastRaw=stored;
    const inputs=rawInputs();validateNutritionFreeformInputs(inputs);
    for(const [input,binding]of rawBindings){
      if(binding.journal.composing)continue;
      const text=nutritionFreeformText(inputs[binding.field].lines);
      if(input.value!==text||!binding.journal.matches(inputs[binding.field].lines)){input.value=text;binding.journal.reset();delete binding.before;delete binding.scope;}
      binding.last=textInputState(input);
    }
    for(const input of element.querySelectorAll<HTMLInputElement>('[data-freeform-reference]')){
      if(referenceComposing.has(input))continue;
      const field=input.dataset.freeformReference;
      if(field!=='grams'&&field!=='quantity')throw Error('Invalid freeform reference field.');
      if(input!==document.activeElement)input.value=inputs.ingredients[field];
      if(input.value===inputs.ingredients[field])referenceValues.set(input,input.value);
    }
    for(const input of element.querySelectorAll<HTMLInputElement>('[data-freeform-mode]'))input.checked=input.value===inputs.ingredients.mode;
    const fields=flow!=='master'?['ingredients'] as const:['ingredients','dishes'] as const;
    for(const input of element.querySelectorAll<HTMLInputElement>('[data-freeform-selected]')){
      const field=input.dataset.freeformSelected;
      if(field!=='ingredients'&&field!=='dishes')throw Error('Invalid freeform selection field.');
      input.checked=inputs[field].selected!==false;
    }
    const all=element.querySelector<HTMLInputElement>('[data-freeform-all]'),selected=fields.filter(field=>inputs[field].selected!==false).length;
    if(all){all.checked=selected===fields.length;all.indeterminate=selected>0&&selected<fields.length;}
    const details=element.querySelector<HTMLDetailsElement>('[data-freeform]')!,open=host.snapshot?(snapshotDisclosures.get('freeform')??inputs.open):inputs.open;
    if(rawDisclosureBatch!==current()){rawDisclosureBatch=current();rawDisclosureOpen=undefined;}
    // Native toggle persistence is asynchronous; an unchanged model must not undo the DOM action.
    if(rawDisclosureOpen!==open){rawDisclosureOpen=open;if(details.open!==open)details.open=open;}
  };
  const eligible=nutritionItemInDays;
  const reviewing=(batch=current())=>flow!=='meals'&&batch.reviewNames;
  const shown=(batch=current(),days=new Set(batch.days))=>batch.items.filter(item=>(reviewing(batch)||!isPendingNutritionItem(item))&&eligible(item,days)&&
    (item.kind==='meal'||isPendingNutritionItem(item)||item.missing.length>0||item.selected||item.addedToChecklist)&&(!reviewing(batch)||item.selected));
  const unmappedNames=(batch=current())=>{
    const days=new Set(batch.days);
    return batch.items.flatMap((item,index)=>item.selected&&eligible(item,days)&&item.nameLineIds===undefined?[{item,index}]:[]);
  };
  const reviewLines=(item:NutritionRequestItem):{id:string|undefined;name:string}[]=>{
    if(item.nameLineIds!==undefined)return nutritionNameLines(item);
    return item.name.split(/\r\n|\r|\n/).map(name=>({id:undefined,name}));
  };
  const availableDays=()=>[...new Set([...days,...current().days])].sort((a,b)=>b-a);
  const datePopup=mountDropdownPopup(dayTrigger,'Nutrition dates',(panel,position,close,popup)=>{
    const batchId=current().id,book=host.book(),available=availableDays(),
      needed=new Set(availableFoodDays(book,host.engine(),true)),
      calendar=panelDateInput('Nutrition calendar',current().days[0]),all=document.createElement('button'),options=document.createElement('div'),filter=document.createElement('div');
    calendar.min=excelDateText(available.at(-1)!)??'';calendar.max=excelDateText(available[0])??'';
    all.type='button';all.textContent='All available days';filter.className='button-row';panel.replaceChildren(calendar,filter,options);
    let needs=true,query='',version=host.sourceVersion(),dispose:(()=>void)|undefined;
    const filteredDays=()=>available.filter(day=>(!needs||needed.has(day))&&displayPanelDate(day)!.toLowerCase().includes(query.toLowerCase()));
    const assertCurrent=()=>{
      if(host.book()!==book||current().id!==batchId||host.sourceVersion()!==version)throw Error('The nutrition source changed. Reopen the date picker.');
    };
    const updateSelection=()=>{const selected=new Set(current().days);for(const option of options.querySelectorAll<HTMLButtonElement>('[data-nutrition-day]'))option.setAttribute('aria-selected',String(selected.has(Number(option.dataset.nutritionDay))));};
    const choose=(day:number,toggle:boolean)=>{
      try{
        assertCurrent();
        if(!filteredDays().includes(day))throw Error('Choose a day matching the current nutrition filter.');
        const batch=current(),selected=batch.multiDay?[...new Set([...batch.days.filter(value=>value!==day),...(!toggle||!batch.days.includes(day)?[day]:[])])]:[day];
        if(host.days(selected)){version=host.sourceVersion();refresh();updateSelection();if(!current().multiDay)close();}
      }catch(error){host.error(error);}
    };
    const draw=()=>{
      dispose?.();filter.replaceChildren();
      for(const [label,value]of [['All',false],['Needs nutrition',true]] as const){
        const button=document.createElement('button');button.type='button';button.textContent=label;
        button.setAttribute('aria-pressed',String(needs===value));button.onclick=()=>{needs=value;draw();};filter.append(button);
      }
      const view=mountDropdownOptions(options,{choices:available.filter(day=>!needs||needed.has(day)),name:'Nutrition dates',searchLabel:'Search nutrition dates',initialQuery:query,value:day=>displayPanelDate(day)!,selected:day=>current().days.includes(day),choose:day=>choose(day,true),position,renderOption:(button,day)=>{button.dataset.nutritionDay=String(day);}});
      view.search.after(all);
      const updateAll=()=>{query=view.search.value;all.disabled=!filteredDays().length;};
      view.search.addEventListener('input',updateAll);updateAll();
      dispose=()=>{view.search.removeEventListener('input',updateAll);view.dispose();};
      popup.onkeydown=event=>dropdownOptionsKey(event,view.search,view.list);
      position();view.search.focus({preventScroll:true});
    };
    calendar.onchange=()=>{const day=parseDateInput(calendar.value);if(day===undefined){host.error(Error('Choose an available food day.'));return;}choose(day,false);};
    all.onclick=()=>{try{assertCurrent();const selected=filteredDays();if(selected.length&&host.days(selected)){version=host.sourceVersion();refresh();updateSelection();}}catch(error){host.error(error);}};
    calendar.disabled=!available.length;draw();return()=>dispose?.();
  },336);
  const promptPaths:Patch['path'][]=[path('builder','prompt'),path('builder','promptIssue')];
  let validatedBatch:ReturnType<typeof current>|undefined,validatedSource=-1,validatedTypes='',promptValidationIssue='';
  const selectedTypes=(batch=current())=>{
    const days=new Set(batch.days);
    return JSON.stringify(batch.items.flatMap(item=>item.kind==='ingredient'&&item.selected&&eligible(item,days)&&item.typeSelection?[[item.id,item.kind,item.reference,item.typeSelection]]:[]));
  };
  const validateSavedPrompt=(force=false):boolean=>{
    const batch=current(),book=host.book(),version=host.sourceVersion(),types=batch.promptMode==='photo'?'photo':selectedTypes(batch);
    if(!force&&validatedBatch===batch&&validatedSource===version&&validatedTypes===types)return !promptValidationIssue;
    validatedBatch=undefined;
    let engine:Engine|undefined,updates:ReturnType<typeof nutritionTypeUpdates>;
    try{if(batch.promptMode!=='photo')engine=host.engine();}
    catch(error){promptValidationIssue=error instanceof Error?error.message:String(error);return false;}
    try{updates=batch.promptMode==='photo'?[]:nutritionTypeUpdates(book,batch,engine);}
    catch(error){
      validatedBatch=batch;validatedSource=version;validatedTypes=types;
      promptValidationIssue=error instanceof Error?error.message:String(error);return false;
    }
    const checked={...batch,items:[...batch.items]};
    for(const {index,selection}of updates){
      const item=checked.items[index];
      if(item.kind!=='ingredient')throw Error('Only an Ingredient request can retain a Type selection.');
      checked.items[index]={...item,typeSelection:selection};
    }
    refreshNutritionPrompt(checked);
    if(updates.length||checked.prompt!==batch.prompt||checked.promptIssue!==batch.promptIssue){
      if(!host.write('Revalidate saved nutrition prompt',[...promptPaths,...updates.map(({index})=>path('builder','items',index,'typeSelection'))],()=>{
        if(host.book()!==book||current()!==batch||host.sourceVersion()!==version)throw Error('The nutrition source changed during prompt validation.');
        for(const {index,selection}of updates){
          const item=batch.items[index];
          if(item.kind!=='ingredient')throw Error('Only an Ingredient request can retain a Type selection.');
          item.typeSelection=selection;
        }
        batch.prompt=checked.prompt;
        if(checked.promptIssue)batch.promptIssue=checked.promptIssue;else delete batch.promptIssue;
      })){
        promptValidationIssue='The saved prompt could not be revalidated. Finish saving and reopen Get nutrition before copying.';
        return false;
      }
    }
    validatedBatch=batch;validatedSource=host.sourceVersion();validatedTypes=batch.promptMode==='photo'?'photo':selectedTypes(batch);promptValidationIssue='';return true;
  };
  const write=(label:string,paths:Patch['path'][],change:()=>void,refreshPrompt=true)=>{
    return host.write(label,[...paths,...(refreshPrompt?promptPaths:[])],()=>{change();if(refreshPrompt)refreshNutritionPrompt(current());});
  };
  const attachmentPaths=()=>[path('photoAttachment'),path('templateSelection'),path('builder','photoAttachment')];
  const mountTemplateControls=(attachment=false)=>{
  const templateRoot=element.querySelector<HTMLElement>(attachment?'[data-attachment-template]':'[data-template]')!;
  const templateHost=attachment?host.attachmentTemplates:host.templates,templateTrigger=element.querySelector<HTMLInputElement>(attachment?'[data-attachment-template] [data-template-picker]':'[data-prompt]>summary [data-template-picker]')!;
  const templateText=()=>attachment?current().photoAttachment?.template??defaultPhotoAttachment:current().template;
  const builtinTemplates={text:templateHost?.defaultTemplate??(attachment?defaultPhotoAttachment:defaultNutritionPrompt),photo:photoNutritionPrompt};
  let templateSource:NutritionTemplateSource|undefined,templateBusy=false,templateStatus='',templateBatch=nutritionFlow(host.book(),flow)?.builder?.id;
  let templateById=new Map<string,NutritionSavedTemplate>();
  const setTemplateSource=(source?:NutritionTemplateSource)=>{
    templateSource=source;templateById=new Map(source?.file.templates.map(entry=>[entry.id,entry])??[]);
  };
  const savedTemplateSelection=(source:NutritionTemplateSource,id:string):NutritionTemplateSelection=>{
    const selection={kind:'saved',id,sha:source.sha,owner:source.config.owner,repo:source.config.repo,branch:source.config.branch};
    validateNutritionTemplateSelection(selection);return selection;
  };
  const selectedTemplate=()=>{
    const data=nutritionFlow(host.book(),flow),selection=templateHost?.selection.get()??(attachment?data?.photoAttachment?.selection:data?.templateSelection);
    const entry=selection?.kind==='saved'&&templateSource&&sameTemplateDestination(selection,templateSource.config)?templateById.get(selection.id):undefined;
    return {selection,entry,current:!!entry&&selection?.kind==='saved'&&selection.sha.toLowerCase()===templateSource?.sha?.toLowerCase()};
  };
  const templateContext=()=>{
    const book=host.book(),batch=current(),epoch=navigationEpoch;
    return()=>{
      if(controller.signal.aborted||epoch!==navigationEpoch||book!==host.book()||batch!==current())throw Error('The nutrition panel changed. Reopen its saved templates before continuing.');
      if(attachment&&(batch.promptMode==='photo'||!batch.photoAttachment?.enabled))throw Error('Select Text mode and Attach photo before using its saved templates.');
    };
  };
  type TemplateChoice={kind:'builtin';preset:'text'|'photo'}|{kind:'saved';entry:NutritionSavedTemplate};
  const templatePopup=mountDropdownField(templateTrigger,attachment?'Photo attachment template':'Nutrition template',(panel,position,close)=>{
    const assertCurrent=templateContext(),source=templateSource,choices:TemplateChoice[]=[{kind:'builtin',preset:'text'},...(attachment?[]:[{kind:'builtin' as const,preset:'photo' as const}]),...(source?.file.templates??[]).map(entry=>({kind:'saved' as const,entry}))];
    const view=mountDropdownOptions(panel,{choices,name:'Nutrition templates',searchLabel:'Search nutrition templates',position,
      value:choice=>choice.kind==='builtin'?choice.preset==='photo'?'Photo':attachment?'Attached meal photos':'Text':choice.entry.name,selected:choice=>{
        const selected=selectedTemplate();return choice.kind==='saved'?selected.entry?.id===choice.entry.id:
          selected.selection?.kind!=='saved'&&choice.preset===(current().promptMode==='photo'?'photo':'text');
      },
      choose:choice=>{
        try{
          assertCurrent();
          const entry=choice.kind==='saved'?choice.entry:undefined;
          if(source!==templateSource||entry&&(!source||templateById.get(entry.id)!==entry))throw Error('The saved template library changed. Reopen the template picker before choosing.');
          if(!prepareToLeave())return;
          const selection:NutritionTemplateSelection=entry&&templateSource?savedTemplateSelection(templateSource,entry.id):
            choice.kind==='builtin'&&choice.preset==='photo'?{kind:'builtin',preset:'photo'}:{kind:'builtin'};
          const text=entry?.text??builtinTemplates[choice.kind==='builtin'?choice.preset:'text'];
          const apply=()=>{
            try{
              assertCurrent();
              if(source!==templateSource||entry&&(!source||templateById.get(entry.id)!==entry))throw Error('The saved template library changed. Reopen the template picker before choosing.');
              const written=templateHost?templateHost.selection.choose(selection,text):
                attachment?write('Choose photo attachment template',attachmentPaths(),()=>setNutritionPhotoAttachment(host.book(),flow,{template:text,selection})):
                host.write('Choose nutrition template',[path('templateSelection'),path('promptTemplate'),path('builder')],()=>chooseNutritionTemplate(host.book(),flow,selection,text));
              if(!written)throw Error('The nutrition template choice could not be saved. Reopen Get nutrition before continuing.');
              templateStatus='Applied to this batch. The saved template library is unchanged.';
              refresh();templateTrigger.focus({preventScroll:true});
            }catch(error){host.error(error);}
          };
          close();
          apply();
        }catch(error){host.error(error);}
      }});
    view.search.focus({preventScroll:true});return view.dispose;
  });
  const updateTemplateControls=()=>{
    const batch=nutritionFlow(host.book(),flow)?.builder;
    if(!batch)return;
    if(templateBatch!==batch.id){templateBatch=batch.id;templateStatus='';}
    const {selection,entry,current:selectionCurrent}=selectedTemplate(),preset=!attachment&&batch.promptMode==='photo'?'photo':'text';
    const isDefault=selection?.kind==='builtin'||selection===undefined&&templateText()===builtinTemplates[preset];
    const base=entry?.text??(isDefault?builtinTemplates[preset]:undefined);
    templateTrigger.value=(entry?.name??(isDefault?preset==='photo'?'Photo':attachment?'Attached meal photos':'Text':selection?.kind==='saved'?'Selected saved template':'Current batch template'))+(base!==undefined&&base!==templateText()?' (edited)':'');
    templateTrigger.disabled=templateBusy||!!host.snapshot;templatePopup.refresh();
    if(!templateHost)return;
    for(const button of templateRoot.querySelectorAll<HTMLButtonElement>('[data-template-action]')){
      button.disabled=templateBusy||button.dataset.templateAction!=='load'&&(batch.promptMode==='photo'||!templateSource||button.dataset.templateAction==='update'&&!selectionCurrent);
      if(button.dataset.templateAction==='load')button.textContent=templateSource?'Reload saved templates':'Load saved templates';
    }
    const stale=selection?.kind==='saved'&&templateSource&&!selectionCurrent;
    templateRoot.querySelector<HTMLElement>('[data-template-status]')!.textContent=[templateStatus,!attachment&&batch.promptMode==='photo'?'Photo edits are retained in this batch. The saved template library contains Text templates.':'',stale?'The selected template revision or destination no longer matches. Local text is retained. Save as new template, or explicitly choose a loaded template to replace the batch text.':''].filter(Boolean).join(' ');
  };
  const templateAction=async(action:string)=>{
    if(!templateHost)throw Error('Saved templates are unavailable in this session.');
    if(action!=='load'&&current().promptMode==='photo')throw Error('The saved template library contains Text templates. Photo edits are retained in this batch.');
    if(templateBusy)return;
    const assertCurrent=templateContext(),selectionKey=JSON.stringify(templateHost.selection.get());
    const run=async(change?:{id?:string;name:string;text:string})=>{
      if(templateBusy)throw Error('Wait for the current template operation to finish.');
      assertCurrent();
      if(change&&selectionKey!==JSON.stringify(templateHost.selection.get()))throw Error('The saved template selection changed while naming. Reopen Save as new template; your local text is retained.');
      const assertSaveCurrent=()=>{
        assertCurrent();
        if(selectionKey!==JSON.stringify(templateHost.selection.get()))throw Error('The saved template selection changed. Reload the library before saving.');
      };
      templateBusy=true;templatePopup?.close();templateStatus=change?'Saving template to the private repository...':'Loading saved templates...';updateTemplateControls();
      try{
        if(change){
          const source=templateSource;
          if(!source)throw Error('Load saved templates before saving a template.');
          if(change.id){
            const selected=selectedTemplate();
            if(!selected.current||selected.entry?.id!==change.id)throw Error('The selected saved template revision is stale. Local text was retained; reload and explicitly choose a template, or save as new.');
          }
          const receipt=await templateHost.save(source,change,assertSaveCurrent);
          assertSaveCurrent();
          const selection=savedTemplateSelection(receipt.source,receipt.id);
          if(!templateHost.selection.record(selection))throw Error('The template was saved and verified remotely, but its local selection could not be saved. Reload the library before continuing; do not repeat the save.');
          setTemplateSource(receipt.source);
          templateStatus=change.text===templateText()?'Template saved and verified.':'Earlier template text saved and verified. Your newer local edits are not saved to the library.';
        }else{
          const loaded=await templateHost.load();
          assertCurrent();setTemplateSource(loaded);
          templateStatus=loaded.file.templates.length?`Loaded ${loaded.file.templates.length} saved templates. Your current batch template is unchanged.`:'No saved templates yet. Save as new template creates one; your current batch template is unchanged.';
        }
      }catch(error){
        setTemplateSource();templateStatus='Saved templates need to be reloaded. Your local template text is retained.';host.error(error);
      }finally{templateBusy=false;if(!controller.signal.aborted)updateTemplateControls();}
    };
    if(action==='load'){await run();return;}
    if(action!=='update'&&action!=='create')throw Error('Invalid saved template action.');
    if(!templateSource)throw Error('Load saved templates before saving a template.');
    const selection=selectedTemplate(),selected=selection.entry,text=templateText();
    if(action==='update'){
      if(!selected||!selection.current)throw Error('Explicitly choose a current saved template before updating it. Reloading alone does not replace your saved revision authority.');
      await run({id:selected.id,name:selected.name,text});return;
    }
    templateHost.name(selected?.name??'New template',name=>{void run({name,text}).catch(host.error);});
  };
  return{refresh:updateTemplateControls,action:templateAction,close:()=>templatePopup.close(),dispose:()=>templatePopup.dispose()};
  };
  const templateControls=mountTemplateControls(),attachmentControls=mountTemplateControls(true);
  const editItem=(id:string,field:'name'|'restaurant'|'basis'|'selected'|'includeNotes'|'calculationNotes',value:string|boolean)=>{
    const batch=current(),index=batch.items.findIndex(item=>item.id===id);if(index<0)throw Error('The nutrition item was removed.');
    const item=batch.items[index],affectsPrompt=batch.generated&&eligible(item,new Set(batch.days))&&(field==='selected'||item.selected);
    if(field==='basis'&&isPendingNutritionItem(item))throw Error('Change the freeform reference in Add freeform before generating a new request.');
    if(field==='name'&&item.nameLineIds!==undefined)throw Error('Edit this dish name using its individual line inputs.');
    if(field==='basis'&&!missingNutritionReference(item)&&value!=='')throw Error('Edit the captured Ingredient reference at its source, then reset the batch.');
    return write('Edit nutrition request',[path('builder','items',index,field)],()=>{
      const item=current().items[index];
      if(field==='selected'||field==='includeNotes'){if(typeof value!=='boolean')throw Error('Invalid selection.');item[field]=value;}
      else if(field==='calculationNotes'){
        if(item.kind!=='meal'||typeof value!=='string'||value.length>1000000)throw Error('Invalid selected Meals calculation notes.');
        item.calculationNotes=value;
      }else{if(typeof value!=='string')throw Error('Invalid nutrition request text.');item[field]=value;}
    },affectsPrompt);
  };
  const ingredientTrigger=element.querySelector<HTMLInputElement>('[data-add-ingredient]')!;
  ingredientTrigger.disabled=!!host.snapshot;
  const ingredientPopup=mountIngredientPicker(ingredientTrigger,{
    ...host,scope:()=>current().id,selection:()=>current().items.flatMap(item=>item.kind==='ingredient'&&item.selected&&item.reference?[item.reference]:[]),
    choose:identity=>{
      const batch=current(),book=host.book();
      let added:NutritionItem|undefined;
      if(!write('Add Ingredient to nutrition request',[path('builder','items')],()=>{
        if(host.book()!==book||current()!==batch)throw Error('The nutrition batch changed. Reopen the Ingredients picker.');
        added=appendNutritionIngredient(book,batch,identity,host.engine());
      }))return false;
      const ingredients=shown().filter(item=>item.kind==='ingredient');
      pages.set('ingredient',Math.floor(ingredients.findIndex(item=>item.id===added!.id)/30));
      refresh();return true;
    }
  });
  const refresh=()=>{
    element.inert=savingNames||savingFreeform;element.setAttribute('aria-busy',String(savingNames||savingFreeform));
    if(savingNames||savingFreeform){datePopup.close();ingredientPopup.close();}
    const batch=nutritionFlow(host.book(),flow)?.builder;
    const footer=element.querySelector<HTMLElement>('.nutrition-footer')!;
    if(!batch){builder.hidden=true;converterRoot.hidden=true;footer.hidden=true;return;}
    const reviewNames=reviewing(batch);
    syncRawInputs();
    if(!host.snapshot)validateSavedPrompt();
    if(!host.snapshot&&reviewNames&&reviewBatch!==batch.id&&(batch.selectOpen||!batch.promptOpen)){
      if(!host.write('Open saved name review',[path('builder','selectOpen'),path('builder','promptOpen')],()=>{batch.selectOpen=false;batch.promptOpen=true;}))return;
    }
    reviewBatch=reviewNames?batch.id:'';
    const workflow=snapshotWorkflow??batch.workflow??'builder';
    for(const tab of element.querySelectorAll<HTMLElement>('[data-workflow]'))tab.setAttribute('aria-pressed',String(tab.dataset.workflow===workflow));
    builder.hidden=workflow!=='builder';footer.hidden=workflow!=='builder';converterRoot.hidden=workflow!=='converter';
    if(workflow==='converter'){
      if(refreshingConverter)return;
      refreshingConverter=true;
      try{converterPanel().refresh();protect();}finally{refreshingConverter=false;}
      return;
    }
    const selection=element.querySelector<HTMLDetailsElement>('[data-items]')!,review=element.querySelector<HTMLElement>('[data-name-review]')!,target=reviewNames?review:selection;
    selection.hidden=false;
    review.hidden=!reviewNames;
    element.querySelector<HTMLElement>('[data-ingredient-add-row]')!.hidden=reviewNames||flow==='meals';
    if(list.parentElement!==target){
      target.append(list);
      const section=(kind:typeof kinds[number])=>list.querySelector<HTMLElement>(`[data-item-section="${kind}"]`)!;
      if(reviewNames)list.append(section('ingredient'),section('logged'),section('draft'));
      else{list.prepend(section('ingredient'));list.append(section('draft'),section('logged'));}
    }
    const sourceKey=host.book().id+':'+host.sourceVersion()+':'+(host.book().foodCapture?.foods.length??0);
    if(sourceKey!==dayKey){dayKey=sourceKey;days=flow!=='master'?[]:availableFoodDays(host.book(),host.engine());}
    dayTrigger.classList.remove('dropdown-field');
    renderPanelDateControl(dayTrigger,batch.days.length===1?batch.days[0]:undefined,batch.days.length?`${batch.days.length} days`:'Choose date');
    dayTrigger.disabled=flow!=='master'||!availableDays().length;
    for(const button of element.querySelectorAll<HTMLButtonElement>('[data-day-mode]'))button.setAttribute('aria-pressed',String((button.dataset.dayMode==='multi')===batch.multiDay));
    element.querySelector<HTMLElement>('.nutrition-day-bar')!.hidden=flow!=='master'||reviewNames;
    for(const kind of kinds)list.querySelector<HTMLElement>(`[data-item-section="${kind}"]`)!.hidden=flow==='meals'&&kind!=='ingredient'||flow==='ingredients'&&kind!=='ingredient'&&!(kind==='draft'&&batch.items.some(item=>item.kind==='pending-dish'));
    const selectedDays=new Set(batch.days),items=shown(batch,selectedDays);
    const sections=kinds.map(kind=>{
      const members=items.filter(item=>sectionKind(item)===kind);
      const count=(item:NutritionRequestItem)=>item.nameLineIds?.length??item.name.split(/\r\n|\r|\n/).length;
      const total=reviewNames?members.reduce((sum,item)=>sum+count(item),0):members.length;
      const page=Math.min(pages.get(kind)??0,Math.max(0,Math.ceil(total/30)-1));pages.set(kind,page);
      const lines=new Map<string,ReturnType<typeof reviewLines>>();
      if(reviewNames){
        let skip=page*30,remaining=30;
        for(const item of members){
          const length=count(item);if(skip>=length){skip-=length;continue;}
          const visible=reviewLines(item).slice(skip,skip+remaining);
          lines.set(item.id,visible);remaining-=visible.length;skip=0;if(!remaining)break;
        }
      }
      return{kind,members,total,page,lines,visible:reviewNames?members.filter(item=>lines.has(item.id)):members.slice(page*30,(page+1)*30)};
    });
    const draftItems=sections.find(section=>section.kind==='draft')!.members,draftById=new Map(draftItems.map(item=>[item.id,item]));
    const focused=document.activeElement,editingRestaurant=focused instanceof HTMLInputElement&&list.contains(focused)&&focused.hasAttribute('data-restaurant-name');
    if(!editingRestaurant||restaurantBatch!==batch.id||restaurantMembers.length!==draftItems.length||draftItems.some((item,index)=>item.id!==restaurantMembers[index])){
      const byRestaurant=new Map<string,NutritionRequestItem[]>();
      for(const item of draftItems){const members=byRestaurant.get(item.restaurant)??[];members.push(item);byRestaurant.set(item.restaurant,members);}
      restaurantGroups=[...byRestaurant].map(([name,members])=>({id:'restaurant:'+members[0].id,members:members.map(item=>item.id),editable:!!name}));
      restaurantBatch=batch.id;restaurantMembers=draftItems.map(item=>item.id);
    }
    const restaurantByItem=new Map(restaurantGroups.flatMap(group=>group.members.map(id=>[id,group.id] as const)));
    const visible=sections.flatMap(section=>section.visible),visibleRestaurants=new Set(sections.find(section=>section.kind==='draft')!.visible.map(item=>restaurantByItem.get(item.id)));
    const nextShape=JSON.stringify([batch.id,reviewNames,sections.map(section=>[section.kind,section.page,section.total,section.visible.map(item=>[item.id,sectionKind(item)==='draft'?restaurantByItem.get(item.id):'',section.lines.get(item.id)?.map(line=>line.id)])]),restaurantGroups.filter(group=>visibleRestaurants.has(group.id)).map(group=>[group.id,group.editable])]);
    const visibleLines=new Map(sections.flatMap(section=>[...section.lines]));
    groups.clear();
    for(const {kind,members}of sections)groups.set(kind,members);
    for(const group of restaurantGroups)groups.set(group.id,group.members.map(id=>draftById.get(id)!));
    if(shape!==nextShape){
      if(notesComposing.size||rejectedNotes.size)return;
      const active=list.contains(focused)&&((focused instanceof HTMLInputElement&&['text','search','checkbox'].includes(focused.type))||focused instanceof HTMLTextAreaElement)?focused:undefined;
      const focus=active?{item:active.closest<HTMLElement>('[data-nutrition-item]')?.dataset.nutritionItem,line:active.closest<HTMLElement>('[data-name-line]')?.dataset.nameLine,field:active.dataset.field,restaurant:active.dataset.restaurantName,selectGroup:active.dataset.selectGroup,group:active.closest<HTMLElement>('[data-nutrition-group]')?.dataset.nutritionGroup,kind:active.closest<HTMLElement>('[data-item-section]')?.dataset.itemSection,type:active.type,start:active.selectionStart,end:active.selectionEnd,direction:active.selectionDirection,scroll:builder.scrollTop}:undefined;
      shape=nextShape;
      for(const details of list.querySelectorAll<HTMLDetailsElement>('[data-nutrition-group]'))openGroups.set(details.dataset.nutritionGroup!,details.open);
      for(const details of list.querySelectorAll<HTMLDetailsElement>('[data-nutrition-notes]'))openGroups.set(`notes:${details.dataset.reviewBatch}:${details.dataset.nutritionNotes}`,details.open);
      const card=(item:NutritionRequestItem)=>reviewNames
        ?visibleLines.get(item.id)!.map(line=>`<label class="meal-log-field" data-nutrition-item="${item.id}" data-nutrition-kind="${sectionKind(item)}" data-review-batch="${batch.id}" ${line.id?`data-name-line="${esc(line.id)}"`:''}><input aria-label="Dish name" data-field-variant="underline" data-field="name" value="${esc(line.name)}" ${line.id?'':'readonly'}></label>`).join('')
        :`<section class="meal-log-card" data-nutrition-item="${item.id}" data-nutrition-kind="${sectionKind(item)}" data-review-batch="${batch.id}"><div class="nutrition-item-heading"><label class="inline"><input type="checkbox" data-field="selected"><strong data-name></strong></label>${item.kind==='ingredient'&&missingNutritionReference(item)?'<input aria-label="Nutrition reference serving" data-field="basis" placeholder="40g or 4 each">':''}</div><p class="muted" data-nutrition-status></p>${item.photos.length?`<p class="muted" data-nutrition-photos>${item.photos.length} photo reference(s); attach photos manually.</p>`:''}<p class="capture-original" data-original hidden></p>${item.kind==='meal'?mealLogNotesHtml(`<label class="meal-log-field"><span class="meal-log-input"><textarea rows="3" maxlength="1000000" data-field="calculationNotes" aria-label="Notes for ${esc(item.name)}">${esc(item.calculationNotes??'')}</textarea></span></label>`,openGroups.get(`notes:${batch.id}:${item.id}`)??false,`data-nutrition-notes="${esc(item.id)}" data-review-batch="${esc(batch.id)}"`):item.values.notes?.trim()?`<label class="inline"><input type="checkbox" data-field="includeNotes">Include notes</label><p class="capture-original" data-notes>${esc(item.values.notes)}</p>`:''}</section>`;
      const group=(id:string,label:string,content:string)=>`<details class="nutrition-section dropdown-section" data-nutrition-group="${esc(id)}" ${(openGroups.get(id)??true)?'open':''}>${disclosureHeader(label,undefined,{checkboxHtml:reviewNames?'':`<input type="checkbox" data-select-group="${esc(id)}" aria-label="Select ${esc(label)}">`,labelAttribute:'data-group-label',countHtml:reviewNames?'':`<span class="count" data-group-count>${groups.get(id)?.length??0}</span>`})}${content}</details>`;
      for(const {kind,members,total,page,visible}of sections){
        let content:string;
        if(kind==='draft'){
          const visibleIds=new Set(visible.map(item=>item.id));
          content=restaurantGroups.filter(restaurant=>visibleRestaurants.has(restaurant.id)).map(restaurant=>{
            const members=groups.get(restaurant.id)!,rows=members.filter(item=>visibleIds.has(item.id));
            return group(restaurant.id,members[0].restaurant||'Other',rows.map(card).join(''));
          }).join('');
        }else content=visible.map(card).join('');
        content||=flow==='ingredients'&&kind==='ingredient'?'<p class="muted">No matching Ingredients.</p>':'<p class="muted">No matching items for these days.</p>';
        const pagination=total>30?`<div class="find-pagination"><button type="button" data-page="-1" data-kind="${kind}" ${page===0?'disabled':''}>Previous</button><span>${page*30+1}-${Math.min(total,(page+1)*30)} of ${total}</span><button type="button" data-page="1" data-kind="${kind}" ${(page+1)*30>=total?'disabled':''}>Next</button></div>`:'';
        const pendingDishes=kind==='draft'&&members.some(item=>item.kind==='pending-dish');
        const label=kind==='ingredient'?'Ingredients':pendingDishes
          ?members.some(item=>item.kind==='draft')?'Draft and freeform dishes':'Freeform dishes'
          :`${kind==='draft'?'Draft':'Logged'}${reviewNames?' food':''}`;
        list.querySelector<HTMLElement>(`[data-item-section="${kind}"]`)!.innerHTML=flow==='ingredients'&&kind==='ingredient'&&!reviewNames?content+pagination:group(kind,label,content+pagination);
      }
      if(focus){
        let target:HTMLElement|null=focus.selectGroup?list.querySelector<HTMLInputElement>(`[data-select-group="${focus.selectGroup}"]`):focus.line?list.querySelector<HTMLInputElement>(`[data-name-line="${focus.line}"] [data-field="name"]`):focus.restaurant?list.querySelector<HTMLInputElement>(`[data-restaurant-name="${focus.restaurant}"]`):focus.item&&focus.field?list.querySelector<HTMLInputElement>(`[data-nutrition-item="${focus.item}"] [data-field="${focus.field}"]`):null;
        if(focus.type==='checkbox'&&(!target||target instanceof HTMLInputElement&&(target.disabled||!!target.dataset.selectGroup&&!groups.get(target.dataset.selectGroup)?.length))){
          const group=list.querySelector<HTMLElement>(`[data-nutrition-group="${focus.group}"]`)??list.querySelector<HTMLElement>(`[data-nutrition-group="${focus.kind}"]`);
          const checkbox=group?.querySelector<HTMLInputElement>(':scope > summary [data-select-group]');
          target=checkbox&&groups.get(checkbox.dataset.selectGroup!)?.length?checkbox:group?.querySelector<HTMLElement>(':scope > summary')??null;
        }
        if(target){target.focus({preventScroll:true});if((target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement)&&focus.start!==null&&focus.end!==null)target.setSelectionRange(focus.start,focus.end,focus.direction??'none');builder.scrollTop=focus.scroll;}
      }
    }
    for(const details of list.querySelectorAll<HTMLDetailsElement>('[data-nutrition-group]')){
      const id=details.dataset.nutritionGroup!,members=groups.get(id)??[];
      const count=details.querySelector<HTMLElement>(':scope > summary [data-group-count]');if(count)count.textContent=String(members.length);
      if(id.startsWith('restaurant:'))details.querySelector<HTMLElement>(':scope > summary [data-group-label]')!.textContent=members[0]?.restaurant||'Other';
      const input=details.querySelector<HTMLInputElement>(':scope > .meal-log-field [data-restaurant-name]');
      if(input&&input!==document.activeElement)input.value=members[0]?.restaurant??'';
    }
    for(const input of list.querySelectorAll<HTMLInputElement>('[data-select-group]')){
      const members=groups.get(input.dataset.selectGroup!)??[],selected=members.filter(item=>item.selected).length;
      if(input.dataset.selectGroup!.startsWith('restaurant:'))input.setAttribute('aria-label','Select '+(members[0]?.restaurant||'Other'));
      input.checked=!!members.length&&selected===members.length;input.indeterminate=selected>0&&selected<members.length;input.disabled=!members.length;
    }
    const references=items.filter(item=>item.kind==='ingredient'&&missingNutritionReference(item)&&(!item.basis.trim()||item.basis.trim()==='100g')),defaults=element.querySelector<HTMLInputElement>('[data-100g]')!,filled=references.filter(item=>item.basis.trim()==='100g').length;
    defaults.closest<HTMLElement>('label')!.hidden=reviewNames||!items.some(item=>item.kind==='ingredient'&&missingNutritionReference(item));
    defaults.checked=!!references.length&&filled===references.length;defaults.indeterminate=filled>0&&filled<references.length;defaults.disabled=!references.length;
    const byId=new Map(visible.map(item=>[item.id,item]));
    const readonlyLines=new Map([...visibleLines].map(([id,lines])=>[id,lines.values()]));
    for(const card of list.querySelectorAll<HTMLElement>('[data-nutrition-item]')){
      const item=byId.get(card.dataset.nutritionItem!)!;
      if(reviewNames){
        const input=card.querySelector<HTMLInputElement>('[data-field="name"]')!,id=card.dataset.nameLine;
        if(id){
          const line=visibleLines.get(item.id)!.find(line=>line.id===id);
          if(!line)throw Error('This dish-name line changed. Reopen Review dish names.');
          if(input!==document.activeElement||nameLineValues.get(input)!==line.name)input.value=line.name;
          nameLineValues.set(input,line.name);
        }else{
          const line=readonlyLines.get(item.id)?.next().value;
          if(!line)throw Error('The saved dish-name lines changed. Reopen Review dish names.');
          if(input.value!==line.name)input.value=line.name;
        }
        continue;
      }
      card.querySelector<HTMLElement>('[data-name]')!.textContent=item.name;
      const missing=missingNutrition(item.values);
      card.querySelector<HTMLElement>('[data-nutrition-status]')!.textContent=nutritionMetadata(Object.fromEntries(nutrients.map(field=>[field,nutritionFieldText(field,item.values[field]??'')])),nutrients,missing);
      card.querySelector<HTMLElement>('[data-original]')!.textContent='Original description: '+item.originalName;
      for(const input of card.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('[data-field]')){
        if(input instanceof HTMLTextAreaElement&&rejectedNotes.has(input))continue;
        const field=input.dataset.field as 'selected'|'includeNotes'|'name'|'restaurant'|'basis'|'calculationNotes';
        if(input instanceof HTMLInputElement&&input.type==='checkbox'){
          input.checked=field==='selected'||field==='includeNotes'?item[field]:false;
          if(field==='includeNotes')input.disabled=false;
        }else if(input!==document.activeElement)input.value=field==='calculationNotes'?item.kind==='meal'?item.calculationNotes??'':'':String(item[field]);
        if(field==='calculationNotes'&&input instanceof HTMLTextAreaElement&&(!notesValues.has(input)||input!==document.activeElement))notesValues.set(input,item.kind==='meal'?item.calculationNotes??'':'');
      }
      if(item.kind==='ingredient'){
        const missing=missingNutritionReference(item);
        let clear=card.querySelector<HTMLButtonElement>('[data-clear-basis]');
        if(!missing&&item.basis.trim()&&!clear){clear=document.createElement('button');clear.type='button';clear.dataset.clearBasis=item.id;clear.textContent='Use captured reference';card.append(clear);}
        if(missing||!item.basis.trim())clear?.remove();
      }
    }
    const reviewButton=element.querySelector<HTMLButtonElement>('[data-review-names]');
    if(reviewButton){
      reviewButton.setAttribute('aria-pressed',String(reviewNames));reviewButton.disabled=batch.promptMode==='photo'||!batch.generated&&!reviewNames;
      reviewButton.title=batch.promptMode==='photo'?'Photo prompts do not track dish names.':reviewButton.disabled?'Generate a prompt before reviewing its names.':'Review the selected names included in this prompt.';
    }
    const generate=element.querySelector<HTMLButtonElement>('[data-action="generate"]')!,generateLabel=reviewNames?'Regenerate prompt':'Generate prompt';
    generate.setAttribute('aria-label',generateLabel);generate.title=generateLabel;
    generate.disabled=flow==='meals'&&batch.promptMode!=='photo'&&!batch.items.some(item=>item.selected)&&!rawInputs().ingredients.lines.some(line=>line.text.trim());
    const saveNames=element.querySelector<HTMLButtonElement>('[data-action="save-names"]')!;saveNames.hidden=batch.promptMode==='photo'||!reviewNames;saveNames.disabled=savingNames;
    for(const action of ['new','reset'])element.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)!.hidden=reviewNames||flow==='meals'&&action==='new';
    const select=element.querySelector<HTMLDetailsElement>('[data-items]')!,prompt=element.querySelector<HTMLDetailsElement>('[data-prompt]')!;
    const selectionOpen=host.snapshot?(snapshotDisclosures.get('selectOpen')??batch.selectOpen):batch.selectOpen,promptOpen=host.snapshot?(snapshotDisclosures.get('promptOpen')??batch.promptOpen):batch.promptOpen;
    if(select.open!==selectionOpen)select.open=selectionOpen;if(prompt.open!==promptOpen)prompt.open=promptOpen;
    const template=element.querySelector<HTMLTextAreaElement>('[data-template-input]')!;if(template!==document.activeElement&&template.value!==batch.template)template.value=batch.template;
    const textMode=batch.promptMode!=='photo',attached=!!batch.photoAttachment?.enabled;
    element.querySelector<HTMLElement>('[data-photo-freeform-row]')!.hidden=textMode;
    element.querySelector<HTMLInputElement>('[data-photo-freeform]')!.checked=!!batch.photoFreeform;
    element.querySelector<HTMLElement>('[data-photo-freeform-help]')!.hidden=textMode||!batch.photoFreeform;
    element.querySelector<HTMLElement>('[data-attach-photo-row]')!.hidden=!textMode;
    element.querySelector<HTMLInputElement>('[data-attach-photo]')!.checked=attached;
    element.querySelector<HTMLElement>('[data-attach-nutrition-photo-row]')!.hidden=!textMode;
    element.querySelector<HTMLInputElement>('[data-attach-nutrition-photo]')!.checked=!!batch.photoAttachment?.nutrition;
    element.querySelector<HTMLElement>('[data-attachment-template]')!.hidden=!textMode||!attached;
    const attachmentInput=element.querySelector<HTMLTextAreaElement>('[data-attachment-input]')!;
    if(attachmentInput!==document.activeElement)attachmentInput.value=batch.photoAttachment?.template??defaultPhotoAttachment;
    if(!textMode||!attached)attachmentControls.close();
    templateControls.refresh();attachmentControls.refresh();
    const promptText=promptValidationIssue?'':batch.prompt,text=element.querySelector<HTMLTextAreaElement>('[data-prompt-text]')!;if(text.value!==promptText)text.value=promptText;
    const legacyNames=!host.snapshot&&reviewNames&&unmappedNames(batch).length?'Choose Review dish names to enable line editing for this saved batch.':'';
    element.querySelector<HTMLElement>('[data-prompt-issue]')!.textContent=[promptValidationIssue,batch.promptIssue,legacyNames,batch.sourceChanges?.length?`${batch.sourceChanges.length} captured sources changed or were removed. The saved requests are unchanged; Generate asks before using them.`:''].filter(Boolean).join(' ');
    element.querySelector<HTMLElement>('[data-copy-status]')!.textContent=copiedPrompt===undefined?'':copiedPrompt===batch.prompt?'Copied current prompt.':'Prompt changed — copy again.';
    element.querySelector<HTMLButtonElement>('[data-action=copy]')!.disabled=!batch.generated||!batch.prompt||!!batch.promptIssue||!!promptValidationIssue;
    promptParts.refresh(batch.prompt,!host.snapshot&&!element.querySelector<HTMLButtonElement>('[data-action=copy]')!.disabled);
    const selectable=shown(batch,selectedDays).filter(item=>!isPendingNutritionItem(item)),selectedCount=selectable.filter(item=>item.selected).length;
    element.querySelector<HTMLElement>('[data-selection-count]')!.textContent=`(${selectedCount} selected)`;
    const selectAll=element.querySelector<HTMLInputElement>('[data-select-all]')!;
    selectAll.checked=selectable.length>0&&selectedCount===selectable.length;selectAll.indeterminate=selectedCount>0&&selectedCount<selectable.length;selectAll.disabled=!selectable.length;
    protect();
  };
  const queue=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{try{refresh();}catch(error){host.error(error);}});};
  for(const input of element.querySelectorAll<HTMLTextAreaElement>('[data-freeform-lines]')){
    const field=input.dataset.freeformLines;
    if(field!=='ingredients'&&field!=='dishes')throw Error('Invalid freeform nutrition text field.');
    const binding:RawBinding={field,journal:new NutritionFreeformEdit(),last:textInputState(input)};
    rawBindings.set(input,binding);
    const failed=(error:unknown)=>{
      binding.journal.reset();delete binding.before;delete binding.scope;
      input.value=nutritionFreeformText(rawInputs()[field].lines);binding.last=textInputState(input);
      host.error(error);queue();
    };
    const save=(scope:RawContext)=>(lines:NutritionFreeformInputs[RawField]['lines'])=>writeRaw(scope,'Edit freeform nutrition '+field,[field,'lines'],inputs=>{inputs[field].lines=lines;});
    const history=(direction:'undo'|'redo')=>{
      const scope=rawContext(),state=binding.journal.move(scope.inputs[field].lines,direction,save(scope));
      if(state){input.value=state.value;restoreTextSelection(input,state);binding.last=state;}
      delete binding.before;delete binding.scope;queue();
    };
    input.addEventListener('beforeinput',event=>{
      try{
        if(event instanceof InputEvent&&(event.inputType==='historyUndo'||event.inputType==='historyRedo')){
          if(!event.cancelable)throw Error('This browser cannot safely restore freeform line identities with native Undo. Use Fnt Undo instead.');
          event.preventDefault();history(event.inputType==='historyUndo'?'undo':'redo');return;
        }
        if(binding.journal.composing)return;
        binding.scope=rawContext();binding.before=textInputState(input);
        if(binding.before.value!==nutritionFreeformText(binding.scope.inputs[field].lines))throw Error('The saved freeform text changed. Reopen its current inputs.');
      }catch(error){if(event.cancelable)event.preventDefault();failed(error);}
    },{signal:controller.signal});
    input.addEventListener('input',event=>{
      if(binding.journal.composing||event instanceof InputEvent&&event.isComposing)return;
      try{
        const scope=binding.scope??rawContext(),after=textInputState(input);
        assertRawContext(scope);
        if(event instanceof InputEvent&&(event.inputType==='historyUndo'||event.inputType==='historyRedo'))throw Error('An unrecorded browser Undo was refused to preserve freeform line identities.');
        if(after.value!==nutritionFreeformText(scope.inputs[field].lines))binding.journal.record(scope.inputs[field].lines,binding.before??binding.last,after,event instanceof InputEvent?event.inputType:'insertReplacementText',performance.now(),save(scope));
        binding.last=after;delete binding.before;delete binding.scope;queue();
      }catch(error){failed(error);}
    },{signal:controller.signal});
    input.addEventListener('compositionstart',()=>{
      try{binding.scope=rawContext();delete binding.before;binding.journal.beginComposition(binding.scope.inputs[field].lines,textInputState(input));}
      catch(error){failed(error);}
    },{signal:controller.signal});
    input.addEventListener('compositionend',()=>{
      try{
        if(!binding.scope)throw Error('The freeform composition lost its captured editor context.');
        assertRawContext(binding.scope);
        binding.journal.endComposition(binding.scope.inputs[field].lines,textInputState(input),save(binding.scope));
        binding.last=textInputState(input);delete binding.before;delete binding.scope;queue();
      }catch(error){failed(error);}
    },{signal:controller.signal});
    input.addEventListener('keydown',event=>{
      if(event.isComposing||event.keyCode===229||event.altKey||!(event.ctrlKey||event.metaKey)||!['z','y'].includes(event.key.toLowerCase()))return;
      event.preventDefault();event.stopPropagation();
      try{history(event.key.toLowerCase()==='y'||event.shiftKey?'redo':'undo');}catch(error){failed(error);}
    },{signal:controller.signal});
    input.addEventListener('pointerdown',()=>binding.journal.boundary(),{signal:controller.signal});
    input.addEventListener('focusout',()=>binding.journal.boundary(),{signal:controller.signal});
    input.addEventListener('select',()=>{
      if(binding.journal.composing||input.value!==nutritionFreeformText(rawInputs()[field].lines))return;
      const state=textInputState(input);
      if(state.start!==binding.last.start||state.end!==binding.last.end||state.direction!==binding.last.direction)binding.journal.boundary();
      binding.last=state;
    },{signal:controller.signal});
  }
  for(const input of element.querySelectorAll<HTMLInputElement>('[data-freeform-reference]')){
    input.addEventListener('beforeinput',()=>{if(!referenceComposing.has(input))referenceScopes.set(input,rawContext());},{signal:controller.signal});
    input.addEventListener('compositionstart',()=>{referenceScopes.set(input,rawContext());referenceComposing.add(input);},{signal:controller.signal});
    input.addEventListener('compositionend',()=>{
      try{input.dispatchEvent(new InputEvent('input',{bubbles:true}));}
      finally{referenceComposing.delete(input);}
    },{signal:controller.signal});
  }
  const afterInputs=(next:()=>void|Promise<void>,save:boolean)=>{
    if(!prepareToLeave()||savingFreeform)return;
    const epoch=navigationEpoch;
    savingFreeform=true;
    void Promise.resolve().then(()=>{
      refresh();
      if(save)void Promise.resolve().then(()=>host.flush()).catch(host.error);
    }).then(()=>{if(controller.signal.aborted||navigationEpoch!==epoch)throw Error('The nutrition panel changed while preparing its inputs. Reopen the current panel before continuing.');return next();}).catch(host.error).finally(()=>{
      savingFreeform=false;element.inert=savingNames;element.setAttribute('aria-busy',String(savingNames));
      if(!controller.signal.aborted)refresh();
    }).catch(host.error);
  };
  element.addEventListener('click',event=>{
    if(event.target instanceof Element){
      const control=event.target.closest('button,summary,input,select,textarea');
      if(control&&(control.matches('button,summary')||rejectedNotes.size&&!control.matches('[data-field="calculationNotes"]'))&&!prepareToLeave()){event.preventDefault();event.stopImmediatePropagation();}
    }
  },{capture:true,signal:controller.signal});
  element.addEventListener('change',event=>{
    if(rejectedNotes.size){event.preventDefault();event.stopImmediatePropagation();prepareToLeave();}
  },{capture:true,signal:controller.signal});
  element.addEventListener('input',event=>{
    const input=event.target;if(!(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)||converterRoot.contains(input)||input.hasAttribute('data-freeform-lines')||event instanceof InputEvent&&event.isComposing)return;
    if(input instanceof HTMLInputElement&&input.type!=='text'&&input.type!=='search')return;
    try{
      if(input instanceof HTMLInputElement&&input.dataset.freeformReference){
        const field=input.dataset.freeformReference;
        if(field!=='grams'&&field!=='quantity')throw Error('Invalid freeform reference field.');
        const saved=referenceScopes.get(input)??rawContext();assertRawContext(saved);
        if(referenceValues.get(input)!==saved.inputs.ingredients[field])throw Error('The saved freeform reference changed during this edit.');
        if(input.value!==saved.inputs.ingredients[field]&&!writeRaw(saved,'Edit freeform '+field+' reference',['ingredients',field],inputs=>{inputs.ingredients[field]=input.value;}))throw Error('The freeform reference was not saved.');
        referenceValues.set(input,input.value);referenceScopes.delete(input);
      }else if(input.hasAttribute('data-attachment-input'))write('Edit photo attachment prompt',attachmentPaths(),()=>setNutritionPhotoAttachment(host.book(),flow,{template:input.value}));
      else if(input.hasAttribute('data-template-input'))write('Edit nutrition template',[path('builder','template'),path('promptTemplate')],()=>{current().template=input.value;ensureNutritionFlow(host.book(),flow).promptTemplate=input.value;});
      else if(input.dataset.restaurantName){
        const ids=new Set((groups.get(input.dataset.restaurantName)??[]).map(item=>item.id)),batch=current();
        if(!ids.size)throw Error('This restaurant group changed. Reopen Review dish names.');
        const members=batch.items.map((item,index)=>({item,index})).filter(({item})=>ids.has(item.id));
        if(members.length!==ids.size)throw Error('This restaurant group changed. Reopen Review dish names.');
        write('Edit nutrition restaurant',members.map(({index})=>path('builder','items',index,'restaurant')),()=>{for(const {item}of members)item.restaurant=input.value;});
      }else if(input.dataset.field){
        const card=input.closest<HTMLElement>('[data-nutrition-item]')!,id=card.dataset.nutritionItem!;
        if(input.dataset.field==='name'&&!card.dataset.nameLine)throw Error('Choose Review dish names to enable line editing for this saved batch.');
        if(card.dataset.nameLine){
          if(!(input instanceof HTMLInputElement))throw Error('Use an individual dish-name input.');
          const batch=current(),index=batch.items.findIndex(item=>item.id===id),expected=nameLineValues.get(input),value=input.value;
          if(card.dataset.reviewBatch!==batch.id||index<0||expected===undefined)throw Error('This dish-name line changed. Reopen Review dish names.');
          if(write('Edit nutrition name line',[path('builder','items',index,'name')],()=>editNutritionNameLine(batch.items[index],card.dataset.nameLine!,expected,value)))nameLineValues.set(input,value);
          else input.value=expected;
        }else if(input.dataset.field==='calculationNotes'&&input instanceof HTMLTextAreaElement){
          if(rejectedNotes.has(input)&&input.value===notesValues.get(input)){rejectedNotes.delete(input);notesScopes.delete(input);queue();return;}
          const saved=notesScopes.get(input)??rawContext(),item=saved.batch.items.find(item=>item.id===id);
          assertRawContext(saved);
          if(card.dataset.reviewBatch!==saved.batch.id||item?.kind!=='meal'||notesValues.get(input)!==(item.calculationNotes??''))throw Error('These Meals notes changed while editing. The unsaved text is still in this field; copy it before reopening the current item.');
          if(!editItem(id,'calculationNotes',input.value))throw Error('The Meals notes were not saved.');
          notesValues.set(input,input.value);notesScopes.delete(input);rejectedNotes.delete(input);
        }else editItem(id,input.dataset.field as 'name'|'restaurant'|'basis',input.value);
      }
      queue();
    }catch(error){
      if(input instanceof HTMLTextAreaElement&&input.dataset.field==='calculationNotes')rejectedNotes.add(input);
      if(input instanceof HTMLInputElement&&input.closest('[data-name-line]'))nameLineValues.delete(input);
      if(input instanceof HTMLInputElement&&(input.dataset.freeformReference==='grams'||input.dataset.freeformReference==='quantity')){
        referenceScopes.delete(input);input.value=rawInputs().ingredients[input.dataset.freeformReference];referenceValues.set(input,input.value);
      }
      queue();host.error(error);
    }
  },{signal:controller.signal});
  element.addEventListener('focusout',event=>{if(event.target instanceof HTMLInputElement&&event.target.hasAttribute('data-restaurant-name'))queue();},{signal:controller.signal});
  element.addEventListener('beforeinput',event=>{
    const input=event.target;
    if(rejectedNotes.size&&!(input instanceof HTMLTextAreaElement&&input.dataset.field==='calculationNotes')){event.preventDefault();event.stopImmediatePropagation();prepareToLeave();return;}
    try{
      if(input instanceof HTMLTextAreaElement&&input.dataset.field==='calculationNotes'&&!notesComposing.has(input))notesScopes.set(input,rawContext());
    }catch(error){event.preventDefault();host.error(error);}
  },{signal:controller.signal});
  element.addEventListener('compositionstart',event=>{
    const input=event.target;
    if(input instanceof HTMLTextAreaElement&&input.dataset.field==='calculationNotes'){
      notesComposing.add(input);
      try{notesScopes.set(input,rawContext());}catch(error){host.error(error);}
    }
  },{signal:controller.signal});
  element.addEventListener('compositionend',event=>{
    const input=event.target;
    try{if(input instanceof Element&&!input.hasAttribute('data-freeform-lines')&&!input.hasAttribute('data-freeform-reference')&&!converterRoot.contains(input))input.dispatchEvent(new InputEvent('input',{bubbles:true}));}
    finally{if(input instanceof HTMLTextAreaElement)notesComposing.delete(input);queue();}
  },{signal:controller.signal});
  element.addEventListener('change',event=>{
    const input=event.target;
    if(input instanceof Node&&converterRoot.contains(input))return;
    try{
      if(input instanceof HTMLInputElement){
        if(input.hasAttribute('data-photo-freeform')){
          if(!prepareToLeave()){refresh();return;}
          const enabled=input.checked,saved=rawContext();
          const apply=()=>{
            try{
              assertRawContext(saved);
              if(current().promptMode!=='photo')throw Error('Choose Photo before editing Include freeform text.');
              if(!write('Choose Photo freeform text',[path('builder','photoFreeform'),path('templateSelection')],()=>{
                const state=ensureNutritionFlow(saved.book,flow);
                state.templateSelection={...(state.templateSelection??{kind:'builtin',preset:'photo'}),photoFreeform:1};
                current().photoFreeform=enabled;
              }))throw Error('The Include freeform text setting could not be saved.');
              refresh();
            }catch(error){refresh();host.error(error);}
          };
          if(nutritionFlow(saved.book,flow)?.templateSelection?.photoFreeform!==1){
            if(!host.confirmPresetUpgrade)throw Error('Update every Fnt client before using Photo freeform text.');
            refresh();host.confirmPresetUpgrade(apply);
          }else apply();
          return;
        }
        if(input.hasAttribute('data-attach-photo')||input.hasAttribute('data-attach-nutrition-photo')){
          if(!prepareToLeave()){refresh();return;}
          const enabled=input.checked,nutrition=input.hasAttribute('data-attach-nutrition-photo'),label=nutrition?'Attach nutrition photo':'Attach food photo',saved=rawContext();
          const apply=()=>{
            try{
              assertRawContext(saved);
              if(current().promptMode==='photo')throw Error(`Select Text mode before editing ${label}.`);
              if(!write(`Choose ${label}`,attachmentPaths(),()=>setNutritionPhotoAttachment(host.book(),flow,{...(nutrition?{nutrition:enabled}:{enabled}),template:current().photoAttachment?.template??defaultPhotoAttachment})))throw Error(`The ${label} setting could not be saved.`);
              refresh();
            }catch(error){refresh();host.error(error);}
          };
          apply();
          return;
        }
        if(input.hasAttribute('data-freeform-all')||input.hasAttribute('data-freeform-selected')){
          if(!prepareToLeave()){refresh();return;}
          const field=input.dataset.freeformSelected;
          if(field!==undefined&&field!=='ingredients'&&field!=='dishes')throw Error('Invalid freeform selection field.');
          const fields:readonly RawField[]=field?[field]:flow!=='master'?['ingredients']:['ingredients','dishes'];
          const checked=input.checked;
          const saved=rawContext(),inputs={...saved.inputs,ingredients:{...saved.inputs.ingredients},dishes:{...saved.inputs.dishes}};
          for(const field of fields)inputs[field].selected=checked;
          validateNutritionFreeformInputs(inputs);
          const items=current().items.map((item,index)=>({item,index})).filter(({item})=>isPendingNutritionItem(item)&&fields.includes(item.kind==='pending-ingredient'?'ingredients':'dishes'));
          if(!write('Select freeform nutrition items',[path('freeform'),...items.map(({index})=>path('builder','items',index,'selected'))],()=>{
            assertRawContext(saved);ensureNutritionFlow(saved.book,flow).freeform=inputs;
            for(const {item}of items)item.selected=checked;
          }))throw Error('The freeform selection was not saved.');
          refresh();return;
        }
        if(input.hasAttribute('data-select-all')){
          const batch=current(),ids=new Set(shown(batch).filter(item=>!isPendingNutritionItem(item)).map(item=>item.id)),items=batch.items.map((item,index)=>({item,index})).filter(({item})=>ids.has(item.id)),checked=input.checked;
          write('Select nutrition items',items.map(({index})=>path('builder','items',index,'selected')),()=>{for(const {item}of items)item.selected=checked;});
          refresh();return;
        }
        if(input.hasAttribute('data-freeform-mode')){
          if(!prepareToLeave()){refresh();return;}
          const mode=input.value;if(mode!=='grams'&&mode!=='quantity')throw Error('Invalid freeform reference mode.');
          if(!writeRaw(rawContext(),'Choose freeform reference mode',['ingredients','mode'],inputs=>{inputs.ingredients.mode=mode;}))throw Error('The freeform reference mode was not saved.');
          refresh();return;
        }
        if(input.hasAttribute('data-name-import')){const file=input.files?.[0];if(file)void host.importNames(file).then(refresh).catch(host.error);input.value='';return;}
        if(input.dataset.selectGroup){
          const ids=new Set((groups.get(input.dataset.selectGroup)??[]).map(item=>item.id)),batch=current();
          write('Select nutrition group',batch.items.flatMap((item,index)=>ids.has(item.id)?[path('builder','items',index,'selected')]:[]),()=>{for(const item of current().items)if(ids.has(item.id))item.selected=input.checked;});
        }else if(input.hasAttribute('data-100g')){
          const batch=current(),items=batch.items.map((item,index)=>({item,index})).filter(({item})=>item.kind==='ingredient'&&(item.missing.length>0||item.selected||item.addedToChecklist)&&missingNutritionReference(item)&&(input.checked?!item.basis.trim():item.basis.trim()==='100g'));
          write('Set missing nutrition references',items.map(({index})=>path('builder','items',index,'basis')),()=>{for(const {item}of items)item.basis=input.checked?'100g':'';});
        }else if(input.type==='checkbox'&&input.dataset.field)editItem(input.closest<HTMLElement>('[data-nutrition-item]')!.dataset.nutritionItem!,input.dataset.field as 'selected'|'includeNotes',input.checked);
        refresh();
      }
    }catch(error){host.error(error);}
  },{signal:controller.signal});
  element.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('button'):null;if(!button||button.disabled||converterRoot.contains(button))return;
    event.stopPropagation();
    if(button.closest('summary'))event.preventDefault();
    try{
      if(button.dataset.dayMode){
        if(flow!=='master')throw Error('Only the Master nutrition flow uses Master dates.');
        const multiDay=button.dataset.dayMode==='multi';
        write('Choose nutrition day mode',[path('builder','multiDay'),path('builder','days')],()=>{const batch=current();batch.multiDay=multiDay;if(!multiDay)batch.days=batch.days.slice(0,1);});
        pages.clear();refresh();return;
      }
      if(button.dataset.workflow){
        const workflow=button.dataset.workflow;if(workflow!=='builder'&&workflow!=='converter')throw Error('Invalid nutrition workflow.');
        const previous=(host.snapshot?snapshotWorkflow:undefined)??current().workflow??'builder';
        if(host.snapshot)snapshotWorkflow=workflow;
        else host.write('Choose nutrition workflow',[path('builder','workflow')],()=>{current().workflow=workflow;});
        const next=(host.snapshot?snapshotWorkflow:undefined)??current().workflow??'builder';
        if(previous!==next){navigationEpoch++;templateControls.close();attachmentControls.close();}
        refresh();return;
      }
      if(button.dataset.clearBasis){editItem(button.dataset.clearBasis,'basis','');refresh();return;}
      if(button.dataset.page){const kind=button.dataset.kind;if(!kind||!kinds.some(value=>value===kind))throw Error('Invalid nutrition section.');pages.set(kind,(pages.get(kind)??0)+Number(button.dataset.page));refresh();return;}
      if(button.dataset.templateAction){void(button.closest('[data-attachment-template]')?attachmentControls:templateControls).action(button.dataset.templateAction).catch(host.error);return;}
      switch(button.dataset.action){
        case'back':afterInputs(host.back,true);return;
        case'close':afterInputs(host.close,true);return;
        case'reset':host.reset();break;
        case'new':host.checkNew();break;
        case'generate':if(!validateSavedPrompt(true)){refresh();throw Error(promptValidationIssue);}afterInputs(()=>host.generate({master:rawInputs().master}),false);return;
        case'gemini':window.open('https://gemini.google.com/app','_blank','noopener,noreferrer');return;
        case'review':{
          const missing=unmappedNames(),enter=!current().reviewNames||missing.length>0;
          write('Review nutrition names',[path('builder','reviewNames'),path('builder','selectOpen'),path('builder','promptOpen'),['foodCapture','nameVersions'],...missing.map(({index})=>path('builder','items',index,'nameLineIds'))],()=>{
            const batch=current();if(enter){for(const {item}of missing)ensureNameLineIds(item);saveNameVersion(captureData(host.book()),batch);}
            batch.reviewNames=enter;batch.selectOpen=!enter;if(enter)batch.promptOpen=true;
          },false);pages.clear();break;
        }
        case'save-names':
          if(savingNames)return;
          savingNames=true;refresh();
          void host.saveNames().catch(host.error).finally(()=>{savingNames=false;if(!controller.signal.aborted)refresh();});return;
        case'versions':host.versions();break;
        case'export':host.exportNames();break;
        case'copy':{
          if(!validateSavedPrompt(true)){refresh();throw Error(promptValidationIssue);}
          const text=current().prompt;if(!text||current().promptIssue)throw Error('Generate a valid current prompt before copying.');
          if(!navigator.clipboard?.writeText)throw Error('Clipboard is unavailable. Select the generated prompt and copy it using your browser.');
          void navigator.clipboard.writeText(text).then(()=>{copiedPrompt=text;refresh();}).catch(error=>host.error(Error(`Copy failed: ${error instanceof Error?error.message:String(error)}. Select the prompt and copy it using your browser.`)));break;
        }
      }
      refresh();
    }catch(error){host.error(error);}
  },{signal:controller.signal});
  const freeformDetails=element.querySelector<HTMLDetailsElement>('[data-freeform]')!;
  freeformDetails.addEventListener('toggle',()=>{
    if(host.snapshot){snapshotDisclosures.set('freeform',freeformDetails.open);rawDisclosureOpen=freeformDetails.open;return;}
    try{
      if(rawInputs().open===freeformDetails.open){rawDisclosureOpen=freeformDetails.open;return;}
      if(!prepareToLeave()){freeformDetails.open=rawInputs().open;return;}
      if(!writeRaw(rawContext(),'Remember freeform inputs',['open'],inputs=>{inputs.open=freeformDetails.open;}))throw Error('The freeform section state was not saved.');
      rawDisclosureOpen=rawInputs().open;
    }catch(error){freeformDetails.open=rawInputs().open;host.error(error);}
  },{signal:controller.signal});
  for(const [selector,field]of [['[data-items]','selectOpen'],['[data-prompt]','promptOpen']] as const){
    const details=element.querySelector<HTMLDetailsElement>(selector)!;
    details.addEventListener('toggle',()=>{
      if(host.snapshot){snapshotDisclosures.set(details.hasAttribute('data-items')?'selectOpen':'promptOpen',details.open);return;}
      const batch=nutritionFlow(host.book(),flow)?.builder;if(!batch)return;
      const leaveReview=field==='selectOpen'&&details.open&&batch.reviewNames;
      if(batch[field]!==details.open||leaveReview){
        const paths:Patch['path'][]=[path('builder',field),...(leaveReview?[path('builder','reviewNames')]:[])];
        if(host.write('Remember nutrition panel',paths,()=>{current()[field]=details.open;if(leaveReview)current().reviewNames=false;})&&leaveReview)refresh();
      }
    },{signal:controller.signal});
  }
  const deactivate=()=>{navigationEpoch++;cancelAnimationFrame(frame);datePopup.close();ingredientPopup.close();templateControls.close();attachmentControls.close();converter?.deactivate();};
  function protect(){if(host.snapshot)snapshotControls(element,'[data-workflow],[data-page],[data-convert="previous"],[data-convert="next"],[data-convert="expand-review"],[data-convert-dialog-close]');}
  protect();
  return{element,refresh:()=>{refresh();protect();},incomingEditor:(input:HTMLElement,preserve?:boolean)=>!host.snapshot&&element.contains(input)?converter?.incomingEditor(input,preserve):undefined,prepareToLeave,deactivate,saved:()=>converter?.saved()??Promise.resolve(),dispose:()=>{deactivate();promptParts.dispose();ingredientPopup.dispose();templateControls.dispose();attachmentControls.dispose();for(const binding of rawBindings.values())binding.journal.reset();rawBindings.clear();referenceComposing.clear();controller.abort();converter?.dispose();}};
}
