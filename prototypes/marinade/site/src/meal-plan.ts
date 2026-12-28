import {excelDate} from './dates';
import {Engine,scalar} from './formula';
import {initializeMealHeader,meals} from './marinade';
import {addRow,getCell,key,setInput,uid,uniqueName,type Sheet,type Table,type Workbook} from './model';
import {ingredientConsumptionCalculations} from './ingredient-calculation';
import {writeGridBinding} from './reference-grid';

// Serving grams, conversion amount/unit, kcal, protein, fat, carbs, sugar, sodium.
// Published Fnt Ingredients records, read 2026-12-23; not assumed to be per 100 g.
export const mealPlanNutritionSource='https://wendyyuanlu.github.io/fnt/testing-workbook.json';
export const mealPlanIngredients=[
  ["Skyr, plain nonfat (Siggi's)",115,.5,'cup',60,12,0,4,3,40],
  ['Steel cut oats',100,100,'g',375,12.5,6.3,67.5,0,0],
  ['Frozen blueberry',140,1,'cup',70,.7,1,17,12,0],
  ['Almond, roasted (Kirkland Signature)',100,100,'g',579,21,50,22,4,1],
  ['Chicken breast, trimmed',100,100,'g',113,23,1.8,0,0,45],
  ['Jasmine rice',45,.304054054054,'rcup',160,3,.3,36,0,1],
  ['Broccoli (frozen, Kirkland)',85,.1876,'package',25,3,0,4,1,25],
  ['Canola olive oil',10,2,'tsp',80,0,9,0,0,0],
  ['Garlic & ginger paste (Suraj)',5,1,'tsp',4,0,0,1,0,20],
  ['Soy sauce (Kikkoman)',15,1,'tbsp',10,2,0,1,1,960],
  ['Ground turkey, 93/7 (Kroger)',113,4,'oz',180,23,6,0,0,65],
  ['Pasta (Kroger)',56,2,'oz',200,7,1,42,2,0],
  ['Tomato sauce',63,.25,'cup',25,1,0,6,3,20],
  ['Onion',110,110,'g',44,1,0,10,5,4],
  ['Baby spinach',100,100,'g',23,2.9,.4,3.6,.4,79],
  ['Tamarind concentrate',15,1,'tbsp',10,.1,0,3,1,65],
  ['Firm tofu (Pulmuone)',85,.2,'package',80,8,5,1,0,20],
  ['Fine green bean (Kirkland)',85,1,'cup',35,2,0,6,2,0],
] as const;
export const mealPlanRecipes=[
  {name:'Berry skyr oats',day:23,portions:2,ingredients:[[0,340],[1,80],[2,200],[3,30]]},
  {name:'Ginger chicken bowls',day:23,portions:4,ingredients:[[4,600],[5,240],[6,500],[7,20],[8,20],[9,30]]},
  {name:'Tamarind turkey pasta',day:23,portions:4,ingredients:[[10,500],[11,280],[12,400],[13,160],[14,150],[15,30],[7,15]]},
  {name:'Soy-ginger tofu bowls',day:24,portions:3,ingredients:[[16,510],[5,180],[17,400],[8,20],[9,30],[7,15]]},
] as const;

export function addMealPlan(book:Workbook):boolean{
  if(book.id!=='fnt-marinade-demo-v1'||book.marinade?.mealPlan)return false;
  const c=meals(book),engine=new Engine(book),names=c.ingredients.rows.map(row=>String(scalar(engine.cell(c.source.id,row,c.origin.get('food')!))??''));
  const blankRow=(sheet:Sheet,table:Table,at:number)=>{
    const row=addRow(book,sheet,at,table);
    for(const column of table.columns)sheet.cells[key(row.id,column.column)]={format:getCell(sheet,row.id,column.column).format};
    return row;
  };
  const sources=mealPlanIngredients.map(record=>{
    const [name,...values]=record;
    const existing=c.ingredients.rows.find(row=>c.ingredients.columns.slice(0,10).every((column,index)=>getCell(c.source,row,column.column).value===record[index]));
    if(existing)return existing;
    const row=blankRow(c.source,c.ingredients,Math.max(...c.ingredients.rows.map(row=>c.source.rows.findIndex(item=>item.id===row)))+1).id;
    const label=uniqueName(names,name);names.push(label);
    [label,...values].forEach((value,index)=>setInput(book,c.source,row,c.ingredients.columns[index].column,String(value)));
    return row;
  });
  let at=Math.max(...c.table.rows.map(row=>c.sheet.rows.findIndex(item=>item.id===row)))+1;
  const headers:string[]=[],fields=['calories','protein','fat','carbs','sugar','sodium'] as const;
  for(const recipe of mealPlanRecipes){
    const header=blankRow(c.sheet,c.table,at++),members=[header.id];headers.push(header.id);
    header.status='planned';
    setInput(book,c.sheet,header.id,c.table.columns.find(column=>column.name==='Meal')!.column,recipe.name);
    const date=c.table.columns.find(column=>column.name==='Date')!.column;
    setInput(book,c.sheet,header.id,date,String(excelDate(2026,12,recipe.day)!));
    c.sheet.cells[key(header.id,date)].format={number:'date'};
    setInput(book,c.sheet,header.id,c.table.columns.find(column=>column.name==='Portions')!.column,String(recipe.portions));
    initializeMealHeader(book,header.id);
    for(const [index,grams]of recipe.ingredients){
      const row=blankRow(c.sheet,c.table,at++),source=sources[index];members.push(row.id);
      row.status='planned';
      writeGridBinding(book,c.sheet,row.id,c.target.get('food')!,{table:c.ingredients.id,row:source,column:c.ingredients.columns[0].id});
      setInput(book,c.sheet,row.id,c.target.get('weight')!,String(grams));
      setInput(book,c.sheet,row.id,c.target.get('unit')!,'g');
      const calculation=ingredientConsumptionCalculations({sheet:c.sheet.id,row:row.id,fields:c.target},{sheet:c.source.id,row:source,fields:c.origin});
      for(const field of fields)c.sheet.cells[key(row.id,c.target.get(field)!) ]={formula:calculation.nutrition.get(field)!,format:{number:'0.00'}};
    }
    c.sheet.groups.push({id:uid(),axis:'row',kind:'summary',table:c.table.id,members,collapsed:false,label:recipe.name});
  }
  book.marinade??={links:[]};book.marinade.mealPlan={revision:1,headers};
  return true;
}
