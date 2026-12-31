import {ingredientLinksFixture} from './ingredient-links-fixture';
import {blankSheet,key} from '../src/model';
import {meals} from '../src/ingredient-relationships';
import {ingredientConsumptionCalculations} from '../src/ingredient-calculation';
import {refreshIngredientLinks} from '../src/ingredient-links';
import {nutrients} from '../src/nutrition-values';
import {seedDropdownCatalog} from '../src/dropdown-catalog';
import {migrateDropdownData} from '../src/dd-storage';
import {ensureTableSheetSpace} from '../src/sheet-space';
import {paginationDefault} from '../src/date-pagination';

export function performanceIngredientLinksFixture(){
  const book=ingredientLinksFixture(),c=meals(book);
  const mealRows=blankSheet('Disposable extra meal rows',5002,1).rows;
  const ingredientRows=blankSheet('Disposable extra ingredient rows',1003,1).rows;
  c.sheet.rows.push(...mealRows.slice(c.sheet.rows.length));
  c.source.rows.push(...ingredientRows.slice(c.source.rows.length));
  c.table.rows=c.sheet.rows.slice(1,5001).map(row=>row.id);
  c.ingredients.rows=c.source.rows.slice(1,1001).map(row=>row.id);
  for(const [index,row] of c.ingredients.rows.entries()){
    const values=[`Invented stress ingredient ${index}`,100,100,'g',100,10,5,20,2,30];
    values.forEach((value,column)=>{c.source.cells[key(row,c.ingredients.columns[column].column)]={value};});
  }
  c.sheet.cells=Object.fromEntries(Object.entries(c.sheet.cells).filter(([cell])=>cell.startsWith(c.table.header+':')));
  c.sheet.groups=[];
  const marker=c.table.columns.find(column=>column.name==='isMeal')!.column;
  const meal=c.table.columns.find(column=>column.name==='Meal')!.column;
  const portions=c.table.columns.find(column=>column.name==='Portions')!.column;
  for(const [index,row] of c.table.rows.entries()){
    const header=index===0||index>=1001&&(index-1001)%10===0;
    if(header){
      c.sheet.cells[key(row,meal)]={value:`Invented stress meal ${index}`};
      c.sheet.cells[key(row,marker)]={value:true};
      c.sheet.cells[key(row,portions)]={value:2};
      for(const field of nutrients)c.sheet.cells[key(row,c.target.get(field)!) ]={value:100};
      if(c.sheet.groups.length<301)c.sheet.groups.push({
        id:`stress.group.${index}`,axis:'row',kind:'summary',table:c.table.id,
        members:c.table.rows.slice(index,index+(index===0?1001:10)),collapsed:false,label:`Invented stress meal ${index}`,
      });
    }else{
      const source=c.ingredients.rows[index%1000];
      c.sheet.cells[key(row,c.target.get('food')!) ]={binding:{table:c.ingredients.id,row:source,column:c.ingredients.columns[0].id}};
      c.sheet.cells[key(row,c.target.get('weight')!) ]={value:100};
      c.sheet.cells[key(row,c.target.get('unit')!) ]={value:'g'};
      const calculations=ingredientConsumptionCalculations({sheet:c.sheet.id,row,fields:c.target},{sheet:c.source.id,row:source,fields:c.origin});
      for(const field of nutrients)c.sheet.cells[key(row,c.target.get(field)!) ]={formula:calculations.nutrition.get(field)!};
    }
  }
  book.ingredientRelationships={
    meals:c.table.id,ingredients:c.ingredients.id,
    target:c.targetIds,origin:c.originIds,
    ingredientLinks:c.table.rows.slice(2,402).map(row=>({row,base:c.table.rows[1],ratio:0.5})),
    mealIngredients:[],
  };
  refreshIngredientLinks(book);
  const prepared=migrateDropdownData(seedDropdownCatalog(book).book).book;
  ensureTableSheetSpace(prepared);
  for(const sheet of prepared.sheets)sheet.pagination??=paginationDefault(prepared,sheet);
  return prepared;
}
