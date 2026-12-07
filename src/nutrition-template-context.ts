import {nutritionFlow,type NutritionBatch,type NutritionFlow} from './food-capture';
import type {Workbook} from './model';

function sourceSignature(batch:NutritionBatch):string{
  const source:Partial<NutritionBatch>={...batch,workflow:batch.workflow??'builder'};
  for(const field of ['template','prompt','promptIssue','generated','selectOpen','reviewNames','promptOpen'] as const)delete source[field];
  return JSON.stringify(source);
}
export function captureNutritionTemplateContext(book:Workbook,flow:NutritionFlow,sourceVersion:number){
  const batch=nutritionFlow(book,flow)?.builder;
  if(!batch)throw Error('Open a nutrition batch before choosing or saving templates.');
  return{book:book.id,flow,batch,sourceVersion,signature:sourceSignature(batch)};
}
export type NutritionTemplateContext=ReturnType<typeof captureNutritionTemplateContext>;
export function assertNutritionTemplateContext(context:NutritionTemplateContext,book:Workbook,flow:NutritionFlow,sourceVersion:number):void{
  const batch=nutritionFlow(book,flow)?.builder;
  if(context.book!==book.id||context.flow!==flow||context.batch!==batch||context.sourceVersion!==sourceVersion||
    !batch||context.signature!==sourceSignature(batch))throw Error('The nutrition batch, workflow or sources changed. Reload saved templates before continuing.');
}
