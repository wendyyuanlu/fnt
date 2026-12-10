import {expect,test} from '@playwright/test';
const before=process.env.SYNC_STAGE==='before';
const compiled=process.env.SYNC_COMPILED==='true';
test('private sync cleanup preserves Recovery, form and comparison sign-in',async({page,context,baseURL,request},info)=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(process.env.SYNC_LIVE_BASE&&['/__fixture','/tests/browser/github-backup-fixture-entry.ts'].includes(url.pathname)){
      await route.fulfill({response:await request.get('http://127.0.0.1:58565'+url.pathname)});return;
    }
    return url.origin===new URL(baseURL!).origin&&route.request().method()==='GET'&&!url.pathname.endsWith('/testing-workbook.json')?route.continue():route.abort();
  });
  if(compiled){
    await page.goto('/__fixture');
    await page.evaluate(async()=>{
      const fixture=await import('/tests/browser/github-backup-fixture-entry.ts' as string);
      await fixture.seed({owner:'invented',repo:'private-copy',branch:'main',path:'fnt-data.json'});
    });
  }
  await page.goto(compiled?'/fnt/':'/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const savedNotice=page.getByRole('button',{name:'Not now',exact:true});if(await savedNotice.isVisible())await savedNotice.click();
  const readBook=()=>page.evaluate(async compiled=>{
    if(compiled){const fixture=await import('/tests/browser/github-backup-fixture-entry.ts' as string);return JSON.stringify((await fixture.local()).state.book);}
    const {Store}=await import('/src/storage.ts' as string),store=await Store.open();
    try{return JSON.stringify((await store.load())!.book);}finally{store.close();}
  },compiled);
  const original=await readBook();
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  const recovery=page.getByRole('dialog',{name:'Recovery',exact:true});
  await expect(recovery.locator('#compare-versions')).toBeVisible();
  await recovery.locator('#sync').click();
  const dialog=page.getByRole('dialog',{name:'Optional private GitHub sync',exact:true});
  await expect(dialog).toBeVisible();
  for(const id of ['sync-owner','sync-repo','sync-branch','sync-path','sync-token','sync-remember'])await expect(dialog.locator('#'+id)).toBeVisible();
  await expect(dialog.locator('#sync-path')).toHaveAttribute('readonly','');
  await expect(dialog.getByRole('button',{name:'Connect & sync now',exact:true})).toBeEnabled();
  await expect(dialog.getByRole('button',{name:'Disconnect',exact:true})).toBeVisible();
  for(const name of ['Compare copies','Use latest GitHub copy','Replace GitHub with this copy'])await expect(dialog.getByRole('button',{name,exact:true})).toHaveCount(before?1:0);
  for(const text of ['Opt-in only.','Unchecked: token stays','Saved edits batch'])await expect(dialog.locator('p').filter({hasText:text})).toHaveCount(before?1:0);
  const styles=await dialog.evaluate(el=>{
    const css=getComputedStyle(el);return{classes:el.className,padding:css.padding,borderRadius:css.borderRadius,font:css.font,width:css.width};
  });
  await info.attach('shared-shell-styles',{body:JSON.stringify(styles),contentType:'application/json'});
  await dialog.screenshot({path:info.outputPath(`${before?'before':'after'}-sync-dialog.png`)});
  await dialog.locator('.close').click();
  expect(await readBook()).toBe(original);
  await page.getByRole('button',{name:'Recovery',exact:true}).click();
  await page.getByRole('dialog',{name:'Recovery',exact:true}).locator('#compare-versions').click();
  const frame=page.locator('iframe.comparison-frame');
  await expect(frame).toBeVisible();
  await frame.evaluate((el:HTMLIFrameElement)=>{
    const host=(el as HTMLIFrameElement&{comparisonHost:{connection:{connect:()=>Promise<boolean>}}}).comparisonHost;
    void host.connection.connect();
  });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Connect & read copies',exact:true})).toBeEnabled();
  await expect(dialog.getByText('Connect to read comparison copies.',{exact:false})).toBeVisible();
  for(const id of ['sync-owner','sync-repo','sync-branch','sync-path','sync-token','sync-remember'])await expect(dialog.locator('#'+id)).toBeVisible();
  await dialog.locator('.close').click();
  expect(await readBook()).toBe(original);
  expect(errors).toEqual([]);
});
