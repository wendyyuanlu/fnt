import {compile,displayFormula,Engine,type Ast} from './formula';
import {allSheets,allTables,clone,fault,getCell,isFault,key,mapAst,type Cell,type Scalar,type Workbook} from './model';

export interface MealFormulaFields {
  table:string;
  meal:string;
  portions:string;
  ingredient:string;
  amount:string;
  marker:string;
  nutrients:readonly string[];
  source:{table:string;label:string;nutrients:readonly string[]};
}
export interface MealFormulaUpdate {
  book:Workbook;
  changed:{row:string;column:string;active:boolean;retained:boolean}[];
  legacyBlankHeaders:string[];
  sectionRows:string[];
  preservedCustomMarkers:string[];
}
const call=(name:string,...args:Ast[]):Ast=>({kind:'call',name,args});
const literal=(value:Scalar):Ast=>({kind:'literal',value});
const fingerprint=(ast:Ast)=>JSON.stringify(ast,(name,value)=>name==='implicit'?undefined:value);
const sameRowField=(ast:Ast|undefined,table:string,column:string):boolean=>
  ast?.kind==='structured'&&ast.table===table&&ast.mode==='row'&&ast.columns.length===1&&ast.columns[0]===column;
function legacyMarker(ast:Ast|undefined,fields:MealFormulaFields):boolean {
  return ast?.kind==='binary'&&ast.op==='<>'&&(
    sameRowField(ast.left,fields.table,fields.meal)&&ast.right.kind==='literal'&&ast.right.value===''||
    sameRowField(ast.right,fields.table,fields.meal)&&ast.left.kind==='literal'&&ast.left.value===''
  );
}
function guardYield(ast:Ast|undefined,fields:MealFormulaFields,expected:ReadonlySet<string>,cache:WeakMap<Ast,Ast>,legacyAnchor?:Ast):Ast|undefined {
  if(ast&&cache.has(ast))return cache.get(ast)!;
  if(ast?.kind!=='call'||ast.name!=='IF'||!sameRowField(ast.args[0],fields.table,fields.marker)||
    ast.args[1]?.kind!=='call'||ast.args[1].name!=='LET'||!expected.has(fingerprint(ast))){
    if(ast)cache.set(ast,ast);
    return ast;
  }
  const portions:Ast={kind:'structured',table:fields.table,columns:[fields.portions],mode:'row'};
  const blank:Ast={kind:'binary',op:'=',left:portions,right:literal('')};
  const positive:Ast={kind:'binary',op:'>',left:portions,right:literal(0)};
  const valid=call('OR',blank,call('AND',call('ISNUMBER',portions),positive));
  const invalid:Ast={kind:'error',value:fault('#VALUE!','Recipe Portions must be a positive number.')};
  const sum=ast.args[1].args.at(-1);
  if(sum?.kind!=='binary'||sum.op!=='/'||sum.left.kind!=='call'||sum.left.name!=='SUM')return ast;
  const range=sum.left.args[0];
  if(range?.kind!=='range'||range.start.kind!=='call'||range.start.name!=='INDEX')return ast;
  const nutrient=range.start.args[0];
  if(nutrient?.kind!=='structured'||nutrient.table!==fields.table||nutrient.mode!=='data')return ast;
  let header:Ast={...sum,left:call('SUM',call('RECIPECONTENTS',nutrient,{kind:'structured',table:fields.table,columns:[fields.marker],mode:'data'}))};
  if(legacyAnchor){
    const here:Ast={kind:'binary',op:'=',left:call('ROW'),right:call('ROW',legacyAnchor)};
    header=call('IF',call('AND',call('IFERROR',here,literal(false)),blank),ast.args[1],header);
  }
  const updated:Ast={...ast,args:[ast.args[0],call('IF',valid,header,invalid),...ast.args.slice(2)]};
  cache.set(ast,updated);return updated;
}

export function updateMealFormulas(original:Workbook,fields:MealFormulaFields):MealFormulaUpdate {
  const table=allTables(original).find(table=>table.id===fields.table);
  if(!table)throw Error('The explicitly selected Meals table no longer exists.');
  const sheet=allSheets(original).find(sheet=>sheet.id===table.sheet);
  if(!sheet)throw Error('The selected Meals sheet no longer exists.');
  const ids=[fields.meal,fields.portions,fields.ingredient,fields.amount,fields.marker,...fields.nutrients];
  if(fields.nutrients.length!==6||new Set(ids).size!==11)throw Error('Select distinct Meal, Portions, Ingredient, Amount (g), isMeal and six nutrient fields.');
  const columns=new Map(table.columns.map(field=>[field.id,field.column]));
  if(ids.some(id=>!columns.has(id)))throw Error('An explicitly selected Meals field no longer exists.');
  if(new Set(ids.map(id=>columns.get(id))).size!==ids.length)throw Error('Selected Meals fields must use distinct physical columns.');
  const source=allTables(original).find(table=>table.id===fields.source.table);
  const sourceIds=[fields.source.label,...fields.source.nutrients];
  if(!source||source.id===table.id||fields.source.nutrients.length!==6||new Set(sourceIds).size!==7||
    sourceIds.some(id=>!source.columns.some(column=>column.id===id)))
    throw Error('The explicitly selected Ingredient lookup fields are missing or aliased.');
  if(!table.rows.length)throw Error('The selected Meals table has no records.');
  const own=(id:string):Ast=>({kind:'structured',table:table.id,columns:[id],mode:'row'});
  const meal=displayFormula(own(fields.meal),original).slice(1),portions=displayFormula(own(fields.portions),original).slice(1);
  const ingredient=displayFormula(own(fields.ingredient),original).slice(1),amount=displayFormula(own(fields.amount),original).slice(1);
  const markerColumn=columns.get(fields.marker)!;
  const normal=compile(`=IF(${meal}="",FALSE,IF(${ingredient}<>"",FALSE,IFERROR(${portions}<>"",TRUE)))`,
    original,sheet.id,table.rows[0],markerColumn);
  const previous=compile(`=IF(${meal}="",FALSE,IFERROR(${portions}<>"",TRUE))`,
    original,sheet.id,table.rows[0],markerColumn);
  const previousFingerprint=fingerprint(previous);
  const reader=new Engine(original),legacyBlankHeaders:string[]=[],sectionRows:string[]=[],preservedCustomMarkers:string[]=[];
  const pending=new Map<string,Cell>(),changed:MealFormulaUpdate['changed']=[];
  const data=(table:string,id:string)=>displayFormula({kind:'structured',table,columns:[id],mode:'data'},original).slice(1);
  const mealData=data(table.id,fields.meal),markerData=data(table.id,fields.marker);
  const guards=fields.nutrients.map((id,index)=>{
    const nutrient=data(table.id,id);
    const factory=compile(`=IF(${displayFormula(own(fields.marker),original).slice(1)},LET(r,ROW()-ROW(INDEX(${mealData},1,1))+1,nextMealRel,XMATCH(TRUE,INDEX(${markerData},r+1):INDEX(${markerData},ROWS(${markerData})),0),endRow,IF(ISNUMBER(nextMealRel),r+nextMealRel-1,ROWS(${markerData})),SUM(INDEX(${nutrient},r+1):INDEX(${nutrient},endRow))/${portions}),${amount}*XLOOKUP(${ingredient},${data(source.id,fields.source.label)},${data(source.id,fields.source.nutrients[index])},0))`,
      original,sheet.id,table.rows[0],columns.get(id)!);
    const excel=mapAst(factory,node=>node.kind==='variable'?{...node,name:`_XLPM.${node.name}`}:node);
    return{id,expected:new Set([fingerprint(factory),fingerprint(excel)]),cache:new WeakMap<Ast,Ast>()};
  });
  for(const row of table.rows){
    const column=markerColumn,cell=getCell(sheet,row,column);
    const legacy=legacyMarker(cell.formula,fields);
    if(!legacy&&(!cell.formula||fingerprint(cell.formula)!==previousFingerprint)){
      preservedCustomMarkers.push(row);continue;
    }
    const name=reader.cell(sheet.id,row,columns.get(fields.meal)!);
    if(Array.isArray(name)||isFault(name))
      throw Error('Resolve the selected Meal name error before preparing a formula migration.');
    const named=name!==null&&name!=='';
    let formula=normal;
    if(named){
      const ingredientValue=reader.cell(sheet.id,row,columns.get(fields.ingredient)!);
      if(Array.isArray(ingredientValue)||isFault(ingredientValue))throw Error('Resolve the named row Ingredient reference before migrating.');
      const hasIngredient=ingredientValue!==null&&ingredientValue!=='';
      if(hasIngredient)sectionRows.push(row);
      else if(legacy){
        const yieldValue=reader.cell(sheet.id,row,columns.get(fields.portions)!);
        if(yieldValue===null||yieldValue===''){
          legacyBlankHeaders.push(row);
          const anchor:Ast={kind:'ref',sheet:sheet.id,row,column:columns.get(fields.meal)!,absRow:true,absCol:true};
          const here:Ast={kind:'binary',op:'=',left:call('ROW'),right:call('ROW',anchor)};
          const blankPortions:Ast={kind:'binary',op:'=',left:own(fields.portions),right:literal('')};
          const blankIngredient:Ast={kind:'binary',op:'=',left:own(fields.ingredient),right:literal('')};
          const unchanged=call('AND',call('IFERROR',here,literal(false)),call('IFERROR',call('AND',blankPortions,blankIngredient),literal(false)));
          formula=call('IF',unchanged,cell.formula!,normal);
        }
      }
    }
    pending.set(key(row,column),{...cell,formula,original:displayFormula(formula,original)});
    changed.push({row,column,active:true,retained:false});
  }
  const legacyRows=new Set(legacyBlankHeaders);
  for(const row of table.rows)for(const {id,expected,cache}of guards){
    const column=columns.get(id)!,cell=getCell(sheet,row,column);
    const anchor:Ast|undefined=legacyRows.has(row)?{kind:'ref',sheet:sheet.id,row,column:columns.get(fields.meal)!,absRow:true,absCol:true}:undefined;
    const context=anchor?new WeakMap<Ast,Ast>():cache;
    const formula=guardYield(cell.formula,fields,expected,context,anchor),calculation=guardYield(cell.calculation,fields,expected,context,anchor);
    if(formula===cell.formula&&calculation===cell.calculation)continue;
    const next={...cell};
    if(formula!==cell.formula){next.formula=formula;next.original=displayFormula(formula!,original);}
    if(calculation!==cell.calculation)next.calculation=calculation;
    pending.set(key(row,column),next);changed.push({row,column,active:formula!==cell.formula,retained:calculation!==cell.calculation});
  }
  const others=allTables(original).filter(candidate=>candidate.sheet===sheet.id&&candidate.id!==table.id);
  for(const change of changed)if(others.some(other=>other.header===change.row&&other.columns.some(field=>field.column===change.column)))
    throw Error('A Meals formula destination overlaps another table header. No data was changed.');
  const book=clone(original),destination=allSheets(book).find(candidate=>candidate.id===sheet.id)!;
  for(const [address,cell]of clone([...pending]))destination.cells[address]=cell;
  if(changed.length)book.revision++;
  return{book,changed,legacyBlankHeaders,sectionRows,preservedCustomMarkers};
}
