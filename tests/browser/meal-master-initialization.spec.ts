import {expect,test} from '@playwright/test';
import type {Workbook} from '../../src/model';

for(const operation of ['day','food'] as const)test(`Creates an empty ${operation} without another food's nutrition`,async({page,baseURL,isMobile},testInfo)=>{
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
    if(url.pathname==='/__empty-food-fixture'){await route.fulfill({contentType:'text/html',body:'<!doctype html><title>Synthetic empty food fixture</title>'});return;}
    await route.continue();
  });
  await page.goto('/__empty-food-fixture');
  const fixture=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {blankSheet,key,setInput,uid}=await load('model') as typeof import('../../src/model');
    const {masterLogging}=await load('day-logging') as typeof import('../../src/day-logging');
    const {mapMealFields,mealLogConfig}=await load('meal-log') as typeof import('../../src/meal-log');
    const {ingredientConsumptionCalculations}=await load('ingredient-calculation') as typeof import('../../src/ingredient-calculation');
    const {defaultHeaderFormula}=await load('meal-block') as typeof import('../../src/meal-block');
    const {excelDate}=await load('dates') as typeof import('../../src/dates');
    const sheet=blankSheet('Master',40,15),source=blankSheet('Ingredients',4,12);
    const table={id:uid(),name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,3).map(row=>row.id),
      columns:['Date','Weight','isDay','Food','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Amount (g)','Amount','Unit'].map((name,i)=>({id:uid(),name,column:sheet.columns[i].id}))};
    const ingredients={id:uid(),name:'Ingredients',sheet:source.id,header:source.rows[0].id,rows:[source.rows[1].id],
      columns:['Ingredients','Calories (kcal)','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Serving (g)','Conversion Amount','Conversion Unit'].map((name,i)=>({id:uid(),name,column:source.columns[i].id}))};
    const book:Workbook={schema:1,id:uid(),title:'Synthetic empty food initialization',revision:0,sheets:[sheet,source],tables:[table,ingredients],names:[],pickerSources:{}};
    for(const [owner,page]of [[table,sheet],[ingredients,source]] as const)for(const field of owner.columns)setInput(book,page,owner.header,field.column,field.name);
    ['Invented seasoning','60','4','0','8','4','1400','100','100','g'].forEach((value,i)=>setInput(book,source,ingredients.rows[0],source.columns[i].id,value));
    const [header,food]=table.rows;
    setInput(book,sheet,header,table.columns[1].column,'x');
    setInput(book,sheet,header,table.columns[0].column,String(excelDate(2026,11,19)));
    setInput(book,sheet,header,table.columns[2].column,'TRUE');setInput(book,sheet,food,table.columns[2].column,'FALSE');
    sheet.cells[key(food,table.columns[3].column)]={binding:{table:ingredients.id,row:ingredients.rows[0],column:ingredients.columns[0].id}};
    setInput(book,sheet,food,table.columns[10].column,'50');
    const fields=(owner:typeof table,ingredient=false)=>new Map(Object.entries(mapMealFields(owner,ingredient)).map(([field,id])=>[field,owner.columns.find(column=>column.id===id)!.column]));
    const target=fields(table),generated=ingredientConsumptionCalculations({sheet:sheet.id,row:food,fields:target},{sheet:source.id,row:ingredients.rows[0],fields:fields(ingredients,true)});
    for(const [field,formula]of generated.nutrition){
      const column=target.get(field)!;sheet.cells[key(food,column)]={formula};
      setInput(book,sheet,header,column,defaultHeaderFormula(book,table,table.columns.find(field=>field.column===column)!.id,{marker:table.columns[2].id,boolean:true}));
    }
    sheet.groups.push({id:uid(),axis:'row',kind:'summary',members:[header,food],collapsed:false,label:'Day details'});
    sheet.dayLogging={...masterLogging(book,sheet).config,nextDate:excelDate(2026,11,20)!};sheet.mealLog=mealLogConfig(book,sheet);
    const store=await Store.open();
    try{if(await store.load())throw Error('The synthetic context must be empty.');await store.save(book,0,'Synthetic linked donor');}
    finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',sheet.id);
    return{sheet:sheet.id,source:source.id,table:table.id,header,food};
  });
  const read=()=>page.evaluate(async fixture=>{
    const storage='/src/storage.ts',formula='/src/formula.ts',model='/src/model.ts',logging='/src/day-logging.ts';
    const {Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
    const {Engine,scalar}=await import(/* @vite-ignore */formula) as typeof import('../../src/formula');
    const {getCell}=await import(/* @vite-ignore */model) as typeof import('../../src/model');
    const {masterDayBlocks}=await import(/* @vite-ignore */logging) as typeof import('../../src/day-logging');
    const store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,sheet=book.sheets.find(sheet=>sheet.id===fixture.sheet)!,table=book.tables.find(table=>table.id===fixture.table)!,engine=new Engine(book);
      return{
        rows:table.rows.map(id=>({id,index:sheet.rows.findIndex(row=>row.id===id),values:table.columns.slice(4,10).map(column=>scalar(engine.cell(sheet.id,id,column.column)))})),
        blocks:masterDayBlocks(book,sheet).map(block=>({header:block.header,rows:block.rows,isDay:block.isDay})),
        donor:JSON.parse(JSON.stringify(table.columns.slice(4,13).map(column=>getCell(sheet,fixture.food,column.column)))),
        sourceCells:book.sheets.find(sheet=>sheet.id===fixture.source)!.cells,
      };
    }finally{store.close();}
  },fixture);
  await page.goto('/fnt/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await expect(page.locator('#error')).toBeHidden();
  const before=await read();expect(before.rows.find(row=>row.id===fixture.food)!.values).toEqual([30,2,0,4,2,700]);
  const action=operation==='day'?page.locator('#new-day'):page.locator('.meal-log-panel [data-log-add]');
  if(operation==='food'){
    if(isMobile)await page.locator('#meal-log').tap();else await page.locator('#meal-log').click();
    await expect(page.locator('.meal-log-panel')).toBeVisible();
  }
  if(isMobile)await action.tap();else await action.click();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await expect.poll(async()=>(await read()).rows.length).toBe(before.rows.length+(operation==='day'?2:1));
  const after=await read(),created=after.rows.filter(row=>!before.rows.some(previous=>previous.id===row.id));
  expect(new Set(after.rows.map(row=>row.id)).size).toBe(after.rows.length);
  const newFood=created.find(row=>!after.blocks.some(block=>block.isDay&&block.header===row.id))!;
  expect(newFood.values).toEqual([null,null,null,null,null,null]);
  if(operation==='day')expect(created.find(row=>row!==newFood)!.values).toEqual([0,0,0,0,0,0]);
  expect(after.donor).toEqual(before.donor);expect(after.sourceCells).toEqual(before.sourceCells);
  for(let column=4;column<10;column++)await expect(page.locator(`#grid-scroll td[data-r="${newFood.index}"][data-c="${column}"] .cell-display`)).toHaveText('');
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const reloaded=await read();expect(reloaded.rows).toEqual(after.rows);expect(reloaded.donor).toEqual(before.donor);expect(reloaded.sourceCells).toEqual(before.sourceCells);
  await expect(page.locator('#error')).toBeHidden();
  expect(errors).toEqual([]);expect(outside).toEqual([]);expect(payload).toEqual([]);
  await testInfo.attach('Synthetic empty food initialization',{body:JSON.stringify({operation,fixture,before,after,reloaded,errors,outside,payload,scope:'Compiled UI plus durable synthetic state; no native Service Worker or physical-device claim.'}),contentType:'application/json'});
});
