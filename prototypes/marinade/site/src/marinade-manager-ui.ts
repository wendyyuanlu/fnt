import {Engine} from './formula';
import {clone,uid,type Workbook} from './model';
import {createCellDropdownTrigger,disclosureHeader,dropdownOptionsKey,mountDropdownOptions,mountDropdownPopup,mountSelectDropdown} from './dropdown-ui';
import {mountIngredientPicker} from './ingredient-picker-ui';
import {renderTablePreview,fitTablePreviewColumns} from './table-preview';
import {toolbarIcon} from './icons';
import {balancingSalt,chooseSeasoningSource,defaultSeasoning,recipePresets,seasoningSource,type Preset,type Seasoning} from './marinade';
import {fieldNumber,originalFormulas,readableRule,readManagerSheet,ruleFields,savePresets,writeManagerSheet} from './marinade-presets';

interface Host{
  current:()=>Workbook;fromSheet:boolean;
  dialog:(title:string,html:string,mount:(dialog:HTMLDialogElement)=>void)=>HTMLDialogElement;
  change:(label:string,operation:()=>void)=>boolean;
  openSheet:()=>void;done:(saved:boolean)=>void;
}
const esc=(text:string)=>text.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
export function openMarinadeManager(host:Host):void{
  const original=JSON.stringify(host.current()),book=host.current();
  let library=clone([...recipePresets(book)]),selected=library[0]?.id,inspected='',leavingForSheet=false,wasSaved=false;
  let sheetError='';
  if(host.fromSheet)try{library=readManagerSheet(book);selected=library[0]?.id;}catch(error){sheetError=error instanceof Error?error.message:String(error);}
  host.dialog('Manage marinade recipes',`
    <div class="meal-log-fields">
      <label class="meal-log-field"><span>Recipe</span><select data-manager-preset aria-label="Recipe to manage"></select></label>
      <label class="meal-log-field"><span>Name</span><span class="meal-log-input"><input aria-label="Recipe name" data-manager-name></span></label>
      <div class="meal-log-field"><span>Meals picker</span><span class="meal-log-input"><label class="inline"><input type="checkbox" data-manager-visible>Show recipe</label></span></div>
    </div>
    <div class="button-row"><button data-recipe-new>New recipe</button><button data-recipe-duplicate>Duplicate</button><button data-recipe-delete class="danger">Delete recipe</button><button data-recipe-up>Move up</button><button data-recipe-down>Move down</button><a class="file-action" href="./recipe-maker.html" target="_blank" rel="noopener">Recipe maker</a></div>
    <div class="entry-grid" data-manager-grid></div>
    <div class="button-row"><button data-recipe-add>Add ingredient</button></div>
    <fieldset><legend>Readable calculation</legend><label>Ingredient<select data-rule-inspect aria-label="Inspect ingredient formula"></select></label><div data-readable-rule role="status"></div>
      <details class="dropdown-section">${disclosureHeader('Original website formulas')}<div data-original-formulas class="entry-grid"></div><output data-original-note></output></details>
    </fieldset>
    <output role="status">Checked sets future defaults. Mapping selects an exact Ingredients record. Blank rounding means no rounding. Saved linked meals keep their own recipe until you Apply a new choice.</output>
    <div class="validation-errors" role="alert" data-manager-error hidden></div>
    <footer class="button-row"><button data-manager-sheet>Save and open sheet</button><button data-manager-refresh-sheet>Refresh sheet from these presets</button><span class="panel-footer-controls"><button class="primary" data-manager-save>Save presets</button></span></footer>
  `,dialog=>{
    const error=dialog.querySelector<HTMLElement>('[data-manager-error]')!,grid=dialog.querySelector<HTMLElement>('[data-manager-grid]')!,selector=dialog.querySelector<HTMLSelectElement>('[data-manager-preset]')!,inspect=dialog.querySelector<HTMLSelectElement>('[data-rule-inspect]')!,name=dialog.querySelector<HTMLInputElement>('[data-manager-name]')!,visible=dialog.querySelector<HTMLInputElement>('[data-manager-visible]')!;
    const showError=(message:string)=>{error.textContent=message;error.hidden=false;};
    let dropdown:ReturnType<typeof mountSelectDropdown>|undefined,inspector:ReturnType<typeof mountSelectDropdown>|undefined,pickers:{dispose:()=>void}[]=[];
    const current=()=>library.find(preset=>preset.id===selected);
    const button=(key:string)=>dialog.querySelector<HTMLButtonElement>(`[data-${key}]`)!;
    const formula=()=>{
      const preset=current(),recipe=preset?.recipes.find(recipe=>recipe.id===inspect.value);
      dialog.querySelector('[data-readable-rule]')!.replaceChildren(...(recipe?readableRule(recipe).split('\n'):['Add an ingredient to set its calculation.']).map(text=>{const line=document.createElement('div');line.textContent=text;return line;}));
      const originals=dialog.querySelector<HTMLElement>('[data-original-formulas]')!,note=dialog.querySelector<HTMLElement>('[data-original-note]')!;
      originals.replaceChildren();note.textContent='';
      const source=preset&&recipe&&originalFormulas(preset.id,recipe);
      if(source){
        const code=document.createElement('pre');code.textContent=`Kitchen quantity\n${source.quantity}\n\nGrams\n${source.grams}`;originals.append(code);
        note.textContent=source.note??'Original formulas convert numbers to text and then parse that text back. The fill-in fields keep quantities and grams numeric; units are display labels.';
      }else note.textContent='This is a new ingredient or recipe; it has no original website formula.';
    };
    const inspectors=()=>{
      inspector?.dispose();const preset=current();inspect.replaceChildren();
      for(const recipe of preset?.recipes??[])inspect.add(new Option(recipe.name,recipe.id));
      inspect.value=preset?.recipes.some(recipe=>recipe.id===inspected)?inspected:preset?.recipes[0]?.id??'';
      inspector=mountSelectDropdown(inspect);formula();
    };
    const rows=()=>{
      pickers.forEach(picker=>picker.dispose());pickers=[];
      const preset=current(),recipes=preset?.recipes??[];
      const cell=(html:string,editable=false)=>{const cell=document.createElement('td');cell.innerHTML=editable?esc(html):html;if(editable){cell.className='entry-editor';cell.contentEditable='plaintext-only';cell.spellcheck=false;}return cell;};
      const table=renderTablePreview(grid,{label:'Recipe calculation fields',rowHeader:false,columns:[{label:'Default',width:60},{label:'Ingredient',width:160},{label:'Meat (g)',width:85},{label:'Quantity',width:80},{label:'Unit',width:70},{label:'g / unit',width:75},{label:'Round qty',width:80},{label:'Round g',width:75},{label:'Balance salt',width:80},{label:'Delete',width:50}],rows:recipes.map(recipe=>{
        const rule=ruleFields(recipe),values=[
          cell(`<label class="entry-check-target"><input type="checkbox" aria-label="Default ${esc(recipe.name)}"${defaultSeasoning(recipe)?' checked':''}></label>`),
          cell(`<span class="cell-display"><span class="cell-value">${esc(recipe.ingredient)}</span></span>`),
          cell(String(rule.base),true),cell(rule.amount,true),
          cell(`<span class="cell-display"><span class="cell-value">${recipe.unit}</span></span>`),
          cell(String(recipe.gramsPerUnit),true),cell(recipe.quantityDecimals===undefined?'':String(recipe.quantityDecimals),true),cell(recipe.gramDecimals===undefined?'':String(recipe.gramDecimals),true),
          cell(`<label class="entry-check-target"><input type="checkbox" aria-label="Balance salt with ${esc(recipe.name)}"${balancingSalt(preset!)?.id===recipe.id?' checked':''}></label>`),
          cell(`<button type="button" class="icon-button" aria-label="Delete ${esc(recipe.name)}">${toolbarIcon('trash')}</button>`),
        ];
        values[0].className=values[8].className=values[9].className='entry-check';
        values[1].className='linked';values[1].tabIndex=0;values[1].setAttribute('aria-label',`Default ingredient for ${recipe.name}`);values[1].append(createCellDropdownTrigger());
        values[0].querySelector('input')!.onchange=event=>recipe.checked=(event.currentTarget as HTMLInputElement).checked;
        const numberField=(index:number,label:string,update:(value:string)=>void)=>{
          values[index].setAttribute('role','textbox');values[index].setAttribute('aria-label',`${label} for ${recipe.name}`);
          values[index].oninput=()=>{update(values[index].textContent??'');formula();};
        };
        let quantity=rule.amount,base=rule.base;
        numberField(2,'Meat grams',text=>{base=fieldNumber(text);recipe.baseGrams=base;recipe.perGram=fieldNumber(quantity)/base;});
        numberField(3,'Quantity',text=>{quantity=text;recipe.baseGrams=base;recipe.perGram=fieldNumber(text)/base;});
        numberField(5,'Grams per unit',text=>recipe.gramsPerUnit=fieldNumber(text));
        numberField(6,'Quantity rounding',text=>recipe.quantityDecimals=text.trim()===''?undefined:fieldNumber(text));
        numberField(7,'Gram rounding',text=>recipe.gramDecimals=text.trim()===''?undefined:fieldNumber(text));
        values[4].className='linked';values[4].tabIndex=0;values[4].setAttribute('aria-label',`Unit for ${recipe.name}`);values[4].append(createCellDropdownTrigger());
        pickers.push(mountDropdownPopup(values[4],'Units',(panel,position,close,popup)=>{
          const view=mountDropdownOptions(panel,{choices:['g','tsp','tbsp'] as const,name:'Units',value:unit=>unit,selected:unit=>unit===recipe.unit,position,choose:unit=>{
            try{
              Object.assign(recipe,chooseSeasoningSource(book,{...recipe,unit},seasoningSource(book,recipe)));
              values[4].querySelector('.cell-value')!.textContent=unit;values[5].textContent=String(recipe.gramsPerUnit);formula();close();
            }catch(error){showError(error instanceof Error?error.message:String(error));}
          }});
          popup.onkeydown=event=>dropdownOptionsKey(event,view.search,view.list);view.search.focus({preventScroll:true});return view.dispose;
        }));
        values[8].querySelector('input')!.onchange=event=>{const checked=(event.currentTarget as HTMLInputElement).checked;for(const item of recipes)item.balancesSodium=checked?item.id===recipe.id:item.id===recipe.id?false:item.balancesSodium??item.id==='salt';rows();};
        values[9].querySelector('button')!.onclick=()=>{preset!.recipes=preset!.recipes.filter(item=>item!==recipe);rows();inspectors();};
        pickers.push(mountIngredientPicker(values[1],{book:()=>book,engine:()=>new Engine(book),selection:()=>recipe.source?[recipe.source]:[],error:error=>showError(error instanceof Error?error.message:String(error)),choose:source=>{
          const firstChoice=!recipe.ingredient;
          Object.assign(recipe,chooseSeasoningSource(book,recipe,source));if(firstChoice)recipe.name=recipe.ingredient;
          queueMicrotask(()=>{rows();inspectors();grid.querySelector<HTMLElement>(`tr[data-row="${recipe.id}"] td.linked`)?.focus();});return true;
        }}));
        return{key:recipe.id,cells:values};
      })});
      table.classList.add('spreadsheet-grid');table.tBodies[0].classList.add('grid');fitTablePreviewColumns([grid]);
    };
    const renderSelector=()=>{
      dropdown?.dispose();selector.replaceChildren();
      for(const preset of library)selector.add(new Option(preset.name,preset.id));
      selector.value=selected??'';dropdown=mountSelectDropdown(selector);
    };
    const render=()=>{
      renderSelector();
      const preset=current();name.value=preset?.name??'';name.disabled=!preset;visible.checked=preset?.visible!==false;visible.disabled=!preset;
      const index=library.findIndex(preset=>preset.id===selected);
      button('recipe-duplicate').disabled=button('recipe-delete').disabled=button('recipe-add').disabled=!preset;
      button('recipe-up').disabled=index<=0;button('recipe-down').disabled=index<0||index>=library.length-1;
      rows();inspectors();
    };
    selector.onchange=()=>{selected=selector.value;render();};
    inspect.onchange=()=>{inspected=inspect.value;formula();};
    name.oninput=()=>{const preset=current();if(preset)preset.name=name.value;};
    name.onchange=renderSelector;
    visible.onchange=()=>{const preset=current();if(preset)preset.visible=visible.checked;};
    button('recipe-new').onclick=()=>{let name='New recipe',suffix=2;while(library.some(recipe=>recipe.name===name))name=`New recipe ${suffix++}`;const preset:Preset={id:uid(),name,recipes:[],visible:false};library.push(preset);selected=preset.id;render();nameFocus();};
    const nameFocus=()=>{name.focus();name.select();};
    button('recipe-duplicate').onclick=()=>{const preset=clone(current()!);preset.id=uid();let name=`${preset.name} copy`,suffix=2;while(library.some(recipe=>recipe.name===name))name=`${preset.name} copy ${suffix++}`;preset.name=name;library.splice(library.findIndex(recipe=>recipe.id===selected)+1,0,preset);selected=preset.id;render();nameFocus();};
    button('recipe-delete').onclick=()=>{const control=button('recipe-delete');if(control.dataset.confirm!==selected){control.dataset.confirm=selected;control.textContent='Confirm delete recipe';return;}library=library.filter(recipe=>recipe.id!==selected);selected=library[0]?.id;control.textContent='Delete recipe';delete control.dataset.confirm;render();};
    for(const [key,direction]of [['recipe-up',-1],['recipe-down',1]] as const)button(key).onclick=()=>{const at=library.findIndex(recipe=>recipe.id===selected),to=at+direction;[library[at],library[to]]=[library[to],library[at]];render();};
    button('recipe-add').onclick=()=>{
      const preset=current()!;preset.recipes.push({id:uid(),name:'Choose ingredient',ingredient:'',unit:'g',perGram:0,baseGrams:100,gramsPerUnit:1,checked:false});rows();inspectors();
      grid.querySelector<HTMLTableCellElement>(`tbody tr:last-child td.linked`)!.click();
    };
    const save=(sheet:boolean,replace=false)=>{
      if(sheetError){showError(`Fix the sheet before saving: ${sheetError}`);return;}
      if(JSON.stringify(host.current())!==original){showError('Fnt data changed while this manager was open. Close and reopen it before saving.');return;}
      try{
        const probe=clone(book);savePresets(probe,library);if(sheet)writeManagerSheet(probe,library,replace);
        if(host.change('Save marinade presets',()=>{savePresets(host.current(),library);if(sheet)writeManagerSheet(host.current(),library,replace);})){
          wasSaved=true;leavingForSheet=sheet;dialog.close();if(sheet)host.openSheet();
        }
      }catch(error){showError(error instanceof Error?error.message:String(error));}
    };
    button('manager-save').onclick=()=>save(false);
    button('manager-sheet').onclick=()=>save(true);
    button('manager-refresh-sheet').onclick=()=>{
      const control=button('manager-refresh-sheet');
      if(control.dataset.confirm!=='true'){control.dataset.confirm='true';control.textContent='Confirm replace sheet draft';return;}
      sheetError='';save(true,true);
    };
    const resize=new ResizeObserver(()=>fitTablePreviewColumns([grid]));resize.observe(grid);
    dialog.addEventListener('close',()=>{dropdown?.dispose();inspector?.dispose();pickers.forEach(picker=>picker.dispose());resize.disconnect();if(!leavingForSheet)host.done(wasSaved);},{once:true});
    render();if(sheetError)showError(sheetError);
  });
}
