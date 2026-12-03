import {allSheets,allTables,renameColumn,type Workbook} from './model';
import {createMealExerciseCellReader,editMealExerciseCellText} from './meal-log';
import {editMasterDayInput,isMasterDayInput} from './day-logging';
import {isMasterSheet} from './sheet-space';
import {referenceView,writeGridCell} from './reference-grid';

export interface CellTextTarget {
  book:string;
  sheet:string;
  row:string;
  column:string;
  reference?:string;
}

export function cellTextTargetSheet(book:Workbook,target:CellTextTarget) {
  const sheet=allSheets(book).find(sheet=>sheet.id===target.sheet);
  if(book.id!==target.book||!sheet||!sheet.rows.some(row=>row.id===target.row)||!sheet.columns.some(column=>column.id===target.column)){
    throw Error('The text history target no longer exists. Its draft has not been applied.');
  }
  if(target.reference){
    const source=book.references?.find(source=>source.id===target.reference);
    if(!source||source.kind==='derived')throw Error('The text history source is unavailable or read-only.');
    const view=referenceView(book,source);
    if(view.error||view.sheet?.id!==sheet.id||!view.rows.includes(target.row)||!view.columns.includes(target.column)){
      throw Error('The text history source changed. Its draft has not been applied.');
    }
  }
  return sheet;
}

export function applyCellTextOperation(book:Workbook,target:CellTextTarget,text:string,literal=false):{dayInput:boolean} {
  const sheet=cellTextTargetSheet(book,target);
  const header=allTables(book).find(table=>table.sheet===sheet.id&&table.header===target.row&&table.columns.some(field=>field.column===target.column));
  if(header){
    renameColumn(book,header,header.columns.find(field=>field.column===target.column)!.id,text);
    return{dayInput:false};
  }
  const master=!target.reference&&isMasterSheet(book,sheet);
  if(master&&text.includes('\n')&&(literal||!text.startsWith('='))&&createMealExerciseCellReader(book,sheet)(target.row,target.column)){
    editMealExerciseCellText(book,sheet,target.row,target.column,!literal&&text.startsWith("'")?text.slice(1):text);
    return{dayInput:false};
  }
  const dayInput=master&&isMasterDayInput(book,sheet,target.row,target.column);
  if(dayInput)editMasterDayInput(book,sheet,target.row,target.column,()=>writeGridCell(book,sheet,target.row,target.column,text,literal));
  else writeGridCell(book,sheet,target.row,target.column,text,literal);
  return{dayInput};
}
