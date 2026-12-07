import {test,expect,type Page} from './public-corrections';
import {blankSheet,key,type Workbook} from '../../src/model';
import {rememberIngredients,addDraftFood,nutritionFlow} from '../../src/food-capture';
import {masterLogging} from '../../src/day-logging';
import {capturedItem} from '../nutrition-captured-fixture';

function fixture(){
  const source=blankSheet('Ingredients',405,12),log=blankSheet('Daily log',5,13);
  const names=['Ingredients','Serving (g)','Conversion Amount','Conversion Unit','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Type','Calculated'];
  const columns=names.map((name,i)=>({id:'i'+i,name,column:source.columns[i].id}));
  const table={id:'ingredients',name:'Ingredients',sheet:source.id,header:source.rows[0].id,rows:source.rows.slice(1,401).map(row=>row.id),columns};
  const book:Workbook={schema:1,id:'ingredient-table-fixture',title:'Synthetic Ingredients TABLE',revision:0,sheets:[source,log],tables:[table],names:[],pickerSources:{}};
  for(const field of columns)source.cells[key(table.header,field.column)]={value:field.name};
  for(const [index,row]of table.rows.entries())for(const [i,column]of columns.entries())source.cells[key(row,column.column)]={value:i===0?'Invented '+index:i===3?'each':i===10?'Produce':i===1?100:i===2?1:i===4?200:2};
  source.cells[key(table.rows.at(-1)!,columns[4].column)]={value:null};
  source.validations=[{id:'type-options',sheet:source.id,rows:[...table.rows],columns:[columns[10].column],source:'"Produce,Premade"',values:['Produce','Premade']}];
  const logNames=['Date','Weight','isDay','Food','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Amount (g)','Amount','Unit'];
  const master={id:'master',name:'Master',sheet:log.id,header:log.rows[0].id,rows:log.rows.slice(1,3).map(row=>row.id),columns:logNames.map((name,i)=>({id:'m'+i,name,column:log.columns[i].id}))};
  book.tables.push(master);
  for(const field of master.columns)log.cells[key(master.header,field.column)]={value:field.name};
  log.cells[key(master.rows[0],master.columns[0].column)]={value:45000};
  log.cells[key(master.rows[0],master.columns[1].column)]={value:'x'};
  log.cells[key(master.rows[0],master.columns[2].column)]={value:true};
  log.dayLogging=masterLogging(book,log).config;
  log.mealLog={table:master.id,fields:{food:'m3',weight:'m10',calories:'m4'},ingredients:{table:table.id,fields:{food:'i0',weight:'i1',amount:'i2',unit:'i3',calories:'i4',protein:'i5',fat:'i6',carbs:'i7',sugar:'i8',sodium:'i9'}}};
  rememberIngredients(book);
  const food=addDraftFood(book,45000);food.values={food:'Invented 0',weight:'25',calories:'91'};food.ingredient={table:table.id,row:table.rows[0]};
  return{book,source,log,table,columns};
}
async function local(page:Page){
  return page.evaluate(async()=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book;}finally{store.close();}
  });
}
async function install(page:Page,preserveDraft=false){
  const f=fixture();
  if(preserveDraft){
    const row=f.table.rows.at(-1)!;
    f.book.foodCapture!.ingredientEdits[`${f.table.id}:${row}`]={values:{notes:'Preserved old note'},base:{notes:''}};
    f.source.cells[key(row,f.columns[11].column)]={formula:{kind:'binary',op:'+',left:{kind:'literal',value:1},right:{kind:'literal',value:1}}};
  }
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toHaveText('Saved locally + recovery checkpoint');
  await page.evaluate(async book=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!;book.catalogMigrations=state.book.catalogMigrations;await store.save(book,state.version,'Synthetic TABLE fixture');sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);}finally{store.close();}
  },f.book);
  await page.reload();await expect(page.getByRole('button',{name:'Ingredients TABLE',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Ingredients TABLE',exact:true}).click();
  const panel=page.getByRole('complementary',{name:'Ingredients TABLE',exact:true});
  await expect(panel).toBeVisible();
  await expect(panel.locator(`[data-row="${f.table.rows.at(-1)}"] [data-field="food"]`)).toBeInViewport();
  return{...f,panel,list:panel.locator('.capture-pane[aria-label="Ingredients TABLE"] .capture-foods')};
}
async function ingredientSurface(page:Page,origin:'tab'|'panel'){
  const existing=page.locator('.meal-log-panel');
  if(await existing.count())await existing.getByRole('button',{name:/^Close (Meal log|Ingredients TABLE|nutrition)$/}).click();
  await page.getByRole('button',{name:origin==='panel'?'Ingredients':'Daily log',exact:true}).click();
  if(origin==='panel')await page.getByRole('button',{name:'Ingredients TABLE',exact:true}).click();
  else{await page.getByRole('navigation',{name:'Master logging',exact:true}).getByRole('button',{name:'Meal log',exact:true}).click();await page.getByRole('tab',{name:'Ingredients',exact:true}).click();}
  const panel=page.locator('.meal-log-panel'),surface=panel.locator(`[data-capture-view="${origin==='panel'?'table':'ingredients'}"]`);
  await expect(surface).toBeVisible();return{panel,surface};
}
test('Ingredient cards hide completed nutrition status without hiding missing or recovery warnings',async({page})=>{
  const f=fixture(),complete=f.table.rows[0],warning=f.table.rows[1],missing=f.table.rows.at(-1)!;
  f.table.rows=[complete,warning,missing];
  f.book.foodCapture!.ingredientEdits[`${f.table.id}:${warning}`]={values:{notes:'Retained synthetic note'},base:{notes:'Previous synthetic source note'}};
  await page.goto('/');
  const result=await page.evaluate(async({book,complete,warning,missing})=>{
    const ui='/src/ingredients-ui.ts',formula='/src/formula.ts';
    const {mountIngredientsPanel}=await import(/* @vite-ignore */ui) as typeof import('../../src/ingredients-ui');
    const {Engine}=await import(/* @vite-ignore */formula) as typeof import('../../src/formula');
    const errors:string[]=[],states=[];
    for(const table of [false,true]){
      let engine=new Engine(book),version=0;
      const api=mountIngredientsPanel({
        book:()=>book,engine:()=>engine,sourceVersion:()=>version,
        write:()=>{throw Error('Status rendering must not write.');},apply:()=>{throw Error('Status rendering must not apply.');},
        add:()=>{},review:()=>{},error:error=>errors.push(String(error)),
        ...(table?{table:{add:()=>undefined,move:()=>false,remove:()=>false,dropdown:()=>{},history:()=>{},historyState:()=>({undo:false,redo:false})}}:{}),
      });
      try{
        document.querySelector('#app')!.replaceChildren(api.element);api.refresh();
        const status=(row:string)=>{
          const element=api.element.querySelector<HTMLElement>(`[data-row="${row}"] [data-missing]`)!;
          return{text:element.textContent,hidden:element.hidden,display:getComputedStyle(element).display};
        };
        const initial={complete:status(complete),warning:status(warning),missing:status(missing)};
        const source=book.sheets[0],column=book.tables[0].columns.find(column=>column.name==='Calories')!.column,cell=source.cells[`${complete}:${column}`],value=cell.value;
        cell.value=null;version++;engine=new Engine(book);api.refresh();const becameMissing=status(complete);
        cell.value=value;version++;engine=new Engine(book);api.refresh();
        states.push({table,initial,becameMissing,completeAgain:status(complete)});
      }finally{api.dispose();}
    }
    return{states,errors};
  },{book:f.book,complete,warning,missing});
  expect(result.errors).toEqual([]);
  for(const state of result.states){
    expect(state.initial.complete).toEqual({text:'',hidden:true,display:'none'});
    expect(state.completeAgain).toEqual(state.initial.complete);
    expect(state.initial.missing).toMatchObject({text:'Needs nutrition',hidden:false});
    expect(state.becameMissing).toMatchObject({text:'Needs nutrition',hidden:false});
    expect(state.initial.warning.hidden).toBe(false);
    expect(state.initial.warning.text).toBe('Unapplied changes saved locally; edit a field to retry · Source changed; review before applying');
  }
});
for(const origin of ['tab','panel'] as const){
  test(`Ingredient ${origin} saves new edits automatically without consuming old drafts`,async({page})=>{
    const f=await install(page,true),row=f.table.rows.at(-1)!,draftKey=`${f.table.id}:${row}`,calories=key(row,f.columns[4].column),formula=key(row,f.columns[11].column);
    let {panel,surface}=await ingredientSurface(page,origin);
    await expect(surface.locator('[data-apply],[data-discard]')).toHaveCount(0);
    const before=await local(page),oldDraft=before.foodCapture!.ingredientEdits[draftKey],originalFormula=before.sheets.find(sheet=>sheet.id===f.source.id)!.cells[formula];
    let card=surface.locator(`[data-row="${row}"]`);
    await card.locator('[data-field="food"]').focus();
    ({panel,surface}=await ingredientSurface(page,origin));
    expect((await local(page)).foodCapture!.ingredientEdits[draftKey]).toEqual(oldDraft);
    card=surface.locator(`[data-row="${row}"]`);
    if(origin==='tab')await card.locator('.meal-log-macros > summary').click();
    await card.locator('[data-field="calories"]').fill('321');
    const value=async()=>{const book=await local(page);return book.sheets.find(sheet=>sheet.id===f.source.id)!.cells[calories]?.value;};
    await expect.poll(value).toBe(321);
    await expect(card.locator('[data-field="calories"]')).toBeFocused();
    expect((await local(page)).foodCapture!.ingredientEdits[draftKey]).toEqual(oldDraft);
    expect((await local(page)).sheets.find(sheet=>sheet.id===f.source.id)!.cells[formula]).toEqual(originalFormula);
    await panel.getByRole('button',{name:'Undo',exact:true}).click();await expect.poll(value).toBe(null);
    await panel.getByRole('button',{name:'Redo',exact:true}).click();await expect.poll(value).toBe(321);
    ({panel,surface}=await ingredientSurface(page,origin));
    if(origin==='tab')await surface.locator(`[data-row="${row}"] .meal-log-macros > summary`).click();
    await expect(surface.locator(`[data-row="${row}"] [data-field="calories"]`)).toHaveValue('321');
    await page.reload();({panel,surface}=await ingredientSurface(page,origin));
    if(origin==='tab')await surface.locator(`[data-row="${row}"] .meal-log-macros > summary`).click();
    await expect(surface.locator(`[data-row="${row}"] [data-field="calories"]`)).toHaveValue('321');
    expect((await local(page)).foodCapture!.ingredientEdits[draftKey]).toEqual(oldDraft);
    expect((await local(page)).sheets.find(sheet=>sheet.id===f.source.id)!.cells[formula]).toEqual(originalFormula);
  });
  test(`Ingredient ${origin} product-only source review evidence`,async({page})=>{
    const f=await install(page,true),{panel,surface}=await ingredientSurface(page,origin),card=surface.locator(`[data-row="${f.table.rows.at(-1)}"]`);
    await card.locator('[data-ingredient-insert]').scrollIntoViewIfNeeded();
    await page.screenshot({path:test.info().outputPath(`ingredient-${origin}-controls.png`)});
    const geometry=await surface.evaluate(root=>{
      const row=root.querySelector<HTMLButtonElement>('[data-ingredient-insert]')!,footer=root.querySelector<HTMLButtonElement>('[data-ingredient-add]')!;
      const describe=(button:HTMLButtonElement)=>{const style=getComputedStyle(button),svg=button.querySelector('svg')!,glyph=getComputedStyle(svg);return{label:button.getAttribute('aria-label'),classes:button.className,button:{width:style.width,height:style.height,padding:style.padding,border:style.border,borderRadius:style.borderRadius,background:style.backgroundColor},glyph:{width:glyph.width,height:glyph.height,stroke:glyph.stroke,strokeWidth:glyph.strokeWidth,viewBox:svg.getAttribute('viewBox')},svg:svg.outerHTML};};
      return{row:describe(row),footer:describe(footer),manualControls:root.querySelectorAll('[data-apply],[data-discard]').length};
    });
    await test.info().attach('actual-control-geometry',{body:JSON.stringify(geometry,null,2),contentType:'application/json'});
    const canonical=(svg:string)=>svg.replace(/toolbar-mask-\d+/g,'toolbar-mask');
    expect(canonical(geometry.row.svg)).toBe(canonical(geometry.footer.svg));
    expect(geometry.row.glyph).toEqual(geometry.footer.glyph);
    expect(geometry.row.glyph).toMatchObject({width:'18px',height:'18px',strokeWidth:'1px',viewBox:'0 0 24 24'});
    expect(geometry.manualControls).toBe(0);
    await card.evaluate(card=>{
      const list=card.closest('.capture-foods')!;list.scrollTop+=card.getBoundingClientRect().top-list.getBoundingClientRect().top;
    });
    await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.screenshot({path:test.info().outputPath(`ingredient-${origin}-retained-draft-status.png`)});
    await expect(panel).toBeVisible();
  });
}
test('Ingredient tab and panel show a completed automatic save without retained-draft or Apply controls',async({page})=>{
  const f=await install(page),row=f.table.rows.at(-1)!;
  for(const origin of ['tab','panel'] as const){
    const {panel,surface}=await ingredientSurface(page,origin),card=surface.locator(`[data-row="${row}"]`),value=`Automatically saved ${origin}`;
    await panel.getByRole('button',{name:'Jump to bottom',exact:true}).click();
    await card.locator('[data-field="food"]').fill(value);
    await expect.poll(async()=>(await local(page)).sheets[0].cells[key(row,f.columns[0].column)]?.value).toBe(value);
    await expect(page.locator('#save-state')).toHaveText(/^Saved /);
    await expect(surface.locator('[data-apply],[data-discard]')).toHaveCount(0);
    expect((await local(page)).foodCapture?.ingredientEdits[`${f.table.id}:${row}`]).toBeUndefined();
    await card.locator('[data-ingredient-insert]').scrollIntoViewIfNeeded();
    await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await expect(page.locator('#save-state')).toHaveText(/^Saved /);
    await page.screenshot({path:test.info().outputPath(`ingredient-${origin}-automatic-save-confirmed.png`)});
  }
});
for(const failure of ['source','metadata'] as const)test(`Ingredient automatic ${failure} save failure retains new and old edits without hidden Apply`,async({page})=>{
  const f=await install(page,true);
  const result=await f.panel.evaluate(async(root,{book,row,tableId,failure})=>{
    const ui='/src/ingredients-ui.ts',formula='/src/formula.ts',model='/src/model.ts',edit='/src/ingredient-edit.ts',capture='/src/food-capture.ts';
    const {mountIngredientsPanel}=await import(/* @vite-ignore */ui) as typeof import('../../src/ingredients-ui'),{Engine}=await import(/* @vite-ignore */formula) as typeof import('../../src/formula');
    const {key}=await import(/* @vite-ignore */model) as typeof import('../../src/model'),{writeIngredientValues}=await import(/* @vite-ignore */edit) as typeof import('../../src/ingredient-edit'),{ingredientKey}=await import(/* @vite-ignore */capture) as typeof import('../../src/food-capture');
    let blocked=true,engine=new Engine(book);const errors:string[]=[],identity={table:tableId,row},draftKey=ingredientKey(identity),oldNotes=book.foodCapture!.ingredientEdits[draftKey].values.notes;
    const source=book.sheets[0],column=book.tables[0].columns[0].column,original=source.cells[key(row,column)].value;
    const api=mountIngredientsPanel({
      book:()=>book,engine:()=>engine,sourceVersion:()=>book.revision,apply:()=>{throw Error('Manual Apply must not be used.');},
      write:(_label,_paths,change)=>{if(blocked&&failure==='metadata')return false;change();book.revision++;engine=new Engine(book);return true;},
      autoApply:(target,field,value,binding)=>{
        if(blocked)throw Error('Requested automatic save failure; pending value retained.');
        writeIngredientValues(book,target,{[field]:value},undefined,binding);
        const pending=book.foodCapture!.ingredientEdits[draftKey];if(pending){delete pending.values[field];delete pending.base[field];}
        book.revision++;engine=new Engine(book);return true;
      },add:()=>{},review:()=>{},error:error=>errors.push(String(error))
    });
    try{
      root.replaceChildren(api.element);api.refresh();api.revealSelection(identity,'food');
      const input=api.element.querySelector<HTMLInputElement>(`[data-row="${row}"] [data-field="food"]`)!;
      input.focus();input.value='Recover this Ingredient edit';input.dispatchEvent(new Event('input',{bubbles:true}));api.refresh();
      const sourceUnchanged=source.cells[key(row,column)].value===original,inputRetained=input.value==='Recover this Ingredient edit';
      if(failure==='metadata'){input.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true}));api.refresh();}
      const closeBlocked=!api.commit();
      const manualControls=api.element.querySelectorAll('[data-apply],[data-discard]').length;
      blocked=false;const recovered=api.commit();api.refresh();
      return{sourceUnchanged,inputRetained,closeBlocked,manualControls,recovered,sourceAfter:source.cells[key(row,column)].value,oldDraftPreserved:book.foodCapture!.ingredientEdits[draftKey].values.notes===oldNotes,errors};
    }finally{api.dispose();}
  },{book:f.book,row:f.table.rows.at(-1)!,tableId:f.table.id,failure});
  expect(result).toMatchObject({sourceUnchanged:true,inputRetained:true,closeBlocked:true,manualControls:0,recovered:true,sourceAfter:'Recover this Ingredient edit',oldDraftPreserved:true});
  expect(result.errors.some(error=>error.includes('Requested automatic save failure'))).toBe(true);
  if(failure==='metadata')expect(result.errors.some(error=>error.includes('Resolve the save error before using Undo or Redo.'))).toBe(true);
});
for(const mode of ['Logged','Draft'] as const)test(`Get nutrition keeps the ${mode} and nested Ingredients tab on one Master flow`,async({page})=>{
  await install(page);
  await ingredientSurface(page,'tab');
  const panel=page.locator('.meal-log-panel');
  await panel.getByRole('tab',{name:mode,exact:true}).click();
  await panel.getByRole('button',{name:'Get nutrition',exact:true}).click();
  await expect(panel.locator('.nutrition-day-bar')).toBeVisible();
  await expect.poll(async()=>(await local(page)).foodCapture?.builder?.id).toBeTruthy();
  const first=(await local(page)).foodCapture!,batch=first.builder!;
  expect(batch.id).toBeTruthy();expect(first.ingredientNutrition?.builder).toBeUndefined();
  const foodIds=first.foods.map(food=>food.id);
  await panel.locator('[data-workflow="converter"]').click();
  await panel.getByRole('button',{name:'Back',exact:true}).click();
  await panel.getByRole('button',{name:'Get nutrition',exact:true}).click();
  await expect(panel.locator('[data-workflow="builder"]')).toHaveAttribute('aria-pressed','true');
  await panel.locator('[data-workflow="converter"]').click();
  await panel.getByRole('button',{name:'Back',exact:true}).click();
  await panel.getByRole('tab',{name:'Ingredients',exact:true}).click();
  await panel.getByRole('button',{name:'Get nutrition',exact:true}).click();
  await expect(panel.locator('.nutrition-day-bar')).toBeVisible();
  await expect(panel.locator('[data-workflow="builder"]')).toHaveAttribute('aria-pressed','true');
  const nested=(await local(page)).foodCapture!;
  expect(nested.builder!.id).toBe(batch.id);expect(nested.ingredientNutrition?.builder).toBeUndefined();expect(nested.foods.map(food=>food.id)).toEqual(foodIds);
  await page.screenshot({path:test.info().outputPath(`nutrition-from-${mode.toLowerCase()}-ingredients-tab.png`)});
  const standalone=await ingredientSurface(page,'panel');
  await standalone.panel.getByRole('button',{name:'Get nutrition',exact:true}).click();
  await expect(standalone.panel.locator('.nutrition-day-bar')).toBeHidden();
  await expect.poll(async()=>(await local(page)).foodCapture?.ingredientNutrition?.builder?.id).toBeTruthy();
  const separate=(await local(page)).foodCapture!;
  expect(separate.builder!.id).toBe(batch.id);expect(separate.ingredientNutrition?.builder?.scope).toBe('ingredients');
  expect(separate.ingredientNutrition?.builder?.id).not.toBe(batch.id);expect(separate.foods.map(food=>food.id)).toEqual(foodIds);
  await page.screenshot({path:test.info().outputPath('nutrition-from-standalone-ingredients-panel.png')});
});
test('nutrition entry buttons select their named workflow repeatedly without replacing pending input or batch identity',async({page})=>{
  await install(page);
  for(const flow of ['ingredients','master'] as const){
    const open=page.locator('.meal-log-panel');
    if(await open.count())await open.getByRole('button',{name:/^Close (Meal log|Ingredients TABLE|nutrition)$/}).click();
    await page.getByRole('button',{name:flow==='ingredients'?'Ingredients':'Daily log',exact:true}).click();
    const controls=flow==='ingredients'?page.locator('.toolbar'):page.locator('.master-toolbar');
    const get=controls.locator('[data-action="get-nutrition"]'),convert=controls.locator('[data-action="nutrition-convert"]');
    await convert.click();
    const panel=page.locator('.meal-log-panel'),response=panel.locator('[data-convert-source]'),text=`name\tcalories\nRetained ${flow}\t123`;
    await expect(panel.locator('[data-workflow="converter"]')).toHaveAttribute('aria-pressed','true');
    await response.fill(text);
    await expect(page.locator('#save-state')).toContainText('Saved');
    const saved=(await local(page)).foodCapture!,batchId=(flow==='ingredients'?saved.ingredientNutrition:saved)?.builder?.id;
    expect(batchId).toBeTruthy();
    await get.dispatchEvent('click');
    await expect(panel.locator('[data-workflow="builder"]')).toHaveAttribute('aria-pressed','true');
    await panel.locator('[data-template] > summary').click();
    const template=panel.getByRole('textbox',{name:'Prompt template',exact:true}),prompt=(await template.inputValue())+`\nRetained ${flow} instruction`;
    await template.fill(prompt);
    await page.screenshot({path:test.info().outputPath(`nutrition-entry-${flow}-get.png`)});
    await convert.dispatchEvent('click');
    await expect(panel.locator('[data-workflow="converter"]')).toHaveAttribute('aria-pressed','true');
    await expect(response).toHaveValue(text);
    await page.screenshot({path:test.info().outputPath(`nutrition-entry-${flow}-import.png`)});
    await get.dispatchEvent('click');await get.dispatchEvent('click');
    await expect(panel.locator('[data-workflow="builder"]')).toHaveAttribute('aria-pressed','true');
    await expect(template).toHaveValue(prompt);
    await expect(page.locator('#save-state')).toContainText('Saved');
    const current=(await local(page)).foodCapture!,batch=(flow==='ingredients'?current.ingredientNutrition:current)?.builder;
    expect(batch?.id).toBe(batchId);expect(batch?.template).toBe(prompt);
    await panel.getByRole('button',{name:'Close nutrition',exact:true}).click();
    await convert.click();await expect(panel.locator('[data-workflow="converter"]')).toHaveAttribute('aria-pressed','true');
    await expect(response).toHaveValue(text);
  }
});
test('approved Ingredient Bottom glyph stays local and retains navigation in tab and panel',async({page})=>{
  const f=await install(page);
  await expect(page.locator('#save-state')).toContainText('Saved');
  const before=await local(page),footer=page.locator('.grid-footer [data-action="bottom"] svg');
  const footerSvg=await footer.evaluate(svg=>svg.outerHTML),phase=test.info().project.metadata.phase==='before'?'before':'after';
  const expected=phase==='before'?'M6 6l6 6 6-6M6 12l6 6 6-6':'M12 4v11M6 9l6 6 6-6M6 14l6 6 6-6';
  for(const origin of ['tab','panel'] as const){
    const {panel,surface}=await ingredientSurface(page,origin),navigation=panel.getByRole('navigation',{name:'Ingredient navigation',exact:true});
    const bottom=navigation.getByRole('button',{name:'Jump to bottom',exact:true}),picker=navigation.getByRole('combobox',{name:'Jump to Ingredient',exact:true});
    await picker.click();
    const popup=page.locator('.cell-dropdown[aria-label="Ingredients dropdown"]');
    await popup.locator('input[type="search"]').fill('Invented 0');
    await popup.getByRole('option',{name:'Invented 0',exact:true}).click();
    await expect(picker).toBeFocused();
    await expect(surface.locator(`[data-row="${f.table.rows[0]}"] [data-field="food"]`)).toBeInViewport();
    const controls=await navigation.evaluate(element=>{
      const describe=(label:string)=>{
        const button=element.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!,svg=button.querySelector('svg')!,style=getComputedStyle(button),glyph=getComputedStyle(svg);
        return{button:{classes:button.className,width:style.width,height:style.height,padding:style.padding,border:style.border,borderRadius:style.borderRadius,background:style.backgroundColor},glyph:{width:glyph.width,height:glyph.height,stroke:glyph.stroke,strokeWidth:glyph.strokeWidth,viewBox:svg.getAttribute('viewBox')},svg:svg.outerHTML,paths:[...svg.querySelectorAll('path')].map(path=>({d:path.getAttribute('d'),vectorEffect:path.getAttribute('vector-effect')}))};
      };
      return{down:describe('Next Ingredient'),bottom:describe('Jump to bottom')};
    });
    expect(controls.bottom.button).toEqual(controls.down.button);
    expect(controls.bottom.button.classes).toContain('icon-button');
    expect(controls.bottom.glyph).toEqual(controls.down.glyph);
    expect(controls.bottom.glyph).toMatchObject({width:'18px',height:'18px',strokeWidth:'1px',viewBox:'0 0 24 24'});
    expect(controls.bottom.paths).toEqual([{d:expected,vectorEffect:'non-scaling-stroke'}]);
    expect(await navigation.getByRole('button',{name:'Next Ingredient',exact:true}).evaluate(async button=>{
      const path='/src/icons.ts',{navigationIcon}=await import(/* @vite-ignore */path) as typeof import('../../src/icons'),template=document.createElement('template');
      template.innerHTML=navigationIcon('down','toolbar');return button.firstElementChild?.isEqualNode(template.content.firstElementChild);
    })).toBe(true);
    if(test.info().project.use.hasTouch)await bottom.tap();
    else{await bottom.focus();await page.keyboard.press('Enter');}
    await expect(surface.locator(`[data-row="${f.table.rows.at(-1)}"] [data-field="food"]`)).toBeInViewport();
    expect(await footer.evaluate(svg=>svg.outerHTML)).toBe(footerSvg);
    await test.info().attach(`${origin}-${phase}-computed-controls`,{body:JSON.stringify({phase,origin,viewport:page.viewportSize(),controls,footerSvg},null,2),contentType:'application/json'});
    await page.screenshot({path:test.info().outputPath(`ingredient-bottom-${origin}-${phase}.png`)});
  }
  const after=await local(page);
  expect(after.sheets.map(sheet=>sheet.cells)).toEqual(before.sheets.map(sheet=>sheet.cells));
  expect(after.tables).toEqual(before.tables);
});
test('shared Ingredient navigation uses the date row and retains the picker while nutrition entries precede import',async({page})=>{
  const {panel}=await install(page);
  const navigation=panel.getByRole('navigation',{name:'Ingredient navigation',exact:true});
  await expect(navigation).toHaveClass('meal-log-day-bar');
  expect(await navigation.evaluate(element=>element.parentElement?.classList.contains('meal-log-panel'))).toBe(true);
  const glyphs=await navigation.evaluate(element=>{
    const describe=(label:string)=>{
      const button=element.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!,svg=button.querySelector('svg')!,style=getComputedStyle(button),glyph=getComputedStyle(svg);
      return{button:{classes:button.className,width:style.width,height:style.height,padding:style.padding,border:style.border,borderRadius:style.borderRadius,background:style.backgroundColor},glyph:{width:glyph.width,height:glyph.height,stroke:glyph.stroke,strokeWidth:glyph.strokeWidth,viewBox:svg.getAttribute('viewBox')},paths:[...svg.querySelectorAll('path')].map(path=>path.getAttribute('d'))};
    };
    return{down:describe('Next Ingredient'),bottom:describe('Jump to bottom')};
  });
  expect(glyphs.bottom.button).toEqual(glyphs.down.button);
  expect(glyphs.bottom.glyph).toEqual(glyphs.down.glyph);
  expect(glyphs.bottom.glyph).toMatchObject({width:'18px',height:'18px',strokeWidth:'1px',viewBox:'0 0 24 24'});
  expect(glyphs.bottom.paths).toContain('M12 4v11M6 9l6 6 6-6M6 14l6 6 6-6');
  expect(await navigation.getByRole('button',{name:'Next Ingredient',exact:true}).evaluate(async button=>{
    const path='/src/icons.ts',{navigationIcon}=await import(/* @vite-ignore */path) as typeof import('../../src/icons'),template=document.createElement('template');
    template.innerHTML=navigationIcon('down','toolbar');return button.firstElementChild?.isEqualNode(template.content.firstElementChild);
  })).toBe(true);
  await test.info().attach('Bottom and unchanged Down computed controls',{body:JSON.stringify(glyphs),contentType:'application/json'});
  await page.screenshot({path:test.info().outputPath('ingredient-bottom-double-chevron.png')});
  const picker=navigation.getByRole('combobox',{name:'Jump to Ingredient',exact:true});
  expect(await picker.evaluate(async button=>{
    const path='/src/icons.ts',{toolbarIcon}=await import(/* @vite-ignore */path) as typeof import('../../src/icons');
    const template=document.createElement('template');template.innerHTML=toolbarIcon('find');
    return button.firstElementChild?.isEqualNode(template.content.firstElementChild);
  })).toBe(true);
  await picker.click();
  const popup=page.locator('.cell-dropdown[aria-label="Ingredients dropdown"]');
  await popup.locator('input[type="search"]').fill('Invented 0');
  await popup.getByRole('option',{name:'Invented 0',exact:true}).click();
  await expect(picker).toBeFocused();
  await panel.getByRole('button',{name:'Close Ingredients TABLE',exact:true}).click();
  const ingredients=page.locator('.toolbar [data-action="get-nutrition"]');
  expect(await ingredients.evaluate(button=>button.nextElementSibling?.getAttribute('data-action'))).toBe('nutrition-convert');
  await ingredients.click();await expect(page.getByRole('region',{name:'Nutrition builder',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Close nutrition',exact:true}).click();
  await page.getByRole('button',{name:'Daily log',exact:true}).click();
  const master=page.getByRole('navigation',{name:'Master logging',exact:true}),nutrition=master.getByRole('button',{name:'Get nutrition',exact:true});
  expect(await nutrition.evaluate(button=>button.nextElementSibling?.getAttribute('data-action'))).toBe('nutrition-convert');
  await nutrition.click();await expect(page.getByRole('region',{name:'Nutrition builder',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Close nutrition',exact:true}).click();
  await master.getByRole('button',{name:'Meal log',exact:true}).click();
  const log=page.locator('.meal-log-panel'),photos=log.getByRole('button',{name:'Photos',exact:true});
  await expect(photos).toBeHidden();
  await log.getByRole('tab',{name:'Draft',exact:true}).click();await expect(photos).toBeVisible();
  await log.getByRole('tab',{name:'Ingredients',exact:true}).click();
  await expect(log.locator('[data-capture-view="ingredients"] .capture-search,[data-capture-view="ingredients"] .capture-notice')).toHaveCount(0);
  await expect(log.getByRole('navigation',{name:'Ingredient navigation',exact:true})).toHaveClass('meal-log-day-bar');
  await expect(log.getByRole('combobox',{name:'Jump to Ingredient',exact:true})).toBeVisible();
});
test('selected Ingredient fields reveal exact virtualized or paged identities without a queued bottom jump',async({page})=>{
  const f=await install(page);
  const result=await f.panel.evaluate(async(root,book)=>{
    const ui='/src/ingredients-ui.ts',formula='/src/formula.ts',capture='/src/food-capture.ts',model='/src/model.ts';
    const {mountIngredientsPanel}=await import(/* @vite-ignore */ui) as typeof import('../../src/ingredients-ui');
    const {Engine}=await import(/* @vite-ignore */formula) as typeof import('../../src/formula');
    const {ingredientKey}=await import(/* @vite-ignore */capture) as typeof import('../../src/food-capture');
    const {key:cellKey}=await import(/* @vite-ignore */model) as typeof import('../../src/model');
    const engine=new Engine(book),table=book.tables.find(table=>table.id==='ingredients')!,first={table:table.id,row:table.rows[0]},last={table:table.id,row:table.rows.at(-1)!},errors:string[]=[];
    const noWrite=()=>{throw Error('Revealing a selected field must not write the synthetic source.');};
    const host={book:()=>book,engine:()=>engine,sourceVersion:()=>book.revision,write:noWrite,apply:noWrite,add:noWrite,review:noWrite,error:(error:unknown)=>errors.push(String(error))};
    const actions={add:()=>undefined,move:()=>false,remove:()=>false,dropdown:()=>{},history:()=>{},historyState:()=>({undo:false,redo:false})};
    const settle=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    const visible=(api:ReturnType<typeof mountIngredientsPanel>,identity:typeof first,field:string)=>{
      const card=[...api.element.querySelectorAll<HTMLElement>('[data-ingredient-key]')].find(card=>card.dataset.table===identity.table&&card.dataset.row===identity.row),target=card?.querySelector<HTMLElement>(`[data-field="${field}"]`);
      if(!target)return false;
      const box=api.element.querySelector('.capture-foods')!.getBoundingClientRect(),rect=target.getBoundingClientRect();
      return rect.width>0&&rect.height>0&&rect.top>=box.top-1&&rect.bottom<=box.bottom+1;
    };
    const virtual=mountIngredientsPanel({...host,table:actions});root.replaceChildren(virtual.element);virtual.refresh();
    virtual.last();const firstRevealed=virtual.revealSelection(first,'notes');await settle();
    const tableNotesVisible=visible(virtual,first,'notes'),virtualCount=virtual.element.querySelectorAll('[data-ingredient-key]').length;
    const wrongTableRejected=!virtual.revealSelection({table:'not-this-table',row:first.row},'food'),missingRowRejected=!virtual.revealSelection({table:table.id,row:'missing-row'},'food');
    virtual.restoreScroll();await settle();const tableNotesRetained=visible(virtual,first,'notes');virtual.dispose();
    const paged=mountIngredientsPanel(host);root.replaceChildren(paged.element);paged.refresh();
    const lastRevealed=paged.revealSelection(last,'sodium');await settle();
    const pagedMacroVisible=visible(paged,last,'sodium'),macrosOpen=paged.element.querySelector<HTMLDetailsElement>(`[data-row="${last.row}"] [data-ingredient-details="macros"]`)?.open;
    paged.element.querySelector<HTMLButtonElement>('[data-filter="missing"]')!.click();
    const filteredRejected=!paged.revealSelection(first,'food');paged.dispose();
    const pendingResults=[];
    for(const outcome of ['rejected','removed','reordered'] as const){
      const state=structuredClone(book),source=state.tables.find(table=>table.id===first.table)!,sourceSheet=state.sheets.find(sheet=>sheet.id===source.sheet)!,sourceEngine=new Engine(state),commitErrors:string[]=[];
      let applyCalls=0,retry=false;
      const pendingHost:Parameters<typeof mountIngredientsPanel>[0]={...host,table:actions,book:()=>state,engine:()=>sourceEngine,sourceVersion:()=>state.revision,
        write:(_label,_paths,change)=>{change();state.revision++;return true;},
        autoApply:(identity,field,value)=>{
          if(!retry)return false;
          applyCalls++;if(outcome==='rejected')return false;
          sourceSheet.cells[cellKey(identity.row,source.columns.find(column=>column.id==='i0')!.column)]={value};
          delete state.foodCapture!.ingredientEdits[ingredientKey(identity)];
          source.rows.splice(source.rows.indexOf(first.row),1);
          if(outcome==='reordered')source.rows.splice(17,0,first.row);
          state.revision++;return true;
        },error:error=>commitErrors.push(String(error))};
      const api=mountIngredientsPanel(pendingHost);root.replaceChildren(api.element);api.refresh();
      if(!api.revealSelection(last,'food'))throw Error('Missing pending-editor fixture.');await settle();
      const input=api.element.querySelector<HTMLInputElement>(`[data-row="${last.row}"] [data-field="food"]`)!;
      input.focus();input.value='Pending source edit';input.dispatchEvent(new Event('input',{bubbles:true}));
      retry=true;
      const scroll=api.element.querySelector('.capture-foods')!.scrollTop;
      const revealed=api.revealSelection(first,'notes'),focusRetained=document.activeElement===input;
      await settle();
      pendingResults.push({outcome,revealed,applyCalls,focusRetained,pending:!!state.foodCapture!.ingredientEdits[ingredientKey(last)],notesVisible:visible(api,first,'notes'),scrollRetained:Math.abs(api.element.querySelector('.capture-foods')!.scrollTop-scroll)<=1,errors:commitErrors});
      api.dispose();
    }
    return{firstRevealed,tableNotesVisible,tableNotesRetained,virtualCount,wrongTableRejected,missingRowRejected,lastRevealed,pagedMacroVisible,macrosOpen,filteredRejected,errors,pendingResults};
  },f.book);
  expect(result).toMatchObject({firstRevealed:true,tableNotesVisible:true,tableNotesRetained:true,wrongTableRejected:true,missingRowRejected:true,lastRevealed:true,pagedMacroVisible:true,macrosOpen:true,filteredRejected:true,errors:[]});
  expect(result.virtualCount).toBeLessThan(12);
  expect(result.pendingResults[0]).toMatchObject({outcome:'rejected',revealed:false,applyCalls:1,focusRetained:true,pending:true,scrollRetained:true,errors:[]});
  expect(result.pendingResults[1]).toMatchObject({outcome:'removed',revealed:false,applyCalls:1,pending:false,notesVisible:false,errors:[]});
  expect(result.pendingResults[2]).toMatchObject({outcome:'reordered',revealed:true,applyCalls:1,pending:false,notesVisible:true,errors:[]});
});
test('App reopens Ingredients TABLE at the selected mapped field instead of a queued bottom landing',async({page})=>{
  const f=await install(page);
  await expect(page.locator('#save-state')).toContainText('Saved');
  const before=await local(page);
  await f.panel.getByRole('button',{name:'Close Ingredients TABLE',exact:true}).click();
  await page.locator('#grid-scroll td[data-r="1"][data-c="9"]').click();
  await page.getByRole('button',{name:'Ingredients TABLE',exact:true}).click();
  const field=f.panel.locator(`[data-row="${f.table.rows[0]}"] [data-field="sodium"]`);
  await expect(field).toBeInViewport();
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await expect(field).toBeInViewport();
  await expect(f.panel.locator(`[data-row="${f.table.rows.at(-1)}"] [data-field="food"]`)).not.toBeInViewport();
  expect(await local(page)).toEqual(before);
  const landings=await page.evaluate(async()=>{
    const module='/src/meal-log-ui.ts',{mountMealLog}=await import(/* @vite-ignore */module) as typeof import('../../src/meal-log-ui');
    const results=[];
    for(const outcome of ['refused','unselected','legacy'] as const){
      let bottomCalls=0,revealCalls=0,bottomApplied=false;
      const idle=()=>{},unexpected=()=>{throw Error('Initial landing must not write or open a dialog.');};
      const pane=document.createElement('div'),mount=document.createElement('div');document.body.append(mount);
      const host:Parameters<typeof mountMealLog>[0]={
        view:()=>({header:'Synthetic day',date:'',totals:'',undo:false,redo:false,busy:false,weight:{value:'',numeric:false,calculated:false},fields:{},rows:[]}),
        close:idle,today:idle,day:idle,activateTab:()=>true,tabChanged:idle,date:idle,write:unexpected,select:idle,dropdown:idle,
        add:idle,move:idle,remove:idle,copy:idle,paste:idle,canPaste:()=>false,dialog:unexpected,ingredient:idle,history:idle,error:error=>{throw error;},
        ingredients:{element:pane,refresh:idle,dispose:idle,last:()=>{bottomCalls++;requestAnimationFrame(()=>{bottomApplied=true;});}},
        ...(outcome==='legacy'?{}:{revealIngredientSelection:()=>{revealCalls++;return outcome==='refused'?false:undefined;}})
      };
      const shell=mountMealLog(host,'ingredients'),constructorBottomCalls=bottomCalls;
      try{
        mount.attachShadow({mode:'open'}).append(shell.element);
        if(outcome!=='legacy')shell.revealIngredientsSelection('ingredients');
        await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
        results.push({outcome,constructorBottomCalls,bottomCalls,revealCalls,bottomApplied});
      }finally{shell.dispose();mount.remove();}
    }
    return results;
  });
  expect(landings).toEqual([
    {outcome:'refused',constructorBottomCalls:0,bottomCalls:0,revealCalls:1,bottomApplied:false},
    {outcome:'unselected',constructorBottomCalls:0,bottomCalls:1,revealCalls:1,bottomApplied:true},
    {outcome:'legacy',constructorBottomCalls:1,bottomCalls:1,revealCalls:0,bottomApplied:true}
  ]);
});
test('TABLE creates actual rows, uses shared Type choices, and preserves real edits/history/reload',async({page},info)=>{
  if(info.project.name==='mobile')await page.setViewportSize({width:320,height:740});
  const f=await install(page),last=f.table.rows.at(-1)!;
  await expect(f.panel.locator(`[data-row="${last}"] [data-field="food"]`)).toHaveValue('Invented 399');
  await expect.poll(()=>f.panel.locator('[data-ingredient-key]').count()).toBeLessThan(12);
  expect(await f.panel.evaluate(element=>element.getBoundingClientRect().right<=innerWidth)).toBe(true);
  const order=await page.locator('.toolbar-tools').evaluate(element=>[...element.children].slice(0,5).map(child=>child.getAttribute('data-action')??child.getAttribute('data-toolbar-divider')));
  expect(order.slice(0,4)).toEqual(['undo','redo','action:redo','ingredients-table']);
  await f.panel.getByRole('button',{name:'+ Ingredient',exact:true}).click();
  const added=f.panel.locator('[data-ingredient-key]').last();
  const name=added.getByRole('textbox',{name:'Ingredient Food',exact:true});await name.fill('New synthetic source');await name.press('Tab');
  await expect.poll(async()=>(await local(page)).tables.find(table=>table.id===f.table.id)!.rows.length).toBe(401);
  const state=await local(page),row=state.tables.find(table=>table.id===f.table.id)!.rows.at(-1)!;
  await expect.poll(async()=>(await local(page)).sheets[0].cells[key(row,f.columns[0].column)]?.value).toBe('New synthetic source');
  const card=f.panel.locator(`[data-row="${row}"]`);
  await card.getByRole('button',{name:'Choose Ingredient Type',exact:true}).click();
  await page.locator('.cell-dropdown input').press('Escape');
  await expect(card.getByRole('button',{name:'Choose Ingredient Type',exact:true})).toBeFocused();
  await card.getByRole('button',{name:'Choose Ingredient Type',exact:true}).click();
  await page.getByRole('option',{name:'Premade',exact:true}).click();
  await expect(card.getByRole('textbox',{name:'Ingredient Type',exact:true})).toHaveValue('Premade');
  await f.panel.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(card.getByRole('textbox',{name:'Ingredient Type',exact:true})).toHaveValue('');
  await f.panel.getByRole('button',{name:'Redo',exact:true}).click();
  await expect(card.getByRole('textbox',{name:'Ingredient Type',exact:true})).toHaveValue('Premade');
  await card.getByRole('button',{name:'Move Ingredient up',exact:true}).click();
  await expect.poll(async()=>(await local(page)).tables.find(table=>table.id===f.table.id)!.rows.at(-2)).toBe(row);
  await card.getByRole('button',{name:'Move Ingredient down',exact:true}).click();
  await expect.poll(async()=>(await local(page)).tables.find(table=>table.id===f.table.id)!.rows.at(-1)).toBe(row);
  await card.getByRole('button',{name:'Insert Ingredient',exact:true}).click();
  await expect.poll(async()=>(await local(page)).tables.find(table=>table.id===f.table.id)!.rows.length).toBe(402);
  const blank=(await local(page)).tables.find(table=>table.id===f.table.id)!.rows.at(-1)!;
  await f.panel.locator(`[data-row="${blank}"]`).getByRole('button',{name:'Delete Ingredient',exact:true}).click();
  await expect.poll(async()=>(await local(page)).tables.find(table=>table.id===f.table.id)!.rows.length).toBe(401);
  await f.panel.getByRole('button',{name:'Undo',exact:true}).click();
  await expect.poll(async()=>(await local(page)).tables.find(table=>table.id===f.table.id)!.rows.at(-1)).toBe(blank);
  await f.panel.getByRole('button',{name:'Redo',exact:true}).click();
  await f.panel.getByRole('button',{name:'Close Ingredients TABLE',exact:true}).click();
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toHaveText('Saved locally + recovery checkpoint');await page.reload();
  await page.getByRole('button',{name:'Ingredients TABLE',exact:true}).click();
  await expect(page.locator(`[data-row="${row}"] [data-field="food"]`)).toHaveValue('New synthetic source');
  const saved=await local(page);expect(saved.foodCapture!.foods).toHaveLength(1);expect(saved.foodCapture!.foods[0].values).toMatchObject({weight:'25',calories:'91'});
});
test('TABLE automatically saves in-progress source edits through reload without manual Apply',async({page})=>{
  const f=await install(page),row=f.table.rows.at(-1)!,card=f.panel.locator(`[data-row="${row}"]`);
  const food=card.getByRole('textbox',{name:'Ingredient Food',exact:true});
  await food.fill('Unfinished synthetic rename');
  await expect.poll(async()=>(await local(page)).sheets[0].cells[key(row,f.columns[0].column)]?.value).toBe('Unfinished synthetic rename');
  expect((await local(page)).foodCapture?.ingredientEdits[`${f.table.id}:${row}`]?.values.food).toBeUndefined();
  await page.reload();await page.getByRole('button',{name:'Ingredients TABLE',exact:true}).click();
  const restored=page.getByRole('complementary',{name:'Ingredients TABLE',exact:true}).locator(`[data-row="${row}"]`);
  await expect(restored.getByRole('textbox',{name:'Ingredient Food',exact:true})).toHaveValue('Unfinished synthetic rename');
  await expect(restored.locator('[data-apply],[data-discard]')).toHaveCount(0);
  await expect.poll(async()=>(await local(page)).sheets[0].cells[key(row,f.columns[0].column)]?.value).toBe('Unfinished synthetic rename');
});
test('TABLE keeps automatically saved typing and its caret through a virtual redraw and scroll-out',async({page})=>{
  const f=await install(page),row=f.table.rows[0],input=f.panel.locator(`[data-row="${row}"] [data-field="food"]`);
  await f.list.evaluate(element=>element.scrollTop=0);
  await input.fill('Edited via TABLE');await input.press('End');
  const viewport=page.viewportSize()!;
  await page.keyboard.press('1');
  await page.setViewportSize({...viewport,height:viewport.height+600});
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await expect(input).toBeFocused();await expect(input).toHaveValue('Edited via TABLE1');
  expect(await input.evaluate((element:HTMLInputElement)=>[element.selectionStart,element.selectionEnd])).toEqual([17,17]);
  await page.keyboard.press('2');
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await expect(input).toHaveValue('Edited via TABLE12');
  await expect.poll(async()=>(await local(page)).sheets[0].cells[key(row,f.columns[0].column)].value).toBe('Edited via TABLE12');
  expect((await local(page)).foodCapture?.ingredientEdits[`${f.table.id}:${row}`]?.values.food).toBeUndefined();
  await f.list.evaluate(element=>element.scrollTop=element.scrollHeight);
  await expect.poll(async()=>(await local(page)).sheets[0].cells[key(row,f.columns[0].column)].value).toBe('Edited via TABLE12');
});
test('TABLE commits the active field on manual Save and Escape without losing focus or source edits',async({page},info)=>{
  if(info.project.name==='mobile')await page.setViewportSize({width:320,height:780});
  const f=await install(page),row=f.table.rows.at(-1)!,input=f.panel.locator(`[data-row="${row}"] [data-field="food"]`);
  const save=async(value:string)=>{
    await input.evaluate((element:HTMLInputElement)=>element.setSelectionRange(4,9));
    const top=await input.evaluate(element=>element.getBoundingClientRect().top);
    await page.keyboard.press('Control+s');
    await expect(page.locator('#save-state')).toHaveText('Saved locally + recovery checkpoint');
    expect((await local(page)).sheets[0].cells[key(row,f.columns[0].column)].value).toBe(value);
    await expect(input).toBeFocused();
    expect(await input.evaluate((element:HTMLInputElement)=>[element.selectionStart,element.selectionEnd])).toEqual([4,9]);
    expect(Math.abs(await input.evaluate(element=>element.getBoundingClientRect().top)-top)).toBeLessThanOrEqual(1);
  };
  await input.fill('First active source');
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await save('First active source');
  await input.fill('Saved');
  let text='Saved';
  for(const character of ' active source'){
    await page.keyboard.type(character);
    await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    text+=character;
    await expect(input).toHaveValue(text);
    await expect(input).toBeFocused();
    expect(await input.evaluate((element:HTMLInputElement)=>[element.selectionStart,element.selectionEnd])).toEqual([text.length,text.length]);
  }
  await expect(input).toHaveValue('Saved active source');
  await save('Saved active source');
  await input.fill('Closed active source');await input.press('Escape');
  await expect(f.panel).toHaveCount(0);
  await expect.poll(async()=>(await local(page)).sheets[0].cells[key(row,f.columns[0].column)]?.value).toBe('Closed active source');
});
test('TABLE keeps scroll stable, edits the same source, preserves manual nutrition and refuses linked deletion',async({page})=>{
  const f=await install(page);await f.list.evaluate(element=>element.scrollTop=0);
  const row=f.table.rows[0],card=f.panel.locator(`[data-row="${row}"]`);
  await expect(card.getByRole('textbox',{name:'Ingredient Food',exact:true})).toHaveValue('Invented 0');
  const input=card.getByRole('textbox',{name:'Ingredient Calories',exact:true});await input.fill('400');await input.press('Tab');
  await expect.poll(async()=>(await local(page)).sheets[0].cells[key(row,f.columns[4].column)]?.value).toBe(400);
  const state=await local(page);expect(state.foodCapture!.foods[0].values).toMatchObject({weight:'25',calories:'91'});
  expect(state.foodCapture!.nutritionConflicts?.[0].calculated.calories).toBe('100');
  const dialog=page.getByRole('dialog');if(await dialog.isVisible())await dialog.getByRole('button',{name:'Close dialog',exact:true}).click();
  await expect.poll(()=>f.list.evaluate(element=>element.scrollTop)).toBeLessThan(10);
  await card.getByRole('button',{name:'Delete Ingredient',exact:true}).click();
  await expect(page.locator('#error')).toContainText('linked');
  expect((await local(page)).tables.find(table=>table.id===f.table.id)!.rows).toContain(row);
});
test('Get nutrition Type lists only option labels and preserves optional choice identity',async({page,context,baseURL})=>{
  if(!baseURL)throw Error('Type-label regression requires its isolated local origin.');
  const origin=new URL(baseURL).origin;
  await context.addInitScript(()=>{
    const prefix='fnt-r70-option-labels-',name=(value:string)=>value.startsWith(prefix)?value:prefix+value,open=indexedDB.open.bind(indexedDB),remove=indexedDB.deleteDatabase.bind(indexedDB);
    Object.defineProperty(indexedDB,'open',{value:(value:string,version?:number)=>open(name(value),version)});
    Object.defineProperty(indexedDB,'deleteDatabase',{value:(value:string)=>remove(name(value))});
  });
  await context.route('**/*',route=>{
    const request=route.request(),url=new URL(request.url());
    return url.origin===origin&&request.method()==='GET'&&!/\/(?:testing-workbook(?:-version)?\.json|backups(?:\/|$)|originals(?:\/|$)|\.git(?:\/|$))/i.test(url.pathname)?route.continue():route.abort();
  });
  const corrected=test.info().project.metadata.phase!=='before',f=await install(page);
  await f.panel.getByRole('button',{name:'Get nutrition',exact:true}).click();
  const panel=page.locator('.meal-log-panel'),builder=panel.getByRole('region',{name:'Nutrition builder',exact:true}),items=builder.locator('[data-items]');
  if(await items.getAttribute('open')===null)await items.locator(':scope>summary').click();
  const card=builder.locator('[data-nutrition-item]').filter({has:page.locator('[data-nutrition-type]')}).last(),type=card.locator('[data-nutrition-type]'),id=await card.getAttribute('data-nutrition-item');
  await type.scrollIntoViewIfNeeded();
  const label=card.locator('label.meal-log-field').filter({has:page.locator('[data-nutrition-type]')}).locator(':scope>span').first();
  await expect(label).toHaveText(corrected?'Type':'Type (optional)');
  await expect(type).toHaveValue('');await expect(type).toHaveAttribute('placeholder','Leave unchanged');
  await expect(type).toHaveAttribute('aria-label','Type for Invented 399');
  await expect.poll(async()=>nutritionFlow(await local(page),'ingredients')?.builder?.items.some(item=>item.id===id)).toBe(true);
  const before=await local(page),row=capturedItem(nutritionFlow(before,'ingredients')!.builder!.items.find(item=>item.id===id)).reference!.row;
  const expected=await page.evaluate(async({row,table,column})=>{
    const storage='/src/storage.ts',types='/src/ingredient-type.ts';
    const [{Store},{ingredientTypeDropdown,ingredientTypeOptions}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */types) as Promise<typeof import('../../src/ingredient-type')>
    ]),store=await Store.open();
    try{const state=(await store.load())!;return ingredientTypeOptions(ingredientTypeDropdown(state.book,{table,column},row)).find(option=>option.selection.value==='Premade')!.selection;}finally{store.close();}
  },{row,table:f.table.id,column:f.columns[10].id});
  const styles=await type.evaluate(element=>{
    const input=getComputedStyle(element),caret=getComputedStyle(element.parentElement!.querySelector('button')!);
    return{inputClass:element.className,parentClass:element.parentElement!.className,input:{font:input.font,padding:input.padding,border:input.border,height:input.height,boxSizing:input.boxSizing},caret:{width:caret.width,height:caret.height,padding:caret.padding,border:caret.border}};
  });
  await page.screenshot({path:test.info().outputPath(`r70-${corrected?'after':'before'}-type-label.png`)});
  await type.click();
  const popup=page.locator('.cell-dropdown[aria-label="Ingredient Type dropdown"]'),options=popup.getByRole('option'),search=popup.getByRole('searchbox',{name:'Search Ingredient Types',exact:true});
  await expect(popup.getByRole('listbox')).toHaveAttribute('aria-label','Ingredient Type options');
  if(corrected)await expect(options).toHaveText(['Produce','Premade']);else{await expect(options).toHaveCount(2);await expect(options.nth(0)).toHaveText(/^Produce \(.+\)$/);await expect(options.nth(1)).toHaveText(/^Premade \(.+\)$/);}
  const optionLabels=await options.allTextContents();
  await page.screenshot({path:test.info().outputPath(`r70-${corrected?'after':'before'}-type-options.png`)});
  await search.fill('no matching option');await expect(options).toHaveCount(0);
  await search.fill('Premade');await expect(options).toHaveCount(1);await search.press('Escape');await expect(type).toBeFocused();
  await type.click();await search.fill('Premade');await search.press('ArrowDown');await search.press('Enter');
  await expect(type).toHaveValue('Premade');
  const selected=async()=>capturedItem(nutritionFlow(await local(page),'ingredients')!.builder!.items.find(item=>item.id===id)).typeSelection;
  await expect.poll(selected).toEqual(expected);
  const picked=await local(page);expect(picked.tables).toEqual(before.tables);expect(picked.sheets).toEqual(before.sheets);
  await panel.getByRole('button',{name:/^Clear Type choice for Invented 399$/}).click();await expect(type).toHaveValue('');await expect.poll(selected).toBeUndefined();
  if(test.info().project.use.isMobile)await page.keyboard.press('Control+z');else await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(type).toHaveValue('Premade');await expect.poll(selected).toEqual(expected);
  if(test.info().project.use.isMobile)await page.keyboard.press('Control+Shift+z');else await page.getByRole('button',{name:'Redo',exact:true}).click();
  await expect(type).toHaveValue('');await expect.poll(selected).toBeUndefined();
  expect((await local(page)).sheets).toEqual(before.sheets);
  await test.info().attach('r70-native-type-label-and-choice-state',{body:JSON.stringify({phase:corrected?'after':'before',id,label:await label.innerText(),optionLabels,styles,expected,selectedThenCleared:true,sourceUnchanged:true,qualification:'Type field exposed with ordinary form scrolling; not default-landing or physical-device certification.'},null,2),contentType:'application/json'});
});
test('TABLE uses the existing nutrition builder and returns without adding consumption or duplicate Ingredients',async({page})=>{
  const f=await install(page);await f.panel.getByRole('button',{name:'Get nutrition',exact:true}).click();
  await expect(f.panel.getByRole('tab',{name:'Logged',exact:true})).toBeHidden();
  await expect(f.panel.getByRole('region',{name:'Nutrition builder',exact:true})).toBeVisible();
  await expect(f.panel.locator('[data-workflow="builder"]')).toHaveAttribute('aria-pressed','true');
  await f.panel.getByRole('button',{name:'Close nutrition',exact:true}).click();
  await page.getByRole('button',{name:'Ingredients TABLE',exact:true}).click();
  await expect(page.locator('.capture-pane[aria-label="Ingredients TABLE"]')).toBeVisible();
  expect((await local(page)).tables.find(table=>table.id===f.table.id)!.rows).toHaveLength(400);
  await f.list.evaluate(element=>element.scrollTop=0);
  await expect(f.panel.locator(`[data-row="${f.table.rows[0]}"] [data-field="food"]`)).toBeInViewport();
  await page.locator(`[data-sheet="${f.log.id}"]`).click();
  await expect(page.getByRole('button',{name:'Ingredients TABLE',exact:true})).toHaveCount(0);
  await page.locator(`[data-sheet="${f.source.id}"]`).click();
  await expect(f.panel.locator(`[data-row="${f.table.rows.at(-1)}"] [data-field="food"]`)).toBeInViewport();
});
