import { compile,displayFormula,Engine,maySpill,scalar,type Ast } from './formula';
import {isDateFormat,parseDateInput} from './dates';
import {parseFraction} from './quantity';
import {ingredientConsumptionInheritance} from './ingredient-calculation';
import {masterExerciseColumn} from './meal-fields';

export type Scalar = string | number | boolean | null | Fault;
export interface Fault { error: string; detail?: string }
export type Value = Scalar | Value[];
export interface Format {
  bold?: boolean; italic?:boolean; underline?: boolean; strikethrough?:boolean; wrap?: boolean;
  color?: string; background?: string; number?: string; decimals?:number; excelNumberFormat?: string;
  dateWhen?: {table:string;column:string};
}
export interface CellBinding {table:string;row:string;column:string;missing?:true;writeThrough?:true}
export interface SavedRecipeSelection {
  schema:1;
  marker:string;
  portions:string;
  main:{binding:CellBinding;quantity:number|{sheet:string;row:string;column:string;missing?:true}};
  addons:{id:string;binding:CellBinding;quantity:number}[];
}
export function validateRecipeSelection(value:unknown):asserts value is SavedRecipeSelection {
  const record=(input:unknown):input is Record<string,unknown>=>!!input&&typeof input==='object'&&!Array.isArray(input);
  const fields=(input:Record<string,unknown>,allowed:readonly string[])=>Object.keys(input).every(key=>allowed.includes(key));
  const id=(input:unknown):input is string=>typeof input==='string'&&/^[a-zA-Z0-9_.-]{1,128}$/.test(input);
  const quantity=(input:unknown)=>typeof input==='number'&&Number.isFinite(input)&&input>0;
  if(!record(value)||!fields(value,['schema','marker','portions','main','addons'])||value.schema!==1||
    !record(value.main)||!fields(value.main,['binding','quantity'])||!record(value.main.binding)||!fields(value.main.binding,['table','row','column','missing'])||
    !id(value.main.binding.table)||!id(value.main.binding.row)||!id(value.main.binding.column)||value.main.binding.missing!==undefined&&value.main.binding.missing!==true||
    !id(value.marker)||!id(value.portions)||new Set([value.marker,value.portions,value.main.binding.column]).size!==3||
    !(quantity(value.main.quantity)||record(value.main.quantity)&&fields(value.main.quantity,['sheet','row','column','missing'])&&id(value.main.quantity.sheet)&&id(value.main.quantity.row)&&id(value.main.quantity.column)&&(value.main.quantity.missing===undefined||value.main.quantity.missing===true))||
    !Array.isArray(value.addons))
    throw Error('Invalid saved recipe selection.');
  const binding=value.main.binding;
  const ids=new Set<string>(),rows=new Set(binding.missing?[]:[binding.row]);
  for(const addon of value.addons){
    if(!record(addon)||!fields(addon,['id','binding','quantity'])||!record(addon.binding)||!fields(addon.binding,['table','row','column','missing'])||!id(addon.id)||!id(addon.binding.row)||ids.has(addon.id)||
      addon.binding.table!==binding.table||addon.binding.column!==binding.column||addon.binding.missing!==undefined&&addon.binding.missing!==true||
      !addon.binding.missing&&rows.has(addon.binding.row)||!quantity(addon.quantity))
      throw Error('Invalid or duplicated saved recipe add-on.');
    ids.add(addon.id);if(!addon.binding.missing)rows.add(addon.binding.row);
  }
}
export function recipeSelectionLabel(labels:readonly string[]):string {
  if(!labels.length)throw Error('A recipe label needs a main recipe.');
  return labels[0]+(labels.length>1?' - '+labels.slice(1).join(' & '):'');
}
export interface Cell {
  value?: Scalar; formula?: Ast; calculation?: Ast; original?: string; format?: Format; note?: string; link?: string;
  spillHint?: boolean; dateLiteral?: boolean; fractionInput?:string; fractionLiteral?:boolean;
  dayDateTable?:string;
  foodDraft?:boolean; // Legacy serialized Needs nutrition marker, not an unlogged Draft.
  binding?: CellBinding;
  sharedText?:true;
  recipeSelection?:SavedRecipeSelection;
}
export interface Column { id: string; label: string; width?: number; wrap?:boolean; pinned?:boolean; hidden?: boolean; hypothetical?:boolean; hypotheticalTables?:Record<string,boolean> }
export interface Row { id: string; hidden?: boolean; height?: number; status?: 'real' | 'planned' | 'hypothetical'; hypothetical?:boolean; hypotheticalTables?:Record<string,boolean> }
export interface Group { id: string; axis: 'row' | 'column'; members: string[]; collapsed: boolean; label: string; kind?:'summary'|'range'; table?:string }
export function hypotheticalTagDescendants(sheet:Sheet,axis:Group['axis'],ids:string[],table?:string):Set<string>{
  const selected=new Set(ids),descendants=new Set<string>();
  for(const group of sheet.groups)if(group.table===table&&group.axis===axis&&group.kind==='summary'&&selected.has(group.members[0])){
    for(const id of summaryMoveMembers({...sheet,groups:sheet.groups.filter(g=>g.table===table)},axis,group.members,table))if(id!==group.members[0])descendants.add(id);
  }
  return descendants;
}
export function setHypotheticalTag(sheet:Sheet,axis:Group['axis'],ids:string[],enabled:boolean,overwriteChildren=false,table?:string):void{
  const items=axis==='row'?sheet.rows:sheet.columns,selected=new Set(ids);
  if(!ids.length||ids.some(id=>!items.some(item=>item.id===id)))throw Error('Select existing rows or columns to change their hypothetical tag.');
  const descendants=hypotheticalTagDescendants(sheet,axis,ids,table);
  for(const item of items){
    if(descendants.has(item.id)){
      if(overwriteChildren){if(table)delete item.hypotheticalTables?.[table];else delete item.hypothetical;}
    }else if(selected.has(item.id)){
      if(table){item.hypotheticalTables??={};item.hypotheticalTables[table]=enabled;}
      else item.hypothetical=enabled;
    }
  }
}
export function outlineMembers(group:Group,groups:readonly Group[]=[]):string[] {
  if(group.kind==='summary')return group.members.slice(1);
  const members=new Set(group.members);
  let changed=true;
  while(changed){
    changed=false;
    for(const summary of groups)if(summary.table===group.table&&summary.axis===group.axis&&summary.kind==='summary'&&members.has(summary.members[0])){
      for(const id of summary.members)if(!members.has(id)){members.add(id);changed=true;}
    }
  }
  return [...members];
}
export interface Validation { id: string; rows: string[]; columns: string[]; source: string; sheet: string; values?: string[]; originalSource?: string; extendRows?:boolean }
export interface Sheet {
  id: string; name: string; color: string; columns: Column[]; rows: Row[];
  cells: Record<string, Cell>; groups: Group[]; validations: Validation[];
  supporting?:boolean;
  outlineView?:{tree?:boolean;plainGroupHints?:boolean};
  gridSpace?:{rows?:number;columns?:number};
  pagination?:import('./date-pagination').DatePagination;
  dayLogging?:import('./day-logging').DayLogging;
  mealLog?:import('./meal-log').MealLogConfig;
  cooking?:import('./cooking').CookingConfig;
}
export interface ReferenceSource {
  id:string;name:string;kind:'list'|'units'|'conversions'|'derived';table?:string;column?:string;
  label?:string;group?:string;workbookOnly?:boolean;
  archived?:boolean;archivedRows:string[];
  origin?:{original:string;table?:string;definition?:string};
  catalog?:{id:string;table:string;rows?:string[]};
  derived?:{table:string;column:string;filter?:{column:string;value:Scalar}};
  conversion?:{from:string;to:string;factor:string};
  anchor?:{sheet:string;row:string;column:string};nameId?:string;
  deferredNames?:Named[];
}
export interface Table {
  id: string; name: string; sheet: string; rows: string[];
  columns: { id: string; column: string; name: string; formulaDefault?:string; wrap?:boolean }[]; header: string;
  autoAddSummary?:boolean;autoAddPlain?:boolean;
}
export type TableSort='activity'|'frequent'|'az'|'za';
export interface TableActivity {editedAt?:number;visits?:number}
export interface Named { id: string; name: string; sheet?: string; context: string; formula: Ast; original: string }
export interface HypotheticalTreatment {
  pattern:'none'|'lines'|'dots'|'crosshatch'|'grid'|'checkerboard';
  patternColor:string;patternOpacity:number;strokeWidth:number;gap:number;angle:number;
  textOpacity:number;textColor?:string;fillColor:string;fillOpacity:number;
  bold:boolean;italic:boolean;underline:boolean;badge:boolean;
  badgeColor:string;badgeBackground:string;badgeBorder:string;
  badgeBorderStyle?:'solid'|'dashed';badgeDashSize?:number;badgeDashGap?:number;
}
export interface HypotheticalStyle {
  label:string;badgeText?:string;linked:boolean;
  rows:HypotheticalTreatment;columns:HypotheticalTreatment;
}
export interface Workbook {
  schema: 1|2|3; id: string; title: string; revision: number; sheets: Sheet[]; tables: Table[]; names: Named[];
  pickerSources: Record<string, string>;
  foodCapture?:import('./food-capture').FoodCapture;
  dropdownData?:{sheets:Sheet[];tables:Table[]};
  sheetTabGroups?:Record<string,string>;
  sheetTabCollapsed?:string[];
  tableActivity?:Record<string,TableActivity>;
  tableManagerSort?:TableSort;
  references?:ReferenceSource[];
  catalogMigrations?:string[];
  reheatLinks?:import('./reheat-links').ReheatLinkConfig;
  ingredientRelationships?:import('./ingredient-relationships').IngredientRelationships;
  hypotheticalStyle?:HypotheticalStyle;
  toolbarOrder?:string[];
  toolbarDividers?:string[];
  importReport?: { entries: string[]; formulaCount: number; unsupported: Record<string, number>; originalId: string };
}
export const uid = () => crypto.randomUUID();
export const key = (row: string, column: string) => `${row}:${column}`;
export const fault = (error: string, detail?: string): Fault => ({ error, ...(detail ? { detail } : {}) });
export const isFault = (v: Value): v is Fault => !!v && typeof v === 'object' && !Array.isArray(v) && 'error' in v;
export const clone = <T>(value: T): T => structuredClone(value);
export function retainFoodCaptureCapability(book:Workbook,...sources:Workbook[]):void{
  // Established nutrition capabilities stay fenced after their live payloads are removed.
  const schema=sources.some(source=>source.foodCapture?.schema===6)?6:sources.some(source=>source.foodCapture?.schema===5)?5:sources.some(source=>source.foodCapture?.schema===4)?4:undefined;
  if(book.foodCapture&&schema!==undefined&&book.foodCapture.schema<schema)
    book.foodCapture={...book.foodCapture,schema};
}
export const allSheets=(book:Workbook):Sheet[]=>book.dropdownData?[...book.sheets,...book.dropdownData.sheets]:book.sheets;
export const allTables=(book:Workbook):Table[]=>book.dropdownData?[...book.tables,...book.dropdownData.tables]:book.tables;
export function replaceTables(book:Workbook,tables:Table[]):void{
  const destinations=new Set<string>();
  const cooking:{owner:Sheet;target?:Sheet;config:NonNullable<Sheet['cooking']>}[]=[];
  for(const owner of allSheets(book)){
    const config=owner.cooking;if(!config)continue;
    const table=tables.find(table=>table.id===config.table),fields=new Set(table?.columns.map(column=>column.id));
    if(!table||Object.values(config.fields).some(field=>!fields.has(field))){cooking.push({owner,config});continue;}
    if(table.sheet===owner.id)continue;
    const target=allSheets(book).find(sheet=>sheet.id===table.sheet);
    if(!target)throw Error('The Cooking table destination sheet is missing.');
    if(target.cooking&&target.cooking.table!==config.table||destinations.has(target.id))throw Error('The destination already has a Cooking table mapping.');
    destinations.add(target.id);
    cooking.push({owner,target,config});
  }
  for(const change of cooking)delete change.owner.cooking;
  for(const change of cooking)if(change.target)change.target.cooking=change.config;
  const ddSheets=new Set(book.dropdownData?.sheets.map(sheet=>sheet.id));
  book.tables=tables.filter(table=>!ddSheets.has(table.sheet));
  if(book.dropdownData)book.dropdownData.tables=tables.filter(table=>ddSheets.has(table.sheet));
}
export function letters(index: number): string {
  let out = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) out = String.fromCharCode(65 + (n - 1) % 26) + out;
  return out;
}
export function columnIndex(label: string): number {
  return [...label.replace(/\$/g, '').toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
}
export function blankSheet(name: string, rowCount = 100, columnCount = 20): Sheet {
  return { id: uid(), name, color: '#307867',
    columns: Array.from({ length: columnCount }, (_, i) => ({ id: uid(), label: letters(i), width: 145 })),
    rows: Array.from({ length: rowCount }, () => ({ id: uid() })), cells: {}, groups: [], validations: [] };
}
export function getCell(sheet: Sheet, row: string, column: string): Cell {
  return sheet.cells[key(row, column)] ?? {};
}
function sharedTextTarget(book:Workbook,binding:CellBinding):{sheet:Sheet;row:string;column:string}{
  const table=allTables(book).find(table=>table.id===binding.table),field=table?.columns.find(field=>field.id===binding.column);
  const source=allSheets(book).find(sheet=>sheet.id===table?.sheet);
  if(binding.missing||!table?.rows.includes(binding.row)||!field||!source||
    !source.rows.some(row=>row.id===binding.row)||!source.columns.some(column=>column.id===field.column))
    throw Error('The linked text source is missing. Restore its original record before editing.');
  const cell=getCell(source,binding.row,field.column);
  if(!cell.sharedText||cell.binding||cell.formula||cell.recipeSelection)
    throw Error('The linked text source changed. Restore its shared text value before editing.');
  return{sheet:source,row:binding.row,column:field.column};
}
export function cellInputTarget(book:Workbook,sheet:Sheet,row:string,column:string):{sheet:Sheet;row:string;column:string}{
  const binding=getCell(sheet,row,column).binding;
  return binding?.writeThrough?sharedTextTarget(book,binding):{sheet,row,column};
}
const sharedTextWrites=new WeakMap<Workbook,{writes:Map<string,string|null>;originals:Map<string,Cell['value']>;aliases:Set<string>}>();
export function withSharedTextWrites<T>(book:Workbook,apply:()=>T):T{
  if(sharedTextWrites.has(book))return apply();
  sharedTextWrites.set(book,{writes:new Map(),originals:new Map(),aliases:new Set()});
  try{return apply();}finally{sharedTextWrites.delete(book);}
}
export function sharedTextAliasEdited(book:Workbook,sheet:string,row:string,column:string):boolean{
  return sharedTextWrites.get(book)?.aliases.has(`${sheet}:${key(row,column)}`)??false;
}
export function assignCellInput(book:Workbook,sheet:Sheet,row:string,column:string,input:Cell):void{
  const target=cellInputTarget(book,sheet,row,column),previous=getCell(target.sheet,target.row,target.column);
  if(previous.sharedText){
    const transaction=sharedTextWrites.get(book);
    if(input.binding?.writeThrough){
      const source=sharedTextTarget(book,input.binding);
      const address=`${source.sheet.id}:${key(source.row,source.column)}`;
      input={value:transaction?.originals.has(address)?transaction.originals.get(address):getCell(source.sheet,source.row,source.column).value};
    }
    if(input.formula||input.binding||input.recipeSelection)throw Error('Paste plain text into shared text cells, not a formula or another link.');
    const value=input.value==null||input.value===''?null:String(input.value),address=`${target.sheet.id}:${key(target.row,target.column)}`,writes=transaction?.writes;
    if(writes?.has(address)&&writes.get(address)!==value)throw Error('This change supplies different text for the same linked record. Apply one value at a time.');
    if(transaction&&!transaction.originals.has(address))transaction.originals.set(address,previous.value);
    if(getCell(sheet,row,column).binding?.writeThrough)transaction?.aliases.add(`${sheet.id}:${key(row,column)}`);
    writes?.set(address,value);
    target.sheet.cells[key(target.row,target.column)]={...previous,value};
  }else sheet.cells[key(row,column)]=input;
}
export function linkedCellInput(previous:Cell,binding:CellBinding):Cell {
  const cell={...previous,value:undefined,formula:undefined,original:undefined,
    calculation:previous.formula??previous.calculation,binding:{...binding}};
  delete cell.recipeSelection;
  return cell;
}
export function setInput(book: Workbook, sheet: Sheet, row: string, column: string, input: string): void {
  if(getCell(sheet,row,column).binding?.writeThrough||getCell(sheet,row,column).sharedText){
    assignCellInput(book,sheet,row,column,{value:input.startsWith("'")?input.slice(1):input});return;
  }
  const header=allTables(book).find(t=>t.sheet===sheet.id&&t.header===row&&t.columns.some(c=>c.column===column));
  if(header){
    if(input.startsWith('='))throw Error('Table headers must be names, not formulas.');
    renameColumn(book,header,header.columns.find(c=>c.column===column)!.id,input);return;
  }
  if(input!=='')expandAdjacentTable(book,sheet,row,column);
  const previous = getCell(sheet, row, column);
  if(!input.startsWith('=')&&!input.startsWith("'")&&isDateFormat(previous.format?.number)){
    const when=previous.format?.dateWhen,table=when?allTables(book).find(t=>t.id===when.table&&t.sheet===sheet.id&&t.rows.includes(row)):undefined,field=table?.columns.find(c=>c.id===when?.column);
    const label=field?scalar(new Engine(book).cell(sheet.id,row,field.column)):null;
    if(!when||field&&!isFault(label)&&label!==null&&(typeof label!=='string'||!!label.trim())){
      const date=parseDateInput(input,new Date().getFullYear(),true);
      if(date!==undefined)input=String(date);
    }
  }
  const cell: Cell = { format: previous.format, note: previous.note };
  if(previous.format?.number==='fraction'&&!input.startsWith('=')&&!input.startsWith("'")){
    const fraction=parseFraction(input);
    if(fraction.kind==='invalid')throw Error(fraction.message);
    if(fraction.kind==='fraction'){cell.fractionInput=input;input=String(fraction.value);}
  }
  if(!input.startsWith('='))cell.calculation=previous.formula??previous.calculation;
  if (input.startsWith('=')) {
    cell.original = input;
    try { cell.formula = compile(input, book, sheet.id, row, column); }
    catch (e) { cell.formula = { kind: 'error', value: fault('#PARSE!', String(e)) }; }
    cell.spillHint=maySpill(cell.formula);
  } else {
    if(input.startsWith("'")&&isDateFormat(previous.format?.number))cell.dateLiteral=true;
    if(input.startsWith("'")&&previous.format?.number==='fraction')cell.fractionLiteral=true;
    cell.value = input === '' ? null : /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(input) ? Number(input)
      : input === 'TRUE' ? true : input === 'FALSE' ? false : input.startsWith("'") ? input.slice(1) : input;
    if(typeof cell.value==='number'&&!Number.isFinite(cell.value))cell.value=fault('#NUM!','Number is outside the supported numeric range.');
  }
  sheet.cells[key(row, column)] = cell;
}
export function tableAt(book: Workbook, sheet: string, row: string, column?: string): Table | undefined {
  return allTables(book).find(t => t.sheet === sheet && (t.rows.includes(row) || t.header === row) && (!column || t.columns.some(c => c.column === column)));
}
export function uniqueName(names: string[], base: string): string {
  let name = base, n = 2;
  while (names.some(s => s.toLowerCase() === name.toLowerCase())) name = `${base}_${n++}`;
  return name;
}
export function renameColumn(book: Workbook, table: Table, id: string, name: string): void {
  if (!name.trim() || table.columns.some(c => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) throw Error('Column names must be nonempty and unique in the table.');
  const col = table.columns.find(c => c.id === id);
  if (!col) throw Error('Column no longer exists.');
  updateFormulaDefaults(book,table,()=>{col.name=name;},col.id);
  const sheet = allSheets(book).find(s => s.id === table.sheet)!;
  sheet.cells[key(table.header, col.column)] = { ...getCell(sheet, table.header, col.column), value: name };
}
export function updateFormulaDefaults(book:Workbook,table:Table,rename:()=>void,column?:string):void{
  const defaults:{field:Table['columns'][number];formula:Ast}[]=[];
  const name=column?table.columns.find(field=>field.id===column)!.name:table.name;
  for(const owner of allTables(book))for(const field of owner.columns){
    if(!field.formulaDefault?.toLowerCase().includes(name.toLowerCase()))continue;
    const formula=compile(field.formulaDefault,book,owner.sheet,owner.rows[0]??owner.header,field.column);let uses=false;
    mapAst(formula,node=>{if(node.kind==='structured'&&node.table===table.id&&(!column||node.columns.includes(column)))uses=true;return node;});
    if(uses)defaults.push({field,formula});
  }
  rename();
  for(const pending of defaults)pending.field.formulaDefault=displayFormula(pending.formula,book);
}
export function move<T>(items: T[], from: number, to: number): void {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length) throw Error('Move is outside the sheet.');
  items.splice(to, 0, ...items.splice(from, 1));
}
export function deleteRows(book: Workbook, sheet: Sheet, ids: string[]): void {
  const removed=new Set(ids);
  sheet.rows = sheet.rows.filter(r => !removed.has(r.id));
  for (const t of allTables(book).filter(t => t.sheet === sheet.id)) t.rows = t.rows.filter(r => !removed.has(r));
  replaceTables(book,allTables(book).filter(t => t.sheet!==sheet.id||!removed.has(t.header)));
  for (const k of Object.keys(sheet.cells)) if (removed.has(k.split(':')[0])) delete sheet.cells[k];
  sheet.groups=sheet.groups.filter(g=>g.axis!=='row'||g.kind!=='summary'||!removed.has(g.members[0])).map(g=>g.axis==='row'?{...g,members:g.members.filter(id=>!removed.has(id))}:g).filter(g=>g.kind==='summary'?g.members.length>1:g.members.length);
  sheet.validations=sheet.validations.map(v=>({...v,rows:v.rows.filter(id=>!removed.has(id))})).filter(v=>v.rows.length);
}
export function deleteColumn(book: Workbook, sheet: Sheet, id: string): void {
  for(const owner of allSheets(book)){
    const config=owner.cooking;if(!config)continue;
    const table=allTables(book).find(table=>table.id===config.table&&table.sheet===sheet.id);
    if(table?.columns.some(column=>column.column===id&&Object.values(config.fields).includes(column.id)))delete owner.cooking;
  }
  sheet.columns = sheet.columns.filter(c => c.id !== id);
  for (const t of allTables(book).filter(t => t.sheet === sheet.id)) t.columns = t.columns.filter(c => c.column !== id);
  for (const k of Object.keys(sheet.cells)) if (k.endsWith(`:${id}`)) delete sheet.cells[k];
  replaceTables(book,allTables(book).filter(t=>t.sheet!==sheet.id||t.columns.length>0));
  sheet.groups=sheet.groups.filter(g=>g.axis!=='column'||g.kind!=='summary'||g.members[0]!==id).map(g=>g.axis==='column'?{...g,members:g.members.filter(c=>c!==id)}:g).filter(g=>g.kind==='summary'?g.members.length>1:g.members.length);
  sheet.validations=sheet.validations.map(v=>({...v,columns:v.columns.filter(c=>c!==id)})).filter(v=>v.columns.length);
}
export function assertNewRowIdentities(book:Workbook,ids:readonly string[],count:number):void{
  if(!Number.isInteger(count)||count<1||!Array.isArray(ids)||ids.length!==count)throw Error('New row identities must match the requested row count.');
  const requested=new Set<string>(),used=(id:string)=>requested.has(id);
  for(const id of ids){
    if(typeof id!=='string'||!/^[a-zA-Z0-9_.-]{1,128}$/.test(id)||requested.has(id))throw Error('New row identities must be unique and valid.');
    requested.add(id);
  }
  if(allSheets(book).some(sheet=>used(sheet.id)||sheet.rows.some(row=>used(row.id))||sheet.columns.some(column=>used(column.id)))||
    allTables(book).some(table=>used(table.id)||table.columns.some(column=>used(column.id)))||
    book.names.some(name=>used(name.id))||book.references?.some(source=>used(source.id)||source.deferredNames?.some(name=>used(name.id))))throw Error('A new row identity is already in use in this workbook.');
}
export function addRow(book: Workbook, sheet: Sheet, at: number, table?: Table, rowId?:string): Row {
  return insertRows(book,sheet,at,1,table?[table]:[],undefined,rowId===undefined?undefined:[rowId])[0];
}
export interface TableRowInheritanceContext{
  translation:TranslationContext;engine?:Engine;
  exerciseWrapDefault?:string;
  calculated?:{table:string;positions:Map<string,number>;columns:Map<string,Set<string>>};
  acceptCalculation?:(formula:Ast,donor:string,column:string)=>boolean;
}
export function insertTableRows(book:Workbook,sheet:Sheet,at:number,count:number,table:Table,initialize?:(row:Row,index:number,context:TableRowInheritanceContext)=>void,rowIds?:readonly string[]):Row[]{
  return insertRows(book,sheet,at,count,[table],initialize,rowIds);
}
export function inheritSheetRowWrap(sheet:Sheet,rows:readonly string[]):void{
  for(const column of sheet.columns)if(column.wrap!==undefined)for(const row of rows){
    const cell=getCell(sheet,row,column.id);
    sheet.cells[key(row,column.id)]={...cell,format:{...cell.format,wrap:column.wrap}};
  }
}
export function insertSheetRows(book:Workbook,sheet:Sheet,at:number,count:number,table?:Table):Row[]{
  const positions=new Map(sheet.rows.map((row,index)=>[row.id,index]));
  const owners=allTables(book).filter(owner=>owner.sheet===sheet.id&&(positions.get(owner.header)??Infinity)<at&&owner.rows.some(id=>(positions.get(id)??-1)>=at));
  if(table&&!owners.includes(table))owners.push(table);
  return insertRows(book,sheet,at,count,owners);
}
export function duplicateRows(book:Workbook,sheet:Sheet,ids:string[]):string[]{
  const chosen=new Set(summaryMoveMembers(sheet,'row',ids)),source=sheet.rows.filter(row=>chosen.has(row.id));
  if(!source.length||source.length!==chosen.size)throw Error('Select existing rows to duplicate.');
  if(source.length*sheet.columns.length>200_000||sheet.rows.length+source.length>100_000)throw Error('Duplicating these rows exceeds the safe sheet-operation limit.');
  const tables=allTables(book).filter(table=>table.sheet===sheet.id);
  if(tables.some(table=>chosen.has(table.header)))throw Error('Select data rows or a summary group, not a table header, to duplicate.');
  const membership=new Map(tables.map(table=>[table,new Set(table.rows)])),owners=tables.filter(table=>membership.get(table)!.has(source[0].id)),ownerSet=new Set(owners);
  if(tables.some(table=>source.some(row=>membership.get(table)!.has(row.id)!==ownerSet.has(table))))throw Error('Duplicate rows within the same tables. Select each table’s records separately when their row boundaries differ.');
  const at=sheet.rows.findIndex(row=>row.id===source.at(-1)!.id)+1,groups=clone(sheet.groups),validations=clone(sheet.validations);
  const cells=new Map(source.map(row=>[row.id,sheet.columns.map(column=>clone(getCell(sheet,row.id,column.id)))]));
  const added=insertSheetRows(book,sheet,at,source.length),mapping=new Map(source.map((row,index)=>[row.id,added[index].id]));
  for(const table of owners){
    const present=new Set(table.rows);
    if(!added.every(row=>present.has(row.id)))addTableRows(book,sheet,table,added.map(row=>row.id));
  }
  const translation=createTranslationContext(book);
  source.forEach((row,index)=>{
    Object.assign(added[index],clone(row),{id:mapping.get(row.id)!});
    sheet.columns.forEach((column,j)=>{
      sheet.cells[key(added[index].id,column.id)]=translateCell(cells.get(row.id)![j],book,sheet.id,row.id,column.id,added[index].id,column.id,sheet.id,translation);
    });
    for(const table of owners){
      const details=book.foodCapture?.loggedDetails,previous=details?.[`${table.id}:${row.id}`];
      if(details&&previous)details[`${table.id}:${added[index].id}`]=clone(previous);
    }
  });
  sheet.validations=[...validations,...validations.flatMap(validation=>{
    const rows=validation.rows.flatMap(row=>mapping.has(row)?[mapping.get(row)!]:[]);
    return rows.length?[{...clone(validation),id:uid(),rows}]:[];
  })];
  const fresh=new Set(added.map(row=>row.id));
  for(const original of groups.filter(group=>group.axis==='row'&&group.members.every(id=>chosen.has(id)))){
    const retained=sheet.groups.find(group=>group.id===original.id);
    if(retained)retained.members=retained.members.filter(id=>!fresh.has(id));
    sheet.groups.push({...original,id:uid(),members:original.members.map(id=>mapping.get(id)!)});
  }
  return added.map(row=>row.id);
}
function insertRows(book:Workbook,sheet:Sheet,at:number,count:number,owners:Table[],initialize?:(row:Row,index:number,context:TableRowInheritanceContext)=>void,rowIds?:readonly string[]):Row[]{
  if(at<0||at>sheet.rows.length)throw Error('Row insertion is outside the sheet.');
  if(!Number.isInteger(count)||count<1)throw Error('Insert at least one whole row.');
  if(rowIds!==undefined)assertNewRowIdentities(book,rowIds,count);
  const rows:Row[]=Array.from({length:count},(_,index)=>({id:rowIds===undefined?uid():rowIds[index]})),positions=new Map(sheet.rows.map((row,index)=>[row.id,index]));
  const insertions=owners.map(table=>({table,before:table.rows.filter(id=>{const index=positions.get(id);return index!==undefined&&index<at;}).length}));
  inheritInsertedGroups(sheet,'row',rows.map(row=>({at,id:row.id})),new Set(owners.map(table=>table.id)),owners);
  for(const validation of sheet.validations)if(validation.extendRows&&at>0&&validation.rows.includes(sheet.rows[at-1]?.id))
    validation.rows.push(...rows.map(row=>row.id));
  sheet.rows.splice(at,0,...rows);
  inheritSheetRowWrap(sheet,rows.map(row=>row.id));
  for(const {table,before}of insertions)table.rows.splice(before,0,...rows.map(row=>row.id));
  if(owners.length){
    const translation=createTranslationContext(book),engine=owners.some(table=>table.columns.some(column=>['ismeal','isday'].includes(column.name.toLowerCase())))?new Engine(book):undefined;
    const pending=initialize?new Set(rows.map(row=>row.id)):undefined;
    for(const {table,before}of insertions){
      const templates=pending?new Set(table.rows.filter(row=>!pending.has(row))):undefined;
      const calculated=initialize?{table:table.id,positions:new Map(table.rows.map((row,index)=>[row,index])),columns:new Map(table.columns.map(column=>[column.column,new Set<string>()]))}:undefined;
      const refresh=(row:string)=>{
        if(calculated)for(const column of table.columns){
          const cell=getCell(sheet,row,column.column),donors=calculated.columns.get(column.column)!;
          if(cell.formula||cell.calculation)donors.add(row);else donors.delete(row);
        }
      };
      if(calculated)for(const row of templates!)refresh(row);
      const context:TableRowInheritanceContext={translation,engine,calculated,exerciseWrapDefault:masterExerciseColumn(sheet,table)?.column,acceptCalculation:ingredientConsumptionInheritance(book,sheet,table)};
      for(const [index,row]of rows.entries()){
        inheritTableRow(book,sheet,table,row.id,before+index,false,templates,context);
        initialize?.(row,index,context);refresh(row.id);
        if(initialize)engine?.invalidate(table.columns.map(col=>`${sheet.id}:${key(row.id,col.column)}`));
        templates?.add(row.id);
      }
    }
  }
  return rows;
}
function stationaryGroupBounds(group:Group,positions:ReadonlyMap<string,number>,moving:ReadonlySet<string>):{first:number;last:number} {
  let first=Infinity,last=-1;
  for(const member of group.members){
    if(moving.has(member))continue;
    const position=positions.get(member);
    if(position!==undefined){first=Math.min(first,position);last=Math.max(last,position);}
  }
  return {first,last};
}
export function inheritInsertedGroups(sheet:Sheet,axis:Group['axis'],insertions:{at:number;id:string}[],owners:ReadonlySet<string>=new Set(),tables:readonly Table[]=[],existing=false):void {
  if(!sheet.groups.some(group=>group.axis===axis))return;
  const positions=new Map((axis==='row'?sheet.rows:sheet.columns).map((item,index)=>[item.id,index]));
  for(const group of sheet.groups.filter(g=>g.axis===axis&&(!g.table||owners.has(g.table)))){
    const preferences=tables.filter(table=>owners.has(table.id)&&(!group.table||group.table===table.id)).map(table=>group.kind==='summary'?table.autoAddSummary:table.autoAddPlain);
    const enabled=preferences.includes(true)?true:preferences.length&&preferences.every(value=>value===false)?false:undefined;
    if(enabled===false||existing&&enabled!==true)continue;
    let {first,last}=stationaryGroupBounds(group,positions,new Set());
    const members=new Set(group.members);
    for(const {at,id}of insertions){
      if(at<=first||at>last+(enabled===true?1:0)||members.has(id))continue;
      const before=group.members.findIndex((member,index)=>(group.kind!=='summary'||index>0)&&(positions.get(member)??-1)>=at);
      group.members.splice(before<0?group.members.length:before,0,id);members.add(id);
      if(existing)last=Math.max(last,at);
    }
  }
}
function inheritAddedTableGroups(sheet:Sheet,table:Table,axis:Group['axis'],ids:readonly string[]):void{
  const positions=new Map((axis==='row'?sheet.rows:sheet.columns).map((item,index)=>[item.id,index]));
  const insertions=ids.map(id=>({id,at:positions.get(id)!})).sort((a,b)=>a.at-b.at);
  inheritInsertedGroups(sheet,axis,insertions,new Set([table.id]),[table],true);
}
function tableRowHeaderReader(book:Workbook,sheet:Sheet,table:Table,reader?:Engine):(row:string)=>boolean{
  const marker=table.columns.find(c=>['ismeal','isday'].includes(c.name.toLowerCase())),label=table.columns.find(c=>['meal','weight'].includes(c.name.toLowerCase()));
  const engine=marker?reader??new Engine(book):undefined;
  engine?.beginPass();
  return(id:string)=>{
    if(!engine)return false;
    let value=scalar(engine.cell(sheet.id,id,(marker??label)!.column));
    if(isFault(value))throw Error('Fix the meal/day header marker error before adding records.');
    if(marker&&value!==null&&value!=='')return value===true;
    if(marker&&label){value=scalar(engine.cell(sheet.id,id,label.column));if(isFault(value))throw Error('Fix the meal/day header label error before adding records.');}
    return value!==null&&value!=='';
  };
}
export function validateTableRowTemplates(book:Workbook,sheet:Sheet,table:Table):void{
  if(!table.columns.some(c=>['ismeal','isday'].includes(c.name.toLowerCase())))return;
  const isHeader=tableRowHeaderReader(book,sheet,table);
  for(const row of table.rows)isHeader(row);
}
export function inheritTableRow(book:Workbook,sheet:Sheet,table:Table,row:string,at:number,preserve=false,templates?:ReadonlySet<string>,context?:Partial<TableRowInheritanceContext>):void {
  const candidates=[...table.rows.slice(0,at).reverse(),...table.rows.slice(at+1)].filter(id=>!templates||templates.has(id));
  const marker=table.columns.find(c=>['ismeal','isday'].includes(c.name.toLowerCase()));
  const isHeader=tableRowHeaderReader(book,sheet,table,context?.engine);
  const translation=context?.translation??createTranslationContext(book);
  const acceptCalculation=context?.acceptCalculation??ingredientConsumptionInheritance(book,sheet,table);
  const header=candidates.length?isHeader(row):false,sameKind=candidates.filter(id=>isHeader(id)===header);
  const calculated=context?.calculated?.table===table.id?context.calculated:undefined;
  const candidateSet=calculated?new Set(candidates):undefined,sameKindSet=calculated?new Set(sameKind):undefined;
  for(const col of table.columns){
    const current=getCell(sheet,row,col.column);
    const defaultExercise=col.column===context?.exerciseWrapDefault;
    const wrap=defaultExercise?undefined:col.wrap??sheet.columns.find(column=>column.id===col.column)?.wrap;
    if(defaultExercise&&!preserve&&current.format?.wrap!==undefined){
      const format={...current.format};delete format.wrap;
      sheet.cells[key(row,col.column)]={...current,format};
    }
    if(preserve&&(current.formula||current.calculation||current.binding||current.recipeSelection)){
      if(wrap!==undefined&&current.format?.wrap===undefined)sheet.cells[key(row,col.column)]={...current,format:{...current.format,wrap}};
      continue;
    }
    const matching=col===marker?candidates:sameKind;
    let template:string|undefined;
    if(calculated){
      const donors=calculated.columns.get(col.column)!,eligible=col===marker?candidateSet!:sameKindSet!;
      if(donors.size>=matching.length)template=matching.find(id=>donors.has(id));
      else{
        let before=-1,after=Infinity,following:string|undefined;
        for(const id of donors)if(eligible.has(id)){
          const position=calculated.positions.get(id)!;
          if(position<at&&position>before){before=position;template=id;}
          else if(position>at&&position<after){after=position;following=id;}
        }
        template??=following;
      }
    }else template=matching.find(id=>{const cell=getCell(sheet,id,col.column);return cell.formula??cell.calculation;});
    template??=matching[0];
    if(!template&&wrap===undefined)continue;
    const source=template?getCell(sheet,template,col.column):{};
    const inheritedFormat=source.format?clone(source.format):undefined;
    if(defaultExercise&&inheritedFormat)delete inheritedFormat.wrap;
    const formula=source.formula??source.calculation;
    const inherited=formula&&template&&acceptCalculation?.(formula,template,col.column)!==false?translate(formula,book,sheet.id,template,col.column,row,col.column,sheet.id,translation):undefined;
    sheet.cells[key(row,col.column)]=preserve?{
      ...current,format:(current.value==null||current.value==='')&&!current.note&&!current.link&&inheritedFormat?{...inheritedFormat,...current.format}:current.format,
      ...(inherited?current.value!=null&&current.value!==''?{calculation:inherited}:{formula:inherited,spillHint:maySpill(formula!)}:{})
    }:{format:inheritedFormat,...(inherited?{formula:inherited,spillHint:maySpill(formula!)}:{})};
    if(wrap!==undefined&&(!preserve||current.format?.wrap===undefined)){
      const cell=sheet.cells[key(row,col.column)];cell.format={...cell.format,wrap};
    }
  }
  context?.engine?.invalidate(table.columns.map(col=>`${sheet.id}:${key(row,col.column)}`));
  for(const validation of [...sheet.validations]){
    const columns=validation.columns.filter(c=>table.columns.some(col=>col.column===c)&&(!preserve||!sheet.validations.some(v=>v.rows.includes(row)&&v.columns.includes(c))));
    if(columns.length&&validation.rows.includes(candidates[0])&&!validation.rows.includes(row)){
      if(columns.length===validation.columns.length)validation.rows.push(row);
      else sheet.validations.push({...clone(validation),id:uid(),rows:[row],columns});
    }
  }
}
function tableRowsToAdd(book:Workbook,sheet:Sheet,table:Table,ids:string[]):string[]{
  const existing=new Set(sheet.rows.map(r=>r.id));
  if(!allTables(book).includes(table)||table.sheet!==sheet.id||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!existing.has(id)))throw Error('Select existing rows and a table on their sheet.');
  if(ids.includes(table.header))throw Error('A table header cannot be converted into a record.');
  const members=new Set(table.rows),added=ids.filter(id=>!members.has(id)),columns=new Set(table.columns.map(c=>c.column));
  for(const id of added)if(allTables(book).some(t=>t!==table&&t.sheet===sheet.id&&(t.header===id||t.rows.includes(id))&&t.columns.some(c=>columns.has(c.column))))throw Error('These rows already belong to another table using the same columns.');
  return added;
}
export function addTableRows(book:Workbook,sheet:Sheet,table:Table,ids:string[]):void{
  const added=tableRowsToAdd(book,sheet,table,ids);
  if(!added.length)throw Error('The selected rows already belong to this table.');
  inheritAddedTableGroups(sheet,table,'row',added);
  const templates=new Set(table.rows),members=new Set([...table.rows,...added]);
  table.rows=sheet.rows.filter(r=>members.has(r.id)).map(r=>r.id);
  const translation=createTranslationContext(book),engine=table.columns.some(column=>['ismeal','isday'].includes(column.name.toLowerCase()))?new Engine(book):undefined;
  const positions=new Map(table.rows.map((id,index)=>[id,index]));
  const context={translation,engine,acceptCalculation:ingredientConsumptionInheritance(book,sheet,table)};
  for(const id of added)inheritTableRow(book,sheet,table,id,positions.get(id)!,true,templates,context);
}
export function addTableColumns(book:Workbook,sheet:Sheet,table:Table,ids:string[]):void{
  if(!allTables(book).includes(table)||table.sheet!==sheet.id||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!sheet.columns.some(c=>c.id===id)))throw Error('Select existing columns and a table on their sheet.');
  const added=ids.filter(id=>!table.columns.some(c=>c.column===id)),rows=new Set([table.header,...table.rows]);
  if(!added.length)throw Error('The selected columns already belong to this table.');
  if(allTables(book).some(t=>t!==table&&t.sheet===sheet.id&&[t.header,...t.rows].some(id=>rows.has(id))&&t.columns.some(c=>added.includes(c.column))))throw Error('These columns already belong to another table using the same rows.');
  inheritAddedTableGroups(sheet,table,'column',added);
  for(const id of added){
    const column=sheet.columns.find(c=>c.id===id)!,header=getCell(sheet,table.header,id);
    const name=uniqueName(table.columns.map(c=>c.name),typeof header.value==='string'&&header.value.trim()?header.value.trim():column.label||`Column ${letters(sheet.columns.indexOf(column))}`);
    table.columns.push({id:uid(),column:id,name});
    if(header.value==null&&!header.formula&&!header.calculation&&!header.binding&&!header.recipeSelection)sheet.cells[key(table.header,id)]={...header,value:name};
  }
  const positions=new Map(sheet.columns.map((c,i)=>[c.id,i]));
  table.columns.sort((a,b)=>positions.get(a.column)!-positions.get(b.column)!);
}
export type TableMembershipGap={sheet:string;table:string;axis:Group['axis'];member:string;index:number};
export function tableMembershipGaps(book:Workbook):TableMembershipGap[]{
  const gaps:TableMembershipGap[]=[];
  for(const table of allTables(book)){
    const sheet=allSheets(book).find(s=>s.id===table.sheet)!;
    for(const axis of ['row','column'] as const){
      const items=axis==='row'?sheet.rows:sheet.columns,members=new Set(axis==='row'?[table.header,...table.rows]:table.columns.map(c=>c.column));
      const positions=items.flatMap((item,index)=>members.has(item.id)?[index]:[]);
      if(!positions.length)continue;
      for(let index=positions[0]+1;index<positions.at(-1)!;index++)if(!members.has(items[index].id))gaps.push({sheet:sheet.id,table:table.id,axis,member:items[index].id,index});
    }
  }
  return gaps;
}
export function adjacentTableForCell(book:Workbook,sheet:Sheet,row:string,column:string):Table|undefined {
  if(tableAt(book,sheet.id,row,column))return;
  const at=sheet.rows.findIndex(r=>r.id===row);
  if(at<1)return;
  const positions=new Map(sheet.rows.map((row,index)=>[row.id,index]));
  const candidates=allTables(book).filter(t=>t.sheet===sheet.id&&t.columns.some(c=>c.column===column)&&
    Math.max(positions.get(t.header)??-1,...t.rows.map(id=>positions.get(id)??-1))===at-1);
  if(candidates.length!==1)return;
  const table=candidates[0];
  if(allTables(book).some(t=>t!==table&&t.sheet===sheet.id&&(t.header===row||t.rows.includes(row))&&t.columns.some(c=>table.columns.some(x=>x.column===c.column))))return;
  if(table.columns.some(c=>{
    const cell=getCell(sheet,row,c.column);return cell.formula||cell.calculation||cell.binding||cell.recipeSelection||cell.value!=null&&cell.value!==''||cell.note||cell.link;
  }))return;
  return table;
}
export function expandAdjacentTable(book:Workbook,sheet:Sheet,row:string,column:string):Table|undefined {
  const table=adjacentTableForCell(book,sheet,row,column);if(!table)return;
  const at=sheet.rows.findIndex(r=>r.id===row);
  inheritAddedTableGroups(sheet,table,'row',[row]);
  table.rows.push(row);
  const trailing=at===sheet.rows.length-1?addRow(book,sheet,sheet.rows.length):undefined;
  inheritTableRow(book,sheet,table,row,table.rows.length-1);
  if(trailing)for(const validation of sheet.validations)if(validation.extendRows&&validation.rows.includes(row)&&!validation.rows.includes(trailing.id))validation.rows.push(trailing.id);
  return table;
}
export function expandPastedTableColumn(book:Workbook,sheet:Sheet,row:string,column:string):Table|undefined{
  if(tableAt(book,sheet.id,row,column))return;
  const at=sheet.columns.findIndex(item=>item.id===column);if(at<1)return;
  const positions=new Map(sheet.columns.map((item,index)=>[item.id,index])),tables=allTables(book).filter(table=>table.sheet===sheet.id);
  const candidates=tables.filter(table=>(table.header===row||table.rows.includes(row))&&Math.max(...table.columns.map(field=>positions.get(field.column)??-1))===at-1);
  if(candidates.length!==1)return;
  const table=candidates[0],rows=new Set([table.header,...table.rows]);
  if(tables.some(other=>other!==table&&other.columns.some(field=>field.column===column)&&[other.header,...other.rows].some(id=>rows.has(id))))return;
  if([...rows].some(id=>{const cell=getCell(sheet,id,column);return cell.formula||cell.calculation||cell.binding||cell.recipeSelection||cell.value!=null&&cell.value!==''||cell.note||cell.link;}))return;
  addTableColumns(book,sheet,table,[column]);return table;
}
export function inheritPastedTableGroups(book:Workbook,sheet:Sheet,targets:readonly{row:string;column:string}[],axis?:Group['axis']):void{
  const tables=allTables(book).filter(table=>table.sheet===sheet.id&&(table.autoAddSummary===true||table.autoAddPlain===true));
  if(!tables.length||!sheet.groups.length)return;
  const rows=new Map<string,Set<string>>(),columns=new Map<string,Set<string>>();
  for(const target of targets){
    let fields=rows.get(target.row);if(!fields)rows.set(target.row,fields=new Set());fields.add(target.column);
    let records=columns.get(target.column);if(!records)columns.set(target.column,records=new Set());records.add(target.row);
  }
  const rowPositions=new Map(sheet.rows.map((row,index)=>[row.id,index])),columnPositions=new Map(sheet.columns.map((column,index)=>[column.id,index]));
  for(const table of tables){
    const owners=new Set([table.id]);
    if(axis!=='column'){
      const last=table.rows.reduce<string|undefined>((last,id)=>last===undefined||rowPositions.get(id)!>rowPositions.get(last)!?id:last,undefined);
      if(last&&table.columns.some(field=>rows.get(last)?.has(field.column)))inheritInsertedGroups(sheet,'row',[{id:last,at:rowPositions.get(last)!}],owners,[table],true);
    }
    if(axis!=='row'){
      const last=table.columns.reduce<string|undefined>((last,field)=>last===undefined||columnPositions.get(field.column)!>columnPositions.get(last)!?field.column:last,undefined),records=last?columns.get(last):undefined;
      if(last&&records&&[table.header,...table.rows].some(row=>records.has(row)))inheritInsertedGroups(sheet,'column',[{id:last,at:columnPositions.get(last)!}],owners,[table],true);
    }
  }
}
export function insertColumn(book:Workbook,sheet:Sheet,at:number,scope?:Table):Column {
  if(at<0||at>sheet.columns.length)throw Error('Column insertion is outside the sheet.');
  const right=sheet.columns[at]?.id,column:Column={id:uid(),label:'New column',width:145};
  const owners=new Set(allTables(book).filter(t=>t.sheet===sheet.id&&(scope?t.id===scope.id:t.columns.some(field=>field.column===right))).map(t=>t.id));
  inheritInsertedGroups(sheet,'column',[{at,id:column.id}],owners,allTables(book).filter(table=>owners.has(table.id)));
  sheet.columns.splice(at,0,column);
  for(const t of allTables(book).filter(t=>t.sheet===sheet.id&&(!scope||t.id===scope.id))){
    const index=scope?t.columns.filter(c=>sheet.columns.findIndex(x=>x.id===c.column)<at).length:t.columns.findIndex(c=>c.column===right);
    if(index>=0){
      const name=uniqueName(t.columns.map(c=>c.name),'New column');
      t.columns.splice(index,0,{id:uid(),column:column.id,name});sheet.cells[key(t.header,column.id)]={value:name};
    }
  }
  return column;
}
export function summaryMoveMembers(sheet:Sheet,axis:Group['axis'],ids:string[],table?:string):string[]{
  const chosen=new Set(ids);let added=true;
  while(added){added=false;for(const g of sheet.groups)if((g.table===table||!!table&&!g.table)&&g.axis===axis&&g.kind==='summary'&&chosen.has(g.members[0]))for(const id of g.members)if(!chosen.has(id)){chosen.add(id);added=true;}}
  return[...chosen];
}
function moveGroupPlan(sheet:Sheet,axis:Group['axis'],ids:string[],boundary:number):{group:Group;inside:boolean;whole:boolean}[]{
  const moving=new Set(ids),positions=new Map((axis==='row'?sheet.rows:sheet.columns).map((item,i)=>[item.id,i]));
  return sheet.groups.filter(group=>group.axis===axis).map(group=>{
    const members=group.kind==='summary'?[group.members[0],...outlineMembers(group,sheet.groups)]:outlineMembers(group,sheet.groups);
    const {first,last}=stationaryGroupBounds({...group,members},positions,new Set());
    return {group,inside:boundary>first&&boundary<=last,whole:group.members.every(id=>moving.has(id))};
  });
}
function applyMoveGroupPlan(sheet:Sheet,axis:Group['axis'],ids:string[],plan:ReturnType<typeof moveGroupPlan>):void{
  const moving=new Set(ids),items=axis==='row'?sheet.rows:sheet.columns,positions=new Map(items.map((item,i)=>[item.id,i])),ordered=items.filter(item=>moving.has(item.id));
  for(const {group,inside,whole} of plan){
    if(group.table)continue;
    if(whole)continue;
    if(!inside){group.members=group.members.filter(id=>!moving.has(id));continue;}
    for(const item of ordered){
      if(group.members.includes(item.id))continue;
      const at=positions.get(item.id)!,before=group.members.findIndex((member,index)=>(group.kind!=='summary'||index>0)&&(positions.get(member)??-1)>=at);
      group.members.splice(before<0?group.members.length:before,0,item.id);
    }
  }
}
export function moveTargetGroups(sheet:Sheet,axis:Group['axis'],ids:string[],boundary:number,scope?:Table):Group[]{
  const items=(axis==='row'?sheet.rows:sheet.columns).map(item=>item.id);
  if(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!items.includes(id))||boundary<0||boundary>items.length)throw Error('Invalid move preview.');
  const moving=summaryMoveMembers(sheet,axis,ids,scope?.id);
  if(axis==='row'&&scope&&moving.some(id=>!scope.rows.includes(id)))throw Error('Move options, not the list header.');
  return moveGroupPlan(sheet,axis,moving,boundary).filter(target=>(!target.group.table||target.group.table===scope?.id)&&target.inside&&!target.whole).map(target=>target.group);
}
export function groupMoveTarget(sheet:Sheet,axis:Group['axis'],ids:string[],groupId:string,scope?:Table):{group:Group;members:string[];boundary:number;parents:Group[]}{
  const items=(axis==='row'?sheet.rows:sheet.columns).map(item=>item.id),group=sheet.groups.find(g=>g.id===groupId&&g.axis===axis);
  if(!group||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!items.includes(id)))throw Error('Invalid group move.');
  const members=summaryMoveMembers(sheet,axis,ids,group.table),coverage=(g:Group)=>new Set(g.kind==='summary'?[g.members[0],...outlineMembers(g,sheet.groups)]:outlineMembers(g,sheet.groups)),target=coverage(group);
  if(group.kind==='summary'&&members.includes(group.members[0])||[...target].every(id=>members.includes(id)))throw Error('A group cannot be moved into itself.');
  if(axis==='row'&&scope&&members.some(id=>!scope.rows.includes(id)))throw Error('Move options, not the list header.');
  const positions=items.map((id,i)=>target.has(id)?i:-1).filter(i=>i>=0);if(!positions.length)throw Error('The destination group has no rows or columns.');
  const parents=sheet.groups.filter(g=>{if(g===group||g.table!==group.table||g.axis!==axis)return false;const parent=coverage(g);return parent.size>target.size&&[...target].every(id=>parent.has(id));});
  return {group,members,boundary:positions.reduce((last,position)=>Math.max(last,position),-1)+1,parents};
}
export function moveIntoGroup(book:Workbook,sheet:Sheet,axis:Group['axis'],ids:string[],groupId:string,scope?:Table):number{
  const target=groupMoveTarget(sheet,axis,ids,groupId,scope);
  if(target.group.table){
    const owner=allTables(book).find(t=>t.id===target.group.table&&t.sheet===sheet.id);
    if(!owner||target.members.some(id=>!(axis==='row'?owner.rows:owner.columns.map(c=>c.column)).includes(id)))throw Error("Move only this table's members into its group. Other table and sheet data will not be joined implicitly.");
    scope=owner;
  }
  const at=axis==='row'?moveRows(book,sheet,ids,target.boundary,scope):moveColumns(book,sheet,ids,target.boundary);
  const moving=new Set(target.members),ordered=(axis==='row'?sheet.rows:sheet.columns).map(item=>item.id).filter(id=>moving.has(id));
  for(const group of [target.group,...target.parents])for(const id of ordered)if(!group.members.includes(id))group.members.push(id);
  return at;
}
export function moveRows(book:Workbook,sheet:Sheet,ids:string[],boundary:number,scope?:Table):number{
  if(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!sheet.rows.some(r=>r.id===id))||boundary<0||boundary>sheet.rows.length)throw Error('Invalid row move.');
  ids=summaryMoveMembers(sheet,'row',ids,scope?.id);
  const selected=new Set(ids),groups=moveGroupPlan(sheet,'row',ids,boundary);
  if(scope){
    if(ids.some(id=>!scope.rows.includes(id)))throw Error('Move options, not the list header.');
    const owned=new Set(scope.rows),slots=sheet.rows.map((r,i)=>owned.has(r.id)?i:-1).filter(i=>i>=0),records=slots.map(i=>sheet.rows[i]);
    const columns=new Set(scope.columns.map(c=>c.column));
    const at=slots.filter((i,n)=>i<boundary&&!selected.has(records[n].id)).length,moving=records.filter(r=>selected.has(r.id)),remaining=records.filter(r=>!selected.has(r.id));
    remaining.splice(at,0,...moving);
    const affected=new Set(records.filter((row,i)=>row.id!==remaining[i].id).map(row=>row.id));
    if(allTables(book).some(table=>table.id!==scope.id&&table.sheet===sheet.id&&[table.header,...table.rows].some(row=>affected.has(row)))||
      Object.entries(sheet.cells).some(([address,cell])=>{const [row,column]=address.split(':');return affected.has(row)&&!columns.has(column)&&(cell.value!=null||cell.formula||cell.binding||cell.recipeSelection||cell.note||cell.link);}))throw Error('These rows share other data. Move them in the full sheet instead.');
    slots.forEach((i,n)=>sheet.rows[i]=remaining[n]);scope.rows=remaining.map(r=>r.id);
    applyMoveGroupPlan(sheet,'row',ids,groups);
    return slots[at];
  }
  const at=sheet.rows.slice(0,boundary).filter(r=>!selected.has(r.id)).length,moving=sheet.rows.filter(r=>selected.has(r.id));
  const remaining=sheet.rows.filter(r=>!selected.has(r.id)),positions=new Map(remaining.map((row,index)=>[row.id,index]));
  const targets=allTables(book).filter(t=>t.sheet===sheet.id&&!selected.has(t.header)).flatMap(table=>{
    const members=[table.header,...table.rows].flatMap(id=>positions.has(id)?[positions.get(id)!]:[]);
    if(!members.length||at<=Math.min(...members)||at>Math.max(...members))return[];
    const added=tableRowsToAdd(book,sheet,table,ids);return added.length?[{table,added}]:[];
  });
  for(let i=0;i<targets.length;i++)for(const other of targets.slice(i+1))if(targets[i].added.some(id=>other.added.includes(id))&&targets[i].table.columns.some(c=>other.table.columns.some(x=>x.column===c.column)))throw Error('The destination overlaps multiple tables using the same columns.');
  sheet.rows=remaining;sheet.rows.splice(at,0,...moving);
  applyMoveGroupPlan(sheet,'row',ids,groups);
  for(const target of targets)addTableRows(book,sheet,target.table,target.added);
  for(const table of allTables(book).filter(t=>t.sheet===sheet.id))table.rows.sort((a,b)=>sheet.rows.findIndex(r=>r.id===a)-sheet.rows.findIndex(r=>r.id===b));
  return at;
}
export function moveColumns(book:Workbook,sheet:Sheet,ids:string[],boundary:number):number {
  if(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!sheet.columns.some(c=>c.id===id))||boundary<0||boundary>sheet.columns.length)throw Error('Invalid column move.');
  ids=summaryMoveMembers(sheet,'column',ids);
  const moving=sheet.columns.filter(c=>ids.includes(c.id)),groups=moveGroupPlan(sheet,'column',ids,boundary);
  const at=sheet.columns.slice(0,boundary).filter(c=>!ids.includes(c.id)).length;
  sheet.columns=sheet.columns.filter(c=>!ids.includes(c.id));
  sheet.columns.splice(at,0,...moving);
  applyMoveGroupPlan(sheet,'column',ids,groups);
  for(const t of allTables(book).filter(t=>t.sheet===sheet.id))t.columns.sort((a,b)=>sheet.columns.findIndex(c=>c.id===a.column)-sheet.columns.findIndex(c=>c.id===b.column));
  return at;
}
export interface TranslationContext {
  book:Workbook;
  sheets:Map<string,{sheet:Sheet;rows:Map<string,number>;columns:Map<string,number>}>;
  tables:Map<string,Table>;
  tableAt:(sheet:string,row:string,column:string)=>Table|undefined;
  fields:Map<string,{names:Map<string,string>;ids:Map<string,string>}>;
}
/** Operation-scoped indexes: recreate after changing sheet/table membership, order or field names. */
export function createTranslationContext(book:Workbook):TranslationContext {
  const sheets=new Map(allSheets(book).map(sheet=>[sheet.id,{sheet,rows:new Map(sheet.rows.map((row,i)=>[row.id,i])),columns:new Map(sheet.columns.map((column,i)=>[column.id,i]))}]));
  const tables=new Map(allTables(book).map(table=>[table.id,table]));
  const bySheet=new Map<string,{table:Table;rows:Set<string>;columns:Set<string>}[]>();
  const fields=new Map<string,{names:Map<string,string>;ids:Map<string,string>}>();
  for(const table of tables.values()){
    const entries=bySheet.get(table.sheet)??[];
    entries.push({table,rows:new Set([table.header,...table.rows]),columns:new Set(table.columns.map(field=>field.column))});bySheet.set(table.sheet,entries);
    const names=new Map<string,string>(),ids=new Map<string,string>();
    for(const field of table.columns){names.set(field.id,field.name);if(!ids.has(field.name.toLowerCase()))ids.set(field.name.toLowerCase(),field.id);}
    fields.set(table.id,{names,ids});
  }
  return{book,sheets,tables,fields,tableAt:(sheet,row,column)=>bySheet.get(sheet)?.find(entry=>entry.rows.has(row)&&entry.columns.has(column))?.table};
}
export function translate(ast: Ast, book: Workbook, sheetId: string, fromRow: string, fromCol: string, toRow: string, toCol: string, targetSheetId=sheetId,context?:TranslationContext): Ast {
  if(context&&context.book!==book)throw Error('Translation context belongs to a different workbook.');
  const sheets=context?undefined:allSheets(book);
  const sheet=context?context.sheets.get(sheetId)?.sheet:sheets!.find(s=>s.id===sheetId);
  const destination=context?context.sheets.get(targetSheetId)?.sheet:sheets!.find(s=>s.id===targetSheetId);
  if(!sheet||!destination)throw Error('The translation sheet no longer exists.');
  const rowPosition=(sheet:Sheet,row:string)=>context?context.sheets.get(sheet.id)!.rows.get(row)??-1:sheet.rows.findIndex(r=>r.id===row);
  const columnPosition=(sheet:Sheet,column:string)=>context?context.sheets.get(sheet.id)!.columns.get(column)??-1:sheet.columns.findIndex(c=>c.id===column);
  let dr:number|undefined,dc:number|undefined;
  let destinationTable:Table|undefined,checkedTable=false;
  return mapAst(ast, node => {
    if(node.kind==='structured'&&node.implicit){
      const source=context?context.tables.get(node.table):allTables(book).find(t=>t.id===node.table);
      if(!checkedTable){destinationTable=context?context.tableAt(targetSheetId,toRow,toCol):tableAt(book,targetSheetId,toRow,toCol);checkedTable=true;}
      const target=destinationTable;
      if(source&&target&&source.id!==target.id)return{...node,table:target.id,columns:node.columns.map(id=>{
        const name=context?context.fields.get(source.id)!.names.get(id):source.columns.find(c=>c.id===id)?.name;
        return name===undefined?'deleted':context?context.fields.get(target.id)!.ids.get(name.toLowerCase())??'deleted':target.columns.find(c=>c.name.toLowerCase()===name.toLowerCase())?.id??'deleted';
      })};
    }
    if (node.kind !== 'ref') return node;
    const target = context?context.sheets.get(node.sheet)?.sheet:sheets!.find(s=>s.id===node.sheet);
    if (!target) return node;
    dr??=rowPosition(destination,toRow)-rowPosition(sheet,fromRow);
    dc??=columnPosition(destination,toCol)-columnPosition(sheet,fromCol);
    const newTarget=!node.explicit&&node.sheet===sheetId?destination:target;
    return { ...node,sheet:newTarget.id,
      row: newTarget.rows[rowPosition(target,node.row)+(node.absRow?0:dr)]?.id??'deleted',
      column: newTarget.columns[columnPosition(target,node.column)+(node.absCol?0:dc)]?.id??'deleted' };
  });
}
export function translateCell(source:Cell,book:Workbook,sheetId:string,fromRow:string,fromCol:string,toRow:string,toCol:string,targetSheetId=sheetId,context?:TranslationContext):Cell {
  const cell=clone(source);
  if(cell.formula)cell.formula=translate(cell.formula,book,sheetId,fromRow,fromCol,toRow,toCol,targetSheetId,context);
  if(cell.calculation)cell.calculation=translate(cell.calculation,book,sheetId,fromRow,fromCol,toRow,toCol,targetSheetId,context);
  if(cell.recipeSelection){
    const selection=cell.recipeSelection;
    validateRecipeSelection(selection);
    let quantity=selection.main.quantity;
    if(typeof quantity!=='number'&&!quantity.missing){
      if(quantity.sheet===sheetId){
        const moved=translate({kind:'ref',...quantity,absRow:false,absCol:false,explicit:false},book,sheetId,fromRow,fromCol,toRow,toCol,targetSheetId,context);
        if(moved.kind!=='ref')throw Error('The copied recipe quantity could not be translated.');
        quantity={sheet:moved.sheet,row:moved.row,column:moved.column,...(moved.row==='deleted'||moved.column==='deleted'?{missing:true as const}:{})};
      }else{
        const value=scalar(new Engine(book).cell(quantity.sheet,quantity.row,quantity.column));
        if(typeof value!=='number'||!Number.isFinite(value)||value<=0)throw Error('The external consumed quantity is unavailable. Restore it before copying this recipe.');
        quantity=value;
      }
    }
    cell.recipeSelection={...selection,main:{...selection.main,quantity},addons:selection.addons.map(addon=>({...addon,id:uid()}))};
  }
  return cell;
}
export function mapAst(ast: Ast, fn: (node: Ast) => Ast): Ast {
  let node:Ast;
  if (ast.kind === 'binary') node = { ...ast, left: mapAst(ast.left, fn), right: mapAst(ast.right, fn) };
  else if (ast.kind === 'unary' || ast.kind === 'spill') node = { ...ast, child: mapAst(ast.child, fn) };
  else if (ast.kind === 'range') node = { ...ast, start: mapAst(ast.start, fn), end: mapAst(ast.end, fn) };
  else if (ast.kind === 'call') node = { ...ast, args: ast.args.map(x => mapAst(x, fn)) };
  else if (ast.kind === 'structured') node = { ...ast, columns: [...ast.columns] };
  else if (ast.kind === 'error') node = { ...ast, value: {...ast.value} };
  else if (ast.kind === 'literal') node = { ...ast, value: isFault(ast.value)?{...ast.value}:ast.value };
  else node = {...ast};
  return fn(node);
}
export function fillCells(book:Workbook,sheet:Sheet,source:{r1:number;r2:number;c1:number;c2:number},target:{r1:number;r2:number;c1:number;c2:number}):void {
  if(target.r1<0||target.c1<0||target.r2>=sheet.rows.length||target.c2>=sheet.columns.length||source.r1<target.r1||source.r2>target.r2||source.c1<target.c1||source.c2>target.c2)throw Error('Fill range is outside the sheet.');
  if((target.r2-target.r1+1)*(target.c2-target.c1+1)>200_000)throw Error('Fill exceeds the safe cell limit.');
  if(source.r1===target.r1&&source.r2===target.r2&&source.c1===target.c1&&source.c2===target.c2)return;
  const height=source.r2-source.r1+1,width=source.c2-source.c1+1;
  const cells=sheet.rows.slice(source.r1,source.r2+1).map(r=>sheet.columns.slice(source.c1,source.c2+1).map(c=>clone(getCell(sheet,r.id,c.id))));
  const validation=height===1&&width===1?sheet.validations.find(v=>v.rows.includes(sheet.rows[source.r1].id)&&v.columns.includes(sheet.columns[source.c1].id)):undefined;
  const dropdown=validation?clone(validation):undefined;
  for(let r=target.r1;r<=target.r2;r++)for(let c=target.c1;c<=target.c2;c++){
    if(r>=source.r1&&r<=source.r2&&c>=source.c1&&c<=source.c2)continue;
    const sr=source.r1+((r-source.r1)%height+height)%height,sc=source.c1+((c-source.c1)%width+width)%width,row=sheet.rows[r].id,column=sheet.columns[c].id;
    if(allTables(book).some(t=>t.sheet===sheet.id&&t.header===row&&t.columns.some(x=>x.column===column)))throw Error('Fill cannot overwrite table headers.');
    const sourceCell=cells[sr-source.r1][sc-source.c1];
    if(sourceCell.formula||sourceCell.binding||sourceCell.recipeSelection||sourceCell.value!=null&&sourceCell.value!=='')expandAdjacentTable(book,sheet,row,column);
    const cell=translateCell(sourceCell,book,sheet.id,sheet.rows[sr].id,sheet.columns[sc].id,row,column);
    if(!dropdown&&!cell.formula&&!cell.binding&&!cell.recipeSelection&&typeof cell.value==='string'&&/\d+$/.test(cell.value)&&height===1&&width===1){
      const offset=r===source.r1?c-source.c1:r-source.r1;
      cell.value=cell.value.replace(/\d+$/,n=>String(Number(n)+offset));
    }
    assignCellInput(book,sheet,row,column,cell);
  }
  if(dropdown){
    const rows=sheet.rows.slice(target.r1,target.r2+1).map(row=>row.id),columns=sheet.columns.slice(target.c1,target.c2+1).map(column=>column.id),rowSet=new Set(rows),columnSet=new Set(columns);
    sheet.validations=sheet.validations.flatMap(v=>{
      if(!v.rows.some(row=>rowSet.has(row))||!v.columns.some(column=>columnSet.has(column)))return[v];
      const outsideRows=v.rows.filter(row=>!rowSet.has(row)),outsideColumns=v.columns.filter(column=>!columnSet.has(column)),remaining:Validation[]=[];
      if(outsideRows.length)remaining.push({...v,rows:outsideRows});
      if(outsideColumns.length)remaining.push({...v,id:outsideRows.length?uid():v.id,rows:v.rows.filter(row=>rowSet.has(row)),columns:outsideColumns});
      return remaining;
    });
    sheet.validations.push({...dropdown,id:uid(),rows,columns});
  }
}
export function duplicateSheet(book: Workbook, source: Sheet): Sheet {
  const storage=book.dropdownData?.sheets.some(sheet=>sheet.id===source.id)?book.dropdownData:book;
  const mapping = new Map<string, string>([[source.id, uid()]]);
  for (const r of source.rows) mapping.set(r.id, uid());
  for (const c of source.columns) mapping.set(c.id, uid());
  const tables = allTables(book).filter(t => t.sheet === source.id);
  for (const t of tables) { mapping.set(t.id, uid()); for (const c of t.columns) mapping.set(c.id, uid()); }
  const scopedNames = book.names.filter(n => n.sheet === source.id);
  for (const n of scopedNames) mapping.set(n.id, uid());
  const remap = (v: unknown): unknown => {
    if (typeof v === 'string') return mapping.get(v) ?? v;
    if (Array.isArray(v)) return v.map(remap);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [mapping.get(k)??k, remap(x)]));
    return v;
  };
  const copy = remap(source) as Sheet;
  copy.name = uniqueName(allSheets(book).map(s => s.name), `${source.name} copy`);
  copy.cells = Object.fromEntries(Object.entries(source.cells).map(([k, v]) => [k.split(':').map(id => mapping.get(id) ?? id).join(':'), remap(v) as Cell]));
  for(const cell of Object.values(copy.cells))if(cell.recipeSelection)
    cell.recipeSelection={...cell.recipeSelection,addons:cell.recipeSelection.addons.map(addon=>({...addon,id:uid()}))};
  for (const t of tables) {
    const copied = remap(t) as Table;
    copied.name = uniqueName(allTables(book).map(x => x.name), `${t.name}_copy`);
    storage.tables.push(copied);
  }
  for (const n of scopedNames) book.names.push(remap(n) as Named);
  copy.groups = copy.groups.map(g => ({ ...g, id: uid() }));
  storage.sheets.push(copy);
  return copy;
}
export function createDemo(): Workbook {
  const ingredients = blankSheet('Ingredients', 80, 12), meals = blankSheet('Meals', 100, 12);
  const journal = blankSheet('Daily log', 100, 12), notes = blankSheet('Notebook', 100, 16);
  const book: Workbook = { schema: 1, id: uid(), title: 'My nutrition workbook', revision: 0,
    sheets: [journal, ingredients, meals, notes], tables: [], names: [], pickerSources: {} };
  function table(sheet: Sheet, name: string, headers: string[], data: (string | number)[][]): void {
    const t: Table = { id: uid(), name, sheet: sheet.id, header: sheet.rows[0].id,
      columns: headers.map((name, i) => ({ id: uid(), column: sheet.columns[i].id, name })),
      rows: data.map((_, i) => sheet.rows[i + 1].id) };
    book.tables.push(t);
    [headers, ...data].forEach((row, i) => row.forEach((v, j) => setInput(book, sheet, sheet.rows[i].id, sheet.columns[j].id, String(v))));
  }
  table(ingredients, 'Ingredients', ['Ingredient', 'Grams', 'Calories (kcal)', 'Protein (g)', 'Unit', 'Calories per g'],
    [['Example oats', 40, 150, 5, 'cup', '=[@[Calories (kcal)]]/[@[Grams]]'],
      ['Example lentils', 100, 116, 9, 'g', '=[@[Calories (kcal)]]/[@[Grams]]'],
      ['Example yogurt', 170, 100, 17, 'tub', '=[@[Calories (kcal)]]/[@[Grams]]']]);
  table(meals, 'Meals', ['Meal', 'Ingredient', 'Grams', 'Calories', 'Notes'],
    [['Example breakfast', 'Example oats', 60, '=XLOOKUP([@Ingredient],Ingredients[Ingredient],Ingredients[Calories per g],"")*[@[Grams]]', 'Synthetic examples only. Replace with your own data.'],
      ['', 'Example yogurt', 170, '=XLOOKUP([@Ingredient],Ingredients[Ingredient],Ingredients[Calories per g],"")*[@[Grams]]', '']]);
  table(journal, 'DailyLog', ['Date', 'Food', 'Grams', 'Calories', 'Status', 'Notes'],
    [['2026-01-01', 'Example lentils', 180, '=XLOOKUP([@Food],Ingredients[Ingredient],Ingredients[Calories per g],"")*[@[Grams]]', 'real', 'Start anywhere. Every cell is editable.']]);
  setInput(book, notes, notes.rows[0].id, notes.columns[0].id, 'A little room to think.');
  setInput(book, notes, notes.rows[2].id, notes.columns[0].id, 'Freeform cells, independent tables, and your own formulas.');
  setInput(book, notes, notes.rows[4].id, notes.columns[0].id, '=SUM(DailyLog[Calories])');
  notes.cells[key(notes.rows[0].id, notes.columns[0].id)].format = { bold: true };
  return book;
}
