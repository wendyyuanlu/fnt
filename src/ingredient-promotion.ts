import type {MealField} from './meal-fields';

export interface IngredientPromotionOrigin{kind:'draft'|'logged';food:string;restaurant:string}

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

export function promotedIngredientValues(values:Partial<Record<MealField,string>>,restaurant:string):{values:Partial<Record<MealField,string>>;serving?:'pieces'|'grams'}{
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
  if(cooking.description&&/^\(\s*(?:home[- ]cooked|cooked|boiled|steamed|baked|fried|grilled|roasted|raw|made\s+(?:with|using))\b/i.test(cooking.description.trim())){
    dish=cooking.name;changed=true;remaining.push(cooking.description.trim().slice(1,-1));
  }
  const recipe=/[.;]\s{0,16}(?:recipe\b|made\s{1,16}with\b|home[- ]cooked\b|cooked\s{1,16}(?:with|in)\b)/i.exec(dish);
  if(recipe){remaining.push(dish.slice(recipe.index+1).trim());dish=dish.slice(0,recipe.index).trimEnd();changed=true;}
  const prefix=/^(-?\d{1,15}(?:\.\d{1,15})?)\s{1,16}(-?\d{1,15}(?:\.\d{1,15})?)\s{0,16}g\s{1,16}/i.exec(dish);
  const portion=prefix??/(?:^|[\s,(])(-?\d{1,15}(?:\.\d{1,15})?)\s{0,16}[x\u00d7]\s{0,16}(-?\d{1,15}(?:\.\d{1,15})?)\s{0,16}g\b/i.exec(dish);
  const result={...values};
  const structured=['weight','amount','unit'].some(field=>values[field as 'weight'|'amount'|'unit']?.trim());
  let serving:'pieces'|'grams'|undefined;
  if(portion){
    const rest=dish.slice(portion.index+portion[0].length).trim();
    let tail=prefix?'':rest,name=prefix?rest:dish.slice(0,portion.index).trimEnd();
    if(prefix){
      const cooking=/(?:[.;]|\s)\s{0,16}(?:boiled|cooked|steamed|baked|fried|grilled|roasted|raw)\s{0,16}:/i.exec(name);
      if(cooking){tail=name.slice(cooking.index).trim();name=name.slice(0,cooking.index).trimEnd();}
    }
    if(name&&(!tail||tail==='.'||/^[.;]?\s*(?:boiled|cooked|steamed|baked|fried|grilled|roasted|raw)\s*:/i.test(tail))){
      if(!(Number(portion[1])>0&&Number(portion[2])>0))throw Error('Use positive piece counts and per-piece grams before adding an Ingredient.');
      dish=name;changed=true;
      if(!structured){
        result.weight=portion[2];result.amount=portion[1];result.unit='each';serving='pieces';
      }else if(Number(values.weight)===Number(portion[2])&&Number(values.amount)===Number(portion[1])&&values.unit?.trim().toLocaleLowerCase()==='each')serving='pieces';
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
  return{values:result,...(serving?{serving}:{})};
}
