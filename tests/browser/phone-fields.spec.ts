import {expect,test,type Locator,type Page} from '@playwright/test';

test.beforeEach(async({context,baseURL})=>{
  if(!baseURL)throw Error('Phone field tests require the configured local baseURL.');
  const origin=new URL(baseURL).origin;
  await context.addInitScript(()=>{
    const prefix='fnt-keyboard-fixture-',name=(value:string)=>value.startsWith(prefix)?value:prefix+value;
    const open=indexedDB.open.bind(indexedDB),remove=indexedDB.deleteDatabase.bind(indexedDB);
    Object.defineProperty(indexedDB,'open',{value:(value:string,version?:number)=>open(name(value),version)});
    Object.defineProperty(indexedDB,'deleteDatabase',{value:(value:string)=>remove(name(value))});
  });
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    return url.origin===origin&&route.request().method()==='GET'&&!url.pathname.endsWith('/testing-workbook.json')?route.continue():route.abort();
  });
});
async function seed(page:Page){
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {blankSheet,key}=await load('model') as typeof import('../../src/model');
    const {masterLogging}=await load('day-logging') as typeof import('../../src/day-logging');
    const {rememberIngredients,addDraftFood}=await load('food-capture') as typeof import('../../src/food-capture');
    const store=await Store.open();
    try{
      const state=(await store.load())!,log=blankSheet('Keyboard log',6,14),source=blankSheet('Keyboard Ingredients',6,12);
      const book:typeof state.book={schema:1,id:'keyboard-field-fixture',title:'Synthetic keyboard fields',revision:0,sheets:[log,source],tables:[],names:[],pickerSources:{},catalogMigrations:state.book.catalogMigrations};
      const masterNames=['Date','Weight','isDay','Food','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Grams','Amount','Unit','Exercise'];
      const ingredientNames=['Ingredients','Grams','Amount','Unit','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Type','Notes'];
      const master={id:'master',name:'Master',sheet:log.id,header:log.rows[0].id,rows:log.rows.slice(1,4).map(row=>row.id),columns:masterNames.map((name,i)=>({id:'m'+i,name,column:log.columns[i].id}))};
      const ingredients={id:'ingredients',name:'Ingredients',sheet:source.id,header:source.rows[0].id,rows:source.rows.slice(1,4).map(row=>row.id),columns:ingredientNames.map((name,i)=>({id:'i'+i,name,column:source.columns[i].id}))};
      book.tables.push(master,ingredients);
      for(const [sheet,table]of [[log,master],[source,ingredients]] as const)for(const column of table.columns)sheet.cells[key(table.header,column.column)]={value:column.name};
      for(const [i,value]of [45000,'x',true].entries())log.cells[key(log.rows[1].id,log.columns[i].id)]={value};
      for(const row of [2,3])for(const [i,value]of ['Synthetic meal',10,20,3,4,5,6,100,1,'g',''].entries())log.cells[key(log.rows[row].id,log.columns[i+3].id)]={value};
      for(const row of ingredients.rows)for(const [i,value]of ['Synthetic ingredient',100,1,'g',10,20,3,4,5,6,'Produce',''].entries())source.cells[key(row,source.columns[i].id)]={value};
      log.dayLogging=masterLogging(book,log).config;
      log.mealLog={table:'master',fields:{food:'m3',calories:'m4',protein:'m5',fat:'m6',carbs:'m7',sugar:'m8',sodium:'m9',weight:'m10',amount:'m11',unit:'m12'},ingredients:{table:'ingredients',fields:{food:'i0',weight:'i1',amount:'i2',unit:'i3',calories:'i4',protein:'i5',fat:'i6',carbs:'i7',sugar:'i8',sodium:'i9'}}};
      rememberIngredients(book);
      addDraftFood(book,45000).values={food:'Synthetic draft',weight:'100',amount:'1',unit:'g',calories:'10'};
      book.foodCapture!.selectedDate=45000;
      await store.save(book,state.version,'Synthetic keyboard fixture');
      sessionStorage.setItem('fnt-current-sheet',log.id);
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.getByRole('button',{name:'Keyboard log',exact:true}).click();
}
async function activate(element:Locator,touch:boolean){if(touch)await element.tap();else await element.click();}
test('Raw Draft readiness retains source Raw without adding a Master column',async({page,isMobile},info)=>{
  await page.setViewportSize({width:isMobile?390:1365,height:770});await seed(page);
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',model='/src/model.ts';
    const [{Store},{key}]=await Promise.all([import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>]);
    const store=await Store.open();try{
      const state=(await store.load())!,book=state.book,table=book.tables.find(table=>table.id==='ingredients')!,source=book.sheets.find(sheet=>sheet.id===table.sheet)!;
      source.cells[key(table.rows[0],table.columns[1].column)]={value:25};
      source.cells[key(table.rows[0],table.columns[3].column)]={value:'each'};
      const food=book.foodCapture!.foods[0];food.mode='ingredient';food.ingredient={table:table.id,row:table.rows[0]};
      food.values={food:'Eight synthetic pieces',amount:'8',unit:'each',raw:'TRUE'};
      await store.save(book,state.version,'Synthetic Raw Draft fixture');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');await activate(page.locator('#meal-log'),isMobile);
  const panel=page.locator('.meal-log-panel');await activate(panel.getByRole('tab',{name:'Draft',exact:true}),isMobile);
  const draft=page.getByRole('region',{name:'Draft foods',exact:true});await activate(draft.getByRole('button',{name:'Flat view',exact:true}),isMobile);
  const log=draft.locator('[data-draft-log]').first(),baseline=process.env.FNT_CAPTURE_BASELINE==='1';
  if(baseline)await expect(log).toBeDisabled();else{
    await expect(log).toBeEnabled();await expect(draft.locator('[data-draft-needs-nutrition]')).toBeHidden();
  }
  await page.screenshot({path:info.outputPath('raw-flat-'+(baseline?'before':'after')+'-product.png'),fullPage:false});
  if(baseline)return;
  await activate(log,isMobile);await expect(draft.locator('[data-draft-card]')).toHaveCount(0);await expect(page.locator('#save-state')).toContainText('Saved');
  await activate(panel.getByRole('button',{name:'Close Meal log',exact:true}),isMobile);await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  const saved=await page.evaluate(async()=>{
    const storage='/src/storage.ts',model='/src/model.ts',capture='/src/food-capture.ts';
    const [{Store},{getCell},{draftLogReceipt}]=await Promise.all([import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,import(/* @vite-ignore */capture) as Promise<typeof import('../../src/food-capture')>]);
    const store=await Store.open();try{
      const book=(await store.load())!.book,food=book.foodCapture!.foods[0],receipt=draftLogReceipt(book,food.id);
      if(!receipt)throw Error('The saved Draft receipt is missing.');
      const table=book.tables.find(table=>table.id===receipt.target.table)!;
      return{columns:table.columns.filter(column=>column.name==='Raw').length,sourceRaw:food.values.raw,receipt:!!receipt};
    }finally{store.close();}
  });
  expect(saved).toEqual({columns:0,sourceRaw:'TRUE',receipt:true});
});
test('Outstanding shows the actual attention reason while incomplete nutrition remains loggable',async({page,isMobile},info)=>{
  await page.setViewportSize({width:isMobile?390:1365,height:770});await seed(page);
  await page.evaluate(async()=>{
    const storage='/src/storage.ts';const {Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
    const store=await Store.open();try{
      const state=(await store.load())!,food=state.book.foodCapture!.foods[0];
      food.values.weight='not a weight';await store.save(state.book,state.version,'Synthetic attention fixture');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');await activate(page.locator('#meal-log'),isMobile);
  const panel=page.locator('.meal-log-panel');await activate(panel.getByRole('tab',{name:'Draft',exact:true}),isMobile);
  const draft=page.getByRole('region',{name:'Draft foods',exact:true});await activate(draft.getByRole('button',{name:'Outstanding',exact:true}),isMobile);
  await activate(draft.getByRole('combobox',{name:'Outstanding filter',exact:true}),isMobile);await activate(page.getByRole('option',{name:'Needs attention (1)',exact:true}),isMobile);
  await expect(draft.locator('[data-draft-log]')).toBeDisabled();
  const diagnostic=draft.locator('[data-draft-diagnostic]'),baseline=process.env.FNT_CAPTURE_BASELINE==='1';
  if(baseline)await expect(diagnostic).toBeHidden();else{await expect(diagnostic).toBeVisible();await expect(diagnostic).toContainText('Captured weight must be finite and nonnegative');}
  await page.screenshot({path:info.outputPath('attention-outstanding-'+(baseline?'before':'after')+'-product.png'),fullPage:false});
  if(baseline)return;
  await activate(draft.getByRole('button',{name:'Outstanding',exact:true}),isMobile);
  await draft.locator('[data-draft-field=weight]').fill('100');await expect(draft.locator('[data-draft-log]')).toBeEnabled();await expect(draft.locator('[data-draft-needs-nutrition]')).toBeVisible();
  await activate(draft.getByRole('button',{name:'Outstanding',exact:true}),isMobile);
  await activate(draft.getByRole('combobox',{name:'Outstanding filter',exact:true}),isMobile);await activate(page.getByRole('option',{name:'Ready to log (1)',exact:true}),isMobile);
  await expect(draft.locator('[data-draft-log]')).toBeEnabled();await expect(draft.locator('[data-draft-diagnostic]')).toBeHidden();
});
test('hybrid laptop returns to desktop controls on actual mouse input',async({page,isMobile})=>{
  test.skip(isMobile,'Hybrid mouse behavior is a desktop scenario.');
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'maxTouchPoints',{get:()=>10});
    const original=window.matchMedia.bind(window);
    window.matchMedia=query=>{
      const result=original(query);
      if(query==='(pointer:coarse)'||query==='(any-pointer:fine)')Object.defineProperty(result,'matches',{value:true});
      return result;
    };
  });
  await seed(page);
  await expect(page.locator('body')).not.toHaveClass(/touch-input-device/);
  await page.evaluate(()=>{
    document.body.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}));
    document.body.dispatchEvent(new PointerEvent('pointerup',{pointerType:'touch',bubbles:true}));
  });
  await expect(page.locator('body')).toHaveClass(/touch-input-device/);
  await page.mouse.click(5,5);
  await expect(page.locator('body')).not.toHaveClass(/touch-input-device/);
});
test('Right, Down and Left sit beside Redo and preserve touch edits',async({page,isMobile},info)=>{
  test.skip(!isMobile,'Touch controls are a mobile scenario.');
  await page.setViewportSize({width:390,height:770});
  await seed(page);await activate(page.locator('#meal-log'),true);
  const panel=page.locator('.meal-log-panel'),weight=panel.locator('[data-log-field=weight]').first();
  await weight.focus();await weight.fill('125');
  const right=panel.getByRole('button',{name:'Next field to the right',exact:true}),down=panel.getByRole('button',{name:'Same field in next row',exact:true});
  await expect(right).toBeVisible();await expect(right).toBeEnabled();await expect(down).toBeVisible();
  expect(await right.evaluate(button=>button.previousElementSibling?.getAttribute('aria-label'))).toBe('Redo');
  expect(await down.evaluate(button=>button.previousElementSibling?.getAttribute('data-touch-navigation'))).toBe('right');
  const left=panel.getByRole('button',{name:'Previous field to the left',exact:true});
  expect(await left.evaluate(button=>button.previousElementSibling?.getAttribute('data-touch-navigation'))).toBe('down');
  await expect(panel.getByRole('button',{name:'Next field',exact:true})).toHaveCount(0);
  await expect(panel.getByRole('button',{name:'Previous field',exact:true})).toHaveCount(0);
  await expect(panel.getByRole('button',{name:'Same field in previous food',exact:true})).toHaveCount(0);
  await weight.dispatchEvent('compositionstart');await weight.press('Enter');await expect(weight).toBeFocused();await weight.dispatchEvent('compositionend');
  await page.screenshot({path:info.outputPath('right-down-panel-product.png'),fullPage:false});
  await right.tap();
  await expect(panel.locator('[data-log-field=amount]').first()).toBeFocused();
  await left.tap();await expect(weight).toBeFocused();await right.tap();
  await down.tap();
  await expect(panel.locator('[data-log-field=amount]').nth(1)).toBeFocused();
  await expect(weight).toHaveValue('125');
  const lastUnit=panel.locator('[data-log-field=unit]').last();await lastUnit.focus();await expect(right).toBeDisabled();await lastUnit.press('Enter');await expect(lastUnit).not.toBeFocused();
  expect(await right.evaluate(button=>({width:button.getBoundingClientRect().width,classes:button.className})))
    .toMatchObject({classes:'icon-button'});
  await activate(panel.getByRole('tab',{name:'Draft',exact:true}),true);
  const draft=page.getByRole('region',{name:'Draft foods',exact:true});
  await draft.locator('[data-draft-field=weight]').first().focus();
  await expect(draft.locator('[data-touch-navigation=right]')).toBeEnabled();
  await draft.locator('[data-draft-field=weight]').first().dispatchEvent('compositionstart');
  await expect(draft.locator('[data-touch-navigation=right]')).toBeDisabled();
  await draft.locator('[data-touch-navigation=right]').dispatchEvent('click');
  await expect(draft.locator('[data-draft-field=weight]').first()).toBeFocused();
  await draft.locator('[data-draft-field=weight]').first().dispatchEvent('compositionend');
  await draft.locator('[data-touch-navigation=right]').tap();
  await expect(draft.locator('[data-draft-field=amount]').first()).toBeFocused();
  await expect(draft.locator('[data-touch-navigation=down]')).toBeDisabled();
  await activate(panel.getByRole('tab',{name:'Ingredients',exact:true}),true);
  const ingredients=page.getByRole('region',{name:'Ingredient editor',exact:true});
  await ingredients.locator('[data-field=weight]').first().focus();
  await ingredients.locator('[data-touch-navigation=right]').tap();
  await expect(ingredients.locator('[data-field=amount]').first()).toBeFocused();
  await ingredients.locator('[data-touch-navigation=down]').tap();
  await expect(ingredients.locator('[data-field=amount]').nth(1)).toBeFocused();
  await activate(panel.getByRole('button',{name:'Close Meal log',exact:true}),true);
  await activate(page.locator('td[data-r="2"][data-c="10"]'),true);
  const formula=page.locator('#formula');await formula.fill('140');
  const sheetRight=page.locator('#formula-form [data-touch-navigation=right]');
  await expect(sheetRight).toBeVisible();
  const controlStyle=(button:HTMLElement)=>{const style=getComputedStyle(button),glyph=button.querySelector('svg')!.getBoundingClientRect();return{width:style.width,height:style.height,padding:style.padding,glyphWidth:glyph.width,glyphHeight:glyph.height};};
  expect(await sheetRight.evaluate(controlStyle)).toEqual(await page.locator('#touch-edit-done').evaluate(controlStyle));
  await sheetRight.tap();
  await expect(page.locator('.address')).toHaveText('L3');
  await expect(formula).toBeFocused();
  await page.locator('#formula-form [data-touch-navigation=down]').tap();
  await expect(page.locator('.address')).toHaveText('L4');
  await page.screenshot({path:info.outputPath('right-down-sheet-product.png'),fullPage:false});
});
test('logged foods leave every Draft view while Master receipts survive logging and reload',async({page,isMobile},info)=>{
  await page.setViewportSize({width:isMobile?390:1365,height:770});
  await seed(page);
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',logging='/src/draft-logging.ts';
    const [{Store},{prepareDraftLogGroup}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */logging) as Promise<typeof import('../../src/draft-logging')>,
    ]);
    const store=await Store.open();try{
      const state=(await store.load())!,food=state.book.foodCapture!.foods[0],master=state.book.tables.find(table=>table.name==='Master')!;
      food.loggingTarget={sheet:master.sheet,table:master.id};
      const result=await prepareDraftLogGroup(state.book,[food.id],{date:food.date,target:food.loggingTarget});
      if(result.kind!=='prepared')throw Error('Synthetic partial-nutrition draft failed to log: '+JSON.stringify(result.issues));
      await store.save(result.book,state.version,'Synthetic logged draft');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  for(const direction of ['right','down'])await expect(page.locator(`#formula-form [data-touch-navigation=${direction}]`)).toBeHidden();
  await activate(page.getByRole('button',{name:'Keyboard log',exact:true}),isMobile);
  await activate(page.locator('#meal-draft'),isMobile);
  const panel=page.getByRole('region',{name:'Draft foods',exact:true});
  await expect(panel.locator('[data-draft-card]')).toHaveCount(0);
  await activate(panel.getByRole('button',{name:'Flat view',exact:true}),isMobile);
  await expect(panel.locator('[data-draft-card]')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('logged-draft-action-product.png'),fullPage:false});
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',capture='/src/food-capture.ts';
    const [{Store},{addDraftFood}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */capture) as Promise<typeof import('../../src/food-capture')>,
    ]);
    const store=await Store.open();try{
      const state=(await store.load())!,food=state.book.foodCapture!.foods[0];
      addDraftFood(state.book,food.date,undefined,food.loggingTarget).values={food:'Synthetic pending',weight:'100',amount:'1',unit:'g',calories:'10'};
      await store.save(state.book,state.version,'Synthetic pending draft');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await activate(page.locator('#meal-draft'),isMobile);
  await expect(panel.locator('[data-draft-card]')).toHaveCount(1);
  await expect(panel.locator('[data-draft-field=food]')).toHaveValue('Synthetic pending');
  await activate(panel.getByRole('button',{name:'Flat view',exact:true}),isMobile);
  await expect(panel.locator('[data-draft-card]')).toHaveCount(1);
  await expect(panel.locator('[data-draft-field=food]')).toHaveValue('Synthetic pending');
  await activate(panel.getByRole('button',{name:'Outstanding',exact:true}),isMobile);
  await expect(panel.locator('[data-draft-card]')).toHaveCount(1);
  await expect(panel.locator('.outstanding-food-name')).toHaveText('Synthetic pending');
  await activate(panel.getByRole('button',{name:'Outstanding',exact:true}),isMobile);
  await activate(panel.getByRole('button',{name:'Log draft food in Master',exact:true}),isMobile);
  await expect(panel.locator('[data-draft-card]')).toHaveCount(0);
  await expect(panel.locator('[data-draft-log-notice]')).toContainText('1 food logged in Master');
  const view=panel.locator('[data-draft-view-logged]');await expect(view).toBeVisible();await expect(view).toBeEnabled();
  await activate(view,isMobile);await expect(page.locator('.meal-log-panel')).toHaveCount(0);
  expect(await page.evaluate(async()=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const book=(await store.load())!.book;
      return{receipts:Object.keys(book.foodCapture!.draftLogs!).length,sources:book.foodCapture!.foods.length,rows:book.tables.find(table=>table.name==='Master')!.rows.length};
    }finally{store.close();}
  })).toEqual({receipts:2,sources:2,rows:5});
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await activate(page.locator('#meal-draft'),isMobile);
  await expect(panel.locator('[data-draft-card]')).toHaveCount(0);
  await activate(panel.getByRole('button',{name:'Flat view',exact:true}),isMobile);
  await expect(panel.locator('[data-draft-card]')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('all-logged-drafts-removed-product.png'),fullPage:false});
  await activate(panel.getByRole('button',{name:'Outstanding',exact:true}),isMobile);
  await expect(panel.locator('[data-draft-card]')).toHaveCount(0);
});
test('failed native Draft logging keeps the item visible and creates no Master receipt',async({page,isMobile})=>{
  await seed(page);await activate(page.locator('#meal-draft'),isMobile);
  const panel=page.getByRole('region',{name:'Draft foods',exact:true});
  const before=await page.evaluate(async()=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book.tables.find(table=>table.name==='Master')!.rows.length;}finally{store.close();}
  });
  await page.evaluate(()=>{
    const original=IDBObjectStore.prototype.put;let aborted=false;
    IDBObjectStore.prototype.put=function(value,key){
      const request=original.call(this,value,key);
      if(this.name==='state'&&key==='current'&&!aborted){
        aborted=true;request.addEventListener('success',()=>this.transaction.abort(),{once:true});
      }
      return request;
    };
    Reflect.set(window,'draftRemovalAbort',{restore:()=>{IDBObjectStore.prototype.put=original;},aborted:()=>aborted});
  });
  await activate(panel.getByRole('button',{name:'Log draft food in Master',exact:true}),isMobile);
  await expect(panel).toHaveAttribute('aria-busy','false');
  await expect(panel.locator('[data-draft-log-notice]')).toContainText('aborted');
  await expect(panel.locator('[data-draft-card]')).toHaveCount(1);
  expect(await page.evaluate(async()=>{
    const fixture=Reflect.get(window,'draftRemovalAbort');fixture.restore();
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const book=(await store.load())!.book;
      return{aborted:fixture.aborted(),receipts:Object.keys(book.foodCapture!.draftLogs??{}).length,rows:book.tables.find(table=>table.name==='Master')!.rows.length};
    }finally{store.close();}
  })).toEqual({aborted:true,receipts:0,rows:before});
});
test('formula editor preserves Exercise newlines while staying one desktop line and capped touch lines',async({page,isMobile})=>{
  await seed(page);
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,sheet=state.book.sheets.find(sheet=>sheet.name==='Keyboard log')!;
      sheet.cells[`${sheet.rows[2].id}:${sheet.columns[13].id}`]={value:'Exercise one\nExercise two\nExercise three'};
      await store.save(state.book,state.version,'Synthetic Exercise lines');
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Keyboard log',exact:true}).click();
  await activate(page.locator('td[data-r="2"][data-c="13"]'),isMobile);
  const formula=page.locator('#formula');await expect(formula).toHaveValue('Exercise one\nExercise two\nExercise three');
  await expect.poll(()=>formula.evaluate(input=>{
    const style=getComputedStyle(input);return Math.round((input.getBoundingClientRect().height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom))/parseFloat(style.lineHeight));
  })).toBe(isMobile?3:1);
  await formula.focus();await formula.press('Control+End');await formula.press('Enter');await formula.pressSequentially('Exercise four');
  await expect(formula).toHaveValue('Exercise one\nExercise two\nExercise three\nExercise four');
  await formula.press('Escape');
  await activate(page.locator('td[data-r="2"][data-c="13"]'),isMobile);
  await expect(formula).toHaveValue('Exercise one\nExercise two\nExercise three');
});
test('nutrition panels apply nutrition defaults but focus and blur never round saved numeric values',async({page,isMobile},testInfo)=>{
  const baseline=process.env.FNT_PRECISION_BASELINE==='1';
  await seed(page);
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!;
      for(const table of state.book.tables){
        const sheet=state.book.sheets.find(sheet=>sheet.id===table.sheet)!;
        for(const [name,value]of [['Calories',7.123456],['Protein (g)',4.56789]] as const){
          const field=table.columns.find(field=>field.name===name)!;
          for(const row of table.rows)if(table.name==='Ingredients'||row!==table.rows[0])sheet.cells[`${row}:${field.column}`]={value};
        }
      }
      state.book.foodCapture!.foods[0].values.calories='7.123456';
      state.book.foodCapture!.foods[0].values.protein='4.56789';
      const ingredients=state.book.tables.find(table=>table.name==='Ingredients')!,source=state.book.sheets.find(sheet=>sheet.id===ingredients.sheet)!,sodium=ingredients.columns.find(field=>field.name==='Sodium (mg)')!;
      source.cells[`${ingredients.rows[0]}:${sodium.column}`]={value:''};
      await store.save(state.book,state.version,'Synthetic panel precision');
    }finally{store.close();}
  });
  await page.reload();await activate(page.locator('#meal-log'),isMobile);
  const savedIngredient=()=>page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{const book=(await store.load())!.book,table=book.tables.find(table=>table.name==='Ingredients')!,sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!,field=table.columns.find(field=>field.name==='Calories')!;return sheet.cells[`${table.rows[0]}:${field.column}`]?.value;}
    finally{store.close();}
  });
  const check=async(input:Locator,raw='7.123456',shown=baseline?'7.12':'7')=>{
    const details=input.locator('xpath=ancestor::details[1]');
    if(await details.count()&&!await details.evaluate(details=>(details as HTMLDetailsElement).open))await details.locator(':scope > summary').click();
    await expect(input).toHaveValue(shown);await activate(input,isMobile);await expect(input).toHaveValue(raw);
    await page.locator('.meal-log-header [aria-label^="Close "]').focus();await expect(input).toHaveValue(shown);
    await input.focus();await expect(input).toHaveValue(raw);
    await input.fill(raw);await expect(input).toHaveValue(raw);
    await page.locator('.meal-log-header [aria-label^="Close "]').focus();await expect(input).toHaveValue(shown);
  };
  await check(page.locator('.meal-log-scroll [data-log-field="calories"]').first());
  await check(page.locator('.meal-log-scroll [data-log-field="protein"]').first(),'4.56789',baseline?'4.57':'4.6');
  await activate(page.getByRole('tab',{name:'Draft',exact:true}),isMobile);
  await check(page.locator('[data-draft-field="calories"]').first());
  await check(page.locator('[data-draft-field="protein"]').first(),'4.56789',baseline?'4.57':'4.6');
  await activate(page.getByRole('tab',{name:'Ingredients',exact:true}),isMobile);
  await check(page.locator('[data-capture-view="ingredients"] [data-field="calories"]').first());
  await check(page.locator('[data-capture-view="ingredients"] [data-field="protein"]').first(),'4.56789',baseline?'4.57':'4.6');
  await page.screenshot({path:testInfo.outputPath('precision-panel-product.png'),fullPage:false});
  await expect.poll(savedIngredient).toBe(7.123456);
  await activate(page.locator('[aria-label="Ingredient filter"]:visible [data-filter="missing"]'),isMobile);
  const ingredient=page.locator('[data-capture-view="ingredients"] [data-field="calories"]').first();
  await page.evaluate(()=>document.querySelector<HTMLInputElement>('[data-capture-view="ingredients"] [data-field="calories"]')!.focus());await expect(ingredient).toHaveValue('7.123456');
  await ingredient.fill('8.987654');await page.locator('.meal-log-header [aria-label^="Close "]').focus();
  await expect.poll(savedIngredient).toBe(8.987654);await expect(ingredient).toHaveValue(baseline?'8.99':'9');
  await activate(page.locator('.meal-log-header [aria-label^="Close "]'),isMobile);
  await page.getByRole('button',{name:'Keyboard Ingredients',exact:true}).click();
  await activate(page.getByRole('button',{name:'Ingredients TABLE',exact:true}),isMobile);
  const tableInput=page.locator('[data-capture-view="table"] [data-field="calories"]').first();
  await check(tableInput,'8.987654',baseline?'8.99':'9');
  await tableInput.focus();await expect(tableInput).toHaveValue('8.987654');
  await tableInput.fill('9.876543');await page.locator('.meal-log-header [aria-label^="Close "]').focus();
  await expect.poll(savedIngredient).toBe(9.876543);await expect(tableInput).toHaveValue(baseline?'9.88':'10');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const saved=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const book=(await store.load())!.book;
      return{values:book.tables.flatMap(table=>{const sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!,field=table.columns.find(field=>field.name==='Calories')!;return table.rows.flatMap(row=>{const value=sheet.cells[`${row}:${field.column}`]?.value;return typeof value==='number'?[value]:[];});}),draft:book.foodCapture!.foods[0].values.calories,edits:Object.values(book.foodCapture?.ingredientEdits??{}).map(edit=>edit.values)};
    }finally{store.close();}
  });
  expect(saved.values.filter(value=>value!==7.123456)).toEqual([9.876543]);expect(saved.draft).toBe('7.123456');
  expect(saved.edits.every(values=>Object.keys(values).length===0)).toBe(true);
});
test('macro metadata is shared across nutrition sections and Draft without proactive logging instructions',async({page,isMobile},testInfo)=>{
  const baseline=process.env.FNT_METADATA_BASELINE==='1';
  await seed(page);
  const ids=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {addDraftFood,newNutritionBatch}=await load('food-capture') as typeof import('../../src/food-capture');
    const store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book;
      for(const table of book.tables){
        const sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
        for(const [name,value]of [['Calories',10],['Protein (g)',20],['Fat (g)',3],['Carbs (g)',4],['Sugar (g)',5],['Sodium (mg)',6]] as const){
          const field=table.columns.find(field=>field.name===name)!;
          const rows=table.name==='Master'?table.rows.slice(1):table.rows;
          rows.forEach((row,index)=>sheet.cells[`${row}:${field.column}`]={value:index===1&&(name==='Calories'||name==='Sugar (g)')?'':value});
        }
      }
      const data=book.foodCapture!,first=data.foods[0],partial=addDraftFood(book,45000);
      first.values={food:'Complete draft',weight:'100',calories:'10',protein:'20',fat:'3',carbs:'4',sugar:'5',sodium:'6'};
      partial.values={food:'Partial draft',weight:'100',protein:'20',fat:'3',carbs:'4',sodium:'6'};
      data.selectedDate=45000;data.builder=newNutritionBatch(book,[45000],'Synthetic macro metadata');
      data.builder.selectOpen=true;
      data.builder.items.forEach(item=>item.selected=true);
      await store.save(book,state.version,'Synthetic macro metadata');
      return{first:first.id,partial:partial.id};
    }finally{store.close();}
  });
  await page.reload();await activate(page.locator('#meal-log'),isMobile);
  const panel=page.locator('.meal-log-panel'),complete='10Cal · 20P · 3F · 4C · 5S · 6So',partial='Missing calories, sugar | 20P · 3F · 4C · 6So';
  await expect(panel.locator('[data-log-totals]').first()).toHaveText(baseline?'10 cal · 20P':'10Cal · 20P');
  await activate(panel.getByRole('tab',{name:'Draft',exact:true}),isMobile);
  const partialCard=panel.locator(`[data-draft-card="${ids.partial}"]`);
  await expect(partialCard.locator('[data-draft-diagnostic]')).toHaveText(baseline?'Complete the calories, sugar nutrition before logging.':'Needs nutrition');
  await partialCard.scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath('macro-draft-helper-product.png')});
  await activate(panel.locator('[data-draft-outstanding]'),isMobile);
  await panel.getByRole('combobox',{name:'Outstanding filter',exact:true}).click();
  await activate(page.getByRole('option',{name:'All (2)',exact:true}),isMobile);
  await expect(panel.locator(`[data-draft-card="${ids.first}"] [data-outstanding-metadata]`)).toHaveText(baseline?'10 cal · 20P · 3F · 4C · 5Su · 6S':complete);
  const outstanding=panel.locator(`[data-draft-card="${ids.partial}"]`);
  await expect(outstanding.locator('[data-outstanding-metadata]')).toHaveText(baseline?'20P · 3F · 4C · 6S · Missing Calories, Sugar (g).':partial);
  await expect(outstanding.locator('[data-draft-log]')).toBeDisabled();
  await outstanding.scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath('macro-outstanding-product.png')});
  await activate(panel.getByRole('tab',{name:'Logged',exact:true}),isMobile);
  await activate(panel.locator('[data-log-open="nutrition"]'),isMobile);
  const nutrition=panel.locator('[aria-label="Nutrition builder"]');
  for(const kind of ['ingredient','draft','logged']){
    const section=nutrition.locator(`[data-item-section="${kind}"]`),details=section.locator(':scope > details').first();
    if(await details.count()&&!await details.evaluate(node=>(node as HTMLDetailsElement).open))await details.locator(':scope > summary').click();
    const cards=section.locator('[data-nutrition-item]'),full=cards.filter({hasText:baseline&&kind!=='ingredient'?'calories: 10':baseline?'10 cal':complete}).first();
    await expect(full).toBeVisible();
    if(!baseline)await expect(cards.filter({hasText:partial}).first()).toBeVisible();
    await full.scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath(`macro-nutrition-${kind}-product.png`)});
  }
  if(!baseline)await expect(panel).not.toContainText(/Complete the .* nutrition before logging\./);
  await testInfo.attach('metadata-controls-and-styles',{contentType:'application/json',body:JSON.stringify(await panel.evaluate(panel=>({
    width:panel.getBoundingClientRect().width,
    metadata:[...panel.querySelectorAll<HTMLElement>('[data-nutrition-status]')].map(node=>{
      const style=getComputedStyle(node);return{text:node.textContent,font:style.font,color:style.color,padding:style.padding,margin:style.margin};
    }),
  })))});
});
test('macro metadata retains invalid values and Draft preserves real errors alongside missing nutrition',async({page,isMobile},testInfo)=>{
  const baseline=process.env.FNT_METADATA_CORRECTION_BASELINE==='1';
  await seed(page);
  const fixture=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {addDraftFood,ensureIngredientFields,newNutritionBatch}=await load('food-capture') as typeof import('../../src/food-capture');
    const {setInput}=await load('model') as typeof import('../../src/model');
    const store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,data=book.foodCapture!;
      for(const table of book.tables){
        const sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!,row=table.name==='Master'?table.rows[1]:table.rows[0];
        for(const [name,value]of [['Calories',''],['Sugar (g)',"'not numeric"],['Sodium (mg)','=1/0']] as const){
          setInput(book,sheet,row,table.columns.find(column=>column.name===name)!.column,value);
        }
      }
      const first=data.foods[0];
      first.values={food:'Partial with invalid nutrition',weight:'100',protein:'20',fat:'3',carbs:'4',sugar:'not numeric',sodium:'#DIV/0!'};
      const empty=addDraftFood(book,45000);empty.mode='multi';empty.values={food:'Empty Multi',protein:'20'};
      const linked=addDraftFood(book,45000),ingredients=book.tables.find(table=>table.id==='ingredients')!;
      linked.mode='multi';linked.values={weight:'100'};linked.parts=[{id:'one-part',text:'One food'}];linked.ingredient={table:ingredients.id,row:ingredients.rows[0]};
      const unnamed=addDraftFood(book,45000);unnamed.values={protein:'20'};
      ensureIngredientFields(book);
      data.selectedDate=45000;data.builder=newNutritionBatch(book,[45000],'Synthetic macro diagnostics');
      data.builder.selectOpen=true;
      await store.save(book,state.version,'Synthetic macro diagnostics');
      return{
        first:first.id,empty:empty.id,linked:linked.id,unnamed:unnamed.id,
        saved:JSON.stringify({cells:book.sheets.map(sheet=>[sheet.id,sheet.cells]),foods:data.foods}),
      };
    }finally{store.close();}
  });
  await page.reload();await activate(page.locator('#meal-log'),isMobile);
  const panel=page.locator('.meal-log-panel'),errors=[
    {key:'empty',id:fixture.empty,text:'Enter at least one food before logging this Multi.'},
    {key:'linked',id:fixture.linked,text:'Separate or convert the linked Multi parts before logging; one Ingredient cannot represent all its foods.'},
    {key:'unnamed',id:fixture.unnamed,text:'Enter a food name before logging.'},
  ];
  await activate(panel.getByRole('tab',{name:'Draft',exact:true}),isMobile);
  await expect(panel.locator(`[data-draft-card="${fixture.first}"] [data-draft-diagnostic]`)).toHaveText('Needs nutrition');
  for(const error of errors){
    const diagnostic=panel.locator(`[data-draft-card="${error.id}"] [data-draft-diagnostic]`);
    await expect(diagnostic).toHaveText(baseline?'Needs nutrition':error.text);
    await diagnostic.scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath(`error-draft-${error.key}-product.png`)});
  }
  await activate(panel.locator('[data-draft-outstanding]'),isMobile);
  await panel.getByRole('combobox',{name:'Outstanding filter',exact:true}).click();
  await activate(page.getByRole('option',{name:'All (4)',exact:true}),isMobile);
  for(const error of errors){
    const card=panel.locator(`[data-draft-card="${error.id}"]`),metadata=card.locator('[data-outstanding-metadata]');
    await expect(card.locator('[data-draft-log]')).toBeDisabled();
    await expect(metadata).toHaveAttribute('title',baseline?'Needs nutrition':error.text);
    if(baseline)await expect(metadata).not.toHaveAttribute('aria-label',new RegExp(error.text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
    else{
      await expect(metadata).toHaveAttribute('aria-label',new RegExp(error.text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
      await expect(card.locator('[data-draft-log]')).toHaveAttribute('title',error.text);
    }
  }
  await activate(panel.getByRole('tab',{name:'Logged',exact:true}),isMobile);
  await activate(panel.locator('[data-log-open="nutrition"]'),isMobile);
  const nutrition=panel.locator('[aria-label="Nutrition builder"]'),metadata=baseline?'Missing calories, sugar, sodium | 20P · 3F · 4C':'Missing calories, sugar (not numeric), sodium (#DIV/0!) | 20P · 3F · 4C';
  for(const kind of ['ingredient','draft','logged']){
    const section=nutrition.locator(`[data-item-section="${kind}"]`),details=section.locator(':scope > details').first();
    if(await details.count()&&!await details.evaluate(node=>(node as HTMLDetailsElement).open))await details.locator(':scope > summary').click();
    const status=section.locator('[data-nutrition-status]').filter({hasText:metadata}).first();
    await expect(status).toHaveText(metadata);
    await status.scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath(`error-nutrition-${kind}-product.png`)});
  }
  await expect(panel).not.toContainText(/Complete the .* nutrition before logging\./);
  await testInfo.attach('error-metadata-controls-and-styles',{contentType:'application/json',body:JSON.stringify(await panel.evaluate(panel=>({
    width:panel.getBoundingClientRect().width,
    metadata:[...panel.querySelectorAll<HTMLElement>('[data-nutrition-status]')].map(node=>{
      const style=getComputedStyle(node);return{text:node.textContent,font:style.font,color:style.color,padding:style.padding,margin:style.margin};
    }),
  })))});
  const saved=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{const book=(await store.load())!.book;return JSON.stringify({cells:book.sheets.map(sheet=>[sheet.id,sheet.cells]),foods:book.foodCapture!.foods});}
    finally{store.close();}
  });
  expect(saved).toBe(fixture.saved);
});
async function swap(input:Locator,touch:boolean){
  await expect(input).toHaveAttribute('inputmode','text');
  await activate(input,touch);await input.fill('12.5');
  await expect(input.page().locator('.touch-keyboard-toggle')).toHaveCount(0);
  await input.evaluate(element=>(element as HTMLInputElement).setSelectionRange(1,3,'backward'));
  await expect(input).toBeFocused();await expect(input).toHaveValue('12.5');await expect(input).toHaveAttribute('inputmode','text');
  expect(await input.evaluate(element=>{const i=element as HTMLInputElement;return[i.selectionStart,i.selectionEnd,i.selectionDirection];})).toEqual([1,3,'backward']);
}
async function sourceAmount(page:Page){
  await expect(page.locator('#save-state')).toContainText('Saved');
  return page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{const book=(await store.load())!.book,table=book.tables.find(t=>t.id==='ingredients')!,sheet=book.sheets.find(s=>s.id===table.sheet)!;return sheet.cells[`${table.rows.at(-1)}:${table.columns[2].column}`].value;}finally{store.close();}
  });
}

test('shared dropdowns match Meal log panel field heights on desktop and touch',async({page,isMobile})=>{
  await page.route('**/__dropdown-sizing',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/style.css"><link rel="stylesheet" href="/src/meal-log.css"><main id="app"></main>'}));
  await page.goto('/__dropdown-sizing');
  await page.evaluate(async touch=>{
    const modulePath='/src/dropdown-ui.ts';
    const {mountDropdownField,mountSelectDropdown,mountDropdownPanel}=await import(/* @vite-ignore */modulePath) as typeof import('../../src/dropdown-ui');
    document.body.classList.toggle('touch-input-device',touch);
    for(const name of ['Meal','Draft','Ingredients']){
      const panel=document.createElement('aside');panel.className='meal-log-panel';panel.setAttribute('aria-label',name);
      panel.style.height='320px';panel.style.width='min(450px,100%)';
      panel.innerHTML='<div class="meal-log-scroll"><label class="meal-log-field">Reference<input aria-label="Reference field" value="Synthetic reference"></label><label class="meal-log-field">Food<input aria-label="Food choice" value="Beans"></label><label class="meal-log-field">Type<select aria-label="Type choice"><option>Whole</option><option>Staple</option></select></label><div class="capture-toolbar"><select aria-label="Outstanding choice"><option>Ready to log</option><option>All</option></select></div></div>';
      document.querySelector('#app')!.append(panel);
      const input=panel.querySelector<HTMLInputElement>('[aria-label="Food choice"]')!;
      mountDropdownField(input,'Food choice',(surface,position,close)=>{
        const {list}=mountDropdownPanel(surface,'Food choice');
        const option=document.createElement('button');option.type='button';option.textContent='Lentils';option.setAttribute('role','option');
        option.onclick=()=>{input.value='Lentils';close();input.focus();};list.append(option);position();
      });
      mountSelectDropdown(panel.querySelector<HTMLSelectElement>('[aria-label="Type choice"]')!);
      mountSelectDropdown(panel.querySelector<HTMLSelectElement>('[aria-label="Outstanding choice"]')!,{fitOptions:true});
    }
  },isMobile);
  for(const name of ['Meal','Draft','Ingredients']){
    const panel=page.getByRole('complementary',{name,exact:true});
    const reference=await panel.getByRole('textbox',{name:'Reference field',exact:true}).boundingBox();
    expect(reference).not.toBeNull();expect(reference!.height).toBeCloseTo(isMobile?40:30,3);
    for(const label of ['Food choice','Type choice','Outstanding choice']){
      const field=panel.getByRole('combobox',{name:label,exact:true});
      const bounds=await field.boundingBox();expect(bounds).not.toBeNull();expect(bounds!.height).toBeCloseTo(reference!.height,3);
      const caret=await field.locator('..').getByRole('button').boundingBox();
      expect(caret).not.toBeNull();expect(caret!.y).toBeGreaterThanOrEqual(bounds!.y);expect(caret!.y+caret!.height).toBeLessThanOrEqual(bounds!.y+bounds!.height);
    }
    await panel.getByRole('combobox',{name:'Food choice',exact:true}).click();
    await page.getByRole('option',{name:'Lentils',exact:true}).click();
    await expect(panel.getByRole('combobox',{name:'Food choice',exact:true})).toHaveValue('Lentils');
    await expect(panel.getByRole('combobox',{name:'Food choice',exact:true})).toBeFocused();
  }
});

test('submitted panel arrows use footer artwork while grid navigation stays unchanged',async({page,isMobile})=>{
  await seed(page);
  const checkGrid=async()=>{
    for(const [action,path]of [['top','M12 19V5m-6 6 6-6 6 6'],['bottom','M12 5v14m-6-6 6 6 6-6']]){
      const svg=page.locator(`.navigator [data-action="${action}"] svg`);
      await expect(svg).toHaveClass('navigation-icon');await expect(svg).toHaveCSS('width','14px');await expect(svg).toHaveCSS('height','14px');
      await expect(svg.locator('path')).toHaveAttribute('d',path);
    }
  };
  const checkPanel=async(labels:string[])=>{
    for(const label of labels){
      const buttons=page.locator('.meal-log-panel').getByRole('button',{name:label,exact:true});
      await expect(buttons.first()).toBeVisible();
      for(const button of await buttons.all()){
        await expect(button).toHaveClass('icon-button');
        const svg=button.locator('svg'),bounds=await svg.boundingBox();
        expect(bounds).not.toBeNull();expect(bounds!.width).toBeCloseTo(18,3);expect(bounds!.height).toBeCloseTo(18,3);
        await expect(svg).toHaveClass('toolbar-icon');
        await expect(svg.locator('path')).toHaveAttribute('d','M4 12h16m-6-6 6 6-6 6');
        await expect(svg.locator('path')).toHaveAttribute('transform',`rotate(${/up|Previous/.test(label)?-90:90} 12 12)`);
        await expect(svg.locator('path')).toHaveAttribute('vector-effect','non-scaling-stroke');
        await expect(svg).toHaveCSS('stroke-width','1px');
      }
    }
  };
  await checkGrid();await activate(page.locator('#meal-log'),isMobile);
  await checkPanel(['Move food up','Move food down']);
  await expect(page.getByRole('button',{name:'Move food up',exact:true}).first()).toBeDisabled();
  await expect(page.getByRole('button',{name:'Move food down',exact:true}).last()).toBeDisabled();
  await activate(page.getByRole('tab',{name:'Draft',exact:true}),isMobile);
  await checkPanel(['Move draft food up','Move draft food down']);
  await activate(page.getByRole('tab',{name:'Ingredients',exact:true}),isMobile);
  await checkPanel(['Move Ingredient up','Move Ingredient down']);
  await activate(page.locator('.meal-log-header [aria-label^="Close "]'),isMobile);
  await page.getByRole('button',{name:'Keyboard Ingredients',exact:true}).click();await checkGrid();
  await activate(page.getByRole('button',{name:'Ingredients TABLE',exact:true}),isMobile);
  await checkPanel(['Previous Ingredient','Next Ingredient','Move Ingredient up','Move Ingredient down']);
});

test('phone fields: Meal log and Draft request native text keyboard and preserve unit case',async({page,isMobile})=>{
  await seed(page);await activate(page.locator('#meal-log'),isMobile);
  await swap(page.locator('.meal-log-scroll [data-log-field=amount]').first(),isMobile);
  const unit=page.locator('.meal-log-scroll [data-log-field=unit]').first();await expect(unit).toHaveAttribute('autocapitalize','off');await unit.fill('kg');await expect(unit).toHaveValue('kg');
  await activate(page.locator('.meal-log-header [aria-label^="Close "]'),isMobile);await activate(page.locator('#meal-draft'),isMobile);
  await swap(page.locator('[data-draft-field=amount]').first(),isMobile);
  const draftUnit=page.locator('[data-draft-field=unit]').first();await expect(draftUnit).toHaveAttribute('autocapitalize','off');await draftUnit.fill('kg');await expect(draftUnit).toHaveValue('kg');
});
test('phone fields: Ingredients TABLE native keyboard does not wrap, blur or navigate the editor',async({page,isMobile})=>{
  await seed(page);await page.getByRole('button',{name:'Keyboard Ingredients',exact:true}).click();await activate(page.getByRole('button',{name:'Ingredients TABLE',exact:true}),isMobile);
  const panel=page.getByRole('complementary',{name:'Ingredients TABLE',exact:true}),input=panel.locator('[data-field=amount]').last();
  const selection=await page.locator('td.active').evaluate(e=>[e.getAttribute('data-r'),e.getAttribute('data-c')]);await swap(input,isMobile);
  await expect.poll(()=>sourceAmount(page)).toEqual(12.5);
  expect(await page.locator('td.active').evaluate(e=>[e.getAttribute('data-r'),e.getAttribute('data-c')])).toEqual(selection);
  // Controlled composition tests the UI guard, not native IME event trust.
  await input.dispatchEvent('compositionstart',{bubbles:true});await expect(input).toBeFocused();await expect(input).toHaveAttribute('inputmode','text');
  await input.dispatchEvent('compositionend',{bubbles:true});await expect(input).toBeFocused();
  await input.evaluate(element=>(element as HTMLInputElement).readOnly=true);
  await panel.locator('[data-field=unit]').last().focus();await input.focus();await expect(page.locator('.touch-keyboard-toggle')).toHaveCount(0);
  const unit=panel.locator('[data-field=unit]').last();await expect(unit).toHaveAttribute('autocapitalize','off');await unit.fill('kg');await expect(unit).toHaveValue('kg');
});
test('phone fields: Ingredients editor and Converter use the same field controls',async({page,isMobile})=>{
  await seed(page);await activate(page.locator('#meal-log'),isMobile);
  await activate(page.getByRole('tab',{name:'Ingredients',exact:true}),isMobile);
  const editor=page.locator('.capture-pane[aria-label="Ingredient editor"]');
  await swap(editor.locator('[data-field=amount]').first(),isMobile);const unit=editor.locator('[data-field=unit]').first();await expect(unit).toHaveAttribute('autocapitalize','off');await unit.fill('kg');await expect(unit).toHaveValue('kg');
  await activate(page.locator('.meal-log-header [aria-label^="Close "]'),isMobile);await activate(page.locator('[data-action=nutrition-convert]').first(),isMobile);
  const converter=page.getByRole('region',{name:'Nutrition table converter',exact:true});
  await converter.locator('[data-convert-mode]').selectOption('untracked',{force:true});
  const text=await page.evaluate(async()=>{const path='/src/nutrition-table.ts',{converterFields,converterLabels}=await import(/* @vite-ignore */path) as typeof import('../../src/nutrition-table');return converterFields.map(f=>converterLabels[f]).join('\t')+'\n'+converterFields.map(f=>f==='id'?'synthetic':f==='name'?'Synthetic dish':f==='unit'?'g':'1').join('\t');});
  await converter.locator('[data-convert-source]').fill(text);await activate(converter.locator('[data-convert=process]'),isMobile);
  await swap(converter.locator('[data-convert-table] [data-convert-field=amount]').first(),isMobile);
  for(const unit of await converter.locator('[data-convert-field=unit]').all())await expect(unit).toHaveAttribute('autocapitalize','off');
  const converterUnit=converter.locator('[data-convert-table] [data-convert-field=unit]').first();await converterUnit.fill('kg');await expect(converterUnit).toHaveValue('kg');
});
test('phone fields: renamed semantic Unit uses case-preserving inline and expanded editors',async({page,isMobile})=>{
  await seed(page);
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!,table=state.book.tables.find(t=>t.id==='ingredients')!;table.columns[3].name='Dose measure';await store.save(state.book,state.version,'Synthetic unit alias');}finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Keyboard Ingredients',exact:true}).click();
  const cell=page.locator('td[data-r="1"][data-c="3"]');await cell.dblclick();
  await expect(page.locator('#cell-editor')).toHaveAttribute('autocapitalize','off');await page.locator('#cell-editor').press('Escape');
  await page.locator('#grid-scroll').focus();await page.keyboard.press('F2');
  const inline=isMobile?page.locator('#formula'):page.locator('.cell-inline-editor');
  await expect(inline).toHaveAttribute('autocapitalize','off');await inline.fill('kg');await expect(inline).toHaveValue('kg');await inline.press('Escape');
});
test('phone fields: native count and paired slider retain value, validation and non-overlapping layout',async({page,isMobile})=>{
  await seed(page);await page.getByRole('button',{name:'Hypo tag styling',exact:true}).click();
  const input=page.locator('#hyp-strokeWidth'),slider=page.locator('[data-number=strokeWidth]');await activate(input,isMobile);await input.fill('0.5');
  await expect(page.locator('.touch-keyboard-toggle')).toHaveCount(0);
  await expect(input).toBeFocused();await expect(input).toHaveAttribute('inputmode','text');await expect(input).toHaveAttribute('type','number');
  await expect(input).toHaveValue('0.5');await expect(slider).toHaveValue('0.5');await expect(input).toHaveAttribute('min','0.25');await expect(input).toHaveAttribute('step','0.25');
  const field=(await input.boundingBox())!,range=(await slider.boundingBox())!;
  expect(range.x).toBeGreaterThanOrEqual(field.x+field.width);
  expect(range.width).toBeGreaterThan(0);expect(await page.locator('.hypothetical-dialog').evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
});
