import { Engine,scalar } from './formula';
import { allTables,allSheets, addRow,clone,expandAdjacentTable,getCell,key,linkedCellInput,replaceTables,setInput,uid,type Cell,type ReferenceSource,type Sheet,type Workbook } from './model';
import { referenceChoices,referenceUsages,renameReferenceValue } from './references';
import {mealIngredientWeightRestoration} from './meal-log';
import {assertCalculationTarget,restoreCalculation} from './calculation';
import {isMasterSheet} from './sheet-space';
import {reheatMealCell} from './reheat-links';

export function referenceView(book:Workbook,source:ReferenceSource){
  const table=allTables(book).find(t=>t.id===(source.derived?.table??source.table));
  const sheet=allSheets(book).find(s=>s.id===table?.sheet);
  if(!table||!sheet)return{table,sheet,rows:[] as string[],columns:[] as string[],error:'Original source unavailable. Choose its connection explicitly.'};
  try{
    const rows=source.kind==='derived'?referenceChoices(book,source,true,true).map(c=>c.row):table.rows;
    const columns=source.kind==='derived'?table.columns.filter(c=>c.id===source.derived?.column):table.columns;
    return{table,sheet,rows:[table.header,...rows],columns:columns.map(c=>c.column),error:''};
  }catch(e){return{table,sheet,rows:[] as string[],columns:[] as string[],error:e instanceof Error?e.message:String(e)};}
}
export function writeGridCell(book:Workbook,sheet:Sheet,row:string,column:string,text:string,literal=false):void{
  const restoration=mealIngredientWeightRestoration(book,sheet,row,column);
  const source=book.references?.find(r=>r.kind==='units'&&r.table&&allTables(book).some(t=>t.id===r.table&&t.sheet===sheet.id&&t.rows.includes(row)&&t.columns.some(c=>c.id===r.column&&c.column===column)));
  if(source&&text.trim()&&(literal||!text.startsWith('=')))renameReferenceValue(book,source,row,text);
  else setInput(book,sheet,row,column,literal?"'"+text:text);
  if(restoration)restoreCalculation(book,sheet,row,restoration.column,restoration.formula);
}
export function textPasteCellSheets(book:Workbook,sheet:Sheet,updates:readonly {row:string;column:string;value:string}[]):ReadonlySet<string>|undefined{
  if(!updates.length||sheet.mealLog||isMasterSheet(book,sheet)||!allSheets(book).includes(sheet))return;
  const rows=new Set(sheet.rows.map(row=>row.id)),columns=new Set(sheet.columns.map(column=>column.id));
  const tables=allTables(book).filter(table=>table.sheet===sheet.id).map(table=>({table,rows:new Set(table.rows),columns:new Set(table.columns.map(field=>field.column))}));
  const units=new Set(book.references?.filter(source=>source.kind==='units').map(source=>source.table));
  for(const {row,column,value}of updates){
    if(getCell(sheet,row,column).binding?.writeThrough||reheatMealCell(book,sheet.id,column))return;
    if(!rows.has(row)||!columns.has(column)||value.startsWith('='))return;
    if(tables.some(owner=>owner.columns.has(column)&&(owner.table.header===row||units.has(owner.table.id)&&owner.rows.has(row))))return;
    if(tables.length&&!tables.some(owner=>owner.rows.has(row)&&owner.columns.has(column)))return;
  }
  return new Set([sheet.id]);
}
export function writeGridBinding(book:Workbook,sheet:Sheet,row:string,column:string,binding:NonNullable<Cell['binding']>):void{
  if(getCell(sheet,row,column).sharedText||getCell(sheet,row,column).binding?.writeThrough)
    throw Error('Shared text cells accept editable text, not a replacement dropdown link.');
  assertCalculationTarget(book,sheet,row,column);
  const restoration=mealIngredientWeightRestoration(book,sheet,row,column);
  expandAdjacentTable(book,sheet,row,column);
  const previous=getCell(sheet,row,column);
  sheet.cells[key(row,column)]=linkedCellInput(previous,binding);
  if(restoration)restoreCalculation(book,sheet,row,restoration.column,restoration.formula);
}
export function appendReferenceOption(book:Workbook,source:ReferenceSource,column:string,text:string):string{
  if(source.archived||source.kind==='derived')throw Error('Add options to an available editable DD.');
  if(!text)throw Error('Enter an option before adding a row.');
  const view=referenceView(book,source),{table,sheet}=view;
  if(!table||!sheet||view.error)throw Error(view.error||'The original list is unavailable.');
  if(!table.columns.some(c=>c.column===column))throw Error('This field no longer belongs to the list.');
  const at=Math.max(sheet.rows.findIndex(r=>r.id===table.header),...table.rows.map(id=>sheet.rows.findIndex(r=>r.id===id)))+1,row=addRow(book,sheet,at,table);
  writeGridCell(book,sheet,row.id,column,text);return row.id;
}
export function conversionEditImpact(before:Workbook,after:Workbook):string{
  let oldEngine:Engine|undefined,newEngine:Engine|undefined;
  const changed:ReferenceSource[]=[];
  for(const source of after.references??[]){
    if(source.kind!=='conversions'||!source.conversion)continue;
    const table=allTables(after).find(t=>t.id===source.table),sheet=allSheets(after).find(s=>s.id===table?.sheet),column=table?.columns.find(c=>c.id===source.conversion!.factor);
    const oldTable=allTables(before).find(t=>t.id===source.table),oldSheet=allSheets(before).find(s=>s.id===oldTable?.sheet),oldColumn=oldTable?.columns.find(c=>c.id===source.conversion!.factor);
    if(!table||!sheet||!column)continue;
    for(const row of table.rows){
      const cell=getCell(sheet,row,column.column),old=oldSheet&&oldColumn?getCell(oldSheet,row,oldColumn.column):{};
      if(JSON.stringify([cell.value,cell.formula,cell.binding])===JSON.stringify([old.value,old.formula,old.binding]))continue;
      const value=scalar((newEngine??=new Engine(after)).cell(sheet.id,row,column.column));
      if(value!==null&&(typeof value!=='number'||!Number.isFinite(value)||value<=0))throw Error('Conversion factors must be positive numbers or formulas calculating to positive numbers.');
      if(oldSheet&&oldColumn&&oldTable?.rows.includes(row)&&scalar((oldEngine??=new Engine(before)).cell(oldSheet.id,row,oldColumn.column))!==value)changed.push(source);
    }
    const from=table.columns.find(c=>c.id===source.conversion!.from),to=table.columns.find(c=>c.id===source.conversion!.to);
    if(from&&to)for(const row of table.rows){
      const pair=[getCell(sheet,row,from.column),getCell(sheet,row,to.column)],previous=oldSheet?[getCell(oldSheet,row,from.column),getCell(oldSheet,row,to.column)]:[{},{}];
      if(JSON.stringify(pair.map(c=>[c.value,c.binding,c.formula]))===JSON.stringify(previous.map(c=>[c.value,c.binding,c.formula])))continue;
      const engine=newEngine??=new Engine(after),values=[from,to].map(c=>scalar(engine.cell(sheet.id,row,c.column)));
      if(values.some(value=>value!==null&&value!==''&&(typeof value!=='string'||!value.trim())))throw Error('Conversion unit names must be text.');
      if(values.every(value=>typeof value==='string'&&value.trim())&&table.rows.some(other=>other!==row&&!source.archivedRows.includes(other)&&scalar(engine.cell(sheet.id,other,from.column))===values[0]&&scalar(engine.cell(sheet.id,other,to.column))===values[1]))throw Error('A conversion for these units already exists. Edit its factor instead.');
      if(oldSheet&&oldTable?.rows.includes(row)&&[from,to].some((c,i)=>scalar((oldEngine??=new Engine(before)).cell(oldSheet.id,row,c.column))!==values[i]))changed.push(source);
    }
  }
  return [...new Set(changed)].map(source=>{const u=referenceUsages(before,source);return u.formulas||u.linked?`${source.name}: ${u.formulas} formula/source and ${u.linked} linked usages may recalculate, including historical records.`:'';}).filter(Boolean).join(' ');
}
export function deleteReferenceColumns(book:Workbook,source:ReferenceSource,columns:string[]):void{
  const table=allTables(book).find(t=>t.id===source.table),sheet=allSheets(book).find(s=>s.id===table?.sheet);
  if(!table||!sheet)throw Error('Original source unavailable.');
  const owned=new Set([table.header,...table.rows]),removed=new Set(columns);
  for(const row of owned)for(const column of removed)delete sheet.cells[key(row,column)];
  table.columns=table.columns.filter(c=>!removed.has(c.column));
  if(!table.columns.length)replaceTables(book,allTables(book).filter(t=>t.id!==table.id));
  sheet.validations=sheet.validations.flatMap(v=>{
    const outside=v.rows.filter(r=>!owned.has(r)),inside=v.rows.filter(r=>owned.has(r)),remaining=v.columns.filter(c=>!removed.has(c));
    return[...(outside.length?[{...clone(v),rows:outside}]:[]),...(inside.length&&remaining.length?[{...clone(v),id:uid(),rows:inside,columns:remaining}]:[])];
  });
}
