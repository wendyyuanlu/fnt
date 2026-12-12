import {expect,test,type Locator,type Page} from '@playwright/test';
import {syntheticStartupBoundary,savedStartup} from './startup-text-history-harness';

const after=process.env.FNT_FOLLOWUP_PHASE!=='before';
async function activate(control:Locator){await control.scrollIntoViewIfNeeded();if(test.info().project.use.hasTouch)await control.tap();else await control.click();}
async function saved(page:Page){
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await expect(page.locator('#error')).toBeHidden();
  return savedStartup(page);
}
async function seed(page:Page,flow:'master'|'ingredients'|'cooking'|'frozen'){
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.goto('/');await saved(page);
  await page.evaluate(async flow=>{
    const model='/src/model.ts',storage='/src/storage.ts';
    const [{Store},{blankSheet,key}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>
    ]);
    const add=(book:import('../../src/model').Workbook,table:import('../../src/model').Table,name:string)=>{
      const sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
      if(table.columns.length>=sheet.columns.length)sheet.columns.push(...blankSheet('Disposable extra columns',1,1).columns);
      const column={id:table.id+'-extra-'+table.columns.length,column:sheet.columns[table.columns.length].id,name};
      table.columns.push(column);sheet.cells[key(table.header,column.column)]={value:name};return column;
    };
    let book:import('../../src/model').Workbook;
    if(flow==='master'||flow==='ingredients'){
      const fixture='/tests/converter-polish-fixture.ts',capture='/src/food-capture.ts',prompt='/src/nutrition-prompt.txt?raw';
      const [{syntheticConverterBook},{newNutritionBatch,ensureNutritionFlow},{default:template}]=await Promise.all([
        import(/* @vite-ignore */fixture) as Promise<typeof import('../converter-polish-fixture')>,
        import(/* @vite-ignore */capture) as Promise<typeof import('../../src/food-capture')>,
        import(/* @vite-ignore */prompt)
      ]);
      book=syntheticConverterBook();
      const master=book.sheets[0],ingredients=book.sheets[1];
      const log=book.tables.find(table=>table.sheet===master.id)!,source=book.tables.find(table=>table.sheet===ingredients.id)!;
      const loggedNotes=add(book,log,'Notes'),ingredientNotes=add(book,source,'Notes');
      master.mealLog!.fields.notes=loggedNotes.id;
      master.mealLog!.ingredients!.fields.notes=ingredientNotes.id;
      book.foodCapture!.ingredientMappings![0].fields.notes=ingredientNotes.id;
      master.cells[key(log.rows[1],loggedNotes.column)]={value:'Logged notes: keep the original dish description and include this extra context.\nSecond logged note.'};
      ingredients.cells[key(source.rows[0],ingredientNotes.column)]={value:'Ingredient notes: preserve the label context and reference serving.\nSecond ingredient note.'};
      book.foodCapture!.foods[0].values.notes='Draft notes: vegetables prepared without added oil, with a longer line to check responsive wrapping.\nSecond draft note.';
      const state=ensureNutritionFlow(book,flow);
      state.builder=newNutritionBatch(book,flow==='master'?[45000]:[],template,undefined,flow);
      state.builder.selectOpen=true;
    }else{
      const fixture='/tests/reheat-fixture.ts',links='/src/reheat-links.ts';
      const [{reheatFixture},{applyReheatLinks,prepareReheatLinks}]=await Promise.all([
        import(/* @vite-ignore */fixture) as Promise<typeof import('../reheat-fixture')>,
        import(/* @vite-ignore */links) as Promise<typeof import('../../src/reheat-links')>
      ]);
      const data=reheatFixture();book=data.book;
      for(const name of ['Ingredient','Amount (g)','Amount','Unit','OG unit','Protein','isMeal'])add(book,data.mt,name);
      for(const [index,row]of data.mt.rows.entries()){
        data.meals.cells[key(row,data.mt.columns[3].column)]={value:600};
        data.meals.cells[key(row,data.mt.columns[9].column)]={value:24};
        data.meals.cells[key(row,data.mt.columns[10].column)]={value:true};
        data.meals.cells[key(row,data.mt.columns[2].column)]={value:Array.from({length:42},(_,line)=>`Instruction ${index+1}.${line+1}: keep this original multiline text.`).join('\n')};
      }
      if(flow==='frozen'){
        for(const name of ['Calories','Protein','# servings'])add(book,data.ft,name);
        for(const [index,row]of data.ft.rows.entries()){
          data.frozen.cells[key(row,data.ft.columns[3].column)]={value:400};
          data.frozen.cells[key(row,data.ft.columns[4].column)]={value:21};
          data.frozen.cells[key(row,data.ft.columns[2].column)]={value:Array.from({length:42},(_,line)=>`Instruction ${index+1}.${line+1}: keep this original multiline text.`).join('\n')};
        }
        book=applyReheatLinks(book,prepareReheatLinks(book,data.mt.id,data.ft.id));
      }else{
        const [first,second]=data.mt.rows,extra=data.meals.rows.slice(3,5).map(row=>row.id);
        if(extra.length!==2)throw Error('The qualified six-row Reheat fixture lacks two disposable ingredient rows');
        data.mt.rows=[first,extra[0],second,extra[1]];
        for(const row of extra){
          data.meals.cells[key(row,data.mt.columns[4].column)]={value:'Potato'};
          data.meals.cells[key(row,data.mt.columns[5].column)]={value:125};
          data.meals.cells[key(row,data.mt.columns[10].column)]={value:false};
          data.meals.cells[key(row,data.mt.columns[2].column)]={value:Array.from({length:42},(_,line)=>`Portion note ${line+1}: retain this original context.`).join('\n')};
        }
      }
    }
    const store=await Store.open();
    try{const state=await store.load();if(!state)throw Error('Missing disposable startup');await store.save(book,state.version,'Disposable Notes/header fixture');}
    finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',book.sheets[flow==='ingredients'||flow==='frozen'?1:0].id);
  },flow);
  await page.reload();await saved(page);
  await activate(page.getByRole('button',{name:flow==='master'||flow==='ingredients'?'Get nutrition':flow==='frozen'?'Frozen meals mobile mode':'Cooking mode',exact:true}));
  return preserved;
}

for(const flow of ['master','ingredients'] as const)test(`Notes align with item names in ${flow}`,async({page},info)=>{
  const preserved=await seed(page,flow),builder=page.getByRole('region',{name:'Nutrition builder',exact:true});
  const before=await saved(page);
  const cards=builder.locator('[data-nutrition-item]:has([data-field=includeNotes])');
  await expect(cards.first()).toBeVisible();
  const layouts=[];
  for(let index=0;index<await cards.count();index++){
    const card=cards.nth(index);
    await test.step(`Scroll Notes card ${index}`,()=>card.evaluate(node=>node.scrollIntoView({block:'nearest',behavior:'instant'})));
    await expect(card.locator('[data-name]')).toBeInViewport();
    const layout=await test.step(`Measure Notes card ${index}`,()=>card.evaluate(card=>{
      const name=card.querySelector<HTMLElement>('[data-name]')!,checkbox=card.querySelector<HTMLInputElement>('[data-field=includeNotes]')!;
      const notes=[...card.querySelectorAll<HTMLElement>('p.capture-original')].filter(note=>!note.hidden&&note.textContent?.includes('notes:'));
      return{id:(card as HTMLElement).dataset.nutritionItem,kind:(card as HTMLElement).dataset.nutritionKind,
        name:name.textContent,nameX:name.getBoundingClientRect().x,
        checkboxX:checkbox.getBoundingClientRect().x,labelX:checkbox.parentElement!.getBoundingClientRect().x,
        disabled:checkbox.disabled,checked:checkbox.checked,
        notes:notes.map(note=>({text:note.innerText,x:note.getBoundingClientRect().x,width:note.getBoundingClientRect().width,scrollWidth:note.scrollWidth,clientWidth:note.clientWidth}))};
    }));
    await info.attach(`notes-card-${index}`,{body:JSON.stringify(layout),contentType:'application/json'});
    await test.step(`Capture Notes card ${index}`,()=>page.screenshot({path:info.outputPath(`${flow}-${layout.kind}-${index}-${after?'after':'before'}-product.png`),fullPage:false}));
    expect(layout.notes).toHaveLength(1);
    if(after){
      expect(Math.abs(layout.checkboxX-layout.nameX)).toBeLessThan(1);
      for(const note of layout.notes){
        expect(Math.abs(note.x-layout.nameX)).toBeLessThan(1);
        expect(note.scrollWidth).toBeLessThanOrEqual(note.clientWidth+1);
      }
    }
    layouts.push(layout);
  }
  await info.attach('actual-notes-alignment',{body:JSON.stringify({flow,layouts}),contentType:'application/json'});
  const enabled=cards.locator('[data-field=includeNotes]:enabled');
  if(await enabled.count()){
    const checkbox=enabled.first();
    const previous=await checkbox.isChecked();await activate(checkbox);await expect(checkbox).toBeChecked({checked:!previous});
    await checkbox.focus();await checkbox.press('Space');await expect(checkbox).toBeChecked({checked:previous});
    const current=await saved(page);expect(current.state.book.sheets).toEqual(before.state.book.sheets);
    expect(current.state.book.tables).toEqual(before.state.book.tables);
    expect(current.state.book.foodCapture!.foods).toEqual(before.state.book.foodCapture!.foods);
  }else{await expect(cards.first().locator('[data-field=includeNotes]')).toBeChecked();}
  const current=await saved(page);
  expect(current.state.book.sheets).toEqual(before.state.book.sheets);expect(current.state.book.tables).toEqual(before.state.book.tables);
  preserved();
});

for(const flow of ['cooking','frozen'] as const)test(`Cooking top header control in ${flow}`,async({page},info)=>{
  const preserved=await seed(page,flow),panel=page.locator('[data-cooking-panel]'),scroll=panel.locator('.meal-log-scroll');
  if(flow==='cooking')await activate(panel.locator('[data-cooking-note][data-cooking-text=portions]'));
  const before=await saved(page);
  const title=panel.locator('[data-cooking-title]').first();
  await expect(title).toHaveText(flow==='frozen'?'Example 1':'Example 0');
  await page.screenshot({path:info.outputPath(`${flow}-header-${after?'after':'before'}-product.png`),fullPage:false});
  await scroll.evaluate(node=>{node.scrollTop=node.scrollHeight;});
  await expect.poll(()=>scroll.evaluate(node=>node.scrollTop)).toBeGreaterThan(0);
  await page.screenshot({path:info.outputPath(`${flow}-deep-${after?'after':'before'}-product.png`),fullPage:false});
  if(after){
    const top=panel.getByRole('button',{name:'Go to top',exact:true}),previous=panel.getByRole('button',{name:'Previous recipe',exact:true});
    await expect(top).toBeEnabled();
    expect(await top.evaluate(node=>node.nextElementSibling?.getAttribute('data-cooking-action'))).toBe('previous');
    await activate(top);await expect.poll(()=>scroll.evaluate(node=>node.scrollTop)).toBe(0);
    await expect(title).toHaveText(flow==='frozen'?'Example 1':'Example 0');
    const controlStyle=(node:Element)=>{
      const style=getComputedStyle(node),svg=node.querySelector('svg')!,icon=getComputedStyle(svg);
      return{className:node.className,width:style.width,height:style.height,padding:style.padding,
        iconClass:svg.getAttribute('class'),iconWidth:icon.width,iconHeight:icon.height,stroke:icon.stroke,strokeWidth:icon.strokeWidth,
        strokeLinecap:icon.strokeLinecap,strokeLinejoin:icon.strokeLinejoin,fill:icon.fill,color:icon.color};
    };
    const style=await top.evaluate(controlStyle),canonical=await previous.evaluate(controlStyle);
    expect(style).toEqual(canonical);
    expect(style.className).toBe('icon-button');expect(style.iconClass).toBe('toolbar-icon');
    const glyph=await top.locator('svg').evaluate(svg=>({
      groups:[...svg.querySelectorAll('g')].map(node=>node.getAttribute('transform')),
      paths:[...svg.querySelectorAll('path')].map(node=>({d:node.getAttribute('d'),transform:node.getAttribute('transform'),effect:node.getAttribute('vector-effect')}))
    }));
    expect(glyph.groups).toEqual(['translate(0 -3)','translate(0 3)']);
    expect(glyph.paths).toEqual(Array.from({length:2},()=>({d:'M15 6l-6 6 6 6',transform:'rotate(90 12 12)',effect:'non-scaling-stroke'})));
    for(const key of ['Enter','Space']){
      await scroll.evaluate(node=>{node.scrollTop=node.scrollHeight;});await top.focus();await top.press(key);
      await expect.poll(()=>scroll.evaluate(node=>node.scrollTop)).toBe(0);
    }
    await activate(panel.getByRole('button',{name:'Next recipe',exact:true}));
    if(flow==='cooking')await expect(title).toHaveText('Example 1');
    else await expect(panel.locator('[data-cooking-title]').last()).toBeInViewport();
    await activate(previous);
    if(flow==='cooking')await expect(title).toHaveText('Example 0');
    else await expect(title).toBeInViewport();
    await activate(panel.getByRole('button',{name:'Last recipe',exact:true}));
    if(flow==='cooking')await expect(title).toHaveText('Example 1');
    else await expect(panel.locator('[data-cooking-title]').last()).toBeInViewport();
    const selectedTitle=await title.innerText();
    await scroll.evaluate(node=>{node.scrollTop=node.scrollHeight;});
    await activate(top);await expect.poll(()=>scroll.evaluate(node=>node.scrollTop)).toBe(0);
    await expect(title).toHaveText(selectedTitle);
    await info.attach('top-control-canonical-style',{body:JSON.stringify({flow,style,canonical,glyph,selectedTitle,scrollSetup:'Programmatic real scroll surface; native control activation, not wheel/drag/real-phone acceptance.'}),contentType:'application/json'});
    await page.screenshot({path:info.outputPath(`${flow}-returned-top-product.png`),fullPage:false});
  }
  const current=await saved(page);expect(current.state.book).toEqual(before.state.book);expect(current.history).toEqual(before.history);
  preserved();
});
