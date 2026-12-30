import type {MealField} from './meal-fields';

export interface IngredientPromotionOrigin{kind:'draft'|'logged';food:string;restaurant:string}
export interface IngredientReference{weight:string;amount:string;unit:string;totalWeight:boolean;food?:string;notes?:string}

export function ingredientReferenceValues(reference:IngredientReference):{weight:string;amount:string;unit:string}{
  const grams=Number(reference.weight),amount=Number(reference.amount),unit=reference.unit.trim();
  const weight=reference.totalWeight?grams:grams*amount;
  if(!reference.weight.trim()||!reference.amount.trim()||!Number.isFinite(weight)||!Number.isFinite(amount)||weight<=0||amount<=0||!unit)
    throw Error('Enter positive grams and amount, and a unit before adding an Ingredient.');
  return{weight:String(weight),amount:String(amount),unit};
}

export function confirmedIngredientValues(values:Partial<Record<MealField,string>>,reference?:IngredientReference):Partial<Record<MealField,string>>{
  if(!reference)return values;
  if(reference.food!==undefined&&!reference.food.trim())throw Error('Enter an ingredient name before adding an ingredient.');
  if((reference.food?.length??0)>1_000_000||(reference.notes?.length??0)>1_000_000)throw Error('Shorten the ingredient name or notes before adding an ingredient.');
  const confirmed=ingredientReferenceValues(reference),result={...values,...confirmed};
  if(reference.food!==undefined)result.food=reference.food.trim();
  if(reference.notes!==undefined)result.notes=reference.notes;
  const nutrients=['calories','protein','fat','carbs','sugar','sodium'] as const;
  if(nutrients.some(field=>values[field]?.trim())&&Number(confirmed.weight)!==Number(values.weight)){
    const basis=Number(values.weight);
    if(!Number.isFinite(basis)||basis<=0)throw Error('Enter the original nutrition serving weight before changing its reference weight.');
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
  const withoutPeriod=dish.endsWith(').')?dish.slice(0,-1):dish,cooking=separateDescription(withoutPeriod);
  const measured=/^\(\s*(-?\d{1,15}(?:\.\d{1,15})?)\s*g\s+(?:raw|frozen|cooked|boiled|steamed|baked|fried|grilled|roasted)\b[^)]*\)$/i.exec(cooking.description.trim());
  const countPrefix=measured?/^(-?\d{1,15}(?:\.\d{1,15})?)\s{1,16}/.exec(cooking.name):null;
  const measuredName=countPrefix?cooking.name.slice(countPrefix[0].length).trim():'';
  const measuredCount=countPrefix&&measuredName?{amount:countPrefix[1],name:measuredName}:undefined;
  if(cooking.description&&(measured||/^\(\s*(?:home[- ]cooked|cooked|boiled|steamed|baked|fried|grilled|roasted|raw|made\s+(?:with|using))\b/i.test(cooking.description.trim()))){
    dish=cooking.name;changed=true;remaining.push(cooking.description.trim().slice(1,-1));
  }
  const recipe=/[.;]\s{0,16}(?:recipe\b|made\s{1,16}with\b|home[- ]cooked\b|cooked\s{1,16}(?:with|in)\b)/i.exec(dish);
  if(recipe){remaining.push(dish.slice(recipe.index+1).trim());dish=dish.slice(0,recipe.index).trimEnd();changed=true;}
  const prefix=/^(-?\d{1,15}(?:\.\d{1,15})?)(?:\s{0,16}[x\u00d7]\s{0,16}|\s{1,16})(-?\d{1,15}(?:\.\d{1,15})?)\s{0,16}g\s{1,16}/i.exec(dish);
  const portion=prefix??/(?:^|[\s,(])(-?\d{1,15}(?:\.\d{1,15})?)\s{0,16}[x\u00d7]\s{0,16}(-?\d{1,15}(?:\.\d{1,15})?)\s{0,16}g\b/i.exec(dish);
  const result={...values};
  const structured=['weight','amount','unit'].some(field=>values[field as 'weight'|'amount'|'unit']?.trim());
  let serving:'pieces'|'grams'|undefined;
  let reference:IngredientReference|undefined;
  if(measured&&measuredCount){
    if(!(Number(measured[1])>0&&Number(measuredCount.amount)>0))throw Error('Use positive piece counts and grams before adding an Ingredient.');
    dish=measuredCount.name;changed=true;
    if(!structured){
      result.weight=String(Number(measured[1])*Number(measuredCount.amount));result.amount=measuredCount.amount;result.unit='each';serving='pieces';
      reference={weight:measured[1],amount:measuredCount.amount,unit:'each',totalWeight:false};
    }
    else remaining.push('Serving: '+measuredCount.amount+' each, '+measured[1]+'g');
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
      const total=Number(portion[1])*Number(portion[2]);
      if(!(Number(portion[1])>0&&Number(portion[2])>0&&Number.isFinite(total)))throw Error('Use positive piece counts and per-piece grams before adding an Ingredient.');
      dish=name;changed=true;
      if(!structured){
        result.weight=String(total);result.amount=portion[1];result.unit='each';serving='pieces';
        reference={weight:portion[2],amount:portion[1],unit:'each',totalWeight:false};
      }else if(Number(values.weight)===total&&Number(values.amount)===Number(portion[1])&&values.unit?.trim().toLocaleLowerCase()==='each')serving='pieces';
      else remaining.push('Serving: '+portion[0].trim().replace(/^[,(]\s*/,''));
      if(tail&&tail!=='.')remaining.push(tail.replace(/^[.;]\s*/,''));
    }
  }
  if(!serving){
    const grams=/^(-?\d{1,15}(?:\.\d{1,15})?)\s{0,16}g\s{1,16}/i.exec(dish);
    if(grams&&dish.slice(grams[0].length).trim()){
      if(!(Number(grams[1])>0))throw Error('Use positive grams before adding an Ingredient.');
      if(!structured||Number(values.weight)===Number(grams[1])&&!values.amount?.trim()&&!values.unit?.trim()){
        result.weight=grams[1];result.amount=grams[1];result.unit='g';serving='grams';
      }
      else if(Number(values.weight)!==Number(grams[1]))remaining.push('Serving: '+grams[0].trim());
      dish=dish.slice(grams[0].length).trim();changed=true;
    }
  }
  result.food=changed||suffix?dish+displaySuffix:original;
  if(separated.description)remaining.push('Restaurant: '+separated.description.trim().slice(1,-1));
  result.notes=[values.notes,...remaining].filter(Boolean).join('\n');
  if(result.food.length>1_000_000||result.notes.length>1_000_000)throw Error('Shorten the Ingredient notes or food description before adding this Ingredient.');
  return{values:result,...(serving?{serving}:{}),...(reference?{reference}:{})};
}
