import {scalar,Engine} from './formula';
import {addRow,getCell,key,setInput,type Sheet,type Workbook} from './model';
import {positionalBlock} from './meal-block';
import {ingredientConsumptionCalculations} from './ingredient-calculation';
import {createCellDropdownTrigger,mountSelectDropdown} from './dropdown-ui';
import {mountIngredientPicker} from './ingredient-picker-ui';
import {ingredientRecord,type IngredientIdentity} from './food-capture';
import {writeGridBinding} from './reference-grid';
import {fitTablePreviewColumns,renderTablePreview} from './table-preview';
import './import-table-preview.css';
import {applyMarinade,balancingSalt,chooseSeasoningSource,defaultSeasoning,fmt,linkFor,marinadeSodium,meals,measured,numberAt,presets,recipePresets,removeMarinade,seasoningSource,type Preset,type SodiumBalance} from './marinade';
import {mealIngredientSource,saveMealIngredient} from './meal-ingredient';
import {evaluateMaker,makerWeightGrams,parseMakerAmount,readMakerState} from './recipe-maker';

const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function marinadeCell(book:Workbook,sheet:Sheet,row:string,column:string):string|undefined{
  if(sheet.id==='marinade-presets'){
    const table=book.tables.find(t=>t.sheet===sheet.id&&t.rows.includes(row)),preset=presets.find(p=>p.id===(table?.name==='MarinadeGeneral'?'general':'air-fry'));
    const index=table?.columns.findIndex(c=>c.column===column)??-1,recipe=preset?.recipes[index-1];
    if(!table||index<1||!recipe)return;
    const weight=scalar(new Engine(book).cell(sheet.id,row,table.columns[0].column));
    if(typeof weight!=='number'||weight<=0)return '<span role="status">Needs meat weight</span>';
    const quantity=measured(recipe,weight);
    return `<b>${fmt(quantity.grams)}g</b>${recipe.unit==='g'?'':`<br><small class="muted">${fmt(quantity.quantity)} ${recipe.unit}</small>`}`;
  }
}
interface Host{
  current:()=>Workbook;
  dialog:(title:string,html:string,mount:(d:HTMLDialogElement)=>void)=>HTMLDialogElement;
  change:(label:string,operation:()=>void)=>boolean;
  manage?:(resume:(saved:boolean)=>void)=>void;
}
interface Draft{weight:number;weightText?:string;ingredient?:IngredientIdentity;preset:Preset;selected:string[];overrides:Record<string,number>;sodium?:SodiumBalance;meal?:string;after?:string}
export function openMealIngredient(host:Host&{seeIngredient:(row:string)=>void},meal:string):void{
  const book=host.current(),c=mealIngredientSource(book,meal),engine=new Engine(book);
  const existing=book.marinade?.mealIngredients?.find(link=>link.meal===meal&&c.ingredients.rows.includes(link.ingredient));
  const read=(field:string)=>existing?scalar(engine.cell(c.source.id,existing.ingredient,c.origin.get(field)!)):undefined;
  host.dialog(existing?'Edit linked meal ingredient':'Convert meal to ingredient',`
    <div class="meal-log-fields">
      <label class="meal-log-field"><span>Ingredient name</span><input aria-label="Ingredient name" data-linked-meal-name value="${esc(read('food')??c.name)}"></label>
      <label class="meal-log-field"><span>Amount (g)</span><span class="meal-log-input"><input aria-label="Whole meal amount (g)" data-linked-meal-amount type="number" min="0.01" step="any" inputmode="decimal" value="${esc(read('weight')??'')}"></span></label>
    </div>
    <p role="alert" data-linked-meal-error hidden></p>
    <footer class="button-row"><span class="panel-footer-controls"><button type="button" class="primary" data-save-linked-meal>${existing?'Apply':'Create linked ingredient'}</button></span></footer>
  `,d=>{
    d.querySelectorAll<HTMLInputElement>('[data-linked-meal-name],[data-linked-meal-amount]').forEach(input=>input.addEventListener('input',()=>{
      d.querySelector<HTMLElement>('[data-linked-meal-error]')!.hidden=true;
    }));
    d.querySelector<HTMLButtonElement>('[data-save-linked-meal]')!.onclick=()=>{
      const name=d.querySelector<HTMLInputElement>('[data-linked-meal-name]')!.value;
      const amount=Number(d.querySelector<HTMLInputElement>('[data-linked-meal-amount]')!.value);
      const error=d.querySelector<HTMLElement>('[data-linked-meal-error]')!;
      try{
        if(!name.trim())throw Error('Enter an ingredient name.');
        if(!Number.isFinite(amount)||amount<=0)throw Error('Enter a positive amount in grams for the whole prepared meal.');
        saveMealIngredient(structuredClone(host.current()),meal,name,amount);
        let ingredient:string|undefined;
        if(host.change('Save linked meal ingredient',()=>{ingredient=saveMealIngredient(host.current(),meal,name,amount);})){
          d.close();
          host.dialog('Ingredient linked',`<p>${esc(name.trim())} linked.</p><footer class="button-row"><span class="panel-footer-controls"><button type="button" class="primary" data-see-linked-ingredient>See ingredient</button></span></footer>`,receipt=>{
            receipt.querySelector<HTMLButtonElement>('[data-see-linked-ingredient]')!.onclick=()=>{receipt.close();host.seeIngredient(ingredient!);};
          });
        }
      }catch(failure){error.textContent=failure instanceof Error?failure.message:String(failure);error.hidden=false;}
    };
  });
}
export function openMarinade(host:Host,parent?:string,draft?:Draft):void{
  const initial=host.current(),c=meals(initial),existing=parent?linkFor(initial,parent):undefined;
  let weight:number;
  try{weight=parent?numberAt(initial,c.sheet,parent,c.target.get('weight')!):0;}catch{weight=0;}
  let protein=parent?String(scalar(new Engine(initial).cell(c.sheet.id,parent,c.target.get('food')!))??''):'';
  const binding=parent?getCell(c.sheet,parent,c.target.get('food')!).binding:undefined;
  let ingredient:IngredientIdentity|undefined=draft?.ingredient??(binding?{table:binding.table,row:binding.row}:undefined);
  const managed=readMakerState(initial);
  const choices:readonly Preset[]=managed?managed.recipes.map(recipe=>({
    id:recipe.id,name:recipe.name,managed:true,recipes:recipe.ingredients.map(row=>({
      id:row.id,name:row.name,ingredient:row.name,unit:'g',perGram:NaN,gramsPerUnit:1,source:row.source,checked:row.enabled,
    })),
  })):recipePresets(initial).filter(preset=>preset.visible!==false);
  let preset:Preset=draft?.preset??(existing?{id:existing.preset,name:existing.name,managed:existing.managed,recipes:structuredClone(existing.recipes)}:structuredClone(choices.find(choice=>choice.id===managed?.selected)??choices[choices.length-1]??{id:'empty',name:'No visible recipes',recipes:[]}));
  preset={...preset,recipes:preset.recipes.filter(recipe=>preset.managed||recipe.id!=='starch')};
  let selected=new Set(draft?.selected??(existing?Object.keys(existing.rows).filter(id=>preset.recipes.some(recipe=>recipe.id===id)):preset.recipes.filter(defaultSeasoning).map(r=>r.id)));
  let overrides={...(draft?.overrides??existing?.overrides)},sodium=draft?.sodium??existing?.sodium;
  let priorSalt:{id:string;selected:boolean;override?:number}|undefined;
  if(draft)weight=draft.weight;
  if(!parent&&!draft&&managed){
    const recipe=managed.recipes.find(recipe=>recipe.id===preset.id);
    ingredient=recipe?.base;
    if(recipe)try{weight=makerWeightGrams(initial,recipe.meat,recipe.meatUnit);}catch{weight=0;}
  }
  if(ingredient)protein=ingredientRecord(initial,ingredient,new Engine(initial)).values.food??protein;
  const options=choices;
  const latest=options.find(choice=>choice.id===preset.id);
  const keepSnapshot=!!(existing||draft)&&JSON.stringify({name:preset.name,recipes:preset.recipes})!==JSON.stringify(latest&&{name:latest.name,recipes:latest.recipes});
  const snapshot={preset:structuredClone(preset),selected:[...selected],overrides:{...overrides}};
  const original=JSON.stringify(initial);
  const engine=new Engine(initial),flag=c.table.columns.find(field=>field.name==='isMeal')!.column,mealColumn=c.table.columns.find(field=>field.name==='Meal')!.column;
  const headers=c.table.rows.filter(row=>scalar(engine.cell(c.sheet.id,row,flag))===true);
  const destinations=headers.length?headers.map(row=>({id:row,name:String(scalar(engine.cell(c.sheet.id,row,mealColumn))??'')||String(scalar(engine.cell(c.sheet.id,row,c.target.get('food')!))??'')||'Unnamed meal'})):[{id:'__table',name:'Meals'}];
  host.dialog(existing?'Edit marinade':'Add marinade',`
    ${parent?'':`<div class="meal-log-fields"><label class="meal-log-field"><span>Meal</span><select data-destination-meal aria-label="Meal">${destinations.map(meal=>`<option value="${meal.id}"${meal.id===draft?.meal?' selected':''}>${esc(meal.name)}</option>`).join('')}</select></label><label class="meal-log-field"><span>Position</span><select data-destination-after aria-label="Position"></select></label></div>`}
    <div class="meal-log-fields" data-marinade-fields>
      <label class="meal-log-field"><span>Ingredient</span><input data-marinade-food aria-label="Ingredient" value="${esc(protein)}" readonly></label>
      <label class="meal-log-field"><span>Weight</span><span class="meal-log-input"><input data-marinade-weight aria-label="Meat weight" type="text" inputmode="decimal" placeholder="Grams unless a unit is entered" value="${esc(draft?.weightText??(weight?`${weight}g`:''))}"><output class="calculated" data-marinade-grams></output></span></label>
      <label class="meal-log-field"><span>Recipe</span><select data-marinade-preset aria-label="Marinade recipe"${!options.length&&!keepSnapshot?' disabled':''}>${keepSnapshot?`<option value="__current" selected>${esc(preset.name)} (${existing?'saved meal':'current draft'})</option>`:''}${options.map(p=>`<option value="${p.id}"${!keepSnapshot&&p.id===preset.id?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
    </div>
    <div class="entry-grid" data-marinade-seasonings tabindex="0" role="region" aria-label="Seasoning amounts"></div>
    <output role="alert" data-marinade-error hidden></output>
    <fieldset${managed?' hidden':''}><legend>Sodium</legend><label class="inline"><input type="checkbox" data-balance-sodium${sodium?' checked':''}>Balance sodium with salt</label>
      <label data-sodium-target-field${sodium?'':' hidden'}>Target sodium (mg per 100g meat)<input type="number" min="0" step="any" inputmode="decimal" aria-label="Target sodium (mg per 100 g meat)" data-sodium-target value="${sodium?.mgPer100g??''}"></label>
      <output data-sodium-status role="status"></output>
    </fieldset>
    <footer class="button-row">
      ${existing?'<button type="button" class="danger" data-marinade-remove>Delete all</button>':''}
      <span class="panel-footer-controls"><button type="button" data-manage-recipes>Manage</button><button type="button" class="primary" data-marinade-apply>Apply</button></span>
    </footer>
  `,d=>{
    const selector=d.querySelector<HTMLSelectElement>('[data-marinade-preset]')!,dropdown=mountSelectDropdown(selector),input=d.querySelector<HTMLInputElement>('[data-marinade-weight]')!;
    const meal=d.querySelector<HTMLSelectElement>('[data-destination-meal]'),after=d.querySelector<HTMLSelectElement>('[data-destination-after]');
    const destinationDropdowns:ReturnType<typeof mountSelectDropdown>[]=[];
    const positions=()=>{
      if(!meal||!after)return;
      const rows=meal.value==='__table'?c.table.rows:positionalBlock(initial,c.sheet,c.table,meal.value).slice(1);
      after.innerHTML=`<option value="__start">At start of meal</option>${rows.filter(row=>scalar(engine.cell(c.sheet.id,row,flag))!==true).map(row=>`<option value="${row}">After ${esc(scalar(engine.cell(c.sheet.id,row,c.target.get('food')!))||'blank ingredient')}</option>`).join('')}<option value="__end">At end of meal</option>`;
      after.value=draft?.after&&[...after.options].some(option=>option.value===draft.after)?draft.after:'__end';
      destinationDropdowns[1]?.refresh();
    };
    if(meal&&after){positions();destinationDropdowns.push(mountSelectDropdown(meal),mountSelectDropdown(after));meal.onchange=positions;}
    const error=d.querySelector<HTMLElement>('[data-marinade-error]')!,apply=d.querySelector<HTMLButtonElement>('[data-marinade-apply]')!;
    const showError=(message:string)=>{error.textContent=message;error.hidden=false;};
    const status=d.querySelector<HTMLOutputElement>('[data-sodium-status]')!,target=d.querySelector<HTMLInputElement>('[data-sodium-target]')!;
    let rowsPickers:ReturnType<typeof mountIngredientPicker>[]=[];
    const refresh=()=>{
      if(error.textContent?.startsWith('Weight:'))error.hidden=true;
      let weightError='';
      try{weight=makerWeightGrams(initial,input.value,'g');}
      catch(failure){weight=NaN;weightError=failure instanceof Error?failure.message:String(failure);}
      const valid=Number.isFinite(weight)&&weight>0;
      const grams=d.querySelector<HTMLOutputElement>('[data-marinade-grams]')!;
      grams.textContent=valid?`${fmt(weight)}g`:'—';
      grams.hidden=valid&&!/[a-zA-Z]\s*$/.test(input.value)||valid&&/\s*g\s*$/i.test(input.value);
      input.style.setProperty('--field-padding-right',grams.hidden?'8px':`${grams.getBoundingClientRect().width+16}px`);
      if(weightError)showError(`Weight: ${weightError}`);
      const managedRecipe=selector.value==='__current'&&preset.recipes.every(recipe=>Number.isFinite(recipe.perGram))?undefined:managed?.recipes.find(recipe=>recipe.id===preset.id);
      let managedIssues:string[]=[];
      if(managedRecipe){
        const calculated=evaluateMaker(initial,{...managedRecipe,meat:'1',meatUnit:'g',rounding:{measurement:'',grams:''}},true),issues:string[]=[];
        for(const recipe of preset.recipes){
          const result=calculated.get(recipe.id);
          const row=managedRecipe.ingredients.find(row=>row.id===recipe.id)!;
          if(!result||result instanceof Error||row.pieces.length){recipe.perGram=NaN;if(selected.has(recipe.id))issues.push(`${recipe.name}: ${result instanceof Error?result.message:row.pieces.length?'Custom formula operations cannot be applied from this dialog yet.':'The ingredient calculation is missing.'}`);continue;}
          recipe.unit=result.unit;
          recipe.gramsPerUnit=result.conversion.factor;
          recipe.perBatch=row.fields?.find(field=>field.kind==='relationship')?.value!=='for';
          recipe.perGram=result.quantity;
          recipe.quantityDecimals=managedRecipe.rounding?.measurement.trim()?Number(managedRecipe.rounding.measurement):undefined;
          recipe.gramDecimals=managedRecipe.rounding?.grams.trim()?Number(managedRecipe.rounding.grams):undefined;
        }
        managedIssues=issues;
        if(issues.length)showError(issues.join(' / '));
        else if(!weightError)error.hidden=true;
      }
      let estimate:ReturnType<typeof marinadeSodium>|undefined,sodiumError='';
      if(sodium){
        sodium={mgPer100g:target.value.trim()===''?NaN:Number(target.value)};
        try{estimate=marinadeSodium(initial,preset,[...selected],overrides,weight,sodium);}
        catch(error){sodiumError=error instanceof Error?error.message:String(error);}
      }
      for(const recipe of preset.recipes){
        const output=d.querySelector<HTMLElement>(`[data-marinade-output="${recipe.id}"]`)!,field=d.querySelector<HTMLElement>(`[data-override="${recipe.id}"]`)!,linked=d.querySelector<HTMLInputElement>(`[data-linked="${recipe.id}"]`)!;
        const validScale=Number.isFinite(recipe.scale??1)&&(recipe.scale??1)>=0;
        const amount=validScale?measured(recipe,valid?weight:0):undefined,override=overrides[recipe.id];
        const balanced=!!sodium&&recipe.id===balancingSalt(preset)?.id;
        const scale=d.querySelector<HTMLElement>(`[data-seasoning-scale="${recipe.id}"]`)!;
        scale.setAttribute('aria-invalid',String(!validScale));
        scale.title=validScale?'':'Enter a finite number of zero or more.';
        scale.contentEditable=selected.has(recipe.id)&&!balanced?'plaintext-only':'false';
        scale.setAttribute('aria-readonly',String(!selected.has(recipe.id)||balanced));
        field.contentEditable=override!==undefined&&selected.has(recipe.id)&&!balanced?'plaintext-only':'false';
        field.setAttribute('aria-readonly',String(override===undefined||balanced));
        field.setAttribute('aria-disabled',String(!selected.has(recipe.id)));
        linked.disabled=!selected.has(recipe.id)||balanced;
        d.querySelector<HTMLInputElement>(`[data-seasoning="${recipe.id}"]`)!.disabled=balanced;
        linked.checked=override===undefined;
        const grams=balanced?estimate?.grams[recipe.id]:override??amount?.grams;
        if(validScale){
          if(override===undefined||balanced)field.textContent=valid&&grams!==undefined?fmt(grams):'';
          output.textContent=grams===undefined?'Needs sodium data':!Number.isFinite(grams)?'Enter grams':valid?`${fmt(override===undefined&&!balanced?amount!.quantity:grams/recipe.gramsPerUnit)}${recipe.unit==='g'?'':' '}${recipe.unit}`:'Needs meat weight';
        }
      }
      status.textContent=sodiumError||(estimate?`${fmt(estimate.total)} mg in seasonings / ${fmt(estimate.target!)} mg target. ${estimate.excess>0?`Over by ${fmt(estimate.excess)} mg; salt is 0g. Other amounts are unchanged.`:`Salt: ${fmt(estimate.grams[balancingSalt(preset)!.id])}g.`} Meat is excluded.`:'');
      status.classList.toggle('bad',!!sodiumError||!!estimate?.excess);
      if(weightError)showError(`Weight: ${weightError}`);
      apply.disabled=!!managedIssues.length||!valid||!selected.size||!parent&&!ingredient||!!sodiumError||preset.recipes.some(recipe=>!Number.isFinite(recipe.scale??1)||(recipe.scale??1)<0);
    };
    const food=d.querySelector<HTMLInputElement>('[data-marinade-food]')!;
    const picker=mountIngredientPicker(food,{
      book:()=>initial,engine:()=>new Engine(initial),error:error=>showError(error instanceof Error?error.message:String(error)),
      selection:()=>ingredient?[ingredient]:[],
      choose:choice=>{
        const record=ingredientRecord(initial,choice,new Engine(initial));
        ingredient=choice;protein=record.values.food??'';food.value=protein;error.hidden=true;refresh();return true;
      },
    });
    const region=d.querySelector<HTMLElement>('[data-marinade-seasonings]')!;
    region.style.width='100%';region.style.marginTop='var(--dialog-gap)';
    const resize=new ResizeObserver(()=>fitTablePreviewColumns([region],true));resize.observe(region);
    d.addEventListener('close',()=>{dropdown.dispose();destinationDropdowns.forEach(dropdown=>dropdown.dispose());picker.dispose();rowsPickers.forEach(picker=>picker.dispose());resize.disconnect();},{once:true});
    const renderRows=()=>{
      rowsPickers.forEach(picker=>picker.dispose());rowsPickers=[];
      const table=renderTablePreview(region,{label:'Marinade ingredients',rowHeader:false,columns:[{label:'Use',width:45},{label:'Ingredient',identity:true,width:150},{label:'Grams',width:75},{label:'Measure',width:120},{label:'Scale',width:60},{label:'Linked',width:65}],rows:preset.recipes.map(recipe=>{
        let name=recipe.ingredient;
        try{name=ingredientRecord(initial,seasoningSource(initial,recipe),new Engine(initial)).values.food??name;}catch(error){showError(error instanceof Error?error.message:String(error));}
        const cells=[
          `<label class="entry-check-target"><span class="sr-only">Include ${esc(recipe.name)}</span><input type="checkbox" data-seasoning="${recipe.id}"${selected.has(recipe.id)?' checked':''}></label>`,
          `<span class="cell-display"><span class="cell-value">${esc(name)}</span></span>`,
          esc(overrides[recipe.id]??''),
          `<span class="cell-display"><span class="cell-value" data-marinade-output="${recipe.id}"></span></span>`,
          esc(recipe.scale??1),
          `<label class="entry-check-target"><span class="sr-only">${esc(recipe.name)} linked</span><input type="checkbox" data-linked="${recipe.id}"></label>`,
        ].map((html,index)=>{
          const cell=document.createElement('td');cell.innerHTML=html;
          if(index===0||index===5)cell.className='entry-check';
          if(index===1){cell.className='linked';cell.style.background='var(--dialog-background)';cell.dataset.seasoningSource=recipe.id;cell.tabIndex=0;cell.setAttribute('aria-label',`Ingredient for ${recipe.name}`);cell.append(createCellDropdownTrigger());}
          if(index===2){
            cell.className='entry-editor';cell.dataset.override=recipe.id;
            cell.setAttribute('role','textbox');cell.setAttribute('aria-label',`${recipe.name} grams`);
            cell.setAttribute('inputmode','decimal');
          }
          if(index===4){
            let lastScale=recipe.scale??1;
            let unscaledOverride=overrides[recipe.id]===undefined?undefined:lastScale>0?overrides[recipe.id]/lastScale:overrides[recipe.id];
            cell.className='entry-editor';cell.dataset.seasoningScale=recipe.id;cell.setAttribute('role','textbox');cell.setAttribute('aria-label',`${recipe.name} scale`);cell.setAttribute('inputmode','decimal');
            cell.oninput=()=>{
              const raw=cell.textContent?.trim()??'',next=raw===''?NaN:Number(raw),previous=lastScale;
              if(Number.isFinite(next)&&next>=0&&overrides[recipe.id]!==undefined){
                if(Number.isFinite(previous)&&previous>0)unscaledOverride=overrides[recipe.id]/previous;
                if(unscaledOverride!==undefined)overrides[recipe.id]=unscaledOverride*next;
                d.querySelector<HTMLElement>(`[data-override="${recipe.id}"]`)!.textContent=fmt(overrides[recipe.id]);
              }
              recipe.scale=next;
              if(Number.isFinite(next)&&next>=0)lastScale=next;
              refresh();
            };
            cell.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();cell.blur();}};
          }
          return cell;
        });
        return{key:recipe.id,cells};
      })});
      table.classList.add('spreadsheet-grid');table.tBodies[0].classList.add('grid');
      for(const header of table.tHead!.rows[0].cells)header.style.textAlign='left';
      for(const recipe of preset.recipes){
        const cell=region.querySelector<HTMLTableCellElement>(`[data-seasoning-source="${recipe.id}"]`)!;
        rowsPickers.push(mountIngredientPicker(cell,{
          book:()=>initial,engine:()=>new Engine(initial),error:error=>showError(error instanceof Error?error.message:String(error)),
          selection:()=>recipe.source?[recipe.source]:[],
          choose:choice=>{
            const next=chooseSeasoningSource(initial,recipe,choice);
            Object.assign(recipe,next);
            cell.querySelector('.cell-value')!.textContent=recipe.ingredient;
            error.hidden=true;refresh();return true;
          },
        }));
      }
      d.querySelectorAll<HTMLInputElement>('[data-seasoning]').forEach(checkbox=>checkbox.onchange=()=>{
        if(checkbox.checked)selected.add(checkbox.dataset.seasoning!);else{selected.delete(checkbox.dataset.seasoning!);delete overrides[checkbox.dataset.seasoning!];}
        error.hidden=true;refresh();
      });
      d.querySelectorAll<HTMLInputElement>('[data-linked]').forEach(checkbox=>checkbox.onchange=()=>{
        const recipe=preset.recipes.find(recipe=>recipe.id===checkbox.dataset.linked)!;
        if(checkbox.checked)delete overrides[recipe.id];
        else{
          if(!Number.isFinite(weight)||weight<=0){checkbox.checked=true;showError('Enter a positive meat weight before keeping fixed amounts.');return;}
          overrides[recipe.id]=measured(recipe,weight).grams;
          d.querySelector<HTMLElement>(`[data-override="${recipe.id}"]`)!.textContent=String(overrides[recipe.id]);
        }
        error.hidden=true;refresh();
      });
      d.querySelectorAll<HTMLElement>('[data-override]').forEach(field=>{
        field.oninput=event=>{
          if(event instanceof InputEvent&&event.isComposing)return;
          const value=field.textContent?.trim()??'';
          overrides[field.dataset.override!]=value===''?NaN:Number(value);refresh();
        };
        field.onkeydown=event=>{
          if(!event.isComposing&&event.key==='Enter'){event.preventDefault();field.blur();}
        };
      });
      refresh();fitTablePreviewColumns([region],true);
    };
    selector.onchange=()=>{
      const saved=selector.value==='__current';
      preset=structuredClone(saved?snapshot.preset:options.find(p=>p.id===selector.value)!);
      selected=new Set(saved?snapshot.selected:preset.recipes.filter(defaultSeasoning).map(r=>r.id));overrides=saved?{...snapshot.overrides}:{};
      if(sodium&&balancingSalt(preset))selected.add(balancingSalt(preset)!.id);error.hidden=true;renderRows();
    };
    input.oninput=refresh;
    target.oninput=refresh;
    d.querySelector<HTMLInputElement>('[data-balance-sodium]')!.onchange=event=>{
      const enabled=(event.currentTarget as HTMLInputElement).checked;
      d.querySelector<HTMLElement>('[data-sodium-target-field]')!.hidden=!enabled;
      if(enabled){
        try{
          if(!target.value){
            const baseline=marinadeSodium(initial,preset,preset.recipes.filter(defaultSeasoning).map(recipe=>recipe.id),{},weight);
            target.value=String(Math.round(baseline.total/weight*10000)/100);
          }
          sodium={mgPer100g:Number(target.value)};
          const salt=balancingSalt(preset);
          if(!salt)throw Error('Set a salt-balancing ingredient in Manage first.');
          priorSalt={id:salt.id,selected:selected.has(salt.id),override:overrides[salt.id]};
          selected.add(salt.id);delete overrides[salt.id];
          d.querySelector<HTMLInputElement>(`[data-seasoning="${salt.id}"]`)!.checked=true;
        }catch(error){sodium={mgPer100g:NaN};showError(error instanceof Error?error.message:String(error));}
      }else{
        sodium=undefined;
        if(priorSalt){
          if(priorSalt.override!==undefined)overrides[priorSalt.id]=priorSalt.override;
          if(!priorSalt.selected){selected.delete(priorSalt.id);d.querySelector<HTMLInputElement>(`[data-seasoning="${priorSalt.id}"]`)!.checked=false;}
          priorSalt=undefined;
        }
      }
      refresh();
    };
    d.querySelector<HTMLButtonElement>('[data-manage-recipes]')!.onclick=()=>{
      if(!host.manage)return;
      const draft:Draft={weight,weightText:input.value,ingredient,preset:structuredClone(preset),selected:[...selected],overrides:{...overrides},sodium,meal:meal?.value,after:after?.value};
      host.manage(saved=>{
        if(saved){
          const latest=recipePresets(host.current()).find(recipe=>recipe.id===draft.preset.id);
          if(latest){draft.preset=structuredClone(latest);draft.selected=draft.selected.filter(id=>latest.recipes.some(recipe=>recipe.id===id));}
        }
        openMarinade(host,parent,draft);
      });
    };
    const perform=(label:string,fn:()=>void)=>{
      if(JSON.stringify(host.current())!==original){showError('The meal changed while this dialog was open. Close and reopen the marinade before applying.');return;}
      try{
        if(host.change(label,fn))d.close();
        else showError('The change was not applied. Check the application error; your previous meal is retained.');
      }catch(e){showError(e instanceof Error?e.message:String(e));}
    };
    const updateParent=(book:Workbook)=>{
      const target=meals(book);
      let destination=parent;
      if(!destination){
        if(!ingredient)throw Error('Choose the base Ingredient before applying.');
        const block=meal!.value==='__table'?target.table.rows:positionalBlock(book,target.sheet,target.table,meal!.value);
        const position=after!.value;
        const anchor=position==='__start'?(meal!.value==='__table'?target.table.header:block[0]):position==='__end'?block.at(-1)??target.table.header:position;
        if(anchor!==target.table.header&&!block.includes(anchor))throw Error('The selected position is no longer in this meal.');
        destination=addRow(book,target.sheet,target.sheet.rows.findIndex(row=>row.id===anchor)+1,target.table).id;
        setInput(book,target.sheet,destination,flag,'FALSE');
      }
      const previous=getCell(target.sheet,destination,target.target.get('food')!).binding;
      const changed=!!ingredient&&(previous?.table!==ingredient.table||previous?.row!==ingredient.row);
      if(changed&&ingredient){
        if(ingredient.table!==target.ingredients.id||!target.ingredients.rows.includes(ingredient.row))throw Error('The selected Ingredients record is no longer available.');
        writeGridBinding(book,target.sheet,destination,target.target.get('food')!,{...ingredient,column:target.ingredients.columns.find(field=>field.column===target.origin.get('food'))!.id});
      }
      if(changed||!parent||input.value!==`${numberAt(initial,c.sheet,parent,c.target.get('weight')!)}g`||weight!==scalar(new Engine(book).cell(target.sheet.id,destination,target.target.get('weight')!))){
        const parsed=/[a-zA-Z]\s*$/.test(input.value)?parseMakerAmount(input.value):{amount:weight,unit:'g'};
        if(parsed.unit==='g'){
          target.sheet.cells[key(destination,target.target.get('weight')!) ]={value:weight};
          target.sheet.cells[key(destination,target.target.get('amount')!) ]={value:null};
          setInput(book,target.sheet,destination,target.target.get('unit')!,'g');
        }else{
          setInput(book,target.sheet,destination,target.target.get('amount')!,String(parsed.amount));
          setInput(book,target.sheet,destination,target.target.get('unit')!,parsed.unit);
          const binding=getCell(target.sheet,destination,target.target.get('food')!).binding;
          const origin=binding?.table===target.ingredients.id?{sheet:target.source.id,row:binding.row,fields:target.origin}:{sheet:target.sheet.id,row:destination,fields:new Map<string,string>()};
          target.sheet.cells[key(destination,target.target.get('weight')!) ]={formula:ingredientConsumptionCalculations({sheet:target.sheet.id,row:destination,fields:target.target},origin).weight};
        }
      }
      return destination;
    };
    apply.onclick=()=>{
      if(!input.checkValidity()||!Number.isFinite(weight)||weight<=0){showError('Enter a positive meat weight.');return;}
      const probe=structuredClone(host.current());
      try{
        const destination=updateParent(probe);
        applyMarinade(probe,destination,preset,[...selected],overrides,sodium);
      }catch(e){showError(e instanceof Error?e.message:String(e));return;}
      perform(existing?'Update linked marinade':'Add linked marinade',()=>{
        const book=host.current(),destination=updateParent(book);
        applyMarinade(book,destination,preset,[...selected],overrides,sodium);
      });
    };
    const remove=d.querySelector<HTMLButtonElement>('[data-marinade-remove]');
    if(remove)remove.onclick=()=>{
      if(remove.dataset.confirm!=='true'){remove.dataset.confirm='true';remove.textContent='Confirm delete all';return;}
      if(parent)perform('Remove attached marinade',()=>removeMarinade(host.current(),parent));
    };
    renderRows();
  });
}
