import type {MealField} from './meal-fields';
import {numberValue} from './nutrition-values';

const servingCount='([+-]?(?:\\d{1,15}(?:(?:\\s{1,16}\\d{1,15})?\\s{0,16}[/\\u2044]\\s{0,16}\\d{1,15}|\\.\\d{1,15})?|(?:\\d{1,15}\\s{0,16})?[\\u00bc-\\u00be\\u2150-\\u215e]))';

export interface IngredientPromotionOrigin{kind:'draft'|'logged';food:string;restaurant:string}
export interface IngredientReference{weight:string;amount:string;unit:string;totalWeight:boolean;food?:string;notes?:string}

export function ingredientReferenceValues(reference:IngredientReference):{weight:string;amount:string;unit:string}{
  const grams=numberValue(reference.weight),amount=numberValue(reference.amount),unit=reference.unit.trim();
  if(reference.weight.trim()&&(grams===undefined||grams<=0))
    throw Error('Enter positive grams, or leave Grams blank to estimate the weight.');
  if(reference.amount.trim()&&(amount===undefined||amount<=0))
    throw Error('Enter a positive amount, or leave Amount blank.');
  const weight=grams===undefined?undefined:reference.totalWeight||amount===undefined?grams:grams*amount;
  if(weight!==undefined&&(!Number.isFinite(weight)||weight<=0))
    throw Error('The total weight must be positive and finite.');
  return{weight:weight===undefined?'':String(weight),amount:amount===undefined?'':String(amount),unit};
}

export function confirmedIngredientValues(values:Partial<Record<MealField,string>>,reference?:IngredientReference):Partial<Record<MealField,string>>{
  if(!reference)return values;
  if(reference.food!==undefined&&!reference.food.trim())throw Error('Enter an ingredient name before adding an ingredient.');
  if((reference.food?.length??0)>1_000_000||(reference.notes?.length??0)>1_000_000)throw Error('Shorten the ingredient name or notes before adding an ingredient.');
  const confirmed=ingredientReferenceValues(reference),result={...values,...confirmed};
  if(reference.food!==undefined)result.food=reference.food.trim();
  if(reference.notes!==undefined)result.notes=reference.notes;
  const nutrients=['calories','protein','fat','carbs','sugar','sodium'] as const;
  if(confirmed.weight&&nutrients.some(field=>values[field]?.trim())&&Number(confirmed.weight)!==numberValue(values.weight)){
    const basis=numberValue(values.weight);
    if(basis===undefined||basis<=0)throw Error('Enter the original nutrition serving weight before changing its reference weight.');
    for(const field of nutrients)if(values[field]?.trim()){
      const value=Number(values[field]);
      if(!Number.isFinite(value)||value<0)throw Error('Fix the nutrition values before changing their reference weight.');
      const scaled=value*(Number(confirmed.weight)/basis);
      if(!Number.isFinite(scaled))throw Error('The scaled nutrition value is too large. Reduce the reference quantity before adding an Ingredient.');
      result[field]=String(scaled);
    }
  }
  return result;
}

export function validateIngredientPromotionOrigin(value:unknown):asserts value is IngredientPromotionOrigin{
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Ingredient promotion origin.');
  const origin=value as Record<string,unknown>,text=(value:unknown)=>typeof value==='string'&&value.length<=1_000_000;
  if(origin.kind!=='draft'&&origin.kind!=='logged'||!text(origin.food)||!text(origin.restaurant)||Object.keys(origin).some(field=>!['kind','food','restaurant'].includes(field)))throw Error('Invalid Ingredient promotion origin.');
}

export function separateDescription(name:string):{name:string;description:string}{
  if(!name.endsWith(')'))return{name,description:''};
  let depth=0;
  for(let i=name.length-1;i>=0;i--){
    if(name[i]===')')depth++;
    else if(name[i]==='('&&--depth===0){
      if(i>0&&/\s/.test(name[i-1])&&name.slice(0,i).trim())return{name:name.slice(0,i).trimEnd(),description:name.slice(name.slice(0,i).trimEnd().length)};
      break;
    }
  }
  return{name,description:''};
}

export function promotedIngredientValues(values:Partial<Record<MealField,string>>,restaurant:string):{values:Partial<Record<MealField,string>>;serving?:'pieces'|'grams';reference?:IngredientReference}{
  const original=values.food??'',fullRestaurant=restaurant.trim(),separated=separateDescription(fullRestaurant),displayRestaurant=separated.name;
  const originalSuffix=fullRestaurant?` (${fullRestaurant})`:'',suffix=displayRestaurant?` (${displayRestaurant})`:'';
  const remaining:string[]=[];
  let dish=original.trim(),changed=false,displaySuffix=suffix;
  if(originalSuffix!==suffix&&dish.toLocaleLowerCase().endsWith(originalSuffix.toLocaleLowerCase())){
    dish=dish.slice(0,-originalSuffix.length);changed=true;
  }else if(suffix&&dish.toLocaleLowerCase().endsWith(suffix.toLocaleLowerCase())){
    displaySuffix=dish.slice(-suffix.length);dish=dish.slice(0,-suffix.length);
  }
  const result={...values};
  let serving:'pieces'|'grams'|undefined;
  let reference:IngredientReference|undefined;
  const inferServing=(amount:string,unit:string,total?:number,perPiece?:string,description?:string)=>{
    const count=numberValue(amount);
    if(count===undefined||count<=0||total!==undefined&&!(total>0&&Number.isFinite(total)))
      throw Error('Use positive piece counts and grams before adding an Ingredient.');
    amount=String(count);
    const inferred={...(total!==undefined?{weight:String(total)}:{}),amount,unit};
    let conflict=false;
    for(const field of ['weight','amount','unit'] as const){
      const next=inferred[field];if(next===undefined)continue;
      if(!result[field]?.trim())result[field]=next;
      else if(field==='unit'?result[field]!.trim().toLocaleLowerCase()!==next.toLocaleLowerCase():numberValue(result[field])!==Number(next))conflict=true;
    }
    if(conflict&&description)remaining.push('Serving: '+description);
    serving=unit==='g'?'grams':'pieces';
    const matching=perPiece!==undefined&&numberValue(result.weight)===total&&numberValue(result.amount)===count&&result.unit?.trim().toLocaleLowerCase()===unit.toLocaleLowerCase();
    reference={weight:matching?perPiece!:result.weight??'',amount:result.amount??amount,unit:result.unit??unit,totalWeight:!matching};
  };
  const withoutPeriod=dish.endsWith(').')?dish.slice(0,-1):dish,cooking=separateDescription(withoutPeriod);
  const measured=/^\(\s*(-?\d{1,15}(?:\.\d{1,15})?)\s*g\s+(?:raw|frozen|cooked|boiled|steamed|baked|fried|grilled|roasted)\b[^)]*\)$/i.exec(cooking.description.trim());
  const countPrefix=measured?new RegExp('^'+servingCount+'\\s{1,16}').exec(cooking.name):null;
  const measuredName=countPrefix?cooking.name.slice(countPrefix[0].length).trim():'';
  const measuredCount=countPrefix&&measuredName?{amount:countPrefix[1],name:measuredName}:undefined;
  const plainDescription=cooking.description.trim().slice(1,-1);
  const descriptionServing=/(?:^|,\s{0,16})(\d{1,15})\s{0,16}[x\u00d7]\s{1,16}\d{1,15}(?:\.\d{1,15})?\s{0,16}cm\s{1,16}(?:cubes|pieces)\s{0,16},\s{0,16}(\d{1,15}(?:\.\d{1,15})?)\s{0,16}g\s{1,16}each\b/i.exec(plainDescription);
  const servingOnly=new RegExp('^\\s*'+servingCount+'\\s*(?:[x\\u00d7]\\s*-?\\d+(?:\\.\\d+)?\\s*g|g)\\s*$','i').test(plainDescription);
  const dateOnly=/^\s*(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}\/\d{1,2})\s*$/.test(plainDescription);
  if(cooking.description&&!servingOnly&&!dateOnly){
    dish=cooking.name;changed=true;remaining.push(cooking.description.trim().slice(1,-1));
  }
  if(descriptionServing)inferServing(descriptionServing[1],'each',Number(descriptionServing[1])*Number(descriptionServing[2]),descriptionServing[2],descriptionServing[0]);
  const recipe=/[.;]\s{0,16}(?:recipe\b|made\s{1,16}with\b|home[- ]cooked\b|cooked\s{1,16}(?:with|in)\b)/i.exec(dish);
  if(recipe){remaining.push(dish.slice(recipe.index+1).trim());dish=dish.slice(0,recipe.index).trimEnd();changed=true;}
  const prefix=new RegExp('^'+servingCount+'(?:\\s{0,16}[x\\u00d7]\\s{0,16}|\\s{1,16})(-?\\d{1,15}(?:\\.\\d{1,15})?)\\s{0,16}g\\s{1,16}','i').exec(dish);
  const portion=prefix??new RegExp('(?:^|[\\s,(])'+servingCount+'\\s{0,16}[x\\u00d7]\\s{0,16}(-?\\d{1,15}(?:\\.\\d{1,15})?)\\s{0,16}g\\b','i').exec(dish);
  if(measured&&measuredCount){
    const count=numberValue(measuredCount.amount);
    if(!(Number(measured[1])>0)||count===undefined||count<=0)throw Error('Use positive piece counts and grams before adding an Ingredient.');
    dish=measuredCount.name;changed=true;
    inferServing(measuredCount.amount,'each',Number(measured[1])*count,measured[1],measuredCount.amount+' each, '+measured[1]+'g');
  }
  if(portion){
    const rest=dish.slice(portion.index+portion[0].length).trim();
    let tail=prefix?'':rest,name=prefix?rest:dish.slice(0,portion.index).trimEnd();
    if(portion[0].trimStart().startsWith('(')&&tail.startsWith(')'))tail=tail.slice(1).trim();
    if(prefix){
      const cooking=/(?:[.;]|\s)\s{0,16}(?:boiled|cooked|steamed|baked|fried|grilled|roasted|raw)\s{0,16}:/i.exec(name);
      if(cooking){tail=name.slice(cooking.index).trim();name=name.slice(0,cooking.index).trimEnd();}
    }
    if(name&&(!tail||tail==='.'||/^[.;]?\s*(?:boiled|cooked|steamed|baked|fried|grilled|roasted|raw)\s*:/i.test(tail))){
      const count=numberValue(portion[1]);
      if(count===undefined||count<=0||!(Number(portion[2])>0))throw Error('Use positive piece counts and per-piece grams before adding an Ingredient.');
      const total=count*Number(portion[2]);
      dish=name;changed=true;
      inferServing(portion[1],'each',total,portion[2],portion[0].trim().replace(/^[,(]\s*/,''));
      if(tail&&tail!=='.')remaining.push(tail.replace(/^[.;]\s*/,''));
    }
  }
  if(!serving){
    const grams=/^(home[- ]?made\s{1,16})?(-?\d{1,15}(?:\.\d{1,15})?)\s{0,16}g\s{1,16}/i.exec(dish);
    if(grams&&dish.slice(grams[0].length).trim()){
      if(!(Number(grams[2])>0))throw Error('Use positive grams before adding an Ingredient.');
      inferServing(result.amount?.trim()||grams[2],result.unit?.trim()||'g',Number(grams[2]),undefined,grams[2]+'g');
      dish=(grams[1]??'')+dish.slice(grams[0].length).trim();changed=true;
    }
  }
  if(!serving){
    const count=new RegExp('^'+servingCount+'(?:\\s{0,16}[x\\u00d7]\\s{1,16}|\\s{1,16})(?:(each|pieces?|bowls?|cups?|slices?|portions?)\\s{1,16})?','i').exec(dish);
    if(count&&dish.slice(count[0].length).trim()){
      dish=dish.slice(count[0].length).trim();changed=true;
      inferServing(count[1],count[2]??'each',undefined,undefined,count[0].trim());
    }
  }
  const description=dish.indexOf(',');
  if(description>0&&!/^\s*(?:\d{1,2}\/\d{1,2}|\d{4}[-/]\d{1,2}[-/]\d{1,2})\s*$/.test(dish.slice(description+1))){
    remaining.unshift(dish.slice(description+1).trim());dish=dish.slice(0,description).trimEnd();changed=true;
  }
  result.food=changed||suffix?dish+displaySuffix:original;
  if(separated.description)remaining.push('Restaurant: '+separated.description.trim().slice(1,-1));
  result.notes=[values.notes,...remaining].filter(Boolean).join('\n');
  if(result.food.length>1_000_000||result.notes.length>1_000_000)throw Error('Shorten the Ingredient notes or food description before adding this Ingredient.');
  return{values:result,...(serving?{serving}:{}),...(reference?{reference}:{})};
}
