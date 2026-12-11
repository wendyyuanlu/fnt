import {expect,test,type Locator,type Page} from '@playwright/test';
import {capturedBatch} from '../nutrition-captured-fixture';
import {syntheticStartupBoundary} from './startup-text-history-harness';
import {checkPanelIcon} from './panel-icon-check';

async function seed(page:Page,pendingConflict=false){
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async(pendingConflict)=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {blankSheet,setInput,uid}=await load('model') as typeof import('../../src/model');
    const {masterLogging}=await load('day-logging') as typeof import('../../src/day-logging');
    const {captureData,newNutritionBatch}=await load('food-capture') as typeof import('../../src/food-capture');
    const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,sheet=blankSheet('Converter toolbar fixture',8,14);
      const names=['Date','Weight','isDay','Food','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Amount (g)','Amount','Unit','Exercise'];
      const table={id:uid(),name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,3).map(row=>row.id),columns:names.map((name,index)=>({id:uid(),name,column:sheet.columns[index].id}))};
      book.sheets.push(sheet);book.tables.push(table);
      for(const field of table.columns)setInput(book,sheet,table.header,field.column,field.name);
      const put=(row:number,column:number,value:string)=>setInput(book,sheet,sheet.rows[row].id,sheet.columns[column].id,value);
      put(1,0,'45000');put(1,1,'x');put(1,2,'TRUE');put(2,3,"'Synthetic lunch");put(2,10,'47');
      sheet.dayLogging=masterLogging(book,sheet).config;
      const ingredients=book.tables.find(table=>table.name==='Ingredients')!;
      const source=book.sheets.find(sheet=>sheet.id===ingredients.sheet)!;
      const fields={food:'Ingredients',weight:'Serving (g)',amount:'Conversion Amount',unit:'Conversion Unit',calories:'Calories',protein:'Protein',fat:'Fat',carbs:'Carbs',sugar:'Sugar',sodium:'Sodium',type:'Type'};
      const columns=Object.entries(fields).map(([field,name],index)=>({id:'toolbar-'+field,column:source.columns[index].id,name}));
      ingredients.columns=columns;
      for(const column of columns)setInput(book,source,ingredients.header,column.column,column.name);
      source.validations.push({id:uid(),sheet:source.id,rows:ingredients.rows,columns:[columns[10].column],source:'',values:['Packaged','Homemade']});
      const data=captureData(book);
      data.ingredientMappings=[{table:ingredients.id,fields:Object.fromEntries(columns.map(column=>[column.id.slice(8),column.id]))}];
      data.builder=newNutritionBatch(book,[45000],'Synthetic toolbar request');
      data.builder.workflow='builder';data.builder.items.forEach(item=>{item.selected=false;});
      const converter=newConverterState(data.builder.id);
      converter.raw='Keep this unfinished response';converter.removeDescription=true;
      if(data.builder.items[0])converter.choices[data.builder.items[0].id]={include:false,missingReason:'Keep this reviewed exclusion'};
      data.converter=converter;
      if(pendingConflict)data.ingredientEdits[`${ingredients.id}:${ingredients.rows.at(-1)!}`]={values:{calories:'95'},base:{calories:'Outdated reference'}};
      await store.save(book,state.version,'Synthetic converter toolbar fixture');
    }finally{store.close();}
  },pendingConflict);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
}
async function snapshot(page:Page){
  return page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!;
      return{batch:state.book.foodCapture!.builder!,converter:state.book.foodCapture!.converter!,nameVersions:state.book.foodCapture!.nameVersions,foods:state.book.foodCapture!.foods,tables:state.book.tables,sheets:state.book.sheets.map(({id,rows,columns,cells,groups})=>({id,rows,columns,cells,groups}))};
    }finally{store.close();}
  });
}
async function activate(button:Locator,touch:boolean){if(touch)await button.tap();else await button.click();}
async function reenter(page:Page,button:Locator,touch:boolean){
  if(touch)await page.getByRole('button',{name:'Close nutrition',exact:true}).tap();
  await activate(button,touch);
}
test('Photo requests reject tracked responses but persist independent imports through the actual App host',async({page,isMobile},info)=>{
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await seed(page);
  await page.getByRole('button',{name:'Converter toolbar fixture',exact:true}).click();
  await activate(page.getByRole('button',{name:'Get nutrition',exact:true}),isMobile);
  const builder=page.getByRole('region',{name:'Nutrition builder',exact:true});
  const picker=builder.getByRole('combobox',{name:'Nutrition template',exact:true});
  await activate(picker,isMobile);
  await activate(page.getByRole('option',{name:'Photo',exact:true}),isMobile);
  const upgrade=page.getByRole('dialog',{name:'Use updated nutrition prompts?',exact:true});
  await expect(upgrade).toContainText('Update Fnt on every device');
  await expect(picker).not.toHaveValue('Photo');
  await activate(upgrade.getByRole('button',{name:'Confirm',exact:true}),isMobile);
  await expect(picker).toHaveValue('Photo');
  await page.screenshot({path:info.outputPath('photo-preset-confirmed-product.png'),fullPage:false});
  await activate(builder.locator('[data-action="generate"]'),isMobile);
  await expect(builder.getByRole('textbox',{name:'Generated nutrition prompt',exact:true})).not.toHaveValue('');
  const photo=await snapshot(page);
  expect(photo.batch.promptMode).toBe('photo');expect(photo.batch.items.filter(item=>item.selected)).toHaveLength(0);
  await activate(builder.locator('[data-workflow="converter"]'),isMobile);
  const response=page.getByRole('textbox',{name:'Nutrition response',exact:true});
  if(!await response.isVisible())await activate(page.locator('[data-convert-source-panel]>summary'),isMobile);
  await response.fill(`Batch ID: ${photo.batch.id}\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\nsynthetic-photo-id,Synthetic soup,80,2,1,16,1,40,120,,`);
  await activate(page.getByRole('button',{name:'Process table',exact:true}),isMobile);
  await expect(page.locator('[data-convert-error]')).toContainText('Photo prompts do not track Item IDs');
  const raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\nSynthetic soup,80,2,1,16,1,40,120,,';
  await response.evaluate((element,text)=>{
    const input=element as HTMLTextAreaElement,data=new DataTransfer();
    const table=document.createElement('table');
    for(const [index,line]of text.split('\n').entries()){
      const row=table.insertRow();
      for(const value of line.split(',')){
        const cell=index?row.insertCell():document.createElement('th');cell.textContent=value;
        if(!index)row.append(cell);
      }
    }
    input.setSelectionRange(0,input.value.length);data.setData('text/plain',text);data.setData('text/html',table.outerHTML);
    input.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));
  },raw);
  await expect.poll(async()=>(await snapshot(page)).converter.paste?.raw).toBe(raw);
  expect((await snapshot(page)).converter.paste?.html).toContain('<table>');
  await expect(page.getByRole('combobox',{name:'Mode',exact:true})).toHaveCount(0);
  await activate(page.getByRole('button',{name:'Process table',exact:true}),isMobile);
  await expect(page.locator('[data-convert-error]')).toContainText('Choose Master or Ingredients explicitly');
  await expect.poll(async()=>(await snapshot(page)).converter.standalone?.rows.length).toBe(1);
  const staged=await snapshot(page);
  expect(staged.converter.mode).toBe('untracked');expect(staged.converter.batch).toBe(photo.batch.id);
  expect(staged.converter.standalone!.target).toBeUndefined();
  await expect(page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true})).toBeDisabled();
  expect(staged.converter.standalone!.rows[0].name).toBe('Synthetic soup');
  expect(staged.sheets).toEqual(photo.sheets);expect(staged.tables).toEqual(photo.tables);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  const reloaded=await snapshot(page);
  expect(reloaded.converter).toEqual(staged.converter);expect(reloaded.batch).toEqual(staged.batch);
  const destination=reloaded.tables.find(table=>table.name==='Ingredients');
  if(!destination)throw Error('Missing invented Ingredients destination.');
  await page.getByRole('button',{name:'Converter toolbar fixture',exact:true}).click();
  await activate(page.getByRole('button',{name:'Import table',exact:true}),isMobile);
  await activate(page.getByRole('combobox',{name:'New table destination',exact:true}),isMobile);
  await activate(page.getByRole('option',{name:'Ingredients',exact:true}),isMobile);
  await activate(page.getByRole('combobox',{name:'Type for Synthetic soup',exact:true}),isMobile);
  await activate(page.getByRole('option',{name:'Homemade',exact:true}),isMobile);
  const add=page.getByRole('button',{name:'Add reviewed nutrition to table',exact:true});
  await expect(add).toBeEnabled();await activate(add,isMobile);
  await expect(add).toHaveText('Added to table');
  await page.screenshot({path:info.outputPath('photo-independent-import-applied-product.png'),fullPage:false});
  await expect.poll(async()=>(await snapshot(page)).tables.find(table=>table.id===destination.id)!.rows.length).toBe(destination.rows.length+1);
  const applied=await snapshot(page),imported=applied.tables.find(table=>table.id===destination.id)!;
  const added=imported.rows.filter(row=>!destination.rows.includes(row));
  expect(added).toHaveLength(1);
  const food=imported.columns.find(column=>column.name==='Ingredients')!;
  expect(applied.sheets.find(sheet=>sheet.id===imported.sheet)!.cells[`${added[0]}:${food.column}`].value).toBe('Synthetic soup');
  expect(applied.batch.id).toBe(photo.batch.id);expect(applied.batch.promptMode).toBe('photo');expect(applied.batch.prompt).toBe(photo.batch.prompt);
  expect(applied.nameVersions).toEqual(reloaded.nameVersions);
  if(isMobile)await page.getByRole('button',{name:'Close nutrition',exact:true}).tap();
  await expect(page.locator('[data-action="tables"] svg path')).toHaveAttribute('d','M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 9h18M3 15h18M10 3v18');
  await page.screenshot({path:info.outputPath('tables-glyph-restored-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Undo',exact:true}),isMobile);
  await expect.poll(async()=>(await snapshot(page)).tables.find(table=>table.id===destination.id)!.rows.length).toBe(destination.rows.length);
  const undone=await snapshot(page);
  expect(undone.sheets).toEqual(reloaded.sheets);expect(undone.tables).toEqual(reloaded.tables);
  await activate(page.getByRole('button',{name:'Redo',exact:true}),isMobile);
  await expect.poll(async()=>(await snapshot(page)).tables.find(table=>table.id===destination.id)!.rows.length).toBe(destination.rows.length+1);
  const redone=await snapshot(page);
  expect(redone.sheets).toEqual(applied.sheets);expect(redone.tables).toEqual(applied.tables);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  expect((await snapshot(page)).tables.find(table=>table.id===destination.id)!.rows).toEqual(imported.rows);
  preserved();
});
test('e095 all-panel prompt and Gemini icons retain both nutrition flows and refresh labels',async({page,isMobile},info)=>{
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page),after=info.project.metadata.iconPhase==='after';
  await seed(page);
  await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {captureData,newNutritionBatch,ensureNutritionFlow}=await load('food-capture') as typeof import('../../src/food-capture');
    const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const {uid}=await load('model') as typeof import('../../src/model'),store=await Store.open();
    try{
      const state=(await store.load())!,data=captureData(state.book),id=uid();
      data.foods.push({id,date:45000,mode:'single',values:{food:'Icon action meal',weight:'47'},parts:[],photos:[]});
      data.builder=newNutritionBatch(state.book,[45000],'Icon action Master request');
      data.converter=newConverterState(data.builder.id);
      data.builder.items.forEach(item=>{item.selected=item.kind==='draft'&&item.source.row===id;});
      const ingredients=ensureNutritionFlow(state.book,'ingredients');
      ingredients.builder=newNutritionBatch(state.book,[],'Icon action Ingredients request',undefined,'ingredients');
      ingredients.converter=newConverterState(ingredients.builder.id);
      for(const item of ingredients.builder.items)item.selected=true;
      await store.save(state.book,state.version,'Synthetic panel icon action fixture');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(()=>{
    const calls:{url:string;target?:string;features?:string}[]=[];
    Object.defineProperty(window,'panelIconOpenCalls',{value:calls});
    window.open=(url?:string|URL,target?:string,features?:string)=>{calls.push({url:String(url),target,features});return null;};
  });
  const styles:Record<string,unknown>={};
  for(const flow of ['master','ingredients'] as const){
    await page.getByRole('button',{name:flow==='master'?'Converter toolbar fixture':'Ingredients',exact:true}).click();
    await activate(page.getByRole('button',{name:'Get nutrition',exact:true}),isMobile);
    const builder=page.getByRole('region',{name:'Nutrition builder',exact:true});
    await expect(builder).toHaveAttribute('data-nutrition-flow',flow);
    const generate=builder.locator('[data-action="generate"]'),gemini=builder.locator('[data-action="gemini"]'),canonical=builder.getByRole('button',{name:'Reset batch',exact:true});
    if(after){
      styles[flow+'Generate']=await checkPanelIcon(page,generate,'generate-prompt',canonical);
      styles[flow+'Gemini']=await checkPanelIcon(page,gemini,'gemini',canonical);
      await expect(generate).toHaveAccessibleName('Generate prompt');await expect(gemini).toHaveAccessibleName('Open Gemini');
      await expect(generate).toHaveAttribute('title','Generate prompt');await expect(gemini).toHaveAttribute('title','Open Gemini');
    }
    await page.screenshot({path:info.outputPath(flow+'-builder-icons-770.png')});
    if(isMobile)await gemini.tap();else{await gemini.focus();await gemini.press('Space');}
    await activate(generate,isMobile);
    const prompt=builder.getByRole('textbox',{name:'Generated nutrition prompt',exact:true});
    await expect(prompt).not.toHaveValue('');
    await builder.getByRole('button',{name:'Review dish names',exact:true}).click();
    await expect(generate).toHaveAccessibleName('Regenerate prompt');
    if(after){
      await expect(generate).toHaveAttribute('title','Regenerate prompt');
      await checkPanelIcon(page,generate,'generate-prompt',gemini);
    }
    await page.screenshot({path:info.outputPath(flow+'-regenerate-icon-770.png')});
    await activate(generate,isMobile);await expect(prompt).not.toHaveValue('');
    await page.getByRole('button',{name:'Close nutrition',exact:true}).click();
  }
  expect(await page.evaluate(()=>Reflect.get(window,'panelIconOpenCalls'))).toEqual(Array.from({length:2},()=>({url:'https://gemini.google.com/app',target:'_blank',features:'noopener,noreferrer'})));
  await info.attach('nutrition-icon-geometry',{body:JSON.stringify({phase:after?'after':'before',viewport:page.viewportSize(),styles,geminiNavigation:'Existing window.open arguments observed; external network not opened.'}),contentType:'application/json'});
  preserved();
});
test('converter footer stays inside the actual host at the phone reference dimensions',async({page})=>{
  await seed(page);await page.setViewportSize({width:412,height:788});
  await page.getByRole('button',{name:'Converter toolbar fixture',exact:true}).click();
  await page.getByRole('navigation',{name:'Master logging',exact:true}).getByRole('button',{name:'Convert table',exact:true}).click();
  const converter=page.getByRole('region',{name:'Nutrition table converter',exact:true});
  await expect(converter).toBeVisible();
  await expect(page.locator('[data-converter]')).toHaveClass(/capture-pane/);
  const panel=await page.locator('.meal-log-panel').boundingBox(),footer=await converter.locator('.capture-footer').boundingBox();
  expect(panel).not.toBeNull();expect(footer).not.toBeNull();
  expect(footer!.y).toBeGreaterThanOrEqual(panel!.y);
  expect(footer!.y+footer!.height).toBeLessThanOrEqual(panel!.y+panel!.height+1);
});
test('Prompt name review uses its own section and footer, saves dated versions and preserves edits when Select reopens',async({page})=>{
  await seed(page);
  const draftId=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {uid}=await load('model') as typeof import('../../src/model');
    const {captureData,newNutritionBatch}=await load('food-capture') as typeof import('../../src/food-capture');
    const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const store=await Store.open();
    try{
      const state=(await store.load())!,data=captureData(state.book),id=uid();
      data.foods.push({id,date:45000,mode:'single',values:{food:'Original synthetic Prompt meal',weight:'47'},parts:[],restaurantText:'Synthetic Prompt cafe',photos:[]});
      data.builder=newNutritionBatch(state.book,[45000],'Synthetic Prompt request');
      for(const item of data.builder.items)item.selected=item.kind==='draft'&&item.source.row===id;
      data.converter=newConverterState(data.builder.id);
      await store.save(state.book,state.version,'Synthetic Prompt review fixture');return id;
    }finally{store.close();}
  });
  const open=async()=>{
    await page.getByRole('button',{name:'Converter toolbar fixture',exact:true}).click();
    await page.getByRole('navigation',{name:'Master logging',exact:true}).getByRole('button',{name:'Convert table',exact:true}).click();
    await page.locator('[data-workflow="builder"]').click();
  };
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');await open();
  const builder=page.getByRole('region',{name:'Nutrition builder',exact:true}),selection=builder.locator('[data-items]'),prompt=builder.locator('[data-prompt]');
  await builder.getByRole('button',{name:'Generate prompt',exact:true}).click();
  await expect(selection).not.toHaveAttribute('open','');
  await prompt.getByRole('button',{name:'Review dish names',exact:true}).click();
  await expect(selection).not.toHaveAttribute('open','');await expect(prompt).toHaveAttribute('open','');
  await expect(prompt.getByRole('button',{name:'Review dish names',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(selection.locator('[data-field="name"]')).toHaveCount(0);
  expect(await prompt.locator('[data-item-section]').evaluateAll(sections=>sections.map(section=>(section as HTMLElement).dataset.itemSection))).toEqual(['ingredient','logged','draft']);
  const name=prompt.getByRole('textbox',{name:'Dish name',exact:true});
  await name.fill('Reviewed synthetic Prompt meal');
  await expect(prompt.getByRole('textbox',{name:'Generated nutrition prompt',exact:true})).toHaveValue(/Reviewed synthetic Prompt meal/);
  await expect(builder.locator('.nutrition-footer').getByRole('button',{name:'Regenerate prompt',exact:true})).toBeVisible();
  await expect(builder.getByRole('button',{name:'Check for new food',exact:true})).toBeHidden();
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toContainText('Saved');
  const before=await snapshot(page);
  await builder.getByRole('button',{name:'Save name version',exact:true}).click();
  await expect.poll(async()=>(await snapshot(page)).nameVersions.length).toBe(before.nameVersions.length+1);
  const saved=await snapshot(page);
  expect(saved.foods.find(food=>food.id===draftId)!.values.food).toBe('Original synthetic Prompt meal');
  expect(saved.nameVersions.at(-1)!.names.find(item=>item.name==='Reviewed synthetic Prompt meal')).toBeTruthy();
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');await open();
  await expect(prompt.getByRole('textbox',{name:'Dish name',exact:true})).toHaveValue('Reviewed synthetic Prompt meal');
  await selection.locator(':scope > summary').click();
  await expect(prompt.getByRole('button',{name:'Review dish names',exact:true})).toHaveAttribute('aria-pressed','false');
  await expect(selection.locator('[data-field="selected"]').first()).toBeVisible();
  await expect(builder.getByRole('button',{name:'Generate prompt',exact:true})).toBeVisible();
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toContainText('Saved');
  expect(capturedBatch((await snapshot(page)).batch).items.find(item=>item.source.row===draftId)!.name).toBe('Reviewed synthetic Prompt meal');
});
test('both toolbar entrypoints resume the one saved converter without source-table writes or batch reset',async({page,isMobile},testInfo)=>{
  await seed(page);
  const before=await snapshot(page);
  await page.getByRole('button',{name:'Converter toolbar fixture',exact:true}).click();
  const master=page.getByRole('navigation',{name:'Master logging',exact:true}),entry=master.getByRole('button',{name:'Convert table',exact:true});
  await expect(entry).toHaveClass(/icon-button/);
  await expect(master.locator('.day-create + button')).toHaveAccessibleName('Convert table');
  await expect(entry.locator('svg.toolbar-icon')).toHaveCount(1);
  if(testInfo.repeatEachIndex===0){await entry.scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath('master-toolbar.png')});}
  await activate(entry,isMobile);
  const converter=page.getByRole('region',{name:'Nutrition table converter',exact:true});
  await expect(converter.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue(before.converter.raw);
  await expect(page.locator('[data-workflow="converter"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.meal-log-panel')).toHaveCount(1);
  if(testInfo.repeatEachIndex===0)await page.screenshot({path:testInfo.outputPath('converter-resume.png')});
  await reenter(page,entry,isMobile);
  await expect(converter).toBeVisible();
  await expect(page.locator('.meal-log-panel')).toHaveCount(1);
  const updated='New unfinished response typed after opening';
  await converter.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(updated);
  await page.getByRole('button',{name:'Close nutrition',exact:true}).click();
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  const ingredientsEntry=page.getByRole('button',{name:'Convert table',exact:true});
  await expect(ingredientsEntry).toHaveClass(/icon-button/);
  expect(await ingredientsEntry.evaluate(button=>button.previousElementSibling?.getAttribute('data-action'))).toBe('ingredients-table');
  if(testInfo.repeatEachIndex===0){await ingredientsEntry.scrollIntoViewIfNeeded();await page.screenshot({path:testInfo.outputPath('ingredients-toolbar.png')});}
  await activate(ingredientsEntry,isMobile);
  await reenter(page,ingredientsEntry,isMobile);
  await expect(page.getByRole('region',{name:'Nutrition table converter',exact:true})).toHaveCount(1);
  await expect(page.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue(updated);
  await expect(page.locator('[data-workflow="converter"]')).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toContainText('Saved');
  const after=await snapshot(page);
  expect(after.batch.id).toBe(before.batch.id);
  expect(after.batch.items).toEqual(before.batch.items);
  expect(after.converter).toEqual({...before.converter,raw:updated});
  expect(after.tables).toEqual(before.tables);
  expect(after.sheets).toEqual(before.sheets);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await activate(page.getByRole('button',{name:'Convert table',exact:true}),isMobile);
  await expect(page.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue(updated);
  expect((await snapshot(page)).batch.id).toBe(before.batch.id);
});
test('fresh converter entry on Ingredients and empty Master creates one batch but no food or day rows',async({page,isMobile})=>{
  await seed(page);
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,master=state.book.tables.find(table=>table.name==='Master')!;
      master.rows=[];
      delete state.book.foodCapture!.builder;delete state.book.foodCapture!.converter;
      await store.save(state.book,state.version,'Synthetic empty nutrition entry');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  const before=await snapshot(page);
  await activate(page.getByRole('button',{name:'Convert table',exact:true}),isMobile);
  await expect(page.getByRole('region',{name:'Nutrition table converter',exact:true})).toBeVisible();
  await expect(page.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue('');
  await reenter(page,page.getByRole('button',{name:'Convert table',exact:true}),isMobile);
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toContainText('Saved');
  const first=await snapshot(page);
  expect(first.batch.id).toBeTruthy();expect(first.converter.batch).toBe(first.batch.id);
  expect(first.batch.workflow).toBe('converter');expect(first.tables).toEqual(before.tables);expect(first.sheets).toEqual(before.sheets);
  await page.locator('.meal-log-panel').getByRole('button',{name:'Back',exact:true}).click();
  await expect(page.locator('[data-capture-view="table"]')).toBeVisible();
  await page.locator('.meal-log-panel').getByRole('button',{name:'Close Ingredients TABLE',exact:true}).click();
  await page.getByRole('button',{name:'Converter toolbar fixture',exact:true}).click();
  await activate(page.getByRole('button',{name:'Convert table',exact:true}),isMobile);
  await expect(page.getByRole('region',{name:'Nutrition table converter',exact:true})).toBeVisible();
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toContainText('Saved');
  const after=await snapshot(page);
  expect(after.batch.id).toBe(first.batch.id);expect(after.converter).toEqual(first.converter);
  expect(after.tables).toEqual(before.tables);expect(after.sheets).toEqual(before.sheets);
});
test('one converter activation commits the focused TABLE edit without losing the click to a redraw',async({page,isMobile})=>{
  test.skip(isMobile,'Touch TABLE is full-screen; its hidden toolbar cannot be activated.');
  await seed(page);
  const before=await snapshot(page);
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await page.getByRole('button',{name:'Ingredients TABLE',exact:true}).click();
  const table=page.locator('[data-capture-view="table"]'),calories=table.locator('[data-field="calories"]').last();
  const row=await calories.locator('xpath=ancestor::section[@data-row]').getAttribute('data-row');
  await calories.fill('95');
  await page.getByRole('button',{name:'Convert table',exact:true}).click();
  await expect(page.getByRole('region',{name:'Nutrition table converter',exact:true})).toBeVisible();
  await expect(page.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue(before.converter.raw);
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toContainText('Saved');
  const after=await snapshot(page),ingredients=after.tables.find(table=>table.name==='Ingredients')!,source=after.sheets.find(sheet=>sheet.id===ingredients.sheet)!;
  expect(source.cells[`${row}:${ingredients.columns.find(column=>column.id==='toolbar-calories')!.column}`].value).toBe(95);
  expect(after.batch.id).toBe(before.batch.id);expect(after.batch.items).toEqual(before.batch.items);
  expect(after.converter).toEqual(before.converter);
});
test('a pending TABLE source conflict keeps the editor and old workflow until reviewed',async({page,isMobile})=>{
  test.skip(isMobile,'Touch TABLE is full-screen; its hidden toolbar cannot be activated.');
  await seed(page,true);
  const before=await snapshot(page);
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await page.getByRole('button',{name:'Ingredients TABLE',exact:true}).click();
  const table=page.locator('[data-capture-view="table"]'),calories=table.locator('[data-field="calories"]').last();
  await expect(calories).toHaveValue('95');await calories.focus();
  await page.getByRole('button',{name:'Convert table',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'Ingredient source changed',exact:true})).toBeVisible();
  await expect(table).toBeVisible();await expect(calories).toHaveValue('95');
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toContainText('Saved');
  const after=await snapshot(page);
  expect(after.batch).toEqual(before.batch);expect(after.converter).toEqual(before.converter);
  expect(after.tables).toEqual(before.tables);expect(after.sheets).toEqual(before.sheets);
});
