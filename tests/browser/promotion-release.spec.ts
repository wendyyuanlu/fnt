import {expect,test,type Page} from '@playwright/test';
import {syntheticStartupBoundary,savedStartup} from './startup-text-history-harness';

const flatPath='M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM7 7h10M7 12h10M7 17h10';
async function seed(page:Page,dependentFormula=false,draftValues?:{food:string;weight?:string}){
  await syntheticStartupBoundary(page);
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async({dependentFormula,draftValues})=>{
    const root='/tests/converter-polish-fixture.ts',storage='/src/storage.ts',capture='/src/food-capture.ts',model='/src/model.ts',dates='/src/day-logging.ts';
    const {syntheticConverterBook}=await import(/* @vite-ignore */root),{Store}=await import(/* @vite-ignore */storage),{captureData,setRestaurant}=await import(/* @vite-ignore */capture),{setInput}=await import(/* @vite-ignore */model),{localToday}=await import(/* @vite-ignore */dates),store=await Store.open();
    try{
      const state=await store.load(),book=syntheticConverterBook(),data=captureData(book),sheet=book.sheets[0],table=book.tables[0],food=data.foods[0];
      data.foods=[food];delete data.builder;data.selectedDate=localToday();
      food.date=data.selectedDate;food.values=draftValues??{food:'2 14g Synthetic cookie'};setRestaurant(book,food,'Synthetic kitchen (Fictional city)');
      setInput(book,sheet,table.rows[0],table.columns[0].column,String(data.selectedDate));
      setInput(book,sheet,table.rows[1],table.columns[3].column,"'2 14g Synthetic cookie");
      for(const field of ['calories','protein','fat','carbs','sugar','sodium','weight','amount','unit']){
        const col=table.columns.find((col:{id:string})=>col.id===sheet.mealLog.fields[field]);setInput(book,sheet,table.rows[1],col.column,'');
      }
      if(dependentFormula){
        const amount=table.columns.find((col:{id:string})=>col.id===sheet.mealLog.fields.amount),calories=table.columns.find((col:{id:string})=>col.id===sheet.mealLog.fields.calories);
        setInput(book,sheet,table.rows[1],amount.column,'2');
        setInput(book,sheet,table.rows[1],calories.column,'=[@[Amount]]*10');
      }
      const details={};setRestaurant(book,details,'Synthetic kitchen (Fictional city)');data.loggedDetails={[`${table.id}:${table.rows[1]}`]:details};
      await store.save(book,state.version,'Isolated promotion acceptance fixture');
    }finally{store.close();}
  },{dependentFormula,draftValues});
  await page.reload({waitUntil:'domcontentloaded'});await expect(page.locator('#save-state')).toContainText('Saved');await page.getByRole('button',{name:'Synthetic Master',exact:true}).click();
}

for(const kind of ['draft','logged'] as const){
  test(`Optional Ingredient quantities: ${kind} promotion and text prompt persist without a serving`,async({page},info)=>{
    await seed(page);await page.locator(kind==='draft'?'#meal-draft':'#meal-log').click();
    await page.locator(kind==='draft'?'[data-draft-ingredient]':'[data-log-ingredient]').first().click();
    const dialog=page.getByRole('dialog',{name:'Add as ingredient',exact:true});
    await expect(dialog).toBeVisible();
    for(const name of ['Grams','Amount','Unit'])await dialog.getByRole('textbox',{name,exact:true}).fill('');
    await dialog.getByRole('textbox',{name:'Ingredient',exact:true}).fill('Synthetic unknown serving');
    if(process.env.FNT_CAPTURE_BASELINE==='1'){
      await expect(dialog.locator('[data-reference-error]')).toBeVisible();
      await page.screenshot({path:info.outputPath(`${kind}-optional-before-product.png`)});return;
    }
    for(const name of ['Grams','Amount','Unit'])expect(await dialog.getByRole('textbox',{name,exact:true}).evaluate(input=>(input as HTMLInputElement).required)).toBe(false);
    await expect(dialog.locator('[data-reference-error]')).toBeHidden();
    await page.screenshot({path:info.outputPath(`${kind}-optional-after-product.png`)});
    await dialog.getByRole('button',{name:'Add ingredient',exact:true}).click();
    await expect(dialog).toHaveCount(0);await expect(page.locator('#save-state')).toContainText('Saved');
    await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
    const result=await page.evaluate(async()=>{
      const storePath='/src/storage.ts',capturePath='/src/food-capture.ts';
      const {Store}=await import(/* @vite-ignore */storePath),{ingredientList}=await import(/* @vite-ignore */capturePath),store=await Store.open();
      try{return ingredientList((await store.load()).book).find((item:{values:{food:string}})=>item.values.food==='Synthetic unknown serving')?.values;}finally{store.close();}
    });
    expect(result).toMatchObject({weight:'',amount:'',unit:''});
    await page.getByRole('button',{name:'Get nutrition',exact:true}).click();
    const panel=page.getByRole('region',{name:'Nutrition builder',exact:true});
    const select=panel.locator('[data-items]');if(!await select.evaluate(element=>(element as HTMLDetailsElement).open))await select.locator('summary').first().click();
    for(const checkbox of await panel.locator('[data-field="selected"]').all())await checkbox.uncheck();
    const card=panel.locator('[data-nutrition-item]').filter({has:page.locator('[data-name]',{hasText:'Synthetic unknown serving'})});
    await card.locator('[data-field="selected"]').check();
    await panel.getByRole('button',{name:'Generate prompt',exact:true}).click();
    await expect(panel.getByRole('textbox',{name:'Generated nutrition prompt',exact:true})).toHaveValue(/estimate-reference-grams/);
    const prompt=await panel.getByRole('textbox',{name:'Generated nutrition prompt',exact:true}).inputValue();
    expect(prompt).toContain('Blank Ingredient quantities mean');
    expect(prompt).toContain('estimate the weight');
    await expect(page.locator('#error')).toBeHidden();
  });
}

for(const sample of [
  {name:'Partial captured serving',food:'1 Synthetic pineapple bun (medium size, fatty pork, one pineapple slice)',weight:'152',expectedName:'Synthetic pineapple bun',grams:'152',amount:'1',notes:'medium size, fatty pork, one pineapple slice',total:true},
  {name:'Count without guessed grams',food:'3x Synthetic rice dumpling (ground pork, no shrimp)',expectedName:'Synthetic rice dumpling',grams:'',amount:'3',notes:'ground pork, no shrimp',total:true},
  {name:'Described per-piece serving',food:'Synthetic tofu (lightly breaded + deep fried, 8x 2.5cm cubes, 15g each)',expectedName:'Synthetic tofu',grams:'15',amount:'8',notes:'lightly breaded + deep fried',total:false},
  {name:'Dumpling with cooking yield',food:'Handmade synthetic dumpling, pork + cabbage 8x 25g. Boiled: 228g',expectedName:'Handmade synthetic dumpling',grams:'25',amount:'8',notes:'pork + cabbage\nBoiled: 228g',total:false},
  {name:'Fractional three-quarter serving',food:'3/4 150g Synthetic pork bun (large, juicy and lean)',expectedName:'Synthetic pork bun',grams:'150',amount:'0.75',notes:'large, juicy and lean',total:false,save:true},
  {name:'Fractional half serving',food:'1/2 150g Synthetic cheese bun (large, with cheese)',expectedName:'Synthetic cheese bun',grams:'150',amount:'0.5',notes:'large, with cheese',total:false,save:true},
]){
  test(`Draft formatting correction: ${sample.name}`,async({page},info)=>{
    await seed(page,false,{food:sample.food,...(sample.weight?{weight:sample.weight}:{})});
    await page.locator('#meal-draft').click();await page.locator('[data-draft-flat]').click();
    const before=(await savedStartup(page)).state.book;
    await page.locator('[data-draft-ingredient]').first().click();
    const dialog=page.getByRole('dialog',{name:'Add as ingredient',exact:true});
    await expect(dialog).toBeVisible();
    if(process.env.FNT_CAPTURE_BASELINE!=='1'){
      await expect(dialog.getByRole('textbox',{name:'Ingredient',exact:true})).toHaveValue(sample.expectedName+' (Synthetic kitchen)');
      await expect(dialog.getByRole('textbox',{name:'Grams',exact:true})).toHaveValue(sample.grams);
      await expect(dialog.getByRole('textbox',{name:'Amount',exact:true})).toHaveValue(sample.amount);
      await expect(dialog.getByRole('textbox',{name:'Unit',exact:true})).toHaveValue('each');
      await expect(dialog.getByRole('textbox',{name:'Notes',exact:true})).toHaveValue(new RegExp(sample.notes.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
      await expect(dialog.getByRole('checkbox',{name:'Total weight'})).toBeChecked({checked:sample.total});
    }
    await page.screenshot({path:info.outputPath(`${sample.name.replaceAll(' ','-')}-${process.env.FNT_CAPTURE_BASELINE==='1'?'before':'after'}-product.png`)});
    if('save'in sample&&sample.save&&process.env.FNT_CAPTURE_BASELINE!=='1'){
      await dialog.getByRole('button',{name:'Add ingredient',exact:true}).click();
      await expect(dialog).toHaveCount(0);await expect(page.locator('#save-state')).toContainText('Saved');
      await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
      const {state}=await savedStartup(page);
      const saved=await page.evaluate(async({book,name})=>{
        const source='/src/food-capture.ts',{ingredientList,captureData}=await import(/* @vite-ignore */source);
        const item=ingredientList(book).find((item:{values:{food:string}})=>item.values.food===name);
        return item?{values:item.values,detail:captureData(book).ingredientDetails[`${item.table.id}:${item.row}`]}:null;
      },{book:state.book,name:sample.expectedName+' (Synthetic kitchen)'});
      expect(saved).toMatchObject({values:{weight:String(Number(sample.grams)*Number(sample.amount)),amount:sample.amount,unit:'each'},detail:{origin:{kind:'draft',food:sample.food}}});
    }else{
      await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
      expect((await savedStartup(page)).state.book).toEqual(before);
    }
  });
}
test('Draft missing nutrition remains loggable from Flat list and saves unknown cells',async({page},info)=>{
  await seed(page);await page.locator('#meal-draft').click();await page.locator('[data-draft-flat]').click();
  const card=page.locator('[data-draft-card]').first(),button=card.locator('[data-draft-log]');
  const before=(await savedStartup(page)).state.book;
  await expect(card.locator('[data-draft-needs-nutrition]')).toBeVisible();
  if(process.env.FNT_CAPTURE_BASELINE==='1'){
    await expect(button).toBeDisabled();
    await page.screenshot({path:info.outputPath('incomplete-nutrition-before-product.png')});return;
  }
  await expect(button).toBeEnabled();
  await page.screenshot({path:info.outputPath('incomplete-nutrition-after-product.png')});
  await button.click();
  await expect.poll(async()=>Object.keys((await savedStartup(page)).state.book.foodCapture?.draftLogs??{}).length).toBe(1);
  const after=(await savedStartup(page)).state.book;
  expect(after.foodCapture!.foods).toEqual(before.foodCapture!.foods);
  const receipt=Object.values(after.foodCapture!.draftLogs!)[0],table=after.tables.find(table=>table.id===receipt.target.table)!,sheet=after.sheets.find(sheet=>sheet.id===receipt.target.sheet)!;
  const foodColumn=table.columns.find(column=>column.id===sheet.mealLog!.fields.food)!;
  expect(sheet.cells[`${receipt.target.row}:${foodColumn.column}`].value).toBe('2 14g Synthetic cookie');
  const calories=table.columns.find(column=>column.id===sheet.mealLog!.fields.calories)!;
  expect(sheet.cells[`${receipt.target.row}:${calories.column}`]?.value??null).toBeNull();
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  expect((await savedStartup(page)).state.book.foodCapture!.draftLogs).toEqual(after.foodCapture!.draftLogs);
});

for(const kind of ['draft','logged'] as const){
  test(`Production ${kind} promotion preserves edited name, Notes and live weight`,async({page},info)=>{
    await seed(page);await page.locator(kind==='draft'?'#meal-draft':'#meal-log').click();
    const card=page.locator(kind==='draft'?'[data-draft-card]':'[data-log-card]').first();
    await expect(card).toBeVisible();
    const badge=card.locator(kind==='draft'?'[data-draft-needs-nutrition]':'[data-log-needs-nutrition]');
    await expect(badge).toBeVisible();await expect(badge).toHaveClass('count');
    await expect(card.locator('p.muted',{hasText:/^Needs nutrition$/})).toHaveCount(0);
    await card.locator(kind==='draft'?'[data-draft-ingredient]':'[data-log-ingredient]').click();
    const dialog=page.getByRole('dialog',{name:'Add as ingredient',exact:true});
    await expect(dialog).toBeVisible();await expect(dialog.getByRole('textbox',{name:'Ingredient',exact:true})).toHaveValue('Synthetic cookie (Synthetic kitchen)');
    await expect(dialog.getByText('Original name',{exact:true})).toHaveCount(0);
    await expect(dialog.locator('[data-original-name]')).toHaveText('2 14g Synthetic cookie');
    await expect(dialog.locator('[data-reference-total]')).toHaveText('Total weight: 28g');
    expect(await dialog.locator('[data-original-name]').evaluate(element=>getComputedStyle(element).marginTop)).toBe('6px');
    expect(await dialog.locator('.button-row').evaluate(element=>getComputedStyle(element).paddingTop)).toBe('10px');
    expect(await dialog.locator('button').allTextContents()).toEqual(expect.arrayContaining(['Add ingredient','Cancel']));
    await dialog.getByRole('textbox',{name:'Ingredient',exact:true}).fill('Reviewed cookie (Synthetic kitchen)');
    await dialog.getByRole('textbox',{name:'Notes',exact:true}).fill('Reviewed notes\nSecond line');
    await dialog.getByRole('textbox',{name:'Amount',exact:true}).fill('3');
    await expect(dialog.locator('[data-reference-total]')).toHaveText('Total weight: 42g');
    await dialog.getByRole('checkbox',{name:'Total weight'}).check();
    await expect(dialog.locator('[data-reference-total]')).toHaveText('Total weight');
    await dialog.getByRole('checkbox',{name:'Total weight'}).uncheck();
    await page.screenshot({path:info.outputPath(`${kind}-promotion-after-product.png`)});
    await dialog.getByRole('button',{name:'Add ingredient',exact:true}).click();
    await expect(dialog).toHaveCount(0);await expect(page.locator('#save-state')).toContainText('Saved');
    await page.reload({waitUntil:'domcontentloaded'});await expect(page.locator('#save-state')).toContainText('Saved');
    const {state}=await savedStartup(page);
    const result=await page.evaluate(async book=>{
      const p='/src/food-capture.ts',{ingredientList,captureData}=await import(/* @vite-ignore */p);
      const item=ingredientList(book).find((item:{values:{food:string}})=>item.values.food==='Reviewed cookie (Synthetic kitchen)');
      return item?{values:item.values,detail:captureData(book).ingredientDetails[`${item.table.id}:${item.row}`]}:null;
    },state.book);
    expect(result).toMatchObject({values:{food:'Reviewed cookie (Synthetic kitchen)',weight:'42',amount:'3',unit:'each'},detail:{notes:'Reviewed notes\nSecond line',origin:{kind,food:'2 14g Synthetic cookie'}}});
  });
}
  test('Logged promotion opening reuses the workbook engine instead of allocating a review engine',async({page})=>{
    await seed(page);await page.locator('#meal-log').click();
    const session=await page.context().newCDPSession(page),scripts:{scriptId:string;url:string}[]=[];
    session.on('Debugger.scriptParsed',event=>{if(/\/src\/formula\.ts(?:\?|$)/.test(event.url))scripts.push(event);});
    await session.send('Debugger.enable');
    const script=scripts.at(-1);expect(script).toBeDefined();
    const {scriptSource}=await session.send('Debugger.getScriptSource',{scriptId:script!.scriptId}),lines=scriptSource.split('\n');
    const lineNumber=lines.findIndex(line=>/^\s*constructor\s*\(book\)/.test(line));expect(lineNumber).toBeGreaterThanOrEqual(0);
    const breakpoint=await session.send('Debugger.setBreakpoint',{location:{scriptId:script!.scriptId,lineNumber}});
    expect(breakpoint.actualLocation.scriptId).toBe(script!.scriptId);
    expect(breakpoint.actualLocation.lineNumber).toBeGreaterThanOrEqual(lineNumber);
    expect(breakpoint.actualLocation.lineNumber).toBeLessThan(lineNumber+8);
    let allocations=0;
    session.on('Debugger.paused',event=>{
      if(event.hitBreakpoints?.includes(breakpoint.breakpointId))allocations++;
      void session.send('Debugger.resume');
    });
    try{
      await page.evaluate(async()=>{
        const formula='/src/formula.ts',fixture='/tests/converter-polish-fixture.ts';
        const {Engine}=await import(/* @vite-ignore */formula),{syntheticConverterBook}=await import(/* @vite-ignore */fixture);
        new Engine(syntheticConverterBook());
      });
      expect(allocations).toBeGreaterThan(0);allocations=0;
      await page.locator('[data-log-ingredient]').first().click();
      const dialog=page.getByRole('dialog',{name:'Add as ingredient',exact:true});
      await expect(dialog).toBeVisible();await expect(dialog.locator('[data-reference-total]')).toHaveText('Total weight: 28g');
      expect(allocations).toBe(0);
      await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
    }finally{await session.send('Debugger.removeBreakpoint',{breakpointId:breakpoint.breakpointId});await session.detach();}
  });
  test('Logged promotion rejects a source edit that changes a dependent nutrition formula',async({page})=>{
    await seed(page,true);await page.locator('#meal-log').click();
    await page.locator('[data-log-ingredient]').first().click();
    const dialog=page.getByRole('dialog',{name:'Add as ingredient',exact:true});await expect(dialog).toBeVisible();
    await dialog.getByRole('textbox',{name:'Grams',exact:true}).fill('28');
    await dialog.getByRole('textbox',{name:'Amount',exact:true}).fill('2');
    await dialog.getByRole('textbox',{name:'Unit',exact:true}).fill('each');
    await expect(dialog.locator('[data-reference-error]')).toBeHidden();
    const before=(await savedStartup(page)).state.book;
    await page.locator('[data-log-field="amount"]').first().evaluate(element=>{
      const input=element as HTMLInputElement;input.value='4';input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await expect(page.locator('#save-state')).toContainText('Saved');
    await expect(page.locator('[data-log-field="calories"]').first()).toHaveValue('40');
    const changed=(await savedStartup(page)).state.book;expect(changed).not.toEqual(before);
    await dialog.getByRole('button',{name:'Add ingredient',exact:true}).click();
    await expect(dialog).toBeVisible();await expect(dialog.locator('[role="alert"]')).toContainText('This logged food changed.');
    expect((await savedStartup(page)).state.book).toEqual(changed);
    await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
  });
test('Production promotion cancellation and invalid quantity do not create an ingredient',async({page})=>{
  await seed(page);await page.locator('#meal-draft').click();
  const before=await savedStartup(page);
  await page.locator('[data-draft-ingredient]').first().click();
  const dialog=page.getByRole('dialog',{name:'Add as ingredient'});
  await dialog.getByRole('textbox',{name:'Grams',exact:true}).fill('-4');
  await expect(dialog.locator('[data-reference-error]')).toBeVisible();
  await dialog.getByRole('button',{name:'Add ingredient',exact:true}).click();
  await expect(dialog).toBeVisible();await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
  expect((await savedStartup(page)).state.book).toEqual(before.state.book);
});
test('Production Flat list buttons use approved glyph while Outstanding remains unchanged',async({page},info)=>{
  await seed(page);
  const square=async(selector:string)=>{
    const button=page.locator(selector).first();await expect(button).toBeVisible();
    expect(await button.evaluate(element=>{const rect=element.getBoundingClientRect();return{width:rect.width,height:rect.height};})).toEqual({width:30,height:30});
  };
  await square('.toolbar button.icon-button[aria-label="Undo"]');
  await square('.sheet-bar>.reference-manager');
  await page.locator('#meal-draft').click();
  await square('[data-draft-flat]');
  await expect(page.locator('[data-draft-flat] path')).toHaveAttribute('d',flatPath);
  const outstanding=await page.locator('[data-draft-outstanding] svg').evaluate(element=>element.outerHTML);
  expect(outstanding).not.toContain(flatPath);
  await page.locator('[data-draft-flat]').click();
  await page.screenshot({path:info.outputPath('draft-flat-after-product.png')});
  await page.getByRole('tab',{name:'Logged',exact:true}).click();
  await square('[data-log-flat]');
  await expect(page.locator('[data-log-flat] path')).toHaveAttribute('d',flatPath);
  await page.locator('[data-log-flat]').click();
  await page.screenshot({path:info.outputPath('logged-flat-after-product.png')});
});
