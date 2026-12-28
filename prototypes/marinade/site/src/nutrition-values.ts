import {parseFraction} from './quantity';

export const mealFields=['food','calories','protein','fat','carbs','sugar','sodium','weight','amount','unit','notes','raw'] as const;
export type MealField=typeof mealFields[number];
export const nutrients=['calories','protein','fat','carbs','sugar','sodium'] as const;

export function numberValue(value:string|undefined):number|undefined{
  if(value===undefined||!value.trim())return;
  const fraction=parseFraction(value);
  if(fraction.kind==='fraction')return fraction.value;
  const number=Number(value);return Number.isFinite(number)?number:undefined;
}
const quantityAndUnit=/^((?:\d+\s+)?\d+\/\d+|(?:\d+)?[¼½¾⅓⅔⅛⅜⅝⅞]|(?:\d+(?:\.\d*)?|\.\d+))\s*([^\d\s].*)$/u;
export function parseServingQuantity(text:string):{amount:number;unit:string}{
  const match=text.trim().match(quantityAndUnit);
  if(!match)throw Error('Enter a quantity and unit, such as 40g or 4 each.');
  const amount=numberValue(match[1]),unit=match[2].trim();
  if(amount===undefined||amount<=0||!unit)throw Error('The nutrition reference serving must be greater than zero and have a unit.');
  return{amount,unit};
}
export function parseServing(text:string):{weight?:number;amount?:number;unit?:string}{
  const {amount,unit}=parseServingQuantity(text);
  const portion=unit.match(/^g(?:rams?)?\s*,?\s*(.+)$/iu)?.[1].match(quantityAndUnit);
  if(portion){
    const referenceAmount=numberValue(portion[1]);
    if(referenceAmount===undefined||referenceAmount<=0)throw Error('The nutrition reference serving must be greater than zero and have a unit.');
    return{weight:amount,amount:referenceAmount,unit:portion[2].trim()};
  }
  const mass:Record<string,number>={g:1,gram:1,grams:1,kg:1000,mg:.001,oz:28.349523125,lb:453.59237};
  if(mass[unit.toLowerCase()]){
    const weight=amount*mass[unit.toLowerCase()];if(!Number.isFinite(weight)||weight<=0)throw Error('The nutrition reference weight exceeds the supported numeric range.');
    return{weight};
  }
  return{amount,unit};
}
