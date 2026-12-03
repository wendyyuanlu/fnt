import {test,expect,type Page} from '@playwright/test';
import {blankSheet,key,type Workbook} from '../../src/model';

async function localBook(page:Page){
  return page.evaluate(async()=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book;}finally{store.close();}
  });
}
test('committed cell checkpoints separate raw-only navigation from native writes and bridge an exhausted local branch',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(String(error)));
  const sheet=blankSheet('Synthetic committed checkpoints',4,3),origin='Origin',value=(count:number)=>origin+'A'.repeat(count);
  const columns=sheet.columns.map((column,index)=>({id:`committed-field-${index}`,column:column.id,name:index===0?origin:index===1?value(40):'Other'}));
  for(const column of columns)sheet.cells[key(sheet.rows[0].id,column.column)]={value:column.name};
  sheet.cells[key(sheet.rows[1].id,sheet.columns[2].id)]={value:'Non-text selection'};
  const fixture:Workbook={
    schema:1,id:'synthetic-committed-checkpoints',title:'Synthetic committed checkpoints',revision:0,sheets:[sheet],names:[],pickerSources:{},
    tables:[{id:'committed-table',name:'Committed checkpoints',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1).map(row=>row.id),columns}]
  };
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toHaveText('Saved locally + recovery checkpoint');
  await page.evaluate(async book=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const current=(await store.load())!;book.catalogMigrations=current.book.catalogMigrations;
      await store.save(book,current.version,'Synthetic committed checkpoint fixture');sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);
    }finally{store.close();}
  },fixture);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.locator('#grid-scroll td[data-r="0"][data-c="0"]').click();
  await page.clock.install();
  const formula=page.locator('#formula'),undo=page.locator('.toolbar [data-action="undo"]'),redo=page.locator('.toolbar [data-action="redo"]');
  const persisted=()=>page.evaluate(async()=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!;return{version:state.version,book:state.book};}finally{store.close();}
  });
  await formula.focus();await formula.press('End');await formula.pressSequentially('A'.repeat(100));
  await formula.press('Enter');await page.clock.runFor(400);
  expect((await persisted()).book.tables[0].columns[0].name).toBe(value(100));
  await undo.click();await expect(formula).toHaveValue(value(80));await page.clock.runFor(400);
  const eighty=await persisted();expect(eighty.book.tables[0].columns[0].name).toBe(value(80));
  await undo.click();await expect(formula).toHaveValue(value(40));await page.clock.runFor(400);
  await expect(page.locator('#error')).toContainText('Column names must be nonempty and unique');
  expect(await persisted()).toEqual(eighty);
  const caret=await formula.evaluate((input:HTMLTextAreaElement)=>({start:input.selectionStart,end:input.selectionEnd,direction:input.selectionDirection}));
  const savedEditor=()=>page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!;return(await store.undoHistory(state.version,state.book.id))?.textEditor??null;}
    finally{store.close();}
  });
  await expect.poll(savedEditor).toMatchObject({stack:'undo',cursor:1,...caret});
  await page.reload();await expect(formula).toHaveValue(value(40));await expect(formula).toBeFocused();
  expect(await formula.evaluate((input:HTMLTextAreaElement)=>({start:input.selectionStart,end:input.selectionEnd,direction:input.selectionDirection}))).toEqual(caret);
  expect(await persisted()).toEqual(eighty);
  await formula.press('Escape');await page.clock.runFor(400);await expect.poll(savedEditor).toBeNull();
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await expect(formula).toHaveValue(value(80));await expect(formula).not.toBeFocused();
  expect(await persisted()).toEqual(eighty);expect(await savedEditor()).toBeNull();
  await expect(redo).toBeEnabled();await redo.click();await expect(formula).toHaveValue(value(80));await page.clock.runFor(400);
  expect(await persisted()).toEqual(eighty);
  await redo.click();await expect(formula).toHaveValue(value(100));await page.clock.runFor(400);
  expect((await persisted()).book.tables[0].columns[0].name).toBe(value(100));

  await undo.click();await undo.click();await expect(formula).toHaveValue(value(40));await page.clock.runFor(400);
  const beforeBranch=await persisted();
  await formula.press('End');await formula.pressSequentially('B');
  await formula.press('Control+z');await expect(formula).toHaveValue(value(40));
  expect(await persisted()).toEqual(beforeBranch);
  await expect(undo).toBeEnabled();await undo.click();await expect(formula).toHaveValue(origin);await page.clock.runFor(400);
  expect((await persisted()).book.tables[0].columns[0].name).toBe(origin);
  await redo.click();await expect(formula).toHaveValue(value(40));await page.clock.runFor(400);
  expect((await persisted()).book.tables[0].columns[0].name).toBe(value(80));
  await redo.click();await expect(formula).toHaveValue(value(40)+'B');await page.clock.runFor(400);
  expect((await persisted()).book.tables[0].columns[0].name).toBe(value(40)+'B');
  await expect(redo).toBeDisabled();
  await page.locator('#grid-scroll td[data-r="1"][data-c="2"]').click();
  await expect(formula).toHaveValue('Non-text selection');
  await page.locator('.toolbar [data-action="bold"]').click();
  await undo.click();await expect(formula).toHaveValue('Non-text selection');
  await page.clock.runFor(400);
  expect((await persisted()).book.sheets[0].cells[key(sheet.rows[1].id,sheet.columns[2].id)].format?.bold).not.toBe(true);
  await redo.click();await expect(formula).toHaveValue('Non-text selection');
  await page.clock.runFor(400);
  expect((await persisted()).book.sheets[0].cells[key(sheet.rows[1].id,sheet.columns[2].id)].format?.bold).toBe(true);
  expect(errors).toEqual([]);
});
for(const accept of [false,true])test(`conversion confirmation ${accept?'retains captured grouped checkpoints':'cancels without enrolling captured checkpoints'}`,async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(String(error)));
  const main=blankSheet('Synthetic conversion consumer',3,3),source=blankSheet('Synthetic conversion records',3,3);
  const fields=['From','Factor','To'].map((name,index)=>({id:`checkpoint-conversion-${index}`,column:source.columns[index].id,name}));
  const table={id:'checkpoint-conversion-table',name:'Checkpoint conversion records',sheet:source.id,header:source.rows[0].id,rows:[source.rows[1].id],columns:fields};
  for(const field of fields)source.cells[key(table.header,field.column)]={value:field.name};
  source.cells[key(table.rows[0],fields[0].column)]={value:'g'};
  source.cells[key(table.rows[0],fields[1].column)]={value:1};
  source.cells[key(table.rows[0],fields[2].column)]={value:'kg'};
  main.cells[key(main.rows[0].id,main.columns[0].id)]={binding:{table:table.id,row:table.rows[0],column:fields[1].id}};
  const fixture:Workbook={
    schema:1,id:'synthetic-confirmed-text-checkpoints',title:'Synthetic confirmation checkpoints',revision:0,sheets:[main],tables:[],names:[],pickerSources:{},
    dropdownData:{sheets:[source],tables:[table]},
    references:[{id:'checkpoint-conversions',name:'Checkpoint conversions',kind:'conversions',table:table.id,column:fields[0].id,archivedRows:[],
      conversion:{from:fields[0].id,factor:fields[1].id,to:fields[2].id}}]
  };
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toHaveText('Saved locally + recovery checkpoint');
  await page.evaluate(async book=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const current=(await store.load())!;book.catalogMigrations=current.book.catalogMigrations;
      await store.save(book,current.version,'Synthetic text confirmation fixture');
      const source=book.dropdownData!.sheets[0],table=book.dropdownData!.tables[0];
      sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);
      sessionStorage.setItem('fnt-view:'+book.id,JSON.stringify({reference:'checkpoint-conversions',sheet:source.id,row:table.rows[0],column:table.columns[1].column,scroll:0,left:0}));
    }finally{store.close();}
  },fixture);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await expect(page.locator('.grid')).toHaveAttribute('aria-label','Checkpoint conversions');
  const formula=page.locator('#formula'),undo=page.locator('.toolbar [data-action="undo"]'),redo=page.locator('.toolbar [data-action="redo"]');
  const before=await localBook(page);
  await page.clock.install();await formula.focus();await formula.press('End');await formula.pressSequentially('0'.repeat(41));await formula.press('Enter');
  await expect(page.getByRole('heading',{name:'Change conversion factor?',exact:true})).toBeVisible();
  await page.clock.runFor(1000);expect(await localBook(page)).toEqual(before);
  await page.getByRole('button',{name:accept?'Confirm':'Close dialog',exact:true}).click();
  await page.clock.runFor(400);
  const factor=async()=>(await localBook(page)).dropdownData!.sheets.find(sheet=>sheet.id===source.id)!.cells[key(table.rows[0],fields[1].column)].value;
  expect(await factor()).toBe(accept?1e41:1);
  if(accept){
    await undo.click();await expect(formula).toHaveValue('1'+'0'.repeat(40));await page.clock.runFor(400);
    expect(await factor()).toBe(1e40);
    expect(await formula.evaluate((input:HTMLTextAreaElement)=>({start:input.selectionStart,end:input.selectionEnd}))).toEqual({start:41,end:41});
    await redo.click();await expect(formula).toHaveValue('1'+'0'.repeat(41));await page.clock.runFor(400);
    expect(await factor()).toBe(1e41);
    await expect(page.getByRole('heading',{name:'Change conversion factor?',exact:true})).toHaveCount(0);
  }else{
    await expect(formula).toHaveValue('1');await expect(undo).toBeDisabled();
  }
  expect(errors).toEqual([]);
});
test('buffered cell editors share grouped text Undo and restore selection without committing intermediate drafts',async({page},info)=>{
  const pageErrors:string[]=[];page.on('pageerror',error=>pageErrors.push(String(error)));
  const sheet=blankSheet('Synthetic text history',4,4);
  const book:Workbook={schema:1,id:'synthetic-cell-text-history',title:'Synthetic cell text history',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.keyboard.press('Control+s');await expect(page.locator('#save-state')).toHaveText('Saved locally + recovery checkpoint');
  await page.evaluate(async book=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!;book.catalogMigrations=state.book.catalogMigrations;
      const source='/src/references.ts',{createReference,addReferenceValue,referenceFormula}=await import(/* @vite-ignore */source) as typeof import('../../src/references');
      const choices=createReference(book,'Text history choices'),sheet=book.sheets[0];
      addReferenceValue(book,choices,'Chosen boundary');
      sheet.validations.push({id:'history-validation',sheet:sheet.id,rows:[sheet.rows[3].id],columns:[sheet.columns[1].id],source:JSON.stringify(referenceFormula(choices))});
      const columns=sheet.columns.map((column,index)=>({id:`history-field-${index}`,column:column.id,name:`History ${index}`}));
      for(const field of columns)sheet.cells[`${sheet.rows[0].id}:${field.column}`]={value:field.name};
      book.tables.push({id:'history-table',name:'History table',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1).map(row=>row.id),columns});
      await store.save(book,state.version,'Synthetic text history fixture');sessionStorage.setItem('fnt-current-sheet',book.sheets[0].id);
    }finally{store.close();}
  },book);
  await page.reload();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.locator('#grid-scroll td[data-r="1"][data-c="1"]').click();
  const initial=await localBook(page),formula=page.locator('#formula');
  await page.clock.install();
  await formula.focus();await formula.pressSequentially('a'.repeat(41));
  await expect(formula).toHaveValue('a'.repeat(41));
  await formula.press('Control+z');await expect(formula).toHaveValue('a'.repeat(40));
  expect(await formula.evaluate((input:HTMLTextAreaElement)=>({start:input.selectionStart,end:input.selectionEnd,active:document.activeElement===input}))).toEqual({start:40,end:40,active:true});
  await formula.press('Control+z');await expect(formula).toHaveValue('');
  await formula.press('Control+z');await expect(formula).toHaveValue('');
  await formula.press('Control+y');await expect(formula).toHaveValue('a'.repeat(40));
  await formula.press('Control+Shift+z');await expect(formula).toHaveValue('a'.repeat(41));
  await formula.press('Shift+ArrowLeft');await formula.press('Shift+ArrowRight');await formula.pressSequentially('b');
  await formula.press('Control+z');await expect(formula).toHaveValue('a'.repeat(41));
  await formula.fill('P'.repeat(65));await formula.press('Control+z');await expect(formula).toHaveValue('a'.repeat(41));
  await page.clock.runFor(750);await formula.pressSequentially('c');
  await formula.press('Control+z');await expect(formula).toHaveValue('a'.repeat(41));
  if(info.project.name==='desktop'){
    const inline=page.getByRole('textbox',{name:'Edit selected cell',exact:true});
    await inline.focus();await inline.press('End');await inline.pressSequentially('d');
    await inline.press('Control+z');await expect(inline).toHaveValue('a'.repeat(41));await expect(inline).toBeFocused();
  }
  expect(await localBook(page)).toEqual(initial);
  await page.locator('#grid-scroll td[data-r="1"][data-c="1"]').dblclick({timeout:5000});
  const expanded=page.locator('#cell-editor');
  await expect(expanded).toBeVisible();
  await page.clock.runFor(400);
  await expect.poll(async()=>{const current=await localBook(page);return current.sheets[0].cells[key(sheet.rows[1].id,sheet.columns[1].id)]?.value;}).toBe('a'.repeat(41));
  const committed=await localBook(page);
  await expanded.press('Control+End');await expanded.pressSequentially('e'.repeat(41));
  await page.locator('.toolbar [data-action="undo"]').click();await expect(expanded).toHaveValue('a'.repeat(41)+'e'.repeat(40));
  expect(await localBook(page)).toEqual(committed);
  await page.locator('.toolbar [data-action="undo"]').click();await expect(expanded).toHaveValue('a'.repeat(41));
  await page.locator('.toolbar [data-action="redo"]').click();await expect(expanded).toHaveValue('a'.repeat(41)+'e'.repeat(40));
  await expanded.press('Control+z');
  await expanded.evaluate((input:HTMLTextAreaElement)=>{
    input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    input.value+='\u754c'.repeat(45);input.setSelectionRange(input.value.length,input.value.length);
    input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertCompositionText',isComposing:true}));
  });
  await expect(page.locator('[data-action="undo"]')).toBeDisabled();
  await expanded.evaluate((input:HTMLTextAreaElement)=>input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'\u754c'.repeat(45)})));
  await expect(page.locator('[data-action="undo"]')).toBeEnabled();
  await expanded.press('Control+z');await expect(expanded).toHaveValue('a'.repeat(41));
  expect(await localBook(page)).toEqual(committed);
  const listenerChanges=await page.evaluateHandle(()=>{
    const changes:{operation:string;type:string}[]=[],add=window.addEventListener,remove=window.removeEventListener;
    window.addEventListener=new Proxy(add,{apply(fn,receiver,args){
      if(receiver===window&&['input','compositionend'].includes(args[0]))changes.push({operation:'add',type:args[0]});
      return Reflect.apply(fn,receiver,args);
    }});
    window.removeEventListener=new Proxy(remove,{apply(fn,receiver,args){
      if(receiver===window&&['input','compositionend'].includes(args[0]))changes.push({operation:'remove',type:args[0]});
      return Reflect.apply(fn,receiver,args);
    }});
    return{changes,restore:()=>{window.addEventListener=add;window.removeEventListener=remove;}};
  });
  const previousFormula=await formula.elementHandle();
  await expanded.press('Control+Enter');
  expect(await previousFormula!.evaluate(input=>input.isConnected)).toBe(false);
  const changes=await listenerChanges.evaluate(h=>{h.restore();return h.changes;});
  for(const type of ['input','compositionend']){
    const removed=changes.filter(change=>change.type===type&&change.operation==='remove').length;
    expect(removed).toBeGreaterThan(0);
    expect(changes.filter(change=>change.type===type&&change.operation==='add')).toHaveLength(removed);
  }
  await listenerChanges.dispose();await previousFormula!.dispose();
  await page.locator('#grid-scroll td[data-r="2"][data-c="2"]').click();
  await page.locator('#grid-scroll').focus();await page.keyboard.press('q');
  const firstKeyEditor=info.project.name==='desktop'?page.getByRole('textbox',{name:'Edit selected cell',exact:true}):formula;
  await expect(firstKeyEditor).toHaveValue('q');
  await firstKeyEditor.press('Control+z');await expect(firstKeyEditor).toHaveValue('');
  await firstKeyEditor.press('Control+y');await expect(firstKeyEditor).toHaveValue('q');
  expect(await localBook(page)).toEqual(committed);
  await firstKeyEditor.press('Escape');
  await page.locator('#grid-scroll td[data-r="0"][data-c="0"]').click();
  const beforeRefusal=await localBook(page);
  await formula.fill('');await formula.press('Enter');
  await expect(page.locator('#error')).toBeVisible();
  await formula.press('Control+z');await expect(formula).toHaveValue('History 0');
  expect(await localBook(page)).toEqual(beforeRefusal);
  await formula.press('Enter');
  await page.locator('#error .error-dismiss').click();
  if(info.project.name!=='desktop'){
    const choiceCell=page.locator('#grid-scroll td[data-r="3"][data-c="1"]');
    await choiceCell.tap();await formula.fill('Chosen');
    await page.getByRole('option',{name:'Chosen boundary',exact:true}).tap();
    await expect(choiceCell).toHaveText('Chosen boundary');await page.clock.runFor(400);
    const chosen=await localBook(page);
    expect(chosen.sheets[0].cells[key(sheet.rows[3].id,sheet.columns[1].id)]?.binding).toBeDefined();
    await choiceCell.tap();await formula.fill('Unmatched draft C');
    await expect(page.locator('.cell-dropdown')).toContainText('No matching options.');
    await formula.press('Control+z');await expect(formula).toHaveValue('Chosen boundary');
    await expect(page.getByRole('option',{name:'Chosen boundary',exact:true})).toBeVisible();
    await formula.press('Control+y');await expect(formula).toHaveValue('Unmatched draft C');
    await expect(page.locator('.cell-dropdown')).toContainText('No matching options.');
    expect(await localBook(page)).toEqual(chosen);
    await formula.press('Escape');
  }
  const lifetime=await page.evaluate(async()=>{
    const inputModule='/src/text-input-history.ts',groupsModule='/src/text-edit-groups.ts';
    const {trackTextInput}=await import(/* @vite-ignore */inputModule) as typeof import('../../src/text-input-history');
    const {TextEditGroups}=await import(/* @vite-ignore */groupsModule) as typeof import('../../src/text-edit-groups');
    const frame=document.createElement('iframe');document.body.append(frame);
    try{
      const doc=frame.contentDocument!,view=frame.contentWindow!,input=doc.createElement('textarea'),groups=new TextEditGroups();
      doc.body.append(input);
      const counts={added:0,removed:0},add=view.addEventListener,remove=view.removeEventListener;
      view.addEventListener=new Proxy(add,{apply(fn,receiver,args){
        if(['input','compositionend'].includes(args[0]))counts.added++;
        return Reflect.apply(fn,receiver,args);
      }});
      view.removeEventListener=new Proxy(remove,{apply(fn,receiver,args){
        if(['input','compositionend'].includes(args[0]))counts.removed++;
        return Reflect.apply(fn,receiver,args);
      }});
      let completed=0;const errors:string[]=[];
      const binding=trackTextInput(input,{groups:()=>groups,error:error=>errors.push(String(error)),capture:()=>()=>{completed++;}});
      input.addEventListener('compositionend',event=>event.stopPropagation(),{once:true});
      input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
      input.value='Completed';input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'Completed'}));
      binding.dispose();binding.dispose();
      const afterDispose=completed;
      await new Promise<void>(resolve=>queueMicrotask(resolve));
      input.value='Ignored';input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));
      return{counts,afterDispose,completed,errors,composing:groups.composing,value:groups.groups.at(-1)?.after.value};
    }finally{frame.remove();}
  });
  expect(lifetime).toEqual({counts:{added:2,removed:2},afterDispose:1,completed:1,errors:[],composing:false,value:'Completed'});
  expect(pageErrors).toEqual([]);await expect(page.locator('#error')).toBeHidden();
});
