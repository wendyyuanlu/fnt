import {Engine,scalar,truth} from './formula';
import {allSheets,allTables,cellInputTarget,clone,getCell,isFault,outlineMembers,summaryMoveMembers,type Cell,type Group,type Scalar,type Sheet,type Table,type Workbook} from './model';
import {hypotheticalProjection} from './grouping';
import {recipeGroupIndex} from './recipe-groups';
import {displayNumber,numericCellText,nutritionDisplayPrecision,nutritionMetadata} from './display-values';
import {excelDateParts} from './dates';
import {displayFraction} from './quantity';

export const cookingFields=['meal','date','portions','ingredient','grams','amount','unit','originalUnit','calories','protein','marker'] as const;
export type CookingField=typeof cookingFields[number];
export type CookingDisplayField=CookingField|'reheat';
export interface CookingConfig {table:string;fields:Record<CookingField,string>}
const frozenMealsFields=['meal','date','calories','protein','portions','reheat'] as const;
type FrozenMealsField=typeof frozenMealsFields[number];
export interface FrozenMealsConfig {table:string;fields:Record<Exclude<FrozenMealsField,'portions'>,string>&{portions?:string}}
export interface CookingValue {value:Scalar;text:string;cell:Cell;calculated:boolean}
export interface CookingIngredient {
  kind:'ingredient';row:string;values:Record<CookingField,CookingValue>;
}
export interface CookingSection {
  kind:'organization'|'addon';id:string;row:string;title:string;metadata?:string;items:CookingItem[];
}
export type CookingItem=CookingIngredient|CookingSection;
export interface CookingRecipe {row:string;title:string;metadata:string;items:CookingItem[]}
export class CookingSourceError extends Error {}

function readCookingCell(sheet:Sheet,row:string,column:string,role:CookingDisplayField,engine:Engine,recipe:boolean):CookingValue {
  const cell=getCell(sheet,row,column),value=scalar(engine.cell(sheet.id,row,column));
  const precision=role==='calories'?nutritionDisplayPrecision.calories:role==='protein'?nutritionDisplayPrecision.macros:undefined;
  let text=isFault(value)?value.error:typeof value==='number'?numericCellText(value,cell.format,precision):String(value??'');
  if(typeof value==='number'&&role==='grams')text=displayNumber(value,1);
  else if(typeof value==='number'&&(role==='amount'||cell.format?.number==='fraction'))text=displayFraction(value,cell.fractionInput);
  if(role==='date'&&typeof value==='number'&&(recipe||cell.format?.number==='date')){
    const date=excelDateParts(value);text=date?`${date.month}/${date.day}`:'#VALUE!';
  }
  return {value,text,cell,calculated:!!(cell.formula||cell.binding||'recipeSelection'in cell&&cell.recipeSelection)};
}

export function createFrozenMealsConfig(table:Table):FrozenMealsConfig {
  const names:Record<FrozenMealsField,string[]>={
    meal:['Meal'],date:['Date'],calories:['Calories','Calories (kcal)','Cal'],
    protein:['Protein','Protein (g)'],portions:['# servings','Servings','Portions'],reheat:['Reheat instructions','Reheat']
  };
  const fields={} as Record<FrozenMealsField,string>;
  for(const role of frozenMealsFields){
    const canonical=role==='portions'?table.columns.filter(field=>field.name.trim()==='#'):[];
    const matches=canonical.length?canonical:table.columns.filter(field=>names[role].some(name=>name.toLowerCase()===field.name.trim().toLowerCase()));
    if(role==='portions'&&matches.length!==1)continue;
    if(matches.length!==1)throw new CookingSourceError(`Map one ${names[role][0]} field before opening frozen meals.`);
    fields[role]=matches[0].id;
  }
  return {table:table.id,fields};
}

export function frozenMealsContext(book:Workbook,config:FrozenMealsConfig,engine=new Engine(book)):ReturnType<typeof cookingContext> {
  const table=allTables(book).find(table=>table.id===config.table),sheet=allSheets(book).find(sheet=>sheet.id===table?.sheet);
  if(!table||!sheet)throw new CookingSourceError('The frozen meals table is missing. Restore its source before editing.');
  const mapped=frozenMealsFields.filter(role=>config.fields[role]!==undefined);
  if(new Set(mapped.map(role=>config.fields[role])).size!==mapped.length)
    throw new CookingSourceError('The frozen meals fields must have distinct identities.');
  const fields=new Map<CookingDisplayField,Table['columns'][number]>(mapped.map(role=>{
    const matches=table.columns.filter(field=>field.id===config.fields[role]);
    if(matches.length!==1||!sheet.columns.some(column=>column.id===matches[0].column))
      throw new CookingSourceError(`The mapped frozen meals ${role} field is missing. Restore its source before editing.`);
    return [role,matches[0]] as const;
  }));
  const rows=new Set(table.rows),sheetRows=new Set(sheet.rows.map(row=>row.id));
  if(rows.size!==table.rows.length||table.rows.some(row=>!sheetRows.has(row)))
    throw new CookingSourceError('The frozen meals table has missing or repeated rows.');
  const hidden=hypotheticalProjection(book,sheet,'row'),isHidden=(row:string)=>hidden(row,fields.get('meal')!.column);
  const read=(row:string,role:CookingDisplayField):CookingValue=>{
    if(!rows.has(row))throw new CookingSourceError('The frozen meal is no longer in its table.');
    const field=fields.get(role);
    if(!field&&role==='portions')return {value:null,text:'',cell:{value:null},calculated:false};
    if(!field)throw new CookingSourceError(`The frozen meals ${role} field is not mapped.`);
    return readCookingCell(sheet,row,field.column,role,engine,true);
  };
  const choices=table.rows.map(row=>({row,title:read(row,'meal').text}));
  const recipeForRow=(row:string)=>rows.has(row)?row:undefined;
  const recipe=(row:string):CookingRecipe=>{
    const title=read(row,'meal').text,calories=read(row,'calories'),protein=read(row,'protein');
    const date=read(row,'date').text,portions=read(row,'portions').text;
    const macros=nutritionMetadata({calories:calories.text,protein:protein.text},['calories','protein']);
    const servings=`${portions.trim()?portions:'1'} servings`;
    return {row,title,metadata:[date,macros,servings].filter(Boolean).join(' | '),items:[]};
  };
  return {book,sheet,table,fields,choices,read,recipe,recipeForRow,isHidden};
}

export function cookingInputTarget(context:ReturnType<typeof cookingContext>,row:string,role:CookingDisplayField) {
  context.read(row,role);
  const field=context.fields.get(role);
  if(!field)throw new CookingSourceError('The Cooking mode field is no longer mapped.');
  const target=cellInputTarget(context.book,context.sheet,row,field.column);
  return {sheet:target.sheet.id,row:target.row,column:target.column,cell:clone(getCell(target.sheet,target.row,target.column))};
}

export function validateCookingConfig(value:unknown):asserts value is CookingConfig {
  const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
  const id=(value:unknown)=>typeof value==='string'&&/^[a-zA-Z0-9_.-]{1,128}$/.test(value);
  if(!record(value)||Object.keys(value).some(key=>!['table','fields'].includes(key))||!id(value.table)||!record(value.fields))
    throw new CookingSourceError('Invalid Cooking mode field identities.');
  const fields=value.fields;
  if(Object.keys(fields).some(key=>!cookingFields.includes(key as CookingField))||
    cookingFields.some(field=>!id(fields[field]))||new Set(Object.values(fields)).size!==cookingFields.length)
    throw new CookingSourceError('Invalid Cooking mode field identities.');
}

export function createCookingConfig(table:Table):CookingConfig {
  const names:Record<CookingField,string[]>={
    meal:['Meal'],date:['Date'],portions:['Portions'],ingredient:['Ingredient'],
    grams:['Amount (g)'],amount:['Amount'],unit:['Unit'],originalUnit:['OG unit'],calories:['Calories','Calories (kcal)'],
    protein:['Protein (g)','Protein'],marker:['isMeal']
  };
  const fields={} as Record<CookingField,string>;
  for(const role of cookingFields){
    const matches=table.columns.filter(field=>names[role].some(name=>name.toLowerCase()===field.name.trim().toLowerCase()));
    if(matches.length!==1)throw new CookingSourceError(`Map one ${names[role][0]} field before opening Cooking mode.`);
    fields[role]=matches[0].id;
  }
  const config={table:table.id,fields};validateCookingConfig(config);return config;
}

export function cookingContext(book:Workbook,config:CookingConfig,engine=new Engine(book)) {
  validateCookingConfig(config);
  const table=allTables(book).find(table=>table.id===config.table),sheet=allSheets(book).find(sheet=>sheet.id===table?.sheet);
  if(!table||!sheet)throw new CookingSourceError('The Cooking mode table is missing. Restore its source before editing.');
  const fields=new Map<CookingDisplayField,Table['columns'][number]>(cookingFields.map(role=>{
    const matches=table.columns.filter(field=>field.id===config.fields[role]);
    if(matches.length!==1||!sheet.columns.some(column=>column.id===matches[0].column))
      throw new CookingSourceError(`The mapped Cooking mode ${role} field is missing. Restore its source before editing.`);
    return [role,matches[0]] as const;
  }));
  const positions=new Map(table.rows.map((row,index)=>[row,index])),sheetRows=new Set(sheet.rows.map(row=>row.id));
  if(positions.size!==table.rows.length||table.rows.some(row=>!sheetRows.has(row)))
    throw new CookingSourceError('The Cooking mode table has missing or repeated rows.');
  const hidden=hypotheticalProjection(book,sheet,'row');
  const isHidden=(row:string)=>hidden(row,fields.get('meal')!.column);
  const recipes=new Set<string>();
  const read=(row:string,role:CookingDisplayField):CookingValue=>{
    if(!positions.has(row))throw new CookingSourceError('The Cooking mode row is no longer in its table.');
    const field=fields.get(role);
    if(!field)throw new CookingSourceError(`The Cooking mode ${role} field is not mapped.`);
    return readCookingCell(sheet,row,field.column,role,engine,recipes.has(row));
  };
  for(const row of table.rows){
    const marker=truth(read(row,'marker').value);
    if(isFault(marker))throw new CookingSourceError(`The recipe marker has an error: ${marker.error}${marker.detail?' '+marker.detail:''}`);
    if(marker)recipes.add(row);
  }
  const index=recipeGroupIndex(sheet,table,recipes);
  const choices=table.rows.filter(row=>recipes.has(row)&&!isHidden(row)).map(row=>({row,title:read(row,'meal').text}));
  const recipeForRow=(row:string):string|undefined=>{
    if(!positions.has(row)||isHidden(row))return;
    const owner=recipes.has(row)?row:[...index.values()].find(recipe=>recipe.ingredients.includes(row))?.row;
    return choices.some(choice=>choice.row===owner)?owner:undefined;
  };
  const scoped=sheet.groups.filter(group=>group.axis==='row'&&(!group.table||group.table===table.id));
  const scope={...sheet,groups:scoped.map(group=>({...group,table:table.id}))};
  const members=(group:Group)=>new Set((group.kind==='summary'?
    summaryMoveMembers(scope,'row',group.members,table.id):outlineMembers({...group,table:table.id},scope.groups)).filter(row=>positions.has(row)));
  const coverage=new Map(scoped.map(group=>[group.id,members(group)]));
  const contains=(parent:Set<string>,child:Set<string>)=>child.size<parent.size&&[...child].every(row=>parent.has(row));
  const metadata=(row:string)=>{
    const calories=read(row,'calories'),protein=read(row,'protein');
    const portions=read(row,'portions').text,date=read(row,'date').text;
    const servings=portions.trim()?`${portions} servings`:'Servings not set';
    return `${nutritionMetadata({calories:calories.text,protein:protein.text},['calories','protein'])} | ${servings}${date.trim()?` | ${date}`:''}`;
  };
  const recipeMembers=(row:string):Set<string>=>{
    const recipe=index.get(row);
    if(!recipe)throw new CookingSourceError('The selected row is no longer a recipe. Restore its Portions value or choose another recipe.');
    return new Set([row,...recipe.ingredients,...recipe.children.flatMap(child=>[...recipeMembers(child)])]);
  };
  const ingredient=(row:string):CookingIngredient=>({kind:'ingredient',row,
    values:Object.fromEntries(cookingFields.map(role=>[role,read(row,role)])) as Record<CookingField,CookingValue>});
  const body=(owner:string,owned:Set<string>):CookingItem[]=>{
    const candidates=new Map<string,{group:Group;rows:Set<string>}>();
    for(const group of scoped){
      const root=group.members[0],rows=new Set([...coverage.get(group.id)!].filter(row=>owned.has(row)));
      if(root===owner||!owned.has(root)||isHidden(root)||!contains(owned,rows))continue;
      const previous=candidates.get(root);
      if(previous){
        if(previous.rows.size!==rows.size||[...rows].some(row=>!previous.rows.has(row)))
          throw new CookingSourceError('A Cooking mode group has conflicting memberships. Resolve its groups before editing.');
        if(group.table&&!previous.group.table)candidates.set(root,{group,rows});
      }else candidates.set(root,{group,rows});
    }
    const groups=[...candidates.values()];
    for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
      const a=groups[i].rows,b=groups[j].rows;
      if([...a].some(row=>b.has(row))&&!contains(a,b)&&!contains(b,a))
        throw new CookingSourceError('Cooking mode groups overlap without nesting. Resolve their membership before editing.');
    }
    const top=groups.filter(group=>!groups.some(parent=>parent!==group&&contains(parent.rows,group.rows)));
    const covered=new Set(top.flatMap(group=>[...group.rows]));
    const items:{position:number;item:CookingItem}[]=[];
    for(const {group,rows}of top){
      const row=group.members[0],addon=recipes.has(row);
      items.push({position:positions.get(row)!,item:{kind:addon?'addon':'organization',id:group.id,row,title:read(row,'meal').text,
        ...(addon?{metadata:metadata(row)}:{}),items:body(row,rows)}});
    }
    for(const row of owned){
      if(covered.has(row)||isHidden(row)||recipes.has(row))continue;
      const value=ingredient(row);
      if(value.values.ingredient.text||value.values.date.text||value.values.portions.text)
        items.push({position:positions.get(row)!,item:value});
    }
    return items.sort((a,b)=>a.position-b.position).map(entry=>entry.item);
  };
  const recipe=(row:string):CookingRecipe=>{
    if(!recipes.has(row)||isHidden(row))
      throw new CookingSourceError('The selected row is no longer a visible recipe. Restore its source or choose another recipe.');
    return {row,title:read(row,'meal').text,metadata:metadata(row),items:body(row,recipeMembers(row))};
  };
  return {book,sheet,table,fields,choices,read,recipe,recipeForRow,isHidden};
}
