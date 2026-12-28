import {compile,displayFormula,type Ast} from './formula';
import {allSheets,allTables,clone,key,mapAst,type Named,type Sheet,type Workbook} from './model';
import {validateBook} from './storage';

export interface SheetImportRule {
  sheet:string;
  excludeRows?:number[];
  clearValidations?:boolean;
}
export interface SheetImportBindings {
  tables:Record<string,{table:string;columns:Record<string,string>}>;
  cells?:Record<string,{sheet:string;row:string;column:string}|{name:string}>;
  names?:Record<string,string|{inline:true}>;
}
export interface SheetImportOptions {
  operation:string;
  sheets:SheetImportRule[];
  bindings:SheetImportBindings;
}
export interface SheetImportStage {
  book:Workbook;
  changed:boolean;
  operation:string;
  expected:{id:string;revision:number};
  additions:{source:string;sheet:string;rows:number;cells:number;formulas:number;validations:number;excludedRows:number[]}[];
}

export function sheetImportDependencies(source:Workbook,rules:SheetImportRule[]):{
  tables:{name:string;columns:string[]}[];cells:{key:string;sheet:string;row:number;column:number}[];names:{key:string;name:string;scoped:boolean}[];
} {
  const sheets=allSheets(source),tables=allTables(source),selected=new Map(rules.map(rule=>[rule.sheet,new Set(rule.excludeRows??[])]));
  const internal=new Set(tables.filter(table=>selected.has(table.sheet)&&!selected.get(table.sheet)!.has(sheets.find(sheet=>sheet.id===table.sheet)!.rows.findIndex(row=>row.id===table.header))).map(table=>table.id));
  const required=new Map<string,Set<string>>(),cells=new Map<string,{key:string;sheet:string;row:number;column:number}>(),visiting=new Set<string>(),names=new Map<string,{key:string;name:string;scoped:boolean}>();
  const scan=(ast:Ast,sheet:Sheet,row:string,column:string):void=>{
    mapAst(ast,node=>{
      if(node.kind==='structured'&&!internal.has(node.table)){
        const table=tables.find(table=>table.id===node.table);if(!table)throw Error('A required source table is missing.');
        const fields=required.get(table.name)??new Set<string>();required.set(table.name,fields);
        for(const id of node.columns){const field=table.columns.find(field=>field.id===id);if(!field)throw Error(`A required "${table.name}" source field is missing.`);fields.add(field.name);}
      }
      if(node.kind==='ref'&&!selected.has(node.sheet)){
        const owner=sheets.find(sheet=>sheet.id===node.sheet);if(!owner)throw Error('A required source sheet is missing.');
        const row=owner.rows.findIndex(row=>row.id===node.row)+1,column=owner.columns.findIndex(column=>column.id===node.column)+1;
        if(!row||!column)throw Error('A required source cell is missing.');
        const key=`${owner.name}!${row}:${column}`;cells.set(key,{key,sheet:owner.name,row,column});
      }
      if(node.kind==='name'){
        const name=source.names.find(name=>name.id===node.id),owner=name&&sheets.find(sheet=>sheet.id===name.context);
        if(!name||!owner||visiting.has(name.id))throw Error('A required named expression is missing or circular.');
        const key=`${name.sheet?owner.name:'global'}!${name.name}`;names.set(name.id,{key,name:name.name,scoped:!!name.sheet});
        visiting.add(name.id);scan(name.formula,owner,owner.rows[0].id,owner.columns[0].id);visiting.delete(name.id);
      }
      if(node.kind==='call'&&node.name==='INDIRECT'){
        const arg=node.args[0];
        if(node.args.length!==1||arg?.kind!=='literal'||typeof arg.value!=='string')throw Error('Dynamic INDIRECT requires an explicit supported mapping.');
        scan(compile(arg.value,source,sheet.id,row,column),sheet,row,column);
      }
      return node;
    });
  };
  for(const rule of rules){
    const sheet=sheets.find(sheet=>sheet.id===rule.sheet);if(!sheet)throw Error('A selected source sheet is missing.');
    const excluded=selected.get(sheet.id)!,retained=new Set(sheet.rows.filter((_row,index)=>!excluded.has(index)).map(row=>row.id));
    for(const [address,cell]of Object.entries(sheet.cells)){
      const[row,column]=address.split(':');if(!retained.has(row))continue;
      if(cell.formula)scan(cell.formula,sheet,row,column);if(cell.calculation)scan(cell.calculation,sheet,row,column);
    }
    if(!rule.clearValidations)for(const validation of sheet.validations){
      const row=validation.rows.find(row=>retained.has(row));if(!row||validation.values)continue;
      scan(validation.source.startsWith('{')?JSON.parse(validation.source) as Ast:compile(validation.source,source,sheet.id,row,validation.columns[0]),sheet,row,validation.columns[0]);
    }
    for(const table of tables.filter(table=>table.sheet===sheet.id&&internal.has(table.id)))for(const field of table.columns)if(field.formulaDefault)
      scan(compile(field.formulaDefault,source,sheet.id,table.rows[0]??table.header,field.column),sheet,table.rows[0]??table.header,field.column);
  }
  return{tables:[...required].map(([name,columns])=>({name,columns:[...columns]})),cells:[...cells.values()],names:[...names.values()]};
}

export async function sheetImportOperation(sourceSha256:string,source:Workbook,rules:SheetImportRule[]):Promise<string> {
  if(!/^[a-f0-9]{64}$/i.test(sourceSha256))throw Error('The original Excel SHA-256 is required.');
  const selection=rules.map(rule=>{
    const sheet=allSheets(source).find(sheet=>sheet.id===rule.sheet);
    if(!sheet)throw Error('A selected source sheet no longer exists.');
    return{sheet:sheet.name,excludeRows:[...new Set(rule.excludeRows??[])].sort((a,b)=>a-b),clearValidations:!!rule.clearValidations};
  });
  const bytes=new TextEncoder().encode(JSON.stringify({source:sourceSha256.toLowerCase(),selection}));
  return[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
}

export function stageSheetImport(current:Workbook,source:Workbook,options:SheetImportOptions):SheetImportStage {
  validateBook(current);validateBook(source);
  if(!/^[a-f0-9]{64}$/i.test(options.operation))throw Error('A SHA-256 import operation identity is required.');
  if(!options.sheets.length||new Set(options.sheets.map(rule=>rule.sheet)).size!==options.sheets.length)throw Error('Select distinct source sheets to add.');
  const prefix=`xlsx_${options.operation.toLowerCase()}`,book=clone(current),sourceSheets=allSheets(source),sourceTables=allTables(source);
  const selected=options.sheets.map(rule=>{
    const sheet=sourceSheets.find(sheet=>sheet.id===rule.sheet);
    if(!sheet)throw Error('A selected source sheet no longer exists.');
    const excluded=new Set(rule.excludeRows??[]);
    if([...excluded].some(index=>!Number.isInteger(index)||index<0||index>=sheet.rows.length))throw Error('Excluded source rows must exist.');
    if(excluded.size===sheet.rows.length)throw Error('An imported sheet must retain at least one row.');
    return{rule,sheet,excluded,id:`${prefix}_s${sourceSheets.indexOf(sheet)}`};
  });
  const prior=selected.filter(entry=>allSheets(book).some(sheet=>sheet.id===entry.id));
  const stage:SheetImportStage={book,changed:false,operation:options.operation,expected:{id:current.id,revision:current.revision},additions:[]};
  if(prior.length){
    if(prior.length!==selected.length)throw Error('Only part of this import remains. Resolve the existing imported sheets before repeating it.');
    return stage;
  }
  for(const entry of selected)if(allSheets(book).some(sheet=>sheet.name.toLowerCase()===entry.sheet.name.toLowerCase()))
    throw Error(`The sheet "${entry.sheet.name}" already exists. It was not replaced or renamed.`);
  const ids=new Map<string,string>(),retainedRows=new Map<string,Set<string>>(),destinations=new Map<string,Sheet>();
  const importedTables=new Map<string,typeof sourceTables[number]>();
  for(const entry of selected){
    ids.set(entry.sheet.id,entry.id);
    entry.sheet.rows.forEach((row,index)=>{if(!entry.excluded.has(index))ids.set(row.id,`${entry.id}_r${index}`);});
    entry.sheet.columns.forEach((column,index)=>ids.set(column.id,`${entry.id}_c${index}`));
    retainedRows.set(entry.sheet.id,new Set(entry.sheet.rows.filter((_row,index)=>!entry.excluded.has(index)).map(row=>row.id)));
  }
  for(const table of sourceTables){
    const entry=selected.find(entry=>entry.sheet.id===table.sheet);if(!entry)continue;
    const rows=retainedRows.get(table.sheet)!;
    if(!rows.has(table.header)){
      if(table.rows.some(row=>rows.has(row)))throw Error(`Excluded rows remove the header of "${table.name}" but retain its records.`);
      continue;
    }
    if(allTables(book).some(existing=>existing.name.toLowerCase()===table.name.toLowerCase()))throw Error(`The table "${table.name}" already exists. Existing records were not changed.`);
    const id=`${entry.id}_t${sourceTables.indexOf(table)}`;ids.set(table.id,id);
    table.columns.forEach((column,index)=>ids.set(column.id,`${id}_f${index}`));
    importedTables.set(table.id,table);
  }
  const tableTarget=(id:string)=>{
    const original=sourceTables.find(table=>table.id===id);
    if(!original)throw Error('An imported formula has a missing table dependency.');
    if(importedTables.has(id))return{id:ids.get(id)!,column:(column:string)=>{
      const target=ids.get(column);if(!target)throw Error('An imported table field is missing.');return target;
    }};
    const binding=options.bindings.tables[original.name];
    const target=binding&&allTables(current).find(table=>table.id===binding.table);
    if(!target)throw Error(`Choose the current destination identity for "${original.name}".`);
    return{id:target.id,column:(id:string)=>{
      const field=original.columns.find(column=>column.id===id),mapped=field&&binding.columns[field.name];
      if(!mapped||!target.columns.some(column=>column.id===mapped))throw Error(`Choose the current "${original.name}" field "${field?.name??id}".`);
      return mapped;
    }};
  };
  for(const entry of selected){
    const sheet=clone(entry.sheet),rows=retainedRows.get(sheet.id)!;
    sheet.id=entry.id;sheet.rows=sheet.rows.filter(row=>rows.has(row.id)).map(row=>({...row,id:ids.get(row.id)!}));
    sheet.columns=sheet.columns.map(column=>({...column,id:ids.get(column.id)!}));
    sheet.cells={};sheet.validations=[];sheet.groups=[];
    destinations.set(entry.sheet.id,sheet);book.sheets.push(sheet);
  }
  for(const original of importedTables.values()){
    book.tables.push({...clone(original),id:ids.get(original.id)!,sheet:ids.get(original.sheet)!,header:ids.get(original.header)!,
      rows:original.rows.filter(row=>retainedRows.get(original.sheet)!.has(row)).map(row=>ids.get(row)!),
      columns:original.columns.map(column=>({...column,id:ids.get(column.id)!,column:ids.get(column.column)!}))});
  }
  const resolving=new Set<string>(),names=new Map<string,Ast>();
  const liveNames=new Set<string>();
  const checkLiveName=(id:string,visiting=new Set<string>()):void=>{
    if(liveNames.has(id))return;
    const name=current.names.find(name=>name.id===id);
    if(!name||visiting.has(id))throw Error('The selected live named expression is missing or circular.');
    visiting.add(id);
    mapAst(name.formula,node=>{
      if(node.kind==='structured'){const table=allTables(current).find(table=>table.id===node.table);if(!table||node.columns.some(id=>!table.columns.some(field=>field.id===id)))throw Error('The selected live named expression has a missing table or field.');}
      if(node.kind==='ref'){const sheet=allSheets(current).find(sheet=>sheet.id===node.sheet);if(!sheet?.rows.some(row=>row.id===node.row)||!sheet.columns.some(column=>column.id===node.column))throw Error('The selected live named expression has a missing cell.');}
      if(node.kind==='name')checkLiveName(node.id,visiting);
      if(node.kind==='error')throw Error('The selected live named expression contains an unresolved error.');
      return node;
    });
    visiting.delete(id);liveNames.add(id);
  };
  const remap=(ast:Ast,context:Sheet,row:string,column:string):Ast=>mapAst(ast,node=>{
    if(node.kind==='structured'){
      const target=tableTarget(node.table);
      return{...node,table:target.id,columns:node.columns.map(target.column)};
    }
    if(node.kind==='ref'){
      const sheet=sourceSheets.find(sheet=>sheet.id===node.sheet);
      if(!sheet)throw Error('An imported cell reference has a missing worksheet.');
      if(destinations.has(sheet.id)){
        const row=ids.get(node.row),column=ids.get(node.column);
        if(!row||!column)throw Error('An imported formula depends on an excluded source cell.');
        return{...node,sheet:ids.get(sheet.id)!,row,column};
      }
      const r=sheet.rows.findIndex(row=>row.id===node.row),c=sheet.columns.findIndex(column=>column.id===node.column);
      const binding=options.bindings.cells?.[`${sheet.name}!${r+1}:${c+1}`];
      if(binding&&'name'in binding){checkLiveName(binding.name);return{kind:'name',id:binding.name};}
      const target=binding&&allSheets(current).find(sheet=>sheet.id===binding.sheet);
      if(!binding||!target?.rows.some(row=>row.id===binding.row)||!target.columns.some(column=>column.id===binding.column))
        throw Error(`Choose the current destination for "${sheet.name}" source row ${r+1}, column ${c+1}.`);
      return{...node,...binding};
    }
    if(node.kind==='call'&&node.name==='INDIRECT'){
      if(node.args.length!==1||node.args[0].kind!=='literal'||typeof node.args[0].value!=='string')throw Error('A dynamic INDIRECT dependency needs an explicit supported mapping before import.');
      return remap(compile(node.args[0].value,source,context.id,row,column),context,row,column);
    }
    if(node.kind==='name'){
      const known=names.get(node.id);if(known)return known;
      const original=source.names.find(name=>name.id===node.id);
      if(!original||resolving.has(original.id))throw Error('A required named expression is missing or circular.');
      if(original.sheet&&!destinations.has(original.sheet))throw Error('A required scoped name belongs to an unselected source sheet.');
      const owner=sourceSheets.find(sheet=>sheet.id===original.context);
      if(!owner)throw Error('A required named expression has no source context.');
      resolving.add(original.id);
      const formula=remap(original.formula,owner,owner.rows[0].id,owner.columns[0].id);
      resolving.delete(original.id);
      const scope=original.sheet?ids.get(original.sheet):undefined;
      const explicit=options.bindings.names?.[`${original.sheet?owner.name:'global'}!${original.name}`];
      if(explicit&&typeof explicit==='object'){names.set(original.id,formula);return formula;}
      const matches=explicit?book.names.filter(name=>name.id===explicit):book.names.filter(name=>name.sheet===scope&&name.name.toLowerCase()===original.name.toLowerCase());
      if(matches.length>1||explicit&&!matches.length)throw Error('A destination named expression is ambiguous or missing.');
      let target=matches[0];
      if(target){
        if(target.sheet!==scope||JSON.stringify(target.formula)!==JSON.stringify(formula))throw Error(`The existing "${original.name}" name has a different live definition.`);
      }else{
        const named:Named={...clone(original),id:`${prefix}_n${source.names.indexOf(original)}`,sheet:scope,context:scope??selected[0].id,formula};
        book.names.push(named);target=named;
      }
      const mapped:Ast={...node,id:target.id};names.set(original.id,mapped);return mapped;
    }
    return node;
  });
  for(const entry of selected){
    const from=entry.sheet,to=destinations.get(from.id)!,rows=retainedRows.get(from.id)!;
    for(const [address,original]of Object.entries(from.cells)){
      const [row,column]=address.split(':');if(!rows.has(row))continue;
      const cell=clone(original);
      if(cell.binding)throw Error('Use native restore for an already-linked Fnt snapshot, not Excel sheet import.');
      if(cell.formula)cell.formula=remap(cell.formula,from,row,column);
      if(cell.calculation)cell.calculation=remap(cell.calculation,from,row,column);
      if(cell.format?.dateWhen){const target=tableTarget(cell.format.dateWhen.table);cell.format.dateWhen={table:target.id,column:target.column(cell.format.dateWhen.column)};}
      if(cell.dayDateTable)cell.dayDateTable=tableTarget(cell.dayDateTable).id;
      to.cells[key(ids.get(row)!,ids.get(column)!)]=cell;
    }
    if(!entry.rule.clearValidations)for(const [index,validation]of from.validations.entries()){
      const retained=validation.rows.filter(row=>rows.has(row));if(!retained.length)continue;
      const copied={...clone(validation),id:`${entry.id}_v${index}`,sheet:entry.id,rows:retained.map(row=>ids.get(row)!),columns:validation.columns.map(column=>ids.get(column)!)};
      if(!copied.values){
        const ast=validation.source.startsWith('{')?JSON.parse(validation.source) as Ast:compile(validation.source,source,from.id,retained[0],validation.columns[0]);
        copied.originalSource=validation.originalSource??displayFormula(ast,source);
        copied.source=JSON.stringify(remap(ast,from,retained[0],validation.columns[0]));
      }
      to.validations.push(copied);
    }
    for(const [index,group]of from.groups.entries()){
      const members=group.members.filter(id=>ids.has(id)).map(id=>ids.get(id)!);
      if(!members.length||group.kind==='summary'&&(members.length<2||!ids.has(group.members[0])))continue;
      to.groups.push({...clone(group),id:`${entry.id}_g${index}`,members,...(group.table?{table:tableTarget(group.table).id}:{})});
    }
    stage.additions.push({source:from.name,sheet:entry.id,rows:to.rows.length,cells:Object.keys(to.cells).length,
      formulas:Object.values(to.cells).filter(cell=>cell.formula).length,validations:to.validations.length,excludedRows:[...entry.excluded].sort((a,b)=>a-b).map(index=>index+1)});
  }
  for(const original of importedTables.values()){
    const target=book.tables.find(table=>table.id===ids.get(original.id))!,sheet=sourceSheets.find(sheet=>sheet.id===original.sheet)!;
    for(const field of original.columns)if(field.formulaDefault){
      const ast=compile(field.formulaDefault,source,sheet.id,original.rows[0]??original.header,field.column);
      target.columns.find(column=>column.id===ids.get(field.id))!.formulaDefault=displayFormula(remap(ast,sheet,original.rows[0]??original.header,field.column),book);
    }
  }
  book.revision++;validateBook(book);stage.changed=true;
  return stage;
}

export function applySheetImport(current:Workbook,stage:SheetImportStage):Workbook {
  if(current.id!==stage.expected.id||current.revision!==stage.expected.revision)throw Error('The workbook changed after import review. Stage the import against the latest saved data.');
  validateBook(stage.book);
  return clone(stage.book);
}
