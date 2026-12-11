import {expect,test,type Page} from './public-corrections';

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

test('7d30 Amount cells retain slash entry, save, Undo and unrelated Grams keyboards',async({page,isMobile},info)=>{
  await fixture(page);
  await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),
      {setInput,uid}=await import(p+'model.ts') as typeof import('../../src/model'),store=await Store.open();
    try{
      const state=(await store.load())!,book=state.book,s=book.sheets.find(sheet=>sheet.name==='Touch input')!;
      const table={id:uid(),name:'Keyboard quantities',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,4).map(row=>row.id),
        columns:['Amount','Amount (g)','Conversion Amount','Grams','Unit','Calories'].map((name,index)=>({id:uid(),name,column:s.columns[index].id}))};
      book.tables.push(table);
      for(const field of table.columns)setInput(book,s,table.header,field.column,field.name);
      setInput(book,s,table.rows[0],table.columns[0].column,'1');
      await store.save(book,state.version,'Synthetic Amount keyboard cells');
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Touch input',exact:true}).click();
  const formula=page.locator('#formula');
  for(const column of [0,1,2]){
    const target=cell(page,1,column);
    if(isMobile)await target.tap();else await target.click();
    await formula.focus();await expect(formula).toHaveAttribute('inputmode','text');
    if(!isMobile){
      await page.locator('#grid-scroll').focus();await page.keyboard.press('F2');
      await expect(page.getByRole('textbox',{name:'Edit selected cell',exact:true})).toHaveAttribute('inputmode','text');
      await page.keyboard.press('Escape');
    }else await formula.press('Escape');
  }
  if(isMobile)await cell(page,1,3).tap();else await cell(page,1,3).click();
  await formula.focus();await expect(formula).toHaveAttribute('inputmode','decimal');await formula.press('Escape');
  if(isMobile)await cell(page,1,0).tap();else await cell(page,1,0).click();
  await formula.fill('1/2');
  if(isMobile)await page.getByRole('button',{name:'Finish cell edit',exact:true}).tap();else await formula.press('Enter');
  await expect(cell(page,1,0)).toHaveText('1/2');
  const saved=await savedCell(page,1,0);expect(saved?.value).toBe('1/2');expect(saved?.fractionInput).toBeUndefined();
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(formula).toHaveValue('1');
  await expect.poll(async()=>(await savedCell(page,1,0,false))?.value).toBe(1);
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect(formula).toHaveValue('1/2');
  await expect.poll(async()=>(await savedCell(page,1,0,false))?.value).toBe('1/2');
  await formula.press('Escape');
  await page.reload();await expect(formula).toHaveValue('1/2');
  if(isMobile)await cell(page,2,0).tap();else await cell(page,2,0).click();
  await expect(cell(page,1,0)).toHaveText('1/2');
  if(isMobile)await cell(page,1,0).tap();else await cell(page,1,0).click();
  await formula.focus();await expect(formula).toHaveAttribute('inputmode','text');await expect(formula).toHaveValue('1/2');
  await page.screenshot({path:info.outputPath('amount-grid-product.png'),fullPage:false});
  await info.attach('amount-keyboard-scope',{body:JSON.stringify({browserInputs:'Actual text inputmode on Amount/Amount(g)/Conversion Amount; Grams decimal unchanged',fraction:saved,androidKeyboardObserved:false}),contentType:'application/json'});
});
