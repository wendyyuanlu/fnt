import {allTables,uid,type Workbook} from './model';
import {nutrients,nutritionFlow,type FoodValues,type NutritionBatch,type NutritionFlow,type NutritionRequestItem,type NutritionTarget} from './food-capture';
import {importTableServingFields} from './import-table-review';
import {mealLogContext} from './meal-log';
import {localToday} from './day-logging';
import {excelDateText} from './dates';
import {converterSignature,prepareNutritionApply,type ConverterReceipt} from './nutrition-apply';
import {toolbarIcon} from './icons';
import {createPanelContainer,panelBodyHtml,panelFooterHtml} from './panel-ui';
import {disclosureHeader,mountSelectDropdown} from './dropdown-ui';
export {disclosureHeader} from './dropdown-ui';
import {mountFieldKeyboards} from './touch-keyboard';
import {mountNutritionDisplay,nutritionFieldText,nutritionMetadata,nutritionText} from './display-values';
import {converterFields,converterMappingFields,converterLabels,hasNutritionTableIdentity,mapNutritionTable,nutritionTableWithoutRequestIdentity,parseNutritionTable,type ConverterField,type ParsedNutritionTable} from './nutrition-table';
import {importTableReview,missingNutritionItems,newConverterState,removeConverterRow,remapConverterTable,reviewNutritionTable,selectedNutritionItems,type ConverterReview,type ConverterState} from './nutrition-converter';
import {mapStandaloneTypeLabels,newStandaloneConverterState,preflightStandaloneImport,reviewStandaloneImport,remapStandaloneTable,standaloneDestinations,standaloneReview,standaloneSignature,standaloneTypeSelectionKey,type StandaloneReceipt,type StandaloneReview} from './nutrition-converter-import';
import {ingredientTypeDropdown,ingredientTypeOptions,resolveIngredientTypeSelectionInContext,type IngredientTypeSelection} from './ingredient-type';
import {mountModelessReview} from './modeless-review';
import {mountImportTablePreview} from './import-table-preview';
import './nutrition-converter.css';
import {snapshotControls,guardSnapshotEvents} from './snapshot-controls';
import {isLoggedNutritionCorrection,nutritionResponseRequest,nutritionRequestReview,resolveNutritionResponseBatch,UncapturedNutritionResponseError} from './nutrition-requests';
import {nutritionRecoveryCandidates,nutritionRecoveryDestinations,nutritionRecoveryIds,prepareNutritionRecovery,recoveredNutritionTable} from './nutrition-recovery';
import photoPrompt from './nutrition-photos-prompt.txt?raw';
import {nutritionMealChoices} from './nutrition-meals';

export interface ConverterMemorySave{storage:'memory';message:string}
function memorySave(value:unknown):value is ConverterMemorySave{
  return !!value&&typeof value==='object'&&'storage'in value&&value.storage==='memory'&&'message'in value&&typeof value.message==='string';
}
export interface ConverterPanelHost{
  snapshot?:true;
  flow?:NutritionFlow;
  book:()=>Workbook;state:()=>ConverterState|undefined;
  stage?:(next:ConverterState)=>void;
  beginLoggedCorrection?:(table:ParsedNutritionTable,input:{raw:string;html:string})=>ConverterState;
  recover?:(batch:NutritionBatch,review:ConverterState)=>ConverterState;
  change:(next:ConverterState)=>Promise<void|ConverterMemorySave>;
  apply:(review:ConverterReview)=>Promise<unknown>;
  receipts?:()=>readonly ConverterReceipt[];
  applyImport?:(review:StandaloneReview)=>Promise<unknown>;
  imports?:()=>readonly StandaloneReceipt[];
  sourceVersion?:()=>string|number;
  appliedSaved?:(review:ConverterState)=>boolean|undefined;
  appliedInMemory?:(review:ConverterState)=>boolean|undefined;
  memoryStorage?:()=>string|undefined;
  pendingApplyError?:(review:ConverterState)=>unknown;
  pendingSaveError?:(review:ConverterState)=>unknown;
  generateMissing?:(review:ConverterState)=>Promise<void>;
  error:(error:unknown,reportedInline?:true)=>void;
}
export type ConverterPreparedPlan={kind:'tracked';result:ReturnType<typeof prepareNutritionApply>}|{kind:'untracked';result:ReturnType<typeof reviewStandaloneImport>};
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const quantity=(values:{weight?:unknown;amount?:unknown;unit?:unknown})=>[values.weight!==undefined&&values.weight!==''?`${values.weight} g`:'',values.amount!==undefined&&values.amount!==''?`${values.amount} ${values.unit??''}`:''].filter(Boolean).join(' / ')||'Not supplied';
export function mountConverterPanel(host:ConverterPanelHost){
  const flow=host.flow??'master';
  const element=createPanelContainer('Import table'),controller=new AbortController();
  if(host.snapshot)guardSnapshotEvents(element,controller.signal);
  element.classList.add('nutrition-converter');
  const keyboards=mountFieldKeyboards(element,host.error,controller.signal);
  mountNutritionDisplay(element,'[data-convert-field]','convertField',(input,field)=>{
    const row=active().rows[Number(input.dataset.convertRow)];if(!row)throw Error('The nutrition review row changed. Reopen the current review before editing.');
    return row[field as ConverterField]??'';
  },host.error,controller.signal);
  element.innerHTML=`${panelBodyHtml(`
    <button type="button" data-convert="copy-photo-prompt">Copy photo prompt</button>
    <p class="muted" data-photo-copy-status role="status" hidden></p>
    <details class="converter-source dropdown-section" data-convert-source-panel open>${disclosureHeader('Paste table')}
      <label class="meal-log-field"><textarea rows="6" data-convert-source aria-label="Nutrition response" placeholder="Paste a Markdown, CSV, tab-separated or copied HTML table"></textarea></label>
      <button type="button" data-convert="process">Process table</button>
    </details>
    <div data-standalone-target hidden><label class="meal-log-field"><span>Add to</span><select data-import-target aria-label="New table destination"></select></label><label class="meal-log-field" data-import-date-label hidden><span>Date</span><input type="date" data-import-date aria-label="Master date"></label><label class="meal-log-field" data-import-meal-label hidden><span>Meal</span><select data-import-meal aria-label="Meal destination"></select></label><label class="meal-log-field" data-import-meal-position-label hidden><span>Position</span><select data-import-meal-position aria-label="Position within meal"></select></label></div>
    <p class="muted" data-master-type-notice hidden>Returned Type values are retained in this review, not written to Master. Use the Ingredients Type picker when adding an Ingredient.</p>
    <section data-convert-recovery aria-label="Recover nutrition response" hidden></section>
    <section data-convert-missing aria-label="Missing nutrition items" hidden></section>
    <section data-convert-review hidden aria-label="Review">
      <div class="converter-review-heading"><h3 data-preview-title>Review</h3><button type="button" data-convert="expand-review" aria-haspopup="dialog" aria-expanded="false">Expand table</button></div>
      <div data-convert-table-home><div data-convert-table-content>
      <div class="nutrition-converter-table" tabindex="0" aria-label="Editable nutrition table; scroll horizontally"><table class="spreadsheet-grid"><thead data-convert-head></thead><tbody data-convert-table></tbody></table></div>
      <nav class="converter-pages" data-convert-pages aria-label="Review pages" hidden><button type="button" class="icon-button" data-convert="previous" aria-label="Previous review rows" title="Previous review rows">${toolbarIcon('previous')}</button><span data-convert-count></span><button type="button" class="icon-button" data-convert="next" aria-label="Next review rows" title="Next review rows">${toolbarIcon('next')}</button></nav>
      </div></div>
      <section data-quantity-approvals aria-label="Consumed quantity approvals" hidden></section>
      <label class="inline"><input type="checkbox" data-convert-description>Remove description (OG name backed up in data, but hidden)</label>
      <details class="converter-details dropdown-section" data-convert-identities hidden>${disclosureHeader('Batch and Item IDs')}<label class="meal-log-field"><span>Response Batch ID</span><input data-convert-batch aria-label="Response Batch ID"></label><div data-item-identities></div></details>
    </section>
    <details class="converter-details dropdown-section" data-convert-mapping hidden>${disclosureHeader('Column mapping')}<div data-mapping-fields></div><button type="button" data-convert="remap">Rebuild mapped review (replaces edits)</button></details>
    <p class="muted" data-convert-status role="status" hidden></p>
    <div data-write-preview class="capture-original converter-write-preview" hidden></div>
  `)}${panelFooterHtml(`<button type="button" data-convert="validate" aria-label="Validate write-back preview" hidden>Review changes</button><button type="button" class="primary" data-convert="apply" aria-label="Add reviewed nutrition to table" disabled>Add to table</button><button type="button" class="icon-button" data-convert="generate-missing" aria-label="Generate prompt" title="Generate prompt" hidden>${toolbarIcon('generate-prompt')}</button><button type="button" data-convert="new-table" hidden>New table</button>`,{hidden:true})}
  `;
  const validationStatus=element.querySelector<HTMLElement>('[data-convert-status]')!;
  validationStatus.id='nutrition-import-status-'+uid();
  let state=structuredClone(host.state()??newConverterState(nutritionFlow(host.book(),flow)?.builder?.id)),page=0,pending=0,applying=false,saveError='',operationError='',disposed=false,previewSignature='',previewVersion:string|number=-1;
  let saveCause:string|undefined,operationCause:string|undefined,memoryMessage:string|undefined;
  let saveFailure:unknown;
  let previewTimer:ReturnType<typeof setTimeout>|undefined,previewGeneration=0;
  let chain=Promise.resolve(),queuedSave:{state:ConverterState;version:number;generation:number}|undefined,saveVersion=0,generation=0,renderedVersion:string|number|undefined;
  const dropdownPrefix='nutrition-converter-'+crypto.randomUUID(),dropdowns=new Map<HTMLSelectElement,ReturnType<typeof mountSelectDropdown>>();
  const $=<T extends HTMLElement=HTMLElement>(selector:string)=>element.querySelector<T>(selector)!;
  const tableContent=$('[data-convert-table-content]');
  const expandReview=$<HTMLButtonElement>('[data-convert="expand-review"]');
  const preview=mountImportTablePreview(host,{root:element,state:()=>state,changed:()=>edit(),rowEditor:index=>rowEditor(index),rowReader:index=>rowReader(index),linkedEditor:key=>linkedEditor(key),linkedReader:(key,values)=>linkedReader(key,values),literalType:index=>captureLiteralType(index),pendingChanged:()=>updateStatus(),selectType:(index,selection)=>selectStandaloneType(index,selection),resize:()=>scheduleReview(),removeRow:index=>{removeConverterRow(state,index,batch());preview.reset();edit();render();}});
  const pages=$('[data-convert-pages]');$('[data-quantity-approvals]').after(pages);tableContent.replaceChildren(preview.element);
  $('[data-preview-title]').parentElement!.hidden=true;
  const review=mountModelessReview({title:'Review changes',content:preview.expandedElement,measure:preview.measure,layout:preview.layout,onClose:preview.close});
  const reviewDialog=review.element,reviewHeading=review.heading,reviewTitle=review.title;
  reviewDialog.classList.add('converter-review-dialog');reviewDialog.dataset.convertDialog='';
  reviewHeading.dataset.convertDialogHeading='';reviewTitle.dataset.convertDialogTitle='';
  review.button.dataset.convertDialogClose='';review.button.setAttribute('aria-label','Close expanded review');review.body.dataset.convertDialogTable='';element.append(reviewDialog);
  const scheduleReview=review.schedule,closeReview=review.close,openReview=()=>{if(!preview.element.hidden){preview.open();review.open(expandReview);}};
  const active=()=>state.mode==='untracked'?(state.standalone??=newStandaloneConverterState()):state;
  const untracked=()=>state.mode==='untracked';
  const source=$<HTMLTextAreaElement>('[data-convert-source]');
  const batch=():NutritionBatch|undefined=>nutritionResponseRequest(host.book(),state.batch);
  const pendingMealItems=()=>{
    const ids=new Set(state.rows.map(row=>row.id));
    return batch()?.items.filter((item):item is Extract<NutritionRequestItem,{kind:'pending-meal'}>=>item.kind==='pending-meal'&&ids.has(item.id))??[];
  };
  const mealDestination=()=>{
    if(untracked())return state.standalone?.target?.kind==='meals'?state.standalone.target:undefined;
    const items=pendingMealItems(),first=items[0];
    if(!first)return;
    if(items.some(item=>JSON.stringify(item.target)!==JSON.stringify(first.target)))throw Error('Review meal ingredients for one captured Meals destination at a time.');
    const selected=state.choices[first.id]?.meal;
    return{...first.target,meal:items.every(item=>JSON.stringify(state.choices[item.id]?.meal)===JSON.stringify(selected))?selected:undefined};
  };
  let missingShape='',quantityApprovalShape='',missingPage=0,recoveryPage=0;
  let recoveryOptions:{owner:Workbook;version:string|number;destinations:ReturnType<typeof standaloneDestinations>;html:string}|undefined;
  let recoverySource:{raw:string;html:string;ids:string[];rows:ReturnType<typeof mapNutritionTable>}|undefined;
  const missing=()=>{const current=batch();return current?missingNutritionItems(state,current):[];};
  const renderMissing=()=>{
    const items=missing(),root=$('[data-convert-missing]');
    missingPage=Math.min(missingPage,Math.max(0,Math.ceil(items.length/30)-1));
    const visible=items.slice(missingPage*30,(missingPage+1)*30),shape=JSON.stringify([state.batch,missingPage,items.map(item=>item.id)]);
    root.hidden=!items.length;
    if(shape!==missingShape){
      missingShape=shape;
      root.innerHTML=items.length?`<h4>Missing items</h4>${visible.map(item=>`<div class="button-row" data-missing-row="${esc(item.id)}"><label class="inline"><input type="checkbox" data-missing-selected="${esc(item.id)}" aria-label="Generate nutrition for ${esc(item.name)}"></label><label class="meal-log-field"><input data-field-variant="underline" data-missing-name="${esc(item.id)}" aria-label="Missing item name for ${esc(item.name)}"></label></div>`).join('')}${items.length>30?`<nav class="converter-pages" aria-label="Missing item pages"><button type="button" class="icon-button" data-convert="missing-previous" aria-label="Previous missing items" ${missingPage===0?'disabled':''}>${toolbarIcon('previous')}</button><span>${missingPage*30+1}–${Math.min(items.length,(missingPage+1)*30)} of ${items.length}</span><button type="button" class="icon-button" data-convert="missing-next" aria-label="Next missing items" ${(missingPage+1)*30>=items.length?'disabled':''}>${toolbarIcon('next')}</button></nav>`:''}`:'';
    }
    const rows=new Map([...root.querySelectorAll<HTMLElement>('[data-missing-row]')].map(row=>[row.dataset.missingRow,row]));
    for(const item of visible){
      const row=rows.get(item.id)!;
      const input=row.querySelector<HTMLInputElement>('[data-missing-name]')!,selected=row.querySelector<HTMLInputElement>('[data-missing-selected]')!,choice=state.choices[item.id]?.followup;
      if(input!==document.activeElement)input.value=choice?.name??item.name;
      selected.checked=choice?.selected??false;
    }
    return items;
  };
  const trackedReview=(current=batch())=>{
    if(!current)throw Error('Open the nutrition batch before validation.');
    return importTableReview(state,current);
  };
  const message=(error:unknown)=>error instanceof Error?error.message:String(error);
  const sourceVersion=()=>host.sourceVersion?.()??host.book().revision;
  const token=()=>untracked()?state.standalone!.operation:state.batch;
  const clearPreview=()=>{if(previewTimer!==undefined){clearTimeout(previewTimer);previewTimer=undefined;}previewGeneration++;previewSignature='';$('[data-write-preview]').textContent='';$('[data-write-preview]').hidden=true;};
  const refreshDropdowns=()=>{
    for(const [select,control]of dropdowns){
      if(!element.contains(select)){control.close();dropdowns.delete(select);}
      else{if(select.disabled)control.close();control.refresh();}
    }
    for(const select of element.querySelectorAll<HTMLSelectElement>('select')){
      if(dropdowns.has(select))continue;
      const identity=select.dataset.recoveryId?'recovery-'+select.dataset.recoveryId:select.hasAttribute('data-import-target')?'import-target':select.hasAttribute('data-import-meal')?'import-meal':select.hasAttribute('data-import-meal-position')?'import-meal-position':select.dataset.importType!==undefined?'import-type-'+select.dataset.importType:select.dataset.map!==undefined?'mapping-'+select.dataset.map:select.dataset.targetId?'destination-'+select.dataset.targetId:'manual-'+select.dataset.linkedManual;
      select.id=dropdownPrefix+'-'+encodeURIComponent(identity);
      if(!select.hasAttribute('aria-label'))select.setAttribute('aria-label','Import table choice');
      dropdowns.set(select,mountSelectDropdown(select));
    }
  };
  const signature=()=>untracked()?standaloneSignature(mapStandaloneTypeLabels(host.book(),standaloneReview(state.standalone!))):converterSignature(trackedReview());
  const issues=()=>{
    if(state.paste)return['Process the current paste before applying.'];
    if(untracked()){
      try{
        preflightStandaloneImport(host.book(),standaloneReview(state.standalone!));
        return host.applyImport?[]:['Adding new tables is not available in this host yet. Your review is saved; nothing has been added.'];
      }catch(error){return[message(error)];}
    }
    const current=batch();if(!current)return['This response has no saved nutrition request. Open its original request in Get nutrition before processing it.'];
    if(current.id!==state.batch)return['This review belongs to another batch. Reopen its matching batch.'];
    try{
      const names=new Map(current.items.map(item=>[item.id,item.name]));
      return reviewNutritionTable(current,trackedReview(current)).issues.map(issue=>`${issue.item?(names.get(issue.item)??issue.item)+': ':''}${issue.message}`);
    }catch(error){return[message(error)];}
  };
  const updateStatus=()=>{
    if(disposed)return;
    const reviewFailure=host.pendingSaveError?.(state);
    if(reviewFailure!==undefined&&!saveError){
      saveFailure=reviewFailure;saveCause=message(reviewFailure).replace(/\r\n?/g,'\n').trim();
      saveError=`Could not save converter review: ${message(reviewFailure)}`;
    }
    const retained=host.memoryStorage?host.memoryStorage():memoryMessage;
    const appliedMemory=active().status==='applied'&&!saveError&&!!retained&&(host.appliedInMemory?host.appliedInMemory(state)===true:!!memoryMessage);
    if(active().status==='applied'&&!appliedMemory){
      const saved=host.appliedSaved?.(state);
      if(saved===false&&!saveError){
        const cause=host.pendingApplyError?.(state)??Error('The staged Add is still waiting for durable storage.');
        saveFailure=cause;
        saveCause=message(cause).replace(/\r\n?/g,'\n').trim();
        saveError=`Write-back is staged in memory but not saved: ${message(cause)}. Keep this page open. Use Add to table to finish saving; rows will not be added again.`;
      }else if(saved===true&&saveError.startsWith('Write-back is staged in memory but not saved:'))saveError='';
    }
    const current=active(),problems=issues(),locked=applying||current.status==='applied'||!!state.paste;
    const missingItems=renderMissing(),hasReview=current.rows.length>0||state.standalone?.status==='applied'||missingItems.length>0;
    renderQuantityApprovals();
    $('.capture-footer').hidden=!hasReview;
    let currentSignature='';try{currentSignature=signature();}catch{}
    const savingApplied=current.status==='applied'&&!!saveError&&!state.paste;
    const blocked=!!problems.length||!!pending||locked;
    const apply=$<HTMLButtonElement>('[data-convert="apply"]'),validate=$<HTMLButtonElement>('[data-convert="validate"]');
    apply.disabled=!!pending||applying||preview.pending()||(!savingApplied&&(blocked||!previewSignature||previewSignature!==currentSignature||previewVersion!==sourceVersion()));
    apply.title=apply.disabled?[saveError,operationError,problems[0]].filter(Boolean).join('\n'):'';
    const memoryStatus=retained?(appliedMemory?'Added in current memory only. Not saved locally or synced. Keep this page open and download an independent backup.':retained):'';
    const status=[...new Set([saveError,operationError,hasReview?problems[0]:'',memoryStatus].filter(Boolean))].join('\n');
    validationStatus.textContent=status;validationStatus.hidden=!status;
    const cause=saveError?saveCause:operationError?operationCause:undefined;
    if(status&&cause!==undefined)validationStatus.dataset.convertError=cause;else delete validationStatus.dataset.convertError;
    if(saveError&&saveCause!==undefined)validationStatus.dataset.convertSaveError=saveCause;else delete validationStatus.dataset.convertSaveError;
    if(status)apply.setAttribute('aria-describedby',validationStatus.id);else apply.removeAttribute('aria-describedby');
    validate.disabled=blocked||!!saveError||preview.pending();
    const target=untracked()?state.standalone?.target:undefined;
    apply.textContent=appliedMemory?'Added in memory':current.status==='applied'&&!saveError?'Added to table':'Add to table';
    apply.setAttribute('aria-label','Add reviewed nutrition to table');
    validate.textContent=untracked()?'Review Add':'Review changes';
    const generate=$<HTMLButtonElement>('[data-convert="generate-missing"]');
    generate.hidden=!missingItems.some(item=>state.choices[item.id]?.followup?.selected);
    generate.disabled=!host.generateMissing||!!pending||!!saveError||applying||preview.pending();
    const next=$<HTMLButtonElement>('[data-convert="new-table"]');next.hidden=state.standalone?.status!=='applied';next.disabled=!!pending||!!saveError||applying;
    element.setAttribute('aria-busy',String(applying));
    for(const input of element.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('input,textarea,select')){
      if(preview.element.contains(input)||preview.expandedElement.contains(input))continue;
      input.disabled=input===source||input.hasAttribute('data-recovery-id')||input.hasAttribute('data-recovery-date')?applying||savingApplied:input.hasAttribute('data-missing-name')||input.hasAttribute('data-missing-selected')?applying||!!state.paste:locked;
    }
    $<HTMLButtonElement>('[data-convert="process"]').disabled=applying||current.status==='applied'&&!state.paste;
    $<HTMLButtonElement>('[data-convert="remap"]').disabled=locked;
    for(const button of element.querySelectorAll<HTMLButtonElement>('[data-convert-recovery] button')){
      button.disabled=applying||button.dataset.convert==='recovery-previous'&&recoveryPage===0||button.dataset.convert==='recovery-next'&&recoveryPage>=(recoverySource?.ids.length??0)-1;
    }
    refreshDropdowns();keyboards.refresh();preview.sync();
    if(state.paste)for(const surface of [preview.element,preview.expandedElement])for(const input of surface.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLButtonElement>('input,textarea,select,button'))input.disabled=true;
    if(host.snapshot){
      element.setAttribute('aria-description','Saved comparison snapshot (read-only)');
      snapshotControls(element,'[data-convert="previous"],[data-convert="next"],[data-convert="expand-review"],[data-convert-dialog-close]');
    }
  };
  const persist=()=>{
    if(host.snapshot)throw Error('Comparison snapshots cannot save or apply converter changes.');
    const snapshot=structuredClone(state),version=++saveVersion;
    try{host.stage?.(structuredClone(snapshot));}
    catch(error){saveFailure=error;saveCause=message(error).replace(/\r\n?/g,'\n').trim();saveError=`Could not stage converter review: ${message(error)}`;host.error(error);updateStatus();return;}
    queuedSave={state:snapshot,version,generation};
    if(pending){updateStatus();return;}
    pending=1;
    chain=(async()=>{
      while(queuedSave){
        const next=queuedSave;queuedSave=undefined;
        try{const saved=await host.change(next.state);if(next.generation===generation&&next.version===saveVersion){saveError='';memoryMessage=memorySave(saved)?saved.message:undefined;}}
        catch(error){if(next.generation===generation&&next.version===saveVersion){saveFailure=error;saveCause=message(error).replace(/\r\n?/g,'\n').trim();saveError=`Could not save converter review: ${message(error)}`;updateStatus();host.error(error,true);}}
      }
      pending=0;updateStatus();
    })();updateStatus();
  };
  const edit=()=>{
    active().status='editing';operationError='';clearPreview();preview.update(undefined,state);expandReview.disabled=preview.element.hidden;
    const version=previewGeneration,operation=token();
    previewTimer=setTimeout(()=>{
      previewTimer=undefined;if(disposed||version!==previewGeneration||operation!==token()||applying)return;
      refreshPreview();updateStatus();scheduleReview();
    },250);
    persist();
  };
  const editSource=()=>{operationError='';clearPreview();persist();};
  const editMissing=()=>{if(active().status==='applied'){operationError='';persist();}else edit();};
  const editRow=(index:number,field:ConverterField,value:string)=>{
    const row=active().rows[index];if(!row)throw Error('The nutrition review row changed. Reopen the current review before editing.');
    if(!untracked()){
      const item=batch()?.items.find(item=>item.id===row.id),quantityAcknowledged=state.choices[row.id]?.quantityAcknowledged,meal=state.choices[row.id]?.meal;
      const serving=item?.kind==='draft'&&(field==='weight'||field==='amount'||field==='unit');
      if(serving&&!quantityAcknowledged)for(const quantity of ['weight','amount','unit'] as const)row[quantity]=item.values[quantity]??'';
      delete state.choices[row.id];
      if(item?.kind==='pending-meal'&&field!=='id'&&meal)state.choices[row.id]={meal};
      if(item?.kind==='draft'&&field!=='id'&&(serving||quantityAcknowledged))state.choices[row.id]={quantityAcknowledged:true};
      for(const input of element.querySelectorAll<HTMLInputElement>('input[data-review-id]'))if(input.dataset.reviewId===row.id)input.checked=input.dataset.reviewChoice==='quantityAcknowledged'&&state.choices[row.id]?.quantityAcknowledged===true;
    }
    row[field]=value;
    if(!untracked()&&field==='id')delete state.choices[row.id];
    if(field==='name'&&!untracked()){
      const label=$('[data-item-identities]').querySelector(`[data-convert-row="${index}"]`)?.closest('label')?.querySelector('span');if(label)label.textContent=`${index+1}. ${row.name}`;
    }
    for(const input of element.querySelectorAll<HTMLInputElement>(`[data-convert-row="${index}"][data-convert-field="${field}"]`)){
      if(input!==document.activeElement)input.value=nutritionFieldText(field,value);
    }
    if(field==='id')renderIdentities();
    edit();
  };
  const captureRow=(index:number)=>{
    const owner=active(),row=owner.rows[index];
    if(!Number.isInteger(index)||index<0||!row)throw Error('The nutrition review row changed. Reopen the current review before editing.');
    const request=token(),current=()=>!disposed&&active()===owner&&token()===request&&owner.rows[index]===row;
    return{owner,row,current};
  };
  const rowReader=(index:number)=>{
    const {row,current}=captureRow(index);
    return{current,value:(field:Exclude<ConverterField,'type'>)=>{
      if(!current())throw Error('The nutrition review row changed. Reopen the current review before editing.');
      if(!converterFields.includes(field))throw Error('The nutrition review field is unavailable. Use the existing Type picker for Type changes.');
      return row[field];
    }};
  };
  const captureLinked=(key:string)=>{
    const owner=state,request=batch(),intent=request?.linkedIntents?.find(intent=>intent.key===key);
    if(untracked()||!request||!intent)throw Error('The reviewed cell has no authentic captured linked intent.');
    const operation=token(),captured=JSON.stringify(intent),current=()=>!disposed&&state===owner&&!untracked()&&token()===operation&&batch()?.id===request.id&&JSON.stringify(batch()?.linkedIntents?.find(intent=>intent.key===key))===captured;
    return{owner,current};
  };
  const linkedField=(field:Exclude<ConverterField,'type'>)=>{
    const name=field==='name'?'food':field,key=['food' as const,...importTableServingFields,...nutrients].find(key=>key===name);
    if(!key)throw Error('The captured linked review field is unavailable.');
    return key;
  };
  const linkedReader=(key:string,values:()=>FoodValues)=>{
    const {owner,current}=captureLinked(key);
    return{current,value:(field:Exclude<ConverterField,'type'>)=>{
      if(!current())throw Error('The captured linked review row changed. Reopen the current review before editing.');
      const name=linkedField(field),edits=owner.linkedChoices[key]?.values;
      return edits&&Object.hasOwn(edits,name)?edits[name]??'':values()[name]??'';
    }};
  };
  const linkedEditor=(key:string)=>{
    const {owner,current}=captureLinked(key);
    return(field:Exclude<ConverterField,'type'>,value:string)=>{
      if(!current()||applying||owner.paste||owner.status==='applied')throw Error('The captured linked review row changed or is no longer editable. Reopen the current review before editing.');
      const name=linkedField(field),selected=owner.linkedChoices[key]??{};
      owner.linkedChoices[key]={...selected,include:selected.include!==false,values:{...selected.values,[name]:value}};
      if(importTableServingFields.includes(name as typeof importTableServingFields[number])&&owner.preview?.[key])owner.preview[key].overwriteMaster=false;
      edit();
    };
  };
  const captureLiteralType=(index:number)=>{
    const standalone=state.standalone;
    if(!untracked()||!standalone||standalone.target?.kind!=='master')throw Error('The returned Type field is only editable in its Master review.');
    const captured=captureRow(index);
    if(captured.owner!==standalone)throw Error('The returned Type field is unavailable.');
    const current=()=>captured.current()&&state.mode==='untracked'&&state.standalone===standalone&&standalone.target?.kind==='master';
    return{current,value:()=>{
      const value=captured.row.type;
      if(!current())throw Error('The returned Type review row changed. Reopen the current review before editing.');
      return value??'';
    },set:(value:string)=>{
      if(!current()||applying||state.paste||standalone.status==='applied')throw Error('The returned Type review row changed or is no longer editable. Reopen the current review before editing.');
      editRow(index,'type',value);
    }};
  };
  const rowEditor=(index:number)=>{
    const {owner,current}=captureRow(index);
    return(field:Exclude<ConverterField,'type'>,value:string)=>{
      if(!current()||applying||state.paste||owner.status==='applied')throw Error('The nutrition review row changed or is no longer editable. Reopen the current review before editing.');
      if(!converterFields.includes(field))throw Error('The nutrition review field is unavailable. Use the existing Type picker for Type changes.');
      editRow(index,field,value);
    };
  };
  const selectStandaloneType=(index:number,selection:IngredientTypeSelection|null)=>{
    const standalone=state.standalone;
    if(!untracked()||!standalone?.rows[index]||standalone.target?.kind!=='ingredients'||applying||state.paste||standalone.status==='applied')throw Error('The Ingredient review changed or is no longer editable.');
    let selected=selection;
    if(selected){
      const context=ingredientTypeDropdown(host.book(),{table:standalone.target.table,column:standalone.target.fields.type!});
      const choice=resolveIngredientTypeSelectionInContext(context,selected);
      const selectedKey=standaloneTypeSelectionKey({...selected,value:choice.value,source:choice.source});
      selected=ingredientTypeOptions(context).find(option=>standaloneTypeSelectionKey(option.selection)===selectedKey)?.selection??null;
      if(!selected)throw Error('The Type dropdown changed. Reopen it and choose its option again.');
    }
    const selections=standalone.typeSelections?[...standalone.typeSelections]:standalone.rows.map(()=>null);
    selections[index]=selected;standalone.typeSelections=selections;
    const key=`${standalone.operation}:${index}`,legacy=standalone.preview?.[key];
    if(legacy&&'typeSelection'in legacy){
      delete legacy.typeSelection;
      if(!Object.keys(legacy).length)delete standalone.preview![key];
      if(!Object.keys(standalone.preview!).length)delete standalone.preview;
    }
    standalone.types[index]=selected?.value??'';standalone.rows[index].type=standalone.types[index];edit();
  };
  const refreshPreview=()=>{
    if(previewTimer!==undefined){clearTimeout(previewTimer);previewTimer=undefined;}
    const current=active();let plan:ConverterPreparedPlan|undefined;
    if(current.parsed&&current.raw===current.processedRaw&&!current.pendingMapping&&!issues().length){
      try{
        if(untracked())plan={kind:'untracked',result:reviewStandaloneImport(host.book(),standaloneReview(state.standalone!),host.imports?.()??[])};
        else{
          const currentBatch=batch();if(!currentBatch)throw Error('Open the nutrition batch before validation.');
          plan={kind:'tracked',result:prepareNutritionApply(host.book(),currentBatch,trackedReview(currentBatch),host.receipts?.()??[])};
        }
        previewSignature=signature();previewVersion=sourceVersion();
      }catch(error){operationError=message(error);host.error(error);}
    }
    preview.update(plan,state);
    $('[data-convert-review]').hidden=!current.parsed&&!plan;
    expandReview.disabled=preview.element.hidden;
  };
  const destinationLabel=(target:NutritionTarget|undefined)=>target?allTables(host.book()).find(table=>table.id===target.table)?.name??'Destination removed':'Choose a destination';
  const targets=()=>host.book().sheets.flatMap(sheet=>{
    try{const context=mealLogContext(host.book(),sheet);return[{sheet:sheet.id,table:context.table.id,label:`${sheet.name} / ${context.table.name}`}];}catch{return[];}
  });
  const checkbox=(id:string,field:string,checked:boolean|undefined,label:string)=>`<label class="inline"><input type="checkbox" data-review-choice="${field}" data-review-id="${esc(id)}" ${checked?'checked':''}>${label}</label>`;
  const renderQuantityApprovals=()=>{
    const root=$('[data-quantity-approvals]'),captured=untracked()?undefined:batch(),items=new Map((captured?selectedNutritionItems(captured):[]).map(item=>[item.id,item]));
    const rows=state.rows.slice(page*30,(page+1)*30).filter(row=>{
      const item=items.get(row.id);
      return item?.kind==='logged'||item?.kind==='draft'&&(state.choices[row.id]?.quantityAcknowledged||[row.weight,row.amount,row.unit].some(value=>value.trim()));
    });
    const shape=JSON.stringify([captured?.id,page,rows.map(row=>[row.id,row.name,quantity(row)])]);
    root.hidden=untracked()||!rows.length;
    if(shape!==quantityApprovalShape){
      quantityApprovalShape=shape;
      root.innerHTML=root.hidden?'':rows.map(row=>checkbox(row.id,'quantityAcknowledged',state.choices[row.id]?.quantityAcknowledged,`I verified the nutrition for ${esc(row.name)} (${esc(quantity(row))}) describes the intended consumed portion and approve replacing its changed quantities.`)).join('');
    }
    for(const input of root.querySelectorAll<HTMLInputElement>('[data-review-id]'))input.checked=state.choices[input.dataset.reviewId!]?.quantityAcknowledged===true;
  };
  const approvals=(id:string,item:NutritionRequestItem|undefined)=>{
    const choice=state.choices[id];
    if(!item)return'';
    const reference=item.kind==='ingredient'||item.kind==='pending-ingredient';
    const referenceLabel=item.kind==='pending-ingredient'&&item.reference.mode==='quantity'
      ?'I verified ALL nutrients and AI-computed Grams use the captured Ingredient quantity reference.'
      :'I verified ALL nutrients use the captured Ingredient reference, regardless of returned quantities.';
    const destination=item.kind==='draft'&&!item.loggingTarget?`<label class="meal-log-field"><span>Destination for this legacy Draft</span><select data-target-id="${esc(id)}" aria-label="Destination ${esc(id)}"><option value="">Choose destination</option>${targets().map(target=>`<option value="${esc(target.table)}" ${choice?.target?.table===target.table?'selected':''}>${esc(target.label)}</option>`).join('')}</select></label>`:'';
    return destination+(reference?checkbox(id,'referenceAcknowledged',choice?.referenceAcknowledged,referenceLabel):'')+
      (nutrients.some(field=>item.values[field]?.trim())?checkbox(id,'overwrite',choice?.overwrite,"Allow replacement of this request's existing nutrition values after review."):'');
  };
  const renderIdentities=()=>{
    const current=active(),rows=current.rows.slice(page*30,(page+1)*30),focused=document.activeElement;
    const selection=focused instanceof HTMLInputElement&&focused.dataset.convertField==='id'
      ?{row:focused.dataset.convertRow,start:focused.selectionStart,end:focused.selectionEnd,direction:focused.selectionDirection}:undefined;
    const input=(index:number)=>`<span class="meal-log-input"><input data-convert-row="${index}" data-convert-field="id" aria-label="Row ${index+1} Item ID" value="${esc(current.rows[index].id)}"></span>`;
    const seen=new Set(state.rows.map(row=>row.id)),captured=untracked()?undefined:batch(),selected=captured?selectedNutritionItems(captured):[],items=new Map(selected.map(item=>[item.id,item]));
    const returned=new Map(Object.entries(captured?.recovery?.itemIds??{}).map(([returned,captured])=>[captured,returned]));
    $('[data-item-identities]').innerHTML=untracked()?'':(captured?.recovery?`<p class="muted">Confirmed recovery mapping. Original Batch ID: ${esc(captured.recovery.responseBatch||'Not present in the returned response')}. The original pasted response is preserved.</p>`:'')+rows.map((row,index)=>`<label class="meal-log-field"><span>${page*30+index+1}. ${esc(row.name)}${returned.has(row.id)?` - Returned Item ID: ${esc(returned.get(row.id))}`:''}</span>${input(page*30+index)}</label>${approvals(row.id,items.get(row.id))}`).join('')+
      selected.filter(item=>!seen.has(item.id)).map(item=>`<label class="meal-log-field"><span>${esc(item.name)} - reason for not applying</span><input data-missing-id="${esc(item.id)}" aria-label="Missing result reason ${esc(item.id)}" value="${esc(state.choices[item.id]?.missingReason??'')}"></label>`).join('');
    $('[data-convert-count]').textContent=rows.length?`${page*30+1}-${page*30+rows.length} of ${current.rows.length}`:'No rows';
    $('[data-convert-pages]').hidden=untracked()||current.rows.length<=30;
    $<HTMLButtonElement>('[data-convert="previous"]').disabled=page===0;
    $<HTMLButtonElement>('[data-convert="next"]').disabled=(page+1)*30>=current.rows.length;
    refreshDropdowns();keyboards.refresh();
    if(selection){
      const restored=element.querySelector<HTMLInputElement>(`[data-convert-row="${selection.row}"][data-convert-field="id"]`);
      restored?.focus({preventScroll:true});
      if(restored&&selection.start!==null&&selection.end!==null)restored.setSelectionRange(selection.start,selection.end,selection.direction??undefined);
    }
  };
  const defaultImportTarget=()=>{
    const current=state.standalone;
    if(!untracked()||!current?.parsed||current.status==='applied')return false;
    if(current.target&&(flow==='master'||current.target.kind===flow))return false;
    const target=standaloneDestinations(host.book(),flow==='meals').find(target=>target.kind===flow);
    if(!target){
      if(flow==='ingredients')throw Error('Restore the configured Ingredients table before adding Ingredients.');
      if(flow==='meals')throw Error('Restore the Meals table before importing meal rows.');
      return false;
    }
    current.target=target;current.typeSelections=undefined;
    state.standalone=mapStandaloneTypeLabels(host.book(),current);
    return true;
  };
  const defaultImportDate=()=>{
    const current=state.standalone;
    if(!untracked()||!current?.parsed||current.target?.kind!=='master'||current.date||current.status==='applied')return false;
    const today=excelDateText(localToday());
    if(!today)throw Error('The local calendar date is unavailable. Choose a Master date.');
    current.date=today;return true;
  };
  const render=()=>{
    if(disposed)return;
    try{
      const targetChanged=defaultImportTarget(),dateChanged=defaultImportDate();
      if(targetChanged||dateChanged)persist();
    }catch(error){operationError=message(error);host.error(error);}
    const current=active(),standalone=state.standalone;
    renderedVersion=sourceVersion();
    if(document.activeElement!==source)source.value=state.paste?.raw??current.raw;
    renderRecovery();
    $('[data-convert-review]').hidden=!current.parsed;
    $('[data-convert-mapping]').hidden=!current.parsed;
    $('[data-standalone-target]').hidden=!current.parsed||(untracked()?flow==='ingredients':!pendingMealItems().length);
    $<HTMLSelectElement>('[data-import-target]').closest('label')!.hidden=!untracked();
    if(untracked()){
      let destinations:ReturnType<typeof standaloneDestinations>=[];
      try{destinations=standaloneDestinations(host.book(),flow==='meals').filter(target=>flow!=='meals'||target.kind==='meals');}catch(error){operationError=message(error);host.error(error);}
      destinations.sort((a,b)=>Number(b.kind==='ingredients')-Number(a.kind==='ingredients'));
      $<HTMLSelectElement>('[data-import-target]').innerHTML=`${standalone?.target?'':'<option value="">Choose a destination</option>'}${destinations.map(target=>`<option value="${esc(target.kind+':'+target.table)}" ${standalone?.target?.kind===target.kind&&standalone.target.table===target.table?'selected':''}>${esc(target.label)}</option>`).join('')}`;
    }
    $('[data-import-date-label]').hidden=!untracked()||standalone?.target?.kind!=='master';
    const mealTarget=mealDestination();
    $('[data-import-meal-label]').hidden=!mealTarget;
    $('[data-import-meal-position-label]').hidden=!mealTarget;
    if(mealTarget){
      try{
        const meals=nutritionMealChoices(host.book(),mealTarget),selected=meals.find(meal=>meal.row===mealTarget.meal?.recipe),after=mealTarget.meal?.after;
        $<HTMLSelectElement>('[data-import-meal]').innerHTML=`<option value="">Choose a meal</option>${mealTarget.meal&&!selected?`<option value="${esc(mealTarget.meal.recipe)}" selected disabled>Meal unavailable</option>`:''}${meals.map(meal=>`<option value="${esc(meal.row)}" ${selected===meal?'selected':''}>${esc(meal.label)}</option>`).join('')}`;
        $<HTMLSelectElement>('[data-import-meal-position]').innerHTML=`<option value="">At end (default)</option>${after&&!selected?.positions.some(position=>position.row===after)?`<option value="${esc(after)}" selected disabled>Position unavailable</option>`:''}${selected?.positions.map(position=>`<option value="${esc(position.row)}" ${position.row===after?'selected':''}>${esc(position.label)}</option>`).join('')??''}`;
      }catch(error){operationError=message(error);host.error(error);}
    }
    const typeNotice=$('[data-master-type-notice]');
    typeNotice.hidden=!untracked()||!standalone?.target||standalone.target.kind==='ingredients'||!standalone.rows.some(row=>row.type?.trim());
    typeNotice.textContent=`Returned Type values are retained in this review, not written to ${standalone?.target?.kind==='meals'?'Meals':'Master'}. Use the Ingredients Type picker when adding an Ingredient.`;
    $<HTMLInputElement>('[data-import-date]').value=standalone?.date??'';
    $<HTMLInputElement>('[data-convert-description]').checked=current.removeDescription;
    $<HTMLInputElement>('[data-convert-batch]').value=state.parsed?.batch??'';
    $('[data-convert-identities]').hidden=untracked();
    $('[data-mapping-fields]').innerHTML=current.parsed?.headers.map((header,index)=>`<label class="meal-log-field"><span>${esc(header)}</span><select data-map="${index}" aria-label="Map ${esc(header)}">${[...converterMappingFields,'extra'].map(field=>`<option value="${field}" ${(current.pendingMapping??current.parsed!.mapping)[index]===field?'selected':''}>${field==='extra'?'Retain as extra source field':esc(converterLabels[field as ConverterField])}</option>`).join('')}</select></label>`).join('')??'';
    if(current.pendingMapping)$<HTMLDetailsElement>('[data-convert-mapping]').open=true;
    page=Math.min(page,Math.max(0,Math.ceil(current.rows.length/30)-1));
    const ingredient=untracked()&&standalone?.target?.kind==='ingredients';
    $('[data-preview-title]').textContent=ingredient?'Ingredients preview':untracked()?(standalone?.target?.kind==='master'?'Master preview':mealTarget?'Meals preview':'Table preview'):'Review';
    renderIdentities();
    refreshPreview();
    if(preview.element.hidden)closeReview();else{reviewTitle.textContent='Review changes';scheduleReview();}
    updateStatus();
  };
  const renderRecovery=()=>{
    const root=$('[data-convert-recovery]'),draft=state.recoveryDraft;root.hidden=!draft;
    if(!draft){root.replaceChildren();return;}
    if(!recoverySource||recoverySource.raw!==draft.raw||recoverySource.html!==draft.html){
      const table=parseNutritionTable(draft.raw,draft.html);
      recoverySource={raw:draft.raw,html:draft.html,ids:nutritionRecoveryIds(table),rows:mapNutritionTable(table)};
    }
    const {ids,rows}=recoverySource;
    const owner=host.book(),version=sourceVersion();
    if(!recoveryOptions||recoveryOptions.owner!==owner||recoveryOptions.version!==version){
      const candidates=nutritionRecoveryCandidates(owner,flow),destinations=nutritionRecoveryDestinations(owner,flow);
      recoveryOptions={owner,version,destinations,html:candidates.map(item=>`<option value="${esc('source:'+item.key)}">${esc(item.kind==='ingredient'?'Update Ingredient':item.kind==='logged'?'Update logged row':'Log Draft')}: ${esc(item.name)}${item.date!==undefined?' - '+esc(item.date):''} (${esc(item.key)})</option>`).join('')+destinations.map(target=>`<option value="${esc('new:'+target.table)}">Create new row: ${esc(target.label)}</option>`).join('')};
    }
    recoveryPage=Math.min(recoveryPage,Math.max(0,ids.length-1));
    root.innerHTML=`<h3>Recover response</h3><p>The saved request is missing. Your original response is retained. Verify each stable source or explicitly choose where its nutrition belongs. Names and row order are not used to match. Creating a new row may duplicate an earlier import if its receipt was also lost; check the current tables first.</p>${ids.slice(recoveryPage,recoveryPage+1).map(id=>{
      const index=recoveryPage;
      const choice=draft.choices[id],value=choice?.destination??'';
      const needsDate=recoveryOptions!.destinations.some(target=>target.kind==='master'&&value==='new:'+target.table);
      return`<label class="meal-log-field"><span>${esc(rows[index].name)} (${esc(id)})</span><select data-recovery-id="${esc(id)}" aria-label="Recovery destination for ${esc(rows[index].name)} (${esc(id)})"><option value="">Choose a destination</option><option value="verified">Verify surviving original freeform identity</option>${recoveryOptions!.html}</select></label><label class="meal-log-field" data-recovery-date-label ${needsDate?'':'hidden'}><span>Date for ${esc(rows[index].name)} (${esc(id)})</span><input type="date" data-recovery-date="${esc(id)}" value="${esc(choice?.date??'')}" aria-label="Recovery date for ${esc(rows[index].name)} (${esc(id)})"></label>`;
    }).join('')}${ids.length>1?`<nav class="converter-pages" aria-label="Recovery pages"><button type="button" data-convert="recovery-previous">Previous</button><span>${recoveryPage+1} / ${ids.length}</span><button type="button" data-convert="recovery-next">Next</button></nav>`:''}<button type="button" data-convert="confirm-recovery">Confirm destinations and review nutrition</button>`;
    const select=root.querySelector<HTMLSelectElement>('[data-recovery-id]')!;
    select.value=draft.choices[ids[recoveryPage]]?.destination??'';
  };
  element.addEventListener('paste',event=>{
    if(event.target!==source||!event.clipboardData||applying)return;
    const text=event.clipboardData.getData('text/plain'),html=event.clipboardData.getData('text/html');if(!html)return;
    event.preventDefault();
    const start=source.selectionStart,end=source.selectionEnd,whole=start===0&&end===source.value.length||!source.value;
    source.setRangeText(text,start,end,'end');delete state.recoveryDraft;$('[data-convert-recovery]').hidden=true;state.paste={raw:source.value,html:whole?html:''};editSource();
  },{signal:controller.signal});
  element.addEventListener('input',event=>{
    const input=event.target;
    if(!(input instanceof HTMLInputElement||input instanceof HTMLTextAreaElement)||applying||event instanceof InputEvent&&event.isComposing)return;
    if(input===source){delete state.recoveryDraft;state.paste={raw:input.value,html:''};$('[data-convert-recovery]').hidden=true;editSource();return;}
    if(input.dataset.recoveryDate&&state.recoveryDraft){
      const id=input.dataset.recoveryDate,choice=state.recoveryDraft.choices[id]??{destination:'',date:''};
      state.recoveryDraft.choices={...state.recoveryDraft.choices,[id]:{...choice,date:input.value}};persist();return;
    }
    if(input.dataset.missingName&&!state.paste){
      const id=input.dataset.missingName;if(!missing().some(item=>item.id===id))throw Error('The missing item changed. Reopen this review.');
      state.choices[id]={...state.choices[id],followup:{selected:state.choices[id]?.followup?.selected??false,name:input.value}};
      editMissing();return;
    }
    if(active().status==='applied'||state.paste)return;
    if(input.hasAttribute('data-convert-batch')&&state.parsed)state.parsed.batch=input.value;
    else if(input.hasAttribute('data-import-date'))state.standalone!.date=input.value;
    else if(input.dataset.convertRow!==undefined&&input.dataset.convertField){
      const index=Number(input.dataset.convertRow),field=input.dataset.convertField as ConverterField,row=active().rows[index];if(!row)return;
      if(field==='type')editRow(index,field,input.value);else rowEditor(index)(field,input.value);return;
    }else if(input.dataset.missingId){const id=input.dataset.missingId;state.choices[id]={...state.choices[id],missingReason:input.value};}
    else return;
    edit();
  },{signal:controller.signal});
  element.addEventListener('compositionend',event=>event.target?.dispatchEvent(new InputEvent('input',{bubbles:true})),{signal:controller.signal});
  element.addEventListener('change',event=>{
    const input=event.target;if(applying)return;
    if(input instanceof HTMLSelectElement&&input.dataset.recoveryId&&state.recoveryDraft){
      const id=input.dataset.recoveryId,choice=state.recoveryDraft.choices[id]??{destination:'',date:''};
      state.recoveryDraft.choices={...state.recoveryDraft.choices,[id]:{...choice,destination:input.value}};
      $('[data-recovery-date-label]').hidden=!recoveryOptions?.destinations.some(target=>target.kind==='master'&&input.value==='new:'+target.table);
      persist();return;
    }
    if(input instanceof HTMLInputElement&&input.dataset.missingSelected&&!state.paste){
      const id=input.dataset.missingSelected,item=missing().find(item=>item.id===id);if(!item)throw Error('The missing item changed. Reopen this review.');
      state.choices[id]={...state.choices[id],followup:{name:state.choices[id]?.followup?.name??item.name,selected:input.checked}};
      editMissing();return;
    }
    if(active().status==='applied'||state.paste)return;
    if(input instanceof HTMLSelectElement&&input.dataset.map!==undefined){
      const current=active();if(!current.parsed)return;
      const mapping=[...element.querySelectorAll<HTMLSelectElement>('[data-map]')].map(select=>select.value as ConverterField|'extra');
      current.pendingMapping=mapping.every((field,index)=>field===current.parsed!.mapping[index])?undefined:mapping;
      edit();
    }else if(input instanceof HTMLSelectElement&&input.hasAttribute('data-import-target')){
      try{
        const target=standaloneDestinations(host.book(),flow==='meals').find(target=>(flow!=='meals'||target.kind==='meals')&&target.kind+':'+target.table===input.value);
        state.standalone!.target=target?{kind:target.kind,sheet:target.sheet,table:target.table,fields:{...target.fields}}:undefined;state.standalone!.types=state.standalone!.rows.map(row=>row.type??'');state.standalone!.typeSelections=undefined;
        state.standalone=mapStandaloneTypeLabels(host.book(),state.standalone!);
        edit();render();
      }catch(error){operationError=message(error);host.error(error);updateStatus();}
    }else if(input instanceof HTMLSelectElement&&(input.hasAttribute('data-import-meal')||input.hasAttribute('data-import-meal-position'))){
      try{
        const target=mealDestination();
        if(!target||target.kind!=='meals')throw Error('Choose a Meals destination before its meal and position.');
        const meals=nutritionMealChoices(host.book(),target);
        if(input.hasAttribute('data-import-meal')){
          if(input.value&&!meals.some(meal=>meal.row===input.value))throw Error('The selected meal changed. Choose a current meal.');
          target.meal=input.value?{recipe:input.value}:undefined;
        }else{
          const meal=meals.find(meal=>meal.row===target.meal?.recipe);
          if(!meal||input.value&&!meal.positions.some(position=>position.row===input.value))throw Error('Choose a current position within the selected meal.');
          target.meal={recipe:meal.row,...(input.value?{after:input.value}:{})};
        }
        if(untracked())state.standalone!.target!.meal=target.meal;
        else for(const item of pendingMealItems())state.choices[item.id]={...state.choices[item.id],meal:target.meal?structuredClone(target.meal):undefined};
        edit();render();
      }catch(error){operationError=message(error);host.error(error);updateStatus();}
    }else if(input instanceof HTMLSelectElement&&input.dataset.targetId){
      const id=input.dataset.targetId,target=targets().find(target=>target.table===input.value);
      state.choices[id]={...state.choices[id],target:target?{sheet:target.sheet,table:target.table}:undefined};edit();
    }else if(input instanceof HTMLInputElement){
      if(input.hasAttribute('data-convert-description'))active().removeDescription=input.checked;
      else if(input.dataset.reviewChoice&&input.dataset.reviewId){const id=input.dataset.reviewId;state.choices[id]={...state.choices[id],[input.dataset.reviewChoice]:input.checked};}
      else return;
      edit();
    }
  },{signal:controller.signal});
  element.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('[data-convert]'):null;
    if(!button||button.disabled||applying)return;event.stopPropagation();
    try{
      switch(button.dataset.convert){
        case'recovery-previous':case'recovery-next':{
          recoveryPage=Math.max(0,recoveryPage+(button.dataset.convert==='recovery-next'?1:-1));renderRecovery();updateStatus();
          const replacement=element.querySelector<HTMLButtonElement>(`[data-convert="${button.dataset.convert}"]`);
          const select=element.querySelector<HTMLSelectElement>('[data-recovery-id]');
          (replacement&&!replacement.disabled?replacement:select?document.getElementById(select.id+'-trigger'):undefined)?.focus({preventScroll:true});break;
        }
        case'missing-previous':missingPage--;updateStatus();break;
        case'missing-next':missingPage++;updateStatus();break;
        case'generate-missing':{
          if(!host.generateMissing)throw Error('Generating a missing-item prompt is not available in this host.');
          if(preview.pending())throw Error('Finish the current table edit before generating missing items.');
          const expected=generation,operation=token();
          applying=true;operationError='';updateStatus();
          void chain.then(async()=>{
            if(disposed||generation!==expected||operation!==token()||saveError)throw Error('The review changed or could not be saved. Generate from its current missing items.');
            await host.generateMissing!(structuredClone(state));
          }).catch(error=>{operationError=message(error);host.error(error);}).finally(()=>{applying=false;updateStatus();});break;
        }
        case'copy-photo-prompt':{
          const status=$('[data-photo-copy-status]');
          void navigator.clipboard.writeText(photoPrompt).then(()=>{
            if(disposed)return;status.textContent='Photo prompt copied.';status.hidden=false;
          }).catch(error=>{
            if(disposed)return;status.textContent='Photo prompt could not be copied.';status.hidden=false;
            host.error(Error(`Copy photo prompt failed: ${message(error)}.`));
          });break;
        }
        case'expand-review':openReview();break;
        case'confirm-recovery':{
          if(!host.recover||!state.recoveryDraft)throw Error('This host cannot save a recovered request. Reopen Import table in the current app.');
          const draft=structuredClone(state.recoveryDraft),table=parseNutritionTable(draft.raw,draft.html),version=sourceVersion(),expected=generation,owner=host.book(),revision=owner.revision;let confirmedGeneration:number|undefined;
          applying=true;operationError='';updateStatus();
          void prepareNutritionRecovery(owner,table,draft,flow).then(result=>{
            if(disposed||generation!==expected||host.book()!==owner||owner.revision!==revision||sourceVersion()!==version||JSON.stringify(state.recoveryDraft)!==JSON.stringify(draft))throw Error('The workbook or recovery choices changed. Review the current destinations and confirm again.');
            const next=host.recover!(result.batch,result.review);
            generation++;saveVersion++;queuedSave=undefined;saveError='';operationError='';state=structuredClone(next);page=0;preview.reset();clearPreview();persist();render();$<HTMLDetailsElement>('[data-convert-source-panel]').open=false;
            confirmedGeneration=generation;
          }).catch(error=>{operationError=message(error);host.error(error);}).finally(()=>{
            applying=false;updateStatus();
            if(!disposed&&confirmedGeneration===generation)(preview.element.querySelector<HTMLElement>('.entry-content>section:not([hidden])>.entry-grid')??$('[data-convert-description]')).focus({preventScroll:true});
          });break;
        }
        case'process':{
          if(preview.composing())throw Error('Finish the current text composition before replacing the nutrition review.');
          const previous=active(),input=state.paste??{raw:previous.raw,html:previous.html};let parsed=parseNutritionTable(input.raw,input.html);
          let mode:'tracked'|'untracked'=hasNutritionTableIdentity(parsed)?'tracked':'untracked';
          if(mode==='tracked'){
            try{
              const request=resolveNutritionResponseBatch(host.book(),parsed,flow);
              parsed.batch=request.id;parsed=recoveredNutritionTable(request,parsed);
            }catch(error){
              if(!(error instanceof UncapturedNutritionResponseError)||!error.missingRequest)throw error;
              parsed=nutritionTableWithoutRequestIdentity(parsed);
              mode='untracked';
            }
          }
          delete state.recoveryDraft;
          if(mode==='tracked'){
            const saved=nutritionRequestReview(host.book(),parsed.batch,flow);
            if(saved?.status==='applied'&&(saved.raw!==input.raw||saved.html!==input.html)){
              if(isLoggedNutritionCorrection(nutritionResponseRequest(host.book(),parsed.batch)!,parsed)){
                if(!host.beginLoggedCorrection)throw Error('This host cannot review a correction to applied logged rows. Reopen Import table in the current app.');
                const next=host.beginLoggedCorrection(parsed,input);
                generation++;saveVersion++;queuedSave=undefined;saveError='';operationError='';page=0;state=structuredClone(next);
                clearPreview();preview.reset();persist();render();$<HTMLDetailsElement>('[data-convert-source-panel]').open=false;break;
              }
              parsed=nutritionTableWithoutRequestIdentity(parsed);mode='untracked';
            }
          }
          if(mode==='untracked'&&state.standalone&&state.paste&&
            (input.raw!==state.standalone.raw||input.html!==state.standalone.html)){
            generation++;saveVersion++;queuedSave=undefined;
            state.standalone={...newStandaloneConverterState(),target:state.standalone.target,date:state.standalone.date};
          }
          const current=mode==='untracked'?(state.standalone??=newStandaloneConverterState()):state;
          if(current.status==='applied'&&(mode==='untracked'||parsed.batch===state.batch)){
            if(input.raw!==current.raw||input.html!==current.html)throw Error('This review was already applied. Undo it or start a new table before editing.');
            state.mode=mode;delete state.paste;persist();render();break;
          }
          if(mode==='tracked'&&parsed.batch&&parsed.batch!==state.batch){
            const saved=nutritionRequestReview(host.book(),parsed.batch,flow);
            const resume=saved&&saved.raw===input.raw&&saved.processedRaw===input.raw&&saved.html===input.html&&saved.parsed?.batch===parsed.batch;
            if(saved?.status==='applied'&&!resume)throw Error('This request was already applied. Open its saved review or Undo it before editing.');
            generation++;saveVersion++;queuedSave=undefined;saveError='';page=0;
            if(resume){
              state={...structuredClone(saved),mode:'tracked',standalone:state.standalone};
              delete state.paste;
              operationError='';clearPreview();preview.reset();persist();render();$<HTMLDetailsElement>('[data-convert-source-panel]').open=false;break;
            }
            state.batch=parsed.batch;state.linkedChoices={};
          }
          if(state.mode!==mode){generation++;saveVersion++;queuedSave=undefined;}
          state.mode=mode;
          current.raw=input.raw;current.html=input.html;delete state.paste;
          current.parsed=parsed;current.rows=[];current.preview=undefined;current.processedRaw=current.raw;current.pendingMapping=undefined;
          if(untracked()){
            state.standalone!.types=[];state.standalone!.typeSelections=undefined;
            defaultImportDate();
          }
          if(!untracked())state.choices={};
          page=0;
          try{current.rows=mapNutritionTable(parsed);if(untracked()){state.standalone!.types=current.rows.map(row=>row.type??'');state.standalone!.typeSelections=undefined;state.standalone=mapStandaloneTypeLabels(host.book(),state.standalone!);}}
          catch(error){edit();render();$<HTMLDetailsElement>('[data-convert-mapping]').open=true;throw error;}
          defaultImportTarget();preview.reset();edit();render();$<HTMLDetailsElement>('[data-convert-source-panel]').open=false;break;
        }
        case'remap':{
          if(preview.composing())throw Error('Finish the current text composition before rebuilding the nutrition review.');
          const mapping=[...element.querySelectorAll<HTMLSelectElement>('[data-map]')].map(select=>select.value as ConverterField|'extra');
          if(untracked())state.standalone=mapStandaloneTypeLabels(host.book(),remapStandaloneTable(state.standalone!,mapping));
          else state=remapConverterTable(state,mapping);
          preview.reset();edit();render();break;
        }
        case'previous':page--;render();break;
        case'next':page++;render();break;
        case'new-table':if(preview.composing())throw Error('Finish the current text composition before starting a new table.');generation++;saveVersion++;queuedSave=undefined;state.mode='untracked';state.standalone=newStandaloneConverterState();preview.reset();page=0;edit();render();$<HTMLDetailsElement>('[data-convert-source-panel]').open=true;source.focus();break;
        case'validate':{
          clearPreview();let summary:string;
          if(untracked()){
            const result=reviewStandaloneImport(host.book(),standaloneReview(state.standalone!),host.imports?.()??[]);
            summary=result.alreadyApplied?'This exact Add was already saved. It will not be added twice.':`Add ${result.entries.length} new ${state.standalone!.target!.kind==='master'?'Master rows on '+state.standalone!.date:'Ingredients'}:\n`+result.entries.map(entry=>`${entry.values.food}${entry.type?' - '+entry.type:''}: ${quantity(entry.values)}; ${nutritionMetadata(Object.fromEntries(nutrients.map(field=>[field,nutritionFieldText(field,entry.values[field]??'')])))}`).join('\n');
          }else{
            const current=batch();if(!current)throw Error('Open the nutrition batch before validation.');
            const result=prepareNutritionApply(host.book(),current,trackedReview(current),host.receipts?.()??[]);
            summary=result.alreadyApplied?'This exact operation was already saved. It will not be applied twice.':result.receipt.entries.map(entry=>`${entry.kind==='pending-ingredient'?'Create Ingredient':entry.kind==='pending-dish'?'Create dated food':entry.kind==='ingredient'?'Update Ingredient':entry.kind==='logged'?'Update Logged row':'Log Draft'}: ${entry.values.food} - ${destinationLabel({table:entry.target.table,sheet:''})}\n${quantity(entry.values)}; ${nutritionMetadata(Object.fromEntries(nutrients.map(field=>[field,nutritionFieldText(field,entry.values[field]??'')])))}${entry.kind==='draft'||entry.kind==='linked'?'\nRemove captured Draft only after saving its Logged row.':''}`).join('\n\n');
          }
          $('[data-write-preview]').textContent=nutritionText(summary);$('[data-write-preview]').hidden=false;
          previewSignature=signature();previewVersion=sourceVersion();operationError='';updateStatus();break;
        }
        case'apply':{
          if(preview.pending())throw Error('Finish or resolve the retained text composition before applying nutrition.');
          const saveOnly=active().status==='applied'&&!!saveError&&!state.paste;
          if(pending||applying||(!saveOnly&&(active().status==='applied'||issues().length||!previewSignature||previewSignature!==signature()||previewVersion!==sourceVersion())))return;
          const applyGeneration=generation,operation=token(),mode=state.mode;
          const run=untracked()?()=>host.applyImport!(standaloneReview(state.standalone!)):()=>host.apply(trackedReview());
          if(saveOnly){
            const staged=host.state(),status=mode==='untracked'?staged?.standalone?.status:staged?.status;
            const stagedOperation=mode==='untracked'?staged?.standalone?.operation:staged?.batch;
            if(!staged||staged.mode!==mode||stagedOperation!==operation||status!=='applied')throw Error('The staged Add changed. Reopen its current review before saving.');
            const currentSignature=signature(),currentBatch=batch();
            let stagedSignature:string;
            if(mode==='untracked')stagedSignature=standaloneSignature(mapStandaloneTypeLabels(host.book(),standaloneReview(staged.standalone!)));
            else if(currentBatch)stagedSignature=converterSignature(importTableReview(staged,currentBatch));
            else throw Error('The staged Add has no matching nutrition request.');
            if(stagedSignature!==currentSignature)throw Error('The edited review no longer matches its staged Add. Reopen its current review before saving.');
            state=structuredClone(staged);
            let matchingReceipt:boolean;
            if(untracked())matchingReceipt=reviewStandaloneImport(host.book(),standaloneReview(state.standalone!),host.imports?.()??[]).alreadyApplied;
            else{
              const current=batch();if(!current)throw Error('The staged Add has no matching nutrition request.');
              matchingReceipt=prepareNutritionApply(host.book(),current,trackedReview(current),host.receipts?.()??[]).alreadyApplied;
            }
            if(!matchingReceipt)throw Error('The staged Add no longer has its matching rows and receipt. Reopen its current review before continuing.');
          }
          const applyVersion=sourceVersion();
          applying=true;operationError='';updateStatus();
          if(saveError)persist();
          void chain.then(()=>{
            if(disposed||generation!==applyGeneration||state.mode!==mode||token()!==operation)throw Error('The review changed while saving. Reopen its current Add before continuing.');
            if(saveError)throw saveFailure??Error(saveError);
            if(saveOnly){
              if(sourceVersion()!==applyVersion)throw Error('The staged Add sources changed while saving. Reopen its current review before continuing.');
              return;
            }
            if(preview.pending()||issues().length||!previewSignature||previewSignature!==signature()||previewVersion!==sourceVersion())throw Error('The review or its sources changed while saving. Review the current Add before continuing.');
            return run();
          }).then(result=>{
            if(generation!==applyGeneration||state.mode!==mode||token()!==operation)return;
            if(memorySave(result))memoryMessage=result.message;
            active().status='applied';saveError='';operationError='';
          }).catch(error=>{
            if(generation!==applyGeneration||state.mode!==mode||token()!==operation)return;
            const staged=host.state(),stagedStatus=mode==='untracked'?staged?.standalone?.status:staged?.status;
            const stagedOperation=mode==='untracked'?staged?.standalone?.operation:staged?.batch;
            if(staged&&stagedOperation===operation&&stagedStatus==='applied'){
              state=structuredClone(staged);
              saveFailure=error;
              saveCause=message(error).replace(/\r\n?/g,'\n').trim();
              saveError=`Write-back is staged in memory but not saved: ${message(error)}. Keep this page open. Use Add to table to finish saving; rows will not be added again.`;operationError='';
            }else{operationCause=message(error).replace(/\r\n?/g,'\n').trim();operationError=`Apply did not complete: ${message(error)}. Your review is preserved. Resolve the error before retrying.`;active().status='failed';}
            updateStatus();host.error(error,true);
          }).finally(()=>{applying=false;updateStatus();});break;
        }
      }
    }catch(error){operationError=message(error);host.error(error);updateStatus();}
  },{signal:controller.signal});
  render();
  queueMicrotask(()=>{
    if(disposed||!saveError)return;
    const cause=host.pendingSaveError?.(state)??host.pendingApplyError?.(state);
    if(cause!==undefined)host.error(cause,true);
  });
  if(state.recoveryDraft)$<HTMLButtonElement>('[data-convert="process"]').click();
  const replaceContents=(before:object,next:object)=>{
    for(const key of Object.keys(before))if(!Object.hasOwn(next,key))Reflect.deleteProperty(before,key);
    Object.assign(before,next);
  };
  const adoptExternal=(external:ConverterState)=>{
    const next=structuredClone(external),before=active(),incoming=next.mode==='tracked'?next:next.standalone;
    const sameOwner=next.mode===state.mode&&next.batch===state.batch&&(next.mode==='tracked'||next.standalone?.operation===state.standalone?.operation);
    const bindings=(review:typeof before,root:ConverterState)=>[review.raw,review.html,review.processedRaw,review.parsed,review.preview,review.pendingMapping,root.linkedChoices];
    if(sameOwner&&incoming&&JSON.stringify(bindings(before,state))===JSON.stringify(bindings(incoming,next))){
      // Preserve indexed bindings only when the row roster is unchanged.
      if(incoming.rows.length===before.rows.length)incoming.rows=incoming.rows.map((row,index)=>JSON.stringify(before.rows[index])===JSON.stringify(row)?before.rows[index]:row);
      if(next.mode==='untracked'&&state.standalone){replaceContents(state.standalone,incoming);next.standalone=state.standalone;}
      replaceContents(state,next);
    }else state=next;
  };
  const deactivate=()=>{closeReview(false);for(const control of dropdowns.values())control.close();};
  return{element,rowEditor,captureLiteralType,incomingEditor:preview.incomingEditor,refresh:()=>{
    const external=host.state();
    if(external&&external.batch!==state.batch&&nutritionResponseRequest(host.book(),external.batch)){
      generation++;saveVersion++;queuedSave=undefined;state=structuredClone(external);saveError='';operationError='';clearPreview();page=0;render();return;
    }
    if(!pending&&!saveError&&!applying){const next=host.state();if(next&&JSON.stringify(next)!==JSON.stringify(state)){adoptExternal(next);clearPreview();render();return;}}
    if(renderedVersion!==sourceVersion()){
      const hadPreview=!!previewSignature;
      clearPreview();
      if(hadPreview&&!applying&&active().status!=='applied'){$('[data-write-preview]').textContent='Sources changed. Review changes again before applying.';$('[data-write-preview]').hidden=false;}
      render();return;
    }
    updateStatus();scheduleReview();
  },deactivate,dispose:()=>{disposed=true;recoveryOptions=undefined;recoverySource=undefined;clearPreview();deactivate();review.dispose();preview.dispose();controller.abort();dropdowns.clear();},saved:()=>chain,resizeReview:scheduleReview};
}
