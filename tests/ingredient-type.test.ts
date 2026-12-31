import {expect,it} from 'vitest';
import {compile,Engine} from '../src/formula';
import {ingredientTypeDropdown,ingredientTypeOptions,resolveIngredientTypeSelection,resolveIngredientTypeSelectionInContext,selectIngredientType,validateIngredientTypeSelection} from '../src/ingredient-type';
import {addTableColumns,blankSheet,clone,createDemo,deleteRows,moveRows,renameColumn,setInput,type Validation} from '../src/model';
import {validateBook} from '../src/storage';
import {captureData,generateNutritionPrompt,missingNutritionReference,newNutritionBatch,nutritionIngredientTypeTarget,nutritionTypeUpdates} from '../src/food-capture';
import {capturedBatch} from './nutrition-captured-fixture';

function fixture(){
  const book=createDemo(),table=book.tables.find(table=>table.name==='Ingredients')!,sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!,physical=sheet.columns.at(-1)!.id;
  setInput(book,sheet,table.header,physical,'Type');addTableColumns(book,sheet,table,[physical]);
  const target={table:table.id,column:table.columns.at(-1)!.id},row=table.rows[0],source=blankSheet('Synthetic Type options',4,1),column=source.columns[0].id;
  ['Type','Solid','Liquid','Liquid'].forEach((value,index)=>setInput(book,source,source.rows[index].id,column,"'"+value));
  book.sheets.push(source);
  const options={id:'synthetic-types',name:'SyntheticTypes',sheet:source.id,header:source.rows[0].id,rows:source.rows.slice(1).map(row=>row.id),columns:[{id:'synthetic-type-field',column,name:'Type'}]};
  book.tables.push(options);
  const validation:Validation={id:'synthetic-type-validation',rows:[...table.rows],columns:[physical],sheet:sheet.id,source:JSON.stringify(compile('=SyntheticTypes[Type]',book,sheet.id,row,physical))};
  sheet.validations.push(validation);
  return{book,table,sheet,target,row,source,options,validation};
}
it('keeps an explicitly selected duplicate-label Type linked across row, column and label changes',()=>{
  const {book,target,row,source,options}=fixture(),context=ingredientTypeDropdown(book,target,row),group=context.groups[0],choice=group.choices[2];
  const before=clone(book),selection=selectIngredientType(book,target,row,group.id,choice);
  const optionsSnapshot=ingredientTypeOptions(context);
  expect(optionsSnapshot[2].selection).toEqual(selection);
  optionsSnapshot[2].selection.binding!.row='different-row';
  expect(resolveIngredientTypeSelectionInContext(context,selection).binding).toEqual(selection.binding);
  expect(book).toEqual(before);expect(selection.binding?.row).toBe(options.rows[2]);
  renameColumn(book,options,options.columns[0].id,'Renamed Type');
  moveRows(book,source,[options.rows[2]],1);
  setInput(book,source,selection.binding!.row,options.columns[0].column,"'Beverage");
  const current=resolveIngredientTypeSelection(book,selection,target,row,new Engine(book));
  expect(current.value).toBe('Beverage');expect(current.binding).toEqual(selection.binding);expect(selection.value).toBe('Liquid');
  deleteRows(book,source,[selection.binding!.row]);
  expect(()=>resolveIngredientTypeSelection(book,selection,target,row)).toThrow(/no longer belongs/);
  validateBook(book);
});
it('rejects remapped fields, changed sources and label-only attempts to guess a linked option',()=>{
  const {book,target,row,validation}=fixture(),context=ingredientTypeDropdown(book,target,row),group=context.groups[0];
  expect(()=>selectIngredientType(book,target,row,group.id,{value:'Liquid'})).toThrow(/no longer belongs/);
  const selection=selectIngredientType(book,target,row,group.id,group.choices[1]);
  expect(()=>resolveIngredientTypeSelection(book,selection,{...target,column:'different-type-field'},row)).toThrow(/field mapping changed/);
  validation.values=['Liquid'];
  expect(()=>resolveIngredientTypeSelection(book,selection,target,row)).toThrow(/dropdown source changed/);
  validateBook(book);
});
it('preserves literal dropdown choices without inventing bindings and validates saved selection metadata',()=>{
  const {book,target,row,validation}=fixture();validation.values=['Fresh','Other'];
  const context=ingredientTypeDropdown(book,target,row),group=context.groups[0],selection=selectIngredientType(book,target,row,group.id,group.choices[0]);
  expect(selection.binding).toBeUndefined();expect(resolveIngredientTypeSelection(book,selection,target,row).value).toBe('Fresh');
  expect(()=>validateIngredientTypeSelection(JSON.parse(JSON.stringify(selection)))).not.toThrow();
  expect(()=>validateIngredientTypeSelection({...selection,binding:{table:'fake'}})).toThrow(/Invalid saved/);
  validation.values=['Fresh','Fresh'];expect(()=>ingredientTypeOptions(ingredientTypeDropdown(book,target,row))).toThrow(/ambiguous/);
  validation.values=[];expect(()=>ingredientTypeDropdown(book,target,row)).toThrow(/no resolvable/);
});
it('persists an optional per-Item Type selection and serializes its value without exporting its link metadata',()=>{
  const {book,target,row}=fixture(),data=captureData(book),batch=capturedBatch(newNutritionBatch(book,[],'Return a nutrition table.'));
  data.builder=batch;const item=batch.items.find(item=>item.reference?.row===row)!;
  for(const candidate of batch.items)candidate.selected=candidate===item;
  if(missingNutritionReference(item))item.basis='100g';
  const legacy=generateNutritionPrompt(batch);expect(legacy).not.toContain('Return a Type column.');
  const before=JSON.stringify(book.sheets),context=ingredientTypeDropdown(book,target,row),group=context.groups[0];
  expect(nutritionIngredientTypeTarget(book,item)).toEqual(target);
  item.typeSelection=selectIngredientType(book,target,row,group.id,group.choices[1]);
  const prompt=generateNutritionPrompt(batch);
  expect(prompt).toContain('"type": "Liquid"');expect(prompt).toContain('Return a Type column.');
  expect(prompt).toContain(`Batch ID: ${batch.id}`);expect(prompt).toContain(`"itemId": "${item.id}"`);
  expect(prompt).not.toContain(item.typeSelection.validation);expect(prompt).not.toContain(item.typeSelection.binding!.table);
  expect(JSON.stringify(book.sheets)).toBe(before);
  validateBook(JSON.parse(JSON.stringify(book)));
  item.typeSelection={...item.typeSelection,target:{...target,table:'different-ingredients'}};
  expect(()=>validateBook(book)).toThrow(/different Ingredient table/);
});
it('preflights current Type labels without changing captured requests and rejects a removed selected source',()=>{
  const {book,target,row,source,options}=fixture(),batch=capturedBatch(newNutritionBatch(book,[],'Return a nutrition table.'));
  const item=batch.items.find(item=>item.reference?.row===row)!;
  for(const candidate of batch.items)candidate.selected=candidate===item;
  const context=ingredientTypeDropdown(book,target,row),group=context.groups[0];
  item.typeSelection=selectIngredientType(book,target,row,group.id,group.choices[1]);
  const selected=clone(item.typeSelection);
  setInput(book,source,selected.binding!.row,options.columns[0].column,"'Beverage");
  const updates=nutritionTypeUpdates(book,batch);
  expect(updates).toEqual([{index:batch.items.indexOf(item),selection:{...selected,value:'Beverage'}}]);
  expect(item.typeSelection).toEqual(selected);
  deleteRows(book,source,[selected.binding!.row]);
  expect(()=>nutritionTypeUpdates(book,batch)).toThrow(/no longer belongs/);
  expect(item.typeSelection).toEqual(selected);
});
