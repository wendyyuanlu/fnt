import {expect,test,type Page,type Locator,type TestInfo} from '@playwright/test';
import {blankSheet,clone,createDemo,type Workbook} from '../../src/model';
import {addDraftFood,captureData,newNutritionBatch} from '../../src/food-capture';
import {newConverterState} from '../../src/nutrition-converter';
import {converterFields} from '../../src/nutrition-table';
import type {ComparisonFrame,ComparisonReview} from '../../src/comparison-host';
declare global{
  interface Window{comparisonFixture:{left:Workbook;right:Workbook;review?:ComparisonReview;result?:Workbook;errors:string[];applied?:boolean}}
}
function fixture(){
  const left=createDemo(),data=captureData(left),food=addDraftFood(left,46000);
  left.sheets[0].name='Master';left.dropdownData={sheets:[blankSheet('Saved DD',3,2)],tables:[]};
  data.selectedDate=46000;food.values={food:'Saved rice',weight:'100',raw:'TRUE',notes:'Saved notes'};
  addDraftFood(left,46002).values.food='Other saved day';
  data.restaurants.push({id:'cafe',name:'Saved cafe'});food.restaurant='cafe';
  data.photos.push({id:'metadata-photo',name:'saved.jpg',date:46000,mime:'image/jpeg',bytes:12,digest:'a'.repeat(64)});food.photos=['metadata-photo'];
  const batch=newNutritionBatch(left,[46000],'Saved template');batch.items=batch.items.filter(item=>item.kind==='draft');batch.generated=true;batch.prompt='Saved generated prompt (not regenerated)';batch.promptOpen=true;batch.selectOpen=true;
  data.builder=batch;
  const converter=newConverterState(batch.id),row=Object.fromEntries(converterFields.map(field=>[field,field==='id'?batch.items[0].id:field==='name'?'Saved rice':field==='unit'?'g':'1']));
  converter.raw='Saved pasted source';converter.processedRaw=converter.raw;
  converter.parsed={batch:batch.id,headers:[...converterFields],mapping:[...converterFields],rows:[converterFields.map(field=>row[field])]};
  converter.rows=[{id:row.id,name:row.name,calories:row.calories,protein:row.protein,fat:row.fat,carbs:row.carbs,sugar:row.sugar,sodium:row.sodium,weight:row.weight,amount:row.amount,unit:row.unit}];data.converter=converter;
  const right=clone(left);right.foodCapture!.foods[0].values.food='Chosen rice';right.foodCapture!.foods[0].values.raw='FALSE';
  right.foodCapture!.builder!.template='Chosen template';right.foodCapture!.converter!.rows[0].calories='123';
  right.foodCapture!.builder!.reviewNames=true;right.foodCapture!.builder!.items[0].name='Reviewed rice';
  right.foodCapture!.photos[0].name='chosen.jpg';right.toolbarOrder=['action:italic','action:bold'];
  return{left,right};
}
async function capturePreview(page:Page,grid:Locator,info:TestInfo,name:string){
  const bounds=await grid.boundingBox(),frame=await grid.locator('iframe').boundingBox();
  if(!bounds||!frame)throw Error('Missing rendered snapshot bounds.');
  const x=Math.max(bounds.x,frame.x),y=Math.max(bounds.y,frame.y),right=Math.min(bounds.x+bounds.width,frame.x+frame.width),bottom=Math.min(bounds.y+bounds.height,frame.y+frame.height);
  await page.screenshot({path:info.outputPath(name),clip:{x,y,width:right-x,height:bottom-y}});
}
async function open(page:Page,legacy=false){
  const books=fixture();await page.goto('/comparison.html');
  await expect(page.locator('#totals')).toHaveText('Comparison unavailable');
  await page.evaluate(({left,right,legacy})=>{
    window.comparisonFixture={left,right,errors:[]};
    const frame=document.createElement('iframe') as ComparisonFrame;frame.id='comparison-test';frame.width=String(innerWidth);frame.height=String(innerHeight);
    frame.comparisonHost={featureSnapshots:true,local:{book:left,kind:'Saved left',label:'Synthetic left'},remote:{book:right,kind:'Saved right',label:'Synthetic right'},review:{
      load:async()=>window.comparisonFixture.review??(legacy?{left:{book:left,kind:'Saved left',label:'Synthetic left'},right:{book:right,kind:'Saved right',label:'Synthetic right'}}:undefined),
      save:async review=>{window.comparisonFixture.review=structuredClone(review);},
    },apply:async request=>{
      const path='/src/comparison-merge.ts',{mergeComparison}=await import(/* @vite-ignore */path) as typeof import('../../src/comparison-merge');
      window.comparisonFixture.result=await mergeComparison(request.left,request.right,request.choices,{semantics:request.semantics});
    },close:()=>{window.comparisonFixture.applied=true;}};
    frame.src='/comparison.html';document.body.replaceChildren(frame);
  },{...books,legacy});
  const compare=page.frameLocator('#comparison-test');await expect(compare.locator('#workspace')).toHaveAttribute('aria-busy','false');
  await expect(compare.locator('#selection-progress')).toContainText('undecided');
  return{compare,...books};
}
test('native saved feature panels allow local navigation but no edits, acquisition or source mutation',async({page},info)=>{
  const errors:string[]=[],photoRequests:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route(/api\.github\.com|blob:|saved\.jpg|chosen\.jpg/,async route=>{photoRequests.push(route.request().url());await route.abort();});
  const {compare,left,right}=await open(page);
  await compare.locator('#navigation').getByRole('button',{name:/^Drafts \d+$/}).click();
  await compare.locator('#left-grid iframe').scrollIntoViewIfNeeded();
  const preview=compare.frameLocator('#left-grid iframe');
  await expect(preview.locator('[data-draft-field="food"]')).toHaveValue('Saved rice');
  await expect(preview.locator('[data-draft-field="food"]')).toHaveAttribute('readonly','');
  await expect(preview.locator('[data-draft-raw]')).toBeChecked();await expect(preview.locator('[data-draft-raw]')).toBeDisabled();
  await preview.locator('[data-draft-details="notes"] summary').click();await expect(preview.locator('[data-draft-field="notes"]')).toHaveValue('Saved notes');
  await preview.getByRole('button',{name:'Next draft day',exact:true}).click();
  await expect(preview.locator('[data-draft-card]')).toHaveCount(0);
  await preview.getByRole('button',{name:'Previous draft day',exact:true}).click();await expect(preview.locator('[data-draft-card]')).toHaveCount(1);
  await capturePreview(page,compare.locator('#left-grid'),info,'draft-snapshot.png');
  const dates=await compare.locator('select[aria-label="Compared Draft date"] option').allTextContents();
  expect(dates).toHaveLength(2);
  await compare.getByRole('combobox',{name:'Compared Draft date',exact:true}).click();
  await compare.getByRole('option',{name:dates[0],exact:true}).click();
  await expect(preview.locator('[data-draft-field="food"]')).toHaveValue('Other saved day');
  await compare.getByRole('combobox',{name:'Compared Draft date',exact:true}).click();
  await compare.getByRole('option',{name:dates[1],exact:true}).click();
  await expect(preview.locator('[data-draft-field="food"]')).toHaveValue('Saved rice');
  await preview.locator('[data-draft-field="food"]').evaluate(input=>{(input as HTMLTextAreaElement).value='Forged event';input.dispatchEvent(new Event('input',{bubbles:true}));});
  await expect(preview.locator('[data-draft-add]')).toBeDisabled();
  await compare.locator('#navigation').getByRole('button',{name:/^Get nutrition \d+$/}).click();
  await compare.locator('#left-grid iframe').scrollIntoViewIfNeeded();
  const nutrition=compare.frameLocator('#left-grid iframe');
  await expect(nutrition.locator('[data-field="selected"]')).toBeChecked();
  await expect(nutrition.locator('[data-field="selected"]')).toBeDisabled();
  await expect(compare.frameLocator('#right-grid iframe').getByRole('textbox',{name:'Dish name',exact:true})).toHaveValue('Reviewed rice');
  await expect(compare.frameLocator('#right-grid iframe').getByRole('textbox',{name:'Dish name',exact:true})).toHaveAttribute('readonly','');
  await expect(nutrition.getByRole('textbox',{name:'Generated nutrition prompt',exact:true})).toHaveValue('Saved generated prompt (not regenerated)');
  await nutrition.locator('[data-template]>summary').click();
  await expect(nutrition.getByRole('textbox',{name:'Prompt template',exact:true})).toHaveValue('Saved template');
  await nutrition.getByRole('button',{name:'Import table',exact:true}).click();
  await expect(nutrition.getByRole('textbox',{name:'Nutrition response',exact:true})).toHaveValue('Saved pasted source');
  await expect(nutrition.getByRole('button',{name:'Process table',exact:true})).toBeDisabled();
  await compare.locator('#navigation').getByRole('button',{name:/^Import table \d+$/}).click();
  await compare.locator('#right-grid iframe').scrollIntoViewIfNeeded();
  const converter=compare.frameLocator('#right-grid iframe');
  const calories=converter.locator('[data-response-key][data-field="calories"]').first();
  await expect(calories).toHaveText('123');
  await expect(calories).toHaveAttribute('contenteditable','false');
  await expect(converter.locator('[data-convert="apply"]')).toBeDisabled();
  await capturePreview(page,compare.locator('#right-grid'),info,'import-table-readonly-snapshot-after.png');
  await converter.getByRole('button',{name:'Expand table',exact:true}).click();
  await expect(converter.getByRole('dialog')).toBeVisible();
  await expect(converter.getByRole('dialog').locator('[data-preview-add]')).toBeDisabled();
  await expect(converter.getByRole('dialog').locator('[data-response-key][data-field="calories"]').first()).toHaveAttribute('contenteditable','false');
  await converter.getByRole('button',{name:'Close expanded review',exact:true}).click();
  await compare.locator('#navigation').getByRole('button',{name:/^FNT gallery \d+$/}).click();
  await compare.locator('#left-grid iframe').scrollIntoViewIfNeeded();
  const gallery=compare.frameLocator('#left-grid iframe');
  await expect(gallery.locator('.photo-thumbnails')).toContainText('saved.jpg');
  await expect(gallery.locator('.photo-thumbnails')).toContainText('12 bytes');
  await capturePreview(page,compare.locator('#left-grid'),info,'gallery-snapshot.png');
  await compare.locator('#navigation').getByRole('button',{name:/^Toolbars \d+$/}).click();
  await compare.locator('#right-grid iframe').scrollIntoViewIfNeeded();
  const toolbar=compare.frameLocator('#right-grid iframe');
  await expect(toolbar.locator('.toolbar [data-toolbar-tool]').first()).toHaveAttribute('data-toolbar-tool','action:italic');
  const context=toolbar.getByRole('combobox',{name:'Toolbar sheet context',exact:true});
  await expect(context).toHaveCount(1);expect(await toolbar.locator('select[aria-label="Toolbar sheet context"] option').count()).toBeGreaterThan(1);
  await capturePreview(page,compare.locator('#right-grid'),info,'toolbar-snapshot.png');
  expect(await page.evaluate(()=>({left:window.comparisonFixture.left,right:window.comparisonFixture.right}))).toEqual({left,right});
  expect(photoRequests).toEqual([]);expect(errors).toEqual([]);
  await expect(compare.locator('#error')).toBeHidden();
});
test('saved toolbar contexts retain canonical Master, Ingredients, ordinary and DD availability',async({page})=>{
  const {compare}=await open(page);
  await compare.locator('#navigation').getByRole('button',{name:/^Toolbars \d+$/}).click();
  const grid=compare.locator('#right-grid'),toolbar=compare.frameLocator('#right-grid iframe');
  for(const name of ['Master','Ingredients','Notebook','Saved DD']){
    await grid.scrollIntoViewIfNeeded();
    await toolbar.getByRole('combobox',{name:'Toolbar sheet context',exact:true}).click();
    await toolbar.getByRole('option',{name,exact:true}).click();
    await expect(toolbar.locator('.master-toolbar')).toHaveCount(name==='Master'?1:0);
    await expect(toolbar.locator('[data-action="ingredients-table"]')).toHaveCount(name==='Ingredients'?1:0);
    await expect(toolbar.getByRole('button',{name:'DD settings',exact:true})).toHaveCount(name==='Saved DD'?1:0);
    expect(await toolbar.locator('.toolbar button').evaluateAll(buttons=>buttons.every(button=>(button as HTMLButtonElement).disabled))).toBe(true);
  }
  await expect(compare.locator('#error')).toBeHidden();
});
test('semantic review preserves its keys/history on reload and applies only the selected food field',async({page})=>{
  const {compare,left}=await open(page);
  await compare.locator('#navigation').getByRole('button',{name:/^Drafts \d+$/}).click();
  await compare.locator('.change-item').filter({hasText:'values / food'}).click();
  await compare.locator('#keep-right [data-pick="right"]').click();
  const view=await page.evaluate(()=>window.comparisonFixture.review!.view!);expect(view.semantics).toBe('features-v1');expect(view.choices).toHaveLength(1);expect(view.history).toHaveLength(1);
  await Promise.all([
    page.waitForEvent('framenavigated',{predicate:frame=>frame.parentFrame()===page.mainFrame()&&frame.url().endsWith('/comparison.html')}),
    page.locator('#comparison-test').evaluate(frame=>(frame as HTMLIFrameElement).contentWindow!.location.reload()),
  ]);
  await expect(compare.locator('#workspace')).toHaveAttribute('aria-busy','false');
  await expect(compare.locator('#selection-progress')).toContainText('1 of');
  expect(await page.evaluate(()=>window.comparisonFixture.review!.view!.choices)).toEqual(view.choices);
  await compare.locator('#submit-decision').click();await compare.locator('#apply-selection').click();
  await expect.poll(()=>page.evaluate(()=>window.comparisonFixture.applied)).toBe(true);
  const result=await page.evaluate(()=>window.comparisonFixture.result!);
  expect(result.foodCapture!.foods[0].values.food).toBe('Chosen rice');
  expect(result.foodCapture!.foods[0].values.raw).toBe('TRUE');
  expect(result.foodCapture!.builder).toEqual(left.foodCapture!.builder);
  expect(result.foodCapture!.converter).toEqual(left.foodCapture!.converter);
});
test('pre-versioned saved reviews retain the legacy coarse source interpretation',async({page})=>{
  const {compare}=await open(page,true);
  await expect(compare.locator('#navigation').getByRole('button',{name:/^Drafts \d+$/})).toHaveCount(0);
  expect(await page.evaluate(()=>window.comparisonFixture.review?.semantics)).toBeUndefined();
  await expect(compare.locator('#error')).toBeHidden();
});
test('snapshot controls retain canonical panel geometry, typography and icons',async({page},info)=>{
  const {compare}=await open(page);
  await compare.locator('#navigation').getByRole('button',{name:/^Drafts \d+$/}).click();
  const preview=compare.frameLocator('#left-grid iframe');
  await expect(preview.locator('[data-draft-field="food"]')).toHaveValue('Saved rice');
  const measured=await preview.locator('#app').evaluate(async root=>{
    const styles=()=>{
      const read=(selector:string)=>{
        const element=root.querySelector(selector);if(!element)throw Error('Missing canonical parity control: '+selector);
        const style=getComputedStyle(element);
        return Object.fromEntries(['fontFamily','fontSize','lineHeight','padding','borderRadius','borderWidth','borderColor','color','backgroundColor','width','height'].map(key=>[key,style.getPropertyValue(key.replace(/[A-Z]/g,char=>'-'+char.toLowerCase()))]));
      };
      return{panel:read('.meal-log-panel'),field:read('[data-draft-field="food"]'),icon:read('.capture-day-bar .toolbar-icon')};
    };
    const before=styles(),frame=window.frameElement as import('../../src/comparison-feature-frame').FeatureSnapshotFrame;
    const book=structuredClone(frame.featureSnapshotHost!.book);frame.disposeSnapshot?.();root.replaceChildren();
    const draftPath='/src/draft-ui.ts',mealPath='/src/meal-log-ui.ts',enginePath='/src/formula.ts';
    const [{mountDraftPanel},{mountMealLog},{Engine}]=await Promise.all([
      import(/* @vite-ignore */draftPath) as Promise<typeof import('../../src/draft-ui')>,
      import(/* @vite-ignore */mealPath) as Promise<typeof import('../../src/meal-log-ui')>,
      import(/* @vite-ignore */enginePath) as Promise<typeof import('../../src/formula')>,
    ]);
    const deny=():never=>{throw Error('The synthetic parity control must not write.');},engine=new Engine(book);
    const draft=mountDraftPanel({book:()=>book,engine:()=>engine,write:deny,addIngredient:deny,linkIngredient:deny,historyState:()=>({undo:false,redo:false}),loggingTarget:()=>undefined,dialog:deny,error:deny});
    const live=mountMealLog({view:deny,close:deny,today:deny,day:deny,activateTab:deny,tabChanged:deny,date:deny,write:deny,select:deny,dropdown:deny,add:deny,move:deny,remove:deny,copy:deny,paste:deny,canPaste:()=>false,dialog:deny,ingredient:deny,history:deny,error:deny,draft},'draft');
    root.append(live.element);live.refresh();frame.disposeSnapshot=live.dispose;
    return{before,canonical:styles()};
  });
  expect(measured.before).toEqual(measured.canonical);
  await test.info().attach('canonical-style-parity',{body:Buffer.from(JSON.stringify({project:info.project.name,viewport:page.viewportSize(),...measured},null,2)),contentType:'application/json'});
});
