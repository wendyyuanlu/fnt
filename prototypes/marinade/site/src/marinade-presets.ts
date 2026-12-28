import {Engine,scalar} from './formula';
import {blankSheet,clone,getCell,key,setInput,uid,type Workbook} from './model';
import {writeGridBinding} from './reference-grid';
import {balancingSalt,defaultSeasoning,presets,recipePresets,seasoningSource,type Preset,type Seasoning} from './marinade';

export const managerSheetId='marinade-manager';
export function fieldNumber(text:string):number{
  const fraction=/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(text.trim());
  return fraction?Number(fraction[1])/Number(fraction[2]):text.trim()===''?NaN:Number(text);
}
export function ruleFields(recipe:Seasoning){
  const base=recipe.baseGrams??(['ginger','garlic','water'].includes(recipe.id)?926:recipe.id==='italian'?930:recipe.id==='koji'?100:454);
  const amount=recipe.perGram*base;
  return{base,amount:Math.abs(amount-2/3)<1e-12?'2/3':String(Number(amount.toPrecision(14)))};
}
export function readableRule(recipe:Seasoning):string{
  const {base,amount}=ruleFields(recipe),quantity=`meat grams ÷ ${base} × ${amount}`;
  const rounded=recipe.quantityDecimals===undefined?quantity:`ROUND(${quantity}, ${recipe.quantityDecimals})`;
  return`Quantity (${recipe.unit}) = ${rounded}\nGrams = ${recipe.gramDecimals===undefined?`quantity × ${recipe.gramsPerUnit}`:`ROUND(quantity × ${recipe.gramsPerUnit}, ${recipe.gramDecimals})`}`;
}
export function originalFormulas(preset:string,recipe:Seasoning):{quantity:string;grams:string;note?:string}|undefined{
  if(!['general','air-fry'].includes(preset))return;
  const table=preset==='general'?'Table10':'Table1016',meat=`${table}[@[Meat (g)]]`;
  const columns:Record<string,string>={salt:preset==='general'?'Salt (2x if not using salty sauce)':'Salt',pepper:'Pepper (tsp)',soda:'Baking soda (tsp)',wine:preset==='general'?'Rice wine (tbsp)':'Rice wine (tbsp)2',soy:'Soy sauce (no salt)',koji:'Shio koji (g) (no salt)', 'salt-after':'Salt after shio koji',egg:'Egg white (g)',oil:'Oil (tsp)',italian:'Italian seasoning',ginger:'Ginger (g)',garlic:'Garlic (g)',water:'Water (g)'};
  const quantities:Record<string,string>={salt:'0.42/454',pepper:preset==='general'?'0.42/454':'0.21/454',soda:'0.32/454',wine:'1.42/454',soy:'1/454',koji:'0.075','salt-after':'0.25/454',egg:'25/454',oil:'1.14/454',italian:'(2/3)/930',ginger:'16/926',garlic:'10/926',water:'40/926'};
  if(!columns[recipe.id])return;
  const original=recipePresetsForFormula(preset,recipe.id);
  if(!original)return;
  const amount=`(${meat}*${recipe.id==='koji'?'0.075':`(${quantities[recipe.id]})`})`,quantity=`=(${original.quantityDecimals===undefined?amount:`ROUND(${amount},${original.quantityDecimals})`}&" ${original.unit}")`;
  const own=`${table}[@[${columns[recipe.id]}]]`,space=recipe.id==='salt-after'?`${table}[@[${columns.salt}]]`:own;
  const grams=`(VALUE(LEFT(${own},(FIND(" ",${space})-1)))*${original.gramsPerUnit})`;
  return{quantity,grams:original.unit==='g'?quantity:`=(${original.gramDecimals===undefined?grams:`ROUND(${grams},${original.gramDecimals})`}&" g")`,
    note:recipe.id==='salt-after'?'The original grams formula searches the regular Salt cell for its space position. This can truncate the wrong number. The new numeric rule corrects that reference instead of preserving the error.':recipe.id==='salt'?'“2x if not using salty sauce” is an original column instruction, not a multiplier in its formula. Change Quantity explicitly if you want twice as much.':undefined};
}
const recipePresetsForFormula=(preset:string,id:string)=>presets.find(item=>item.id===preset)?.recipes.find(recipe=>recipe.id===id);

export function validatePresets(book:Workbook,library:readonly Preset[]):void{
  const ids=new Set<string>(),names=new Set<string>();
  for(const preset of library){
    if(!preset.id||ids.has(preset.id))throw Error('Each recipe needs a unique identity. Duplicate recipes with Duplicate.');
    ids.add(preset.id);
    const name=preset.name.trim().toLowerCase();
    if(!name||names.has(name))throw Error('Give every recipe a different, nonempty name.');
    names.add(name);
    if(!preset.recipes.length&&preset.visible!==false)throw Error(`${preset.name}: add an ingredient or hide this empty recipe from Meals.`);
    const ingredients=new Set<string>();
    if(preset.recipes.filter(recipe=>recipe.balancesSodium??recipe.id==='salt').length>1)throw Error(`${preset.name}: choose only one salt-balancing ingredient.`);
    for(const recipe of preset.recipes){
      if(!recipe.id||ingredients.has(recipe.id))throw Error(`${preset.name}: ingredient identities must be unique.`);
      ingredients.add(recipe.id);
      if(!recipe.name.trim())throw Error(`${preset.name}: name every ingredient.`);
      if(!Number.isFinite(recipe.perGram)||recipe.perGram<0||!Number.isFinite(recipe.gramsPerUnit)||recipe.gramsPerUnit<=0||recipe.baseGrams!==undefined&&(!Number.isFinite(recipe.baseGrams)||recipe.baseGrams<=0))throw Error(`${preset.name} / ${recipe.name}: enter a quantity of zero or more, positive meat grams and positive grams per unit.`);
      for(const decimals of [recipe.quantityDecimals,recipe.gramDecimals])if(decimals!==undefined&&(!Number.isInteger(decimals)||decimals<0||decimals>8))throw Error(`${recipe.name}: rounding must be blank (unrounded) or an integer from 0 to 8.`);
      seasoningSource(book,recipe);
    }
  }
}
export function savePresets(book:Workbook,library:readonly Preset[]):void{
  validatePresets(book,library);
  book.marinade??={links:[]};book.marinade.presets=clone(library.map(preset=>({...preset,name:preset.name.trim()})));
}
const headers=['Recipe','In Meals','Ingredient','Checked','Per meat (g)','Quantity','Unit','Grams per unit','Round quantity','Round grams','Balance salt','Readable calculation','Original quantity formula','Original grams formula','Recipe key','Ingredient key'];
export function writeManagerSheet(book:Workbook,library:readonly Preset[],replace=false):void{
  validatePresets(book,library);
  const existing=book.sheets.find(sheet=>sheet.id===managerSheetId);
  if(existing&&!replace)return;
  const count=library.reduce((sum,preset)=>sum+Math.max(1,preset.recipes.length),0),sheet=blankSheet('Marinade manager',Math.max(30,count+10),headers.length);
  sheet.id=managerSheetId;
  if(existing)book.sheets.splice(book.sheets.indexOf(existing),1,sheet);else book.sheets.push(sheet);
  headers.forEach((name,index)=>setInput(book,sheet,sheet.rows[0].id,sheet.columns[index].id,name));
  sheet.columns.slice(-2).forEach(column=>column.hidden=true);
  const rows=sheet.rows.slice(1).map(row=>row.id);
  sheet.validations.push({id:uid(),rows,columns:[sheet.columns[2].id],source:'=Ingredients[Ingredient]',sheet:sheet.id,extendRows:true});
  sheet.validations.push({id:uid(),rows,columns:[1,3,10].map(index=>sheet.columns[index].id),source:'',values:['TRUE','FALSE'],sheet:sheet.id,extendRows:true});
  sheet.validations.push({id:uid(),rows,columns:[sheet.columns[6].id],source:'',values:['g','tsp','tbsp'],sheet:sheet.id,extendRows:true});
  let at=1;
  for(const preset of library){
    if(!preset.recipes.length){
      const row=sheet.rows[at++].id;
      for(const [index,value]of [[0,preset.name],[1,preset.visible!==false],[14,preset.id]] as const)sheet.cells[key(row,sheet.columns[index].id)]={value};
    }
    for(const recipe of preset.recipes){
    const row=sheet.rows[at++].id,{base,amount}=ruleFields(recipe),original=originalFormulas(preset.id,recipe);
    const values=[preset.name,preset.visible!==false,'',defaultSeasoning(recipe),base,amount,recipe.unit,recipe.gramsPerUnit,recipe.quantityDecimals??'',recipe.gramDecimals??'',balancingSalt(preset)?.id===recipe.id,readableRule(recipe),original?.quantity??'',original?.grams??'',preset.id,recipe.id];
    values.forEach((value,index)=>sheet.cells[key(row,sheet.columns[index].id)]={value});
    const r=at;
    setInput(book,sheet,row,sheet.columns[11].id,`="Quantity ("&G${r}&") = "&IF(I${r}="","","ROUND(")&"meat grams / "&E${r}&" * "&F${r}&IF(I${r}="","",", "&I${r}&")")&"; Grams = "&IF(J${r}="","","ROUND(")&"quantity * "&H${r}&IF(J${r}="","",", "&J${r}&")")`);
    const source=seasoningSource(book,recipe),table=book.tables.find(table=>table.id===source.table)!;
    writeGridBinding(book,sheet,row,sheet.columns[2].id,{...source,column:table.columns.find(column=>column.name==='Ingredient')!.id});
    }
  }
}
export function readManagerSheet(book:Workbook):Preset[]{
  const sheet=book.sheets.find(sheet=>sheet.id===managerSheetId);if(!sheet)throw Error('Open the sheet view first.');
  const library:Preset[]=[],engine=new Engine(book);
  const bool=(value:unknown,label:string)=>{if(value===true||value==='TRUE')return true;if(value===false||value==='FALSE')return false;throw Error(`${label}: enter TRUE or FALSE.`);};
  for(const row of sheet.rows.slice(1)){
    const read=(index:number)=>scalar(engine.cell(sheet.id,row.id,sheet.columns[index].id));
    if(read(0)===null||read(0)===''){
      if(sheet.columns.some((_,index)=>read(index)!==null&&read(index)!==''))throw Error('Enter a recipe name for every populated sheet row.');
      continue;
    }
    const name=String(read(0)),id=String(read(14)||`recipe-${row.id}`),ingredientId=String(read(15)||`ingredient-${row.id}`),visible=bool(read(1),`${name} / In Meals`);
    let preset=library.find(preset=>preset.id===id);
    if(!preset){preset={id,name,visible,recipes:[]};library.push(preset);}
    else if(preset.name!==name||preset.visible!==visible)throw Error(`${name}: keep Recipe and In Meals consistent across its rows; use the dialog to rename or hide the whole recipe.`);
    if((read(2)===null||read(2)==='')&&[3,4,5,6,7,8,9,10,15].every(index=>read(index)===null||read(index)===''))continue;
    const binding=getCell(sheet,row.id,sheet.columns[2].id).binding;
    if(!binding)throw Error(`${name}: choose an Ingredients record in the Ingredient cell.`);
    const source={table:binding.table,row:binding.row},unit=read(6);
    if(unit!=='g'&&unit!=='tsp'&&unit!=='tbsp')throw Error(`${name}: Unit must be g, tsp or tbsp.`);
    const decimals=(index:number)=>read(index)===null||read(index)===''?undefined:fieldNumber(String(read(index)));
    const role=recipePresets(book).find(preset=>preset.id===id)?.recipes.find(recipe=>recipe.id===ingredientId)?.name??String(read(2));
    preset.recipes.push({id:ingredientId,name:role,ingredient:String(read(2)),source,checked:bool(read(3),`${name} / Checked`),baseGrams:fieldNumber(String(read(4))),perGram:fieldNumber(String(read(5)))/fieldNumber(String(read(4))),unit,gramsPerUnit:fieldNumber(String(read(7))),quantityDecimals:decimals(8),gramDecimals:decimals(9),balancesSodium:bool(read(10),`${name} / Balance salt`)});
  }
  validatePresets(book,library);return library;
}
