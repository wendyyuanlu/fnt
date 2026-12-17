import {expect,test} from '@playwright/test';

declare global{
  interface Window{
    loadingWorkerEvents:{at:number;method:string;frame?:number}[];
    loadingBlockEnded:number;
  }
}

test.beforeEach(async({page})=>{
  await page.addInitScript(()=>{
    window.loadingWorkerEvents=[];
    const NativeWorker=Worker;
    window.Worker=class extends NativeWorker{
      constructor(url:string|URL,options?:WorkerOptions){
        super(url,options);
        this.addEventListener('message',event=>{
          const message=event.data;
          if(message.method)window.loadingWorkerEvents.push({at:performance.now(),method:message.method,frame:message.result?.event?.currentFrame});
        });
      }
    };
  });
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
  const animation=page.locator('canvas[data-loading-animation]');
  await expect(animation).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>window.loadingWorkerEvents.some(event=>event.method==='onRender'))).toBe(true);
  const box=(await animation.boundingBox())!,viewport=page.viewportSize()!;
  expect(Math.abs(box.x+box.width/2-viewport.width/2)).toBeLessThan(1);
  expect(Math.abs(box.y+box.height/2-viewport.height/2)).toBeLessThan(1);
  const surface=page.locator('[data-loading-workbook]');
  await expect(surface).toHaveCSS('background-color','rgb(228, 238, 216)');
  expect(await surface.boundingBox()).toEqual({x:0,y:0,width:viewport.width,height:viewport.height});
  await expect(page.getByText('Opening your local workbook...',{exact:true})).toHaveCount(0);
  await page.evaluate(()=>{Reflect.get(window,'stopLoading')();Reflect.get(window,'stopLoading')();});
  await expect.poll(()=>page.evaluate(()=>window.loadingWorkerEvents.some(event=>event.method==='onDestroy'))).toBe(true);
  await page.evaluate(()=>document.querySelector('#app')!.replaceChildren());
  await expect(page.locator('html')).toHaveCSS('background-color','rgb(246, 247, 242)');
});

test('reduced motion shows a stationary first frame and asset failure remains explicit',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/startup-loading-fixture');
  const canvas=page.locator('canvas[data-loading-animation]');
  await expect.poll(()=>page.evaluate(()=>window.loadingWorkerEvents.some(event=>event.method==='onLoad'))).toBe(true);
  const first=await canvas.screenshot();
  await page.waitForTimeout(300);
  expect(await canvas.screenshot()).toEqual(first);
  await page.route('**/src/curled.json*',route=>route.abort());
  await page.reload();
  await expect(page.getByText('Opening your local workbook...',{exact:true})).toBeVisible();
});

test('worker continues actually rendering while the application main thread is blocked',async({page})=>{
  await page.goto('/startup-loading-fixture');
  await expect.poll(()=>page.evaluate(()=>window.loadingWorkerEvents.filter(event=>event.method==='onRender').length)).toBeGreaterThan(5);
  await page.evaluate(()=>{
    window.loadingWorkerEvents=[];
    const start=performance.now();while(performance.now()-start<800){}
    window.loadingBlockEnded=performance.now();
  });
  await expect.poll(()=>page.evaluate(()=>window.loadingWorkerEvents.filter(event=>event.method==='onRender'&&event.at>=window.loadingBlockEnded).length)).toBeGreaterThan(20);
  const queued=await page.evaluate(()=>window.loadingWorkerEvents.filter(event=>event.method==='onRender'&&event.at>=window.loadingBlockEnded&&event.at<window.loadingBlockEnded+100));
  expect(queued.length).toBeGreaterThan(20);
  expect(queued.at(-1)!.frame!-queued[0].frame!).toBeGreaterThan(30);
});

test('browsers without OffscreenCanvas retain the existing SVG animation',async({page})=>{
  await page.addInitScript(()=>{Reflect.deleteProperty(window,'OffscreenCanvas');});
  await page.goto('/startup-loading-fixture');
  await expect(page.locator('[data-loading-animation] svg > g image')).toHaveCount(2);
  await page.evaluate(()=>Reflect.get(window,'stopLoading')());
  await expect(page.locator('[data-loading-animation] svg')).toHaveCount(0);
});
