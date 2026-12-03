import {expect,test,type Locator} from './public-corrections';

async function fieldAppearance(field:Locator,purple=false,withCaret=false){
  await expect(field).toBeVisible();
  const before=await field.boundingBox();await field.focus();
  const style=await field.evaluate(element=>{
    const s=getComputedStyle(element);
    return{border:s.borderTopWidth,radius:s.borderTopLeftRadius,padding:s.padding,fontSize:s.fontSize,lineHeight:s.lineHeight,outline:s.outlineWidth,offset:s.outlineOffset,shadow:s.boxShadow,focus:s.borderTopColor,background:s.backgroundColor};
  });
  expect(style).toEqual({border:'1px',radius:'5px',padding:withCaret?'5px 38px 5px 8px':'5px 8px',fontSize:'12px',lineHeight:'18px',outline:'0px',offset:'0px',shadow:'none',focus:purple?'rgb(150, 112, 178)':'rgb(120, 149, 131)',background:purple?'rgb(246, 242, 249)':'rgb(237, 241, 232)'});
  const after=await field.boundingBox();expect(after!.width).toBe(before!.width);expect(after!.height).toBe(before!.height);
}

test('text, search, numeric, password, multiline and select-like fields share border-based focus styling',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Notebook',exact:true}).click();
  await fieldAppearance(page.locator('#formula'));await fieldAppearance(page.locator('#row-jump'));
  await page.locator('td[data-r="1"][data-c="1"]').click();await page.keyboard.press('Control+t');
  await fieldAppearance(page.locator('#table-name'));await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  await page.getByRole('button',{name:'Find / replace',exact:true}).click();
  await fieldAppearance(page.locator('#find-text'));await fieldAppearance(page.locator('.find-selectors input.dropdown-field').first(),false,true);
  await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  await page.getByRole('button',{name:'Assign DD',exact:true}).click();await fieldAppearance(page.getByRole('searchbox',{name:'Search dropdown sources',exact:true}));
  await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  await page.getByRole('button',{name:'Hypo tag styling',exact:true}).click();
  await fieldAppearance(page.locator('#hyp-label'));await fieldAppearance(page.locator('#hyp-strokeWidth'));
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await page.getByRole('button',{name:'Recovery',exact:true}).click();await page.locator('#sync').click();
  for(const id of ['sync-owner','sync-repo','sync-branch','sync-path','sync-token'])await fieldAppearance(page.locator('#'+id));
  await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  await page.locator('td[data-r="1"][data-c="1"]').dblclick();await fieldAppearance(page.locator('#cell-editor'));await page.locator('#cell-editor').press('Escape');
  await page.locator('#grid-scroll').focus();await page.keyboard.press('F2');await fieldAppearance(page.getByRole('textbox',{name:'Edit selected cell',exact:true}));await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Notebook',exact:true}).dblclick();await fieldAppearance(page.getByRole('textbox',{name:'Rename sheet',exact:true}));await page.keyboard.press('Escape');
});

test('DD fields, group picker, category creator and option drafts share the purple field treatment',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'Open DD',exact:true}).click();await expect(page.locator('body')).toHaveClass(/dd-mode/);
  await fieldAppearance(page.locator('#formula'),true);
  await fieldAppearance(page.locator('.reference-append-row input').first(),true);
  await page.getByRole('button',{name:'DD settings',exact:true}).click();
  await fieldAppearance(page.locator('#reference-label'),true);await fieldAppearance(page.locator('.reference-group-picker'),true);
  await page.locator('.reference-group-picker').click();await fieldAppearance(page.getByRole('searchbox',{name:'Search groups',exact:true}),true);
  await page.getByRole('button',{name:'New category',exact:true}).click();await fieldAppearance(page.getByRole('textbox',{name:'New category path',exact:true}),true);
});

test('choice-only input fields share caret toggling, keyboard selection and native select changes',async({page})=>{
  await page.goto('/');
  await page.evaluate(async()=>{
    const path='/src/dropdown-ui.ts',{mountSelectDropdown}=await import(/* @vite-ignore */path) as typeof import('../../src/dropdown-ui');
    const dialog=document.createElement('dialog');dialog.id='picker-test';dialog.className='dialog-surface';
    dialog.innerHTML='<button type="button" data-outside>Outside</button><label for="picker-choice">Choice<select id="picker-choice"><option value="first">First</option><option value="disabled" disabled>Disabled</option><option value="last">Last</option></select></label>';
    document.body.append(dialog);dialog.showModal();
    const select=dialog.querySelector<HTMLSelectElement>('select')!;
    mountSelectDropdown(select);dialog.dataset.changes='0';
    select.addEventListener('change',()=>dialog.dataset.changes=String(Number(dialog.dataset.changes)+1));
    dialog.addEventListener('keydown',event=>{if(event.key==='Enter')dialog.dataset.parentEnter='unexpected';});
  });
  const dialog=page.locator('#picker-test'),field=dialog.getByRole('combobox',{name:'Choice',exact:true}),caret=dialog.getByRole('button',{name:'Choose Choice',exact:true});
  await expect(field).toHaveJSProperty('tagName','INPUT');await expect(field).toHaveAttribute('readonly','');
  expect(await field.evaluate(async input=>{
    const path='/src/dropdown-ui.ts',{isClosedDropdownField}=await import(/* @vite-ignore */path) as typeof import('../../src/dropdown-ui');
    const unrelated=document.createElement('input');unrelated.readOnly=true;
    return{choice:isClosedDropdownField(input),unrelated:isClosedDropdownField(unrelated)};
  })).toEqual({choice:true,unrelated:false});
  await expect(dialog.locator('button.dropdown-field')).toHaveCount(0);
  await field.pressSequentially('Arbitraryfood');await expect(field).toHaveValue('First');await expect(dialog).toHaveAttribute('data-changes','0');
  await field.press('Space');await expect(field).toHaveAttribute('aria-expanded','true');await page.keyboard.press('Escape');
  await caret.click();await expect(field).toHaveAttribute('aria-expanded','true');
  expect(await field.evaluate(async input=>{
    const path='/src/dropdown-ui.ts',{isClosedDropdownField}=await import(/* @vite-ignore */path) as typeof import('../../src/dropdown-ui');
    return isClosedDropdownField(input);
  })).toBe(false);
  const controls=await field.getAttribute('aria-controls');await expect(dialog.locator(`[id="${controls}"]`)).toHaveAttribute('role','listbox');
  await expect(dialog.getByRole('option',{name:'Disabled',exact:true})).toHaveCount(0);
  await dialog.getByRole('option',{name:'Last',exact:true}).evaluate(button=>button.dispatchEvent(new PointerEvent('click',{bubbles:true,detail:1,pointerId:71,pointerType:'touch',isPrimary:true})));
  await expect(field).toHaveValue('First');await expect(dialog).toHaveAttribute('data-changes','0');await expect(field).toHaveAttribute('aria-expanded','true');
  await page.evaluate(()=>window.dispatchEvent(new Event('resize')));await expect(field).toHaveAttribute('aria-expanded','true');
  await caret.click();await expect(field).toHaveAttribute('aria-expanded','false');
  await field.press('ArrowDown');
  const first=dialog.getByRole('option',{name:'First',exact:true});await expect(first).toBeFocused();
  await first.dispatchEvent('keydown',{key:'ArrowDown',isComposing:true});await expect(first).toBeFocused();
  await first.dispatchEvent('keydown',{key:'Enter',isComposing:true});
  await expect(field).toHaveAttribute('aria-expanded','true');await expect(dialog).toHaveAttribute('data-changes','0');
  await page.keyboard.press('End');await page.keyboard.press('Enter');
  await expect(field).toHaveValue('Last');await expect(dialog.locator('select')).toHaveValue('last');await expect(dialog).toHaveAttribute('data-changes','1');await expect(field).toBeFocused();
  await field.press('Enter');await page.keyboard.press('Escape');await expect(field).toHaveAttribute('aria-expanded','false');await expect(field).toBeFocused();
  await expect(dialog).not.toHaveAttribute('data-parent-enter','unexpected');
  await field.dispatchEvent('keydown',{key:'Enter',isComposing:true});await expect(field).toHaveAttribute('aria-expanded','false');await expect(field).toBeFocused();
  await expect(dialog).not.toHaveAttribute('data-parent-enter','unexpected');
  await caret.click();await dialog.locator('[data-outside]').click();await expect(field).toHaveAttribute('aria-expanded','false');
});

test('fit-options inputs reserve the longest label and refresh disabled state without leaking the popup',async({page})=>{
  await page.goto('/');
  await page.evaluate(async()=>{
    const path='/src/dropdown-ui.ts',{mountSelectDropdown}=await import(/* @vite-ignore */path) as typeof import('../../src/dropdown-ui');
    const dialog=document.createElement('dialog');dialog.id='picker-fit-test';dialog.className='dialog-surface';
    dialog.innerHTML='<label for="picker-filter">Filter<select id="picker-filter"><option>All</option><option>Ingredients needing nutrition information</option></select></label>';
    document.body.append(dialog);dialog.showModal();
    const select=dialog.querySelector<HTMLSelectElement>('select')!,control=mountSelectDropdown(select,{fitOptions:true});
    dialog.addEventListener('disable-picker',()=>{select.disabled=true;control.refresh();});
    dialog.addEventListener('dispose-picker',control.dispose,{once:true});
  });
  const dialog=page.locator('#picker-fit-test'),field=dialog.getByRole('combobox',{name:'Filter',exact:true}),caret=dialog.getByRole('button',{name:'Choose Filter',exact:true});
  const width=await field.evaluate(input=>input.getBoundingClientRect().width);
  await field.press('ArrowDown');await page.keyboard.press('End');await page.keyboard.press('Enter');
  await expect(field).toHaveValue('Ingredients needing nutrition information');
  expect(await field.evaluate(input=>input.getBoundingClientRect().width)).toBe(width);
  expect(await field.evaluate(input=>input.scrollWidth<=input.clientWidth)).toBe(true);
  await caret.click();await expect(field).toHaveAttribute('aria-expanded','true');
  await dialog.dispatchEvent('disable-picker');await expect(field).toBeDisabled();await expect(caret).toBeDisabled();await expect(field).toHaveAttribute('aria-expanded','false');
  await expect(dialog.getByRole('listbox')).toHaveCount(0);
  await dialog.dispatchEvent('dispose-picker');await expect(dialog.locator('.dropdown-input-field')).toHaveCount(0);
  await expect(dialog.locator('select')).not.toHaveAttribute('hidden');await expect(dialog.locator('label')).toHaveAttribute('for','picker-filter');
});
