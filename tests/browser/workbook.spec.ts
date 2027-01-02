import { expect, test, type Page } from '@playwright/test';
import {goToRow} from './public-corrections';

test.beforeEach(async({context,baseURL})=>{
  if(!baseURL)throw Error('Workbook tests require the configured local baseURL.');
  const origin=new URL(baseURL).origin;
  await context.addInitScript(()=>{
    const prefix='fnt-workbook-display-fixture-',name=(value:string)=>value.startsWith(prefix)?value:prefix+value;
    const open=indexedDB.open.bind(indexedDB),remove=indexedDB.deleteDatabase.bind(indexedDB);
    Object.defineProperty(indexedDB,'open',{value:(value:string,version?:number)=>open(name(value),version)});
    Object.defineProperty(indexedDB,'deleteDatabase',{value:(value:string)=>remove(name(value))});
  });
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    return url.origin===origin&&route.request().method()==='GET'&&!url.pathname.endsWith('/testing-workbook.json')?route.continue():route.abort();
  });
});

const cell=(page:Page,r:number,c:number)=>page.locator(`td[data-r="${r}"][data-c="${c}"]`);
async function precisionFixture(page:Page){
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const id=await page.evaluate(async()=>{
    const storage='/src/storage.ts',model='/src/model.ts',dates='/src/dates.ts';
    const [{Store},{blankSheet,setInput,uid},{excelDate}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */dates) as Promise<typeof import('../../src/dates')>
    ]),store=await Store.open();
    try{
      const state=(await store.load())!,s=blankSheet('Precision fixtures',10,21);state.book.sheets.push(s);
      const names=['Food','Calories (kcal)','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)',...Array.from({length:7},(_,i)=>'Other '+i),'Calories2','Fat','Carbs','Sugar','Protein','Sodium','Notes'];
      const table={id:uid(),name:'Ingredients',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,4).map(row=>row.id),columns:names.map((name,i)=>({id:uid(),name,column:s.columns[i].id}))};state.book.tables.push(table);
      names.forEach((name,c)=>setInput(state.book,s,s.rows[0].id,s.columns[c].id,name));
      for(let c=1;c<20;c++)setInput(state.book,s,s.rows[1].id,s.columns[c].id,'7.123456');
      setInput(state.book,s,s.rows[1].id,s.columns[6].id,'0');
      setInput(state.book,s,s.rows[1].id,s.columns[0].id,'Numeric fixture');
      setInput(state.book,s,s.rows[2].id,s.columns[1].id,'=1.005+0');
      s.cells[`${s.rows[2].id}:${s.columns[0].id}`]={value:'Calories: 7.123456; Protein (g): 1.005'};
      s.cells[`${s.rows[3].id}:${s.columns[1].id}`]={value:7,format:{number:'decimal'}};
      s.cells[`${s.rows[4].id}:${s.columns[0].id}`]={value:excelDate(new Date().getFullYear()-1,9,1),format:{number:'date'}};
      s.cells[`${s.rows[4].id}:${s.columns[1].id}`]={value:.123456,format:{number:'percent'}};
      s.cells[`${s.rows[4].id}:${s.columns[2].id}`]={value:1/3,format:{number:'fraction'}};
      for(const [r,lines]of [[5,1],[6,5],[7,7]]){
        s.cells[`${s.rows[r].id}:${s.columns[0].id}`]={value:Array.from({length:lines},(_,i)=>`Line ${i+1}`).join('\n'),format:{wrap:true}};
      }
      s.cells[`${s.rows[8].id}:${s.columns[0].id}`]={value:'Unwrapped\nnewlines',format:{wrap:false}};
      await store.save(state.book,state.version,'Synthetic precision and editor fixture');
      return s.id;
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Precision fixtures',exact:true}).click();
  await expect(cell(page,1,1)).toBeVisible();
  return id;
}
test('nutrition defaults, precision actions and legacy dates retain raw values through Undo and reload',async({page},testInfo)=>{
  const baseline=process.env.FNT_PRECISION_BASELINE==='1',initial=baseline?'7.12':'7',increased=baseline?'7.123':'7.1';
  const id=await precisionFixture(page);
  await expect(cell(page,1,1)).toHaveText(initial);
  await expect(cell(page,1,2)).toHaveText(baseline?'7.12':'7.1');
  await expect(cell(page,2,1)).toHaveText(baseline?'1.01':'1');await expect(cell(page,3,1)).toHaveText('7');
  await expect(cell(page,2,0)).toHaveText(baseline?'Calories: 7.12; Protein (g): 1.01':'Calories: 7; Protein (g): 1');
  await page.screenshot({path:testInfo.outputPath('precision-grid-product.png'),fullPage:false});
  await cell(page,1,1).click();
  const increase=page.locator('[data-action="increase-decimals"]'),decrease=page.locator('[data-action="decrease-decimals"]');
  const order=await page.locator('.toolbar [data-action]').evaluateAll(buttons=>buttons.map(button=>button.getAttribute('data-action')));
  expect(order.indexOf('decrease-decimals')).toBe(order.indexOf('bold')-2);expect(order.indexOf('increase-decimals')).toBe(order.indexOf('bold')-1);
  await increase.click();await expect(cell(page,1,1)).toHaveText(increased);
  await decrease.click();await expect(cell(page,1,1)).toHaveText(initial);
  await cell(page,1,1).focus();
  await page.keyboard.press('Control+z');await expect(cell(page,1,1)).toHaveText(increased);
  await page.keyboard.press('Control+y');await expect(cell(page,1,1)).toHaveText(initial);
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const stored=await page.evaluate(async id=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!,s=state.book.sheets.find(s=>s.id===id)!;return s.cells[`${s.rows[1].id}:${s.columns[1].id}`];}finally{store.close();}
  },id);
  expect(stored).toMatchObject({value:7.123456,format:{decimals:baseline?2:0}});
  await page.reload();await expect(cell(page,1,1)).toHaveText(initial);
  await cell(page,4,0).click();await expect(cell(page,4,0)).toHaveText(`${String(new Date().getFullYear()-1).slice(-2)}/9/1`);
  await cell(page,1,14).scrollIntoViewIfNeeded();await expect(cell(page,1,14)).toHaveText(baseline?'7.123456':'7');
});
test('Decimals field replaces duplicate formats and applies explicit precision to a selection',async({page})=>{
  await precisionFixture(page);await cell(page,2,1).click();await page.locator('[data-action="format"]').click();
  const dialog=page.getByRole('dialog',{name:'Cell formatting',exact:true});
  await expect(dialog.locator('#number-decimals')).toHaveValue('0');
  expect(await dialog.locator('#number-format option').allTextContents()).toEqual(['General','Percent','Fraction quantity','Date: m/d; previous years yy/m/d','Date: ddd, m/d; previous years ddd, yy/m/d']);
  await dialog.getByLabel('Decimals',{exact:false}).fill('3');
  await dialog.getByRole('button',{name:'Apply to selection',exact:true}).click();await expect(cell(page,2,1)).toHaveText('1.005');
  await page.locator('[data-action="format"]').click();await dialog.getByLabel('Decimals',{exact:false}).fill('101');
  await dialog.getByRole('button',{name:'Apply to selection',exact:true}).click();await expect(dialog).toBeVisible();
  expect(await dialog.locator('#number-decimals').evaluate(input=>(input as HTMLInputElement).validity.rangeOverflow)).toBe(true);
  await dialog.getByLabel('Decimals',{exact:false}).fill('0');await dialog.getByRole('button',{name:'Apply to selection',exact:true}).click();
  await expect(cell(page,2,1)).toHaveText('1');
  await cell(page,4,1).click();await page.locator('[data-action="increase-decimals"]').click();await expect(cell(page,4,1)).toHaveText('12.346%');
  await cell(page,4,2).click();await page.locator('[data-action="increase-decimals"]').click();await expect(cell(page,4,2)).toHaveText('1/3');
});
test('precision applies to complete selected columns and rows without rewriting text or formulas',async({page})=>{
  await precisionFixture(page);
  await page.locator('th[data-col="1"] .column-index').click();await page.locator('[data-action="format"]').click();
  const dialog=page.getByRole('dialog',{name:'Cell formatting',exact:true});
  await dialog.getByLabel('Decimals',{exact:false}).fill('3');await dialog.getByRole('button',{name:'Apply to selection',exact:true}).click();
  await expect(cell(page,1,1)).toHaveText('7.123');await expect(cell(page,2,1)).toHaveText('1.005');await expect(cell(page,3,1)).toHaveText('7.000');await expect(cell(page,0,1)).toHaveText('Calories (kcal)');
  await page.locator('tbody tr[data-row="1"] > th').click();await page.locator('[data-action="decrease-decimals"]').click();
  await expect(cell(page,1,1)).toHaveText('7.12');await expect(cell(page,1,2)).toHaveText('7');await expect(cell(page,1,0)).toHaveText('Numeric fixture');
  await expect(cell(page,1,6)).toHaveText('0');
  await cell(page,2,1).click();await expect(page.locator('#formula')).toHaveValue('=(1.005+0)');
});
test('two-decimal columns trim zeroes through insertion and reload without rounding stored values or formulas',async({page},testInfo)=>{
  const id=await precisionFixture(page);
  const original=await page.evaluate(async id=>{
    const storage='/src/storage.ts',model='/src/model.ts';
    const [{Store},{setInput}]=await Promise.all([import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>]),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets.find(sheet=>sheet.id===id)!,column=s.columns[1].id;
      const values=[5,5.2,5.236,0,-5.2,1.005],labels=['Whole','One digit','Rounded','Zero','Negative','Half rounding','Formula','Literal text'];
      labels.forEach((value,i)=>s.cells[`${s.rows[i+1].id}:${s.columns[0].id}`]={value});
      values.forEach((value,i)=>s.cells[`${s.rows[i+1].id}:${column}`]={value});
      setInput(state.book,s,s.rows[7].id,column,'=B3*2');s.cells[`${s.rows[8].id}:${column}`]={value:'5.200'};
      await store.save(state.book,state.version,'Synthetic two-decimal column fixture');
      return{rows:s.rows.slice(1,9).map(row=>row.id),cells:s.rows.slice(1,9).map(row=>{const cell=s.cells[`${row.id}:${column}`];return{value:cell.value,formula:cell.formula};})};
    }finally{store.close();}
  },id);
  await page.reload();await expect(cell(page,1,1)).toBeVisible();
  const scope=page.locator('.corner [data-action="table-selection"]');if(await scope.getAttribute('aria-pressed')==='true')await scope.click();
  await page.locator('th[data-col="1"] .column-index').click();await page.locator('[data-action="format"]').click();
  const dialog=page.getByRole('dialog',{name:'Cell formatting',exact:true});
  await dialog.getByLabel('Decimals',{exact:false}).fill('2');await dialog.getByRole('button',{name:'Apply to selection',exact:true}).click();
  const phase=testInfo.project.metadata.phase==='before'?'before':'after';
  const expected=phase==='before'?['5.00','5.20','5.24','0.00','-5.20','1.01','10.40','5.200']:['5','5.2','5.24','0','-5.2','1.01','10.4','5.200'];
  for(const [index,text]of expected.entries())await expect(cell(page,index+1,1)).toHaveText(text);
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const read=()=>page.evaluate(async({id,rows})=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const s=(await store.load())!.book.sheets.find(sheet=>sheet.id===id)!,column=s.columns[1].id;
      return{original:rows.map(row=>{const cell=s.cells[`${row}:${column}`];return{value:cell.value,formula:cell.formula};}),inserted:s.cells[`${s.rows[2].id}:${column}`]};
    }finally{store.close();}
  },{id,rows:original.rows});
  expect((await read()).original).toEqual(original.cells);
  const image=testInfo.outputPath(`two-decimal-${phase}.png`);await page.screenshot({path:image});
  await testInfo.attach('actual-product-surface',{path:image,contentType:'image/png'});
  await testInfo.attach('actual-decimal-display',{body:JSON.stringify({phase,expected,raw:original.cells,style:await cell(page,1,1).evaluate(td=>{const style=getComputedStyle(td);return{font:style.font,padding:style.padding,border:style.border,width:td.getBoundingClientRect().width,height:td.getBoundingClientRect().height};})},null,2),contentType:'application/json'});
  await page.locator('[data-row-select="1"]').hover();await page.locator('[data-insert-row="2"]').click();
  await expect(cell(page,2,1)).toHaveText('');await cell(page,2,1).click();
  await page.locator('#formula').fill('5.2');await page.locator('#formula').press('Control+Enter');
  await expect(cell(page,2,1)).toHaveText(phase==='before'?'5.20':'5.2');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const stored=await read();expect(stored.original).toEqual(original.cells);expect(stored.inserted).toMatchObject({value:5.2,format:{decimals:2}});
  await page.reload();await expect(cell(page,2,1)).toHaveText(phase==='before'?'5.20':'5.2');
  expect((await read()).original).toEqual(original.cells);
});
test('shared formula editor grows to five touch lines regardless of wrap without changing formatting',async({page})=>{
  const id=await precisionFixture(page);
  const formula=page.locator('#formula'),touch=await page.evaluate(()=>document.body.classList.contains('touch-input-device'));
  const stored=()=>page.evaluate(async id=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const sheet=(await store.load())!.book.sheets.find(sheet=>sheet.id===id)!;
      return{rows:sheet.rows,columns:sheet.columns,formats:Object.fromEntries(Object.entries(sheet.cells).map(([key,cell])=>[key,cell.format])),
        wrapped:sheet.cells[`${sheet.rows[7].id}:${sheet.columns[0].id}`],unwrapped:sheet.cells[`${sheet.rows[8].id}:${sheet.columns[0].id}`]};
    }finally{store.close();}
  },id);
  const before=await stored();
  const visibleLines=()=>formula.evaluate(input=>{
    const style=getComputedStyle(input);return Math.round((input.getBoundingClientRect().height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth))/parseFloat(style.lineHeight));
  });
  const select=async(r:number)=>{if(touch)await cell(page,r,0).tap();else await cell(page,r,0).click();await expect(formula).toBeVisible();};
  for(const [r,lines]of [[5,1],[6,5],[7,7]]){
    await select(r);
    await expect(formula).toBeVisible();await expect(formula).toHaveValue(Array.from({length:lines},(_,i)=>`Line ${i+1}`).join('\n'));
    await expect.poll(visibleLines).toBe(touch?Math.min(lines,5):1);
    if(touch&&lines>5){
      expect(await formula.evaluate(input=>input.scrollHeight>input.clientHeight)).toBe(true);
      await formula.evaluate(input=>{input.scrollTop=input.scrollHeight;});expect(await formula.evaluate(input=>input.scrollTop)).toBeGreaterThan(0);
      await formula.press('Control+End');await formula.press('Enter');await formula.pressSequentially('Extra');
      await expect(formula).toHaveValue(Array.from({length:7},(_,i)=>`Line ${i+1}`).join('\n')+'\nExtra');
      await formula.press('Control+Enter');await expect(page.locator('#save-state')).toContainText(/^Saved/);
    }
  }
  await select(8);
  await expect(formula).toHaveValue('Unwrapped\nnewlines');
  await expect.poll(visibleLines).toBe(touch?2:1);
  if(touch)await expect(formula).toHaveClass(/multiline-cell-editor/);
  else{await expect(formula).not.toHaveClass(/multiline-cell-editor/);expect(await formula.evaluate(input=>input.style.height)).toBe('');}
  for(const [value,lines]of [['',1],['Short',1],[Array(5).fill('Line').join('\n'),5],[Array(7).fill('Line').join('\n'),5],['Soft wrapped text '.repeat(200),5]] as const){
    await formula.fill(value);await expect.poll(visibleLines).toBe(touch?lines:1);
  }
  if(touch){
    expect(await formula.evaluate(input=>input.scrollHeight>input.clientHeight)).toBe(true);
    await formula.evaluate(input=>{input.scrollTop=input.scrollHeight;});expect(await formula.evaluate(input=>input.scrollTop)).toBeGreaterThan(0);
  }
  await formula.fill('First\nSecond');
  await formula.evaluate(input=>(input as HTMLTextAreaElement).setSelectionRange(2,7,'backward'));
  await expect.poll(visibleLines).toBe(touch?2:1);
  expect(await formula.evaluate(input=>{const editor=input as HTMLTextAreaElement;return[editor.selectionStart,editor.selectionEnd,editor.selectionDirection];})).toEqual([2,7,'backward']);
  await formula.dispatchEvent('keydown',{key:'Enter',code:'Enter',isComposing:true,keyCode:229});
  expect((await stored()).unwrapped).toEqual(before.unwrapped);
  await formula.press('Control+End');
  if(touch){await formula.press('Enter');await formula.pressSequentially('Extra');}
  const entered='First\nSecond'+(touch?'\nExtra':'');
  await expect(formula).toHaveValue(entered);
  await formula.press('Control+Enter');
  await expect.poll(async()=>(await stored()).unwrapped.value).toBe(entered);
  const after=await stored();
  expect(after.rows).toEqual(before.rows);expect(after.columns).toEqual(before.columns);expect(after.formats).toEqual(before.formats);
  expect(after.wrapped).toEqual({value:Array.from({length:7},(_,i)=>`Line ${i+1}`).join('\n')+(touch?'\nExtra':''),format:{wrap:true}});
  expect(after.unwrapped).toEqual({value:entered,format:{wrap:false}});
  await select(5);await expect.poll(visibleLines).toBe(1);
  await select(7);await expect.poll(visibleLines).toBe(touch?5:1);
  await formula.press('Escape');
  if(!touch)expect(await formula.evaluate(input=>input.style.height)).toBe('');
});
async function edit(page:Page,r:number,c:number,value:string){
  await cell(page,r,c).click();
  if(await page.locator('#cell-date').isVisible())await page.getByRole('button',{name:'Close date picker',exact:true}).click();
  await page.getByLabel('Cell value or formula',{exact:true}).fill(value);await page.locator('#formula').press('Enter');
}
test('saved row heights center single-line cells and summary controls across sheets',async({page},testInfo)=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const before=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!;
      for(const s of state.book.sheets){
        s.columns[0].width=160;s.columns[1].width=130;
        s.rows[0].height=27.75;
        [27.75,41.25,54.75,68.25,6].forEach((height,i)=>{
          const row=s.rows[i+2];row.height=height;
          s.cells[`${row.id}:${s.columns[0].id}`]={value:46000+i,format:{number:'date'}};
          s.cells[`${row.id}:${s.columns[1].id}`]={value:'Single line'};
        });
        s.cells[`${s.rows[4].id}:${s.columns[1].id}`]={value:'First line\nSecond line\nThird line\nFourth line\nFifth line',format:{wrap:true}};
        s.groups=[{id:'centering-'+s.id,axis:'row',kind:'summary',members:s.rows.slice(2,5).map(r=>r.id),collapsed:false,label:'Synthetic summary'}];
      }
      await store.save(state.book,state.version,'Synthetic row centering');return state.book.sheets;
    }finally{store.close();}
  });
  await page.reload();
  for(const sheet of before){
    await page.getByRole('button',{name:sheet.name,exact:true}).click();
    await expect(cell(page,2,0)).toBeVisible();
    await page.screenshot({path:testInfo.outputPath(sheet.name.replace(/[^a-z0-9]/gi,'-')+'.png')});
    for(const r of [2,3,4,5,6]){
      const geometry=await cell(page,r,0).evaluate(td=>{
        const range=document.createRange();range.selectNodeContents(td.querySelector('.cell-value')!);
        const text=range.getBoundingClientRect(),bounds=td.getBoundingClientRect(),button=td.querySelector('.summary-chevron')?.getBoundingClientRect();
        return{offset:text.top+text.height/2-bounds.top-bounds.height/2,controlOffset:button?button.top+button.height/2-text.top-text.height/2:null};
      });
      await testInfo.attach(`${sheet.name} row ${r+1}`,{body:JSON.stringify(geometry),contentType:'application/json'});
      expect.soft(Math.abs(geometry.offset),`${sheet.name} row ${r+1}`).toBeLessThanOrEqual(1);
      if(geometry.controlOffset!==null)expect.soft(Math.abs(geometry.controlOffset)).toBeLessThanOrEqual(1);
    }
    const after=await page.evaluate(async()=>{
      const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
      try{return(await store.load())!.book.sheets;}finally{store.close();}
    });
    expect(after).toEqual(before);
  }
});
test('global scrollbars hide native gutters while cell scrollbars remain explicitly opted out',async({page})=>{
  await page.goto('/');await expect(cell(page,1,0)).toBeVisible();
  const styles=await page.evaluate(()=>{
    const generic=document.createElement('div'),find=document.createElement('div'),tabs=document.createElement('div');
    generic.style.cssText='width:80px;height:80px;overflow:auto';generic.innerHTML='<div style="width:200px;height:200px"></div>';
    find.className='find-results-scroll';tabs.className='dropdown-source-tabs';tabs.innerHTML='<div role="tablist"></div>';document.body.append(generic,find,tabs);
    const appearance=(el:Element)=>({nativeWidth:getComputedStyle(el).scrollbarWidth,width:getComputedStyle(el,'::-webkit-scrollbar').width,height:getComputedStyle(el,'::-webkit-scrollbar').height,display:getComputedStyle(el,'::-webkit-scrollbar').display,overlay:getComputedStyle(el).getPropertyValue('--scrollbar-overlay').trim()});
    return{visible:[generic,find,tabs.firstElementChild!,document.querySelector('.toolbar')!].map(appearance),hidden:[document.querySelector('td[data-r="1"][data-c="0"]')!,document.querySelector('td[data-r="1"][data-c="0"] .cell-display')!].map(appearance)};
  });
  for(const style of [...styles.visible,...styles.hidden]){expect(style.nativeWidth).toBe('none');expect(style.display).toBe('none');expect(style.width).toBe('0px');expect(style.height).toBe('0px');}
  for(const style of styles.hidden)expect(style.overlay).toBe('none');
});
test('overlay clipping escapes ordinary ancestors of fixed scrollers but retains transformed containing blocks',async({page})=>{
  await page.goto('/');await expect(cell(page,1,0)).toBeVisible();
  await page.evaluate(()=>{
    const clip=document.createElement('div'),scroll=document.createElement('div'),content=document.createElement('div');
    clip.id='fixed-scroll-clip';scroll.id='fixed-scroll-target';
    clip.style.cssText='position:absolute;left:40px;top:140px;width:180px;height:180px;overflow:hidden;z-index:20000';
    scroll.style.cssText='position:fixed;left:120px;top:20px;width:240px;height:100px;overflow:auto';
    content.style.cssText='width:500px;height:300px';scroll.append(content);clip.append(scroll);document.body.append(clip);
  });
  const vertical=page.locator('.scrollbar-overlay[aria-orientation="vertical"][aria-controls="fixed-scroll-target"]');
  await page.mouse.move(150,50);await expect(vertical).toBeVisible();
  expect((await vertical.boundingBox())!.x).toBeCloseTo(352,0);
  await page.locator('#fixed-scroll-clip').evaluate(node=>(node as HTMLElement).style.transform='translateZ(0)');
  await page.mouse.move(180,180);await expect(vertical).toBeVisible();
  await expect.poll(async()=>(await vertical.boundingBox())!.x).toBeCloseTo(212,0);
});
test('Bottom aligns the last entered value with the viewport bottom, ignoring formula-only and empty tails',async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets[0];
      s.cells[`${s.rows[80].id}:${s.columns[1].id}`]={value:0};s.rows[80].height=80;
      s.cells[`${s.rows[90].id}:${s.columns[1].id}`]={formula:{kind:'literal',value:42}};
      s.cells[`${s.rows[99].id}:${s.columns[1].id}`]={value:''};
      await store.save(state.book,state.version,'Synthetic bottom target');
    }finally{store.close();}
  });
  await page.reload();await page.locator('[data-action="bottom"]').click();
  await expect(cell(page,80,1)).toBeVisible();await expect(cell(page,80,1)).toHaveText('0');
  const gap=()=>cell(page,80,1).evaluate(td=>{const grid=document.querySelector<HTMLElement>('#grid-scroll')!;return td.closest('tr')!.getBoundingClientRect().bottom-grid.getBoundingClientRect().top-grid.clientTop-grid.clientHeight;});
  await expect.poll(gap).toBeCloseTo(0,0);
  await page.locator('[data-action="top"]').click();await expect(cell(page,0,0)).toBeVisible();
  await page.locator('[data-action="bottom"]').click();await expect.poll(gap).toBeCloseTo(0,0);
});
for(const scope of ['sheet','table'] as const)test(`column-divider auto-fit clears dates in nested ${scope} summaries, including offscreen values`,async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const before=await page.evaluate(async scope=>{
    const storage='/src/storage.ts',dates='/src/dates.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),{excelDate}=await import(/* @vite-ignore */dates) as typeof import('../../src/dates'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets[0],owner=state.book.tables.find(table=>table.sheet===s.id)!,year=new Date().getFullYear();
      owner.rows=s.rows.slice(1,96).map(row=>row.id);s.columns[0].width=50;
      s.groups=[
        {id:'date-parent',axis:'row',kind:'summary',members:s.rows.slice(2,90).map(row=>row.id),collapsed:false,label:'Date parent',...(scope==='table'?{table:owner.id}:{})},
        {id:'date-child',axis:'row',kind:'summary',members:s.rows.slice(82,89).map(row=>row.id),collapsed:false,label:'Date child',...(scope==='table'?{table:owner.id}:{})}
      ];
      s.cells[`${s.rows[3].id}:${s.columns[0].id}`]={value:excelDate(year-1,11,30)!,format:{number:'date'}};
      s.cells[`${s.rows[82].id}:${s.columns[0].id}`]={formula:{kind:'literal',value:excelDate(year-2,12,31)!},format:{number:'date',bold:true}};
      s.cells[`${s.rows[83].id}:${s.columns[0].id}`]={value:excelDate(year,12,31)!,format:{number:'date',italic:true}};
      for(const i of [3,82,83])s.rows[i].height=27.75;
      await store.save(state.book,state.version,'Synthetic date auto-fit');return s;
    }finally{store.close();}
  },scope);
  const clipped=async(r:number)=>cell(page,r,0).evaluate(td=>{
    const display=td.querySelector('.cell-display')!,value=td.querySelector('.cell-value')!,range=document.createRange();range.selectNodeContents(value);
    return range.getBoundingClientRect().right>display.getBoundingClientRect().right-parseFloat(getComputedStyle(display).paddingRight)+.5;
  });
  await page.reload();await expect(cell(page,3,0)).toBeVisible();expect(await clipped(3)).toBe(true);
  await page.locator('[data-resize-column="0"]').dblclick({position:{x:4,y:24}});await expect(page.locator('#save-state')).toContainText(/^Saved/);
  expect(await clipped(3)).toBe(false);
  await goToRow(page,83);
  await expect(cell(page,82,0)).toBeVisible();expect(await clipped(82)).toBe(false);expect(await clipped(83)).toBe(false);
  await page.reload();await expect(cell(page,82,0)).toBeVisible();expect(await clipped(82)).toBe(false);
  const after=await page.evaluate(async()=>{
    const storage='/src/storage.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book.sheets[0];}finally{store.close();}
  });
  expect(after.columns[0].width).toBeGreaterThan(before.columns[0].width!);
  expect(after.rows).toEqual(before.rows);expect(after.cells).toEqual(before.cells);expect(after.groups).toEqual(before.groups);
});
test('table header rows share the regular default height without overriding explicit heights',async({page})=>{
  await page.goto('/');await expect(cell(page,0,0)).toBeVisible();
  const height=(r:number)=>cell(page,r,0).evaluate(td=>td.closest('tr')!.getBoundingClientRect().height);
  expect(await height(0)).toBe(await height(2));expect(await height(0)).toBe(33);
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets[0];s.rows[0].height=45;
      await store.save(state.book,state.version,'Synthetic explicit header height');
    }finally{store.close();}
  });
  await page.reload();await expect(cell(page,0,0)).toBeVisible();expect(await height(0)).toBe(60);expect(await height(2)).toBe(33);
});
test('fixed-height wrapped cells grow without clipping, preserve row formats, and keep summary text clear of controls',async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const before=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets[0];
      s.groups=[{id:'fixed-summary',axis:'row',kind:'summary',members:s.rows.slice(2,7).map(r=>r.id),collapsed:false,label:'Fixed summary'}];
      s.columns[0].width=160;s.columns[1].width=130;
      for(const i of [2,3,4,5,6])s.rows[i].height=27.75;
      s.cells[`${s.rows[2].id}:${s.columns[0].id}`]={value:'Summary'};
      const texts=['First line\nSecond line','A very long wrapped sentence that needs several visual lines in a narrow column.','One\nTwo\nThree\nFour'];
      texts.forEach((value,i)=>s.cells[`${s.rows[i+3].id}:${s.columns[1].id}`]={value,format:{wrap:true}});
      s.cells[`${s.rows[6].id}:${s.columns[1].id}`]={value:'No wrap\nKeep the row height',format:{wrap:false}};
      await store.save(state.book,state.version,'Synthetic fixed wrapped rows');return s;
    }finally{store.close();}
  });
  await page.reload();await expect(cell(page,3,1)).toBeVisible();
  const geometry=async()=>page.evaluate(()=>{
    const wrapped=[3,4,5].map(r=>{
      const display=document.querySelector<HTMLElement>(`td[data-r="${r}"][data-c="1"] .cell-display`)!;
      const range=document.createRange();range.selectNodeContents(display.querySelector('.cell-value')!);
      const bounds=display.getBoundingClientRect(),style=getComputedStyle(display),rects=[...range.getClientRects()];
      return {height:display.closest('tr')!.getBoundingClientRect().height,clipped:rects.some(rect=>rect.bottom>bounds.bottom-parseFloat(style.paddingBottom)+.5)};
    });
    const summary=document.querySelector('td[data-r="2"][data-c="0"]')!,button=summary.querySelector('.summary-chevron')!,range=document.createRange();
    range.selectNodeContents(summary.querySelector('.cell-value')!);
    return {wrapped,overlap:button.getBoundingClientRect().right>range.getBoundingClientRect().left,nowrapHeight:document.querySelector('td[data-r="6"][data-c="1"]')!.closest('tr')!.getBoundingClientRect().height};
  });
  const initial=await geometry();expect(initial.wrapped.every(r=>!r.clipped&&r.height>37)).toBe(true);expect(initial.overlap).toBe(false);expect(initial.nowrapHeight).toBeCloseTo(37,0);
  await goToRow(page,70);
  await goToRow(page,4);
  await expect(cell(page,3,1)).toBeVisible();expect(await geometry()).toEqual(initial);
  const after=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book.sheets[0];}finally{store.close();}
  });
  expect(after.rows).toEqual(before.rows);expect(after.cells).toEqual(before.cells);expect(after.groups).toEqual(before.groups);
});
for(const wrappedHeader of [false,true])test(`short saved rows never clip text, retain horizontal access and sticky wrapping (${wrappedHeader?'wrapped':'unwrapped'} header)`,async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const before=await page.evaluate(async wrappedHeader=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets[0],table=state.book.tables.find(t=>t.sheet===s.id)!;
      table.rows=s.rows.slice(1,96).map(row=>row.id);s.columns[1].width=130;s.rows[0].height=6;
      if(wrappedHeader){
        table.columns[1].name='A wrapped header\nwith descenders gypqj';
        s.cells[`${table.header}:${table.columns[1].column}`]={value:table.columns[1].name,format:{wrap:true}};
      }
      const cases=[
        {value:'gypqj \u00e9',format:{wrap:false,bold:true,italic:true,underline:true}},
        {value:'One line\nAnother gypqj line\nFinal \u00e9 line',format:{wrap:true}},
        {value:'https://example.invalid/a-very-long-invented-link-with-a-readable-final-segment',format:{wrap:false}},
        {value:'https://example.invalid/a-very-long-invented-link-with-a-readable-final-segment',format:{wrap:true}},
        {value:'Keep the taller saved row',format:{wrap:false}}
      ];
      cases.forEach((cell,i)=>{s.rows[i+2].height=i===4?60:6;s.cells[`${s.rows[i+2].id}:${s.columns[1].id}`]=cell;});
      for(const r of [2,4,6])s.cells[`${s.rows[r].id}:${s.columns[2].id}`]={value:'Occupied neighbor'};
      await store.save(state.book,state.version,'Synthetic short cells');return s;
    }finally{store.close();}
  },wrappedHeader);
  await page.reload();await expect(cell(page,2,1)).toBeVisible();
  const geometry=()=>page.evaluate(()=>{
    const cells=[2,3,4,5,6].map(r=>{
      const display=document.querySelector<HTMLElement>(`td[data-r="${r}"][data-c="1"] .cell-display`)!,range=document.createRange();
      range.selectNodeContents(display.querySelector('.cell-value')!);
      const bounds=display.getBoundingClientRect(),style=getComputedStyle(display);
      return{clipped:[...range.getClientRects()].some(rect=>rect.top<bounds.top+parseFloat(style.paddingTop)-.5||rect.bottom>bounds.bottom-parseFloat(style.paddingBottom)+.5),verticalOverflow:display.scrollHeight>display.clientHeight+1,height:display.closest('tr')!.getBoundingClientRect().height};
    });
    const display=document.querySelector<HTMLElement>('td[data-r="4"][data-c="1"] .cell-display')!,text=document.createTreeWalker(display.querySelector('.cell-value')!,NodeFilter.SHOW_TEXT).nextNode()!,range=document.createRange();
    display.scrollLeft=display.scrollWidth;range.setStart(text,text.textContent!.length-1);range.setEnd(text,text.textContent!.length);
    const end=range.getBoundingClientRect(),bounds=display.getBoundingClientRect();
    return{cells,nowrap:getComputedStyle(display).whiteSpace,horizontalAccess:display.scrollLeft>0&&end.left>=bounds.left&&end.right<=bounds.right+.5};
  });
  const initial=await geometry();expect(initial.cells.every(cell=>!cell.clipped&&!cell.verticalOverflow)).toBe(true);expect(initial.cells[4].height).toBe(80);
  expect(initial.nowrap).toBe('nowrap');expect(initial.horizontalAccess).toBe(true);
  const longDisplay=cell(page,4,1).locator('.cell-display');
  await expect(longDisplay).toHaveCSS('overflow-x','auto');await expect(longDisplay).toHaveCSS('scrollbar-width','none');
  await longDisplay.evaluate(el=>{el.scrollLeft=0;});await longDisplay.hover();await page.mouse.wheel(1000,0);
  await expect.poll(()=>longDisplay.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
  await goToRow(page,70);
  const header=page.locator('.sticky-table-header[data-column="'+before.columns[1].id+'"]');
  await expect(header).toBeVisible();await expect(header).toHaveCSS('white-space',wrappedHeader?'pre-wrap':'nowrap');
  expect(await header.evaluate(el=>{
    const range=document.createRange();range.selectNodeContents(el);
    const bounds=el.getBoundingClientRect(),style=getComputedStyle(el);
    return [...range.getClientRects()].every(rect=>rect.top>=bounds.top+parseFloat(style.paddingTop)-.5&&rect.bottom<=bounds.bottom-parseFloat(style.paddingBottom)+.5);
  })).toBe(true);
  await goToRow(page,3);
  await expect(cell(page,2,1)).toBeVisible();expect(await geometry()).toEqual(initial);
  await page.reload();await expect(cell(page,2,1)).toBeVisible();expect(await geometry()).toEqual(initial);
  const after=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book.sheets[0];}finally{store.close();}
  });
  expect(after.rows).toEqual(before.rows);expect(after.cells).toEqual(before.cells);
});
test('date display adapts by year without changing serials, formulas or text notes',async({page,isMobile})=>{
  await page.goto('/');await expect(page.locator('.grid')).toBeVisible();
  const serials=await page.evaluate(async()=>{
    const storage='/src/storage.ts',dates='/src/dates.ts',{Store}=await import(/* @vite-ignore */storage) as typeof import('../../src/storage'),{excelDate}=await import(/* @vite-ignore */dates) as typeof import('../../src/dates'),store=await Store.open();
    try{
      const state=(await store.load())!,s=state.book.sheets[0],year=new Date().getFullYear(),values=[excelDate(year,9,29)!,excelDate(year,10,2)!,excelDate(year-1,9,29)!];
      values.forEach((value,i)=>{s.cells[`${s.rows[i+4].id}:${s.columns[0].id}`]=i===1?{formula:{kind:'literal',value},format:{number:'date'}}:{value,format:{number:'date'}};});
      s.cells[`${s.rows[7].id}:${s.columns[0].id}`]={value:'Recipe note: 9/29',format:{number:'date'}};
      s.cells[`${s.rows[8].id}:${s.columns[0].id}`]={value:values[0]};
      await store.save(state.book,state.version,'Synthetic date display');return{values,year};
    }finally{store.close();}
  });
  await page.reload();await expect(cell(page,4,0)).toHaveText('9/29');await expect(cell(page,5,0)).toHaveText('10/2');
  await expect(cell(page,6,0)).toHaveText(`${String((serials.year-1)%100).padStart(2,'0')}/9/29`);
  await expect(cell(page,7,0)).toHaveText('Recipe note: 9/29');await expect(cell(page,8,0)).toHaveText(String(serials.values[0]));
  await cell(page,4,0).click();await expect(page.locator('#formula')).toHaveValue(String(serials.values[0]));if(isMobile)await page.keyboard.press('Escape');else await page.getByRole('button',{name:'Close date picker',exact:true}).click();
  await cell(page,5,0).click();await expect(page.locator('#formula')).toHaveValue('='+serials.values[1]);if(isMobile)await page.keyboard.press('Escape');else await page.getByRole('button',{name:'Close date picker',exact:true}).click();
});
test('weekday date format uses shared controls, conditional cells and unchanged raw dates through Undo and reload',async({page,isMobile})=>{
  await page.clock.install({time:new Date('2026-12-01T12:00:00Z')});
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url());
    if(url.origin!=='http://127.0.0.1:56693'||request.method()!=='GET'||url.pathname.includes('testing-workbook')){await route.abort();return;}
    await route.continue();
  });
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const before=await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),{blankSheet,setInput,key}=await import(p+'model.ts') as typeof import('../../src/model'),{createTable}=await import(p+'table-management.ts') as typeof import('../../src/table-management'),{excelDate}=await import(p+'dates.ts') as typeof import('../../src/dates'),store=await Store.open();
    try{
      const state=(await store.load())!,s=blankSheet('Weekday dates',40,8);state.book.sheets.unshift(s);
      ['Meal','Date','Notes'].forEach((value,i)=>setInput(state.book,s,s.rows[0].id,s.columns[i].id,value));
      const table=createTable(state.book,s.id,{r1:0,r2:8,c1:0,c2:2},'WeekdayDates',true);
      ['Current','Previous','','Future','Excel leap day','Text','Literal','Invalid'].forEach((value,i)=>setInput(state.book,s,s.rows[i+1].id,s.columns[0].id,value));
      const values=[excelDate(2026,12,1)!,excelDate(2025,12,1)!,excelDate(2026,12,1)!,excelDate(2027,1,2)!,60,'Recipe: keep 100g','12/1',-1];
      values.forEach((value,i)=>s.cells[key(s.rows[i+1].id,s.columns[1].id)]={value,...(i===6?{dateLiteral:true}:{}),format:i===0?{number:'date',bold:true,color:'#112233'}:i===1?{number:'date-compact'}:undefined});
      setInput(state.book,s,s.rows[2].id,s.columns[1].id,'=DATE(2025,12,1)');
      await store.save(state.book,state.version,'Disposable weekday dates');return{sheet:s,condition:table.columns[0].id};
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Weekday dates',exact:true}).click();
  await expect(cell(page,1,1)).toHaveText('12/1');await expect(cell(page,2,1)).toHaveText('25/12/1');
  await cell(page,1,1).click();const toggle=page.getByRole('button',{name:'Table-constrained header selection'});if(await toggle.getAttribute('aria-pressed')!=='true')await toggle.click();
  await page.locator('th[data-col="1"]').click();await page.locator('[data-action="format"]').click();
  await page.locator('#number-format').selectOption('date-weekday');await expect(page.locator('#number-decimals')).toBeDisabled();
  await page.locator('#date-format-condition').selectOption(before.condition);await page.getByRole('button',{name:'Apply to selection',exact:true}).click();
  for(const [r,text]of [[1,'Tue, 12/1'],[2,'Mon, 25/12/1'],[3,String(before.sheet.cells[`${before.sheet.rows[3].id}:${before.sheet.columns[1].id}`].value)],[4,'Sat, 1/2'],[5,'Wed, 00/2/29'],[6,'Recipe: keep 100g'],[7,'12/1'],[8,'#NUM!']] as const)await expect(cell(page,r,1)).toHaveText(text);
  await expect(cell(page,1,1)).toHaveCSS('color','rgb(17, 34, 51)');
  const read=()=>page.evaluate(async()=>{const p='/src/storage.ts',{Store}=await import(p) as typeof import('../../src/storage'),store=await Store.open();try{return(await store.load())!.book.sheets[0];}finally{store.close();}});
  await expect(page.locator('#save-state')).toContainText(/^Saved/);const formatted=await read();
  for(let r=1;r<=8;r++){const address=`${before.sheet.rows[r].id}:${before.sheet.columns[1].id}`,{format:oldFormat,...old}=before.sheet.cells[address],{format:newFormat,...current}=formatted.cells[address];expect(current).toEqual(old);}
  await cell(page,1,1).click();if(isMobile)await page.keyboard.press('Escape');else{await expect(page.locator('#cell-date')).toHaveValue('2026-12-01');await page.getByRole('button',{name:'Close date picker',exact:true}).click();}
  await page.locator('[data-action="format"]').click();await expect(page.locator('#number-format')).toHaveValue('date-weekday');
  await page.locator('#number-format').selectOption('date-compact');await page.getByRole('button',{name:'Apply to selection',exact:true}).click();await expect(cell(page,1,1)).toHaveText('12/1');
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(page,1,1)).toHaveText('Tue, 12/1');
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect(cell(page,1,1)).toHaveText('12/1');
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.screenshot({path:test.info().outputPath('weekday-date-format.png')});await page.reload();await expect(cell(page,2,1)).toHaveText('Mon, 25/12/1');expect((await read()).cells).toEqual(formatted.cells);
});
test('meal date formatting follows filled Meal cells without rewriting serials, formulas, notes or colors',async({page,isMobile})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const before=await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),{blankSheet,setInput,key}=await import(p+'model.ts') as typeof import('../../src/model'),{createTable}=await import(p+'table-management.ts') as typeof import('../../src/table-management'),{excelDate}=await import(p+'dates.ts') as typeof import('../../src/dates'),store=await Store.open();
    try{
      const state=(await store.load())!,s=blankSheet('Meal date preview',12,5);state.book.sheets.unshift(s);
      ['Meal','Date','Notes'].forEach((name,i)=>setInput(state.book,s,s.rows[0].id,s.columns[i].id,name));
      const t=createTable(state.book,s.id,{r1:0,r2:5,c1:0,c2:2},'DateMeals',true),year=new Date().getFullYear();
      setInput(state.book,s,s.rows[1].id,s.columns[0].id,'Invented first meal');setInput(state.book,s,s.rows[2].id,s.columns[0].id,'Invented earlier meal');setInput(state.book,s,s.rows[5].id,s.columns[0].id,'="Formula meal"');
      s.cells[key(s.rows[1].id,s.columns[1].id)]={value:excelDate(year,9,29)!,format:{bold:true,color:'#112233',background:'#abcdef'}};
      s.cells[key(s.rows[2].id,s.columns[1].id)]={value:excelDate(year-1,9,1)!};
      s.cells[key(s.rows[3].id,s.columns[1].id)]={value:'Recipe note: 100g, then chill',note:'Keep the full note',format:{wrap:false}};
      s.cells[key(s.rows[4].id,s.columns[1].id)]={value:excelDate(year,9,29)!};
      setInput(state.book,s,s.rows[5].id,s.columns[1].id,`=DATE(${year},11,1)`);
      s.cells[key(s.rows[5].id,s.columns[1].id)].format={color:'#AABBCC',background:'#ABCDEF'};
      await store.save(state.book,state.version,'Synthetic meal dates');sessionStorage.setItem('fnt-current-sheet',s.id);return{sheet:s,year,condition:t.columns[0].id};
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Meal date preview',exact:true}).click();await cell(page,1,1).click();
  const toggle=page.getByRole('button',{name:'Table-constrained header selection'});if(await toggle.getAttribute('aria-pressed')!=='true')await toggle.click();
  await page.locator('th[data-col="1"]').click();await page.locator('[data-action="format"]').click();
  await page.locator('#number-format').selectOption('date-compact');await page.locator('#date-format-condition').selectOption(before.condition);await page.getByRole('button',{name:'Apply to selection',exact:true}).click();
  await expect(cell(page,1,1)).toHaveText('9/29');await expect(cell(page,2,1)).toHaveText(`${String((before.year-1)%100).padStart(2,'0')}/9/1`);await expect(cell(page,3,1)).toHaveText('Recipe note: 100g, then chill');await expect(cell(page,5,1)).toHaveText('11/1');
  const address=(r:number)=>`${before.sheet.rows[r].id}:${before.sheet.columns[1].id}`;
  await expect(cell(page,4,1)).toHaveText(String(before.sheet.cells[address(4)].value));
  await expect(cell(page,1,1)).toHaveCSS('color','rgb(17, 34, 51)');
  const read=()=>page.evaluate(async()=>{const p='/src/storage.ts',{Store}=await import(p) as typeof import('../../src/storage'),store=await Store.open();try{return(await store.load())!.book.sheets[0];}finally{store.close();}});
  await expect(page.locator('#save-state')).toContainText(/^Saved/);const formatted=await read();
  for(const r of [1,2,3,4,5]){const original=before.sheet.cells[address(r)],after=formatted.cells[address(r)];expect(after.value).toEqual(original.value);expect(after.formula).toEqual(original.formula);expect(after.note).toEqual(original.note);}
  expect(formatted.cells[address(1)].format).toMatchObject({...before.sheet.cells[address(1)].format});
  expect(formatted.cells[address(5)].format).toMatchObject({...before.sheet.cells[address(5)].format});
  await cell(page,5,1).click();
  if(isMobile){await expect(page.locator('#formula')).toBeFocused();await page.keyboard.press('Escape');}
  else{
    await expect(page.locator('#cell-date')).toHaveAttribute('type','date');await expect(page.locator('#cell-date')).toHaveValue(`${before.year}-11-01`);
    await expect(page.locator('dialog:modal')).toHaveCount(0);
    const geometry=await page.locator('.cell-date-picker').evaluate(el=>({top:el.getBoundingClientRect().top,cellBottom:document.querySelector('td[data-r="5"][data-c="1"]')!.getBoundingClientRect().bottom,gridFilter:getComputedStyle(document.querySelector('#grid-scroll')!).filter}));
    expect(geometry.top).toBeGreaterThanOrEqual(geometry.cellBottom);expect(geometry.gridFilter).toBe('none');
    await page.getByRole('button',{name:'Close date picker',exact:true}).click();
  }
  expect((await read()).cells).toEqual(formatted.cells);
  await cell(page,5,1).click();
  if(isMobile){await page.locator('#formula').fill(`${before.year-1}-09-01`);await page.locator('#formula').press('Enter');}
  else await page.locator('#cell-date').fill(`${before.year-1}-09-01`);
  await expect(cell(page,5,1)).toHaveText(`${String((before.year-1)%100).padStart(2,'0')}/9/1`);
  await page.locator('[data-action="undo"]').click();await expect(cell(page,5,1)).toHaveText('11/1');
  await page.locator('[data-action="undo"]').click();await expect(page.locator('#save-state')).toContainText(/^Saved/);expect((await read()).cells).toEqual(before.sheet.cells);
  await page.locator('[data-action="redo"]').click();await expect(cell(page,1,1)).toHaveText('9/29');
  await edit(page,4,0,'A newly named meal');await expect(cell(page,4,1)).toHaveText('9/29');
  await cell(page,4,1).click();if(!isMobile)await page.getByRole('button',{name:'Close date picker',exact:true}).click();await page.locator('#formula').fill('nov 22');await page.locator('#formula').press('Enter');await expect(cell(page,4,1)).toHaveText('11/22');
  await cell(page,4,1).click();if(!isMobile)await page.getByRole('button',{name:'Close date picker',exact:true}).click();await page.locator('#formula').fill("'nov 22");await page.locator('#formula').press('Enter');await expect(cell(page,4,1)).toHaveText('nov 22');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);expect((await read()).cells[address(4)]).toMatchObject({value:'nov 22',dateLiteral:true});
  await page.reload();await expect(cell(page,4,1)).toHaveText('nov 22');
  await edit(page,1,0,'');await expect(cell(page,1,1)).toHaveText(String(before.sheet.cells[address(1)].value));
});
test('cell text scrolls to both borders while retaining natural start and end padding',async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.evaluate(async()=>{
    const p='/src/storage.ts',{Store}=await import(p) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!,s=state.book.sheets[0];s.columns[0].width=100;
      for(const r of [4,5,6]){
        s.cells[`${s.rows[r].id}:${s.columns[0].id}`]={value:'Long text should reach the right border before it clips',format:{wrap:r===6}};
        s.cells[`${s.rows[r].id}:${s.columns[1].id}`]={value:'Occupied neighbor'};
      }
      s.rows[5].height=48;await store.save(state.book,state.version,'Synthetic edge clipping');
    }finally{store.close();}
  });
  await page.reload();
  for(const r of [4,5]){
    const geometry=await cell(page,r,0).evaluate(td=>{
      const display=td.querySelector<HTMLElement>('.cell-display')!,border=parseFloat(getComputedStyle(td).borderRightWidth);
      const text=display.querySelector('.cell-value')!.firstChild!,range=document.createRange(),bounds=display.getBoundingClientRect();
      display.scrollLeft=0;range.setStart(text,0);range.setEnd(text,1);
      const start=range.getBoundingClientRect().left-bounds.left;
      display.scrollLeft=20;range.selectNodeContents(text);
      const clippedLeft=range.getBoundingClientRect().left<bounds.left;
      display.scrollLeft=display.scrollWidth;range.setStart(text,text.textContent!.length-1);range.setEnd(text,text.textContent!.length);
      return{leftGap:bounds.left-td.getBoundingClientRect().left,rightGap:td.getBoundingClientRect().right-bounds.right-border,start,end:bounds.right-range.getBoundingClientRect().right,clippedLeft,overflows:display.scrollWidth>display.clientWidth};
    });
    expect(geometry.leftGap).toBeCloseTo(0,1);expect(geometry.rightGap).toBeCloseTo(0,1);
    expect(geometry.start).toBeCloseTo(10,0);expect(geometry.end).toBeCloseTo(10,0);
    expect(geometry.clippedLeft).toBe(true);expect(geometry.overflows).toBe(true);
  }
  await expect(cell(page,6,0)).toHaveCSS('padding-right','10px');await expect(cell(page,6,0)).toHaveClass(/wrapped/);
});
test('unwrapped strings spill into empty cells but stop at stored values and keep empty cells selectable',async({page,isMobile})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const text='Synthetic reheating instructions with enough text to span several empty cells. '.repeat(3);
  await page.evaluate(async text=>{
    const model='/src/model.ts',storage='/src/storage.ts',[{blankSheet,key},{Store}]=await Promise.all([
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>
    ]),store=await Store.open();
    try{
      const state=(await store.load())!,s=blankSheet('Text overflow',90,7);
      s.columns.forEach(column=>column.width=100);
      for(const r of [2,3,6,7])s.cells[key(s.rows[r].id,s.columns[0].id)]=r===3?{formula:{kind:'literal',value:text}}:{value:text};
      s.cells[key(s.rows[2].id,s.columns[3].id)]={value:0};
      s.cells[key(s.rows[3].id,s.columns[3].id)]={value:false};
      s.cells[key(s.rows[4].id,s.columns[0].id)]={value:123456789012345};
      s.cells[key(s.rows[5].id,s.columns[0].id)]={value:text,format:{wrap:true}};
      s.cells[key(s.rows[6].id,s.columns[1].id)]={formula:{kind:'literal',value:''}};
      s.cells[key(s.rows[7].id,s.columns[2].id)]={value:false};
      state.book.sheets.unshift(s);await store.save(state.book,state.version,'Synthetic text overflow');
      sessionStorage.setItem('fnt-current-sheet',s.id);
    }finally{store.close();}
  },text);
  await page.reload();await page.getByRole('button',{name:'Text overflow',exact:true}).click();
  await expect(page.locator('.grid')).toHaveAttribute('aria-label','Text overflow');
  for(const [r,width] of [[2,299],[3,299],[7,199]]){
    const source=cell(page,r,0),display=source.locator('.cell-display');
    expect(await display.evaluate(el=>el.getBoundingClientRect().width)).toBeCloseTo(width,0);
    await expect(source).toHaveAttribute('data-text-overflow','');
  }
  for(const r of [4,5,6])await expect(cell(page,r,0)).not.toHaveAttribute('data-text-overflow','');
  await page.screenshot({path:test.info().outputPath('text-overflow.png')});
  const originalWidth=await page.locator('th[data-col="0"]').evaluate(el=>el.getBoundingClientRect().width);
  expect(originalWidth).toBeCloseTo(100,0);
  const empty=cell(page,2,1);if(isMobile)await empty.tap({position:{x:50,y:15}});else await empty.click({position:{x:50,y:15}});
  await expect(page.locator('.address')).toHaveText('B3');
  await page.locator('#formula').fill('New blocker');await page.locator('#formula').press('Enter');
  await expect(empty).toHaveText('New blocker');await expect(cell(page,2,0)).toHaveText(text);
  await expect(cell(page,2,0)).not.toHaveAttribute('data-text-overflow','');
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(cell(page,2,0)).toHaveAttribute('data-text-overflow','');
  await page.getByRole('button',{name:'Redo',exact:true}).click();
  await expect(cell(page,2,0)).not.toHaveAttribute('data-text-overflow','');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.reload();await page.getByRole('button',{name:'Text overflow',exact:true}).click();await expect(empty).toHaveText('New blocker');await expect(cell(page,3,0)).toHaveText(text);
});
async function shellMasterFixture(page:Page){
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.evaluate(async()=>{
    const p='/src/',{Store}=await import(p+'storage.ts') as typeof import('../../src/storage'),{blankSheet,key,uid}=await import(p+'model.ts') as typeof import('../../src/model'),store=await Store.open();
    try{
      const state=(await store.load())!,s=blankSheet('Shell Master',30,8),headers=['Date','Weight','Food','Grams','Amount','Unit','isDay'];
      const table={id:uid(),name:'Master',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,6).map(r=>r.id),columns:headers.map((name,i)=>({id:uid(),column:s.columns[i].id,name}))};
      headers.forEach((value,i)=>s.cells[key(s.rows[0].id,s.columns[i].id)]={value});
      state.book.sheets.unshift(s);state.book.tables.push(table);await store.save(state.book,state.version,'Synthetic shell geometry');
    }finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Shell Master',exact:true}).click();
}
test('toolbar surfaces retain their white fill and side strokes with a separator above the lower toolbar',async({page})=>{
  await shellMasterFixture(page);
  const appearance=await page.evaluate(()=>{
    const toolbar=document.querySelector<HTMLElement>('nav.toolbar')!,master=document.querySelector<HTMLElement>('nav.master-toolbar')!,header=document.querySelector<HTMLElement>('header.app-header')!,footer=document.querySelector<HTMLElement>('footer.sheet-bar')!,spreadsheet=document.querySelector<HTMLElement>('.meal-log-spreadsheet')!;
    const border=(el:Element)=>['Top','Right','Bottom','Left'].map(side=>getComputedStyle(el).getPropertyValue('border-'+side.toLowerCase()+'-width'));
    return{toolbarBorder:border(toolbar),background:getComputedStyle(toolbar).backgroundColor,masterBorder:border(master),headerBackground:getComputedStyle(header).backgroundColor,headerBottom:getComputedStyle(header).borderBottomWidth,footerBorder:border(footer),gap:footer.getBoundingClientRect().top-spreadsheet.getBoundingClientRect().bottom,divider:getComputedStyle(toolbar.querySelector('.toolbar-divider')!,'::after').width,tabHeight:footer.querySelector('.tabs')!.getBoundingClientRect().height};
  });
  expect(appearance.toolbarBorder[1]).toBe('1px');expect(appearance.toolbarBorder[3]).toBe('1px');expect(appearance.toolbarBorder[2]).toBe('0px');expect(appearance.background).toBe('rgb(255, 255, 255)');
  expect(appearance.masterBorder[0]).toBe('1px');expect(appearance.masterBorder[2]).toBe('0px');
  expect(appearance.headerBackground).toBe('rgba(0, 0, 0, 0)');expect(appearance.headerBottom).toBe('1px');
  expect(appearance.footerBorder).toEqual(['0px','0px','0px','0px']);expect(appearance.gap).toBeCloseTo(0,1);
  expect(appearance.divider).toBe('1px');expect(appearance.tabHeight).toBe(40);
});
test('sheet footer keeps navigation first and preserves selection visibility and navigation behavior',async({page},testInfo)=>{
  const baseline=process.env.FNT_FOOTER_BASELINE==='1',touch=!!testInfo.project.use.hasTouch;
  const id=await precisionFixture(page),footer=page.locator('.grid-footer'),navigator=footer.locator(':scope > .navigator'),summary=footer.locator(':scope > div').filter({has:page.locator('.selection-count')});
  const readCells=()=>page.evaluate(async id=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{return(await store.load())!.book.sheets.find(sheet=>sheet.id===id)!.cells;}
    finally{store.close();}
  },id),saved=await readCells();
  if(touch)await cell(page,2,2).tap();
  else{await cell(page,2,2).click();await cell(page,3,3).click({modifiers:['Shift']});}
  await expect(footer.locator('.selection-count')).toHaveText(touch?'1 cells':'4 cells');
  await expect(navigator).toBeVisible();
  if(touch)await expect(summary).toBeHidden();else await expect(summary).toBeVisible();
  expect(await footer.evaluate(node=>node.firstElementChild?.classList.contains('navigator'))).toBe(!baseline);
  const layout=await footer.evaluate(node=>{
    const nav=node.querySelector<HTMLElement>(':scope > .navigator')!,selection=node.querySelector<HTMLElement>(':scope > div:has(.selection-count)')!;
    const box=(element:HTMLElement)=>{const rect=element.getBoundingClientRect();return{x:rect.x,y:rect.y,width:rect.width,height:rect.height,right:rect.right,bottom:rect.bottom};};
    return{navigator:box(nav),selection:box(selection),width:innerWidth};
  });
  if(!touch){
    if(layout.width<=720){
      expect(baseline?layout.selection.bottom:layout.navigator.bottom).toBeLessThanOrEqual((baseline?layout.navigator.y:layout.selection.y)+.5);
    }else expect(baseline?layout.selection.right:layout.navigator.right).toBeLessThanOrEqual((baseline?layout.navigator.x:layout.selection.x)+.5);
  }
  await testInfo.attach('footer-controls-styles-and-layout',{contentType:'application/json',body:JSON.stringify(await footer.evaluate(node=>{
    const nav=node.querySelector<HTMLElement>(':scope > .navigator')!,selection=node.querySelector<HTMLElement>(':scope > div:has(.selection-count)')!;
    const appearance=(element:Element)=>{
      const style=getComputedStyle(element);
      return Object.fromEntries(['display','font','color','padding','margin','gap','background-color','border-radius','border-width','line-height','align-items','justify-content','min-width','max-width','stroke-width'].map(name=>[name,style.getPropertyValue(name)]));
    };
    return{
      footer:appearance(node),navigator:appearance(nav),selection:appearance(selection),
      controls:[...node.querySelectorAll('button')].map(button=>({action:button.dataset.action,html:button.innerHTML,disabled:button.disabled,title:button.title,aria:button.getAttribute('aria-label'),appearance:appearance(button)})),
      icons:[...node.querySelectorAll('svg')].map(icon=>({html:icon.outerHTML,appearance:appearance(icon)})),
    };
  }))});
  await page.screenshot({path:testInfo.outputPath('footer-placement-product.png'),fullPage:false});
  if(touch)await navigator.locator('[data-action="bottom"]').tap();else await navigator.locator('[data-action="bottom"]').click();
  await expect(page.locator('.grid td.active')).toHaveAttribute('data-r','8');
  if(touch)await navigator.locator('[data-action="top"]').tap();else await navigator.locator('[data-action="top"]').click();
  await expect(page.locator('.grid td.active')).toHaveAttribute('data-r','0');
  await expect(footer.locator('.selection-count')).toHaveText('1 cells');
  await navigator.locator('[data-action="bottom"]').focus();await page.keyboard.press('Shift+Tab');
  await expect(navigator.locator('[data-action="top"]')).toBeFocused();
  if(!touch&&!baseline){
    await navigator.locator('[data-action="bottom"]').focus();await page.keyboard.press('Tab');
    await expect(footer.locator('.selection-count')).toBeFocused();
  }
  expect(await readCells()).toEqual(saved);
});
test('touch spreadsheet chrome is edge-to-edge with retained internal padding and range selection',async({page})=>{
  const touch=!!test.info().project.use.hasTouch;
  await shellMasterFixture(page);
  if(touch){await page.getByRole('button',{name:'Rows & columns',exact:true}).tap();await page.keyboard.press('Escape');}
  const status=page.locator('.grid-footer>div').filter({has:page.locator('.selection-count')});
  if(touch)await expect(status).toBeHidden();else await expect(status).toBeVisible();
  await expect(page.locator('.master-toolbar')).toBeVisible();
  await expect(page.locator('.master-toolbar')).toHaveCSS('border-top-width','1px');
  await expect(page.locator('.master-toolbar')).toHaveCSS('border-bottom-width','0px');
  const geometry=await page.locator('.meal-log-spreadsheet,.toolbar,.master-toolbar,.grid-shell,.grid-footer').evaluateAll(elements=>elements.map(el=>{
    const style=getComputedStyle(el),rect=el.getBoundingClientRect();
    const left=document.elementFromPoint(0,rect.top+rect.height/2),right=document.elementFromPoint(innerWidth-1,rect.top+rect.height/2);
    return{name:el.classList[0],left:rect.left,right:innerWidth-rect.right,padding:[style.paddingTop,style.paddingRight,style.paddingBottom,style.paddingLeft],radius:style.borderRadius,border:style.borderBottomWidth,coversEdges:!!left&&!!right&&el.contains(left)&&el.contains(right)};
  }));
  for(const item of geometry){
    if(touch){expect(item.left).toBeCloseTo(0,1);expect(item.right).toBeCloseTo(0,1);expect(item.radius).toBe('0px');expect(item.border).toBe('0px');expect(item.coversEdges).toBe(true);}
    const padding=item.name==='toolbar'?['3px','4px','3px','4px']:item.name==='master-toolbar'?['3px','8px','3px','8px']:item.name==='grid-footer'?['4px','7px','4px','7px']:['0px','0px','0px','0px'];
    expect(item.padding).toEqual(padding);
  }
  const layout=await page.evaluate(()=>{
    const toolbar=document.querySelector('nav.toolbar')!.getBoundingClientRect(),master=document.querySelector('nav.master-toolbar')!.getBoundingClientRect(),spreadsheet=document.querySelector('.meal-log-spreadsheet')!.getBoundingClientRect(),footer=document.querySelector('footer.sheet-bar')!.getBoundingClientRect();
    return{between:master.top-toolbar.bottom,footer:footer.top-spreadsheet.bottom};
  });
  expect(layout.between).toBeCloseTo(0,1);expect(layout.footer).toBeCloseTo(0,1);
  await page.screenshot({path:test.info().outputPath('clarified-toolbar-shell.png')});
  if(!touch)return;
  await page.locator('[data-row-select="2"] .row-index').tap();
  await page.getByRole('button',{name:'Rows & columns',exact:true}).tap();
  await page.getByRole('button',{name:'Select a range',exact:true}).tap();
  await expect(page.locator('#answer')).toBeVisible();
  await page.getByRole('button',{name:'Extend row selection on next header tap',exact:true}).tap();
  await page.locator('[data-row-select="4"] .row-index').tap();
  const columns=Number(await page.locator('.grid').getAttribute('aria-colcount'));
  await expect(page.locator('.selection-count')).toHaveText(`${columns*3} cells`);
  await expect(page.locator('.grid-footer>.navigator')).toBeVisible();
});
test('table end strokes follow visible identities and the true bottom through virtual scrolling and column moves',async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!,s=state.book.sheets.find(s=>s.name==='Ingredients')!,t=state.book.tables.find(t=>t.sheet===s.id)!;t.rows=s.rows.slice(1,72).map(r=>r.id);await store.save(state.book,state.version,'Synthetic long table');}finally{store.close();}
  });
  await page.reload();await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await expect(cell(page,0,5)).toHaveClass(/table-right-edge/);await expect(cell(page,1,5)).toHaveClass(/table-right-edge/);
  await expect(page.locator('.table-bottom-edge')).toHaveCount(0);
  const stroke=await cell(page,1,5).evaluate(el=>getComputedStyle(el).borderRightColor),header=await cell(page,0,0).evaluate(el=>getComputedStyle(el).borderBottomColor);
  expect(stroke).toBe(header);
  await expect(cell(page,1,5)).toHaveCSS('border-right-width','1px');await expect(cell(page,1,5)).toHaveCSS('border-right-style','solid');
  await goToRow(page,72);
  await expect(cell(page,71,5)).toHaveClass(/table-bottom-edge/);await expect(page.locator('.table-bottom-edge')).toHaveCount(6);
  await expect(cell(page,71,5)).toHaveCSS('border-bottom-color',header);
  await expect(cell(page,72,5)).not.toHaveClass(/table-bottom-edge|table-right-edge/);
  await goToRow(page,2);
  await cell(page,1,5).click();await page.getByRole('button',{name:'Rows & columns',exact:true}).click();
  await page.getByRole('button',{name:'Move column right',exact:true}).click();
  await expect(cell(page,1,6)).toHaveText('3.75');await expect(cell(page,1,6)).toHaveClass(/table-right-edge/);
  await expect(cell(page,1,5)).not.toHaveClass(/table-right-edge/);
  await goToRow(page,72);
  await expect(cell(page,71,6)).toHaveClass(/table-bottom-edge/);await expect(cell(page,71,6)).toHaveClass(/table-right-edge/);
  await expect(cell(page,71,5)).not.toHaveClass(/table-bottom-edge/);
});
test('Grams headers preserve cross-table calculation identities through editing and reload',async({page})=>{
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const read=()=>page.evaluate(async()=>{
    const storage='/src/storage.ts',formula='/src/formula.ts';
    const [{Store},{Engine,scalar,displayFormula}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */formula) as Promise<typeof import('../../src/formula')>
    ]),store=await Store.open();
    try{
      const book=(await store.load())!.book,table=book.tables.find(table=>table.name==='DailyLog')!,ingredients=book.tables.find(table=>table.name==='Ingredients')!;
      const grams=table.columns.find(field=>field.name==='Grams')!,calories=table.columns.find(field=>field.name==='Calories')!,row=table.rows[0];
      const sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!,ast=sheet.cells[`${row}:${calories.column}`].formula!;
      return{grams:grams.id,ingredientGrams:ingredients.columns.find(field=>field.name==='Grams')!.id,unit:ingredients.columns.find(field=>field.name==='Unit')!.id,ast,formula:displayFormula(ast,book),value:scalar(new Engine(book).cell(sheet.id,row,calories.column))};
    }finally{store.close();}
  });
  const before=await read();expect(before.value).toBeCloseTo(208.8);
  expect(before.formula).toContain('[@[Grams]]');expect(before.formula).toContain('Ingredients[Calories per g]');
  await cell(page,1,2).click();await page.getByLabel('Cell value or formula',{exact:true}).fill('200');
  await page.locator('#formula').press('Control+Enter');await expect(cell(page,1,3)).toHaveText('232');
  await expect.poll(async()=>(await read()).value).toBeCloseTo(232,10);
  const edited=await read();expect(edited.value).toBeCloseTo(232);expect(edited.ast).toEqual(before.ast);
  expect(edited.grams).toBe(before.grams);expect(edited.ingredientGrams).toBe(before.ingredientGrams);expect(edited.unit).toBe(before.unit);
  await page.reload();await expect(cell(page,1,3)).toHaveText('232');expect(await read()).toEqual(edited);
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await expect(page.locator('thead th[data-col="1"]')).toContainText('Grams');
  await expect(page.locator('thead th[data-col="4"]')).toContainText('Unit');
});
test('real grid editing, formulas, rename/move, undo, local reload, notes and picker',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');await expect(cell(page,1,3)).toHaveText('208.8');
  await edit(page,1,2,'200');await expect(cell(page,1,3)).toHaveText('232');
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(page,1,3)).toHaveText('208.8');
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect(cell(page,1,3)).toHaveText('232');
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await edit(page,0,5,'Energy density');await expect(cell(page,1,5)).toHaveText('3.75');
  await cell(page,1,5).click();await page.getByRole('button',{name:'Rows & columns',exact:true}).click();
  await page.getByRole('button',{name:'Move column left',exact:true}).click();await expect(cell(page,1,4)).toHaveText('3.75');
  await page.getByRole('button',{name:'Daily log',exact:true}).click();await expect(cell(page,1,3)).toHaveText('232');
  await cell(page,1,3).click();await expect(page.getByRole('textbox',{name:'Cell value or formula',exact:true})).toHaveValue(/Ingredients\[Energy density\]/);
  await expect(page.locator('#save-state')).toContainText('Saved');
  await page.reload();await expect(cell(page,1,3)).toHaveText('232');
  await cell(page,1,5).dblclick();await expect(page.locator('#cell-editor')).toBeVisible();await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('#cell-editor').fill('Line one\nLine two');await expect(page.locator('#cell-note,#cell-link')).toHaveCount(0);await cell(page,2,5).click();await expect(page.locator('#cell-editor')).toHaveCount(0);
  await expect(cell(page,1,5)).toHaveCSS('white-space','nowrap');await expect(cell(page,1,5)).toHaveText('Line one\nLine two');
  await cell(page,1,1).click();await page.locator('[data-action="dropdown-source"]').click();await page.getByRole('button',{name:'List view',exact:true}).click();await page.getByRole('checkbox',{name:'Ingredients',exact:true}).check();await page.getByRole('button',{name:'Apply dropdown'}).click();
  await cell(page,1,1).click();await page.locator('.cell-dropdown input, .formula-bar.touch-editing #formula').fill('oats');await page.locator('.cell-dropdown').getByRole('option').click();
  await expect(cell(page,1,1)).toHaveText('Example oats');await expect(cell(page,1,1)).toHaveClass(/linked/);await expect(cell(page,1,3)).toHaveText('750');
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();await edit(page,1,0,'Oats renamed');
  await page.getByRole('button',{name:'Daily log',exact:true}).click();await expect(cell(page,1,1)).toHaveText('Oats renamed');await expect(cell(page,1,3)).toHaveText('750');
  expect(errors).toEqual([]);await expect(page.locator('vite-error-overlay')).toHaveCount(0);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);expect(overflow).toBe(false);
  await expect(page.locator('.brand,.notice,.sheet-heading,.bottom-caption')).toHaveCount(0);
  const layout=await page.evaluate(()=>({height:document.querySelector('#grid-scroll')!.getBoundingClientRect().height,viewport:innerHeight}));
  expect(layout.height/layout.viewport).toBeGreaterThan(.72);
});
test('backup restore preserves pre-restore recovery and copy outline survives selection',async({page})=>{
  await page.goto('/');await expect(cell(page,1,3)).toHaveText('208.8');
  await cell(page,1,2).click();await page.getByRole('button',{name:'Copy',exact:true}).click();await cell(page,2,2).click();await expect(cell(page,1,2)).toHaveClass(/copying/);
  await page.getByRole('button',{name:'Paste',exact:true}).click();await expect(cell(page,2,2)).toHaveText('180');
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  const event=page.waitForEvent('download');await page.getByRole('button',{name:'Download independent full backup'}).click();const download=await event;
  const path=await download.path();expect(path).toBeTruthy();await page.getByRole('button',{name:'Close dialog'}).click();
  await edit(page,1,2,'250');await expect(cell(page,1,3)).toHaveText('290');
  await page.getByRole('button',{name:'Recovery',exact:true}).click();await page.locator('#restore').setInputFiles(path!);
  await expect(cell(page,1,3)).toHaveText('208.8');await page.getByRole('button',{name:'Recovery',exact:true}).click();await page.getByRole('button',{name:'Recovery checkpoints'}).click();await expect(page.locator('[data-checkpoint]')).toContainText(['Before backup restore']);
});
test('switching cells commits formula-bar drafts rather than silently discarding them',async({page})=>{
  await page.goto('/');await cell(page,1,2).click();
  await page.getByRole('textbox',{name:'Cell value or formula',exact:true}).fill('120');
  await expect(page.locator('#save-state')).toContainText('not saved yet');
  await cell(page,2,2).click();
  await expect(cell(page,1,2)).toHaveText('120');await expect(cell(page,1,3)).toHaveText('139.2');
  await expect(page.locator('#save-state')).toContainText('Saved');
  await page.reload();await expect(cell(page,1,2)).toHaveText('120');
});
test('checkpoint restore keeps full recovery and pending IDs, and disconnects the previous sync destination',async({page})=>{
  await page.goto('/');await page.locator('[data-action="save"]').click();
  await expect(page.locator('#save-state')).toContainText('recovery checkpoint');
  await edit(page,1,2,'250');await expect(page.locator('#save-state')).toContainText('Saved');
  const before=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path),store=await Store.open();
    try{
      const state=await store.load(),configured=await store.metadata(state.version,(s:object)=>({...s,sync:{owner:'example',repo:'invented-data',branch:'main',path:'book.json'},remoteSha:'invented-sha'}));
      return{pending:configured.pending.map((p:{id:string})=>p.id),version:configured.version};
    }finally{store.close();}
  });
  let uploads=0;await page.route('https://api.github.com/**',async route=>{uploads++;await route.abort();});
  await page.reload();await page.getByRole('button',{name:'Recovery',exact:true}).click();await page.getByRole('button',{name:'Recovery checkpoints',exact:true}).click();
  const versionBeforeRestore=await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path),store=await Store.open();
    try{return(await store.load()).version;}finally{store.close();}
  });
  await page.locator('[data-checkpoint]').filter({hasText:'Manual save'}).click();
  await expect(page.locator('#save-state')).toContainText('Checkpoint restored locally - sync disconnected');
  await expect(cell(page,1,2)).toHaveText('180');
  const result=await page.evaluate(async()=>{
    const storage='/src/storage.ts',archive='/src/archive.ts',{Store}=await import(/* @vite-ignore */storage),{parseArchive}=await import(/* @vite-ignore */archive),store=await Store.open();
    try{
      const state=await store.load(),history=await store.history(),saved=parseArchive(history.find((h:{label:string})=>h.label==='Before backup restore').backup);
      const daily=saved.state.book.sheets.find((s:{name:string})=>s.name==='Daily log');
      return{disconnected:!state.sync&&!state.remoteSha,pending:state.pending.map((p:{id:string})=>p.id),recoveryVersion:saved.state.version,recoveryRepo:saved.state.sync.repo,recoveryQuantity:daily.cells[`${daily.rows[1].id}:${daily.columns[2].id}`].value};
    }finally{store.close();}
  });
  expect(result.disconnected).toBe(true);expect(result.pending).toEqual(expect.arrayContaining(before.pending));expect(result.recoveryVersion).toBeGreaterThanOrEqual(versionBeforeRestore);expect(result.recoveryQuantity).toBe(250);expect(result.recoveryRepo).toBe('invented-data');expect(uploads).toBe(0);
});
test('date formatting agrees with formula serials at the 1900 boundary and persists after reload',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Notebook',exact:true}).click();
  await edit(page,1,1,'=DATE(1900,2,29)');await page.locator('[data-action="format"]').click();await page.locator('#number-format').selectOption('date-compact');await page.getByRole('button',{name:'Apply to selection',exact:true}).click();
  await expect(cell(page,1,1)).toHaveText('00/2/29');await expect(page.locator('#save-state')).toContainText('Saved');
  await page.reload();await expect(cell(page,1,1)).toHaveText('00/2/29');
  await edit(page,1,1,'=DATE(1900,3,1)');await expect(cell(page,1,1)).toHaveText('00/3/01');
  await edit(page,1,1,'=DATE(1900,1,1)');await expect(cell(page,1,1)).toHaveText('00/1/01');
});
test('cell editors share one draft, one commit and one undo',async({page,isMobile})=>{
  await page.goto('/');await cell(page,1,2).click();await page.keyboard.type('120');
  const bar=page.getByLabel('Cell value or formula',{exact:true}),inline=isMobile?bar:page.getByRole('textbox',{name:'Edit selected cell',exact:true});
  await expect(bar).toHaveValue('120');await expect(inline).toHaveValue('120');
  await bar.fill('=60*2');await expect(inline).toHaveValue('=60*2');await expect(cell(page,1,3)).toHaveText('208.8');
  await inline.fill('=50*2');await expect(bar).toHaveValue('=50*2');
  await inline.press('Enter');await expect(cell(page,1,2)).toHaveText('100');await expect(cell(page,1,3)).toHaveText('116');
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(page,1,2)).toHaveText('180');
  await page.getByRole('button',{name:'Redo',exact:true}).click();await expect(cell(page,1,2)).toHaveText('100');
  await cell(page,1,2).click();await page.keyboard.type('999');await inline.press('Escape');
  await expect(cell(page,1,2)).toHaveText('100');await expect(bar).toHaveValue('=(50*2)');
});
test('long multiline cells never show scrollbar gutters while typing and retain their full text',async({page,isMobile})=>{
  test.skip(isMobile,'Touch uses the compact input and expanded editor; multiline retention is covered in touch-editing.');
  await page.goto('/');await page.getByRole('button',{name:'Notebook',exact:true}).click();
  const target=cell(page,1,1),text=Array.from({length:20},(_,i)=>`Invented note ${i+1}: ${'Long text without wrapping. '.repeat(20)}`).join('\n');
  await target.click();await page.keyboard.type('x');
  const inline=page.getByRole('textbox',{name:'Edit selected cell',exact:true});
  await inline.fill(text);await inline.press('Control+End');
  const metrics=await inline.evaluate(el=>{
    if(!(el instanceof HTMLTextAreaElement))throw Error('Expected the in-cell textarea.');
    const style=getComputedStyle(el);
    return{horizontal:el.scrollWidth>el.clientWidth,vertical:el.scrollHeight>el.clientHeight,
      width:el.offsetWidth-el.clientWidth-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth),height:el.offsetHeight-el.clientHeight-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth),
      scrolled:el.scrollTop>0,webkit:getComputedStyle(el,'::-webkit-scrollbar').display};
  });
  expect(metrics).toEqual({horizontal:true,vertical:true,width:0,height:0,scrolled:true,webkit:'none'});
  await inline.press('End');await page.keyboard.type('!');
  await expect(inline).toHaveValue(text+'!');await inline.press('Tab');
  await expect(target).toHaveText(text+'!');await expect(target).toHaveCSS('white-space','nowrap');await expect(target).toHaveCSS('overflow','hidden');
  await target.dblclick();await expect(page.locator('#cell-editor')).toHaveValue(text+'!');
  await cell(page,2,1).click();await expect(page.locator('#save-state')).toContainText('Saved');
  await page.reload();await expect(target).toHaveText(text+'!');await expect(target).toHaveCSS('white-space','nowrap');
});
test('typing adjacent to a table expands formulas, while a gap remains freeform',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await edit(page,5,0,'Gap entry');await expect(cell(page,5,5)).toHaveText('');
  await edit(page,4,0,'Adjacent entry');await edit(page,4,1,'50');await edit(page,4,2,'100');
  await expect(cell(page,4,5)).toHaveText('2');await expect(cell(page,5,5)).toHaveText('');
  await expect(page.locator('#save-state')).toContainText('Saved');await page.reload();
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();await expect(cell(page,4,5)).toHaveText('2');
  await page.getByRole('button',{name:'Daily log',exact:true}).click();await cell(page,2,1).click();
  await page.locator('[data-action="dropdown-source"]').click();await page.getByRole('button',{name:'List view',exact:true}).click();await page.getByRole('checkbox',{name:'Ingredients',exact:true}).check();await page.getByRole('button',{name:'Apply dropdown'}).click();await cell(page,2,1).click();
  await page.locator('.cell-dropdown input, .formula-bar.touch-editing #formula').fill('lentils');await page.locator('.cell-dropdown').getByRole('option').click();await edit(page,2,2,'100');
  await expect(cell(page,2,3)).toHaveText('116');await expect(cell(page,2,1)).toHaveClass(/linked/);
});
test('header boundary controls insert and move a selected column block without losing formulas',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await page.locator('th[data-col="1"] .column-index').click();
  await page.locator('th[data-col="2"] .column-index').click({modifiers:['Shift']});
  await page.locator('[data-move-column="1"]').click();
  await page.locator('[data-insert-column="6"]').click();
  await expect(cell(page,1,4)).toHaveText('40');await expect(cell(page,1,5)).toHaveText('150');await expect(cell(page,1,3)).toHaveText('3.75');
  await page.getByRole('button',{name:'Daily log',exact:true}).click();await expect(cell(page,1,3)).toHaveText('208.8');
  await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(page,1,1)).toHaveText('40');
  await page.locator('th[data-col="1"] .column-index').click();await page.locator('[data-insert-column="2"]').click();await expect(cell(page,0,2)).toHaveText('New column');await expect(cell(page,1,6)).toHaveText('3.75');
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await page.locator('[data-row-select="1"]').hover();await page.locator('[data-insert-row="2"]').click();await expect(cell(page,2,5)).toHaveText('#DIV/0!');await expect(cell(page,3,0)).toHaveText('Example lentils');
  await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(cell(page,2,0)).toHaveText('Example lentils');
});
test('desktop drag handle moves multiple columns without overwriting a destination',async({page,isMobile})=>{
  test.skip(isMobile,'Touch equivalent is exercised in the boundary-control test.');
  await page.goto('/');await page.getByRole('button',{name:'Ingredients',exact:true}).click();
  await page.locator('th[data-col="1"] .column-index').click();await page.locator('th[data-col="2"] .column-index').click({modifiers:['Shift']});
  await page.locator('[data-move-column="1"]').dragTo(page.locator('th[data-col="5"]'),{targetPosition:{x:130,y:14}});
  await expect(cell(page,1,4)).toHaveText('40');await expect(cell(page,1,5)).toHaveText('150');await expect(cell(page,1,3)).toHaveText('3.75');
  await page.getByRole('button',{name:'Daily log',exact:true}).click();await expect(cell(page,1,3)).toHaveText('208.8');
});
