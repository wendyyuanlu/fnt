import {expect,test,type Page,type Locator} from '@playwright/test';

declare global {
  interface Window {
    finishSelectionPaste?:(fail:boolean)=>void;
    selectionGeometryStats?:{reads:number;perFrame:number[]};
  }
}
async function center(locator:Locator){
  const box=(await locator.boundingBox())!;return{x:box.x+box.width/2,y:box.y+box.height/2};
}
async function tap(page:Page,locator:Locator,mobile:boolean){
  if(mobile)await locator.tap();else await locator.click();
}
async function drag(page:Page,mobile:boolean,from:{x:number;y:number},to:{x:number;y:number},during?:()=>Promise<void>){
  if(mobile){
    const cdp=await page.context().newCDPSession(page);
    try{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
      for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/5,y:from.y+(to.y-from.y)*i/5}]});
      await during?.();
    }finally{
      try{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}finally{await cdp.detach();}
    }
  }else{
    await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:5});await during?.();await page.mouse.up();
  }
}
const cell=(page:Page,r:number,c:number)=>page.locator(`td[data-r="${r}"][data-c="${c}"]`);
async function snapshot(page:Page,waitForSave=true,name='Notebook'){
  if(waitForSave)await expect(page.locator('#save-state')).toContainText(/^Saved/);
  return page.evaluate(async name=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book.sheets.find(sheet=>sheet.name===name)!;}finally{store.close();}
  },name);
}
async function tableSnapshot(page:Page,id:string){
  return page.evaluate(async id=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book.tables.find(table=>table.id===id)!;}finally{store.close();}
  },id);
}
async function dropdownFixture(page:Page,value?:string){
  await page.evaluate(async value=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find(sheet=>sheet.name==='Notebook')!;
      s.cells[`${s.rows[3].id}:${s.columns[0].id}`]=value===undefined?{}:{value};
      s.validations.push({id:'autofill-dd',sheet:s.id,rows:[s.rows[3].id],columns:[s.columns[0].id],source:'Options',values:['Option 1','Option 2']});
      await store.save(state.book,state.version,'Disposable Autofill dropdown fixture');
    }finally{store.close();}
  },value);
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Notebook'}).click();
}
async function masterFixture(page:Page){
  await page.evaluate(async()=>{
    const storagePath='/src/storage.ts',modelPath='/src/model.ts',dayPath='/src/day-logging.ts';
    const {Store}=await import(/* @vite-ignore */storagePath) as typeof import('../../src/storage');
    const {blankSheet,setInput}=await import(/* @vite-ignore */modelPath) as typeof import('../../src/model');
    const {masterLogging}=await import(/* @vite-ignore */dayPath) as typeof import('../../src/day-logging');
    const store=await Store.open();
    try{
      const state=(await store.load())!,s=blankSheet('Master',12,6);
      const table={id:'r29-master',name:'Master',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,7).map(row=>row.id),columns:['Date','isDay','Weight','Food','Calories','Notes'].map((name,i)=>({id:'r29-field-'+i,name,column:s.columns[i].id}))};
      state.book.sheets.push(s);state.book.tables.push(table);
      const input=(r:number,c:number,text:string)=>setInput(state.book,s,s.rows[r].id,s.columns[c].id,text);
      table.columns.forEach((field,c)=>input(0,c,field.name));
      for(let r=1;r<=6;r++){input(r,1,'=[@Weight]<>""');s.cells[`${s.rows[r].id}:${s.columns[0].id}`]={format:{number:'date'}};}
      input(1,2,'x');input(4,2,'(Tues)');
      input(1,0,'=DATE(2026,11,20)');input(4,0,'=A2+1');
      for(const r of [2,3]){input(r,0,'=$A$2');input(r,3,'Invented source food '+r);input(r,4,String(r*10));}
      for(const r of [5,6]){input(r,0,'=$A$5');input(r,3,'Invented destination food '+r);input(r,4,String(r*10));}
      input(2,5,'Keep this invented source note');
      s.dayLogging=masterLogging(state.book,s).config;
      await store.save(state.book,state.version,'Disposable Master selection fixture');
    }finally{store.close();}
  });
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Master'}).click();
}
test.beforeEach(async({page})=>{
  await page.context().route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname!=='127.0.0.1'||url.pathname.includes('testing-workbook'))return route.abort();
    return route.continue();
  });
  // Keep the shared machine's real clipboard untouched.
  await page.addInitScript(()=>{
    let text='';
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async(value:string)=>{text=value;},readText:async()=>text}});
  });
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Notebook'}).click();
});

async function ingredientNotesFixture(page:Page){
  await page.evaluate(async()=>{
    const storagePath='/src/storage.ts',modelPath='/src/model.ts',capturePath='/src/food-capture.ts';
    const {Store}=await import(/* @vite-ignore */storagePath) as typeof import('../../src/storage');
    const {blankSheet,setInput}=await import(/* @vite-ignore */modelPath) as typeof import('../../src/model');
    const {captureData}=await import(/* @vite-ignore */capturePath) as typeof import('../../src/food-capture');
    const store=await Store.open();
    try{
      const state=(await store.load())!,sheet=blankSheet('Ingredients',8,6);
      const table={id:'notes-layout-ingredients',name:'Ingredients',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,3).map(row=>row.id),columns:['Ingredients','Type','Calories','Notes','Raw'].map((name,index)=>({id:'notes-field-'+index,name,column:sheet.columns[index].id}))};
      const book:typeof state.book={schema:state.book.schema,id:state.book.id,title:'Invented Ingredients Notes',revision:state.book.revision,sheets:[sheet],tables:[table],names:[],pickerSources:{},catalogMigrations:state.book.catalogMigrations};
      table.columns.forEach(field=>setInput(book,sheet,table.header,field.column,field.name));
      for(const [index,row]of table.rows.entries()){
        setInput(book,sheet,row,table.columns[0].column,'Invented food '+(index+1));
        setInput(book,sheet,row,table.columns[1].column,'Ingredient');
        setInput(book,sheet,row,table.columns[2].column,'=LEN([@Notes])');
        setInput(book,sheet,row,table.columns[3].column,index===0?"'First line\nSecond line":"'"+'=Keep this literal');
      }
      captureData(book).ingredientMappings.push({table:table.id,fields:{food:table.columns[0].id,type:table.columns[1].id,calories:table.columns[2].id,notes:table.columns[3].id,raw:table.columns[4].id}});
      await store.save(book,state.version,'Disposable Ingredients Notes layout fixture');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Ingredients'}).click();
}
test('Ingredients Notes plain group preserves source details and an undone layout choice',async({page,isMobile},info)=>{
  await ingredientNotesFixture(page);
  const before=await snapshot(page,true,'Ingredients'),beforeTable=(await tableSnapshot(page,'notes-layout-ingredients'))!;
  const prepare=async()=>{
    await tap(page,page.getByRole('button',{name:'Ingredients TABLE',exact:true}),isMobile);
    await tap(page,page.getByRole('button',{name:'Close Ingredients TABLE',exact:true}),isMobile);
    await expect(page.locator('#save-state')).toContainText(/^Saved/);
  };
  await prepare();
  const show=page.getByRole('button',{name:'Show Notes',exact:true});
  await show.scrollIntoViewIfNeeded();await expect(show).toBeVisible();await expect(show).toHaveAttribute('aria-pressed','false');
  await page.screenshot({path:info.outputPath('ingredients-notes-collapsed-product.png'),fullPage:false});
  await tap(page,show,isMobile);
  await expect(page.getByRole('button',{name:'Hide Notes',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(cell(page,0,2)).toContainText('Notes');await expect(cell(page,1,2)).toContainText('First line');
  await page.screenshot({path:info.outputPath('ingredients-notes-expanded-product.png'),fullPage:false});
  const after=await snapshot(page,true,'Ingredients'),afterTable=(await tableSnapshot(page,'notes-layout-ingredients'))!;
  expect(afterTable.columns.map(field=>field.id)).toEqual([beforeTable.columns[0].id,beforeTable.columns[1].id,beforeTable.columns[3].id,beforeTable.columns[2].id,beforeTable.columns[4].id]);
  for(const [address,value]of Object.entries(before.cells))expect(after.cells[address]).toEqual(value);
  expect(after.groups).toHaveLength(1);expect(after.groups[0]).toMatchObject({kind:'range',axis:'column',table:beforeTable.id,collapsed:false,members:[beforeTable.columns[3].column]});
  expect(after.columns.find(column=>column.id===beforeTable.columns[3].column)?.hidden).not.toBe(true);
  await tap(page,page.getByRole('button',{name:/^Undo/}).first(),isMobile);
  await expect(show).toBeVisible();
  await tap(page,page.getByRole('button',{name:/^Undo/}).first(),isMobile);
  await expect(show).toHaveCount(0);await expect(cell(page,0,3)).toContainText('Notes');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);await page.reload();
  await expect(page.locator('#save-state')).toContainText(/^Saved/);await prepare();
  expect((await snapshot(page,true,'Ingredients')).groups).toEqual([]);
  await expect(cell(page,0,3)).toContainText('Notes');
  await expect(show).toHaveCount(0);
});

test('fresh wide-cell selection keeps corner grabbers before any row selection',async({page,isMobile},info)=>{
  if(!isMobile)await page.setViewportSize({width:800,height:770});
  await page.evaluate(async()=>{
    const module='/src/storage.ts',{Store}=await import(/* @vite-ignore */module) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,notebook=state.book.sheets.find(sheet=>sheet.name==='Notebook')!;
      notebook.columns[1].width=Math.min(innerWidth*2,1000);
      await store.save(state.book,state.version,'Disposable wide-column selection fixture');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Notebook'}).click();
  const target=cell(page,3,1);
  await target.evaluate(cell=>{
    const grid=cell.closest<HTMLElement>('#grid-scroll')!;
    grid.scrollLeft+=cell.getBoundingClientRect().left-grid.getBoundingClientRect().left+100;
  });
  const box=(await target.boundingBox())!,grid=(await page.locator('#grid-scroll').boundingBox())!;
  const x=Math.max(grid.x+125,Math.min(grid.x+grid.width-30,box.x+box.width/2)),y=box.y+box.height/2;
  if(isMobile)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  await expect(target).toHaveClass(/active/);
  const handles=page.locator('[data-selection-handle]');
  await expect(handles).toHaveCount(2);
  for(const handle of await handles.all())await expect(handle).toBeVisible();
  await page.screenshot({path:info.outputPath('wide-cell-selection.png'),fullPage:false});
});

test('touch selection menu survives keyboard dismissal and still closes outside',async({page,isMobile},info)=>{
  test.skip(!isMobile,'Touch keyboard viewport transition');
  await page.setViewportSize({width:390,height:500});
  await cell(page,3,1).tap();await cell(page,3,1).tap();
  const menu=page.getByRole('menu',{name:'Selection commands'});
  await expect(menu).toBeVisible();
  await page.waitForTimeout(600);
  await page.setViewportSize({width:390,height:770});
  await page.waitForTimeout(900);
  await expect(menu).toBeVisible();
  const box=(await menu.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x+box.width).toBeLessThanOrEqual(390);expect(box.y+box.height).toBeLessThanOrEqual(770);
  await page.screenshot({path:info.outputPath('keyboard-dismissal-menu.png'),fullPage:false});
  await page.touchscreen.tap(10,20);await expect(menu).toBeHidden();
});

test('selection baseline and matched product screenshots',async({page,isMobile},info)=>{
  await tap(page,cell(page,3,1),isMobile);
  await page.screenshot({path:info.outputPath('cell-selection.png'),fullPage:false});
  await tap(page,page.locator('[data-row-select="3"] .row-index'),isMobile);
  await page.screenshot({path:info.outputPath('row-selection.png'),fullPage:false});
  await tap(page,page.locator('thead [data-col="1"] .column-index'),isMobile);
  await page.screenshot({path:info.outputPath('column-selection.png'),fullPage:false});
  const geometry=await page.locator('[data-row-select="3"]').evaluate(header=>{
    const style=getComputedStyle(header),box=header.getBoundingClientRect(),label=header.querySelector('.row-index')!.getBoundingClientRect();
    return{width:box.width,rightPadding:style.paddingRight,bottomPadding:style.paddingBottom,labelRightGap:box.right-label.right};
  });
  await info.attach('row-header-geometry',{body:JSON.stringify(geometry),contentType:'application/json'});
});

test('cell handles follow the pointer, snap on release, cross and cancel without editing',async({page,isMobile})=>{
  await tap(page,cell(page,3,0),isMobile);
  const end=page.getByRole('button',{name:'Drag end of cell selection',exact:true}),target=await center(cell(page,5,1));
  await drag(page,isMobile,await center(end),target,async()=>{
    await expect.poll(async()=>{const box=(await page.locator('.selection-stroke').boundingBox())!;return Math.abs(box.x+box.width-target.x)+Math.abs(box.y+box.height-target.y);}).toBeLessThan(2);
  });
  await expect(cell(page,5,1)).toHaveClass(/selected/);await expect(cell(page,3,0)).toHaveClass(/selected/);
  const box=(await page.locator('.selection-stroke').boundingBox())!,last=(await cell(page,5,1).boundingBox())!;
  expect(box.x+box.width).toBeCloseTo(last.x+last.width,0);expect(box.y+box.height).toBeCloseTo(last.y+last.height,0);
  await drag(page,isMobile,await center(end),await center(cell(page,2,0)));
  await expect(cell(page,2,0)).toHaveClass(/selected/);await expect(cell(page,3,0)).toHaveClass(/selected/);await expect(cell(page,5,1)).not.toHaveClass(/selected/);
  const before=await snapshot(page);
  const p=await center(end);
  if(isMobile){
    const cdp=await page.context().newCDPSession(page);
    try{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});}finally{await cdp.detach();}
  }else{
    await page.mouse.move(p.x,p.y);await page.mouse.down();await page.locator('#grid-scroll').dispatchEvent('pointercancel',{pointerId:1,pointerType:'mouse'});await page.mouse.up();
  }
  expect((await snapshot(page)).cells).toEqual(before.cells);
});

test('row and column handles center on the visible sheet and extend only their axis',async({page,isMobile},info)=>{
  await tap(page,page.locator('[data-row-select="3"] .row-index'),isMobile);
  const rowEnd=page.getByRole('button',{name:'Drag end of row selection',exact:true});
  await drag(page,isMobile,await center(rowEnd),await center(cell(page,6,0)));
  for(let r=3;r<=6;r++)await expect(page.locator(`[data-row-select="${r}"]`)).toHaveClass(/row-selected/);
  await expect(page.locator('[data-row-select="7"]')).not.toHaveClass(/row-selected/);
  await page.locator('#grid-scroll').evaluate(grid=>{grid.scrollLeft=200;});
  const rowGeometry=()=>rowEnd.evaluate(handle=>{
    const grid=handle.closest('#grid-scroll')!,box=grid.getBoundingClientRect(),left=grid.querySelector('.corner')!.getBoundingClientRect().right,h=handle.getBoundingClientRect();
    return{center:h.left+h.width/2,expected:(left+Math.min(grid.querySelector('.grid')!.getBoundingClientRect().right,box.left+grid.clientWidth))/2};
  });
  await expect.poll(async()=>{const g=await rowGeometry();return Math.abs(g.center-g.expected);}).toBeLessThan(0.5);
  const geometry=await rowGeometry();
  await page.locator('#grid-scroll').evaluate(grid=>{grid.scrollLeft=0;});
  await expect.poll(()=>page.locator('thead [data-col="0"]').evaluate(el=>el.getBoundingClientRect().left)).toBeGreaterThan(0);
  await info.attach('column-tap-hit',{body:JSON.stringify(await page.locator('thead [data-col="0"] .column-index').evaluate(el=>{
    const r=el.getBoundingClientRect();return{rect:{x:r.left,y:r.top,width:r.width,height:r.height},hit:document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.outerHTML};
  })),contentType:'application/json'});
  await tap(page,page.locator('thead [data-col="0"] .column-index'),isMobile);
  await expect(page.locator('.grid')).toHaveClass(/selection-columns/);
  const colEnd=page.getByRole('button',{name:'Drag end of column selection',exact:true}),column=await center(page.locator('thead [data-col="1"]'));
  const p=await center(colEnd);await drag(page,isMobile,p,{x:column.x,y:p.y});
  await expect(page.locator('thead [data-col="1"]')).toHaveClass(/column-selected/);await expect(page.locator('thead [data-col="2"]')).not.toHaveClass(/column-selected/);
  await page.locator('#grid-scroll').evaluate(grid=>{grid.scrollTop=1500;});
  await expect(page.locator('tbody [data-row-select="40"]')).toBeAttached();
  const middle=await colEnd.evaluate(handle=>{
    const grid=handle.closest('#grid-scroll')!,box=grid.getBoundingClientRect(),header=grid.querySelector('thead')!.getBoundingClientRect(),h=handle.getBoundingClientRect();
    return{center:h.top+h.height/2,expected:(header.bottom+box.top+grid.clientHeight)/2};
  });
  expect(middle.center).toBeCloseTo(middle.expected,0);
  await info.attach('visible-centers',{body:JSON.stringify({row:geometry,column:middle}),contentType:'application/json'});
});

for(const manual of [false,true])test(`first touch restores the editor and dropdown; explicit second-touch chevron wins (${manual?'manual default':'automatic default'})`,async({page,isMobile},info)=>{
  test.skip(!isMobile,'Native touch cell editing');
  await page.evaluate(async manual=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find(sheet=>sheet.name==='Notebook')!;
      s.validations.push({id:'touch-dropdown',sheet:s.id,rows:[s.rows[3].id],columns:[s.columns[0].id],source:'Options',values:['Option 1','Option 2']});
      if(manual)state.book.pickerSources[`default:${s.id}:${s.columns[0].id}`]='manual';
      await store.save(state.book,state.version,'Disposable dropdown touch fixture');
    }finally{store.close();}
  },manual);
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Notebook'}).click();
  await cell(page,3,0).tap();
  const input=page.locator('#formula'),popup=page.locator('.cell-dropdown'),menu=page.getByRole('menu',{name:'Selection commands'});
  await expect(page.locator('#formula-form')).toHaveClass(/touch-editing/);await expect(input).toBeFocused();
  await expect(popup).toHaveCount(manual?0:1);await expect(menu).toHaveCount(0);
  await page.screenshot({path:info.outputPath('first-tap-editor.png'),fullPage:false});
  await cell(page,3,0).getByRole('button',{name:'Open cell dropdown',exact:true}).tap();
  await expect(popup).toBeVisible();await expect(menu).toHaveCount(0);await expect(input).toBeFocused();
  await input.fill('Keep this edited value');
  await cell(page,3,0).tap();
  await expect(menu).toBeVisible();await expect(popup).toHaveCount(0);
  await expect(page.getByRole('textbox',{name:'Expanded cell editor',exact:true})).toHaveCount(0);
  const saved=await snapshot(page);expect(saved.cells[`${saved.rows[3].id}:${saved.columns[0].id}`].value).toBe('Keep this edited value');
  await page.screenshot({path:info.outputPath('second-tap-menu.png'),fullPage:false});
});

test('touch Autofill command increments the selected range from its first cell',async({page,isMobile},info)=>{
  test.skip(!isMobile,'Touch shortcut menu');
  await cell(page,3,0).tap();await page.locator('#formula').fill('Panna cotta 1');await page.getByRole('button',{name:'Finish cell edit',exact:true}).tap();
  await cell(page,3,0).tap();
  await drag(page,true,await center(page.getByRole('button',{name:'Drag end of cell selection',exact:true})),await center(cell(page,5,0)));
  await cell(page,3,0).tap();await page.getByRole('menuitem',{name:'Autofill',exact:true}).tap();
  for(let r=3;r<=5;r++)await expect(cell(page,r,0)).toContainText(`Panna cotta ${r-2}`);
  const fill=page.getByRole('button',{name:'Drag to fill',exact:true}),square=(await fill.boundingBox())!,top=(await cell(page,3,0).boundingBox())!;
  expect(square.width).toBe(10);expect(square.height).toBe(10);
  expect(top.x+top.width-square.x-square.width).toBeGreaterThanOrEqual(0);expect(top.x+top.width-square.x-square.width).toBeLessThanOrEqual(1);
  expect(square.y-top.y).toBeGreaterThanOrEqual(0);expect(square.y-top.y).toBeLessThanOrEqual(1);
  await page.screenshot({path:info.outputPath('autofill-result.png'),fullPage:false});
  await page.getByRole('button',{name:/^Undo/}).first().tap();
  await expect(cell(page,4,0)).not.toContainText('Panna cotta 2');
});

test('touch Autofill keeps dropdown labels and assignments through Undo, Redo and reload',async({page,isMobile},info)=>{
  test.skip(!isMobile,'Touch shortcut menu');
  await dropdownFixture(page,'Option 1');
  const before=await snapshot(page);
  await cell(page,3,0).tap();
  await expect.poll(()=>cell(page,3,0).locator('[data-cell-dropdown] svg').evaluate(svg=>{
    const bounds=svg.getBoundingClientRect();return{width:bounds.width,height:bounds.height};
  })).toEqual({width:14,height:14});
  await page.screenshot({path:info.outputPath('cell-dropdown-initial-product.png'),fullPage:false});
  await drag(page,true,await center(page.getByRole('button',{name:'Drag end of cell selection',exact:true})),await center(cell(page,5,0)));
  await cell(page,3,0).tap();await page.getByRole('menuitem',{name:'Autofill',exact:true}).tap();
  for(let r=3;r<=5;r++)await expect(cell(page,r,0)).toContainText('Option 1');
  const filled=await snapshot(page);
  for(let r=3;r<=5;r++){
    const assignments=filled.validations.filter(v=>v.rows.includes(filled.rows[r].id)&&v.columns.includes(filled.columns[0].id));
    expect(assignments).toHaveLength(1);expect(assignments[0].values).toEqual(['Option 1','Option 2']);
  }
  await page.getByRole('button',{name:/^Undo/}).first().tap();
  const undone=await snapshot(page);expect(undone.cells).toEqual(before.cells);expect(undone.validations).toEqual(before.validations);
  await page.getByRole('button',{name:/^Redo/}).first().tap();
  expect((await snapshot(page)).validations).toEqual(filled.validations);
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Notebook'}).click();
  const reloaded=await snapshot(page);expect(reloaded.cells).toEqual(filled.cells);expect(reloaded.validations).toEqual(filled.validations);
  for(let r=3;r<=5;r++)await expect(cell(page,r,0)).toHaveClass(/\bselected\b/);
  // Reload preserves the range; leave it before testing a first tap that edits one cell.
  await expect(cell(page,6,1)).not.toHaveClass(/\bselected\b/);await cell(page,6,1).tap();
  await cell(page,5,0).tap();await expect(page.locator('.cell-dropdown')).toBeVisible();
  await expect(page.locator('#formula')).toHaveValue('Option 1');
  const popup=page.locator('.cell-dropdown');
  await expect(popup.getByRole('option',{name:'Option 1',exact:true})).toBeVisible();
  await expect(popup.getByRole('option',{name:'Option 2',exact:true})).toBeVisible();
  expect((await snapshot(page)).validations).toEqual(filled.validations);
  await page.screenshot({path:info.outputPath('dropdown-restored-value-product.png'),fullPage:false});
  await page.locator('#formula').fill('Option 2');
  await expect(popup.getByRole('option',{name:'Option 1',exact:true})).toBeHidden();
  await popup.getByRole('option',{name:'Option 2',exact:true}).tap();
  await expect(cell(page,5,0)).toContainText('Option 2');await snapshot(page);
  await page.getByRole('button',{name:/^Undo/}).first().tap();await expect(cell(page,5,0)).toContainText('Option 1');await snapshot(page);
  await page.getByRole('button',{name:/^Redo/}).first().tap();await expect(cell(page,5,0)).toContainText('Option 2');await snapshot(page);
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Notebook'}).click();
  await expect(cell(page,5,0)).toContainText('Option 2');
  expect((await snapshot(page)).validations).toEqual(filled.validations);
});

test('desktop dropdown keeps its nonshared initial query and typed filtering',async({page,isMobile})=>{
  test.skip(isMobile,'Desktop dropdown search input');
  await dropdownFixture(page);
  await cell(page,3,0).click();
  await expect.poll(()=>cell(page,3,0).locator('[data-cell-dropdown] svg').evaluate(svg=>{
    const bounds=svg.getBoundingClientRect();return{width:bounds.width,height:bounds.height};
  })).toEqual({width:14,height:14});
  await page.keyboard.type('Option 2');
  const popup=page.locator('.cell-dropdown'),search=popup.getByRole('searchbox',{name:'Search dropdown options',exact:true});
  await expect(search).toHaveValue('Option 2');
  await expect(popup.getByRole('option',{name:'Option 1',exact:true})).toBeHidden();
  await expect(popup.getByRole('option',{name:'Option 2',exact:true})).toBeVisible();
  await search.press('Enter');await expect(cell(page,3,0)).toContainText('Option 2');await snapshot(page);
});

test('whole-row Master copy-paste inherits the destination day and preserves Undo and saved data',async({page,isMobile})=>{
  await masterFixture(page);
  const before=await snapshot(page,true,'Master');
  await tap(page,page.locator('[data-row-select="2"] .row-index'),isMobile);
  await page.keyboard.press('Control+c');
  await tap(page,page.locator('[data-row-select="5"] .row-index'),isMobile);
  await page.keyboard.press('Control+v');
  const after=await snapshot(page,true,'Master'),date=after.columns[0].id,source=after.rows[2].id,destination=after.rows[5].id,header=after.rows[4].id;
  expect(after.cells[`${destination}:${date}`].formula).toMatchObject({kind:'ref',row:header,absRow:true,absCol:true});
  expect(after.cells[`${destination}:${date}`].formula).not.toEqual(after.cells[`${source}:${date}`].formula);
  // Clipboard reads use getCell, which represents an absent sparse slot as an empty Cell.
  for(const column of after.columns.slice(1))expect(after.cells[`${destination}:${column.id}`]).toEqual(before.cells[`${source}:${column.id}`]??{});
  for(const row of [after.rows[2],after.rows[3],after.rows[6]])for(const column of after.columns)expect(after.cells[`${row.id}:${column.id}`]).toEqual(before.cells[`${row.id}:${column.id}`]);
  await page.getByRole('button',{name:/^Undo/}).first().click();expect((await snapshot(page,true,'Master')).cells).toEqual(before.cells);
  await page.getByRole('button',{name:/^Redo/}).first().click();expect((await snapshot(page,true,'Master')).cells).toEqual(after.cells);
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Master'}).click();
  expect((await snapshot(page,true,'Master')).cells).toEqual(after.cells);
});

test('touch Autofill anchors a changed Master header date before later upstream date edits',async({page,isMobile})=>{
  test.skip(!isMobile,'Touch shortcut menu');
  await masterFixture(page);
  const before=await snapshot(page,true,'Master'),firstHeader=before.rows[1].id,secondHeader=before.rows[4].id,date=before.columns[0].id;
  await cell(page,2,0).tap();
  await drag(page,true,await center(page.getByRole('button',{name:'Drag end of cell selection',exact:true})),await center(cell(page,4,0)));
  await cell(page,2,0).tap();await page.getByRole('menuitem',{name:'Autofill',exact:true}).tap();
  const filled=await snapshot(page,true,'Master'),first=filled.cells[`${firstHeader}:${date}`],second=filled.cells[`${secondHeader}:${date}`];
  expect(second.formula).toBeUndefined();expect(second.value).toBe(first.value);expect(second.calculation).toMatchObject({kind:'ref',row:firstHeader});
  await page.getByRole('button',{name:/^Undo/}).first().tap();expect((await snapshot(page,true,'Master')).cells).toEqual(before.cells);
  await page.getByRole('button',{name:/^Redo/}).first().tap();
  await cell(page,1,0).tap();await page.locator('#formula').fill('=DATE(2026,11,25)');await page.getByRole('button',{name:'Finish cell edit',exact:true}).tap();
  const edited=await snapshot(page,true,'Master');
  expect(edited.cells[`${secondHeader}:${date}`].value).toBe(second.value);
  expect(edited.cells[`${firstHeader}:${date}`].value).not.toBe(second.value);
});

test('touch Master Autofill retains every selected stable row after day sorting makes the selection disjoint',async({page,isMobile})=>{
  test.skip(!isMobile,'Touch shortcut menu');
  await masterFixture(page);
  await page.evaluate(async()=>{
    const storagePath='/src/storage.ts',modelPath='/src/model.ts';
    const {Store}=await import(/* @vite-ignore */storagePath) as typeof import('../../src/storage');
    const {setInput}=await import(/* @vite-ignore */modelPath) as typeof import('../../src/model');
    const store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find(sheet=>sheet.name==='Master')!,table=state.book.tables.find(table=>table.id==='r29-master')!;
      s.cells={};table.rows=s.rows.slice(1,11).map(row=>row.id);
      const input=(r:number,c:number,text:string)=>setInput(state.book,s,s.rows[r].id,s.columns[c].id,text);
      table.columns.forEach((field,c)=>input(0,c,field.name));
      const offsets=[0,0,2,2,1,1,4,4,3,3];
      for(let r=1;r<=10;r++){
        input(r,1,'=[@Weight]<>""');
        input(r,3,`=DATE(2026,11,${20+offsets[r-1]})`);
        s.cells[`${s.rows[r].id}:${s.columns[0].id}`]={format:{number:'date'}};
      }
      for(const [index,r]of [1,3,5,7,9].entries()){input(r,2,'x');input(r,0,`=DATE(2026,11,${20+index})`);}
      for(const r of [2,4,6,8,10])input(r,0,r===2?'=D3':`=$A$${r}`);
      await store.save(state.book,state.version,'Disposable disjoint Master Autofill fixture');
    }finally{store.close();}
  });
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Master'}).click();
  const before=await snapshot(page,true,'Master'),selectedIds=before.rows.slice(2,10).map(row=>row.id);
  await cell(page,2,0).tap();
  await drag(page,true,await center(page.getByRole('button',{name:'Drag end of cell selection',exact:true})),await center(cell(page,9,0)));
  await cell(page,2,0).tap();await page.getByRole('menuitem',{name:'Autofill',exact:true}).tap();
  const filled=await snapshot(page,true,'Master');
  expect(filled.rows.slice(1,11).map(row=>row.id)).toEqual([1,2,5,6,3,4,9,10,7,8].map(index=>before.rows[index].id));
  const restoredPositions=selectedIds.map(id=>filled.rows.findIndex(row=>row.id===id)).sort((a,b)=>a-b);
  expect(restoredPositions).toEqual([2,3,4,5,6,7,9,10]);
  const visibleSelectedRows=await page.locator('td.selected[data-c="0"]').evaluateAll(cells=>cells.map(cell=>Number((cell as HTMLElement).dataset.r)).sort((a,b)=>a-b));
  expect(visibleSelectedRows.map(index=>filled.rows[index].id).sort()).toEqual([...selectedIds].sort());
  await expect(cell(page,8,0)).not.toHaveClass(/selected/);
});

for(const axis of ['row','column'] as const)test(`pasted ${axis}s join enabled edge groups and extend the table in one Undo step`,async({page,isMobile})=>{
  const identities=await page.evaluate(async axis=>{
    const storagePath='/src/storage.ts',modelPath='/src/model.ts';
    const {Store}=await import(/* @vite-ignore */storagePath) as typeof import('../../src/storage');
    const {setInput}=await import(/* @vite-ignore */modelPath) as typeof import('../../src/model');
    const store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find(sheet=>sheet.name==='Notebook')!;
      s.cells={};
      const table={id:'edge-table',name:'EdgePaste',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,4).map(row=>row.id),columns:['Item','Amount','Result'].map((name,i)=>({id:'edge-field-'+i,name,column:s.columns[i].id,formulaDefault:i===0?'=[@Result]+1':i===2?'=[@Amount]*2':undefined})),autoAddSummary:true,autoAddPlain:true};
      state.book.tables.push(table);
      table.columns.forEach(field=>setInput(state.book,s,table.header,field.column,field.name));
      for(let r=1;r<=3;r++){
        setInput(state.book,s,s.rows[r].id,s.columns[0].id,'Invented item '+r);
        setInput(state.book,s,s.rows[r].id,s.columns[1].id,String(10+r));
        setInput(state.book,s,s.rows[r].id,s.columns[2].id,'=[@Amount]*2');
      }
      const items=axis==='row'?s.rows:s.columns;
      for(const kind of ['summary','range'] as const)s.groups.push({id:'edge-'+(kind==='summary'?'summary':'plain'),table:table.id,axis,kind,label:'Invented edge group',members:axis==='row'?items.slice(1,3).map(item=>item.id):items.slice(0,2).map(item=>item.id),collapsed:false});
      await store.save(state.book,state.version,'Disposable table-edge paste fixture');
      return{rows:s.rows.map(row=>row.id),columns:s.columns.map(column=>column.id),fields:table.columns.map(field=>field.id)};
    }finally{store.close();}
  },axis);
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Notebook'}).click();
  const before=await snapshot(page),originalTable=await tableSnapshot(page,'edge-table');
  const select=async(index:number)=>{
    const header=page.locator(axis==='row'?`[data-row-select="${index}"]`:`thead [data-col="${index}"]`);
    await tap(page,header.locator(axis==='row'?'.row-index':'.column-index'),isMobile);
    await expect(header).toHaveClass(axis==='row'?/\brow-selected\b/:/\bcolumn-selected\b/);
  };
  await select(1);await page.keyboard.press('Control+c');
  await select(axis==='row'?3:2);await page.keyboard.press('Control+v');
  const edge=await snapshot(page),edgeTable=await tableSnapshot(page,'edge-table'),edgeId=axis==='row'?identities.rows[3]:identities.columns[2];
  for(const kind of ['summary','plain'])expect(edge.groups.find(group=>group.id==='edge-'+kind)!.members).toContain(edgeId);
  if(axis==='column'){
    expect(edgeTable.columns.map(field=>field.id)).toEqual(identities.fields);
    expect(edgeTable.columns[2].name).not.toBe(originalTable.columns[2].name);
    expect(edgeTable.columns[0].formulaDefault).not.toBe(originalTable.columns[0].formulaDefault);
    expect(edgeTable.columns[0].formulaDefault).toContain(edgeTable.columns[2].name);
  }
  await page.getByRole('button',{name:/^Undo/}).first().click();
  const original=await snapshot(page);expect(original.cells).toEqual(before.cells);expect(original.groups).toEqual(before.groups);
  expect(await tableSnapshot(page,'edge-table')).toEqual(originalTable);
  await page.getByRole('button',{name:/^Redo/}).first().click();
  const restoredEdge=await snapshot(page);expect(restoredEdge.cells).toEqual(edge.cells);expect(restoredEdge.groups).toEqual(edge.groups);
  expect(await tableSnapshot(page,'edge-table')).toEqual(edgeTable);
  await select(1);await page.keyboard.press('Control+c');
  await select(axis==='row'?4:3);await page.keyboard.press('Control+v');
  const extended=await snapshot(page),added=axis==='row'?identities.rows[4]:identities.columns[3];
  for(const kind of ['summary','plain'])expect(extended.groups.find(group=>group.id==='edge-'+kind)!.members).toContain(added);
  const table=await tableSnapshot(page,'edge-table');
  if(axis==='row'){
    expect(table.rows).toContain(added);expect(extended.cells[`${added}:${identities.columns[0]}`].value).toBe('Invented item 1');
  }else{
    expect(table.columns.map(field=>field.id).slice(0,3)).toEqual(identities.fields);
    expect(table.columns.some(field=>field.column===added)).toBe(true);
    expect(new Set(table.columns.map(field=>field.name)).size).toBe(table.columns.length);
  }
  await page.getByRole('button',{name:/^Undo/}).first().click();
  const undone=await snapshot(page);expect(undone.cells).toEqual(edge.cells);expect(undone.groups).toEqual(edge.groups);
  expect(await tableSnapshot(page,'edge-table')).toEqual(edgeTable);
  await page.getByRole('button',{name:/^Redo/}).first().click();
  const redone=await snapshot(page);expect(redone.cells).toEqual(extended.cells);expect(redone.groups).toEqual(extended.groups);
  expect(await tableSnapshot(page,'edge-table')).toEqual(table);
  await tap(page,cell(page,1,1),isMobile);
  if(isMobile)await page.getByRole('button',{name:'Finish cell edit',exact:true}).tap();
  await page.keyboard.press('Control+c');
  await tap(page,cell(page,0,0),isMobile);
  if(isMobile)await page.getByRole('button',{name:'Finish cell edit',exact:true}).tap();
  await page.keyboard.press('Control+v');
  await expect(page.locator('#error .error-message')).toContainText('Paste into table headers is disabled.');
  const refused=await snapshot(page);expect(refused.cells).toEqual(redone.cells);expect(refused.groups).toEqual(redone.groups);
  expect(await tableSnapshot(page,'edge-table')).toEqual(table);
});

for(const mode of ['one','calendar'] as const)for(const axis of ['row','column'] as const)test(`${mode} page whole-${axis} paste extends the adjacent table without changing other date pages`,async({page,isMobile},info)=>{
  await masterFixture(page);
  await page.evaluate(async mode=>{
    const storage='/src/storage.ts',model='/src/model.ts',day='/src/day-logging.ts';
    const [{Store},{blankSheet,insertColumn,setInput},{anchorMasterDates}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */day) as Promise<typeof import('../../src/day-logging')>
    ]),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find(sheet=>sheet.name==='Master')!,table=state.book.tables.find(table=>table.id==='r29-master')!;
      s.cells={};s.groups=[];s.rows.push(...blankSheet('Disposable spare rows',40,1).rows);
      insertColumn(state.book,s,s.columns.length);insertColumn(state.book,s,s.columns.length);
      table.header=s.rows[2].id;table.rows=s.rows.slice(3,9).map(row=>row.id);
      const input=(r:number,c:number,text:string)=>setInput(state.book,s,s.rows[r].id,s.columns[c].id,text);
      table.columns.forEach((field,c)=>input(2,c,field.name));
      for(let r=3;r<=8;r++){input(r,1,'=[@Weight]<>""');s.cells[`${s.rows[r].id}:${s.columns[0].id}`]={format:{number:'date'}};}
      for(const r of [3,6]){input(r,2,'x');input(r,0,`=DATE(2026,11,${r===3?20:21})`);}
      for(const r of [4,5,7,8]){input(r,0,r<6?'=$A$4':'=$A$7');input(r,3,'Boundary food '+r);input(r,4,String(10*r));input(r,5,'Keep note '+r);}
      s.pagination={mode,days:1,table:table.id,column:table.columns[0].id,marker:table.columns[1].id};
      const anchored=anchorMasterDates(state.book,s);
      if(anchored!==2)throw Error(`Expected two canonical Master date anchors, received ${anchored}.`);
      await store.save(state.book,state.version,'Disposable dated boundary-header paste');
    }finally{store.close();}
  },mode);
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Master'}).click();
  const toggle=page.getByRole('button',{name:'Table-constrained header selection',exact:true});
  if(await toggle.getAttribute('aria-pressed')==='true')await tap(page,toggle,isMobile);
  const before=await snapshot(page,true,'Master'),beforeTable=await tableSnapshot(page,'r29-master');
  const select=async(index:number)=>tap(page,page.locator(axis==='row'?`[data-row-select="${index}"] .row-index`:`thead [data-col="${index}"] .column-index`),isMobile);
  await select(axis==='row'?7:3);
  await expect(page.locator('.grid')).toHaveClass(axis==='row'?/\bselection-rows\b/:/\bselection-columns\b/);
  if(isMobile&&axis==='column'){
    await page.locator('thead [data-col="3"] .column-index').dispatchEvent('dblclick');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.grid')).toHaveClass(/\bselection-columns\b/);
  }
  if(axis==='row'){
    if(isMobile){
      await page.getByRole('button',{name:'Rows & columns',exact:true}).tap();
      await page.getByRole('button',{name:'Select a range',exact:true}).tap();
      await page.getByRole('button',{name:'Extend row selection on next header tap',exact:true}).tap();
      await select(8);
    }else await page.locator('[data-row-select="8"] .row-index').click({modifiers:['Shift']});
    expect(await page.locator('[data-row-select].row-selected').evaluateAll(nodes=>nodes.map(node=>Number((node as HTMLElement).dataset.rowSelect)))).toEqual([7,8]);
  }
  const text=await page.evaluate(()=>{
    const clipboardData=new DataTransfer();
    document.querySelector('#grid-scroll')!.dispatchEvent(new ClipboardEvent('copy',{bubbles:true,cancelable:true,clipboardData}));
    return clipboardData.getData('text/plain');
  });
  expect(text).toContain('Boundary food 7');
  expect(text).toContain('Boundary food 8');
  for(const external of [false,true]){
    await select(axis==='row'?9:6);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.grid')).toHaveClass(axis==='row'?/\bselection-rows\b/:/\bselection-columns\b/);
    if(external)await page.evaluate(text=>{
      const clipboardData=new DataTransfer();clipboardData.setData('text/plain',text);
      document.querySelector('#grid-scroll')!.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
    },text);else await tap(page,page.locator('.toolbar [data-action="paste"]'),isMobile);
    const after=await snapshot(page,true,'Master'),table=await tableSnapshot(page,'r29-master');
    expect(after.pagination).toEqual(before.pagination);expect(after.groups).toEqual(before.groups);expect(after.validations).toEqual(before.validations);
    const originalColumns=before.columns.slice(0,6);
    for(const r of [3,4,5,6,7,8])for(const column of originalColumns)expect(after.cells[`${before.rows[r].id}:${column.id}`]).toEqual(before.cells[`${before.rows[r].id}:${column.id}`]);
    if(axis==='row'){
      expect(table.rows).toEqual([...beforeTable.rows,before.rows[9].id,before.rows[10].id]);
      expect(table.columns).toEqual(beforeTable.columns);
      for(const [source,target]of [[7,9],[8,10]])for(const c of [3,4,5])expect(after.cells[`${before.rows[target].id}:${before.columns[c].id}`]?.value).toBe(before.cells[`${before.rows[source].id}:${before.columns[c].id}`]?.value);
      for(const r of [9,10])expect(after.cells[`${before.rows[r].id}:${before.columns[0].id}`].formula).toMatchObject({kind:'ref',row:before.rows[6].id,absRow:true,absCol:true});
    }else{
      expect(table.rows).toEqual(beforeTable.rows);expect(table.columns.slice(0,6)).toEqual(beforeTable.columns);expect(table.columns).toHaveLength(7);
      expect(table.columns[6].column).toBe(before.columns[6].id);
      expect(after.cells[`${before.rows[2].id}:${before.columns[6].id}`]?.value).toBe(table.columns[6].name);
      for(const r of [7,8])expect(after.cells[`${before.rows[r].id}:${before.columns[6].id}`]?.value).toBe(before.cells[`${before.rows[r].id}:${before.columns[3].id}`]?.value);
      if(mode==='calendar')for(const r of [3,4,5])expect(after.cells[`${before.rows[r].id}:${before.columns[6].id}`]?.value??'').toBe('');
    }
    await page.getByRole('button',{name:/^Undo/}).first().click();expect(await snapshot(page,true,'Master')).toEqual(before);expect(await tableSnapshot(page,'r29-master')).toEqual(beforeTable);
    await page.screenshot({path:info.outputPath(`r26-${mode}-${axis}-${external?'text':'internal'}-undo.png`),fullPage:false});
    await page.getByRole('button',{name:/^Redo/}).first().click();expect(await snapshot(page,true,'Master')).toEqual(after);expect(await tableSnapshot(page,'r29-master')).toEqual(table);
    await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Master'}).click();
    expect(await snapshot(page,true,'Master')).toEqual(after);expect(await tableSnapshot(page,'r29-master')).toEqual(table);
    await page.screenshot({path:info.outputPath(`r26-${mode}-${axis}-${external?'text':'internal'}-after.png`),fullPage:false});
    await page.getByRole('button',{name:/^Undo/}).first().click();expect(await snapshot(page,true,'Master')).toEqual(before);expect(await tableSnapshot(page,'r29-master')).toEqual(beforeTable);
  }
});

test('Date pages whole-row copy uses visible chronological order across noncontiguous sheet rows',async({page,isMobile},info)=>{
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',model='/src/model.ts';
    const [{Store},{blankSheet,setInput}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>
    ]),store=await Store.open();
    try{
      const state=(await store.load())!,s=blankSheet('Chronological rows',36,6),table={id:'r26-chronological',name:'ChronologicalRows',sheet:s.id,header:s.rows[1].id,rows:s.rows.slice(2,11).map(row=>row.id),columns:['Date','Food','Amount','Double'].map((name,c)=>({id:'r26-chronological-'+c,name,column:s.columns[c].id}))};
      state.book.sheets.push(s);state.book.tables.push(table);
      table.columns.forEach(field=>setInput(state.book,s,table.header,field.column,field.name));
      for(let r=2;r<=10;r++){
        const order=[8,3,6,9].indexOf(r),input=(c:number,text:string)=>setInput(state.book,s,s.rows[r].id,s.columns[c].id,text);
        input(0,order<0?'=DATE(2025,1,1)':`=DATE(2026,11,${20+order})`);
        input(1,'Physical row '+r);input(2,String(r));input(3,'=[@Amount]*2');
      }
      s.pagination={mode:'calendar',days:7,table:table.id,column:table.columns[0].id};
      await store.save(state.book,state.version,'Disposable chronological whole-row clipboard');
    }finally{store.close();}
  });
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Chronological rows'}).click();
  const toggle=page.getByRole('button',{name:'Table-constrained header selection',exact:true});
  if(await toggle.getAttribute('aria-pressed')==='true')await tap(page,toggle,isMobile);
  const before=await snapshot(page,true,'Chronological rows'),table=await tableSnapshot(page,'r26-chronological');
  await tap(page,page.locator('[data-row-select="8"] .row-index'),isMobile);
  if(isMobile){
    await page.getByRole('button',{name:'Rows & columns',exact:true}).tap();
    await page.getByRole('button',{name:'Select a range',exact:true}).tap();
    await page.getByRole('button',{name:'Extend row selection on next header tap',exact:true}).tap();
    await page.locator('[data-row-select="3"] .row-index').tap();
  }else await page.locator('[data-row-select="3"] .row-index').click({modifiers:['Shift']});
  await expect(page.locator('.grid')).toHaveClass(/\bselection-rows\b/);
  expect(await page.locator('[data-row-select].row-selected').evaluateAll(nodes=>nodes.map(node=>Number((node as HTMLElement).dataset.rowSelect)))).toEqual([8,3]);
  const copied=await page.evaluate(()=>{
    const clipboardData=new DataTransfer();
    document.querySelector('#grid-scroll')!.dispatchEvent(new ClipboardEvent('copy',{bubbles:true,cancelable:true,clipboardData}));
    return clipboardData.getData('text/plain');
  });
  expect(copied.split('\n').filter(Boolean).map(row=>row.split('\t')[1])).toEqual(['Physical row 8','Physical row 3']);
  await tap(page,page.locator('[data-row-select="11"] .row-index'),isMobile);
  await expect(page.locator('.grid')).toHaveClass(/\bselection-rows\b/);
  await tap(page,page.locator('.toolbar [data-action="paste"]'),isMobile);
  const after=await snapshot(page,true,'Chronological rows'),expanded=await tableSnapshot(page,'r26-chronological');
  expect(expanded.rows).toEqual([...table.rows,before.rows[11].id,before.rows[12].id]);expect(expanded.columns).toEqual(table.columns);
  for(const [from,to]of [[8,11],[3,12]])for(const c of [1,2])expect(after.cells[`${before.rows[to].id}:${before.columns[c].id}`]).toEqual(before.cells[`${before.rows[from].id}:${before.columns[c].id}`]);
  for(let r=1;r<=10;r++)for(const column of before.columns)expect(after.cells[`${before.rows[r].id}:${column.id}`]).toEqual(before.cells[`${before.rows[r].id}:${column.id}`]);
  await page.getByRole('button',{name:/^Undo/}).first().click();expect(await snapshot(page,true,'Chronological rows')).toEqual(before);expect(await tableSnapshot(page,'r26-chronological')).toEqual(table);
  await page.getByRole('button',{name:/^Redo/}).first().click();expect(await snapshot(page,true,'Chronological rows')).toEqual(after);expect(await tableSnapshot(page,'r26-chronological')).toEqual(expanded);
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Chronological rows'}).click();expect(await snapshot(page,true,'Chronological rows')).toEqual(after);
  await page.screenshot({path:info.outputPath('r26-noncontiguous-whole-rows-after.png'),fullPage:false});
});

test('Date pages retain plain destination rows for seven-by-three paste below a non-Master table',async({page,isMobile},info)=>{
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',model='/src/model.ts';
    const [{Store},{blankSheet,setInput}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>
    ]),store=await Store.open();
    try{
      const state=(await store.load())!,s=blankSheet('Dated items',20,6),table={id:'r26-dated',name:'DatedItems',sheet:s.id,header:s.rows[2].id,rows:s.rows.slice(3,5).map(row=>row.id),columns:['Date','Item','Amount'].map((name,c)=>({id:'r26-field-'+c,name,column:s.columns[c].id}))};
      state.book.sheets.push(s);state.book.tables.push(table);
      table.columns.forEach(field=>setInput(state.book,s,table.header,field.column,field.name));
      for(const r of [3,4]){setInput(state.book,s,s.rows[r].id,s.columns[0].id,`=DATE(2026,11,${r+17})`);setInput(state.book,s,s.rows[r].id,s.columns[1].id,'Original '+r);}
      s.pagination={mode:'calendar',days:1,table:table.id,column:table.columns[0].id};
      await store.save(state.book,state.version,'Disposable non-Master date-page boundary');
    }finally{store.close();}
  });
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Dated items'}).click();
  const before=await snapshot(page,true,'Dated items'),table=await tableSnapshot(page,'r26-dated');
  await tap(page,cell(page,5,0),isMobile);
  if(isMobile)await page.getByRole('button',{name:'Finish cell edit',exact:true}).tap();
  const values=Array.from({length:7},(_,i)=>[`=DATE(2026,11,21)`,'Pasted '+i,String(10+i)]);
  await page.evaluate(text=>{
    const clipboardData=new DataTransfer();clipboardData.setData('text/plain',text);
    document.querySelector('#grid-scroll')!.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
  },values.map(row=>row.join('\t')).join('\n'));
  const after=await snapshot(page,true,'Dated items'),expanded=await tableSnapshot(page,'r26-dated');
  expect(expanded.rows).toEqual([...table.rows,...before.rows.slice(5,12).map(row=>row.id)]);expect(expanded.columns).toEqual(table.columns);
  for(const r of [2,3,4])for(const column of before.columns)expect(after.cells[`${before.rows[r].id}:${column.id}`]).toEqual(before.cells[`${before.rows[r].id}:${column.id}`]);
  for(let i=0;i<7;i++){expect(after.cells[`${before.rows[5+i].id}:${before.columns[1].id}`]?.value).toBe('Pasted '+i);expect(after.cells[`${before.rows[5+i].id}:${before.columns[2].id}`]?.value).toBe(10+i);}
  await page.getByRole('button',{name:/^Undo/}).first().click();expect(await snapshot(page,true,'Dated items')).toEqual(before);expect(await tableSnapshot(page,'r26-dated')).toEqual(table);
  await page.getByRole('button',{name:/^Redo/}).first().click();expect(await snapshot(page,true,'Dated items')).toEqual(after);expect(await tableSnapshot(page,'r26-dated')).toEqual(expanded);
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Dated items'}).click();expect(await snapshot(page,true,'Dated items')).toEqual(after);
  await page.screenshot({path:info.outputPath('r26-non-master-seven-by-three-after.png'),fullPage:false});
});

test('touch cell menu keeps the range and copy, cut, paste and clear use spreadsheet helpers',async({page,isMobile},info)=>{
  test.skip(!isMobile,'Touch shortcut menu');
  await tap(page,cell(page,2,0),true);await tap(page,cell(page,2,0),true);
  const menu=page.getByRole('menu',{name:'Selection commands'});
  await expect(menu.getByRole('menuitem')).toHaveText(['Copy','Paste','Cut','Clear','Autofill']);
  await page.screenshot({path:info.outputPath('cell-actions.png'),fullPage:false});
  await menu.getByRole('menuitem',{name:'Copy',exact:true}).tap();
  await tap(page,cell(page,5,0),true);await tap(page,cell(page,5,0),true);
  await menu.getByRole('menuitem',{name:'Paste',exact:true}).tap();await expect(cell(page,5,0)).toContainText('Freeform cells');
  await tap(page,cell(page,5,0),true);await tap(page,cell(page,5,0),true);await menu.getByRole('menuitem',{name:'Cut',exact:true}).tap();
  await tap(page,cell(page,6,0),true);await tap(page,cell(page,6,0),true);await menu.getByRole('menuitem',{name:'Paste',exact:true}).tap();
  await expect(cell(page,5,0)).not.toContainText('Freeform cells');await expect(cell(page,6,0)).toContainText('Freeform cells');
  await tap(page,cell(page,6,0),true);await tap(page,cell(page,6,0),true);await menu.getByRole('menuitem',{name:'Clear',exact:true}).tap();await expect(cell(page,6,0)).not.toContainText('Freeform cells');
});

test('touch row actions group, ungroup, insert the selected count, pin through virtualization and delete',async({page,isMobile},info)=>{
  test.skip(!isMobile,'Touch shortcut menu');
  const before=await snapshot(page);
  await tap(page,page.locator('[data-row-select="3"] .row-index'),true);
  await drag(page,true,await center(page.getByRole('button',{name:'Drag end of row selection'})),await center(cell(page,4,0)));
  const open=()=>tap(page,cell(page,3,0),true),menu=page.getByRole('menu',{name:'Selection commands'});
  await open();await expect(menu.getByRole('menuitem')).toHaveText(['Copy','Paste','Cut','Group','Delete','Insert above','Insert below','Pin']);
  await page.screenshot({path:info.outputPath('row-actions.png'),fullPage:false});
  await menu.getByRole('menuitem',{name:'Group',exact:true}).tap();
  let state=await snapshot(page);expect(state.groups.at(-1)).toMatchObject({kind:'summary',axis:'row',members:before.rows.slice(3,5).map(row=>row.id)});
  await open();await menu.getByRole('menuitem',{name:'Ungroup',exact:true}).tap();expect((await snapshot(page)).groups).toEqual(before.groups);
  await open();await menu.getByRole('menuitem',{name:'Insert below',exact:true}).tap();
  state=await snapshot(page);expect(state.rows).toHaveLength(before.rows.length+2);expect(state.rows.slice(0,5).map(row=>row.id)).toEqual(before.rows.slice(0,5).map(row=>row.id));
  await tap(page,cell(page,5,0),true);await menu.getByRole('menuitem',{name:'Pin',exact:true}).tap();
  await page.locator('#grid-scroll').evaluate(grid=>{grid.scrollTop=1800;});
  await expect(page.locator('tr[data-row="5"]')).toBeVisible();
  await expect.poll(()=>page.locator('tr[data-row="5"]').evaluateAll(rows=>rows.map(row=>{
    const top=row.getBoundingClientRect().top,bottom=document.querySelector('thead')!.getBoundingClientRect().bottom;
    return top>=bottom-1&&top<bottom+2;
  }))).toEqual([true]);
  await tap(page,cell(page,5,0),true);await menu.getByRole('menuitem',{name:'Unpin',exact:true}).tap();
  await page.locator('#grid-scroll').evaluate(grid=>{grid.scrollTop=0;});
  await tap(page,page.locator('[data-row-select="8"] .row-index'),true);await tap(page,page.locator('[data-row-select="5"] .row-index'),true);
  await tap(page,cell(page,5,0),true);await menu.getByRole('menuitem',{name:'Delete',exact:true}).tap();
  await page.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true}).click();
  expect((await snapshot(page)).rows).toHaveLength(before.rows.length+1);
});

test('existing drag fill stays reachable beside the new selection dot',async({page,isMobile})=>{
  await tap(page,cell(page,2,0),isMobile);
  const fill=page.getByRole('button',{name:'Drag to fill',exact:true}),dot=page.getByRole('button',{name:'Drag end of cell selection',exact:true});
  const f=(await fill.boundingBox())!,d=(await dot.boundingBox())!,selected=(await cell(page,2,0).boundingBox())!;
  expect(f.width).toBe(10);expect(f.height).toBe(10);
  expect(selected.x+selected.width-f.x-f.width).toBeGreaterThanOrEqual(0);expect(selected.x+selected.width-f.x-f.width).toBeLessThanOrEqual(1);
  expect(f.y-selected.y).toBeGreaterThanOrEqual(0);expect(f.y-selected.y).toBeLessThanOrEqual(1);
  expect(f.y+f.height).toBeLessThan(d.y);
  await drag(page,isMobile,await center(fill),await center(cell(page,4,0)));
  await expect(cell(page,3,0)).toContainText('Freeform cells');await expect(cell(page,4,0)).toContainText('Freeform cells');
});

test('touch column commands group, ungroup, insert both directions by count and delete',async({page,isMobile})=>{
  test.skip(!isMobile,'Touch shortcut menu');
  const before=await snapshot(page),menu=page.getByRole('menu',{name:'Selection commands'});
  const selectPair=async()=>{
    await tap(page,page.locator('thead [data-col="0"] .column-index'),true);
    const handle=page.getByRole('button',{name:'Drag end of column selection'}),p=await center(handle),next=await center(page.locator('thead [data-col="1"]'));
    await drag(page,true,p,{x:next.x,y:p.y});
  };
  const open=()=>tap(page,page.locator('thead [data-col="0"] .column-index'),true);
  await selectPair();await open();
  await expect(menu.getByRole('menuitem')).toHaveText(['Copy','Paste','Cut','Group','Delete','Insert left','Insert right','Pin']);
  await menu.getByRole('menuitem',{name:'Group',exact:true}).tap();
  expect((await snapshot(page)).groups.at(-1)).toMatchObject({kind:'summary',axis:'column',members:before.columns.slice(0,2).map(column=>column.id)});
  await open();await menu.getByRole('menuitem',{name:'Ungroup',exact:true}).tap();expect((await snapshot(page)).groups).toEqual(before.groups);
  await open();await menu.getByRole('menuitem',{name:'Insert right',exact:true}).tap();
  expect((await snapshot(page)).columns).toHaveLength(before.columns.length+2);
  await selectPair();await open();await menu.getByRole('menuitem',{name:'Insert left',exact:true}).tap();
  const inserted=await snapshot(page);expect(inserted.columns).toHaveLength(before.columns.length+4);
  expect(inserted.columns.slice(2,4).map(column=>column.id)).toEqual(before.columns.slice(0,2).map(column=>column.id));
  await selectPair();await open();await menu.getByRole('menuitem',{name:'Delete',exact:true}).tap();
  await expect(page.getByRole('dialog')).toContainText('Delete selected columns?');
  await page.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true}).click();
  expect((await snapshot(page)).columns).toHaveLength(before.columns.length+2);
});

for(const reject of [false,true])test(`delayed clipboard ${reject?'failure':'success'} preserves a newer same-cell draft`,async({page,isMobile})=>{
  test.skip(!isMobile,'Touch shortcut menu');
  const before=await snapshot(page);
  await page.evaluate(()=>{
    const pending=new Promise<string>((resolve,reject)=>{
      Object.assign(window,{finishSelectionPaste:(fail:boolean)=>fail?reject(Error('Synthetic clipboard denial')):resolve('Stale clipboard value')});
    });
    navigator.clipboard.readText=()=>pending;
  });
  await tap(page,cell(page,3,0),true);await tap(page,cell(page,3,0),true);
  await page.getByRole('menuitem',{name:'Paste',exact:true}).tap();
  await tap(page,cell(page,3,0),true);
  const editor=page.locator('#formula');
  await editor.fill('Keep newer draft');
  await page.evaluate(fail=>window.finishSelectionPaste!(fail),reject);
  await expect(page.getByText('The selection or editor changed while pasting. Tap Paste again.',{exact:true})).toBeVisible();
  await expect(editor).toHaveValue('Keep newer draft');await expect(page.getByRole('dialog',{name:'Paste',exact:true})).toHaveCount(0);
  expect((await snapshot(page,false)).cells).toEqual(before.cells);
});

for(const internal of [false,true])test(`manual clipboard fallback revalidates before ${internal?'Fnt copy':'typed paste'}`,async({page,isMobile})=>{
  test.skip(!isMobile,'Touch shortcut menu');
  const before=await snapshot(page);
  await tap(page,cell(page,3,0),true);await tap(page,cell(page,3,0),true);
  await page.getByRole('menuitem',{name:'Copy',exact:true}).tap();
  await page.evaluate(()=>{navigator.clipboard.readText=async()=>{throw Error('Synthetic clipboard denial');};});
  await tap(page,cell(page,3,0),true);await tap(page,cell(page,3,0),true);await page.getByRole('menuitem',{name:'Paste',exact:true}).tap();
  const dialog=page.getByRole('dialog',{name:'Paste',exact:true});await dialog.locator('textarea').fill('Old paste');
  await page.locator('#formula').evaluate((input:HTMLInputElement)=>{input.value='Keep newer draft';input.dispatchEvent(new Event('input',{bubbles:true}));});
  await dialog.getByRole('button',{name:internal?'Paste Fnt copy':'Paste',exact:true}).click();
  await expect(page.getByText('The selection or editor changed while pasting. Tap Paste again.',{exact:true})).toBeVisible();
  await expect(page.locator('#formula')).toHaveValue('Keep newer draft');expect((await snapshot(page,false)).cells).toEqual(before.cells);
});

test('touch dragging the selected cell still pans the sheet',async({page,isMobile})=>{
  test.skip(!isMobile,'Native touch panning');
  await tap(page,cell(page,6,0),true);const point=await center(cell(page,6,0));
  await drag(page,true,point,{x:point.x,y:point.y-140});
  await expect.poll(()=>page.locator('#grid-scroll').evaluate(grid=>grid.scrollTop)).toBeGreaterThan(0);
  await expect(page.getByRole('menu',{name:'Selection commands'})).toHaveCount(0);
  await expect(page.getByRole('textbox',{name:'Expanded cell editor',exact:true})).toHaveCount(0);
});

test('sustained edge selection crosses the virtual window and stops work at the scroll limit',async({page,isMobile},info)=>{
  await tap(page,page.locator('[data-row-select="3"] .row-index'),isMobile);
  await page.evaluate(()=>{
    const stats={reads:0,perFrame:[] as number[]},original=Element.prototype.getBoundingClientRect;
    Object.assign(window,{selectionGeometryStats:stats});
    Element.prototype.getBoundingClientRect=function(){
      if(this.matches('td[data-r][data-c]'))stats.reads++;
      return original.call(this);
    };
    let previous=0;
    const tick=()=>{stats.perFrame.push(stats.reads-previous);previous=stats.reads;requestAnimationFrame(tick);};requestAnimationFrame(tick);
  });
  const handle=page.getByRole('button',{name:'Drag end of row selection'}),p=await center(handle),grid=(await page.locator('#grid-scroll').boundingBox())!;
  await drag(page,isMobile,p,{x:p.x,y:grid.y+grid.height-2},async()=>{
    await expect.poll(()=>page.locator('#grid-scroll').evaluate(grid=>grid.scrollTop)).toBeGreaterThan(400);
    await expect(page.locator('[data-row-select="20"]')).toHaveClass(/row-selected/);
    await page.locator('#grid-scroll').evaluate(grid=>{grid.scrollTop=grid.scrollHeight;});
    await expect(page.locator('[data-row-select="99"]')).toHaveClass(/row-selected/);
    const frames=()=>page.evaluate(()=>new Promise<void>(resolve=>{let n=0;const tick=()=>++n===6?resolve():requestAnimationFrame(tick);requestAnimationFrame(tick);}));
    await frames();
    const before=await page.evaluate(()=>window.selectionGeometryStats!.reads);
    await frames();
    const stats=await page.evaluate(()=>window.selectionGeometryStats!);
    expect(stats.reads).toBe(before);
    await info.attach('edge-geometry-work',{body:JSON.stringify(stats),contentType:'application/json'});
  });
});

test('pinning all rows retains the selection without materializing the entire pinned set',async({page,isMobile},info)=>{
  test.skip(!isMobile,'Touch Pin menu');
  await page.locator('[data-row-select="0"] .row-index').click();
  await page.locator('#grid-scroll').evaluate(grid=>{grid.scrollTop=grid.scrollHeight;});
  await page.locator('[data-row-select="99"] .row-index').click({modifiers:['Shift']});
  await tap(page,cell(page,99,0),true);await page.getByRole('menuitem',{name:'Pin',exact:true}).tap();
  await page.locator('#grid-scroll').evaluate(grid=>{grid.scrollTop=grid.scrollHeight;});
  const metrics=await page.locator('#grid-scroll').evaluate(grid=>{
    const rows=[...grid.querySelectorAll<HTMLElement>('tbody tr[data-row]')],pins=rows.filter(row=>row.style.position==='sticky'),minHeight=Math.min(...pins.map(row=>row.getBoundingClientRect().height));
    return{rendered:rows.length,pins:pins.length,maximumVisiblePins:Math.ceil((grid.clientHeight-grid.querySelector('thead')!.getBoundingClientRect().height)/minHeight),
      selected:rows.every(row=>row.querySelector('th')?.classList.contains('row-selected'))};
  });
  expect(metrics.pins).toBeLessThanOrEqual(metrics.maximumVisiblePins);expect(metrics.rendered).toBeLessThan(100);expect(metrics.selected).toBe(true);
  await tap(page,cell(page,0,0),true);await expect(page.getByRole('menuitem',{name:'Unpin',exact:true})).toBeVisible();
  await page.getByRole('menuitem',{name:'Unpin',exact:true}).tap();await expect(page.locator('tbody tr[data-row][style*="position:sticky"]')).toHaveCount(0);
  await info.attach('large-pin-geometry',{body:JSON.stringify(metrics),contentType:'application/json'});
});

test('existing DD navigation accepts a touch tap before any grid gesture',async({page,isMobile})=>{
  test.skip(!isMobile,'Touch navigation baseline');
  await tap(page,page.getByRole('button',{name:'Open DD',exact:true}),true);
  await expect(page.locator('body')).toHaveClass(/dd-mode/);
});

test('table-scoped handle extension stops at table boundaries and DD keeps selection handles',async({page,isMobile},info)=>{
  await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Ingredients'}).click();
  const toggle=page.getByRole('button',{name:'Table-constrained header selection',exact:true});
  if(await toggle.getAttribute('aria-pressed')!=='true')await tap(page,toggle,isMobile);
  await tap(page,page.locator('[data-row-select="1"] .row-index'),isMobile);
  await drag(page,isMobile,await center(page.getByRole('button',{name:'Drag end of row selection'})),await center(cell(page,8,0)));
  await expect(cell(page,3,0)).toHaveClass(/selected/);await expect(cell(page,4,0)).not.toHaveClass(/selected/);
  const dd=page.getByRole('button',{name:'Open DD',exact:true});
  await info.attach('dd-hit',{body:JSON.stringify(await dd.evaluate(el=>{const r=el.getBoundingClientRect();return{rect:{x:r.x,y:r.y,width:r.width,height:r.height},hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML,scale:visualViewport?.scale};})),contentType:'application/json'});
  await tap(page,dd,isMobile);await expect(page.locator('body')).toHaveClass(/dd-mode/);
  const first=page.locator('td[data-r][data-c]:not(.scoped-hidden)').first();await tap(page,first,isMobile);
  await expect(page.getByRole('button',{name:'Drag end of cell selection',exact:true})).toBeVisible();
});

test('collapsed table summaries keep cell and axis handles on original source identities',async({page,isMobile})=>{
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,owner=state.book.tables.find(table=>table.name==='Ingredients')!,sheet=state.book.sheets.find(sheet=>sheet.id===owner.sheet)!;
      sheet.groups.push({id:'selection-compact-row',kind:'summary',axis:'row',table:owner.id,members:owner.rows.slice(0,2),collapsed:true,label:'Selection row'},
        {id:'selection-compact-column',kind:'summary',axis:'column',table:owner.id,members:owner.columns.slice(0,2).map(field=>field.column),collapsed:true,label:'Selection column'});
      await store.save(state.book,state.version,'Synthetic selection projection');
    }finally{store.close();}
  });
  await page.reload();await page.locator('.sheet-tab[data-sheet]').filter({hasText:'Ingredients'}).click();
  const before=await snapshot(page,true,'Ingredients'),projected=cell(page,3,2);
  await expect(projected).toHaveAttribute('data-display-r','2');await expect(projected).toHaveAttribute('data-display-c','1');
  await expect(cell(page,2,0)).toHaveCount(0);await expect(cell(page,3,1)).toHaveCount(0);
  await tap(page,projected,isMobile);
  await drag(page,isMobile,await center(page.getByRole('button',{name:'Drag end of cell selection'})),await center(cell(page,1,0)));
  await expect(cell(page,1,0)).toHaveClass(/selected/);await expect(projected).toHaveClass(/selected/);await expect(cell(page,3,3)).not.toHaveClass(/selected/);
  const toggle=page.getByRole('button',{name:'Table-constrained header selection',exact:true});
  if(await toggle.getAttribute('aria-pressed')!=='true')await tap(page,toggle,isMobile);
  await tap(page,page.locator('[data-row-select="1"] .row-index'),isMobile);
  await drag(page,isMobile,await center(page.getByRole('button',{name:'Drag end of row selection'})),await center(projected));
  await expect(cell(page,1,0)).toHaveClass(/selected/);await expect(projected).toHaveClass(/selected/);await expect(cell(page,4,0)).not.toHaveClass(/selected/);
  await tap(page,page.locator('thead [data-col="0"] .column-index'),isMobile);
  const handle=page.getByRole('button',{name:'Drag end of column selection'}),p=await center(handle),target=await center(projected);
  await drag(page,isMobile,p,{x:target.x,y:p.y});
  await expect(projected).toHaveClass(/selected/);await expect(cell(page,3,3)).not.toHaveClass(/selected/);
  const after=await snapshot(page,true,'Ingredients');
  expect(after.cells).toEqual(before.cells);expect(after.rows).toEqual(before.rows);expect(after.columns).toEqual(before.columns);expect(after.groups).toEqual(before.groups);
});
