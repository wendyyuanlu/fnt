import {Engine,scalar,type Ast} from './formula';
import {fault,getCell,key,type Workbook} from './model';
import {balancingSalt,meals} from './marinade';
import {ingredientConsumptionCalculations} from './ingredient-calculation';
import {mealIngredientSource} from './meal-ingredient';

export interface IngredientAmountLink{row:string;base:string;ratio?:number;quantity?:{ratio:number;converted:boolean}}
export function ingredientRows(book:Workbook):string[]{
  const c=meals(book),engine=new Engine(book);
  return c.table.rows.filter(row=>getCell(c.sheet,row,c.target.get('food')!).binding?.table===c.ingredients.id&&
    scalar(engine.cell(c.sheet.id,row,c.table.columns.find(column=>column.name==='isMeal')!.column))!==true);
}
export function ingredientName(book:Workbook,row:string):string{
  const c=meals(book);
  return String(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('food')!))??'');
}
export function ingredientLinkCandidates(book:Workbook,selected:readonly string[]):string[]{
  const c=meals(book),all=ingredientRows(book),chosen=selected.filter(row=>all.includes(row));
  if(!chosen.length)return[];
  const engine=new Engine(book),meal=c.table.columns.find(column=>column.name==='Meal')!.column;
  const group=c.sheet.groups.filter(group=>group.axis==='row'&&group.kind==='summary'&&group.members.includes(chosen[0])&&
    String(scalar(engine.cell(c.sheet.id,group.members[0],meal))??'').trim()).sort((a,b)=>a.members.length-b.members.length)[0];
  const above=mealIngredientSource(book,chosen[0]);
  const members=new Set(group?group.members:above.rows);
  return chosen.length>1?[...chosen,...all.filter(row=>members.has(row)&&!chosen.includes(row))]:
    all.filter(row=>members.has(row)||chosen.includes(row));
}
export function saveIngredientLinks(book:Workbook,base:string,targets:readonly IngredientAmountLink[],selected:readonly string[]=targets.map(target=>target.row)):void{
  const rows=ingredientRows(book),c=meals(book),engine=new Engine(book);
  if(!rows.includes(base))throw Error('Choose a base ingredient.');
  const candidates=ingredientLinkCandidates(book,selected);
  if(!candidates.includes(base))throw Error('Choose a base from this meal or the selected ingredients.');
  const grams=scalar(engine.cell(c.sheet.id,base,c.target.get('weight')!));
  if(!targets.length)throw Error('Choose an ingredient to link.');
  const links=(book.marinade?.ingredientLinks??[]).filter(link=>!targets.some(target=>target.row===link.row));
  for(const target of targets){
    if(!rows.includes(target.row)||target.row===base)throw Error('An ingredient cannot link to itself.');
    if(target.ratio!==undefined&&(!Number.isFinite(target.ratio)||target.ratio<0))throw Error(`Invalid link amount for ${ingredientName(book,target.row)}.`);
    if(book.marinade?.links.some(link=>Object.values(link.rows).includes(target.row)))throw Error('Uncheck Linked in the marinade before changing this seasoning’s link.');
    const amountCell=getCell(c.sheet,target.row,c.target.get('amount')!),weightCell=getCell(c.sheet,target.row,c.target.get('weight')!);
    const amount=scalar(engine.cell(c.sheet.id,target.row,c.target.get('amount')!)),weight=scalar(engine.cell(c.sheet.id,target.row,c.target.get('weight')!));
    const prior=book.marinade?.ingredientLinks?.find(link=>link.row===target.row);
    let quantity=prior?.quantity;
    if(quantity&&prior?.ratio!==undefined&&prior.ratio>0&&target.ratio!==undefined)quantity={...quantity,ratio:quantity.ratio*target.ratio/prior.ratio};
    else if(target.ratio!==undefined&&typeof amount==='number'&&amount>=0&&typeof weight==='number'&&weight>0&&
      (prior?.quantity||!amountCell.formula))quantity={ratio:target.ratio*amount/weight,converted:!!weightCell.formula||typeof weightCell.value!=='number'};
    else if(typeof amount==='number'&&Number.isFinite(amount)&&amount>=0&&typeof grams==='number'&&Number.isFinite(grams)&&grams>0&&
      (prior?.quantity||!amountCell.formula))quantity={ratio:amount/grams,converted:!!weightCell.formula||typeof weightCell.value!=='number'};
    links.push({row:target.row,base,ratio:target.ratio,...(quantity?{quantity}: {})});
  }
  for(const link of links){
    const seen=new Set([link.row]);let current=link.base;
    while(current){if(seen.has(current))throw Error('This would create a circular ingredient link.');seen.add(current);current=links.find(item=>item.row===current)?.base??'';}
  }
  book.marinade??={links:[]};book.marinade.ingredientLinks=links;
  refreshIngredientLinks(book);
}
export function unlinkIngredients(book:Workbook,rows:readonly string[]):void{
  const c=meals(book),engine=new Engine(book);
  const removed=(book.marinade?.ingredientLinks??[]).filter(link=>rows.includes(link.row));
  const values=removed.flatMap(link=>['weight',...(link.quantity?['amount']:[])].map(field=>({row:link.row,column:c.target.get(field)!,value:scalar(engine.cell(c.sheet.id,link.row,c.target.get(field)!)),converted:field==='weight'&&link.quantity?.converted})));
  if(book.marinade)book.marinade.ingredientLinks=book.marinade.ingredientLinks?.filter(link=>!rows.includes(link.row));
  for(const item of values)if(!item.converted)c.sheet.cells[key(item.row,item.column)]={value:item.value,format:getCell(c.sheet,item.row,item.column).format};
}
export function unlinkIngredientAmount(book:Workbook,row:string):void{
  if(book.marinade?.ingredientLinks?.some(link=>link.row===row)){unlinkIngredients(book,[row]);return;}
  const link=book.marinade?.links.find(link=>Object.values(link.rows).includes(row));
  const id=link&&Object.keys(link.rows).find(id=>link.rows[id]===row);
  if(!link||!id)throw Error('This ingredient is no longer linked.');
  if(link.sodium&&id===balancingSalt(link)?.id)throw Error('Turn off sodium balancing before unlinking its salt.');
  const c=meals(book),engine=new Engine(book),weight=c.target.get('weight')!,amount=c.target.get('amount')!;
  const grams=scalar(engine.cell(c.sheet.id,row,weight)),quantity=scalar(engine.cell(c.sheet.id,row,amount));
  if(typeof grams!=='number'||!Number.isFinite(grams)||typeof quantity!=='number'||!Number.isFinite(quantity))throw Error('Resolve the linked amounts before unlinking.');
  link.overrides[id]=grams;
  c.sheet.cells[key(row,weight)]={value:grams,format:getCell(c.sheet,row,weight).format};
  c.sheet.cells[key(row,amount)]={value:quantity,format:getCell(c.sheet,row,amount).format};
}
export function breakEditedIngredientLinks(before:Workbook,book:Workbook):void{
  const c=meals(book),old=meals(before);
  const edits=(row:string)=>['weight','amount'].flatMap(field=>{
    const column=c.target.get(field)!,previous=getCell(old.sheet,row,old.target.get(field)!),current=getCell(c.sheet,row,column);
    return JSON.stringify([previous.value,previous.formula])===JSON.stringify([current.value,current.formula])?[]:
      [{column,field,previous:structuredClone(previous),current:structuredClone(current)}];
  });
  for(const link of [...book.marinade?.ingredientLinks??[]]){
    const prior=before.marinade?.ingredientLinks?.find(item=>item.row===link.row);
    if(!prior||JSON.stringify(prior)!==JSON.stringify(link)||!c.table.rows.includes(link.row))continue;
    const changed=edits(link.row);if(!changed.length)continue;
    const engine=new Engine(book);
    const retained=['weight',...(link.quantity?['amount']:[])].filter(field=>
      !changed.some(edit=>edit.field===field)&&!(field==='weight'&&link.quantity?.converted))
      .map(field=>({column:c.target.get(field)!,value:scalar(engine.cell(c.sheet.id,link.row,c.target.get(field)!))}));
    book.marinade!.ingredientLinks=book.marinade!.ingredientLinks!.filter(item=>item.row!==link.row);
    for(const item of retained)c.sheet.cells[key(link.row,item.column)]={value:item.value,format:getCell(c.sheet,link.row,item.column).format};
  }
  for(const link of book.marinade?.links??[]){
    const prior=before.marinade?.links.find(item=>item.parent===link.parent);
    if(!prior||JSON.stringify(prior)!==JSON.stringify(link))continue;
    for(const [id,row]of Object.entries(link.rows)){
      if(!c.table.rows.includes(row))continue;
      const changed=edits(row);if(!changed.length)continue;
      for(const edit of changed)c.sheet.cells[key(row,edit.column)]=edit.previous;
      if(link.sodium&&id===balancingSalt(link)?.id)link.sodium=undefined;
      unlinkIngredientAmount(book,row);
      for(const edit of changed)c.sheet.cells[key(row,edit.column)]=edit.current;
      const engine=new Engine(book),amount=scalar(engine.cell(c.sheet.id,row,c.target.get('amount')!));
      if(changed.some(edit=>edit.field==='amount')&&!changed.some(edit=>edit.field==='weight')&&typeof amount==='number'){
        const recipe=link.recipes.find(recipe=>recipe.id===id)!;
        c.sheet.cells[key(row,c.target.get('weight')!)]={value:amount*recipe.gramsPerUnit,format:getCell(c.sheet,row,c.target.get('weight')!).format};
      }
      const grams=scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('weight')!));
      if(typeof grams!=='number'||!Number.isFinite(grams)||grams<0)throw Error('Enter an amount of zero or more.');
      link.overrides[id]=grams;
    }
  }
}
export function refreshIngredientLinks(book:Workbook,before?:Workbook):void{
  const c=meals(book),old=before&&meals(before),links=book.marinade?.ingredientLinks??[];
  for(const link of links){
    if(!c.table.rows.includes(link.row)||!c.table.rows.includes(link.base))throw Error('Unlink ingredients before deleting a linked row or its base.');
    if(link.ratio===undefined){
      const engine=new Engine(book),base=scalar(engine.cell(c.sheet.id,link.base,c.target.get('weight')!)),grams=scalar(engine.cell(c.sheet.id,link.row,c.target.get('weight')!));
      if(typeof base==='number'&&Number.isFinite(base)&&base>0&&typeof grams==='number'&&Number.isFinite(grams)&&grams>=0){
        link.ratio=grams/base;
        const amount=scalar(engine.cell(c.sheet.id,link.row,c.target.get('amount')!)),cell=getCell(c.sheet,link.row,c.target.get('amount')!);
        if(typeof amount==='number'&&Number.isFinite(amount)&&amount>=0&&(link.quantity||!cell.formula))
          link.quantity={ratio:amount/base,converted:!!getCell(c.sheet,link.row,c.target.get('weight')!).formula||typeof getCell(c.sheet,link.row,c.target.get('weight')!).value!=='number'};
      }
      if(link.ratio===undefined&&!link.quantity)continue;
    }
    const prior=before?.marinade?.ingredientLinks?.find(item=>item.row===link.row);
    if(prior&&JSON.stringify(prior)===JSON.stringify(link)&&old&&['weight',...(link.quantity?['amount','unit']:[])].some(field=>
      JSON.stringify(getCell(old.sheet,link.row,old.target.get(field)!))!==JSON.stringify(getCell(c.sheet,link.row,c.target.get(field)!))))
      throw Error('This amount is linked. Unlink it before editing.');
    const weight=c.target.get('weight')!,ref={kind:'ref' as const,sheet:c.sheet.id,row:link.base,column:weight,absRow:true,absCol:true};
    const formula=(ratio:number):Ast=>({kind:'call',name:'IF',args:[
      {kind:'binary',op:'>',left:ref,right:{kind:'literal',value:0}},
      {kind:'binary',op:'*',left:ref,right:{kind:'literal',value:ratio}},
      {kind:'error',value:fault('#VALUE!','The base ingredient needs positive grams.')},
    ]});
    if(link.quantity){
      const amount=c.target.get('amount')!;
      c.sheet.cells[key(link.row,amount)]={formula:formula(link.quantity.ratio),format:getCell(c.sheet,link.row,amount).format};
    }
    if(link.quantity?.converted){
      const binding=getCell(c.sheet,link.row,c.target.get('food')!).binding;
      if(!binding||binding.table!==c.ingredients.id)throw Error('Choose an Ingredients record before converting a linked Amount.');
      c.sheet.cells[key(link.row,weight)]={formula:ingredientConsumptionCalculations({sheet:c.sheet.id,row:link.row,fields:c.target},{sheet:c.source.id,row:binding.row,fields:c.origin}).weight,format:getCell(c.sheet,link.row,weight).format};
    }else if(link.ratio!==undefined)c.sheet.cells[key(link.row,weight)]={formula:formula(link.ratio),format:getCell(c.sheet,link.row,weight).format};
  }
}
