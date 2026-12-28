import {Engine,scalar,type Ast} from './formula';
import {ingredientList,ingredientRecord,quantityFactor,type IngredientIdentity} from './food-capture';
import {clone,isFault,uid,type Workbook} from './model';
import {defaultSeasoning,recipePresets,type Preset} from './marinade';
import {originalFormulas,ruleFields} from './marinade-presets';
import {parseFraction} from './quantity';

export const pieceOperations=['start','add','subtract','multiply','divide','round','convert','min','max','if'] as const;
export type PieceOperation=typeof pieceOperations[number];
export const operandKinds=['constant','meat','target','quantity','grams','sodium','sodium-rate','included'] as const;
export interface MakerOperand{kind:typeof operandKinds[number];value:string;row?:string}
export interface FormulaPiece{
  id:string;name:string;operation:PieceOperation;operand:MakerOperand;
  comparison:'>'|'>='|'<'|'<='|'='|'<>';threshold:string;yes:string;no:string;
}
export interface MakerIngredient{
  id:string;name:string;source?:IngredientIdentity;unit:string;enabled:boolean;pieces:FormulaPiece[];
  fields?:MakerField[];
  reference?:MakerReference;outputUnit?:string;
  original?:ReturnType<typeof originalFormulas>;
}
export const makerFieldNames={measurement:'Ingredient measurement',weight:'Ingredient weight',meat:'Meat weight',relationship:'Relationship',notes:'Notes','measurement-round':'Decimals - measurement','gram-round':'Decimals - grams'} as const;
export type MakerFieldKind=keyof typeof makerFieldNames;
export interface MakerField{id:string;kind:MakerFieldKind;value:string}
export function makerNotes(row:MakerIngredient):string{
  return(row.fields??[]).filter(field=>field.kind==='notes').map(field=>field.value.trim()).filter(Boolean).join('\n');
}
export const makerRelationships=['for','per batch'] as const;
export interface MakerReference{weightUnit:string;weightPiece:string;amountPiece:string;quantityRound?:string;gramRound?:string}
export interface MakerRecipe{id:string;name:string;meat:string;meatUnit?:string;base?:IngredientIdentity;target:string;ingredients:MakerIngredient[];rounding?:{measurement:string;grams:string}}
export interface MakerState{schema:1;book:string;recipes:MakerRecipe[];selected:string;ingredient:string}
export const makerStorageKey='fnt-air-fryer-recipe-v1';
export function readMakerState(book:Workbook,storage:Pick<Storage,'getItem'>=localStorage):MakerState|undefined{
  const raw=storage.getItem(makerStorageKey);
  if(raw===null)return;
  const value:unknown=JSON.parse(raw);validateMakerState(value);
  if(value.book!==book.id)throw Error('These saved recipes belong to different Fnt data. They have not been replaced.');
  return value;
}
export interface RecipeResult{
  grams:number;quantity:number;unit:string;sodium?:number;sodiumIssue?:string;excluded:boolean;
  conversion:IngredientConversion;trace:{id:string;value:number;unit:string}[];
}
export interface IngredientConversion{factor:number;name:string;description:string}
export class MakerCalculationError extends Error{
  constructor(message:string,readonly trace:RecipeResult['trace']){super(message);}
}

export function makerNumber(text:string):number{
  const fraction=parseFraction(text);
  if(fraction.kind==='invalid')throw Error(fraction.message);
  const result=fraction.kind==='fraction'?fraction.value:text.trim()===''?NaN:Number(text);
  if(!Number.isFinite(result))throw Error('Enter a finite number or a fraction, such as 2/3.');
  return result;
}
export function parseMakerAmount(text:string):{amount:number;unit:string}{
  const match=/^(.+?)\s*([a-zA-Z%][a-zA-Z% .]*)$/.exec(text.trim());
  if(!match)throw Error('Enter an amount and a unit, such as 1/2tsp or 2lb.');
  const amount=makerNumber(match[1]),unit=match[2].trim().toLowerCase();
  if(amount<0)throw Error('Enter an amount of zero or more.');
  return{amount,unit};
}
export function newMakerField(kind:MakerFieldKind):MakerField{
  return{id:uid(),kind,value:kind==='relationship'?'for':''};
}
export function addMakerField(row:MakerIngredient,kind:MakerFieldKind,afterId?:string):MakerField{
  const fields=row.fields??[];
  if(fields.length+1>100)throw Error('Remove a field before adding more; this ingredient supports 100 fields.');
  if(kind.endsWith('-round')&&fields.some(field=>field.kind===kind))throw Error('This decimals field already exists.');
  const at=afterId===undefined?fields.length:fields.findIndex(field=>field.id===afterId)+1;
  if(afterId!==undefined&&at===0)throw Error('The field to insert after no longer exists.');
  const added=newMakerField(kind);fields.splice(at,0,added);
  row.fields=fields;return added;
}
export function reorderMakerField(row:MakerIngredient,sourceId:string,targetId:string,after:boolean):void{
  row.fields=reorderMakerItems(row.fields??[],sourceId,targetId,after,'field');
}
export function reorderMakerIngredient(recipe:MakerRecipe,sourceId:string,targetId:string,after:boolean):void{
  recipe.ingredients=reorderMakerItems(recipe.ingredients,sourceId,targetId,after,'ingredient');
}
export function reorderMakerItems<T extends{id:string}>(items:T[],sourceId:string,targetId:string,after:boolean,label:string):T[]{
  const source=items.find(item=>item.id===sourceId),target=items.find(item=>item.id===targetId);
  if(!source||!target)throw Error(`The ${label} to move or its destination no longer exists.`);
  if(source===target)return items;
  const next=items.filter(item=>item!==source);
  next.splice(next.indexOf(target)+Number(after),0,source);return next;
}
export function initializeMakerFields(row:MakerIngredient):void{
  if(row.fields)return;
  const reference=referencePieces(row);
  if(!reference)return;
  const field=(kind:MakerFieldKind,value:string):MakerField=>({...newMakerField(kind),value});
  row.fields=[
    field(row.unit==='g'?'weight':'measurement',reference.amount.operand.value+(row.unit==='g'?'':` ${row.unit}`)),
    field('relationship','for'),
    field('meat',`${reference.weight.operand.value} ${reference.reference.weightUnit}`),
  ];
  for(const [key,kind]of [['quantityRound','measurement-round'],['gramRound','gram-round']] as const){
    const piece=row.pieces.find(piece=>piece.id===reference.reference[key]);
    if(piece?.operation==='round')row.fields.push(field(kind,piece.operand.value));
  }
  const ids=new Set([reference.weight.id,reference.amount.id,reference.reference.quantityRound,reference.reference.gramRound,
    row.pieces.find(piece=>piece.operation==='start'&&piece.operand.kind==='meat')?.id,row.pieces.find(piece=>piece.operation==='convert')?.id]);
  row.pieces=row.pieces.filter(piece=>!ids.has(piece.id));row.reference=undefined;
}
function makerFieldBase(book:Workbook,recipe:MakerRecipe,row:MakerIngredient,engine:Engine){
  const fields=row.fields!;
  const single=(kind:MakerFieldKind)=>{
    const matches=fields.filter(field=>field.kind===kind);
    if(matches.length>1)throw Error(`Use one ${makerFieldNames[kind]} field; remove the extra field.`);
    return matches[0];
  };
  const relationship=single('relationship'),mode=relationship?.value??'per batch';
  if(mode==='% of meat')throw Error('Percentage relationships are unavailable for now. Choose for or per batch.');
  if(!makerRelationships.some(value=>value===mode))throw Error('Choose for or per batch.');
  const amounts=fields.filter(field=>field.kind==='measurement'||field.kind==='weight');
  if(!amounts.length)throw Error('Add an Ingredient measurement or Ingredient weight field.');
  const parsed=amounts.map(field=>{
    const value=field.kind==='weight'?{amount:makerNumber(field.value),unit:'g'}:parseMakerAmount(field.value);
    if(value.unit==='%')throw Error('Percentage amounts are unavailable for now. Enter an ingredient amount and unit.');
    if(value.amount<0)throw Error('Enter an ingredient amount of zero or more.');
    return value;
  });
  const unit=parsed.find(value=>value.unit!=='g')?.unit??'g';
  const conversion=ingredientConversion(book,row.source,unit,engine);
  const newMeat=()=>makerWeightGrams(book,recipe.meat,recipe.meatUnit);
  let quantity=0;
  for(const value of parsed){
    quantity+=value.amount*ingredientConversion(book,row.source,value.unit,engine).factor/conversion.factor;
  }
  if(mode==='for'){
    const meat=single('meat');
    if(!meat)throw Error('Add a Meat weight field for the original reference, or choose per batch.');
    const reference=parseMakerAmount(meat.value);
    quantity*=newMeat()/makerWeightGrams(book,String(reference.amount),reference.unit,true);
  }
  const round=(value:number,kind:MakerFieldKind)=>{
    const text=recipe.rounding?recipe.rounding[kind==='measurement-round'?'measurement':'grams']:single(kind)?.value??'';
    return roundMakerValue(book,row,value,text,engine);
  };
  quantity=round(quantity,'measurement-round');
  const grams=round(quantity*conversion.factor,'gram-round');
  if(!Number.isFinite(grams))throw Error('The ingredient amount is too large to calculate.');
  return{grams,quantity,conversion,unit};
}
function roundMakerValue(book:Workbook,row:MakerIngredient,value:number,text:string,engine=new Engine(book)):number{
  const decimals=makerDecimals(text);
  if(decimals===undefined)return value;
  const record=ingredientRecord(book,row.source!,engine);
  const result=scalar(engine.evaluate({kind:'call',name:'ROUND',args:[{kind:'literal',value},{kind:'literal',value:decimals}]},record.table.sheet,row.source!.row,record.table.columns[0].column));
  if(isFault(result)||typeof result!=='number'||!Number.isFinite(result))throw Error('The rounded amount could not be calculated.');
  return result;
}
export function makerDecimals(text:string):number|undefined{
  if(!text.trim())return;
  const decimals=makerNumber(text);
  if(!Number.isInteger(decimals)||decimals<0||decimals>8)throw Error('Rounding must be an integer from 0 to 8.');
  return decimals;
}
export function makerMeasurementGrams(book:Workbook,recipe:MakerRecipe,row:MakerIngredient,text:string):number{
  const {amount,unit}=parseMakerAmount(text),engine=new Engine(book);
  const mode=row.fields?.find(field=>field.kind==='relationship')?.value;
  if(mode==='% of meat'||unit==='%')throw Error('Percentage amounts are unavailable for now. Choose for or per batch and enter an ingredient amount and unit.');
  let quantity=amount;
  const factor=ingredientConversion(book,row.source,unit,engine).factor;
  quantity=roundMakerValue(book,row,quantity,recipe.rounding?.measurement??'',engine);
  return roundMakerValue(book,row,quantity*factor,recipe.rounding?.grams??'',engine);
}
const massUnits=new Set(['g','gram','grams','kg','mg','oz','lb']);
export const makerWeightUnits=['g','kg','mg','oz','lb'] as const;
export function makerWeightGrams(book:Workbook,amount:string,unit='g',positive=false):number{
  const parsed=/[a-zA-Z]\s*$/.test(amount)?parseMakerAmount(amount):{amount:makerNumber(amount),unit};
  const number=parsed.amount;unit=parsed.unit;
  const factor=massUnits.has(unit)?quantityFactor(book,unit,'g'):undefined;
  if(factor===undefined)throw Error(`Choose a supported meat weight unit, such as g, oz or lb; ${unit} is not a weight unit.`);
  if(number<0||positive&&number===0)throw Error(positive?'Original meat weight must be greater than zero.':'New meat weight must be zero or more.');
  const grams=number*factor;
  if(!Number.isFinite(grams))throw Error('Meat weight is too large to calculate.');
  return grams;
}
export function referencePieces(row:MakerIngredient){
  const reference=row.reference;
  if(!reference)return;
  const weight=row.pieces.find(piece=>piece.id===reference.weightPiece),amount=row.pieces.find(piece=>piece.id===reference.amountPiece);
  if(weight?.operation!=='divide'||weight.operand.kind!=='constant'||amount?.operation!=='multiply'||amount.operand.kind!=='constant')return;
  return{weight,amount,reference};
}
export function inferMakerReference(row:MakerIngredient):void{
  if(row.reference)return;
  const [start,weight,amount]=row.pieces;
  if(start?.operation!=='start'||start.operand.kind!=='meat'||weight?.operation!=='divide'||weight.operand.kind!=='constant'||amount?.operation!=='multiply'||amount.operand.kind!=='constant')return;
  const conversion=row.pieces.findIndex(piece=>piece.operation==='convert');
  const quantityRound=row.pieces.find((piece,index)=>piece.operation==='round'&&(conversion<0||index<conversion));
  const gramStart=conversion>=0?conversion:quantityRound?row.pieces.indexOf(quantityRound):row.pieces.length;
  const gramRound=row.pieces.find((piece,index)=>piece.operation==='round'&&index>gramStart);
  row.reference={weightUnit:'g',weightPiece:weight.id,amountPiece:amount.id,quantityRound:quantityRound?.id,gramRound:gramRound?.id};
}
export function setMakerRounding(row:MakerIngredient,kind:'quantityRound'|'gramRound',value:string):void{
  if(!row.reference)throw Error('Set up a reference formula before changing its rounding.');
  const piece=row.pieces.find(piece=>piece.id===row.reference![kind]);
  if(!value.trim()){
    if(piece)row.pieces=row.pieces.filter(item=>item!==piece);
    row.reference[kind]=undefined;return;
  }
  if(piece){
    if(piece.operation!=='round')throw Error('The rounding operation was changed. Edit it in Custom operations.');
    piece.operand.value=value;return;
  }
  if(row.pieces.length>=100)throw Error('Remove an operation before adding rounding; this ingredient has 100 operations.');
  const added=newPiece('round',value,kind==='quantityRound'?'Round measurement':'Round grams');
  const conversion=row.pieces.findIndex(piece=>piece.operation==='convert');
  const at=kind==='quantityRound'&&conversion>=0?conversion:row.pieces.length;
  row.pieces.splice(at,0,added);row.reference[kind]=added.id;
}
export function setMakerMeasureUnit(row:MakerIngredient,unit:string):void{
  const reference=referencePieces(row),conversion=row.pieces.findIndex(piece=>piece.operation==='convert');
  if(reference){
    if(unit==='g'&&conversion>=0)row.pieces.splice(conversion,1);
    else if(unit!=='g'&&conversion<0){
      if(row.pieces.length>=100)throw Error('Remove a field before adding the ingredient conversion.');
      const rounded=row.pieces.findIndex(piece=>piece.id===reference.reference.quantityRound);
      const amount=row.pieces.indexOf(reference.amount);
      row.pieces.splice(Math.max(rounded,amount)+1,0,newPiece('convert','','Ingredients conversion'));
    }
  }
  row.unit=unit;
}
export function ingredientConversion(book:Workbook,source:IngredientIdentity|undefined,unit:string,engine=new Engine(book)):IngredientConversion{
  if(!source)throw Error('Choose an ingredient from the Ingredients table.');
  const record=ingredientRecord(book,source,engine),values=record.values,name=values.food??'This ingredient';
  const normalized=unit.trim().toLowerCase();
  if(!normalized)throw Error('Choose an output unit.');
  if(massUnits.has(normalized)){
    const factor=quantityFactor(book,normalized,'g',engine);
    if(factor===undefined)throw Error(`No gram conversion is available for ${unit}.`);
    return{factor,name,description:`${factor} g per ${unit}`};
  }
  const referenceUnit=values.unit?.trim()??'';
  if(!referenceUnit||massUnits.has(referenceUnit.toLowerCase()))throw Error(`${name} needs its own measurement conversion in Ingredients for ${unit}. A gram serving alone is not a volume conversion.`);
  const grams=makerNumber(values.weight??''),amount=makerNumber(values.amount??'');
  if(grams<=0||amount<=0)throw Error(`${name}: Ingredients needs positive Serving (g) and Conversion Amount.`);
  const unitFactor=quantityFactor(book,unit,referenceUnit,engine);
  if(unitFactor===undefined)throw Error(`${name}: no conversion connects ${unit} to its Ingredients unit (${referenceUnit}).`);
  const factor=grams/amount*unitFactor;
  if(!Number.isFinite(factor)||factor<=0)throw Error(`${name}: the Ingredients conversion is not finite and positive.`);
  return{factor,name,description:`Ingredients: ${grams} g / ${amount} ${referenceUnit} → ${factor} g per ${unit}`};
}
export function makerUnits(book:Workbook,row:MakerIngredient):string[]{
  const engine=new Engine(book),candidates=new Set(['g','kg','mg','oz','lb','tsp','tbsp','ml','cup',...ingredientList(book,engine).map(record=>record.values.unit??'')]);
  return [...candidates].filter(unit=>{
    if(!unit)return false;
    try{ingredientConversion(book,row.source,unit,engine);return true;}catch{return unit===row.unit;}
  }).concat(candidates.has(row.unit)?[]:[row.unit]).filter(Boolean);
}
export function newPiece(operation:PieceOperation='multiply',value='1',name=''):FormulaPiece{
  return{id:uid(),name,operation,operand:{kind:'constant',value},comparison:'>',threshold:'0',yes:'2',no:'1'};
}
export function makerFromPreset(book:Workbook,preset:Preset):MakerRecipe{
  const catalog=ingredientList(book);
  return{id:uid(),name:preset.name,meat:'615',target:'250',ingredients:preset.recipes.map(recipe=>{
    const rule=ruleFields(recipe);
    const start=newPiece('start','','Meat weight');start.operand.kind='meat';
    const pieces=[start,newPiece('divide',String(rule.base),'Reference meat grams'),newPiece('multiply',rule.amount,'Quantity per reference')];
    if(recipe.quantityDecimals!==undefined)pieces.push(newPiece('round',String(recipe.quantityDecimals),'Round measurement'));
    if(recipe.unit!=='g')pieces.push(newPiece('convert','','Ingredients conversion'));
    if(recipe.gramDecimals!==undefined)pieces.push(newPiece('round',String(recipe.gramDecimals),'Round grams'));
    if(recipe.scale!==undefined&&recipe.scale!==1)pieces.push(newPiece('multiply',String(recipe.scale),'Recipe scale'));
    const matches=catalog.filter(record=>record.values.food===recipe.ingredient);
    const source=recipe.source??(matches.length===1?{table:matches[0].table.id,row:matches[0].row}:undefined);
    const row:MakerIngredient={id:uid(),name:recipe.name,source,unit:recipe.unit,enabled:defaultSeasoning(recipe),pieces,original:originalFormulas(preset.id,recipe)};
    inferMakerReference(row);return row;
  })};
}
export function createMakerState(book:Workbook):MakerState{
  const recipes=recipePresets(book).map(preset=>makerFromPreset(book,preset));
  return{schema:1,book:book.id,recipes,selected:recipes[0]?.id??'',ingredient:recipes[0]?.ingredients[0]?.id??''};
}
export function addMakerIngredient(book:Workbook,recipe:MakerRecipe):MakerIngredient{
  const first=ingredientList(book)[0],unit=first?.values.unit||'g';
  const row:MakerIngredient={id:uid(),name:first?.values.food??'New ingredient',source:first?{table:first.table.id,row:first.row}:undefined,unit,enabled:true,pieces:[newPiece('start','1','Quantity')]};
  if(unit!=='g')row.pieces.push(newPiece('convert','','Ingredients conversion'));
  recipe.ingredients.push(row);return row;
}
export function moveMakerItem<T>(items:T[],id:string,direction:-1|1,identity:(item:T)=>string):void{
  const index=items.findIndex(item=>identity(item)===id),next=index+direction;
  if(index<0||next<0||next>=items.length)return;
  [items[index],items[next]]=[items[next],items[index]];
}
export function duplicateMakerRecipe(recipe:MakerRecipe):MakerRecipe{
  const result=clone(recipe),ids=new Map(result.ingredients.map(row=>[row.id,uid()]));
  result.id=uid();result.name=`${recipe.name} copy`;
  for(const row of result.ingredients){
    row.id=ids.get(row.id)!;
    row.fields?.forEach(field=>field.id=uid());
    for(const piece of row.pieces){piece.id=uid();if(piece.operand.row)piece.operand.row=ids.get(piece.operand.row)??piece.operand.row;}
    if(row.reference){
      const source=recipe.ingredients.find(item=>ids.get(item.id)===row.id)!;
      for(const key of ['weightPiece','amountPiece','quantityRound','gramRound'] as const){
        const index=source.pieces.findIndex(piece=>piece.id===source.reference?.[key]);
        if(index>=0)row.reference[key]=row.pieces[index].id;
      }
    }
  }
  return result;
}

export function evaluateMaker(book:Workbook,recipe:MakerRecipe,includeExcluded=false):Map<string,RecipeResult|Error>{
  const engine=new Engine(book),results=new Map<string,RecipeResult|Error>(),visiting=new Set<string>();
  const number=(ast:Ast,row:MakerIngredient):number=>{
    if(!row.source)throw Error('Choose an ingredient from Ingredients.');
    const record=ingredientRecord(book,row.source,engine);
    const value=scalar(engine.evaluate(ast,record.table.sheet,row.source.row,record.table.columns[0].column));
    if(isFault(value))throw Error(value.detail??(value.error==='#DIV/0!'?'Cannot divide by zero.':value.error));
    if(typeof value!=='number'||!Number.isFinite(value))throw Error('The formula did not produce a finite number.');
    return value;
  };
  const literal=(value:number):Ast=>({kind:'literal',value});
  const rate=(row:MakerIngredient):number=>{
    if(!row.source)throw Error(`${row.name}: choose an Ingredients record.`);
    const values=ingredientRecord(book,row.source,engine).values;
    const sodium=makerNumber(values.sodium??''),grams=makerNumber(values.weight??'');
    if(sodium<0||grams<=0)throw Error(`${row.name}: sodium requires nonnegative Sodium (mg) and positive Serving (g) in Ingredients.`);
    return sodium/grams;
  };
  const operand=(source:MakerOperand):number=>{
    if(source.kind==='constant')return makerNumber(source.value);
    if(source.kind==='meat'||source.kind==='target'){
      const value=source.kind==='meat'?makerWeightGrams(book,recipe.meat,recipe.meatUnit):makerNumber(recipe.target);
      if(value<0)throw Error('Meat weight and sodium target must be zero or more.');
      return value;
    }
    const row=recipe.ingredients.find(row=>row.id===source.row);
    if(!row)throw Error('A referenced ingredient was removed. Choose another source for this piece.');
    if(source.kind==='included')return row.enabled?1:0;
    if(source.kind==='sodium-rate')return rate(row);
    const result=evaluate(row);
    if(source.kind==='grams')return result.grams;
    if(source.kind==='quantity')return result.quantity;
    if(result.sodium===undefined)throw Error(`${row.name}: enter Sodium (mg) and positive Serving (g) in Ingredients.`);
    return result.sodium;
  };
  const evaluate=(row:MakerIngredient):RecipeResult=>{
    const cached=results.get(row.id);
    if(cached instanceof Error)throw cached;
    if(cached)return cached;
    if(visiting.has(row.id))throw Error(`Circular ingredient dependency involving ${row.name}. Change or remove the referenced piece.`);
    visiting.add(row.id);
    const trace:RecipeResult['trace']=[];
    try{
      if(!row.enabled&&!includeExcluded){
        const result:RecipeResult={grams:0,quantity:0,unit:row.unit,sodium:0,excluded:true,conversion:{factor:1,name:row.name,description:'Not included'},trace:[]};
        results.set(row.id,result);return result;
      }
      const base=row.fields?makerFieldBase(book,recipe,row,engine):undefined;
      const conversion=base?.conversion??ingredientConversion(book,row.source,row.unit,engine);
      let value:number|undefined=base?.grams,grams=base?true:massUnits.has(row.unit.toLowerCase())&&row.unit.toLowerCase()==='g',converted=false;
      for(const piece of row.pieces){
        try{
          let ast:Ast;
          if(piece.operation==='start'){ast=literal(operand(piece.operand));grams=row.unit.toLowerCase()==='g';converted=false;}
          else{
            if(value===undefined)throw Error('Start with a value before applying this operation.');
            const left=literal(value);
            if(piece.operation==='convert'){
              if(converted)throw Error('This formula already has a gram-conversion piece.');
              ast={kind:'binary',op:'*',left,right:literal(conversion.factor)};grams=true;converted=true;
            }else if(piece.operation==='round'){
              const decimals=makerNumber(piece.operand.value);
              if(!Number.isInteger(decimals)||decimals<0||decimals>8)throw Error('Rounding must be an integer from 0 to 8.');
              ast={kind:'call',name:'ROUND',args:[left,literal(decimals)]};
            }else if(piece.operation==='min'||piece.operation==='max'){
              ast={kind:'call',name:piece.operation.toUpperCase(),args:[left,literal(operand(piece.operand))]};
            }else if(piece.operation==='if'){
              const condition:Ast={kind:'binary',op:piece.comparison,left:literal(operand(piece.operand)),right:literal(makerNumber(piece.threshold))};
              ast={kind:'binary',op:'*',left,right:{kind:'call',name:'IF',args:[condition,literal(makerNumber(piece.yes)),literal(makerNumber(piece.no))]}};
            }else{
              const operators={add:'+',subtract:'-',multiply:'*',divide:'/'};
              const value=piece.operation==='divide'&&piece.operand.kind==='constant'&&piece.id===row.reference?.weightPiece
                ?makerWeightGrams(book,piece.operand.value,row.reference.weightUnit,true):operand(piece.operand);
              ast={kind:'binary',op:operators[piece.operation],left,right:literal(value)};
            }
          }
          value=number(ast,row);trace.push({id:piece.id,value,unit:grams?'g':'working value'});
        }catch(error){throw Error(`${piece.name||piece.operation}: ${error instanceof Error?error.message:String(error)}`);}
      }
      if(value===undefined)throw Error('Add a Start piece to this ingredient.');
      if(!grams)throw Error(`Add a Convert to grams piece for this ${row.unit} formula.`);
      if(value<0)throw Error('The recipe produces negative grams. Change its formula or add Maximum with 0.');
      let sodium:number|undefined,sodiumIssue:string|undefined;
      try{sodium=value*rate(row);}catch(error){sodiumIssue=error instanceof Error?error.message:String(error);}
      const result:RecipeResult={grams:value,quantity:base&&!row.pieces.length?base.quantity:value/conversion.factor,unit:base?.unit??row.unit,sodium,sodiumIssue,excluded:!row.enabled,conversion,trace};
      results.set(row.id,result);return result;
    }catch(error){
      const failure=new MakerCalculationError(error instanceof Error?error.message:String(error),trace);results.set(row.id,failure);throw failure;
    }finally{visiting.delete(row.id);}
  };
  for(const row of recipe.ingredients){
    try{evaluate(row);}catch(error){results.set(row.id,error instanceof Error?error:Error(String(error)));}
  }
  return results;
}

export function validateMakerState(value:unknown):asserts value is MakerState{
  const record=(input:unknown):input is Record<string,unknown>=>!!input&&typeof input==='object'&&!Array.isArray(input);
  const text=(input:unknown)=>typeof input==='string'&&input.length<=1000;
  if(!record(value)||value.schema!==1||!text(value.book)||!text(value.selected)||!text(value.ingredient)||!Array.isArray(value.recipes)||value.recipes.length>100)throw Error('The saved recipe-maker draft is invalid. It has not been replaced.');
  const ids=new Set<string>();
  const id=(input:unknown)=>{if(typeof input!=='string'||!/^[a-zA-Z0-9_.-]{1,128}$/.test(input)||ids.has(input))throw Error('The saved recipe-maker identities are invalid.');ids.add(input);};
  for(const recipe of value.recipes){
    if(!record(recipe)||!text(recipe.name)||!text(recipe.meat)||recipe.meatUnit!==undefined&&!text(recipe.meatUnit)||!text(recipe.target)||!Array.isArray(recipe.ingredients)||recipe.ingredients.length>100)throw Error('Invalid saved recipe.');
    if(recipe.base!==undefined&&(!record(recipe.base)||!text(recipe.base.table)||!text(recipe.base.row)))throw Error('Invalid saved recipe base ingredient.');
    if(recipe.rounding!==undefined&&(!record(recipe.rounding)||!text(recipe.rounding.measurement)||!text(recipe.rounding.grams)))throw Error('Invalid saved global rounding.');
    id(recipe.id);
    for(const row of recipe.ingredients){
      if(!record(row)||!text(row.name)||!text(row.unit)||typeof row.enabled!=='boolean'||!Array.isArray(row.pieces)||row.pieces.length>100||row.source!==undefined&&(!record(row.source)||!text(row.source.table)||!text(row.source.row)))throw Error('Invalid saved recipe ingredient.');
      id(row.id);
      if(row.outputUnit!==undefined&&!text(row.outputUnit))throw Error('Invalid saved output unit.');
      if(row.fields!==undefined){
        if(!Array.isArray(row.fields)||row.fields.length>100)throw Error('Invalid saved recipe fields.');
        for(const field of row.fields){
          if(!record(field)||!Object.hasOwn(makerFieldNames,String(field.kind))||!text(field.value))throw Error('Invalid saved recipe field.');
          id(field.id);
        }
      }
      if(row.reference!==undefined&&(!record(row.reference)||!text(row.reference.weightUnit)||!text(row.reference.weightPiece)||!text(row.reference.amountPiece)||row.reference.quantityRound!==undefined&&!text(row.reference.quantityRound)||row.reference.gramRound!==undefined&&!text(row.reference.gramRound)))throw Error('Invalid saved recipe reference.');
      if(row.original!==undefined&&(!record(row.original)||!text(row.original.quantity)||!text(row.original.grams)||row.original.note!==undefined&&!text(row.original.note)))throw Error('Invalid saved original formula.');
      for(const piece of row.pieces){
        if(!record(piece))throw Error('Invalid saved formula piece.');
        const operand=piece.operand;
        if(!text(piece.name)||!pieceOperations.some(op=>op===piece.operation)||!record(operand)||!operandKinds.some(kind=>kind===operand.kind)||!text(operand.value)||operand.row!==undefined&&!text(operand.row)||!['>','>=','<','<=','=','<>'].includes(String(piece.comparison))||![piece.threshold,piece.yes,piece.no].every(text))throw Error('Invalid saved formula piece.');
        id(piece.id);
      }
    }
  }
}
