import {expect,test} from '@playwright/test';

for(const collapsed of [false,true])test(`Characterizes persisted ${collapsed?'collapsed-range':'expanded'} food visibility without private data`,async({page,baseURL},testInfo)=>{
  const errors:string[]=[],outside:string[]=[],payload:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    const prototype=Object.getPrototypeOf(navigator),descriptor=Object.getOwnPropertyDescriptor(prototype,'serviceWorker');
    if(!descriptor?.configurable||!Reflect.deleteProperty(prototype,'serviceWorker')||'serviceWorker'in navigator)throw Error('Could not establish the explicit no-Service-Worker fixture.');
  });
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==baseURL){outside.push(url.href);await route.abort();return;}
    if(url.pathname.split('/').at(-1)?.startsWith('testing-workbook')){payload.push(url.pathname);await route.abort();return;}
    if(url.pathname==='/__meal-master-fixture'){await route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic visibility fixture</title>'});return;}
    await route.continue();
  });
  await page.goto('/__meal-master-fixture');
  const fixture=await page.evaluate(async collapsed=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {blankSheet,createDemo,key,setInput,uid}=await load('model') as typeof import('../../src/model');
    const {masterLogging}=await load('day-logging') as typeof import('../../src/day-logging');
    const {mealLogConfig}=await load('meal-log') as typeof import('../../src/meal-log');
    const {excelDate}=await load('dates') as typeof import('../../src/dates');
    const store=await Store.open();
    try{
      if(await store.load())throw Error('The synthetic context must be empty.');
      const book=createDemo(),sheet=blankSheet('Master',31,15);
      book.id=uid();book.title='Synthetic persisted visibility';book.sheets.push(sheet);
      const table={id:uid(),name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,10).map(row=>row.id),
        columns:['Date','Weight','isDay','Food','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Amount (g)','Amount','Unit'].map((name,i)=>({id:uid(),name,column:sheet.columns[i].id}))};
      book.tables.push(table);
      for(const field of table.columns)setInput(book,sheet,table.header,field.column,field.name);
      for(const [header,end,date]of [[1,2,17],[3,5,18],[6,9,19]] as const){
        setInput(book,sheet,sheet.rows[header].id,table.columns[1].column,'x');
        setInput(book,sheet,sheet.rows[header].id,table.columns[0].column,String(excelDate(2026,11,date)));
        sheet.groups.push({id:uid(),axis:'row',kind:'summary',members:sheet.rows.slice(header,end+1).map(row=>row.id),collapsed:false,label:'Synthetic day'});
        for(let index=header;index<=end;index++){
          const row=sheet.rows[index].id;
          setInput(book,sheet,row,table.columns[2].column,'=[@Weight]<>""');
          if(index===header)continue;
          sheet.cells[key(row,table.columns[0].column)]={formula:{kind:'ref',sheet:sheet.id,row:sheet.rows[header].id,column:table.columns[0].column,absRow:true,absCol:true}};
          setInput(book,sheet,row,table.columns[3].column,'Invented food '+index);
          setInput(book,sheet,row,table.columns[4].column,String(index*10));
        }
      }
      const extras=[5,8,9];
      sheet.groups.push({id:'synthetic-range',axis:'row',kind:'range',members:extras.map(index=>sheet.rows[index].id),collapsed,label:'Explicit synthetic hidden foods'});
      sheet.outlineView={tree:true,plainGroupHints:false};
      sheet.dayLogging={...masterLogging(book,sheet).config,nextDate:excelDate(2026,11,20)!};
      sheet.mealLog=mealLogConfig(book,sheet);
      await store.save(book,0,'Synthetic visibility fixture');
      sessionStorage.setItem('fnt-current-sheet',sheet.id);
      return{sheet:sheet.id,table:table.id,extras};
    }finally{store.close();}
  },collapsed);
  const read=()=>page.evaluate(async id=>{
    const module='/src/storage.ts';
    const {Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage');
    const store=await Store.open();
    try{const state=(await store.load())!,sheet=state.book.sheets.find(sheet=>sheet.id===id)!;return{cells:sheet.cells,rows:sheet.rows,table:state.book.tables.find(table=>table.sheet===id),groups:sheet.groups,mealLog:sheet.mealLog};}
    finally{store.close();}
  },fixture.sheet);
  await page.goto('/fnt/');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.getByRole('button',{name:'Jump to top',exact:true}).click();
  for(const row of fixture.extras)await expect(page.locator(`#grid-scroll td[data-r="${row}"][data-c="3"]`)).toHaveCount(collapsed?0:1);
  const before=await read();
  expect(before.groups.find(group=>group.id==='synthetic-range')!.collapsed).toBe(collapsed);
  await page.locator('#meal-log').click();
  await expect(page.locator('.meal-log-panel')).toBeVisible();
  for(const row of fixture.extras)await expect(page.locator(`#grid-scroll td[data-r="${row}"][data-c="3"]`)).toHaveCount(1);
  await expect.poll(async()=>(await read()).groups.find(group=>group.id==='synthetic-range')!.collapsed).toBe(false);
  const after=await read();
  expect(after.cells).toEqual(before.cells);expect(after.rows).toEqual(before.rows);expect(after.table).toEqual(before.table);
  expect(after.mealLog).toEqual(before.mealLog);
  expect(errors).toEqual([]);expect(outside).toEqual([]);expect(payload).toEqual([]);
  await testInfo.attach('Synthetic visibility characterization',{body:JSON.stringify({scope:'Conditional reproduction, not the cause of the user screenshots or a repaired product claim.',fixture,collapsed,before,after,errors,outside,payload}),contentType:'application/json'});
});
