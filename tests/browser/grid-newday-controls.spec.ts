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
  const dialog=page.getByRole('dialog',{name:'New day settings',exact:true}),cards=dialog.locator('[data-log-card]'),add=dialog.locator('[data-new-day-add]');
  await tap(add);await tap(cards.nth(0).getByRole('button',{name:'Choose Food',exact:true}));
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
  await tap(add);await tap(cards.nth(1).getByRole('button',{name:'Choose Food',exact:true}));
  await tap(page.locator('.cell-dropdown').getByRole('tab',{name:'Meals',exact:true}));
  await tap(page.getByRole('option',{name:'Example breakfast',exact:true}));
  await expect(cards.nth(1).getByRole('textbox',{name:'Food',exact:true})).toHaveValue('Example breakfast');
  await expect(cards.nth(1).getByRole('textbox',{name:'Grams',exact:true})).toHaveCount(0);
  await tap(add);await tap(cards.nth(2).getByRole('button',{name:'Choose Food',exact:true}));
  await tap(page.getByRole('button',{name:'Custom',exact:true}));
  await expect(cards.nth(2).getByRole('checkbox',{name:'Raw',exact:true})).toBeVisible();
  await cards.nth(2).getByRole('textbox',{name:'Food',exact:true}).fill('Unchecked example');
  await cards.nth(2).getByRole('textbox',{name:'Food',exact:true}).press('Tab');
  await cards.nth(2).getByRole('checkbox',{name:'Raw',exact:true}).check();
  await tap(cards.nth(2).getByRole('button',{name:'Copy food',exact:true}));
  await tap(add);await tap(cards.nth(3).getByRole('button',{name:'Paste food',exact:true}));
  await expect(cards.nth(3).getByRole('textbox',{name:'Food',exact:true})).toHaveValue('Unchecked example');
  await expect(cards.nth(3).getByRole('checkbox',{name:'Raw',exact:true})).toBeChecked();
  await page.screenshot({path:test.info().outputPath('new-day-raw-clipboard.png'),fullPage:false});
  await tap(cards.nth(3).getByRole('button',{name:'Delete food',exact:true}));
  await cards.nth(2).getByRole('checkbox',{name:'Include food 3',exact:true}).uncheck();
  await tap(add);await tap(cards.nth(3).getByRole('button',{name:'Delete food',exact:true}));
  await expect(cards).toHaveCount(3);
  await tap(dialog.getByRole('button',{name:'Apply settings',exact:true}));
  await expect(dialog).not.toBeVisible();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const saved=await read();expect(saved.sheet.dayLogging!.foods!.map(food=>food.checked)).toEqual([true,true,false]);
  expect(saved.sheet.dayLogging!.foods![2].cells.raw?.value).toBe('true');
  await page.reload();await tap(page.getByRole('button',{name:'Grid review',exact:true}));await open();
  await expect(cards).toHaveCount(3);await expect(cards.nth(2).getByRole('checkbox',{name:'Raw',exact:true})).toBeChecked();await tap(add);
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
