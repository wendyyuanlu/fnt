import {expect,test,type Page} from '@playwright/test';
import {blankSheet,key,type Workbook} from '../../src/model';
import {completedStartupSync,expectStartupPreserved,heldStartupSync,savedStartup,settledStartupFrames,syntheticStartupBoundary} from './startup-text-history-harness';

test.use({serviceWorkers:'block'});
const origin='Origin',value=(count:number)=>origin+'A'.repeat(count);

async function retainedCellJourney(page:Page){
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  const sheet=blankSheet('Startup checkpoints',4,3),other=blankSheet('Other startup sheet',3,3);
  const columns=sheet.columns.map((column,index)=>({id:`startup-field-${index}`,column:column.id,name:index===0?origin:index===1?value(40):'Other'}));
  for(const column of columns)sheet.cells[key(sheet.rows[0].id,column.column)]={value:column.name};
  sheet.cells[key(sheet.rows[1].id,sheet.columns[0].id)]={value:'Different startup row'};
  other.cells[key(other.rows[0].id,other.columns[0].id)]={value:'Different startup sheet'};
  const book:Workbook={
    schema:1,id:'synthetic-undo-startup',title:'Synthetic Undo startup',revision:0,sheets:[sheet,other],names:[],pickerSources:{},
    tables:[{id:'startup-table',name:'Startup checkpoints',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1).map(row=>row.id),columns}],
    references:[{id:'startup-reference',name:'Startup reference',kind:'list',table:'startup-table',column:columns[0].id,archivedRows:[]}]
  };
  await page.evaluate(async book=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const previous=await store.load();
      if(!previous)throw Error('Missing synthetic starter.');
      book.catalogMigrations=previous.book.catalogMigrations;
      await store.save(book,previous.version,'Synthetic startup checkpoint fixture');
      const sheet=book.sheets[0];
      sessionStorage.setItem('fnt-current-sheet',sheet.id);
      sessionStorage.setItem(`fnt-view:${book.id}`,JSON.stringify({sheet:sheet.id,row:sheet.rows[0].id,column:sheet.columns[0].id,scroll:0,left:0}));
    }finally{store.close();}
  },book);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.locator('#grid-scroll td[data-r="0"][data-c="0"]').click();
  await page.clock.install();
  const formula=page.locator('#formula');
  await formula.focus();await formula.press('End');await formula.pressSequentially('A'.repeat(100));await formula.press('Enter');await page.clock.runFor(400);
  await page.locator('.toolbar [data-action="undo"]').click();await page.clock.runFor(400);
  await page.locator('.toolbar [data-action="undo"]').click();await page.clock.runFor(400);
  await expect(formula).toHaveValue(value(40));
  await expect(page.locator('#error')).toContainText('Column names must be nonempty and unique');
  await formula.press('Shift+ArrowLeft');await formula.press('Shift+ArrowLeft');await formula.press('Shift+ArrowLeft');await page.clock.runFor(400);
  await expect.poll(async()=>(await savedStartup(page)).history?.textEditor).toMatchObject({stack:'undo',cursor:1,start:value(40).length-3,end:value(40).length,direction:'backward'});
  const saved=await savedStartup(page);
  expect(saved.state.book.tables[0].columns[0].name).toBe(value(80));
  expect(saved.history?.undo.length).toBeGreaterThan(0);
  return{sheet,other,book:saved.state.book};
}

test('authenticated delayed startup restores only the matching active refused cell checkpoint after the remote read',async({page})=>{
  const assertBoundary=await syntheticStartupBoundary(page);await retainedCellJourney(page);
  const flight=await heldStartupSync(page),formula=page.locator('#formula');
  try{
    await page.reload();await flight.waiting();
    await expect(formula).toHaveValue(value(80));await expect(formula).not.toBeFocused();
    expectStartupPreserved(await savedStartup(page),flight.baseline);
    flight.release();await completedStartupSync(page);
    await expect(formula).toHaveValue(value(40));await expect(formula).toBeFocused();
    expect(await formula.evaluate((input:HTMLTextAreaElement)=>({start:input.selectionStart,end:input.selectionEnd,direction:input.selectionDirection}))).toEqual({
      start:value(40).length-3,end:value(40).length,direction:'backward'
    });
    expectStartupPreserved(await savedStartup(page),flight.baseline);
    flight.assertRequests();assertBoundary();
  }finally{flight.release();}
});

test('authenticated delayed startup keeps an Escape-dismissed refused cell checkpoint closed',async({page})=>{
  const assertBoundary=await syntheticStartupBoundary(page);await retainedCellJourney(page);
  await page.locator('#formula').press('Escape');await page.clock.runFor(400);
  await expect.poll(async()=>(await savedStartup(page)).history?.textEditor??null).toBeNull();
  const flight=await heldStartupSync(page),formula=page.locator('#formula');
  try{
    await page.reload();await flight.waiting();
    await expect(formula).not.toBeFocused();flight.release();await completedStartupSync(page);
    await expect(formula).toHaveValue(value(80));await expect(formula).not.toBeFocused();
    expectStartupPreserved(await savedStartup(page),flight.baseline);
    expect((await savedStartup(page)).history?.textEditor).toBeUndefined();
    flight.assertRequests();assertBoundary();
  }finally{flight.release();}
});

for(const mismatch of ['sheet','row','column','reference'] as const)test(`authenticated delayed startup does not reopen a retained cell editor in a different ${mismatch} view`,async({page})=>{
  const assertBoundary=await syntheticStartupBoundary(page),fixture=await retainedCellJourney(page);
  const flight=await heldStartupSync(page);
  const target=mismatch==='sheet'?fixture.other:fixture.sheet;
  const view={sheet:target.id,row:target.rows[mismatch==='row'||mismatch==='reference'?1:0].id,column:target.columns[mismatch==='column'?2:0].id,
    ...(mismatch==='reference'?{reference:'startup-reference'}:{}),scroll:0,left:0};
  await page.evaluate(({book,view})=>{
    sessionStorage.setItem('fnt-current-sheet',view.sheet);
    sessionStorage.setItem(`fnt-view:${book}`,JSON.stringify(view));
  },{book:fixture.book.id,view});
  try{
    await page.reload();await flight.waiting();
    await expect(page.locator('#formula')).not.toBeFocused();flight.release();await completedStartupSync(page);
    await expect(page.locator('#formula')).not.toBeFocused();await expect(page.locator('#cell-editor')).toHaveCount(0);
    expect(await page.locator('#formula').inputValue()).not.toBe(value(40));
    const currentView=await page.evaluate(book=>JSON.parse(sessionStorage.getItem(`fnt-view:${book}`)!),fixture.book.id);
    expect(currentView).toMatchObject(view);
    if(mismatch==='reference')await expect(page.locator('.grid')).toHaveAttribute('aria-label','Startup reference');
    expectStartupPreserved(await savedStartup(page),flight.baseline);
    flight.assertRequests();assertBoundary();
  }finally{flight.release();}
});

for(const replacement of ['workbook','target'] as const)test(`authenticated delayed startup preserves a newer saved ${replacement} without stale text or history`,async({page})=>{
  const assertBoundary=await syntheticStartupBoundary(page);await retainedCellJourney(page);
  const old=await savedStartup(page);
  expect(old.history?.textEditor).toBeDefined();
  await page.evaluate(async replacement=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const previous=await store.load();
      if(!previous)throw Error('Missing retained-checkpoint workbook.');
      const next=structuredClone(previous.book),sheet=next.sheets[0];
      if(replacement==='workbook')next.id='synthetic-newer-startup-workbook';
      next.revision++;
      next.tables[0].columns[0].name='Newer synced header';
      sheet.cells[`${sheet.rows[0].id}:${sheet.columns[0].id}`]={value:'Newer synced header'};
      await store.save(next,previous.version,'Synthetic newer saved sync result',false,undefined,{localOnly:true});
      sessionStorage.setItem('fnt-current-sheet',sheet.id);
      sessionStorage.setItem(`fnt-view:${next.id}`,JSON.stringify({sheet:sheet.id,row:sheet.rows[0].id,column:sheet.columns[0].id,scroll:0,left:0}));
    }finally{store.close();}
  },replacement);
  expect((await savedStartup(page)).history).toBeUndefined();
  const flight=await heldStartupSync(page);
  try{
    await page.reload();await flight.waiting();flight.release();await completedStartupSync(page);
    await expect(page.locator('#formula')).toHaveValue('Newer synced header');await expect(page.locator('#formula')).not.toBeFocused();
    await expect(page.locator('.toolbar [data-action="undo"]')).toBeDisabled();
    await expect(page.locator('.toolbar [data-action="redo"]')).toBeDisabled();
    expectStartupPreserved(await savedStartup(page),flight.baseline);
    expect((await savedStartup(page)).history).toBeUndefined();
    expect(flight.baseline.state.version).toBeGreaterThan(old.state.version);
    flight.assertRequests();assertBoundary();
  }finally{flight.release();}
});

test('authenticated delayed newer remote target explicitly refuses incompatible checkpoint rebase without overwriting either copy',async({page})=>{
  const assertBoundary=await syntheticStartupBoundary(page),fixture=await retainedCellJourney(page),remote=structuredClone(fixture.book);
  remote.revision++;remote.tables[0].columns[0].name='Newer remote header';
  remote.sheets[0].cells[key(fixture.sheet.rows[0].id,fixture.sheet.columns[0].id)]={value:'Newer remote header'};
  const flight=await heldStartupSync(page,remote);
  try{
    await page.reload();await flight.waiting();await expect(page.locator('#formula')).not.toBeFocused();
    flight.release();
    await expect(page.locator('#error')).toContainText('Incoming workbook changes cannot safely rebase committed text checkpoints');
    await settledStartupFrames(page);
    expectStartupPreserved(await savedStartup(page),flight.baseline);
    expect((await savedStartup(page)).state.remoteSha).toBe(flight.baseline.state.remoteSha);
    // This is the existing explicit-refusal contract, not evidence that newer remote data was adopted.
    await expect(page.locator('#formula')).toHaveValue(value(40));
    flight.assertRequests();assertBoundary();
  }finally{flight.release();}
});
