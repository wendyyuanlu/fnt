import {expect,type Locator,type Page} from '@playwright/test';

export async function checkPanelIcon(page:Page,button:Locator,name:'today'|'generate-prompt'|'gemini',canonical:Locator){
  await expect(button).toHaveClass(/(?:^|\s)icon-button(?:\s|$)/);
  const expected=await page.evaluate(async name=>{
    const file='/src/icons.ts',{toolbarIcon}=await import(/* @vite-ignore */file) as typeof import('../../src/icons');
    return toolbarIcon(name);
  },name);
  expect(await button.evaluate((element,expected)=>{
    const template=document.createElement('template');template.innerHTML=expected;
    const actual=element.querySelector('svg')?.cloneNode(true),approved=template.content.querySelector('svg');
    if(!(actual instanceof SVGElement)||!approved)return false;
    for(const svg of [actual,approved]){
      for(const mask of svg.querySelectorAll('mask[id]'))mask.id='matched-mask';
      for(const group of svg.querySelectorAll('[mask]'))group.setAttribute('mask','url(#matched-mask)');
    }
    return actual.isEqualNode(approved);
  },expected)).toBe(true);
  const geometry=(control:Locator)=>control.evaluate(element=>{
    const box=element.getBoundingClientRect(),style=getComputedStyle(element),icon=element.querySelector('svg')!.getBoundingClientRect();
    return{width:box.width,height:box.height,minHeight:style.minHeight,padding:style.padding,radius:style.borderRadius,iconWidth:icon.width,iconHeight:icon.height};
  });
  const actual=await geometry(button),shared=await geometry(canonical);
  expect(actual).toEqual(shared);expect(actual.width).toBe(actual.height);
  expect(actual.iconWidth).toBe(18);expect(actual.iconHeight).toBe(18);
  return actual;
}
