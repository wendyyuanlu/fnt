import {test,expect,type Page,type Locator} from '@playwright/test';

const ingredient=(page:Page,name:string)=>page.locator(`[data-ingredient][aria-label=${JSON.stringify(name)}]`);
const text=(page:Page,name:string)=>page.getByRole('textbox',{name,exact:true});
const grams=(row:Locator)=>row.locator('[data-measurement-grams]');
async function choose(page:Page,label:string,option:string){
  await page.getByRole('combobox',{name:label==='Recipe'?'Choose Recipe':label,exact:true}).click();
  await page.locator('.cell-dropdown-options').getByRole('option',{name:option,exact:true}).click();
}
async function addField(page:Page,row:Locator,type:string){
  await row.locator('[data-action="recipe-field-insert"],[data-action="field-add"]').last().click();
  await page.locator('.cell-dropdown-options').getByRole('option',{name:type,exact:true}).click();
}
async function deleteRecipe(page:Page){
  await page.getByRole('button',{name:'Delete recipe',exact:true}).click();
  await page.getByRole('dialog',{name:'Delete recipe?',exact:true}).getByRole('button',{name:'Delete recipe',exact:true}).click();
}
test.beforeEach(async({page})=>{
  await page.goto('/index.html');
  await expect(page.locator('.save-state')).toContainText('Saved');
  await page.evaluate(()=>localStorage.setItem('fnt-recipe-maker-v1','{"preserve":"previous recipe maker draft"}'));
  await page.goto('/recipe-maker.html');
  await expect(page.locator('[data-maker-saved]')).toContainText('Draft saved');
});
test('replaces the notes and results row with the original conversion and inline calculated grams',async({page},info)=>{
  const salt=ingredient(page,'Salt');
  await expect(salt.locator('[data-original-conversion]')).toHaveText('1 tsp = 6g');
  await expect(salt.locator('[data-relationship-note],[data-conversion],[data-result-unit],[data-result-grams],[data-result-amount]')).toHaveCount(0);
  await expect(salt.locator('[data-recipe-field]')).toHaveCount(3);
  await expect(page.locator('.meal-log-scroll>section>p')).toHaveCount(0);
  await expect(salt.locator('[data-recipe-field]>.meal-log-field>span:first-child')).toHaveText(['Ingredient','Relationship','Meat weight']);
  await expect(grams(salt)).toHaveText('2.5g');
  const geometry=await salt.evaluate(element=>{
    const output=element.querySelector<HTMLElement>('[data-measurement-grams]')!,input=output.parentElement!.querySelector('input')!;
    const a=input.getBoundingClientRect(),b=output.getBoundingClientRect(),source=element.querySelector('[data-original-conversion]')!.getBoundingClientRect();
    const picker=element.querySelector('[data-ingredient-picker]')!.getBoundingClientRect();
    return{right:a.right-b.right,inside:b.top>=a.top&&b.bottom<=a.bottom,padding:parseFloat(getComputedStyle(input).paddingRight),outputWidth:b.width,
      color:getComputedStyle(output).color,inputColor:getComputedStyle(input).color,sourceBelow:source.top>=picker.bottom,
      deleteOffsets:[...element.querySelectorAll('[data-recipe-field]')].map(field=>field.getBoundingClientRect().right-field.querySelector('[data-action="recipe-field-delete"]')!.getBoundingClientRect().right)};
  });
  expect(geometry.right).toBe(8);expect(geometry.inside).toBe(true);expect(geometry.padding).toBeGreaterThan(geometry.outputWidth);
  expect(geometry.color).toBe('rgb(100, 120, 82)');expect(geometry.color).not.toBe(geometry.inputColor);expect(geometry.sourceBelow).toBe(true);
  expect(geometry.deleteOffsets).toEqual([0,0,0]);
  await page.screenshot({path:info.outputPath('air-fryer-inline-grams.png')});
});
test('uses top-level rounding across ingredients without offering local decimals fields',async({page})=>{
  const salt=ingredient(page,'Salt'),pepper=ingredient(page,'Pepper');
  await expect(text(page,'Decimals - measurement')).toHaveCount(1);
  await expect(text(page,'Decimals - grams')).toHaveCount(1);
  await expect(text(page,'Decimals - measurement')).toHaveValue('2');
  await expect(text(page,'Decimals - grams')).toHaveValue('1');
  await expect(page.getByRole('heading',{name:'Decimals',exact:true})).toHaveCount(1);
  await expect(page.locator('label:has([data-global-rounding="measurement"])>span:first-child')).toHaveText('Measurement');
  await expect(page.locator('label:has([data-global-rounding="grams"])>span:first-child')).toHaveText('Grams');
  await text(page,'Decimals - grams').fill('3');
  await expect(grams(salt)).toHaveText('2.52g');await expect(grams(pepper)).toHaveText('1.26g');
  await text(page,'Decimals - grams').fill('0');
  await expect(grams(salt)).toHaveText('3g');await expect(grams(pepper)).toHaveText('1g');
  await text(page,'Decimals - grams').fill('');
  await text(page,'Decimals - measurement').fill('');
  await text(page,'Salt Ingredient measurement').fill('1 1/4 tsp');
  await expect(grams(salt)).toHaveText('7.5g');
  await salt.locator('[data-action="recipe-field-insert"]').last().click();
  await expect(page.locator('.cell-dropdown-options').getByRole('option')).toHaveText([
    'Ingredient measurement','Ingredient weight','Meat weight','Relationship','Notes',
  ]);
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(text(page,'Decimals - grams')).toHaveValue('');
  await expect(text(page,'Salt Ingredient measurement')).toHaveValue('1 1/4 tsp');
  await expect(grams(salt)).toHaveText('7.5g');
  await text(page,'Decimals - grams').fill('1.5');
  await expect(page.locator('[data-maker-notice]')).toContainText('integer');
  await expect(page.locator('[data-total]')).toHaveText('Total incomplete');
});
test('converts editable measurements and offers only for and per batch relationships',async({page})=>{
  const salt=ingredient(page,'Salt');
  await text(page,'Decimals - grams').fill('');
  await text(page,'Decimals - measurement').fill('');
  await text(page,'Salt Ingredient measurement').fill('1 1/4 tsp');
  await expect(grams(salt)).toHaveText('7.5g');
  const scaled=await page.locator('[data-total]').textContent();
  await choose(page,'Salt Relationship','per batch');
  await expect(page.locator('[data-total]')).not.toHaveText(scaled!);
  await expect(grams(salt)).toHaveText('7.5g');
  await page.getByRole('combobox',{name:'Salt Relationship',exact:true}).click();
  await expect(page.locator('.cell-dropdown-options').getByRole('option')).toHaveText(['for','per batch']);
  await page.keyboard.press('Escape');
  await expect(text(page,'Salt Ingredient measurement')).toHaveAttribute('placeholder','e.g. 1/2tsp');
  await text(page,'Salt Ingredient measurement').fill('1%');
  await expect(page.locator('[data-maker-notice]')).toContainText('Percentage amounts are unavailable');
  await text(page,'Salt Ingredient measurement').fill('1 tsp');
  await expect(page.locator('[data-maker-notice]')).toBeHidden();
  await text(page,'Salt Ingredient measurement').fill('1/0 tsp');
  await expect(grams(salt)).toHaveText('—');await expect(page.locator('[data-maker-notice]')).toContainText('divide by zero');
  await text(page,'Salt Ingredient measurement').fill('1 unknown');
  await expect(grams(salt)).toHaveText('—');
  await text(page,'Salt Ingredient measurement').fill('1 tsp');
  await page.getByRole('combobox',{name:'Salt ingredient',exact:true}).click();
  await page.locator('.cell-dropdown-options button').filter({hasText:'Baking soda'}).first().click();
  await expect(salt).toHaveCount(0);
  const changed=page.locator('[data-ingredient]').first();
  await expect(changed.locator('[data-original-conversion]')).toHaveText('1 tsp = 4.8g');
  await expect(grams(changed)).toHaveText('4.8g');
});
test('accepts compact units, hides equal gram conversions and keeps native ingredient search without nutrition filters',async({page},info)=>{
  const ginger=ingredient(page,'Ginger'),salt=ingredient(page,'Salt');
  await expect(ginger.locator('[data-original-conversion]')).toBeHidden();
  await expect(salt.locator('[data-original-conversion]')).toHaveText('1 tsp = 6g');
  await text(page,'Decimals - measurement').fill('');
  await text(page,'Decimals - grams').fill('');
  await choose(page,'Ginger Relationship','per batch');
  await page.getByRole('button',{name:'Remove Ginger Ingredient weight',exact:true}).click();
  await addField(page,ginger,'Ingredient measurement');
  await text(page,'Ginger Ingredient measurement').fill('15g');
  await expect(grams(ginger)).toHaveText('15g');
  await text(page,'Ginger Ingredient measurement').fill('23lb');
  await expect(grams(ginger)).toHaveText('10,432.6245g');
  await text(page,'Ginger Ingredient measurement').fill('15g');
  await addField(page,salt,'Ingredient weight');
  await text(page,'Salt Ingredient weight').fill('3g');
  await text(page,'Salt Ingredient weight').press('Tab');
  await expect(text(page,'Salt Ingredient weight')).toHaveValue('3g');
  await expect(page.locator('[data-maker-notice]')).toBeHidden();
  await page.getByRole('button',{name:'Remove Salt Ingredient weight',exact:true}).click();
  await expect(page.locator('[data-maker-notice]')).toBeHidden();
  await page.reload();
  await expect(text(page,'Ginger Ingredient measurement')).toHaveValue('15g');
  await expect(grams(ginger)).toHaveText('15g');
  await expect(ginger.locator('[data-original-conversion]')).toBeHidden();
  await page.getByRole('combobox',{name:'Ginger ingredient',exact:true}).click();
  const popup=page.locator('.cell-dropdown');
  await expect(popup.getByRole('button',{name:'All',exact:true})).toHaveCount(0);
  await expect(popup.getByRole('button',{name:'Needs nutrition',exact:true})).toHaveCount(0);
  await expect(popup.locator('.dropdown-panel>.button-row')).toHaveCount(0);
  await popup.getByRole('searchbox',{name:'Search dropdown options',exact:true}).fill('Garlic');
  await popup.getByRole('option',{name:'Garlic',exact:true}).click();
  await expect(ingredient(page,'Garlic')).toHaveCount(2);
  await expect(page.locator('[data-maker-notice]')).toBeHidden();
  await page.screenshot({path:info.outputPath('compact-grams.png')});
});
test('uses grams by default, converts freeform weights and keeps unchecked rounded previews',async({page},info)=>{
  const weight=text(page,'New meat weight'),pepper=ingredient(page,'Pepper');
  await expect(weight).toHaveValue('615g');
  await weight.fill('490');
  await expect(grams(pepper)).toHaveText('1.3g');
  await weight.fill('16oz');
  await expect(page.locator('[data-meat-grams]')).toHaveText('453.5924g');
  await weight.fill('490g');
  await page.getByRole('button',{name:'Recipe applicator',exact:true}).click();
  const row=page.locator('[data-recipe-applicator] tbody tr').filter({hasText:'Pepper'});
  await expect(row.locator('td').nth(2)).toHaveText('0.23 tsp');
  await expect(row.locator('td').nth(3)).toHaveText('1.4g');
  const total=await page.locator('[data-total]').textContent();
  await page.getByRole('checkbox',{name:'Include Pepper in batch',exact:true}).uncheck();
  await expect(row.locator('td').nth(2)).toHaveText('0.23 tsp');
  await expect(row.locator('td').nth(3)).toHaveText('1.4g');
  await expect(page.locator('[data-total]')).not.toHaveText(total!);
  await page.reload();
  await expect(weight).toHaveValue('490g');
  await expect(page.getByRole('checkbox',{name:'Include Pepper in batch',exact:true})).not.toBeChecked();
  await expect(row.locator('td').nth(2)).toHaveText('0.23 tsp');
  await page.screenshot({path:info.outputPath('latest-recipe-applicator.png')});
});
test('preserves retired percentage recipes and requires an explicit supported relationship choice',async({page})=>{
  const otherRows=await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem('fnt-air-fryer-recipe-v1')!);
    const recipe=state.recipes.find((r:{id:string})=>r.id===state.selected);
    recipe.ingredients[0].fields.find((f:{kind:string})=>f.kind==='relationship').value='% of meat';
    recipe.ingredients[0].fields.find((f:{kind:string})=>f.kind==='measurement').value='1%';
    localStorage.setItem('fnt-air-fryer-recipe-v1',JSON.stringify(state));
    return JSON.stringify(recipe.ingredients.slice(1));
  });
  await page.reload();
  await expect(text(page,'Salt Ingredient measurement')).toHaveValue('1%');
  await expect(page.locator('[data-maker-notice]')).toContainText('unavailable for now');
  await page.getByRole('combobox',{name:'Salt Relationship',exact:true}).click();
  await expect(page.locator('.cell-dropdown-options').getByRole('option')).toHaveText(['for','per batch']);
  await page.locator('.cell-dropdown-options').getByRole('option',{name:'for',exact:true}).click();
  await text(page,'Salt Ingredient measurement').fill('0.42tsp');
  await expect(page.locator('[data-maker-notice]')).toBeHidden();
  expect(await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem('fnt-air-fryer-recipe-v1')!);
    return JSON.stringify(state.recipes.find((r:{id:string})=>r.id===state.selected).ingredients.slice(1));
  })).toBe(otherRows);
});
test('persists an editable underlined H2 recipe name with comparison scope-heading typography',async({page},info)=>{
  const name=text(page,'Recipe name');
  await expect(page.locator('.scope-heading h2')).toHaveCount(1);
  await expect(page.getByRole('heading',{name:'Manage recipes',level:1,exact:true})).toHaveCount(1);
  const styling=await name.evaluate(input=>({
    size:getComputedStyle(input).fontSize,weight:getComputedStyle(input).fontWeight,
    family:getComputedStyle(input).fontFamily,bodyFamily:getComputedStyle(document.body).fontFamily,
    letterSpacing:getComputedStyle(input).letterSpacing,top:getComputedStyle(input).borderTopColor,bottom:getComputedStyle(input).borderBottomColor,
    radius:getComputedStyle(input).borderRadius,background:getComputedStyle(input).backgroundColor,
  }));
  expect(styling.size).toBe(info.project.name==='desktop'?'20px':'18px');expect(styling.weight).toBe('600');
  expect(styling.family).toBe(styling.bodyFamily);expect(styling.letterSpacing).toBe('-0.3px');
  expect(styling.top).toBe('rgba(0, 0, 0, 0)');expect(styling.bottom).not.toBe(styling.top);
  expect(styling.radius).toBe('0px');expect(styling.background).toBe('rgba(0, 0, 0, 0)');
  await name.fill('Air fryer chicken');await expect(name).toBeFocused();
  await expect(page.locator('[data-maker-title]')).toHaveText('Air fryer chicken');
  await page.getByRole('button',{name:'Undo recipe edit',exact:true}).click();
  await expect(name).toHaveValue('Air fryer');
  await page.getByRole('button',{name:'Redo recipe edit',exact:true}).click();
  await page.reload();await expect(name).toHaveValue('Air fryer chicken');
  await expect(page).toHaveTitle('Fnt - Air fryer chicken');
});
test('inserts, removes and drags individual fields while preserving their values',async({page},info)=>{
  const salt=ingredient(page,'Salt');
  await salt.locator('[data-recipe-field]').first().locator('[data-action="recipe-field-insert"]').click();
  await page.locator('.cell-dropdown-options').getByRole('option',{name:'Ingredient weight',exact:true}).click();
  await text(page,'Salt Ingredient weight').fill('3');
  await text(page,'Salt Ingredient weight').press('Tab');
  await expect(text(page,'Salt Ingredient weight')).toHaveValue('3g');
  await expect(salt.locator('[data-recipe-field]>.meal-log-field>span:first-child')).toHaveText(['Ingredient','Ingredient (g)','Relationship','Meat weight']);
  const total=await page.locator('[data-total]').textContent();
  const meat=salt.locator('[data-recipe-field]').filter({has:text(page,'Salt Meat weight')});
  await meat.locator('[data-action="recipe-field-move"]').dragTo(salt.locator('[data-recipe-field]').first(),{targetPosition:{x:5,y:20}});
  await expect(salt.locator('[data-recipe-field]>.meal-log-field>span:first-child').first()).toHaveText('Meat weight');
  await expect(page.locator('[data-total]')).toHaveText(total!);
  await page.reload();
  await expect(text(page,'Salt Ingredient weight')).toHaveValue('3g');
  await page.getByRole('button',{name:'Remove Salt Ingredient weight',exact:true}).click();
  await expect(text(page,'Salt Ingredient weight')).toHaveCount(0);
  await page.getByRole('button',{name:'Undo recipe edit',exact:true}).click();
  await expect(text(page,'Salt Ingredient weight')).toHaveValue('3g');
  await page.screenshot({path:info.outputPath('air-fryer-field-controls.png')});
});
test('drags whole ingredients, retains their field identities and supports undo, keyboard and reload',async({page})=>{
  const pepper=ingredient(page,'Pepper'),salt=ingredient(page,'Salt');
  const fields=await pepper.locator('[data-recipe-field]').evaluateAll(elements=>elements.map(element=>element.getAttribute('data-recipe-field')));
  const total=await page.locator('[data-total]').textContent();
  await pepper.locator('[data-action="ingredient-move"]').dragTo(salt.locator(':scope>.button-row'),{targetPosition:{x:5,y:3}});
  await expect(page.locator('[data-ingredient-picker]').first()).toHaveValue('Pepper');
  expect(await pepper.locator('[data-recipe-field]').evaluateAll(elements=>elements.map(element=>element.getAttribute('data-recipe-field')))).toEqual(fields);
  await expect(page.locator('[data-total]')).toHaveText(total!);
  await page.getByRole('button',{name:'Undo recipe edit',exact:true}).click();
  await expect(page.locator('[data-ingredient-picker]').first()).toHaveValue('Salt');
  const handle=pepper.locator('[data-action="ingredient-move"]');
  await handle.focus();await handle.press('ArrowUp');
  await expect(page.locator('[data-ingredient-picker]').first()).toHaveValue('Pepper');
  const icon=await handle.evaluate(button=>({viewBox:button.querySelector('svg')!.getAttribute('viewBox'),circles:button.querySelectorAll('circle').length,
    color:getComputedStyle(button).color,deleteColor:getComputedStyle(button.parentElement!.querySelector('[data-action="ingredient-delete"]')!).color}));
  expect(icon.viewBox).toBe('0 0 8 12');expect(icon.circles).toBe(6);expect(icon.color).toBe(icon.deleteColor);
  await page.reload();await expect(page.locator('[data-ingredient-picker]').first()).toHaveValue('Pepper');
  await expect(text(page,'Pepper Ingredient measurement')).toHaveValue('0.21 tsp');
});
test('supports actual touch dragging for ingredients and fields',async({page},info)=>{
  test.skip(info.project.name!=='mobile','Touch-specific pointer path.');
  const salt=ingredient(page,'Salt'),pepper=ingredient(page,'Pepper');
  const touch=async(handle:Locator,target:Locator)=>{
    await handle.scrollIntoViewIfNeeded();
    const source=(await handle.boundingBox())!,destination=(await target.boundingBox())!;
    const session=await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:source.x+16,y:source.y+16}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:destination.x+5,y:destination.y+3}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
  };
  await touch(pepper.locator('[data-action="ingredient-move"]'),salt.locator(':scope>.button-row'));
  await expect(page.locator('[data-ingredient-picker]').first()).toHaveValue('Pepper');
  const meat=pepper.locator('[data-recipe-field]').filter({has:text(page,'Pepper Meat weight')});
  await touch(meat.locator('[data-action="recipe-field-move"]'),pepper.locator('[data-recipe-field]').first());
  await expect(pepper.locator('[data-recipe-field]>.meal-log-field>span:first-child').first()).toHaveText('Meat weight');
});
test('keeps 108px fields and unwrapped button groups usable at desktop and mobile widths',async({page},info)=>{
  for(const width of info.project.name==='desktop'?[1440,768]:[390,320]){
    await page.setViewportSize({width,height:900});
    const geometry=await page.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-innerWidth,gap:getComputedStyle(document.querySelector('[data-recipe-fields]')!).columnGap,
      buttonGap:getComputedStyle(document.querySelector('[data-recipe-field]>.button-row')!).columnGap,
      loggedGap:getComputedStyle(document.querySelector('.meal-log-footer')!).columnGap,
      fields:[...document.querySelectorAll<HTMLElement>('[data-recipe-field]')].map(field=>({
        input:field.querySelector('input')!.getBoundingClientRect().width,
        deleteRight:field.querySelector('[data-action="recipe-field-delete"]')!.getBoundingClientRect().right-field.getBoundingClientRect().right,
        buttonRows:new Set([...field.querySelectorAll('.button-row>button')].map(button=>button.getBoundingClientRect().top)).size,
      })),
    }));
    expect(geometry.overflow).toBeLessThanOrEqual(1);expect(geometry.gap).toBe('10px');
    expect(geometry.buttonGap).toBe('6px');expect(geometry.buttonGap).toBe(geometry.loggedGap);
    for(const field of geometry.fields){expect(field.input).toBe(108);expect(field.deleteRight).toBe(0);expect(field.buttonRows).toBe(1);}
    await page.screenshot({path:info.outputPath(`air-fryer-inline-${width}.png`)});
  }
});
test('stretches the recipe heading beside right-aligned duplicate and delete controls and handles the last deletion',async({page})=>{
  const alignment=await page.locator('.scope-heading').evaluate(header=>{
    const input=header.querySelector('.meal-log-input')!.getBoundingClientRect(),copy=header.querySelector('[data-action="recipe-view"]')!.getBoundingClientRect();
    const remove=header.querySelector('[data-action="recipe-delete"]')!.getBoundingClientRect(),bounds=header.getBoundingClientRect();
    return{left:input.left-bounds.left,right:bounds.right-remove.right,gap:copy.left-input.right};
  });
  expect(alignment.left).toBe(0);expect(alignment.right).toBe(0);expect(alignment.gap).toBe(6);
  await page.getByRole('button',{name:'Duplicate recipe',exact:true}).click();
  await expect(text(page,'Recipe name')).toHaveValue('Air fryer copy');
  await text(page,'Salt Ingredient measurement').fill('2 tsp');
  await choose(page,'Recipe','Air fryer');
  await expect(text(page,'Salt Ingredient measurement')).toHaveValue('0.42 tsp');
  await choose(page,'Recipe','Air fryer copy');
  await page.reload();await expect(text(page,'Salt Ingredient measurement')).toHaveValue('2 tsp');
  await deleteRecipe(page);
  await expect(text(page,'Recipe name')).toHaveValue('Air fryer');
  await deleteRecipe(page);
  await expect(page.getByText('No recipes. Undo to recover the deleted recipe, or add a new one.')).toBeVisible();
  await page.getByRole('button',{name:'Undo recipe edit',exact:true}).click();
  await expect(text(page,'Recipe name')).toHaveValue('Air fryer');
  await deleteRecipe(page);
  await page.reload();await expect(page.getByRole('button',{name:'Add recipe',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Add recipe',exact:true}).click();
  await expect(text(page,'Recipe name')).toHaveValue('New recipe');
});
test('integrates the editable recipe picker, native frame and confined panel footer',async({page},info)=>{
  const name=text(page,'Recipe name'),caret=page.getByRole('combobox',{name:'Choose Recipe',exact:true});
  await expect(page.locator('[data-recipe-select]')).toHaveCount(0);
  await expect(caret.locator('..').locator('[data-recipe-name]')).toHaveCount(1);
  await name.fill('Dinner');await expect(name).toBeFocused();
  await expect(page.locator('.cell-dropdown')).toHaveCount(0);
  await name.press('ArrowDown');
  await expect(page.getByRole('option',{name:'Dinner',exact:true})).toBeVisible();
  await page.keyboard.press('Escape');await expect(page.locator('.cell-dropdown')).toHaveCount(0);
  await page.getByRole('button',{name:'Duplicate recipe',exact:true}).click();
  await choose(page,'Recipe','Dinner');await expect(name).toHaveValue('Dinner');
  const duplicate=page.getByRole('button',{name:'Duplicate recipe',exact:true});
  expect(await duplicate.locator('svg').getAttribute('viewBox')).toBe('0 0 24 24');
  expect(await duplicate.locator('path').getAttribute('d')).toContain('M12 15h6M15 12v6');
  const geometry=await page.evaluate(()=>{
    const box=(selector:string)=>document.querySelector(selector)!.getBoundingClientRect().toJSON();
    const shell=document.querySelector('.grid-shell')!,toolbar=document.querySelector('.toolbar')!;
    return{shell:box('.grid-shell'),toolbar:box('.toolbar'),status:box('.app-header'),tabs:box('.sheet-bar'),
      footer:box('.meal-log-footer'),card:box('.meal-log-scroll>.meal-log-card'),add:box('.meal-log-footer>[data-action="ingredient-add"]'),redo:box('.meal-log-footer [data-action="redo"]'),
      radius:getComputedStyle(shell).borderBottomLeftRadius,topRadius:getComputedStyle(toolbar).borderTopLeftRadius,
      titleSize:getComputedStyle(document.querySelector('.top h1')!).fontSize,overflow:document.documentElement.scrollWidth-innerWidth};
  });
  expect(geometry.shell.x).toBe(info.project.name==='desktop'?8:0);
  expect(geometry.toolbar.x).toBe(geometry.shell.x);
  expect(geometry.radius).toBe(info.project.name==='desktop'?'6px':'0px');
  expect(geometry.topRadius).toBe(geometry.radius);expect(geometry.titleSize).toBe('16px');
  expect(geometry.status.bottom).toBeLessThanOrEqual(geometry.toolbar.top);
  expect(geometry.shell.bottom).toBeLessThanOrEqual(geometry.tabs.top);
  expect(Math.abs(geometry.footer.x-geometry.card.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(geometry.footer.width-geometry.card.width)).toBeLessThanOrEqual(1);
  expect(geometry.add.x).toBeGreaterThanOrEqual(geometry.footer.x);
  expect(geometry.redo.right).toBeLessThanOrEqual(geometry.footer.right);
  expect(geometry.overflow).toBeLessThanOrEqual(1);
  const scroller=page.locator('.meal-log-scroll');await scroller.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  await expect(page.locator('.meal-log-footer')).toBeInViewport();await expect(page.locator('.app-header')).toBeInViewport();
  await expect(page.locator('.sheet-bar')).toBeInViewport();
  await page.screenshot({path:info.outputPath('manage-recipes-frame-footer.png')});
  const saved=await page.evaluate(()=>localStorage.getItem('fnt-air-fryer-recipe-v1'));
  await page.locator('.sheet-bar [data-sheet]').first().click();
  await expect(page).toHaveURL(/recipe-return=sheet/);
  await expect(page.locator('#grid-scroll')).toBeVisible();
  expect(await page.evaluate(()=>localStorage.getItem('fnt-air-fryer-recipe-v1'))).toBe(saved);
});
test('inserts an ingredient immediately below its header and keeps field recovery and errors explicit',async({page})=>{
  const salt=ingredient(page,'Salt');
  const initial=await page.locator('[data-ingredient]').count();
  await expect(salt.locator(':scope>.meal-log-row-actions,article.meal-log-card,output.bad')).toHaveCount(0);
  expect(await salt.locator(':scope>.button-row>.panel-footer-controls>button').evaluateAll(elements=>elements.map(el=>el.getAttribute('data-action'))))
    .toEqual(['ingredient-insert','ingredient-move','ingredient-up','ingredient-down','ingredient-delete']);
  await page.getByRole('button',{name:'Add ingredient after Salt',exact:true}).click();
  await expect(page.locator('[data-ingredient]')).toHaveCount(initial+1);
  expect(await page.locator('[data-ingredient]').evaluateAll(elements=>elements.slice(0,3).map(el=>el.getAttribute('aria-label')))).toEqual(['Salt','New ingredient','Pepper']);
  await expect(page.locator('[data-maker-notice]')).toBeVisible();
  await expect(page.locator('[data-maker-notice]')).toContainText('New ingredient');
  await page.getByRole('button',{name:'Undo recipe edit',exact:true}).click();
  await expect(page.locator('[data-ingredient]')).toHaveCount(initial);
  while(await salt.locator('[data-action="recipe-field-delete"]').count())await salt.locator('[data-action="recipe-field-delete"]').first().click();
  await expect(salt.locator('[data-recipe-field]')).toHaveCount(0);
  await addField(page,salt,'Ingredient measurement');
  await expect(text(page,'Salt Ingredient measurement')).toBeFocused();
  await page.getByRole('button',{name:'Recipe applicator',exact:true}).click();
  await expect(page).toHaveURL(/view=apply/);
  await page.getByRole('button',{name:'Add ingredient',exact:true}).click();
  await expect(page).not.toHaveURL(/view=apply/);
  await expect(page.locator('[data-ingredient]').last()).toHaveAttribute('aria-label','New ingredient');
  await page.reload();await expect(page.locator('[data-ingredient]').last()).toHaveAttribute('aria-label','New ingredient');
});
test('auto-scrolls stationary ingredient drags in both directions, drops beyond the viewport and cancels safely',async({page},info)=>{
  const ids=await page.evaluate(()=>{
    const key='fnt-air-fryer-recipe-v1',state=JSON.parse(localStorage.getItem(key)!),recipe=state.recipes.find((r:{id:string})=>r.id===state.selected),base=recipe.ingredients[0];
    recipe.ingredients=Array.from({length:40},(_,index)=>{
      const row=structuredClone(base),map=new Map<string,string>();
      row.id=crypto.randomUUID();row.name='Ingredient '+(index+1);
      for(const piece of row.pieces){const id=crypto.randomUUID();map.set(piece.id,id);piece.id=id;}
      for(const field of row.fields)field.id=crypto.randomUUID();
      if(row.reference)for(const name of ['weightPiece','amountPiece','quantityRound','gramRound'])if(row.reference[name])row.reference[name]=map.get(row.reference[name]);
      return row;
    });
    localStorage.setItem(key,JSON.stringify(state));return recipe.ingredients.map((row:{id:string})=>row.id) as string[];
  });
  await page.reload();await expect(page.locator('[data-ingredient]')).toHaveCount(40);
  const read=()=>page.evaluate(()=>{const state=JSON.parse(localStorage.getItem('fnt-air-fryer-recipe-v1')!);return state.recipes.find((r:{id:string})=>r.id===state.selected).ingredients.map((r:{id:string})=>r.id) as string[];});
  const scroller=page.locator('.meal-log-scroll'),handle=page.locator('[data-action="ingredient-move"]').first();
  await handle.scrollIntoViewIfNeeded();
  const source=(await handle.boundingBox())!,bounds=(await scroller.boundingBox())!,start=await scroller.evaluate(el=>el.scrollTop);
  const dragX=(await page.locator('[data-ingredient]').first().boundingBox())!.x+60;
  const touch=info.project.name==='mobile'?await page.context().newCDPSession(page):undefined;
  const move=async(x:number,y:number)=>{
    if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});
    else await page.mouse.move(x,y,{steps:5});
  };
  if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:source.x+16,y:source.y+16}]});
  else{await page.mouse.move(source.x+16,source.y+16);await page.mouse.down();await page.mouse.move(source.x+28,source.y+20,{steps:4});}
  await move(dragX,bounds.y+bounds.height-6);
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBeGreaterThan(start+650);
  const down=await scroller.evaluate(el=>el.scrollTop);
  await move(dragX,bounds.y+6);
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBeLessThan(down-350);
  await move(dragX,bounds.y+bounds.height*.65);
  if(touch){await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await touch.detach();}else await page.mouse.up();
  await expect.poll(async()=>(await read()).indexOf(ids[0])).toBeGreaterThan(0);
  expect([...(await read())].sort()).toEqual([...ids].sort());
  await page.getByRole('button',{name:'Undo recipe edit',exact:true}).click();expect(await read()).toEqual(ids);
  await handle.focus();
  const beforeCancel=await scroller.evaluate(el=>el.scrollTop);
  await page.evaluate(()=>{
    const grid=document.querySelector('.meal-log-scroll')!,source=document.querySelector('[data-action="ingredient-move"]')!,transfer=new DataTransfer();
    source.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:transfer}));
    const box=grid.getBoundingClientRect();
    grid.dispatchEvent(new DragEvent('dragover',{bubbles:true,cancelable:true,dataTransfer:transfer,clientX:box.left+80,clientY:box.bottom-6}));
  });
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBeGreaterThan(beforeCancel+150);
  await page.keyboard.press('Escape');await page.waitForTimeout(50);
  const stopped=await scroller.evaluate(el=>el.scrollTop);await page.waitForTimeout(150);
  expect(await scroller.evaluate(el=>el.scrollTop)).toBe(stopped);expect(await read()).toEqual(ids);
  await expect(page.locator('[data-field-drop]')).toHaveCount(0);
  await page.screenshot({path:info.outputPath('manage-recipes-drag-auto-scroll.png')});
});
test('shows only nonempty notes below ingredient names in the recipe applicator using importer metadata styling',async({page},info)=>{
  const salt=ingredient(page,'Salt');
  await addField(page,salt,'Notes');
  const notes=text(page,'Salt Notes');
  await expect(notes).toBeFocused();
  expect((await notes.boundingBox())!.height).toBeGreaterThan(60);
  await page.getByRole('button',{name:'Recipe applicator',exact:true}).click();
  await expect(page.locator('[data-ingredient-notes]')).toHaveCount(0);
  await page.getByRole('button',{name:'Edit recipe',exact:true}).click();
  await notes.fill('  \n ');
  await page.getByRole('button',{name:'Recipe applicator',exact:true}).click();
  await expect(page.locator('[data-ingredient-notes]')).toHaveCount(0);
  await page.getByRole('button',{name:'Edit recipe',exact:true}).click();
  await notes.fill('Coat evenly.\nRest for 10 minutes.');
  await page.getByRole('button',{name:'Recipe applicator',exact:true}).click();
  await expect(page).toHaveURL(/view=apply/);
  const metadata=page.locator('[data-ingredient-notes]');
  await expect(metadata).toHaveText('Coat evenly.Rest for 10 minutes.');
  expect(await metadata.evaluate(node=>{
    const style=getComputedStyle(node),name=node.parentElement!.querySelector('.cell-value')!;
    return{color:style.color,font:style.fontStyle,weight:style.fontWeight,size:style.fontSize,nameSize:getComputedStyle(name).fontSize,
      below:node.getBoundingClientRect().top>=name.getBoundingClientRect().bottom};
  })).toEqual({color:'rgb(139, 155, 142)',font:'italic',weight:'400',
    size:info.project.name==='desktop'?'11px':'10px',nameSize:info.project.name==='desktop'?'11px':'10px',below:true});
  await page.reload();await expect(metadata).toHaveCount(1);
  await text(page,'New meat weight').fill('454');
  await expect(metadata.locator('..')).toContainText('Salt');
  const row=metadata.locator('..').locator('..');
  await expect(row).toContainText('2.5g');
  await page.getByRole('checkbox',{name:'Include Salt in batch',exact:true}).uncheck();
  await expect(row).toContainText('2.5g');
  await page.screenshot({path:info.outputPath('air-fryer-applicator-notes.png')});
  await page.getByRole('button',{name:'Edit recipe',exact:true}).click();
  await expect(notes).toHaveValue('Coat evenly.\nRest for 10 minutes.');
  await page.getByRole('button',{name:'Remove Salt Notes',exact:true}).click();
  await page.getByRole('button',{name:'Recipe applicator',exact:true}).click();
  await expect(page.locator('[data-ingredient-notes]')).toHaveCount(0);
});
test('reuses processed-importer cell padding and keeps Use pinned while scrolling',async({page},info)=>{
  await page.getByRole('button',{name:'Recipe applicator',exact:true}).click();
  const table=page.getByRole('table',{name:'Recipe ingredients',exact:true});
  const numeric=table.locator('tbody tr').first().locator('td.entry-editor');
  await expect(numeric).toHaveCount(2);
  for(const cell of await numeric.all()){
    expect(await cell.evaluate(element=>{
      const style=getComputedStyle(element),range=document.createRange();range.selectNodeContents(element);
      return{left:style.paddingLeft,right:style.paddingRight,inset:range.getBoundingClientRect().left-element.getBoundingClientRect().left};
    })).toEqual({left:'10px',right:'10px',inset:10});
  }
  const edit=page.getByRole('button',{name:'Edit recipe',exact:true});
  await expect(edit.locator('..')).toHaveClass('panel-footer-controls');
  await page.setViewportSize({width:320,height:900});
  const region=page.locator('[data-recipe-applicator]'),header=table.getByRole('columnheader',{name:'Use',exact:true}),use=table.locator('tbody tr').first().locator('td').first();
  const before={header:(await header.boundingBox())!.x,use:(await use.boundingBox())!.x};
  await region.evaluate(element=>{element.scrollLeft=80;});
  expect(await region.evaluate(element=>element.scrollLeft)).toBeGreaterThan(0);
  expect((await header.boundingBox())!.x).toBe(before.header);
  expect((await use.boundingBox())!.x).toBe(before.use);
  expect(await use.evaluate(cell=>({position:getComputedStyle(cell).position,left:getComputedStyle(cell).left,background:getComputedStyle(cell).backgroundColor})))
    .toEqual({position:'sticky',left:'0px',background:'rgb(247, 249, 247)'});
  await page.getByRole('checkbox',{name:'Include Salt in batch',exact:true}).uncheck();
  await expect(page.getByRole('checkbox',{name:'Include Salt in batch',exact:true})).not.toBeChecked();
  await page.screenshot({path:info.outputPath('air-fryer-sticky-use-padding.png')});
});
test('preserves ingredient inclusion and prototype mutation boundaries',async({page})=>{
  const salt=ingredient(page,'Salt');
  await page.getByRole('button',{name:'Recipe applicator',exact:true}).click();
  await page.getByRole('checkbox',{name:'Include Salt in batch',exact:true}).uncheck();
  await page.reload();await expect(page.getByRole('checkbox',{name:'Include Salt in batch',exact:true})).not.toBeChecked();
  await page.getByRole('button',{name:'Edit recipe',exact:true}).click();
  await expect(text(page,'Salt Ingredient measurement')).toHaveValue('0.42 tsp');
  const boundaries=await page.evaluate(async()=>{
    const failure=async(operation:()=>unknown)=>{try{await operation();return'allowed';}catch(error){return error instanceof Error?error.message:String(error);}};
    return{remote:await failure(()=>fetch('https://example.com/blocked')),write:await failure(()=>fetch('/index.html',{method:'POST'})),
      database:await failure(()=>indexedDB.open('fnt-workbook-v1')),worker:await failure(()=>navigator.serviceWorker.register('/sw.js'))};
  });
  expect(boundaries.remote).toContain('disabled');expect(boundaries.write).toContain('disabled');expect(boundaries.database).toContain('non-prototype');expect(boundaries.worker).toContain('disabled');
  expect(await page.evaluate(()=>localStorage.getItem('fnt-recipe-maker-v1'))).toBe('{"preserve":"previous recipe maker draft"}');
});
