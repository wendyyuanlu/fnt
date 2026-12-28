import {compile,Engine,scalar,type Ast} from './formula';
import {addRow,blankSheet,clone,deleteColumn,deleteRows,fault,getCell,isFault,key,setInput,uid,type Scalar,type Sheet,type Table,type Workbook} from './model';
import {ingredientConsumptionCalculations,ingredientConsumptionOwner} from './ingredient-calculation';
import {writeGridBinding} from './reference-grid';
import type {IngredientIdentity} from './food-capture';

export interface Seasoning{
  id:string;name:string;ingredient:string;unit:string;perGram:number;gramsPerUnit:number;perBatch?:boolean;
  quantityDecimals?:number;gramDecimals?:number;
  source?:IngredientIdentity;
  checked?:boolean;baseGrams?:number;balancesSodium?:boolean;
  scale?:number;
}
export interface SodiumBalance{mgPer100g:number}
export interface Preset{id:string;name:string;recipes:Seasoning[];visible?:boolean;managed?:boolean}
export interface MarinadeLink{
  id:string;parent:string;preset:string;name:string;recipes:Seasoning[];
  managed?:boolean;
  rows:Record<string,string>;overrides:Record<string,number>;group?:string;
  sodium?:SodiumBalance;
}
export interface MarinadeState{links:MarinadeLink[];presets?:Preset[];mealIngredients?:import('./meal-ingredient').MealIngredientLink[];mealPlan?:{revision:1;headers:string[]};ingredientLinks?:import('./ingredient-links').IngredientAmountLink[]}
export const recipePresets=(book:Workbook):readonly Preset[]=>book.marinade?.presets??presets;
export const defaultSeasoning=(recipe:Seasoning)=>recipe.checked??['salt','pepper','soda','ginger','garlic','wine'].includes(recipe.id);
export const balancingSalt=(preset:Pick<Preset,'recipes'>)=>preset.recipes.find(recipe=>recipe.balancesSodium??recipe.id==='salt');
export interface MarinadeClipboard{
  sheet:string;links:MarinadeLink[];values:Record<string,Scalar>;
}
export interface MarinadePasteCell{fromRow:string;fromColumn:string;row:string;column:string}
const seasoning=(id:string,name:string,unit:Seasoning['unit'],perGram:number,gramsPerUnit:number,extra:Partial<Seasoning>={}):Seasoning=>({
  id,name,ingredient:id==='salt-after'?'Salt':name,unit,perGram,gramsPerUnit,quantityDecimals:2,gramDecimals:1,...extra,
});
const salt=seasoning('salt','Salt','tsp',.42/454,6);
const pepper=seasoning('pepper','Pepper','tsp',.42/454,6);
const soda=seasoning('soda','Baking soda','tsp',.32/454,4.8);
const wine=seasoning('wine','Rice wine','tbsp',1.42/454,15);
const soy=seasoning('soy','Soy sauce','tbsp',1/454,15,{quantityDecimals:undefined,gramDecimals:undefined});
const koji=seasoning('koji','Shio koji','g',.075,1,{quantityDecimals:undefined,gramDecimals:undefined});
const after=seasoning('salt-after','Salt after shio koji','tsp',.25/454,6,{quantityDecimals:undefined,gramDecimals:undefined});
const italian=seasoning('italian','Italian seasoning','tsp',(2/3)/930,1);
export const presets:Preset[]=[
  {id:'general',name:'Meat marinade',recipes:[salt,pepper,soda,wine,soy,koji,after,seasoning('egg','Egg white','g',25/454,1,{quantityDecimals:undefined,gramDecimals:undefined}),seasoning('oil','Oil','tsp',1.14/454,4.5),italian]},
  {id:'air-fry',name:'Breast air fry',recipes:[salt,{...pepper,perGram:.21/454},soda,seasoning('ginger','Ginger','g',16/926,1,{gramDecimals:2}),seasoning('garlic','Garlic','g',10/926,1,{gramDecimals:2}),wine,seasoning('water','Water','g',40/926,1,{gramDecimals:2}),soy,koji,after,italian]},
];
export const mealHeaders=['Meal','Date','Portions','Ingredient','Amount (g)','Amount','Unit','OG unit','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','isMeal'];
export const ingredientHeaders=['Ingredient','Serving (g)','Conversion Amount','Conversion Unit','Calories (kcal)','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)'];
const fields=(t:Table,names:Record<string,string>)=>new Map(Object.entries(names).map(([field,name])=>{
  const column=t.columns.find(c=>c.name===name);if(!column)throw Error(`Missing ${name} column.`);return[field,column.column];
}));
export function meals(book:Workbook){
  const table=book.tables.find(t=>t.name==='Meals'),ingredients=book.tables.find(t=>t.name==='Ingredients');
  const sheet=book.sheets.find(s=>s.id===table?.sheet),source=book.sheets.find(s=>s.id===ingredients?.sheet);
  if(!table||!sheet||!ingredients||!source)throw Error('Restore the Meals and Ingredients tables.');
  const target=fields(table,{food:'Ingredient',weight:'Amount (g)',amount:'Amount',unit:'Unit',calories:'Calories',protein:'Protein (g)',fat:'Fat (g)',carbs:'Carbs (g)',sugar:'Sugar (g)',sodium:'Sodium (mg)'});
  const origin=fields(ingredients,{food:'Ingredient',weight:'Serving (g)',amount:'Conversion Amount',unit:'Conversion Unit',calories:'Calories (kcal)',protein:'Protein (g)',fat:'Fat (g)',carbs:'Carbs (g)',sugar:'Sugar (g)',sodium:'Sodium (mg)'});
  return{table,sheet,ingredients,source,target,origin};
}
export function numberAt(book:Workbook,sheet:Sheet,row:string,column:string):number{
  const value=scalar(new Engine(book).cell(sheet.id,row,column));
  if(typeof value!=='number'||!Number.isFinite(value)||value<=0)throw Error('Enter a positive meat weight in Amount (g), or a compatible Amount and Unit.');
  return value;
}
export const linkFor=(book:Workbook,parent:string)=>book.marinade?.links.find(link=>link.parent===parent);
const literal=(value:number|string):Ast=>({kind:'literal',value});
const multiply=(left:Ast,right:Ast):Ast=>({kind:'binary',op:'*',left,right});
const round=(ast:Ast,decimals:number|undefined):Ast=>decimals===undefined?ast:{kind:'call',name:'ROUND',args:[ast,literal(decimals)]};
export function recipeAst(sheet:string,parent:string,column:string,recipe:Seasoning,grams:boolean):Ast{
  const ref:Ast={kind:'ref',sheet,row:parent,column,absRow:true,absCol:true};
  const quantity=round(recipe.perBatch?literal(recipe.perGram):multiply(ref,literal(recipe.perGram)),recipe.quantityDecimals);
  const unscaled=grams?round(multiply(quantity,literal(recipe.gramsPerUnit)),recipe.gramDecimals):quantity;
  const value=recipe.scale===undefined||recipe.scale===1?unscaled:multiply(unscaled,literal(recipe.scale));
  return{kind:'call',name:'IF',args:[{kind:'binary',op:'>',left:ref,right:literal(0)},value,{kind:'error',value:fault('#VALUE!','Needs a positive meat weight. Open the linked marinade to resolve it.')} ]};
}
export function measured(recipe:Seasoning,weight:number){
  const rounded=(n:number,d:number|undefined)=>d===undefined?n:Math.round((n+Number.EPSILON)*10**d)/10**d;
  const quantity=rounded((recipe.perBatch?1:weight)*recipe.perGram,recipe.quantityDecimals);
  const scale=recipe.scale??1;
  return{quantity:quantity*scale,grams:rounded(quantity*recipe.gramsPerUnit,recipe.gramDecimals)*scale};
}
export const fmt=(n:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
function ingredientsRow(book:Workbook,name:string){
  const c=meals(book),rows=c.ingredients.rows.filter(r=>getCell(c.source,r,c.origin.get('food')!).value===name);
  if(rows.length!==1)throw Error(`Choose an exact Ingredients record for ${name} before adding it.`);
  return rows[0];
}
export function seasoningSource(book:Workbook,recipe:Seasoning):IngredientIdentity{
  const c=meals(book),source=recipe.source??{table:c.ingredients.id,row:ingredientsRow(book,recipe.ingredient)};
  if(source.table!==c.ingredients.id||!c.ingredients.rows.includes(source.row))throw Error(`The Ingredients record for ${recipe.name} is unavailable. Choose it again.`);
  return source;
}
export function chooseSeasoningSource(book:Workbook,recipe:Seasoning,source:IngredientIdentity):Seasoning{
  const c=meals(book),engine=new Engine(book),selected={...recipe,source};seasoningSource(book,selected);
  const read=(field:string)=>scalar(engine.cell(c.source.id,source.row,c.origin.get(field)!));
  let gramsPerUnit=1;
  if(recipe.unit!=='g'){
    const grams=read('weight'),amount=read('amount'),unit=read('unit');
    const factor=scalar(engine.evaluate({kind:'call',name:'UNITFACTOR',args:[literal(recipe.unit),literal(String(unit??''))]},c.source.id,source.row,c.origin.get('unit')!));
    if(typeof grams!=='number'||grams<=0||typeof amount!=='number'||amount<=0||typeof factor!=='number'||!Number.isFinite(factor)||factor<=0)throw Error(`No gram conversion for ${read('food')} in ${recipe.unit}. Choose a compatible Ingredients record.`);
    gramsPerUnit=grams/amount*factor;
  }
  return{...selected,ingredient:String(read('food')??''),gramsPerUnit};
}
function sodiumRate(book:Workbook,recipe:Seasoning):number{
  const c=meals(book),source=seasoningSource(book,recipe),engine=new Engine(book);
  const sodium=scalar(engine.cell(c.source.id,source.row,c.origin.get('sodium')!)),grams=scalar(engine.cell(c.source.id,source.row,c.origin.get('weight')!));
  if(typeof sodium!=='number'||!Number.isFinite(sodium)||sodium<0||typeof grams!=='number'||!Number.isFinite(grams)||grams<=0)throw Error(`Enter sodium and positive serving grams for ${recipe.ingredient}; balancing cannot guess missing data.`);
  return sodium/grams;
}
export function marinadeSodium(book:Workbook,preset:Preset,selected:readonly string[],overrides:Record<string,number>,weight:number,balance?:SodiumBalance){
  if(!Number.isFinite(weight)||weight<=0)throw Error('Enter a positive meat weight.');
  const recipes=preset.recipes.filter(recipe=>selected.includes(recipe.id)),grams:Record<string,number>={},sodium:Record<string,number>={};
  for(const recipe of recipes){
    const value=overrides[recipe.id]??measured(recipe,weight).grams;
    if(!Number.isFinite(value)||value<0)throw Error(`Enter zero or positive grams for ${recipe.name}.`);
    grams[recipe.id]=value;sodium[recipe.id]=value*sodiumRate(book,recipe);
  }
  let target:number|undefined;
  if(balance){
    if(!Number.isFinite(balance.mgPer100g)||balance.mgPer100g<0)throw Error('Enter a sodium target of zero or more mg per 100 g of meat.');
    const salt=balancingSalt(preset);
    if(!salt||!selected.includes(salt.id))throw Error('Select the recipe’s salt-balancing ingredient to balance sodium.');
    if(overrides[salt.id]!==undefined)throw Error('Salt must stay linked while sodium balancing is on.');
    const rate=sodiumRate(book,salt);
    if(rate<=0)throw Error('Choose a Salt record with sodium greater than zero.');
    target=weight*balance.mgPer100g/100;
    const other=recipes.filter(recipe=>recipe.id!==salt.id).reduce((sum,recipe)=>sum+sodium[recipe.id],0);
    grams[salt.id]=Math.floor(Math.max(0,(target-other)/rate)*100+1e-9)/100;
    sodium[salt.id]=grams[salt.id]*rate;
  }
  const total=Object.values(sodium).reduce((sum,value)=>sum+value,0);
  return{grams,sodium,total,target,excess:target===undefined?0:Math.max(0,total-target)};
}
function balanceSalt(book:Workbook,link:MarinadeLink):void{
  if(!link.sodium)return;
  const c=meals(book),salt=balancingSalt(link)!;
  const ref=(sheet:string,row:string,column:string):Ast=>({kind:'ref',sheet,row,column,absRow:true,absCol:true});
  const call=(name:string,...args:Ast[]):Ast=>({kind:'call',name,args}),binary=(op:string,left:Ast,right:Ast):Ast=>({kind:'binary',op,left,right});
  const rate=(recipe:Seasoning):Ast=>{
    const source=seasoningSource(book,recipe),sodium=ref(c.source.id,source.row,c.origin.get('sodium')!),grams=ref(c.source.id,source.row,c.origin.get('weight')!);
    return call('IF',call('AND',call('ISNUMBER',sodium),binary('>=',sodium,literal(0)),call('ISNUMBER',grams),binary('>',grams,literal(0))),binary('/',sodium,grams),{kind:'error',value:fault('#N/A',`Missing sodium or serving grams for ${recipe.ingredient}. Open the marinade to resolve it.`)});
  };
  const parent=ref(c.sheet.id,link.parent,c.target.get('weight')!),target=binary('/',multiply(parent,literal(link.sodium.mgPer100g)),literal(100));
  const other=call('SUM',...link.recipes.filter(recipe=>recipe.id!==salt.id&&link.rows[recipe.id]).map(recipe=>multiply(ref(c.sheet.id,link.rows[recipe.id],c.target.get('weight')!),rate(recipe))));
  const saltRate=rate(salt),remaining=call('MAX',literal(0),binary('/',binary('-',target,other),saltRate));
  const grams= binary('/',call('INT',binary('+',multiply(remaining,literal(100)),literal(1e-9))),literal(100));
  const formula=call('IF',call('AND',binary('>',parent,literal(0)),binary('>',saltRate,literal(0))),grams,{kind:'error',value:fault('#VALUE!','Sodium balancing needs positive meat weight and a Salt record with sodium.')});
  c.sheet.cells[key(link.rows[salt.id],c.target.get('weight')!)]={formula,format:{number:'0.00'}};
  c.sheet.cells[key(link.rows[salt.id],c.target.get('amount')!)]={formula:binary('/',ref(c.sheet.id,link.rows[salt.id],c.target.get('weight')!),literal(salt.gramsPerUnit)),format:{number:'0.00'}};
}
function addMarinadeBrandExamples(book:Workbook):boolean{
  if(book.id!=='fnt-marinade-demo-v1')return false;
  const c=meals(book);let changed=false;
  for(const [name,sodium]of [['Soy sauce · Less sodium',450],['Soy sauce · Sodium not entered',null]] as const){
    if(c.ingredients.rows.some(row=>getCell(c.source,row,c.origin.get('food')!).value===name))continue;
    const at=Math.max(...c.ingredients.rows.map(row=>c.source.rows.findIndex(item=>item.id===row)))+1,row=addRow(book,c.source,at,c.ingredients).id;
    [name,15,1,'tbsp',10,1,0,1,0,sodium].forEach((value,index)=>setInput(book,c.source,row,c.ingredients.columns[index].column,value===null?'':String(value)));
    changed=true;
  }
  return changed;
}
function setNutrition(book:Workbook,row:string,preserveCustom=false){
  const c=meals(book),binding=getCell(c.sheet,row,c.target.get('food')!).binding;
  if(binding?.table!==c.ingredients.id){
    if(linkFor(book,row))for(const field of ['calories','protein','fat','carbs','sugar','sodium']){
      c.sheet.cells[key(row,c.target.get(field)!) ]={formula:{kind:'error',value:fault('#N/A',"Choose an Ingredients record to calculate nutrition. The marinade still follows this row's Amount (g).")}};
    }
    return;
  }
  const result=ingredientConsumptionCalculations({sheet:c.sheet.id,row,fields:c.target},{sheet:c.source.id,row:binding.row,fields:c.origin});
  const owner=preserveCustom?ingredientConsumptionOwner({sheet:c.sheet.id,fields:c.target},{sheet:c.source.id,fields:c.origin},row=>c.ingredients.rows.includes(row)):undefined;
  for(const [field,formula]of result.nutrition){
    const column=c.target.get(field)!,cell=getCell(c.sheet,row,column);
    if(owner&&(cell.formula||cell.calculation||cell.value!==undefined&&cell.value!==null&&cell.value!=='')&&!owner.ownsInherited(cell.formula??cell.calculation,row,field,binding.row))continue;
    c.sheet.cells[key(row,column)]={formula,format:{number:'0.00'}};
  }
}
function groupMarinade(book:Workbook,link:MarinadeLink):void{
  const c=meals(book),details=new Set(Object.values(link.rows)),members=[link.parent,...c.sheet.rows.filter(row=>details.has(row.id)).map(row=>row.id)];
  link.group??=link.id;
  const group=c.sheet.groups.find(group=>group.id===link.group);
  if(group)group.members=members;
  else c.sheet.groups.push({id:link.group,axis:'row',kind:'summary',table:c.table.id,members,collapsed:false,label:link.name});
}
export function clearInheritedMarinadeQuantities(book:Workbook):boolean{
  const c=meals(book),weight=c.target.get('weight')!,amount=c.target.get('amount')!,unit=c.target.get('unit')!;
  const links=book.marinade?.links??[],owned=new Set(links.flatMap(link=>[link.parent,...Object.values(link.rows)]));
  let changed=false;
  for(const row of c.table.rows){
    if(owned.has(row)||getCell(c.sheet,row,unit).value)continue;
    const grams=getCell(c.sheet,row,weight).formula,quantity=getCell(c.sheet,row,amount).formula;
    if(!grams||!quantity||!links.some(link=>link.recipes.some(recipe=>JSON.stringify(grams)===JSON.stringify(recipeAst(c.sheet.id,link.parent,weight,recipe,true))&&JSON.stringify(quantity)===JSON.stringify(recipeAst(c.sheet.id,link.parent,weight,recipe,false)))))continue;
    for(const field of ['weight','amount','calories','protein','fat','carbs','sugar','sodium']){
      const column=c.target.get(field)!,cell=getCell(c.sheet,row,column);
      if(!cell.formula)continue;
      const {formula,calculation,...retained}=cell;c.sheet.cells[key(row,column)]={...retained,value:null};
    }
    changed=true;
  }
  return changed;
}
export function captureMarinadeClipboard(book:Workbook,sheet:string,rows:readonly string[]):MarinadeClipboard|undefined{
  const c=meals(book);if(sheet!==c.sheet.id)return;
  const selected=new Set(rows),links=book.marinade?.links.filter(link=>[link.parent,...Object.values(link.rows)].some(row=>selected.has(row)))??[];
  if(!links.length)return;
  const values:Record<string,Scalar>={},engine=new Engine(book);
  for(const link of links)for(const row of Object.values(link.rows))for(const field of c.table.columns){
    const cell=getCell(c.sheet,row,field.column);
    if(cell.formula)values[key(row,field.column)]=scalar(engine.cell(sheet,row,field.column));
  }
  return{sheet,links:clone(links),values};
}
export function pasteMarinadeClipboard(book:Workbook,source:MarinadeClipboard|undefined,sheet:string,placements:readonly MarinadePasteCell[]):void{
  if(!source)return;
  const destination=book.sheets.find(s=>s.id===sheet);if(!destination)throw Error('The paste sheet was removed.');
  for(const cell of placements){
    const address=key(cell.fromRow,cell.fromColumn);
    if(!Object.prototype.hasOwnProperty.call(source.values,address))continue;
    const value=source.values[address];
    if(isFault(value))throw Error('Fix unavailable source seasoning amounts before copying them.');
    const {formula,calculation,...retained}=getCell(destination,cell.row,cell.column);
    destination.cells[key(cell.row,cell.column)]={...retained,value};
  }
  const c=meals(book);if(sheet!==c.sheet.id)return;
  const mapped=new Map<string,Map<string,string>>();
  for(const cell of placements)if(cell.column===cell.fromColumn&&c.table.rows.includes(cell.row)){
    let columns=mapped.get(cell.fromRow);if(!columns)mapped.set(cell.fromRow,columns=new Map());
    columns.set(cell.fromColumn,cell.row);
  }
  const record=(row:string)=>{
    const columns=mapped.get(row),targets=c.table.columns.map(field=>columns?.get(field.column));
    return targets.every(target=>target!==undefined&&target===targets[0])?targets[0]:undefined;
  };
  for(const original of source.links){
    const parent=record(original.parent),rows=Object.fromEntries(Object.entries(original.rows).map(([id,row])=>[id,record(row)]));
    if(!parent||Object.values(rows).some(row=>row===undefined))continue;
    if(parent===original.parent&&sheet===source.sheet)throw Error('Paste the copied group into different, unused rows.');
    const targets=new Set([parent,...Object.values(rows)]);
    if(book.marinade?.links.some(link=>[link.parent,...Object.values(link.rows)].some(row=>targets.has(row))))throw Error('Paste into rows outside an existing linked marinade group.');
    const copiedRows:Record<string,string>={};
    for(const [id,row]of Object.entries(rows)){if(!row)throw Error('The pasted seasoning row is unavailable.');copiedRows[id]=row;}
    const link:MarinadeLink={...clone(original),id:uid(),parent,rows:copiedRows,group:undefined};
    book.marinade??={links:[]};book.marinade.links.push(link);
    for(const recipe of link.recipes){
      const row=link.rows[recipe.id];if(!row)continue;
      const override=link.overrides[recipe.id];
      c.sheet.cells[key(row,c.target.get('weight')!)]=override===undefined?{formula:recipeAst(sheet,parent,c.target.get('weight')!,recipe,true)}:{value:override};
      c.sheet.cells[key(row,c.target.get('amount')!)]=override===undefined?{formula:recipeAst(sheet,parent,c.target.get('weight')!,recipe,false)}:{value:override/recipe.gramsPerUnit};
      setNutrition(book,row);
    }
    balanceSalt(book,link);setNutrition(book,parent);groupMarinade(book,link);
  }
}
export function upgradeMarinadeGroups(book:Workbook):boolean{
  const c=meals(book);let changed=addMarinadeBrandExamples(book);
  changed=clearInheritedMarinadeQuantities(book)||changed;
  for(const row of c.sheet.rows)if(row.height===46&&isProtein(book,row.id)){delete row.height;changed=true;}
  const presetsSheet=book.sheets.find(sheet=>sheet.id==='marinade-presets');
  if(presetsSheet){
    const starch=new Set(book.tables.filter(table=>table.sheet===presetsSheet.id).flatMap(table=>table.columns.filter(column=>column.name==='Corn starch').map(column=>column.column)));
    for(const column of starch){deleteColumn(book,presetsSheet,column);changed=true;}
  }
  for(const link of book.marinade?.links??[]){
    if(link.group)continue;
    for(const id of Object.values(link.rows)){
      const row=c.sheet.rows.find(row=>row.id===id);
      if(row?.height===38)delete row.height;
    }
    groupMarinade(book,link);changed=true;
  }
  return changed;
}
export function applyMarinade(book:Workbook,parent:string,preset:Preset,selected:readonly string[],overrides:Record<string,number>={},sodium?:SodiumBalance):void{
  const c=meals(book);if(!c.table.rows.includes(parent))throw Error('The protein row was removed.');
  numberAt(book,c.sheet,parent,c.target.get('weight')!);
  const chosen=new Set(selected);
  if(!chosen.size)throw Error('Select at least one seasoning.');
  if([...chosen].some(id=>!preset.recipes.some(r=>r.id===id)))throw Error('A seasoning is not in this marinade.');
  if(!preset.managed){
    if(!sodium&&chosen.has('salt')&&(chosen.has('soy')||chosen.has('koji')))throw Error('Regular salt with soy sauce or shio koji needs sodium balancing. Turn it on or uncheck regular salt.');
    if(chosen.has('salt-after')&&!chosen.has('koji'))throw Error('Salt after shio koji requires shio koji. Select it or uncheck this salt.');
    if(!sodium&&chosen.has('soy')&&chosen.has('koji'))throw Error('Choose either soy sauce or shio koji as the salty base.');
  }
  for(const value of Object.values(overrides))if(!Number.isFinite(value)||value<0)throw Error('An override must be zero or a positive number of grams.');
  for(const recipe of preset.recipes)if(!Number.isFinite(recipe.scale??1)||(recipe.scale??1)<0)throw Error('Scale must be a finite number of zero or more.');
  for(const recipe of preset.recipes.filter(r=>chosen.has(r.id)))seasoningSource(book,recipe);
  if(sodium)marinadeSodium(book,preset,selected,overrides,numberAt(book,c.sheet,parent,c.target.get('weight')!),sodium);
  book.marinade??={links:[]};
  let link=linkFor(book,parent);
  if(!link){link={id:uid(),parent,preset:preset.id,name:preset.name,recipes:clone(preset.recipes),rows:{},overrides:{}};book.marinade.links.push(link);}
  const removed=Object.entries(link.rows).filter(([id])=>!chosen.has(id));
  if(removed.length)deleteRows(book,c.sheet,removed.map(([,row])=>row));
  for(const [id]of removed)delete link.rows[id];
  link.preset=preset.id;link.name=preset.name;link.managed=preset.managed;link.recipes=clone(preset.recipes);link.overrides={...overrides};link.sodium=sodium?{...sodium}:undefined;
  let at=c.sheet.rows.findIndex(r=>r.id===parent)+1;
  for(const recipe of preset.recipes.filter(r=>chosen.has(r.id))){
    const row=link.rows[recipe.id]??addRow(book,c.sheet,at,c.table).id;link.rows[recipe.id]=row;
    at=c.sheet.rows.findIndex(r=>r.id===row)+1;
    writeGridBinding(book,c.sheet,row,c.target.get('food')!,{...seasoningSource(book,recipe),column:c.ingredients.columns.find(f=>f.column===c.origin.get('food'))!.id});
    const override=overrides[recipe.id];
    c.sheet.cells[key(row,c.target.get('weight')!)]=override===undefined?{formula:recipeAst(c.sheet.id,parent,c.target.get('weight')!,recipe,true),format:{number:'0.00'}}:{value:override,format:{number:'0.00'}};
    c.sheet.cells[key(row,c.target.get('amount')!)]=override===undefined?{formula:recipeAst(c.sheet.id,parent,c.target.get('weight')!,recipe,false),format:{number:'0.00'}}:{value:override/recipe.gramsPerUnit,format:{number:'0.00'}};
    setInput(book,c.sheet,row,c.target.get('unit')!,recipe.unit);
    setInput(book,c.sheet,row,c.table.columns.find(f=>f.name==='OG unit')!.column,recipe.unit);
    setInput(book,c.sheet,row,c.table.columns.find(f=>f.name==='isMeal')!.column,'FALSE');
    setNutrition(book,row);
  }
  balanceSalt(book,link);groupMarinade(book,link);
}
export function freezeMarinade(book:Workbook,parent:string):void{
  const link=linkFor(book,parent);if(!link)throw Error('This protein has no linked marinade.');
  const c=meals(book),engine=new Engine(book),values=Object.values(link.rows).map(row=>({row,grams:scalar(engine.cell(c.sheet.id,row,c.target.get('weight')!)),amount:scalar(engine.cell(c.sheet.id,row,c.target.get('amount')!))}));
  if(values.some(value=>typeof value.grams!=='number'||typeof value.amount!=='number'))throw Error('Fix the meat weight before freezing amounts.');
  for(const value of values){
    setInput(book,c.sheet,value.row,c.target.get('weight')!,String(value.grams));
    setInput(book,c.sheet,value.row,c.target.get('amount')!,String(value.amount));
  }
  book.marinade!.links=book.marinade!.links.filter(item=>item!==link);
}
export function removeMarinade(book:Workbook,parent:string):void{
  const link=linkFor(book,parent);if(!link)throw Error('This protein has no linked marinade.');
  const c=meals(book);deleteRows(book,c.sheet,Object.values(link.rows));
  book.marinade!.links=book.marinade!.links.filter(item=>item!==link);
}
export function isProtein(book:Workbook,row:string):boolean{
  if(linkFor(book,row))return true;
  const c=meals(book),binding=getCell(c.sheet,row,c.target.get('food')!).binding;
  if(binding?.table!==c.ingredients.id)return false;
  const name=String(getCell(c.source,binding.row,c.origin.get('food')!).value??'');
  return ['Chicken breast','Ground turkey breast, 99/1','Extra firm tofu'].includes(name);
}
export function initializeMealHeader(book:Workbook,row:string):void{
  const c=meals(book);
  if(!c.table.rows.includes(row))throw Error('The new meal header must belong to Meals.');
  const marker=c.table.columns.find(column=>column.name==='isMeal')!;
  setInput(book,c.sheet,row,marker.column,'TRUE');
  for(const field of ['calories','protein','fat','carbs','sugar','sodium']){
    const column=c.table.columns.find(column=>column.column===c.target.get(field))!;
    const text=`=IF(Meals[@[isMeal]],IF(AND(ISNUMBER(Meals[@[Portions]]),Meals[@[Portions]]>0),SUM(RECIPECONTENTS(Meals[${column.name}],Meals[isMeal]))/Meals[@[Portions]],#VALUE!),"")`;
    c.sheet.cells[key(row,column.column)]={formula:compile(text,book,c.sheet.id,row,column.column),original:text};
  }
}
export function normalizeMarinadeEdit(before:Workbook,book:Workbook):void{
  const c=meals(book),old=meals(before),weight=c.target.get('weight')!,amount=c.target.get('amount')!,unit=c.target.get('unit')!;
  const rebalanced=new Set<string>();
  for(const link of book.marinade?.links??[]){
    const removed=Object.entries(link.rows).filter(([,row])=>!c.table.rows.includes(row));
    if(!removed.length)continue;
    for(const [id]of removed){delete link.rows[id];delete link.overrides[id];}
    if(link.sodium){
      const salt=balancingSalt(link);
      if(!salt||!link.rows[salt.id])link.sodium=undefined;
      else rebalanced.add(link.rows[salt.id]);
    }
    balanceSalt(book,link);groupMarinade(book,link);
  }
  clearInheritedMarinadeQuantities(book);
  const attached=new Set([...(book.marinade?.links.flatMap(link=>Object.values(link.rows))??[]),...(book.marinade?.ingredientLinks?.map(link=>link.row)??[]),...(before.marinade?.ingredientLinks?.map(link=>link.row)??[])]);
  for(const row of c.table.rows){
    const binding=getCell(c.sheet,row,c.target.get('food')!).binding;
    const oldBinding=getCell(old.sheet,row,old.target.get('food')!).binding;
    if(!isProtein(book,row)&&binding?.table!==c.ingredients.id){
      if(oldBinding?.table===old.ingredients.id){
        const food=scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('food')!)),empty=food===null||food==='';
        for(const field of ['calories','protein','fat','carbs','sugar','sodium']){
          c.sheet.cells[key(row,c.target.get(field)!)]=empty?{value:null}:{formula:{kind:'error',value:fault('#N/A','Choose an Ingredients record to calculate nutrition.')}};
        }
      }
      continue;
    }
    if(!attached.has(row)){
      if(JSON.stringify(getCell(c.sheet,row,weight))===JSON.stringify(getCell(old.sheet,row,weight))&&JSON.stringify([getCell(c.sheet,row,amount),getCell(c.sheet,row,unit)])!==JSON.stringify([getCell(old.sheet,row,amount),getCell(old.sheet,row,unit)])){
        const source=getCell(c.sheet,row,c.target.get('food')!).binding;
        const origin=source?.table===c.ingredients.id?{sheet:c.source.id,row:source.row,fields:c.origin}:{sheet:c.sheet.id,row,fields:new Map<string,string>()};
        const result=ingredientConsumptionCalculations({sheet:c.sheet.id,row,fields:c.target},origin);
        c.sheet.cells[key(row,weight)]={formula:result.weight,format:{number:'0.00'}};
      }else if(JSON.stringify(getCell(c.sheet,row,weight))!==JSON.stringify(getCell(old.sheet,row,weight))&&!getCell(c.sheet,row,weight).formula){
        c.sheet.cells[key(row,amount)]={value:null};
      }
    }
    setNutrition(book,row,!isProtein(book,row));
  }
  for(const link of before.marinade?.links??[]){
    const current=linkFor(book,link.parent);if(!current)continue;
    if(!c.table.rows.includes(link.parent))throw Error('Use Delete all in the marinade before deleting its protein.');
    for(const [id,row]of Object.entries(current.rows)){
      if(current.overrides[id]!==undefined)continue;
      if(link.rows[id]!==row||JSON.stringify(link.overrides)!==JSON.stringify(current.overrides)||link.preset!==current.preset||JSON.stringify(link.recipes)!==JSON.stringify(current.recipes)||JSON.stringify(link.sodium)!==JSON.stringify(current.sodium))continue;
      for(const column of [weight,amount,unit,c.target.get('food')!]){
        if(rebalanced.has(row)&&(column===weight||column===amount))continue;
        if(JSON.stringify(getCell(old.sheet,row,column))!==JSON.stringify(getCell(c.sheet,row,column)))throw Error('This seasoning is linked. Open the marinade and uncheck Linked beside this ingredient to edit its grams.');
      }
    }
  }
}
export function createMarinadeDemo():Workbook{
  const meal=blankSheet('Meals',35,17),marinade=blankSheet('Meat marinade',19,14),ingredients=blankSheet('Ingredients',30,12);
  meal.id='marinade-meals';marinade.id='marinade-presets';ingredients.id='marinade-ingredients';
  const book:Workbook={schema:1,id:'fnt-marinade-demo-v1',title:'Fnt',revision:0,sheets:[meal,marinade,ingredients],tables:[],names:[],pickerSources:{},marinade:{links:[]}};
  const table=(s:Sheet,name:string,headers:string[],at:number,count:number)=>{
    const t:Table={id:uid(),name,sheet:s.id,header:s.rows[at].id,rows:s.rows.slice(at+1,at+1+count).map(r=>r.id),columns:headers.map((name,i)=>({id:uid(),column:s.columns[i].id,name}))};
    book.tables.push(t);headers.forEach((name,i)=>setInput(book,s,t.header,s.columns[i].id,name));return t;
  };
  const ingredient=table(ingredients,'Ingredients',ingredientHeaders,0,16);
  const data:(string|number)[][]=[
    ['Chicken breast',100,100,'g',120,22.5,2.6,0,0,45],['Ground turkey breast, 99/1',100,100,'g',106.2,24.78,.885,0,0,79.65],['Extra firm tofu',100,100,'g',106,10.6,3.5,3.5,1.2,17.6],
    ['Salt',6,1,'tsp',0,0,0,0,0,2325],['Pepper',6,1,'tsp',15,0,0,3.8,0,1.2],['Baking soda',4.8,1,'tsp',0,0,0,0,0,1259],['Corn starch',15,1,'tbsp',57,0,0,13.7,0,1.4],
    ['Ginger',100,100,'g',80,1.8,.8,17.8,1.7,13],['Garlic',100,100,'g',149,6.4,.5,33.1,1,17],['Rice wine',15,1,'tbsp',15,0,0,1,0,0],['Water',100,100,'g',0,0,0,0,0,0],
    ['Soy sauce',15,1,'tbsp',10,1,0,1,0,900],['Shio koji',100,100,'g',150,3,0,32,20,3700],['Italian seasoning',1,1,'tsp',3,.1,.1,.5,0,.2],['Egg white',100,100,'g',52,11,0,.7,.7,166],['Oil',4.5,1,'tsp',40,0,4.5,0,0,0],
  ];
  data.forEach((values,i)=>values.forEach((value,j)=>setInput(book,ingredients,ingredient.rows[i],ingredients.columns[j].id,String(value))));
  const t=table(meal,'Meals',mealHeaders,0,6);
  meal.columns[0].width=190;meal.columns[3].width=235;meal.columns[4].width=72;meal.columns[5].width=95;meal.columns[6].width=80;
  const c=meals(book);
  for(const [index,name,grams]of [[0,'Chicken breast',615],[3,'Ground turkey breast, 99/1',453]] as const){
    const row=t.rows[index],source=ingredientsRow(book,name);
    setInput(book,meal,row,meal.columns[0].id,index===0?'Air-fried chicken':'Turkey bowl');
    setInput(book,meal,row,meal.columns[2].id,'2');
    writeGridBinding(book,meal,row,c.target.get('food')!,{table:ingredient.id,row:source,column:ingredient.columns[0].id});
    setInput(book,meal,row,c.target.get('weight')!,String(grams));
    setInput(book,meal,row,c.target.get('unit')!,'g');setNutrition(book,row);
  }
  meal.validations.push({id:uid(),rows:meal.rows.slice(1).map(r=>r.id),columns:[c.target.get('food')!],source:'=Ingredients[Ingredient]',sheet:meal.id,extendRows:true});
  meal.validations.push({id:uid(),rows:meal.rows.slice(1).map(r=>r.id),columns:[c.target.get('unit')!],source:'',sheet:meal.id,values:['g','kg','oz','lb','tsp','tbsp'],extendRows:true});
  for(const [i,preset]of presets.entries()){
    const at=i===0?1:7,t=table(marinade,i===0?'MarinadeGeneral':'MarinadeAirFry',['Meat (g)',...preset.recipes.map(r=>r.name)],at,1),row=t.rows[0];
    setInput(book,marinade,marinade.rows[at-1].id,marinade.columns[0].id,preset.name);
    setInput(book,marinade,row,marinade.columns[0].id,i===0?'453':'615');
    preset.recipes.forEach((recipe,j)=>{marinade.cells[key(row,marinade.columns[j+1].id)]={formula:recipeAst(marinade.id,row,marinade.columns[0].id,recipe,true),format:{number:'0.00'}};});
    marinade.rows.find(r=>r.id===row)!.height=40;
    marinade.rows.find(r=>r.id===t.header)!.height=35;
  }
  marinade.columns.forEach(column=>{column.width=140;});
  addMarinadeBrandExamples(book);return book;
}
