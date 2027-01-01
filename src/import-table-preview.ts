import {createFoodCaptureContext,nutrients,ingredientRecord,nutritionFlow,nutritionReference,type FoodValues,type FoodCaptureContext} from './food-capture';
import {converterFields,converterLabels,mapNutritionTable,separateDescription,type ConverterField} from './nutrition-table';
import {standaloneDestinations} from './nutrition-converter-import';
import {ingredientTypeDropdown,ingredientTypeOptions,ingredientTypeLabel,matchIngredientTypeLabel,sameIngredientTypeSelection,type IngredientTypeSelection} from './ingredient-type';
import {createCellDropdownTrigger,mountDropdownPopup,mountDropdownOptions,dropdownOptionsKey} from './dropdown-ui';
import {renderTablePreview,fitTablePreviewColumns,type PreviewColumn} from './table-preview';
import {importTableServingFields,type ImportTableChoice} from './import-table-review';
import type {ConverterPanelHost,ConverterPreparedPlan} from './nutrition-converter-ui';
import type {ConverterState} from './nutrition-converter';
import {isPendingNutritionItem} from './nutrition-request-items';
import {nutritionResponseRequest} from './nutrition-requests';
import {editorTextSelection,restoreEditorTextSelection,mountNutritionEditorDisplay,nutritionFieldText,type EditorTextSelection} from './display-values';
import {amountKeyboardField} from './touch-keyboard';
import {toolbarIcon} from './icons';
import './import-table-preview.css';

type Field='food'|typeof importTableServingFields[number]|typeof nutrients[number];
interface Entry{
  key:string;index?:number;kind:'ingredient'|'master'|'linked';values:FoodValues;original:string;
  ingredient?:{table:string;row:string};type?:string;typeSelection?:IngredientTypeSelection;
  externalReference?:FoodValues;
}
const escape=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const fields:Field[]=['food',...importTableServingFields,...nutrients];
const labels={...converterLabels,food:'Name'};
const expandIcon='<svg class="toolbar-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path vector-effect="non-scaling-stroke" d="M9 3H3v6m0-6 7 7M15 3h6v6m0-6-7 7M3 15v6h6m-6 0 7-7M21 15v6h-6m6 0-7-7"/></svg>';
export function mountImportTablePreview(host:ConverterPanelHost,options:{
  root:HTMLElement;state:()=>ConverterState;changed:()=>void;resize:()=>void;
  rowEditor:(index:number)=>(field:Exclude<ConverterField,'type'>,value:string)=>void;
  rowReader:(index:number)=>{current:()=>boolean;value:(field:Exclude<ConverterField,'type'>)=>string};
  linkedEditor:(key:string)=>(field:Exclude<ConverterField,'type'>,value:string)=>void;
  linkedReader:(key:string,values:()=>FoodValues)=>{current:()=>boolean;value:(field:Exclude<ConverterField,'type'>)=>string};
  literalType:(index:number)=>{current:()=>boolean;value:()=>string;set:(value:string)=>void};
  pendingChanged:()=>void;
  selectType:(index:number,selection:IngredientTypeSelection|null)=>void;
  removeRow?:(index:number)=>void;
}){
  const content=document.createElement('section');content.className='entry-prototype';
  content.innerHTML=`<div class="entry-content"><section aria-labelledby="ingredients-title"><div class="dialog-heading"><div><b id="ingredients-title">Ingredients</b></div></div><div class="entry-grid" data-ingredients tabindex="0" aria-label="Ingredients spreadsheet preview; scroll horizontally"></div></section><section aria-labelledby="master-title"><div class="dialog-heading"><div><b id="master-title">Master</b></div></div><div class="entry-grid" data-master tabindex="0" aria-label="Master spreadsheet preview; scroll horizontally"></div></section></div><footer class="capture-footer"><button type="button" class="primary" data-preview-add disabled>Add to table</button></footer>`;
  const expanded=content.cloneNode(true) as HTMLElement;content.querySelector('footer')!.remove();
  const prefix='import-table-'+crypto.randomUUID();
  for(const [index,view]of [content,expanded].entries()){
    for(const node of view.querySelectorAll<HTMLElement>('[id]'))node.id=prefix+'-'+index+'-'+node.id;
    for(const node of view.querySelectorAll<HTMLElement>('[aria-labelledby]'))node.setAttribute('aria-labelledby',prefix+'-'+index+'-'+node.getAttribute('aria-labelledby'));
  }
  const views=[content,expanded],controller=new AbortController();
  let entries:Entry[]=[],rendered='',layoutDirty=false,editing=false,disposed=false;
  let positionVersion=0,expandedView=false,editorOwner='',transferring=false;
  const composing=new Set<HTMLElement>();
  const pendingEditors=new Set<HTMLElement>();
  const compositionEditors=new WeakMap<HTMLElement,ReturnType<typeof options.rowEditor>>();
  const editorReads=new WeakMap<HTMLElement,ReturnType<typeof options.rowReader>>();
  const literalTypes=new WeakMap<HTMLElement,ReturnType<typeof options.literalType>>();
  const literalCompositions=new WeakMap<HTMLElement,ReturnType<typeof options.literalType>>();
  const incomingEdits=new WeakMap<HTMLElement,{pending:boolean}>();
  const editorCurrent=(editor:HTMLElement)=>editor.dataset.field==='type'?literalTypes.get(editor)?.current():editorReads.get(editor)?.current();
  const hasComposition=(editor:HTMLElement)=>compositionEditors.has(editor)||literalCompositions.has(editor);
  const selections=new WeakMap<HTMLElement,EditorTextSelection>();
  const restoreSelections=new WeakSet<HTMLElement>();
  let lastEditor:HTMLElement|undefined;
  const captureSelection=(editor:HTMLElement)=>{
    const selection=editorTextSelection(editor);if(selection)selections.set(editor,selection);
  };
  const retainSelections=()=>{
    const active=document.activeElement instanceof HTMLElement&&document.activeElement.matches('[data-response-key],[data-reference-id]')?document.activeElement:undefined;
    for(const editor of new Set([...pendingEditors,...(active?[active]:[]),...(lastEditor?[lastEditor]:[])])){
      if(!views.some(view=>view.contains(editor))||editor.dataset.responseKey&&!pendingEditors.has(editor)&&!editorCurrent(editor))continue;
      captureSelection(editor);
      if(selections.has(editor))restoreSelections.add(editor);
    }
  };
  const exchangeTables=()=>{
    retainSelections();
    transferring=true;
    const inline=content.querySelector<HTMLElement>('.entry-content')!,popup=expanded.querySelector<HTMLElement>('.entry-content')!;
    content.replaceChild(popup,inline);expanded.prepend(inline);views.reverse();
    queueMicrotask(()=>{transferring=false;});
  };
  const open=()=>{
    if(expandedView)return;
    exchangeTables();expandedView=true;
    content.querySelector<HTMLElement>('.entry-content')!.hidden=true;
    const expand=options.root.querySelector<HTMLButtonElement>('[data-convert="expand-review"]');if(expand)expand.hidden=true;
  };
  const close=()=>{
    for(const picker of types)picker.close();
    if(!expandedView)return;
    content.querySelector<HTMLElement>('.entry-content')!.hidden=false;
    exchangeTables();expandedView=false;
    const expand=options.root.querySelector<HTMLButtonElement>('[data-convert="expand-review"]');if(expand)expand.hidden=false;
  };
  const reset=()=>{
    for(const editor of pendingEditors){compositionEditors.delete(editor);literalCompositions.delete(editor);selections.delete(editor);restoreSelections.delete(editor);}
    pendingEditors.clear();lastEditor=undefined;
  };
  let entryIndex=new Map<string,Entry>(),ingredientIndex=new Map<string,Entry>(),linkedIndex=new Map<string,Entry[]>();
  const noLinkedRows:readonly Entry[]=[];
  let retainedLinked:Entry[]=[],retainedBatch:string|undefined;
  let types:ReturnType<typeof mountDropdownPopup>[]=[];
  let currentOwner:ConverterState|ConverterState['standalone'];
  const owner=()=>{const state=options.state();return state.mode==='tracked'?state:state.standalone!;};
  const choice=(key:string):ImportTableChoice=>owner().preview?.[key]??{};
  const change=(key:string,next:Partial<ImportTableChoice>)=>{
    const active=owner();active.preview={...active.preview,[key]:{...choice(key),...next}};
    if(next.reference)for(const entry of entries)if(referenceEntry(entry).key===key&&!dirty(entry)&&active.preview[entry.key]?.overwriteMaster)active.preview[entry.key]={...active.preview[entry.key],overwriteMaster:false};
    options.changed();
  };
  const referenceEntry=(entry:Entry)=>entry.kind==='linked'&&entry.ingredient?ingredientIndex.get(`${entry.ingredient.table}:${entry.ingredient.row}`)??entry:entry;
  const reference=(entry:Entry)=>{
    const source=referenceEntry(entry);
    const values=source.externalReference??source.values;
    return{...values,...choice(source.key).reference};
  };
  const referenceBindingCurrent=(id:string)=>{
    const captured=entryIndex.get(id);
    const reader=captured?.index!==undefined?options.rowReader(captured.index):
      captured?.kind==='linked'?options.linkedReader(captured.key,()=>captured.values):undefined;
    return()=>{
      const entry=entryIndex.get(id);
      return !!entry&&!!captured&&entry.kind===captured.kind&&entry.index===captured.index&&
        entry.ingredient?.table===captured.ingredient?.table&&entry.ingredient?.row===captured.ingredient?.row&&
        (!reader||reader.current());
    };
  };
  const isIngredient=(entry:Entry)=>entry.kind==='ingredient'||entry.kind==='linked'||!!choice(entry.key).ingredient;
  const dirty=(entry:Entry)=>importTableServingFields.some(field=>{
    const source=referenceEntry(entry),before=String((source.externalReference??source.values)[field]??'').trim(),after=String(reference(entry)[field]??'').trim();
    return field==='unit'?before.toLowerCase()!==after.toLowerCase():before===''||after===''?before!==after:Number(before)!==Number(after);
  });
  const locked=()=>!!host.snapshot||owner().status==='applied'||options.root.getAttribute('aria-busy')==='true';
  const overwriteRows=(entry:Entry)=>entry.kind==='ingredient'?linkedIndex.get(entry.key)??noLinkedRows:[entry];
  const preservePosition=(control:HTMLElement,change:()=>void)=>{
    const version=++positionVersion,id=control.id,top=control.getBoundingClientRect().top;
    const selection=editorTextSelection(control);let selectionRestored=false;
    const positions=[...options.root.querySelectorAll<HTMLElement>('.capture-foods,.entry-content,.entry-grid,[data-convert-dialog-table]')].map(node=>({node,left:node.scrollLeft,top:node.scrollTop}));
    let scroller=control.parentElement;
    while(scroller&&!(scroller.scrollHeight>scroller.clientHeight&&/auto|scroll/.test(getComputedStyle(scroller).overflowY)))scroller=scroller.parentElement;
    change();
    for(const position of positions)if(position.node.isConnected){position.node.scrollLeft=position.left;position.node.scrollTop=position.top;}
    const restore=()=>{
      if(disposed||version!==positionVersion)return;
      const replacement=document.getElementById(id),active=document.activeElement;
      if(!replacement||active!==document.body&&active!==control&&active!==replacement)return;
      if(scroller)scroller.scrollTop+=replacement.getBoundingClientRect().top-top;
      replacement.focus({preventScroll:true});
      if(replacement!==control&&selection&&!selectionRestored){restoreEditorTextSelection(replacement,selection);selectionRestored=true;}
    };
    restore();requestAnimationFrame(restore);
  };
  const layout=(force=false)=>{
    if(!force&&layoutDirty&&views.some(view=>view.contains(document.activeElement)))return;
    for(const view of views)for(const grid of view.querySelectorAll<HTMLElement>('.entry-grid'))if(grid.clientWidth>0&&grid.getClientRects().length)fitTablePreviewColumns([grid]);
    layoutDirty=false;
  };
  let inlineWidth=0;
  const resizeObserver=new ResizeObserver(([entry])=>{
    const width=entry.contentRect.width;if(width===inlineWidth)return;
    inlineWidth=width;if(width>0)layout();
  });
  resizeObserver.observe(content);
  const sync=()=>{
    if(disposed)return;
    for(const view of views){
      for(const editor of view.querySelectorAll<HTMLElement>('[contenteditable]'))editor.contentEditable=locked()?'false':'plaintext-only';
      for(const input of view.querySelectorAll<HTMLInputElement>('[data-ingredient],[data-overwrite]')){
        const entry=entryIndex.get(input.closest<HTMLElement>('[data-row]')?.dataset.row??'');
        input.disabled=locked()||!entry||(input.hasAttribute('data-ingredient')?entry.kind==='linked':!isIngredient(entry)||!dirty(entry)||!overwriteRows(entry).length);
        if(entry&&input.hasAttribute('data-overwrite')){
          const rows=overwriteRows(entry);input.checked=dirty(entry)&&rows.length>0&&rows.every(row=>choice(row.key).overwriteMaster);
          input.indeterminate=rows.some(row=>choice(row.key).overwriteMaster)&&!rows.every(row=>choice(row.key).overwriteMaster);
        }
      }
      for(const cell of view.querySelectorAll<HTMLElement>('[data-type-id]')){
        cell.setAttribute('aria-disabled',String(locked()));cell.querySelector('button')!.disabled=locked();
      }
      for(const button of view.querySelectorAll<HTMLButtonElement>('[data-remove-review-row]'))button.disabled=locked()||!!pendingEditors.size;
    }
    const apply=options.root.querySelector<HTMLButtonElement>('[data-convert="apply"]')!,add=expanded.querySelector<HTMLButtonElement>('[data-preview-add]')!;
    if(pendingEditors.size)apply.disabled=true;
    add.disabled=locked()||apply.disabled;add.textContent=apply.textContent;
  };
  const renderTables=()=>{
    const state=options.state(),tracked=state.mode==='tracked',book=host.book();
    const ownerKey=JSON.stringify([state.mode,tracked?state.batch:state.standalone?.operation]),preserveEditors=editorOwner===ownerKey;editorOwner=ownerKey;
    const destinations=standaloneDestinations(book),ingredient=destinations.find(target=>target.kind==='ingredients');
    const typeLabel=(entry:Entry)=>{
      const selected=choice(entry.key).typeSelection;
      return ingredientTypeLabel(selected===null?'':selected?.value??(entry.kind==='ingredient'?entry.type??'':''));
    };
    const column=(field:Field|'type'):PreviewColumn=>({label:field==='type'?'Type':labels[field],identity:field==='food',...(field==='type'?{width:107}:field==='unit'?{width:50}:{})});
    const response=(entry:Entry,field:Field|'type',viewIndex:number,context:string)=>{
      const name=field==='food'?'name':field,value=field==='type'?entry.type??'':entry.values[field]??'';
      return`<td class="entry-editor" ${entry.index===undefined&&entry.kind!=='linked'?'':`id="${prefix}-${viewIndex}-${context}-${encodeURIComponent(entry.key)}-${name}" contenteditable="plaintext-only" role="textbox" data-response-key="${escape(entry.key)}" data-field="${name}" aria-label="${escape(labels[field])} for ${escape(entry.values.food)}" ${field==='food'||field==='unit'||field==='type'?'autocapitalize="off"':amountKeyboardField(name)?'inputmode="text"':'inputmode="decimal"'}`}>${escape(field==='type'?value:nutritionFieldText(name,value))}</td>`;
    };
    const serving=(entry:Entry,field:typeof importTableServingFields[number],viewId:string)=>`<td class="entry-editor" ${entry.kind==='linked'&&referenceEntry(entry)===entry?'':`id="${viewId}-${encodeURIComponent(entry.key)}-reference-${field}" contenteditable="plaintext-only" role="textbox" data-reference-id="${escape(referenceEntry(entry).key)}" data-field="${field}" aria-label="${escape(labels[field])} reference for ${escape(entry.values.food)}" ${field==='unit'?'autocapitalize="off"':amountKeyboardField(field)?'inputmode="text"':'inputmode="decimal"'}`}>${escape(reference(entry)[field])}</td>`;
    const overwrite=(entry:Entry,viewId:string)=>`<td class="entry-check"><label class="entry-check-target"><span class="sr-only">Overwrite Master serving for ${escape(entry.values.food)}</span><input id="${viewId}-${encodeURIComponent(entry.key)}-overwrite" type="checkbox" data-overwrite ${choice(entry.key).overwriteMaster?'checked':''} ${!isIngredient(entry)||!dirty(entry)?'disabled':''}></label></td>`;
    const remove=(entry:Entry)=>options.removeRow?`<td>${entry.index===undefined?'':`<button type="button" class="icon-button" data-remove-review-row="${entry.index}" aria-label="Remove ${escape(entry.values.food)} from import" title="Remove from import">${toolbarIcon('trash')}</button>`}</td>`:'';
    const actions:PreviewColumn[]=options.removeRow?[{label:'Delete'}]:[];
    const cells=(html:string)=>{const row=document.createElement('tr');row.innerHTML=html;return[...row.cells];};
    const literalTypeColumn=!tracked&&state.standalone?.target?.kind==='master'&&state.standalone.rows.some(row=>row.type!==undefined);
    const meals=tracked?nutritionResponseRequest(book,state.batch)?.scope==='meals':state.standalone?.target?.kind==='meals';
    for(const [viewIndex,view]of views.entries()){
      const ingredientGrid=view.querySelector<HTMLElement>('[data-ingredients]')!,master=view.querySelector<HTMLElement>('[data-master]')!;
      const ingredients=entries.filter(entry=>entry.kind==='ingredient'||entry.kind==='master'&&choice(entry.key).ingredient);
      const masters=entries.filter(entry=>entry.kind!=='ingredient');
      ingredientGrid.closest('section')!.hidden=!ingredients.length;master.closest('section')!.hidden=!masters.length;
      const renderTable=(grid:HTMLElement,columns:PreviewColumn[],rows:{key:string;cells:HTMLTableCellElement[]}[],label:string)=>{
        if(preserveEditors){
          const previous=new Map([...grid.querySelectorAll<HTMLElement>('[contenteditable][id]')].map(editor=>[editor.id,editor]));
          const retain=(editor:HTMLElement)=>{
            const before=previous.get(editor.id);if(!before||before.tagName!==editor.tagName||before.dataset.responseKey&&!editorCurrent(before))return editor;
            for(const attribute of [...before.attributes])if(!editor.hasAttribute(attribute.name))before.removeAttribute(attribute.name);
            for(const attribute of [...editor.attributes])if(before.getAttribute(attribute.name)!==attribute.value)before.setAttribute(attribute.name,attribute.value);
            if(before!==document.activeElement&&!composing.has(before)&&!pendingEditors.has(before)&&before.textContent!==editor.textContent)before.textContent=editor.textContent;
            return before;
          };
          for(const row of rows)row.cells=row.cells.map(cell=>{
            if(cell.matches('[contenteditable][id]')){
              const retained=retain(cell);if(!(retained instanceof HTMLTableCellElement))throw Error('The nutrition preview editor changed its cell kind.');
              return retained;
            }
            for(const editor of cell.querySelectorAll<HTMLElement>('[contenteditable][id]')){const retained=retain(editor);if(retained!==editor)editor.replaceWith(retained);}
            return cell;
          });
        }
        for(const row of rows)for(const cell of row.cells)for(const editor of [cell,...cell.querySelectorAll<HTMLElement>('[data-response-key]')]){
          if(!editor.dataset.responseKey||editorReads.has(editor)||literalTypes.has(editor))continue;
          const entry=entryIndex.get(editor.dataset.responseKey);
          if(!entry||entry.index===undefined&&entry.kind!=='linked')throw Error('The nutrition review row changed. Reopen the current review before editing.');
          if(entry.index!==undefined){
            if(editor.dataset.field==='type')literalTypes.set(editor,options.literalType(entry.index));
            else editorReads.set(editor,options.rowReader(entry.index));
          }else editorReads.set(editor,options.linkedReader(entry.key,()=>{
            const current=entryIndex.get(entry.key);
            if(!current||current.kind!=='linked')throw Error('The captured linked review row changed. Reopen the current review before editing.');
            return current.values;
          }));
        }
        const table=renderTablePreview(grid,{label,rowHeader:false,columns,rows});table.classList.add('spreadsheet-grid');table.tBodies[0].classList.add('grid');
      };
      renderTable(ingredientGrid,[column('food'),column('type'),...(tracked?[{label:'Overwrite Master',width:116}]:[]),...fields.slice(1).map(column),...actions],ingredients.map(entry=>({key:entry.key,cells:cells(
        response(entry,'food',viewIndex,'ingredient')+`<td class="linked" id="${prefix}-${viewIndex}-type-${encodeURIComponent(entry.key)}" data-type-id="${escape(entry.key)}" tabindex="0" aria-label="Type for ${escape(entry.values.food)}"><span class="cell-display"><span class="cell-value">${escape(typeLabel(entry))}</span></span></td>`+
        (tracked?overwrite(entry,`${prefix}-${viewIndex}-ingredient`):'')+fields.slice(1).map(field=>importTableServingFields.includes(field as typeof importTableServingFields[number])?serving(entry,field as typeof importTableServingFields[number],`${prefix}-${viewIndex}-ingredient`):response(entry,field,viewIndex,'ingredient')).join('')+remove(entry))})), 'Ingredient updates and additions');
      renderTable(master,[column('food'),...(literalTypeColumn?[column('type')]:[]),...(meals?[]:[{label:'Ingredient',width:76}]),...(tracked&&!meals?[{label:'Overwrite Master',width:116}]:[]),...fields.slice(1).map(column),...actions],masters.map(entry=>{
        const row=cells(response(entry,'food',viewIndex,'master')),name=row[0];
        name.classList.add('entry-name');
        name.title=isIngredient(entry)?`${entry.values.food??''}\nOriginal name: ${entry.original}`:entry.values.food??'';
        row.push(...cells((literalTypeColumn?response(entry,'type',viewIndex,'master'):'')+(meals?'':`<td class="entry-check"><label class="entry-check-target"><span class="sr-only">Add ${escape(entry.values.food)} as Ingredient</span><input id="${prefix}-${viewIndex}-${encodeURIComponent(entry.key)}-ingredient" type="checkbox" data-ingredient ${isIngredient(entry)?'checked':''} ${entry.kind==='linked'?'disabled title="Already linked to an Ingredient"':''}></label></td>`)+(tracked&&!meals?overwrite(entry,`${prefix}-${viewIndex}-master`):'')+fields.slice(1).map(field=>entry.kind!=='linked'&&isIngredient(entry)&&importTableServingFields.includes(field as typeof importTableServingFields[number])?serving(entry,field as typeof importTableServingFields[number],`${prefix}-${viewIndex}-master`):response(entry,field,viewIndex,'master')).join('')));
        row.push(...cells(remove(entry)));return{key:entry.key,cells:row};
      }),meals?'Meals rows':'Master rows and optional Ingredient reference servings');
      master.closest('section')!.querySelector('b')!.textContent=state.mode==='untracked'&&!state.standalone?.target?'New entries':meals?'Meals':'Master';
      for(const cell of ingredientGrid.querySelectorAll<HTMLElement>('[data-type-id]')){
        const entry=entryIndex.get(cell.dataset.typeId!)!;
        const arrow=createCellDropdownTrigger();arrow.tabIndex=-1;arrow.setAttribute('aria-hidden','true');cell.append(arrow);
        types.push(mountDropdownPopup(cell,cell.getAttribute('aria-label')!,(panel,position,close,popup)=>{
          try{
          if(!ingredient?.fields.type)throw Error('Restore the mapped Ingredients Type field.');
          if(locked())throw Error('This review is no longer editable.');
          layout(true);
          const context=ingredientTypeDropdown(host.book(),{table:ingredient.table,column:ingredient.fields.type},entry.kind==='ingredient'?entry.ingredient?.row:undefined);
          const choices=[null,...ingredientTypeOptions(context).map(option=>option.selection)];
          const explicit=choice(entry.key).typeSelection??entry.typeSelection;
          const selected=choice(entry.key).typeSelection===null?null:explicit??matchIngredientTypeLabel(context,entry.type??'')??null;
          const list=mountDropdownOptions(panel,{choices,name:cell.getAttribute('aria-label')!,value:selected=>ingredientTypeLabel(selected?.value??''),selected:option=>sameIngredientTypeSelection(option,selected),choose:selected=>{
            preservePosition(cell,()=>{
              close();
              try{
                if(state.mode==='untracked'&&state.standalone?.target?.kind==='ingredients'&&entry.index!==undefined)options.selectType(entry.index,selected);
                else change(entry.key,{typeSelection:selected});
              }catch(error){host.error(error);}
            });
          },position});
            popup.onkeydown=event=>dropdownOptionsKey(event,list.search,list.list);list.search.focus({preventScroll:true});return list.dispose;
          }catch(error){close();host.error(error);}
        },220));
      }
    }
    const expand=options.root.querySelector<HTMLButtonElement>('[data-convert="expand-review"]');
    const first=[...views[0].querySelectorAll<HTMLElement>('.entry-content>section')].find(section=>!section.hidden);
    if(expand&&first){expand.classList.add('icon-button');expand.innerHTML=expandIcon;expand.title='Expand table';expand.setAttribute('aria-label','Expand table');first.querySelector('.dialog-heading')!.append(expand);}
    layout();sync();
  };
  const render=()=>{
    const active=document.activeElement;
    if(active instanceof HTMLElement&&active.id&&views.some(view=>view.contains(active)))preservePosition(active,renderTables);
    else renderTables();
  };
  const update=(plan:ConverterPreparedPlan|undefined,state:Readonly<ConverterState>)=>{
    const active=owner(),book=host.book();
    if(pendingEditors.size&&!editing){sync();return;}
    const counts=new Map<string,number>();for(const row of state.rows)counts.set(row.id,(counts.get(row.id)??0)+1);
    const rowIndex=new Map(state.rows.flatMap((row,index)=>counts.get(row.id)===1?[[row.id,index] as const]:[]));
    const originalRows=state.mode==='untracked'&&active.parsed&&active.rows.length?mapNutritionTable(active.parsed):[];
    if(retainedBatch!==state.batch){retainedBatch=state.batch;retainedLinked=[];}
    const request=plan?.kind!=='tracked'&&state.mode==='tracked'?nutritionResponseRequest(book,state.batch):undefined;
    const requestItems=new Map(request?.items.map(item=>[item.id,item]));
    const next:Entry[]=plan?.kind==='tracked'?plan.result.receipt.entries.map(entry=>({
      key:entry.key,index:entry.item?rowIndex.get(entry.item):undefined,kind:entry.kind==='ingredient'||entry.kind==='pending-ingredient'?'ingredient':entry.kind==='linked'?'linked':'master',
      values:{...(entry.sourceValues??entry.values)},original:entry.originalDraft?.values.food??('originalName'in entry.source?entry.source.originalName:entry.values.food)??'',
      ingredient:entry.kind==='ingredient'?entry.target:entry.kind==='linked'&&'ingredient' in entry.source?entry.source.ingredient:undefined,
      type:entry.type,typeSelection:'typeSelection' in entry.source?entry.source.typeSelection:undefined,
    })):state.mode==='untracked'?active.rows.map((row,index)=>({key:`${state.standalone!.operation}:${index}`,index,kind:state.standalone?.target?.kind==='ingredients'?'ingredient':'master',values:{food:active.removeDescription?separateDescription(row.name).name:row.name,...Object.fromEntries(fields.slice(1).map(field=>[field,field==='food'?row.name:row[field]]))},original:originalRows[index]?.name??row.name,type:state.standalone?.target?.kind==='master'?row.type:state.standalone!.types[index],typeSelection:state.standalone!.typeSelections?.[index]??undefined})):
      state.rows.flatMap((row,index)=>{
        const item=requestItems.get(row.id);
        if(!item||counts.get(row.id)!==1)return[{key:`response-row:${index}`,index,kind:host.flow==='ingredients'?'ingredient' as const:'master' as const,values:{food:row.name,...Object.fromEntries([...importTableServingFields,...nutrients].map(field=>[field,row[field]]))},original:row.name}];
        const serving=item.kind==='ingredient'?nutritionReference(item):item.kind==='draft'&&(state.choices[row.id]?.quantityAcknowledged||importTableServingFields.some(field=>row[field].trim()))?Object.fromEntries(importTableServingFields.map(field=>[field,row[field]])):{...item.values,...Object.fromEntries(importTableServingFields.filter(field=>row[field].trim()).map(field=>[field,row[field]]))};
        const typeSelection=isPendingNutritionItem(item)?undefined:item.typeSelection;
        return[{key:item.key,index,kind:item.kind==='ingredient'||item.kind==='pending-ingredient'?'ingredient' as const:'master' as const,values:{food:active.removeDescription?separateDescription(row.name).name:row.name,...Object.fromEntries(nutrients.map(field=>[field,row[field]])),weight:String(serving.weight??''),amount:String(serving.amount??''),unit:String(serving.unit??'')},original:item.originalName,ingredient:item.kind==='ingredient'?item.reference:undefined,type:typeSelection?.value,typeSelection}];
      });
    if(plan?.kind==='tracked')retainedLinked=next.filter(entry=>entry.kind==='linked');
    else if(request){
      const retained=new Map(retainedLinked.map(entry=>[entry.key,entry])),days=new Set(request.days);
      for(const intent of request.linkedIntents??[]){
        const selected=state.linkedChoices[intent.key];
        if(!days.has(intent.date)||!selected?.include||!selected.values||!Object.keys(selected.values).length)continue;
        const before=retained.get(intent.key);
        next.push({key:intent.key,kind:'linked',values:{...(before?.values??intent.values),...selected.values},
          original:before?.original??intent.values.food??'',ingredient:{...intent.ingredient}});
      }
    }
    entries=next;
    entryIndex=new Map(entries.map(entry=>[entry.key,entry]));
    ingredientIndex=new Map(entries.flatMap(entry=>entry.kind==='ingredient'&&entry.ingredient?[[`${entry.ingredient.table}:${entry.ingredient.row}`,entry]]:[]));
    linkedIndex=new Map();
    for(const entry of entries)if(entry.kind==='linked'){
      const key=referenceEntry(entry).key,linked=linkedIndex.get(key)??[];
      linked.push(entry);linkedIndex.set(key,linked);
    }
    let context:FoodCaptureContext|undefined;
    const records=new Map<string,ReturnType<typeof ingredientRecord>>();
    for(const entry of entries)if(entry.ingredient&&(entry.kind==='ingredient'&&entry.type===undefined||entry.kind==='linked'&&referenceEntry(entry)===entry)){
      const id=`${entry.ingredient.table}:${entry.ingredient.row}`;
      let record=records.get(id);if(!record){context??=createFoodCaptureContext(book);record=ingredientRecord(book,entry.ingredient,context);records.set(id,record);}
      if(entry.kind==='ingredient')entry.type=record.values.type;
      else entry.externalReference={...record.values};
    }
    for(const view of views)view.hidden=(!active.parsed&&!plan)||!entries.length;
    const signature=JSON.stringify([next,active.preview,state.mode]);
    const ownerChanged=currentOwner!==active;
    if(ownerChanged||signature!==rendered){
      rendered=signature;currentOwner=active;
      if(editing||pendingEditors.size||composing.size||!ownerChanged&&views.some(view=>view.contains(document.activeElement))&&document.activeElement?.matches('[data-response-key],[data-reference-id]')){layoutDirty=true;patch();return;}
      for(const picker of types)picker.dispose();types=[];render();
    }else sync();
  };
  const patch=()=>{
    for(const view of views)for(const input of view.querySelectorAll<HTMLElement>('[data-response-key][data-field],[data-reference-id][data-field]')){
      const entry=entryIndex.get(input.dataset.responseKey??input.dataset.referenceId??'');if(!entry)continue;
      if(input.dataset.responseKey&&!editorCurrent(input)){host.error(Error('The nutrition review row changed. Reopen the current review before editing.'));continue;}
      const field=input.dataset.field==='name'?'food':input.dataset.field as Field|'type';
      const nutrient=nutrients.find(name=>name===field),raw=field==='type'?literalTypes.get(input)!.value():input.dataset.responseKey&&nutrient?editorReads.get(input)!.value(nutrient):String((input.dataset.referenceId?reference(entry):entry.values)[field]??''),value=input.dataset.referenceId||field==='type'?raw:nutritionFieldText(field,raw);
      if(!composing.has(input)&&!hasComposition(input)&&input!==document.activeElement&&!input.contains(document.activeElement)&&input.textContent!==value)input.textContent=value;
      input.setAttribute('aria-label',`${labels[field]}${input.dataset.referenceId?' reference':''} for ${entry.values.food}`);
    }
    sync();
  };
  mountNutritionEditorDisplay(options.root,nutrients.map(field=>`[data-response-key][data-field="${field}"]`).join(','),'field',(editor,field)=>{
      if(compositionEditors.has(editor))throw Error('The unsaved nutrition composition is retained. Reopen the matching review before editing.');
      const reader=editorReads.get(editor),nutrient=nutrients.find(name=>name===field);
      if(!reader||!nutrient)throw Error('The nutrition review row changed. Reopen the current review before editing.');
      return reader.value(nutrient);
  },host.error,controller.signal);
  const commitInput=(input:HTMLElement)=>{
      const wasPending=pendingEditors.has(input);
      try{
        if(input.dataset.responseKey){
          const entry=entryIndex.get(input.dataset.responseKey);
          if(!entry||entry.index===undefined&&entry.kind!=='linked'||!editorCurrent(input))throw Error('The nutrition review row changed. Reopen the current review before editing.');
          editing=true;
          try{
            if(input.dataset.field==='type'){
              const literal=literalCompositions.get(input)??literalTypes.get(input);
              if(!literal)throw Error('The returned Type field is unavailable.');
              literal.set(input.textContent??'');
              literalCompositions.delete(input);
            }else (compositionEditors.get(input)??(entry.index===undefined?options.linkedEditor(entry.key):options.rowEditor(entry.index)))(input.dataset.field as Exclude<ConverterField,'type'>,input.textContent??'');
            compositionEditors.delete(input);pendingEditors.delete(input);
          }
          finally{editing=false;}
        }else if(input.dataset.referenceId){
          const id=input.dataset.referenceId,field=input.dataset.field as typeof importTableServingFields[number];
          editing=true;
          try{
            const captured=compositionEditors.get(input);
            if(captured)captured(field,input.textContent??'');
            else change(id,{reference:{...choice(id).reference,[field]:input.textContent??''}});
            compositionEditors.delete(input);pendingEditors.delete(input);
          }
          finally{editing=false;}
          for(const other of views)for(const peer of other.querySelectorAll<HTMLElement>('[data-reference-id][data-field]'))if(peer!==input&&!pendingEditors.has(peer)&&peer.dataset.referenceId===id&&peer.dataset.field===field)peer.textContent=input.textContent;
        }
      }catch(error){host.error(error);}
      if(wasPending)options.pendingChanged();
  };
  const retainEditor=(editor:HTMLElement)=>{
      pendingEditors.add(editor);
      if(editor.dataset.responseKey&&editor.dataset.field==='type'&&!literalCompositions.has(editor)){
        try{
          const literal=literalTypes.get(editor);
          if(!literal||!literal.current())throw Error('The returned Type review row changed. Reopen the current review before editing.');
          literalCompositions.set(editor,literal);
        }catch(error){host.error(error);}
      }else if(editor.dataset.responseKey&&editor.dataset.field!=='type'&&!compositionEditors.has(editor)){
        try{
          const entry=entryIndex.get(editor.dataset.responseKey);
          if(!entry||entry.index===undefined&&entry.kind!=='linked')throw Error('The nutrition review row changed. Reopen the current review before editing.');
          compositionEditors.set(editor,entry.index===undefined?options.linkedEditor(entry.key):options.rowEditor(entry.index));
        }catch(error){compositionEditors.set(editor,()=>{throw error;});host.error(error);}
      }else if(editor.dataset.referenceId&&!compositionEditors.has(editor)){
        const capturedOwner=owner(),state=options.state(),mode=state.mode,request=mode==='tracked'?state.batch:state.standalone?.operation,id=editor.dataset.referenceId;
        const currentReference=referenceBindingCurrent(id);
        compositionEditors.set(editor,(field,value)=>{
          const current=options.state(),currentRequest=current.mode==='tracked'?current.batch:current.standalone?.operation;
          const serving=importTableServingFields.find(name=>name===field);
          if(locked()||owner()!==capturedOwner||current.mode!==mode||currentRequest!==request||!currentReference()||!serving)throw Error('The nutrition reference review changed. Reopen the current review before editing.');
          change(id,{reference:{...choice(id).reference,[serving]:value}});
        });
      }
  };
  for(const view of views){
    view.addEventListener('change',event=>{
      const input=event.target;
      if(!(input instanceof HTMLInputElement)||!input.matches('[data-ingredient],[data-overwrite]')||locked())return;
      const entry=entryIndex.get(input.closest<HTMLElement>('[data-row]')?.dataset.row??'');if(!entry)return;
      if(input.hasAttribute('data-ingredient'))change(entry.key,{ingredient:input.checked,...(!input.checked?{overwriteMaster:false}:{})});
      else if(entry.kind==='ingredient'){
        const active=owner();active.preview={...active.preview};
        for(const row of overwriteRows(entry))active.preview[row.key]={...choice(row.key),overwriteMaster:input.checked};
        options.changed();
      }else change(entry.key,{overwriteMaster:input.checked});
    },{signal:controller.signal});
    view.addEventListener('input',event=>{
      const input=event.target;
      if(!(input instanceof HTMLElement)||!input.matches('[contenteditable][data-field]')||locked()||composing.has(input)||event instanceof InputEvent&&event.isComposing)return;
      const incoming=incomingEdits.get(input);
      if(incoming){incoming.pending=true;retainEditor(input);options.pendingChanged();return;}
      commitInput(input);
    },{signal:controller.signal});
    view.addEventListener('compositionstart',event=>{
      const editor=event.target;if(!(editor instanceof HTMLElement))return;
      composing.add(editor);
      retainEditor(editor);
      options.pendingChanged();
    },{signal:controller.signal});
    view.addEventListener('compositionend',event=>{if(event.target instanceof HTMLElement&&event.target.matches('[data-reference-id],[data-response-key]')){composing.delete(event.target);event.stopPropagation();event.target.dispatchEvent(new InputEvent('input',{bubbles:true}));}},{signal:controller.signal});
    view.addEventListener('focusin',event=>{
      const editor=event.target;if(!(editor instanceof HTMLElement)||!editor.matches('[data-response-key],[data-reference-id]'))return;
      lastEditor=editor;if(!restoreSelections.has(editor))return;
      const initial=editorTextSelection(editor);
      queueMicrotask(()=>{
        if(disposed||!restoreSelections.has(editor)||editor!==document.activeElement||editor.dataset.responseKey&&!pendingEditors.has(editor)&&!editorCurrent(editor))return;
        const current=editorTextSelection(editor);
        if(initial&&current){
          const position=(at:number)=>at===initial.length?current.length:Math.min(at,current.length);
          if(current.anchor!==position(initial.anchor)||current.focus!==position(initial.focus)){restoreSelections.delete(editor);return;}
        }
        const selection=selections.get(editor);
        if(selection){
          restoreEditorTextSelection(editor,selection);
          restoreSelections.delete(editor);
        }
      });
    },{signal:controller.signal});
    view.addEventListener('pointerdown',event=>{
      const editor=event.target instanceof Element?event.target.closest<HTMLElement>('[data-response-key],[data-reference-id]'):null;
      if(editor)restoreSelections.delete(editor);
    },{signal:controller.signal});
    view.addEventListener('focusout',event=>{
      const input=event.target;if(!(input instanceof HTMLElement)||!input.matches('[data-response-key],[data-reference-id]'))return;
      if(!transferring)captureSelection(input);
      queueMicrotask(()=>{
        if(disposed||!input.isConnected||composing.has(input))return;
        if(input!==document.activeElement&&!input.contains(document.activeElement)&&input.dataset.field==='name'&&input.dataset.responseKey){
          if(compositionEditors.has(input))return;
          try{
            const reader=editorReads.get(input);if(!reader)throw Error('The nutrition review row changed. Reopen the current review before editing.');
            const raw=reader.value('name'),value=owner().removeDescription?separateDescription(raw).name:raw;
            if(input.textContent!==value)input.textContent=value;
          }catch(error){host.error(error);}
        }
        if(layoutDirty){layout();options.resize();}
        if(input!==document.activeElement&&!input.contains(document.activeElement))for(const node of new Set([input,input.closest('td')]))if(node){node.scrollLeft=0;node.scrollTop=0;}
      });
    },{signal:controller.signal});
    view.addEventListener('keydown',event=>{if(!event.isComposing&&event.keyCode!==229&&event.key==='Enter'&&event.target instanceof HTMLElement&&event.target.matches('[contenteditable]')){event.preventDefault();event.target.blur();}},{signal:controller.signal});
  }
  expanded.querySelector<HTMLButtonElement>('[data-preview-add]')!.onclick=()=>options.root.querySelector<HTMLButtonElement>('[data-convert="apply"]')!.click();
  for(const view of views)view.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('[data-remove-review-row]'):null;
    if(!button||button.disabled||locked())return;
    event.stopPropagation();
    try{if(pendingEditors.size)throw Error('Finish the current text edit before removing this import row.');options.removeRow?.(Number(button.dataset.removeReviewRow));}
    catch(error){host.error(error);}
  },{signal:controller.signal});
  const incomingEditor=(input:HTMLElement,preserve=false):((publish?:boolean)=>void)|undefined=>{
    if(disposed||locked()||!input.isContentEditable||!views.some(view=>view.contains(input))||
      !input.matches('[data-response-key][data-field],[data-reference-id][data-field]'))return;
    const capturedOwner=owner(),state=options.state(),mode=state.mode,request=mode==='tracked'?state.batch:state.standalone?.operation;
    const referenceCurrent=input.dataset.referenceId?referenceBindingCurrent(input.dataset.referenceId):undefined;
    const current=()=>{
      const state=options.state(),operation=state.mode==='tracked'?state.batch:state.standalone?.operation;
      return !disposed&&input.isConnected&&input.isContentEditable&&views.some(view=>view.contains(input))&&
        owner()===capturedOwner&&state.mode===mode&&operation===request&&
        (input.dataset.responseKey?editorCurrent(input):referenceCurrent?.());
    };
    if(!current())return;
    let value:()=>string;
    if(input.dataset.responseKey){
      if(input.dataset.field==='type'){
        const literal=literalTypes.get(input);if(!literal)return;
        value=()=>literal.value();
      }else{
        const reader=editorReads.get(input),field=converterFields.find(field=>field===input.dataset.field);
        if(!reader||!field)return;
        value=()=>reader.value(field);
      }
    }else{
      const id=input.dataset.referenceId!,field=importTableServingFields.find(field=>field===input.dataset.field);
      if(!field)return;
      value=()=>String(reference(entryIndex.get(id)!)[field]??'');
    }
    const before=value(),text=input.textContent??'',selection=editorTextSelection(input);
    const incoming=preserve?{pending:pendingEditors.has(input)&&!composing.has(input)}:undefined;
    if(incoming)incomingEdits.set(input,incoming);
    let released=false;
    return(publish=true)=>{
      if(released)return;released=true;
      if(incoming){
        if(incomingEdits.get(input)!==incoming)return;
        incomingEdits.delete(input);
      }
      if(!publish||!current()||value()!==before||composing.has(input))return;
      if(incoming?.pending){commitInput(input);return;}
      if(hasComposition(input)||
        input===document.activeElement||input.contains(document.activeElement))return;
      if(input.textContent!==text)input.textContent=text;
      input.focus({preventScroll:true});
      if(selection)restoreEditorTextSelection(input,selection);
    };
  };
  return{element:content,expandedElement:expanded,update,layout,open,close,reset,incomingEditor,pending:()=>pendingEditors.size>0,composing:()=>composing.size>0,sync,
    measure:()=>({width:Math.max(1,...[...expanded.querySelectorAll('table')].map(table=>{
      const grid=table.closest<HTMLElement>('.entry-grid');
      return table.scrollWidth+(grid?grid.offsetWidth-grid.clientWidth:0);
    })),height:[...expanded.querySelectorAll<HTMLElement>('.entry-content>section')].filter(section=>!section.hidden).reduce((sum,section)=>sum+section.scrollHeight,0)+22+expanded.querySelector<HTMLElement>('footer')!.offsetHeight}),
    dispose:()=>{close();disposed=true;resizeObserver.disconnect();controller.abort();reset();composing.clear();for(const picker of types)picker.dispose();},
  };
}
