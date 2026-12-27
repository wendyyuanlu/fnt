import {test,expect,type Locator} from './public-corrections';
import type {Workbook} from '../../src/model';

test('native multi-date Draft save abort retains earlier receipts and releases transient logging locks',async({page},info)=>{
  const activate=async(control:Locator)=>{if(info.project.use.hasTouch)await control.tap();else await control.click();};
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  const read=()=>page.evaluate(async()=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
    const store=await Store.open();try{return(await store.load())!.book;}finally{store.close();}
  });
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',fixtures='/tests/converter-polish-fixture.ts';
    const [{Store},{syntheticConverterBook}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */fixtures) as Promise<typeof import('../converter-polish-fixture')>,
    ]);
    const store=await Store.open();
    try{
      const state=await store.load();if(!state)throw Error('Missing disposable starter.');
      const book=syntheticConverterBook(),master=book.tables.find(table=>table.name==='Master');
      if(!master||!book.foodCapture)throw Error('Missing synthetic Draft destination.');
      book.id=state.book.id;book.revision=state.book.revision+1;
      book.foodCapture.foods=[0,1,2].map(index=>({
        id:'abort-food-'+index,date:45000+index,mode:'single' as const,
        values:{food:'Invented abort food '+index,weight:'50',calories:'10',protein:'1',fat:'1',carbs:'1',sugar:'1',sodium:'1'},
        parts:[],photos:[],loggingTarget:{sheet:master.sheet,table:master.id},
      }));
      await store.save(book,state.version,'Disposable multi-date Draft abort fixture');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await activate(page.getByRole('button',{name:'Synthetic Master',exact:true}));
  await activate(page.getByRole('button',{name:'Draft',exact:true}));
  await activate(page.getByRole('button',{name:'Outstanding',exact:true}));
  const panel=page.getByRole('region',{name:'Draft foods',exact:true});
  await expect(panel.locator('[data-draft-card]')).toHaveCount(3);
  await panel.getByRole('checkbox',{name:'Select all matching Drafts',exact:true}).check();
  const selected=panel.locator('[data-draft-log-selected]');
  await expect(selected).toBeEnabled();
  const before=await read();
  await page.screenshot({path:info.outputPath('draft-native-abort-before-product.png'),fullPage:false});
  await page.evaluate(()=>{
    const original=IDBObjectStore.prototype.put;
    let aborts=0;
    IDBObjectStore.prototype.put=function(value,key){
      const request=original.call(this,value,key);
      if(this.name==='state'&&key==='current'&&value?.book?.foodCapture?.draftLogs&&
        Object.keys(value.book.foodCapture.draftLogs).length===2&&aborts===0){
        aborts++;request.addEventListener('success',()=>this.transaction.abort(),{once:true});
      }
      return request;
    };
    Reflect.set(window,'draftAbortFixture',{restore:()=>{IDBObjectStore.prototype.put=original;},aborts:()=>aborts});
  });
  await activate(selected);
  await expect(panel).toHaveAttribute('aria-busy','false');
  await expect(panel.locator('[data-draft-diagnostic]:not([hidden])')).toHaveCount(2);
  await expect(selected).toBeEnabled();
  await expect(page.getByRole('dialog',{name:'Logging recovery',exact:true})).toHaveCount(0);
  expect(await panel.evaluate(node=>{
    if(!(node instanceof HTMLElement))throw Error('The Draft panel is not an HTML surface.');
    return{self:node.inert,list:node.querySelector<HTMLElement>('.capture-foods')!.inert,ancestor:!!node.closest('[inert]')};
  })).toEqual({self:false,list:false,ancestor:false});
  expect(await page.evaluate(()=>Reflect.get(window,'draftAbortFixture').aborts())).toBe(1);
  const failed=await read(),logs=failed.foodCapture!.draftLogs!;
  expect(Object.keys(logs)).toEqual(['draft.abort-food-0']);
  expect(failed.foodCapture!.foods).toEqual(before.foodCapture!.foods);
  expect(failed.sheets[1]).toEqual(before.sheets[1]);
  await page.screenshot({path:info.outputPath('draft-native-abort-retained-product.png'),fullPage:false});
  await expect(panel.locator('[data-draft-log-notice]')).toContainText('transaction was aborted');
  await expect(page.locator('#save-state')).toContainText('Draft logging stopped');
  const visible=await panel.locator('[data-draft-receipt]').evaluate(node=>new Promise<number>(resolve=>{
    const observer=new IntersectionObserver(([entry])=>{observer.disconnect();resolve(entry.intersectionRatio);},{threshold:[1]});
    observer.observe(node);
  }));
  expect(visible).toBe(1);
  await expect(page.locator('#error')).toBeHidden();
  const outstanding=panel.getByRole('button',{name:'Outstanding',exact:true});
  await activate(outstanding);await expect(outstanding).toHaveAttribute('aria-pressed','false');
  await activate(outstanding);await expect(outstanding).toHaveAttribute('aria-pressed','true');
  await expect(selected).toBeEnabled();
  await page.evaluate(()=>Reflect.get(window,'draftAbortFixture').restore());
  await activate(selected);
  await expect(panel).toHaveAttribute('aria-busy','false');
  await expect(panel.locator('[data-draft-card]')).toHaveCount(0);
  const after:Workbook=await read();
  expect(Object.keys(after.foodCapture!.draftLogs!)).toHaveLength(3);
  expect(after.foodCapture!.draftLogs!['draft.abort-food-0']).toEqual(logs['draft.abort-food-0']);
  expect(after.foodCapture!.foods).toEqual(before.foodCapture!.foods);
  expect(after.sheets[1]).toEqual(before.sheets[1]);
  expect(errors).toEqual([]);
  await page.screenshot({path:info.outputPath('draft-native-abort-explicit-retry-product.png'),fullPage:false});
});

test('four selected Draft foods recover a missing primary database without losing quantities or duplicating rows',async({page},info)=>{
  const activate=async(control:Locator)=>{if(info.project.use.hasTouch)await control.tap();else await control.click();};
  const errors:string[]=[],crashes:{time:number;url:string}[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('crash',()=>crashes.push({time:Date.now(),url:page.url()}));
  try{
    await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
    const primary=await page.evaluate(async()=>{
      const storage='/src/storage.ts',fixtures='/tests/converter-polish-fixture.ts',logging='/src/draft-logging.ts';
      const [{Store},{syntheticConverterBook},{prepareDraftLogGroup}]=await Promise.all([
        import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
        import(/* @vite-ignore */fixtures) as Promise<typeof import('../converter-polish-fixture')>,
        import(/* @vite-ignore */logging) as Promise<typeof import('../../src/draft-logging')>,
      ]);
      const store=await Store.open();
      try{
        const state=await store.load();if(!state)throw Error('Missing disposable starter.');
        const database:unknown=Reflect.get(store,'db');
        if(!(database instanceof IDBDatabase)||!database.objectStoreNames.contains('state'))
          throw Error('The disposable primary database identity is unavailable.');
        let book=syntheticConverterBook();
        const master=book.tables.find(table=>table.name==='Master');
        if(!master||!book.foodCapture)throw Error('Missing synthetic Draft destination.');
        book.id=state.book.id;book.revision=state.book.revision+1;
        book.foodCapture.selectedDate=45000;
        book.foodCapture.foods=['17','16','41','63'].map((weight,index)=>({
          id:'missing-primary-food-'+index,date:45000,mode:'single' as const,
          values:{food:'Invented retained food '+index,weight,calories:'10',protein:'1',fat:'1',carbs:'1',sugar:'1',sodium:'1'},
          parts:[],photos:[],loggingTarget:{sheet:master.sheet,table:master.id},
        }));
        const previous={...book.foodCapture.foods[0],id:'previously-logged-retained-food',
          values:{...book.foodCapture.foods[0].values,food:'Invented historical receipt',weight:'29'}};
        book.foodCapture.foods.push(previous);
        const previousLog=await prepareDraftLogGroup(book,[previous.id],{date:45000,target:{sheet:master.sheet,table:master.id}});
        if(!('book'in previousLog))throw Error('The synthetic historical receipt was not prepared.');
        book=previousLog.book;
        const saved=await store.save(book,state.version,'Disposable four-food missing-primary fixture');
        return{name:database.name,book:saved.book,version:saved.version};
      }finally{store.close();}
    });
    await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
    await activate(page.getByRole('button',{name:'Synthetic Master',exact:true}));
    await activate(page.getByRole('button',{name:'Draft',exact:true}));
    await activate(page.getByRole('button',{name:'Outstanding',exact:true}));
    const panel=page.getByRole('region',{name:'Draft foods',exact:true});
    await expect(panel.locator('[data-draft-card]')).toHaveCount(4);
    await panel.getByRole('checkbox',{name:'Select all matching Drafts',exact:true}).check();
    const selected=panel.locator('[data-draft-log-selected]');
    await expect(selected).toBeEnabled();
    await expect(page.locator('#save-state')).toContainText('Saved');
    const baseline=await page.evaluate(async()=>{
      const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
      const store=await Store.open();
      try{
        const state=await store.load();if(!state)throw Error('Missing synthetic pre-deletion primary.');
        return{book:state.book,version:state.version};
      }finally{store.close();}
    });
    expect(baseline.book.id).toBe(primary.book.id);
    primary.book=baseline.book;primary.version=baseline.version;
    await page.evaluate(name=>new Promise<void>((resolve,reject)=>{
      const request=indexedDB.deleteDatabase(name);
      request.onsuccess=()=>resolve();
      request.onerror=()=>reject(request.error??Error('Synthetic primary deletion failed.'));
      request.onblocked=()=>reject(Error('Synthetic primary deletion was blocked; do not force-close a profile.'));
    }),primary.name);
    await page.screenshot({path:info.outputPath('four-draft-missing-primary-before-action-product.png'),fullPage:false});
    await activate(selected);
    await expect(panel).toHaveAttribute('aria-busy','false');
    await page.screenshot({path:info.outputPath('four-draft-missing-primary-result-product.png'),fullPage:false});
    await expect(panel.locator('[data-draft-card]')).toHaveCount(0);
    const saved=await page.evaluate(async name=>{
      const storage='/src/storage.ts';
      const module:typeof import('../../src/storage')=await import(/* @vite-ignore */storage);
      return new Promise<{book:Workbook;version:number}>((resolve,reject)=>{
        const request=indexedDB.open(name);
        request.onupgradeneeded=()=>{request.transaction!.abort();reject(Error('Logging did not restore the primary database; never substitute an empty one.'));};
        request.onerror=()=>reject(request.error??Error('Fresh primary read failed.'));
        request.onsuccess=()=>{
          const database=request.result,transaction=database.transaction('state','readonly');
          const read=transaction.objectStore('state').get('current');
          read.onerror=()=>{database.close();reject(read.error??Error('Fresh primary record read failed.'));};
          read.onsuccess=()=>{
            try{
              const state=read.result;
              if(!state||!Number.isSafeInteger(state.version)||state.version<1)throw Error('Missing committed primary record.');
              module.validateBook(state.book);resolve({book:state.book,version:state.version});
            }catch(cause){reject(cause);}finally{database.close();}
          };
        };
      });
    },primary.name);
    expect(saved.version).toBeGreaterThan(primary.version);
    expect(saved.book.id).toBe(primary.book.id);
    expect(saved.book.foodCapture!.foods).toEqual(primary.book.foodCapture!.foods);
    expect(saved.book.sheets[1]).toEqual(primary.book.sheets[1]);
    const logs=saved.book.foodCapture!.draftLogs!,before=primary.book.tables.find(table=>table.name==='Master')!,
      table=saved.book.tables.find(table=>table.id===before.id)!,sheet=saved.book.sheets.find(sheet=>sheet.id===table.sheet)!,
      grams=table.columns.find(column=>column.name==='Amount (g)')!;
    expect(Object.keys(logs).sort()).toEqual(primary.book.foodCapture!.foods.map(food=>'draft.'+food.id).sort());
    const unlogged=primary.book.foodCapture!.foods.filter(food=>!primary.book.foodCapture!.draftLogs?.['draft.'+food.id]);
    expect(unlogged).toHaveLength(4);
    for(const [id,receipt]of Object.entries(primary.book.foodCapture!.draftLogs!))expect(logs[id]).toEqual(receipt);
    const targets=unlogged.map(food=>logs['draft.'+food.id].target.row);
    expect(new Set(targets).size).toBe(4);
    expect(table.rows.filter(row=>!targets.includes(row))).toEqual(before.rows);
    for(const food of unlogged){
      const receipt=logs['draft.'+food.id];
      expect(receipt.target.table).toBe(table.id);
      expect(table.rows).toContain(receipt.target.row);
      expect(sheet.cells[`${receipt.target.row}:${grams.column}`]?.value).toBe(Number(food.values.weight));
    }
    const originalSheet=primary.book.sheets.find(sheet=>sheet.id===before.sheet)!;
    for(const [key,cell]of Object.entries(originalSheet.cells)){
      const {calculation,...original}=cell,{calculation:currentCalculation,...current}=sheet.cells[key]??{};
      expect(current).toEqual(original);
    }
    const outstanding=panel.getByRole('button',{name:'Outstanding',exact:true});
    await activate(outstanding);await expect(outstanding).toHaveAttribute('aria-pressed','false');
    await expect(panel.locator('[data-draft-card]')).toHaveCount(5);
    await expect(selected).toBeDisabled();
    await expect(page.getByRole('dialog',{name:'Logging recovery',exact:true})).toHaveCount(0);
    expect(errors).toEqual([]);expect(crashes).toEqual([]);
  }finally{
    await info.attach('four-draft-renderer-observations',{body:Buffer.from(JSON.stringify({pageErrors:errors,pageCrashes:crashes})),contentType:'application/json'});
  }
});
