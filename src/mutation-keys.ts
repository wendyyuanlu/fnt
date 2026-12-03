import {allSheets,allTables,type Workbook} from './model';

export function structureKey(book:Workbook):string {
  return JSON.stringify([allSheets(book).map(sheet=>[sheet.id,sheet.name,sheet.rows.map(row=>row.id),sheet.columns.map(column=>column.id)]),allTables(book),book.names]);
}
export function metadataKey(book:Workbook):string {
  return JSON.stringify(book,(key,value)=>key==='cells'?undefined:value);
}
