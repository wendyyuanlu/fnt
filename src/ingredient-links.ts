import {Engine,scalar,type Ast} from './formula';
import {fault,getCell,key,type Workbook} from './model';
import {meals,relationshipState} from './ingredient-relationships';
import {ingredientConsumptionCalculations} from './ingredient-calculation';
import {mealIngredientSource} from './meal-ingredient';

export interface IngredientAmountLink{row:string;base:string;ratio?:number;quantity?:{ratio:number;converted:boolean}}
export function ingredientRows(book:Workbook,engine=new Engine(book)):string[]{
  const c=meals(book);
  return c.table.rows.filter(row=>String(scalar(engine.cell(c.sheet.id,row,c.target.get('food')!))??'').trim()&&
    (!c.table.columns.some(column=>column.name.toLowerCase()==='ismeal'&&scalar(engine.cell(c.sheet.id,row,column.column))===true)));
}
export function ingredientName(book:Workbook,row:string):string{
  const c=meals(book);
  return String(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('food')!))??'');
}
export function ingredientLinkCandidates(book:Workbook,selected:readonly string[],engine=new Engine(book)):string[]{
  const c=meals(book),all=ingredientRows(book,engine),available=new Set(all),chosen=[...new Set(selected.filter(row=>available.has(row)))],chosenRows=new Set(chosen);
  if(!chosen.length)return[];
  const meal=c.table.columns.find(column=>column.name==='Meal')!.column;
  const group=c.sheet.groups.filter(group=>group.axis==='row'&&group.kind==='summary'&&group.members.includes(chosen[0])&&
    String(scalar(engine.cell(c.sheet.id,group.members[0],meal))??'').trim()).sort((a,b)=>a.members.length-b.members.length)[0];
  const above=mealIngredientSource(book,chosen[0],engine);
  const members=new Set(group?group.members:above.rows);
  return chosen.length>1?[...chosen,...all.filter(row=>members.has(row)&&!chosenRows.has(row))]:
    all.filter(row=>members.has(row)||chosenRows.has(row));
}
export function saveIngredientLinks(book:Workbook,base:string,targets:readonly IngredientAmountLink[],selected:readonly string[]=targets.map(target=>target.row)):void{
  const engine=new Engine(book),rows=new Set(ingredientRows(book,engine)),c=meals(book);
  if(!rows.has(base))throw Error('Choose a base ingredient.');
  const candidates=ingredientLinkCandidates(book,selected,engine);
  if(!candidates.includes(base))throw Error('Choose a base from this meal or the selected ingredients.');
  const grams=scalar(engine.cell(c.sheet.id,base,c.target.get('weight')!));
  if(!targets.length)throw Error('Choose an ingredient to link.');
  const targetRows=new Set(targets.map(target=>target.row));
  if(targetRows.size!==targets.length)throw Error('Select each linked ingredient only once.');
  const previous=new Map(book.ingredientRelationships?.ingredientLinks?.map(link=>[link.row,link])??[]);
  const links=[...previous.values()].filter(link=>!targetRows.has(link.row));
  for(const target of targets){
    if(!rows.has(target.row)||target.row===base)throw Error('An ingredient cannot link to itself.');
    if(target.ratio!==undefined&&(!Number.isFinite(target.ratio)||target.ratio<0))throw Error(`Invalid link amount for ${ingredientName(book,target.row)}.`);
    const amountCell=getCell(c.sheet,target.row,c.target.get('amount')!),weightCell=getCell(c.sheet,target.row,c.target.get('weight')!);
    const converted=getCell(c.sheet,target.row,c.target.get('food')!).binding?.table===c.ingredients.id&&
      (!!weightCell.formula||typeof weightCell.value!=='number');
    const amount=scalar(engine.cell(c.sheet.id,target.row,c.target.get('amount')!)),weight=scalar(engine.cell(c.sheet.id,target.row,c.target.get('weight')!));
    const prior=previous.get(target.row);
    let quantity=prior?.quantity;
    if(quantity&&prior?.ratio!==undefined&&prior.ratio>0&&target.ratio!==undefined)quantity={...quantity,ratio:quantity.ratio*target.ratio/prior.ratio};
    else if(target.ratio!==undefined&&typeof amount==='number'&&amount>=0&&typeof weight==='number'&&weight>0&&
      (prior?.quantity||!amountCell.formula))quantity={ratio:target.ratio*amount/weight,converted};
    else if(typeof amount==='number'&&Number.isFinite(amount)&&amount>=0&&typeof grams==='number'&&Number.isFinite(grams)&&grams>0&&
      (prior?.quantity||!amountCell.formula))quantity={ratio:amount/grams,converted};
    links.push({row:target.row,base,ratio:target.ratio,...(quantity?{quantity}: {})});
  }
  const parents=new Map(links.map(link=>[link.row,link.base])),checked=new Set<string>();
  for(const link of links){
    if(checked.has(link.row))continue;
    const seen=new Set([link.row]);let current=link.base;
    while(current&&!checked.has(current)){if(seen.has(current))throw Error('This would create a circular ingredient link.');seen.add(current);current=parents.get(current)??'';}
    for(const row of seen)checked.add(row);
  }
  relationshipState(book).ingredientLinks=links;
  refreshIngredientLinks(book);
}
export function unlinkIngredients(book:Workbook,rows:readonly string[]):void{
  const c=meals(book),engine=new Engine(book);
  const removed=(book.ingredientRelationships?.ingredientLinks??[]).filter(link=>rows.includes(link.row));
  const values=removed.flatMap(link=>['weight',...(link.quantity?['amount']:[])].map(field=>({row:link.row,column:c.target.get(field)!,value:scalar(engine.cell(c.sheet.id,link.row,c.target.get(field)!)),converted:field==='weight'&&link.quantity?.converted})));
  if(book.ingredientRelationships)book.ingredientRelationships.ingredientLinks=book.ingredientRelationships.ingredientLinks.filter(link=>!rows.includes(link.row));
  for(const item of values)if(!item.converted){
    const {formula,calculation,...cell}=getCell(c.sheet,item.row,item.column);
    c.sheet.cells[key(item.row,item.column)]={...cell,value:item.value};
  }
}
export function unlinkIngredientAmount(book:Workbook,row:string):void{
  if(!book.ingredientRelationships?.ingredientLinks.some(link=>link.row===row))throw Error('This ingredient is no longer linked.');
  unlinkIngredients(book,[row]);
}
export function breakEditedIngredientLinks(before:Workbook,book:Workbook):void{
  removeDeletedIngredientLinks(book,before);
  if(!book.ingredientRelationships?.ingredientLinks.length)return;
  const c=meals(book),old=meals(before);
  const members=new Set(c.table.rows),previous=new Map(before.ingredientRelationships?.ingredientLinks?.map(link=>[link.row,link])??[]);
  const edits=(row:string)=>['weight','amount'].flatMap(field=>{
    const column=c.target.get(field)!,previous=getCell(old.sheet,row,old.target.get(field)!),current=getCell(c.sheet,row,column);
    return JSON.stringify([previous.value,previous.formula])===JSON.stringify([current.value,current.formula])?[]:
      [{column,field,previous:structuredClone(previous),current:structuredClone(current)}];
  });
  for(const link of [...book.ingredientRelationships?.ingredientLinks??[]]){
    const prior=previous.get(link.row);
    if(!prior||JSON.stringify(prior)!==JSON.stringify(link)||!members.has(link.row))continue;
    const changed=edits(link.row);if(!changed.length)continue;
    const engine=new Engine(book);
    const retained=['weight',...(link.quantity?['amount']:[])].filter(field=>
      !changed.some(edit=>edit.field===field)&&!(field==='weight'&&link.quantity?.converted))
      .map(field=>({column:c.target.get(field)!,value:scalar(engine.cell(c.sheet.id,link.row,c.target.get(field)!))}));
    book.ingredientRelationships!.ingredientLinks=book.ingredientRelationships!.ingredientLinks.filter(item=>item.row!==link.row);
    for(const item of retained){
      const {formula,calculation,...cell}=getCell(c.sheet,link.row,item.column);
      c.sheet.cells[key(link.row,item.column)]={...cell,value:item.value};
    }
  }
}
function removeDeletedIngredientLinks(book:Workbook,before?:Workbook):void{
  const links=book.ingredientRelationships?.ingredientLinks;
  if(!links?.length)return;
  const c=meals(book),members=new Set(c.table.rows);
  if(links.every(link=>members.has(link.row)&&members.has(link.base)))return;
  const old=before?meals(before):c,engine=new Engine(before??book);
  for(const link of links){
    if(!members.has(link.row)||members.has(link.base))continue;
    for(const field of ['weight',...(link.quantity?['amount']:[])]){
      if(field==='weight'&&link.quantity?.converted)continue;
      const column=c.target.get(field)!,value=scalar(engine.cell(old.sheet.id,link.row,old.target.get(field)!));
      const {formula,calculation,...cell}=getCell(c.sheet,link.row,column);
      c.sheet.cells[key(link.row,column)]={...cell,value};
    }
  }
  book.ingredientRelationships!.ingredientLinks=links.filter(link=>members.has(link.row)&&members.has(link.base));
}
export function refreshIngredientLinks(book:Workbook,before?:Workbook):void{
  removeDeletedIngredientLinks(book,before);
  if(!book.ingredientRelationships?.ingredientLinks.length)return;
  const c=meals(book),old=before&&meals(before),links=book.ingredientRelationships?.ingredientLinks??[];
  const previous=new Map(before?.ingredientRelationships?.ingredientLinks?.map(link=>[link.row,link])??[]);
  let engine:Engine|undefined;
  const write=(row:string,column:string,formula:Ast)=>{
    const cell=getCell(c.sheet,row,column);
    if(cell.value!==undefined||JSON.stringify(cell.formula)!==JSON.stringify(formula))c.sheet.cells[key(row,column)]={...cell,value:undefined,formula};
  };
  for(const link of links){
    if(link.ratio===undefined){
      engine??=new Engine(book);engine.beginPass();
      const base=scalar(engine.cell(c.sheet.id,link.base,c.target.get('weight')!)),grams=scalar(engine.cell(c.sheet.id,link.row,c.target.get('weight')!));
      if(typeof base==='number'&&Number.isFinite(base)&&base>0&&typeof grams==='number'&&Number.isFinite(grams)&&grams>=0){
        link.ratio=grams/base;
        const amount=scalar(engine.cell(c.sheet.id,link.row,c.target.get('amount')!)),cell=getCell(c.sheet,link.row,c.target.get('amount')!);
        if(typeof amount==='number'&&Number.isFinite(amount)&&amount>=0&&(link.quantity||!cell.formula))
          link.quantity={ratio:amount/base,converted:getCell(c.sheet,link.row,c.target.get('food')!).binding?.table===c.ingredients.id&&
            (!!getCell(c.sheet,link.row,c.target.get('weight')!).formula||typeof getCell(c.sheet,link.row,c.target.get('weight')!).value!=='number')};
      }
      if(link.ratio===undefined&&!link.quantity)continue;
    }
    const prior=previous.get(link.row);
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
      write(link.row,amount,formula(link.quantity.ratio));
    }
    if(link.quantity?.converted){
      const binding=getCell(c.sheet,link.row,c.target.get('food')!).binding;
      if(!binding||binding.table!==c.ingredients.id)throw Error('Choose an Ingredients record before converting a linked Amount.');
      write(link.row,weight,ingredientConsumptionCalculations({sheet:c.sheet.id,row:link.row,fields:c.target},{sheet:c.source.id,row:binding.row,fields:c.origin}).weight);
    }else if(link.ratio!==undefined)write(link.row,weight,formula(link.ratio));
  }
}
