import {describe,expect,it,vi} from 'vitest';
import {compile,Engine,scalar} from '../src/formula';
import {clone,getCell,setInput,type Workbook} from '../src/model';
import {ensureIngredientFields,nutrients} from '../src/food-capture';
import {masterDayBlocks} from '../src/day-logging';
import {validateBook} from '../src/storage';
import {hasNutritionTableIdentity,mapNutritionTable,nutritionTableWithoutRequestIdentity,parseNutritionTable} from '../src/nutrition-table';
import {converterReview,newConverterState,validateConverterState} from '../src/nutrition-converter';
import {prepareNutritionApply,prepareNutritionPreview,validateConverterReceipt} from '../src/nutrition-apply';
import {prepareRecoveredNutritionItem} from '../src/nutrition-freeform-request';
import {ingredientTypeDropdown,ingredientTypeOptions} from '../src/ingredient-type';
import {mapStandaloneTypeLabels,newStandaloneConverterState,nutritionTableDestination,preflightStandaloneImport,prepareStandaloneImport,remapStandaloneTable,reviewStandaloneImport,standaloneDestinations,standaloneReview,standaloneTypeChoices,standaloneTypeSelections,validateStandaloneReceipt,validateStandaloneState,type StandaloneReview} from '../src/nutrition-converter-import';
import {syntheticConverterBook} from './converter-polish-fixture';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {mealFormulaFixture} from './fixtures/meals-formula-update';
import {createCookingConfig,cookingContext} from '../src/cooking';
import {nutritionMealChoices} from '../src/nutrition-meals';

const source='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Weight (g),Amount,Unit\nSoup (vegetables),100,4,2,18,0,45,120,,\n"Rice, tofu",200,8,3,35,1,80,150,,';
function request(book:Workbook,kind:'master'|'ingredients'='master',raw=source):StandaloneReview{
  const state=newStandaloneConverterState();state.raw=raw;state.parsed=parseNutritionTable(raw);state.processedRaw=raw;state.rows=mapNutritionTable(state.parsed);
  const target=standaloneDestinations(book).find(target=>target.kind===kind)!;
  state.target={kind:target.kind,sheet:target.sheet,table:target.table,fields:target.fields};state.date='2023-03-16';state.types=kind==='ingredients'?['Homemade','Packaged']:[];
  return standaloneReview(state);
}
describe('standalone reviewed table Add',()=>{
  it.each([['master','amount'],['master','unit'],['ingredients','amount'],['ingredients','unit']] as const)('adds %s rows with only %s, preserving the supplied quantity and native Undo', (kind,field)=>{
    const book=syntheticConverterBook(),raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Weight (g),Amount,Unit\nSynthetic sparse quantity,100,4,2,18,0,45,120,'+(field==='amount'?'4,':',portion');
    const review=request(book,kind,raw);if(kind==='ingredients')review.types=[''];
    const before=clone(book),result=prepareStandaloneImport(book,review),entry=result.receipt.entries[0];
    expect(result.receipt.entries).toHaveLength(1);
    expect(entry.values).toMatchObject({weight:'120',amount:field==='amount'?'4':'',unit:field==='unit'?'portion':''});
    const table=result.book.tables.find(table=>table.id===entry.target.table)!;
    const sheet=result.book.sheets.find(sheet=>sheet.id===table.sheet)!;
    for(const name of ['amount','unit'] as const){
      const column=table.columns.find(column=>column.id===review.target.fields[name])!;
      expect(scalar(new Engine(result.book).cell(sheet.id,entry.target.row,column.column))).toBe(name==='amount'?(field==='amount'?4:null):(field==='unit'?'portion':''));
    }
    validateBook(result.book);validateStandaloneReceipt(result.receipt);
    expect(prepareStandaloneImport(result.book,review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
    expect(book).toEqual(before);
  });
  const sharedTypeCases=[[1,'unset'],[1,'blank'],[1,'selected'],[2,'unset'],[2,'blank'],[2,'selected']] as const;
  function sharedTypeReview(count:number,type:'unset'|'blank'|'selected'){
    const book=syntheticConverterBook(),sheet=book.sheets[1],validation=sheet.validations[0],table=book.tables[1];
    validation.columns.push(sheet.columns[11].id);
    const column=table.columns.find(column=>column.name==='Type')!;
    const context=ingredientTypeDropdown(book,{table:table.id,column:column.id}),selection=ingredientTypeOptions(context)[0].selection;
    const review=request(book);
    review.preview=Object.fromEntries(review.rows.slice(0,count).map((_,index)=>[`${review.operation}:${index}`,{ingredient:true,...(type==='unset'?{}:{typeSelection:type==='selected'?selection:null})}]));
    return{book,sheet,table,column,validation,selection,review};
  }
  it.each(sharedTypeCases)('inherits a shared-column Type rule for %i checked rows, Type=%s',(count,type)=>{
    const {book,sheet,column,validation,selection,review}=sharedTypeReview(count,type),before=clone(book),selected=type==='selected';
    const result=prepareStandaloneImport(book,review),additions=result.receipt.ingredientAdditions!;
    expect(book).toEqual(before);expect(additions).toHaveLength(count);
    const current=result.book.sheets.find(candidate=>candidate.id===sheet.id)!;
    for(const addition of additions){
      expect(addition.typeSelection).toEqual(selected?selection:null);
      expect(getCell(current,addition.target.row,column.column).value).toBe(selected?selection.value:'');
      expect(current.validations.find(rule=>rule.columns.includes(column.column)&&rule.rows.includes(addition.target.row))!.id).not.toBe(validation.id);
    }
    validateBook(result.book);validateStandaloneReceipt(result.receipt);
    expect(prepareStandaloneImport(result.book,review,[result.receipt]).alreadyApplied).toBe(true);
  });
  it.each(sharedTypeCases)('prepares tracked shared-column Type inheritance for %i checked rows, Type=%s',async(count,type)=>{
    const {book,selection,review}=sharedTypeReview(count,type),target=review.target;
    const items=await Promise.all(review.rows.map(row=>prepareRecoveredNutritionItem({name:row.name,target,date:45000},'master')));
    const batch={...book.foodCapture!.builder!,items,linkedIntents:[],generated:true};
    book.foodCapture!.builder=batch;book.foodCapture!.builderRequest=batch.id;book.foodCapture!.requestHistory=[{id:batch.id,batch:clone(batch)}];
    const lines=source.split('\n'),raw=`Batch ID: ${batch.id}\nItem ID,${lines[0]}\n${items.map((item,index)=>`${item.id},${lines[index+1]}`).join('\n')}`,parsed=parseNutritionTable(raw);
    const tracked=converterReview({...newConverterState(batch.id),raw,processedRaw:raw,parsed,rows:mapNutritionTable(parsed),
      preview:Object.fromEntries(items.slice(0,count).map(item=>[item.key,{ingredient:true,...(type==='unset'?{}:{typeSelection:type==='selected'?selection:null})}]))});
    const before=clone(book),result=prepareNutritionApply(book,batch,tracked);
    expect(book).toEqual(before);expect(result.receipt.ingredientAdditions).toHaveLength(count);
    validateBook(result.book);validateConverterReceipt(result.receipt);
  });
  it.each(['identity','definition'] as const)('rejects a genuinely changed shared Type rule %s before insertion',change=>{
    const {book,validation,review}=sharedTypeReview(1,'selected');
    if(change==='identity')validation.id='different-existing-rule';
    else validation.values=[...validation.values!,'Another Type'];
    const before=clone(book);
    expect(()=>prepareStandaloneImport(book,review)).toThrow('The Ingredients Type dropdown source changed.');
    expect(book).toEqual(before);
  });
  async function trackedNewIngredientReview(book:Workbook,count:number,iteration=0){
    const target=standaloneDestinations(book).find(target=>target.kind==='ingredients')!;
    const column=book.foodCapture!.ingredientMappings[0].fields.type!;
    const selection=ingredientTypeOptions(ingredientTypeDropdown(book,{table:target.table,column}))[0].selection;
    const items=await Promise.all(Array.from({length:count},(_,index)=>prepareRecoveredNutritionItem({
      name:`Synthetic ingredient ${iteration}-${index}`,target,reference:{mode:'grams',text:'100g'}
    },'master')));
    const batch={...book.foodCapture!.builder!,id:`tracked-ingredients-${iteration}`,items,linkedIntents:[],generated:true};
    book.foodCapture!.builder=batch;book.foodCapture!.builderRequest=batch.id;
    book.foodCapture!.requestHistory=[{id:batch.id,batch:clone(batch)}];
    const raw=`Batch ID: ${batch.id}\nItem ID,Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Weight (g),Amount,Unit\n${items.map(item=>`${item.id},${item.name},100,4,2,18,0,45,100,,`).join('\n')}`,parsed=parseNutritionTable(raw);
    const review=converterReview({...newConverterState(batch.id),raw,processedRaw:raw,parsed,rows:mapNutritionTable(parsed),
      preview:Object.fromEntries(items.map(item=>[item.key,{typeSelection:selection}]))});
    return{batch,review,selection,target,column};
  }
  it.each([[1,false],[1,true],[2,false],[2,true]] as const)('inherits Type for %i tracked new Ingredient rows (linked=%s) and a subsequent import',async(count,linked)=>{
    let {book}=sharedTypeReview(count,'selected');
    if(linked){
      const sheet=book.sheets[1],table=book.tables[1],validation=sheet.validations[0];
      const choices={id:'type-choices',name:'IngredientTypes',sheet:sheet.id,header:sheet.rows[0].id,rows:[sheet.rows[2].id],
        columns:[{id:'type-choice-name',name:'Type name',column:sheet.columns[11].id}]};
      book.tables.push(choices);setInput(book,sheet,choices.rows[0],choices.columns[0].column,"'Premade");
      delete validation.values;validation.source=JSON.stringify(compile('=IngredientTypes[Type name]',book,sheet.id,table.rows[0],sheet.columns[10].id));
    }
    for(let iteration=0;iteration<2;iteration++){
      const {batch,review,selection,target,column}=await trackedNewIngredientReview(book,count,iteration);
      const before=clone(book),preview=prepareNutritionPreview(book,batch,review),result=prepareNutritionApply(book,batch,review);
      expect(preview.receipt.entries).toEqual(result.receipt.entries);
      expect(book).toEqual(before);expect(result.receipt.entries).toHaveLength(count);
      const sheet=result.book.sheets.find(sheet=>sheet.id===target.sheet)!;
      const field=result.book.tables.find(table=>table.id===target.table)!.columns.find(field=>field.id===column)!;
      const engine=new Engine(result.book);
      for(const entry of result.receipt.entries){
        expect(entry.kind).toBe('pending-ingredient');expect(entry.reviewedTypeSelection).toEqual(selection);
        expect(scalar(engine.cell(sheet.id,entry.target.row,field.column))).toBe(selection.value);
        expect(getCell(sheet,entry.target.row,field.column).binding).toEqual(selection.binding);
      }
      validateBook(result.book);validateConverterReceipt(result.receipt);
      expect(prepareNutritionApply(result.book,batch,review,[result.receipt]).alreadyApplied).toBe(true);
      expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
      book=result.book;
    }
  });
  it.each(['identity','definition'] as const)('rejects a changed Type rule %s before creating tracked Ingredient rows',async change=>{
    const {book,validation}=sharedTypeReview(2,'selected'),{batch,review}=await trackedNewIngredientReview(book,2);
    if(change==='identity')validation.id='different-existing-rule';
    else validation.values=[...validation.values!,'Another Type'];
    const before=clone(book);
    expect(()=>prepareNutritionApply(book,batch,review)).toThrow('The Ingredients Type dropdown source changed.');
    expect(book).toEqual(before);
  });
  it.each([1,2])('inherits the equivalent existing append fragment for %i checked rows',count=>{
    const {book,sheet,table,column,validation,selection,review}=sharedTypeReview(count,'selected');
    table.rows.push(sheet.rows[2].id);
    const donor={...clone(validation),id:'existing-append-fragment',rows:[sheet.rows[2].id],columns:[column.column]};
    sheet.validations.push(donor);
    const before=clone(book),result=prepareStandaloneImport(book,review);
    expect(book).toEqual(before);
    expect(result.receipt.ingredientAdditions).toHaveLength(count);
    const current=result.book.sheets.find(candidate=>candidate.id===sheet.id)!;
    for(const addition of result.receipt.ingredientAdditions!){
      expect(addition.typeSelection).toEqual(selection);
      expect(getCell(current,addition.target.row,column.column).value).toBe(selection.value);
      expect(current.validations.find(rule=>rule.id===donor.id)!.rows).toContain(addition.target.row);
    }
    validateBook(result.book);validateStandaloneReceipt(result.receipt);
  });
  it('rejects a changed append fragment without mutating the original workbook',()=>{
    const {book,sheet,table,column,validation,review}=sharedTypeReview(1,'selected');
    table.rows.push(sheet.rows[2].id);
    sheet.validations.push({...clone(validation),id:'changed-append-fragment',rows:[sheet.rows[2].id],columns:[column.column],values:['Other']});
    const before=clone(book);
    expect(()=>prepareStandaloneImport(book,review)).toThrow('conflicting dropdown sources');
    expect(book).toEqual(before);
  });
  it('rejects unapproved Ingredient replacement choices rather than enabling a saved replacement workflow',()=>{
    const book=syntheticConverterBook(true),review=request(book,'ingredients'),before=clone(book);
    const state:unknown={...newStandaloneConverterState(),...review,preview:{
      [`${review.operation}:0`]:{replacement:{target:{table:book.tables[1].id,row:book.tables[1].rows[0]},values:{food:'Synthetic mochi'},type:'',fingerprint:'unapproved-reviewed-snapshot'}}
    }};
    expect(()=>validateStandaloneState(state)).toThrow('Invalid saved Import table row choice');
    expect(book).toEqual(before);
  });
  function mealRequest(){
    const fixture=mealFormulaFixture(),state=newStandaloneConverterState();
    state.raw=source;state.parsed=parseNutritionTable(source);state.processedRaw=source;state.rows=mapNutritionTable(state.parsed);state.types=state.rows.map(()=>'');
    const destination=standaloneDestinations(fixture.book,true).find(target=>target.kind==='meals')!;
    state.target={...destination,meal:{recipe:fixture.meals.rows[0],after:fixture.meals.rows[0]}};
    return{...fixture,review:standaloneReview(state)};
  }
  it('imports a signed Meals fat-removal adjustment with an explicit position and blank Amount/Unit',()=>{
    const f=mealRequest(),state=newStandaloneConverterState();
    f.put(1,'Ingredient','Invented removed solid fat');
    const raw='Dish Name,Grams,Amount,Unit,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg)\nInvented removed solid fat,34,,,-260,0,-28.9,0,0,0';
    Object.assign(state,{raw,processedRaw:raw,parsed:parseNutritionTable(raw),rows:mapNutritionTable(parseNutritionTable(raw)),types:[''],target:{...f.review.target,meal:{recipe:f.meals.rows[0],after:f.meals.rows[1]}},removeDescription:true});
    const review=standaloneReview(state),before=clone(f.book);
    expect(()=>preflightStandaloneImport(f.book,review)).not.toThrow();
    const result=prepareStandaloneImport(f.book,review),entry=result.receipt.entries[0],sheet=result.book.sheets.find(sheet=>sheet.id===f.sheet.id)!;
    expect(result.book.tables.find(table=>table.id===f.meals.id)!.rows.slice(1,4)).toEqual([f.meals.rows[1],entry.target.row,f.meals.rows[2]]);
    expect(entry.values).toMatchObject({food:'Invented removed solid fat',calories:'-260',protein:'0',fat:'-28.9',weight:'34',amount:'',unit:''});
    expect(scalar(new Engine(result.book).cell(sheet.id,entry.target.row,f.field('Calories').column))).toBe(-260);
    expect(scalar(new Engine(result.book).cell(sheet.id,entry.target.row,f.field('Fat (g)').column))).toBe(-28.9);
    validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)));validateBook(result.book);
    expect(prepareStandaloneImport(result.book,review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
    expect(f.book).toEqual(before);
    for(const field of ['weight','amount'] as const){
      const adjustment=clone(review);adjustment.rows[0][field]='-1';
      if(field==='amount')adjustment.rows[0].unit='each';
      const signed=prepareStandaloneImport(f.book,adjustment);
      expect(signed.receipt.entries[0].values[field]).toBe('-1');
      validateStandaloneReceipt(JSON.parse(JSON.stringify(signed.receipt)));
    }
    for(const invalid of ['NaN','Infinity','-Infinity','1e309','--260','-260 kcal']){
      const malformed=clone(review);malformed.rows[0].calories=invalid;
      expect(()=>preflightStandaloneImport(f.book,malformed)).toThrow();
    }
    for(const kind of ['master','ingredients'] as const){
      const book=syntheticConverterBook(),other=request(book,kind,raw);
      expect(()=>preflightStandaloneImport(book,other)).toThrow('nonnegative');
    }
  });
  it('imports Meals rows at the chosen position with canonical group ownership, receipts and exact Undo without changing Ingredients',()=>{
    const f=mealRequest(),before=clone(f.book),result=prepareStandaloneImport(f.book,f.review),rows=result.receipt.entries.map(entry=>entry.target.row);
    expect(f.book).toEqual(before);
    expect(result.book.tables.find(table=>table.id===f.meals.id)!.rows.slice(0,4)).toEqual([f.meals.rows[0],...rows,f.meals.rows[1]]);
    const sheet=result.book.sheets.find(sheet=>sheet.id===f.sheet.id)!,context=cookingContext(result.book,createCookingConfig(result.book.tables.find(table=>table.id===f.meals.id)!));
    for(const row of rows)expect(context.recipeForRow(row)).toBe(f.meals.rows[0]);
    expect(rows.map(row=>scalar(new Engine(result.book).cell(sheet.id,row,f.field('Ingredient').column)))).toEqual(['Soup (vegetables)','Rice, tofu']);
    expect(rows.map(row=>scalar(new Engine(result.book).cell(sheet.id,row,f.field('Calories').column)))).toEqual([100,200]);
    expect(result.book.sheets.find(sheet=>sheet.id===f.ingredients.id)).toEqual(f.ingredients);
    expect(()=>validateStandaloneReceipt(result.receipt)).not.toThrow();
    expect(prepareStandaloneImport(result.book,f.review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
  });
  it('keeps rows appended after a nested recipe inside the chosen parent rather than the nested recipe',()=>{
    const f=mealRequest(),choices=nutritionMealChoices(f.book,f.review.target),end=choices[0].positions.find(position=>position.label==='At end')!;
    expect(end).toBeDefined();
    f.review.target.meal!.after=end.row;
    const result=prepareStandaloneImport(f.book,f.review),context=cookingContext(result.book,createCookingConfig(result.book.tables.find(table=>table.id===f.meals.id)!));
    for(const entry of result.receipt.entries)expect(context.recipeForRow(entry.target.row)).toBe(f.meals.rows[0]);
    expect(result.book.sheets.find(sheet=>sheet.id===f.sheet.id)!.groups.find(group=>group.members[0]===f.meals.rows[4])!.members).toEqual(f.sheet.groups.find(group=>group.members[0]===f.meals.rows[4])!.members);
  });
  it.each([[0,7],[10,12],[12,12]])('appends a blank Position to meal %i at its own group end', (recipe,end)=>{
    const f=mealRequest();
    if(recipe===0)f.sheet.groups.push({id:'explicit-final-child',axis:'row',kind:'summary',members:f.meals.rows.slice(6,8),label:'Invented final nested recipe',collapsed:false});
    if(recipe===12){f.put(12,'Meal','Invented empty meal');f.put(12,'Portions','1');f.put(12,'Ingredient','');}
    f.review.target.meal={recipe:f.meals.rows[recipe]};
    const before=clone(f.book),result=prepareStandaloneImport(f.book,f.review),rows=result.receipt.entries.map(entry=>entry.target.row);
    const table=result.book.tables.find(table=>table.id===f.meals.id)!,at=table.rows.indexOf(f.meals.rows[end]);
    expect(table.rows.slice(at+1,at+1+rows.length)).toEqual(rows);
    const context=cookingContext(result.book,createCookingConfig(table));
    for(const row of rows)expect(context.recipeForRow(row)).toBe(f.meals.rows[recipe]);
    expect(result.receipt.review.target.meal).toEqual({recipe:f.meals.rows[recipe]});
    expect(()=>validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)))).not.toThrow();
    expect(prepareStandaloneImport(result.book,f.review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
    expect(f.book).toEqual(before);
  });
  it('does not silently append before an ungrouped nested tail or change existing group ownership',()=>{
    const f=mealRequest();f.review.target.meal={recipe:f.meals.rows[0]};
    const before=clone(f.book);
    expect(()=>prepareStandaloneImport(f.book,f.review)).toThrow('ungrouped nested recipe');
    expect(f.book).toEqual(before);
  });
  it('rejects missing or moved Meals insertion anchors and binds retries to the reviewed meal and position',()=>{
    const f=mealRequest(),before=clone(f.book);
    delete f.review.target.meal;
    expect(()=>prepareStandaloneImport(f.book,f.review)).toThrow('Choose a meal');
    f.review.target.meal={recipe:f.meals.rows[0],after:f.meals.rows[9]};
    expect(()=>prepareStandaloneImport(f.book,f.review)).toThrow('Choose a meal');
    expect(f.book).toEqual(before);
    f.review.target.meal={recipe:f.meals.rows[0],after:f.meals.rows[0]};
    const result=prepareStandaloneImport(f.book,f.review);
    f.review.target.meal.after=f.meals.rows[1];
    expect(()=>prepareStandaloneImport(result.book,f.review,[result.receipt])).toThrow('already applied with different values');
  });
  it('keeps returned data while excluding unusable request identities from an ordinary table projection',()=>{
    const raw='Batch ID: missing-request\nItem ID,Dish Name,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\nopaque-item,Returned food,123,4,5,6,7,89,30,2,each';
    const original=parseNutritionTable(raw),before=clone(original),parsed=nutritionTableWithoutRequestIdentity(original);
    expect(original).toEqual(before);
    expect(hasNutritionTableIdentity(parsed)).toBe(false);
    expect(mapNutritionTable(parsed)[0]).toMatchObject({id:'',name:'Returned food',calories:'123',weight:'30',amount:'2',unit:'each'});
    const book=syntheticConverterBook(),state=newStandaloneConverterState();
    state.raw=raw;state.processedRaw=raw;state.parsed=parsed;state.rows=mapNutritionTable(parsed);state.types=[''];
    state.target=standaloneDestinations(book).find(target=>target.kind==='master')!;
    expect(()=>standaloneReview(state)&&prepareStandaloneImport(book,standaloneReview(state))).toThrow('Choose a valid calendar date');
    state.date='2026-12-19';
    const result=prepareStandaloneImport(book,standaloneReview(state));
    expect(result.receipt.review.raw).toBe(raw);
    expect(result.receipt.entries[0].values).toMatchObject({calories:'123',weight:'30',amount:'2',unit:'each'});
    validateBook(result.book);validateStandaloneReceipt(result.receipt);
  });
  it('imports Photo Type text into Master as retained review context, with explicit Ingredients routing still available',()=>{
    const book=syntheticConverterBook(),raw='Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit,Type\n"Photo snack",100,4,2,18,0,45,30,1,"each","Homemade"';
    const review=request(book,'master',raw);review.types=review.rows.map(row=>row.type??'');
    const before=clone(book),result=prepareStandaloneImport(book,review);
    expect(result.receipt.entries[0].target.table).toBe(review.target.table);
    expect(result.receipt.entries[0].type).toBeUndefined();
    expect(result.receipt.review.rows[0].type).toBe('Homemade');
    expect(result.book.sheets[1]).toEqual(before.sheets[1]);
    validateBook(result.book);validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)));
    expect(prepareStandaloneImport(result.book,review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(book,result.book)).book).toEqual(before);
    const ingredient=request(book,'ingredients',raw);ingredient.types=['Homemade'];
    const added=prepareStandaloneImport(book,ingredient);
    expect(added.receipt.entries[0]).toMatchObject({target:{table:ingredient.target.table},type:'Homemade'});
    expect(book).toEqual(before);
  });
  it('maps a photo-returned Premade label to the existing linked Type option without a manual selection',()=>{
    const book=syntheticConverterBook(),sheet=book.sheets[1],table=book.tables[1];
    const choices={id:'type-choices',name:'IngredientTypes',sheet:sheet.id,header:sheet.rows[0].id,rows:[sheet.rows[2].id],
      columns:[{id:'type-choice-name',name:'Type name',column:sheet.columns[11].id}]};
    book.tables.push(choices);
    setInput(book,sheet,choices.rows[0],choices.columns[0].column,"'Premade");
    delete sheet.validations[0].values;
    sheet.validations[0].source=JSON.stringify(compile('=IngredientTypes[Type name]',book,sheet.id,table.rows[0],sheet.columns[10].id));
    const raw='Food,Type,Calories,Protein,Fat,Carbs,Sugar,Sodium\nPhoto sandwich, premade ,100,4,2,18,0,45';
    const review=request(book,'ingredients',raw);review.types=review.rows.map(row=>row.type??'');
    const before=clone(book),result=prepareStandaloneImport(book,review);
    const column=table.columns.find(column=>column.id===review.target.fields.type)!;
    const cell=getCell(result.book.sheets[1],result.receipt.entries[0].target.row,column.column);
    expect(cell.binding).toEqual({table:choices.id,row:choices.rows[0],column:choices.columns[0].id});
    expect(scalar(new Engine(result.book).cell(sheet.id,result.receipt.entries[0].target.row,column.column))).toBe('Premade');
    validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)));validateBook(result.book);
    expect(book).toEqual(before);expect(applyUndo(result.book,structuralUndo(book,result.book)).book).toEqual(before);
    expect(prepareStandaloneImport(result.book,review,[result.receipt]).alreadyApplied).toBe(true);
    const removed=clone(result.book);removed.sheets[1].validations=[];
    expect(prepareStandaloneImport(removed,review,[result.receipt]).alreadyApplied).toBe(true);
    expect(()=>prepareStandaloneImport(removed,{...review,operation:'new-photo-operation'})).toThrow('Restore the Ingredients Type dropdown');
    const corrupted=clone(result.receipt);corrupted.entries[0].typeSelection!.value='Other';
    expect(()=>validateStandaloneReceipt(corrupted)).toThrow('does not match');
    const cleared=clone(review);cleared.types=[''];cleared.rows[0].type='';
    const blank=prepareStandaloneImport(book,cleared);
    expect(blank.receipt.entries[0].type).toBe('');
    expect(getCell(blank.book.sheets[1],blank.receipt.entries[0].target.row,column.column).binding).toBeUndefined();
    validateStandaloneReceipt(blank.receipt);
  });
  it('does not guess between duplicate photo Type labels and preserves explicit blank',()=>{
    const book=syntheticConverterBook();book.sheets[1].validations[0].values=['Premade','premade'];
    const review=request(book,'ingredients');review.types=['PREMADE',''];
    expect(mapStandaloneTypeLabels(book,review)).toBe(review);
    expect(mapStandaloneTypeLabels(book,review).typeSelections).toBeUndefined();
    review.types=['Premade',''];
    expect(()=>prepareStandaloneImport(book,review)).toThrow('no unique existing Type option');
    review.typeSelections=[standaloneTypeSelections(book,review.target)[0],null];
    validateStandaloneReceipt(prepareStandaloneImport(book,review).receipt);
    delete review.typeSelections;
    review.types=['',''];
    expect(prepareStandaloneImport(book,review).receipt.entries.map(entry=>entry.type)).toEqual(['','']);
  });
  it('rejects an implicit literal label duplicated by a linked Type but accepts either explicit identity',()=>{
    const book=syntheticConverterBook(),sheet=book.sheets[1],table=book.tables[1];
    const choices={id:'photo-types',name:'PhotoTypes',sheet:sheet.id,header:sheet.rows[0].id,rows:[sheet.rows[2].id],
      columns:[{id:'photo-type-name',name:'Type',column:sheet.columns[11].id}]};
    book.tables.push(choices);setInput(book,sheet,choices.rows[0],choices.columns[0].column,"'Premade");
    delete sheet.validations[0].values;
    sheet.validations[0].source=JSON.stringify(compile('=VSTACK("Premade",PhotoTypes[Type])',book,sheet.id,table.rows[0],sheet.columns[10].id));
    const review=request(book,'ingredients','Food,Type,Calories,Protein,Fat,Carbs,Sugar,Sodium\nPhoto sandwich,Premade,100,4,2,18,0,45');
    review.types=['Premade'];const before=clone(book);
    expect(mapStandaloneTypeLabels(book,review)).toBe(review);
    expect(()=>prepareStandaloneImport(book,review)).toThrow('no unique existing Type option');
    const selections=standaloneTypeSelections(book,review.target);expect(selections).toHaveLength(2);
    expect(selections.map(selection=>Boolean(selection.binding))).toEqual([false,true]);
    for(const selection of selections){
      const explicit=clone(review);explicit.typeSelections=[selection];
      const result=prepareStandaloneImport(book,explicit);validateStandaloneReceipt(result.receipt);
      expect(result.receipt.entries[0].typeSelection).toEqual(selection);
    }
    expect(book).toEqual(before);
  });
  it('leaves unchanged literal Type reviews intact and copies only affected mapping arrays',()=>{
    const book=syntheticConverterBook(),review=request(book,'ingredients');
    expect(mapStandaloneTypeLabels(book,review)).toBe(review);
    review.types[0]='homemade';review.rows[0].type='homemade';
    const before=clone(review),mapped=mapStandaloneTypeLabels(book,review);
    expect(mapped).not.toBe(review);expect(mapped.parsed).toBe(review.parsed);
    expect(mapped.rows[1]).toBe(review.rows[1]);expect(mapped.rows[0].type).toBe('Homemade');
    expect(mapped.typeSelections![0]!.value).toBe('Homemade');expect(review).toEqual(before);
  });
  it('replays unchanged historical literal Type receipts without consulting today’s dropdown',()=>{
    const book=syntheticConverterBook(),review=request(book,'ingredients'),first=prepareStandaloneImport(book,review);
    expect(first.receipt.review.typeSelections).toBeUndefined();
    const restored=JSON.parse(JSON.stringify(first.receipt));validateStandaloneReceipt(restored);
    for(const mode of ['removed','changed'] as const){
      const next=clone(first.book);
      if(mode==='removed')next.sheets[1].validations=[];
      else next.sheets[1].validations[0].values=['Different'];
      expect(prepareStandaloneImport(next,review,[restored])).toMatchObject({alreadyApplied:true,receipt:restored,book:next});
      const altered=clone(review);altered.rows[0].calories='101';
      expect(()=>prepareStandaloneImport(next,altered,[restored])).toThrow('already applied with different values');
    }
  });
  it('adds a photo row with no Type into an empty Ingredients table without a Type dropdown',()=>{
    const book=syntheticConverterBook();book.tables[1].rows=[];book.sheets[1].validations=[];
    book.foodCapture!.foods=[];delete book.foodCapture!.builder;
    const raw='Food,Type,Calories,Protein,Fat,Carbs,Sugar,Sodium\nPhoto snack,,100,4,2,18,0,45';
    const review=request(book,'ingredients',raw);review.types=[''];
    const before=clone(book),result=prepareStandaloneImport(book,review);
    expect(result.receipt.entries[0].type).toBe('');
    validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)));validateBook(result.book);
    expect(book).toEqual(before);
  });
  it('allows optional blank Types without requiring a configured Type dropdown',()=>{
    const book=syntheticConverterBook(),review=request(book,'ingredients');
    review.types=['',''];book.sheets[1].validations=[];
    const before=clone(book),result=prepareStandaloneImport(book,review);
    expect(result.receipt.entries.map(entry=>entry.type)).toEqual(['','']);
    expect(book).toEqual(before);validateStandaloneReceipt(result.receipt);
  });
  it('processes a missing nutrient heading into an editable blank but requires an explicit value before adding',()=>{
    const book=syntheticConverterBook(),review=request(book,'master','Food,Calories,Protein,Fat,Carbs,Sodium,Grams,Amount,Unit\nSynthetic snack,57,0.7,3,7,28,12,1,each'),before=clone(book);
    expect(review.rows[0].sugar).toBe('');
    expect(()=>prepareStandaloneImport(book,review)).toThrow('sugar: a value is required');
    expect(book).toEqual(before);
    review.rows[0].sugar='0';
    const result=prepareStandaloneImport(book,review);
    expect(result.receipt.entries[0].values).toMatchObject({sugar:'0',weight:'12',amount:'1',unit:'each'});
    expect(book).toEqual(before);
  });
  it('accepts the canonical Ingredient Raw mapping through Add and saved receipt validation without weakening identity checks',()=>{
    const book=syntheticConverterBook(),mapping=ensureIngredientFields(book),before=clone(book);
    expect(mapping.fields.raw).toBeDefined();
    const review=request(book,'ingredients'),result=prepareStandaloneImport(book,review);
    expect(book).toEqual(before);
    expect(result.receipt.entries).toHaveLength(2);
    expect(result.book.tables[1].rows).toHaveLength(book.tables[1].rows.length+2);
    expect(result.receipt.entries.map(entry=>entry.type)).toEqual(['Homemade','Packaged']);
    validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)));
    validateBook(result.book);
    expect(applyUndo(result.book,structuralUndo(book,result.book)).book).toEqual(book);
    const invalid=clone(review);invalid.target.fields.raw='';
    expect(()=>standaloneReview({...invalid,schema:1,status:'editing',processedRaw:invalid.raw})).toThrow('Invalid standalone destination identities');
  });
  it('creates a reviewed Ingredient reference while retaining the Master consumed portion, atomic Undo and retry identity',()=>{
    const book=syntheticConverterBook(),review=request(book),before=clone(book),id=`${review.operation}:0`;
    review.preview={[id]:{ingredient:true,reference:{weight:'60'}}};
    const allocate=vi.spyOn(crypto,'randomUUID');
    try{expect(reviewStandaloneImport(book,review).entries[0].values.weight).toBe('120');expect(allocate).not.toHaveBeenCalled();}
    finally{allocate.mockRestore();}
    const result=prepareStandaloneImport(book,review),entry=result.receipt.entries[0],addition=result.receipt.ingredientAdditions![0],engine=new Engine(result.book);
    expect(book).toEqual(before);expect(result.book.tables[1].rows).toHaveLength(book.tables[1].rows.length+1);
    expect(entry.values).toMatchObject({food:'Soup (vegetables)',weight:'120',calories:'200',protein:'8'});
    expect(addition).toMatchObject({key:id,values:{weight:'60',calories:'100'},typeSelection:null});
    const food=result.book.tables[0].columns.find(column=>column.id===review.target.fields.food)!;
    expect(getCell(result.book.sheets[0],entry.target.row,food.column).binding).toMatchObject(addition.target);
    expect(scalar(engine.cell(result.book.sheets[0].id,entry.target.row,food.column))).toBe('Soup (vegetables)');
    validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)));validateBook(result.book);
    expect(applyUndo(result.book,structuralUndo(book,result.book)).book).toEqual(book);
    expect(prepareStandaloneImport(result.book,review,[result.receipt])).toMatchObject({alreadyApplied:true,receipt:result.receipt});
    const missing=clone(result.receipt);delete missing.ingredientAdditions;
    expect(()=>validateStandaloneReceipt(missing)).toThrow('Missing imported Ingredient');
    review.preview[id].reference!.weight='0';
    expect(()=>reviewStandaloneImport(book,review)).toThrow('positive reference');
    expect(book).toEqual(before);
  });
  it('persists reviewed reference and explicit blank Type without weakening receipt nutrition checks',()=>{
    const book=syntheticConverterBook(),review=request(book,'ingredients'),id=`${review.operation}:0`;
    review.preview={[id]:{reference:{weight:'60'},typeSelection:null}};review.removeDescription=true;
    const result=prepareStandaloneImport(book,review),entry=result.receipt.entries[0];
    expect(entry).toMatchObject({type:'',reviewedTypeSelection:null,values:{food:'Soup',weight:'60',calories:'100'},sourceValues:{weight:'120'}});
    validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)));validateBook(result.book);
    const altered=clone(result.receipt);altered.entries[0].values.protein='0';
    expect(()=>validateStandaloneReceipt(altered)).toThrow('do not match');
    const alteredSource=clone(result.receipt);alteredSource.entries[0].sourceValues!.protein='0';
    expect(()=>validateStandaloneReceipt(alteredSource)).toThrow('do not match');
    const unknown=clone(review);unknown.preview!['unknown-row']={ingredient:true};
    expect(()=>reviewStandaloneImport(book,unknown)).toThrow('review rows changed');
  });
  it('keeps an optional blank Type through Add, receipt validation and read-only retry',()=>{
    const book=syntheticConverterBook(),review=request(book,'ingredients');
    review.types[0]='';
    const before=clone(book),plan=reviewStandaloneImport(book,review),result=prepareStandaloneImport(book,review);
    expect(book).toEqual(before);
    expect(plan.entries.map(entry=>entry.type)).toEqual(['','Packaged']);
    const column=result.book.tables[1].columns.find(column=>column.name==='Type')!;
    expect(scalar(new Engine(result.book).cell(result.book.sheets[1].id,result.receipt.entries[0].target.row,column.column))).toBe('');
    validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)));
    expect(reviewStandaloneImport(result.book,review,[result.receipt]).entries).toEqual(plan.entries);
    review.types[1]='Invented';
    expect(()=>prepareStandaloneImport(book,review)).toThrow('existing Type');
    expect(book).toEqual(before);
  });
  it.each(['master','ingredients'] as const)('builds a read-only %s Review plan without allocating target rows or receipts',kind=>{
    const book=syntheticConverterBook(),review=request(book,kind),before=clone(book);
    const freeze=(value:object)=>{Object.freeze(value);for(const child of Object.values(value))if(child&&typeof child==='object')freeze(child);};
    freeze(book);freeze(review);
    const identity=vi.spyOn(crypto,'randomUUID');
    let plan:ReturnType<typeof reviewStandaloneImport>;
    try{plan=reviewStandaloneImport(book,review);expect(identity).not.toHaveBeenCalled();}
    finally{identity.mockRestore();}
    expect(book).toEqual(before);expect(plan.alreadyApplied).toBe(false);
    expect(plan).not.toHaveProperty('book');expect(plan).not.toHaveProperty('receipt');
    expect(plan.entries).toHaveLength(2);expect(plan.entries.every(entry=>!('target'in entry))).toBe(true);
    const applied=prepareStandaloneImport(before,review);
    expect(plan.entries).toEqual(applied.receipt.entries.map(({target,...entry})=>entry));
    const retry=reviewStandaloneImport(applied.book,review,[applied.receipt]);
    expect(retry.alreadyApplied).toBe(true);expect(retry.entries).toEqual(plan.entries);
    const changed=clone(review);changed.rows[0].calories='101';
    expect(()=>reviewStandaloneImport(applied.book,changed,[applied.receipt])).toThrow('already applied with different values');
  });
  it('read-only Review rejects structural date/marker faults and worksheet exhaustion without touching the workbook',()=>{
    for(const mode of ['marker','date','totals','capacity'] as const){
      const book=syntheticConverterBook(),review=request(book),sheet=book.sheets[0],table=book.tables[0];
      if(mode==='marker')setInput(book,sheet,table.rows[0],table.columns[2].column,'=1/0');
      if(mode==='date')setInput(book,sheet,table.rows[0],table.columns[0].column,'=1/0');
      if(mode==='totals')sheet.dayLogging!.totals.push('removed-field');
      if(mode==='capacity')sheet.rows.push(...Array.from({length:99993},(_,index)=>({id:'padding-'+index})));
      const before=clone(book);
      expect(()=>reviewStandaloneImport(book,review)).toThrow();
      expect(book).toEqual(before);
    }
  });
  it('starting or resetting a tracked batch preserves a deep-cloned standalone operation and its pending choices',()=>{
    const review=request(syntheticConverterBook(),'ingredients');
    const standalone={...newStandaloneConverterState(),...review,processedRaw:source,pendingMapping:[...review.parsed.mapping]};
    standalone.pendingMapping[2]='fat';
    const before=clone(standalone),reset=newConverterState('replacement-batch',standalone);
    expect(reset).toMatchObject({batch:'replacement-batch',mode:'tracked',raw:'',rows:[],choices:{},linkedChoices:{}});
    expect(reset.standalone).toEqual(before);
    expect(()=>standaloneReview(reset.standalone!)).toThrow('Rebuild the pending column mapping');
    reset.standalone!.pendingMapping![2]='protein';reset.standalone!.rows[0].name='Changed in replacement batch';
    expect(standalone).toEqual(before);
  });
  it('retains pending mapping and Types across restore or rejected rebuild, blocking Add until explicit commit',()=>{
    const book=syntheticConverterBook(),review=request(book,'ingredients');
    const state={...newStandaloneConverterState(),...review,processedRaw:source,pendingMapping:[...review.parsed.mapping]};
    [state.pendingMapping[2],state.pendingMapping[3]]=[state.pendingMapping[3],state.pendingMapping[2]];
    const restored=JSON.parse(JSON.stringify(state));validateStandaloneState(restored);
    expect(()=>standaloneReview(restored)).toThrow('Rebuild the pending column mapping');
    expect(restored.types).toEqual(['Homemade','Packaged']);
    const before=clone(restored),invalid=[...restored.pendingMapping!];invalid[2]=invalid[3];
    expect(()=>remapStandaloneTable(restored,invalid)).toThrow('only once');
    expect(restored).toEqual(before);
    const rebuilt=remapStandaloneTable(restored,restored.pendingMapping!);
    expect(rebuilt.pendingMapping).toBeUndefined();
    expect(rebuilt.types).toEqual(['','']);
    expect(standaloneReview(rebuilt).rows[0]).toMatchObject({protein:'2',fat:'4'});
    expect(restored).toEqual(before);
    expect(()=>validateStandaloneState({...state,pendingMapping:['name']})).toThrow('pending standalone mapping');
    expect(()=>validateStandaloneState({...state,pendingMapping:state.pendingMapping.map(()=>'unknown')})).toThrow('pending standalone mapping');
  });
  it('creates exactly the reviewed dated Master rows on a clone without changing the tracked batch or Ingredients',()=>{
    const book=syntheticConverterBook(),before=clone(book),review=request(book),result=prepareStandaloneImport(book,review);
    expect(book).toEqual(before);expect(result.alreadyApplied).toBe(false);expect(result.receipt.entries).toHaveLength(2);
    expect(result.book.foodCapture).toEqual(before.foodCapture);
    expect(result.book.sheets[1]).toEqual(before.sheets[1]);
    const blocks=masterDayBlocks(result.book,result.book.sheets[0]),block=blocks.find(block=>block.date===45001)!;
    expect(block.rows).toHaveLength(3);expect(blocks.find(block=>block.date===45000)!.rows).toHaveLength(2);
    const target=result.book.tables.find(table=>table.id===review.target.table)!,food=target.columns.find(column=>column.id===review.target.fields.food)!;
    const engine=new Engine(result.book);
    expect(result.receipt.entries.map(entry=>scalar(engine.cell(review.target.sheet,entry.target.row,food.column)))).toEqual(['Soup (vegetables)','Rice, tofu']);
    expect(()=>validateStandaloneReceipt(result.receipt)).not.toThrow();
  });
  it('imports three new-day rows in receipt order with native complete macros and managed dates, retaining the source and tracked data',()=>{
    const book=syntheticConverterBook(),review=request(book,'master',source+'\nThird invented food,300,12,4,50,2,100,180,,'),before=clone(book),originalReview=clone(review);
    const result=prepareStandaloneImport(book,review),sheet=result.book.sheets[0],table=result.book.tables[0],engine=new Engine(result.book),entries=result.receipt.entries;
    const field=(name:keyof typeof review.target.fields)=>table.columns.find(column=>column.id===review.target.fields[name])!.column;
    expect(entries.map(entry=>entry.values.food)).toEqual(review.rows.map(row=>row.name));
    const block=masterDayBlocks(result.book,sheet,engine).find(block=>block.date===45001)!;
    expect(block.rows.slice(1)).toEqual(entries.map(entry=>entry.target.row));
    for(const [index,entry]of entries.entries()){
      expect(scalar(engine.cell(sheet.id,entry.target.row,table.columns[0].column))).toBe(45001);
      expect(nutrients.map(name=>scalar(engine.cell(sheet.id,entry.target.row,field(name))))).toEqual(nutrients.map(name=>Number(review.rows[index][name])));
      expect(scalar(engine.cell(sheet.id,entry.target.row,field('food')))).toBe(review.rows[index].name);
      expect(getCell(sheet,entry.target.row,field('food')).foodDraft).toBeUndefined();
    }
    expect(book).toEqual(before);expect(review).toEqual(originalReview);
    expect(result.book.foodCapture).toEqual(before.foodCapture);expect(result.book.sheets[1]).toEqual(before.sheets[1]);
    validateStandaloneReceipt(result.receipt);validateBook(result.book);
    const retry=prepareStandaloneImport(result.book,review,[result.receipt]);
    expect(retry.alreadyApplied).toBe(true);expect(retry.book).toEqual(result.book);expect(retry.receipt).toEqual(result.receipt);
  });
  it('uses the selected existing day without creating a second header, and works without any nutrition batch',()=>{
    const book=syntheticConverterBook();delete book.foodCapture;
    const review=request(book);review.date='2023-03-15';
    const result=prepareStandaloneImport(book,review),blocks=masterDayBlocks(result.book,result.book.sheets[0]);
    expect(blocks.filter(block=>block.isDay)).toHaveLength(1);expect(blocks[0].rows).toHaveLength(4);
    expect(result.book.foodCapture?.builder).toBeUndefined();
  });
  it('requires actual per-row Ingredient Type options and preserves the exact original name unless removal is chosen',()=>{
    const book=syntheticConverterBook(),review=request(book,'ingredients'),before=clone(book);
    expect(standaloneTypeChoices(book,review.target)).toEqual(['Packaged','Homemade']);
    const normal=prepareStandaloneImport(book,review);expect(normal.receipt.entries[0].values.food).toBe('Soup (vegetables)');
    review.removeDescription=true;
    const result=prepareStandaloneImport(book,review);expect(book).toEqual(before);
    expect(result.book.sheets[0]).toEqual(before.sheets[0]);
    expect(result.receipt.entries[0]).toMatchObject({type:'Homemade',values:{food:'Soup'},removedDescription:' (vegetables)'});
    expect(result.receipt.review.rows[0].name).toBe('Soup (vegetables)');
    const sheet=result.book.sheets[1],table=result.book.tables.find(table=>table.id===review.target.table)!,type=table.columns.find(column=>column.id===review.target.fields.type)!,engine=new Engine(result.book);
    expect(result.receipt.entries.map(entry=>scalar(engine.cell(sheet.id,entry.target.row,type.column)))).toEqual(['Homemade','Packaged']);
  });
  it.each(['header literal','assigned range'])('imports into an empty Ingredients table using its existing %s Type source and retains the dropdown on new rows',mode=>{
    const book=syntheticConverterBook(),table=book.tables[1],sheet=book.sheets[1];
    table.rows=[];book.foodCapture!.foods=[];delete book.foodCapture!.builder;
    for(const row of sheet.rows.slice(1))for(const column of table.columns)delete sheet.cells[row.id+':'+column.column];
    if(mode==='header literal')sheet.validations[0].rows=[table.header];
    else{
      setInput(book,sheet,sheet.rows[1].id,sheet.columns[11].id,"'Packaged");
      setInput(book,sheet,sheet.rows[2].id,sheet.columns[11].id,"'Homemade");
      delete sheet.validations[0].values;sheet.validations[0].source="'Synthetic Ingredients'!$L$2:$L$3";
    }
    const before=clone(book),review=request(book,'ingredients');
    expect(standaloneTypeChoices(book,review.target)).toEqual(['Packaged','Homemade']);
    const result=prepareStandaloneImport(book,review),resultSheet=result.book.sheets[1],type=table.columns.find(column=>column.id===review.target.fields.type)!,engine=new Engine(result.book);
    expect(book).toEqual(before);expect(result.book.tables[1].rows).toHaveLength(2);
    expect(standaloneTypeChoices(result.book,review.target)).toEqual(['Packaged','Homemade']);
    for(const [index,entry]of result.receipt.entries.entries()){
      expect(scalar(engine.cell(sheet.id,entry.target.row,type.column))).toBe(review.types[index]);
      expect(resultSheet.validations.some(validation=>validation.rows.includes(entry.target.row)&&validation.columns.includes(type.column))).toBe(true);
    }
  });
  it('does not borrow a distant unrelated Type validation for an empty table or invent values for an empty source',()=>{
    const book=syntheticConverterBook();book.tables[1].rows=[];book.foodCapture!.foods=[];delete book.foodCapture!.builder;
    const review=request(book,'ingredients');
    book.sheets[1].validations[0].rows=[book.sheets[1].rows[2].id];
    const unassigned=clone(book);
    expect(()=>prepareStandaloneImport(book,review)).toThrow('Restore the Ingredients Type dropdown; no Type options are invented.');
    expect(book).toEqual(unassigned);
    book.sheets[1].validations[0].rows=[book.sheets[1].rows[1].id];
    book.tables.push({id:'other-type-table',name:'Other Type',sheet:book.sheets[1].id,header:book.sheets[1].rows[1].id,rows:[],
      columns:[{id:'other-type-field',name:'Type',column:book.sheets[1].columns[10].id}]});
    const occupied=clone(book);
    expect(()=>prepareStandaloneImport(book,review)).toThrow('Restore the Ingredients Type dropdown; no Type options are invented.');expect(book).toEqual(occupied);
    book.tables.pop();
    book.sheets[1].validations[0].rows=[book.tables[1].header];book.sheets[1].validations[0].values=['',' '];
    const empty=clone(book);
    expect(()=>prepareStandaloneImport(book,review)).toThrow('no resolvable nonblank options');expect(book).toEqual(empty);
  });
  it('returns the saved operation receipt without duplicating rows, but rejects reuse with changed data',()=>{
    const book=syntheticConverterBook(),review=request(book),first=prepareStandaloneImport(book,review);
    const retry=prepareStandaloneImport(first.book,review,[first.receipt]);
    expect(retry.alreadyApplied).toBe(true);expect(retry.book).toEqual(first.book);expect(retry.receipt).toEqual(first.receipt);
    const edited=clone(review);edited.rows[0].calories='101';
    expect(()=>prepareStandaloneImport(first.book,edited,[first.receipt])).toThrow('already applied with different values');
    const tracked=clone(review);tracked.parsed.batch='captured-batch';
    expect(()=>prepareStandaloneImport(first.book,tracked,[first.receipt])).toThrow('tracked responses cannot be added as untracked new rows');
  });
  it('rejects saved receipt values that disagree with the actual reviewed nutrition or Ingredient Type',()=>{
    const book=syntheticConverterBook(),receipt=prepareStandaloneImport(book,request(book,'ingredients')).receipt;
    expect(()=>validateStandaloneReceipt(receipt)).not.toThrow();
    const nutrition=clone(receipt);nutrition.entries[0].values.protein='0';
    expect(()=>validateStandaloneReceipt(nutrition)).toThrow('do not match');
    const type=clone(receipt);type.entries[0].type='Packaged';
    expect(()=>validateStandaloneReceipt(type)).toThrow('do not match');
  });
  it.each(['2023-02-29','2023-03-32','2023-3-16','', 'not a date'])('rejects invalid Master calendar %j before writing any rows',date=>{
    const book=syntheticConverterBook(),before=clone(book),review=request(book);review.date=date;
    expect(()=>prepareStandaloneImport(book,review)).toThrow('valid calendar');expect(book).toEqual(before);
  });
  it('rejects all Batch/Item-bearing results, including an Item ID column deliberately unmapped as extra',()=>{
    const book=syntheticConverterBook();
    for(const mode of ['batch','row','unmapped','batch-alias','item-alias','blank-item-alias']){
      const review=request(book);
      if(mode==='batch')review.parsed.batch='captured-batch';
      else if(mode==='row')review.rows[0].id='I00001';
      else{review.parsed.headers.push(mode==='batch-alias'?'Batch_ID':mode==='item-alias'?'Item-ID':'Item ID');review.parsed.mapping.push('extra');review.parsed.rows.forEach(row=>row.push(mode==='blank-item-alias'?'':'I00001'));}
      expect(()=>prepareStandaloneImport(book,review)).toThrow('tracked responses cannot be added as untracked new rows');
    }
  });
  it.each(['','-1','1g','Infinity'])('rejects invalid nutrient %j even if other rows are valid',value=>{
    const book=syntheticConverterBook(),before=clone(book),review=request(book);review.rows[1].sodium=value;
    expect(()=>prepareStandaloneImport(book,review)).toThrow();expect(book).toEqual(before);
  });
  it('rejects removed or remapped destinations, missing quantity columns and unknown/removed Type choices without partial output',()=>{
    const book=syntheticConverterBook(),review=request(book,'ingredients'),before=clone(book);
    review.types[1]='Invented';expect(()=>prepareStandaloneImport(book,review)).toThrow('existing Type');
    review.types[1]='Packaged';book.sheets[1].validations=[];expect(()=>prepareStandaloneImport(book,review)).toThrow('Restore the Ingredients Type dropdown');
    const master=request(before);master.target.fields.food='removed';expect(()=>prepareStandaloneImport(before,master)).toThrow('mapping changed');
    const deleted=clone(before);deleted.tables=deleted.tables.filter(table=>table.id!==master.target.table);expect(()=>prepareStandaloneImport(deleted,master)).toThrow();
    const missing=clone(before);delete missing.sheets[0].mealLog!.fields.weight;missing.tables[0].columns.find(column=>column.name==='Grams')!.name='Unmapped grams';
    const updated=request(missing);expect(()=>prepareStandaloneImport(missing,updated)).toThrow('weight field');
  });
  it('retains a captured Ingredients destination when initialization only adds Notes and Raw fields',()=>{
    const book=syntheticConverterBook(),raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Grams,Amount,Unit\nSnack A,90,2,3,14,1,80,30,1,each\nSnack B,20,1,1,2,0,10,9,0.5,each';
    const review=request(book,'ingredients',raw),captured=clone(review);
    expect(review.target.fields.notes).toBeUndefined();
    expect(review.target.fields.raw).toBeUndefined();
    ensureIngredientFields(book);
    const before=clone(book),result=prepareStandaloneImport(book,review);
    expect(review).toEqual(captured);
    expect(book).toEqual(before);
    expect(result.receipt.review).toEqual(captured);
    expect(result.receipt.entries[1].values).toMatchObject({food:'Snack B',weight:'9',amount:'0.5',unit:'each',calories:'20',protein:'1',fat:'1',carbs:'2',sugar:'0',sodium:'10'});
    validateBook(result.book);validateStandaloneReceipt(result.receipt);
    expect(prepareStandaloneImport(result.book,review,[result.receipt]).alreadyApplied).toBe(true);
    expect(applyUndo(result.book,structuralUndo(before,result.book)).book).toEqual(before);
  });
  it.each(['protein','amount','type','notes','raw'] as const)('still rejects a changed captured %s binding after metadata initialization',field=>{
    const book=syntheticConverterBook();
    ensureIngredientFields(book);
    const review=request(book,'ingredients'),before=clone(book);
    review.target.fields[field]=review.target.fields.food;
    expect(()=>nutritionTableDestination(book,review.target)).toThrow('mapping changed');
    expect(book).toEqual(before);
  });
  it('never promotes unknown or partially missing nutrition to zero, while storing an explicit zero as a real returned value',()=>{
    const book=syntheticConverterBook(),before=clone(book),review=request(book);
    review.rows[0].protein='';
    expect(()=>prepareStandaloneImport(book,review)).toThrow('blank is not zero');
    expect(book).toEqual(before);
    review.rows[0].protein='0';
    const result=prepareStandaloneImport(book,review),entry=result.receipt.entries[0],column=result.book.tables[0].columns.find(column=>column.id===review.target.fields.protein)!;
    expect(entry.values.protein).toBe('0');
    expect(scalar(new Engine(result.book).cell(review.target.sheet,entry.target.row,column.column))).toBe(0);
  });
  it('keeps unsupplied quantities blank instead of inheriting calculated zeroes or quantities from the destination template',()=>{
    const book=syntheticConverterBook(),review=request(book);review.date='2023-03-15';
    for(const field of ['weight','amount','unit'] as const){
      review.rows.forEach(row=>{row[field]='';});
      const column=book.tables[0].columns.find(column=>column.id===review.target.fields[field])!;column.formulaDefault='=0';
    }
    const result=prepareStandaloneImport(book,review),engine=new Engine(result.book);
    for(const entry of result.receipt.entries)for(const field of ['weight','amount','unit'] as const){
      const column=result.book.tables[0].columns.find(column=>column.id===review.target.fields[field])!,cell=result.book.sheets[0].cells[entry.target.row+':'+column.column];
      expect([null,'']).toContain(scalar(engine.cell(review.target.sheet,entry.target.row,column.column)));expect(cell.formula).toBeUndefined();
    }
  });
  it('writes formula-looking dish names and unit text as literal text, never executable formulas',()=>{
    const book=syntheticConverterBook(),review=request(book);review.rows[0].name='=1+1';review.rows[0].amount='2';review.rows[0].unit='=SUM(A1)';
    const result=prepareStandaloneImport(book,review),entry=result.receipt.entries[0],sheet=result.book.sheets[0],table=result.book.tables[0],engine=new Engine(result.book);
    for(const [field,expected]of [['food','=1+1'],['unit','=SUM(A1)']] as const){
      const column=table.columns.find(column=>column.id===review.target.fields[field])!;
      expect(scalar(engine.cell(sheet.id,entry.target.row,column.column))).toBe(expected);expect(sheet.cells[entry.target.row+':'+column.column].formula).toBeUndefined();
    }
  });
  it('persists nested standalone review without replacing tracked content; rejects corrupted nested states and receipts',()=>{
    const state=newConverterState('tracked-batch'),review=request(syntheticConverterBook());
    state.raw='Keep tracked paste';state.choices={I1:{overwrite:true}};
    state.standalone={...review,schema:1,status:'editing',processedRaw:review.raw};state.mode='untracked';
    const roundtrip=JSON.parse(JSON.stringify(state));validateConverterState(roundtrip);
    expect(roundtrip.raw).toBe('Keep tracked paste');expect(roundtrip.choices).toEqual(state.choices);
    expect(()=>validateStandaloneState({...state.standalone,types:[null]})).toThrow();
    expect(()=>validateConverterState({...roundtrip,standalone:{...roundtrip.standalone,target:{...review.target,fields:{food:42}}}})).toThrow();
    const book=syntheticConverterBook(),receipt=prepareStandaloneImport(book,request(book)).receipt;receipt.entries[0].target.row=receipt.entries[1].target.row;
    expect(()=>validateStandaloneReceipt(receipt)).toThrow();
  });
  it('retains the independent reviewed paste through a new tracked batch without sharing mutable state',()=>{
    const review=request(syntheticConverterBook()),standalone={...review,schema:1 as const,status:'editing' as const,processedRaw:review.raw};
    const next=newConverterState('new-tracked-batch',standalone);
    validateConverterState(next);
    expect(next.batch).toBe('new-tracked-batch');expect(next.raw).toBe('');
    expect(next.standalone).toEqual(standalone);
    next.standalone!.rows[0].name='Changed in the next batch';
    expect(standalone.rows[0].name).toBe('Soup (vegetables)');
  });
  it('validates durable Add receipts through workbook save/load validation and rejects duplicates or changed nutrition',()=>{
    const source=syntheticConverterBook(),result=prepareStandaloneImport(source,request(source));
    result.book.foodCapture!.nutritionImports=[result.receipt];
    const restored=JSON.parse(JSON.stringify(result.book)) as Workbook;
    expect(()=>validateBook(restored)).not.toThrow();
    expect(prepareStandaloneImport(restored,result.receipt.review,restored.foodCapture!.nutritionImports).alreadyApplied).toBe(true);
    const invalid=clone(restored);invalid.foodCapture!.nutritionImports![0].entries[0].values.calories='0';
    expect(()=>validateBook(invalid)).toThrow('do not match');
    restored.foodCapture!.nutritionImports!.push({...clone(result.receipt),id:'duplicate-operation'});
    expect(()=>validateBook(restored)).toThrow('Duplicate standalone Add receipt');
  });
});
