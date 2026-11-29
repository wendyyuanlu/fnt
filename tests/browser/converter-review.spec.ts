import {expect,test} from '@playwright/test';

test('review-only phone, width controls and checked touch option preserve the current converter when changing the frame',async({page},info)=>{
  await page.goto('/tests/browser/converter-review.html?component=1');
  const frame=page.frameLocator('#review-frame');
  await expect(page.getByLabel('Mobile mode',{exact:true})).toBeChecked();
  await expect(page.getByLabel('Phone mockup',{exact:true})).toBeChecked();
  await expect(page.getByLabel('Touch interactions',{exact:true})).toBeChecked();
  await expect(page.getByLabel('Screen width pixels',{exact:true})).toBeHidden();
  await expect(frame.getByRole('textbox',{name:'Nutrition response',exact:true})).toBeVisible();
  await frame.getByRole('textbox',{name:'Nutrition response',exact:true}).fill('Keep this preview input');
  await page.screenshot({path:info.outputPath('review-phone.png'),fullPage:true});
  await page.getByLabel('Phone mockup',{exact:true}).uncheck();
  await expect(page.getByLabel('Screen width pixels',{exact:true})).toBeVisible();
  await page.getByLabel('Screen width pixels',{exact:true}).fill('520');
  await expect(page.getByLabel('Screen width slider',{exact:true})).toHaveValue('520');
  expect(await page.locator('#review-frame').evaluate((node:HTMLIFrameElement)=>node.contentWindow!.innerWidth)).toBe(520);
  await page.getByLabel('Screen width slider',{exact:true}).focus();await page.keyboard.press('Home');await page.keyboard.press('ArrowRight');
  await expect(page.getByLabel('Screen width pixels',{exact:true})).toHaveValue('281');
  await expect(frame.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue('Keep this preview input');
  await page.getByLabel('Phone mockup',{exact:true}).check();
  expect(await page.locator('#review-frame').evaluate((node:HTMLIFrameElement)=>node.contentWindow!.innerWidth)).toBe(412);
  await expect(frame.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue('Keep this preview input');
});
test('touch preview enables real shared touch sizing and mouse drag-to-scroll with touch events',async({page})=>{
  await page.goto('/tests/browser/converter-review.html?component=1');
  const frame=page.frameLocator('#review-frame');
  await expect(frame.getByRole('button',{name:'Process table',exact:true})).toBeVisible();
  expect(await frame.getByRole('button',{name:'Process table',exact:true}).evaluate(node=>node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(40);
  await frame.getByRole('combobox',{name:'Conversion mode',exact:true}).click();await frame.getByRole('option',{name:'New table',exact:true}).click();
  await frame.getByRole('textbox',{name:'Nutrition response',exact:true}).fill('Food,Calories,Protein,Fat,Carbs,Sugar,Sodium\nSoup,10,1,1,1,0,0');
  await frame.getByRole('button',{name:'Process table',exact:true}).click();
  const table=frame.locator('.nutrition-converter-table'),box=(await table.boundingBox())!;
  await table.evaluate(node=>{node.setAttribute('data-touch-count','0');node.addEventListener('touchstart',()=>node.setAttribute('data-touch-count',String(Number(node.getAttribute('data-touch-count'))+1)));});
  await page.mouse.move(box.x+box.width-20,box.y+box.height-8);await page.mouse.down();await page.mouse.move(box.x+20,box.y+box.height-8,{steps:8});await page.mouse.up();
  expect(await table.evaluate(node=>node.scrollLeft)).toBeGreaterThan(100);await expect(table).toHaveAttribute('data-touch-count','1');
  await page.getByLabel('Touch interactions',{exact:true}).uncheck();
  expect(await page.locator('#review-frame').evaluate((node:HTMLIFrameElement)=>node.contentDocument!.body.classList.contains('touch-input-device'))).toBe(false);
});
test('Fit to screen preserves phone CSS dimensions and all actual website headers in a short or narrow review window',async({page},info)=>{
  await page.goto('/tests/browser/converter-review.html');
  const frame=page.frameLocator('#review-frame');
  await expect(frame.getByRole('region',{name:'Nutrition table converter',exact:true})).toBeVisible();
  for(const viewport of [{width:700,height:650},{width:360,height:720}]){
    await page.setViewportSize(viewport);
    await page.getByRole('button',{name:'Fit to screen',exact:true}).click();
    const bounds=await page.evaluate(()=>{
      const screen=document.getElementById('review-screen')!.getBoundingClientRect(),stage=document.getElementById('review-stage')!.getBoundingClientRect();
      const frame=document.getElementById('review-frame') as HTMLIFrameElement;
      return{screen:{top:screen.top,bottom:screen.bottom,left:screen.left,right:screen.right},stage:{top:stage.top,bottom:stage.bottom,left:stage.left,right:stage.right},
        width:frame.contentWindow!.innerWidth,height:frame.contentWindow!.innerHeight};
    });
    expect(bounds.width).toBe(412);expect(bounds.height).toBe(788);
    expect(bounds.screen.top).toBeGreaterThanOrEqual(bounds.stage.top);expect(bounds.screen.bottom).toBeLessThanOrEqual(bounds.stage.bottom);
    expect(bounds.screen.left).toBeGreaterThanOrEqual(bounds.stage.left);expect(bounds.screen.right).toBeLessThanOrEqual(bounds.stage.right);
    const app=await frame.locator('.app-header').evaluate(node=>({top:node.getBoundingClientRect().top,bottom:node.getBoundingClientRect().bottom}));
    const header=await frame.locator('.meal-log-header').evaluate(node=>({top:node.getBoundingClientRect().top,bottom:node.getBoundingClientRect().bottom}));
    expect(app.top).toBeGreaterThanOrEqual(0);expect(header.top).toBeGreaterThanOrEqual(app.bottom-1);expect(header.bottom).toBeLessThan(bounds.height);
    await expect(frame.locator('.sheet-bar')).toBeVisible();
    const tabs=await frame.locator('.sheet-bar').evaluate(node=>({top:node.getBoundingClientRect().top,bottom:node.getBoundingClientRect().bottom}));
    const footer=await frame.locator('.nutrition-converter .capture-footer').evaluate(node=>node.getBoundingClientRect().bottom);
    expect(tabs.bottom).toBeLessThanOrEqual(bounds.height);expect(footer).toBeLessThanOrEqual(tabs.top+1);
    await page.screenshot({path:info.outputPath(`phone-fit-${viewport.width}x${viewport.height}.png`)});
  }
});
test('desktop mode opens the actual website and converter panel in a separate synthetic workbook',async({page},info)=>{
  await page.goto('/tests/browser/converter-review.html');
  await page.getByLabel('Desktop mode - full website',{exact:true}).check();
  const frame=page.frameLocator('#review-frame');
  await expect(page.getByLabel('Mobile mode',{exact:true})).not.toBeChecked();
  await expect(page.getByLabel('Phone mockup',{exact:true})).toBeDisabled();
  await expect(page.getByLabel('Screen width pixels',{exact:true})).toHaveValue('1280');
  await expect(frame.locator('.meal-log-panel')).toBeVisible();
  await expect(frame.getByRole('region',{name:'Nutrition table converter',exact:true})).toBeVisible();
  await expect(frame.locator('.grid')).toBeVisible();
  await expect(frame.locator('#save-state')).toContainText('Saved');
  await page.screenshot({path:info.outputPath('review-desktop-context.png'),fullPage:true});
  await page.getByLabel('Mobile mode',{exact:true}).check();
  await expect(page.getByLabel('Touch interactions',{exact:true})).toBeChecked();
  await expect(page.frameLocator('#review-frame').getByRole('textbox',{name:'Nutrition response',exact:true})).toBeVisible();
});
test('fixture uses the actual panel width and shared field focus, font and padding at desktop and touch widths',async({page,context},info)=>{
  const actual=await context.newPage(),samples:unknown[]=[];
  await page.goto('/tests/browser/converter-polish.html?embedded=1&touch=0');
  await actual.goto('/converter-desktop-review.html');
  await expect(actual.getByRole('region',{name:'Nutrition table converter',exact:true})).toBeVisible();
  for(const surface of [page,actual]){
    await surface.getByRole('combobox',{name:'Conversion mode',exact:true}).click();
    await surface.getByRole('option',{name:'New table',exact:true}).click();
    await surface.getByRole('textbox',{name:'Nutrition response',exact:true}).fill('Food,Calories,Protein,Fat,Carbs,Sugar,Sodium\nSoup,10,1,1,1,0,0');
    await surface.getByRole('button',{name:'Process table',exact:true}).click();
    await surface.locator('[data-convert-source-panel]>summary').click();
  }
  for(const touch of [false,true]){
    const viewport={width:touch?390:1365,height:touch?844:900};
    for(const surface of [page,actual]){
      await surface.setViewportSize(viewport);
      await surface.evaluate(touch=>{
        document.documentElement.classList.toggle('touch-input-device',touch);
        document.body.classList.toggle('touch-input-device',touch);
      },touch);
      expect(await surface.locator('.meal-log-panel').evaluate(node=>node.getBoundingClientRect().width)).toBe(Math.min(450,viewport.width));
    }
    for(const name of ['Nutrition response','Row 1 Dish Name']){
      const measurements=[];
      for(const surface of [page,actual]){
        const field=surface.getByRole('textbox',{name,exact:true});
        await field.focus();
        measurements.push(await field.evaluate(node=>{
          const style=getComputedStyle(node);
          return{font:style.fontFamily,size:style.fontSize,lineHeight:style.lineHeight,padding:style.padding,
            outline:style.outlineWidth,outlineOffset:style.outlineOffset,border:style.border,borderRadius:style.borderRadius,
            background:style.backgroundColor,boxShadow:style.boxShadow};
        }));
      }
      expect(measurements[0]).toEqual(measurements[1]);
      expect(measurements[0].outline).toBe('0px');expect(measurements[0].outlineOffset).toBe('0px');
      samples.push({touch,name,fixture:measurements[0],actual:measurements[1]});
    }
    await page.screenshot({path:info.outputPath(`shared-fields-${touch?'touch390':'desktop'}.png`)});
    await actual.screenshot({path:info.outputPath(`actual-fields-${touch?'touch390':'desktop'}.png`)});
  }
  await info.attach('shared-field-style-parity',{body:JSON.stringify(samples,null,2),contentType:'application/json'});
  await actual.close();
});
