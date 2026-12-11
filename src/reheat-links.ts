import {Engine,scalar} from './formula';
import {allSheets,allTables,clone,getCell,insertColumn,key,renameColumn,sharedTextAliasEdited,uid,type Cell,type Table,type Workbook} from './model';

export interface ReheatLinkConfig {
  meals:string;meal:string;date:string;reheat:string;
  frozen:string;frozenMeal:string;frozenDate:string;instructions:string;
}
export function validateReheatLinkConfig(value:unknown):asserts value is ReheatLinkConfig{
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Reheat link mapping.');
  const keys=['meals','meal','date','reheat','frozen','frozenMeal','frozenDate','instructions'];
  const entries=Object.entries(value);
  if(entries.length!==keys.length||entries.some(([key,value])=>!keys.includes(key)||typeof value!=='string'||!/^[a-zA-Z0-9_.-]{1,128}$/.test(value)))
    throw Error('Invalid Reheat link mapping.');
}
function context(book:Workbook,tableId:string){
  const table=allTables(book).find(table=>table.id===tableId),sheet=allSheets(book).find(sheet=>sheet.id===table?.sheet);
  if(!table||!sheet)throw Error('The original Reheat link table is missing.');
  return{table,sheet,field:(id:string)=>{
    const field=table.columns.find(field=>field.id===id);
    if(!field||!sheet.columns.some(column=>column.id===field.column))throw Error('The original Reheat link column is missing.');
    return field;
  }};
}
function field(table:Table,name:string){
  const matches=table.columns.filter(field=>field.name.toLowerCase()===name.toLowerCase());
  if(matches.length!==1)throw Error(`Map one ${name} column before linking Reheat instructions.`);
  return matches[0];
}
function text(cell:Cell):string|null{
  if(cell.formula||cell.binding||cell.recipeSelection||cell.value!=null&&typeof cell.value!=='string')
    throw Error('Reheat setup requires existing plain text instructions. No value was replaced.');
  return cell.value==null||cell.value===''?null:cell.value;
}
function mealNameIndex(book:Workbook,config:Omit<ReheatLinkConfig,'reheat'>,engine:Engine):()=>Map<string,string[]>{
  let names:Map<string,string[]>|undefined;
  return()=>{
    if(names)return names;
    names=new Map();
    const meals=context(book,config.meals),column=meals.field(config.meal).column;
    for(const row of meals.table.rows){
      const label=scalar(engine.cell(meals.sheet.id,row,column));
      if(typeof label!=='string'||!label.trim())continue;
      const matches=names.get(label)??[];matches.push(row);names.set(label,matches);
    }
    return names;
  };
}
function match(book:Workbook,config:Omit<ReheatLinkConfig,'reheat'>,row:string,engine:Engine,names:()=>Map<string,string[]>):string{
  const meals=context(book,config.meals),frozen=context(book,config.frozen),column=frozen.field(config.frozenMeal);
  const cell=getCell(frozen.sheet,row,column.column);
  let matches:string[];
  if(cell.binding){
    matches=cell.binding.table===config.meals&&cell.binding.column===config.meal&&!cell.binding.missing&&meals.table.rows.includes(cell.binding.row)?[cell.binding.row]:[];
  }else{
    const label=scalar(engine.cell(frozen.sheet.id,row,column.column));
    matches=typeof label==='string'&&label.trim()?names().get(label)??[]:[];
  }
  if(matches.length!==1)throw Error('A FrozenMeals23 meal is missing or ambiguous. Choose its exact Meals record before linking.');
  const actual=scalar(engine.cell(frozen.sheet.id,row,frozen.field(config.frozenDate).column));
  const expected=scalar(engine.cell(meals.sheet.id,matches[0],meals.field(config.date).column));
  if(typeof actual!=='number'||typeof expected!=='number'||!Number.isFinite(actual)||!Number.isFinite(expected)||actual<=0||expected<=0)
    throw Error('A meal date is missing or invalid. Verify both date columns before linking.');
  if(Math.floor(actual)!==Math.floor(expected))throw Error('The meal dates disagree. Resolve the match before linking Reheat instructions.');
  return matches[0];
}
function fingerprint(book:Workbook,config:Omit<ReheatLinkConfig,'reheat'>):string{
  const meals=context(book,config.meals),frozen=context(book,config.frozen);
  return JSON.stringify([book.id,book.revision,meals.table,frozen.table,meals.sheet.columns,frozen.sheet.columns,
    meals.table.rows.map(row=>[row,getCell(meals.sheet,row,meals.field(config.meal).column),getCell(meals.sheet,row,meals.field(config.date).column)]),
    frozen.table.rows.map(row=>[row,getCell(frozen.sheet,row,frozen.field(config.frozenMeal).column),getCell(frozen.sheet,row,frozen.field(config.frozenDate).column),getCell(frozen.sheet,row,frozen.field(config.instructions).column)])]);
}
export function prepareReheatLinks(book:Workbook,mealsId:string,frozenId:string){
  if(book.reheatLinks)throw Error('Reheat links are already configured.');
  const meals=context(book,mealsId),frozen=context(book,frozenId);
  if(meals.table.id===frozen.table.id)throw Error('Choose the separate Meals and FrozenMeals23 tables.');
  if(meals.table.columns.some(column=>column.name.toLowerCase()==='reheat'))throw Error('Meals already has a Reheat column. Review it before setting up links.');
  const config={meals:mealsId,meal:field(meals.table,'Meal').id,date:field(meals.table,'Date').id,
    frozen:frozenId,frozenMeal:field(frozen.table,'Meal').id,frozenDate:field(frozen.table,'Date').id,instructions:field(frozen.table,'Reheat instructions').id};
  const portions=field(meals.table,'Portions'),engine=new Engine(book),values=new Map<string,string|null>();
  const names=mealNameIndex(book,config,engine);
  const rows=frozen.table.rows.map(row=>{
    const target=match(book,config,row,engine,names),value=text(getCell(frozen.sheet,row,frozen.field(config.instructions).column));
    if(values.has(target)&&values.get(target)!==value)throw Error('Matching records contain different Reheat instructions. Resolve them before linking.');
    values.set(target,value);return{row,target,value};
  });
  if(!rows.length)throw Error('FrozenMeals23 has no meal records to link.');
  return{book:book.id,revision:book.revision,source:fingerprint(book,config),config,portions:portions.id,rows};
}
export function applyReheatLinks(book:Workbook,plan:ReturnType<typeof prepareReheatLinks>):Workbook{
  if(book.reheatLinks||book.id!==plan.book||book.revision!==plan.revision||fingerprint(book,plan.config)!==plan.source)
    throw Error('The workbook changed after Reheat review. Review the current matches before applying.');
  const next=clone(book),meals=context(next,plan.config.meals),frozen=context(next,plan.config.frozen);
  next.schema=3;
  const portions=meals.field(plan.portions),column=insertColumn(next,meals.sheet,meals.sheet.columns.findIndex(column=>column.id===portions.column)+1,meals.table);
  const reheat=meals.table.columns.find(field=>field.column===column.id)!;
  renameColumn(next,meals.table,reheat.id,'Reheat');
  meals.sheet.groups.push({id:uid(),axis:'column',kind:'range',table:meals.table.id,label:'Reheat',members:[column.id],collapsed:true});
  next.reheatLinks={...plan.config,reheat:reheat.id};
  for(const entry of plan.rows){
    meals.sheet.cells[key(entry.target,column.id)]={value:entry.value,sharedText:true};
    const address=key(entry.row,frozen.field(plan.config.instructions).column),previous=frozen.sheet.cells[address];
    frozen.sheet.cells[address]={format:previous?.format,note:previous?.note,binding:{table:meals.table.id,row:entry.target,column:reheat.id,writeThrough:true}};
  }
  return next;
}
export function refreshReheatLinks(before:Workbook,book:Workbook):void{
  const config=book.reheatLinks;
  if(!config||!before.reheatLinks||JSON.stringify(config)!==JSON.stringify(before.reheatLinks))return;
  const frozen=allTables(book).find(table=>table.id===config.frozen),previous=allTables(before).find(table=>table.id===config.frozen);
  const sheet=allSheets(book).find(sheet=>sheet.id===frozen?.sheet),oldSheet=allSheets(before).find(sheet=>sheet.id===previous?.sheet);
  const column=frozen?.columns.find(column=>column.id===config.frozenMeal)?.column;
  if(!frozen||!sheet||!column||!oldSheet)return;
  const changed=frozen.rows.filter(row=>JSON.stringify(getCell(sheet,row,column))!==JSON.stringify(getCell(oldSheet,row,column)));
  if(!changed.length)return;
  const meals=context(book,config.meals),instructions=context(book,config.frozen).field(config.instructions),reheat=meals.field(config.reheat),engine=new Engine(book);
  if(changed.some(row=>sharedTextAliasEdited(book,sheet.id,row,instructions.column)))
    throw Error('Change the meal selection before editing its linked instructions. The combined change was not applied.');
  const names=mealNameIndex(book,config,engine);
  const values=new Map<string,string|null>();
  const updates=changed.map(row=>{
    const target=match(book,config,row,engine,names),source=getCell(meals.sheet,target,reheat.column),current=getCell(sheet,row,instructions.column);
    const incoming=current.binding?.writeThrough?null:text(current);
    if(source.formula||source.binding||source.recipeSelection||source.value!=null&&typeof source.value!=='string')
      throw Error('The Meals Reheat value is not plain text. Review it before linking.');
    if(incoming!==null&&source.value!=null&&source.value!==''&&source.value!==incoming)
      throw Error('The selected meal has different Reheat instructions. Resolve them before linking.');
    const value=incoming??source.value??null;
    if(values.has(target)&&values.get(target)!==value)throw Error('Matching records contain different Reheat instructions. Resolve them before linking.');
    values.set(target,value);
    return{row,target,value,current,source};
  });
  for(const update of updates){
    meals.sheet.cells[key(update.target,reheat.column)]={...update.source,value:update.value,sharedText:true};
    sheet.cells[key(update.row,instructions.column)]={format:update.current.format,note:update.current.note,binding:{table:meals.table.id,row:update.target,column:reheat.id,writeThrough:true}};
  }
}
export function reheatMealCell(book:Workbook,sheet:string,column:string):boolean{
  const config=book.reheatLinks,table=config&&allTables(book).find(table=>table.id===config.frozen);
  return!!table&&table.sheet===sheet&&table.columns.some(field=>field.id===config?.frozenMeal&&field.column===column);
}
