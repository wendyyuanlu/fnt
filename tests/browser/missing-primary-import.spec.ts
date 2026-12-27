import {test,expect,type Locator} from './public-corrections';
import type {Workbook} from '../../src/model';

test('synthetic whole-App Import Ingredients Add restores a missing primary and survives reentry without duplicates',async({page},info)=>{
  const activate=async(control:Locator)=>{if(info.project.use.hasTouch)await control.tap();else await control.click();};
  const errors:string[]=[],crashes:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));page.on('crash',()=>crashes.push(page.url()));
  const raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Weight (g),Amount,Unit\nSoup (vegetables),100,4,2,18,0,45,120,,\nRice and tofu,200,8,3,35,1,80,150,,';
  const read=()=>page.evaluate(async()=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
    const store=await Store.open();try{const state=await store.load();if(!state)throw Error('Missing synthetic primary state.');return state;}finally{store.close();}
  });
  try{
    await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
    await page.evaluate(async()=>{
      const storage='/src/storage.ts',fixture='/tests/converter-polish-fixture.ts',converter='/src/nutrition-converter.ts';
      const [{Store},{syntheticConverterBook},{newConverterState}]=await Promise.all([
        import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
        import(/* @vite-ignore */fixture) as Promise<typeof import('../converter-polish-fixture')>,
        import(/* @vite-ignore */converter) as Promise<typeof import('../../src/nutrition-converter')>,
      ]);
      const store=await Store.open();
      try{
        const state=await store.load();if(!state)throw Error('Missing disposable starter.');
        const book=syntheticConverterBook();book.id=state.book.id;book.revision=state.book.revision+1;
        book.foodCapture!.converter=newConverterState(book.foodCapture!.builder!.id);
        await store.save(book,state.version,'Synthetic missing-primary Import fixture');
      }finally{store.close();}
    });
    await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
    await activate(page.getByRole('button',{name:'Synthetic Master',exact:true}));
    const open=page.getByRole('navigation',{name:'Master logging',exact:true}).getByRole('button',{name:'Import table',exact:true});
    await activate(open);
    const panel=page.getByRole('region',{name:'Import table',exact:true}),source=panel.getByRole('textbox',{name:'Nutrition response',exact:true});
    if(!await source.isVisible())await activate(panel.locator('[data-convert-source-panel]>summary'));
    await source.fill(raw);await activate(panel.getByRole('button',{name:'Process table',exact:true}));
    await activate(panel.getByRole('combobox',{name:'New table destination',exact:true}));
    await activate(page.getByRole('option',{name:'Ingredients',exact:true}));
    const add=panel.locator('[data-convert="apply"]');
    await expect(add).toBeEnabled();await expect(page.locator('#save-state')).toContainText('Saved');
    const before=await read();
    const database=await page.evaluate(async()=>{
      const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
      const store=await Store.open();
      try{const db:unknown=Reflect.get(store,'db');if(!(db instanceof IDBDatabase))throw Error('Missing native synthetic database identity.');return db.name;}finally{store.close();}
    });
    await page.evaluate(name=>new Promise<void>((resolve,reject)=>{
      const request=indexedDB.deleteDatabase(name);
      request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error??Error('Synthetic database deletion failed.'));
      request.onblocked=()=>reject(Error('Synthetic database deletion blocked; do not force-close original contexts.'));
    }),database);
    expect(await page.evaluate(async name=>(await indexedDB.databases()).some(db=>db.name===name),database)).toBe(false);
    await page.screenshot({path:info.outputPath('missing-primary-import-before-product.png'),fullPage:false});
    await activate(add);await expect(add).toHaveText('Added to table');await expect(add).toBeDisabled();
    await expect(page.locator('#save-state')).toContainText('Saved');
    const saved=await page.evaluate(async name=>{
      const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
      const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open(name);
      request.onupgradeneeded=()=>{request.transaction!.abort();reject(Error('Import did not restore primary; never substitute empty state.'));};
      request.onerror=()=>reject(request.error??Error('Fresh primary open failed.'));
      request.onsuccess=()=>resolve(request.result);
      });
      const store=new Store(db);
      try{
        const result=await store.load();
        if(!result?.book||!Number.isSafeInteger(result.version))throw Error('Missing committed primary record and journal.');
        return result;
      }finally{store.close();}
    },database);
    expect(saved.version).toBeGreaterThan(before.version);expect(saved.book.id).toBe(before.book.id);
    const prior=before.book.foodCapture!.nutritionImports??[],receipts=saved.book.foodCapture!.nutritionImports!;
    expect(receipts).toHaveLength(prior.length+1);expect(receipts.slice(0,prior.length)).toEqual(prior);
    const receipt=receipts.at(-1)!;
    expect(receipt.entries.map(entry=>entry.values)).toMatchObject([
      {food:'Soup (vegetables)',calories:'100',protein:'4',fat:'2',carbs:'18',sugar:'0',sodium:'45',weight:'120'},
      {food:'Rice and tofu',calories:'200',protein:'8',fat:'3',carbs:'35',sugar:'1',sodium:'80',weight:'150'},
    ]);
    const target=before.book.tables.find(table=>table.name==='Ingredients')!,after=saved.book.tables.find(table=>table.id===target.id)!;
    const targets=receipt.entries.map(entry=>entry.target.row);
    expect(new Set(targets).size).toBe(2);expect(after.rows.filter(row=>!targets.includes(row))).toEqual(target.rows);
    const mapping=saved.book.foodCapture!.ingredientMappings.find(mapping=>mapping.table===target.id)!,
      targetSheet=saved.book.sheets.find(sheet=>sheet.id===target.sheet)!;
    for(const entry of receipt.entries){
      expect(entry.target.table).toBe(target.id);expect(after.rows).toContain(entry.target.row);
      for(const field of ['food','calories','protein','fat','carbs','sugar','sodium','weight'] as const){
        const column=after.columns.find(column=>column.id===mapping.fields[field])!;
        expect(targetSheet.cells[`${entry.target.row}:${column.column}`]?.value).toBe(field==='food'?entry.values[field]:Number(entry.values[field]));
      }
    }
    for(const table of before.book.tables)if(table.id!==target.id)expect(saved.book.tables.find(current=>current.id===table.id)).toEqual(table);
    for(const sheet of before.book.sheets)for(const [key,cell]of Object.entries(sheet.cells)){
      const {calculation,...old}=cell,{calculation:currentCalculation,...current}=saved.book.sheets.find(value=>value.id===sheet.id)!.cells[key]??{};
      expect(current).toEqual(old);
    }
    expect(saved.book.foodCapture!.foods).toEqual(before.book.foodCapture!.foods);
    await page.screenshot({path:info.outputPath('missing-primary-import-saved-product.png'),fullPage:false});
    await activate(page.getByRole('button',{name:'Close nutrition',exact:true}));await expect(panel).toBeHidden();
    await activate(open);await expect(add).toBeDisabled();await expect(add).toHaveText('Added to table');
    const reentered=await read();expect(reentered.book.foodCapture!.nutritionImports).toEqual(receipts);
    expect(reentered.book.tables).toEqual(saved.book.tables);
    await page.screenshot({path:info.outputPath('missing-primary-import-reentry-product.png'),fullPage:false});
    expect(errors).toEqual([]);expect(crashes).toEqual([]);
    await info.attach('synthetic-missing-primary-import-proof',{body:Buffer.from(JSON.stringify({receipt:receipt.id,targets,primaryRestored:true,exactReceiptValues:true,oldAuthoredCells:true,originalFixtureAcceptance:false})),contentType:'application/json'});
  }finally{await info.attach('import-renderer-observations',{body:Buffer.from(JSON.stringify({pageErrors:errors,pageCrashes:crashes})),contentType:'application/json'});}
});
