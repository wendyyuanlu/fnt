import {afterEach,expect,it,vi} from 'vitest';
import {addMasterFood,addMasterFoods,createMasterDay,masterDayBlocks,masterLogging} from '../src/day-logging';
import {excelDate} from '../src/dates';
import {captureData,nutrients} from '../src/food-capture';
import {Engine,scalar} from '../src/formula';
import {ingredientConsumptionCalculations} from '../src/ingredient-calculation';
import * as inheritance from '../src/ingredient-calculation';
import {defaultHeaderFormula} from '../src/meal-block';
import {mapMealFields,mealLogConfig,mealNeedsNutrition,refreshMealIngredientCalculations} from '../src/meal-log';
import {blankSheet,clone,getCell,key,setInput,type Table,type Workbook} from '../src/model';
import * as model from '../src/model';
import {validateBook} from '../src/storage';

afterEach(()=>vi.restoreAllMocks());
function fixture(){
  const sheet=blankSheet('Master',4,13),source=blankSheet('Ingredients',3,10);
  const book:Workbook={schema:1,id:'synthetic-master-inheritance',title:'Invented food inheritance',revision:0,sheets:[sheet,source],tables:[],names:[],pickerSources:{}};
  const table:Table={id:'synthetic-master',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,3).map(row=>row.id),
    columns:['Date','Weight','isDay','Food','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Amount (g)','Amount','Unit'].map((name,i)=>({id:'master-field-'+i,name,column:sheet.columns[i].id}))};
  const ingredients={id:'synthetic-ingredients',name:'Ingredients',sheet:source.id,header:source.rows[0].id,rows:[source.rows[1].id],
    columns:['Ingredients','Calories (kcal)','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Serving (g)','Conversion Amount','Conversion Unit'].map((name,i)=>({id:'ingredient-field-'+i,name,column:source.columns[i].id}))};
  book.tables.push(table,ingredients);
  for(const [owner,page]of [[table,sheet],[ingredients,source]] as const)for(const field of owner.columns)setInput(book,page,owner.header,field.column,field.name);
  ['Invented seasoning','60','4','0','8','4','1400','100','100','g'].forEach((value,i)=>setInput(book,source,ingredients.rows[0],source.columns[i].id,value));
  const header=table.rows[0],food=table.rows[1];
  for(const row of table.rows)setInput(book,sheet,row,table.columns[2].column,'=[@Weight]<>""');
  setInput(book,sheet,header,table.columns[1].column,'x');
  setInput(book,sheet,header,table.columns[0].column,String(excelDate(2026,1,1)));
  sheet.cells[key(food,table.columns[0].column)]={formula:{kind:'ref',sheet:sheet.id,row:header,column:table.columns[0].column,absRow:true,absCol:true}};
  sheet.cells[key(food,table.columns[3].column)]={binding:{table:ingredients.id,row:ingredients.rows[0],column:ingredients.columns[0].id}};
  setInput(book,sheet,food,table.columns[10].column,'50');
  const fields=(owner:typeof table|typeof ingredients,ingredient=false)=>new Map(Object.entries(mapMealFields(owner,ingredient)).map(([field,id])=>[field,owner.columns.find(column=>column.id===id)!.column]));
  const targetFields=fields(table),sourceFields=fields(ingredients,true);
  const calculations=ingredientConsumptionCalculations({sheet:sheet.id,row:food,fields:targetFields},{sheet:source.id,row:ingredients.rows[0],fields:sourceFields});
  for(const field of nutrients){
    const column=targetFields.get(field)!;
    sheet.cells[key(food,column)]={formula:calculations.nutrition.get(field)};
    setInput(book,sheet,header,column,defaultHeaderFormula(book,table,table.columns.find(field=>field.column===column)!.id,{marker:table.columns[2].id,boolean:true}));
  }
  sheet.groups.push({id:'synthetic-day-group',axis:'row',kind:'summary',members:[header,food],collapsed:false,label:'Day details'});
  sheet.dayLogging={...masterLogging(book,sheet).config,nextDate:excelDate(2026,1,2)!};
  sheet.mealLog=mealLogConfig(book,sheet);
  validateBook(book);
  const values=(row:string)=>{const engine=new Engine(book);return nutrients.map(field=>scalar(engine.cell(sheet.id,row,targetFields.get(field)!)));};
  return{book,sheet,source,table,ingredients,header,food,targetFields,sourceFields,calculations,values};
}

it.each(['day','food'] as const)('does not inherit another food identity into an untouched new %s food row',kind=>{
  const {book,sheet,table,header,food,targetFields,values}=fixture();
  expect(values(food)).toEqual([30,2,0,4,2,700]);
  const originals=nutrients.map(field=>clone(getCell(sheet,food,targetFields.get(field)!)));
  let row:string;
  if(kind==='food')row=addMasterFood(book,sheet,header);
  else{const created=createMasterDay(book,sheet);row=masterDayBlocks(book,sheet).find(block=>block.header===created.row)!.rows[1];}
  expect(nutrients.map(field=>getCell(sheet,food,targetFields.get(field)!))).toEqual(originals);
  expect(getCell(sheet,row,table.columns[3].column).binding).toBeUndefined();
  expect(getCell(sheet,row,table.columns[3].column).value??null).toBeNull();
  for(const index of [10,11,12])expect(getCell(sheet,row,table.columns[index].column).value??null).toBeNull();
  validateBook(book);
  expect(values(row)).toEqual([null,null,null,null,null,null]);
});

it.each(['table','sheet','single'] as const)('does not clone absolute food macros through generic %s row insertion',kind=>{
  const {book,sheet,table,food,values}=fixture();
  expect(values(food)).toEqual([30,2,0,4,2,700]);
  const before=clone(sheet.cells),at=sheet.rows.findIndex(row=>row.id===food)+1;
  const rows=kind==='table'?model.insertTableRows(book,sheet,at,7,table):
    kind==='sheet'?model.insertSheetRows(book,sheet,at,7,table):[model.addRow(book,sheet,at,table)];
  for(const row of rows){
    expect(getCell(sheet,row.id,table.columns[3].column).binding).toBeUndefined();
    expect(values(row.id)).toEqual([null,null,null,null,null,null]);
  }
  for(const column of table.columns)expect(getCell(sheet,food,column.column)).toEqual(before[key(food,column.column)]??{});
  validateBook(book);
});

it.each([false,true])('resolves the bulk inheritance guard once when Ingredient sources are %s',present=>{
  const {book,sheet,table,ingredients,food}=fixture();
  if(!present){ingredients.name='Reference data';delete sheet.mealLog;delete book.foodCapture;}
  const guard=vi.spyOn(inheritance,'ingredientConsumptionInheritance');
  model.insertTableRows(book,sheet,sheet.rows.findIndex(row=>row.id===food)+1,7,table);
  expect(guard).toHaveBeenCalledTimes(1);
  validateBook(book);
});

it('reuses one inheritance guard when extending table membership across multiple rows',()=>{
  const {book,sheet,table,food,values}=fixture();
  const extra=model.insertSheetRows(book,sheet,sheet.rows.length,6);
  const rows=[sheet.rows[3].id,...extra.map(row=>row.id)],guard=vi.spyOn(inheritance,'ingredientConsumptionInheritance');
  model.addTableRows(book,sheet,table,rows);
  expect(guard).toHaveBeenCalledTimes(1);
  expect(values(food)).toEqual([30,2,0,4,2,700]);
  for(const row of rows)expect(values(row)).toEqual([null,null,null,null,null,null]);
  validateBook(book);
});

it('preserves genuine linked zeroes and distinguishes missing source nutrition',()=>{
  const {book,sheet,source,ingredients,food,values}=fixture();
  for(const field of ingredients.columns.slice(1,7))setInput(book,source,ingredients.rows[0],field.column,'0');
  expect(values(food)).toEqual([0,0,0,0,0,0]);
  expect(mealNeedsNutrition(book,sheet,food)).toBe(false);
  setInput(book,source,ingredients.rows[0],ingredients.columns[2].column,'');
  expect(mealNeedsNutrition(book,sheet,food)).toBe(true);
});

it.each(['formula','calculation'] as const)('does not inherit factory grams or nutrients from a donor %s, preserving donor and format',storage=>{
  const {book,sheet,header,food,table,targetFields,calculations,values}=fixture();
  setInput(book,sheet,food,targetFields.get('amount')!,'50');
  setInput(book,sheet,food,targetFields.get('unit')!,'g');
  for(const [field,formula]of [['weight',calculations.weight],...calculations.nutrition] as const){
    const column=targetFields.get(field)!;
    sheet.cells[key(food,column)]=storage==='formula'?{formula,format:{italic:true}}:{value:7,calculation:formula,format:{italic:true}};
  }
  const before=clone(sheet.cells),row=addMasterFood(book,sheet,header);
  for(const column of table.columns)expect(getCell(sheet,food,column.column)).toEqual(before[key(food,column.column)]??{});
  for(const field of ['weight',...nutrients]){
    const cell=getCell(sheet,row,targetFields.get(field)!);
    expect(cell.formula).toBeUndefined();expect(cell.calculation).toBeUndefined();expect(cell.format?.italic).toBe(true);
  }
  expect(values(row)).toEqual([null,null,null,null,null,null]);
  validateBook(book);
});

it.each(['optimized','sequential'] as const)('initializes every %s batch row without inheriting the just-initialized linked food',mode=>{
  const {book,sheet,header,food,table,ingredients,targetFields,values}=fixture();
  if(mode==='optimized')for(const row of table.rows)sheet.cells[key(row,table.columns[2].column)]={value:row===header};
  const batch=vi.spyOn(model,'insertTableRows');
  const rows=addMasterFoods(book,sheet,2,header,(row,index)=>{
    expect(values(row)).toEqual([null,null,null,null,null,null]);
    if(index===0){
      sheet.cells[key(row,table.columns[3].column)]={binding:{table:ingredients.id,row:ingredients.rows[0],column:ingredients.columns[0].id}};
      setInput(book,sheet,row,targetFields.get('weight')!,'25');
      refreshMealIngredientCalculations(book,sheet,row);
    }
  });
  expect(batch).toHaveBeenCalledTimes(mode==='optimized'?1:0);
  expect(values(food)).toEqual([30,2,0,4,2,700]);
  expect(values(rows[0])).toEqual([15,1,0,2,1,350]);
  expect(values(rows[1])).toEqual([null,null,null,null,null,null]);
  validateBook(book);
});

it.each(['formula','calculation'] as const)('preserves a custom IF-shaped absolute %s rather than guessing ownership from its first source reference',storage=>{
  const {book,sheet,header,food,targetFields,calculations,values}=fixture(),column=targetFields.get('calories')!;
  const custom=clone(calculations.nutrition.get('calories')!);
  if(custom.kind!=='call')throw Error('Expected the factory IF recipe.');
  custom.args[2]={kind:'literal',value:0};
  sheet.cells[key(food,column)]=storage==='formula'?{formula:custom}:{value:42,calculation:custom};
  const before=clone(getCell(sheet,food,column)),row=addMasterFood(book,sheet,header);
  expect(getCell(sheet,row,column).formula).toEqual(custom);
  expect(getCell(sheet,food,column)).toEqual(before);
  expect(values(row)[0]).toBe(30);
});

it('honors an explicit column default even when it deliberately uses another record',()=>{
  const {book,sheet,header,food,table,targetFields}=fixture(),column=targetFields.get('calories')!;
  const field=table.columns.find(field=>field.column===column)!;
  field.formulaDefault=`=${model.letters(sheet.columns.findIndex(item=>item.id===column))}$${sheet.rows.findIndex(item=>item.id===food)+1}+1`;
  const row=addMasterFood(book,sheet,header);
  expect(scalar(new Engine(book).cell(sheet.id,row,column))).toBe(31);
});

it('recognizes saved field identities after table/column renames and physical column moves',()=>{
  const {book,sheet,source,header,table,ingredients,values}=fixture();
  table.name='Renamed log';ingredients.name='Renamed ingredients';
  for(const owner of [table,ingredients])for(const [index,column]of owner.columns.entries())column.name=`Renamed field ${index}`;
  sheet.columns.reverse();source.columns.reverse();table.columns.reverse();ingredients.columns.reverse();
  const row=addMasterFood(book,sheet,header);
  expect(values(row)).toEqual([null,null,null,null,null,null]);
  validateBook(book);
});

it.each(['table','fields'] as const)('uses persisted Food Capture source identities after a source %s rename',kind=>{
  const {book,sheet,header,ingredients,values}=fixture();
  captureData(book).ingredientMappings.push(clone(sheet.mealLog!.ingredients!));
  delete sheet.mealLog!.ingredients;
  if(kind==='table')ingredients.name='Pantry';
  else for(const [index,column]of ingredients.columns.entries())column.name=`Saved source field ${index}`;
  const before=clone(book.foodCapture),row=addMasterFood(book,sheet,header);
  expect(book.foodCapture).toEqual(before);
  expect(values(row)).toEqual([null,null,null,null,null,null]);
  validateBook(book);
});

it('keeps saved calorie identities ahead of competing live target and source aliases',()=>{
  const {book,sheet,source,header,food,table,ingredients,values}=fixture();
  table.columns[4].name='Saved energy';table.columns[11].name='Calories';
  ingredients.columns[1].name='Saved reference energy';ingredients.columns[8].name='Calories (kcal)';
  const donor=clone(sheet.cells),reference=clone(source.cells),row=addMasterFood(book,sheet,header);
  expect(values(food)).toEqual([30,2,0,4,2,700]);
  expect(values(row)).toEqual([null,null,null,null,null,null]);
  for(const column of table.columns)expect(getCell(sheet,food,column.column)).toEqual(donor[key(food,column.column)]??{});
  expect(source.cells).toEqual(reference);
  validateBook(book);
});

it('still rebinds and unlinks legacy factory recipes without overwriting manual grams or retained manual nutrition',()=>{
  const {book,sheet,source,food,table,ingredients,targetFields,sourceFields,values}=fixture();
  const second=source.rows[2].id;ingredients.rows.push(second);
  ['Invented second seasoning','120','8','0','16','8','2800','100','100','g'].forEach((value,i)=>setInput(book,source,second,source.columns[i].id,value));
  const calories=targetFields.get('calories')!,old=getCell(sheet,food,calories);
  sheet.cells[key(food,calories)]={value:42,calculation:old.formula};
  sheet.cells[key(food,table.columns[3].column)]={binding:{table:ingredients.id,row:second,column:ingredients.columns[0].id}};
  refreshMealIngredientCalculations(book,sheet,food);
  expect(values(food)).toEqual([42,4,0,8,4,1400]);
  const expected=ingredientConsumptionCalculations({sheet:sheet.id,row:food,fields:targetFields},{sheet:source.id,row:second,fields:sourceFields});
  expect(getCell(sheet,food,calories).calculation).toEqual(expected.nutrition.get('calories'));
  expect(getCell(sheet,food,targetFields.get('weight')!).value).toBe(50);
  sheet.cells[key(food,table.columns[3].column)]={value:'Unlinked food'};
  refreshMealIngredientCalculations(book,sheet,food);
  expect(getCell(sheet,food,calories).value).toBe(42);
  expect(getCell(sheet,food,calories).calculation).toBeUndefined();
  for(const field of nutrients.slice(1))expect(getCell(sheet,food,targetFields.get(field)!).formula).toBeUndefined();
  expect(getCell(sheet,food,targetFields.get('weight')!).value).toBe(50);
  validateBook(book);
});
