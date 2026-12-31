import {expect,test,type Page} from '@playwright/test';

for(const peerChange of [false,true])test(`Meals Notes retains rejected ${peerChange?'concurrent composition':'host write'} text through refresh and guards leaving`,async({page})=>{
  await page.goto('/tests/browser/converter-polish.html');
  const result=await page.evaluate(async peerChange=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
    const {Engine}=await load('formula') as typeof import('../../src/formula');
    const {ensureNutritionFlow,newNutritionBatch,appendSelectedNutritionMeals}=await load('food-capture') as typeof import('../../src/food-capture');
    const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const fixture='/tests/fixtures/meals-formula-update.ts';
    const {mealFormulaFixture}=await import(/* @vite-ignore */fixture) as typeof import('../fixtures/meals-formula-update');
    const f=mealFormulaFixture(),state=ensureNutritionFlow(f.book,'meals');
    state.builder=newNutritionBatch(f.book,[],'{{INPUT_JSON}}',undefined,'meals');
    appendSelectedNutritionMeals(f.book,state.builder,{sheet:f.sheet.id,table:f.meals.id,rows:[f.meals.rows[1]]});
    const batch=state.builder,item=batch.items[0];
    if(item.kind!=='meal')throw Error('Missing selected Meals fixture.');
    item.calculationNotes='Original notes';
    let version=1,converter=newConverterState(batch.id);
    const errors:string[]=[],unsupported=()=>{throw Error('Unexpected rejected Notes action.');};
    const panel=mountNutritionPanel({
      flow:'meals',book:()=>f.book,engine:()=>new Engine(f.book),sourceVersion:()=>version,
      converter:{flow:'meals',book:()=>f.book,state:()=>converter,stage:next=>{converter=structuredClone(next);},change:async next=>{converter=structuredClone(next);},apply:async()=>{unsupported();},error:error=>errors.push(String(error))},
      write:(_label,_paths,change)=>{if(!peerChange)return false;change();version++;return true;},
      days:()=>false,checkNew:unsupported,generate:async()=>{unsupported();},flush:async()=>{},reset:unsupported,back:unsupported,close:unsupported,
      exportNames:unsupported,importNames:async()=>{unsupported();},versions:unsupported,saveNames:async()=>{unsupported();},error:error=>errors.push(String(error)),
    });
    document.body.replaceChildren(panel.element);panel.refresh();
    try{
      const input=panel.element.querySelector<HTMLTextAreaElement>('[data-field="calculationNotes"]');
      if(!input)throw Error('Missing rendered Meals Notes.');
      input.closest('details')!.open=true;input.focus();
      input.dispatchEvent(peerChange?new CompositionEvent('compositionstart',{bubbles:true}):new InputEvent('beforeinput',{bubbles:true,cancelable:true,inputType:'insertText'}));
      input.value='Retained local notes';
      if(peerChange){
        input.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true,inputType:'insertCompositionText'}));
        item.calculationNotes='Newer peer notes';
        appendSelectedNutritionMeals(f.book,batch,{sheet:f.sheet.id,table:f.meals.id,rows:[f.meals.rows[2]]});
        version++;panel.refresh();
        input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:'Retained local notes'}));
      }else input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));
      panel.refresh();input.blur();panel.refresh();
      const retained={connected:input.isConnected,value:input.value,model:item.calculationNotes,canLeave:panel.prepareToLeave()};
      const unload=new Event('beforeunload',{cancelable:true});window.dispatchEvent(unload);
      input.value='Original notes';
      input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'historyUndo'}));panel.refresh();
      const restored=panel.element.querySelector<HTMLTextAreaElement>('[data-field="calculationNotes"]')?.value;
      let rechecked:boolean|null=null;
      if(peerChange){
        const selector=`[data-nutrition-item="${item.id}"] [data-field="selected"]`;
        panel.element.querySelector<HTMLInputElement>(selector)!.click();panel.refresh();
        const unchecked=panel.element.querySelector<HTMLInputElement>(selector);
        const retainedUnchecked=!!unchecked&&!unchecked.checked;
        unchecked?.click();panel.refresh();
        rechecked=retainedUnchecked&&!!panel.element.querySelector<HTMLInputElement>(selector)?.checked;
      }
      return{retained,unloadBlocked:unload.defaultPrevented,canLeaveAfterUndo:panel.prepareToLeave(),
        restored,model:item.calculationNotes,rechecked,errors};
    }finally{panel.dispose();panel.element.remove();}
  },peerChange);
  expect(result.retained).toEqual({connected:true,value:'Retained local notes',model:peerChange?'Newer peer notes':'Original notes',canLeave:false});
  expect(result.unloadBlocked).toBe(true);
  expect(result.canLeaveAfterUndo).toBe(true);
  expect(result.restored).toBe(peerChange?'Newer peer notes':'Original notes');
  expect(result.model).toBe(peerChange?'Newer peer notes':'Original notes');
  expect(result.rechecked).toBe(peerChange?true:null);
  expect(result.errors.some(error=>error.includes('unsaved Meals notes'))).toBe(true);
});

async function seedNutritionEligibility(page:Page,baseURL:string|undefined,legacyComplete=false,photoNotes?:string){
  if(!baseURL)throw Error('Use an explicit disposable fixture origin.');
  const origin=new URL(baseURL).origin;
  await page.addInitScript(()=>{
    const prototype=Object.getPrototypeOf(navigator),descriptor=Object.getOwnPropertyDescriptor(prototype,'serviceWorker');
    if(!descriptor?.configurable||!Reflect.deleteProperty(prototype,'serviceWorker'))throw Error('Could not establish the no-Service-Worker fixture.');
  });
  await page.route('**/*',route=>{
    const request=route.request(),url=new URL(request.url());
    return request.method()==='GET'&&url.origin===origin&&!url.pathname.includes('testing-workbook')?route.continue():route.abort();
  });
  await page.routeWebSocket('**/*',socket=>socket.close());
  await page.goto('/tests/browser/converter-polish.html');
  await page.evaluate(async({legacyComplete,photoNotes})=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {Store}=await load('storage') as typeof import('../../src/storage');
    const {setInput}=await load('model') as typeof import('../../src/model');
    const {addDraftFood,ensureIngredientFields,newNutritionBatch,nutrients}=await load('food-capture') as typeof import('../../src/food-capture');
    const fixture='/tests/converter-polish-fixture.ts';
    const {syntheticConverterBook}=await import(/* @vite-ignore */fixture) as typeof import('../converter-polish-fixture');
    const book=syntheticConverterBook(true),sheet=book.sheets[0],table=book.tables.find(table=>table.sheet===sheet.id)!;
    const put=(row:number,column:number,value:string)=>setInput(book,sheet,sheet.rows[row].id,sheet.columns[column].id,value);
    put(2,3,"'Complete historical Logged");
    for(let index=0;index<nutrients.length;index++)put(2,index+4,'0');
    table.rows.push(sheet.rows[3].id,sheet.rows[4].id);
    put(3,0,'45001');put(3,1,'x');put(3,2,'TRUE');put(4,3,"'Current sodium missing");
    for(let index=0;index<nutrients.length-1;index++)put(4,index+4,'0');
    const complete=addDraftFood(book,45000);
    complete.values={food:'Complete historical Draft',calories:'0',protein:'0',fat:'0',carbs:'0',sugar:'0',sodium:'0'};
    if(!legacyComplete)for(let index=0;index<31;index++)addDraftFood(book,45000).values={...complete.values,food:'Complete historical Draft '+index};
    if(legacyComplete){put(4,3,"'Second complete Logged");put(4,9,'0');}
    if(photoNotes!==undefined){
      const food=addDraftFood(book,45001);
      food.values={food:'Photo reference food',notes:photoNotes};
      food.photos=Array.from({length:9},()=>crypto.randomUUID());
      book.foodCapture!.photos.push(...food.photos.map((id,index)=>({id,date:45001,name:`Photo reference ${index+1}.png`,mime:'image/png',bytes:1,digest:'0'.repeat(64)})));
    }
    ensureIngredientFields(book);
    book.foodCapture!.builder=newNutritionBatch(book,legacyComplete?[45000,45001]:[45001],'Synthetic eligibility prompt');
    book.foodCapture!.builder!.generated=false;
    if(legacyComplete){
      for(const item of book.foodCapture!.builder!.items)if(item.name.startsWith('Complete historical')||item.name==='Second complete Logged')item.selected=true;
    }
    const store=await Store.open();
    try{
      if(await store.load())throw Error('Refusing to overwrite an existing fixture workbook.');
      await store.save(book,0,'Disposable nutrition eligibility fixture');
      sessionStorage.setItem('fnt-current-sheet',sheet.id);
    }finally{store.close();}
  },{legacyComplete,photoNotes});
  await page.goto('/');
  await page.locator('.grid').waitFor({timeout:30_000});
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
}

for(const notes of ['', 'Retain these food notes'])test(`photo reference note stacks directly under nutrition status ${notes?'with':'without'} food notes`,async({page,baseURL},info)=>{
  await seedNutritionEligibility(page,baseURL,false,notes);
  await page.getByRole('button',{name:'Get nutrition',exact:true}).click();
  const panel=page.locator('[data-nutrition-flow="master"]');
  const card=panel.locator('[data-nutrition-item]').filter({has:page.locator('[data-name]',{hasText:'Photo reference food'})});
  const status=card.locator('[data-nutrition-status]');
  const photos=card.locator('p.muted').filter({hasText:'photo reference(s)'});
  await expect(status).toHaveText('Missing calories, protein, fat, carbs, sugar, sodium');
  await expect(photos).toHaveText('9 photo reference(s); attach photos manually.');
  await card.scrollIntoViewIfNeeded();
  const layout=await card.evaluate(card=>{
    const status=card.querySelector<HTMLElement>('[data-nutrition-status]')!;
    const photos=[...card.querySelectorAll<HTMLElement>('p.muted')].find(p=>p.textContent?.includes('photo reference(s)'))!;
    const a=status.getBoundingClientRect(),b=photos.getBoundingClientRect(),style=getComputedStyle(photos);
    return{leftOffset:b.left-a.left,gap:b.top-a.bottom,adjacent:status.nextElementSibling===photos,marginTop:style.marginTop,marginBottom:style.marginBottom,overflow:card.scrollWidth-card.clientWidth};
  });
  await info.attach('photo-note-layout',{body:JSON.stringify(layout),contentType:'application/json'});
  await page.screenshot({path:info.outputPath('photo-note-product.png'),fullPage:false});
  expect(layout.leftOffset).toBe(0);
  expect(layout.gap).toBeGreaterThanOrEqual(0);
  expect(layout.gap).toBeLessThanOrEqual(1);
  expect(layout.adjacent).toBe(true);
  expect(layout.marginTop).toBe('0px');
  expect(layout.marginBottom).toBe('0px');
  expect(layout.overflow).toBe(0);
  const selected=card.locator('[data-field="selected"]');
  await selected.uncheck();await expect(selected).not.toBeChecked();
  await selected.check();await expect(selected).toBeChecked();
  if(notes)await expect(card.locator('[data-notes]')).toHaveText(notes);
});

test('all-days historical completeness uses the actual Master panel without resetting captured choices',async({page,baseURL},info)=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await seedNutritionEligibility(page,baseURL);
  await page.getByRole('button',{name:'Get nutrition',exact:true}).click();
  const panel=page.locator('[data-nutrition-flow="master"]');
  await expect(panel).toBeVisible();
  await panel.locator('[data-day-picker]').click();
  await page.getByRole('button',{name:'All available days',exact:true}).click();
  await panel.locator('[data-day-picker]').click();
  await page.screenshot({path:info.outputPath('all-days-product.png'),fullPage:false});
  await expect(panel.locator('[data-name]',{hasText:'Complete historical'})).toHaveCount(0);
  await expect(panel.locator('[data-name]',{hasText:'Current sodium missing'})).toHaveCount(1);
  await expect(panel.locator('[data-name]',{hasText:'Synthetic soup'})).toHaveCount(1);
  await expect(panel.locator('[data-nutrition-group="draft"] > summary [data-group-count]')).toHaveText('1');
  await expect(panel.locator('[data-nutrition-group="logged"] > summary [data-group-count]')).toHaveText('1');
  await expect(panel.locator('.find-pagination')).toHaveCount(0);
  const all=panel.getByRole('checkbox',{name:'Select all nutrition items',exact:true});
  await expect(all).toBeChecked();
  await all.uncheck();
  await expect(panel.locator('[data-nutrition-item]')).toHaveCount(2);
  await expect(panel.locator('[data-field="selected"]:checked')).toHaveCount(0);
  await all.check();
  await expect(panel.locator('[data-field="selected"]:checked')).toHaveCount(2);
  await panel.getByRole('button',{name:'Close nutrition',exact:true}).click();
  await expect(panel).toHaveCount(0);
  await page.getByRole('button',{name:'Get nutrition',exact:true}).click();
  await expect(page.locator('[data-nutrition-flow="master"] [data-name]',{hasText:'Complete historical'})).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Master panel close retains immediate builder and converter edits across reopening',async({page,baseURL})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await seedNutritionEligibility(page,baseURL);
  for(let cycle=0;cycle<2;cycle++){
    await page.getByRole('button',{name:'Get nutrition',exact:true}).click();
    const panel=page.locator('[data-nutrition-flow="master"]');
    await expect(panel).toBeVisible();
    const disclosure=panel.locator('[data-freeform]');
    if(!await disclosure.evaluate(node=>(node as HTMLDetailsElement).open))await disclosure.locator('summary').click();
    await panel.getByRole('textbox',{name:'Freeform Ingredients',exact:true}).fill('Preserved synthetic reference '+cycle);
    await panel.getByRole('button',{name:'Close nutrition',exact:true}).click();
    await expect(panel).toHaveCount(0);
    await page.getByRole('button',{name:'Get nutrition',exact:true}).click();
    await expect(panel.getByRole('textbox',{name:'Freeform Ingredients',exact:true})).toHaveValue('Preserved synthetic reference '+cycle);
    await panel.locator('[data-workflow="converter"]').click();
    const response='Dish Name,Calories (kcal)\nPreserved synthetic import '+cycle+',10';
    await panel.getByRole('textbox',{name:'Nutrition response',exact:true}).fill(response);
    await panel.getByRole('button',{name:'Close nutrition',exact:true}).click();
    await expect(panel).toHaveCount(0);
    await page.getByRole('button',{name:'Import table',exact:true}).click();
    await expect(panel.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue(response);
    await panel.getByRole('button',{name:'Close nutrition',exact:true}).click();
    await expect(panel).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test('all-days historical retained complete choices keep keyboard focus when deselected',async({page,baseURL})=>{
  await seedNutritionEligibility(page,baseURL,true);
  await page.getByRole('button',{name:'Get nutrition',exact:true}).click();
  const panel=page.locator('[data-nutrition-flow="master"]');
  await panel.locator('[data-day-picker]').click();
  await page.getByRole('button',{name:'All',exact:true}).click();
  await page.getByRole('button',{name:'All available days',exact:true}).click();
  await panel.locator('[data-day-picker]').click();
  for(const kind of ['logged','draft']){
    const name='Complete historical '+(kind==='logged'?'Logged':'Draft');
    const input=panel.getByRole('checkbox',{name,exact:true});
    await expect(input).toBeChecked();
    await input.focus();await input.press('Space');
    await expect(panel.getByRole('checkbox',{name,exact:true})).toHaveCount(0);
    await expect(panel.locator(`[data-select-group="${kind}"]`)).toBeFocused();
    await expect(panel.locator(`[data-select-group="${kind}"]`)).toBeChecked();
  }
  const last=panel.getByRole('checkbox',{name:'Second complete Logged',exact:true});
  await last.focus();await last.press('Space');
  await expect(panel.locator('[data-item-section="logged"] [data-nutrition-item]')).toHaveCount(0);
  await expect(panel.locator('[data-select-group="logged"]')).toBeDisabled();
  await expect(panel.locator('[data-nutrition-group="logged"] > summary')).toBeFocused();
});

test('Master panel close releases its busy state and reports a transient render failure',async({page})=>{
  await page.goto('/tests/browser/converter-polish.html');
  await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
    const {Engine}=await load('formula') as typeof import('../../src/formula');
    const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const fixture='/tests/converter-polish-fixture.ts';
    const {syntheticConverterBook}=await import(/* @vite-ignore */fixture) as typeof import('../converter-polish-fixture');
    const book=syntheticConverterBook(),state=newConverterState(book.foodCapture!.builder!.id);
    const errors:string[]=[],unsupported=()=>{throw Error('Unexpected close recovery fixture action.');};
    let fail=false,closed=0,flushed=0,hold=false,release:(()=>void)|undefined;
    const panel=mountNutritionPanel({
      book:()=>{if(fail){fail=false;throw Error('Injected transient read failure');}return book;},
      engine:()=>new Engine(book),sourceVersion:()=>1,
      converter:{book:()=>book,state:()=>state,stage:unsupported,change:async()=>unsupported(),apply:async()=>unsupported(),error:error=>errors.push(String(error))},
      write:(_label,_paths,change)=>{change();return true;},days:()=>false,checkNew:unsupported,
      generate:async()=>unsupported(),flush:async()=>{flushed++;if(hold){hold=false;await new Promise<void>(resolve=>{release=resolve;});}},reset:unsupported,back:unsupported,close:()=>{closed++;},
      exportNames:unsupported,importNames:async()=>unsupported(),versions:unsupported,saveNames:async()=>unsupported(),error:error=>errors.push(String(error)),
    });
    document.body.replaceChildren(panel.element);panel.refresh();
    Object.defineProperty(window,'closeRecoveryFixture',{value:(action:boolean|'hold'|'deactivate'|'dispose'|'release'=false)=>{
      if(action===true)fail=true;
      else if(action==='hold')hold=true;
      else if(action==='deactivate')panel.deactivate();
      else if(action==='dispose')panel.dispose();
      else if(action==='release'){if(!release)throw Error('Missing fixture save barrier.');const finish=release;release=undefined;finish();}
      return{errors:[...errors],closed,flushed,inert:panel.element.inert};
    }});
  });
  const read=(action:boolean|'hold'|'deactivate'|'dispose'|'release'=false)=>page.evaluate(action=>{
    const run=Reflect.get(window,'closeRecoveryFixture');
    if(typeof run!=='function')throw Error('Missing close recovery fixture.');
    return run(action) as {errors:string[];closed:number;flushed:number;inert:boolean};
  },action);
  await read(true);
  await page.getByRole('button',{name:'Close nutrition',exact:true}).click();
  await expect.poll(async()=>(await read()).inert).toBe(false);
  expect((await read()).errors).toEqual(['Error: Injected transient read failure']);
  expect((await read()).closed).toBe(0);
  expect((await read()).flushed).toBe(0);
  await page.getByRole('button',{name:'Close nutrition',exact:true}).click();
  await expect.poll(async()=>(await read()).closed).toBe(1);
  expect((await read()).flushed).toBe(1);
  for(const boundary of ['deactivate','dispose'] as const){
    const before=await read();
    await read('hold');
    await page.getByRole('button',{name:'Close nutrition',exact:true}).click();
    await expect.poll(async()=>(await read()).flushed).toBe(before.flushed+1);
    await read(boundary);await read('release');
    await expect.poll(async()=>(await read()).inert).toBe(false);
    expect((await read()).closed).toBe(1);
    expect((await read()).errors).toHaveLength(before.errors.length+1);
    expect((await read()).errors.at(-1)).toContain('The nutrition panel changed while preparing its inputs');
  }
});

for(const flow of ['master','ingredients','meals'] as const){
  test(`native ${flow} freeform toggles survive refresh before persistence and honor model restore`,async({page})=>{
    await page.goto('/tests/browser/converter-polish.html');
    await page.evaluate(async flow=>{
      const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
      const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
      const {Engine}=await load('formula') as typeof import('../../src/formula');
      const {ensureNutritionFlow,newNutritionBatch,nutritionFlow}=await load('food-capture') as typeof import('../../src/food-capture');
      const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
      const {capturePatch,applyUndo}=await load('undo-history') as typeof import('../../src/undo-history');
      const fixturePath='/tests/converter-polish-fixture.ts';
      const {syntheticConverterBook}=await import(/* @vite-ignore */fixturePath) as typeof import('../converter-polish-fixture');
      let book=syntheticConverterBook(),version=1,closeOnOpen=false,immediateClose:boolean|undefined;
      const errors:string[]=[],undos:ReturnType<typeof capturePatch>[]=[],batch=newNutritionBatch(book,[],'Disclosure fixture',new Engine(book),flow);
      ensureNutritionFlow(book,flow).builder=batch;
      delete ensureNutritionFlow(book,flow).freeform;
      const state=newConverterState(batch.id),unsupported=()=>{throw Error('Unexpected disclosure fixture action.');};
      const panel=mountNutritionPanel({
        flow,book:()=>book,engine:()=>new Engine(book),sourceVersion:()=>version,
        converter:{flow,book:()=>book,state:()=>state,stage:unsupported,change:async()=>unsupported(),apply:async()=>unsupported(),error:error=>errors.push(String(error))},
        write:(_label,paths,change)=>{const before=capturePatch(book,paths);change();undos.push(before);version++;book.revision++;return true;},
        days:()=>false,checkNew:unsupported,generate:async()=>unsupported(),flush:async()=>{},reset:unsupported,back:unsupported,close:unsupported,
        exportNames:unsupported,importNames:async()=>unsupported(),versions:unsupported,saveNames:async()=>unsupported(),error:error=>errors.push(String(error)),
      });
      document.body.replaceChildren(panel.element);panel.refresh();
      const details=panel.element.querySelector<HTMLDetailsElement>('[data-freeform]')!;
      const summary=details.querySelector('summary')!;
      const read=()=>({open:details.open,storedOpen:nutritionFlow(book,flow)?.freeform?.open,
        text:nutritionFlow(book,flow)?.freeform?.ingredients.lines.map(line=>line.text).join('\n'),
        immediateClose,errors:[...errors]});
      details.addEventListener('toggle',()=>{
        if(closeOnOpen&&details.open){
          closeOnOpen=false;summary.click();panel.refresh();immediateClose=details.open;
        }
      });
      Object.defineProperty(window,'nativeDisclosureFixture',{value:(action:string)=>{
        if(action==='open-and-type'){
          summary.click();
          const input=details.querySelector<HTMLTextAreaElement>('[data-freeform-lines="ingredients"]')!;
          input.value='Rapid label reference';
          input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText'}));
          panel.refresh();
        }else if(action==='toggle-refresh'){
          summary.click();panel.refresh();
        }else if(action==='immediate-close'){
          closeOnOpen=true;summary.click();panel.refresh();
        }else if(action==='model-open'||action==='model-close'){
          const raw=nutritionFlow(book,flow)?.freeform;if(!raw)throw Error('Missing saved freeform inputs.');
          raw.open=action==='model-open';version++;book.revision++;panel.refresh();
        }else if(action==='undo-disclosure'){
          const previous=undos.pop();if(!previous)throw Error('Missing disclosure Undo history.');
          book=applyUndo(book,previous).book;version++;panel.refresh();
        }else if(action==='restore-during-native-close'){
          summary.click();book=structuredClone(book);version++;panel.refresh();
        }else if(action==='reset-during-native-open'){
          summary.click();delete ensureNutritionFlow(book,flow).freeform;version++;book.revision++;panel.refresh();
        }else if(action!=='read')throw Error('Unknown disclosure fixture action.');
        return read();
      }});
    },flow);
    const run=(action:string)=>page.evaluate(action=>{
      const fixture=Reflect.get(window,'nativeDisclosureFixture');
      if(typeof fixture!=='function')throw Error('Missing native disclosure fixture.');
      return fixture(action) as {open:boolean;storedOpen?:boolean;text?:string;immediateClose?:boolean;errors:string[]};
    },action);
    const opened=await run('open-and-type');
    expect(opened.open).toBe(true);
    expect(opened.storedOpen).toBe(false);
    expect(opened.text).toBe('Rapid label reference');
    await expect.poll(async()=>(await run('read')).storedOpen).toBe(true);
    expect((await run('toggle-refresh')).open).toBe(false);
    await expect.poll(async()=>(await run('read')).storedOpen).toBe(false);
    expect((await run('undo-disclosure')).open).toBe(true);
    expect((await run('read')).storedOpen).toBe(true);
    expect((await run('model-close')).open).toBe(false);
    expect((await run('immediate-close')).open).toBe(true);
    await expect.poll(async()=>(await run('read')).immediateClose).toBe(false);
    await expect.poll(async()=>(await run('read')).storedOpen).toBe(false);
    expect((await run('model-open')).open).toBe(true);
    await expect.poll(async()=>(await run('read')).storedOpen).toBe(true);
    expect((await run('restore-during-native-close')).open).toBe(true);
    expect((await run('model-close')).open).toBe(false);
    const reset=await run('reset-during-native-open');
    expect(reset.open).toBe(false);
    expect(reset.storedOpen).toBeUndefined();
    expect((await run('read')).errors).toEqual([]);
  });
}

for(const action of ['create','update'] as const){
  test(`legacy Text library ${action} does not silently opt into the updated-client requirement`,async({page})=>{
    await page.goto('/tests/browser/converter-polish.html');
    await page.evaluate(async()=>{
      const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
      const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
      const {Engine}=await load('formula') as typeof import('../../src/formula');
      const {nutritionFlow,recordNutritionTemplateSelection}=await load('food-capture') as typeof import('../../src/food-capture');
      const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
      const fixturePath='/tests/converter-polish-fixture.ts';
      const {syntheticConverterBook}=await import(/* @vite-ignore */fixturePath) as typeof import('../converter-polish-fixture');
      const book=syntheticConverterBook(),batch=book.foodCapture!.builder!,errors:string[]=[];
      batch.generated=false;batch.template='Edited legacy Text template';
      const config={owner:'fixture',repo:'fnt-data',branch:'fixture',path:'fixture.json'};
      book.foodCapture!.templateSelection={kind:'saved',id:'legacy-text',sha:'a'.repeat(40),owner:config.owner,repo:config.repo,branch:config.branch};
      let version=1,confirmations=0,saves=0;
      const source={config,path:'nutrition-templates.json',sha:'a'.repeat(40),file:{format:'fnt-nutrition-templates' as const,version:1 as const,templates:[{id:'legacy-text',name:'Legacy Text',text:'Original legacy Text template'}]}};
      const unsupported=()=>{throw Error('Unexpected legacy template fixture action.');};
      const state=newConverterState(batch.id);
      const panel=mountNutritionPanel({
        book:()=>book,engine:()=>new Engine(book),sourceVersion:()=>version,
        confirmPresetUpgrade:()=>{confirmations++;throw Error('Ordinary legacy library saving must not require a preset upgrade.');},
        converter:{book:()=>book,state:()=>state,stage:unsupported,change:async()=>unsupported(),apply:async()=>unsupported(),error:error=>errors.push(String(error))},
        templates:{defaultTemplate:'Text default fixture',
          selection:{get:()=>nutritionFlow(book)?.templateSelection,choose:unsupported,record:selection=>{recordNutritionTemplateSelection(book,'master',selection);version++;return true;}},
          name:(_initial,accept)=>accept('Saved legacy Text'),load:async()=>structuredClone(source),
          save:async(current,change,assertCurrent)=>{
            assertCurrent();saves++;
            const id=change.id??'new-legacy-text',entry={id,name:change.name,text:change.text};
            const templates=change.id?current.file.templates.map(item=>item.id===id?entry:item):[...current.file.templates,entry];
            return{source:{...current,sha:'b'.repeat(40),file:{...current.file,templates}},id,previousSha:current.sha,commit:'c'.repeat(40)};
          }},
        write:(_label,_paths,change)=>{change();version++;return true;},
        days:()=>false,checkNew:unsupported,generate:async()=>unsupported(),flush:async()=>{},reset:unsupported,back:unsupported,close:unsupported,
        exportNames:unsupported,importNames:async()=>unsupported(),versions:unsupported,saveNames:async()=>unsupported(),error:error=>errors.push(String(error)),
      });
      document.body.replaceChildren(panel.element);panel.refresh();
      Object.defineProperty(window,'readLegacyTemplateFixture',{value:()=>({selection:nutritionFlow(book)!.templateSelection,confirmations,saves,errors:[...errors],template:batch.template})});
    });
    await page.getByText('Edit prompt template',{exact:true}).click();
    await page.getByRole('button',{name:'Load saved templates',exact:true}).click();
    await expect(page.getByRole('button',{name:'Reload saved templates',exact:true})).toBeVisible();
    await page.getByRole('button',{name:action==='create'?'Save as new template':'Save changes to selected template',exact:true}).click();
    const read=()=>page.evaluate(()=>{
      const fn=Reflect.get(window,'readLegacyTemplateFixture');
      if(typeof fn!=='function')throw Error('Missing legacy template fixture.');
      return fn() as {selection:Record<string,unknown>;confirmations:number;saves:number;errors:string[];template:string};
    });
    await expect.poll(async()=>(await read()).selection.sha).toBe('b'.repeat(40));
    const saved=await read();
    expect(saved.saves).toBe(1);expect(saved.confirmations).toBe(0);expect(saved.errors).toEqual([]);
    expect(Object.keys(saved.selection).sort()).toEqual(['branch','id','kind','owner','repo','sha']);
    expect(saved.selection.id).toBe(action==='create'?'new-legacy-text':'legacy-text');
    expect(saved.template).toBe('Edited legacy Text template');
  });
}

test('Text and Photo presets reuse the dropdown input before Copy and preserve the saved Text library',async({page},info)=>{
  await page.goto('/tests/browser/converter-polish.html');
  await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
    const {Engine}=await load('formula') as typeof import('../../src/formula');
    const {chooseNutritionTemplate,nutritionFlow}=await load('food-capture') as typeof import('../../src/food-capture');
    const {mountDropdownField}=await load('dropdown-ui') as typeof import('../../src/dropdown-ui');
    const {prepareNutritionRequest}=await load('nutrition-requests') as typeof import('../../src/nutrition-requests');
    const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const fixturePath='/tests/converter-polish-fixture.ts';
    const {syntheticConverterBook}=await import(/* @vite-ignore */fixturePath) as typeof import('../converter-polish-fixture');
    const book=syntheticConverterBook(),batch=book.foodCapture!.builder!,errors:string[]=[];
    for(const item of batch.items)item.selected=false;
    let version=1,generatedCalls=0,upgradeConfirmations=0,state=newConverterState(batch.id);
    const library={format:'fnt-nutrition-templates' as const,version:1 as const,templates:[{id:'custom-text',name:'Saved custom Text',text:'My retained custom Text template'}]};
    const originalLibrary=JSON.stringify(library),unsupported=()=>{throw Error('Unexpected preset-fixture action.');};
    const panel=mountNutritionPanel({
      book:()=>book,engine:()=>new Engine(book),sourceVersion:()=>version,
      confirmPresetUpgrade:accept=>{upgradeConfirmations++;accept();},
      converter:{book:()=>book,state:()=>state,stage:next=>{state=structuredClone(next);},change:async next=>{state=structuredClone(next);},apply:async()=>{unsupported();},error:error=>errors.push(String(error))},
      templates:{defaultTemplate:'Text default fixture',selection:{get:()=>nutritionFlow(book)?.templateSelection,choose:(selection,text)=>{chooseNutritionTemplate(book,'master',selection,text);version++;return true;},record:unsupported},
        name:unsupported,save:async()=>unsupported(),
        load:async()=>({config:{owner:'fixture',repo:'fnt-data',branch:'fixture',path:'fixture.json'},path:'nutrition-templates.json',sha:'1'.repeat(40),file:structuredClone(library)})},
      write:(_label,_paths,change)=>{change();version++;return true;},
      days:()=>false,checkNew:unsupported,generate:async()=>{
        const prepared=await prepareNutritionRequest(book,'master',{currentYear:2026});
        book.foodCapture=prepared.foodCapture;state=book.foodCapture.converter!;version++;generatedCalls++;
      },flush:async()=>{},reset:unsupported,back:unsupported,close:unsupported,
      exportNames:unsupported,importNames:async()=>{unsupported();},versions:unsupported,saveNames:async()=>{unsupported();},error:error=>errors.push(String(error)),
    });
    document.body.replaceChildren(panel.element);panel.refresh();
    Object.defineProperty(window,'comparePresetPresentation',{value:()=>{
      const input=panel.element.querySelector<HTMLInputElement>('[data-template-picker]')!;
      const label=input.closest<HTMLLabelElement>('label.meal-log-field')!;
      const presentation=(node:Element)=>{
        const style=getComputedStyle(node);
        return Object.fromEntries(['color','background-color','font-family','font-size','font-weight','line-height','padding-top','padding-right','padding-bottom','padding-left','border-top-width','border-top-color','border-radius','height'].map(property=>[property,style.getPropertyValue(property)]));
      };
      const actual=presentation(input),canonical=document.createElement('label');canonical.className='meal-log-field';
      const canonicalInput=document.createElement('input');canonicalInput.className='calculated';
      canonicalInput.value=input.value;canonicalInput.disabled=input.disabled;canonical.append(canonicalInput);
      label.replaceWith(canonical);
      const dropdown=mountDropdownField(canonicalInput,'Canonical readonly template',()=>()=>{});
      try{return{actual,canonical:presentation(canonicalInput)};}
      finally{dropdown.dispose();canonical.replaceWith(label);}
    }});
    Object.defineProperty(window,'deactivatePresetFixture',{value:()=>panel.deactivate()});
    Object.defineProperty(window,'readPresetFixture',{value:()=>({errors:[...errors],generatedCalls,upgradeConfirmations,mode:nutritionFlow(book)!.builder!.promptMode,
      prompt:nutritionFlow(book)!.builder!.prompt,template:nutritionFlow(book)!.builder!.template,
      selected:nutritionFlow(book)!.builder!.items.filter(item=>item.selected).length,libraryUnchanged:JSON.stringify(library)===originalLibrary})});
  });
  const picker=page.getByRole('combobox',{name:'Nutrition template',exact:true});
  await expect(picker).toHaveAttribute('readonly','');
  await expect(picker).toHaveClass('calculated dropdown-field');
  expect(await picker.evaluate(input=>input.parentElement!.className)).toBe('meal-log-input dropdown-input-field');
  expect(await picker.evaluate(input=>input.parentElement!.parentElement!.className)).toBe('meal-log-field');
  const presentation=await page.evaluate(()=>{
    const compare=Reflect.get(window,'comparePresetPresentation');
    if(typeof compare!=='function')throw Error('Missing comparable-context preset measurement.');
    return compare() as {actual:Record<string,string>;canonical:Record<string,string>};
  });
  expect(presentation.actual).toEqual(presentation.canonical);
  await picker.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath('prompt-picker-canonical-context-product.png'),fullPage:false});
  expect(await picker.evaluate(input=>!!(input.compareDocumentPosition(document.querySelector('[data-action="copy"]')!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  const read=()=>page.evaluate(()=>{
    const read=Reflect.get(window,'readPresetFixture');
    if(typeof read!=='function')throw Error('Missing preset fixture reader.');
    return read() as {errors:string[];generatedCalls:number;upgradeConfirmations:number;mode?:'photo';prompt:string;template:string;selected:number;libraryUnchanged:boolean};
  });
  await picker.click();
  await expect(page.getByRole('option')).toHaveText(['Text','Photo']);
  await page.getByRole('option',{name:'Text',exact:true}).click();
  await expect(picker).toBeFocused();
  expect((await read()).upgradeConfirmations).toBe(0);
  await picker.click();
  await page.getByRole('option',{name:'Photo',exact:true}).click();
  await expect(picker).toHaveValue('Photo');
  await expect(picker).toBeFocused();
  await page.getByRole('button',{name:'Generate prompt',exact:true}).click();
  await expect.poll(async()=>(await read()).generatedCalls).toBe(1);
  const photo=await read();
  expect(photo.mode).toBe('photo');expect(photo.selected).toBe(0);expect(photo.prompt).toBe(photo.template.trim());expect(photo.upgradeConfirmations).toBe(1);
  expect(photo.prompt).not.toContain('## Current batch');
  await expect(page.getByRole('button',{name:'Copy prompt',exact:true})).toBeEnabled();
  await expect(page.getByRole('button',{name:'Review dish names',exact:true})).toBeDisabled();
  await page.getByText('Edit prompt template',{exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Prompt template',exact:true})).toHaveValue(photo.template.replace(/\r\n?/g,'\n'));
  await page.getByRole('button',{name:'Load saved templates',exact:true}).click();
  await expect(page.getByRole('button',{name:'Reload saved templates',exact:true})).toBeVisible();
  await picker.click();
  await expect(page.getByRole('option')).toHaveText(['Text','Photo','Saved custom Text']);
  await page.getByRole('option',{name:'Saved custom Text',exact:true}).click();
  await expect(picker).toHaveValue('Saved custom Text');
  await expect(page.getByRole('textbox',{name:'Prompt template',exact:true})).toHaveValue('My retained custom Text template');
  const restored=await read();expect(restored.mode).toBeUndefined();expect(restored.libraryUnchanged).toBe(true);expect(restored.upgradeConfirmations).toBe(1);
  await page.getByRole('button',{name:'Generate prompt',exact:true}).click();
  await expect.poll(async()=>(await read()).errors).toContain('Error: Select at least one item.');
  expect((await read()).template).toBe('My retained custom Text template');
  await picker.click();
  await expect(page.getByRole('option',{name:'Photo',exact:true})).toBeVisible();
  await page.evaluate(()=>{
    const deactivate=Reflect.get(window,'deactivatePresetFixture');
    if(typeof deactivate!=='function')throw Error('Missing preset fixture lifecycle.');
    deactivate();
  });
  await expect(page.getByRole('option')).toHaveCount(0);
  await expect(picker).toHaveAttribute('aria-expanded','false');
});

for(const flow of ['master','ingredients'] as const){
  test(`Get nutrition ${flow} Select omits Type without clearing saved choices`,async({page})=>{
    await page.goto('/tests/browser/converter-polish.html');
    const result=await page.evaluate(async flow=>{
      const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
      const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
      const {Engine}=await load('formula') as typeof import('../../src/formula');
      const {ensureNutritionFlow,newNutritionBatch,nutritionIngredientTypeTarget,refreshNutritionPrompt}=await load('food-capture') as typeof import('../../src/food-capture');
      const {ingredientTypeDropdown,selectIngredientType}=await load('ingredient-type') as typeof import('../../src/ingredient-type');
      const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
      const fixturePath='/tests/converter-polish-fixture.ts';
      const {syntheticConverterBook}=await import(/* @vite-ignore */fixturePath) as typeof import('../converter-polish-fixture');
      const book=syntheticConverterBook(),batch=newNutritionBatch(book,flow==='master'?[45000]:[],'Select control regression',undefined,flow);
      ensureNutritionFlow(book,flow).builder=batch;
      const item=batch.items.find(item=>item.kind==='ingredient');
      if(!item||item.kind!=='ingredient')throw Error('Missing captured Ingredient.');
      const target=nutritionIngredientTypeTarget(book,item),context=ingredientTypeDropdown(book,target,item.reference!.row),group=context.groups[0];
      item.typeSelection=selectIngredientType(book,target,item.reference!.row,group.id,group.choices[0]);
      batch.generated=true;batch.workflow='builder';batch.selectOpen=true;
      refreshNutritionPrompt(batch);
      const saved=JSON.stringify(item.typeSelection),prompt=batch.prompt,sheets=JSON.stringify(book.sheets),tables=JSON.stringify(book.tables);
      let state=newConverterState(batch.id),version=1;
      const errors:string[]=[],unsupported=()=>{throw Error('Unexpected Select regression action.');};
      const host:Parameters<typeof mountNutritionPanel>[0]={
        flow,book:()=>book,engine:()=>new Engine(book),sourceVersion:()=>version,
        converter:{flow,book:()=>book,state:()=>state,stage:next=>{state=structuredClone(next);},change:async next=>{state=structuredClone(next);},apply:async()=>{unsupported();},error:error=>errors.push(String(error))},
        write:(_label,_paths,change)=>{change();version++;return true;},
        days:()=>false,checkNew:unsupported,generate:async()=>{unsupported();},flush:async()=>{},reset:unsupported,back:unsupported,close:unsupported,
        exportNames:unsupported,importNames:async()=>{unsupported();},versions:unsupported,saveNames:async()=>{unsupported();},error:error=>errors.push(String(error)),
      };
      let panel=mountNutritionPanel(host);
      const mount=()=>{document.body.append(panel.element);panel.refresh();};
      const read=()=>({
        typeControls:panel.element.querySelectorAll('[data-items] [data-nutrition-type],[data-items] [data-clear-type]').length,
        ingredientCards:panel.element.querySelectorAll('[data-items] [data-nutrition-kind="ingredient"]').length,
        saved:JSON.stringify(item.typeSelection),
      });
      const click=(selector:string)=>{
        const control=panel.element.querySelector<HTMLElement>(selector);
        if(!control)throw Error('Missing Select regression control: '+selector);
        control.click();panel.refresh();
      };
      mount();
      try{
        const initial=read();
        const selected=`[data-nutrition-item="${item.id}"] [data-field="selected"]`;
        click(selected);click(selected);
        const toggled=read();
        click('[data-workflow="converter"]');click('[data-workflow="builder"]');
        const returned=read();
        click('[data-action="review"]');click('[data-action="review"]');
        const reviewed=read();
        panel.dispose();panel.element.remove();panel=mountNutritionPanel(host);mount();
        return{saved,prompt,initial,toggled,returned,reviewed,reopened:read(),finalPrompt:batch.prompt,
          sheetsUnchanged:JSON.stringify(book.sheets)===sheets,tablesUnchanged:JSON.stringify(book.tables)===tables,errors};
      }finally{panel.dispose();panel.element.remove();}
    },flow);
    for(const state of [result.initial,result.toggled,result.returned,result.reviewed,result.reopened]){
      expect(state.typeControls).toBe(0);
      expect(state.ingredientCards).toBeGreaterThan(0);
      expect(state.saved).toBe(result.saved);
    }
    expect(result.finalPrompt).toBe(result.prompt);
    expect(result.sheetsUnchanged).toBe(true);expect(result.tablesUnchanged).toBe(true);
    expect(result.errors).toEqual([]);
  });
}

test('saved Type validation caches source failures but retries transient engine and host writes',async({page})=>{
  await page.goto('/tests/browser/converter-polish.html');
  const result=await page.evaluate(async()=>{
    const load=(name:string)=>import(/* @vite-ignore */'/src/'+name+'.ts');
    const {mountNutritionPanel}=await load('nutrition-ui') as typeof import('../../src/nutrition-ui');
    const {Engine}=await load('formula') as typeof import('../../src/formula');
    const {generateNutritionPrompt,nutritionIngredientTypeTarget}=await load('food-capture') as typeof import('../../src/food-capture');
    const {ingredientTypeDropdown,selectIngredientType}=await load('ingredient-type') as typeof import('../../src/ingredient-type');
    const {newConverterState}=await load('nutrition-converter') as typeof import('../../src/nutrition-converter');
    const fixturePath='/tests/converter-polish-fixture.ts';
    const {syntheticConverterBook}=await import(/* @vite-ignore */fixturePath) as typeof import('../converter-polish-fixture');
    const book=syntheticConverterBook(),batch=book.foodCapture!.builder!,item=batch.items.find(item=>item.kind==='ingredient');
    if(!item||item.kind!=='ingredient')throw Error('Expected a captured Ingredient cache fixture.');
    for(const candidate of batch.items)candidate.selected=candidate===item;
    const target=nutritionIngredientTypeTarget(book,item),context=ingredientTypeDropdown(book,target,item.reference!.row),group=context.groups[0];
    item.typeSelection=selectIngredientType(book,target,item.reference!.row,group.id,group.choices[0]);
    batch.generated=true;batch.workflow='converter';batch.selectOpen=true;batch.promptOpen=false;
    batch.prompt=generateNutritionPrompt(batch);
    const definition=item.typeSelection.definition;
    item.typeSelection.definition+=':stale';
    let version=1,engineCalls=0,writeCalls=0,failEngine=false,failWrite=false;
    const errors:string[]=[];
    let state=newConverterState(batch.id);
    const unsupported=()=>{throw Error('Unexpected cache-fixture action.');};
    const panel=mountNutritionPanel({
      book:()=>book,sourceVersion:()=>version,
      engine:()=>{engineCalls++;if(failEngine)throw Error('Transient synthetic engine unavailable.');return new Engine(book);},
      converter:{book:()=>book,state:()=>state,stage:next=>{state=structuredClone(next);},change:async next=>{state=structuredClone(next);},apply:async()=>{unsupported();},error:error=>errors.push(String(error))},
      write:(label,_paths,change)=>{
        if(label!=='Revalidate saved nutrition prompt')throw Error('Unexpected cache-fixture write: '+label);
        writeCalls++;if(failWrite)return false;change();version++;return true;
      },
      days:()=>false,checkNew:unsupported,generate:unsupported,flush:async()=>{unsupported();},reset:unsupported,back:unsupported,close:unsupported,
      exportNames:unsupported,importNames:async()=>{unsupported();},versions:unsupported,saveNames:async()=>{unsupported();},error:error=>errors.push(String(error)),
    });
    document.body.append(panel.element);
    try{
      panel.refresh();
      const failedOnce=engineCalls;
      for(let index=0;index<100;index++)panel.refresh();
      const repeated={first:failedOnce,after:engineCalls,writes:writeCalls};
      item.typeSelection.definition=definition;
      batch.prompt='Stale persisted prompt';version++;failWrite=true;
      panel.refresh();
      const failedWrite={engine:engineCalls,writes:writeCalls,prompt:batch.prompt};
      panel.refresh();
      const retriedWrite={engine:engineCalls,writes:writeCalls,prompt:batch.prompt};
      failWrite=false;panel.refresh();
      const recovered={engine:engineCalls,writes:writeCalls,prompt:batch.prompt};
      panel.refresh();
      const cachedSuccess=engineCalls;
      version++;batch.prompt='Another stale prompt';failEngine=true;panel.refresh();
      const failedEngine=engineCalls;
      failEngine=false;panel.refresh();
      const engineRecovered=engineCalls;
      failEngine=true;panel.element.querySelector<HTMLButtonElement>('[data-action="copy"]')!.click();
      const forcedEngine=engineCalls;
      failEngine=false;panel.refresh();
      const forcedEngineRecovered=engineCalls;
      batch.prompt='Stale prompt for forced write retry';failWrite=true;
      const beforeForcedWrite=writeCalls;
      panel.element.querySelector<HTMLButtonElement>('[data-action="copy"]')!.click();
      const forcedWrite=writeCalls;
      failWrite=false;panel.refresh();
      return{repeated,failedWrite,retriedWrite,recovered,cachedSuccess,failedEngine,engineRecovered,forcedEngine,forcedEngineRecovered,beforeForcedWrite,forcedWrite,forcedWriteRecovered:writeCalls,finalPrompt:batch.prompt,errors};
    }finally{panel.dispose();panel.element.remove();}
  });
  expect(result.repeated).toEqual({first:1,after:1,writes:0});
  expect(result.failedWrite).toMatchObject({engine:2,writes:1,prompt:'Stale persisted prompt'});
  expect(result.retriedWrite).toMatchObject({engine:3,writes:2,prompt:'Stale persisted prompt'});
  expect(result.recovered.engine).toBe(4);expect(result.recovered.writes).toBe(3);
  expect(result.recovered.prompt).not.toBe('Stale persisted prompt');
  expect(result.cachedSuccess).toBe(4);
  expect(result.failedEngine).toBe(5);expect(result.engineRecovered).toBe(6);
  expect(result.forcedEngine).toBe(result.engineRecovered+2);
  expect(result.forcedEngineRecovered).toBe(result.forcedEngine+1);
  expect(result.forcedWrite).toBe(result.beforeForcedWrite+2);
  expect(result.forcedWriteRecovered).toBe(result.forcedWrite+1);
  expect(result.finalPrompt).not.toBe('Stale prompt for forced write retry');
  expect(result.errors).toEqual([
    'Error: Transient synthetic engine unavailable.',
    'Error: The saved prompt could not be revalidated. Finish saving and reopen Get nutrition before copying.',
  ]);
});
