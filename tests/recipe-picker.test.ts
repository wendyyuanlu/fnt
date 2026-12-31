import {expect,it} from 'vitest';
import 'fake-indexeddb/auto';
import {Engine,scalar} from '../src/formula';
import {clone,createTranslationContext,duplicateSheet,fillCells,getCell,key,linkedCellInput,move,moveIntoGroup,moveRows,renameColumn,setInput,translateCell,uid,type Sheet} from '../src/model';
import {updateMealFormulas} from '../src/meals-formula-update';
import {recipePickerHierarchy,recipePickerLabel,recipePickerSelection,recipePickerSource,restoreRecipePickerSelection,saveRecipePickerSelection} from '../src/recipe-picker';
import {Store,validateBook,validateCellChanges} from '../src/storage';
import {applyUndo,capturePatch,structuralUndo} from '../src/undo-history';
import {mergeSyncWorkbooks} from '../src/sync-merge';
import {editTableAxis} from '../src/table-operations';
import {mealFormulaFixture} from './fixtures/meals-formula-update';
import {applyMealRecipeCalculations,refreshMealIngredientCalculations} from '../src/meal-log';
import {restoreCalculation} from '../src/calculation';

function fixture(){
  const source=mealFormulaFixture();
  source.put(3,'Meal','Invented organizational ingredient');source.put(3,'Portions','2');
  source.sheet.groups[0].members=[...source.meals.rows];
  source.sheet.groups.push({id:uid(),axis:'row',kind:'summary',members:source.meals.rows.slice(6,8),label:'Second add-on',collapsed:true});
  const book=updateMealFormulas(source.book,source.fields).book,sheet=book.sheets.find(sheet=>sheet.id===source.sheet.id)!,table=book.tables.find(table=>table.id===source.meals.id)!;
  const marker=table.columns.find(field=>field.id===source.fields.marker)!,label=table.columns.find(field=>field.id===source.fields.meal)!;
  const hierarchy=(omit:string[]=[])=>{
    const engine=new Engine(book),recipes=new Set(table.rows.filter(row=>scalar(engine.cell(sheet.id,row,marker.column))===true));
    const choices=table.rows.filter(row=>!omit.includes(row)).map(row=>({value:String(scalar(engine.cell(sheet.id,row,label.column))??''),binding:{table:table.id,row,column:label.id}}));
    return recipePickerHierarchy(sheet,table,recipes,choices);
  };
  return{...source,book,sheet,table,label,hierarchy};
}

function consumptionFixture(){
  const f=fixture(),target:Sheet={...clone(f.sheet),id:uid(),name:'Synthetic consumption',
    rows:f.sheet.rows.map(row=>({...row,id:uid()})),columns:f.sheet.columns.map(column=>({...column,id:uid()})),
    cells:{},groups:[],validations:[]};
  f.book.sheets.push(target);
  const row=target.rows[0].id,food=target.columns[0].id,amount=target.columns[1].id,nutrient=target.columns[2].id;
  const choices=()=>f.table.rows.map(row=>({value:String(scalar(new Engine(f.book).cell(f.sheet.id,row,f.label.column))??''),binding:{table:f.table.id,row,column:f.label.id}}));
  const save=(quantity=2,addons=[{row:f.meals.rows[4],quantity:.5},{row:f.meals.rows[6],quantity:3}])=>
    saveRecipePickerSelection(f.book,target,row,food,choices(),f.meals.rows[0],quantity,addons,amount);
  return{...f,target,row,food,amount,nutrient,choices,save};
}
function mappedConsumptionFixture(){
  const f=consumptionFixture(),names=['Food','Amount','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Date','Weight','isDay','Notes'];
  const table={id:uid(),name:'Master',sheet:f.target.id,header:f.target.rows[0].id,
    rows:f.target.rows.slice(1,3).map(row=>row.id),columns:names.map((name,i)=>({id:uid(),name,column:f.target.columns[i].id}))};
  f.book.tables.push(table);
  for(const field of table.columns)setInput(f.book,f.target,table.header,field.column,field.name);
  const day=table.rows[0],row=table.rows[1];
  setInput(f.book,f.target,day,table.columns[8].column,'46000');
  setInput(f.book,f.target,day,table.columns[9].column,'x');
  setInput(f.book,f.target,day,table.columns[10].column,'TRUE');
  setInput(f.book,f.target,row,table.columns[8].column,'46000');
  setInput(f.book,f.target,row,table.columns[10].column,'FALSE');
  for(const field of table.columns.slice(2,8))setInput(f.book,f.target,row,field.column,'0');
  const save=()=>saveRecipePickerSelection(f.book,f.target,row,f.food,f.choices(),f.meals.rows[0],2,
    [{row:f.meals.rows[4],quantity:.5},{row:f.meals.rows[6],quantity:3}],f.amount);
  return{...f,sourceTable:f.table,row,table,save};
}

it('promotes mapped manual recipe nutrition through production calculations without changing source recipe formulas',()=>{
  const f=mappedConsumptionFixture(),source=clone(f.sheet);
  f.save();applyMealRecipeCalculations(f.book,f.target,f.row);
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.nutrient))).toBe(287.5);
  expect(f.sheet).toEqual(source);
  expect(f.table.columns.slice(2,8).map(field=>getCell(f.target,f.row,field.column).formula?.kind)).toEqual(Array(6).fill('call'));
  setInput(f.book,f.target,f.row,f.amount,'3');
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.nutrient))).toBe(381.25);
  validateBook(f.book);
});

it('preserves active custom nutrient formulas and recoverable custom calculations during explicit recipe promotion',()=>{
  const f=mappedConsumptionFixture(),custom=f.table.columns[7].column;
  setInput(f.book,f.target,f.row,custom,'=123');
  const active=clone(getCell(f.target,f.row,custom));
  setInput(f.book,f.target,f.row,f.nutrient,'=9');
  setInput(f.book,f.target,f.row,f.nutrient,'0');
  const retained=clone(getCell(f.target,f.row,f.nutrient).calculation);
  f.save();applyMealRecipeCalculations(f.book,f.target,f.row);
  expect(getCell(f.target,f.row,custom)).toEqual(active);
  expect(getCell(f.target,f.row,f.nutrient).calculation).toEqual(retained);
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.nutrient))).toBe(287.5);
});

it('retains generated nutrient field identities across source rename and recipe reselection',()=>{
  const f=mappedConsumptionFixture();
  f.save();applyMealRecipeCalculations(f.book,f.target,f.row);
  const sourceField=f.sourceTable.columns.find(field=>field.id===f.fields.nutrients[0])!;
  renameColumn(f.book,f.sourceTable,sourceField.id,'Renamed energy');
  const before=clone(getCell(f.target,f.row,f.nutrient).formula);
  f.save();applyMealRecipeCalculations(f.book,f.target,f.row);
  expect(getCell(f.target,f.row,f.nutrient).formula).toEqual(before);
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.nutrient))).toBe(287.5);
});

it('replaces only generated recipe calculations when returning to a main-only or Ingredient link',()=>{
  const f=mappedConsumptionFixture();
  f.save();applyMealRecipeCalculations(f.book,f.target,f.row);
  const main=f.choices().find(choice=>choice.binding.row===f.meals.rows[0])!;
  f.target.cells[key(f.row,f.food)]=linkedCellInput(getCell(f.target,f.row,f.food),main.binding);
  refreshMealIngredientCalculations(f.book,f.target,f.row);
  applyMealRecipeCalculations(f.book,f.target,f.row,recipePickerSource(f.book,f.choices())!);
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.nutrient))).toBe(187.5);
  f.target.cells[key(f.row,f.food)]=linkedCellInput(getCell(f.target,f.row,f.food),
    {table:f.density.id,row:f.density.rows[0],column:f.density.columns[0].id});
  refreshMealIngredientCalculations(f.book,f.target,f.row);
  expect(getCell(f.target,f.row,f.nutrient).formula).toMatchObject({kind:'call',name:'IF'});
  validateBook(f.book);
});

it('clears the associated recipe input when explicitly restoring a Food calculation',()=>{
  const f=consumptionFixture();f.save();
  restoreCalculation(f.book,f.target,f.row,f.food,{kind:'literal',value:1});
  expect(getCell(f.target,f.row,f.food).recipeSelection).toBeUndefined();
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.food))).toBe(1);
  validateBook(f.book);
});

it('copies generated recipe nutrition against the copied Food and Amount rather than the original row',()=>{
  const f=mappedConsumptionFixture();
  f.save();applyMealRecipeCalculations(f.book,f.target,f.row);
  const row=f.target.rows[3].id;
  f.table.rows.push(row);
  for(const column of [f.food,f.amount,f.nutrient]){
    f.target.cells[key(row,column)]=translateCell(getCell(f.target,f.row,column),f.book,f.target.id,f.row,column,row,column);
  }
  setInput(f.book,f.target,f.row,f.amount,'4');
  expect(scalar(new Engine(f.book).cell(f.target.id,row,f.nutrient))).toBe(287.5);
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.nutrient))).toBe(475);
  validateBook(f.book);
});

it('persists and restores one associated entry with a single mapped quantity authority and stable identities',()=>{
  const f=consumptionFixture(),selected=f.save(),cell=getCell(f.target,f.row,f.food);
  expect(cell.binding).toBeUndefined();
  expect(cell.recipeSelection?.main.quantity).toEqual({sheet:f.target.id,row:f.row,column:f.amount});
  expect(cell.recipeSelection?.addons.map(item=>[item.binding.row,item.quantity])).toEqual([[f.meals.rows[4],.5],[f.meals.rows[6],3]]);
  validateBook(f.book);
  validateCellChanges(f.book,[{sheet:f.target.id,key:key(f.row,f.food)},{sheet:f.target.id,key:key(f.row,f.amount)}]);
  const reopened:unknown=JSON.parse(JSON.stringify(f.book));validateBook(reopened);
  const sheet=reopened.sheets.find(sheet=>sheet.id===f.target.id)!;
  expect(restoreRecipePickerSelection(reopened,sheet,f.row,f.food,f.choices())).toEqual(selected);
  setInput(reopened,sheet,f.row,f.amount,'4');
  expect(restoreRecipePickerSelection(reopened,sheet,f.row,f.food,f.choices())?.map(item=>item.quantity)).toEqual([4,.5,3]);
});

it('keeps a serialized unchanged recipe selection and equivalent raw Amount out of a structural transaction',()=>{
  const f=consumptionFixture();f.save();
  getCell(f.target,f.row,f.food).note='Invented retained Food note';
  Object.assign(getCell(f.target,f.row,f.amount),{format:{number:'fraction',wrap:false},fractionInput:'4/2',note:'Invented Amount note'});
  const reopened:unknown=JSON.parse(JSON.stringify(f.book));validateBook(reopened);
  const target=reopened.sheets.find(sheet=>sheet.id===f.target.id)!;
  const before=clone(reopened),food=getCell(target,f.row,f.food),amount=getCell(target,f.row,f.amount);
  saveRecipePickerSelection(reopened,target,f.row,f.food,f.choices(),f.meals.rows[0],2,
    [{row:f.meals.rows[4],quantity:.5},{row:f.meals.rows[6],quantity:3}],f.amount);
  expect(reopened).toEqual(before);
  expect(getCell(target,f.row,f.food)).toBe(food);
  expect(getCell(target,f.row,f.amount)).toBe(amount);
  expect(structuralUndo(before,reopened)).toEqual({patch:[]});
});

it('matches serialized recipe metadata independently of object key order',()=>{
  const f=consumptionFixture();f.save();
  const reopened:unknown=JSON.parse(JSON.stringify(f.book,(_key,value)=>
    value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).reverse()):value));
  validateBook(reopened);
  const target=reopened.sheets.find(sheet=>sheet.id===f.target.id)!;
  const before=clone(reopened),food=getCell(target,f.row,f.food),amount=getCell(target,f.row,f.amount);
  saveRecipePickerSelection(reopened,target,f.row,f.food,f.choices(),f.meals.rows[0],2,
    [{row:f.meals.rows[4],quantity:.5},{row:f.meals.rows[6],quantity:3}],f.amount);
  expect(reopened).toEqual(before);
  expect(getCell(target,f.row,f.food)).toBe(food);
  expect(getCell(target,f.row,f.amount)).toBe(amount);
  expect(structuralUndo(before,reopened)).toEqual({patch:[]});
});

it('preserves factory nutrient cells across an unchanged complete recipe Apply',()=>{
  const f=mappedConsumptionFixture();f.save();applyMealRecipeCalculations(f.book,f.target,f.row);
  const cells=f.table.columns.slice(2,8).map(column=>getCell(f.target,f.row,column.column));
  for(const cell of cells)cell.value=undefined;
  const before=clone(f.book);
  f.save();refreshMealIngredientCalculations(f.book,f.target,f.row);applyMealRecipeCalculations(f.book,f.target,f.row);
  expect(f.book).toEqual(before);
  expect(structuralUndo(before,f.book)).toEqual({patch:[]});
  f.table.columns.slice(2,8).forEach((column,index)=>expect(getCell(f.target,f.row,column.column)).toBe(cells[index]));
});

it('still verifies nutrient results when retained recipe formulas need no replacement',()=>{
  const f=mappedConsumptionFixture();f.save();applyMealRecipeCalculations(f.book,f.target,f.row);
  const source=f.sourceTable.columns.find(column=>column.id===f.fields.nutrients[0])!;
  setInput(f.book,f.sheet,f.meals.rows[0],source.column,"'Bad");
  expect(()=>applyMealRecipeCalculations(f.book,f.target,f.row)).toThrow(/cannot be verified|finite numeric nutrition/);
});

it('still validates source yield before accepting an unchanged recipe selection',()=>{
  const f=consumptionFixture();f.save();
  const portions=f.table.columns.find(field=>field.id===f.fields.portions)!;
  setInput(f.book,f.sheet,f.meals.rows[0],portions.column,'0');
  const before=clone(f.book);
  expect(()=>f.save()).toThrow('positive finite Portions');
  expect(f.book).toEqual(before);
});

it('replaces an associated Food entry with one ordinary linked input and preserves recoverable cell state',()=>{
  const f=consumptionFixture();
  setInput(f.book,f.target,f.row,f.food,'=1');
  const initial=getCell(f.target,f.row,f.food);
  initial.note='Invented recipe note';initial.format={wrap:false,number:'text'};
  f.save();
  const before=clone(f.book),previous=getCell(f.target,f.row,f.food),choice=f.choices().find(choice=>choice.binding.row===f.meals.rows[6])!;
  const binding={...choice.binding};
  f.target.cells[key(f.row,f.food)]=linkedCellInput(previous,binding);
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.food))).toBe(choice.value);
  validateBook(f.book);
  expect(getCell(f.target,f.row,f.food)).toMatchObject({note:initial.note,format:initial.format,calculation:initial.formula});
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.amount))).toBe(2);
  binding.row=f.meals.rows[0];
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.food))).toBe(choice.value);
  const restored=applyUndo(f.book,structuralUndo(before,f.book)).book;
  const target=restored.sheets.find(sheet=>sheet.id===f.target.id)!;
  expect(restoreRecipePickerSelection(restored,target,f.row,f.food,f.choices())?.map(item=>item.quantity)).toEqual([2,.5,3]);
});

it('reopens the associated entry through the native incremental journal using disposable simulated IndexedDB',async()=>{
  const f=consumptionFixture(),before=clone(f.book),name='recipe-entry-'+uid();
  let store=await Store.open(name);
  try{
    const initialized=await store.save(before,0,'Initialize synthetic entry test',false,undefined,{localOnly:true,undoHistory:{undo:[],redo:[]}});
    f.save();f.book.revision++;
    const promotion=structuralUndo(f.book,before),undo=structuralUndo(before,f.book);
    if(!('patch'in undo))throw Error('Expected the native inverse structural recipe patch.');
    const nativeForward=capturePatch(f.book,undo.patch.map(change=>change.path));
    expect(nativeForward.patch.some(change=>change.path[0]==='schema'&&change.value===2)).toBe(true);
    await expect(store.saveChanges(f.book.id,f.book.revision,initialized.version,'Invalid schema journal',[promotion],{undo:[undo],redo:[]})).rejects.toThrow('journal is damaged');
    if(!('patch'in promotion))throw Error('Expected the native structural recipe patch.');
    const omitted={patch:promotion.patch.filter(change=>change.path[0]!=='schema')};
    await expect(store.saveChanges(f.book.id,f.book.revision,initialized.version,'Omitted schema admission',[omitted],{undo:[undo],redo:[]})).rejects.toThrow('complete schema 2 save');
    expect((await store.load())!.version).toBe(initialized.version);
    const admitted=await store.save(f.book,initialized.version,'Admit associated recipe format',false,undefined,{localOnly:true,undoHistory:{undo:[undo],redo:[]}});
    const invalid=clone(getCell(f.target,f.row,f.food));
    invalid.recipeSelection!.addons.push(clone(invalid.recipeSelection!.addons[0]));
    const valid={cells:[{sheet:f.target.id,key:key(f.row,f.food),value:clone(getCell(f.target,f.row,f.food))}]};
    const malformed={cells:[{sheet:f.target.id,key:key(f.row,f.food),value:invalid}]};
    await expect(store.saveChanges(f.book.id,f.book.revision,admitted.version,'Malformed later entry',[valid,malformed],{undo:[undo],redo:[]})).rejects.toThrow('Invalid or duplicated saved recipe add-on');
    expect((await store.load())!.version).toBe(admitted.version);
    const admittedBook=clone(f.book);f.save(2,[{row:f.meals.rows[4],quantity:.75},{row:f.meals.rows[6],quantity:3}]);f.book.revision++;
    const forward=structuralUndo(f.book,admittedBook),editUndo=structuralUndo(admittedBook,f.book);
    await store.saveChanges(f.book.id,f.book.revision,admitted.version,'Edit associated portions',[forward],{undo:[undo,editUndo],redo:[]});
    store.close();store=await Store.open(name);
    const loaded=await store.load();expect(loaded).toBeDefined();
    expect(loaded!.book.schema).toBe(2);
    const sheet=loaded!.book.sheets.find(sheet=>sheet.id===f.target.id)!;
    expect(getCell(sheet,f.row,f.food).recipeSelection).toEqual(getCell(f.target,f.row,f.food).recipeSelection);
    expect(restoreRecipePickerSelection(loaded!.book,sheet,f.row,f.food,f.choices())?.map(item=>item.quantity)).toEqual([2,.75,3]);
    const associated=clone(f.book),choice=f.choices().find(choice=>choice.binding.row===f.meals.rows[6])!;
    f.target.cells[key(f.row,f.food)]=linkedCellInput(getCell(f.target,f.row,f.food),choice.binding);
    f.book.revision++;
    const replacementUndo=structuralUndo(associated,f.book);
    await store.saveChanges(f.book.id,f.book.revision,loaded!.version,'Choose an ordinary linked input',
      [structuralUndo(f.book,associated)],{undo:[undo,editUndo,replacementUndo],redo:[]});
    store.close();store=await Store.open(name);
    const replaced=await store.load();expect(replaced).toBeDefined();
    const target=replaced!.book.sheets.find(sheet=>sheet.id===f.target.id)!;
    expect(getCell(target,f.row,f.food).recipeSelection).toBeUndefined();
    expect(scalar(new Engine(replaced!.book).cell(target.id,f.row,f.food))).toBe(choice.value);
    const restored=applyUndo(replaced!.book,replacementUndo).book;
    expect(restoreRecipePickerSelection(restored,restored.sheets.find(sheet=>sheet.id===target.id)!,f.row,f.food,f.choices())?.map(item=>item.quantity)).toEqual([2,.75,3]);
  }finally{
    store.close();
    await new Promise<void>((resolve,reject)=>{
      const request=indexedDB.deleteDatabase(name);request.onsuccess=()=>resolve();request.onerror=()=>reject(request.error);
    });
  }
});

it('fills recipe entries with destination quantities and independent add-on component identities',()=>{
  const f=consumptionFixture();f.save();
  const next=f.target.rows[1].id;
  setInput(f.book,f.target,next,f.amount,'4');
  fillCells(f.book,f.target,{r1:0,r2:0,c1:0,c2:0},{r1:0,r2:1,c1:0,c2:0});
  const original=getCell(f.target,f.row,f.food).recipeSelection!,copied=getCell(f.target,next,f.food).recipeSelection!;
  expect(copied.main.quantity).toEqual({sheet:f.target.id,row:next,column:f.amount});
  expect(copied.addons.map(item=>item.binding)).toEqual(original.addons.map(item=>item.binding));
  expect(copied.addons.every((item,index)=>item.id!==original.addons[index].id)).toBe(true);
  setInput(f.book,f.target,f.row,f.amount,'10');
  expect(restoreRecipePickerSelection(f.book,f.target,next,f.food,f.choices())?.map(item=>item.quantity)).toEqual([4,.5,3]);
  copied.addons[0].quantity=2;
  expect(original.addons[0].quantity).toBe(.5);
  validateBook(f.book);
});

it('duplicates the consumption sheet without retaining another sheet Amount reference',()=>{
  const f=consumptionFixture();f.save();
  const copied=duplicateSheet(f.book,f.target),row=copied.rows[0].id,food=copied.columns[0].id,amount=copied.columns[1].id;
  const original=getCell(f.target,f.row,f.food).recipeSelection!,selection=getCell(copied,row,food).recipeSelection!;
  expect(selection.main.quantity).toEqual({sheet:copied.id,row,column:amount});
  expect(selection.main.binding).toEqual(original.main.binding);
  expect(selection.addons.every((item,index)=>item.id!==original.addons[index].id)).toBe(true);
  setInput(f.book,copied,row,amount,'7');
  expect(restoreRecipePickerSelection(f.book,f.target,f.row,f.food,f.choices())?.[0].quantity).toBe(2);
  expect(restoreRecipePickerSelection(f.book,copied,row,food,f.choices())?.[0].quantity).toBe(7);
  const next=copied.rows[1].id;
  setInput(f.book,copied,next,amount,'9');
  copied.cells[key(next,food)]=translateCell(getCell(f.target,f.row,f.food),f.book,f.target.id,f.row,f.food,next,food,copied.id,createTranslationContext(f.book));
  expect(getCell(copied,next,food).recipeSelection!.main.quantity).toEqual({sheet:copied.id,row:next,column:amount});
  setInput(f.book,f.target,f.row,f.amount,'12');
  expect(restoreRecipePickerSelection(f.book,copied,next,food,f.choices())?.[0].quantity).toBe(9);
  validateBook(f.book);
});

it('copies cross-sheet quantities as independent values and retains unavailable quantity tombstones',()=>{
  const f=consumptionFixture();f.save();
  const source=getCell(f.target,f.row,f.food),portions=f.table.columns.find(field=>field.id===f.fields.portions)!;
  source.recipeSelection!.main.quantity={sheet:f.sheet.id,row:f.meals.rows[0],column:portions.column};
  const expected=scalar(new Engine(f.book).cell(f.sheet.id,f.meals.rows[0],portions.column));
  const next=f.target.rows[1].id;
  const copied=translateCell(source,f.book,f.target.id,f.row,f.food,next,f.food);
  expect(copied.recipeSelection!.main.quantity).toBe(expected);
  setInput(f.book,f.sheet,f.meals.rows[0],portions.column,'11');
  expect(copied.recipeSelection!.main.quantity).toBe(expected);
  source.recipeSelection!.main.quantity={sheet:f.target.id,row:f.row,column:f.amount,missing:true};
  expect(translateCell(source,f.book,f.target.id,f.row,f.food,next,f.food).recipeSelection!.main.quantity).toEqual(source.recipeSelection!.main.quantity);
  source.recipeSelection!.main.quantity={sheet:f.sheet.id,row:f.meals.rows[0],column:portions.column};
  setInput(f.book,f.sheet,f.meals.rows[0],portions.column,'Unavailable quantity');
  expect(()=>translateCell(source,f.book,f.target.id,f.row,f.food,next,f.food)).toThrow('external consumed quantity is unavailable');
});

it('uses canonical per-portion nutrition once and preserves names through source renames',()=>{
  const f=consumptionFixture();f.save();
  const calories=f.table.columns.find(field=>field.id===f.fields.nutrients[0])!;
  setInput(f.book,f.target,f.row,f.nutrient,`=RECIPEPORTIONS(A1,${f.table.name}[${calories.name}])`);
  let engine=new Engine(f.book);
  expect(scalar(engine.cell(f.target.id,f.row,f.nutrient))).toBe(287.5);
  f.table.name='Renamed source';renameColumn(f.book,f.table,f.label.id,'Renamed label');
  renameColumn(f.book,f.table,calories.id,'Renamed energy');
  move(f.table.columns,0,f.table.columns.length-1);move(f.sheet.columns,0,f.sheet.columns.length-1);
  engine=new Engine(f.book);
  expect(scalar(engine.cell(f.target.id,f.row,f.nutrient))).toBe(287.5);
  expect(scalar(engine.cell(f.target.id,f.row,f.food))).toBe(recipePickerLabel(restoreRecipePickerSelection(f.book,f.target,f.row,f.food,f.choices())!));
  setInput(f.book,f.target,f.row,f.amount,'3');
  engine.invalidate([`${f.target.id}:${key(f.row,f.amount)}`]);
  expect(scalar(engine.cell(f.target.id,f.row,f.nutrient))).toBe(381.25);
});

it('rejects invalid source yields and calculated quantity replacement before changing any input',()=>{
  const f=consumptionFixture();
  setInput(f.book,f.target,f.row,f.amount,'=2');
  let before=clone(f.book);
  expect(()=>f.save()).toThrow('quantity is calculated');
  expect(f.book).toEqual(before);
  setInput(f.book,f.target,f.row,f.amount,'2');
  const portions=f.table.columns.find(field=>field.id===f.fields.portions)!;
  setInput(f.book,f.sheet,f.meals.rows[4],portions.column,'0');
  before=clone(f.book);
  expect(()=>f.save()).toThrow('positive finite Portions');
  expect(f.book).toEqual(before);
});

it('retains deleted-source selections and surfaces their error instead of silently dropping add-ons',()=>{
  const f=consumptionFixture();f.save();
  const before=clone(getCell(f.target,f.row,f.food).recipeSelection);
  f.table.rows=f.table.rows.filter(row=>row!==f.meals.rows[4]);
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.food))).toMatchObject({error:'#REF!'});
  expect(()=>restoreRecipePickerSelection(f.book,f.target,f.row,f.food,f.choices())).toThrow('no longer available');
  expect(getCell(f.target,f.row,f.food).recipeSelection).toEqual(before);
});

it('rejects conflicting input authorities, repeated saved IDs and downgrade admission',()=>{
  const f=consumptionFixture();f.save();
  const cell=getCell(f.target,f.row,f.food);
  f.book.schema=1;
  expect(()=>validateBook(f.book)).toThrow('schema 2');
  f.book.schema=2;cell.binding={...cell.recipeSelection!.main.binding};
  expect(()=>validateBook(f.book)).toThrow('second input authority');
  cell.binding=undefined;cell.recipeSelection!.addons.push(clone(cell.recipeSelection!.addons[0]));
  expect(()=>validateBook(f.book)).toThrow('duplicated');
});

it('keeps schema admission sticky across undo and atomically conflicts recipe edits with plain input',()=>{
  const f=consumptionFixture(),before=clone(f.book);f.save();
  const saved=clone(f.book),undone=applyUndo(f.book,structuralUndo(before,f.book));
  expect(undone.book.schema).toBe(2);
  expect(getCell(undone.book.sheets.find(sheet=>sheet.id===f.target.id)!,f.row,f.food).recipeSelection).toBeUndefined();
  const redone=applyUndo(undone.book,undone.inverse).book;
  expect(getCell(redone.sheets.find(sheet=>sheet.id===f.target.id)!,f.row,f.food).recipeSelection).toEqual(getCell(f.target,f.row,f.food).recipeSelection);
  const local=clone(saved),remote=clone(saved),localSheet=local.sheets.find(sheet=>sheet.id===f.target.id)!,remoteSheet=remote.sheets.find(sheet=>sheet.id===f.target.id)!;
  getCell(localSheet,f.row,f.food).recipeSelection!.addons[0].quantity=2;
  setInput(remote,remoteSheet,f.row,f.food,'Invented manual food');
  const merge=mergeSyncWorkbooks(saved,local,remote);
  expect(merge.conflicts.some(path=>path.endsWith('/input'))).toBe(true);
  expect(getCell(merge.local.sheets.find(sheet=>sheet.id===f.target.id)!,f.row,f.food).recipeSelection?.addons[0].quantity).toBe(2);
  expect(getCell(merge.remote.sheets.find(sheet=>sheet.id===f.target.id)!,f.row,f.food).recipeSelection).toBeUndefined();
});

it('preserves saved selection identities and labels across native table-slot moves and tombstones deletion without aliasing another recipe',()=>{
  const f=consumptionFixture();
  f.sheet.groups=f.sheet.groups.map(group=>({...group,table:f.table.id}));
  f.save();
  const label=scalar(new Engine(f.book).cell(f.target.id,f.row,f.food)),ids=getCell(f.target,f.row,f.food).recipeSelection!.addons.map(item=>item.id);
  editTableAxis(f.book,f.table.id,'row',{kind:'move',ids:[f.meals.rows[4]],boundary:f.sheet.rows.findIndex(row=>row.id===f.table.rows.at(-1)!)+1});
  let target=f.book.sheets.find(sheet=>sheet.id===f.target.id)!;
  expect(scalar(new Engine(f.book).cell(target.id,f.row,f.food))).toBe(label);
  expect(getCell(target,f.row,f.food).recipeSelection!.addons.map(item=>item.id)).toEqual(ids);
  validateBook(f.book);
  const removed=getCell(target,f.row,f.food).recipeSelection!.addons[0].binding.row;
  editTableAxis(f.book,f.table.id,'row',{kind:'delete',ids:[removed]});
  target=f.book.sheets.find(sheet=>sheet.id===f.target.id)!;
  expect(getCell(target,f.row,f.food).recipeSelection!.addons[0]).toMatchObject({id:ids[0],binding:{missing:true}});
  expect(scalar(new Engine(f.book).cell(target.id,f.row,f.food))).toMatchObject({error:'#REF!'});
  validateBook(f.book);
});

it('retains a confirmed association when later source grouping changes, without permitting a newly unrelated add-on',()=>{
  const f=consumptionFixture();f.save();
  const addon=f.meals.rows[4],next=f.meals.rows[10];
  f.sheet.groups[0].members=f.meals.rows.slice(0,8);
  const destination={id:uid(),axis:'row' as const,kind:'summary' as const,table:f.table.id,members:f.meals.rows.slice(10,13),label:'Destination recipe',collapsed:false};
  f.sheet.groups.push(destination);
  moveIntoGroup(f.book,f.sheet,'row',[addon],destination.id,f.table);
  expect(restoreRecipePickerSelection(f.book,f.target,f.row,f.food,f.choices())?.map(item=>[item.choice.binding!.row,item.quantity]))
    .toEqual([[f.meals.rows[0],2],[addon,.5],[f.meals.rows[6],3]]);
  f.save(3);
  expect(restoreRecipePickerSelection(f.book,f.target,f.row,f.food,f.choices())?.[0].quantity).toBe(3);
  expect(()=>f.save(3,[{row:next,quantity:1}])).toThrow('no longer belongs');
});

it('refuses unverified manual main totals and main-only lookups rather than undercounting or double-counting add-ons',()=>{
  const f=consumptionFixture();f.save();
  const calories=f.table.columns.find(field=>field.id===f.fields.nutrients[0])!;
  setInput(f.book,f.target,f.row,f.nutrient,`=RECIPEPORTIONS(A1,${f.table.name}[${calories.name}])`);
  f.sheet.cells[key(f.meals.rows[0],calories.column)]={value:100};
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.nutrient))).toMatchObject({error:'#VALUE!',detail:expect.stringContaining('manual or custom')});
  setInput(f.book,f.target,f.row,f.nutrient,`=XLOOKUP(A1,${f.table.name}[${f.label.name}],${f.table.name}[${calories.name}],0)`);
  expect(scalar(new Engine(f.book).cell(f.target.id,f.row,f.nutrient))).toMatchObject({error:'#VALUE!',detail:expect.stringContaining('RECIPEPORTIONS')});
});

it('uses the formula ownership graph for collapsed add-ons without offering named ingredient rows',()=>{
  const f=fixture(),before=clone(f.book),tree=f.hierarchy(),base=tree.rows.get(f.meals.rows[0])!;
  expect(base.children.map(node=>node.row)).toEqual([f.meals.rows[4],f.meals.rows[6]]);
  expect(tree.rows.has(f.meals.rows[3])).toBe(false);
  expect(f.book).toEqual(before);
  expect(recipePickerSelection(tree,base.row,.5,[])).toEqual([{choice:base.choice,quantity:.5}]);
});

it('keeps each selected portion independent and does not add unselected children or count add-on totals twice',()=>{
  const f=fixture(),base=f.meals.rows[0],a=f.meals.rows[4],b=f.meals.rows[6],engine=new Engine(f.book);
  const selected=recipePickerSelection(f.hierarchy(),base,2,[{row:a,quantity:.5},{row:b,quantity:3}]);
  expect(selected.map(item=>[item.choice.binding!.row,item.quantity])).toEqual([[base,2],[a,.5],[b,3]]);
  const calorie=f.table.columns.find(field=>field.id===f.fields.nutrients[0])!;
  expect(selected.map(item=>Number(scalar(engine.cell(f.sheet.id,item.choice.binding!.row,calorie.column))))).toEqual([93.75,20,30]);
  expect(selected.reduce((total,item)=>total+Number(scalar(engine.cell(f.sheet.id,item.choice.binding!.row,calorie.column)))*item.quantity,0)).toBe(287.5);
});

it('formats zero, one and multiple add-ons without quantities or parsing names and keeps selection identities intact',()=>{
  const f=fixture(),base=f.meals.rows[0],a=f.meals.rows[4],b=f.meals.rows[6];
  f.sheet.cells[key(base,f.label.column)]={value:'Invented loaf - version 3'};
  f.sheet.cells[key(a,f.label.column)]={value:'Sauce & herbs'};
  f.sheet.cells[key(b,f.label.column)]={value:'Spice + broth'};
  const tree=f.hierarchy();
  expect(recipePickerLabel(recipePickerSelection(tree,base,2,[]))).toBe('Invented loaf - version 3');
  expect(recipePickerLabel(recipePickerSelection(tree,base,2,[{row:a,quantity:.5}]))).toBe('Invented loaf - version 3 - Sauce & herbs');
  const selected=recipePickerSelection(tree,base,2,[{row:b,quantity:3},{row:a,quantity:.5}]),before=clone(selected);
  expect(recipePickerLabel(selected)).toBe('Invented loaf - version 3 - Sauce & herbs & Spice + broth');
  expect(selected).toEqual(before);
  f.sheet.cells[key(b,f.label.column)]={value:'Sauce & herbs'};
  expect(recipePickerLabel(recipePickerSelection(f.hierarchy(),base,1,[{row:a,quantity:1},{row:b,quantity:2}]))).toBe('Invented loaf - version 3 - Sauce & herbs & Sauce & herbs');
  expect(()=>recipePickerLabel([])).toThrow('Select a recipe');
});

it('selects grandchildren independently rather than multiplying their quantity by an intermediate recipe',()=>{
  const f=fixture(),base=f.meals.rows[0],a=f.meals.rows[4],grandchild=f.meals.rows[10];
  f.sheet.groups.find(group=>group.members[0]===a)!.members.push(...f.meals.rows.slice(10,13));
  f.sheet.groups.push({id:uid(),axis:'row',kind:'summary',members:f.meals.rows.slice(10,13),label:'Nested add-on',collapsed:false});
  const tree=f.hierarchy(),selected=recipePickerSelection(tree,base,1,[{row:a,quantity:2},{row:grandchild,quantity:.5}]);
  expect(tree.rows.get(grandchild)!.parent).toBe(a);
  expect(selected.map(item=>[item.choice.binding!.row,item.quantity])).toEqual([[base,1],[a,2],[grandchild,.5]]);
  expect(recipePickerSelection(tree,a,3,[{row:grandchild,quantity:.25}]).map(item=>item.choice.binding!.row)).toEqual([a,grandchild]);
});

it('preserves duplicate display labels, source identities and relationship choices through renames',()=>{
  const f=fixture(),a=f.meals.rows[4],b=f.meals.rows[6];
  f.sheet.cells[key(b,f.label.column)]={value:'Invented topping A'};
  f.table.name='Renamed recipes';renameColumn(f.book,f.table,f.label.id,'Renamed recipe label');
  move(f.table.columns,0,f.table.columns.length-1);move(f.sheet.columns,0,f.sheet.columns.length-1);
  const tree=f.hierarchy(),selection=recipePickerSelection(tree,f.meals.rows[0],1,[{row:a,quantity:1},{row:b,quantity:2}]);
  expect(selection.slice(1).map(item=>item.choice.value)).toEqual(['Invented topping A','Invented topping A']);
  expect(selection.slice(1).map(item=>item.choice.binding!.row)).toEqual([a,b]);
});

it('promotes a visible recipe when its source excludes its parent, without inventing another relationship',()=>{
  const f=fixture(),a=f.meals.rows[4],base=f.meals.rows[0],tree=f.hierarchy([base]);
  expect(tree.roots.some(node=>node.row===a)).toBe(true);
  expect(tree.rows.get(a)!.parent).toBeUndefined();
  expect(()=>recipePickerSelection(tree,a,1,[{row:f.meals.rows[6],quantity:1}])).toThrow('no longer belongs');
});

it.each([false,true])('revalidates membership after a whole add-on moves into a different recipe (scoped=%s)',scoped=>{
  const f=fixture(),a=f.meals.rows[4],base=f.meals.rows[0],next=f.meals.rows[10];
  f.sheet.groups[0].members=f.meals.rows.slice(0,8);
  const destination={id:uid(),axis:'row' as const,kind:'summary' as const,...(scoped?{table:f.table.id}:{}),members:f.meals.rows.slice(10,13),label:'Destination recipe',collapsed:false};
  f.sheet.groups.push(destination);
  if(scoped)moveIntoGroup(f.book,f.sheet,'row',[a],destination.id,f.table);
  else moveRows(f.book,f.sheet,[a],f.sheet.rows.findIndex(row=>row.id===f.meals.rows[11]),f.table);
  const tree=f.hierarchy();
  expect(tree.rows.get(a)!.parent).toBe(next);
  expect(()=>recipePickerSelection(tree,base,1,[{row:a,quantity:1}])).toThrow('no longer belongs');
  expect(recipePickerSelection(tree,next,1,[{row:a,quantity:2}])).toHaveLength(2);
});

it('rejects invalid quantities, repeated identities, missing options and conflicting source groups explicitly',()=>{
  const f=fixture(),tree=f.hierarchy(),base=f.meals.rows[0],a=f.meals.rows[4];
  for(const quantity of [0,-1,NaN,Infinity])expect(()=>recipePickerSelection(tree,base,quantity,[])).toThrow('positive finite');
  expect(()=>recipePickerSelection(tree,base,1,[{row:a,quantity:0}])).toThrow('positive finite');
  expect(()=>recipePickerSelection(tree,base,1,[{row:a,quantity:1},{row:a,quantity:2}])).toThrow('only once');
  expect(()=>recipePickerSelection(tree,base,1,[{row:'removed',quantity:1}])).toThrow('no longer available');
  f.sheet.groups.push({id:uid(),axis:'row',kind:'summary',table:f.table.id,members:[base,f.meals.rows[1]],label:'Conflicting recipe',collapsed:false});
  expect(()=>f.hierarchy()).toThrow('conflicting summary groups');
});
