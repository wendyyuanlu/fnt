import {describe,it,expect} from 'vitest';
import {ingredientLinksFixture} from './ingredient-links-fixture';
import {ingredientConsumptionCalculations} from '../src/ingredient-calculation';
import {meals,relationshipState,validateIngredientRelationships} from '../src/ingredient-relationships';
import {saveIngredientLinks,refreshIngredientLinks,breakEditedIngredientLinks,unlinkIngredients,ingredientLinkCandidates} from '../src/ingredient-links';
import {saveMealIngredient,refreshMealIngredients,unlinkMealIngredient,mealIngredientTotals} from '../src/meal-ingredient';
import {compile,displayFormula,Engine,scalar} from '../src/formula';
import {deleteRows,getCell,key,renameColumn,setInput} from '../src/model';
import {validateBook} from '../src/storage';
import {capturePatch,applyUndo} from '../src/undo-history';
import {prepareCellTextCheckpoint} from '../src/cell-text-checkpoint';

describe('actual product ingredient relationships',()=>{
  it.each(['base','target','both'])('links named manual %s rows and retains their units and quantities on unlink',manual=>{
    const book=ingredientLinksFixture(),c=meals(book),[,base,row]=c.table.rows;
    for(const target of manual==='both'?[base,row]:[manual==='base'?base:row])
      c.sheet.cells[key(target,c.target.get('food')!)]={value:'Invented manual ingredient'};
    setInput(book,c.sheet,row,c.target.get('amount')!,'2');
    setInput(book,c.sheet,row,c.target.get('unit')!,'tbsp');
    saveIngredientLinks(book,base,[{base,row,ratio:.5}]);
    setInput(book,c.sheet,base,c.target.get('weight')!,'200');refreshIngredientLinks(book);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('weight')!))).toBe(100);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('amount')!))).toBe(4);
    unlinkIngredients(book,[row]);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('weight')!))).toBe(100);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('amount')!))).toBe(4);
    expect(getCell(c.sheet,row,c.target.get('unit')!).value).toBe('tbsp');
    validateBook(book);
  });
  it.each([false,true])('scales manual formula grams without requiring an Ingredients binding (deferred=%s)',deferred=>{
    const book=ingredientLinksFixture(),c=meals(book),[,base,row]=c.table.rows;
    c.sheet.cells[key(row,c.target.get('food')!)]={value:'Invented manual formula'};
    setInput(book,c.sheet,row,c.target.get('amount')!,'2');
    setInput(book,c.sheet,row,c.target.get('weight')!,deferred?'':'=25*2');
    saveIngredientLinks(book,base,[{base,row,...(deferred?{}:{ratio:.5})}]);
    if(deferred){setInput(book,c.sheet,row,c.target.get('weight')!,'=25*2');refreshIngredientLinks(book);}
    expect(book.ingredientRelationships!.ingredientLinks[0].quantity?.converted).toBe(false);
    setInput(book,c.sheet,base,c.target.get('weight')!,'200');refreshIngredientLinks(book);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('weight')!))).toBe(100);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('amount')!))).toBe(4);
  });
  it('excludes blank manual rows and meal headers from the picker',()=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal,base,row,third]=c.table.rows;
    c.sheet.cells[key(row,c.target.get('food')!)]={value:'  '};
    c.sheet.cells[key(third,c.target.get('food')!)]={value:'Invented manual'};
    expect(ingredientLinkCandidates(book,[base])).toEqual([base,third]);
    expect(ingredientLinkCandidates(book,[meal,row])).toEqual([]);
  });
  it.each(['target','base','both'])('deletes the linked %s through the native row operation, preserving surviving values and Undo/Redo',deleted=>{
    const book=ingredientLinksFixture(),c=meals(book),[,base,row,third,,outside]=c.table.rows;
    setInput(book,c.sheet,row,c.target.get('amount')!,'2');
    saveIngredientLinks(book,base,[{base,row,ratio:.5}]);
    saveIngredientLinks(book,third,[{base:third,row:outside,ratio:.25}],[third,outside]);
    getCell(c.sheet,row,c.target.get('weight')!).note='Preserve note';
    const before=structuredClone(book),patch=capturePatch(book,[['ingredientRelationships'],['sheets'],['tables']]);
    deleteRows(book,c.sheet,deleted==='both'?[base,row]:[deleted==='base'?base:row]);
    breakEditedIngredientLinks(before,book);refreshIngredientLinks(book,before);refreshMealIngredients(book,before);
    expect(book.ingredientRelationships!.ingredientLinks).toEqual(before.ingredientRelationships!.ingredientLinks.filter(link=>link.row===outside));
    if(deleted==='base'){
      expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('weight')!))).toBe(50);
      expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('amount')!))).toBe(2);
      expect(getCell(c.sheet,row,c.target.get('weight')!).note).toBe('Preserve note');
      expect(getCell(c.sheet,row,c.target.get('weight')!).formula).toBeUndefined();
    }
    validateBook(book);
    const saved=JSON.parse(JSON.stringify(book)) as typeof book;validateBook(saved);refreshIngredientLinks(saved);
    const undo=applyUndo(book,patch);expect(undo.book).toEqual(before);
    expect(applyUndo(undo.book,undo.inverse).book).toEqual(book);
  });
  it('freezes native converted Amount when its base is deleted while retaining the conversion formula',()=>{
    const book=ingredientLinksFixture(),c=meals(book),[,base,row]=c.table.rows;
    setInput(book,c.sheet,row,c.target.get('amount')!,'50');
    const binding=getCell(c.sheet,row,c.target.get('food')!).binding!;
    const formula=ingredientConsumptionCalculations({sheet:c.sheet.id,row,fields:c.target},{sheet:c.source.id,row:binding.row,fields:c.origin}).weight;
    getCell(c.sheet,row,c.target.get('weight')!).formula=formula;delete getCell(c.sheet,row,c.target.get('weight')!).value;
    saveIngredientLinks(book,base,[{base,row,ratio:.5}]);
    const before=structuredClone(book);
    deleteRows(book,c.sheet,[base]);breakEditedIngredientLinks(before,book);refreshIngredientLinks(book,before);
    expect(book.ingredientRelationships!.ingredientLinks).toEqual([]);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('amount')!))).toBe(50);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('weight')!))).toBe(50);
    expect(getCell(c.sheet,row,c.target.get('weight')!).formula).toEqual(formula);
  });
  it('preserves the producer Type mapping and all links through relationship validation',()=>{
    const book=ingredientLinksFixture(12,true),c=meals(book),[meal,base,row]=c.table.rows;
    const type=c.ingredients.columns.find(column=>column.name==='Type')!;
    saveIngredientLinks(book,base,[{base,row,ratio:.5}]);
    saveMealIngredient(book,meal,'Invented typed prepared soup',500);
    const state=structuredClone(book.ingredientRelationships);
    expect(state?.origin).toHaveProperty('type',type.id);
    renameColumn(book,c.ingredients,type.id,'Custom category');
    validateBook(book);validateIngredientRelationships(book.ingredientRelationships);
    expect(book.ingredientRelationships).toEqual(state);
  });
  it.each([
    {side:'origin' as const,field:'type',column:'Invalid id'},
    {side:'origin' as const,field:'unsupported',column:'valid.column'},
    {side:'target' as const,field:'type',column:'valid.column'},
  ])('rejects unsupported relationship field $side.$field or an invalid ID',({side,field,column})=>{
    const state=relationshipState(ingredientLinksFixture());
    Object.assign(state[side],{[field]:column});
    expect(()=>validateIngredientRelationships(state)).toThrow('Invalid ingredient relationship mapping.');
  });
  it('keeps a single picker selection in sheet order and scopes multiple selections to their recipe',()=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal,base,row,third,,outside]=c.table.rows;
    expect(ingredientLinkCandidates(book,[row])).toEqual([base,row,third]);
    expect(ingredientLinkCandidates(book,[row,base])).toEqual([row,base,third]);
    expect(ingredientLinkCandidates(book,[row,outside])).toEqual([row,outside,base,third]);
    expect(ingredientLinkCandidates(book,[meal])).toEqual([]);
  });
  it('links unresolved grams and resolves their ratio later without inventing values',()=>{
    const book=ingredientLinksFixture(),c=meals(book),[,base,row]=c.table.rows;
    setInput(book,c.sheet,row,c.target.get('weight')!,'');
    saveIngredientLinks(book,base,[{base,row}]);
    expect(book.ingredientRelationships!.ingredientLinks[0].ratio).toBeUndefined();
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('weight')!))).toBeNull();
    setInput(book,c.sheet,row,c.target.get('weight')!,'50');refreshIngredientLinks(book);
    expect(book.ingredientRelationships!.ingredientLinks[0].ratio).toBe(.5);
    setInput(book,c.sheet,base,c.target.get('weight')!,'200');refreshIngredientLinks(book);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('weight')!))).toBe(100);
    validateBook(book);
  });
  it.each(['weight','amount'])('automatically unlinks a manual %s edit and preserves the other quantity',field=>{
    const book=ingredientLinksFixture(),c=meals(book),[,base,row]=c.table.rows;
    setInput(book,c.sheet,row,c.target.get('amount')!,'2');
    saveIngredientLinks(book,base,[{base,row,ratio:.5}]);
    const before=structuredClone(book);
    setInput(book,c.sheet,row,c.target.get(field)!,'7');breakEditedIngredientLinks(before,book);refreshIngredientLinks(book,before);
    expect(book.ingredientRelationships!.ingredientLinks).toEqual([]);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get(field)!))).toBe(7);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get(field==='weight'?'amount':'weight')!))).toBe(field==='weight'?2:50);
  });
  it('rejects cycles while permitting unresolved links to be unlinked',()=>{
    const book=ingredientLinksFixture(),c=meals(book),[,base,row]=c.table.rows;
    c.sheet.cells[key(row,c.target.get('weight')!)].note='Keep the amount note';
    saveIngredientLinks(book,base,[{base,row,ratio:.5}]);
    expect(()=>saveIngredientLinks(book,row,[{base:row,row:base,ratio:2}])).toThrow('circular');
    unlinkIngredients(book,[row]);
    expect(book.ingredientRelationships!.ingredientLinks).toEqual([]);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('weight')!))).toBe(50);
    expect(getCell(c.sheet,row,c.target.get('weight')!).note).toBe('Keep the amount note');
  });
  it.each(['base','linked'])('updates relationships at an intermediate %s text-history checkpoint',target=>{
    const book=ingredientLinksFixture(),c=meals(book),[,base,row]=c.table.rows,column=c.target.get('weight')!;
    saveIngredientLinks(book,base,[{base,row,ratio:.5}]);
    const value=target==='base'?'200':'37';
    const result=prepareCellTextCheckpoint(book,{book:book.id,sheet:c.sheet.id,row:target==='base'?base:row,column,editor:'formula'},
      {value,start:value.length,end:value.length,direction:'none',literal:false});
    expect(result.kind).toBe('accepted');
    if(result.kind!=='accepted')throw Error('The ingredient checkpoint was unexpectedly refused.');
    expect(result.book.ingredientRelationships!.ingredientLinks).toHaveLength(target==='base'?1:0);
    expect(scalar(new Engine(result.book).cell(c.sheet.id,row,column))).toBe(target==='base'?100:37);
    expect(book.ingredientRelationships!.ingredientLinks).toHaveLength(1);
    expect(scalar(new Engine(book).cell(c.sheet.id,row,column))).toBe(50);
  });
  it('creates live whole-meal nutrition, persists stable table identity and freezes nutrition on unlink',()=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal,base]=c.table.rows;
    const expected=mealIngredientTotals(book,meal),ingredient=saveMealIngredient(book,meal,'Invented prepared soup',500);
    const read=()=>scalar(new Engine(book).cell(c.source.id,ingredient,c.origin.get('calories')!));
    expect(read()).toBe(expected.get('calories'));
    c.table.name='Renamed meals';c.ingredients.name='Renamed ingredients';
    setInput(book,c.sheet,base,c.target.get('weight')!,'200');refreshMealIngredients(book);
    expect(read()).toBe(expected.get('calories')!+100);
    validateBook(book);validateIngredientRelationships(book.ingredientRelationships);
    const current=read();unlinkMealIngredient(book,ingredient);
    setInput(book,c.sheet,base,c.target.get('weight')!,'300');
    expect(read()).toBe(current);expect(getCell(c.source,ingredient,c.origin.get('calories')!).formula).toBeUndefined();
  });
  it.each([true,false])('keeps signed adjustments live through creation, reload and source edits (native=%s)',native=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal,,adjustment]=c.table.rows;
    if(!native)setInput(book,c.sheet,meal,c.table.columns.find(column=>column.name==='isMeal')!.column,'FALSE');
    for(const [field,value]of [['calories','-5'],['protein','-.2'],['fat','-.1']])
      setInput(book,c.sheet,adjustment,c.target.get(field)!,value);
    const expected=mealIngredientTotals(book,meal),ingredient=saveMealIngredient(book,meal,'Invented adjusted soup',500);
    const reopened=JSON.parse(JSON.stringify(book)) as typeof book,context=meals(reopened);
    validateBook(reopened);refreshMealIngredients(reopened);
    const read=(field:string)=>scalar(new Engine(reopened).cell(context.source.id,ingredient,context.origin.get(field)!));
    for(const field of ['calories','protein','fat'] as const)expect(read(field)).toBeCloseTo(expected.get(field)!);
    expect(reopened.ingredientRelationships!.mealIngredients).toEqual([{meal,ingredient}]);
    setInput(reopened,context.sheet,adjustment,context.target.get('calories')!,'-10');refreshMealIngredients(reopened);
    expect(read('calories')).toBeCloseTo(expected.get('calories')!-5);
    setInput(reopened,context.sheet,adjustment,context.target.get('calories')!,'-10000');refreshMealIngredients(reopened);
    expect(read('calories')).toMatchObject({error:'#REF!'});
    setInput(reopened,context.sheet,adjustment,context.target.get('calories')!,'-5');refreshMealIngredients(reopened);
    expect(read('calories')).toBeCloseTo(expected.get('calories')!);
    validateBook(reopened);
  });
  it.each([true,false])('accepts zero totals and refuses negative whole-meal totals atomically (native=%s)',native=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal,...members]=c.table.rows;
    if(!native)setInput(book,c.sheet,meal,c.table.columns.find(column=>column.name==='isMeal')!.column,'FALSE');
    for(const row of members.slice(0,3))setInput(book,c.sheet,row,c.target.get('calories')!,'0');
    expect(mealIngredientTotals(book,meal).get('calories')).toBe(0);
    const ingredient=saveMealIngredient(book,meal,'Invented zero energy broth',500);
    expect(scalar(new Engine(book).cell(c.source.id,ingredient,c.origin.get('calories')!))).toBe(0);
    setInput(book,c.sheet,members[0],c.target.get('calories')!,'-1');
    const before=structuredClone(book);
    expect(()=>saveMealIngredient(book,meal,'Invalid negative broth',500)).toThrow('source meal');
    expect(book).toEqual(before);
  });
  it.each(['','Text','=1/0','=SUM(1E308,1E308)'])('refuses missing, invalid or nonfinite adjustment %s and keeps live errors explicit',value=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal,,adjustment]=c.table.rows;
    const ingredient=saveMealIngredient(book,meal,'Invented tested soup',500);
    setInput(book,c.sheet,adjustment,c.target.get('calories')!,value);
    const before=structuredClone(book);
    expect(()=>saveMealIngredient(book,meal,'Invalid soup',500)).toThrow('source meal');
    expect(book).toEqual(before);
    refreshMealIngredients(book);
    expect(scalar(new Engine(book).cell(c.source.id,ingredient,c.origin.get('calories')!))).toMatchObject({error:'#REF!'});
  });
  it('refuses an overflowing authoritative native total before creating a linked ingredient',()=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal]=c.table.rows;
    setInput(book,c.sheet,meal,c.target.get('calories')!,String(Number.MAX_VALUE));
    const before=structuredClone(book);
    expect(()=>saveMealIngredient(book,meal,'Invalid overflowing soup',500)).toThrow('total');
    expect(book).toEqual(before);
  });
  it('preserves amount links and meal-derived ingredient creation across native Undo and Redo',()=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal,base,row]=c.table.rows,before=capturePatch(book,[['ingredientRelationships'],['sheets'],['tables']]);
    saveIngredientLinks(book,base,[{base,row,ratio:.5}]);
    const ingredient=saveMealIngredient(book,meal,'Invented prepared soup',500),saved=structuredClone(book);
    const undo=applyUndo(book,before);expect(undo.book.ingredientRelationships).toBeUndefined();
    expect(meals(undo.book).ingredients.rows).not.toContain(ingredient);
    const redo=applyUndo(undo.book,undo.inverse);expect(redo.book).toEqual(saved);validateBook(redo.book);
  });
  it('preserves the source meal when its linked nutrient formula is displayed and reentered in Ingredients',()=>{
    const book=ingredientLinksFixture(),c=meals(book),ingredient=saveMealIngredient(book,c.table.rows[0],'Invented prepared soup',500),column=c.origin.get('calories')!;
    const value=scalar(new Engine(book).cell(c.source.id,ingredient,column)),cell=getCell(c.source,ingredient,column);
    if(!cell.formula)throw Error('Missing native linked nutrient formula.');
    const text=displayFormula(cell.formula,book);
    expect(text).toContain("'Meals'!");
    cell.formula=compile(text,book,c.source.id,ingredient,column);
    expect(scalar(new Engine(book).cell(c.source.id,ingredient,column))).toBe(value);
  });
  it('refuses meal cycles and keeps missing source nutrition explicit',()=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal,base]=c.table.rows;
    const ingredient=saveMealIngredient(book,meal,'Invented prepared soup',500);
    c.sheet.cells[key(base,c.target.get('food')!) ]={binding:{table:c.ingredients.id,row:ingredient,column:c.ingredients.columns[0].id}};
    expect(()=>refreshMealIngredients(book)).toThrow('own linked ingredient');
    c.sheet.cells[key(base,c.target.get('food')!) ]={value:'Manual'};
    c.sheet.cells[key(base,c.target.get('calories')!) ]={value:null};
    refreshMealIngredients(book);
    expect(scalar(new Engine(book).cell(c.source.id,ingredient,c.origin.get('calories')!))).toMatchObject({error:'#REF!'});
  });
  it.each(['','0','-1','=1/0'])('keeps invalid live recipe Portions %s explicit and recovers without unlinking',value=>{
    const book=ingredientLinksFixture(),c=meals(book),[meal]=c.table.rows;
    const expected=mealIngredientTotals(book,meal),ingredient=saveMealIngredient(book,meal,'Invented prepared soup',500);
    const portions=c.table.columns.find(column=>column.name==='Portions')!.column;
    setInput(book,c.sheet,meal,portions,value);refreshMealIngredients(book);
    for(const field of ['calories','protein','fat','carbs','sugar','sodium'])
      expect(scalar(new Engine(book).cell(c.source.id,ingredient,c.origin.get(field)!))).toMatchObject({error:'#REF!'});
    setInput(book,c.sheet,meal,portions,'2');refreshMealIngredients(book);
    expect(scalar(new Engine(book).cell(c.source.id,ingredient,c.origin.get('calories')!))).toBe(expected.get('calories'));
    expect(book.ingredientRelationships!.mealIngredients).toEqual([{meal,ingredient}]);
  });
});
