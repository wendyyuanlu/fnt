import {parseDateInput} from './dates';
import type {FoodValues} from './food-capture';
import {parseServing,parseServingQuantity} from './nutrition-values';

export interface FreeformIngredientLine{
  name:string;originalName:string;values:FoodValues;lineId?:string;
}
export interface FreeformDishLine{
  name:string;originalName:string;date:number;lineId?:string;
}
function inputLines(text:string,lineIds?:readonly string[]){
  const lines=text.split(/\r\n|\r|\n/);
  if(lineIds!==undefined&&(lineIds.length!==lines.length||new Set(lineIds).size!==lineIds.length||lineIds.some(id=>!/^[\w.-]{1,128}$/.test(id))))throw Error('The saved freeform line identities changed. Reopen its inputs before generating.');
  return lines.map((originalName,index)=>({originalName,...(lineIds?{lineId:lineIds[index]}:{})}));
}
export function parseFreeformIngredients(text:string,mode:'grams'|'quantity',reference:string,lineIds?:readonly string[]):FreeformIngredientLine[]{
  if(mode!=='grams'&&mode!=='quantity')throw Error('Choose a freeform Ingredient reference mode.');
  const lines=inputLines(text,lineIds).filter(line=>line.originalName.trim());
  if(!lines.length)return[];
  let serving:FoodValues;
  if(mode==='grams'){
    const parsed=parseServing(reference);
    if(parsed.weight===undefined||parsed.amount!==undefined||parsed.unit!==undefined)throw Error('Enter a weight-only Ingredient reference, such as 100g.');
    serving={weight:String(parsed.weight)};
  }else{
    const parsed=parseServingQuantity(reference);
    serving={amount:String(parsed.amount),unit:parsed.unit};
  }
  return lines.map(({originalName,lineId})=>{
    const name=originalName.trim();
    return{name,originalName,values:{food:name,...serving},...(lineId!==undefined?{lineId}:{})};
  });
}

export function parseFreeformDishes(text:string,currentYear:number,lineIds?:readonly string[]):FreeformDishLine[]{
  if(!Number.isInteger(currentYear)||currentYear<1900||currentYear>9999)throw Error('The freeform request needs a valid current year.');
  const result:FreeformDishLine[]=[];
  let date:number|undefined;
  for(const [index,{originalName,lineId}]of inputLines(text,lineIds).entries()){
    const name=originalName.trim();if(!name)continue;
    const candidate=name.replace(/:$/,'').trim(),parsed=parseDateInput(candidate,currentYear);
    if(parsed!==undefined){date=parsed;continue;}
    const named=/^([a-z]+)\s+\d/i.exec(candidate);
    const dateLike=name.endsWith(':')||/^\d{1,4}[-/]\d{1,2}(?:[-/]\d{1,4})?$/.test(candidate)||
      named!==null&&parseDateInput(`${named[1]} 1`,currentYear)!==undefined;
    if(dateLike)throw Error(`Line ${index+1}: Enter a valid date header, such as May 28: or May 28, ${currentYear}:.`);
    if(date===undefined)throw Error(`Line ${index+1}: Add a date header before listing dishes.`);
    result.push({name,originalName,date,...(lineId!==undefined?{lineId}:{})});
  }
  return result;
}
