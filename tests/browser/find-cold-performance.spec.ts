import {expect,test} from '@playwright/test';
import {writeFileSync} from 'node:fs';

test('cold published Master search completes without repeating unchanged progress',async({page},info)=>{
  await page.goto('/');
  await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',published='/src/published.ts';
    const {Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage');
    const {loadPublishedTesting}=await import(/* @vite-ignore */published) as typeof import('../../src/published');
    const store=await Store.open();
    try{
      const state=await store.load(),snapshot=await loadPublishedTesting();
      if(!state||!snapshot)throw Error('Disposable startup or published fixture is missing.');
      await store.save(snapshot.book,state.version,'Isolated published Master search');
      const master=snapshot.book.tables.find(table=>table.name==='Master');
      if(!master)throw Error('Published Master is missing.');
      sessionStorage.setItem('fnt-current-sheet',master.sheet);
      sessionStorage.removeItem(`fnt-view:${snapshot.book.id}`);
    }finally{store.close();}
  });
  await page.reload();
  await page.locator('.grid').waitFor({timeout:30000});
  await page.locator('[data-action="find"]').click();
  await page.evaluate(()=>{
    const count=document.querySelector<HTMLElement>('#find-count')!,updates:string[]=[];
    const observer=new MutationObserver(()=>updates.push(count.textContent??''));
    observer.observe(count,{childList:true,characterData:true,subtree:true});
    Reflect.set(window,'coldSearchProgress',{updates,observer});
  });
  const started=Date.now();
  await page.locator('#find-text').fill('no-such-live-search-needle');
  await expect(page.locator('#find-count')).toHaveText('Results found (0)',{timeout:30000});
  const progress=await page.evaluate(()=>{
    const record=Reflect.get(window,'coldSearchProgress') as {updates:string[];observer:MutationObserver};
    record.observer.disconnect();return record.updates;
  });
  writeFileSync(info.outputPath('cold-master-search.json'),JSON.stringify({elapsedMs:Date.now()-started,progress},null,2));
  expect(progress.filter(value=>value==='Searching… 0 matches so far').length).toBeLessThanOrEqual(1);
});
