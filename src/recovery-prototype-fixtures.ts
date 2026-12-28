import {allSheets,allTables,blankSheet,clone,createDemo,key,setInput,uid,type Workbook,type Sheet} from './model';

export interface DemoAsset {name:string;kind:'photo'|'excel';data:string}
export interface DemoCopy {
  format:'fnt-recovery-demo';
  version:1;
  synthetic:true;
  id:string;
  label:string;
  device:string;
  captured:string;
  revision:string;
  path:string;
  book:Workbook;
  assets:DemoAsset[];
  missingPhotos:string[];
  requiredPhotos:number;
  kind:'backup'|'commit'|'latest'|'checkpoint'|'device';
  archive:boolean;
}
export function retainedComparisonSource(sources:Record<string,DemoCopy>,id:string|undefined,book:Workbook):DemoCopy {
  const source=id?sources[id]:undefined;
  if(!source||JSON.stringify(source.book)!==JSON.stringify(book))throw Error('The selected comparison package is no longer pinned to these contents. Reopen its source; nothing changed.');
  return clone(source);
}
export interface RecoveryAssetConflict {key:string;left:DemoAsset;right:DemoAsset}
export function mergeRecoveryPackage(left:DemoCopy,right:DemoCopy,book:Workbook,selections:Record<string,'left'|'right'>={}):{copy:DemoCopy;conflicts:RecoveryAssetConflict[]} {
  const assets=new Map<string,DemoAsset>(),conflicts:RecoveryAssetConflict[]=[];
  for(const asset of left.assets)assets.set(`${asset.kind}:${asset.name}`,clone(asset));
  for(const asset of right.assets){
    const key=`${asset.kind}:${asset.name}`,prior=assets.get(key);
    if(prior&&prior.data!==asset.data){
      conflicts.push({key,left:clone(prior),right:clone(asset)});
      if(selections[key])assets.set(key,clone(selections[key]==='right'?asset:prior));else assets.delete(key);
    }else if(!prior)assets.set(key,clone(asset));
  }
  const photos=new Set([...left.assets,...right.assets].filter(asset=>asset.kind==='photo').map(asset=>asset.name).concat(left.missingPhotos,right.missingPhotos));
  const missingPhotos=[...photos].filter(name=>!assets.has(`photo:${name}`));
  const copy={...clone(left),id:uid(),kind:'device' as const,label:'Merged result',captured:localCaptureTimestamp(),revision:`merged-${uid()}`,path:'This browser / reviewed merge',book:clone(book),assets:[...assets.values()],missingPhotos,requiredPhotos:photos.size};
  validateDemoCopy(copy);
  return{copy,conflicts};
}

function addTable(book:Workbook,sheet:Sheet,name:string,headers:string[],rows:(string|number)[][]):void {
  if(!book.sheets.includes(sheet))book.sheets.push(sheet);
  book.tables.push({id:uid(),name,sheet:sheet.id,header:sheet.rows[0].id,
    columns:headers.map((name,i)=>({id:uid(),name,column:sheet.columns[i].id})),
    rows:rows.map((_,i)=>sheet.rows[i+1].id)});
  [headers,...rows].forEach((row,r)=>row.forEach((value,c)=>setInput(book,sheet,sheet.rows[r].id,sheet.columns[c].id,String(value))));
}

export function createRecoveryDemo():Workbook {
  const book=createDemo(),ingredients=book.sheets.find(s=>s.name==='Ingredients')!,meals=book.sheets.find(s=>s.name==='Meals')!;
  book.title='Everyday nutrition - synthetic demo';
  book.sheets=book.sheets.filter(s=>s.name!=='Daily log');
  book.tables=book.tables.filter(t=>book.sheets.some(s=>s.id===t.sheet));
  const ingredientRows=[
    ['Rolled oats',40,150,5,'cup'],['Greek yogurt',170,100,17,'tub'],['Blueberries',100,57,0.7,'g'],
    ['Red lentils',100,116,9,'g'],['Brown rice',100,123,2.7,'g'],['Chickpeas',100,164,8.9,'g'],
    ['Baby spinach',30,7,0.9,'cup'],['Salmon',100,208,20,'g'],['Avocado',100,160,2,'g'],
    ['Olive oil',14,119,0,'tbsp'],['Egg',50,72,6.3,'each'],['Tofu',100,144,17,'g'],
  ];
  book.tables=book.tables.filter(t=>t.sheet!==ingredients.id&&t.sheet!==meals.id);
  ingredients.cells={};meals.cells={};
  addTable(book,ingredients,'Ingredients',['Ingredient','Serving (g)','Calories (kcal)','Protein (g)','Conversion Unit','Calories per g'],
    ingredientRows.map(row=>[...row,'=[@[Calories (kcal)]]/[@[Serving (g)]]']));
  addTable(book,meals,'Meals',['Meal','Ingredient','Amount (g)','Calories','Notes'],[
    ['Blueberry breakfast','Rolled oats',60,225,'Photo: breakfast-demo.png'],
    ['Blueberry breakfast','Greek yogurt',170,100,'High-protein breakfast'],
    ['Blueberry breakfast','Blueberries',80,46,'Fresh fruit'],
    ['Lentil bowl','Red lentils',180,209,'Batch cooked'],
    ['Lentil bowl','Baby spinach',30,7,'Add after cooking'],
    ['Salmon rice bowl','Salmon',150,312,'Photo: dinner-demo.png'],
  ]);
  const master=blankSheet('Master',80,10);
  addTable(book,master,'Master',['Date','Food','Amount (g)','Calories','Protein (g)','Notes'],[
    ['2026-11-28','Blueberry breakfast',310,371,23,'Breakfast'],
    ['2026-11-28','Lentil bowl',210,216,17,'Lunch'],
    ['2026-11-27','Salmon rice bowl',350,558,35,'Dinner'],
    ['2026-11-27','Greek yogurt',170,100,17,'Snack'],
  ]);
  const units=blankSheet('Units',20,6),categories=blankSheet('Food groups',20,6);
  units.supporting=true;categories.supporting=true;
  addTable(book,units,'Units',['Unit','Grams'],[['g',1],['tbsp',14],['cup',240]]);
  addTable(book,categories,'FoodGroups',['Group','Example'],[['Grains','Rolled oats'],['Protein','Tofu'],['Vegetables','Baby spinach']]);
  book.sheets=[ingredients,meals,master,...book.sheets.filter(s=>![ingredients,meals,master,units,categories].includes(s)),units,categories];
  return book;
}

const pixel='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
export function makeCopy(book:Workbook,overrides:Partial<Omit<DemoCopy,'format'|'version'|'synthetic'>>={}):DemoCopy {
  return {
    format:'fnt-recovery-demo',version:1,synthetic:true,id:uid(),label:'Pixel - afternoon backup',
    device:'Pixel / Chrome',captured:'2026-11-28T14:13:40-07:00',revision:'demo-b28a140',path:'backups/pixel-chrome_26-11-28_14-13-40.fnt.json',
    book:clone(book),requiredPhotos:6,missingPhotos:[],kind:'backup',archive:true,
    assets:['breakfast-demo.png','dinner-demo.png','oats-demo.png','yogurt-demo.png','salmon-demo.png','lentils-demo.png'].map(name=>({name,kind:'photo',data:pixel})),
    ...overrides,
  };
}
export function scopeCounts(copy:DemoCopy):{tabs:number;records:number;photos:number;originals:number;supporting:number} {
  return {tabs:allSheets(copy.book).length,records:allTables(copy.book).filter(t=>!allSheets(copy.book).find(s=>s.id===t.sheet)?.supporting).reduce((n,t)=>n+t.rows.length,0),
    photos:copy.assets.filter(a=>a.kind==='photo').length,originals:copy.assets.filter(a=>a.kind==='excel').length,
    supporting:allSheets(copy.book).filter(s=>s.supporting).length};
}
export function historicalCopy(book:Workbook):DemoCopy {
  const old=clone(book),sheet=old.sheets.find(s=>s.name==='Ingredients')!;
  sheet.cells[key(sheet.rows[1].id,sheet.columns[2].id)].value=148;
  sheet.cells[key(sheet.rows[2].id,sheet.columns[3].id)].value=16;
  return makeCopy(old,{kind:'commit',archive:false,label:'Before breakfast correction',revision:'demo-9e72c31',
    captured:'2026-11-27T20:42:11-07:00',path:'fnt-data.json @ demo-9e72c31',requiredPhotos:6,
    missingPhotos:['salmon-demo.png','lentils-demo.png'],assets:makeCopy(book).assets.slice(0,4)});
}
export function validateDemoCopy(value:unknown):asserts value is DemoCopy {
  if(!value||typeof value!=='object')throw Error('Choose a synthetic Fnt demo fixture.');
  const item=value as Partial<DemoCopy>;
  if(item.format!=='fnt-recovery-demo'||item.version!==1||item.synthetic!==true||!item.book||
    typeof item.label!=='string'||typeof item.device!=='string'||typeof item.captured!=='string'||!Number.isFinite(Date.parse(item.captured))||
    typeof item.revision!=='string'||typeof item.path!=='string'||typeof item.id!=='string'||
    !Array.isArray(item.assets)||item.assets.length>1000||item.assets.some(a=>!a||!['photo','excel'].includes(a.kind)||typeof a.name!=='string'||typeof a.data!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(a.data)||a.data.length%4!==0||
      a.kind==='photo'&&!a.data.startsWith('iVBORw0KGgo')||a.kind==='excel'&&!a.data.startsWith('UEsD'))||
    new Set(item.assets.map(a=>a.kind+':'+a.name)).size!==item.assets.length||
    !Array.isArray(item.missingPhotos)||item.missingPhotos.some(n=>typeof n!=='string')||
    !Number.isSafeInteger(item.requiredPhotos)||item.requiredPhotos!<0||
    item.assets.filter(a=>a.kind==='photo').length+item.missingPhotos.length!==item.requiredPhotos) {
    throw Error('Invalid synthetic backup: contents, photo manifest or capture provenance failed validation. Nothing changed.');
  }
}
export function backupFilename(device:string,date=new Date()):string {
  const slug=device.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'this-device';
  const pad=(n:number)=>String(n).padStart(2,'0');
  return `${slug}_${pad(date.getFullYear()%100)}-${pad(date.getMonth()+1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}.fnt.json`;
}
export function localCaptureTimestamp(date=new Date()):string {
  const pad=(n:number)=>String(n).padStart(2,'0'),offset=-date.getTimezoneOffset(),sign=offset>=0?'+':'-';
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(Math.floor(Math.abs(offset)/60))}:${pad(Math.abs(offset)%60)}`;
}
