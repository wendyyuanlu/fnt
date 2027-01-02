import {expect,test} from '@playwright/test';

test('seven-by-three Date-page paste replaces visible rows and appends copied cells atomically',async({page},testInfo)=>{
  const blocked:string[]=[],runtimeErrors:string[]=[];
  page.on('pageerror',error=>runtimeErrors.push(error.message));
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==new URL(testInfo.project.use.baseURL!).origin||route.request().method()!=='GET'||/\/(?:testing-workbook(?:-version)?\.json|backups(?:\/|$)|originals(?:\/|$)|\.git(?:\/|$))/i.test(url.pathname)){
      blocked.push(url.pathname);await route.abort();return;
    }
    await route.continue();
  });
  await page.addInitScript(prefix=>{
    const open=indexedDB.open.bind(indexedDB);
    indexedDB.open=(name,version)=>open(prefix+name,version);
  },`fnt-date-paste-${testInfo.project.name}-`);
  await page.goto('/');
  try{await expect(page.locator('#save-state')).toContainText(/^Saved/);}
  catch(error){await testInfo.attach('startup-diagnostics',{body:JSON.stringify({blocked,runtimeErrors}),contentType:'application/json'});throw error;}
  const fixture=await page.evaluate(async()=>{
    const storage='/src/storage.ts',model='/src/model.ts',dates='/src/dates.ts';
    const {Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
    const {uid,key,setInput}=await import(/* @vite-ignore */model) as typeof import('../../src/model');
    const {excelDate}=await import(/* @vite-ignore */dates) as typeof import('../../src/dates');
    const store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find(s=>s.name==='Notebook')!,today=excelDate(2026,11,25),visibleRows=[14,2,12,4,10,6,8];
      if(today===undefined)throw Error('Invalid synthetic clipboard fixture date.');
      const table={id:uid(),name:'Master',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,15).map(row=>row.id),columns:['Date','isDay','Entry','Weight','Extra','Double'].map((name,i)=>({id:uid(),name,column:s.columns[i].id}))};
      state.book.tables.push(table);
      s.pagination={mode:'calendar',days:90,table:table.id,column:table.columns[0].id};
      table.columns.forEach(column=>s.cells[key(table.header,column.column)]={value:column.name});
      for(let r=1;r<=14;r++){
        s.cells[key(s.rows[r].id,s.columns[0].id)]={value:today-(r%2?200:6-visibleRows.indexOf(r)),format:{number:'date'}};
        s.cells[key(s.rows[r].id,s.columns[1].id)]={value:false};
        s.cells[key(s.rows[r].id,s.columns[2].id)]={value:`original-${r}`};
        s.cells[key(s.rows[r].id,s.columns[3].id)]={value:100+r};
        s.cells[key(s.rows[r].id,s.columns[4].id)]={value:200+r};
        setInput(state.book,s,s.rows[r].id,s.columns[5].id,`=D${r+1}*2`);
      }
      await store.save(state.book,state.version,'Synthetic mapped clipboard regression');
      return{sheet:s.id,table:table.id,rows:s.rows.map(row=>row.id),columns:s.columns.map(column=>column.id),visibleRows};
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Notebook',exact:true}).click();
  await expect(page.locator('[data-action="date-range"]')).toBeVisible();
  const cell=(r:number,c=2)=>page.locator(`td[data-r="${r}"][data-c="${c}"]`);
  const expectUncovered=async(r:number)=>{
    await expect(cell(r)).toBeInViewport({ratio:.5});
    expect(await cell(r).evaluate(el=>{
      const box=el.getBoundingClientRect(),x=Math.min(innerWidth-1,Math.max(0,box.left+box.width/2));
      return el.contains(document.elementFromPoint(x,box.top+box.height/2));
    })).toBe(true);
  };
  await expect(cell(fixture.visibleRows[0])).toHaveText('original-14');await expect(cell(1)).toHaveCount(0);
  const read=()=>page.evaluate(async fixture=>{
    const storage='/src/storage.ts',formula='/src/formula.ts';
    const {Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
    const {Engine}=await import(/* @vite-ignore */formula) as typeof import('../../src/formula');
    const store=await Store.open();
    try{
      const book=(await store.load())!.book,s=book.sheets.find(s=>s.id===fixture.sheet)!,table=book.tables.find(table=>table.id===fixture.table)!,engine=new Engine(book);
      return{cells:s.cells,rows:s.rows,groups:s.groups,table,values:fixture.rows.map(row=>fixture.columns.map(column=>engine.cell(s.id,row,column)))};
    }finally{store.close();}
  },fixture);
  const paste=async(text:string)=>{
    await page.locator('#grid-scroll').evaluate((grid,text)=>{
      grid.focus();const data=new DataTransfer();data.setData('text/plain',text);
      grid.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));
    },text);
    await expect(page.locator('#save-state')).toContainText(/^Saved/);
  };
  const values=Array.from({length:7},(_,i)=>[`new-food-${i}`,String(i+1),i===2?`=D${fixture.visibleRows[i]+1}*3`:String(i+10)]),text=values.map(row=>row.join('\t')).join('\n'),before=await read();
  await cell(fixture.visibleRows[0]).click();await paste(text);
  if(testInfo.project.metadata.phase==='before'){
    await expect(page.locator('#error')).toContainText('Use One page to paste multiple rows.');
    expect(await read()).toEqual(before);
    await page.screenshot({path:testInfo.outputPath('mapped-paste-before.png')});
    return;
  }
  await expect(cell(fixture.visibleRows[0])).toHaveText('new-food-0');await expect(cell(fixture.visibleRows[6])).toHaveText('new-food-6');
  const replaced=await read();
  for(let i=0;i<7;i++){
    const r=fixture.visibleRows[i];
    expect(replaced.values[r].slice(2,6)).toEqual([`new-food-${i}`,i+1,i===2?9:i+10,(i+1)*2]);
    await expect(cell(r)).toHaveText(`new-food-${i}`);
    for(let c=0;c<6;c++)if(c<2||c===5)expect(replaced.cells[`${fixture.rows[r]}:${fixture.columns[c]}`]).toEqual(before.cells[`${fixture.rows[r]}:${fixture.columns[c]}`]);
    for(let c=0;c<6;c++)expect(replaced.cells[`${fixture.rows[r-1]}:${fixture.columns[c]}`]).toEqual(before.cells[`${fixture.rows[r-1]}:${fixture.columns[c]}`]);
  }
  for(const r of fixture.visibleRows)await expectUncovered(r);
  await page.screenshot({path:testInfo.outputPath('mapped-paste-replaced.png')});
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect.poll(read).toEqual(before);
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect.poll(read).toEqual(replaced);
  await cell(fixture.visibleRows[0]).click();await cell(fixture.visibleRows[6],4).click({modifiers:['Shift']});
  await page.getByRole('button',{name:'Copy',exact:true}).click();
  await cell(15).click();await page.getByRole('button',{name:'Paste',exact:true}).click();
  await expect(cell(15)).toHaveText('new-food-0');await expect(cell(21)).toHaveText('new-food-6');
  for(let i=0;i<7;i++)await expectUncovered(15+i);
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const appended=await read();expect(appended.table.rows).toHaveLength(21);
  for(let i=0;i<7;i++)expect(appended.values[15+i].slice(2,6)).toEqual([`new-food-${i}`,i+1,i===2?9:i+10,(i+1)*2]);
  await cell(0).click();await paste(text);
  await expect(page.locator('#error')).toContainText('Rename table headers explicitly.');
  expect(await read()).toEqual(appended);
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect.poll(read).toEqual(replaced);
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect.poll(read).toEqual(appended);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect(await read()).toEqual(appended);
  const undated=page.locator('[data-action="unassigned-date-rows"]');
  if(await undated.isVisible())await undated.click();
  await expect(page.locator('[data-action="date-range"]')).toHaveText('Undated');
  for(let i=0;i<7;i++){
    await expect(cell(15+i)).toHaveText(`new-food-${i}`);
    await expectUncovered(15+i);
  }
  expect(await read()).toEqual(appended);
  await page.screenshot({path:testInfo.outputPath('mapped-paste-after.png')});
  await testInfo.attach('mapped-paste-data',{body:JSON.stringify({before,replaced,appended,blocked}),contentType:'application/json'});
});

test('date text and summary chevrons remain centered on older pages with saved row heights',async({page},testInfo)=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const before=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts'),{Store}=await load('storage'),{uid,key}=await load('model'),{excelDate}=await load('dates'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find((s:{name:string})=>s.name==='Notebook')!,latest=excelDate(2026,11,25);
      while(s.rows.length<202)s.rows.push({id:uid()});
      const table={id:uid(),name:'Master',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,201).map((r:{id:string})=>r.id),columns:['Date','isDay','Entry','Weight'].map((name,i)=>({id:uid(),name,column:s.columns[i].id}))};
      state.book.tables.push(table);s.columns[0].width=160;
      table.columns.forEach((c:{name:string;column:string})=>s.cells[key(table.header,c.column)]={value:c.name});
      for(let i=0;i<100;i++){
        const r=i*2+1;
        s.rows[r].height=[27.75,41.25,54.75,68.25][i%4];
        s.cells[key(s.rows[r].id,s.columns[0].id)]={value:latest-99+i,format:{number:'date'}};
        s.cells[key(s.rows[r].id,s.columns[1].id)]={value:true};
        s.cells[key(s.rows[r+1].id,s.columns[2].id)]={value:'Synthetic detail'};
        s.groups.push({id:uid(),axis:'row',kind:'summary',members:s.rows.slice(r,r+2).map((r:{id:string})=>r.id),collapsed:false});
      }
      await store.save(state.book,state.version,'Synthetic older date-page centering');return{rows:s.rows,cells:s.cells,groups:s.groups,table};
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Notebook',exact:true}).click();
  for(const [label,row] of [['newest',21],['older',1]] as const){
    if(label==='older')await page.locator('[data-action="next"]').click();
    await page.locator('[data-action="top"]').click();
    const td=page.locator(`td[data-r="${row}"][data-c="0"]`);
    await expect(td).toBeVisible();
    await page.screenshot({path:testInfo.outputPath(label+'-page.png')});
    const offsets=await td.evaluate(td=>{
      const bounds=td.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(td.querySelector('.cell-value')!);
      const text=range.getBoundingClientRect(),button=td.querySelector('.summary-chevron')!.getBoundingClientRect();
      return{date:text.top+text.height/2-bounds.top-bounds.height/2,chevron:button.top+button.height/2-bounds.top-bounds.height/2};
    });
    expect(Math.abs(offsets.date)).toBeLessThanOrEqual(1);expect(Math.abs(offsets.chevron)).toBeLessThanOrEqual(1);
  }
  const after=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path),store=await Store.open();
    try{const state=(await store.load())!,s=state.book.sheets.find((s:{name:string})=>s.name==='Notebook')!;return{rows:s.rows.slice(0,202),cells:s.cells,groups:s.groups,table:state.book.tables.find((t:{name:string})=>t.name==='Master')};}finally{store.close();}
  });
  expect(after).toEqual(before);
});

test('date pages are chronological with compact navigation, in-page Top/Bottom and calendar jumps without changing records',async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const fixture=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts'),{Store}=await load('storage'),{uid,key}=await load('model'),{excelDate,excelDateText,displayExcelDate}=await load('dates'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find((s:{name:string})=>s.name==='Notebook')!,latest=excelDate(2026,11,25);
      while(s.rows.length<602)s.rows.push({id:uid()});
      const table={id:uid(),name:'Master',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,601).map((r:{id:string})=>r.id),columns:['Date','isDay','Entry'].map((name,i)=>({id:uid(),name,column:s.columns[i].id}))};
      state.book.tables.push(table);
      table.columns.forEach((c:{name:string;column:string})=>s.cells[key(table.header,c.column)]={value:c.name});
      for(let i=0;i<200;i++){
        const r=i*3+1,offset=199-i;
        s.cells[key(s.rows[r].id,s.columns[0].id)]={value:latest-offset,format:{number:'date'}};
        s.cells[key(s.rows[r].id,s.columns[1].id)]={value:true};
        s.cells[key(s.rows[r].id,s.columns[2].id)]={value:'Day '+offset};
        for(let j=1;j<=2;j++){s.cells[key(s.rows[r+j].id,s.columns[2].id)]={value:'Detail '+offset+'.'+j};s.cells[key(s.rows[r+j].id,s.columns[0].id)]={formula:{kind:'ref',sheet:s.id,row:s.rows[r].id,column:s.columns[0].id,absRow:false,absCol:false},format:{number:'date'}};}
        s.groups.push({id:uid(),axis:'row',kind:'summary',members:s.rows.slice(r,r+3).map((r:{id:string})=>r.id),collapsed:false});
      }
      await store.save(state.book,state.version,'Synthetic calendar pagination');
      return{book:state.book.id,sheet:s.id,cells:s.cells,rows:s.rows,groups:s.groups,table,date:excelDateText(latest-199),range:displayExcelDate(latest-89)+'–'+displayExcelDate(latest)};
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Notebook',exact:true}).click();
  const range=page.locator('[data-action="date-range"]'),grid=page.locator('#grid-scroll'),cell=(r:number)=>page.locator(`td[data-r="${r}"][data-c="2"]`);
  await expect(range).toHaveText(fixture.range);
  const footerHeight=(await page.locator('.grid-footer').boundingBox())!.height;
  await expect(cell(600)).toHaveText('Detail 0.2');
  const expectLanding=async(end:number)=>{
    await expect(page.locator(`tr[data-row="${end}"]`)).toBeVisible();
    const visible=await grid.evaluate((el,end)=>{
      const box=el.getBoundingClientRect(),bottom=box.top+el.clientTop+el.clientHeight;
      return [...el.querySelectorAll<HTMLElement>('tr[data-row]')].filter(row=>Number(row.dataset.row)>end&&row.getBoundingClientRect().top>=box.top&&row.getBoundingClientRect().bottom<=bottom+.5).map(row=>Number(row.dataset.row));
    },end);
    expect(visible).toEqual([601,602]);
  };
  await expectLanding(600);
  await page.locator('[data-row-select="600"]').hover();await page.locator('[data-move-row="600"]').click();
  await page.locator('[data-row-select="598"]').hover();await page.locator('[data-insert-row="599"]').first().click();
  await expect(cell(599)).toHaveText('Detail 0.2');await expect(cell(600)).toHaveText('Detail 0.1');
  await expect(range).toHaveText(fixture.range);await expect(page.locator('#error')).toBeHidden();
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(600)).toHaveText('Detail 0.2');
  await page.locator('[data-row-select="598"] .row-index').click();await page.getByRole('button',{name:'Move to top',exact:true}).click();
  await expect(cell(1)).toHaveText('Day 0');await expect(range).toHaveText(fixture.range);await expect(page.locator('#error')).toBeHidden();
  await page.getByRole('button',{name:'Undo',exact:true}).click();await page.locator('[data-action="bottom"]').click();await expect(cell(598)).toHaveText('Day 0');
  await page.locator('[data-row-select="600"] .row-index').click();await page.getByRole('button',{name:'Cut',exact:true}).click();
  await page.locator('[data-row-select="599"] .row-index').click();await page.getByRole('button',{name:'Paste',exact:true}).click();
  await expect(cell(599)).toHaveText('Detail 0.2');await expect(page.locator('#error')).toBeHidden();
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(600)).toHaveText('Detail 0.2');
  await expect(page.locator('#row-jump')).toHaveCount(0);await expect(page.locator('.navigator [data-action="page-settings"]')).toHaveCount(0);
  await expect(page.locator('#quantity-diagnostic')).toHaveCount(0);await expect(page.getByRole('button',{name:'Oldest',exact:true})).toHaveCount(0);
  await expect(page.locator('[data-action="quick-add"],[data-action="browse"]')).toHaveCount(0);
  for(const icon of await page.locator('.navigator .navigation-icon').all()){await expect(icon).toHaveCSS('width','14px');await expect(icon).toHaveCSS('height','14px');await expect(icon).toHaveAttribute('stroke-width','1');}
  for(const action of ['newest-date-page','prev','next']){const button=page.locator(`.navigator [data-action="${action}"]`);await expect(button).toHaveCSS('width','22px');await expect(button).toHaveCSS('height','22px');await expect(button).toHaveCSS('border-radius','0px');}
  await expect(page.locator('.navigator-divider')).toHaveCount(0);await expect(page.locator('[data-action="page-mode"] .date-pages-icon')).toHaveCount(1);
  await expect(page.getByRole('button',{name:'Notebook',exact:true})).toHaveCSS('border-radius','10px');
  await expect(page.getByRole('button',{name:'Ingredients',exact:true})).toHaveCSS('border-radius','7px');
  expect(await page.locator('.navigator').innerText()).not.toContain('Page 1');
  await page.locator('[data-action="bottom"]').click();await expect(cell(600)).toHaveText('Detail 0.2');
  expect(await grid.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  await expect(range).toHaveText(fixture.range);
  await page.locator('[data-action="top"]').click();await expect.poll(()=>grid.evaluate(el=>el.scrollTop)).toBe(0);
  await expect(cell(331)).toHaveText('Day 89');
  await expect(range).toHaveText(fixture.range);
  await page.locator('[data-action="next"]').click();await expect(cell(61)).toHaveText('Day 179');
  await page.locator('[data-action="bottom"]').click();await expect(cell(330)).toHaveText('Detail 90.2');
  await expectLanding(330);
  await page.locator('[data-action="top"]').click();await expect(cell(61)).toHaveText('Day 179');
  await range.click();await expect(page.getByRole('group',{name:'Date page picker',exact:true})).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.locator('#date-page-jump').fill(fixture.date!);
  await expect(cell(1)).toHaveText('Day 199');await expect(page.locator('[data-action="next"]')).toBeDisabled();
  await page.locator('[data-action="newest-date-page"]').click();await expect(range).toHaveText(fixture.range);await expectLanding(600);
  await page.locator('[data-action="top"]').click();await page.locator('[data-action="newest-date-page"]').click();await expectLanding(600);
  await page.locator('[data-action="page-mode"]').click();await expect(page.locator('#page-display')).toHaveValue('calendar');
  await expect(range).toHaveText(fixture.range);
  await page.locator('#page-days').fill('30');await page.getByRole('button',{name:'Apply page settings',exact:true}).click();
  await page.locator('[data-action="top"]').click();
  await expect(cell(511)).toHaveText('Day 29');
  await page.locator('[data-action="undo"]').click();await page.locator('[data-action="top"]').click();await expect(cell(331)).toHaveText('Day 89');
  await page.locator('[data-action="redo"]').click();await page.locator('[data-action="top"]').click();await expect(cell(511)).toHaveText('Day 29');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const saved=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path),store=await Store.open();
    try{const state=(await store.load())!;return{sheet:state.book.sheets.find((s:{name:string})=>s.name==='Notebook'),table:state.book.tables.find((t:{name:string})=>t.name==='Master')};}finally{store.close();}
  });
  expect(saved.sheet.cells).toEqual(fixture.cells);expect(saved.sheet.rows.slice(0,fixture.rows.length)).toEqual(fixture.rows);expect(saved.sheet.rows).toHaveLength(621);expect(saved.sheet.rows.slice(601).every((row:object)=>Object.keys(row).length===1)).toBe(true);expect(saved.sheet.groups).toEqual(fixture.groups);expect(saved.table).toEqual(fixture.table);
  expect(saved.sheet.pagination.days).toBe(30);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.reload();await expect(page.getByRole('button',{name:'Notebook',exact:true})).toHaveClass(/current/);await expect(cell(511)).toHaveText('Day 29');
  await page.locator('[data-action="page-mode"]').click();await page.locator('#page-display').selectOption('one');await page.getByRole('button',{name:'Apply page settings',exact:true}).click();await expect(page.locator('#row-jump')).toHaveCount(0);await expect(range).toHaveCount(0);
  await expect(page.locator('[data-action="page-mode"] .one-page-icon')).toHaveCount(1);await expect(page.locator('[data-action="page-mode"] .date-pages-icon')).toHaveCount(0);
  expect(await page.locator('.navigator [data-action="top"]').evaluate(el=>el.nextElementSibling?.getAttribute('data-action'))).toBe('bottom');
  expect((await page.locator('.grid-footer').boundingBox())!.height).toBe(footerHeight);
  await expect(page.locator('.navigator button')).toHaveText(['One page','Top','Bottom']);
  await expect(page.locator('.navigator input,.navigator [data-action="prev"],.navigator [data-action="next"]')).toHaveCount(0);
  await expect(page.locator('#save-state')).toContainText(/^Saved/);await page.reload();await expect(page.locator('#row-jump')).toHaveCount(0);
  await page.locator('[data-action="bottom"]').click();await expectLanding(600);
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();await page.getByRole('button',{name:'Notebook',exact:true}).click();await expectLanding(600);
  await page.reload();await expectLanding(600);
  await grid.evaluate(el=>{el.scrollTop-=150;});
  await expect.poll(()=>page.evaluate(({book,sheet})=>JSON.parse(sessionStorage.getItem(`fnt-sheet-view:${book}:${sheet}`)!).atBottom,fixture)).toBe(false);
  const up=await grid.evaluate(el=>el.scrollTop);
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();await page.getByRole('button',{name:'Notebook',exact:true}).click();await expect.poll(()=>grid.evaluate(el=>el.scrollTop)).toBe(up);
  await page.reload();await expect.poll(()=>grid.evaluate(el=>el.scrollTop)).toBe(up);
  await page.locator('[data-action="top"]').click();await expect.poll(()=>grid.evaluate(el=>el.scrollTop)).toBe(0);
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();await page.getByRole('button',{name:'Notebook',exact:true}).click();await expect.poll(()=>grid.evaluate(el=>el.scrollTop)).toBe(0);
  await page.reload();await expect.poll(()=>grid.evaluate(el=>el.scrollTop)).toBe(0);
  await page.locator('[data-action="page-mode"]').click();await page.locator('#page-display').selectOption('calendar');await page.getByRole('button',{name:'Apply page settings',exact:true}).click();
  await page.locator('[data-action="next"]').click();await page.locator('[data-action="top"]').click();const olderRange=await range.innerText();
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();await page.getByRole('button',{name:'Notebook',exact:true}).click();await expect(range).toHaveText(olderRange);await expect.poll(()=>grid.evaluate(el=>el.scrollTop)).toBe(0);
  await page.reload();await expect(range).toHaveText(olderRange);await expect.poll(()=>grid.evaluate(el=>el.scrollTop)).toBe(0);
});
test('fresh sheets start unlocked while explicit per-sheet locks and selected tabs survive navigation and reload',async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const toggle=page.getByRole('button',{name:'Table-constrained header selection',exact:true});
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  const first=(await page.locator('.sheet-tab.current').innerText()).trim();
  await toggle.click();await expect(toggle).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();await expect(toggle).toHaveAttribute('aria-pressed','false');
  await page.getByRole('button',{name:first,exact:true}).click();await expect(toggle).toHaveAttribute('aria-pressed','true');
  await page.reload();await expect(toggle).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'Notebook',exact:true}).click();await expect(toggle).toHaveAttribute('aria-pressed','false');
  await page.reload();await expect(page.getByRole('button',{name:'Notebook',exact:true})).toHaveClass(/current/);await expect(toggle).toHaveAttribute('aria-pressed','false');
});
