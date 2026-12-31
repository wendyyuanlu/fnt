import {test as base,expect,type Locator,type Page} from '@playwright/test';

export const test=base.extend<{publicSourceOnly:void}>({
  publicSourceOnly:[async({context,baseURL},use)=>{
    const origin=new URL(baseURL!).origin;
    await context.route('**/*',route=>{
      const request=route.request(),url=new URL(request.url());
      return request.method()==='GET'&&url.origin===origin&&!url.pathname.includes('testing-workbook')?route.continue():route.abort();
    });
    await context.routeWebSocket('**/*',socket=>socket.close());
    await use();
  },{auto:true}],
});
export {expect,type Locator,type Page};

export async function goToRow(page:Page,row:number):Promise<void>{
  const column=/^[A-Z]+/.exec(await page.locator('.formula-bar .address').innerText())?.[0];
  if(!column)throw Error('The active cell address is unavailable.');
  const range=page.locator('.grid-footer [data-action="range"]');
  if(await range.isVisible())await range.click();
  else{await page.getByRole('button',{name:'Rows & columns',exact:true}).click();await page.getByRole('button',{name:'Select a range',exact:true}).click();}
  await page.locator('#answer').fill(`${column}${row}`);
  await page.getByRole('dialog').getByRole('button',{name:'Apply',exact:true}).click();
}
