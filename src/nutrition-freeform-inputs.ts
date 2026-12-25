import {uid} from './model';
import type {NutritionFlow,NutritionFreeformInputs,NutritionFreeformLine} from './food-capture';

const maxText=1_000_000,maxLines=5000;
export function newNutritionFreeformInputs(flow:NutritionFlow='master'):NutritionFreeformInputs{
  return{open:flow==='meals',ingredients:{lines:[{id:uid(),text:''}],mode:'grams',grams:'100g',quantity:'1 tbsp',selected:false},dishes:{lines:[{id:uid(),text:''}],selected:false}};
}
export function validateNutritionFreeformInputs(value:unknown):asserts value is NutritionFreeformInputs{
  const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const keys=(value:Record<string,unknown>,allowed:readonly string[])=>Object.keys(value).every(key=>allowed.includes(key));
  const text=(value:unknown):value is string=>typeof value==='string'&&value.length<=maxText;
  if(!record(value)||!keys(value,['open','ingredients','dishes','master'])||typeof value.open!=='boolean'||!record(value.ingredients)||!keys(value.ingredients,['lines','mode','grams','quantity','selected'])||value.ingredients.mode!=='grams'&&value.ingredients.mode!=='quantity'||!text(value.ingredients.grams)||!text(value.ingredients.quantity)||!record(value.dishes)||!keys(value.dishes,['lines','selected']))throw Error('Invalid saved freeform nutrition inputs.');
  const master=value.master;
  if(master!==undefined&&(!record(master)||!keys(master,['sheet','table'])||['sheet','table'].some(field=>{const identity=master[field];return typeof identity!=='string'||!/^[\w.-]{1,128}$/.test(identity);})))throw Error('Invalid saved freeform Master destination.');
  const seen=new Set<string>();
  for(const field of [value.ingredients,value.dishes]){
    if(field.selected!==undefined&&typeof field.selected!=='boolean')throw Error('Invalid saved freeform nutrition selection.');
    if(!Array.isArray(field.lines)||!field.lines.length||field.lines.length>maxLines)throw Error('Invalid saved freeform nutrition lines.');
    let length=field.lines.length-1;
    for(const line of field.lines){
      if(!record(line)||!keys(line,['id','text'])||typeof line.id!=='string'||!/^[\w.-]{1,128}$/.test(line.id)||seen.has(line.id)||!text(line.text))throw Error('Duplicate or invalid freeform nutrition line identity.');
      length+=line.text.length;
      if(length>maxText)throw Error('Freeform nutrition text exceeds the supported 1,000,000-character limit.');
      if(/[\r\n]/.test(line.text))throw Error('A saved freeform nutrition line contains a line break.');
      seen.add(line.id);
    }
    if(length>maxText)throw Error('Freeform nutrition text exceeds the supported 1,000,000-character limit.');
  }
}
export function nutritionFreeformText(lines:readonly NutritionFreeformLine[]):string{
  return lines.map(line=>line.text).join('\n');
}
export function nutritionFreeformEditBase(lines:readonly NutritionFreeformLine[]):{text:string;lineIds:string[]}{
  return{text:nutritionFreeformText(lines),lineIds:lines.map(line=>line.id)};
}
export function spliceNutritionFreeformLines(lines:readonly NutritionFreeformLine[],expected:ReturnType<typeof nutritionFreeformEditBase>,start:number,end:number,insert:string):NutritionFreeformLine[]{
  const current=nutritionFreeformText(lines);
  if(current!==expected.text||lines.length!==expected.lineIds.length||lines.some((line,index)=>line.id!==expected.lineIds[index]))throw Error('These freeform inputs changed. Reopen the current inputs before editing.');
  if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<start||end>current.length)throw Error('The freeform edit range is invalid.');
  const capacity=maxText-current.length+(end-start);
  if(insert.length>capacity*2)throw Error('Freeform nutrition text exceeds the supported 1,000,000-character limit.');
  const text=insert.replace(/\r\n|\r/g,'\n');
  if(text.length>capacity)throw Error('Freeform nutrition text exceeds the supported 1,000,000-character limit.');
  const position=(offset:number)=>{
    for(const [index,line]of lines.entries()){
      if(offset<=line.text.length)return{index,column:offset};
      offset-=line.text.length+1;
    }
    throw Error('The freeform line mapping changed. Reopen its inputs before editing.');
  };
  const first=position(start),last=position(end),left=lines[first.index],right=lines[last.index];
  if(start===end&&!text)return lines.map(line=>({...line}));
  let count=lines.length-(last.index-first.index);
  for(const char of text)if(char==='\n'&&++count>maxLines)throw Error('Freeform nutrition inputs support at most 5,000 lines per field.');
  const parts=(left.text.slice(0,first.column)+text+right.text.slice(last.column)).split('\n');
  if(lines.length-(last.index-first.index+1)+parts.length>maxLines)throw Error('Freeform nutrition inputs support at most 5,000 lines per field.');
  const replacement:NutritionFreeformLine[]=parts.map(text=>({id:uid(),text}));
  if(first.column>0)replacement[0].id=left.id;
  if(last.column===0||last.column<right.text.length){
    const tail=replacement.length-1;
    if((tail!==0||first.column===0)&&(first.column===0||right.id!==left.id))replacement[tail].id=right.id;
  }
  const result=[...lines.slice(0,first.index).map(line=>({...line})),...replacement,...lines.slice(last.index+1).map(line=>({...line}))];
  const seen=new Set<string>();
  for(const line of result){
    if(seen.has(line.id))throw Error('A freeform line identity was reused. No inputs were changed.');
    seen.add(line.id);
  }
  return result;
}
