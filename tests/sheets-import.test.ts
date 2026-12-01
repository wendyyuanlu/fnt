import {describe,expect,it} from 'vitest';
import {Engine,compile} from '../src/formula';
import {allTables,blankSheet,clone,createDemo,insertSheetRows,key,setInput,uid} from '../src/model';
import {applySheetImport,sheetImportDependencies,sheetImportOperation,stageSheetImport,type SheetImportBindings,type SheetImportOptions} from '../src/sheets-import';
import {validateBook} from '../src/storage';

function fixture(){
  const current=createDemo(),source=createDemo(),sheet=blankSheet('Additional calculator',6,4);
  source.sheets.push(sheet);
  const ingredient=source.tables.find(table=>table.name==='Ingredients')!,target=current.tables.find(table=>table.name==='Ingredients')!;
  const bindings:SheetImportBindings={tables:{Ingredients:{table:target.id,columns:Object.fromEntries(ingredient.columns.map(field=>[field.name,target.columns.find(column=>column.name===field.name)!.id]))}}};
  setInput(source,sheet,sheet.rows[1].id,sheet.columns[0].id,'1350');
  setInput(source,sheet,sheet.rows[1].id,sheet.columns[1].id,'=10/1350*A2');
  setInput(source,sheet,sheet.rows[2].id,sheet.columns[1].id,'=SUM(Ingredients[Calories (kcal)])');
  sheet.cells[key(sheet.rows[2].id,sheet.columns[2].id)]={value:'Same label',note:'Keep this independent note',link:'https://example.test/recipe',format:{excelNumberFormat:'0.0%'}};
  sheet.validations.push({id:uid(),sheet:sheet.id,rows:sheet.rows.slice(1).map(row=>row.id),columns:[sheet.columns[2].id],source:'=INDIRECT("Ingredients[Ingredient]")',extendRows:true});
  const options:SheetImportOptions={operation:'a'.repeat(64),sheets:[{sheet:sheet.id}],bindings};
  return{current,source,sheet,bindings,options};
}

describe('additive sheet import',()=>{
  it('lists only retained formula, literal INDIRECT and scoped-name dependencies for identity review',()=>{
    const f=fixture(),dependencies=sheetImportDependencies(f.source,f.options.sheets);
    expect(dependencies).toEqual({tables:[{name:'Ingredients',columns:['Calories (kcal)','Ingredient']}],cells:[],names:[]});
    expect(sheetImportDependencies(f.source,[{sheet:f.sheet.id,excludeRows:[1,2],clearValidations:true}])).toEqual({tables:[],cells:[],names:[]});
  });
  it('preserves current identities/data and remaps live fields without binding duplicate labels',()=>{
    const f=fixture(),before=JSON.stringify(f.current),original=JSON.stringify(f.source);
    const result=stageSheetImport(f.current,f.source,f.options),sheet=result.book.sheets.at(-1)!;
    expect(result.book.id).toBe(f.current.id);
    expect(result.book.sheets.slice(0,-1)).toEqual(f.current.sheets);
    expect(result.book.tables).toEqual(f.current.tables);
    expect(result.book.references).toEqual(f.current.references);
    expect(new Engine(result.book).cell(sheet.id,sheet.rows[1].id,sheet.columns[1].id)).toBe(10);
    setInput(result.book,sheet,sheet.rows[1].id,sheet.columns[0].id,'2700');
    expect(new Engine(result.book).cell(sheet.id,sheet.rows[1].id,sheet.columns[1].id)).toBe(20);
    const ingredients=allTables(result.book).find(table=>table.name==='Ingredients')!,owner=result.book.sheets.find(sheet=>sheet.id===ingredients.sheet)!;
    const field=ingredients.columns.find(field=>field.name==='Calories (kcal)')!;
    const expected=ingredients.rows.reduce((sum,row)=>sum+Number(owner.cells[key(row,field.column)]?.value??0),0);
    expect(new Engine(result.book).cell(sheet.id,sheet.rows[2].id,sheet.columns[1].id)).toBe(expected);
    const cell=sheet.cells[key(sheet.rows[2].id,sheet.columns[2].id)];
    expect(cell).toEqual(f.sheet.cells[key(f.sheet.rows[2].id,f.sheet.columns[2].id)]);
    expect(sheet.validations[0].source).toContain(ingredients.id);
    expect(sheet.validations[0].source).not.toContain(f.source.tables.find(table=>table.name==='Ingredients')!.id);
    expect(JSON.stringify(f.current)).toBe(before);expect(JSON.stringify(f.source)).toBe(original);
  });
  it('excludes original rows and their formulas/validations and removes all validation when requested',()=>{
    const f=fixture();
    setInput(f.source,f.sheet,f.sheet.rows[0].id,f.sheet.columns[0].id,'=99');
    f.options.sheets=[{sheet:f.sheet.id,excludeRows:[0,1]}];
    const result=stageSheetImport(f.current,f.source,f.options),sheet=result.book.sheets.at(-1)!;
    expect(sheet.rows).toHaveLength(4);
    expect(result.additions[0].excludedRows).toEqual([1,2]);
    expect(result.additions[0].formulas).toBe(1);
    expect(sheet.validations[0].rows).toEqual(sheet.rows.map(row=>row.id));
    const cleared=stageSheetImport(f.current,f.source,{...f.options,sheets:[{sheet:f.sheet.id,clearValidations:true}]});
    expect(cleared.book.sheets.at(-1)!.validations).toEqual([]);
  });
  it('maps a source spill to an existing dynamic name and inlines a reviewed definition without repairing a broken old name',()=>{
    const f=fixture(),external=blankSheet('External list',2,1);f.source.sheets.push(external);
    const target=f.current.tables.find(table=>table.name==='Ingredients')!,owner=f.current.sheets.find(sheet=>sheet.id===target.sheet)!;
    const sourceName={id:uid(),name:'SourceValues',context:f.sheet.id,original:'=Ingredients[Ingredient]',formula:compile('=Ingredients[Ingredient]',f.source,f.sheet.id,f.sheet.rows[0].id,f.sheet.columns[0].id)};
    f.source.names.push(sourceName);f.sheet.validations[0].source='=SourceValues';
    const broken={...sourceName,id:uid(),context:owner.id,formula:{kind:'structured' as const,table:uid(),columns:[uid()],mode:'data' as const}};
    const live={id:uid(),name:'CurrentValues',context:owner.id,original:'=FILTER(Ingredients[Ingredient],Ingredients[Ingredient]<>"")',formula:compile('=FILTER(Ingredients[Ingredient],Ingredients[Ingredient]<>"")',f.current,owner.id,owner.rows[0].id,owner.columns[0].id)};
    f.current.names.push(broken,live);
    setInput(f.source,f.sheet,f.sheet.rows[0].id,f.sheet.columns[3].id,"='External list'!A1#");
    f.bindings.cells={'External list!1:1':{name:live.id}};f.bindings.names={'global!SourceValues':{inline:true}};
    const stage=stageSheetImport(f.current,f.source,f.options),sheet=stage.book.sheets.at(-1)!;
    expect(stage.book.names).toEqual(f.current.names);
    expect(JSON.parse(sheet.validations[0].source)).toMatchObject({kind:'structured',table:target.id});
    const label=target.columns.find(field=>field.name==='Ingredient')!,expected=target.rows.map(row=>owner.cells[key(row,label.column)]?.value).filter(value=>value!=='').map(value=>[value]);
    expect(new Engine(stage.book).cell(sheet.id,sheet.rows[0].id,sheet.columns[3].id)).toEqual(expected);
    const changedOwner=stage.book.sheets.find(sheet=>sheet.id===owner.id)!;
    setInput(stage.book,changedOwner,target.rows[0],label.column,'Updated live ingredient');
    expect(new Engine(stage.book).cell(sheet.id,sheet.rows[0].id,sheet.columns[3].id)).toEqual([['Updated live ingredient'],...expected.slice(1)]);
    f.bindings.cells['External list!1:1']={name:broken.id};
    expect(()=>stageSheetImport(f.current,f.source,f.options)).toThrow('missing table or field');
  });
  it('rejects missing mappings, excluded-cell dependencies, collisions and stale application atomically',()=>{
    const f=fixture(),before=JSON.stringify(f.current);
    expect(()=>stageSheetImport(f.current,f.source,{...f.options,bindings:{tables:{}}})).toThrow('Ingredients');
    setInput(f.source,f.sheet,f.sheet.rows[3].id,f.sheet.columns[0].id,'=A2');
    expect(()=>stageSheetImport(f.current,f.source,{...f.options,sheets:[{sheet:f.sheet.id,excludeRows:[1]}]})).toThrow('excluded source cell');
    const stage=stageSheetImport(f.current,f.source,f.options),changed=clone(f.current);changed.revision++;
    expect(()=>applySheetImport(changed,stage)).toThrow('changed after import review');
    expect(applySheetImport(f.current,stage)).toEqual(stage.book);
    expect(JSON.stringify(f.current)).toBe(before);
    const collision=clone(f.current);collision.sheets.push(blankSheet(f.sheet.name));
    expect(()=>stageSheetImport(collision,f.source,f.options)).toThrow('already exists');
  });
  it('imports only required scoped names and preserves an intentionally wrong external this-row reference',()=>{
    const f=fixture(),scope={id:uid(),name:'LocalValues',context:f.sheet.id,sheet:f.sheet.id,original:'=Ingredients[Calories (kcal)]',formula:compile('=Ingredients[Calories (kcal)]',f.source,f.sheet.id,f.sheet.rows[0].id,f.sheet.columns[0].id)};
    f.source.names.push(scope,{...scope,id:uid(),name:'UnusedBroken',formula:{kind:'error',value:{error:'#REF!'}}});
    f.sheet.validations[0].source='=LocalValues';
    const sourceMeals=f.source.tables.find(table=>table.name==='Meals')!,currentMeals=f.current.tables.find(table=>table.name==='Meals')!;
    f.bindings.tables.Meals={table:currentMeals.id,columns:Object.fromEntries(sourceMeals.columns.map(field=>[field.name,currentMeals.columns.find(column=>column.name===field.name)!.id]))};
    setInput(f.source,f.sheet,f.sheet.rows[3].id,f.sheet.columns[0].id,'=Meals[[#This Row],[Ingredient]]');
    const result=stageSheetImport(f.current,f.source,f.options),sheet=result.book.sheets.at(-1)!;
    expect(result.book.names.filter(name=>name.name==='LocalValues')).toHaveLength(1);
    expect(result.book.names.some(name=>name.name==='UnusedBroken')).toBe(false);
    expect(sheet.cells[key(sheet.rows[3].id,sheet.columns[0].id)].original).toBe('=Meals[[#This Row],[Ingredient]]');
    expect(sheet.cells[key(sheet.rows[3].id,sheet.columns[0].id)].formula).toMatchObject({kind:'structured',table:currentMeals.id,mode:'row'});
  });
  it('is idempotent after reload/reparse while preserving edits to previously imported data',async()=>{
    const first=fixture(),rules=[{sheet:first.sheet.id}],operation=await sheetImportOperation('b'.repeat(64),first.source,rules);
    const once=stageSheetImport(first.current,first.source,{...first.options,operation}),saved=JSON.parse(JSON.stringify(once.book));
    const sheet=saved.sheets.at(-1)!;setInput(saved,sheet,sheet.rows[1].id,sheet.columns[0].id,'555');
    const second=fixture(),again=await sheetImportOperation('b'.repeat(64),second.source,[{sheet:second.sheet.id}]);
    expect(again).toBe(operation);
    const result=stageSheetImport(saved,second.source,{...second.options,operation:again});
    expect(result.changed).toBe(false);expect(result.book).toEqual(saved);
  });
  it('keeps full-tail validation on newly inserted freeform rows without allocating the Excel maximum',()=>{
    const f=fixture(),result=stageSheetImport(f.current,f.source,f.options),sheet=result.book.sheets.at(-1)!;
    const rows=insertSheetRows(result.book,sheet,sheet.rows.length,2);
    expect(sheet.validations[0].rows).toEqual(expect.arrayContaining(rows.map(row=>row.id)));
    expect(sheet.rows).toHaveLength(8);
    validateBook(result.book);
  });
});
