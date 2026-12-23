import {test,expect} from './public-corrections';
import type {Page} from '@playwright/test';

async function prepare(page:Page){
  await page.context().addInitScript(()=>{
    const open=indexedDB.open.bind(indexedDB),remove=indexedDB.deleteDatabase.bind(indexedDB),name=(value:string)=>'fnt-grid-newday-180d-'+value;
    Object.defineProperty(indexedDB,'open',{value:(value:string,version?:number)=>open(name(value),version)});
    Object.defineProperty(indexedDB,'deleteDatabase',{value:(value:string)=>remove(name(value))});
  });
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const identity=await page.evaluate(async()=>{
    const model='/src/model.ts',storage='/src/storage.ts',logging='/src/day-logging.ts',dates='/src/dates.ts';
    const [{createDemo,blankSheet,setInput},{Store},{masterLogging},{excelDate}]=await Promise.all([
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */logging) as Promise<typeof import('../../src/day-logging')>,
      import(/* @vite-ignore */dates) as Promise<typeof import('../../src/dates')>,
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,book=createDemo(),sheet=blankSheet('Grid review',20,12);
      book.sheets.unshift(sheet);
      const table={id:'grid-review-master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,4).map(row=>row.id),columns:['Date','isDay','Weight','Food','Amount','Unit','Amount (g)','Calories','Protein (g)','Exercise'].map((name,i)=>({id:'grid-review-field-'+i,name,column:sheet.columns[i].id}))};
      book.tables.push(table);
      for(const field of table.columns)setInput(book,sheet,table.header,field.column,field.name);
      for(let i=1;i<=3;i++){
        setInput(book,sheet,sheet.rows[i].id,table.columns[0].column,String(excelDate(2026,12,20)));
        setInput(book,sheet,sheet.rows[i].id,table.columns[1].column,i===1?'TRUE':'FALSE');
      }
      setInput(book,sheet,table.rows[0],table.columns[2].column,'x');
      setInput(book,sheet,table.rows[1],table.columns[3].column,'Example oats');
      setInput(book,sheet,table.rows[1],table.columns[4].column,'2');
      setInput(book,sheet,table.rows[2],table.columns[3].column,'Example yogurt');
      setInput(book,sheet,table.rows[2],table.columns[4].column,'3');
      setInput(book,sheet,table.rows[1],table.columns[7].column,'=[@Amount]*10');
      setInput(book,sheet,table.rows[2],table.columns[7].column,'=[@Amount]*10');
      sheet.groups.push({id:'grid-review-group',axis:'row',kind:'summary',members:[...table.rows],collapsed:false,label:'Example day'});
      sheet.dayLogging={...masterLogging(book,sheet).config,nextDate:excelDate(2026,12,21)!};
      await store.save(book,state.version,'Disposable grid and New day review');
      return{sheet:sheet.id,table:table.id,header:table.rows[0]};
    }finally{store.close();}
  });
  return identity;
}
test('New day nutrition defaults restore raw precision on focus and preserve preset values',async({page,isMobile},info)=>{
  const identity=await prepare(page),tap=async(locator:import('@playwright/test').Locator)=>{if(isMobile)await locator.tap();else await locator.click();};
  await page.evaluate(async id=>{
    const storage='/src/storage.ts',logging='/src/new-day-foods.ts',model='/src/model.ts',meal='/src/meal-log.ts';
    const [{Store},{editNewDayFoods},{setInput},{mealLogFieldContext}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */logging) as Promise<typeof import('../../src/new-day-foods')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */meal) as Promise<typeof import('../../src/meal-log')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,sheet=book.sheets.find(sheet=>sheet.id===id)!,editor=editNewDayFoods(book,sheet),row=editor.add(),context=mealLogFieldContext(editor.book,editor.sheet);
      for(const [field,value]of [['food','Synthetic precision food'],['calories','7.123456'],['protein','4.56789']] as const)setInput(editor.book,editor.sheet,row,context.fields.get(field)!.column,value);
      sheet.dayLogging!.foods=editor.capture();
      await store.save(book,state.version,'Disposable New day numeric precision');
    }finally{store.close();}
  },identity.sheet);
  const read=()=>page.evaluate(async id=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book.sheets.find(sheet=>sheet.id===id)!.dayLogging!.foods!;}finally{store.close();}
  },identity.sheet);
  const open=async()=>{await tap(page.locator('.day-create summary'));await tap(page.locator('#date-settings'));};
  await page.reload();await tap(page.getByRole('button',{name:'Grid review',exact:true}));await open();
  const dialog=page.getByRole('dialog',{name:'New day settings',exact:true}),card=dialog.locator('[data-log-card]').first(),calories=card.locator('[data-log-field="calories"]'),protein=card.locator('[data-log-field="protein"]'),date=dialog.locator('#logging-date');
  await card.locator('.meal-log-macros > summary').click();
  await expect(calories).toHaveValue('7');await expect(protein).toHaveValue('4.6');
  await page.screenshot({path:info.outputPath('precision-newday-blurred-product.png'),fullPage:false});
  const before=await read();
  await tap(calories);await page.screenshot({path:info.outputPath('precision-newday-focused-product.png'),fullPage:false});
  await expect(calories).toHaveValue('7.123456');
  await date.focus();await expect(calories).toHaveValue('7');
  await protein.focus();await expect(protein).toHaveValue('4.56789');
  await date.focus();await expect(protein).toHaveValue('4.6');
  await calories.focus();await expect(calories).toHaveValue('7.123456');await calories.fill('7.123456');await date.focus();
  await tap(dialog.getByRole('button',{name:'Apply settings',exact:true}));await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect(await read()).toEqual(before);
  await open();await card.locator('.meal-log-macros > summary').click();await calories.focus();await expect(calories).toHaveValue('7.123456');
  await calories.fill('8.987654');await calories.press('Enter');await date.focus();await expect(calories).toHaveValue('9');
  await tap(dialog.getByRole('button',{name:'Apply settings',exact:true}));await expect.poll(async()=>(await read())[0].cells.calories?.value).toBe(8.987654);
  await tap(page.getByRole('button',{name:'Undo',exact:true}));await expect.poll(async()=>(await read())[0].cells.calories?.value).toBe(7.123456);
  await tap(page.getByRole('button',{name:'Redo',exact:true}));await expect.poll(async()=>(await read())[0].cells.calories?.value).toBe(8.987654);
  await page.reload();await tap(page.getByRole('button',{name:'Grid review',exact:true}));await open();await card.locator('.meal-log-macros > summary').click();
  await expect(calories).toHaveValue('9');await calories.focus();await expect(calories).toHaveValue('8.987654');
  await calories.fill('1.234567');await tap(dialog.getByRole('button',{name:'Close dialog',exact:true}));expect((await read())[0].cells.calories?.value).toBe(8.987654);
});
test('Grid duplication and insertion count controls retain formulas, groups and native history',async({page,isMobile})=>{
  const identity=await prepare(page);
  const tap=async(locator:import('@playwright/test').Locator)=>{if(isMobile)await locator.tap();else await locator.click();};
  await page.reload();await tap(page.getByRole('button',{name:'Grid review',exact:true}));
  await page.screenshot({path:test.info().outputPath('grid-toolbar.png'),fullPage:false});
  await tap(page.getByRole('button',{name:'Rows & columns',exact:true}));
  await page.screenshot({path:test.info().outputPath('grid-structure.png'),fullPage:false});
  if(test.info().project.metadata.phase==='before'){
    await tap(page.getByRole('button',{name:'Close dialog',exact:true}));
    await tap(page.locator('.day-create summary'));await tap(page.locator('#date-settings'));
    await page.screenshot({path:test.info().outputPath('new-day-settings.png'),fullPage:false});
    return;
  }
  await expect(page.getByRole('button',{name:'Choose number of rows to insert',exact:true})).toBeVisible();
  for(const name of ['rows','columns']){
    const presentation=await page.getByRole('button',{name:`Choose number of ${name} to insert`,exact:true}).evaluate(button=>{
      const caret=button.querySelector('span.format-caret')!.getBoundingClientRect(),box=button.getBoundingClientRect(),svg=button.querySelector('svg')!.getBoundingClientRect();
      return{inside:caret.top>=box.top&&caret.bottom<=box.bottom,inline:box.height<50,glyph:[svg.width,svg.height]};
    });
    expect(presentation).toEqual({inside:true,inline:true,glyph:[14,14]});
  }
  await tap(page.getByRole('button',{name:'Close dialog',exact:true}));
  const read=()=>page.evaluate(async id=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!,sheet=state.book.sheets.find(sheet=>sheet.id===id)!;return{book:state.book,sheet,table:state.book.tables.find(table=>table.sheet===id)!};}finally{store.close();}
  },identity.sheet);
  await tap(page.locator('[data-row-select="1"] .row-index'));
  const before=await read();
  await tap(page.getByRole('button',{name:'Duplicate selected rows',exact:true}));
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const after=await read();
  expect(after.sheet.rows).toHaveLength(before.sheet.rows.length+3);
  expect(after.table.rows).toHaveLength(before.table.rows.length+3);
  expect(after.sheet.groups.filter(group=>group.kind==='summary')).toHaveLength(2);
  expect(after.sheet.groups.find(group=>group.id==='grid-review-group')!.members).toEqual(before.table.rows);
  const copied=after.table.rows.slice(3);
  expect(after.sheet.groups.find(group=>group.id!=='grid-review-group')!.members).toEqual(copied);
  const food=after.table.columns.find(field=>field.name==='Food')!;
  expect(copied.map(row=>after.sheet.cells[row+':'+food.column]?.value)).toEqual([undefined,'Example oats','Example yogurt']);
  await tap(page.getByRole('button',{name:'Undo',exact:true}));await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect((await read()).sheet).toEqual(before.sheet);
  await tap(page.getByRole('button',{name:'Rows & columns',exact:true}));
  await tap(page.getByRole('button',{name:'Choose number of rows to insert',exact:true}));
  await page.getByRole('spinbutton',{name:'Rows to insert',exact:true}).fill('3');
  await page.screenshot({path:test.info().outputPath('insert-count.png'),fullPage:false});
  await tap(page.getByRole('button',{name:'Insert rows',exact:true}));
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect((await read()).sheet.rows).toHaveLength(before.sheet.rows.length+3);
  const beforeColumns=(await read()).sheet.columns.length;
  await tap(page.getByRole('button',{name:'Rows & columns',exact:true}));
  await tap(page.getByRole('button',{name:'Choose number of columns to insert',exact:true}));
  await page.getByRole('spinbutton',{name:'Columns to insert',exact:true}).fill('2');
  await tap(page.getByRole('button',{name:'Insert columns',exact:true}));
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect((await read()).sheet.columns).toHaveLength(beforeColumns+2);
});
test('New day settings retain checked ingredient and meal presets without applying cancelled edits',async({page,isMobile})=>{
  const identity=await prepare(page),errors:string[]=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.evaluate(async id=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,sheet=book.sheets.find(sheet=>sheet.id===id)!,table=book.tables.find(table=>table.sheet===id)!;
      const sources=['Ingredients','Meals'].map(name=>book.tables.find(table=>table.name===name)!);
      sheet.validations.push({id:'new-day-food-picker',sheet:sheet.id,rows:[...table.rows],columns:[table.columns.find(field=>field.name==='Food')!.column],extendRows:true,
        source:JSON.stringify({kind:'call',name:'VSTACK',args:sources.map(table=>({kind:'structured',table:table.id,columns:[table.columns[0].id],mode:'data'}))})});
      await store.save(book,state.version,'Disposable New day food sources');
    }finally{store.close();}
  },identity.sheet);
  const tap=async(locator:import('@playwright/test').Locator)=>{if(isMobile)await locator.tap();else await locator.click();};
  const read=()=>page.evaluate(async id=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!,sheet=state.book.sheets.find(sheet=>sheet.id===id)!;return{book:state.book,sheet,table:state.book.tables.find(table=>table.sheet===id)!};}finally{store.close();}
  },identity.sheet);
  await page.reload();await tap(page.getByRole('button',{name:'Grid review',exact:true}));
  const open=async()=>{await tap(page.locator('.day-create summary'));await tap(page.locator('#date-settings'));};
  await open();
  const dialog=page.getByRole('dialog',{name:'New day settings',exact:true}),cards=dialog.locator('[data-log-card]');
  const add=async()=>tap(await cards.count()?cards.last().locator('[data-log-insert]'):dialog.locator('[data-new-day-add]'));
  await add();await tap(cards.nth(0).getByRole('button',{name:'Choose Food',exact:true}));
  await tap(page.getByRole('option',{name:'Example oats',exact:true}));
  await expect(cards.nth(0).getByRole('textbox',{name:'Food',exact:true})).toHaveValue('Example oats');
  await expect(cards.nth(0).getByRole('textbox',{name:'Food',exact:true})).toBeFocused();
  await expect(cards.nth(0).getByRole('checkbox',{name:'Raw',exact:true})).toHaveCount(0);
  await cards.nth(0).getByRole('textbox',{name:'Amount',exact:true}).fill('3');
  await cards.nth(0).getByRole('textbox',{name:'Amount',exact:true}).press('Enter');
  await expect(cards.nth(0).getByRole('textbox',{name:'Unit',exact:true})).toBeFocused();
  await cards.nth(0).getByRole('textbox',{name:'Amount',exact:true}).fill('2');
  await cards.nth(0).getByRole('textbox',{name:'Amount',exact:true}).press('Tab');
  await expect(cards.nth(0).getByRole('textbox',{name:'Unit',exact:true})).toBeFocused();
  const geometry=await cards.nth(0).evaluate(card=>{
    const checkbox=card.querySelector<HTMLInputElement>('[data-new-day-checked]')!,input=card.querySelector<HTMLInputElement>('[data-log-field="food"]')!,box=checkbox.getBoundingClientRect(),field=input.getBoundingClientRect();
    return{checked:checkbox.checked,left:box.right<=field.left,centered:Math.abs(box.top+box.height/2-field.top-field.height/2)<2};
  });
  expect(geometry).toEqual({checked:true,left:true,centered:true});
  await page.screenshot({path:test.info().outputPath('new-day-food-settings.png'),fullPage:false});
  await add();await tap(cards.nth(1).getByRole('button',{name:'Choose Food',exact:true}));
  await tap(page.locator('.cell-dropdown').getByRole('tab',{name:'Meals',exact:true}));
  await tap(page.getByRole('option',{name:'Example breakfast',exact:true}));
  await expect(cards.nth(1).getByRole('textbox',{name:'Food',exact:true})).toHaveValue('Example breakfast');
  await expect(cards.nth(1).getByRole('textbox',{name:'Grams',exact:true})).toHaveCount(0);
  await add();await tap(cards.nth(2).getByRole('button',{name:'Choose Food',exact:true}));
  await tap(page.getByRole('button',{name:'Custom',exact:true}));
  await expect(cards.nth(2).getByRole('checkbox',{name:'Raw',exact:true})).toBeVisible();
  await cards.nth(2).getByRole('textbox',{name:'Food',exact:true}).fill('Unchecked example');
  await cards.nth(2).getByRole('textbox',{name:'Food',exact:true}).press('Tab');
  await cards.nth(2).getByRole('checkbox',{name:'Raw',exact:true}).check();
  await tap(cards.nth(2).getByRole('button',{name:'Copy food',exact:true}));
  await add();await tap(cards.nth(3).getByRole('button',{name:'Paste food',exact:true}));
  await expect(cards.nth(3).getByRole('textbox',{name:'Food',exact:true})).toHaveValue('Unchecked example');
  await expect(cards.nth(3).getByRole('checkbox',{name:'Raw',exact:true})).toBeChecked();
  await page.screenshot({path:test.info().outputPath('new-day-raw-clipboard.png'),fullPage:false});
  await tap(cards.nth(3).getByRole('button',{name:'Delete food',exact:true}));
  await cards.nth(2).getByRole('checkbox',{name:'Include food 3',exact:true}).uncheck();
  await add();await tap(cards.nth(3).getByRole('button',{name:'Delete food',exact:true}));
  await expect(cards).toHaveCount(3);
  await tap(dialog.getByRole('button',{name:'Apply settings',exact:true}));
  await expect(dialog).not.toBeVisible();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const saved=await read();expect(saved.sheet.dayLogging!.foods!.map(food=>food.checked)).toEqual([true,true,false]);
  expect(saved.sheet.dayLogging!.foods![2].cells.raw?.value).toBe('true');
  await page.reload();await tap(page.getByRole('button',{name:'Grid review',exact:true}));await open();
  await expect(cards).toHaveCount(3);await expect(cards.nth(2).getByRole('checkbox',{name:'Raw',exact:true})).toBeChecked();await add();
  await tap(dialog.getByRole('button',{name:'Close dialog',exact:true}));
  expect((await read()).sheet.dayLogging!.foods).toEqual(saved.sheet.dayLogging!.foods);
  await tap(page.locator('#new-day'));await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const result=await read(),created=result.table.rows.filter(row=>!saved.table.rows.includes(row)),food=result.table.columns.find(field=>field.name==='Food')!;
  expect(created).toHaveLength(3);
  const input=created.map(row=>result.sheet.cells[row+':'+food.column]?.binding).filter(Boolean);
  expect(input).toHaveLength(2);expect(input.map(binding=>binding!.table).sort()).toEqual(saved.book.tables.filter(table=>['Ingredients','Meals'].includes(table.name)).map(table=>table.id).sort());
  await page.screenshot({path:test.info().outputPath('new-day-checked-foods-created.png'),fullPage:false});
  expect(errors).toEqual([]);
});
test('New day settings reuse food dropdown, align controls and retain unlabeled fields',async({page,isMobile},info)=>{
  const identity=await prepare(page),tap=async(locator:import('@playwright/test').Locator)=>{if(isMobile)await locator.tap();else await locator.click();};
  await page.evaluate(async id=>{
    const storage='/src/storage.ts',logging='/src/new-day-foods.ts',model='/src/model.ts',fields='/src/meal-fields.ts',meal='/src/meal-log.ts';
    const [{Store},{editNewDayFoods},{setInput},{ensureMealDetailColumn},{mealLogConfig,mealLogFieldContext}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */logging) as Promise<typeof import('../../src/new-day-foods')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */fields) as Promise<typeof import('../../src/meal-fields')>,
      import(/* @vite-ignore */meal) as Promise<typeof import('../../src/meal-log')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,sheet=book.sheets.find(sheet=>sheet.id===id)!,table=book.tables.find(table=>table.sheet===id)!;
      const config=mealLogConfig(book,sheet);ensureMealDetailColumn(book,sheet,table,'notes',config.fields);sheet.mealLog=config;
      const sources=['Ingredients','Meals'].map(name=>book.tables.find(table=>table.name===name)!);
      sheet.validations.push({id:'new-day-food-picker',sheet:sheet.id,rows:[...table.rows],columns:[table.columns.find(field=>field.name==='Food')!.column],extendRows:true,
        source:JSON.stringify({kind:'call',name:'VSTACK',args:sources.map(table=>({kind:'structured',table:table.id,columns:[table.columns[0].id],mode:'data'}))})});
      const editor=editNewDayFoods(book,sheet),row=editor.add(),context=mealLogFieldContext(editor.book,editor.sheet);
      for(const [field,value]of [['food','Example oats'],['amount','2'],['notes','Retained example notes'],['calories','45']] as const)setInput(editor.book,editor.sheet,row,context.fields.get(field)!.column,value);
      sheet.dayLogging!.foods=editor.capture();
      await store.save(book,state.version,'Disposable New day layout and retained-fields fixture');
    }finally{store.close();}
  },identity.sheet);
  const read=()=>page.evaluate(async id=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!;return state.book.sheets.find(sheet=>sheet.id===id)!.dayLogging!;}finally{store.close();}
  },identity.sheet);
  await page.reload();await tap(page.getByRole('button',{name:'Grid review',exact:true}));
  const open=async()=>{await tap(page.locator('.day-create summary'));await tap(page.locator('#date-settings'));};
  await open();
  const dialog=page.getByRole('dialog',{name:'New day settings',exact:true}),card=dialog.locator('[data-log-card]').first();
  const baseline=info.project.metadata.phase==='baseline';
  const before=await read();
  const geometry=await dialog.evaluate(dialog=>{
    const bounds=(selector:string)=>{const r=dialog.querySelector(selector)!.getBoundingClientRect();return{left:r.left,right:r.right,width:r.width};};
    const input=dialog.querySelector<HTMLInputElement>('#logging-exercise-days')!,label=input.closest('label')!;
    const range=document.createRange();range.selectNodeContents(label);const fragments=[...range.getClientRects()].map(rect=>({left:rect.left,right:rect.right,width:rect.width}));
    return{date:bounds('#logging-date'),cards:bounds('[data-new-day-foods]'),quantity:bounds('[data-log-field="weight"]'),unit:bounds('[data-log-field="unit"]'),exercise:bounds('#logging-exercise-days'),exerciseLabelStyle:{gap:getComputedStyle(label).gap,margin:getComputedStyle(label).margin},exerciseFragments:fragments,dialog:bounds('.dialog-heading')};
  });
  
  await info.attach('new-day-layout',{body:JSON.stringify(geometry),contentType:'application/json'});
  await page.screenshot({path:info.outputPath('new-day-settings-product.png'),fullPage:false});
  if(baseline)return;
  expect(geometry.exercise.width).toBe(20);
  expect(geometry.exerciseLabelStyle.gap).toBe('4px');
  expect(Math.abs(geometry.cards.left-geometry.date.left)).toBeLessThan(1);
  expect(Math.abs(geometry.cards.right-geometry.date.right)).toBeLessThan(1);
  expect(Math.abs(geometry.quantity.left-geometry.date.left)).toBeLessThan(1);
  expect(Math.abs(geometry.unit.right-geometry.date.right)).toBeLessThan(1);
  await expect(dialog.getByRole('heading',{name:/^Foods?$/})).toHaveCount(0);
  await expect(dialog.getByText('Checked foods are added when you create a new day.',{exact:true})).toHaveCount(0);
  for(const name of ['Food','Macros','Notes'])await expect(card.getByText(name,{exact:true})).toHaveCount(0);
  await expect(dialog.locator('form>[data-new-day-add]')).toHaveCount(0);
  const direction=dialog.getByRole('combobox',{name:'Direction',exact:true});
  await expect(direction).toHaveValue('Forward');
  await expect(dialog.locator('#logging-direction')).toBeHidden();
  const shared=await direction.evaluate(input=>{const parent=input.parentElement!;return{classes:parent.className,caret:parent.querySelector('button')!.className,viewBox:parent.querySelector('svg')!.getAttribute('viewBox')};});
  expect(shared).toEqual({classes:'meal-log-input dropdown-input-field',caret:'icon-button',viewBox:'0 0 12 12'});
  await direction.focus();await direction.press('ArrowDown');
  await expect(dialog.getByRole('option',{name:'Forward',exact:true})).toBeFocused();
  await dialog.getByRole('option',{name:'Forward',exact:true}).press('ArrowDown');
  await expect(dialog.getByRole('option',{name:'Backward',exact:true})).toBeFocused();
  await dialog.getByRole('option',{name:'Backward',exact:true}).press('Enter');
  await expect(direction).toHaveValue('Backward');await expect(direction).toBeFocused();
  await tap(direction);await tap(dialog.getByRole('option',{name:'Forward',exact:true}));
  const exercise=dialog.getByRole('textbox',{name:'Exercise days ago',exact:true});
  await exercise.fill('12');await exercise.press('Tab');
  await dialog.getByRole('checkbox',{name:'Pull exercise from',exact:true}).uncheck();await expect(exercise).toBeDisabled();
  await dialog.getByRole('checkbox',{name:'Pull exercise from',exact:true}).check();await expect(exercise).toHaveValue('12');
  await tap(card.locator('.meal-log-macros>summary'));await expect(card.getByRole('textbox',{name:'Calories',exact:true})).toHaveValue('45');
  await tap(card.locator('.meal-log-notes>summary'));await expect(card.getByRole('textbox',{name:'Notes',exact:true})).toHaveValue('Retained example notes');
  await card.getByRole('textbox',{name:'Notes',exact:true}).fill('Preserved updated notes');await card.getByRole('textbox',{name:'Notes',exact:true}).press('Tab');
  await tap(card.getByRole('button',{name:'Choose Food',exact:true}));await tap(page.getByRole('option',{name:'Example oats',exact:true}));
  await expect(card.getByRole('textbox',{name:'Food',exact:true})).toBeFocused();
  await tap(dialog.getByRole('button',{name:'Apply settings',exact:true}));await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const saved=await read();expect(saved.exerciseDaysAgo).toBe(12);expect(saved.direction).toBe('forward');expect(saved.foods![0].cells.notes?.value).toBe('Preserved updated notes');
  await page.reload();await tap(page.getByRole('button',{name:'Grid review',exact:true}));await open();
  await expect(exercise).toHaveValue('12');await expect(direction).toHaveValue('Forward');
  await tap(card.getByRole('button',{name:'Delete food',exact:true}));
  await expect(dialog.locator('[data-log-card]')).toHaveCount(0);
  await expect(dialog.locator('[data-new-day-foods]>[data-new-day-add]')).toBeVisible();
  await tap(dialog.locator('[data-new-day-add]'));await expect(dialog.locator('[data-log-card]')).toHaveCount(1);
  await tap(dialog.getByRole('button',{name:'Close dialog',exact:true}));expect(await read()).toEqual(saved);expect(before.foods).toHaveLength(1);
});

test('New day settings share dialog scrolling and open every food picker above',async({page,isMobile},info)=>{
  const identity=await prepare(page),tap=async(locator:import('@playwright/test').Locator)=>{if(isMobile)await locator.tap();else await locator.click();};
  await page.evaluate(async id=>{
    const storage='/src/storage.ts',foods='/src/new-day-foods.ts',model='/src/model.ts',fields='/src/meal-log.ts';
    const [{Store},{editNewDayFoods},{setInput},{mealLogFieldContext}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */foods) as Promise<typeof import('../../src/new-day-foods')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */fields) as Promise<typeof import('../../src/meal-log')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,sheet=book.sheets.find(sheet=>sheet.id===id)!,table=book.tables.find(table=>table.sheet===id)!;
      const sources=['Ingredients','Meals'].map(name=>book.tables.find(table=>table.name===name)!);
      sheet.validations.push({id:'new-day-scroll-food-picker',sheet:sheet.id,rows:[...table.rows],columns:[table.columns.find(field=>field.name==='Food')!.column],extendRows:true,
        source:JSON.stringify({kind:'call',name:'VSTACK',args:sources.map(table=>({kind:'structured',table:table.id,columns:[table.columns[0].id],mode:'data'}))})});
      const editor=editNewDayFoods(book,sheet);
      for(let index=0;index<8;index++){const row=editor.add(),context=mealLogFieldContext(editor.book,editor.sheet);setInput(editor.book,editor.sheet,row,context.fields.get('food')!.column,'Example oats');}
      sheet.dayLogging!.foods=editor.capture();await store.save(book,state.version,'Disposable New day scroll and picker fixture');
    }finally{store.close();}
  },identity.sheet);
  await page.reload();await tap(page.getByRole('button',{name:'Grid review',exact:true}));await tap(page.locator('.day-create summary'));await tap(page.locator('#date-settings'));
  const dialog=page.getByRole('dialog',{name:'New day settings',exact:true}),cards=dialog.locator('[data-log-card]'),before=process.env.FNT_NEWDAY_R5_PHASE==='before';
  const initial=await dialog.evaluate(dialog=>{
    const reset=dialog.querySelector('#logging-reset')!,label=reset.closest('label')!,foods=dialog.querySelector('[data-new-day-foods]')!;
    return{iframes:dialog.querySelectorAll('iframe').length,resetLabelTop:getComputedStyle(label).marginTop,resetCheckboxTop:getComputedStyle(reset).marginTop,foodsOverflow:getComputedStyle(foods).overflowY,foodsOverscroll:getComputedStyle(foods).overscrollBehaviorY,foodsParent:foods.parentElement?.tagName,dialogOverflow:getComputedStyle(dialog).overflowY};
  });
  await info.attach('new-day-scroll-structure',{body:JSON.stringify(initial),contentType:'application/json'});
  const geometries=[];
  for(const index of [0,1,6]){
    const trigger=cards.nth(index).getByRole('button',{name:'Choose Food',exact:true});await trigger.scrollIntoViewIfNeeded();await tap(trigger);
    const popup=dialog.locator('.cell-dropdown');await expect(popup).toBeVisible();
    const geometry=await popup.evaluate((popup,index)=>{
      const field=document.querySelectorAll('[data-new-day-foods] [data-log-card]')[index].querySelector('[data-log-dropdown]')!.getBoundingClientRect(),box=popup.getBoundingClientRect();
      return{index,anchorTop:field.top,anchorBottom:field.bottom,top:box.top,bottom:box.bottom,height:box.height};
    },index);
    geometries.push(geometry);await page.screenshot({path:info.outputPath(`new-day-picker-${index+1}-product.png`),fullPage:false});
    if(!before){expect(geometry.bottom).toBeLessThanOrEqual(geometry.anchorTop-2);expect(geometry.height).toBeGreaterThan(60);expect(geometry.top).toBeGreaterThanOrEqual(0);}
    await popup.getByRole('searchbox').press('Escape');await expect(popup).toHaveCount(0);
  }
  await info.attach('new-day-picker-geometry',{body:JSON.stringify(geometries),contentType:'application/json'});
  await dialog.evaluate(dialog=>{dialog.scrollTop=0;});
  const field=cards.first().locator(':scope>.meal-log-fields');await field.scrollIntoViewIfNeeded();
  const top=await dialog.evaluate(dialog=>dialog.scrollTop),box=(await field.boundingBox())!;
  if(isMobile){
    const cdp=await page.context().newCDPSession(page),from={x:box.x+box.width/2,y:Math.min(700,box.y+box.height-8)};
    try{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
      for(let step=1;step<=8;step++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x,y:from.y-step*22}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }finally{await cdp.detach();}
  }else{await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,200);}
  if(!before)await expect.poll(()=>dialog.evaluate(dialog=>dialog.scrollTop)).toBeGreaterThan(top+30);
  await info.attach('new-day-dialog-scroll',{body:JSON.stringify({before:top,after:await dialog.evaluate(dialog=>dialog.scrollTop),touch:isMobile}),contentType:'application/json'});
  if(!before){expect(initial).toMatchObject({iframes:0,resetLabelTop:'2.5px',foodsOverflow:'visible',foodsOverscroll:'auto',foodsParent:'FORM',dialogOverflow:'auto'});}
  await page.screenshot({path:info.outputPath('new-day-scrolled-product.png'),fullPage:false});
  await tap(dialog.getByRole('button',{name:'Close dialog',exact:true}));
});
