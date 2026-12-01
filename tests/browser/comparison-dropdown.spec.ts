import {expect,test} from '@playwright/test';
import {blankSheet,clone,createDemo,key} from '../../src/model';

test('Compare dropdown input and caret geometry uses shared field styling in compact layouts',async({page},info)=>{
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==new URL(info.project.use.baseURL as string).origin||url.pathname==='/testing-workbook.json')return route.abort();
    return route.continue();
  });
  await page.goto('/');await expect(page.locator('#save-state')).toContainText('Saved');
  const left=createDemo(),sheet=blankSheet('Synthetic comparison geometry',30,12);left.sheets.push(sheet);
  sheet.cells[key(sheet.rows[1].id,sheet.columns[0].id)]={value:'Before'};
  const right=clone(left),changed=right.sheets.at(-1)!;
  for(const [row,column,value]of [[1,0,'After'],[1,1,'Row peer'],[2,0,'Column peer'],[25,8,'Separate area']] as const){
    changed.cells[key(sheet.rows[row].id,sheet.columns[column].id)]={value};
  }
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('button',{name:'Compare versions for merge conflict',exact:true}).click();
  const frame=page.frameLocator('iframe.comparison-frame');
  await expect(frame.locator('body')).toHaveAttribute('data-loading','false');
  for(const [side,book]of [['left',left],['right',right]] as const){
    await frame.locator(`#${side}-file`).setInputFiles({name:`synthetic-${side}.json`,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(book))});
    await expect(frame.locator(`#${side}-source`)).toHaveText(`synthetic-${side}.json`);
    await expect(frame.locator('body')).toHaveAttribute('data-loading','false');
  }
  await frame.locator('.bulk-disclosure>summary').click();
  const check=async(id:string)=>{
    const input=frame.locator(`#${id}-trigger`);
    await expect(input).toBeVisible();
    const geometry=await input.evaluate(node=>{
      const wrapper=node.closest('.dropdown-input-field')!,caret=wrapper.querySelector('button')!;
      const field=node.getBoundingClientRect(),outer=wrapper.getBoundingClientRect(),button=caret.getBoundingClientRect();
      const style=getComputedStyle(node),caretStyle=getComputedStyle(caret);
      return{left:field.left,right:field.right,top:field.top,bottom:field.bottom,width:field.width,
        wrapperWidth:outer.width,caretLeft:button.left,caretRight:button.right,caretTop:button.top,caretBottom:button.bottom,
        paddingRight:parseFloat(style.paddingRight),caretWidth:button.width,border:caretStyle.borderTopWidth,background:caretStyle.backgroundColor};
    });
    await info.attach('geometry-'+id,{body:JSON.stringify(geometry),contentType:'application/json'});
    expect(geometry.caretRight,id).toBeLessThanOrEqual(geometry.right);
    expect(geometry.caretLeft).toBeGreaterThanOrEqual(geometry.left);
    expect(geometry.caretTop).toBeGreaterThanOrEqual(geometry.top);
    expect(geometry.caretBottom).toBeLessThanOrEqual(geometry.bottom);
    expect(Math.abs(geometry.wrapperWidth-geometry.width)).toBeLessThan(1.1);
    expect(geometry.paddingRight).toBeGreaterThanOrEqual(geometry.caretWidth+6);
    expect(geometry.border).toBe('0px');expect(geometry.background).toBe('rgba(0, 0, 0, 0)');
    const value=await frame.locator('#'+id).inputValue();
    const selected=await frame.locator('#'+id+' option:checked').textContent();
    await input.click();await frame.getByRole('option',{name:selected||'(Blank)',exact:true}).click();
    await expect(frame.locator('#'+id)).toHaveValue(value);
  };
  for(const id of ['context','change-kind','region-picker','choice-scope','keep-scope'])await check(id);
  await frame.locator('body').evaluate(node=>{
    (node as HTMLElement).dataset.filterDesign='dropdown';window.dispatchEvent(new Event('comparison-filter-design'));
  });
  await check('change-filter');
  await page.screenshot({path:info.outputPath('comparison-fields.png')});
});
