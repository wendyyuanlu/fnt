import {expect,test,type Locator,type Page} from '@playwright/test';
import {syntheticStartupBoundary,savedStartup as readStartup} from './startup-text-history-harness';

for(const mode of ['unchanged','content edit','concurrent saved edit'] as const){
test(mode==='unchanged'?'Reopened saved comparison submits unchanged shared content and retains recovery':`Reopened saved comparison refuses ${mode} and retains decisions`,async({page},info)=>{
  const baseline=process.env.FNT_COMPARISON_REOPEN_BASELINE==='1';
  const requests:{method:string;url:string;resource:string}[]=[],responses:{url:string;status:number}[]=[];
  page.on('request',request=>requests.push({method:request.method(),url:request.url(),resource:request.resourceType()}));
  page.on('response',response=>responses.push({url:response.url(),status:response.status()}));
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  const snapshots:unknown[]=[];
  try{
    await page.evaluate(async()=>{
      const model='/src/model.ts',storage='/src/storage.ts';
      const [{blankSheet,key,uid},{Store}]=await Promise.all([
        import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
        import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      ]);
      const sheet=blankSheet('Synthetic recovery',4,2),table=uid();
      sheet.cells[key(sheet.rows[0].id,sheet.columns[0].id)]={value:'Value'};
      sheet.cells[key(sheet.rows[0].id,sheet.columns[1].id)]={value:'Notes'};
      sheet.cells[key(sheet.rows[1].id,sheet.columns[0].id)]={value:1};
      const book:import('../../src/model').Workbook={schema:1,id:uid(),title:'Synthetic reopened comparison',revision:0,sheets:[sheet],
        tables:[{id:table,name:'Synthetic recovery table',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1).map(row=>row.id),
          columns:sheet.columns.map((column,index)=>({id:uid(),column:column.id,name:index?'Notes':'Value'}))}],names:[],pickerSources:{}};
      const store=await Store.open();
      try{if(await store.load())throw Error('Synthetic comparison context is not empty.');await store.save(book,0,'Synthetic shared base');}
      finally{store.close();}
      sessionStorage.setItem('fnt-synthetic-comparison-identity',book.id);
    });
    await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
    const seeded=await page.evaluate(async mode=>{
      const storage='/src/storage.ts',model='/src/model.ts',comparison='/prototypes/comparison/comparison-model.ts';
      const [{Store},{clone,key,uid},{compare}]=await Promise.all([
        import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
        import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
        import(/* @vite-ignore */comparison) as Promise<typeof import('../../prototypes/comparison/comparison-model')>,
      ]);
      const store=await Store.open();
      try{
        const state=await store.load();
        if(!state||state.sync||state.book.id!==sessionStorage.getItem('fnt-synthetic-comparison-identity')||state.book.title!=='Synthetic reopened comparison')
          throw Error('Expected the isolated local-only comparison workbook.');
        const left=clone(state.book),right=clone(left),table=left.tables.find(table=>table.name==='Synthetic recovery table')!;
        if(!table)throw Error('The synthetic comparison table is missing.');
        const sheet=right.sheets.find(sheet=>sheet.id===table.sheet)!,row=table.rows[0],column=table.columns[0].column,address=key(row,column);
        if(sheet.cells[address]?.value!==1)throw Error('The synthetic source cell changed before review preparation.');
        sheet.cells[address].value=3;right.revision++;
        const differences=await compare(left,right,undefined,undefined,'features-v1'),difference=differences.find(item=>item.target?.kind==='cell'&&item.rows.includes(row)&&item.columns.includes(column));
        if(!difference)throw Error('The synthetic source cell has no native comparison difference.');
        const choiceKey=JSON.stringify([difference.sheet,difference.table,difference.label,difference.rows,difference.columns,difference.target]);
        const view:import('../../src/comparison-host').ComparisonReviewView={semantics:'features-v1',choices:[{key:choiceKey,side:'right'}],
          history:[[{key:choiceKey,side:'left'}]],category:'all',specific:'',region:0,selected:choiceKey,context:'2',firstCell:true,linked:true,
          choiceScope:'workbook',keepScope:'difference',latest:[],uploads:{}};
        const current=clone(left);current.revision++;current.sheetTabCollapsed=[current.sheets[0].id];
        if(mode==='content edit')current.sheets.find(sheet=>sheet.id===table.sheet)!.cells[address].value=2;
        const moved=await store.save(current,state.version,'Synthetic revision-only movement');
        await store.visit(current.id,table.id,current.tableActivity?.[table.id]?.visits??0);
        const reviewId=uid(),review:import('../../src/comparison-host').StoredComparisonReview={semantics:'features-v1',baseRevision:left.revision,
          left:{book:left,kind:'This device',label:'Current local workbook'},right:{book:right,kind:'GitHub',label:'Synthetic saved copy'},view};
        await store.saveComparisonReview(reviewId,review,true);
        return{left,right,review,reviewId,table:table.id,sheet:table.sheet,row,column,address,state:await store.load(),version:moved.version};
      }finally{store.close();}
    },mode);
    snapshots.push({phase:'Persisted native review before reopening',seeded});
    await page.goto('/');await expect(page.locator('#save-state')).toContainText(/^Saved/);
    const before=await readStartup(page);
    expect(before.state.book.revision).not.toBe(seeded.review.baseRevision);
    expect(before.state.book.sheetTabCollapsed).toEqual([seeded.sheet]);
    const beforeVisits=before.state.book.tableActivity?.[seeded.table]?.visits;
    if(typeof beforeVisits!=='number'||!Number.isSafeInteger(beforeVisits))throw Error('The native device visit fixture is missing.');
    snapshots.push({phase:'Actual App before reopening comparison',...before});
    await expect(page.locator('iframe.comparison-frame')).toHaveCount(0);
    await page.evaluate(({book,reviewId})=>sessionStorage.setItem(`fnt-comparison:${book}`,reviewId),{book:before.state.book.id,reviewId:seeded.reviewId});
    await page.getByRole('button',{name:'Recovery',exact:true}).click();
    await page.getByRole('button',{name:'Compare versions for merge conflict',exact:true}).click();
    const comparison=page.frameLocator('iframe.comparison-frame');
    await expect(comparison.locator('#submit-decision')).toBeEnabled();
    const retained=await page.evaluate(async reviewId=>{
      const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
      try{return await store.comparisonReview(reviewId);}finally{store.close();}
    },seeded.reviewId);
    expect(retained!.left).toEqual(seeded.review.left);expect(retained!.right).toEqual(seeded.review.right);
    expect(retained!.view!.choices).toEqual(seeded.review.view!.choices);
    expect(retained!.view!.history).toEqual(seeded.review.view!.history);
    await page.screenshot({path:info.outputPath('comparison-reopened.png')});
    await comparison.locator('#submit-decision').click();
    await expect(comparison.locator('#submit-confirmation')).toBeVisible();
    if(await comparison.locator('#apply-sync').isVisible())await comparison.locator('#apply-sync').uncheck();
    snapshots.push({phase:'Original source choices retained immediately before Submit',retained});
    await page.screenshot({path:info.outputPath('comparison-before-submit.png')});
    let expected=before.state;
    if(mode==='concurrent saved edit'){
      expected=await page.evaluate(async({sheet,address})=>{
        const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
        try{
          const current=await store.load();
          if(!current||current.sync||current.book.id!==sessionStorage.getItem('fnt-synthetic-comparison-identity'))throw Error('Concurrent fixture writer has the wrong workbook.');
          const next=structuredClone(current.book);next.sheets.find(source=>source.id===sheet)!.cells[address].value=2;next.revision++;
          await store.save(next,current.version,'Synthetic independent Store writer');
          return (await store.load())!;
        }finally{store.close();}
      },seeded);
      snapshots.push({phase:'Independent Store writer changed durable cell while native comparison stayed open',expected});
    }
    await comparison.locator('#apply-selection').click();
    if(baseline||mode!=='unchanged'){
      const message=mode==='concurrent saved edit'?'Another tab changed this workbook':'The local workbook changed since this comparison was saved';
      await expect(comparison.locator('#apply-error')).toContainText(message);
      await page.screenshot({path:info.outputPath(baseline?'comparison-baseline-rejection.png':'comparison-real-edit-rejected.png')});
      const rejected=await readStartup(page);
      expect(rejected.state).toEqual(expected);
      const review=await page.evaluate(async reviewId=>{
        const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
        try{return await store.comparisonReview(reviewId);}finally{store.close();}
      },seeded.reviewId);
      expect(review!.left).toEqual(seeded.review.left);expect(review!.right).toEqual(seeded.review.right);
      expect(review!.view!.choices).toEqual(seeded.review.view!.choices);expect(review!.view!.history).toEqual(seeded.review.view!.history);
      snapshots.push({phase:baseline?'Original native revision-only failure reproduced':'Actual native submission rejected newer data without discarding choices',message,rejected,review});
      return;
    }
    await expect(page.locator('iframe.comparison-frame')).toHaveCount(0);
    await expect(page.locator('#save-state')).toContainText('Selected data saved locally');
    const after=await readStartup(page),sheet=after.state.book.sheets.find(sheet=>sheet.id===seeded.sheet)!;
    expect(sheet.cells[seeded.address].value).toBe(3);
    expect(after.state.book.sheetTabCollapsed).toEqual(before.state.book.sheetTabCollapsed);
    expect(after.state.book.tableActivity![seeded.table].visits).toBeGreaterThanOrEqual(beforeVisits);
    expect(after.history!.undo).toHaveLength((before.history?.undo.length??0)+1);
    const recovery=await page.evaluate(async reviewId=>{
      const storage='/src/storage.ts',archive='/src/archive.ts';
      const [{Store},{readArchive}]=await Promise.all([
        import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
        import(/* @vite-ignore */archive) as Promise<typeof import('../../src/archive')>,
      ]);
      const store=await Store.open();
      try{
        const entries=await store.history(),previous=entries.find(entry=>entry.label==='Before Apply comparison selections')!;
        if(!previous?.backup)throw Error('The exact pre-apply recovery archive is missing.');
        const bytes=typeof previous.backup==='string'?new TextEncoder().encode(previous.backup):new Uint8Array(await previous.backup.arrayBuffer());
        return{previous:{...previous,backup:undefined},archive:await readArchive(previous.backup),bytes:[...bytes],
          left:entries.find(entry=>entry.label==='Comparison left source - before apply')!,right:entries.find(entry=>entry.label==='Comparison right source - before apply')!,
          reviewAfterConfirmedApply:await store.comparisonReview(reviewId)??null};
      }finally{store.close();}
    },seeded.reviewId);
    expect(recovery.previous.book).toEqual(before.state.book);
    expect(recovery.left.book).toEqual(seeded.left);expect(recovery.right.book).toEqual(seeded.right);
    expect(recovery.archive).toHaveProperty('state.book',before.state.book);
    snapshots.push({phase:'Completed actual Submit with durable cell and preserved sources',after,recovery:{...recovery,bytes:undefined}});
    await info.attach('pre-apply-native-archive-original',{body:Buffer.from(recovery.bytes),contentType:'application/octet-stream'});
    await page.screenshot({path:info.outputPath('comparison-submit-completed.png')});
  }finally{
    try{
      await info.attach('native-comparison-submit-ledger',{body:JSON.stringify({stage:'ISOLATED_ACTUAL_APP_WITH_SYNTHETIC_SAVED_REVIEW',mode,baseline,viewport:page.viewportSize(),snapshots,requests,responses}),contentType:'application/json'});
      expect(requests.every(request=>request.method==='GET'&&new URL(request.url).origin===new URL(String(info.project.use.baseURL)).origin)).toBe(true);
    }finally{preserved();}
  }
});
}

const cell=(page:Page,row:number,column:number)=>page.locator(`td[data-r="${row}"][data-c="${column}"]`);
async function savedStartup(page:Page){
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  return readStartup(page);
}
async function activate(control:Locator){if(test.info().project.use.hasTouch)await control.tap();else await control.click();}
async function fixture(page:Page,mode?:'frozen'|'cooking'|'cooking-notes'|'cooking-selection',withoutServings=false,servingsHeader='# servings'){
  await page.routeWebSocket('**/*',socket=>socket.close());
  const preserved=await syntheticStartupBoundary(page);
  await page.evaluate(async({mode,withoutServings,servingsHeader})=>{
    const source='/tests/reheat-fixture.ts',storage='/src/storage.ts';
    const [{reheatFixture},{Store}]=await Promise.all([
      import(/* @vite-ignore */source) as Promise<typeof import('../reheat-fixture')>,
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>
    ]);
    const data=reheatFixture(mode==='cooking-selection'?4:2);
    let book=data.book;
    if(mode){
      const model='/src/model.ts',links='/src/reheat-links.ts';
      const [{blankSheet,key},{applyReheatLinks,prepareReheatLinks}]=await Promise.all([
        import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>,
        import(/* @vite-ignore */links) as Promise<typeof import('../../src/reheat-links')>
      ]);
      const add=(table:typeof data.mt,sheet:typeof data.meals,labels:string[])=>{
        const missing=table.columns.length+labels.length-sheet.columns.length;
        if(missing>0)sheet.columns.push(...blankSheet('Disposable extra columns',1,missing).columns);
        for(const name of labels){
          const index=table.columns.length,column=sheet.columns[index].id;
          table.columns.push({id:`${table.id}-mobile-${index}`,column,name});
          sheet.cells[key(table.header,column)]={value:name};
        }
      };
      add(data.mt,data.meals,['Ingredient','Amount (g)','Amount','Unit','OG unit','Protein','isMeal']);
      for(const [index,row]of data.mt.rows.entries()){
        data.meals.cells[key(row,data.mt.columns[3].column)]={value:600};
        data.meals.cells[key(row,data.mt.columns[9].column)]={value:24};
        data.meals.cells[key(row,data.mt.columns[10].column)]={value:mode==='frozen'||index===0};
      }
      if(mode==='frozen'){
        add(data.ft,data.frozen,withoutServings?['Calories','Protein']:['Calories','Protein',servingsHeader]);
        for(const [index,row]of data.ft.rows.entries()){
          data.frozen.cells[key(row,data.ft.columns[3].column)]={value:320+index*80};
          data.frozen.cells[key(row,data.ft.columns[4].column)]={value:20+index};
        }
        if(withoutServings)data.frozen.rows.find(row=>row.id===data.ft.rows[0])!.hypotheticalTables={[data.ft.id]:true};
        else data.frozen.cells[key(data.ft.rows[0],data.ft.columns[5].column)]={value:2};
        book=applyReheatLinks(book,prepareReheatLinks(book,data.mt.id,data.ft.id));
      }else{
        const row=data.mt.rows[1];
        data.meals.cells[key(row,data.mt.columns[0].column)]={value:''};
        data.meals.cells[key(row,data.mt.columns[4].column)]={value:'Potato'};
        data.meals.cells[key(row,data.mt.columns[5].column)]={value:125};
        data.meals.cells[key(row,data.mt.columns[6].column)]={value:0.5};
        data.meals.cells[key(row,data.mt.columns[7].column)]={value:'piece'};
        if(mode==='cooking-notes'){
          data.meals.cells[key(row,data.mt.columns.find(field=>field.name==='Date')!.column)]={value:'12/10 prepared after lunch; refrigerate until the evening meal.\n12/11 packed separately for the next day.'};
          data.meals.cells[key(row,data.mt.columns.find(field=>field.name==='Portions')!.column)]={value:'2 portions shared between the lunch and evening meals.\nKeep the remaining portion covered in the refrigerator.'};
        }
        if(mode==='cooking-selection'){
          for(const [index,row]of data.mt.rows.entries()){
            data.meals.cells[key(row,data.mt.columns[10].column)]={value:index%2===0};
            if(index%2){
              data.meals.cells[key(row,data.mt.columns[0].column)]={value:''};
              data.meals.cells[key(row,data.mt.columns[4].column)]={value:index===1?'Potato':'Carrot'};
            }
          }
          const source='/src/cooking.ts';
          const {createCookingConfig}=await import(/* @vite-ignore */source) as typeof import('../../src/cooking');
          data.meals.cooking=createCookingConfig(data.mt);
        }
      }
    }
    const store=await Store.open();
    try{await store.save(book,0,'Disposable Reheat fixture');}finally{store.close();}
    sessionStorage.setItem('fnt-current-sheet',book.sheets[mode==='frozen'?1:0].id);
  },{mode,withoutServings,servingsHeader});
  await page.goto('/');await expect(page.locator('.grid')).toHaveAttribute('aria-label',mode==='frozen'?'Meat + Meals':'Meals');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  return preserved;
}

test('Hyperlink taps retain editing and offer Open link; only Ctrl click opens directly',async({page},info)=>{
  const preserved=await fixture(page,'frozen');
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',model='/src/model.ts';
    const [{Store},{key}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!,sheet=state.book.sheets[1],table=state.book.tables.find(table=>table.sheet===sheet.id)!;
      sheet.cells[key(table.rows[0],table.columns[0].column)]={value:'Example 0',link:'https://example.invalid/recipe'};
      await store.save(state.book,state.version,'Synthetic explicit hyperlink');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await page.evaluate(()=>{
    const calls:string[][]=[];
    window.open=(url,target,features)=>{calls.push([String(url),target??'',features??'']);return null;};
    Object.defineProperty(window,'__hyperlinkCalls',{value:calls,configurable:true});
  });
  const calls=()=>page.evaluate(()=>Reflect.get(window,'__hyperlinkCalls') as string[][]);
  const gridLink=page.locator('td a[href="https://example.invalid/recipe"]');
  const hint=page.getByRole('tooltip'),open=hint.getByRole('button',{name:'Open link',exact:true});
  if(!info.project.use.hasTouch){
    await gridLink.hover();
    await expect(open).toBeVisible();
    const bounds=await hint.boundingBox();
    if(!bounds)throw Error('Hover tooltip has no rendered bounds');
    await page.mouse.move(bounds.x+4,bounds.y+bounds.height/2,{steps:8});
    await page.waitForTimeout(250);
    await expect(open).toBeVisible();
    await info.attach('tooltip-hover-transfer',{body:await page.screenshot({fullPage:false}),contentType:'image/png'});
    await page.keyboard.press('Escape');await expect(hint).toHaveCount(0);
  }
  await activate(gridLink.locator('xpath=ancestor::td'));
  await expect(hint).toContainText('Example 0');await expect(open).toBeVisible();await expect(hint.locator('kbd')).toHaveCount(0);
  await page.waitForTimeout(400);
  await expect(open).toBeVisible();
  await info.attach('linked-cell-tooltip-retained',{body:await page.screenshot({fullPage:false}),contentType:'image/png'});
  await page.locator('#grid-scroll').evaluate(element=>element.dispatchEvent(new Event('scroll')));
  await page.waitForTimeout(100);await expect(open).toBeVisible();
  expect(await calls()).toEqual([]);
  await open.evaluate(button=>button.addEventListener('pointerdown',()=>{
    document.dispatchEvent(new Event('scroll'));
  },{once:true}));
  await activate(open);
  expect(await calls()).toEqual([['https://example.invalid/recipe','_blank','noopener,noreferrer']]);
  await activate(page.getByRole('button',{name:'Recovery',exact:true}));
  await expect(hint).toHaveCount(0);await page.keyboard.press('Escape');
  if(!info.project.use.hasTouch)await page.evaluate(()=>document.addEventListener('click',()=>{
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  },{once:true,capture:true}));
  await activate(gridLink.locator('xpath=ancestor::td'));
  if(info.project.use.hasTouch)await page.keyboard.press('Escape');
  await page.waitForTimeout(100);await expect(hint).toHaveCount(0);
  await page.keyboard.press('Escape');
  await gridLink.click({modifiers:['Control']});
  expect((await calls()).length).toBe(2);
  await activate(page.getByRole('button',{name:'Frozen meals mobile mode',exact:true}));
  const panel=page.locator('[data-cooking-panel]');
  await activate(panel.locator('[data-cooking-title]').last());
  await expect(hint).toContainText('Example 0');
  await activate(open);
  expect((await calls()).at(-1)).toEqual(['https://example.invalid/recipe','_blank','noopener,noreferrer']);
  await activate(panel.getByRole('button',{name:'Edit recipe',exact:true}));
  const input=panel.getByRole('textbox',{name:'Reheat instructions',exact:true}).first();
  await input.fill('https://example.invalid/edited');
  await activate(input);
  await expect(input).toBeFocused();
  await expect(open).toBeVisible();await expect(hint).toContainText('https://example.invalid/edited');
  const styles=await input.evaluate(async anchor=>{
    if(!(anchor instanceof HTMLElement))throw Error('Expected the actual editable HTML field');
    const properties=['padding','borderRadius','border','boxShadow','font','gap'] as const;
    const read=()=>{const style=getComputedStyle(document.getElementById('shortcut-hint')!);return Object.fromEntries(properties.map(property=>[property,style[property]]));};
    const actual=read(),path='/src/hint-ui.ts';
    const {mountHint}=await import(/* @vite-ignore */path) as typeof import('../../src/hint-ui');
    const dispose=mountHint(anchor,'Canonical shortcut',['Ctrl']),canonical=read();dispose();
    return{actual,canonical};
  });
  expect(styles.actual).toEqual(styles.canonical);
  await activate(input);
  await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
  await expect(open).toBeVisible();await expect(input).toBeFocused();
  await activate(open);
  await expect(input).toBeFocused();await expect(input).toHaveValue('https://example.invalid/edited');
  expect((await calls()).at(-1)).toEqual(['https://example.invalid/edited','_blank','noopener,noreferrer']);
  await page.screenshot({path:info.outputPath('hyperlink-editable-preview-product.png'),fullPage:false});
  await input.fill('javascript:alert(1)');await activate(input);
  await expect(page.getByRole('button',{name:'Open link',exact:true})).toHaveCount(0);
  preserved();
});

test('Per-sheet Frozen scroll and Cooking recipe page remain independent and respect explicit close',async({page},info)=>{
  const preserved=await fixture(page,'frozen');
  await page.evaluate(async()=>{
    const storage='/src/storage.ts',model='/src/model.ts';
    const [{Store},{key}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>
    ]);
    const store=await Store.open();
    try{
      const state=(await store.load())!;
      for(const table of state.book.tables){
        const column=table.columns.find(column=>column.name.toLowerCase().startsWith('reheat'));if(!column)continue;
        const sheet=state.book.sheets.find(sheet=>sheet.id===table.sheet)!;
        for(const row of table.rows)sheet.cells[key(row,column.column)]={value:Array.from({length:60},(_,i)=>`Synthetic instruction ${i}`).join('\n')};
      }
      await store.save(state.book,state.version,'Synthetic scrollable recipe panels');
    }finally{store.close();}
  });
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await activate(page.getByRole('button',{name:'Frozen meals mobile mode',exact:true}));
  const panel=page.locator('[data-cooking-panel]'),scroll=panel.locator('.meal-log-scroll');
  const frozen=await scroll.evaluate(element=>{element.scrollTop=180;return element.scrollTop;});
  expect(frozen).toBeGreaterThan(0);
  await activate(page.getByRole('button',{name:'Meals',exact:true}));
  await expect(panel).toHaveCount(0);
  await activate(page.getByRole('button',{name:'Cooking mode',exact:true}));
  await activate(panel.getByRole('button',{name:'Next recipe',exact:true}));
  await expect(panel.locator('[data-cooking-title]')).toHaveText('Example 1');
  await activate(page.getByRole('button',{name:'Meat + Meals',exact:true}));
  await expect(panel).toHaveAttribute('aria-label','Frozen meals');
  await expect.poll(()=>scroll.evaluate(element=>element.scrollTop)).toBe(frozen);
  await page.screenshot({path:info.outputPath('frozen-retained-scroll-product.png'),fullPage:false});
  await activate(panel.getByRole('button',{name:'Close Cooking mode',exact:true}));
  await expect(panel).toHaveCount(0);
  await activate(page.getByRole('button',{name:'Meals',exact:true}));
  await expect(panel).toBeVisible();
  await expect(panel.locator('[data-cooking-title]')).toHaveText('Example 1');
  await activate(page.getByRole('button',{name:'Meat + Meals',exact:true}));
  await expect(panel).toHaveCount(0);
  preserved();
});
async function edit(page:Page,row:number,column:number,value:string){
  await activate(cell(page,row,column));
  const input=page.locator('#formula');await input.fill(value);
  if(test.info().project.use.hasTouch)await activate(page.getByRole('button',{name:'Finish cell edit',exact:true}));
  else await input.press('Enter');
  await expect(cell(page,row,column)).toHaveText(value);
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
}
async function history(page:Page,action:'Undo'|'Redo',value:string){
  await activate(page.getByRole('button',{name:action,exact:true}));
  await expect(page.locator('#formula')).toHaveValue(value);
  const inline=page.getByRole('textbox',{name:'Edit selected cell',exact:true});
  if(await inline.isVisible()){await expect(inline).toHaveValue(value);await inline.press('Escape');}
  else await page.locator('#formula').press('Escape');
  await expect(cell(page,1,2)).toHaveText(value);
  expect(await instructions(page)).toBe(value);
}
async function instructions(page:Page){
  const {state}=await savedStartup(page),book=state.book,config=book.reheatLinks!;
  const table=book.tables.find(table=>table.id===config.meals)!,sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
  const column=table.columns.find(field=>field.id===config.reheat)!.column;
  return sheet.cells[table.rows[0]+':'+column].value;
}
if(process.env.FNT_RECOVERY_COPY_CAPTURE)test('Recovery dialog copy captures preserve native workbook and history',async({page},info)=>{
  const preserved=await fixture(page),after=process.env.FNT_RECOVERY_COPY_CAPTURE==='after';
  await page.route('**/src/app.ts',async route=>{
    const response=await route.fetch(),body=await response.text();
    expect(body).toContain('function openDraftLoggingRecovery');
    await route.fulfill({response,body:body+"\n;Reflect.set(window,'fntReviewOpenLogging',()=>{pausedDraftLogging={message:'Synthetic logging preservation conflict. Original copies remain available.',copies:[currentDraftLoggingCopy('Current unsaved copy')],warnings:[],preserving:false};openDraftLoggingRecovery();});"});
  });
  await page.evaluate(async()=>{
    const path='/src/storage.ts',{Store}=await import(/* @vite-ignore */path) as typeof import('../../src/storage'),store=await Store.open();
    try{const state=(await store.load())!;await store.metadata(state.version,current=>({...current,sync:{owner:'invented',repo:'recovery-copy-fixture',branch:'main',path:'fnt-data.json'},syncPaused:true}));}finally{store.close();}
  });
  await page.reload();const before=await savedStartup(page),surfaces=[];
  for(const [label,title,slug]of [
    ['Use latest GitHub copy','Use latest GitHub copy','use-latest'],
    ['Replace GitHub with this copy','Replace GitHub with this copy','replace-github'],
    ['Upload current full backup to GitHub','Upload current full backup to GitHub','upload-current'],
    ['Upload backup file to GitHub','Upload backup file to GitHub','upload-file'],
    ['Download independent full backup','Download independent full backup','download'],
    ['Restore a full backup from GitHub','Restore a full backup from GitHub','restore'],
    ['Private GitHub sync','Optional private GitHub sync','sync'],
  ]as const){
    if(process.env.FNT_RECOVERY_LOGGING_ONLY==='1')break;
    await activate(page.getByRole('button',{name:'Recovery',exact:true}));
    await activate(page.getByRole('button',{name:label,exact:true}));
    const dialog=page.getByRole('dialog',{name:title,exact:true});await expect(dialog).toBeVisible();
    const evidence=await dialog.evaluate(element=>({text:element.textContent,classes:element.className,controls:[...element.querySelectorAll('input,button,summary')].map(control=>({tag:control.tagName,text:control instanceof HTMLInputElement?control.closest('label')?.textContent:control.textContent,type:control.getAttribute('type'),name:control.getAttribute('name'),id:control.id,required:control instanceof HTMLInputElement?control.required:undefined,disabled:control instanceof HTMLButtonElement||control instanceof HTMLInputElement?control.disabled:undefined})),width:element.getBoundingClientRect().width}));
    if(after)expect(evidence.text).not.toMatch(/This browser's current workbook:|Saved destination:|Creates a separate repository snapshot|This does not change your sync connection|Prepare a separate native backup|Download the selected saved recovery archive unchanged/);
    await page.screenshot({path:info.outputPath(`recovery-${slug}-product.png`),fullPage:false});
    surfaces.push({title,slug,...evidence});await activate(dialog.locator('button.close'));await expect(dialog).toBeHidden();
  }
  await page.evaluate(()=>Reflect.get(window,'fntReviewOpenLogging')());
  const logging=page.getByRole('dialog',{name:'Logging recovery',exact:true});await expect(logging).toBeVisible();
  await expect(logging.getByRole('button',{name:'Download current unsaved copy',exact:true})).toBeVisible();
  await expect(logging).toContainText('Original Excel files');
  if(after){await expect(logging).toContainText('Keep this tab open to retain unsaved work.');await expect(logging).not.toContainText('without journal or newer navigation substitution');}
  await page.screenshot({path:info.outputPath('recovery-logging-product.png'),fullPage:false});
  surfaces.push({title:'Logging recovery',slug:'logging',...await logging.evaluate(element=>({text:element.textContent,classes:element.className,controls:[...element.querySelectorAll('input,button,summary')].map(control=>({tag:control.tagName,text:control instanceof HTMLInputElement?control.closest('label')?.textContent:control.textContent,type:control.getAttribute('type'),name:control.getAttribute('name'),id:control.id,required:control instanceof HTMLInputElement?control.required:undefined,disabled:control instanceof HTMLButtonElement||control instanceof HTMLInputElement?control.disabled:undefined})),width:element.getBoundingClientRect().width}))});
  const current=await savedStartup(page);expect(current).toEqual(before);
  await info.attach('recovery-copy-native-surfaces',{body:JSON.stringify({after,surfaces,before,current,loggingEntry:'Local-only test hook calls existing native App dialog with disposable paused-state data, not a reproduction of the private logging failure. No replacement renderer or production hook.',viewport:page.viewportSize(),zoom:await page.evaluate(()=>window.visualViewport?.scale),dpr:await page.evaluate(()=>devicePixelRatio)}),contentType:'application/json'});
  preserved();
});
test('Header Save removal retains autosave shortcut and dialog Save',async({page},info)=>{
  const preserved=await fixture(page,'cooking-selection');
  try{
    await expect(page.locator('.save-area [data-action="save"]')).toHaveCount(0);
    await expect(page.locator('.save-area #sync-review')).toHaveCount(1);
    await expect(page.getByRole('button',{name:'Recovery',exact:true})).toBeVisible();
    const before=await savedStartup(page);
    const controls=await page.locator('.app-header').evaluate(header=>[...header.querySelectorAll('button')].map(button=>{
      const style=getComputedStyle(button),bounds=button.getBoundingClientRect();
      return{text:button.textContent,className:button.className,hidden:button.hidden,disabled:button.disabled,
        fontFamily:style.fontFamily,fontSize:style.fontSize,padding:style.padding,borderRadius:style.borderRadius,
        color:style.color,backgroundColor:style.backgroundColor,width:bounds.width,height:bounds.height};
    }));
    await page.screenshot({path:info.outputPath('header-save-removed-product.png'),fullPage:false});
    await edit(page,4,5,'127');
    const edited=await savedStartup(page),table=edited.state.book.tables.find(table=>table.name==='Meals')!;
    const source=edited.state.book.sheets.find(sheet=>sheet.id===table.sheet)!;
    expect(source.cells[table.rows[3]+':'+table.columns[5].column].value).toBe(127);
    await page.evaluate(()=>window.addEventListener('keydown',event=>{
      if(event.ctrlKey&&event.key.toLowerCase()==='s')requestAnimationFrame(()=>{
        document.documentElement.dataset.headerSavePrevented=String(event.defaultPrevented);
      });
    },{capture:true}));
    await page.keyboard.press('Control+s');
    await expect(page.locator('html')).toHaveAttribute('data-header-save-prevented','true');
    const shortcut=await savedStartup(page);
    expect(shortcut.state.book).toEqual(edited.state.book);
    await expect(page.locator('#error')).toBeHidden();
    const styling=page.getByRole('button',{name:'Hypo tag styling',exact:true});
    await styling.scrollIntoViewIfNeeded();await activate(styling);
    const dialog=page.getByRole('dialog',{name:'Hypo styling',exact:true}),save=dialog.getByRole('button',{name:'Save',exact:true});
    await expect(dialog).toHaveClass(/dialog-surface/);
    await expect(save).toHaveClass('primary');
    await save.scrollIntoViewIfNeeded();
    await page.screenshot({path:info.outputPath('header-nonheader-save-product.png'),fullPage:false});
    await dialog.locator('#hyp-label').fill('Saved fixture tag');
    await activate(save);await expect(dialog).toHaveCount(0);
    const after=await savedStartup(page);
    expect(after.state.book.hypotheticalStyle?.label).toBe('Saved fixture tag');
    expect(after.state.book.sheets.find(sheet=>sheet.id===table.sheet)!.cells[table.rows[3]+':'+table.columns[5].column].value).toBe(127);
    await info.attach('header-save-preserved-behavior',{body:JSON.stringify({before,edited,shortcut,after,controls,
      keyboardDefaultPrevented:true,viewport:page.viewportSize(),nonHeaderSave:'Actual canonical Hypo styling form saved fixture label'}),
      contentType:'application/json'});
  }finally{preserved();}
});
test('Cooking selection entry and Top navigation preserve native state',async({page},info)=>{
  const baseline=process.env.FNT_COOKING_ENTRY_BASELINE==='1',preserved=await fixture(page,'cooking-selection');
  await activate(cell(page,4,4));await page.locator('#formula').press('Escape');
  const before=await savedStartup(page);
  await activate(page.getByRole('button',{name:'Cooking mode',exact:true}));
  const panel=page.locator('[data-cooking-panel]'),title=panel.locator('[data-cooking-title]'),top=panel.getByRole('button',{name:'Go to top',exact:true});
  await expect(title).toHaveText(baseline?'Example 0':'Example 2');
  await expect(top).toBeEnabled();
  await expect(panel.locator('[data-cooking-error]')).toBeHidden();
  expect(await savedStartup(page)).toEqual(before);
  await page.screenshot({path:info.outputPath('cooking-selected-entry-product.png'),fullPage:false});
  if(baseline){preserved();return;}
  await activate(panel.getByRole('button',{name:'Previous recipe',exact:true}));
  await expect(title).toHaveText('Example 0');await expect(top).toBeDisabled();
  const style=await top.evaluate(button=>({className:button.className,opacity:getComputedStyle(button).opacity}));
  expect(style.className).toBe('icon-button');
  expect(style.opacity).toBe(await panel.getByRole('button',{name:'Previous recipe',exact:true}).evaluate(button=>getComputedStyle(button).opacity));
  await page.screenshot({path:info.outputPath('cooking-first-top-disabled-product.png'),fullPage:false});
  await activate(panel.getByRole('button',{name:'Next recipe',exact:true}));await expect(top).toBeEnabled();
  await activate(top);await expect(title).toHaveText('Example 2');await expect(top).toBeEnabled();
  await activate(panel.getByRole('button',{name:'Previous recipe',exact:true}));
  await activate(panel.getByRole('button',{name:'Last recipe',exact:true}));await expect(title).toHaveText('Example 2');await expect(top).toBeEnabled();
  await activate(panel.getByRole('combobox',{name:'Search recipes',exact:true}));
  await activate(page.locator('[data-meal-log-picker]').getByRole('option',{name:'Example 0',exact:true}));
  await expect(title).toHaveText('Example 0');await expect(top).toBeDisabled();
  await activate(panel.getByRole('button',{name:'Close Cooking mode',exact:true}));
  await activate(cell(page,3,0));await page.locator('#formula').press('Escape');
  await activate(page.getByRole('button',{name:'Cooking mode',exact:true}));
  await expect(title).toHaveText('Example 2');await expect(top).toBeEnabled();
  await activate(panel.getByRole('button',{name:'Close Cooking mode',exact:true}));
  await activate(cell(page,0,0));await page.locator('#formula').press('Escape');
  await activate(page.getByRole('button',{name:'Cooking mode',exact:true}));
  await expect(title).toHaveText('Example 0');await expect(top).toBeDisabled();
  expect(await savedStartup(page)).toEqual(before);
  await info.attach('selection-entry-navigation-state',{body:JSON.stringify({before,after:await savedStartup(page),style}),contentType:'application/json'});
  preserved();
});
test('Reheat setup and native edits share one persisted value across both actual tables',async({page},info)=>{
  const preserved=await fixture(page);
  const originalCalories=await cell(page,1,3).boundingBox();
  if(!originalCalories)throw Error('Missing original Calories cell before Reheat setup');
  await page.screenshot({path:info.outputPath('reheat-before-product.png'),fullPage:false});
  await activate(cell(page,1,0));await activate(page.getByRole('button',{name:'Table manager',exact:true}));
  const settings=page.getByRole('dialog',{name:'Table settings',exact:true});
  await expect(settings).toBeVisible();
  await page.screenshot({path:info.outputPath('reheat-settings-product.png'),fullPage:false});
  expect((await savedStartup(page)).state.book.reheatLinks).toBeUndefined();
  await activate(settings.getByRole('button',{name:'Link Reheat instructions',exact:true}));
  const confirm=page.getByRole('dialog',{name:'Link Reheat instructions?',exact:true});
  await expect(confirm).toContainText('Preserve 2 matching records');
  await expect(confirm).toContainText('Update Fnt on every device before syncing');
  await expect(confirm).toContainText('even after Undo');
  await expect(confirm).toContainText('Change a meal selection separately from its instructions');
  await confirm.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);
  expect((await savedStartup(page)).state.book.reheatLinks).toBeUndefined();
  await activate(page.getByRole('button',{name:'Table manager',exact:true}));
  const link=settings.getByRole('button',{name:'Link Reheat instructions',exact:true});
  await link.focus();await expect(link).toBeFocused();await link.press('Enter');
  await expect(confirm).toBeVisible();
  await page.screenshot({path:info.outputPath('reheat-confirmation-product.png'),fullPage:false});
  await activate(confirm.getByRole('button',{name:'Confirm',exact:true}));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const initial=(await savedStartup(page)).state.book,table=initial.tables.find(table=>table.name==='Meals')!;
  expect(table.columns.map(field=>field.name)).toEqual(['Meal','Date','Portions','Reheat','Calories']);
  const source=initial.sheets.find(sheet=>sheet.id===table.sheet)!,reheat=table.columns[3];
  expect(source.columns.find(column=>column.id===reheat.column)!.hidden).not.toBe(true);
  expect(source.groups).toContainEqual(expect.objectContaining({kind:'range',members:[reheat.column],collapsed:true}));
  expect(source.groups.find(group=>group.members.includes(reheat.column))).not.toHaveProperty('table');
  const show=page.getByRole('button',{name:'Show Reheat',exact:true});
  await expect(show).toHaveAttribute('aria-pressed','false');
  await expect(cell(page,1,3)).not.toBeVisible();
  const portionsBounds=await cell(page,1,2).boundingBox(),caloriesBounds=await cell(page,1,4).boundingBox();
  if(!portionsBounds||!caloriesBounds)throw Error('Missing neighboring cells after Reheat setup');
  expect(caloriesBounds.x).toBeCloseTo(portionsBounds.x+portionsBounds.width,1);
  expect(caloriesBounds.width).toBeCloseTo(originalCalories.width,1);
  await info.attach('new-helper-sheet-scope-and-geometry',{body:JSON.stringify({group:source.groups.find(group=>group.members.includes(reheat.column)),originalCalories,portionsBounds,caloriesBounds}),contentType:'application/json'});
  await show.scrollIntoViewIfNeeded();await expect(show).toBeVisible();
  await page.screenshot({path:info.outputPath('reheat-after-setup-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Meat + Meals',exact:true}));
  await expect(cell(page,1,2)).toHaveText('Instructions 0');
  await activate(cell(page,1,0));await page.locator('#formula').press('Escape');
  await cell(page,1,0).evaluate(element=>{
    const clipboardData=new DataTransfer();clipboardData.setData('text/plain','Example 1\t46001\tDo not overwrite old meal');
    element.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
  });

  await expect(page.locator('#error')).toContainText('Change the meal selection before editing');
  await expect(cell(page,1,0)).toHaveText('Example 0');
  await expect(cell(page,1,2)).toHaveText('Instructions 0');
  expect(await instructions(page)).toBe('Instructions 0');
  await activate(page.getByRole('button',{name:'Dismiss error',exact:true}));
  await expect(page.locator('#error')).toBeHidden();
  await edit(page,1,2,'Alias edit\nSecond instruction');expect(await instructions(page)).toBe('Alias edit\nSecond instruction');
  await history(page,'Undo','Instructions 0');
  await history(page,'Redo','Alias edit\nSecond instruction');
  await activate(cell(page,1,2));
  await page.locator('#formula').press('Escape');
  await expect(page.locator('#grid-scroll')).toBeFocused();
  await cell(page,1,2).evaluate(element=>{
    const clipboardData=new DataTransfer();clipboardData.setData('text/plain','Native pasted instructions');
    element.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData}));
  });
  await expect(cell(page,1,2)).toHaveText('Native pasted instructions');
  expect(await instructions(page)).toBe('Native pasted instructions');
  await edit(page,1,2,'');expect(await instructions(page)).toBeNull();
  await history(page,'Undo','Native pasted instructions');
  await activate(page.getByRole('button',{name:'Meals',exact:true}));
  await activate(show);
  await expect(page.getByRole('button',{name:'Hide Reheat',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(cell(page,1,3)).toHaveText('Native pasted instructions');
  await edit(page,1,3,'Canonical edit');
  await activate(page.getByRole('button',{name:'Meat + Meals',exact:true}));
  await expect(cell(page,1,2)).toHaveText('Canonical edit');
  await page.reload();await expect(cell(page,1,2)).toHaveText('Canonical edit');
  expect(await instructions(page)).toBe('Canonical edit');
  await page.screenshot({path:info.outputPath('reheat-after-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Meals',exact:true}));
  await expect(cell(page,1,3)).toHaveText('Canonical edit');
  await page.screenshot({path:info.outputPath('reheat-canonical-product.png'),fullPage:false});
  preserved();
});

for(const servingsHeader of ['# servings','#']){
test(servingsHeader==='#'?'Frozen meals canonical # servings preserves blank one and provided values through Undo and reload':'Frozen meals mobile mode reuses Cooking controls and saves shared Reheat with Undo and reload',async({page},info)=>{
  const preserved=await fixture(page,'frozen',false,servingsHeader),before=(await savedStartup(page)).state.book;
  await page.screenshot({path:info.outputPath('frozen-table-before-opening-product.png'),fullPage:false});
  await activate(page.getByRole('button',{name:'Frozen meals mobile mode',exact:true}));
  const panel=page.locator('[data-cooking-panel]'),sections=panel.locator('[data-cooking-content]>section');
  await expect(panel).toBeVisible();
  await expect(sections.locator('[data-cooking-title]')).toHaveText(['Example 1','Example 0']);
  await expect(sections.first().locator('p.muted')).toHaveText('12/10 | 400Cal \u00b7 21P | 1 servings');
  await expect(sections.last().locator('p.muted')).toHaveText('12/9 | 320Cal \u00b7 20P | 2 servings');
  const fields=sections.getByRole('textbox',{name:'Reheat instructions',exact:true});
  await expect(fields.first()).toHaveValue('Instructions 1');
  await expect(fields.first()).toHaveJSProperty('readOnly',true);
  expect((await savedStartup(page)).state.book).toEqual(before);
  await page.screenshot({path:info.outputPath('frozen-readonly-overview-product.png'),fullPage:false});
  await activate(panel.getByRole('combobox',{name:'Search recipes',exact:true}));
  const picker=page.locator('[data-meal-log-picker]');
  await expect(picker).toBeVisible();
  await activate(picker.getByRole('option',{name:'Example 0',exact:true}));
  await expect(sections.last().locator('[data-cooking-title]')).toBeInViewport();
  await activate(panel.getByRole('button',{name:'Previous recipe',exact:true}));
  await expect(sections.first().locator('[data-cooking-title]')).toBeInViewport();
  await activate(panel.getByRole('button',{name:'Edit recipe',exact:true}));
  await expect(fields.first()).toHaveJSProperty('readOnly',false);
  const initialHistory=(await savedStartup(page)).history;
  if(!initialHistory)throw Error('Missing persisted synthetic Undo history before editing Reheat');
  const historyBeforeEdit=initialHistory.undo.length;
  await fields.first().fill('Panel shared edit\nSecond instruction');
  await fields.first().dispatchEvent('input');
  await fields.first().dispatchEvent('input');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const edited=await savedStartup(page),changed=edited.state.book,config=changed.reheatLinks!;
  if(!edited.history)throw Error('Missing persisted synthetic Undo history after editing Reheat');
  expect(edited.history.undo).toHaveLength(historyBeforeEdit+1);
  const meals=changed.tables.find(table=>table.id===config.meals)!,source=changed.sheets.find(sheet=>sheet.id===meals.sheet)!;
  const reheat=meals.columns.find(field=>field.id===config.reheat)!.column;
  expect(source.cells[meals.rows[1]+':'+reheat].value).toBe('Panel shared edit\nSecond instruction');
  expect(changed.tables).toEqual(before.tables);
  const frozen=changed.tables.find(table=>table.id===config.frozen)!,sheet=changed.sheets.find(sheet=>sheet.id===frozen.sheet)!;
  const servings=frozen.columns.find(field=>field.name===servingsHeader)!.column;
  expect(sheet.cells[frozen.rows[1]+':'+servings]?.value??null).toBeNull();
  const style=await fields.first().evaluate(input=>{
    if(!(input instanceof HTMLTextAreaElement))throw Error('Expected the actual Reheat textarea');
    const computed=getComputedStyle(input);
    return {readonly:input.readOnly,top:computed.borderTopColor,left:computed.borderLeftColor,right:computed.borderRightColor,
      radius:computed.borderRadius,height:input.clientHeight,scrollHeight:input.scrollHeight,width:input.clientWidth};
  });
  expect(style.top).toBe('rgba(0, 0, 0, 0)');expect(style.left).toBe(style.top);expect(style.right).toBe(style.top);
  expect(style.radius).toBe('0px');expect(style.height).toBeGreaterThanOrEqual(style.scrollHeight);
  await info.attach('frozen-underline-computed-style',{body:JSON.stringify(style),contentType:'application/json'});
  await page.screenshot({path:info.outputPath('frozen-edit-shared-product.png'),fullPage:false});
  await info.attach('frozen-before-undo-startup-history',{body:JSON.stringify(await savedStartup(page)),contentType:'application/json'});
  await activate(panel.getByRole('button',{name:'Undo',exact:true}));
  await info.attach('frozen-after-undo-startup-history',{body:JSON.stringify(await savedStartup(page)),contentType:'application/json'});
  await info.attach('frozen-after-undo-ui',{body:JSON.stringify(await page.evaluate(()=>({
    error:document.querySelector('#error')?.textContent,
    panelError:document.querySelector('[data-cooking-error]')?.textContent,
    focused:document.activeElement?.outerHTML
  }))),contentType:'application/json'});
  await expect(fields.first()).toHaveValue('Instructions 1');
  await activate(panel.getByRole('button',{name:'Redo',exact:true}));
  await expect(fields.first()).toHaveValue('Panel shared edit\nSecond instruction');
  await info.attach('frozen-after-redo-save-status',{body:await page.locator('#save-state').innerText(),contentType:'text/plain'});
  const redone=await savedStartup(page);
  expect(redone.state.book.sheets.find(sheet=>sheet.id===source.id)!.cells[meals.rows[1]+':'+reheat].value).toBe('Panel shared edit\nSecond instruction');
  await activate(panel.getByRole('button',{name:'Edit recipe',exact:true}));
  await expect(fields.first()).toHaveJSProperty('readOnly',true);
  await activate(panel.getByRole('button',{name:'Close Cooking mode',exact:true}));
  await page.reload();await expect(page.locator('.grid')).toHaveAttribute('aria-label','Meat + Meals');
  await activate(page.getByRole('button',{name:'Frozen meals mobile mode',exact:true}));
  await expect(fields.first()).toHaveValue('Panel shared edit\nSecond instruction');
  await expect(fields.first()).toHaveJSProperty('readOnly',true);
  await expect(sections.first().locator('p.muted')).toHaveText('12/10 | 400Cal \u00b7 21P | 1 servings');
  await expect(sections.last().locator('p.muted')).toHaveText('12/9 | 320Cal \u00b7 20P | 2 servings');
  const reopened=(await savedStartup(page)).state.book;
  expect(reopened.sheets.find(source=>source.id===sheet.id)!.cells[frozen.rows[1]+':'+servings]?.value??null).toBeNull();
  expect(reopened.sheets.find(source=>source.id===sheet.id)!.cells[frozen.rows[0]+':'+servings]?.value).toBe(2);
  await page.screenshot({path:info.outputPath('frozen-persisted-reopened-product.png'),fullPage:false});
  preserved();
});
}

test('Frozen meals mobile mode opens all rows without a servings column and preserves edits',async({page},info)=>{
  const preserved=await fixture(page,'frozen',true),before=await savedStartup(page);
  await activate(page.getByRole('button',{name:'Frozen meals mobile mode',exact:true}));
  const panel=page.locator('[data-cooking-panel]'),sections=panel.locator('[data-cooking-content]>section');
  await expect(panel).toBeVisible();await expect(page.locator('#error')).toBeHidden();
  await expect(sections.locator('[data-cooking-title]')).toHaveText(['Example 1','Example 0']);
  await expect(sections.locator('p.muted')).toHaveText([
    '12/10 | 400Cal \u00b7 21P | 1 servings','12/9 | 320Cal \u00b7 20P | 1 servings'
  ]);
  await expect(panel.locator('[data-cooking-text="portions"]')).toHaveCount(0);
  expect(await savedStartup(page)).toEqual(before);
  await page.screenshot({path:info.outputPath('frozen-no-servings-direct-open-product.png'),fullPage:false});
  await activate(panel.getByRole('button',{name:'Edit recipe',exact:true}));
  const notes=sections.first().getByRole('textbox',{name:'Reheat instructions',exact:true});
  await notes.fill('No mapping required\nKeep existing shared notes editable');
  await expect(page.locator('#save-state')).toContainText(/^Saved/);
  const edited=await savedStartup(page);
  expect(edited.state.book.tables).toEqual(before.state.book.tables);
  await activate(panel.getByRole('button',{name:'Undo',exact:true}));
  await expect(notes).toHaveValue('Instructions 1');
  await activate(panel.getByRole('button',{name:'Redo',exact:true}));
  await expect(notes).toHaveValue('No mapping required\nKeep existing shared notes editable');
  await activate(panel.getByRole('button',{name:'Edit recipe',exact:true}));
  await activate(panel.getByRole('button',{name:'Close Cooking mode',exact:true}));
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await activate(page.getByRole('button',{name:'Frozen meals mobile mode',exact:true}));
  await expect(sections.locator('[data-cooking-title]')).toHaveText(['Example 1','Example 0']);
  await expect(notes).toHaveValue('No mapping required\nKeep existing shared notes editable');
  await expect(notes).toHaveJSProperty('readOnly',true);
  await expect(panel.locator('[data-cooking-text="portions"]')).toHaveCount(0);
  await expect(sections.locator('p.muted')).toHaveText([
    '12/10 | 400Cal \u00b7 21P | 1 servings','12/9 | 320Cal \u00b7 20P | 1 servings'
  ]);
  await info.attach('frozen-no-servings-state-history',{body:JSON.stringify({before,edited,reopened:await savedStartup(page)}),contentType:'application/json'});
  await page.screenshot({path:info.outputPath('frozen-no-servings-reopened-product.png'),fullPage:false});
  preserved();
});

if(process.env.FNT_FROZEN_ENTRY_BASELINE_CAPTURE==='1')test('Frozen meals missing servings baseline blocker capture',async({page},info)=>{
  const preserved=await fixture(page,'frozen',true),before=await savedStartup(page);
  await activate(page.getByRole('button',{name:'Frozen meals mobile mode',exact:true}));
  await expect(page.locator('[data-cooking-panel]')).toHaveCount(0);
  await expect(page.locator('#error')).toContainText('Map one # servings field before opening frozen meals.');
  expect(await savedStartup(page)).toEqual(before);
  await page.screenshot({path:info.outputPath('frozen-no-servings-original-blocker-product.png'),fullPage:false});
  await info.attach('frozen-original-blocker-state',{body:JSON.stringify(before),contentType:'application/json'});
  preserved();
});

test('Cooking renderer retains its original single recipe and editable underline fields',async({page},info)=>{
  const preserved=await fixture(page,'cooking');
  await activate(page.getByRole('button',{name:'Cooking mode',exact:true}));
  const panel=page.locator('[data-cooking-panel]');
  await expect(panel.locator('[data-cooking-content]>section')).toHaveCount(1);
  await expect(panel.locator('[data-cooking-title]')).toHaveText('Example 0');
  await expect(panel.getByRole('combobox',{name:'Ingredient',exact:true})).toHaveValue('Potato');
  await expect(panel.getByRole('combobox',{name:'Ingredient',exact:true})).toHaveJSProperty('readOnly',true);
  await activate(panel.getByRole('button',{name:'Edit recipe',exact:true}));
  const grams=panel.getByRole('textbox',{name:'Grams',exact:true});
  await grams.fill('150');await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await activate(panel.getByRole('button',{name:'Edit recipe',exact:true}));
  await expect(grams).toHaveValue('150g');await expect(grams).toHaveJSProperty('readOnly',true);
  await info.attach('cooking-canonical-underline-computed-style',{body:JSON.stringify(await grams.evaluate(input=>{
    const style=getComputedStyle(input);
    return {top:style.borderTopColor,left:style.borderLeftColor,right:style.borderRightColor,radius:style.borderRadius,padding:style.padding,font:style.font};
  })),contentType:'application/json'});
  await page.screenshot({path:info.outputPath('cooking-unchanged-single-recipe-product.png'),fullPage:false});
  preserved();
});

test('Frozen meals renderer restores the same row identities after an empty visibility transition',async({page},info)=>{
  const preserved=await fixture(page,'frozen'),book=(await savedStartup(page)).state.book;
  const result=await page.evaluate(async book=>{
    const cooking='/src/cooking.ts',ui='/src/cooking-ui.ts';
    const [{createFrozenMealsConfig,frozenMealsContext},{mountCooking}]=await Promise.all([
      import(/* @vite-ignore */cooking) as Promise<typeof import('../../src/cooking')>,
      import(/* @vite-ignore */ui) as Promise<typeof import('../../src/cooking-ui')>
    ]);
    const table=book.tables.find(table=>table.name==='FrozenMeals23')!,config=createFrozenMealsConfig(table);
    const sourceTable=book.tables.find(table=>table.id===book.reheatLinks!.meals)!,source=book.sheets.find(sheet=>sheet.id===sourceTable.sheet)!;
    let targetRowScans=0;
    const sourceRowsSome=source.rows.some.bind(source.rows);
    source.rows.some=(predicate,thisArg)=>{targetRowScans++;return sourceRowsSome(predicate,thisArg);};
    let hidden=false;
    const errors:string[]=[],unavailable=()=>{throw Error('Read-only component regression must not write or navigate history');};
    const panel=mountCooking({
      frozenMeals:true,context:()=>{const context=frozenMealsContext(book,config);return {...context,choices:hidden?[]:context.choices};},
      book:()=>book,sourceVersion:()=>0,close:unavailable,error:error=>errors.push(String(error)),
      write:unavailable,choices:()=>[],choose:unavailable,history:unavailable,historyState:()=>({undo:false,redo:false})
    });
    document.body.append(panel.element);panel.refresh();
    const readonlyTargetRowScans=targetRowScans;
    const reheat=sourceTable.columns.find(field=>field.id===book.reheatLinks!.reheat)!.column;
    const sourceCell=source.cells[sourceTable.rows[1]+':'+reheat];
    sourceCell.value='Fresh before focus';
    const field=panel.element.querySelector<HTMLTextAreaElement>('textarea[data-cooking-text="reheat"]')!;
    field.focus();
    const focusedText=field.value;
    const focusedTargetRowScans=targetRowScans-readonlyTargetRowScans;
    panel.element.querySelector<HTMLButtonElement>('[data-cooking-action="edit"]')!.focus();
    const titles=()=>[...panel.element.querySelectorAll('[data-cooking-title]')].map(node=>node.textContent);
    const topDisabled=()=>panel.element.querySelector<HTMLButtonElement>('[data-cooking-action="top"]')!.disabled;
    const before=titles(),topBefore=topDisabled();hidden=true;panel.refresh();const empty=panel.element.querySelectorAll('[data-cooking-title]').length,topEmpty=topDisabled();
    hidden=false;panel.refresh();const after=titles(),topAfter=topDisabled();
    const restorationErrors=[...errors];
    sourceCell.value='Concurrent newer text';
    const restoredField=panel.element.querySelector<HTMLTextAreaElement>('textarea[data-cooking-text="reheat"]')!;
    restoredField.value='Unsaved local draft';restoredField.focus();
    const staleDraftRetained=restoredField.value==='Unsaved local draft'&&panel.hasDraft();
    const staleSourceRetained=sourceCell.value==='Concurrent newer text';
    const staleDraftReported=errors.some(error=>error.includes('shared Reheat source changed'));
    const result={before,empty,after,topBefore,topEmpty,topAfter,errors:restorationErrors,readonlyTargetRowScans,focusedTargetRowScans,focusedText,staleDraftRetained,staleSourceRetained,staleDraftReported};
    panel.dispose();panel.element.remove();return result;
  },book);
  expect(result).toEqual({before:['Example 1','Example 0'],empty:0,after:['Example 1','Example 0'],topBefore:true,topEmpty:true,topAfter:true,errors:[],readonlyTargetRowScans:0,focusedTargetRowScans:1,focusedText:'Fresh before focus',staleDraftRetained:true,staleSourceRetained:true,staleDraftReported:true});
  await info.attach('frozen-component-empty-restore-result',{body:JSON.stringify(result),contentType:'application/json'});
  preserved();
});

test('Cooking Date and Portions multiline metadata layout',async({page},info)=>{
  const preserved=await fixture(page,'cooking-notes');
  try{
  await page.route('**/*',route=>route.request().method()==='GET'?route.fallback():route.abort());
  await activate(page.getByRole('button',{name:'Cooking mode',exact:true}));
  const panel=page.locator('[data-cooking-panel]'),notes=panel.locator('[data-cooking-note]');
  await expect(notes).toHaveCount(2);
  await page.evaluate(async()=>{await document.fonts.ready;});
  const geometry=await page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,scale:visualViewport?.scale}));
  await info.attach('cooking-product-capture-geometry',{body:JSON.stringify(geometry),contentType:'application/json'});
  expect(geometry).toEqual({width:info.project.use.hasTouch?390:1365,height:770,dpr:1,scale:1});
  const before=await savedStartup(page);
  for(const field of ['date','portions']){
    const note=panel.locator(`[data-cooking-note][data-cooking-text="${field}"]`);
    await expect(note).toBeVisible();await expect(note).toHaveAttribute('aria-expanded','false');
  }
  await page.screenshot({path:info.outputPath('cooking-metadata-collapsed-product.png'),fullPage:false});
  for(const field of ['date','portions']){
    const note=panel.locator(`[data-cooking-note][data-cooking-text="${field}"]`);
    await activate(note);await expect(note).toHaveAttribute('aria-expanded','true');
  }
  const layout=await notes.evaluateAll(nodes=>nodes.map(node=>{
    const style=getComputedStyle(node),prefix=getComputedStyle(node,'::before'),range=document.createRange();
    range.selectNodeContents(node);
    const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
    if(!context)throw Error('Missing glyph measurement context');
    context.font=`${prefix.fontWeight} ${prefix.fontSize} ${prefix.fontFamily}`;
    const glyph=context.measureText('↳');
    return{field:(node as HTMLElement).dataset.cookingText,text:(node as HTMLElement).innerText,
      whiteSpace:style.whiteSpace,paddingInlineStart:style.paddingInlineStart,textIndent:style.textIndent,
      fontFamily:style.fontFamily,fontSize:style.fontSize,lineHeight:style.lineHeight,
      arrowAdvance:glyph.width,arrowInkRight:glyph.actualBoundingBoxRight,
      arrowTextGap:parseFloat(style.paddingInlineStart)-glyph.actualBoundingBoxRight,
      prefix:prefix.content,prefixPosition:prefix.position,rect:node.getBoundingClientRect().toJSON(),
      lines:[...range.getClientRects()].filter(rect=>rect.width>0).map(rect=>rect.toJSON())};
  }));
  await info.attach('cooking-metadata-rendered-layout',{body:JSON.stringify(layout),contentType:'application/json'});
  await page.screenshot({path:info.outputPath('cooking-metadata-expanded-product.png'),fullPage:false});
  for(const note of layout){
    expect(note.whiteSpace).toBe('pre-wrap');expect(note.lines.length).toBeGreaterThan(1);
    if(process.env.FNT_NOTE_SPACING_PHASE||process.env.FNT_COOKING_NOTE_PHASE==='after'){
      const inset=process.env.FNT_NOTE_SPACING_PHASE==='before'?20:12;
      expect(note.prefix).toBe('"↳"');expect(note.prefixPosition).toBe('absolute');
      expect(note.paddingInlineStart).toBe(`${inset}px`);expect(note.textIndent).toBe('0px');
      for(const line of note.lines)expect(Math.abs(line.x-note.rect.x-inset)).toBeLessThan(1);
      if(process.env.FNT_NOTE_SPACING_PHASE==='after'){
        expect(note.arrowTextGap).toBeGreaterThanOrEqual(0);
      }
    }
  }
  const date=panel.locator('[data-cooking-note][data-cooking-text="date"]');
  await date.focus();await date.press('Space');await expect(date).toHaveAttribute('aria-expanded','false');
  await date.press('Enter');await expect(date).toHaveAttribute('aria-expanded','true');
  const after=await savedStartup(page);
  await info.attach('cooking-note-ui-state-and-history',{body:JSON.stringify({before,after}),contentType:'application/json'});
  expect(after).toEqual(before);
  }finally{preserved();}
});

test('Cooking Date and Portions multiline metadata layout: natural wrap and raw editing',async({page},info)=>{
  const preserved=await fixture(page,'cooking-notes');
  try{
  await page.route('**/*',route=>route.request().method()==='GET'?route.fallback():route.abort());
  await activate(page.getByRole('button',{name:'Cooking mode',exact:true}));
  await page.evaluate(async()=>{await document.fonts.ready;});
  const geometry=await page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,scale:visualViewport?.scale}));
  await info.attach('cooking-edited-product-capture-geometry',{body:JSON.stringify(geometry),contentType:'application/json'});
  expect(geometry).toEqual({width:info.project.use.hasTouch?390:1365,height:770,dpr:1,scale:1});
  const panel=page.locator('[data-cooking-panel]'),beforeSnapshot=await savedStartup(page),before=beforeSnapshot.state.book;
  const source=before.sheets.find(sheet=>sheet.cooking)!;
  const config=source.cooking!,table=before.tables.find(table=>table.id===config.table)!;
  const text={
    date:'12/10 prepared after lunch, cooled promptly, then packed in separate covered containers for the evening meal and the following day.\n12/11 keep refrigerated until serving.',
    portions:'2 portions shared between lunch and the evening meal, with each portion kept in its own covered container and labeled for the intended meal.\nKeep the remaining portion refrigerated.'
  };
  await activate(panel.getByRole('button',{name:'Edit recipe',exact:true}));
  const expected=structuredClone(source.cells);
  for(const field of ['date','portions'] as const){
    const note=panel.locator(`[data-cooking-note][data-cooking-text="${field}"]`);
    const row=await note.getAttribute('data-cooking-row');
    if(!row)throw Error('Missing actual Cooking note source row');
    const column=table.columns.find(column=>column.id===config.fields[field])!.column,key=row+':'+column;
    await note.fill(text[field]);
    expected[key]={value:text[field]};
  }
  await activate(panel.getByRole('button',{name:'Edit recipe',exact:true}));
  const editedSnapshot=await savedStartup(page),edited=editedSnapshot.state.book;
  const initialUndo=beforeSnapshot.history===undefined?[]:beforeSnapshot.history.undo,editedHistory=editedSnapshot.history;
  if(!editedHistory)throw Error('Missing native history after the two Cooking note edits');
  await info.attach('cooking-raw-note-edits-and-history',{body:JSON.stringify({before:beforeSnapshot,edited:editedSnapshot}),contentType:'application/json'});
  expect(edited.tables).toEqual(before.tables);
  for(const sheet of edited.sheets)expect(sheet.cells).toEqual(sheet.id===source.id?expected:before.sheets.find(before=>before.id===sheet.id)!.cells);
  expect(editedHistory.undo.slice(0,initialUndo.length)).toEqual(initialUndo);
  expect(editedHistory.undo).toHaveLength(initialUndo.length+2);
  const layout=await panel.locator('[data-cooking-note]').evaluateAll(nodes=>nodes.map(node=>{
    const range=document.createRange();range.selectNodeContents(node);
    const rawFragments=[...range.getClientRects()].map(rect=>rect.toJSON());
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),words:DOMRect[]=[];
    for(let textNode=walker.nextNode();textNode;textNode=walker.nextNode()){
      if(textNode.nodeValue===null)throw Error('Missing Cooking note text');
      for(const match of textNode.nodeValue.matchAll(/\S+/g)){
        range.setStart(textNode,match.index);range.setEnd(textNode,match.index+match[0].length);
        words.push(...range.getClientRects());
      }
    }
    const lines=new Map<number,{x:number;right:number;top:number;bottom:number}>();
    for(const word of words){
      const previous=lines.get(word.top);
      lines.set(word.top,{x:Math.min(previous?.x??word.x,word.x),right:Math.max(previous?.right??word.right,word.right),
        top:word.top,bottom:Math.max(previous?.bottom??word.bottom,word.bottom)});
    }
    const style=getComputedStyle(node),prefix=getComputedStyle(node,'::before'),context=document.createElement('canvas').getContext('2d');
    if(!context)throw Error('Missing edited glyph measurement context');
    context.font=`${prefix.fontWeight} ${prefix.fontSize} ${prefix.fontFamily}`;
    const glyph=context.measureText('↳');
    return{field:(node as HTMLElement).dataset.cookingText,text:(node as HTMLElement).innerText,
      paddingInlineStart:style.paddingInlineStart,arrowInkRight:glyph.actualBoundingBoxRight,
      arrowTextGap:parseFloat(style.paddingInlineStart)-glyph.actualBoundingBoxRight,
      rect:node.getBoundingClientRect().toJSON(),rawFragments,words:words.map(rect=>rect.toJSON()),lines:[...lines.values()]};
  }));
  await info.attach('cooking-natural-wrap-and-raw-edit-layout',{body:JSON.stringify(layout),contentType:'application/json'});
  await page.screenshot({path:info.outputPath('cooking-metadata-natural-wrap-edited-product.png'),fullPage:false});
  const inset=process.env.FNT_NOTE_SPACING_PHASE==='before'?20:12;
  for(const note of layout){
    const field=note.field as keyof typeof text;
    expect(note.text).toBe(text[field]);expect(note.text).not.toContain('↳');
    expect(note.lines.length).toBeGreaterThan(text[field].split('\n').length);
    for(const line of note.lines){
      expect(Math.abs(line.x-note.rect.x-inset)).toBeLessThan(1);
      expect(line.right).toBeLessThanOrEqual(note.rect.right+1);
    }
  }
  for(let i=0;i<2;i++)await activate(panel.getByRole('button',{name:'Undo',exact:true}));
  const undone=await savedStartup(page);
  if(!undone.history)throw Error('Missing native history after Cooking note Undo');
  for(const sheet of undone.state.book.sheets)expect(sheet.cells).toEqual(before.sheets.find(source=>source.id===sheet.id)!.cells);
  expect(undone.history.undo).toEqual(initialUndo);
  expect(undone.history.redo).toHaveLength(2);
  for(let i=0;i<2;i++)await activate(panel.getByRole('button',{name:'Redo',exact:true}));
  const redone=await savedStartup(page);
  if(!redone.history)throw Error('Missing native history after Cooking note Redo');
  for(const sheet of redone.state.book.sheets)expect(sheet.cells).toEqual(edited.sheets.find(source=>source.id===sheet.id)!.cells);
  expect(redone.history.redo).toEqual([]);
  expect(redone.history.undo).toHaveLength(editedHistory.undo.length);
  await info.attach('cooking-raw-note-native-undo-redo',{body:JSON.stringify({undone,redone}),contentType:'application/json'});
  }finally{preserved();}
});

test('Cooking group spacing keeps nested bodies and metadata aligned',async({page},info)=>{
  const phase=process.env.FNT_COOKING_SPACING_PHASE??'after';
  if(phase!=='before'&&phase!=='after')throw Error('Explicit Cooking spacing comparison phase required');
  const gap=phase==='before'?6:0,indent=phase==='before'?20:14;
  const expectedViewport={width:info.project.use.hasTouch?390:1365,height:770};
  expect(info.project.use.viewport).toEqual(expectedViewport);
  expect(page.viewportSize()).toEqual(expectedViewport);
  const text={
    date:'12/10 prepared after lunch, cooled promptly, then packed in separate covered containers for the evening meal and the following day.\n12/11 keep refrigerated until serving.',
    portions:'2 portions shared between lunch and the evening meal, with each portion kept in its own covered container and labeled for the intended meal.\nKeep the remaining portion refrigerated.'
  };
  const preserved=await fixture(page,'cooking-notes');
  await page.evaluate(async text=>{
    const storage='/src/storage.ts',model='/src/model.ts';
    const [{Store},{key}]=await Promise.all([
      import(/* @vite-ignore */storage) as Promise<typeof import('../../src/storage')>,
      import(/* @vite-ignore */model) as Promise<typeof import('../../src/model')>
    ]);
    const store=await Store.open();
    try{
      const state=await store.load();
      if(!state||state.sync||state.book.id!=='reheat-test')throw Error('Expected isolated local-only Reheat fixture');
      const book=state.book,table=book.tables.find(table=>table.id==='meals')!;
      const sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!;
      table.rows=sheet.rows.slice(1,6).map(row=>row.id);
      if(table.rows.length!==5)throw Error('Existing Reheat fixture has insufficient group rows');
      const put=(row:string,name:string,value:string|number|boolean)=>{
        const field=table.columns.find(column=>column.name===name);
        if(!field)throw Error('Missing fixture field: '+name);
        sheet.cells[key(row,field.column)]={value};
      };
      for(const row of table.rows.slice(1)){
        for(const name of ['Meal','Date','Portions','Ingredient'])put(row,name,'');
        put(row,'isMeal',false);
      }
      put(table.rows[1],'Meal','Vegetables prepared together for lunch and dinner');
      put(table.rows[2],'Meal','Roasted vegetables with herbs and a separate serving');
      put(table.rows[3],'Ingredient','Potato with herbs and roasted vegetables');
      put(table.rows[3],'Amount (g)',125);
      put(table.rows[3],'Date',text.date);
      put(table.rows[3],'Portions',text.portions);
      put(table.rows[4],'Ingredient','Carrot');
      sheet.groups.push(
        {id:'cooking-spacing-outer',axis:'row',kind:'range',table:table.id,members:table.rows.slice(1,4),collapsed:false,label:'Outer vegetables'},
        {id:'cooking-spacing-inner',axis:'row',kind:'range',table:table.id,members:table.rows.slice(2,4),collapsed:false,label:'Inner vegetables'}
      );
      await store.save(book,state.version,'Disposable nested Cooking spacing fixture');
    }finally{store.close();}
  },text);
  await page.reload();await expect(page.locator('#save-state')).toContainText(/^Saved/);
  await activate(page.getByRole('button',{name:'Cooking mode',exact:true}));
  const before=await savedStartup(page);
  const panel=page.locator('[data-cooking-panel]'),outer=panel.locator('[data-cooking-group="cooking-spacing-outer"]');
  const inner=panel.locator('[data-cooking-group="cooking-spacing-inner"]');
  const readRendering=()=>page.evaluate(()=>({
    innerWidth,innerHeight,documentZoom:getComputedStyle(document.documentElement).zoom,
    bodyZoom:getComputedStyle(document.body).zoom,visualViewportScale:visualViewport?.scale
  }));
  const rendering=await readRendering();
  expect(page.viewportSize()).toEqual(expectedViewport);
  expect({width:rendering.innerWidth,height:rendering.innerHeight}).toEqual(expectedViewport);
  expect(Number(rendering.documentZoom)).toBe(1);expect(Number(rendering.bodyZoom)).toBe(1);
  expect(rendering.visualViewportScale).toBe(1);
  await info.attach('Cooking comparison viewport and measured zoom',{body:JSON.stringify({phase,resolved:info.project.use.viewport,actual:page.viewportSize(),rendering}),contentType:'application/json'});
  await expect(outer).toBeVisible();
  await expect(outer).toHaveAttribute('open','');
  await expect(inner).toHaveAttribute('open','');
  await activate(outer.locator(':scope>summary'));
  await expect(outer).not.toHaveAttribute('open','');
  await page.screenshot({path:info.outputPath(`cooking-spacing-${phase}-collapsed-product.png`),fullPage:false});
  await activate(outer.locator(':scope>summary'));
  await expect(inner).toBeVisible();
  for(const field of ['date','portions']){
    const note=panel.locator(`[data-cooking-note][data-cooking-text="${field}"]:visible`);
    await expect(note).toBeVisible();await activate(note);await expect(note).toHaveAttribute('aria-expanded','true');
  }
  const groups=await panel.locator('[data-cooking-group]').evaluateAll(nodes=>nodes.map(node=>{
    const group=node as HTMLElement,summary=group.querySelector<HTMLElement>(':scope>.dropdown-section-header')!;
    const macro=summary.querySelector<HTMLElement>(':scope>.meal-log-macro-label')!;
    const caret=macro.querySelector<HTMLElement>(':scope>.format-caret')!,label=macro.querySelector<HTMLElement>(':scope>[data-disclosure-label]')!;
    const body=group.querySelector<HTMLElement>(':scope>[data-cooking-group-body]')!;
    const groupRect=group.getBoundingClientRect(),clientLeft=groupRect.left+group.clientLeft,clientRight=clientLeft+group.clientWidth;
    const overflowDiagnostics=[...group.querySelectorAll('*')].flatMap(element=>{
      const rect=element.getBoundingClientRect();
      if(!element.getClientRects().length||(rect.left>=clientLeft&&rect.right<=clientRight))return[];
      const ancestors=[element];
      for(let ancestor=element.parentElement;ancestor;ancestor=ancestor.parentElement)ancestors.push(ancestor);
      return[{adjacentReadonlyInput:element.previousElementSibling?.matches('input[data-readonly-mode]')??false,
        outside:{left:Math.max(0,clientLeft-rect.left),right:Math.max(0,rect.right-clientRight)},
        lineage:ancestors.map(node=>{
          const style=getComputedStyle(node);
          return{tag:node.tagName,id:node.id,class:node.getAttribute('class'),rect:node.getBoundingClientRect().toJSON(),
            clientWidth:node.clientWidth,scrollWidth:node.scrollWidth,display:style.display,visibility:style.visibility,
            opacity:style.opacity,position:style.position,right:style.right,width:style.width,boxSizing:style.boxSizing,
            overflowX:style.overflowX,overflowY:style.overflowY,clip:style.clip,clipPath:style.clipPath,contain:style.contain};
        })}];
    });
    return{id:group.dataset.cookingGroup,gap:getComputedStyle(macro).columnGap,bodyMargin:getComputedStyle(body).marginInlineStart,
      actualCaretTextGap:label.getBoundingClientRect().x-caret.getBoundingClientRect().right,
      groupX:groupRect.x,bodyX:body.getBoundingClientRect().x,
      width:group.clientWidth,scrollWidth:group.scrollWidth,overflowDiagnostics};
  }));
  const notes=await panel.locator('[data-cooking-note]:visible').evaluateAll(nodes=>nodes.map(node=>{
    const element=node as HTMLElement,style=getComputedStyle(element),prefix=getComputedStyle(element,'::before');
    const range=document.createRange();range.selectNodeContents(element);
    const rawFragments=[...range.getClientRects()].map(rect=>rect.toJSON());
    const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT),words:DOMRect[]=[];
    for(let textNode=walker.nextNode();textNode;textNode=walker.nextNode()){
      if(textNode.nodeValue===null)throw Error('Missing Cooking note text');
      for(const match of textNode.nodeValue.matchAll(/\S+/g)){
        range.setStart(textNode,match.index);range.setEnd(textNode,match.index+match[0].length);
        words.push(...range.getClientRects());
      }
    }
    const lines=new Map<number,{x:number;right:number;top:number;bottom:number}>();
    for(const word of words){
      const previous=lines.get(word.top);
      lines.set(word.top,{x:Math.min(previous?.x??word.x,word.x),right:Math.max(previous?.right??word.right,word.right),
        top:word.top,bottom:Math.max(previous?.bottom??word.bottom,word.bottom)});
    }
    return{field:element.dataset.cookingText,text:element.innerText,padding:style.paddingInlineStart,prefix:prefix.content,
      prefixPosition:prefix.position,whiteSpace:style.whiteSpace,textIndent:style.textIndent,rect:element.getBoundingClientRect().toJSON(),
      rawFragments,words:words.map(rect=>rect.toJSON()),lines:[...lines.values()],clientHeight:element.clientHeight,scrollHeight:element.scrollHeight};
  }));
  await info.attach('Cooking group spacing and complete raw-note geometry before assertions',{body:JSON.stringify({phase,gap,indent,groups,notes,rendering,canonicalBook:before.state.book}),contentType:'application/json'});
  expect(groups.map(group=>group.id)).toEqual(['cooking-spacing-outer','cooking-spacing-inner']);
  for(const group of groups){
    expect(group.gap).toBe(gap+'px');expect(group.bodyMargin).toBe(indent+'px');
    expect(group.actualCaretTextGap).toBeCloseTo(gap,0);
    expect(group.bodyX-group.groupX).toBeCloseTo(indent,0);
  }
  expect(notes).toHaveLength(2);
  for(const note of notes){
    if(note.field!=='date'&&note.field!=='portions')throw Error('Unexpected Cooking metadata field');
    expect(note.text).toBe(text[note.field]);expect(note.text).not.toContain('↳');
    expect(note.padding).toBe('20px');expect(note.prefix).toBe('"↳"');expect(note.textIndent).toBe('0px');
    expect(note.prefixPosition).toBe('absolute');expect(note.whiteSpace).toBe('pre-wrap');
    expect(note.lines.length).toBeGreaterThan(text[note.field].split('\n').length);
    for(const line of note.lines){
      expect(Math.abs(line.x-note.rect.x-20)).toBeLessThan(1);
      expect(line.right).toBeLessThanOrEqual(note.rect.right+1);
      expect(line.top).toBeGreaterThanOrEqual(note.rect.top-1);
      expect(line.bottom).toBeLessThanOrEqual(note.rect.bottom+1);
    }
    expect(note.scrollHeight).toBeLessThanOrEqual(note.clientHeight+1);
  }
  expect(page.viewportSize()).toEqual(expectedViewport);expect(await readRendering()).toEqual(rendering);
  await page.screenshot({path:info.outputPath(`cooking-spacing-${phase}-expanded-product.png`),fullPage:false});
  await activate(inner.locator(':scope>summary'));await expect(inner).not.toHaveAttribute('open','');
  const innerSummary=inner.locator(':scope>summary');
  await innerSummary.focus();await innerSummary.press('Enter');await expect(inner).toHaveAttribute('open','');
  expect(await savedStartup(page)).toEqual(before);
  preserved();
});
