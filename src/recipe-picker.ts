import type {DropdownChoice} from './references';
import {recipeGroupIndex} from './recipe-groups';
import {allSheets,allTables,getCell,isFault,key,mapAst,recipeSelectionLabel,setInput,uid,validateRecipeSelection,type Cell,type Sheet,type Table,type Workbook} from './model';
import {Engine,scalar,truth} from './formula';
import {equalValues} from './value-equality';

export interface RecipePickerNode {
  choice:DropdownChoice;
  row:string;
  parent?:string;
  children:RecipePickerNode[];
}
export interface RecipePickerHierarchy {
  roots:RecipePickerNode[];
  rows:ReadonlyMap<string,RecipePickerNode>;
}
export interface RecipePortion {row:string;quantity:number}
export interface RecipePickerItem {choice:DropdownChoice;quantity:number}
export interface RecipePickerSource {table:Table;sheet:Sheet;marker:string;portions:string;hierarchy:RecipePickerHierarchy}

export function recipePickerSource(book:Workbook,choices:readonly DropdownChoice[],engine=new Engine(book)):RecipePickerSource|undefined {
  const binding=choices.find(choice=>choice.binding)?.binding;
  if(!binding)return;
  const table=allTables(book).find(table=>table.id===binding.table),sheet=allSheets(book).find(sheet=>sheet.id===table?.sheet);
  if(!table||!sheet)throw Error('The recipe source is missing. Reassign its dropdown.');
  const signatures=new Map<string,{marker:string;portions:string}>();
  for(const row of table.rows){
    for(const column of table.columns){
      const cell=getCell(sheet,row,column.column);
      for(const ast of [cell.formula,cell.calculation])if(ast)mapAst(ast,node=>{
        if(node.kind==='binary'&&node.op==='/'&&node.right.kind==='structured'&&node.right.table===table.id&&node.right.mode==='row'&&node.right.columns.length===1&&
          node.left.kind==='call'&&node.left.name==='SUM'){
          const contents=node.left.args[0];
          if(contents?.kind==='call'&&contents.name==='RECIPECONTENTS'){
            const marker=contents.args[1];
            if(marker?.kind==='structured'&&marker.table===table.id&&marker.columns.length===1)
              signatures.set(marker.columns[0]+':'+node.right.columns[0],{marker:marker.columns[0],portions:node.right.columns[0]});
          }
        }
        return node;
      });
    }
    if(signatures.size)break;
  }
  if(signatures.size>1)throw Error('The recipe source has conflicting marker or Portions fields.');
  const fields=[...signatures.values()][0];
  if(!fields)return;
  const markerColumn=table.columns.find(column=>column.id===fields.marker),portionColumn=table.columns.find(column=>column.id===fields.portions);
  if(!markerColumn||!portionColumn)throw Error('The recipe marker or Portions field is missing.');
  const recipes=new Set<string>();
  for(const row of table.rows){
    const marker=truth(engine.cell(sheet.id,row,markerColumn.column));
    if(isFault(marker))throw Error(`The recipe marker has an error: ${marker.error}${marker.detail?' '+marker.detail:''}`);
    if(marker)recipes.add(row);
  }
  return{table,sheet,...fields,hierarchy:recipePickerHierarchy(sheet,table,recipes,choices)};
}

export function saveRecipePickerSelection(book:Workbook,sheet:Sheet,row:string,column:string,choices:readonly DropdownChoice[],main:string,quantity:number,addons:readonly RecipePortion[],quantityColumn?:string):RecipePickerItem[] {
  if(!allSheets(book).includes(sheet)||!sheet.rows.some(item=>item.id===row)||!sheet.columns.some(item=>item.id===column)||
    quantityColumn!==undefined&&(!sheet.columns.some(item=>item.id===quantityColumn)||quantityColumn===column))
    throw Error('The recipe selection target changed. Reopen the picker.');
  if(allTables(book).some(table=>table.sheet===sheet.id&&table.header===row&&table.columns.some(field=>field.column===column)))
    throw Error('Recipe selections cannot replace table headers.');
  const source=recipePickerSource(book,choices);
  if(!source)throw Error('This source does not identify group-aware recipe formulas.');
  const previous=getCell(sheet,row,column),retained=previous.recipeSelection;
  const existing=retained&&!retained.main.binding.missing&&retained.main.binding.table===source.table.id&&retained.main.binding.row===main?
    new Set(retained.addons.filter(item=>!item.binding.missing).map(item=>item.binding.row)):new Set<string>();
  recipePickerSelection(source.hierarchy,main,quantity,addons.filter(item=>!existing.has(item.row)));
  const amounts=new Map<string,number>([[main,quantity]]);
  for(const addon of addons){
    if(!source.hierarchy.rows.has(addon.row))throw Error('A selected add-on is no longer available.');
    if(amounts.has(addon.row))throw Error('Select each recipe or add-on only once.');
    if(!Number.isFinite(addon.quantity)||addon.quantity<=0)throw Error('Use a positive finite serving quantity for each selected recipe and add-on.');
    amounts.set(addon.row,addon.quantity);
  }
  const selection=[source.hierarchy.rows.get(main)!,...[...source.hierarchy.rows.values()].filter(node=>node.row!==main&&amounts.has(node.row))]
    .map(node=>({choice:node.choice,quantity:amounts.get(node.row)!})),binding=selection[0].choice.binding!;
  const data:NonNullable<Cell['recipeSelection']>={schema:1,marker:source.marker,portions:source.portions,
    main:{binding:{...binding},quantity:quantityColumn?{sheet:sheet.id,row,column:quantityColumn}:quantity},
    addons:selection.slice(1).map(item=>({id:retained?.addons.find(addon=>!addon.binding.missing&&addon.binding.row===item.choice.binding!.row&&addon.binding.table===binding.table&&addon.binding.column===binding.column)?.id??uid(),
      binding:{...item.choice.binding!},quantity:item.quantity}))};
  validateRecipeSelection(data);
  const portions=source.table.columns.find(field=>field.id===source.portions)!;
  const engine=new Engine(book);
  for(const item of selection){
    const value=scalar(engine.cell(source.sheet.id,item.choice.binding!.row,portions.column));
    if(isFault(value))throw Error(`A selected recipe has an invalid yield: ${value.error}`);
    if(typeof value!=='number'||!Number.isFinite(value)||value<=0)throw Error('Selected recipes need a positive finite Portions value.');
  }
  const amount=quantityColumn?getCell(sheet,row,quantityColumn):undefined;
  if(amount?.formula||amount?.binding)throw Error('The consumed quantity is calculated. Keep its formula or explicitly change it before selecting portions.');
  if(book.schema>=2&&retained&&equalValues(retained,data)&&
    previous.value===undefined&&!previous.formula&&previous.original===undefined&&!previous.binding&&
    (!quantityColumn||amount?.value===quantity))return selection;
  if(quantityColumn)setInput(book,sheet,row,quantityColumn,String(quantity));
  sheet.cells[key(row,column)]={...previous,value:undefined,formula:undefined,original:undefined,
    calculation:previous.formula??previous.calculation,binding:undefined,recipeSelection:data};
  if(book.schema<2)book.schema=2;
  return selection;
}

export function restoreRecipePickerSelection(book:Workbook,sheet:Sheet,row:string,column:string,choices:readonly DropdownChoice[],engine=new Engine(book)):RecipePickerItem[]|undefined {
  const cell=getCell(sheet,row,column),saved=cell.recipeSelection;
  if(!saved)return;
  validateRecipeSelection(saved);
  const binding=saved.main.binding;
  const source=recipePickerSource(book,choices,engine);
  if(!source||source.table.id!==binding.table||source.marker!==saved.marker||source.portions!==saved.portions)
    throw Error('The saved recipe source fields changed. Reassign the source before editing this selection.');
  for(const binding of [saved.main.binding,...saved.addons.map(addon=>addon.binding)]){
    const node=source.hierarchy.rows.get(binding.row);
    if(binding.missing||!node||node.choice.binding?.column!==binding.column)throw Error('A saved recipe or add-on is no longer available. Restore its source before editing.');
  }
  if(typeof saved.main.quantity!=='number'&&saved.main.quantity.missing)throw Error('The saved recipe quantity cell is no longer available.');
  const quantity=typeof saved.main.quantity==='number'?saved.main.quantity:scalar(engine.cell(saved.main.quantity.sheet,saved.main.quantity.row,saved.main.quantity.column));
  if(typeof quantity!=='number')throw Error('The saved recipe quantity is not numeric.');
  if(!Number.isFinite(quantity)||quantity<=0)throw Error('Use a positive finite serving quantity for the saved recipe.');
  return[{choice:source.hierarchy.rows.get(binding.row)!.choice,quantity},...saved.addons.map(addon=>({choice:source.hierarchy.rows.get(addon.binding.row)!.choice,quantity:addon.quantity}))];
}

export function recipePickerLabel(selection:readonly RecipePickerItem[]):string {
  const [recipe]=selection;
  if(!recipe)throw Error('Select a recipe before formatting its Food entry.');
  return recipeSelectionLabel(selection.map(item=>item.choice.value));
}

export function recipePickerHierarchy(sheet:Sheet,table:Table,recipes:ReadonlySet<string>,choices:readonly DropdownChoice[]):RecipePickerHierarchy {
  if(table.sheet!==sheet.id)throw Error('The recipe picker source sheet changed. Reopen the picker.');
  const groups=recipeGroupIndex(sheet,table,recipes),rows=new Map<string,RecipePickerNode>(),sourceRows=new Set(table.rows),fields=new Set(table.columns.map(field=>field.id));
  for(const choice of choices){
    const binding=choice.binding;
    if(!binding||binding.table!==table.id||!fields.has(binding.column)||!sourceRows.has(binding.row))
      throw Error('The recipe picker needs existing identity-linked source rows. Reassign its source before selecting recipes.');
    if(!recipes.has(binding.row)||!choice.value.trim())continue;
    if(rows.has(binding.row))throw Error('The recipe picker contains duplicate row identities. Resolve its source before selecting recipes.');
    rows.set(binding.row,{choice,row:binding.row,children:[]});
  }
  const roots:RecipePickerNode[]=[];
  for(const node of rows.values()){
    let parent=groups.get(node.row)?.parent;
    while(parent&&!rows.has(parent))parent=groups.get(parent)?.parent;
    if(parent){node.parent=parent;rows.get(parent)!.children.push(node);}
    else roots.push(node);
  }
  return{roots,rows};
}

export function recipePickerSelection(hierarchy:RecipePickerHierarchy,row:string,quantity:number,addons:readonly RecipePortion[]):RecipePickerItem[] {
  const root=hierarchy.rows.get(row);
  if(!root)throw Error('This recipe is no longer available. Reopen the picker.');
  const amounts=new Map<string,number>([[row,quantity]]);
  for(const addon of addons){
    const node=hierarchy.rows.get(addon.row);
    if(!node)throw Error('A selected add-on is no longer available. Reopen the picker.');
    if(amounts.has(addon.row))throw Error('Select each recipe or add-on only once.');
    let parent=node.parent;
    while(parent&&parent!==row)parent=hierarchy.rows.get(parent)?.parent;
    if(parent!==row)throw Error('A selected add-on no longer belongs to this recipe. Reopen the picker.');
    amounts.set(addon.row,addon.quantity);
  }
  for(const amount of amounts.values())if(!Number.isFinite(amount)||amount<=0)
    throw Error('Use a positive finite serving quantity for each selected recipe and add-on.');
  return[root,...[...hierarchy.rows.values()].filter(node=>node!==root&&amounts.has(node.row))]
    .map(node=>({choice:node.choice,quantity:amounts.get(node.row)!}));
}
