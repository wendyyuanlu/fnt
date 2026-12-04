import {expect,goToRow,test,type Page} from './public-corrections';

const cell=(page:Page,row:number,column:number)=>page.locator(`td[data-r="${row}"][data-c="${column}"]`);
async function fixture(page:Page){
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),
      {blankSheet,key,uid}=await import(p+'model.ts') as typeof import('../../src/model'),
      {createReference,addReferenceValue,referenceFormula}=await import(p+'references.ts') as typeof import('../../src/references'),store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,s=blankSheet('Touch input',180,6);
      s.columns.forEach(column=>column.width=100);
      s.cells[key(s.rows[1].id,s.columns[0].id)]={value:'Original note',format:{wrap:false},note:'Keep note'};
      s.cells[key(s.rows[2].id,s.columns[0].id)]={value:'Second note'};
      const first=createReference(book,'Touch source'),other=createReference(book,'Touch other');
      for(let i=0;i<120;i++)addReferenceValue(book,first,`Choice ${String(i).padStart(3,'0')}`);
      addReferenceValue(book,other,'Other choice');addReferenceValue(book,other,'Another choice');
      s.validations.push({id:uid(),sheet:s.id,rows:s.rows.slice(1).map(row=>row.id),columns:[s.columns[1].id],source:JSON.stringify({kind:'call',name:'VSTACK',args:[referenceFormula(first),referenceFormula(other)]})});
      book.sheets.unshift(s);await store.save(book,state.version,'Synthetic touch editing fixture');
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Touch input',exact:true}).click();
}
async function savedCell(page:Page,row:number,column:number,waitForSave=true){
  if(waitForSave)await expect(page.locator('#save-state')).toContainText('Saved');
  return page.evaluate(async({row,column})=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!,s=state.book.sheets.find(s=>s.name==='Touch input')!;return s.cells[`${s.rows[row].id}:${s.columns[column].id}`];}finally{store.close();}
  },{row,column});
}

test('touch finish check saves text and formulas once, retains the selected cell and does not reopen the input',async({page,isMobile})=>{
  await fixture(page);
  const input=page.locator('#formula'),bar=page.locator('#formula-form'),done=page.getByRole('button',{name:'Finish cell edit',exact:true});
  if(!isMobile){await expect(done).toHaveCount(0);await input.fill('Desktop input unchanged');await input.press('Enter');await expect(done).toHaveCount(0);return;}
  await cell(page,1,0).tap();await input.fill('Checked note');await expect(done).toBeVisible();
  expect(await input.evaluate(input=>input.nextElementSibling?.id)).toBe('touch-edit-done');
  await done.tap();await expect(bar).toBeHidden();await expect(cell(page,1,0)).toHaveClass(/active/);
  await expect(page.locator('#grid-scroll')).toBeFocused();
  expect(await savedCell(page,1,0)).toMatchObject({value:'Checked note',format:{wrap:false},note:'Keep note'});
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(page,1,0)).toHaveText('Original note');
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect(cell(page,1,0)).toHaveText('Checked note');
  await cell(page,2,0).tap();await input.fill('=1+2');await done.tap();
  await expect(cell(page,2,0)).toHaveText('3');await expect(cell(page,2,0)).toHaveClass(/active/);
  expect((await savedCell(page,2,0))?.formula).toBeDefined();await expect(bar).toBeHidden();await expect(input).not.toBeFocused();
  await cell(page,2,0).tap();await done.tap();await expect(bar).toBeHidden();
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(page,2,0)).toHaveText('Second note');
});

test('hybrid mouse input restores desktop only after the active touch draft closes and keeps shared choices bound',async({page,context})=>{
  await context.addInitScript(()=>{
    Object.defineProperty(navigator,'maxTouchPoints',{configurable:true,value:5});
    const prefix='fnt-r61-hybrid-',name=(value:string)=>prefix+value,open=indexedDB.open.bind(indexedDB),remove=indexedDB.deleteDatabase.bind(indexedDB);
    Object.defineProperty(indexedDB,'open',{value:(value:string,version?:number)=>open(name(value),version)});
    Object.defineProperty(indexedDB,'deleteDatabase',{value:(value:string)=>remove(name(value))});
  });
  await fixture(page);
  const coarse=await page.evaluate(()=>matchMedia('(pointer:coarse)').matches),body=page.locator('body'),input=page.locator('#formula'),bar=page.locator('#formula-form');
  const pointer=async(pointerType:string)=>page.evaluate(pointerType=>document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType})),pointerType);
  const expectTouch=async(touch:boolean)=>{if(touch)await expect(body).toHaveClass(/touch-input-device/);else await expect(body).not.toHaveClass(/touch-input-device/);};
  await expectTouch(coarse);await pointer('touch');await expectTouch(true);await pointer('mouse');await expectTouch(coarse);
  if(!coarse){await expect(bar).toBeVisible();await expect(bar).toHaveCSS('position','static');await expect(page.locator('.selection-count').first()).toBeVisible();}
  const touch=async(row:number,column:number)=>{
    const target=cell(page,row,column),rect=await target.boundingBox();if(!rect)throw Error('Missing isolated hybrid cell.');
    const event={pointerId:71,pointerType:'touch',isPrimary:true,button:0,clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2};
    await target.dispatchEvent('pointerdown',event);await target.dispatchEvent('pointerup',event);
  };
  await touch(1,0);await expect(input).toBeFocused();await input.fill('Retained hybrid draft');
  await pointer('mouse');await expectTouch(true);await expect(input).toBeFocused();await expect(input).toHaveValue('Retained hybrid draft');expect((await savedCell(page,1,0,false))?.value).toBe('Original note');
  await input.press('Escape');await pointer('pen');await expectTouch(coarse);expect((await savedCell(page,1,0,false))?.value).toBe('Original note');
  if(!coarse)for(const property of ['left','width','top'])expect(await bar.evaluate((bar,property)=>bar.style.getPropertyValue(property),property)).toBe('');
  await touch(1,1);const popup=page.locator('.cell-dropdown'),toggle=page.getByRole('button',{name:'Hide cell choices',exact:true});await expect(input).toBeFocused();await expect(popup).toBeVisible();
  await toggle.dispatchEvent('click');await expect(popup).toHaveCount(0);await expect(input).toBeFocused();
  await page.getByRole('button',{name:'Show cell choices',exact:true}).dispatchEvent('click');await expect(popup).toBeVisible();await expect(input).toBeFocused();
  await input.press('Escape');await pointer('mouse');await expectTouch(coarse);
  await expect(page.locator('.touch-dropdown-toggle')).toBeHidden();await expect(input).not.toHaveAttribute('role','combobox');
  for(const property of ['left','width','top'])expect(await bar.evaluate((bar,property)=>bar.style.getPropertyValue(property),property)).toBe('');
  expect(await savedCell(page,1,1,false)).toBeUndefined();
});

test('one desktop hybrid comparison retains original input bug and verifies corrected touch retirement and panel layout',async({page,context,isMobile},info)=>{
  test.skip(isMobile,'One desktop synthetic comparison, not a device matrix.');
  const corrected=info.project.metadata.phase!=='before';
  await context.addInitScript(()=>{
    Object.defineProperty(navigator,'maxTouchPoints',{configurable:true,value:5});
    const prefix='fnt-r61-visual-',open=indexedDB.open.bind(indexedDB),remove=indexedDB.deleteDatabase.bind(indexedDB);
    Object.defineProperty(indexedDB,'open',{value:(name:string,version?:number)=>open(prefix+name,version)});
    Object.defineProperty(indexedDB,'deleteDatabase',{value:(name:string)=>remove(prefix+name)});
  });
  await fixture(page);expect(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches)).toBe(false);
  const target=cell(page,1,1),rect=await target.boundingBox();if(!rect)throw Error('Missing isolated hybrid choice cell.');
  const event={pointerId:72,pointerType:'touch',isPrimary:true,button:0,clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2};
  await target.dispatchEvent('pointerdown',event);await target.dispatchEvent('pointerup',event);
  const input=page.locator('#formula'),bar=page.locator('#formula-form');await expect(input).toBeFocused();await expect(page.locator('.cell-dropdown')).toBeVisible();
  await input.fill('Retained comparison draft');await page.evaluate(()=>document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'})));
  await expect(input).toBeFocused();await expect(input).toHaveValue('Retained comparison draft');expect(await savedCell(page,1,1,false)).toBeUndefined();
  await input.press('Escape');await page.evaluate(()=>document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'})));
  if(corrected){
    await expect(page.locator('body')).not.toHaveClass(/touch-input-device/);await expect(bar).toBeVisible();await expect(bar).toHaveCSS('position','static');
    await expect(page.locator('.touch-dropdown-toggle')).toBeHidden();await expect(input).not.toHaveAttribute('role','combobox');
    for(const property of ['left','width','top'])expect(await bar.evaluate((bar,property)=>bar.style.getPropertyValue(property),property)).toBe('');
  }else{await expect(page.locator('body')).toHaveClass(/touch-input-device/);await expect(bar).toBeHidden();}
  expect(await savedCell(page,1,1,false)).toBeUndefined();
  const sourceCells=await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),store=await Store.open();
    try{return JSON.stringify((await store.load())!.book.sheets.find(sheet=>sheet.name==='Touch input')!.cells);}finally{store.close();}
  });
  await page.screenshot({path:info.outputPath(`r61-${corrected?'after':'before'}-workbook.png`)});
  await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),{blankSheet,setInput,uid}=await import(p+'model.ts') as typeof import('../../src/model'),{masterLogging}=await import(p+'day-logging.ts') as typeof import('../../src/day-logging'),store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,s=blankSheet('Hybrid master',5,4),table={id:uid(),name:'Master',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,4).map(row=>row.id),columns:['Date','Weight','isDay','Food'].map((name,i)=>({id:uid(),name,column:s.columns[i].id}))};
      book.sheets.push(s);book.tables.push(table);table.columns.forEach(field=>setInput(book,s,table.header,field.column,field.name));
      setInput(book,s,s.rows[1].id,s.columns[0].id,'=DATE(2026,11,3)');setInput(book,s,s.rows[1].id,s.columns[1].id,'x');setInput(book,s,s.rows[1].id,s.columns[2].id,'=[@Weight]<>""');
      s.dayLogging=masterLogging(book,s).config;await store.save(book,state.version,'Isolated hybrid Master fixture');
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Hybrid master',exact:true}).click();
  await page.evaluate(()=>{document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'}));});
  await page.getByRole('button',{name:'Meal log',exact:true}).click();const panel=page.locator('.meal-log-panel');await expect(panel).toBeVisible();
  const panelWidth=(await panel.boundingBox())!.width;if(corrected)expect(panelWidth).toBeLessThan(600);else expect(panelWidth).toBeGreaterThan(1000);
  await page.screenshot({path:info.outputPath(`r61-${corrected?'after':'before'}-panel.png`)});
  const finalCells=await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),store=await Store.open();
    try{return JSON.stringify((await store.load())!.book.sheets.find(sheet=>sheet.name==='Touch input')!.cells);}finally{store.close();}
  });
  expect(finalCells).toBe(sourceCells);
  await info.attach('r61-input-mode-cleanup-and-layout',{body:JSON.stringify({phase:corrected?'after':'before',capability:'synthetic5touchpoints+real fine primary media',panelWidth,sourceCellsUnchanged:true,activeDraftFocusPreserved:true,activeDraftNotCommitted:true,retiredTouchControlAndAria:corrected,scope:'One1280x770 actual source-App synthetic comparison; not original user Chrome, compiled-native or physical hardware.'}),contentType:'application/json'});
});

test('touch taps focus one bottom editor in the gesture, commit across cells and cancel safely; desktop keeps its top bar',async({page,isMobile},testInfo)=>{
  await fixture(page);
  const bar=page.locator('#formula-form'),input=page.locator('#formula');
  if(!isMobile){await expect(bar).toBeVisible();await expect(bar).toHaveCSS('position','static');await expect(bar.locator('.address')).toBeVisible();await expect(bar.locator('.fx')).toBeVisible();return;}
  await expect(bar).toBeHidden();
  await page.evaluate(()=>document.addEventListener('pointerup',e=>{
    if((e.target as HTMLElement).closest('td[data-r]'))document.body.dataset.focusedInGesture=String(document.activeElement?.id==='formula');
  }));
  await cell(page,1,0).tap();await expect(input).toBeFocused();
  await expect(page.locator('body')).toHaveAttribute('data-focused-in-gesture','true');
  await expect(bar).toHaveCSS('position','fixed');await expect(bar.locator('.address')).toBeHidden();await expect(bar.locator('.fx')).toBeHidden();await expect(bar.locator('#calculation-state')).toBeHidden();
  await expect(bar.locator('input:visible,textarea:visible')).toHaveCount(1);await expect(page.locator('.cell-inline-editor')).toHaveCount(0);
  const viewport=await page.evaluate(()=>({bottom:visualViewport!.offsetTop+visualViewport!.height}));
  const bounds=(await bar.boundingBox())!;expect(bounds.y+bounds.height).toBeCloseTo(viewport.bottom,0);
  await input.fill('First changed');await cell(page,2,0).tap();
  await expect(cell(page,1,0)).toHaveText('First changed');await expect(input).toBeFocused();await expect(input).toHaveValue('Second note');
  await input.fill('Do not keep');await input.press('Escape');await expect(bar).toBeHidden();await expect(cell(page,2,0)).toHaveText('Second note');
  await cell(page,1,0).tap();await input.fill('Committed once');await input.press('Control+Enter');await expect(bar).toBeHidden();
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(page,1,0)).toHaveText('First changed');
  await expect.poll(()=>savedCell(page,1,0,false)).toMatchObject({value:'First changed',format:{wrap:false},note:'Keep note'});
  await page.reload();await expect(cell(page,1,0)).toHaveText('First changed');
  await expect(bar).toBeVisible();await expect(input).toHaveValue('First changed');
  await page.screenshot({path:testInfo.outputPath('touch-history-editor-restored-after.png')});
});

test('touch dropdown shares editing and filtering, retains sources while scrolling, and commits the exact choice binding',async({page,isMobile},testInfo)=>{
  test.skip(!isMobile,'Touch-specific shared input; desktop dropdown coverage remains in controls.');
  await fixture(page);const input=page.locator('#formula'),popup=page.locator('.cell-dropdown');
  await cell(page,1,1).tap();await expect(input).toBeFocused();await expect(popup).toBeVisible();
  await expect(popup.locator('input')).toHaveCount(0);await expect(popup.getByRole('option')).toHaveCount(80);
  await popup.locator('[role=listbox]').evaluate(element=>element.scrollTop=element.scrollHeight);
  await expect(input).toBeFocused();await expect(popup.getByRole('option',{name:'Choice 119',exact:true})).toBeVisible();
  await expect(popup.locator('.find-pagination')).toHaveCount(0);
  await input.fill('Choice 119');await expect(popup.getByRole('option')).toHaveText(['Choice 119']);
  await page.getByRole('tab',{name:'Touch other',exact:true}).tap();await expect(input).toBeFocused();await expect(popup).toContainText('No matching options.');
  await input.fill('choice');await expect(popup.getByRole('option')).toHaveText(['Other choice','Another choice']);
  await page.getByRole('tab',{name:'Touch source',exact:true}).tap();await input.fill('Choice 119');
  await expect(popup.getByRole('option')).toHaveText(['Choice 119']);
  await expect(page.locator('#save-state')).toContainText('Editing cell');
  await page.getByRole('option',{name:'Choice 119',exact:true}).tap();
  await expect(cell(page,1,1)).toHaveText('Choice 119');await expect(cell(page,1,1)).toHaveClass(/linked/);await expect(input).toBeHidden();
  const stored=await savedCell(page,1,1);expect(stored?.binding).toBeDefined();expect(stored?.value).toBeUndefined();
  const bound=await page.evaluate(async binding=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),{allSheets,allTables}=await import(p+'model.ts') as typeof import('../../src/model'),store=await Store.open();
    try{const book=(await store.load())!.book,t=allTables(book).find(t=>t.id===binding!.table)!,field=t.columns.find(c=>c.id===binding!.column)!,s=allSheets(book).find(s=>s.id===t.sheet)!;return s.cells[`${binding!.row}:${field.column}`].value;}finally{store.close();}
  },stored?.binding);
  expect(bound).toBe('Choice 119');
  await cell(page,1,1).tap();await page.getByRole('button',{name:'Hide cell choices',exact:true}).tap();
  await page.getByRole('button',{name:'Show cell choices',exact:true}).tap();await expect(input).toHaveValue('');
  expect(await savedCell(page,1,1,false)).toEqual(stored);
  await input.press('Control+Enter');await expect(input).toBeHidden();
  expect(await savedCell(page,1,1)).toEqual(stored);
  await cell(page,1,1).tap();await page.getByRole('button',{name:'Hide cell choices',exact:true}).tap();await expect(popup).toHaveCount(0);await expect(input).toBeFocused();
  await input.fill('Own direct entry');await page.getByRole('button',{name:'Show cell choices',exact:true}).tap();await expect(popup).toContainText('No matching options.');await expect(input).toHaveValue('Own direct entry');
  await page.getByRole('button',{name:'Hide cell choices',exact:true}).tap();await input.press('Control+Enter');await expect(cell(page,1,1)).toHaveText('Own direct entry');await expect(cell(page,1,1)).not.toHaveClass(/linked/);
  await cell(page,1,1).tap();await input.fill('=not a formula');await page.getByRole('button',{name:'Custom',exact:true}).tap();await expect(input).toBeFocused();await input.fill('=still literal');await input.press('Control+Enter');
  await expect.poll(()=>savedCell(page,1,1,false)).toMatchObject({value:'=still literal'});await expect(cell(page,1,1)).not.toHaveClass(/calculated/);
  await expect(page.getByText('The committed text checkpoints are not continuous.',{exact:false})).toHaveCount(0);
  await page.screenshot({path:testInfo.outputPath('mobile-literal-mode-checkpoint-after.png')});
});

test('touch editor and dropdown follow keyboard geometry without treating viewport restoration as a commit',async({page,isMobile})=>{
  test.skip(!isMobile,'Synthetic visual viewport verifies layout, not a physical phone keyboard.');
  await fixture(page);const input=page.locator('#formula'),bar=page.locator('#formula-form');
  await cell(page,1,1).tap();
  await page.evaluate(()=>{
    const viewport=window.visualViewport!;
    Object.defineProperty(viewport,'height',{configurable:true,value:360});Object.defineProperty(viewport,'offsetTop',{configurable:true,value:20});viewport.dispatchEvent(new Event('resize'));
  });
  await expect(input).toBeFocused();
  const bounds=(await bar.boundingBox())!,popup=(await page.locator('.cell-dropdown').boundingBox())!;
  expect(bounds.y+bounds.height).toBeCloseTo(380,0);expect(popup.y).toBeGreaterThanOrEqual(20);expect(popup.y+popup.height).toBeLessThanOrEqual(bounds.y);
  await input.fill('Keyboard-dismissed entry');
  await page.evaluate(()=>{
    const viewport=window.visualViewport!;
    Object.defineProperty(viewport,'height',{configurable:true,value:innerHeight});Object.defineProperty(viewport,'offsetTop',{configurable:true,value:0});viewport.dispatchEvent(new Event('resize'));
  });
  await expect(bar).toBeVisible();await expect(page.locator('.cell-dropdown')).toBeVisible();await expect(input).toBeFocused();
  await expect(input).toHaveValue('Keyboard-dismissed entry');expect(await savedCell(page,1,1,false)).toBeUndefined();
  await page.screenshot({path:test.info().outputPath('keyboard-viewport-restoration.png')});
  await input.press('Control+Enter');await expect(bar).toBeHidden();
  expect(await savedCell(page,1,1)).toMatchObject({value:'Keyboard-dismissed entry'});
});

test('touch editor stays above a resized Chrome content viewport without mocking visualViewport',async({page,isMobile})=>{
  test.skip(!isMobile,'Android Chrome resizes both viewports for interactive-widget=resizes-content.');
  await fixture(page);
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content',/interactive-widget=resizes-content/);
  const input=page.locator('#formula'),bar=page.locator('#formula-form'),original=page.viewportSize()!;
  await cell(page,1,1).tap();await input.fill('Content-resize entry');
  await page.setViewportSize({width:original.width,height:360});
  await expect(input).toBeFocused();await expect(input).toHaveValue('Content-resize entry');
  await expect.poll(async()=>{const rect=(await bar.boundingBox())!;return Math.round(rect.y+rect.height);}).toBe(360);
  const popup=(await page.locator('.cell-dropdown').boundingBox())!,bounds=(await bar.boundingBox())!;
  expect(popup.y+popup.height).toBeLessThanOrEqual(bounds.y);
  expect((await input.boundingBox())!.y).toBeGreaterThanOrEqual(0);
  await page.setViewportSize(original);
  await expect(bar).toBeVisible();await expect(input).toBeFocused();await expect(input).toHaveValue('Content-resize entry');
  expect(await savedCell(page,1,1,false)).toBeUndefined();
  await input.press('Control+Enter');await expect(bar).toBeHidden();
  expect(await savedCell(page,1,1)).toMatchObject({value:'Content-resize entry'});
});

test('touch editor also avoids an overlay keyboard when viewport dimensions do not shrink',async({page,isMobile})=>{
  test.skip(!isMobile,'Keyboard geometry fallback for an overlay keyboard.');
  await page.addInitScript(()=>{
    const keyboard=Object.assign(new EventTarget(),{boundingRect:new DOMRect(0,0,0,0)});
    Object.defineProperty(navigator,'virtualKeyboard',{configurable:true,value:keyboard});
  });
  await fixture(page);const input=page.locator('#formula'),bar=page.locator('#formula-form');
  await cell(page,1,1).tap();await input.fill('Overlay entry');
  const original=await page.evaluate(()=>visualViewport!.height);
  await page.evaluate(()=>{
    const keyboard=(navigator as Navigator&{virtualKeyboard:EventTarget&{boundingRect:DOMRect}}).virtualKeyboard;
    keyboard.boundingRect=new DOMRect(0,380,innerWidth,innerHeight-380);keyboard.dispatchEvent(new Event('geometrychange'));
  });
  expect(await page.evaluate(()=>visualViewport!.height)).toBe(original);
  await expect.poll(async()=>{const rect=(await bar.boundingBox())!;return Math.round(rect.y+rect.height);}).toBe(380);
  await expect(input).toBeFocused();await expect(input).toHaveValue('Overlay entry');
  const popup=(await page.locator('.cell-dropdown').boundingBox())!,bounds=(await bar.boundingBox())!;
  expect(popup.y+popup.height).toBeLessThanOrEqual(bounds.y);
  await page.evaluate(()=>{
    const keyboard=(navigator as Navigator&{virtualKeyboard:EventTarget&{boundingRect:DOMRect}}).virtualKeyboard;
    keyboard.boundingRect=new DOMRect(0,0,0,0);keyboard.dispatchEvent(new Event('geometrychange'));
  });
  await expect(bar).toBeVisible();await expect(input).toBeFocused();await expect(input).toHaveValue('Overlay entry');
  expect(await savedCell(page,1,1,false)).toBeUndefined();
  await input.press('Escape');await expect(bar).toBeHidden();
  expect(await savedCell(page,1,1)).toBeUndefined();
});

test('spreadsheet options reject an opening-release click and a cancelled press but retain deliberate selection',async({page,isMobile})=>{
  await fixture(page);
  const target=cell(page,1,1),popup=page.locator('.cell-dropdown');
  if(isMobile)await target.tap();else await target.click();
  await expect(popup).toBeVisible();
  const option=popup.getByRole('option',{name:'Choice 000',exact:true});
  await option.evaluate(button=>button.dispatchEvent(new PointerEvent('click',{bubbles:true,detail:1,pointerId:71,pointerType:'touch',isPrimary:true})));
  await expect(popup).toBeVisible();expect(await savedCell(page,1,1,false)).toBeUndefined();
  await page.screenshot({path:test.info().outputPath('opening-release-ignored.png')});
  await option.dispatchEvent('pointerdown',{pointerId:72,pointerType:'touch',isPrimary:true,button:0,clientX:10,clientY:10});
  await option.dispatchEvent('pointercancel',{pointerId:72,pointerType:'touch'});
  await option.evaluate(button=>button.dispatchEvent(new PointerEvent('click',{bubbles:true,detail:1,pointerId:72,pointerType:'touch',isPrimary:true})));
  await expect(popup).toBeVisible();expect(await savedCell(page,1,1,false)).toBeUndefined();
  if(isMobile)await option.tap();else await option.click();
  await expect(popup).toHaveCount(0);await expect(target).toHaveText('Choice 000');
  expect((await savedCell(page,1,1))?.binding).toBeDefined();
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  expect(await savedCell(page,1,1)).toBeUndefined();
});

test('passive spreadsheet input blur preserves filtering and cancellation without saving a choice',async({page,isMobile})=>{
  test.skip(!isMobile,'Touch formula focus lifecycle.');
  await fixture(page);const input=page.locator('#formula'),popup=page.locator('.cell-dropdown');
  await cell(page,1,1).tap();await input.fill('Choice 11');
  await expect(popup.getByRole('option')).toHaveCount(10);
  await input.evaluate(input=>(input as HTMLTextAreaElement).blur());
  await expect(popup).toBeVisible();expect(await savedCell(page,1,1,false)).toBeUndefined();
  await input.focus();await expect(input).toHaveValue('Choice 11');
  await input.press('Escape');await expect(popup).toHaveCount(0);
  expect(await savedCell(page,1,1)).toBeUndefined();
});

test('touch nutrition quantities default to decimals but retain full-keyboard drafts and field identity',async({page,isMobile})=>{
  test.skip(!isMobile,'Native keyboard hints apply to compact touch editing.');
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),{blankSheet,key,uid}=await import(p+'model.ts') as typeof import('../../src/model'),store=await Store.open();
    try{
      const state=(await store.load())!,s=blankSheet('Numeric Master',30,8),headers=['Date','Weight','Food','Amount (g)','Amount','Unit','isDay'];
      const table={id:uid(),name:'Master',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,3).map(r=>r.id),columns:headers.map((name,i)=>({id:uid(),column:s.columns[i].id,name}))};
      headers.forEach((value,i)=>s.cells[key(s.rows[0].id,s.columns[i].id)]={value});
      s.cells[key(s.rows[1].id,s.columns[0].id)]={value:46000,format:{number:'date'}};
      s.cells[key(s.rows[1].id,s.columns[1].id)]={value:79};
      s.cells[key(s.rows[1].id,s.columns[6].id)]={value:true};
      state.book.sheets.unshift(s);state.book.tables.push(table);await store.save(state.book,state.version,'Synthetic keyboard field fixture');
    }finally{store.close();}
  });
  await page.reload();const input=page.locator('#formula');
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await cell(page,1,1).tap();await cell(page,2,1).tap();await cell(page,2,1).dispatchEvent('dblclick');
  await expect(page.locator('#cell-editor')).toHaveCount(0);await expect(input).toBeFocused();await input.press('Escape');
  for(const [name,columns]of [['Numeric Master',[1,3,4]],['Meals',[2]],['Ingredients',[1,2,3]]] as const){
    await page.getByRole('button',{name,exact:true}).click();
    for(const column of columns){await cell(page,1,column).tap();await expect(input).toHaveAttribute('inputmode','decimal');await input.press('Escape');}
  }
  await cell(page,1,1).tap();await input.fill('1/2');
  await input.evaluate(input=>(input as HTMLInputElement).setSelectionRange(1,2));
  await page.getByRole('button',{name:'Use full keyboard',exact:true}).tap();
  await expect(input).toHaveAttribute('inputmode','text');await expect(input).toHaveValue('1/2');await expect(input).toBeFocused();
  expect(await input.evaluate(input=>[(input as HTMLInputElement).selectionStart,(input as HTMLInputElement).selectionEnd])).toEqual([1,2]);
  await page.getByRole('button',{name:'Use number keyboard',exact:true}).tap();
  await expect(input).toHaveAttribute('inputmode','decimal');await expect(input).toHaveValue('1/2');
  await input.press('Escape');await cell(page,1,0).tap();await expect(input).toHaveAttribute('inputmode','text');
  await expect(page.locator('.touch-keyboard-toggle')).toBeHidden();await input.press('Escape');
  await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),{renameColumn}=await import(p+'model.ts') as typeof import('../../src/model'),store=await Store.open();
    try{const state=(await store.load())!,table=state.book.tables.find(t=>t.name==='Ingredients')!;renameColumn(state.book,table,table.columns[1].id,'Portion mass');await store.save(state.book,state.version,'Rename keyboard field');}finally{store.close();}
  });
  await page.reload();await cell(page,1,1).tap();await expect(input).toHaveAttribute('inputmode','decimal');
});

test('touch scrolling retains the original draft and explicit range selection does not open the editor',async({page,isMobile})=>{
  test.skip(!isMobile,'Touch-only selection and virtualized editing.');
  await fixture(page);const input=page.locator('#formula'),grid=page.locator('#grid-scroll');
  await cell(page,1,0).tap();await input.fill('Draft kept while scrolling');
  await grid.evaluate(el=>{el.scrollTop=2200;});await expect(grid).toHaveJSProperty('scrollTop',2200);
  await expect(input).toBeFocused();await expect(input).toHaveValue('Draft kept while scrolling');await expect(cell(page,1,0)).toHaveCount(0);
  await input.press('Enter');expect(await savedCell(page,1,0)).toMatchObject({value:'Draft kept while scrolling'});
  await page.locator('[data-action="top"]').click();await page.getByRole('button',{name:'Rows & columns',exact:true}).tap();await page.getByRole('button',{name:'Select a range',exact:true}).tap();await page.getByRole('button',{name:'Drag to select cells',exact:true}).tap();
  const start=(await cell(page,1,0).boundingBox())!,end=(await cell(page,3,1).boundingBox())!;
  await page.mouse.move(start.x+20,start.y+15);await page.mouse.down();await page.mouse.move(end.x+20,end.y+15,{steps:5});await page.mouse.up();
  await expect(page.locator('.selection-count')).toHaveText('6 cells');await expect(input).toBeHidden();
});

test('expanded touch editing retains multiline text and wrapping without a competing bottom editor',async({page,isMobile})=>{
  test.skip(!isMobile,'Touch-specific transition out of the compact editor.');
  await fixture(page);const target=cell(page,1,0),text='A long first line\nSecond line stays intact';
  await target.dblclick();const expanded=page.locator('#cell-editor');
  await expect(expanded).toBeFocused();await expect(page.locator('#formula-form')).toBeHidden();
  await expanded.fill(text);await expanded.press('Control+Enter');
  expect(await savedCell(page,1,0)).toMatchObject({value:text,format:{wrap:false},note:'Keep note'});
  await target.dblclick();await expect(expanded).toHaveValue(text);await expanded.fill('Discard');await expanded.press('Escape');
  await expect(target).toHaveText(text);await expect(target).toHaveCSS('white-space','nowrap');
});

test('touch navigation remains tappable and commits drafts before changing DD or jumping rows',async({page,isMobile})=>{
  test.skip(!isMobile,'Touch editor must not cover or move navigation during a tap.');
  await fixture(page);const input=page.locator('#formula');
  await cell(page,1,0).tap();await input.fill('Saved before DD');
  await page.getByRole('button',{name:'Open DD',exact:true}).tap();await expect(page.getByRole('button',{name:'Close DD',exact:true})).toBeVisible();
  expect(await savedCell(page,1,0)).toMatchObject({value:'Saved before DD'});
  await page.getByRole('button',{name:'Close DD',exact:true}).tap();
  await cell(page,2,0).tap();await input.fill('Saved before jump');await goToRow(page,121);
  await expect(cell(page,120,0)).toHaveClass(/active/);
  expect(await savedCell(page,2,0)).toMatchObject({value:'Saved before jump'});
});

test('native touch panning scrolls the grid without mistaking a swipe for an edit tap',async({page,isMobile})=>{
  test.skip(!isMobile,'Uses Chromium touch input, not a programmatic scroll.');
  await fixture(page);const grid=page.locator('#grid-scroll'),bounds=(await grid.boundingBox())!,session=await page.context().newCDPSession(page);
  const x=bounds.x+100,y=bounds.y+Math.min(300,bounds.height-30);
  try{
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    for(let i=1;i<=5;i++){await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-i*35}]});await page.waitForTimeout(20);}
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await expect.poll(()=>grid.evaluate(el=>el.scrollTop)).toBeGreaterThan(100);
    await expect(page.locator('#formula-form')).toBeHidden();
  }finally{await session.detach();}
});
