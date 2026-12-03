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
