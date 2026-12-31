import {expect,it} from 'vitest';
import {addMasterFood,createMasterDay,isMasterDayMarker,masterLogging,masterDayBlocks} from '../src/day-logging';
import {Engine,scalar} from '../src/formula';
import {addMealIngredient,copyMealFood,createMealExerciseCellReader,createMealExerciseWrapReader,createMealNutritionReader,editMealDayExercise,editMealDayWeight,editMealExerciseCellText,markMealNeedsNutrition,mealNeedsNutrition,mealLogConfig,mealLogContext,mealLogFieldText,mealQuantityMutationColumns,moveMealFood,pasteMealFood,refreshMealIngredientCalculations} from '../src/meal-log';
import {addTableColumns,blankSheet,clone,createDemo,getCell,insertColumn,key,moveColumns,renameColumn,setInput} from '../src/model';
import {applyUndo,capturePatch,structuralUndo,type Patch} from '../src/undo-history';
import {validationChoiceGroups} from '../src/references';
import {validateBook} from '../src/storage';
import {defaultHeaderFormula} from '../src/meal-block';
import {writeIngredientValues} from '../src/ingredient-edit';
import {writeGridBinding,writeGridCell} from '../src/reference-grid';
import {ensureMealDetailColumn} from '../src/meal-fields';
import {captureData} from '../src/food-capture';

function fixture(){
  const book=createDemo(),sheet=blankSheet('Master',7,13);
  const ingredients=book.tables.find(table=>table.name==='Ingredients')!,source=book.sheets.find(sheet=>sheet.id===ingredients.sheet)!;
  renameColumn(book,ingredients,ingredients.columns[0].id,'Ingredients');
  const extra=source.columns.slice(6,11);
  ['Amount','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)'].forEach((name,i)=>setInput(book,source,ingredients.header,extra[i].id,name));
  addTableColumns(book,source,ingredients,extra.map(column=>column.id));
  book.sheets.push(sheet);
  const table={id:'master-log',name:'Master',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,6).map(row=>row.id),
    columns:['Date','Weight','isDay','Food','Calories','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)','Grams','Amount','Unit'].map((name,i)=>({id:'log-field-'+i,column:sheet.columns[i].id,name}))};
  book.tables.push(table);
  const input=(r:number,c:number,value:string)=>setInput(book,sheet,sheet.rows[r].id,sheet.columns[c].id,value);
  table.columns.forEach((field,i)=>input(0,i,field.name));
  for(let r=1;r<6;r++)input(r,2,'=[@Weight]<>""');
  for(const r of [1,4]){input(r,1,'x');input(r,0,`=DATE(2026,11,${r===1?20:21})`);for(let c=4;c<10;c++)input(r,c,defaultHeaderFormula(book,table,table.columns[c].id));}
  for(const r of [2,3,5]){input(r,3,'Synthetic food '+r);input(r,4,'100');input(r,5,'20');}
  sheet.dayLogging=masterLogging(book,sheet).config;sheet.mealLog=mealLogConfig(book,sheet);
  return{book,sheet,table,input};
}
function exerciseFixture(){
  const result=fixture(),{book,sheet,table}=result;
  const column=insertColumn(book,sheet,sheet.columns.length,table);
  setInput(book,sheet,table.header,column.id,'Exercise');
  const field=table.columns.find(field=>field.column===column.id)!;
  sheet.mealLog!.fields.notes=field.id;
  return{...result,exercise:field};
}
it.each([['2/2','1'],['0/3','0'],['-4/2','-2'],['2/4','2/4']] as const)('formats Meal log fraction input %s without rewriting the cell',(input,text)=>{
  const {book,sheet,table}=fixture(),row=sheet.rows[2].id,column=table.columns[11].column;
  sheet.cells[key(row,column)]={value:null,format:{number:'fraction',wrap:false}};
  setInput(book,sheet,row,column,input);
  const before=clone(book),engine=new Engine(book),fields=mealLogContext(book,sheet,engine).fields;
  expect(mealLogFieldText(sheet,row,'amount',fields,engine)).toBe(text);
  expect(getCell(sheet,row,column).fractionInput).toBe(input);
  expect(book).toEqual(before);
  expect(()=>setInput(book,sheet,row,column,'1/0')).toThrow('zero');
  expect(book).toEqual(before);
});
it('pastes copied food cells without rounding, translating formulas while preserving the target day and row identity',()=>{
  const {book,sheet,table,input}=fixture(),from=sheet.rows[2].id,to=sheet.rows[5].id;
  input(2,10,'12.345678');input(2,4,'=K3*2');
  const copy=copyMealFood(book,sheet,from);
  input(2,10,'999');
  const protectedBefore=[1,4,5].map(index=>[0,1,2].map(column=>clone(getCell(sheet,sheet.rows[index].id,sheet.columns[column].id))));
  const rows=clone(table.rows);
  pasteMealFood(book,sheet,to,copy);
  expect(getCell(sheet,to,sheet.columns[10].id).value).toBe(12.345678);
  expect(scalar(new Engine(book).cell(sheet.id,to,sheet.columns[4].id))).toBeCloseTo(24.691356,9);
  expect(getCell(sheet,to,sheet.columns[3].id).value).toBe('Synthetic food 2');
  expect([1,4,5].map(index=>[0,1,2].map(column=>getCell(sheet,sheet.rows[index].id,sheet.columns[column].id)))).toEqual(protectedBefore);
  expect(table.rows).toEqual(rows);validateBook(JSON.parse(JSON.stringify(book)));
});
it('retains the copied Ingredient binding and refuses stale or cross-workbook foods without changing the target',()=>{
  const {book,sheet,table}=fixture(),from=sheet.rows[2].id,to=sheet.rows[3].id;
  const ingredients=book.tables.find(table=>table.name==='Ingredients')!;
  const binding={table:ingredients.id,column:ingredients.columns[0].id,row:ingredients.rows[0]};
  writeGridBinding(book,sheet,from,table.columns[3].column,binding);
  const copy=copyMealFood(book,sheet,from);pasteMealFood(book,sheet,to,copy);
  expect(getCell(sheet,to,table.columns[3].column).binding).toEqual(binding);
  for(const invalid of [{...copy,book:'another-workbook'},{...copy,row:'removed-food'}]){
    const before=clone(book);expect(()=>pasteMealFood(book,sheet,to,invalid)).toThrow();expect(book).toEqual(before);
  }
  const before=clone(book);
  expect(()=>pasteMealFood(book,sheet,sheet.rows[1].id,copy)).toThrow('day header');
  expect(()=>copyMealFood(book,sheet,sheet.rows[1].id)).toThrow('day header');expect(book).toEqual(before);
});
it('copies restaurant metadata with food cells and produces reversible whole-paste history',()=>{
  const {book,sheet,table}=fixture(),from=sheet.rows[2].id,to=sheet.rows[5].id;
  book.foodCapture={schema:2,foods:[],restaurants:[],photos:[],ingredientMappings:[],ingredientDetails:{},ingredientEdits:{},nameVersions:[],
    loggedDetails:{[`${table.id}:${from}`]:{restaurantText:'Synthetic place'},[`${table.id}:${to}`]:{restaurantText:'Old place'}}};
  const before=clone(book),copy=copyMealFood(book,sheet,from);
  pasteMealFood(book,sheet,to,copy);
  expect(book.foodCapture.loggedDetails![`${table.id}:${to}`]).toEqual({restaurantText:'Synthetic place'});
  const pasted=clone(book),undo=structuralUndo(before,book),restored=applyUndo(book,undo);
  expect(restored.book).toEqual(before);expect(applyUndo(restored.book,restored.inverse).book).toEqual(pasted);
  const missingRestaurant={...copy,restaurant:{restaurant:'removed-restaurant'}},current=clone(book);
  expect(()=>pasteMealFood(book,sheet,to,missingRestaurant)).toThrow('restaurant was removed');expect(book).toEqual(current);
});
it('recognizes mapped Exercise body cells after renames and reordering, excluding unrelated sheets, columns and rows',()=>{
  const {book,sheet,table,exercise}=exerciseFixture();
  renameColumn(book,table,exercise.id,'Daily activity');moveColumns(book,sheet,[exercise.column],0);
  const read=createMealExerciseCellReader(book,sheet);
  expect(read(sheet.rows[1].id,exercise.column)).toBe(true);
  expect(read(sheet.rows[2].id,exercise.column)).toBe(true);
  expect(read(table.header,exercise.column)).toBe(false);
  expect(read(sheet.rows[6].id,exercise.column)).toBe(false);
  expect(read(sheet.rows[2].id,table.columns[3].column)).toBe(false);
  const unrelated=blankSheet('Workouts',3,1);book.sheets.push(unrelated);
  book.tables.push({id:'other-workouts',name:'Workouts',sheet:unrelated.id,header:unrelated.rows[0].id,rows:[unrelated.rows[1].id],
    columns:[{id:'other-workout-field',name:'Exercise',column:unrelated.columns[0].id}]});
  expect(createMealExerciseCellReader(book,unrelated)(unrelated.rows[1].id,unrelated.columns[0].id)).toBe(false);
});
it('defaults mapped Exercise wrapping only to summary headers owned by the Master or sheet',()=>{
  const {book,sheet,table,exercise}=exerciseFixture(),row=(index:number)=>sheet.rows[index].id;
  renameColumn(book,table,exercise.id,'Daily activity');moveColumns(book,sheet,[exercise.column],0);
  sheet.groups.push(
    {id:'master-summary',axis:'row',kind:'summary',table:table.id,members:[row(1),row(2)],collapsed:false,label:'Day'},
    {id:'sheet-summary',axis:'row',kind:'summary',members:[row(4),row(5)],collapsed:false,label:'Day'},
    {id:'other-summary',axis:'row',kind:'summary',table:'other',members:[row(3)],collapsed:false,label:'Other'},
    {id:'plain-range',axis:'row',kind:'range',members:[row(2),row(3)],collapsed:false,label:'Range'},
  );
  const before=clone(book),read=createMealExerciseWrapReader(sheet,table.id,createMealExerciseCellReader(book,sheet));
  expect([1,2,3,4,5].map(index=>read(row(index),exercise.column))).toEqual([true,false,false,true,false]);
  expect(read(table.header,exercise.column)).toBe(false);
  expect(read(row(1),table.columns.find(column=>column.id!==exercise.id)!.column)).toBe(false);
  expect(book).toEqual(before);
});
it('honors explicit Exercise wrap off and on across serialization without altering other formatting or text',()=>{
  const {book,sheet,table,exercise}=exerciseFixture(),summary=sheet.rows[1].id,food=sheet.rows[2].id;
  sheet.groups.push({id:'wrap-summary',axis:'row',kind:'summary',table:table.id,members:[summary,food],collapsed:false,label:'Day'});
  editMealExerciseCellText(book,sheet,summary,exercise.column,"Walk\nStretch");editMealExerciseCellText(book,sheet,food,exercise.column,"Ordinary\nNote");
  getCell(sheet,summary,exercise.column).format={wrap:false,bold:true};
  getCell(sheet,food,exercise.column).format={wrap:true,color:'#123456'};
  const saved=JSON.parse(JSON.stringify(book)) as typeof book;validateBook(saved);
  const restored=saved.sheets.find(item=>item.id===sheet.id)!;
  const read=createMealExerciseWrapReader(restored,table.id,createMealExerciseCellReader(saved,restored));
  expect(read(summary,exercise.column)).toBe(false);expect(read(food,exercise.column)).toBe(true);
  expect(getCell(restored,summary,exercise.column)).toMatchObject({value:"Walk\nStretch",format:{wrap:false,bold:true}});
  expect(getCell(restored,food,exercise.column)).toMatchObject({value:"Ordinary\nNote",format:{wrap:true,color:'#123456'}});
  delete getCell(restored,summary,exercise.column).format!.wrap;
  delete getCell(restored,food,exercise.column).format!.wrap;
  expect(read(summary,exercise.column)).toBe(true);expect(read(food,exercise.column)).toBe(false);
});
it('wraps logical day summaries without row groups and retains individual overrides after column moves',()=>{
  const {book,sheet,table,exercise}=exerciseFixture();
  renameColumn(book,table,exercise.id,'Daily activity');moveColumns(book,sheet,[exercise.column],0);
  const summary=sheet.rows[1].id,ordinary=sheet.rows[2].id,before=clone(book),engine=new Engine(book),marker=masterLogging(book,sheet).marker;
  const read=createMealExerciseWrapReader(sheet,table.id,createMealExerciseCellReader(book,sheet),row=>isMasterDayMarker(scalar(engine.cell(sheet.id,row,marker.column))));
  expect(read(summary,exercise.column)).toBe(true);expect(read(ordinary,exercise.column)).toBe(false);
  expect(book).toEqual(before);
  sheet.cells[key(summary,exercise.column)]={format:{wrap:false}};
  sheet.cells[key(ordinary,exercise.column)]={format:{wrap:true}};
  expect(read(summary,exercise.column)).toBe(false);expect(read(ordinary,exercise.column)).toBe(true);
});
it('does not spread individual or column wrap choices to future Exercise foods or day summaries',()=>{
  const {book,sheet,table,exercise}=exerciseFixture();
  Object.assign(exercise,{wrap:true});sheet.columns.find(column=>column.id===exercise.column)!.wrap=true;
  for(const index of [2,3,5])sheet.cells[key(sheet.rows[index].id,exercise.column)]={format:{wrap:true,bold:true,color:'#123456'}};
  renameColumn(book,table,exercise.id,'Daily activity');moveColumns(book,sheet,[exercise.column],0);
  const originalRow=sheet.rows[2].id,original=clone(getCell(sheet,originalRow,exercise.column)),day=sheet.rows[1].id;
  const added=addMasterFood(book,sheet,day);
  expect(getCell(sheet,added,exercise.column).format?.wrap).toBeUndefined();
  expect(getCell(sheet,originalRow,exercise.column)).toEqual(original);
  sheet.dayLogging!.pullExercise=false;
  const next=createMasterDay(book,sheet,false,false,{date:49000,advance:false}).row,nextFood=addMasterFood(book,sheet,next);
  const saved=JSON.parse(JSON.stringify(book)) as typeof book;validateBook(saved);
  const page=saved.sheets.find(item=>item.id===sheet.id)!,engine=new Engine(saved),marker=masterLogging(saved,page).marker;
  const read=createMealExerciseWrapReader(page,table.id,createMealExerciseCellReader(saved,page),row=>isMasterDayMarker(scalar(engine.cell(page.id,row,marker.column))));
  expect(read(day,exercise.column)).toBe(true);expect(read(next,exercise.column)).toBe(true);
  expect(read(added,exercise.column)).toBe(false);expect(read(nextFood,exercise.column)).toBe(false);
  expect(read(originalRow,exercise.column)).toBe(true);
});
it('reads each needed logical marker once without eagerly scanning dates or unrelated cells',()=>{
  const {book,sheet,table,exercise}=exerciseFixture(),summary=sheet.rows[1].id,ordinary=sheet.rows[2].id,reads:string[]=[];
  const read=createMealExerciseWrapReader(sheet,table.id,createMealExerciseCellReader(book,sheet),row=>{reads.push(row);return row===summary;});
  expect(reads).toEqual([]);expect(read(summary,table.columns[0].column)).toBe(false);expect(read(table.header,exercise.column)).toBe(false);
  expect(reads).toEqual([]);expect(read(summary,exercise.column)).toBe(true);expect(read(summary,exercise.column)).toBe(true);
  expect(read(ordinary,exercise.column)).toBe(false);expect(read(ordinary,exercise.column)).toBe(false);expect(reads).toEqual([summary,ordinary]);
  sheet.cells[key(ordinary,exercise.column)]={format:{wrap:true}};expect(read(ordinary,exercise.column)).toBe(true);expect(reads).toEqual([summary,ordinary]);
});
it('does not enable multiline editing for stale or structural Exercise mappings or overlapping table headers',()=>{
  const {book,sheet,table,exercise}=exerciseFixture(),row=sheet.rows[1].id;
  for(const target of ['missing-field',sheet.dayLogging!.date,sheet.dayLogging!.marker,sheet.dayLogging!.label]){
    sheet.mealLog!.fields.notes=target;
    const column=table.columns.find(field=>field.id===target)?.column??exercise.column;
    expect(createMealExerciseCellReader(book,sheet)(row,column)).toBe(false);
  }
  sheet.mealLog!.fields.notes=exercise.id;
  const other={id:'exercise-editor-overlap',name:'Other',sheet:sheet.id,header:row,rows:[sheet.rows[2].id],columns:[{id:'other-exercise',column:exercise.column,name:'Other header'}]};
  book.tables.push(other);
  expect(createMealExerciseCellReader(book,sheet)(row,exercise.column)).toBe(false);
  other.columns[0].column=table.columns[3].column;
  expect(createMealExerciseCellReader(book,sheet)(row,exercise.column)).toBe(true);
  sheet.mealLog!.table='missing-table';
  expect(createMealExerciseCellReader(book,sheet)(row,exercise.column)).toBe(false);
});
it('preserves every Exercise body-cell line, including blank outer lines in a units source, without changing other data',()=>{
  const {book,sheet,table,exercise}=exerciseFixture(),row=sheet.rows[2].id;
  (book.references??=[]).push({id:'exercise-editor-units',name:'Exercise units',kind:'units',table:table.id,column:exercise.id,archivedRows:[]});
  const original=clone(book),value="\n  Walk  \n\n'Stretch\n";
  editMealExerciseCellText(book,sheet,row,exercise.column,value);
  expect(getCell(sheet,row,exercise.column).value).toBe(value);
  expect(getCell(sheet,row,exercise.column).formula).toBeUndefined();
  const expected=clone(original);
  expected.sheets.find(item=>item.id===sheet.id)!.cells[`${row}:${exercise.column}`]=clone(getCell(sheet,row,exercise.column));
  expect(book).toEqual(expected);validateBook(JSON.parse(JSON.stringify(book)));
  const inverse={cells:[{sheet:sheet.id,key:`${row}:${exercise.column}`,value:original.sheets.find(item=>item.id===sheet.id)!.cells[`${row}:${exercise.column}`]}]};
  expect(applyUndo(book,inverse).book).toEqual(original);
  for(const target of [table.header,sheet.rows[6].id]){
    const before=clone(book);expect(()=>editMealExerciseCellText(book,sheet,target,exercise.column,value)).toThrow('mapped Master Exercise body cell');expect(book).toEqual(before);
  }
});
it('writes literal multiline Exercise only to the mapped day header after field rename and reorder, preserving food Notes and Undo',()=>{
  const {book,sheet,table,exercise}=exerciseFixture(),header=sheet.rows[1].id,food=sheet.rows[2].id;
  renameColumn(book,table,exercise.id,'Daily activity');moveColumns(book,sheet,[exercise.column],0);
  setInput(book,sheet,food,exercise.column,"'Keep food notes");
  const original=clone(book),engine=new Engine(book),blocks=mealLogContext(book,sheet,engine).blocks;
  const text='=SUM(A1:A2)\nWalk 30 min\n  Stretch  ';
  editMealDayExercise(book,sheet,header,text,engine);
  engine.invalidate([`${sheet.id}:${header}:${exercise.column}`]);
  expect(getCell(sheet,header,exercise.column).value).toBe(text);
  expect(getCell(sheet,header,exercise.column).formula).toBeUndefined();
  expect(getCell(sheet,food,exercise.column).value).toBe('Keep food notes');
  const expected=clone(original);expected.sheets.find(item=>item.id===sheet.id)!.cells[`${header}:${exercise.column}`]=clone(getCell(sheet,header,exercise.column));
  expect(book).toEqual(expected);expect(mealLogContext(book,sheet,engine).blocks).toEqual(blocks);
  validateBook(JSON.parse(JSON.stringify(book)));
  const inverse={cells:[{sheet:sheet.id,key:`${header}:${exercise.column}`,value:original.sheets.find(item=>item.id===sheet.id)!.cells[`${header}:${exercise.column}`]}]};
  expect(applyUndo(book,inverse).book).toEqual(original);
  editMealDayExercise(book,sheet,header,'',engine);
  expect(getCell(sheet,header,exercise.column).value).toBe('');
  expect(getCell(sheet,food,exercise.column).value).toBe('Keep food notes');
});
it('rejects stale day headers and missing or structural Exercise mappings before writing',()=>{
  const {book,sheet,exercise}=exerciseFixture();
  for(const row of ['missing-row',sheet.rows[2].id]){
    const before=clone(book);expect(()=>editMealDayExercise(book,sheet,row,'Run')).toThrow('logging day changed');expect(book).toEqual(before);
  }
  for(const target of ['missing-field',sheet.dayLogging!.label]){
    sheet.mealLog!.fields.notes=target;
    const before=clone(book);expect(()=>editMealDayExercise(book,sheet,sheet.rows[1].id,'Run')).toThrow('mapped Master Exercise');expect(book).toEqual(before);
  }
  sheet.mealLog!.fields.notes=exercise.id;
});
it('rejects accepted table-header overlaps before Exercise writes while allowing disjoint headers on the same row',()=>{
  const {book,sheet,table,exercise}=exerciseFixture(),header=sheet.rows[1].id;
  setInput(book,sheet,header,exercise.column,"'Other header");
  const other={id:'exercise-overlap',name:'Exercise overlap',sheet:sheet.id,header,rows:[sheet.rows[2].id],
    columns:[{id:'exercise-overlap-field',column:exercise.column,name:'Other header'}]};
  book.tables.push(other);validateBook(book);
  for(const text of ['Run','']){
    const before=clone(book);
    expect(()=>editMealDayExercise(book,sheet,header,text)).toThrow('table header');
    expect(book).toEqual(before);
  }
  other.columns[0].column=table.columns[3].column;
  setInput(book,sheet,header,other.columns[0].column,'Other header');
  validateBook(book);
  const before=clone(book),text='Walk\n  Stretch  ';
  editMealDayExercise(book,sheet,header,text);
  const expected=clone(before);
  expected.sheets.find(item=>item.id===sheet.id)!.cells[`${header}:${exercise.column}`]=clone(getCell(sheet,header,exercise.column));
  expect(getCell(sheet,header,exercise.column).value).toBe(text);
  expect(book).toEqual(expected);
});
it('preserves literal Exercise text when its mapped field is also a units list',()=>{
  const {book,sheet,table,exercise}=exerciseFixture(),header=sheet.rows[1].id;
  (book.references??=[]).push({id:'exercise-unit-overlap',name:'Exercise unit overlap',kind:'units',table:table.id,column:exercise.id,archivedRows:[]});
  validateBook(book);
  const before=clone(book),text='  Run\n  Stretch  ';
  editMealDayExercise(book,sheet,header,text);
  const expected=clone(before);
  expected.sheets.find(item=>item.id===sheet.id)!.cells[`${header}:${exercise.column}`]=clone(getCell(sheet,header,exercise.column));
  expect(getCell(sheet,header,exercise.column).value).toBe(text);
  expect(book).toEqual(expected);validateBook(book);
});
it('rejects indirect grams header writes before direct or dropdown quantity mutations',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id;
  input(2,10,'50');input(2,11,'50');input(2,12,"'g");
  const added=addMealIngredient(book,sheet,row);
  writeGridCell(book,sheet,row,table.columns[10].column,'75');
  book.tables.push({id:'foreign-grams-header',name:'Foreign grams',sheet:sheet.id,header:row,rows:[],columns:[{id:'foreign-grams-field',column:table.columns[10].column,name:'75'}]});
  validateBook(book);
  const before=clone(book),source=book.tables.find(table=>table.id===added.table)!;
  expect.soft(()=>mealQuantityMutationColumns(book,sheet,row,table.columns[11].column)).toThrow('Table headers must be names');
  expect.soft(()=>writeGridCell(book,sheet,row,table.columns[11].column,'100')).toThrow('Table headers must be names');
  expect.soft(book).toEqual(before);
  expect.soft(()=>writeGridBinding(book,sheet,row,table.columns[12].column,{table:source.id,row:added.row,column:sheet.mealLog!.ingredients!.fields.unit!})).toThrow('Table headers must be names');
  expect(book).toEqual(before);
});
it('rejects promotion into a foreign macro header before adding or linking an Ingredient',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id;
  input(2,10,'50');input(2,11,'50');input(2,12,"'g");
  for(const [field,value] of [['raw','TRUE'],['notes','=Retain literal context']] as const){
    const column=ensureMealDetailColumn(book,sheet,table,field,sheet.mealLog!.fields);
    setInput(book,sheet,row,column.column,field==='notes'?"'"+value:value);
  }
  book.tables.push({id:'foreign-macro-header',name:'Foreign macros',sheet:sheet.id,header:row,rows:[],columns:[{id:'foreign-macro-field',column:table.columns[4].column,name:'100'}]});
  validateBook(book);
  const before=clone(book);
  expect.soft(()=>addMealIngredient(book,sheet,row)).toThrow('Table headers must be names');
  expect(book).toEqual(before);
});
it('restores grams with effective partial mappings and captures both cells for Undo and Redo',()=>{
  for(const missing of [['amount','unit'],['food','weight']] as const){
    const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id,grams=table.columns[10].column,amount=table.columns[11].column;
    input(2,10,'50');input(2,11,'50');input(2,12,"'g");
    addMealIngredient(book,sheet,row);writeGridCell(book,sheet,row,grams,'75');
    for(const field of missing)delete sheet.mealLog!.fields[field];
    validateBook(book);
    expect(mealLogContext(book,sheet).fields.get('amount')!.column).toBe(amount);
    const columns=mealQuantityMutationColumns(book,sheet,row,amount);
    expect.soft(columns).toEqual([amount,grams]);
    const paths:Patch['path'][]=columns.map(column=>['sheets',book.sheets.indexOf(sheet),'cells',`${row}:${column}`]),inverse=capturePatch(book,paths);
    writeGridCell(book,sheet,row,amount,'100');
    const forward=capturePatch(book,paths);
    expect.soft(scalar(new Engine(book).cell(sheet.id,row,grams))).toBe(100);
    expect.soft(scalar(new Engine(book).cell(sheet.id,row,table.columns[4].column))).toBe(200);
    const undone=applyUndo(book,inverse).book;
    expect(scalar(new Engine(undone).cell(sheet.id,row,grams))).toBe(75);
    expect(scalar(new Engine(undone).cell(sheet.id,row,table.columns[4].column))).toBe(150);
    const redone=applyUndo(undone,forward).book;
    expect(scalar(new Engine(redone).cell(sheet.id,row,grams))).toBe(100);
    expect(scalar(new Engine(redone).cell(sheet.id,row,table.columns[4].column))).toBe(200);
    validateBook(redone);
  }
});
it('preserves entered grams during promotion when an editable quantity field is absent',()=>{
  for(const missing of ['amount','unit'] as const){
    const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id,grams=table.columns[10].column,calories=table.columns[4].column;
    input(2,10,'50');input(2,11,'50');input(2,12,"'g");
    const absent=sheet.mealLog!.fields[missing];
    table.columns=table.columns.filter(column=>column.id!==absent);
    delete sheet.mealLog!.fields[missing];
    validateBook(book);
    addMealIngredient(book,sheet,row);
    expect.soft(getCell(sheet,row,grams).value).toBe(50);
    expect.soft(scalar(new Engine(book).cell(sheet.id,row,grams))).toBe(50);
    expect.soft(scalar(new Engine(book).cell(sheet.id,row,calories))).toBe(100);
    validateBook(book);
  }
});
it.each(["'g",'="g"','=""'])('preserves entered grams when adding an Ingredient cannot establish a consumed quantity pair (%s)',unit=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id,grams=table.columns[10].column,amount=table.columns[11].column,unitColumn=table.columns[12].column;
  input(2,10,'50');input(2,11,'');input(2,12,unit);
  const originalGrams=clone(getCell(sheet,row,grams)),originalAmount=clone(getCell(sheet,row,amount)),originalUnit=clone(getCell(sheet,row,unitColumn)),before=clone(book);
  const identity=addMealIngredient(book,sheet,row);
  expect(getCell(sheet,row,grams)).toEqual(originalGrams);
  expect(getCell(sheet,row,amount)).toEqual(originalAmount);expect(getCell(sheet,row,unitColumn)).toEqual(originalUnit);
  expect(scalar(new Engine(book).cell(sheet.id,row,grams))).toBe(50);
  writeIngredientValues(book,identity,{weight:'100',amount:'100',unit:'g',calories:'200',protein:'20',fat:'0',carbs:'0',sugar:'0',sodium:'0'});
  const engine=new Engine(book);
  expect(scalar(engine.cell(sheet.id,row,grams))).toBe(50);
  expect(scalar(engine.cell(sheet.id,row,table.columns[4].column))).toBe(100);
  expect(applyUndo(book,structuralUndo(before,book)).book).toEqual(before);validateBook(book);
});
it('allows promotion with a disjoint header or an unchanged custom formula header on the same row',()=>{
  for(const custom of [false,true]){
    const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id,column=table.columns[custom?4:0].column;
    input(2,10,'50');input(2,11,'50');input(2,12,"'g");
    input(2,custom?4:0,custom?'=100':"'Synthetic header");
    book.tables.push({id:'unaffected-header',name:'Unaffected header',sheet:sheet.id,header:row,rows:[],columns:[{id:'unaffected-field',column,name:custom?'100':'Synthetic header'}]});
    validateBook(book);
    const before=clone(getCell(sheet,row,column));
    addMealIngredient(book,sheet,row);
    expect(getCell(sheet,row,column)).toEqual(before);
    validateBook(book);
  }
});
it('inserts directly below a food and creates the owning summary without changing other days or totals',()=>{
  const {book,sheet,table}=fixture(),header=sheet.rows[1].id,original=sheet.rows[2].id,last=sheet.rows[3].id,other=sheet.rows[4].id;
  const added=addMasterFood(book,sheet,original,{after:original});
  expect(masterDayBlocks(book,sheet)[0].rows).toEqual([header,original,added,last]);
  const group=sheet.groups.find(group=>group.kind==='summary'&&group.members[0]===header)!;
  expect(group.members).toEqual([header,original,added,last]);expect(group.members).not.toContain(other);
  setInput(book,sheet,added,table.columns[4].column,'30');
  expect(scalar(new Engine(book).cell(sheet.id,header,table.columns[4].column))).toBe(230);
  validateBook(book);
});
it('retains live field identities and formulas after column moves and names change',()=>{
  const {book,sheet,table}=fixture(),food=sheet.rows[2].id,header=sheet.rows[1].id;
  for(const column of table.columns)renameColumn(book,table,column.id,'Renamed '+column.id);
  moveColumns(book,sheet,[table.columns[4].column],0);
  const fields=mealLogContext(book,sheet).fields;
  expect(fields.get('calories')!.id).toBe('log-field-4');
  setInput(book,sheet,food,fields.get('calories')!.column,'321');
  expect(scalar(new Engine(book).cell(sheet.id,header,fields.get('calories')!.column))).toBe(421);
  validateBook(book);
});
it('indexes nutrition membership once per view and resolves fresh membership and renamed fields on the next view',()=>{
  const {book,sheet,table}=fixture(),rows=[...table.rows],engine=new Engine(book),expected=rows.map(row=>mealNeedsNutrition(book,sheet,row,engine));
  let visits=0;
  table.rows=new Proxy(table.rows,{get(target,key,receiver){if(typeof key==='string'&&/^\d+$/.test(key))visits++;return Reflect.get(target,key,receiver);}});
  const read=createMealNutritionReader(book,sheet,engine);
  expect(rows.map(read)).toEqual(expected);expect(visits).toBeLessThanOrEqual(rows.length*2);
  const row=sheet.rows[2].id;expect(read(row)).toBe(true);
  table.rows=rows.filter(id=>id!==row);
  expect(createMealNutritionReader(book,sheet,new Engine(book))(row)).toBe(false);
  for(const column of table.columns)renameColumn(book,table,column.id,'Renamed '+column.id);
  table.rows.unshift(row);
  expect(createMealNutritionReader(book,sheet,new Engine(book))(row)).toBe(true);
});
it('keeps day boundaries, groups, formulas and cursor intact through blank, zero and decimal Weight edits after a column rename and move',()=>{
  const {book,sheet,table}=fixture(),header=sheet.rows[4].id,weight=table.columns[1];
  sheet.groups=masterDayBlocks(book,sheet).map(block=>({id:'day-'+block.header,axis:'row',kind:'summary',members:block.rows,collapsed:false,label:'Synthetic day'}));
  renameColumn(book,table,weight.id,'Measured weight');moveColumns(book,sheet,[weight.column],0);
  const expected=clone(book),blocks=masterDayBlocks(book,sheet),engine=new Engine(book),address=`${header}:${weight.column}`;
  for(const [value,result] of [['','x'],[' ','x'],['0',0],['68.25',68.25],['','x'],['(Tues)','(Tues)']] as const){
    editMealDayWeight(book,sheet,header,value,engine);
    expect(getCell(sheet,header,weight.column).value).toBe(result);
    expected.sheets.find(source=>source.id===sheet.id)!.cells[address]=clone(getCell(sheet,header,weight.column));
    expect(book).toEqual(expected);expect(masterDayBlocks(book,sheet,engine)).toEqual(blocks);validateBook(book);
  }
});
it('rejects missing, food and demoted day targets without writing Weight or changing day membership',()=>{
  const {book,sheet,input}=fixture(),header=sheet.rows[4].id;
  input(4,1,'');
  for(const row of ['missing-row',sheet.rows[2].id,header]){
    const before=clone(book);
    expect(()=>editMealDayWeight(book,sheet,row,'68.25')).toThrow('day header changed');
    expect(book).toEqual(before);
  }
});
it('rolls back empty literals and invalid Weight formulas without poisoning day calculations, while allowing valid formulas',()=>{
  const {book,sheet,table}=fixture(),header=sheet.rows[4].id,engine=new Engine(book),blocks=masterDayBlocks(book,sheet,engine);
  for(const value of ["'",'=""','=NA()','=']){
    const before=clone(book);
    expect(()=>editMealDayWeight(book,sheet,header,value,engine)).toThrow();
    expect(book).toEqual(before);expect(masterDayBlocks(book,sheet,engine)).toEqual(blocks);
  }
  editMealDayWeight(book,sheet,header,'=60+8',engine);
  expect(scalar(engine.cell(sheet.id,header,table.columns[1].column))).toBe(68);
  expect(masterDayBlocks(book,sheet,engine)).toEqual(blocks);validateBook(book);
});
it('fills blank linked nutrition including zero and retargets only its own calculations when Food changes',()=>{
  const {book,sheet,input}=fixture(),row=sheet.rows[3].id;
  for(let column=4;column<10;column++){input(2,column,'0');input(3,column,'');}
  input(2,10,'25');input(2,11,'1');input(2,12,'each');
  const first=addMealIngredient(book,sheet,sheet.rows[2].id);
  for(const [index,value]of [70,1,2,12,6,10].entries())input(5,index+4,String(value));
  input(5,10,'25');input(5,11,'1');input(5,12,'each');
  const second=addMealIngredient(book,sheet,sheet.rows[5].id);
  const context=mealLogContext(book,sheet),food=context.fields.get('food')!.column;
  const label=book.tables.find(table=>table.id===first.table)!.columns.find(column=>column.name==='Ingredients')!.id;
  input(3,11,'2');input(3,12,'each');
  sheet.cells[`${row}:${food}`]={binding:{...first,column:label}};
  refreshMealIngredientCalculations(book,sheet,row,context);
  const read=()=>[4,5,6,7,8,9].map(column=>scalar(new Engine(book).cell(sheet.id,row,sheet.columns[column].id)));
  expect(read()).toEqual([0,0,0,0,0,0]);
  const protein=`${row}:${context.fields.get('protein')!.column}`,retained=sheet.cells[protein].formula!;
  sheet.cells[protein]={value:999,calculation:retained};
  input(3,7,'=11');
  const custom=getCell(sheet,row,context.fields.get('carbs')!.column).formula;
  sheet.cells[`${row}:${food}`]={binding:{...second,column:label}};
  refreshMealIngredientCalculations(book,sheet,row,context);
  expect(read()).toEqual([140,999,4,11,12,20]);
  expect(sheet.cells[protein].calculation).not.toEqual(retained);
  expect(getCell(sheet,row,context.fields.get('carbs')!.column).formula).toEqual(custom);
  expect(getCell(sheet,row,context.fields.get('amount')!.column).value).toBe(2);
  expect(getCell(sheet,row,context.fields.get('unit')!.column).value).toBe('each');
  validateBook(book);
});
it.each([1,4,5] as const)('copies manual nutrition to Ingredients and reverses it with Undo without downgrading schema %s',schema=>{
  const {book,sheet,input}=fixture();input(2,10,'300');
  captureData(book).schema=schema;
  const row=sheet.rows[2].id,before=clone(book),food=mealLogContext(book,sheet).fields.get('food')!,added=addMealIngredient(book,sheet,row),target=book.tables.find(table=>table.id===added.table)!,destination=book.sheets.find(sheet=>sheet.id===target.sheet)!;
  const read=(name:string)=>scalar(new Engine(book).cell(destination.id,added.row,target.columns.find(field=>field.name===name)!.column));
  expect(read('Grams')).toBe(300);expect(read('Amount')).toBe(300);expect(read('Unit')).toBe('g');
  expect(read('Calories (kcal)')).toBe(100);expect(read('Protein (g)')).toBe(20);
  const fields=mealLogContext(book,sheet).fields;
  const promoted=new Set([...fields].filter(([field])=>field!=='notes').map(([,column])=>`${row}:${column.column}`));
  for(const [address,cell]of Object.entries(before.sheets.find(source=>source.id===sheet.id)!.cells))if(!promoted.has(address)&&(cell.value!==null&&cell.value!==undefined&&cell.value!==''||cell.formula||cell.binding))expect(sheet.cells[address]).toEqual(cell);
  for(const field of ['weight','calories','protein','fat','carbs','sugar','sodium'] as const)expect(getCell(sheet,row,fields.get(field)!.column).formula).toBeDefined();
  expect(getCell(sheet,row,food.column).binding).toEqual({table:target.id,row:added.row,column:target.columns.find(field=>field.name==='Ingredients')!.id});
  expect(validationChoiceGroups(book,sheet.validations.find(source=>source.rows.includes(row))!,row,food.column,new Engine(book)).some(group=>group.choices.some(choice=>choice.binding?.row===added.row))).toBe(true);
  const restored=applyUndo(book,structuralUndo(before,book)).book;
  if(schema===5){expect(book.foodCapture!.schema).toBe(5);expect(restored.foodCapture!.schema).toBe(5);}
  expect(restored.sheets.find(source=>source.id===sheet.id)!.cells[`${row}:${food.column}`]).toEqual(before.sheets.find(source=>source.id===sheet.id)!.cells[`${row}:${food.column}`]);
  expect(restored.tables.find(table=>table.id===target.id)!.rows).not.toContain(added.row);
  expect(()=>addMealIngredient(book,sheet,row)).toThrow('already exists');validateBook(book);
});
it('promotes manual nutrition to live Ingredient formulas through quantity edits and column changes',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id,values=[100,20,0,30,4,8];
  values.forEach((value,index)=>input(2,index+4,String(value)));
  input(2,10,'50');input(2,11,'50');input(2,12,'g');
  const nutritionColumns=table.columns.slice(4,10).map(column=>column.column),gramsColumn=table.columns[10].column;
  const before=clone(book),identity=addMealIngredient(book,sheet,row);
  const read=()=>nutritionColumns.map(column=>scalar(new Engine(book).cell(sheet.id,row,column)));
  const grams=()=>scalar(new Engine(book).cell(sheet.id,row,gramsColumn));
  for(const column of table.columns.slice(4,11))expect(getCell(sheet,row,column.column).formula).toBeDefined();
  expect(read()).toEqual(values);expect(grams()).toBe(50);
  writeGridCell(book,sheet,row,table.columns[11].column,'100');
  expect(grams()).toBe(100);expect(read()).toEqual(values.map(value=>value*2));
  writeGridCell(book,sheet,row,table.columns[11].column,'0.1');
  writeGridCell(book,sheet,row,table.columns[12].column,'kg',true);
  expect(grams()).toBe(100);expect(read()).toEqual(values.map(value=>value*2));
  writeGridCell(book,sheet,row,table.columns[10].column,'150');
  expect(grams()).toBe(150);expect(read()).toEqual(values.map(value=>value*3));
  writeGridCell(book,sheet,row,table.columns[12].column,'g',true);
  writeGridCell(book,sheet,row,table.columns[11].column,'75');
  expect(grams()).toBe(75);expect(read()).toEqual(values.map(value=>value*1.5));
  const source=book.tables.find(table=>table.id===identity.table)!,origin=book.sheets.find(sheet=>sheet.id===source.sheet)!;
  for(const column of source.columns)renameColumn(book,source,column.id,'Renamed '+column.id);
  for(const column of table.columns)renameColumn(book,table,column.id,'Renamed '+column.id);
  moveColumns(book,origin,[source.columns[1].column],0);
  moveColumns(book,sheet,[table.columns[10].column],0);
  expect(grams()).toBe(75);expect(read()).toEqual(values.map(value=>value*1.5));
  expect(applyUndo(book,structuralUndo(before,book)).book).toEqual(before);
  validateBook(book);
});
it('retargets promoted grams while preserving explicit overrides until Amount or Unit changes',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id,other=sheet.rows[5].id;
  for(const [index,value]of [100,20,0,30,4,8].entries())input(2,index+4,String(value));
  input(2,10,'40');input(2,11,'1');input(2,12,'each');
  for(const [index,value]of [200,40,0,60,8,16].entries())input(5,index+4,String(value));
  input(5,10,'100');input(5,11,'1');input(5,12,'each');
  const first=addMealIngredient(book,sheet,row),second=addMealIngredient(book,sheet,other);
  const context=mealLogContext(book,sheet),food=context.fields.get('food')!.column;
  const source=book.tables.find(table=>table.id===first.table)!,name=source.columns.find(column=>column.name==='Ingredients')!.id;
  const read=(column:number)=>scalar(new Engine(book).cell(sheet.id,row,table.columns[column].column));
  sheet.cells[`${row}:${food}`]={binding:{...second,column:name}};
  refreshMealIngredientCalculations(book,sheet,row,context);
  expect(read(10)).toBe(100);expect(read(4)).toBe(200);
  writeGridCell(book,sheet,row,table.columns[10].column,'50');
  sheet.cells[`${row}:${food}`]={binding:{...first,column:name}};
  refreshMealIngredientCalculations(book,sheet,row,context);
  expect(read(10)).toBe(50);expect(read(4)).toBe(125);
  writeGridCell(book,sheet,row,table.columns[11].column,'2');
  expect(read(10)).toBe(80);expect(read(4)).toBe(200);
  validateBook(book);
});
it('preserves custom formulas, retained calculations and cell metadata when promoting a grams-only portion',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id;
  [100,20,0,30,4,8].forEach((value,index)=>input(2,index+4,String(value)));
  input(2,4,'=987');input(2,4,'100');input(2,6,'=0');input(2,10,'50');
  const calories=table.columns[4].column,fat=table.columns[6].column,grams=table.columns[10].column;
  const cell=getCell(sheet,row,calories),retained=clone(cell.calculation!),custom=clone(getCell(sheet,row,fat).formula!);
  cell.note='Synthetic nutrient note';cell.format={number:'0.0',wrap:false};
  addMealIngredient(book,sheet,row);
  expect(getCell(sheet,row,calories).calculation).toEqual(retained);
  expect(getCell(sheet,row,calories).note).toBe('Synthetic nutrient note');
  expect(getCell(sheet,row,calories).format).toEqual({number:'0.0',wrap:false});
  expect(getCell(sheet,row,fat).formula).toEqual(custom);
  expect(getCell(sheet,row,table.columns[11].column).value).toBe(50);
  expect(getCell(sheet,row,table.columns[12].column).value).toBe('g');
  writeGridCell(book,sheet,row,table.columns[11].column,'100');
  expect(scalar(new Engine(book).cell(sheet.id,row,grams))).toBe(100);
  expect(scalar(new Engine(book).cell(sheet.id,row,calories))).toBe(200);
  expect(getCell(sheet,row,calories).calculation).toEqual(retained);
  expect(getCell(sheet,row,fat).formula).toEqual(custom);
  writeGridCell(book,sheet,row,grams,'=25');
  const customWeight=clone(getCell(sheet,row,grams).formula!);
  writeGridCell(book,sheet,row,grams,'75');
  const remote=clone(book),remoteSheet=remote.sheets.find(source=>source.id===sheet.id)!;
  remoteSheet.cells[`${row}:${grams}`].value=99;
  const columns=mealQuantityMutationColumns(book,sheet,row,table.columns[11].column);
  writeGridCell(book,sheet,row,table.columns[11].column,'200');
  expect(scalar(new Engine(book).cell(sheet.id,row,grams))).toBe(75);
  expect(getCell(sheet,row,grams).calculation).toEqual(customWeight);
  const forward=capturePatch(book,columns.map(column=>['sheets',book.sheets.indexOf(sheet),'cells',`${row}:${column}`] as Patch['path']));
  expect(getCell(applyUndo(remote,forward).book.sheets.find(source=>source.id===sheet.id)!,row,grams).value).toBe(99);
  validateBook(book);
});
it('leaves calculated grams empty with no Amount even with a default Unit, without changing workbook data',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id;
  input(2,10,'=0');input(2,12,'g');
  for(const amount of ['',"' ",'=""']){
    input(2,11,amount);
    const before=clone(book);
    expect(mealLogFieldText(sheet,row,'weight',mealLogContext(book,sheet).fields,new Engine(book))).toBe('');
    expect(book).toEqual(before);
  }
  for(const column of table.columns)renameColumn(book,table,column.id,'Renamed '+column.id);
  moveColumns(book,sheet,[table.columns[10].column],0);
  const before=clone(book);
  expect(mealLogFieldText(sheet,row,'weight',mealLogContext(book,sheet).fields,new Engine(book))).toBe('');
  expect(book).toEqual(before);validateBook(book);
});
it('keeps explicit zero, nonzero and formula errors visible in the Meal log grams field',()=>{
  const {book,sheet,input}=fixture(),row=sheet.rows[2].id,fields=mealLogContext(book,sheet).fields;
  const text=()=>mealLogFieldText(sheet,row,'weight',fields,new Engine(book));
  input(2,12,'g');input(2,11,'0');input(2,10,'=0');expect(text()).toBe('0');
  input(2,11,'');input(2,10,'0');expect(text()).toBe('0');
  input(2,10,'=5');expect(text()).toBe('5');
  input(2,10,'=1/0');expect(text()).toBe('#DIV/0!');
  input(2,10,'=0');fields.delete('amount');expect(text()).toBe('0');
});
it('restores promoted grams after an identity-linked Unit dropdown choice',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id;
  [100,20,0,30,4,8].forEach((value,index)=>input(2,index+4,String(value)));
  input(2,10,'50');input(2,11,'50');input(2,12,'g');addMealIngredient(book,sheet,row);
  const options=blankSheet('Synthetic unit options',2,1),header=options.rows[0].id,option=options.rows[1].id,column=options.columns[0].id;
  book.sheets.push(options);setInput(book,options,header,column,'Unit');setInput(book,options,option,column,'kg');
  book.tables.push({id:'synthetic-units',name:'SyntheticUnits',sheet:options.id,header,rows:[option],columns:[{id:'synthetic-unit-name',name:'Unit',column}]});
  writeGridCell(book,sheet,row,table.columns[11].column,'0.1');
  writeGridCell(book,sheet,row,table.columns[10].column,'75');
  writeGridBinding(book,sheet,row,table.columns[12].column,{table:'synthetic-units',row:option,column:'synthetic-unit-name'});
  const engine=new Engine(book);
  expect(scalar(engine.cell(sheet.id,row,table.columns[10].column))).toBe(100);
  expect(scalar(engine.cell(sheet.id,row,table.columns[4].column))).toBe(200);
  expect(getCell(sheet,row,table.columns[12].column).binding).toEqual({table:'synthetic-units',row:option,column:'synthetic-unit-name'});
  validateBook(book);
});
it('captures restored grams with quantity edits for live caches, scoped saves and Undo/Redo',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id;
  [100,20,0,30,4,8].forEach((value,index)=>input(2,index+4,String(value)));
  input(2,10,'50');input(2,11,'50');input(2,12,'g');addMealIngredient(book,sheet,row);
  const grams=table.columns[10].column,amount=table.columns[11].column,calories=table.columns[4].column;
  writeGridCell(book,sheet,row,grams,'75');
  const engine=new Engine(book),before=clone(book);
  expect(scalar(engine.cell(sheet.id,row,grams))).toBe(75);expect(scalar(engine.cell(sheet.id,row,calories))).toBe(150);
  const columns=mealQuantityMutationColumns(book,sheet,row,amount);
  const paths=columns.map(column=>['sheets',book.sheets.indexOf(sheet),'cells',`${row}:${column}`] as Patch['path']);
  const inverse=capturePatch(book,paths);
  writeGridCell(book,sheet,row,amount,'100');
  const forward=capturePatch(book,paths);
  engine.invalidate(columns.map(column=>`${sheet.id}:${row}:${column}`));
  expect(scalar(engine.cell(sheet.id,row,grams))).toBe(100);expect(scalar(engine.cell(sheet.id,row,calories))).toBe(200);
  expect(applyUndo(before,forward).book).toEqual(book);
  const undone=applyUndo(book,inverse),undoEngine=new Engine(undone.book);
  expect(scalar(undoEngine.cell(sheet.id,row,grams))).toBe(75);expect(scalar(undoEngine.cell(sheet.id,row,calories))).toBe(150);
  const redone=applyUndo(undone.book,undone.inverse),redoEngine=new Engine(redone.book);
  expect(scalar(redoEngine.cell(sheet.id,row,grams))).toBe(100);expect(scalar(redoEngine.cell(sheet.id,row,calories))).toBe(200);
  validateBook(redone.book);
});
it('does not scan Master row membership for a quantity edit with an already-active grams formula',()=>{
  const {book,sheet,table}=fixture(),extra=blankSheet('Synthetic extra rows',5000,1).rows;
  sheet.rows.push(...extra);table.rows.push(...extra.map(row=>row.id));
  const row=extra.at(-1)!.id,grams=table.columns[10].column,amount=table.columns[11].column;
  setInput(book,sheet,row,grams,'=0');
  let visits=0;
  table.rows=new Proxy(table.rows,{get(target,key,receiver){if(typeof key==='string'&&/^\d+$/.test(key))visits++;return Reflect.get(target,key,receiver);}});
  mealQuantityMutationColumns(book,sheet,row,amount);
  expect(visits).toBe(0);
  table.rows=[...table.rows];validateBook(book);
});
it('shows current calculated nutrition and restored grams rather than stale manual fraction input',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id;
  [100,20,0,30,4,8].forEach((value,index)=>input(2,index+4,String(value)));
  const calories=table.columns[4].column,grams=table.columns[10].column,amount=table.columns[11].column;
  getCell(sheet,row,calories).format={number:'fraction',wrap:false};
  input(2,4,'1/2');input(2,10,'50');input(2,11,'50');input(2,12,'g');
  expect(mealLogFieldText(sheet,row,'calories',mealLogContext(book,sheet).fields,new Engine(book))).toBe('1/2');
  addMealIngredient(book,sheet,row);writeGridCell(book,sheet,row,amount,'100');
  expect(scalar(new Engine(book).cell(sheet.id,row,calories))).toBe(1);
  expect.soft(mealLogFieldText(sheet,row,'calories',mealLogContext(book,sheet).fields,new Engine(book))).toBe('1');
  getCell(sheet,row,grams).format={number:'fraction',wrap:false};
  writeGridCell(book,sheet,row,grams,'1/2');
  const engine=new Engine(book),columns=mealQuantityMutationColumns(book,sheet,row,amount);
  const paths:Patch['path'][]=columns.map(column=>['sheets',book.sheets.indexOf(sheet),'cells',`${row}:${column}`]);
  const inverse=capturePatch(book,paths);
  expect(mealLogFieldText(sheet,row,'weight',mealLogContext(book,sheet).fields,engine)).toBe('1/2');
  writeGridCell(book,sheet,row,amount,'200');
  engine.invalidate(columns.map(column=>`${sheet.id}:${row}:${column}`));
  expect(scalar(engine.cell(sheet.id,row,grams))).toBe(200);
  expect.soft(mealLogFieldText(sheet,row,'weight',mealLogContext(book,sheet).fields,engine)).toBe('200');
  const undone=applyUndo(book,inverse),undoSheet=undone.book.sheets.find(source=>source.id===sheet.id)!;
  expect(getCell(undoSheet,row,grams).fractionInput).toBe('1/2');
  expect(mealLogFieldText(undoSheet,row,'weight',mealLogContext(undone.book,undoSheet).fields,new Engine(undone.book))).toBe('1/2');
  const redone=applyUndo(undone.book,undone.inverse),redoSheet=redone.book.sheets.find(source=>source.id===sheet.id)!;
  expect(getCell(redoSheet,row,grams).fractionInput).toBeUndefined();
  expect(mealLogFieldText(redoSheet,row,'weight',mealLogContext(redone.book,redoSheet).fields,new Engine(redone.book))).toBe('200');
  validateBook(book);
});
it('recalculates all six previously blank promoted nutrients from later Ingredient reference edits without changing consumed quantity',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id;
  for(let c=4;c<10;c++)input(2,c,'');
  input(2,11,'2');input(2,12,'each');
  const before=clone(book),identity=addMealIngredient(book,sheet,row);
  writeIngredientValues(book,identity,{weight:'25',amount:'1',unit:'each',calories:'70',protein:'1',fat:'2',carbs:'12',sugar:'6',sodium:'10'});
  const engine=new Engine(book);
  expect(table.columns.slice(4,10).map(column=>scalar(engine.cell(sheet.id,row,column.column)))).toEqual([140,2,4,24,12,20]);
  expect(getCell(sheet,row,table.columns[11].column).value).toBe(2);
  expect(getCell(sheet,row,table.columns[12].column).value).toBe('each');
  const ingredients=book.tables.find(table=>table.id===identity.table)!,source=book.sheets.find(sheet=>sheet.id===ingredients.sheet)!;
  for(const column of ingredients.columns)renameColumn(book,ingredients,column.id,'Renamed '+column.id);
  moveColumns(book,source,[ingredients.columns[0].column],0);
  expect(scalar(new Engine(book).cell(sheet.id,row,table.columns[4].column))).toBe(140);
  expect(applyUndo(book,structuralUndo(before,book)).book).toEqual(before);
  validateBook(book);
});
it('promotes Logged nutrition with the shared Premade type, original Notes and retained consumed portion',()=>{
  const {book,sheet,table,input}=fixture(),row=sheet.rows[2].id;
  const ingredients=book.tables.find(table=>table.name==='Ingredients')!,source=book.sheets.find(sheet=>sheet.id===ingredients.sheet)!;
  const type=source.columns[11];setInput(book,source,ingredients.header,type.id,'Type');addTableColumns(book,source,ingredients,[type.id]);
  const notes=sheet.columns[13]??{id:'notes-column',label:'Notes'};if(!sheet.columns.includes(notes))sheet.columns.push(notes);
  setInput(book,sheet,table.header,notes.id,'Exercise');addTableColumns(book,sheet,table,[notes.id]);sheet.mealLog=mealLogConfig(book,sheet);
  input(2,11,'2');input(2,12,'each');setInput(book,sheet,row,notes.id,"'Synthetic packaging note");
  const before=clone(book),added=addMealIngredient(book,sheet,row);
  expect(getCell(source,added.row,type.id).value).toBe('Premade');
  expect(book.foodCapture!.ingredientDetails[`${added.table}:${added.row}`]).toEqual({
    notes:'Synthetic packaging note',photos:[],
    origin:{kind:'logged',food:String(getCell(before.sheets.find(source=>source.id===sheet.id)!,row,table.columns[3].column).value),restaurant:''}
  });
  expect(book.foodCapture!.ingredientMappings.find(mapping=>mapping.table===ingredients.id)!.fields.type).toBe(ingredients.columns.find(column=>column.column===type.id)!.id);
  expect(getCell(sheet,row,table.columns[11].column).value).toBe(2);expect(getCell(sheet,row,table.columns[12].column).value).toBe('each');
  expect(getCell(sheet,row,notes.id).value).toBe('Synthetic packaging note');
  expect(applyUndo(book,structuralUndo(before,book)).book).toEqual(before);validateBook(book);
});
it('requires all six nutrients, accepts genuine zeros and retains incompleteness after Ingredient promotion',()=>{
  const {book,sheet,input}=fixture(),row=sheet.rows[2].id,food=mealLogContext(book,sheet).fields.get('food')!.column;
  markMealNeedsNutrition(book,sheet,row);expect(getCell(sheet,row,food).foodDraft).toBe(true);
  for(let c=4;c<8;c++)input(2,c,'0');
  markMealNeedsNutrition(book,sheet,row);expect(getCell(sheet,row,food).foodDraft).toBe(true);
  input(2,8,'0');markMealNeedsNutrition(book,sheet,row);expect(getCell(sheet,row,food).foodDraft).toBe(true);
  input(2,9,'0');
  markMealNeedsNutrition(book,sheet,row);expect(getCell(sheet,row,food).foodDraft).toBeUndefined();
  for(const value of ['unknown',"'NaN",'TRUE']){
    input(2,9,value);markMealNeedsNutrition(book,sheet,row);expect(getCell(sheet,row,food).foodDraft).toBe(true);
  }
  input(2,9,'0');
  input(2,4,'=""');markMealNeedsNutrition(book,sheet,row);expect(getCell(sheet,row,food).foodDraft).toBe(true);
  const added=addMealIngredient(book,sheet,row);expect(getCell(sheet,row,food).foodDraft).toBe(true);
  expect(getCell(sheet,row,food).binding?.row).toBe(added.row);validateBook(book);
});
it('checks linked Ingredient source nutrition rather than zero-filled consumption formulas, with live stable identities',()=>{
  const {book,sheet,input}=fixture(),row=sheet.rows[2].id;
  for(let c=4;c<10;c++)input(2,c,'0');
  const added=addMealIngredient(book,sheet,row),table=book.tables.find(table=>table.id===added.table)!,source=book.sheets.find(sheet=>sheet.id===table.sheet)!;
  const fields=sheet.mealLog!.ingredients!.fields,calories=table.columns.find(column=>column.id===fields.calories)!;
  for(let c=4;c<8;c++)input(2,c,'=0');
  expect(mealNeedsNutrition(book,sheet,row)).toBe(false);
  setInput(book,source,added.row,calories.column,'');
  const before=clone(book);
  expect(mealNeedsNutrition(book,sheet,row)).toBe(true);expect(book).toEqual(before);
  for(const column of table.columns)renameColumn(book,table,column.id,'Renamed '+column.id);
  moveColumns(book,source,[calories.column],0);
  for(const value of ['=""','=NA()',' ']){
    setInput(book,source,added.row,calories.column,value);expect(mealNeedsNutrition(book,sheet,row)).toBe(true);
  }
  setInput(book,source,added.row,calories.column,'=0');
  expect(mealNeedsNutrition(book,sheet,row)).toBe(false);
  const restored=applyUndo(book,structuralUndo(before,book)).book,restoredSheet=restored.sheets.find(item=>item.id===sheet.id)!;
  expect(mealNeedsNutrition(restored,restoredSheet,row)).toBe(true);validateBook(book);
});
it('does not label unnamed food slots and reports unknown or faulted manual nutrition without changing data',()=>{
  const {book,sheet,input}=fixture(),row=sheet.rows[2].id;
  input(2,3,'');expect(mealNeedsNutrition(book,sheet,row)).toBe(false);
  input(2,3,'Invented food');for(let c=4;c<8;c++)input(2,c,'0');
  for(const value of ['=""','=NA()',' ']){
    input(2,4,value);const before=clone(book);
    expect(mealNeedsNutrition(book,sheet,row)).toBe(true);expect(book).toEqual(before);
  }
});
it('adds the Ingredients picker source only to the linked Food cell without changing other dropdown targets',()=>{
  const {book,sheet}=fixture(),row=sheet.rows[2].id,other=sheet.rows[3].id,fields=mealLogContext(book,sheet).fields,food=fields.get('food')!.column,unit=fields.get('unit')!.column;
  const original={id:'original-picker',rows:[row,other],columns:[food,unit],source:'=Meals[Meal]',sheet:sheet.id};
  sheet.validations.push(original);const added=addMealIngredient(book,sheet,row);
  const source=sheet.validations.find(source=>source.rows.includes(row)&&source.columns.includes(food))!;
  const groups=validationChoiceGroups(book,source,row,food,new Engine(book));
  expect(groups.some(group=>group.target?.table===added.table)).toBe(true);expect(groups.some(group=>group.name==='Meals')).toBe(true);
  expect(sheet.validations.find(source=>source.rows.includes(other)&&source.columns.includes(food))!.source).toBe(original.source);
  expect(sheet.validations.find(source=>source.rows.includes(row)&&source.columns.includes(unit))!.source).toBe(original.source);
  validateBook(book);
});
it('keeps all three serving/conversion fields empty when the quantity row is blank',()=>{
  const {book,sheet}=fixture(),added=addMealIngredient(book,sheet,sheet.rows[2].id),table=book.tables.find(table=>table.id===added.table)!,destination=book.sheets.find(sheet=>sheet.id===table.sheet)!;
  for(const name of ['Grams','Amount','Unit'])expect(getCell(destination,added.row,table.columns.find(field=>field.name===name)!.column).value??'').toBe('');
});
it('preserves explicit conversion quantities when the Ingredients table and fields are renamed',()=>{
  const {book,sheet,input}=fixture(),target=book.tables.find(table=>table.id===sheet.mealLog!.ingredients!.table)!;
  const amount=target.columns.find(field=>field.name==='Amount')!,unit=target.columns.find(field=>field.name==='Unit')!;
  target.name='Renamed pantry';for(const field of target.columns)renameColumn(book,target,field.id,'Renamed '+field.id);
  input(2,10,'300');input(2,11,'2');input(2,12,'cup');
  const added=addMealIngredient(book,sheet,sheet.rows[2].id),destination=book.sheets.find(sheet=>sheet.id===target.sheet)!;
  expect(getCell(destination,added.row,amount.column).value).toBe(2);expect(getCell(destination,added.row,unit.column).value).toBe('cup');
  validateBook(book);
});
it('moves a food only within its day, preserving cell and formula identities',()=>{
  const {book,sheet}=fixture(),row=sheet.rows[2].id,last=sheet.rows[3].id;
  const food=getCell(sheet,row,mealLogContext(book,sheet).fields.get('food')!.column);
  moveMealFood(book,sheet,row,1);
  const context=mealLogContext(book,sheet);
  expect(context.blocks[0].rows.indexOf(row)).toBeGreaterThan(context.blocks[0].rows.indexOf(last));
  expect(getCell(sheet,row,context.fields.get('food')!.column)).toEqual(food);
  const order=[...context.table.rows];moveMealFood(book,sheet,row,1);expect(context.table.rows).toEqual(order);validateBook(book);
});
