import './style.css';
import './meal-log.css';
import './cooking.css';
import './import-table-preview.css';
import './recipe-maker.css';
import './page-ui.css';
import './comparison-navigation.css';
import {navigationAside,navigationScopeChoice} from './navigation-ui';
import {makerDecimals} from './recipe-maker';
import {makerWeightGrams} from './recipe-maker';
import {createDialogSurface} from './dialog-ui';
import {Engine} from './formula';
import {ingredientRecord} from './food-capture';
import {mountIngredientPicker} from './ingredient-picker-ui';
import {createDropdownFieldChevron,dropdownOptionsKey,mountDropdownOptions,mountDropdownPopup,mountSelectDropdown} from './dropdown-ui';
import {pageHeaderHtml,sheetBarHtml,workbookStatusHtml,workbookTabsHtml} from './workbook-chrome';
import {panelFooterHtml} from './panel-ui';
import {navigationIcon,spreadsheetGrip,toolbarIcon} from './icons';
import {clone,uid,type Workbook} from './model';
import {createMarinadeDemo,recipePresets} from './marinade';
import {Store} from './storage';
import {displayFraction} from './quantity';
import {mountMoveAutoScroll} from './move-auto-scroll';
import {fitTablePreviewColumns,renderTablePreview} from './table-preview';
import {addMakerField,duplicateMakerRecipe,evaluateMaker,inferMakerReference,initializeMakerFields,makerFieldNames,makerFromPreset,makerMeasurementGrams,makerNotes,makerRelationships,makerStorageKey,makerUnits,makerWeightUnits,moveMakerItem,newPiece,readMakerState,referencePieces,reorderMakerField,reorderMakerIngredient,reorderMakerItems,setMakerRounding,setMakerMeasureUnit,type FormulaPiece,type MakerField,type MakerFieldKind,type MakerIngredient,type MakerState,type RecipeResult} from './recipe-maker';

export {makerStorageKey} from './recipe-maker';
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const format=(value:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:4}).format(value);
const field=(label:string,html:string,wide=false)=>`<label class="meal-log-field${wide?' meal-log-field-wide':''}"><span>${label}</span>${html}</label>`;
const input=(label:string,value:string,data:string)=>`<span class="meal-log-input"><input maxlength="1000" aria-label="${esc(label)}" value="${esc(value)}" ${data}></span>`;
const select=(label:string,value:string,options:readonly string[],data:string)=>`<select aria-label="${esc(label)}" ${data}>${options.map(option=>`<option value="${esc(option)}"${option===value?' selected':''}>${esc(option)}</option>`).join('')}</select>`;
const icon=(action:string,label:string,drawing:string,disabled=false)=>`<button type="button" class="icon-button" data-action="${action}" aria-label="${esc(label)}" title="${esc(label)}"${disabled?' disabled':''}>${drawing}</button>`;

async function readSource():Promise<Workbook>{
  const store=await Store.open('fnt-marinade-prototype-v1');
  try{
    const saved=await store.load();
    if(saved)return saved.book;
    const book=createMarinadeDemo();
    await store.save(book,0,'Create marinade examples',false,undefined,{localOnly:true});
    return book;
  }finally{store.close();}
}
export async function startRecipeMaker(root:HTMLElement,options?:{book?:Workbook;storageKey?:string;decorate?:(root:HTMLElement)=>()=>void}):Promise<void>{
  const makerStorageKey=options?.storageKey??'fnt-air-fryer-recipe-v1';
  const book=options?.book??await readSource();
  let raw=localStorage.getItem(makerStorageKey),state:MakerState;
  if(raw!==null)state=readMakerState(book,{getItem:()=>raw})!;
  else{
    const preset=recipePresets(book).find(item=>item.id==='air-fry');
    if(!preset)throw Error('The Air fryer recipe is missing from this prototype’s saved recipes.');
    const recipe=makerFromPreset(book,preset);recipe.name='Air fryer';recipe.meatUnit='g';
    state={schema:1,book:book.id,selected:recipe.id,ingredient:'',recipes:[recipe]};
  }
  const recipe=()=>{
    const selected=state.recipes.find(recipe=>recipe.id===state.selected);
    if(!selected)throw Error('The selected recipe is missing from this draft. It has not been replaced.');
    return selected;
  };
  const formatGrams=(value:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:makerDecimals(recipe().rounding?.grams??'')??4}).format(value);
  if(state.recipes.length)recipe();
  for(const item of state.recipes){
    item.ingredients.forEach(initializeMakerFields);
    item.rounding??={
      measurement:item.ingredients.flatMap(row=>row.fields??[]).find(field=>field.kind==='measurement-round')?.value??'',
      grams:item.ingredients.flatMap(row=>row.fields??[]).find(field=>field.kind==='gram-round')?.value??'',
    };
  }
  let applying=new URL(location.href).searchParams.get('view')==='apply';
  let notice='',saveError='',touchMode=false;
  const undo:MakerState[]=[],redo:MakerState[]=[];
  let disposers:(()=>void)[]=[];
  let closeAutoScroll:()=>void=()=>{};
  const persist=()=>{
    try{
      if(localStorage.getItem(makerStorageKey)!==raw)throw Error('This recipe changed in another tab. Reload before saving; your current edits remain on this page.');
      const next=JSON.stringify(state);localStorage.setItem(makerStorageKey,next);raw=next;saveError='';
    }catch(error){saveError=error instanceof Error?error.message:String(error);}
  };
  const change=(operation:()=>void,rebuild=true)=>{
    const before=clone(state);
    try{operation();notice='';}
    catch(error){state=before;notice=error instanceof Error?error.message:String(error);refresh();return;}
    if(JSON.stringify(before)!==JSON.stringify(state)){undo.push(before);if(undo.length>50)undo.shift();redo.length=0;persist();}
    if(rebuild)render();else refresh();
  };
  const units=(row:MakerIngredient)=>[...new Set([...makerUnits(book,row),row.unit])];
  const ingredientHtml=(row:MakerIngredient,index:number)=>{
    const reference=referencePieces(row),prefix=row.name||'New ingredient';
    let ingredient='';
    if(row.source)try{ingredient=ingredientRecord(book,row.source).values.food??'';}catch(error){notice=error instanceof Error?error.message:String(error);}
    const decimals=(kind:'quantityRound'|'gramRound')=>row.pieces.find(piece=>piece.id===row.reference?.[kind])?.operand.value??'';
    const recipeFieldHtml=(item:MakerField)=>{
      const label=`${prefix} ${makerFieldNames[item.kind]}`;
      const value=item.kind==='weight'&&item.value?`${item.value}g`:item.kind==='measurement'||item.kind==='meat'?item.value.replace(/\s+g\b/gi,'g'):item.value;
      const control=item.kind==='notes'?`<span class="meal-log-input"><textarea maxlength="1000" rows="3" aria-label="${esc(label)}" data-recipe-value>${esc(item.value)}</textarea></span>`:
        item.kind==='relationship'?select(label,item.value,makerRelationships,'data-recipe-value').replace('</select>',makerRelationships.some(mode=>mode===item.value)?'</select>':`<option value="${esc(item.value)}" selected disabled>Choose relationship</option></select>`):
        input(label,value,`data-recipe-value${item.kind==='weight'?' inputmode="decimal"':''}${item.kind==='measurement'?' placeholder="e.g. 1/2tsp"':item.kind==='meat'?' placeholder="e.g. 1lb"':''}`)
          .replace('</span>',item.kind==='measurement'?`<output class="calculated" data-measurement-grams aria-label="${esc(prefix)} calculated grams"></output></span>`:'</span>');
      return `<div class="button-row" data-recipe-field="${item.id}">${field(item.kind==='measurement'?'Ingredient':item.kind==='weight'?'Ingredient (g)':makerFieldNames[item.kind],control)}
        <div class="button-row">
          ${icon('recipe-field-insert',`Insert field after ${label}`,toolbarIcon('add'),(row.fields?.length??0)>=100)}
          <button type="button" class="icon-button" data-action="recipe-field-move" draggable="true" aria-label="Move ${esc(label)}" title="Drag to reorder; use arrow keys to move">${spreadsheetGrip(false)}</button>
          ${icon('recipe-field-delete',`Remove ${label}`,toolbarIcon('trash'))}
        </div></div>`;
    };
    return `<article class="meal-log-card" data-ingredient="${row.id}" aria-label="${esc(prefix)}">
      <div class="button-row">${input(`${prefix} ingredient`,ingredient,'data-ingredient-picker readonly')}<span class="panel-footer-controls">
        ${icon('ingredient-insert',`Add ingredient after ${prefix}`,toolbarIcon('add-ingredient'),recipe().ingredients.length>=100)}
        <button type="button" class="icon-button" data-action="ingredient-move" draggable="true" aria-label="Rearrange ${esc(prefix)} ingredient" title="Drag to reorder; use arrow keys to move">${spreadsheetGrip(false)}</button>
        ${icon('ingredient-up',`Move ${prefix} up`,navigationIcon('up','toolbar'),index===0)}
        ${icon('ingredient-down',`Move ${prefix} down`,navigationIcon('down','toolbar'),index===recipe().ingredients.length-1)}
        ${icon('ingredient-delete',`Remove ${prefix}`,toolbarIcon('trash'))}
      </span></div>
      <p class="muted" data-original-conversion></p>
      ${row.fields?`<div class="meal-log-fields" data-recipe-fields>${row.fields.filter(item=>!item.kind.endsWith('-round')).map(recipeFieldHtml).join('')}</div>`:reference?`<div class="meal-log-fields" data-reference-fields>
        ${field('Ingredient amount',input(`${prefix} original amount`,reference.amount.operand.value,'data-reference="amount" inputmode="decimal"'))}
        ${field('Unit',select(`${prefix} original unit`,row.unit,units(row),'data-measure-unit'))}
        <span data-reference-for>for</span>
        ${field('Meat amount',input(`${prefix} original meat weight`,reference.weight.operand.value,'data-reference="weight" inputmode="decimal"'))}
        ${field('Unit',select(`${prefix} original meat unit`,reference.reference.weightUnit,makerWeightUnits,'data-reference-unit'))}
      </div><div class="meal-log-fields" data-rounding-fields>
        ${field('Decimals - measurement',input(`${prefix} amount decimals`,decimals('quantityRound'),'data-rounding="quantityRound" inputmode="numeric" placeholder="Unrounded"'))}
        ${field('Decimals - grams',input(`${prefix} gram decimals`,decimals('gramRound'),'data-rounding="gramRound" inputmode="numeric" placeholder="Unrounded"'))}
      </div>`:'<p>This ingredient uses custom fields. Edit them below, or use Undo to restore a removed reference field.</p>'}
      ${row.fields?.some(item=>!item.kind.endsWith('-round'))?'':'<button data-action="field-add">Add field</button>'}
    </article>`;
  };
  function renderApplicator(calculated:ReturnType<typeof evaluateMaker>){
    const region=root.querySelector<HTMLElement>('[data-recipe-applicator]');
    if(!region)return;
    const previews=recipe().ingredients.some(row=>!row.enabled)?evaluateMaker(book,recipe(),true):calculated;
    const decimalFormat=(kind:'measurement'|'grams')=>(value:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:makerDecimals(recipe().rounding?.[kind]??'')??4}).format(value);
    const table=renderTablePreview(region,{label:'Recipe ingredients',rowHeader:false,columns:[
      {label:'Use',identity:true,width:44},{label:'Ingredient',identity:true,width:180},{label:'Amount',width:110},{label:'Grams',width:90},
    ],rows:recipe().ingredients.map(row=>{
      const result=(row.enabled?calculated:previews).get(row.id),valid=result&&!(result instanceof Error);
      const values=[
        `<label class="entry-check-target"><input type="checkbox" aria-label="Include ${esc(row.name)} in batch" data-include${row.enabled?' checked':''}></label>`,
        `<span class="cell-display"><span class="cell-value">${esc(row.name)}</span></span>${makerNotes(row)?`<span class="entry-original-name" data-ingredient-notes>${makerNotes(row).split('\n').map(esc).join('<br>')}</span>`:''}`,
        valid?`${recipe().rounding?.measurement.trim()||result.unit==='g'?decimalFormat('measurement')(result.quantity):displayFraction(result.quantity,undefined,format)}${result.unit==='g'?'':' '}${esc(result.unit)}`:'',
        result instanceof Error?esc(result.message):valid?`${decimalFormat('grams')(result.grams)}g`:'',
      ];
      const cells=values.map((html,index)=>{
        const cell=document.createElement('td');cell.innerHTML=html;
        if(index===0)cell.className='entry-check';else if(index>=2)cell.className='entry-editor';
        return cell;
      });
      return{key:row.id,cells};
    })});
    table.classList.add('spreadsheet-grid');table.tBodies[0].classList.add('grid');
    fitTablePreviewColumns([region],true);
  }
  function refresh(){
    const calculated=state.recipes.length?evaluateMaker(book,recipe()):new Map<string,RecipeResult|Error>();
    let errors=0,total=0;
    const issues:string[]=[];
    if(state.recipes.length)for(const kind of ['measurement','grams'] as const){
      try{makerDecimals(recipe().rounding?.[kind]??'');}
      catch(error){errors++;issues.push(`Decimals - ${kind}: ${error instanceof Error?error.message:String(error)}`);}
    }
    if(state.recipes.length){
      const output=root.querySelector<HTMLOutputElement>('[data-meat-grams]');
      if(output)try{
        output.textContent=`${format(makerWeightGrams(book,recipe().meat,recipe().meatUnit))}g`;
        output.hidden=/\s*g\s*$/i.test(recipe().meat)||!/[a-zA-Z]\s*$/.test(recipe().meat)&&(recipe().meatUnit??'g')==='g';
        output.parentElement!.querySelector('input')!.style.setProperty('--field-padding-right',output.hidden?'8px':`${output.getBoundingClientRect().width+16}px`);
      }catch(error){output.hidden=false;output.textContent='—';errors++;issues.push(`Weight: ${error instanceof Error?error.message:String(error)}`);}
    }
    for(const row of state.recipes.length?recipe().ingredients:[]){
      const element=root.querySelector<HTMLElement>(`[data-ingredient="${row.id}"]`),result=calculated.get(row.id);
      if(!element)continue;
      let error=result instanceof Error?result.message.replace(/\bpiece\b/g,'field'):'';
      const valid=result&&!(result instanceof Error);
      if(valid)total+=result.grams;
      const original=element.querySelector('[data-original-conversion]')!;
      try{
        if(!row.source)throw Error('Choose an ingredient to see its original conversion.');
        const values=ingredientRecord(book,row.source).values;
        const unit=values.unit?.trim().toLowerCase();
        const available=!!(values.amount&&values.unit&&values.weight);
        const identity=available&&unit==='g'&&Number.isFinite(Number(values.amount))&&Number(values.amount)===Number(values.weight);
        original.textContent=identity?'':available?`${values.amount}${unit==='g'?'':' '}${values.unit} = ${values.weight}g`:'Original conversion unavailable in Ingredients.';
        original.toggleAttribute('hidden',identity);
      }catch(failure){original.removeAttribute('hidden');original.textContent=failure instanceof Error?failure.message:String(failure);}
      for(const item of row.fields??[]){
        const output=element.querySelector<HTMLOutputElement>(`[data-recipe-field="${item.id}"] [data-measurement-grams]`);
        if(!output)continue;
        try{output.textContent=`${formatGrams(makerMeasurementGrams(book,recipe(),row,item.value))}g`;}
        catch(failure){output.textContent='—';error||=failure instanceof Error?failure.message:String(failure);}
        output.title=output.textContent;
        output.parentElement!.querySelector('input')!.style.setProperty('--field-padding-right',`${output.getBoundingClientRect().width+16}px`);
      }
      if(error){errors++;issues.push(`${row.name}: ${error}`);}
      const reference=referencePieces(row);
      for(const [selector,key]of [['[data-reference="weight"]','weight'],['[data-reference="amount"]','amount']] as const){
        const input=element.querySelector<HTMLInputElement>(selector);
        if(input&&reference&&document.activeElement!==input)input.value=reference[key].operand.value;
      }
    }
    root.querySelector('[data-maker-saved]')!.textContent=saveError?'Draft not saved':`Draft saved in this browser${errors?' — check recipe details':''}`;
    const name=state.recipes.length?recipe().name||'Untitled recipe':'Recipes';
    root.querySelector('[data-maker-title]')!.textContent=name;
    root.querySelector('.scope-heading h2')?.setAttribute('aria-label',name);
    document.title=`Fnt - ${name}`;
    root.querySelectorAll('[data-total]').forEach(output=>output.textContent=errors?'Total incomplete':`${formatGrams(total)}g of ingredients`);
    const applicationWeight=root.querySelector<HTMLInputElement>('[data-application-weight]');
    if(applicationWeight&&applicationWeight!==document.activeElement)applicationWeight.value=recipe().meat;
    for(const item of state.recipes){
      const button=root.querySelector<HTMLButtonElement>(`[data-recipe-nav="${item.id}"]`);
      if(button)button.firstElementChild!.textContent=item.name||'Untitled recipe';
    }
    if(applying&&state.recipes.length)renderApplicator(calculated);
    const alert=root.querySelector<HTMLElement>('[data-maker-notice]')!;
    alert.textContent=saveError||notice||issues.join(' / ');alert.hidden=!alert.textContent;
    root.querySelector<HTMLButtonElement>('[data-action="undo"]')!.disabled=!undo.length;
    root.querySelector<HTMLButtonElement>('[data-action="redo"]')!.disabled=!redo.length;
  }
  function render(){
    const scroll=root.querySelector('.meal-log-scroll')?.scrollTop??0;
    const baseSource=state.recipes.length?recipe().base:undefined;
    let baseName='';
    if(baseSource)try{baseName=ingredientRecord(book,baseSource).values.food??'';}catch(error){notice=error instanceof Error?error.message:String(error);}
    const focused=root.querySelector<HTMLElement>('input[aria-expanded="true"]')??(document.activeElement instanceof HTMLElement&&root.contains(document.activeElement)?document.activeElement:undefined);
    const label=focused?.getAttribute('aria-label'),action=focused?.dataset.action;
    const pieceId=focused?.closest<HTMLElement>('[data-piece]')?.dataset.piece,ingredientId=focused?.closest<HTMLElement>('[data-ingredient]')?.dataset.ingredient;
    closeAutoScroll();cancelMove();disposers.forEach(dispose=>dispose());disposers=[];
    document.body.classList.toggle('touch-input-device',matchMedia('(max-width:720px)').matches||touchMode);
    root.innerHTML=`${workbookStatusHtml('Draft saved in this browser','<button data-action="file" aria-label="Recovery" title="Import Excel, export and browser-local recovery">Recovery</button>')}
      <span data-maker-title hidden></span>
      <div class="error" role="alert" data-maker-notice hidden></div>
      <div class="toolbar">${pageHeaderHtml('Manage recipes',icon('back','Back to Meals',toolbarIcon('previous')))}</div>
      <div class="meal-log-workspace"><main class="meal-log-spreadsheet"><div class="grid-shell meal-log-spreadsheet workspace">${navigationAside('RECIPES','Recipes').outerHTML}<div class="meal-log-spreadsheet"><div class="grid-scroll meal-log-scroll">
        ${state.recipes.length?`<section class="meal-log-card"><div class="button-row scope-heading"><h2>${input('Recipe name',recipe().name,'data-recipe-name data-field-variant="underline"').replace('</span>',createDropdownFieldChevron('Choose Recipe').outerHTML+'</span>')}</h2><span class="panel-footer-controls">
          ${icon('recipe-view','Recipe applicator',toolbarIcon('ingredient'))}
          ${icon('recipe-copy','Duplicate recipe',toolbarIcon('duplicate'),state.recipes.length>=100)}
          ${icon('recipe-delete','Delete recipe',toolbarIcon('trash'))}
        </span></div>
          <div class="meal-log-fields">
            ${field('Ingredient',input('Recipe base ingredient',baseName,'data-recipe-base readonly'))}
            ${field('Weight',input('New meat weight',/[a-zA-Z]\s*$/.test(recipe().meat)?recipe().meat:recipe().meat?`${recipe().meat}${recipe().meatUnit??'g'}`:'','data-meat inputmode="decimal" placeholder="Grams unless a unit is entered"').replace('</span>','<output class="calculated" data-measurement-grams data-meat-grams></output></span>'))}
            ${field('Total','<output data-total></output>')}
          </div>
          <h3>Decimals</h3><div class="meal-log-fields">
            ${field('Measurement',input('Decimals - measurement',recipe().rounding!.measurement,'data-global-rounding="measurement" inputmode="numeric" placeholder="Unrounded"'))}
            ${field('Grams',input('Decimals - grams',recipe().rounding!.grams,'data-global-rounding="grams" inputmode="numeric" placeholder="Unrounded"'))}
          </div>
        </section>
        ${recipe().ingredients.map(ingredientHtml).join('')}
        `:
          '<section class="meal-log-card"><p>No recipes. Undo to recover the deleted recipe, or add a new one.</p><button data-action="recipe-add">Add recipe</button></section>'}
      </div>${panelFooterHtml(`${icon('ingredient-add','Add ingredient',toolbarIcon('add-ingredient'),!state.recipes.length||recipe().ingredients.length>=100)}<span class="panel-footer-controls">${icon('undo','Undo recipe edit',toolbarIcon('undo'))}${icon('redo','Redo recipe edit',toolbarIcon('redo'))}</span>`,{kind:'logged'})}</div></div></main></div>
      ${sheetBarHtml(workbookTabsHtml(book,''),false)}`;
    const navigation=root.querySelector<HTMLElement>('#navigation')!,block=document.createElement('div');
    for(const item of state.recipes){
      const button=navigationScopeChoice(item.name||'Untitled recipe',item.id===state.selected,item.ingredients.length);
      button.dataset.recipeNav=item.id;button.dataset.action='recipe-select';button.draggable=true;
      button.title=`${item.name||'Untitled recipe'} — drag to reorder; Alt + arrow keys to move`;
      block.append(button);
    }
    navigation.append(block);
    root.querySelector('#save-state')!.setAttribute('data-maker-saved','');
    root.querySelectorAll<HTMLSelectElement>('select').forEach(select=>{const mounted=mountSelectDropdown(select);disposers.push(mounted.dispose);});
    const title=root.querySelector<HTMLInputElement>('[data-recipe-name]'),caret=title?.parentElement?.querySelector<HTMLButtonElement>('button');
    const base=root.querySelector<HTMLInputElement>('[data-recipe-base]');
    if(base){
      const picker=mountIngredientPicker(base,{book:()=>book,engine:()=>new Engine(book),nutritionFilter:false,selection:()=>recipe().base?[recipe().base!]:[],error:error=>{notice=error instanceof Error?error.message:String(error);refresh();},choose:source=>{change(()=>{recipe().base=source;});return true;}});
      disposers.push(picker.dispose);
    }
    if(title&&caret){
      const mounted=mountDropdownPopup(caret,'Recipe',(panel,position,close,popup)=>{
        const list=mountDropdownOptions(panel,{choices:state.recipes,name:'Recipes',value:item=>item.name||'Untitled recipe',
          selected:item=>item.id===state.selected,position,choose:item=>{
            close();change(()=>{state.selected=item.id;});root.querySelector<HTMLInputElement>('[data-recipe-name]')?.focus({preventScroll:true});
          }});
        popup.onkeydown=event=>dropdownOptionsKey(event,list.search,list.list);
        list.search.focus({preventScroll:true});
        return list.dispose;
      },280,title.parentElement!);
      title.onkeydown=event=>{if(!event.isComposing&&event.key==='ArrowDown'){event.preventDefault();caret.click();}};
      disposers.push(mounted.dispose);
    }
    root.querySelectorAll<HTMLButtonElement>('[data-action="field-add"],[data-action="recipe-field-insert"]').forEach(button=>{
      const row=recipe().ingredients.find(row=>row.id===button.closest<HTMLElement>('[data-ingredient]')?.dataset.ingredient)!;
      const afterId=button.closest<HTMLElement>('[data-recipe-field]')?.dataset.recipeField;
      const choices=(Object.keys(makerFieldNames) as MakerFieldKind[]).filter(kind=>!kind.endsWith('-round'));
      const mounted=mountDropdownPopup(button,'Add recipe field',(panel,position,close)=>{
        const options=mountDropdownOptions(panel,{choices,value:kind=>makerFieldNames[kind],selected:()=>false,name:'Recipe fields',position,choose:kind=>{
          close();let id='';
          change(()=>{
            id=addMakerField(row,kind,afterId).id;
          });
          root.querySelector<HTMLElement>(`[data-recipe-field="${id}"] input,[data-recipe-field="${id}"] textarea,[data-piece="${id}"] input`)?.focus({preventScroll:true});
        }});return options.dispose;
      },280);disposers.push(mounted.dispose);
    });
    for(const row of state.recipes.length?recipe().ingredients:[]){
      const picker=root.querySelector<HTMLInputElement>(`[data-ingredient="${row.id}"] [data-ingredient-picker]`)!;
      const mounted=mountIngredientPicker(picker,{book:()=>book,engine:()=>new Engine(book),nutritionFilter:false,selection:()=>row.source?[row.source]:[],error:failure=>{notice=failure instanceof Error?failure.message:String(failure);refresh();},choose:source=>{
        change(()=>{row.source=source;row.name=ingredientRecord(book,source).values.food??'Ingredient';});return true;
      }});disposers.push(mounted.dispose);
    }
    const scroller=root.querySelector<HTMLElement>('.meal-log-scroll')!;
    const scrolling=mountMoveAutoScroll(scroller,{
      dragAxis:event=>dragged&&event.dataTransfer?.types.includes('application/x-fnt-recipe-field')?'row':undefined,
      pointerAxis:event=>touchDrag&&event.pointerId===touchDrag.pointer&&(touchDrag.moving||Math.hypot(event.clientX-touchDrag.x,event.clientY-touchDrag.y)>6)?'row':undefined,
      active:()=>!!dragged&&dragged.kind!=='recipe',
      preview:(_axis,x,y)=>{
        clearDrop();
        const target=dropTarget(document.elementFromPoint(x,y),dragged?.kind==='ingredient'?y:x);
        if(touchDrag)touchDrag.target=target;
      },
    });
    const navigationScrolling=mountMoveAutoScroll(horizontalNavigation()?navigation:navigation.parentElement!,{
      dragAxis:event=>dragged?.kind==='recipe'&&event.dataTransfer?.types.includes('application/x-fnt-recipe-field')?(horizontalNavigation()?'column':'row'):undefined,
      pointerAxis:event=>dragged?.kind==='recipe'&&touchDrag?.moving&&event.pointerId===touchDrag.pointer?(horizontalNavigation()?'column':'row'):undefined,
      active:()=>dragged?.kind==='recipe',
      preview:(_axis,x,y)=>{clearDrop();const target=dropTarget(document.elementFromPoint(x,y),horizontalNavigation()?x:y);if(touchDrag)touchDrag.target=target;},
    });
    closeAutoScroll=()=>{scrolling.dispose();navigationScrolling.dispose();};
    if(applying&&state.recipes.length){
      const dialog=createDialogSurface('Apply recipe',`<p class="muted">${esc(recipe().name)}</p><div class="meal-log-fields">${field('Weight',input('Application meat weight',recipe().meat,'data-meat data-application-weight inputmode="decimal" placeholder="Grams unless a unit is entered"'))}${field('Total','<output data-total></output>')}</div><div class="entry-grid" data-recipe-applicator role="region" aria-label="Recipe ingredients"></div><form method="dialog" class="button-row"><span class="panel-footer-controls"><button value="done" autofocus>Done</button></span></form>`);
      dialog.querySelector<HTMLButtonElement>('.close')!.onclick=()=>dialog.close();
      dialog.addEventListener('close',()=>{
        if(!dialog.isConnected)return;
        applying=false;const url=new URL(location.href);url.searchParams.delete('view');history.replaceState(null,'',url);
        render();root.querySelector<HTMLElement>('[data-action="recipe-view"]')?.focus({preventScroll:true});
      },{once:true});
      root.append(dialog);dialog.showModal();
    }
    root.querySelector('.meal-log-scroll')!.scrollTop=scroll;refresh();
    if(focused){
      const scope=pieceId?root.querySelector(`[data-piece="${pieceId}"]`):ingredientId?root.querySelector(`[data-ingredient="${ingredientId}"]`):root;
      const next=action?scope?.querySelector<HTMLElement>(`[data-action="${action}"]`):[...root.querySelectorAll<HTMLElement>('input[aria-label],textarea[aria-label],button[aria-label]')].find(element=>!element.hidden&&element.getAttribute('aria-label')===label);
      (next??root.querySelector<HTMLElement>('[data-action="ingredient-add"]'))?.focus({preventScroll:true});
    }
    if(options?.decorate)disposers.push(options.decorate(root));
  }
  const context=(element:Element)=>{
    const row=state.recipes.length?recipe().ingredients.find(row=>row.id===(element.closest<HTMLElement>('[data-ingredient]')?.dataset.ingredient??element.closest<HTMLElement>('[data-row]')?.dataset.row)):undefined;
    const piece=row?.pieces.find(piece=>piece.id===element.closest<HTMLElement>('[data-piece]')?.dataset.piece);
    const recipeField=row?.fields?.find(field=>field.id===element.closest<HTMLElement>('[data-recipe-field]')?.dataset.recipeField);
    return{row,piece,recipeField};
  };
  let dragged:{row:string;field:string;kind:'field'|'ingredient'|'recipe'}|undefined;
  const horizontalNavigation=()=>matchMedia('(max-width:1099px)').matches;
  const dragCoordinate=(event:MouseEvent)=>dragged?.kind==='recipe'?(horizontalNavigation()?event.clientX:event.clientY):dragged?.kind==='ingredient'?event.clientY:event.clientX;
  let touchDrag:{pointer:number;handle:HTMLButtonElement;x:number;y:number;moving:boolean;target?:{id:string;after:boolean}}|undefined;
  const clearDrop=()=>root.querySelectorAll<HTMLElement>('[data-field-drop]').forEach(element=>delete element.dataset.fieldDrop);
  const cancelMove=()=>{
    if(touchDrag?.handle.hasPointerCapture(touchDrag.pointer))touchDrag.handle.releasePointerCapture(touchDrag.pointer);
    touchDrag=undefined;dragged=undefined;clearDrop();
  };
  const dropTarget=(element:Element|null,x:number)=>{
    if(dragged?.kind==='recipe'){
      const target=element?.closest<HTMLElement>('[data-recipe-nav]'),id=target?.dataset.recipeNav;
      if(!target||!id||id===dragged.row)return;
      const bounds=target.getBoundingClientRect(),after=horizontalNavigation()?x>=bounds.left+bounds.width/2:x>=bounds.top+bounds.height/2;
      target.dataset.fieldDrop=after?'after':'before';return{id,after};
    }
    if(dragged?.kind==='ingredient'){
      const target=element?.closest<HTMLElement>('[data-ingredient]'),id=target?.dataset.ingredient;
      if(!target||!id||id===dragged.row)return;
      const bounds=target.querySelector(':scope>.button-row')!.getBoundingClientRect(),after=x>=bounds.top+bounds.height/2;
      target.dataset.fieldDrop=after?'after':'before';
      return{id,after};
    }
    const target=element?.closest<HTMLElement>('[data-recipe-field]');
    const {row,recipeField}=target?context(target):{};
    if(!target||!dragged||row?.id!==dragged.row||!recipeField||recipeField.id===dragged.field)return;
    const bounds=target.getBoundingClientRect(),after=x>=bounds.left+bounds.width/2;
    target.dataset.fieldDrop=after?'after':'before';
    return{id:recipeField.id,after};
  };
  const finishMove=(target:{id:string;after:boolean})=>{
    const source=dragged;dragged=undefined;clearDrop();
    if(source?.kind==='recipe'){
      change(()=>{state.recipes=reorderMakerItems(state.recipes,source.row,target.id,target.after,'recipe');});
      root.querySelector<HTMLElement>(`[data-recipe-nav="${source.row}"]`)?.focus({preventScroll:true});return;
    }
    const row=recipe().ingredients.find(row=>row.id===source?.row);
    if(!row||!source)return;
    change(()=>source.kind==='ingredient'?reorderMakerIngredient(recipe(),source.row,target.id,target.after):reorderMakerField(row,source.field,target.id,target.after));
    root.querySelector<HTMLElement>(source.kind==='ingredient'?`[data-ingredient="${source.row}"] [data-action="ingredient-move"]`:`[data-recipe-field="${source.field}"] [data-action="recipe-field-move"]`)?.focus({preventScroll:true});
  };
  root.addEventListener('dragstart',event=>{
    const nav=event.target instanceof Element?event.target.closest<HTMLElement>('[data-recipe-nav]'):null;
    if(nav?.dataset.recipeNav){dragged={row:nav.dataset.recipeNav,field:nav.dataset.recipeNav,kind:'recipe'};event.dataTransfer?.setData('application/x-fnt-recipe-field',dragged.field);if(event.dataTransfer)event.dataTransfer.effectAllowed='move';return;}
    const handle=event.target instanceof Element?event.target.closest<HTMLButtonElement>('[data-action="recipe-field-move"],[data-action="ingredient-move"]'):null;
    if(!handle)return;
    const {row,recipeField}=context(handle);if(!row)return;
    const kind=handle.dataset.action==='ingredient-move'?'ingredient':'field';if(kind==='field'&&!recipeField)return;
    dragged={row:row.id,field:recipeField?.id??row.id,kind};
    event.dataTransfer?.setData('application/x-fnt-recipe-field',dragged.field);
    if(event.dataTransfer)event.dataTransfer.effectAllowed='move';
  });
  root.addEventListener('dragover',event=>{
    if(!dragged||!event.dataTransfer?.types.includes('application/x-fnt-recipe-field'))return;
    clearDrop();
    if(dropTarget(event.target instanceof Element?event.target:null,dragCoordinate(event))){
      event.preventDefault();event.dataTransfer.dropEffect='move';
    }
  });
  root.addEventListener('drop',event=>{
    if(!dragged||!event.dataTransfer?.types.includes('application/x-fnt-recipe-field'))return;
    event.preventDefault();
    const target=dropTarget(event.target instanceof Element?event.target:null,dragCoordinate(event));
    if(target)finishMove(target);else{dragged=undefined;clearDrop();}
  });
  root.addEventListener('dragend',cancelMove);
  root.addEventListener('keydown',event=>{
    if(event.key==='Escape'){cancelMove();return;}
    const nav=event.target instanceof Element?event.target.closest<HTMLElement>('[data-recipe-nav]'):null;
    if(nav?.dataset.recipeNav&&event.altKey&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();const id=nav.dataset.recipeNav;
      change(()=>moveMakerItem(state.recipes,id,event.key==='ArrowUp'||event.key==='ArrowLeft'?-1:1,item=>item.id));
      root.querySelector<HTMLElement>(`[data-recipe-nav="${id}"]`)?.focus({preventScroll:true});return;
    }
    const handle=event.target instanceof Element?event.target.closest<HTMLButtonElement>('[data-action="recipe-field-move"],[data-action="ingredient-move"]'):null;
    if(!handle||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
    const {row,recipeField}=context(handle);if(!row)return;
    if(handle.dataset.action==='ingredient-move'){
      event.preventDefault();
      change(()=>moveMakerItem(recipe().ingredients,row.id,event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1,item=>item.id));
      root.querySelector<HTMLElement>(`[data-ingredient="${row.id}"] [data-action="ingredient-move"]`)?.focus({preventScroll:true});return;
    }
    if(!recipeField)return;
    event.preventDefault();
    change(()=>moveMakerItem(row.fields!,recipeField.id,event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1,field=>field.id));
    root.querySelector<HTMLElement>(`[data-recipe-field="${recipeField.id}"] [data-action="recipe-field-move"]`)?.focus({preventScroll:true});
  });
  root.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'||event.button!==0)return;
    const nav=event.target instanceof Element?event.target.closest<HTMLButtonElement>('[data-recipe-nav]'):null;
    if(nav?.dataset.recipeNav){
      nav.focus({preventScroll:true});nav.setPointerCapture(event.pointerId);
      dragged={row:nav.dataset.recipeNav,field:nav.dataset.recipeNav,kind:'recipe'};
      touchDrag={pointer:event.pointerId,handle:nav,x:event.clientX,y:event.clientY,moving:false};return;
    }
    const handle=event.target instanceof Element?event.target.closest<HTMLButtonElement>('[data-action="recipe-field-move"],[data-action="ingredient-move"]'):null;
    if(!handle)return;
    const {row,recipeField}=context(handle);if(!row)return;
    const kind=handle.dataset.action==='ingredient-move'?'ingredient':'field';if(kind==='field'&&!recipeField)return;
    event.preventDefault();handle.focus({preventScroll:true});handle.setPointerCapture(event.pointerId);
    dragged={row:row.id,field:recipeField?.id??row.id,kind};
    touchDrag={pointer:event.pointerId,handle,x:event.clientX,y:event.clientY,moving:false};
  });
  root.addEventListener('pointermove',event=>{
    if(!touchDrag||event.pointerId!==touchDrag.pointer)return;
    if(Math.hypot(event.clientX-touchDrag.x,event.clientY-touchDrag.y)>6)touchDrag.moving=true;
    if(!touchDrag.moving)return;
    event.preventDefault();clearDrop();
    touchDrag.target=dropTarget(document.elementFromPoint(event.clientX,event.clientY),dragCoordinate(event));
  });
  const endTouch=(event:PointerEvent)=>{
    if(!touchDrag||event.pointerId!==touchDrag.pointer)return;
    const current=touchDrag;touchDrag=undefined;
    if(current.handle.hasPointerCapture(event.pointerId))current.handle.releasePointerCapture(event.pointerId);
    if(event.type==='pointerup'&&current.moving&&current.target)finishMove(current.target);
    else{dragged=undefined;clearDrop();}
  };
  root.addEventListener('pointerup',endTouch);
  root.addEventListener('pointercancel',endTouch);
  window.addEventListener('blur',cancelMove);
  root.addEventListener('input',event=>{
    const element=event.target;if(!(element instanceof HTMLInputElement)&&!(element instanceof HTMLTextAreaElement)||element.type==='checkbox'||element.readOnly)return;
    const {row,piece,recipeField}=context(element);
    if(element.hasAttribute('data-recipe-name'))change(()=>{recipe().name=element.value;},false);
    else if(element.dataset.globalRounding)change(()=>{recipe().rounding![element.dataset.globalRounding as 'measurement'|'grams']=element.value;},false);
    else if(recipeField&&element.hasAttribute('data-recipe-value')){
      const cursor=element.selectionStart;
      change(()=>{recipeField.value=recipeField.kind==='weight'?element.value.replace(/\s*g$/i,''):element.value;},false);
      if(recipeField.kind==='weight'){
        element.value=recipeField.value?`${recipeField.value}g`:'';
        if(cursor!==null)element.setSelectionRange(Math.min(cursor,recipeField.value.length),Math.min(cursor,recipeField.value.length));
      }
    }
    else if(element.hasAttribute('data-meat'))change(()=>{recipe().meat=element.value;recipe().meatUnit='g';},false);
    else if(row&&element.dataset.reference)change(()=>{
      const reference=referencePieces(row);if(!reference)throw Error('The reference fields were removed or changed.');
      reference[element.dataset.reference as 'weight'|'amount'].operand.value=element.value;
    },false);
    else if(row&&element.dataset.rounding)change(()=>{setMakerRounding(row,element.dataset.rounding as 'quantityRound'|'gramRound',element.value);});
    else if(piece&&element.hasAttribute('data-piece-value'))change(()=>{piece.operand.value=element.value;},false);
    else if(piece&&element.dataset.condition)change(()=>{piece[element.dataset.condition as 'threshold'|'yes'|'no']=element.value;},false);
  });
  root.addEventListener('change',event=>{
    const element=event.target;if(!(element instanceof HTMLInputElement)&&!(element instanceof HTMLSelectElement))return;
    const {row,piece,recipeField}=context(element);
    if(element.hasAttribute('data-recipe-select'))change(()=>{state.selected=element.value;});
    else if(recipeField&&element instanceof HTMLSelectElement&&element.hasAttribute('data-recipe-value'))change(()=>{recipeField.value=element.value;});
    else if(element.hasAttribute('data-meat-unit'))change(()=>{recipe().meatUnit=element.value;});
    else if(row&&element.hasAttribute('data-include')&&element instanceof HTMLInputElement)change(()=>{row.enabled=element.checked;});
    else if(row&&element.hasAttribute('data-reference-unit'))change(()=>{if(row.reference)row.reference.weightUnit=element.value;});
    else if(row&&element.hasAttribute('data-measure-unit'))change(()=>{setMakerMeasureUnit(row,element.value);});
    else if(row&&element.hasAttribute('data-result-unit'))change(()=>{row.outputUnit=element.value;});
    else if(piece&&element.hasAttribute('data-operation'))change(()=>{piece.operation=element.value as FormulaPiece['operation'];});
    else if(piece&&element.hasAttribute('data-operand'))change(()=>{
      const separator=element.value.indexOf(':');piece.operand.kind=(separator<0?element.value:element.value.slice(0,separator)) as FormulaPiece['operand']['kind'];
      piece.operand.row=separator<0?undefined:element.value.slice(separator+1);
    });
    else if(piece&&element.dataset.condition==='comparison')change(()=>{piece.comparison=element.value as FormulaPiece['comparison'];});
  });
  root.addEventListener('click',event=>{
    const group=event.target instanceof Element?event.target.closest<HTMLElement>('[data-sheet-group]'):null;
    if(group){
      const members=group.parentElement?.querySelector<HTMLElement>('.reference-group-members');
      if(members){members.hidden=!members.hidden;group.setAttribute('aria-expanded',String(!members.hidden));}
      return;
    }
    const tab=event.target instanceof Element?event.target.closest<HTMLElement>('[data-sheet]'):null;
    if(tab){location.href=`./index.html?recipe-return=sheet&sheet=${encodeURIComponent(tab.dataset.sheet!)}`;return;}
    const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('button[data-action]'):null;
    if(!button||button.disabled)return;
    const {row,piece,recipeField}=context(button),action=button.dataset.action;
    if(action&&['file','references','sheet-settings','new-sheet'].includes(action)){
      location.href=`./index.html?recipe-return=${action}`;return;
    }
    if(action==='field-add'||action==='recipe-field-insert'||action==='recipe-field-move'||action==='ingredient-move')return;
    if(action==='back'){location.href='./index.html';return;}
    if(action==='recipe-select'){change(()=>{state.selected=button.dataset.recipeNav!;});return;}
    if(action==='recipe-delete'){
      const id=state.selected,name=recipe().name;
      const confirmation=createDialogSurface('Delete recipe?',`<p>Delete ${esc(name||'this recipe')}? Previously applied ingredients and their links are kept. You can undo this deletion.</p><p class="error" data-delete-error hidden></p><form method="dialog" class="button-row"><button value="cancel" autofocus>Cancel</button><button type="button" class="danger" data-confirm-delete>Delete recipe</button></form>`);
      confirmation.querySelector<HTMLButtonElement>('.close')!.onclick=()=>confirmation.close();
      confirmation.querySelector<HTMLButtonElement>('[data-confirm-delete]')!.onclick=()=>{
        const error=confirmation.querySelector<HTMLElement>('[data-delete-error]')!;
        if(localStorage.getItem(makerStorageKey)!==raw){error.hidden=false;error.textContent='Recipes changed in another tab. Cancel and reload before deleting.';return;}
        change(()=>{
          const index=state.recipes.findIndex(item=>item.id===id);
          if(index<0)throw Error('This recipe no longer exists.');
          state.recipes.splice(index,1);state.selected=state.recipes[Math.min(index,state.recipes.length-1)]?.id??'';
        });
        confirmation.close();root.querySelector<HTMLElement>('[data-recipe-name],[data-action="undo"]')?.focus({preventScroll:true});
      };
      confirmation.addEventListener('close',()=>confirmation.remove(),{once:true});document.body.append(confirmation);confirmation.showModal();return;
    }
    if(action==='recipe-view'){
      applying=!applying;const url=new URL(location.href);
      if(applying)url.searchParams.set('view','apply');else url.searchParams.delete('view');
      history.replaceState(null,'',url);render();return;
    }
    if(action==='undo'||action==='redo'){
      const from=action==='undo'?undo:redo,to=action==='undo'?redo:undo,next=from.pop();
      if(next){to.push(clone(state));state=next;persist();render();}return;
    }
    let inserted='';
    change(()=>{
      if(action==='recipe-copy'){
        const copy=duplicateMakerRecipe(recipe());state.recipes.push(copy);state.selected=copy.id;
      }else if(action==='recipe-add'){
        const added={id:uid(),name:'New recipe',meat:'615',meatUnit:'g',target:'250',ingredients:[],rounding:{measurement:'2',grams:'1'}};
        state.recipes.push(added);state.selected=added.id;
      }else if(action==='ingredient-add'||action==='ingredient-insert'){
        if(recipe().ingredients.length>=100)throw Error('Remove an ingredient before adding more; this recipe supports 100 ingredients.');
        if(action==='ingredient-insert'&&!row)throw Error('The ingredient to insert after no longer exists.');
        const start=newPiece('start','','New meat weight');start.operand.kind='meat';
        const added:MakerIngredient={id:uid(),name:'New ingredient',unit:'g',enabled:true,pieces:[start,newPiece('divide','615','Original meat weight'),newPiece('multiply','1','Original ingredient amount')]};
        inferMakerReference(added);initializeMakerFields(added);
        const at=action==='ingredient-insert'?recipe().ingredients.indexOf(row!)+1:recipe().ingredients.length;
        recipe().ingredients.splice(at,0,added);inserted=added.id;
        applying=false;
        const url=new URL(location.href);url.searchParams.delete('view');history.replaceState(null,'',url);
      }else if(action==='ingredient-delete'&&row)recipe().ingredients=recipe().ingredients.filter(item=>item!==row);
      else if(action==='ingredient-up'&&row)moveMakerItem(recipe().ingredients,row.id,-1,item=>item.id);
      else if(action==='ingredient-down'&&row)moveMakerItem(recipe().ingredients,row.id,1,item=>item.id);
      else if(action==='recipe-field-delete'&&row&&recipeField)row.fields=row.fields?.filter(item=>item!==recipeField);
      else if(action==='field-insert'&&row&&row.pieces.length<100){
        const added=newPiece();inserted=added.id;
        if(piece)row.pieces.splice(row.pieces.indexOf(piece)+1,0,added);else row.pieces.push(added);
      }else if(action==='field-delete'&&row&&piece)row.pieces=row.pieces.filter(item=>item!==piece);
      else if(action==='field-up'&&row&&piece)moveMakerItem(row.pieces,piece.id,-1,item=>item.id);
      else if(action==='field-down'&&row&&piece)moveMakerItem(row.pieces,piece.id,1,item=>item.id);
    });
    if(inserted){
      const next=root.querySelector<HTMLElement>(`[data-piece="${inserted}"] input[role="combobox"],[data-ingredient="${inserted}"] [data-ingredient-picker]`);
      next?.focus({preventScroll:true});next?.scrollIntoView({block:'nearest'});
    }
  });
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='fnt-prototype-input-mode'||typeof event.data.touch!=='boolean')return;
    touchMode=event.data.touch;document.body.classList.toggle('touch-input-device',matchMedia('(max-width:720px)').matches||touchMode);
  });
  window.addEventListener('resize',()=>document.body.classList.toggle('touch-input-device',matchMedia('(max-width:720px)').matches||touchMode));
  window.addEventListener('storage',event=>{if(event.key===makerStorageKey&&event.newValue!==raw){saveError='This recipe changed in another tab. Reload before saving; your edits remain on this page.';refresh();}});
  window.addEventListener('pagehide',()=>{closeAutoScroll();disposers.forEach(dispose=>dispose());},{once:true});
  render();persist();refresh();
  window.parent.postMessage({type:'fnt-prototype-input-ready'},location.origin);
}
