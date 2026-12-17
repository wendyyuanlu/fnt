import {expect,test} from '@playwright/test';

test.beforeEach(async({page})=>{
  await page.route('**/startup-loading-fixture',route=>route.fulfill({contentType:'text/html',body:`
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <div id="app"></div>
    <script type="module">
      import '/src/style.css';
      import {mountStartupLoading} from '/src/startup-loading.ts';
      window.stopLoading=mountStartupLoading(document.querySelector('#app'));
    </script>`}));
});

test('supplied animation is viewport-centered and removed on cleanup',async({page})=>{
  await page.goto('/startup-loading-fixture');
  const animation=page.locator('[data-loading-animation] svg');
  await expect(animation).toBeVisible();
  await expect(animation.locator(':scope > g image')).toHaveCount(2);
  const box=(await animation.boundingBox())!,viewport=page.viewportSize()!;
  expect(Math.abs(box.x+box.width/2-viewport.width/2)).toBeLessThan(1);
  expect(Math.abs(box.y+box.height/2-viewport.height/2)).toBeLessThan(1);
  await expect(page.getByText('Opening your local workbook...',{exact:true})).toHaveCount(0);
  await page.evaluate(()=>{Reflect.get(window,'stopLoading')();Reflect.get(window,'stopLoading')();});
  await expect(animation).toHaveCount(0);
});

test('reduced motion shows a stationary first frame and asset failure remains explicit',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/startup-loading-fixture');
  const svg=page.locator('[data-loading-animation] svg');
  await expect(svg).toBeVisible();
  const first=await svg.innerHTML();
  await page.waitForTimeout(300);
  expect(await svg.innerHTML()).toBe(first);
  await page.route('**/src/curled.json*',route=>route.abort());
  await page.reload();
  await expect(page.getByText('Opening your local workbook...',{exact:true})).toBeVisible();
});
