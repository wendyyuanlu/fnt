import type {NutritionBatch,NutritionItem,NutritionRequestItem} from '../src/food-capture';
type CapturedBatch=Omit<NutritionBatch,'items'>&{items:NutritionItem[]};

export function capturedItem(item:NutritionRequestItem|undefined):NutritionItem{
  if(!item||!(item.kind==='ingredient'||item.kind==='draft'||item.kind==='logged')){
    throw Error('Expected an existing captured nutrition fixture item.');
  }
  return item;
}

function assertCapturedBatch(batch:NutritionBatch):asserts batch is CapturedBatch{
  for(const item of batch.items)capturedItem(item);
}

export function capturedBatch(batch:NutritionBatch|undefined):CapturedBatch{
  if(!batch)throw Error('Expected an existing captured nutrition fixture batch.');
  assertCapturedBatch(batch);
  return batch;
}
