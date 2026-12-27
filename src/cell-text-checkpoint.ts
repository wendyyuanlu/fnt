import {allSheets,allTables,getCell,key,tableAt,type Workbook} from './model';
import {refreshReheatLinks,reheatMealCell} from './reheat-links';
import {breakEditedIngredientLinks,refreshIngredientLinks} from './ingredient-links';
import {refreshMealIngredients} from './meal-ingredient';
import {Engine} from './formula';
import {isMasterDayInput,refreshMasterFoodDates} from './day-logging';
import {isMasterSheet} from './sheet-space';
import {captureNutritionReview,queueNutritionReview} from './ingredient-edit';
import {assertMealLogTextTarget,markMealNeedsNutrition,mealFields,mealQuantityMutationColumns,writeMealLogText,type MealLogTextField} from './meal-log';
import {conversionEditImpact} from './reference-grid';
import {validateBook,validateCellChanges} from './storage';
import {editSnapshot,structuralUndo} from './undo-history';
import {metadataKey,structureKey} from './mutation-keys';
import {applyCellTextOperation,cellTextTargetSheet,type CellTextTarget} from './cell-text-operation';
import type {TextHistoryPlan,TextHistoryPoint,TextHistoryTarget} from './anchored-text-history';

export function cellTextCheckpointDraftReason(error:unknown):string|undefined {
  if(error instanceof Error&&[
    'Column names must be nonempty and unique in the table.',
    'Use a valid day date, or clear it to leave the group undated.',
    'Conversion factors must be positive numbers or formulas calculating to positive numbers.',
    'Weight would change day grouping. Clear the field to leave this day unmeasured instead.'
  ].includes(error.message))return error.message;
}
function changedAddresses(before:Workbook,after:Workbook):Set<string> {
  const sheets=new Map(allSheets(before).map(sheet=>[sheet.id,sheet]));
  const addresses=new Set<string>();
  for(const sheet of allSheets(after)){
    const previous=sheets.get(sheet.id);
    for(const address of new Set([...Object.keys(previous?.cells??{}),...Object.keys(sheet.cells)])){
      if(previous?.cells[address]!==sheet.cells[address]&&JSON.stringify(previous?.cells[address])!==JSON.stringify(sheet.cells[address])){
        addresses.add(`${sheet.id}:${address}`);
      }
    }
  }
  return addresses;
}

export function prepareCellTextCheckpoint(current:Workbook,target:TextHistoryTarget,point:TextHistoryPoint):TextHistoryPlan {
  if(target.editor==='meal'){
    if(!target.meal)throw Error('The saved Meal log text target is incomplete.');
    return prepareMealLogTextCheckpoint(current,{...target,...target.meal},point);
  }
  return prepareTextCheckpoint(current,target,point);
}
export interface MealLogCheckpointTarget extends CellTextTarget {
  field:MealLogTextField;
  day:string;
}
export function prepareMealLogTextCheckpoint(current:Workbook,target:MealLogCheckpointTarget,point:TextHistoryPoint):TextHistoryPlan {
  return prepareTextCheckpoint(current,target,point,target);
}
function prepareTextCheckpoint(current:Workbook,target:CellTextTarget,point:TextHistoryPoint,meal?:MealLogCheckpointTarget):TextHistoryPlan {
  const book=editSnapshot(current),sheet=cellTextTargetSheet(book,target);
  if(meal){
    if(target.reference)throw Error('Meal log text history must target its original workbook day.');
    assertMealLogTextTarget(book,sheet,target.row,target.column,meal.field,meal.day);
  }
  const owner=tableAt(book,sheet.id,target.row,target.column);
  const header=allTables(book).some(table=>table.sheet===sheet.id&&table.header===target.row&&table.columns.some(field=>field.column===target.column));
  const dayInput=!target.reference&&isMasterSheet(book,sheet)&&isMasterDayInput(book,sheet,target.row,target.column);
  const scoped=!getCell(sheet,target.row,target.column).binding?.writeThrough&&!reheatMealCell(book,sheet.id,target.column)&&
    (!!meal||!header&&!!owner&&owner.header!==target.row&&!dayInput&&!book.references?.some(source=>source.kind==='conversions'&&source.table===owner.id));
  const columns=scoped?mealQuantityMutationColumns(book,sheet,target.row,target.column):[];
  const config=sheet.mealLog,table=config?allTables(book).find(table=>table.id===config.table):undefined,food=table?.columns.find(field=>field.id===config?.fields.food);
  const tracksNutrition=scoped&&!!food&&!!table?.rows.includes(target.row)&&mealFields.slice(0,7).some(field=>table.columns.find(column=>column.id===config?.fields[field])?.column===target.column);
  const cells=new Set([...columns,...(tracksNutrition?[food!.column]:[])].map(column=>key(target.row,column)));
  const scopedBefore=scoped?captureNutritionReview(current,()=>new Engine(current),{cells:new Set([...cells].map(address=>`${sheet.id}:${address}`))}):undefined;
  try{
    if(meal)writeMealLogText(book,sheet,target.row,target.column,meal.field,point.value,new Engine(book));
    else applyCellTextOperation(book,target,point.value,point.literal);
    breakEditedIngredientLinks(current,book);refreshReheatLinks(current,book);
    refreshIngredientLinks(book,current);refreshMealIngredients(book,current);
    conversionEditImpact(current,book);
  }catch(error){
    const reason=cellTextCheckpointDraftReason(error);if(reason)return{kind:'draft',reason};
    throw error;
  }
  const shapeChanged=structureKey(current)!==structureKey(book);
  if(!scoped&&shapeChanged)refreshMasterFoodDates(book,target.sheet);
  if(tracksNutrition)markMealNeedsNutrition(book,sheet,target.row);
  if(scoped)validateCellChanges(book,[...cells].map(address=>({sheet:sheet.id,key:address})));
  const cellOnly=!shapeChanged&&metadataKey(current)===metadataKey(book);
  const review=scopedBefore??captureNutritionReview(current,()=>new Engine(current),cellOnly?{cells:changedAddresses(current,book)}:'all');
  if(review.drafts.size||review.logged.size||book.foodCapture?.nutritionConflicts?.length)queueNutritionReview(book,review,new Engine(book));
  validateBook(book);
  const inverse=structuralUndo(current,book);
  if('patch'in inverse&&!inverse.patch.length)return{kind:'accepted',book:current};
  return{kind:'accepted',book,inverse};
}
