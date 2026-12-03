import {test,expect,type Page} from '@playwright/test';
import {blankSheet,key,type Workbook} from '../../src/model';
import {rememberIngredients,addDraftFood} from '../../src/food-capture';
import {masterLogging} from '../../src/day-logging';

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
async function install(page:Page){
  const f=fixture();await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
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
test('shared Ingredient navigation uses the date row and retains the picker while nutrition entries precede import',async({page})=>{
  const {panel}=await install(page);
  const navigation=panel.getByRole('navigation',{name:'Ingredient navigation',exact:true});
  await expect(navigation).toHaveClass('meal-log-day-bar');
  expect(await navigation.evaluate(element=>element.parentElement?.classList.contains('meal-log-panel'))).toBe(true);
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
      let applyCalls=0;
      const pendingHost:Parameters<typeof mountIngredientsPanel>[0]={...host,table:actions,book:()=>state,engine:()=>sourceEngine,sourceVersion:()=>state.revision,
        write:(_label,_paths,change)=>{change();state.revision++;return true;},
        apply:(identity,values)=>{
          applyCalls++;if(outcome==='rejected')return false;
          sourceSheet.cells[cellKey(identity.row,source.columns.find(column=>column.id==='i0')!.column)]={value:values.food??''};
          delete state.foodCapture!.ingredientEdits[ingredientKey(identity)];
          source.rows.splice(source.rows.indexOf(first.row),1);
          if(outcome==='reordered')source.rows.splice(17,0,first.row);
          state.revision++;return true;
        },error:error=>commitErrors.push(String(error))};
      const api=mountIngredientsPanel(pendingHost);root.replaceChildren(api.element);api.refresh();
      if(!api.revealSelection(last,'food'))throw Error('Missing pending-editor fixture.');await settle();
      const input=api.element.querySelector<HTMLInputElement>(`[data-row="${last.row}"] [data-field="food"]`)!;
      input.focus();input.value='Pending source edit';input.dispatchEvent(new Event('input',{bubbles:true}));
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
test('TABLE preserves unfinished source edits through reload and shares explicit Apply recovery',async({page})=>{
  const f=await install(page),row=f.table.rows.at(-1)!,card=f.panel.locator(`[data-row="${row}"]`);
  const food=card.getByRole('textbox',{name:'Ingredient Food',exact:true});
  await food.fill('Unfinished synthetic rename');
  await expect.poll(async()=>(await local(page)).foodCapture?.ingredientEdits[`${f.table.id}:${row}`]?.values.food).toBe('Unfinished synthetic rename');
  await page.reload();await page.getByRole('button',{name:'Ingredients TABLE',exact:true}).click();
  const restored=page.getByRole('complementary',{name:'Ingredients TABLE',exact:true}).locator(`[data-row="${row}"]`);
  await expect(restored.getByRole('textbox',{name:'Ingredient Food',exact:true})).toHaveValue('Unfinished synthetic rename');
  await restored.getByRole('button',{name:'Apply',exact:true}).click();
  await expect.poll(async()=>(await local(page)).sheets[0].cells[key(row,f.columns[0].column)]?.value).toBe('Unfinished synthetic rename');
});
test('TABLE keeps staged typing and its caret through a virtual redraw, then commits on scroll-out',async({page})=>{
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
  await expect.poll(async()=>(await local(page)).foodCapture?.ingredientEdits[`${f.table.id}:${row}`]?.values.food).toBe('Edited via TABLE12');
  expect((await local(page)).sheets[0].cells[key(row,f.columns[0].column)].value).toBe('Invented 0');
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
test('TABLE uses the existing nutrition builder and returns without adding consumption or duplicate Ingredients',async({page})=>{
  const f=await install(page);await f.panel.getByRole('button',{name:'Get nutrition',exact:true}).click();
  await expect(f.panel.getByRole('tab',{name:'Logged',exact:true})).toBeHidden();
  await expect(f.panel.getByRole('heading',{name:'Get nutrition',exact:true})).toBeVisible();
  await f.panel.getByRole('button',{name:'Back',exact:true}).click();
  await expect(f.panel.locator('.capture-pane[aria-label="Ingredients TABLE"]')).toBeVisible();
  expect((await local(page)).tables.find(table=>table.id===f.table.id)!.rows).toHaveLength(400);
  await f.list.evaluate(element=>element.scrollTop=0);
  await expect(f.panel.locator(`[data-row="${f.table.rows[0]}"] [data-field="food"]`)).toBeInViewport();
  await page.locator(`[data-sheet="${f.log.id}"]`).click();
  await expect(page.getByRole('button',{name:'Ingredients TABLE',exact:true})).toHaveCount(0);
  await page.locator(`[data-sheet="${f.source.id}"]`).click();
  await expect(f.panel.locator(`[data-row="${f.table.rows.at(-1)}"] [data-field="food"]`)).toBeInViewport();
});
