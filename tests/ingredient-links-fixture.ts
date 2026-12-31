import {blankSheet,key,type Workbook,type Table} from '../src/model';
import {ingredientConsumptionCalculations} from '../src/ingredient-calculation';
import {nutrients} from '../src/nutrition-values';
import {meals} from '../src/ingredient-relationships';

export function ingredientLinksFixture(mealRows=12,withType=false):Workbook{
  const mealSheet=blankSheet('Meals',mealRows,15),ingredientSheet=blankSheet('Ingredients',8,withType?11:10);
  const table=(name:string,sheet:typeof mealSheet,names:string[],count:number):Table=>({
    id:name.toLowerCase(),name,sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,count+1).map(row=>row.id),
    columns:names.map((name,index)=>({id:`${sheet.name}.${index}`,column:sheet.columns[index].id,name})),
  });
  const target=table('Meals',mealSheet,['Meal','Date','Portions','Ingredient','Grams','Amount','Unit','OG unit','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','isMeal'],6);
  const source=table('Ingredients',ingredientSheet,['Ingredient','Grams','Amount','Unit','Calories (kcal)','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)',...(withType?['Type']:[])],3);
  const book:Workbook={schema:1,id:'ingredient.links.fixture',title:'Invented linked meals',revision:0,sheets:[mealSheet,ingredientSheet],tables:[target,source],names:[],pickerSources:{}};
  for(const [owner,sheet]of [[target,mealSheet],[source,ingredientSheet]] as const)
    for(const column of owner.columns)sheet.cells[key(owner.header,column.column)]={value:column.name};
  const c=meals(book);
  for(const [index,row]of source.rows.entries()){
    const values=['Invented '+['Alpha','Beta','Gamma'][index],100,100,'g',100+index*50,10+index,5,20,2,30] as const;
    values.forEach((value,index)=>{ingredientSheet.cells[key(row,source.columns[index].column)]={value};});
  }
  mealSheet.columns[4].width=72;
  for(const [index,row]of target.rows.entries()){
    if(index===0||index===4){
      mealSheet.cells[key(row,target.columns[0].column)]={value:index?'Invented bowl':'Invented soup'};
      mealSheet.cells[key(row,target.columns[2].column)]={value:2};
      mealSheet.cells[key(row,target.columns[14].column)]={value:true};
      const children=target.rows.slice(index+1,index===0?4:6);
      for(const field of nutrients)mealSheet.cells[key(row,c.target.get(field)!) ]={formula:{kind:'binary',op:'/',left:{kind:'call',name:'SUM',args:children.map(child=>({kind:'ref',sheet:mealSheet.id,row:child,column:c.target.get(field)!,absRow:true,absCol:true}))},right:{kind:'literal',value:2}}};
      continue;
    }
    const ingredient=source.rows[(index-1)%3];
    mealSheet.cells[key(row,c.target.get('food')!) ]={binding:{table:source.id,row:ingredient,column:source.columns[0].id}};
    mealSheet.cells[key(row,c.target.get('weight')!) ]={value:index===1?100:index===2?50:20};
    mealSheet.cells[key(row,c.target.get('unit')!) ]={value:'g'};
    const calculations=ingredientConsumptionCalculations({sheet:mealSheet.id,row,fields:c.target},{sheet:ingredientSheet.id,row:ingredient,fields:c.origin});
    for(const field of nutrients)mealSheet.cells[key(row,c.target.get(field)!) ]={formula:calculations.nutrition.get(field)!};
  }
  mealSheet.groups.push({id:'soup.summary',axis:'row',kind:'summary',table:target.id,members:target.rows.slice(0,4),collapsed:false,label:'Invented soup'});
  if(mealRows>12)mealSheet.cells[key(mealSheet.rows.at(-1)!.id,mealSheet.columns[3].id)]={value:'Invented scroll boundary'};
  return book;
}
