import {expect,test} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import {syntheticStartupBoundary} from './startup-text-history-harness';

test('cold synthetic search completes without repeating unchanged progress',async({page},info)=>{
  const preserved=await syntheticStartupBoundary(page);
  await page.evaluate(async()=>{
    const model='/src/model.ts',storage='/src/storage.ts';
    const {blankSheet,uid,setInput}=await import(/* @vite-ignore */model) as typeof import('../../src/model');
    const {Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
    const sheet=blankSheet('Cold search fixture',2001,12);
    const book:import('../../src/model').Workbook={schema:1,id:uid(),title:'Cold search fixture',revision:0,names:[],pickerSources:{},sheets:[sheet],tables:[]};
    for(let row=1;row<sheet.rows.length;row++)for(const column of sheet.columns)
      setInput(book,sheet,sheet.rows[row].id,column.id,`="Cold formula ${row}-${column.id}"`);
    const store=await Store.open();
    try{
      if(await store.load())throw Error('Refusing to replace an existing workbook in the synthetic fixture.');
      await store.save(book,0,'Synthetic cold Find fixture');
      sessionStorage.setItem('fnt-current-sheet',sheet.id);
    }finally{store.close();}
  });
  await page.goto('/');
  await page.locator('.grid').waitFor({timeout:30000});
  await expect(page.locator('#save-state')).toContainText('Saved');
  await page.locator('[data-action="find"]').click();
  await page.evaluate(()=>{
    const count=document.querySelector<HTMLElement>('#find-count')!,updates:string[]=[];
    const observer=new MutationObserver(()=>updates.push(count.textContent??''));
    observer.observe(count,{childList:true,characterData:true,subtree:true});
    Reflect.set(window,'coldSearchProgress',{updates,observer});
  });
  const started=Date.now();
  await page.locator('#find-text').fill('No such synthetic search needle');
  await expect(page.locator('#find-count')).toHaveText('Results found (0)',{timeout:30000});
  const progress=await page.evaluate(()=>{
    const record=Reflect.get(window,'coldSearchProgress') as {updates:string[];observer:MutationObserver};
    record.observer.disconnect();return record.updates;
  });
  writeFileSync(info.outputPath('cold-synthetic-search.json'),JSON.stringify({elapsedMs:Date.now()-started,progress},null,2));
  expect(progress.filter(value=>value==='Searching… 0 matches so far').length).toBeLessThanOrEqual(1);
  preserved();
});
