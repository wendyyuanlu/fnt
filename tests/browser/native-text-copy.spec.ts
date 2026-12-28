import {expect,test,type Locator,type Page} from '@playwright/test';
import {syntheticStartupBoundary,savedStartup} from './startup-text-history-harness';

async function fixture(page:Page){
  const preserve=await syntheticStartupBoundary(page);
  await page.evaluate(async()=>{
    const model='/src/model.ts',storage='/src/storage.ts';
    const [{blankSheet,uid,key},{Store}]=await Promise.all([
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
    ]);
    const sheet=blankSheet('Selectable strings',8,4);
    sheet.cells[key(sheet.rows[0].id,sheet.columns[0].id)]={value:'Name'};
    sheet.cells[key(sheet.rows[1].id,sheet.columns[0].id)]={value:'Grid copy sample'};
    sheet.cells[key(sheet.rows[1].id,sheet.columns[1].id)]={value:'Second cell'};
    const book:import('../../src/model').Workbook={schema:1,id:uid(),title:'Disposable text selection',revision:0,
      sheets:[sheet],tables:[{id:uid(),name:'Selectable records',sheet:sheet.id,header:sheet.rows[0].id,
        rows:sheet.rows.slice(1,4).map(row=>row.id),columns:sheet.columns.slice(0,2).map((column,index)=>({
          id:uid(),name:index?'Notes':'Name',column:column.id}))}],names:[],pickerSources:{}};
    const store=await Store.open();try{await store.save(book,0,'Synthetic text selection');}finally{store.close();}
  });
  await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  return preserve;
}
async function copySelected(page:Page,target:Locator){
  const text=await target.innerText();
  await target.evaluate(element=>{
    const range=document.createRange();range.selectNodeContents(element);
    const selection=getSelection();if(!selection)throw Error('Native selection is unavailable.');
    selection.removeAllRanges();selection.addRange(range);
  });
  expect(await page.evaluate(()=>getSelection()?.toString())).toBe(text);
  await page.keyboard.press('Control+c');
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(text);
  expect(await page.evaluate(()=>getSelection()?.toString())).toBe(text);
}
test('native text selection copies real errors, dialog prose and labels without copying grid cells',async({page,context},info)=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  const preserve=await fixture(page);
  try{
    const header=page.locator('td[data-r="0"][data-c="0"]');
    if(info.project.use.hasTouch)await header.tap();else await header.click();
    await header.evaluate(element=>{
      const data=new DataTransfer();data.setData('text/plain','Replacement header');
      element.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
    });
    const error=page.locator('#error .error-message');await expect(error).toBeVisible();
    await expect(error).toContainText('Rename table headers explicitly');
    const before=await savedStartup(page);
    if(!info.project.use.hasTouch){
      const points=await error.evaluate(element=>{
        const range=document.createRange();range.selectNodeContents(element);
        const rect=range.getBoundingClientRect();
        return{left:rect.left,right:rect.right,y:rect.top+rect.height/2};
      });
      await page.mouse.move(points.left,points.y);await page.mouse.down();
      await page.mouse.move(points.right,points.y,{steps:15});await page.mouse.up();
      expect(await page.evaluate(()=>getSelection()?.toString())).toContain('Rename table headers explicitly');
      const selected=await page.evaluate(()=>getSelection()!.toString());
      await page.keyboard.press('Control+c');expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(selected);
    }
    await copySelected(page,error);expect((await savedStartup(page)).state).toEqual(before.state);
    await page.screenshot({path:info.outputPath('error-selected-product.png')});
    await page.evaluate(()=>getSelection()?.removeAllRanges());
    await page.getByRole('button',{name:'Dismiss error',exact:true}).click();
    await copySelected(page,page.locator('#save-state'));
    await page.evaluate(()=>getSelection()?.removeAllRanges());
    await page.getByRole('button',{name:'Recovery',exact:true}).click();
    const dialog=page.locator('dialog[open]').last();
    await expect(dialog).toBeVisible();
    await copySelected(page,dialog.locator('h1,h2').first());
    const prose=dialog.locator('p').first();await copySelected(page,prose);
    const button=dialog.locator('button').filter({hasText:/./}).first();
    await copySelected(page,button);
    await expect(button).toHaveCSS('user-select','text');
    if(!info.project.use.hasTouch){
      const rect=await button.evaluate(element=>{
        const range=document.createRange();range.selectNodeContents(element);const rect=range.getBoundingClientRect();
        return{left:rect.left,right:rect.right,y:rect.top+rect.height/2};
      }),text=await button.innerText();
      await page.evaluate(()=>getSelection()?.removeAllRanges());
      await page.mouse.move(rect.left,rect.y);await page.mouse.down();
      await page.mouse.move(rect.right,rect.y,{steps:15});await page.mouse.up();
      expect(await page.evaluate(()=>getSelection()?.toString())).toBe(text);
      await page.keyboard.press('Control+c');expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(text);
    }
    await page.screenshot({path:info.outputPath('dialog-selected-product.png')});
    expect((await savedStartup(page)).state).toEqual(before.state);
    await page.keyboard.press('Escape');
  }finally{preserve();}
});
test('native text selection preserves grid ranges and editable clipboard behavior',async({page,context},info)=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  const preserve=await fixture(page);
  try{
    const cell=page.locator('td[data-r="1"][data-c="0"]');
    if(info.project.use.hasTouch)await cell.tap();else await cell.click();
    await page.keyboard.press('Escape');
    await page.locator('#grid-scroll').focus();await page.keyboard.press('Control+c');
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Grid copy sample');
    await page.keyboard.press('Shift+ArrowRight');await page.keyboard.press('Control+c');
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Grid copy sample\tSecond cell');
    if(info.project.use.hasTouch){
      await page.locator('#grid-scroll').focus();await page.keyboard.press('ArrowLeft');
      await expect(cell).toHaveClass(/active/);await page.keyboard.press('F2');
    }
    const formula=page.locator('#formula');
    await info.attach('editor-entry.original.json',{body:JSON.stringify(await page.evaluate(()=>({
      selection:getSelection()?.toString(),collapsed:getSelection()?.isCollapsed,
      active:document.activeElement?.tagName,selected:[...document.querySelectorAll('td.active')].map(cell=>({r:(cell as HTMLElement).dataset.r,c:(cell as HTMLElement).dataset.c})),
      form:document.querySelector('#formula-form')?.outerHTML,
    }))),contentType:'application/json'});
    await expect(formula).toBeVisible({timeout:5000});
    await formula.focus();await formula.fill('Editor copy sample');
    await formula.selectText();await page.keyboard.press('Control+c');
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Editor copy sample');
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Recovery',exact:true}).click();
    const dialog=page.locator('dialog[open]').last();
    await copySelected(page,dialog.locator('p').first());
    await page.keyboard.press('Escape');
  }finally{preserve();}
});
test('native contenteditable clipboard and selectable modeless titles preserve workbook and header movement',async({page,context},info)=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  const preserve=await fixture(page);
  try{
    const before=await savedStartup(page);
    const icon=page.getByRole('button',{name:'Copy',exact:true}).locator('svg');
    await expect(icon).toHaveAttribute('viewBox','0 0 24 24');
    await expect(icon).toHaveCSS('width','18px');await expect(icon).toHaveCSS('height','18px');
    await expect(icon).toHaveAttribute('stroke','currentColor');
    await expect(icon).toHaveAttribute('stroke-linecap','round');
    await expect(icon).toHaveAttribute('stroke-linejoin','round');
    await expect(icon.locator('path')).toHaveAttribute('vector-effect','non-scaling-stroke');
    await expect(icon.locator('path')).toHaveAttribute('d','M10 8h9q2 0 2 2v9q0 2-2 2H10q-2 0-2-2V10q0-2 2-2ZM5 16H5q-2 0-2-2V5q0-2 2-2H14q2 0 2 2V5');
    const paste=page.getByRole('button',{name:'Paste',exact:true}).locator('svg');
    await expect(paste).toHaveCSS('width','18px');await expect(paste).toHaveCSS('height','18px');
    await expect(paste.locator('path')).toHaveAttribute('vector-effect','non-scaling-stroke');
    await expect(paste.locator('path')).toHaveAttribute('d','M8 4H6q-2 0-2 2v14q0 2 2 2h12q2 0 2-2V6q0-2-2-2h-2M10 2h4q2 0 2 2v1q0 2-2 2h-4Q8 7 8 5V4q0-2 2-2ZM8 12h8m-8 4h6');
    await page.evaluate(async()=>{
      const module='/src/modeless-review.ts';
      const {mountModelessReview}=await import(/* @vite-ignore */module) as typeof import('../../src/modeless-review');
      const content=document.createElement('div'),editor=document.createElement('div'),nested=document.createElement('span');
      editor.contentEditable='true';editor.setAttribute('aria-label','Native component editor');
      nested.textContent='Editable clipboard sample';editor.append(nested);content.append(editor);
      const review=mountModelessReview({title:'Selectable table review',content,measure:()=>({width:320,height:100})});
      document.body.append(review.element);review.open(document.querySelector<HTMLButtonElement>('#sheet-add')??document.querySelector<HTMLButtonElement>('button')!);
    });
    const review=page.getByRole('dialog',{name:'Selectable table review',exact:true});
    const title=review.locator('.dialog-title'),heading=review.locator('.dialog-heading');
    const start=await review.boundingBox();expect(start).not.toBeNull();
    if(!info.project.use.hasTouch){
      const rect=await title.evaluate(element=>{
        const range=document.createRange();range.selectNodeContents(element);const rect=range.getBoundingClientRect();
        return{left:rect.left,right:rect.right,y:rect.top+rect.height/2};
      });
      await page.mouse.move(rect.left,rect.y);await page.mouse.down();
      await page.mouse.move(rect.right,rect.y,{steps:15});await page.mouse.up();
      expect(await page.evaluate(()=>getSelection()?.toString())).toBe('Selectable table review');
      await page.keyboard.press('Control+c');expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Selectable table review');
      expect(await review.boundingBox()).toEqual(start);
    }else await copySelected(page,title);
    await page.evaluate(()=>getSelection()?.removeAllRanges());
    await heading.focus();await page.keyboard.press('ArrowDown');
    expect((await review.boundingBox())!.y).toBe(start!.y+10);
    if(!info.project.use.hasTouch){
      const blank=await title.evaluate(element=>{
        const range=document.createRange();range.selectNodeContents(element);const rect=range.getBoundingClientRect();
        return{x:rect.right+10,y:rect.top+rect.height/2};
      }),previous=(await review.boundingBox())!;
      await page.mouse.move(blank.x,blank.y);await page.mouse.down();
      await page.mouse.move(blank.x+20,blank.y+10,{steps:5});await page.mouse.up();
      const moved=(await review.boundingBox())!;
      expect(moved.x).toBe(previous.x+20);expect(moved.y).toBe(previous.y+10);
    }
    const editor=review.locator('[contenteditable="true"]');
    await editor.focus();await editor.selectText();await page.keyboard.press('Control+c');
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Editable clipboard sample');
    await editor.selectText();await page.keyboard.press('Control+x');await expect(editor).toHaveText('');
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Editable clipboard sample');
    await page.keyboard.press('Control+v');await expect(editor).toHaveText('Editable clipboard sample');
    await editor.evaluate(element=>element.addEventListener('copy',event=>{
      event.preventDefault();if(event instanceof ClipboardEvent)event.clipboardData?.setData('text/plain','Component-owned copy');
    }));
    await editor.selectText();await page.keyboard.press('Control+c');
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Component-owned copy');
    expect((await savedStartup(page)).state).toEqual(before.state);
    await page.screenshot({path:info.outputPath('modeless-selection-product.png')});
  }finally{preserve();}
});

test('native select clipboard events do not copy, cut or paste spreadsheet cells',async({page},info)=>{
  const preserve=await fixture(page);
  try{
    const before=await savedStartup(page);
    await page.evaluate(()=>{
      const select=document.createElement('select');select.setAttribute('aria-label','Native select clipboard fixture');
      const option=document.createElement('option');option.textContent='Native option';select.append(option);
      document.body.append(select);
    });
    const select=page.getByRole('combobox',{name:'Native select clipboard fixture',exact:true});
    await select.focus();await page.evaluate(()=>getSelection()?.removeAllRanges());
    for(const type of ['copy','cut','paste']){
      const observed=await select.evaluate((element,type)=>{
        const data=new DataTransfer();data.setData('text/plain','Native option');
        const event=new ClipboardEvent(type,{bubbles:true,cancelable:true,clipboardData:data});
        element.dispatchEvent(event);
        return{type,prevented:event.defaultPrevented,text:data.getData('text/plain'),gridMarker:data.getData('application/x-fnt-copy')};
      },type);
      await info.attach('native-select-'+type+'.original.json',{body:JSON.stringify(observed),contentType:'application/json'});
      expect(observed.prevented).toBe(false);expect(observed.text).toBe('Native option');expect(observed.gridMarker).toBe('');
    }
    expect((await savedStartup(page)).state).toEqual(before.state);
  }finally{preserve();}
});
