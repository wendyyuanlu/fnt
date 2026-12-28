import type {Ast} from './formula';
import {nutrients,type Nutrient} from './food-capture';
import {mapMealFields,mealFields,type MealField} from './meal-fields';
import {allSheets,allTables,fault,getCell,type Sheet,type Table,type TableRowInheritanceContext,type Workbook} from './model';

interface CalculationAddress{sheet:string;row:string;fields:ReadonlyMap<string,string>}
export function ingredientConsumptionOwner(target:Omit<CalculationAddress,'row'>,source:Omit<CalculationAddress,'row'>,contains:(row:string)=>boolean){
  // Mutation-scoped caches assume immutable AST nodes.
  const sourceColumns=new Set(source.fields.values());
  const targetColumns=new Set(['weight','amount','unit'].flatMap(field=>target.fields.get(field)??[]));
  const recipes=new Map<string,{generated:ReturnType<typeof ingredientConsumptionCalculations>;serialized:Map<Nutrient|'weight',string>}>();
  const references=new WeakMap<Ast,{sources:Set<string>;targets:Set<string>}>(),serialized=new WeakMap<Ast,string>(),proofs=new WeakMap<Ast,Set<string>>();
  const referenceRows=(ast:Ast)=>{
    const saved=references.get(ast);if(saved)return saved;
    const found={sources:new Set<string>(),targets:new Set<string>()};
    const visit=(node:Ast):void=>{
      if(node.kind==='ref'){
        if(node.sheet===source.sheet&&sourceColumns.has(node.column))found.sources.add(node.row);
        if(node.sheet===target.sheet&&targetColumns.has(node.column))found.targets.add(node.row);
      }else if(node.kind==='call')node.args.forEach(visit);
      else if(node.kind==='binary'){visit(node.left);visit(node.right);}
    };
    visit(ast);references.set(ast,found);return found;
  };
  const recipe=(row:string,sourceRow:string)=>{
    const id=`${row}:${sourceRow}`,saved=recipes.get(id);if(saved)return saved;
    if(!contains(sourceRow))return;
    const generated={generated:ingredientConsumptionCalculations({...target,row},{...source,row:sourceRow}),serialized:new Map<Nutrient|'weight',string>()};
    recipes.set(id,generated);return generated;
  };
  const owns=(ast:Ast|undefined,row:string,field:Nutrient|'weight',hint?:string):boolean=>{
      if(ast?.kind!=='call'||ast.name!=='IF'||ast.args.length!==3)return false;
      const proof=`${row}:${field}`;if(proofs.get(ast)?.has(proof))return true;
      const candidates=referenceRows(ast).sources;
      const rows=[...candidates];if(hint&&!candidates.has(hint))rows.push(hint);
      for(const sourceRow of rows){
        const expected=recipe(row,sourceRow);if(!expected)continue;
        let actual=serialized.get(ast);
        if(actual===undefined){actual=JSON.stringify(ast);serialized.set(ast,actual);}
        let text=expected.serialized.get(field);
        if(text===undefined){
          const formula=field==='weight'?expected.generated.weight:expected.generated.nutrition.get(field);
          if(!formula)throw Error('Missing generated Ingredient calculation.');
          text=JSON.stringify(formula);expected.serialized.set(field,text);
        }
        if(actual===text){
          let known=proofs.get(ast);if(!known)proofs.set(ast,known=new Set());
          known.add(proof);return true;
        }
      }
      return false;
  };
  return{
    calculations:(row:string,sourceRow:string)=>recipe(row,sourceRow)?.generated,
    owns,
    ownsInherited:(ast:Ast|undefined,row:string,field:Nutrient|'weight',hint?:string):boolean=>{
      if(owns(ast,row,field,hint))return true;
      if(ast?.kind!=='call'||ast.name!=='IF'||ast.args.length!==3)return false;
      // Older inherited recipes can still point at an earlier target row.
      return [...referenceRows(ast).targets].some(targetRow=>targetRow!==row&&owns(ast,targetRow,field,hint));
    },
  };
}
export function ingredientConsumptionInheritance(book:Workbook,sheet:Sheet,table:Table):NonNullable<TableRowInheritanceContext['acceptCalculation']>{
  const saved=sheet.mealLog?.table===table.id?sheet.mealLog:undefined;
  const targetIds={...mapMealFields(table),...(sheet.dayLogging?.table===table.id&&sheet.dayLogging.food?{food:sheet.dayLogging.food}:{}),...saved?.fields};
  const fields=(owner:Table,ids:Partial<Record<MealField,string>>)=>new Map(mealFields.flatMap(field=>{
    const column=owner.columns.find(column=>column.id===ids[field]);return column?[[field,column.column] as const]:[];
  }));
  const tables=allTables(book),sheets=allSheets(book),targetFields=fields(table,targetIds);
  const configurations=saved?.ingredients?[saved.ingredients]:[...(book.foodCapture?.ingredientMappings??[])];
  const named=tables.find(table=>table.name.toLowerCase()==='ingredients');
  if(!saved?.ingredients&&named&&!configurations.some(config=>config.table===named.id))configurations.push({table:named.id,fields:mapMealFields(named,true)});
  const sources=configurations.flatMap(config=>{
    const ingredients=tables.find(table=>table.id===config.table),origin=sheets.find(sheet=>sheet.id===ingredients?.sheet);
    if(!ingredients||!origin)return[];
    const sourceIds={...mapMealFields(ingredients,true),...config.fields};
    return[{table:ingredients.id,food:sourceIds.food,owner:ingredientConsumptionOwner(
      {sheet:sheet.id,fields:targetFields},{sheet:origin.id,fields:fields(ingredients,sourceIds)},row=>ingredients.rows.includes(row),
    )}];
  });
  if(!sources.length)return()=>true;
  const byColumn=new Map<string,Nutrient|'weight'>();
  for(const field of ['weight',...nutrients] as const){const column=targetFields.get(field);if(column)byColumn.set(column,field);}
  return(ast,donor,column)=>{
    const field=byColumn.get(column);if(!field)return true;
    const food=targetFields.get('food'),binding=food?getCell(sheet,donor,food).binding:undefined;
    const linked=sources.find(source=>binding?.table===source.table&&binding.column===source.food);
    if(linked?.owner.ownsInherited(ast,donor,field,binding?.row))return false;
    return !sources.some(source=>source!==linked&&source.owner.ownsInherited(ast,donor,field));
  };
}
export function ingredientConsumptionCalculations(target:CalculationAddress,source:CalculationAddress):{weight:Ast;nutrition:Map<Nutrient,Ast>}{
  const ref=(address:CalculationAddress,column:string):Ast=>({kind:'ref',sheet:address.sheet,row:address.row,column,absRow:true,absCol:true});
  const literal=(value:string|number):Ast=>({kind:'literal',value});
  const binary=(op:string,left:Ast,right:Ast):Ast=>({kind:'binary',op,left,right});
  const call=(name:string,...args:Ast[]):Ast=>({kind:'call',name,args});
  const choose=(test:Ast,yes:Ast,no:Ast)=>call('IF',test,yes,no);
  const positive=(value:Ast)=>binary('>',value,literal(0));
  const present=(value:Ast)=>binary('<>',value,literal(''));
  const field=(address:CalculationAddress,name:MealField,empty:string|number='')=>{
    const column=address.fields.get(name);return column?ref(address,column):literal(empty);
  };
  const weight=field(target,'weight'),amount=field(target,'amount'),unit=field(target,'unit');
  const referenceWeight=field(source,'weight',0),referenceAmount=field(source,'amount',0),referenceUnit=field(source,'unit');
  const unitFactor=(from:Ast,to:Ast)=>call('UNITFACTOR',from,to);
  const ratio=(numerator:Ast,denominator:Ast)=>binary('/',numerator,denominator);
  const product=(left:Ast,right:Ast)=>binary('*',left,right);
  const amountRatio=ratio(product(amount,unitFactor(unit,referenceUnit)),referenceAmount);
  const amountGrams=choose(
    call('AND',positive(referenceWeight),positive(referenceAmount),present(referenceUnit)),
    product(amountRatio,referenceWeight),
    call('IFERROR',product(amount,unitFactor(unit,literal('g'))),literal('')),
  );
  const factor=choose(present(weight),
    choose(positive(referenceWeight),ratio(weight,referenceWeight),ratio(product(weight,unitFactor(literal('g'),referenceUnit)),referenceAmount)),
    choose(positive(referenceAmount),amountRatio,ratio(product(amount,unitFactor(unit,literal('g'))),referenceWeight)),
  );
  const hasQuantity=call('OR',present(weight),present(amount));
  const unavailable:Ast={kind:'error',value:fault('#VALUE!','Enter known nutrition and a compatible consumed portion before recalculating.')};
  const nutrition=new Map(nutrients.map(nutrient=>{
    const column=source.fields.get(nutrient),value:Ast=column?ref(source,column):{kind:'error',value:fault('#REF!',`Restore the Ingredient ${nutrient} mapping before recalculating.`)};
    return[nutrient,choose(call('AND',hasQuantity,present(value)),product(value,factor),unavailable)] as const;
  }));
  return{weight:choose(present(amount),amountGrams,literal('')),nutrition};
}
