import {Engine,scalar,type Ast} from './formula';
import {addRow,fault,getCell,isFault,key,setInput,type Workbook} from './model';
import {nutrients} from './nutrition-values';
import {meals,relationshipState} from './ingredient-relationships';
import {recipeGroupIndex} from './recipe-groups';

export interface MealIngredientLink{meal:string;ingredient:string}
export function mealIngredientSource(book:Workbook,row:string,engine=new Engine(book)){
  const c=meals(book),label=c.table.columns.find(column=>column.name==='Meal')!.column;
  const marker=c.table.columns.find(column=>column.name==='isMeal')?.column;
  const read=(id:string,column:string)=>scalar(engine.cell(c.sheet.id,id,column));
  const header=(id:string)=>String(read(id,label)??'').trim()!==''||!!marker&&read(id,marker)===true;
  const members=new Set(c.table.rows),ordered=c.sheet.rows.filter(item=>members.has(item.id)).map(item=>item.id);
  let at=ordered.indexOf(row);
  if(at<0)throw Error('Select a row in the Meals table.');
  while(at>=0&&!header(ordered[at]))at--;
  if(at<0)throw Error('Select a named meal first.');
  const meal=ordered[at],name=String(read(meal,label)??'').trim();
  if(!name)throw Error('Give the source meal a name first.');
  const native=!!marker&&read(meal,marker)===true;
  let end=at+1;while(end<ordered.length&&!header(ordered[end]))end++;
  const records=native?recipeGroupIndex(c.sheet,c.table,new Set(c.table.rows.filter(row=>read(row,marker!)===true))).get(meal)!.ingredients:ordered.slice(at,end);
  const rows=records.filter(id=>String(read(id,c.target.get('food')!)??'').trim()!=='');
  return{...c,meal,name,rows,native};
}
export function selectedMealIngredient(book:Workbook,sheet:string,row:string):string|undefined{
  const c=meals(book);
  if(sheet===c.source.id)return book.ingredientRelationships?.mealIngredients?.find(link=>link.ingredient===row)?.meal;
  if(sheet!==c.sheet.id||!c.table.rows.includes(row))return;
  const label=c.table.columns.find(column=>column.name==='Meal')!.column,engine=new Engine(book);
  const members=new Set(c.table.rows),ordered=c.sheet.rows.filter(item=>members.has(item.id)).map(item=>item.id);
  for(let at=ordered.indexOf(row);at>=0;at--){
    const value=scalar(engine.cell(c.sheet.id,ordered[at],label));
    if(typeof value==='string'&&value.trim())return ordered[at];
  }
}
export function mealIngredientTotals(book:Workbook,meal:string,engine=new Engine(book)){
  const c=mealIngredientSource(book,meal,engine);
  if(!c.rows.length)throw Error('Add ingredients to this meal first.');
  const portions=c.table.columns.find(column=>column.name==='Portions')!.column;
  const yieldValue=c.native?scalar(engine.cell(c.sheet.id,c.meal,portions)):1;
  if(typeof yieldValue!=='number'||!Number.isFinite(yieldValue)||yieldValue<=0)throw Error('Recipe Portions must be a positive number.');
  return new Map(nutrients.map(field=>{
    let total=0;
    for(const row of c.rows){
      const value=scalar(engine.cell(c.sheet.id,row,c.target.get(field)!));
      if(typeof value!=='number'||!Number.isFinite(value))throw Error(`Fix ${field} in the source meal before creating a linked ingredient.`);
      total+=value;
    }
    if(c.native){
      const value=scalar(engine.cell(c.sheet.id,c.meal,c.target.get(field)!));
      if(typeof value!=='number'||!Number.isFinite(value)||value<0)throw Error(`Fix the source meal’s ${field} formula before linking it.`);
      total=value*yieldValue;
    }
    if(!Number.isFinite(total)||total<0)throw Error(`Fix the source meal’s ${field} total before linking it.`);
    return[field,total] as const;
  }));
}
export function saveMealIngredient(book:Workbook,meal:string,name:string,amount:number):string{
  if(!name.trim())throw Error('Enter an ingredient name.');
  if(!Number.isFinite(amount)||amount<=0)throw Error('Enter a positive amount in grams for the whole prepared meal.');
  const engine=new Engine(book),c=mealIngredientSource(book,meal,engine);mealIngredientTotals(book,meal,engine);
  const existing=book.ingredientRelationships?.mealIngredients?.find(link=>link.meal===meal&&c.ingredients.rows.includes(link.ingredient));
  if(c.ingredients.rows.some(row=>row!==existing?.ingredient&&String(scalar(engine.cell(c.source.id,row,c.origin.get('food')!))??'').trim().toLowerCase()===name.trim().toLowerCase()))throw Error('An ingredient with this name already exists. Use a different name.');
  const row=existing?.ingredient??addRow(book,c.source,Math.max(...c.ingredients.rows.map(row=>c.source.rows.findIndex(item=>item.id===row)))+1,c.ingredients).id;
  setInput(book,c.source,row,c.origin.get('food')!,name.trim());
  setInput(book,c.source,row,c.origin.get('weight')!,String(amount));
  setInput(book,c.source,row,c.origin.get('amount')!,String(amount));
  setInput(book,c.source,row,c.origin.get('unit')!,'g');
  const state=relationshipState(book);
  if(!existing)state.mealIngredients.push({meal,ingredient:row});
  refreshMealIngredients(book);
  return row;
}
export function unlinkMealIngredient(book:Workbook,ingredient:string):void{
  const links=book.ingredientRelationships?.mealIngredients;
  if(!links?.some(link=>link.ingredient===ingredient))throw Error('This ingredient is no longer linked to a meal.');
  const c=meals(book),engine=new Engine(book);
  const values=nutrients.map(field=>({column:c.origin.get(field)!,value:scalar(engine.cell(c.source.id,ingredient,c.origin.get(field)!))}));
  for(const {column,value} of values){
    const {formula,calculation,...cell}=getCell(c.source,ingredient,column);
    c.source.cells[key(ingredient,column)]={...cell,value};
  }
  book.ingredientRelationships!.mealIngredients=links.filter(link=>link.ingredient!==ingredient);
}
export function refreshMealIngredients(book:Workbook,before?:Workbook):void{
  const links=book.ingredientRelationships?.mealIngredients;if(!links?.length)return;
  const c=meals(book);
  book.ingredientRelationships!.mealIngredients=links.filter(link=>c.ingredients.rows.includes(link.ingredient));
  const active=book.ingredientRelationships!.mealIngredients,checked=new Set<string>(),sourceEngine=new Engine(book);
  const activeIngredients=new Map(active.map(link=>[link.ingredient,link])),previousIngredients=new Map(before?.ingredientRelationships?.mealIngredients.map(link=>[link.ingredient,link])??[]);
  const old=before?meals(before):undefined,members=new Set(c.table.rows);
  const visit=(meal:string,path:Set<string>):void=>{
    if(path.has(meal))throw Error('A meal cannot contain its own linked ingredient, directly or through another meal.');
    if(checked.has(meal)||!members.has(meal))return;
    const label=c.table.columns.find(column=>column.name==='Meal')!.column;
    if(!String(scalar(sourceEngine.cell(c.sheet.id,meal,label))??'').trim())return;
    const next=new Set(path).add(meal);
    for(const row of mealIngredientSource(book,meal,sourceEngine).rows){
      const binding=getCell(c.sheet,row,c.target.get('food')!).binding;
      const dependency=binding?.table===c.ingredients.id?activeIngredients.get(binding.row):undefined;
      if(dependency)visit(dependency.meal,next);
    }
    checked.add(meal);
  };
  for(const link of active)visit(link.meal,new Set());
  for(const link of book.ingredientRelationships!.mealIngredients){
    const prior=previousIngredients.get(link.ingredient),previous=prior?.meal===link.meal?prior:undefined;
    if(previous&&old)for(const field of nutrients){
      const column=c.origin.get(field)!;
      if(JSON.stringify(getCell(old.source,link.ingredient,old.origin.get(field)!))!==JSON.stringify(getCell(c.source,link.ingredient,column)))throw Error('This ingredient’s nutrition is linked. Edit the source meal to update its macros; its amount remains editable.');
    }
    let rows:string[]=[],reason='',native=false;
    if(!members.has(link.meal))reason='The linked source meal was deleted. Undo the deletion to restore its nutrition.';
    else{
      const label=c.table.columns.find(column=>column.name==='Meal')!.column;
      const name=scalar(sourceEngine.cell(c.sheet.id,link.meal,label));
      if(typeof name!=='string'||!name.trim())reason='The linked source meal needs its name restored.';
      else{
        const source=mealIngredientSource(book,link.meal,sourceEngine);rows=source.rows;native=source.native;
      }
    }
    for(const field of nutrients){
      const unavailable:Ast={kind:'error',value:fault('#REF!',reason||'The source meal has missing or invalid nutrition. Restore finite ingredient values and nonnegative totals.')};
      const ref=(row:string):Ast=>({kind:'ref',sheet:c.sheet.id,row,column:c.target.get(field)!,absRow:true,absCol:true,explicit:true});
      const finite=(value:Ast):Ast=>({kind:'call',name:'IF',args:[
        {kind:'call',name:'ISNUMBER',args:[value]},
        {kind:'call',name:'IFERROR',args:[
          {kind:'binary',op:'<=',left:{kind:'call',name:'ABS',args:[value]},right:{kind:'literal',value:Number.MAX_VALUE}},
          {kind:'literal',value:false},
        ]},
        {kind:'literal',value:false},
      ]});
      const valid=(value:Ast):Ast=>({kind:'call',name:'IF',args:[
        finite(value),{kind:'binary',op:'>=',left:value,right:{kind:'literal',value:0}},{kind:'literal',value:false},
      ]});
      const terms=rows.map(row=>({kind:'call',name:'IF',args:[finite(ref(row)),ref(row),unavailable]} as Ast));
      const portions:Ast={kind:'ref',sheet:c.sheet.id,row:link.meal,column:c.table.columns.find(column=>column.name==='Portions')!.column,absRow:true,absCol:true,explicit:true};
      const total:Ast=native?{kind:'binary',op:'*',left:ref(link.meal),right:portions}:{kind:'call',name:'SUM',args:terms};
      const totalValue:Ast={kind:'variable',name:'MEALTOTAL'};
      const validRows:Ast={kind:'call',name:'AND',args:[...rows.map(row=>finite(ref(row))),valid(totalValue)]};
      const validYield:Ast={kind:'call',name:'IF',args:[
        finite(portions),
        {kind:'binary',op:'>',left:portions,right:{kind:'literal',value:0}},
        {kind:'literal',value:false},
      ]};
      const invalidYield:Ast={kind:'error',value:fault('#REF!','The source meal needs positive numeric Portions. Restore its recipe yield.')};
      const result:Ast=native?{kind:'call',name:'IF',args:[
        validYield,{kind:'call',name:'IF',args:[validRows,totalValue,unavailable]},invalidYield,
      ]}:{kind:'call',name:'IF',args:[valid(totalValue),totalValue,unavailable]};
      const formula:Ast=reason||!terms.length?unavailable:{kind:'call',name:'LET',args:[totalValue,total,result]};
      const column=c.origin.get(field)!;
      c.source.cells[key(link.ingredient,column)]={...getCell(c.source,link.ingredient,column),formula,value:undefined,calculation:undefined,original:undefined,format:{...getCell(c.source,link.ingredient,column).format,number:'0.00'}};
    }
    const weight=getCell(c.source,link.ingredient,c.origin.get('weight')!);
    const amount=getCell(c.source,link.ingredient,c.origin.get('amount')!);
    const changedAmount=!!previous&&!!old&&JSON.stringify(getCell(old.source,link.ingredient,old.origin.get('amount')!))!==JSON.stringify(amount);
    const changedWeight=!!previous&&!!old&&JSON.stringify(getCell(old.source,link.ingredient,old.origin.get('weight')!))!==JSON.stringify(weight);
    const chosen=changedAmount&&!changedWeight?amount:weight;
    if(chosen.formula||typeof chosen.value!=='number'||!Number.isFinite(chosen.value)||chosen.value<=0)throw Error('A linked meal ingredient needs a positive manually entered amount in grams.');
    if(getCell(c.source,link.ingredient,c.origin.get('unit')!).value!=='g')throw Error('The linked meal amount is measured in grams. Edit its amount, not the unit.');
    for(const field of ['weight','amount'])setInput(book,c.source,link.ingredient,c.origin.get(field)!,String(chosen.value));
  }
  const engine=new Engine(book);
  for(const link of book.ingredientRelationships!.mealIngredients)for(const field of nutrients){
    const value=scalar(engine.cell(c.source.id,link.ingredient,c.origin.get(field)!));
    if(isFault(value)&&value.error==='#CYCLE!')throw Error('A meal cannot contain its own linked ingredient, directly or through another meal.');
  }
}
