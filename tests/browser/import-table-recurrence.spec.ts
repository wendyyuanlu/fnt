import {expect,test,type Locator,type Page,type TestInfo} from '@playwright/test';
import {existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import type {Workbook} from '../../src/model';
import type {} from './converter-polish';

for(const action of ['close','back'] as const)for(const failure of ['rejected','pending','replaced'] as const)test(`${failure} durable save retains guarded panel ${action}`,async({page})=>{
  await page.goto('/tests/browser/converter-polish.html?embedded=1');
  await page.waitForFunction(()=>!!window.converterPolish);
  const result=await page.evaluate(async({action,failure})=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
    const {Engine}=await load('formula') as typeof import('../../src/formula');
    const book=window.converterPolish.read().book,errors:string[]=[];
    let leaves=0,finishSave:()=>void=()=>{};
    const deferred=new Promise<void>(resolve=>{finishSave=resolve;});
    const leave=()=>{leaves++;panel.dispose();panel.element.remove();};
    const panel=mountNutritionPanel({
      book:()=>book,engine:()=>new Engine(book),sourceVersion:()=>0,
      converter:{book:()=>book,state:()=>book.foodCapture!.converter,change:async()=>{},apply:async()=>{},error:error=>errors.push(String(error))},
      write:(_label,_paths,change)=>{change();return true;},days:()=>true,checkNew:()=>{},generate:async()=>{},
      flush:()=>failure==='rejected'?Promise.reject(Error('Injected durable storage failure')):deferred,reset:()=>{},back:leave,close:leave,
      exportNames:()=>{},importNames:async()=>{},versions:()=>{},saveNames:async()=>{},error:error=>errors.push(String(error)),
    });
    document.body.append(panel.element);panel.refresh();
    const input=panel.element.querySelector<HTMLTextAreaElement>('[data-freeform-lines="ingredients"]')!;
    input.value='Retained importer recovery input';input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:input.value}));
    panel.element.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)!.click();
    if(failure==='replaced')panel.deactivate();
    await new Promise(resolve=>setTimeout(resolve,0));
    const immediate=leaves;finishSave();await new Promise(resolve=>setTimeout(resolve,0));
    const result={immediate,leaves,errors,inputs:book.foodCapture!.freeform};panel.dispose();panel.element.remove();return result;
  },{action,failure});
  if(failure==='rejected')expect(result.errors).toContain('Error: Injected durable storage failure');
  else if(failure==='pending')expect(result.errors).toEqual([]);
  else expect(result.errors.some(error=>error.includes('nutrition panel changed'))).toBe(true);
  expect(result.immediate).toBe(failure==='replaced'?0:1);expect(result.leaves).toBe(failure==='replaced'?0:1);
  expect(JSON.stringify(result.inputs)).toContain('Retained importer recovery input');
});

type Flow='master'|'ingredients';
const sheetIds={master:'0c694c40-7c27-45fe-919e-6934569e637c',ingredients:'a55e480b-7e34-4093-93cf-6cf7753d1966'} as const;
const tableIds={master:'4114d69a-a975-4330-aa23-e3d850649d87',ingredients:'cadd8db0-1546-448f-919b-63ee16dc7a53'} as const;
async function selectSheet(page:Page,flow:Flow,press:(control:Locator)=>Promise<void>){
  const tab=page.locator(`[data-sheet="${sheetIds[flow]}"]`);
  if(!await tab.isVisible())await press(tab.locator('xpath=ancestor::*[contains(@class,"sheet-tab-group")]').locator('[data-sheet-group]'));
  await press(tab);
}
async function committedFixture(page:Page,info:TestInfo,flow:Flow){
  await page.goto('/');
  await expect(page.locator('.grid')).toBeVisible();
  const seeded=await page.evaluate(async flow=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {decompressArchive}=await load('archive') as typeof import('../../src/archive');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const bytes=await(await fetch('/fnt-data.json')).arrayBuffer();
    const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
    if(hash!=='8e1ebd8d4458261c4bed097d8591dec2751dd413f499f712191baf439af68799')throw Error('Committed workbook bytes changed.');
    const envelope=JSON.parse(new TextDecoder().decode(bytes));
    const snapshot=decompressArchive(envelope.payload) as {book:Workbook};
    const store=await Store.open();
    try{
      const current=(await store.load())!;
      await store.save(snapshot.book,current.version,'Isolated committed importer reproduction',false,undefined,{undoHistory:{undo:[],redo:[]}});
      const data=flow==='master'?snapshot.book.foodCapture!:snapshot.book.foodCapture!.ingredientNutrition!;
      return{identity:{id:snapshot.book.id,revision:snapshot.book.revision},raw:data.converter!.standalone!.raw};
    }finally{store.close();}
  },flow);
  expect(seeded.identity).toEqual({id:'d787cc7a-24c1-44ef-bb05-e8bdc9017d49',revision:10045});
  const compiled=process.env.FNT_IMPORT_DIST;
  if(compiled){
    await page.context().route('http://127.0.0.1:57444/**',route=>{
      const relative=new URL(route.request().url()).pathname.slice(1)||'index.html';
      const parts=relative.split('/');
      if(parts.includes('..'))throw Error('Unexpected compiled asset path.');
      const file=join(compiled,...parts);
      return existsSync(file)&&statSync(file).isFile()?route.fulfill({path:file}):route.fallback();
    });
  }
  await page.reload();await page.locator('.grid').waitFor({state:'visible'});await expect(page.locator('.grid')).toBeVisible();
  const press=(control:Locator)=>info.project.use.hasTouch?control.tap():control.click();
  await selectSheet(page,flow,press);
  await press(page.getByRole('button',{name:'Import table',exact:true}));
  const panel=page.locator(`[data-nutrition-flow="${flow}"]`);
  await expect(panel).toBeVisible();
  const read=()=>panel.evaluate(element=>({
    addDisabled:element.querySelector<HTMLButtonElement>('[data-convert="apply"]')?.disabled,
    addTitle:element.querySelector<HTMLButtonElement>('[data-convert="apply"]')?.title,
    status:element.querySelector('[data-convert-status]')?.textContent,
    error:document.querySelector('#error')?.textContent,
    footer:[...element.querySelectorAll<HTMLButtonElement>('.capture-footer button')].filter(button=>!button.hidden).map(button=>({action:button.dataset.convert,text:button.textContent,disabled:button.disabled})),
  }));
  const add=panel.locator('[data-convert="apply"]');
  const apply=async()=>{
    await expect(add).toBeEnabled();await press(add);
    await panel.locator('.nutrition-converter[aria-busy="false"]').waitFor({state:'attached'});
    await expect(add).toHaveText('Added to table');
    expect((await read()).status).toBe('');
  };
  return{panel,seeded,read,add,apply,press};
}
async function stored(page:Page,flow:Flow){
  return page.evaluate(async flow=>{
    const path='/src/storage.ts';
    const {Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage');
    const store=await Store.open();
    try{
      const book=(await store.load())!.book,data=book.foodCapture!,current=flow==='master'?data:data.ingredientNutrition!;
      const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
      const {Engine,scalar}=await load('formula') as typeof import('../../src/formula');
      const {ingredientMapping}=await load('food-capture') as typeof import('../../src/food-capture');
      const {mealLogConfig}=await load('meal-log') as typeof import('../../src/meal-log');
      const engine=new Engine(book),ingredients=ingredientMapping(book);
      const matches=(entries:{target:{table:string;row:string};values:Record<string,string|undefined>}[])=>entries.every(entry=>{
        const table=book.tables.find(table=>table.id===entry.target.table),sheet=book.sheets.find(sheet=>sheet.id===table?.sheet);
        if(!table||!sheet||!table.rows.includes(entry.target.row))return false;
        const fields=entry.target.table===ingredients.table?ingredients.fields:entry.target.table===ids.master?mealLogConfig(book,sheet).fields:undefined;
        if(!fields)return false;
        return Object.entries(entry.values).every(([field,expected])=>{
          const id=Object.entries(fields).find(([name])=>name===field)?.[1],column=table.columns.find(column=>column.id===id);
          if(expected===undefined)return true;
          if(!column)return false;
          const actual=scalar(engine.cell(sheet.id,entry.target.row,column.column)),text=actual==null?'':String(actual);
          return text===expected||!!text.trim()&&!!expected.trim()&&Number(text)===Number(expected);
        });
      });
      const ids={master:'4114d69a-a975-4330-aa23-e3d850649d87',ingredients:'cadd8db0-1546-448f-919b-63ee16dc7a53'};
      return{
        rows:{master:book.tables.find(table=>table.id===ids.master)!.rows,ingredients:book.tables.find(table=>table.id===ids.ingredients)!.rows},
        receipts:(data.nutritionReceipts??[]).map(receipt=>({id:receipt.id,batch:receipt.batch,targets:receipt.entries.map(entry=>entry.target)})),
        imports:(data.nutritionImports??[]).map(receipt=>({id:receipt.id,operation:receipt.operation,targets:receipt.entries.map(entry=>entry.target)})),
        lastReceiptMatches:matches(data.nutritionReceipts?.at(-1)?.entries??[]),
        lastImportMatches:matches(data.nutritionImports?.at(-1)?.entries??[]),
        converter:current.converter,
      };
    }finally{store.close();}
  },flow);
}
async function leaveAndReturn(page:Page,flow:Flow,panel:Locator,press:(control:Locator)=>Promise<void>){
  await press(panel.getByRole('button',{name:'Close nutrition',exact:true}));await expect(panel).toBeHidden();
  await selectSheet(page,flow==='master'?'ingredients':'master',press);await selectSheet(page,flow,press);
  await press(page.getByRole('button',{name:'Import table',exact:true}));await expect(panel).toBeVisible();
}
test('committed tracked plan isolated performance and source conservation',async({page},info)=>{
  await page.goto('/');await expect(page.locator('.grid')).toBeVisible();
  const result=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {decompressArchive}=await load('archive') as typeof import('../../src/archive');
    const {nutritionResponseRequest}=await load('nutrition-requests') as typeof import('../../src/nutrition-requests');
    const {importTableReview}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const {prepareNutritionApply}=await load('nutrition-apply') as typeof import('../../src/nutrition-apply');
    const bytes=await(await fetch('/fnt-data.json')).arrayBuffer();
    const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
    if(hash!=='8e1ebd8d4458261c4bed097d8591dec2751dd413f499f712191baf439af68799')throw Error('Committed workbook bytes changed.');
    const book=(decompressArchive(JSON.parse(new TextDecoder().decode(bytes)).payload) as {book:Workbook}).book;
    const state=book.foodCapture!.converter!,batch=nutritionResponseRequest(book,state.batch)!;
    const before=JSON.stringify(book),review=importTableReview(state,batch),start=performance.now();
    const prepared=prepareNutritionApply(book,batch,review,book.foodCapture!.nutritionReceipts??[]);
    const elapsedMs=performance.now()-start;
    return{elapsedMs,hash,entries:prepared.receipt.entries.length,ingredientAdditions:prepared.receipt.ingredientAdditions?.length,sourceUnchanged:JSON.stringify(book)===before};
  });
  expect(result.entries).toBe(2);expect(result.ingredientAdditions).toBe(1);expect(result.sourceUnchanged).toBe(true);
  await info.attach('isolated-actual-plan',{body:JSON.stringify(result),contentType:'application/json'});
});
test('committed Master tracked Add persists exact receipt rows and survives sheet return',async({page},info)=>{
  const {panel,read,add,apply,press}=await committedFixture(page,info,'master'),before=await stored(page,'master');
  await info.attach('tracked-before',{body:JSON.stringify(await read()),contentType:'application/json'});
  await apply();
  const after=await stored(page,'master'),receipt=after.receipts.find(receipt=>!before.receipts.some(prior=>prior.id===receipt.id))!;
  expect(after.receipts).toHaveLength(before.receipts.length+1);expect(receipt.targets).toHaveLength(2);
  expect(after.lastReceiptMatches).toBe(true);
  for(const target of receipt.targets){
    expect(after.rows.master).toContain(target.row);expect(before.rows.master).not.toContain(target.row);expect(target.table).toBe(tableIds.master);
  }
  await leaveAndReturn(page,'master',panel,press);await expect(add).toHaveText('Added to table');await expect(add).toBeDisabled();
  expect((await stored(page,'master')).receipts).toEqual(after.receipts);
  await info.attach('tracked-persisted',{body:JSON.stringify({receipt,rowsAdded:after.rows.master.length-before.rows.master.length}),contentType:'application/json'});
});
for(const flow of ['master','ingredients'] as const)test(`committed ${flow} subsequent Add persists receipt, Undo and sheet return`,async({page},info)=>{
  const {panel,seeded,add,apply,press}=await committedFixture(page,info,flow),before=await stored(page,flow);
  if(flow==='ingredients'){
    await expect(add).toHaveText('Added to table');await expect(add).toBeDisabled();
    await press(panel.locator('[data-convert="new-table"]'));
  }
  const source=panel.locator('[data-convert-source]');
  if(!await source.isVisible())await press(panel.locator('[data-convert-source-panel]>summary'));
  await source.fill(seeded.raw);await press(panel.locator('[data-convert="process"]'));await apply();
  const after=await stored(page,flow),receipt=after.imports.find(receipt=>!before.imports.some(prior=>prior.id===receipt.id))!;
  expect(after.imports).toHaveLength(before.imports.length+1);
  expect(after.lastImportMatches).toBe(true);
  expect(receipt.targets).toHaveLength(flow==='master'?2:1);
  for(const target of receipt.targets){
    expect(target.table).toBe(tableIds[flow]);expect(after.rows[flow]).toContain(target.row);expect(before.rows[flow]).not.toContain(target.row);
  }
  await leaveAndReturn(page,flow,panel,press);await expect(add).toHaveText('Added to table');await expect(add).toBeDisabled();
  expect((await stored(page,flow)).imports).toEqual(after.imports);
  await press(panel.getByRole('button',{name:'Close nutrition',exact:true}));await expect(panel).toBeHidden();
  await page.keyboard.press('Control+z');
  await expect.poll(async()=> (await stored(page,flow)).imports.length).toBe(before.imports.length);
  const undone=await stored(page,flow);
  for(const target of receipt.targets)expect(undone.rows[flow]).not.toContain(target.row);
  await info.attach('subsequent-persisted-and-undone',{body:JSON.stringify({receipt,added:after.rows[flow].length-before.rows[flow].length,undone:undone.rows[flow].length}),contentType:'application/json'});
});
for(const {flow,action,failure} of [
  {flow:'master',action:'close',failure:'rejected'},{flow:'ingredients',action:'close',failure:'rejected'},{flow:'master',action:'back',failure:'rejected'},
  {flow:'master',action:'close',failure:'pending'},{flow:'master',action:'back',failure:'pending'},
  {flow:'master',action:'escape',failure:'rejected'},{flow:'ingredients',action:'escape',failure:'rejected'},
] as const)test(`committed ${flow} ${failure==='pending'?'pending':'failed'} storage permits ${action}, retained reopen and recovery`,async({page},info)=>{
  const {panel,seeded,press}=await committedFixture(page,info,flow);
  const source=panel.locator('[data-convert-source]');
  if(!await source.isVisible())await press(panel.locator('[data-convert-source-panel]>summary'));
  const raw=seeded.raw+'\n';
  await page.evaluate(async({compiled,failure})=>{
    if(failure==='pending'){
      const descriptor=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');
      if(!descriptor?.set)throw Error('Native transaction completion handler is unavailable.');
      const set=descriptor.set,waiting:Array<()=>void>=[];
      let released=false;
      const state=window as typeof window&{restoreImportSave:()=>void;heldImportCompletions:number};
      state.heldImportCompletions=0;
      Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...descriptor,set(this:IDBTransaction,handler:IDBTransaction['oncomplete']){
        if(this.mode!=='readwrite'||!handler){set.call(this,handler);return;}
        set.call(this,function(this:IDBTransaction,event:Event){
          const done=()=>handler.call(this,event);
          if(released)done();else{state.heldImportCompletions++;waiting.push(done);}
        });
      }});
      state.restoreImportSave=()=>{released=true;Object.defineProperty(IDBTransaction.prototype,'oncomplete',descriptor);for(const done of waiting.splice(0))done();};
      return;
    }
    if(compiled){
      const transaction=IDBDatabase.prototype.transaction;
      (window as typeof window&{restoreImportSave:()=>void}).restoreImportSave=()=>{IDBDatabase.prototype.transaction=transaction;};
      IDBDatabase.prototype.transaction=function(this:IDBDatabase,...args:Parameters<typeof transaction>){
        if(args[1]==='readwrite')throw Error('Injected actual Store save failure');
        return transaction.apply(this,args);
      };
      return;
    }
    const path='/src/storage.ts';
    const {Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage');
    const save=Store.prototype.save,saveChanges=Store.prototype.saveChanges;
    (window as typeof window&{restoreImportSave:()=>void}).restoreImportSave=()=>{Store.prototype.save=save;Store.prototype.saveChanges=saveChanges;};
    const reject=async()=>{throw Error('Injected actual Store save failure');};
    Store.prototype.save=reject;Store.prototype.saveChanges=reject;
  },{compiled:!!process.env.FNT_IMPORT_DIST,failure});
  await source.fill(raw);
  if(action==='escape')await page.keyboard.press('Escape');
  else await press(panel.getByRole('button',{name:action==='close'?'Close nutrition':'Back',exact:true}));
  await expect(panel).toBeHidden();
  if(failure==='rejected')await expect(page.locator('#error')).toContainText('Injected actual Store save failure');
  else{
    const held=()=>page.evaluate(()=>(window as typeof window&{heldImportCompletions:number}).heldImportCompletions);
    await expect.poll(held).toBeGreaterThan(0);
    await info.attach('pending-native-acknowledgment',{body:JSON.stringify({heldCompletions:await held(),scope:'Native write completed; application save acknowledgment deliberately deferred.'}),contentType:'application/json'});
  }
  await page.evaluate(()=>{(window as typeof window&{restoreImportSave:()=>void}).restoreImportSave();});
  if(action==='back'){
    await press(page.getByRole('complementary',{name:'Meal log',exact:true}).getByRole('button',{name:'Get nutrition',exact:true}));
    await expect(panel).toBeVisible();await press(panel.locator('[data-workflow="converter"]'));
  }else{await press(page.getByRole('button',{name:'Import table',exact:true}));await expect(panel).toBeVisible();}
  if(!await source.isVisible())await press(panel.locator('[data-convert-source-panel]>summary'));
  await expect(source).toHaveValue(raw);
  await leaveAndReturn(page,flow,panel,press);
  const recovered=await stored(page,flow);
  await info.attach('recovery-storage-observation',{body:JSON.stringify({raw,current:recovered.converter,visible:await source.inputValue()}),contentType:'application/json'});
  await expect.poll(async()=> {
    const state=(await stored(page,flow)).converter;
    return state?.paste?.raw??(state?.mode==='untracked'?state.standalone?.raw:state?.raw);
  }).toBe(raw);
  await info.attach('actual-storage-recovered',{body:JSON.stringify({flow,retained:true}),contentType:'application/json'});
});
