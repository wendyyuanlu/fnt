import {expect,test} from './public-corrections';

test('Exercise settings retain checked defaults and private edits and copy the exact added-date value with native history',async({page,isMobile})=>{
  await page.clock.setFixedTime(new Date('2026-12-19T12:00:00Z'));
  await page.context().addInitScript(()=>{
    const open=indexedDB.open.bind(indexedDB),remove=indexedDB.deleteDatabase.bind(indexedDB),name=(value:string)=>'fnt-exercise-8b25ce03-'+value;
    Object.defineProperty(indexedDB,'open',{value:(value:string,version?:number)=>open(name(value),version)});
    Object.defineProperty(indexedDB,'deleteDatabase',{value:(value:string)=>remove(name(value))});
  });
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const identity=await page.evaluate(async()=>{
    const model='/src/model.ts',storage='/src/storage.ts',logging='/src/day-logging.ts',dates='/src/dates.ts';
    const [{blankSheet,setInput},{Store},{masterLogging},{excelDate}]=await Promise.all([
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */logging) as Promise<typeof import('../../src/day-logging')>,
      import(/* @vite-ignore */dates) as Promise<typeof import('../../src/dates')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,sheet=blankSheet('Exercise review',12,5),book=state.book;
      book.sheets=[sheet];book.tables=[];book.names=[];book.pickerSources={};
      const table={id:'exercise-master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,4).map(row=>row.id),columns:['Date','isDay','Weight','Food','Exercise'].map((name,i)=>({id:'exercise-field-'+i,name,column:sheet.columns[i].id}))};
      book.tables.push(table);
      for(const field of table.columns)setInput(book,sheet,table.header,field.column,field.name);
      for(let i=1;i<=3;i++){
        setInput(book,sheet,sheet.rows[i].id,table.columns[0].column,String(excelDate(2026,11,20)));
        setInput(book,sheet,sheet.rows[i].id,table.columns[1].column,i===1?'TRUE':'FALSE');
      }
      setInput(book,sheet,sheet.rows[1].id,table.columns[2].column,'x');
      setInput(book,sheet,sheet.rows[1].id,table.columns[4].column,"'Bike\n30 min");
      setInput(book,sheet,sheet.rows[2].id,table.columns[3].column,'Apple');
      sheet.dayLogging={...masterLogging(book,sheet).config,nextDate:excelDate(2026,11,22)!};
      await store.save(book,state.version,'Disposable Exercise review');
      return{sheet:sheet.id,source:sheet.rows[1].id,exercise:table.columns[4].column};
    }finally{store.close();}
  });
  const snapshot=()=>page.evaluate(async id=>{
    const storage='/src/storage.ts',logging='/src/day-logging.ts';
    const [{Store},{masterDayBlocks}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */logging) as Promise<typeof import('../../src/day-logging')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,sheet=state.book.sheets.find(sheet=>sheet.id===id)!;
      return{settings:sheet.dayLogging!,cells:sheet.cells,blocks:masterDayBlocks(state.book,sheet).map(block=>({header:block.header,date:block.date})),rows:sheet.rows,groups:sheet.groups};
    }finally{store.close();}
  },identity.sheet);
  const tap=async(locator:import('@playwright/test').Locator)=>{if(isMobile)await locator.tap();else await locator.click();};
  const open=async()=>{await tap(page.locator('.day-create summary'));await tap(page.locator('#date-settings'));};
  const apply=async()=>{await tap(page.getByRole('button',{name:'Apply settings',exact:true}));await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.locator('#save-state')).toContainText(/^Saved/);};
  await page.reload();await tap(page.getByRole('button',{name:'Exercise review',exact:true}));await open();
  if(test.info().project.metadata.phase==='before'){
    await expect(page.locator('#logging-pull-exercise')).toHaveCount(0);
    await page.screenshot({path:test.info().outputPath('exercise-before.png'),fullPage:false});
    return;
  }
  await expect(page.locator('#logging-pull-exercise')).toBeChecked();await expect(page.locator('#logging-exercise-days')).toHaveValue('4');
  await expect(page.locator('#logging-exercise-days')).toHaveAttribute('data-field-variant','underline');
  await expect(page.getByText('The date advances only when a real day is created.',{exact:false})).toHaveCount(0);
  const presentation=await page.locator('#logging-exercise-days').evaluate(input=>{
    const field=input.getBoundingClientRect(),checkbox=document.querySelector('#logging-pull-exercise')!.getBoundingClientRect(),dialog=input.closest('dialog')!.getBoundingClientRect(),style=getComputedStyle(input);
    return{sameLine:Math.abs(field.top+field.height/2-checkbox.top-checkbox.height/2)<3,inside:field.right<=dialog.right,top:style.borderTopColor,left:style.borderLeftColor,right:style.borderRightColor,background:style.backgroundColor};
  });
  expect(presentation).toEqual({sameLine:true,inside:true,top:'rgba(0, 0, 0, 0)',left:'rgba(0, 0, 0, 0)',right:'rgba(0, 0, 0, 0)',background:'rgba(0, 0, 0, 0)'});
  await page.screenshot({path:test.info().outputPath('exercise-defaults-after.png'),fullPage:false});
  const original=await snapshot();
  await page.locator('#logging-exercise-days').fill('3');await tap(page.locator('#logging-pull-exercise'));await expect(page.locator('#logging-exercise-days')).toBeDisabled();await apply();
  const unchecked=await snapshot();expect(unchecked.settings).toEqual({...original.settings,pullExercise:false,exerciseDaysAgo:3});
  await tap(page.getByRole('button',{name:'Undo',exact:true}));await expect(page.locator('#save-state')).toContainText(/^Saved/);expect(await snapshot()).toEqual(original);
  await tap(page.getByRole('button',{name:'Redo',exact:true}));await expect(page.locator('#save-state')).toContainText(/^Saved/);expect(await snapshot()).toEqual(unchecked);
  await page.reload();await open();await expect(page.locator('#logging-pull-exercise')).not.toBeChecked();await expect(page.locator('#logging-exercise-days')).toHaveValue('3');
  await tap(page.locator('#logging-pull-exercise'));await page.locator('#logging-exercise-days').fill('1.5');await tap(page.getByRole('button',{name:'Apply settings',exact:true}));
  await expect(page.getByRole('dialog')).toBeVisible();expect(await snapshot()).toEqual(unchecked);
  await page.locator('#logging-exercise-days').fill('2');await apply();
  const settings=await snapshot();expect(settings.settings).toEqual({...original.settings,pullExercise:true,exerciseDaysAgo:2});
  await open();await expect(page.locator('#logging-exercise-days')).toHaveValue('2');await tap(page.getByRole('button',{name:'Close dialog',exact:true}));
  await tap(page.locator('#new-day'));await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const after=await snapshot(),created=after.blocks.find(block=>!settings.blocks.some(old=>old.header===block.header))!;
  expect(created.date).toBe(original.settings.nextDate);expect(after.settings.nextDate).toBe(original.settings.nextDate!+1);
  expect(after.cells[created.header+':'+identity.exercise]).toMatchObject({value:'Bike\n30 min'});
  expect(after.cells[created.header+':'+identity.exercise].formula).toBeUndefined();expect(after.cells[created.header+':'+identity.exercise].binding).toBeUndefined();
  for(const block of original.blocks)expect(after.blocks.find(next=>next.header===block.header)).toEqual(block);
  await page.screenshot({path:test.info().outputPath('exercise-copied-after.png'),fullPage:false});
  await tap(page.getByRole('button',{name:'Undo',exact:true}));await expect(page.locator('#save-state')).toContainText(/^Saved/);expect(await snapshot()).toEqual(settings);
  await tap(page.getByRole('button',{name:'Redo',exact:true}));await expect(page.locator('#save-state')).toContainText(/^Saved/);expect(await snapshot()).toEqual(after);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);expect(await snapshot()).toEqual(after);
});

test('explicit Forward Reset opts into today floor while manual and backward choices cancel it',async({page})=>{
  await page.clock.setFixedTime(new Date('2026-11-23T12:00:00Z'));
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const identity=await page.evaluate(async()=>{
    const model='/src/model.ts',storage='/src/storage.ts',logging='/src/day-logging.ts',dates='/src/dates.ts';
    const [{blankSheet,setInput},{Store},{masterLogging},{excelDate}]=await Promise.all([
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */logging) as Promise<typeof import('../../src/day-logging')>,
      import(/* @vite-ignore */dates) as Promise<typeof import('../../src/dates')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,sheet=blankSheet('Forward intent',12,4),book=state.book;
      book.sheets=[sheet];book.tables=[];book.names=[];book.pickerSources={};
      const table={id:'forward-master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,3).map(row=>row.id),columns:['Date','isDay','Weight','Food'].map((name,i)=>({id:'forward-field-'+i,name,column:sheet.columns[i].id}))};
      book.tables.push(table);
      for(const field of table.columns)setInput(book,sheet,table.header,field.column,field.name);
      setInput(book,sheet,table.rows[0],table.columns[0].column,String(excelDate(2026,11,20)));
      setInput(book,sheet,table.rows[0],table.columns[1].column,'TRUE');setInput(book,sheet,table.rows[0],table.columns[2].column,'x');
      setInput(book,sheet,table.rows[1],table.columns[1].column,'FALSE');
      sheet.dayLogging={...masterLogging(book,sheet).config,nextDate:excelDate(2026,11,22)!};
      await store.save(book,state.version,'Disposable Forward Reset intent');return{sheet:sheet.id};
    }finally{store.close();}
  });
  const read=()=>page.evaluate(async id=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book.sheets.find(sheet=>sheet.id===id)!.dayLogging!;}finally{store.close();}
  },identity.sheet);
  const open=async()=>{await page.locator('.day-create summary').click();await page.locator('#date-settings').click();};
  const apply=async()=>{await page.getByRole('button',{name:'Apply settings',exact:true}).click();await expect(page.locator('#save-state')).toContainText(/^Saved/);};
  await page.reload();await page.getByRole('button',{name:'Forward intent',exact:true}).click();
  const original=await read();
  await open();await page.locator('#logging-reset').check();await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  expect(await read()).toEqual(original);
  await open();await expect(page.getByText('In Forward, Reset to today + Apply',{exact:false})).toHaveCount(0);
  await page.locator('#logging-reset').check();await apply();expect((await read()).todayFloor).toBe(true);
  await page.clock.setFixedTime(new Date('2026-11-25T12:00:00Z'));await page.reload();
  await open();await expect(page.locator('#logging-date')).toHaveValue('2026-11-25');await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  await page.locator('#new-day').click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const advanced=await read();expect(advanced.todayFloor).toBe(true);
  await open();await expect(page.locator('#logging-date')).toHaveValue('2026-11-26');
  await page.locator('#logging-date').fill('2026-11-26');await apply();expect((await read()).todayFloor).toBeUndefined();
  await open();await page.locator('#logging-reset').check();await apply();
  await open();await page.locator('#logging-direction').selectOption('backward');await page.locator('#logging-direction').selectOption('forward');await apply();
  expect((await read()).todayFloor).toBeUndefined();
});

test('New day inherits the Date column presentation and preserves native history',async({page,context,baseURL})=>{
  if(!baseURL)throw Error('Date-format regression requires its isolated local origin.');
  const origin=new URL(baseURL).origin,corrected=test.info().project.metadata.phase!=='before';
  await context.addInitScript(()=>{
    const prefix='fnt-r59-date-format-',name=(value:string)=>value.startsWith(prefix)?value:prefix+value,open=indexedDB.open.bind(indexedDB),remove=indexedDB.deleteDatabase.bind(indexedDB);
    Object.defineProperty(indexedDB,'open',{value:(value:string,version?:number)=>open(name(value),version)});
    Object.defineProperty(indexedDB,'deleteDatabase',{value:(value:string)=>remove(name(value))});
  });
  await context.route('**/*',route=>{
    const request=route.request(),url=new URL(request.url());
    return url.origin===origin&&request.method()==='GET'&&!/\/(?:testing-workbook(?:-version)?\.json|backups(?:\/|$)|originals(?:\/|$)|\.git(?:\/|$))/i.test(url.pathname)?route.continue():route.abort();
  });
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const identity=await page.evaluate(async()=>{
    const model='/src/model.ts',storage='/src/storage.ts',logging='/src/day-logging.ts',dates='/src/dates.ts';
    const [{blankSheet,key,setInput},{Store},{masterLogging},{excelDate}]=await Promise.all([
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */logging) as Promise<typeof import('../../src/day-logging')>,
      import(/* @vite-ignore */dates) as Promise<typeof import('../../src/dates')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,sheet=blankSheet('Date formats',14,7),cursor=excelDate(2026,11,22)!;
      const book:import('../../src/model').Workbook={schema:1,id:state.book.id,title:'Date formats',revision:state.book.revision,sheets:[sheet],tables:[],names:[],pickerSources:{},catalogMigrations:state.book.catalogMigrations};
      const table={id:'date-format-master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,4).map(row=>row.id),columns:['Date','isDay','Weight','Food','Calories','Notes'].map((name,i)=>({id:'date-format-'+i,name,column:sheet.columns[i].id}))};
      book.tables.push(table);
      for(const field of table.columns)setInput(book,sheet,table.header,field.column,field.name);
      for(let r=1;r<=3;r++){
        setInput(book,sheet,sheet.rows[r].id,table.columns[1].column,'=[@Weight]<>""');
        setInput(book,sheet,sheet.rows[r].id,table.columns[0].column,r===1?String(excelDate(2026,11,20)):'=A2');
        sheet.cells[key(sheet.rows[r].id,table.columns[0].column)].format={number:'date-weekday'};
      }
      setInput(book,sheet,sheet.rows[1].id,table.columns[2].column,'x');
      setInput(book,sheet,sheet.rows[2].id,table.columns[3].column,'Apple');
      setInput(book,sheet,sheet.rows[3].id,table.columns[3].column,'Pear');
      sheet.cells[key(sheet.rows[1].id,table.columns[0].column)].format={number:'general'};
      setInput(book,sheet,sheet.rows[0].id,sheet.columns[6].id,'Weekday reference');
      setInput(book,sheet,sheet.rows[1].id,sheet.columns[6].id,String(cursor));
      sheet.cells[key(sheet.rows[1].id,sheet.columns[6].id)].format={number:'date-weekday'};
      sheet.dayLogging={...masterLogging(book,sheet).config,nextDate:cursor};
      await store.save(book,state.version,'Disposable Date-format regression');
      return{sheet:sheet.id,table:table.id,date:table.columns[0].column,cursor,referenceRow:sheet.rows[1].id};
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Date formats',exact:true}).click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const snapshot=()=>page.evaluate(async identity=>{
    const storage='/src/storage.ts',logging='/src/day-logging.ts';
    const [{Store},{masterDayBlocks}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */logging) as Promise<typeof import('../../src/day-logging')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,sheet=state.book.sheets.find(sheet=>sheet.id===identity.sheet)!,table=state.book.tables.find(table=>table.id===identity.table)!;
      return{rows:sheet.rows,cells:sheet.cells,table,groups:sheet.groups,dayLogging:sheet.dayLogging,blocks:masterDayBlocks(state.book,sheet).map(block=>({header:block.header,date:block.date}))};
    }finally{store.close();}
  },identity);
  const before=await snapshot();
  await page.locator('#new-day').click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await expect.poll(async()=>(await snapshot()).table.rows.length).toBeGreaterThan(before.table.rows.length);
  const after=await snapshot(),created=after.blocks.find(block=>!before.blocks.some(previous=>previous.header===block.header))!;
  expect(created.date).toBe(identity.cursor);expect(after.dayLogging?.nextDate).toBe(identity.cursor+1);
  for(const block of before.blocks)expect(after.blocks.find(current=>current.header===block.header)?.date).toBe(block.date);
  const sourceKey=identity.referenceRow+':'+identity.date,targetKey=created.header+':'+identity.date;
  expect(after.cells[sourceKey].format).toEqual(before.cells[sourceKey].format);
  expect(after.cells[targetKey].format?.number).toBe(corrected?'date-weekday':'date');
  const dateCell=page.locator(`td[data-r="${after.rows.findIndex(row=>row.id===created.header)}"][data-c="0"]`),reference=page.locator(`td[data-r="${after.rows.findIndex(row=>row.id===identity.referenceRow)}"][data-c="6"]`);
  await expect(dateCell).toBeInViewport();
  const uncovered=await dateCell.evaluate(cell=>{const box=cell.getBoundingClientRect();return cell.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2));});
  expect(uncovered).toBe(corrected);
  const rendered={actual:(await dateCell.innerText()).trim(),reference:(await reference.innerText()).trim(),uncovered,qualification:corrected?'Unassisted New-day header exposed.':'Original default landing covers this header; text readback is not visible-format evidence.'};
  if(corrected)expect(rendered.actual).toBe(rendered.reference);else expect(rendered.actual).not.toBe(rendered.reference);
  await page.screenshot({path:test.info().outputPath(`r59-${corrected?'after':'before'}-new-day.png`)});
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const undone=await snapshot();expect(undone).toEqual(before);
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const redone=await snapshot();expect(redone).toEqual(after);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);expect(await snapshot()).toEqual(after);
  await test.info().attach('r59-native-original-states',{body:JSON.stringify({phase:corrected?'after':'before',identity,rendered,before,after,undone,redone},null,2),contentType:'application/json'});
});

for(const mode of ['adjacent','fault'] as const)test(`Master Ingredients dropdown ${mode} reports the attempted row and preserves transaction data`,async({page,isMobile})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  const identity=await page.evaluate(async mode=>{
    const model='/src/model.ts',storage='/src/storage.ts',logging='/src/day-logging.ts';
    const {blankSheet,key,setInput}=await import(/* @vite-ignore */model) as typeof import('../../src/model'),{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),{masterLogging}=await import(/* @vite-ignore */logging) as typeof import('../../src/day-logging'),store=await Store.open();
    try{
      const state=(await store.load())!,sheet=blankSheet('Dropdown Master',40,4),source=blankSheet('Invented options',2,1);
      const book:import('../../src/model').Workbook={schema:1,id:state.book.id,title:'Master dropdown review',revision:state.book.revision,sheets:[sheet,source],tables:[],names:[],pickerSources:{},catalogMigrations:state.book.catalogMigrations};
      const table={id:'boundary-master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,3).map(row=>row.id),columns:['Date','isDay','Weight','Ingredients'].map((name,i)=>({id:'boundary-field-'+i,name,column:sheet.columns[i].id}))};
      const options={id:'boundary-options',name:'Options',sheet:source.id,header:source.rows[0].id,rows:[source.rows[1].id],columns:[{id:'option-label',name:'Food',column:source.columns[0].id}]};
      book.tables.push(table,options);
      for(const field of table.columns)setInput(book,sheet,table.header,field.column,field.name);
      setInput(book,source,options.header,options.columns[0].column,'Food');setInput(book,source,options.rows[0],options.columns[0].column,'Invented apple');
      const [header,donor]=table.rows;
      setInput(book,sheet,header,table.columns[1].column,'=(Master[@[Weight]]<>"")');setInput(book,sheet,header,table.columns[2].column,'70.5');setInput(book,sheet,header,table.columns[0].column,'=DATE(2026,12,1)');
      setInput(book,sheet,donor,table.columns[1].column,mode==='adjacent'?'=(Master[@[Weight]]<>"")':'=IF([@Ingredients]="",FALSE,1/0)');
      sheet.cells[key(donor,table.columns[0].column)]={formula:{kind:'ref',sheet:sheet.id,row:header,column:table.columns[0].column,absRow:true,absCol:true},dayDateTable:table.id};
      sheet.dayLogging=masterLogging(book,sheet).config;
      sheet.validations.push({id:'boundary-validation',sheet:sheet.id,rows:[donor],columns:[table.columns[3].column],source:JSON.stringify({kind:'structured',table:options.id,columns:[options.columns[0].id],mode:'data'}),extendRows:true});
      await store.save(book,state.version,'Disposable dropdown regression');return{sheet:sheet.id};
    }finally{store.close();}
  },mode);
  await page.reload();await page.getByRole('button',{name:'Dropdown Master',exact:true}).click();
  const snapshot=()=>page.evaluate(async({sheet:id})=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!,sheet=state.book.sheets.find(sheet=>sheet.id===id)!,table=state.book.tables.find(table=>table.sheet===id)!;return{rows:sheet.rows,tableRows:table.rows,cells:sheet.cells,validations:sheet.validations,dayLogging:sheet.dayLogging};}finally{store.close();}
  },identity);
  const before=await snapshot(),target=page.locator('td[data-r="3"][data-c="3"]');
  await target.scrollIntoViewIfNeeded();if(isMobile)await target.tap();else await target.click();
  await page.locator('.cell-dropdown').getByRole('option',{name:'Invented apple',exact:true}).click();
  if(mode==='fault'){
    await expect(page.getByText('The dropdown choice was not applied.',{exact:false})).toBeVisible();
    await expect(page.getByText("A Master day marker has an error at 'Dropdown Master'!B4: #DIV/0!.",{exact:false})).toBeVisible();
    expect(await snapshot()).toEqual(before);
  }else{
    await expect(target).toHaveText('Invented apple');await expect(page.locator('#save-state')).toContainText('Saved');
    const after=await snapshot();expect(after.rows).toEqual(before.rows);expect(after.tableRows).toHaveLength(3);
    for(const [address,value]of Object.entries(before.cells))expect(after.cells[address]).toEqual(value);
    await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(page.locator('#save-state')).toContainText('Saved');expect(await snapshot()).toEqual(before);
    await page.getByRole('button',{name:'Redo',exact:true}).click();await expect(page.locator('#save-state')).toContainText('Saved');expect(await snapshot()).toEqual(after);
    await page.reload();await expect(target).toHaveText('Invented apple');expect(await snapshot()).toEqual(after);
  }
  await page.screenshot({path:test.info().outputPath(`master-ingredients-${mode}.png`)});
});

test('Food preserves an already visible row and reveals distant additions below sticky headers',async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',model='/src/model.ts',logging='/src/day-logging.ts';
    const {Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),{uid,setInput}=await import(/* @vite-ignore */model) as typeof import('../../src/model'),{masterLogging}=await import(/* @vite-ignore */logging) as typeof import('../../src/day-logging'),store=await Store.open();
    try{
      const state=(await store.load())!,sheet=state.book.sheets.find(s=>s.name==='Notebook')!;
      while(sheet.rows.length<130)sheet.rows.push({id:uid()});
      sheet.cells={};sheet.groups=[];
      const table={id:uid(),name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,91).map(row=>row.id),
        columns:['Date','isDay','Weight','Food','Calories'].map((name,i)=>({id:uid(),name,column:sheet.columns[i].id}))};
      state.book.tables.push(table);
      for(const [i,field]of table.columns.entries())setInput(state.book,sheet,table.header,field.column,field.name);
      for(let i=1;i<=90;i++){
        setInput(state.book,sheet,sheet.rows[i].id,table.columns[0].column,'=DATE(2026,11,25)');
        setInput(state.book,sheet,sheet.rows[i].id,table.columns[1].column,i===1?'TRUE':'FALSE');
        if(i===1)setInput(state.book,sheet,sheet.rows[i].id,table.columns[2].column,'x');
        else setInput(state.book,sheet,sheet.rows[i].id,table.columns[3].column,'Invented food');
      }
      sheet.dayLogging=masterLogging(state.book,sheet).config;
      await store.save(state.book,state.version,'Invented Food visibility');
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Notebook',exact:true}).click();
  await page.locator('td[data-r="90"][data-c="3"]').click();
  const before=await page.locator('#grid-scroll').evaluate(el=>el.scrollTop);
  await page.locator('#add-food').click();
  await expect(page.locator('td[data-r="91"][data-c="3"]')).toHaveClass(/active/);
  expect(await page.locator('#grid-scroll').evaluate(el=>el.scrollTop)).toBeCloseTo(before,0);
  const visible=()=>page.evaluate(()=>{
    const cell=document.querySelector('.grid td.active')!.getBoundingClientRect(),grid=document.querySelector('#grid-scroll')!.getBoundingClientRect();
    const headers=[...document.querySelectorAll('.grid thead,.sticky-table-header')].map(el=>el.getBoundingClientRect()).filter(rect=>rect.width>0&&rect.height>0&&rect.bottom>grid.top&&rect.top<grid.bottom);
    return cell.top>=Math.max(grid.top,...headers.map(rect=>rect.bottom))-1&&cell.bottom<=grid.bottom+1;
  });
  expect(await visible()).toBe(true);
  await page.locator('[data-action="top"]').click();await page.locator('td[data-r="1"][data-c="2"]').click();
  await page.locator('#add-food').click();
  await expect(page.locator('td[data-r="92"][data-c="3"]')).toHaveClass(/active/);
  await expect.poll(visible).toBe(true);
});

test('Master-only logging controls preserve settings drafts, create real and undated days, and undo chronological date corrections',async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const fixture=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts'),{Store}=await load('storage'),{uid,setInput}=await load('model'),{masterLogging}=await load('day-logging'),{excelDate,excelDateText}=await load('dates'),{defaultHeaderFormula}=await load('meal-block'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find((s:{name:string})=>s.name==='Notebook')!;
      while(s.rows.length<9)s.rows.push({id:uid()});
      const table={id:uid(),name:'Master',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,7).map((row:{id:string})=>row.id),columns:['Date','isDay','Weight','Food','Calories','Notes'].map((name,i)=>({id:uid(),name,column:s.columns[i].id,formulaDefault:i===4?'=IF([@Food]="",0,5)':undefined}))};
      state.book.tables.push(table);const input=(r:number,c:number,value:string)=>setInput(state.book,s,s.rows[r].id,s.columns[c].id,value);
      table.columns.forEach((field:{name:string},i:number)=>input(0,i,field.name));
      for(let r=1;r<=6;r++)input(r,1,'=[@Weight]<>""');
      input(1,2,'x');input(4,2,'(Tues)');input(1,0,'=DATE(2026,11,20)');
      for(const [r,formula]of [[2,'=A2'],[3,'=A3'],[4,'=A4+1'],[5,'=A5'],[6,'=A6']] as const)input(r,0,formula);
      for(const r of [1,4]){input(r,4,defaultHeaderFormula(state.book,table,table.columns[4].id));s.groups.push({id:uid(),axis:'row',kind:'summary',members:s.rows.slice(r,r+3).map((row:{id:string})=>row.id),collapsed:false,label:'Invented day'});}
      for(const r of [2,3,5,6]){input(r,3,'Invented food '+r);input(r,4,String(r*10));}
      input(2,5,'Keep this invented note');
      s.dayLogging={...masterLogging(state.book,s).config,nextDate:excelDate(2026,11,22)};
      await store.save(state.book,state.version,'Synthetic day logging');
      return{sheet:s.id,table:table.id,cursor:excelDateText(s.dayLogging.nextDate)};
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Notebook',exact:true}).click();
  const controls=page.getByRole('navigation',{name:'Master logging',exact:true});
  await expect(controls).toBeVisible();expect(await controls.locator('#meal-log,#new-day,#add-food,#date-settings').allTextContents()).toEqual(['Meal log','+ Day','New day settings','+ Food']);
  const toolbar=(await page.locator('.toolbar').boundingBox())!,subtoolbar=(await controls.boundingBox())!,grid=(await page.locator('.grid-shell').boundingBox())!;
  expect(subtoolbar.y).toBeGreaterThanOrEqual(toolbar.y+toolbar.height-1);
  expect(subtoolbar.x).toBeCloseTo(grid.x,0);expect(subtoolbar.width).toBeCloseTo(grid.width,0);
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();await expect(controls).toHaveCount(0);
  await page.getByRole('button',{name:'Notebook',exact:true}).click();
  await page.locator('.day-create summary').click();await page.locator('#date-settings').click();await expect(page.locator('#logging-date')).toHaveValue(fixture.cursor!);
  await page.locator('#logging-direction').selectOption('backward');await page.locator('#logging-reset').check();
  const today=await page.evaluate(()=>{const now=new Date();return`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;});
  await expect(page.locator('#logging-date')).toHaveValue(today);await expect(page.locator('#logging-direction')).toHaveValue('backward');
  expect(await page.locator('#logging-date').evaluate(el=>el.parentElement?.nextElementSibling?.querySelector('input')?.id)).toBe('logging-reset');
  await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  await page.locator('.day-create summary').click();await page.locator('#date-settings').click();await expect(page.locator('#logging-date')).toHaveValue(fixture.cursor!);await expect(page.locator('#logging-reset')).not.toBeChecked();
  await page.locator('#logging-date').fill('2026-11-19');await page.locator('#logging-direction').selectOption('backward');
  await page.getByRole('button',{name:'Apply settings',exact:true}).click();await page.locator('#new-day').click();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const read=()=>page.evaluate(async({sheet})=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts'),{Store}=await load('storage'),{masterDayBlocks,masterLogging}=await load('day-logging'),{Engine,scalar}=await load('formula'),{excelDateText}=await load('dates'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find((s:{id:string})=>s.id===sheet)!,context=masterLogging(state.book,s),engine=new Engine(state.book);
      return{cursor:excelDateText(s.dayLogging.nextDate),direction:s.dayLogging.direction,blocks:masterDayBlocks(state.book,s).map((block:{header:string;rows:string[];date:number})=>({...block,index:s.rows.findIndex((row:{id:string})=>row.id===block.header),date:excelDateText(block.date),label:scalar(engine.cell(s.id,block.header,context.label.column)),total:scalar(engine.cell(s.id,block.header,context.table.columns[4].column))})),groups:s.groups};
    }finally{store.close();}
  },fixture);
  let saved=await read();expect(saved.cursor).toBe('2026-11-18');expect(saved.direction).toBe('backward');expect(saved.blocks[0].date).toBe('2026-11-19');expect(saved.blocks[0].total).toBe(0);
  const real=saved.blocks[0].header;
  await page.locator('.day-create summary').click();await page.getByRole('button',{name:'New hypothetical day',exact:true}).click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);await expect(page.locator('#save-state')).toContainText(/^Saved/);
  saved=await read();expect(saved.cursor).toBe('2026-11-18');const hypothetical=saved.blocks.at(-1)!;expect(hypothetical.date).toBeUndefined();expect(hypothetical.label).toBe('Hypothetical');
  await page.locator('#add-food').click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  saved=await read();expect(saved.cursor).toBe('2026-11-18');expect(saved.blocks.at(-1)!.rows).toHaveLength(3);
  await page.locator('[data-action="newest-date-page"]').click();await page.locator('[data-action="top"]').click();
  const realBlock=saved.blocks.find((block:{header:string})=>block.header===real)!;
  await page.locator(`td[data-r="${realBlock.index}"][data-c="0"]`).click();await page.locator('#formula').fill('2026-11-24');await page.locator('#formula').press('Enter');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);saved=await read();
  expect(saved.blocks.at(-2)!.header).toBe(real);expect(saved.blocks.at(-2)!.date).toBe('2026-11-24');expect(saved.blocks.at(-1)!.header).toBe(hypothetical.header);expect(saved.cursor).toBe('2026-11-18');
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  saved=await read();expect(saved.blocks[0].header).toBe(real);expect(saved.blocks[0].date).toBe('2026-11-19');
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.reload();saved=await read();expect(saved.blocks.at(-2)!.date).toBe('2026-11-24');expect(saved.cursor).toBe('2026-11-18');
  await page.locator('[data-action="newest-date-page"]').click();await page.locator('[data-action="top"]').click();
  const source=saved.blocks[0],target=saved.blocks.find((block:{header:string})=>block.header===real)!;
  await page.locator(`td[data-r="${source.index}"][data-c="0"]`).click();
  await page.getByRole('button',{name:'Copy',exact:true}).click();
  await page.locator(`td[data-r="${target.index}"][data-c="0"]`).click();
  await page.getByRole('button',{name:'Paste',exact:true}).click();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  saved=await read();const pasted=saved.blocks.find((block:{header:string})=>block.header===real)!;
  expect(pasted.date).toBe(source.date);expect(saved.cursor).toBe('2026-11-18');
  await expect(page.locator(`td[data-r="${pasted.index}"][data-c="0"]`)).toHaveClass(/selected/);
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  saved=await read();expect(saved.blocks.find((block:{header:string})=>block.header===real)!.date).toBe('2026-11-24');
  await expect(page.locator('#error')).toBeHidden();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
