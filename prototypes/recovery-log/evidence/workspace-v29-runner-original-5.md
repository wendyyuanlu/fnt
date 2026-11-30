# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: recovery-workspace.spec.ts >> native selected packages retain mixed assets and require a same-name byte choice before Apply
- Location: tests\browser\recovery-workspace.spec.ts:499:1

# Error details

```
Error: expect(locator).not.toContainText(expected) failed

Locator: locator('dialog[open][data-recovery-active]').locator('.recovery-note').filter({ hasText: 'photo files unavailable' })
Expected substring: not "breakfast-demo.png"
Received string: "2 photo files unavailable: breakfast-demo.png, genuinely-missing.png. No substitution from current files."
Timeout: 5000ms

Call log:
  - Expect "not toContainText" locator('dialog[open][data-recovery-active]').locator('.recovery-note').filter({ hasText: 'photo files unavailable' }) with timeout 5000ms
  - waiting for locator('dialog[open][data-recovery-active]').locator('.recovery-note').filter({ hasText: 'photo files unavailable' })
    14 × locator resolved to <div class="recovery-note page-note warning">2 photo files unavailable: breakfast-demo.png, ge…</div>
       - unexpected value "2 photo files unavailable: breakfast-demo.png, genuinely-missing.png. No substitution from current files."

```

```yaml
- text: "2 photo files unavailable: breakfast-demo.png, genuinely-missing.png. No substitution from current files."
```

# Test source

```ts
  415 | 
  416 | test('source comparison does not pause enabled auto-sync and retains only actual reviews',async({page})=>{
  417 |   await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[name=sync-start][value=device]').check();
  418 |   await modal(page).locator('[data-do=enable-sync]').click();await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  419 |   const before=await savedBook(page),old=await state(page);await modal(page).locator('[data-map=compare]').click();
  420 |   const frame=page.frameLocator('iframe[title="Compare versions"]');await expect(frame.locator('#totals')).not.toContainText('Reading');
  421 |   await frame.getByRole('button',{name:'Back to workbook',exact:true}).click();
  422 |   expect(await savedBook(page)).toBe(before);expect((await state(page)).autoSync).toBe(true);expect((await state(page)).connected).toBe(old.connected);
  423 |   await modal(page).locator('details:has([data-do=connection]) > summary').click();
  424 |   await modal(page).locator('[data-do=connection]').click();await modal(page).locator('[data-do=previous]').click();
  425 |   await expect(modal(page).getByRole('button',{name:'Open read-only',exact:true})).toHaveCount(1);
  426 |   expect((await state(page)).reviews[0].stage).toBe('draft');
  427 | });
  428 | 
  429 | test('original native Compare controls and header glyphs target both sources directly',async({page})=>{
  430 |   const fixture=(await state(page)).backups[0];await modal(page).locator('[data-map=compare]').click();
  431 |   const frame=page.frameLocator('iframe[title="Compare versions"]');await expect(frame.locator('#totals')).not.toContainText('Reading');
  432 |   await expect(frame.locator('.source-side-selector,.source-tools')).toHaveCount(0);
  433 |   await frame.locator('#left-github').click();await frame.locator('[data-upload]').first().click();
  434 |   await frame.locator('#right-file').setInputFiles({name:'selected-backup.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  435 |   await expect(frame.locator('#left-kind')).toContainText('Pixel');await expect(frame.locator('#right-kind')).toHaveText('selected-backup.fnt.json');
  436 |   for(const side of ['left','right']){
  437 |     await expect(frame.locator(`#${side}-commits`)).toContainText('Commits');
  438 |     await expect(frame.locator(`#${side}-github`)).toContainText('Uploads');
  439 |     for(const action of ['commits','github'])await expect(frame.locator(`#${side}-${action}`)).not.toHaveClass(/icon-button/);
  440 |   }
  441 |   for(const width of [1440,390,320]){
  442 |     await page.setViewportSize({width,height:770});
  443 |     await expect(frame.locator('.source-actions .toolbar-icon')).toHaveCount(4);
  444 |     for(const glyph of await frame.locator('.source-actions .toolbar-icon').all()){const box=(await glyph.boundingBox())!;expect(box.width).toBe(14);expect(box.height).toBe(14);}
  445 |     for(const control of await frame.locator('.source-actions button,.source-actions .file-action').all()){
  446 |       const box=(await control.boundingBox())!;
  447 |       expect(box.height).toBeCloseTo(width<720?30:27.2,1);
  448 |     }
  449 |   }
  450 | });
  451 | 
  452 | test('comparison choices return intact from its final confirmation',async({page})=>{
  453 |   const before=await savedBook(page);await modal(page).locator('[data-map=compare]').click();
  454 |   const frame=page.frameLocator('iframe[title="Compare versions"]');await expect(frame.locator('#totals')).toContainText('2 differences');
  455 |   await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();
  456 |   const choices=await frame.locator('#selection-progress').textContent();
  457 |   await frame.locator('#submit-decision').click();
  458 |   await expect(modal(page).getByRole('heading',{name:'Apply merge to this device',exact:true})).toBeVisible();
  459 |   await modal(page).locator('[data-do=back]').click();
  460 |   await expect(frame.locator('#selection-progress')).toHaveText(choices!);expect(await savedBook(page)).toBe(before);
  461 | });
  462 | 
  463 | test('Compare applies only after its one external confirmation and preserves the source pair',async({page})=>{
  464 |   const before=await savedBook(page),original=await state(page),count=original.history.length;
  465 |   await modal(page).locator('[data-map=compare]').click();
  466 |   const frame=page.frameLocator('iframe[title="Compare versions"]');
  467 |   await expect(frame.locator('#totals')).toContainText('2 differences');
  468 |   await frame.locator('.bulk-disclosure > summary').click();
  469 |   await frame.locator('#bulk-buttons button[data-pick=right]').click();
  470 |   await frame.locator('#submit-decision').click();
  471 |   await expect(modal(page).getByRole('heading',{name:'Apply merge to this device',exact:true})).toBeVisible();
  472 |   expect(await savedBook(page)).toBe(before);expect((await state(page)).history.length).toBe(count);
  473 |   await modal(page).locator('[data-do=apply]').click();
  474 |   await expect(modal(page).getByRole('heading',{name:'Synthetic merge applied',exact:true})).toBeVisible();
  475 |   expect(await savedBook(page)).not.toBe(before);
  476 |   const after=await state(page);
  477 |   expect(after.history.length).toBe(count+1);
  478 |   expect(after.syncedCopy).toEqual(original.syncedCopy);
  479 | });
  480 | 
  481 | test('actual review choices and pinned sources survive reload for read-only reopening',async({page})=>{
  482 |   await modal(page).locator('[data-map=compare]').click();
  483 |   const frame=page.frameLocator('iframe[title="Compare versions"]');
  484 |   await expect(frame.locator('#totals')).toContainText('2 differences');
  485 |   await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();
  486 |   await frame.getByRole('button',{name:'Back to workbook',exact:true}).click();
  487 |   const records=(await state(page)).reviews;
  488 |   expect(records.length).toBeGreaterThan(0);expect(records.at(-1).review.view.choices).toHaveLength(2);
  489 |   await page.reload();await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[data-do=previous-auto]').click();
  490 |   await modal(page).locator('[data-do=review-0]').click();
  491 |   await expect(frame.locator('header.top h1')).toContainText('read-only');
  492 |   await expect(frame.locator('#source-auth-note')).toContainText('Preserved source pair');
  493 |   await expect(frame.locator('#source-auth-note a')).toHaveCount(0);
  494 |   await expect(frame.locator('#selection-progress')).toContainText('2');
  495 |   await expect(frame.locator('#apply-selection')).toBeDisabled();
  496 |   expect((await state(page)).reviews).toEqual(records);
  497 | });
  498 | 
  499 | test('native selected packages retain mixed assets and require a same-name byte choice before Apply',async({page})=>{
  500 |   const left=(await state(page)).backups[0],right=structuredClone(left);
  501 |   left.missingPhotos=['genuinely-missing.png'];right.missingPhotos=[...left.missingPhotos];left.requiredPhotos=7;right.requiredPhotos=7;
  502 |   const sheet=right.book.sheets[0];sheet.cells[`${sheet.rows[1].id}:${sheet.columns[2].id}`].value=167;
  503 |   right.assets[0].data='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aE1kAAAAASUVORK5CYII=';
  504 |   const original=right.assets.find((asset:{kind:string})=>asset.kind==='excel');right.assets.push({...original,name:'retained-right.xlsx'});
  505 |   await modal(page).locator('[data-map=compare]').click();
  506 |   const frame=page.frameLocator('iframe[title="Compare versions"]');
  507 |   await expect(frame.locator('#totals')).not.toContainText('Reading');
  508 |   await frame.locator('#left-file').setInputFiles({name:'chosen-left.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(left))});
  509 |   await frame.locator('#right-file').setInputFiles({name:'chosen-right.fnt.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(right))});
  510 |   await expect(frame.locator('#totals')).toContainText('1 difference');
  511 |   await frame.locator('.bulk-disclosure > summary').click();await frame.locator('#bulk-buttons button[data-pick=right]').click();await frame.locator('#submit-decision').click();
  512 |   await expect(modal(page).locator('[data-do=apply]')).toBeDisabled();
  513 |   await expect(modal(page).locator('.recovery-note').filter({hasText:'photo files unavailable'})).toHaveCount(1);
  514 |   await expect(modal(page).locator('.recovery-note').filter({hasText:'photo files unavailable'})).toContainText('genuinely-missing.png');
> 515 |   await expect(modal(page).locator('.recovery-note').filter({hasText:'photo files unavailable'})).not.toContainText(left.assets[0].name);
      |                                                                                                       ^ Error: expect(locator).not.toContainText(expected) failed
  516 |   await expect(modal(page).locator('.recovery-note').filter({hasText:'awaiting a source choice, not missing'})).toHaveCount(1);
  517 |   await modal(page).locator('[data-asset][value=left]').check();
  518 |   await modal(page).locator('[data-remote]').uncheck();await modal(page).locator('[data-do=apply]').click();
  519 |   await expect(modal(page).getByRole('heading',{name:'Synthetic merge applied',exact:true})).toBeVisible();
  520 |   const after=await state(page);
  521 |   expect(after.currentPackage.assets.find((asset:{name:string})=>asset.name===left.assets[0].name).data).toBe(left.assets[0].data);
  522 |   expect(after.currentPackage.assets.some((asset:{name:string})=>asset.name==='retained-right.xlsx')).toBe(true);
  523 |   expect(after.currentPackage.missingPhotos).toEqual(['genuinely-missing.png']);
  524 |   expect(after.reviews.at(-1).stage).toBe('applied');expect(after.autoSync).toBe(false);
  525 | });
  526 | 
  527 | test('Excel import/export and originals stay discoverable outside primary recovery intents',async({page})=>{
  528 |   await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();
  529 |   await modal(page).locator('[data-do=import]').click();
  530 |   await expect(modal(page).locator('[data-do=ingredients]')).toBeVisible();await expect(modal(page).locator('[data-do=meals]')).toBeVisible();await expect(modal(page).locator('[data-do=master]')).toBeVisible();
  531 |   await modal(page).locator('[data-do=back]').click();await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();
  532 |   await modal(page).locator('[data-do=export]').click();
  533 |   await expect(modal(page).locator('[data-do=original]')).toBeVisible();
  534 |   await modal(page).locator('[data-do=embedded]').click();await expect(modal(page)).toContainText('export-time Excel snapshot');
  535 |   await expect(modal(page).locator('[data-file]')).toHaveCount(1);
  536 | });
  537 | 
  538 | for(const target of ['Ingredients','Meals','Master','Replace all'] as const)test(`reviewed ${target} import preserves data first and applies its exact target`,async({page})=>{
  539 |   await modal(page).locator('[data-map=sync]').click();await modal(page).locator('[name=sync-start][value=device]').check();
  540 |   await modal(page).locator('[data-do=enable-sync]').click();await expect(modal(page).locator('[data-sync-status]')).toContainText('acknowledged');
  541 |   const before:Workbook=JSON.parse(await savedBook(page)),old=await state(page);
  542 |   await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();await modal(page).locator('[data-do=import]').click();
  543 |   if(target==='Replace all')await modal(page).getByText('Advanced import',{exact:true}).click();
  544 |   await modal(page).locator(`[data-do=${target==='Replace all'?'replace':target.toLowerCase()}]`).click();
  545 |   await modal(page).locator('[data-do=choose]').click();
  546 |   if(target==='Master'){
  547 |     await expect(modal(page).locator('[data-do=apply]')).toHaveCount(0);expect(await savedBook(page)).toBe(JSON.stringify(before));
  548 |     await modal(page).locator('[data-do=resolve]').click();
  549 |   }
  550 |   if(target==='Meals')await expect(modal(page)).toContainText('Replace current Meals with 2');
  551 |   await modal(page).locator('[data-do=apply]').click();expect(await savedBook(page)).toBe(JSON.stringify(before));
  552 |   await modal(page).locator('[data-do=apply]').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  553 |   await expect(modal(page).getByRole('heading',{name:'Synthetic import applied',exact:true})).toBeVisible();
  554 |   const after:Workbook=JSON.parse(await savedBook(page)),next=await state(page);
  555 |   expect(next.history).toHaveLength(old.history.length+1);expect(next.history[0].book).toEqual(before);
  556 |   expect(next.autoSync).toBe(false);expect(next.connected).toBe(false);expect(next.syncedCopy).toEqual(old.syncedCopy);
  557 |   if(target==='Replace all'){
  558 |     expect(next.currentPackage.assets).toEqual([]);expect(next.currentPackage.missingPhotos).toHaveLength(6);
  559 |     expect(next.history[0].assets).toEqual(old.currentPackage.assets);
  560 |   }else{
  561 |     const sheet=after.sheets.find(s=>s.name===target)!,prior=before.sheets.find(s=>s.name===target)!;
  562 |     const table=after.tables.find(t=>t.sheet===sheet.id)!,priorTable=before.tables.find(t=>t.sheet===prior.id)!;
  563 |     expect(table.rows).toHaveLength(target==='Meals'?2:priorTable.rows.length+(target==='Ingredients'?3:4));
  564 |     for(const retained of before.sheets.filter(s=>s.name!==target))expect(after.sheets.find(s=>s.id===retained.id)).toEqual(retained);
  565 |     if(target==='Meals'){
  566 |       const archived=after.sheets.find(s=>s.name==='Meals_PreImport')!;
  567 |       expect(after.tables.find(t=>t.sheet===archived.id)!.rows).toHaveLength(priorTable.rows.length);
  568 |       const row=table.rows[0],food=sheet.cells[`${row}:${sheet.columns[1].id}`];
  569 |       expect(food.value).toBe('Baby spinach');
  570 |     }
  571 |     if(target==='Master')expect(sheet.cells[`${table.rows.at(-4)}:${sheet.columns[0].id}`].value).toBe('2026-11-28');
  572 |   }
  573 | });
  574 | 
  575 | for(const action of ['import','sample'] as const)test(`${action} preservation failure blocks replacement and retry does not duplicate application`,async({page})=>{
  576 |   const before=await savedBook(page),count=(await state(page)).history.length;
  577 |   if(action==='import'){
  578 |     await modal(page).getByText('Excel, settings and advanced actions',{exact:true}).click();await modal(page).locator('[data-do=import]').click();
  579 |     await modal(page).locator('[data-do=ingredients]').click();await modal(page).locator('[data-do=choose]').click();await modal(page).locator('[data-do=apply]').click();
  580 |   }else{
  581 |     await modal(page).locator('details[data-review-only] > summary').click();await modal(page).locator('[data-do=sample]').click();
  582 |   }
  583 |   await failPreservation(page,count);await modal(page).locator('[data-do=apply]').click();
  584 |   await expect(modal(page).getByRole('heading',{name:'Action not completed',exact:true})).toBeVisible();
  585 |   expect(await savedBook(page)).toBe(before);expect((await state(page)).history).toHaveLength(count);
  586 |   await modal(page).locator('[data-do=retry]').click();
  587 |   await modal(page).locator('[data-do=apply]').evaluate(button=>{(button as HTMLButtonElement).click();(button as HTMLButtonElement).click();});
  588 |   await expect(modal(page).getByRole('heading',{name:action==='import'?'Synthetic import applied':'Backups & recovery',exact:true})).toBeVisible();
  589 |   expect((await state(page)).history).toHaveLength(count+1);expect(await savedBook(page)).not.toBe(before);
  590 | });
  591 | 
```