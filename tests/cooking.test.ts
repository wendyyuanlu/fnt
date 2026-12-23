import {expect,it} from 'vitest';
import {createCookingConfig,cookingContext,validateCookingConfig,type CookingItem,type CookingSection} from '../src/cooking';
import {updateMealFormulas} from '../src/meals-formula-update';
import {blankSheet,clone,deleteColumn,duplicateSheet,getCell,renameColumn,replaceTables,setInput,uid} from '../src/model';
import {validateBook} from '../src/storage';
import {mealFormulaFixture} from './fixtures/meals-formula-update';

function fixture(){
  const source=mealFormulaFixture(),book=updateMealFormulas(source.book,source.fields).book;
  const table=book.tables.find(table=>table.id===source.meals.id)!,sheet=book.sheets.find(sheet=>sheet.id===source.sheet.id)!;
  return {...source,book,table,sheet,config:createCookingConfig(table)};
}
const ingredientRows=(items:CookingItem[]):string[]=>items.flatMap(item=>item.kind==='ingredient'?[item.row]:ingredientRows(item.items));

it('uses nutrition defaults in Cooking values and summaries while retaining explicit precision and raw values',()=>{
  const f=fixture(),row=f.table.rows[0],calories=f.field('Calories').column,protein=f.field('Protein (g)').column;
  setInput(f.book,f.sheet,row,calories,'120.7654');
  setInput(f.book,f.sheet,row,protein,'4.56789');
  delete getCell(f.sheet,row,calories).format;
  delete getCell(f.sheet,row,protein).format;
  const before=clone(f.book),context=cookingContext(f.book,f.config);
  expect(context.read(row,'calories')).toMatchObject({value:120.7654,text:'121'});
  expect(context.read(row,'protein')).toMatchObject({value:4.56789,text:'4.6'});
  expect(context.recipe(row).metadata).toContain('121 cal \u00b7 4.6P');
  expect(f.book).toEqual(before);
  getCell(f.sheet,row,calories).format={decimals:3};
  getCell(f.sheet,row,protein).format={decimals:4};
  const overridden=cookingContext(f.book,f.config);
  expect(overridden.recipe(row).metadata).toContain('120.765 cal \u00b7 4.5679P');
  expect(overridden.read(row,'calories').value).toBe(120.7654);
  expect(overridden.read(row,'protein').value).toBe(4.56789);
});

it.each([
  [0.5,'1/2',1.26,'1.3'],
  [1.5,'1 1/2',1.04,'1'],
  [1/3,'1/3',-0.05,'-0.1'],
  [0,'0',0,'0']
] as const)('displays Cooking amounts %s as %s and one-decimal grams without rounding stored numbers',(amount,amountText,grams,gramsText)=>{
  const f=fixture(),row=f.table.rows[1];
  setInput(f.book,f.sheet,row,f.field('Amount').column,String(amount));
  setInput(f.book,f.sheet,row,f.field('Amount (g)').column,String(grams));
  const before=clone(f.book),context=cookingContext(f.book,f.config);
  expect(context.read(row,'amount')).toMatchObject({value:amount,text:amountText});
  expect(context.read(row,'grams')).toMatchObject({value:grams,text:gramsText});
  expect(f.book).toEqual(before);
});

it('projects canonical recipes, ingredient-bearing organization roots, notes and independently portioned add-ons without mutating source',()=>{
  const f=fixture();setInput(f.book,f.sheet,f.table.rows[2],f.field('Meal').column,'Invented organization');
  const before=clone(f.book),context=cookingContext(f.book,f.config),recipe=context.recipe(f.table.rows[0]);
  expect(context.choices.map(choice=>choice.row)).toEqual([0,4,6,8,10].map(index=>f.table.rows[index]));
  expect(recipe.title).toBe('Invented base');
  const organization=recipe.items.find(item=>item.kind==='organization');
  expect(organization).toMatchObject({kind:'organization',row:f.table.rows[2],title:'Invented organization'});
  if(!organization||organization.kind==='ingredient')throw Error('Expected organization.');
  expect(ingredientRows(organization.items)).toEqual(f.table.rows.slice(2,4));
  const noted=organization.items.find(item=>item.kind==='ingredient'&&item.row===f.table.rows[3]);
  expect(noted).toMatchObject({values:{date:{text:'Recipe instructions\nKeep this text'},portions:{text:'Informal recipe notes'}}});
  expect(recipe.items.filter(item=>item.kind==='addon').map(item=>item.row)).toEqual([f.table.rows[4]]);
  expect(ingredientRows(recipe.items)).toEqual([1,2,3,5].map(index=>f.table.rows[index]));
  expect(f.book).toEqual(before);
});

it('retains field identities through column moves/renames and reflects native manual grams and macro changes',()=>{
  const f=fixture(),row=f.table.rows[1],grams=f.table.columns.find(field=>field.id===f.config.fields.grams)!;
  const first=cookingContext(f.book,f.config).recipe(f.table.rows[0]).metadata;
  renameColumn(f.book,f.table,grams.id,'Renamed mass');
  f.table.columns.reverse();f.sheet.columns.reverse();
  setInput(f.book,f.sheet,row,grams.column,'125');
  const context=cookingContext(f.book,f.config);
  expect(context.read(row,'grams')).toMatchObject({value:125,text:'125',calculated:false});
  expect(context.recipe(f.table.rows[0]).metadata).not.toBe(first);
  expect(getCell(f.sheet,row,grams.column).calculation).toBeDefined();
});

it('hides canonical inherited hypothetical rows while preserving table-specific real overrides and source group collapse',()=>{
  const f=fixture(),root=f.table.rows[4],child=f.table.rows[5];
  f.sheet.groups.forEach(group=>group.table=f.table.id);
  f.sheet.rows.find(row=>row.id===root)!.hypotheticalTables={[f.table.id]:true};
  const before=clone(f.book),context=cookingContext(f.book,f.config);
  expect(context.choices.some(choice=>choice.row===root)).toBe(false);
  expect(ingredientRows(context.recipe(f.table.rows[0]).items)).not.toContain(child);
  expect(f.book).toEqual(before);
  f.sheet.rows.find(row=>row.id===child)!.hypotheticalTables={[f.table.id]:false};
  expect(ingredientRows(cookingContext(f.book,f.config).recipe(f.table.rows[0]).items)).toContain(child);
});

it('fails explicitly for missing roles, malformed bindings and a selected recipe converted into an organization',()=>{
  const f=fixture(),bad=clone(f.config);bad.fields.unit=uid();
  expect(()=>cookingContext(f.book,bad)).toThrow('unit field is missing');
  expect(()=>validateCookingConfig({...f.config,fields:{...f.config.fields,unit:f.config.fields.amount}})).toThrow('field identities');
  setInput(f.book,f.sheet,f.table.rows[4],f.field('Portions').column,'');
  const context=cookingContext(f.book,f.config);
  expect(context.choices.some(choice=>choice.row===f.table.rows[4])).toBe(false);
  expect(()=>context.recipe(f.table.rows[4])).toThrow('no longer a visible recipe');
});

it('does not hide current formula faults or replace an invalid nonblank recipe yield with valid metadata',()=>{
  const f=fixture(),row=f.table.rows[4];
  setInput(f.book,f.sheet,row,f.field('Portions').column,'=1/0');
  const context=cookingContext(f.book,f.config),recipe=context.recipe(row);
  expect(recipe.metadata).toContain('#DIV/0!');
  expect(context.read(row,'portions').value).toEqual({error:'#DIV/0!'});
  expect(context.choices.some(choice=>choice.row===row)).toBe(true);
});

it('identifies a missing legacy recipe yield without hiding formula errors or inventing a date',()=>{
  const f=fixture(),row=f.table.rows[4];
  setInput(f.book,f.sheet,row,f.field('Portions').column,'');
  setInput(f.book,f.sheet,row,f.field('Date').column,'');
  setInput(f.book,f.sheet,row,f.field('isMeal').column,'=[@Meal]<>""');
  setInput(f.book,f.sheet,row,f.field('Calories').column,'=1/0');
  setInput(f.book,f.sheet,row,f.field('Protein (g)').column,'=1/0');
  const before=clone(f.book),context=cookingContext(f.book,f.config);
  expect(context.recipe(row).metadata).toBe('#DIV/0! cal \u00b7 #DIV/0!P | Servings not set');
  expect(context.read(row,'portions').value).toBeNull();
  expect(context.read(row,'date').value).toBeNull();
  expect(f.book).toEqual(before);
});

it('omits only the empty date separator while retaining an existing recipe yield',()=>{
  const f=fixture(),row=f.table.rows[0];
  setInput(f.book,f.sheet,row,f.field('Date').column,'');
  const context=cookingContext(f.book,f.config),portions=context.read(row,'portions').text;
  expect(context.recipe(row).metadata).toMatch(new RegExp(`${portions} servings$`));
});

it('keeps multiple add-on groups independent and aligns their membership with native recipe ownership',()=>{
  const f=fixture();
  f.sheet.groups.push({id:uid(),axis:'row',kind:'summary',members:f.table.rows.slice(6,8),label:'Invented second add-on',collapsed:true});
  const recipe=cookingContext(f.book,f.config).recipe(f.table.rows[0]),addons=recipe.items.filter((item):item is CookingSection=>item.kind==='addon');
  expect(addons.map(item=>item.row)).toEqual([f.table.rows[4],f.table.rows[6]]);
  expect(addons.map(item=>ingredientRows(item.items))).toEqual([[f.table.rows[5]],[f.table.rows[7]]]);
});

it('preserves numeric ingredient Date notes instead of interpreting measurements as recipe dates',()=>{
  const f=fixture(),row=f.table.rows[3],column=f.field('Date').column;
  setInput(f.book,f.sheet,row,column,'180');
  setInput(f.book,f.sheet,f.table.rows[0],column,'180');
  delete getCell(f.sheet,row,column).format;
  const before=clone(f.book),context=cookingContext(f.book,f.config);
  expect(context.read(row,'date')).toMatchObject({value:180,text:'180'});
  expect(context.read(f.table.rows[0],'date').text).toMatch(/^\d{1,2}\/\d{1,2}$/);
  expect(f.book).toEqual(before);
});

it('persists validated mappings and duplicates their table/field identities without binding to the original sheet',()=>{
  const f=fixture();f.sheet.cooking=f.config;validateBook(f.book);
  const reopened:unknown=JSON.parse(JSON.stringify(f.book));validateBook(reopened);
  const copy=duplicateSheet(reopened,reopened.sheets.find(sheet=>sheet.id===f.sheet.id)!);
  validateBook(reopened);expect(copy.cooking).toBeDefined();expect(copy.cooking!.table).not.toBe(f.config.table);
  expect(cookingContext(reopened,copy.cooking!).choices.map(choice=>choice.title)).toEqual(cookingContext(f.book,f.config).choices.map(choice=>choice.title));
});

it('clears only an intentionally removed Cooking role mapping while retaining unrelated column deletion and source cells',()=>{
  const f=fixture();f.sheet.cooking=f.config;
  const ingredient=clone(getCell(f.sheet,f.table.rows[1],f.field('Ingredient').column));
  deleteColumn(f.book,f.sheet,f.field('Fat (g)').column);
  expect(f.sheet.cooking).toEqual(f.config);validateBook(f.book);
  deleteColumn(f.book,f.sheet,f.field('Amount (g)').column);
  expect(f.sheet.cooking).toBeUndefined();validateBook(f.book);
  expect(getCell(f.sheet,f.table.rows[1],f.field('Ingredient').column)).toEqual(ingredient);
});

it('clears an intentionally removed Cooking table mapping without discarding surviving worksheet cells',()=>{
  const f=fixture();f.sheet.cooking=f.config;
  const cells=clone(f.sheet.cells);
  replaceTables(f.book,f.book.tables.filter(table=>table.id!==f.table.id));
  expect(f.sheet.cooking).toBeUndefined();validateBook(f.book);
  expect(f.sheet.cells).toEqual(cells);
});

it('clears Cooking mappings when a table role is removed without deleting its worksheet column',()=>{
  const f=fixture();f.sheet.cooking=f.config;const cells=clone(f.sheet.cells);
  replaceTables(f.book,f.book.tables.map(table=>table===f.table?{...table,columns:table.columns.filter(column=>column.id!==f.config.fields.grams)}:table));
  expect(f.sheet.cooking).toBeUndefined();validateBook(f.book);
  expect(f.sheet.cells).toEqual(cells);
});

it('retains Cooking role identities when its table moves to another worksheet',()=>{
  const f=fixture();f.sheet.cooking=f.config;
  const moved=clone(f.sheet);moved.id=uid();moved.name='Moved recipes';delete moved.cooking;
  f.sheet.rows=[{...f.sheet.rows[0],id:uid()}];f.sheet.columns=[{...f.sheet.columns[0],id:uid()}];
  f.sheet.cells={};f.sheet.groups=[];f.sheet.validations=[];
  f.book.sheets.push(moved);f.table.sheet=moved.id;
  replaceTables(f.book,f.book.tables);
  expect(f.sheet.cooking).toBeUndefined();expect(moved.cooking).toEqual(f.config);validateBook(f.book);
  expect(cookingContext(f.book,moved.cooking!).recipe(f.table.rows[0]).title).toBe('Invented base');
});

it('refuses a Cooking relocation conflict before changing either mapping or the table list',()=>{
  const f=fixture();f.sheet.cooking=f.config;
  const destination=duplicateSheet(f.book,f.sheet),before=clone(f.book);
  const tables=f.book.tables.map(table=>table===f.table?{...table,sheet:destination.id}:table);
  expect(()=>replaceTables(f.book,tables)).toThrow('already has a Cooking table mapping');
  expect(f.book).toEqual(before);validateBook(f.book);
});

it('refuses multiple incoming Cooking mappings before changing any owner or table list',()=>{
  const f=fixture();f.sheet.cooking=f.config;
  const other=duplicateSheet(f.book,f.sheet),destination=blankSheet('Destination',1,1);
  f.book.sheets.push(destination);validateBook(f.book);
  const before=clone(f.book),mapped=new Set([f.config.table,other.cooking!.table]);
  const tables=f.book.tables.map(table=>mapped.has(table.id)?{...table,sheet:destination.id}:table);
  expect(()=>replaceTables(f.book,tables)).toThrow('already has a Cooking table mapping');
  expect(f.book).toEqual(before);validateBook(f.book);
});
