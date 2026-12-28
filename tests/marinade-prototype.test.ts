import {describe,it,expect} from 'vitest';
import {applyMarinade,captureMarinadeClipboard,chooseSeasoningSource,createMarinadeDemo,freezeMarinade,initializeMealHeader,linkFor,marinadeSodium,meals,measured,normalizeMarinadeEdit,pasteMarinadeClipboard,presets,recipePresets,removeMarinade,upgradeMarinadeGroups} from '../prototypes/marinade/site/src/marinade';
import {managerSheetId,originalFormulas,readManagerSheet,savePresets,writeManagerSheet} from '../prototypes/marinade/site/src/marinade-presets';
import {Engine,scalar} from '../prototypes/marinade/site/src/formula';
import {addRow,clone,deleteRows,getCell,isFault,key,setInput,translateCell} from '../prototypes/marinade/site/src/model';
import {validateBook} from '../prototypes/marinade/site/src/storage';
import {applyUndo,structuralUndo} from '../prototypes/marinade/site/src/undo-history';
import {writeGridBinding} from '../prototypes/marinade/site/src/reference-grid';
import {mealIngredientSource,mealIngredientTotals,refreshMealIngredients,saveMealIngredient,selectedMealIngredient,unlinkMealIngredient} from '../prototypes/marinade/site/src/meal-ingredient';
import {addMealPlan,mealPlanIngredients,mealPlanRecipes} from '../prototypes/marinade/site/src/meal-plan';
import {addMakerField,addMakerIngredient,duplicateMakerRecipe,evaluateMaker,initializeMakerFields,ingredientConversion,makerFromPreset,makerMeasurementGrams,makerNotes,makerWeightGrams,moveMakerItem,newPiece,newMakerField,parseMakerAmount,referencePieces,reorderMakerField,reorderMakerIngredient,setMakerMeasureUnit,setMakerRounding,validateMakerState,createMakerState,type RecipeResult} from '../prototypes/marinade/site/src/recipe-maker';
import {displayFraction} from '../prototypes/marinade/site/src/quantity';

const setup=()=>{
  const book=createMarinadeDemo(),c=meals(book),parent=c.table.rows[0];
  const value=(row:string,field='weight')=>scalar(new Engine(book).cell(c.sheet.id,row,c.target.get(field)!));
  const weight=(n:number)=>setInput(book,c.sheet,parent,c.target.get('weight')!,String(n));
  return{book,c,parent,value,weight};
};
describe('recipe-maker formula pieces',()=>{
  const result=(values:ReturnType<typeof evaluateMaker>,id:string):RecipeResult=>{
    const value=values.get(id);if(!value||value instanceof Error)throw value??Error('Missing result');return value;
  };
  it('parses combined amounts and units including mixed fractions, zero and malformed input',()=>{
    expect(parseMakerAmount('1 1/4 tsp')).toEqual({amount:1.25,unit:'tsp'});
    expect(parseMakerAmount(' 1 1/2 tsp ')).toEqual({amount:1.5,unit:'tsp'});
    expect(parseMakerAmount('0 lb')).toEqual({amount:0,unit:'lb'});
    expect(parseMakerAmount('0.21 tsp')).toEqual({amount:0.21,unit:'tsp'});
    expect(parseMakerAmount('23lb')).toEqual({amount:23,unit:'lb'});
    expect(parseMakerAmount('15g')).toEqual({amount:15,unit:'g'});
    expect(parseMakerAmount('1 1/4tsp')).toEqual({amount:1.25,unit:'tsp'});
    expect(parseMakerAmount('1e-3g')).toEqual({amount:0.001,unit:'g'});
    expect(parseMakerAmount('1%')).toEqual({amount:1,unit:'%'});
    expect(parseMakerAmount('1/2%')).toEqual({amount:0.5,unit:'%'});
    expect(()=>parseMakerAmount('2')).toThrow('a unit');
    expect(()=>parseMakerAmount('1/0 tsp')).toThrow('divide by zero');
    expect(()=>parseMakerAmount('-1 g')).toThrow('zero or more');
  });
  it('adds amount fields without adding local rounding controls',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]),row=recipe.ingredients[0];
    initializeMakerFields(row);row.fields=[];
    addMakerField(row,'measurement');addMakerField(row,'measurement');
    expect(row.fields.filter(field=>field.kind==='measurement-round')).toHaveLength(0);
    addMakerField(row,'weight');
    addMakerField(row,'weight');
    expect(row.fields.filter(field=>field.kind==='gram-round')).toHaveLength(0);
  });
  it('applies global rounding to all ingredient formulas and inline measurement conversions',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]);
    recipe.ingredients.forEach(initializeMakerFields);
    const salt=recipe.ingredients[0],ginger=recipe.ingredients.find(row=>row.name==='Ginger')!;
    recipe.rounding={measurement:'2',grams:'1'};
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(3.4);
    expect(result(evaluateMaker(book,recipe),ginger.id).grams).toBe(10.6);
    expect(makerMeasurementGrams(book,recipe,salt,'0.42 tsp')).toBe(2.5);
    recipe.rounding.grams='';
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(3.42);
    expect(makerMeasurementGrams(book,recipe,salt,'0.42 tsp')).toBe(2.52);
    recipe.rounding.measurement='';
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBeCloseTo(615/454*.42*6,10);
    expect(makerMeasurementGrams(book,recipe,salt,'1 1/4 tsp')).toBe(7.5);
    recipe.rounding={measurement:'0',grams:'0'};
    expect(makerMeasurementGrams(book,recipe,salt,'0.42 tsp')).toBe(0);
    recipe.rounding.grams='1.5';
    expect(evaluateMaker(book,recipe).get(salt.id)).toMatchObject({message:expect.stringContaining('integer')});
    expect(()=>makerMeasurementGrams(book,recipe,salt,'1 tsp')).toThrow('integer');
  });
  it('reorders whole ingredients without changing their fields or calculated quantities',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]);
    recipe.ingredients.forEach(initializeMakerFields);
    const original=clone(recipe.ingredients),before=evaluateMaker(book,recipe),salt=recipe.ingredients[0],pepper=recipe.ingredients[1];
    reorderMakerIngredient(recipe,pepper.id,salt.id,false);
    expect(recipe.ingredients[0]).toBe(pepper);
    reorderMakerIngredient(recipe,pepper.id,salt.id,true);
    expect(recipe.ingredients).toEqual(original);
    for(const row of recipe.ingredients)expect(result(evaluateMaker(book,recipe),row.id).grams).toBe(result(before,row.id).grams);
    expect(()=>reorderMakerIngredient(recipe,pepper.id,'missing',false)).toThrow('no longer exists');
  });
  it('keeps optional multiline notes out of calculations and preserves them in recipe copies',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]),salt=recipe.ingredients[0];
    initializeMakerFields(salt);
    const before=result(evaluateMaker(book,recipe),salt.id),note=addMakerField(salt,'notes');
    expect(makerNotes(salt)).toBe('');
    note.value='  \n ';expect(makerNotes(salt)).toBe('');
    note.value='Coat evenly.\nRest for 10 minutes.';
    const second=addMakerField(salt,'notes');second.value='  Serve warm. ';
    expect(makerNotes(salt)).toBe('Coat evenly.\nRest for 10 minutes.\nServe warm.');
    expect(result(evaluateMaker(book,recipe),salt.id)).toEqual(before);
    const copy=duplicateMakerRecipe(recipe);
    expect(makerNotes(copy.ingredients[0])).toBe(makerNotes(salt));
    expect(copy.ingredients[0].fields!.find(field=>field.kind==='notes')!.id).not.toBe(note.id);
    copy.ingredients[0].fields!.find(field=>field.kind==='notes')!.value='Changed copy';
    expect(note.value).toBe('Coat evenly.\nRest for 10 minutes.');
    const state={schema:1,book:book.id,recipes:[recipe,copy],selected:recipe.id,ingredient:salt.id};
    expect(()=>validateMakerState(state)).not.toThrow();
  });
  it('inserts after the selected field and moves before or after destinations while preserving identities and values',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]),row=recipe.ingredients[0];
    initializeMakerFields(row);
    const original=row.fields!.map(field=>({...field})),measurement=row.fields![0],meat=row.fields![2];
    const added=addMakerField(row,'weight',measurement.id);added.value='0';
    expect(row.fields![1]).toBe(added);
    const before=result(evaluateMaker(book,recipe),row.id).grams;
    reorderMakerField(row,meat.id,measurement.id,false);
    expect(row.fields![0]).toBe(meat);
    expect(result(evaluateMaker(book,recipe),row.id).grams).toBe(before);
    reorderMakerField(row,meat.id,measurement.id,true);
    expect(row.fields![1]).toBe(meat);
    for(const field of original)expect(row.fields!.find(item=>item.id===field.id)).toEqual(field);
    expect(()=>addMakerField(row,'weight','missing')).toThrow('no longer exists');
    expect(()=>reorderMakerField(row,meat.id,'missing',true)).toThrow('no longer exists');
  });
  it('uses common fractions within the existing 0.001 tolerance and preserves caller decimal precision outside it',()=>{
    const decimal=(value:number)=>String(value);
    expect(displayFraction(0.500999999,undefined,decimal)).toBe('1/2');
    expect(displayFraction(0.501000001,undefined,decimal)).toBe('0.501000001');
    expect(displayFraction(0.81,undefined,decimal)).toBe('0.81');
    expect(displayFraction(1.875,undefined,decimal)).toBe('1 7/8');
    expect(displayFraction(2,undefined,decimal)).toBe('2');
    expect(displayFraction(0.81234567,undefined,decimal)).toBe('0.81234567');
  });
  it('preserves preset amounts when migrating to removable fields and validates duplicated drafts',()=>{
    const book=createMarinadeDemo();
    for(const preset of presets){
      const recipe=makerFromPreset(book,preset);recipe.ingredients.forEach(row=>row.enabled=true);
      const before=evaluateMaker(book,recipe);
      recipe.ingredients.forEach(initializeMakerFields);
      for(const row of recipe.ingredients)expect(result(evaluateMaker(book,recipe),row.id).grams).toBeCloseTo(result(before,row.id).grams,9);
      const copy=duplicateMakerRecipe(recipe);
      expect(()=>validateMakerState({schema:1,book:book.id,selected:recipe.id,ingredient:'',recipes:[recipe,copy]})).not.toThrow();
    }
  });
  it('calculates supported relationships and preserves retired percentage drafts with explicit calculation errors',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]),salt=recipe.ingredients[0];
    initializeMakerFields(salt);
    const fields=salt.fields!,measurement=fields.find(field=>field.kind==='measurement')!,meat=fields.find(field=>field.kind==='meat')!,relationship=fields.find(field=>field.kind==='relationship')!;
    salt.fields=fields.filter(field=>!field.kind.endsWith('-round'));
    measurement.value='0.21 tsp';meat.value='1 lb';recipe.meat='2';recipe.meatUnit='lb';
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBeCloseTo(2.52,9);
    relationship.value='per batch';
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBeCloseTo(1.26,9);
    const weight=newMakerField('weight');weight.value='2';salt.fields.push(weight);
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBeCloseTo(3.26,9);
    weight.value='0';expect(result(evaluateMaker(book,recipe),salt.id).grams).toBeCloseTo(1.26,9);
    weight.value='2 g';expect(evaluateMaker(book,recipe).get(salt.id)).toBeInstanceOf(Error);
    salt.fields=salt.fields.filter(field=>field!==weight);
    relationship.value='% of meat';measurement.value='1%';recipe.meat='490';recipe.meatUnit='g';
    expect(evaluateMaker(book,recipe).get(salt.id)).toMatchObject({message:expect.stringContaining('unavailable for now')});
    expect(()=>makerMeasurementGrams(book,recipe,salt,'1%')).toThrow('unavailable for now');
    expect(()=>validateMakerState({schema:1,book:book.id,selected:recipe.id,ingredient:'',recipes:[recipe]})).not.toThrow();
    relationship.value='per batch';
    expect(evaluateMaker(book,recipe).get(salt.id)).toMatchObject({message:expect.stringContaining('Percentage amounts are unavailable')});
    measurement.value='1 tsp';
    relationship.value='for';salt.fields=salt.fields.filter(field=>field!==meat);
    expect(evaluateMaker(book,recipe).get(salt.id)).toMatchObject({message:expect.stringContaining('Add a Meat weight')});
    salt.fields=salt.fields.filter(field=>field!==relationship);
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(6);
    measurement.value='1 unknown';expect(evaluateMaker(book,recipe).get(salt.id)).toBeInstanceOf(Error);
    salt.fields=[];expect(evaluateMaker(book,recipe).get(salt.id)).toMatchObject({message:expect.stringContaining('Add an Ingredient')});
  });
  it('defaults freeform meat weights to grams and converts compact mass units without using the ingredient serving weight',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]),salt=recipe.ingredients[0];
    initializeMakerFields(salt);
    recipe.meat='490';
    expect(makerWeightGrams(book,recipe.meat)).toBe(490);
    expect(makerWeightGrams(book,'490g')).toBe(490);
    expect(makerWeightGrams(book,'1LB')).toBeCloseTo(453.59237,5);
    expect(makerWeightGrams(book,'16oz')).toBeCloseTo(453.59237,5);
    expect(makerWeightGrams(book,'1/2kg')).toBe(500);
    expect(makerWeightGrams(book,'1e-3g')).toBe(.001);
    expect(()=>makerWeightGrams(book,'4tsp')).toThrow('not a weight unit');
    expect(()=>makerWeightGrams(book,'-1')).toThrow('zero or more');
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(2.7);
  });
  it('preserves independently rounded measurement previews for excluded ingredients without counting them',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]),pepper=recipe.ingredients[1];
    initializeMakerFields(pepper);recipe.meat='490g';recipe.rounding={measurement:'2',grams:'1'};
    expect(result(evaluateMaker(book,recipe),pepper.id)).toMatchObject({quantity:.23,grams:1.4,excluded:false});
    pepper.enabled=false;
    expect(result(evaluateMaker(book,recipe),pepper.id)).toMatchObject({grams:0,excluded:true});
    expect(result(evaluateMaker(book,recipe,true),pepper.id)).toMatchObject({quantity:.23,grams:1.4,excluded:true});
  });
  it('scales a one-pound reference against ounces or grams without treating 454g as an exact pound',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]),pepper=recipe.ingredients[1];
    const reference=referencePieces(pepper)!;
    reference.weight.operand.value='1';reference.reference.weightUnit='lb';
    setMakerRounding(pepper,'quantityRound','');setMakerRounding(pepper,'gramRound','');
    recipe.meat='16';recipe.meatUnit='oz';
    expect(result(evaluateMaker(book,recipe),pepper.id).grams).toBeCloseTo(1.26,10);
    recipe.meat='453.59237';recipe.meatUnit='g';
    expect(result(evaluateMaker(book,recipe),pepper.id).grams).toBeCloseTo(1.26,10);
    expect(makerWeightGrams(book,'1','lb')).toBe(453.59237);
    expect(()=>makerWeightGrams(book,'1','cup')).toThrow('weight unit');
    reference.weight.operand.value='0';
    expect(evaluateMaker(book,recipe).get(pepper.id)).toMatchObject({message:expect.stringContaining('greater than zero')});
  });
  it('keeps reference rounding editable and supports switching between grams and ingredient measurements',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]),salt=recipe.ingredients[0];
    setMakerRounding(salt,'quantityRound','');setMakerRounding(salt,'gramRound','');
    setMakerMeasureUnit(salt,'g');referencePieces(salt)!.amount.operand.value='2';
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBeCloseTo(615/454*2,10);
    setMakerMeasureUnit(salt,'tsp');
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBeCloseTo(615/454*2*6,10);
    setMakerRounding(salt,'quantityRound','0');
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(18);
    setMakerRounding(salt,'gramRound','1.5');
    expect(evaluateMaker(book,recipe).get(salt.id)).toMatchObject({message:expect.stringContaining('integer')});
    const copy=duplicateMakerRecipe(recipe),copiedSalt=copy.ingredients[0];
    expect(referencePieces(copiedSalt)?.amount.operand.value).toBe('2');
    expect(copiedSalt.reference?.weightPiece).not.toBe(salt.reference?.weightPiece);
  });
  it('identifies both original rounding fields for gram-based Air fryer ingredients',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[1]);
    for(const name of ['Ginger','Garlic','Water']){
      const row=recipe.ingredients.find(row=>row.name===name)!;
      expect(row.pieces.find(piece=>piece.id===row.reference?.quantityRound)?.operand.value).toBe('2');
      expect(row.pieces.find(piece=>piece.id===row.reference?.gramRound)?.operand.value).toBe('2');
      setMakerRounding(row,'quantityRound','');setMakerRounding(row,'gramRound','');
      expect(row.pieces.some(piece=>piece.operation==='round')).toBe(false);
    }
  });
  it('reproduces every captured recipe formula through native arithmetic and rounding',()=>{
    const book=createMarinadeDemo();
    for(const preset of presets)for(const weight of [454,615,926,930]){
      const recipe=makerFromPreset(book,preset);recipe.meat=String(weight);recipe.ingredients.forEach(row=>row.enabled=true);
      const values=evaluateMaker(book,recipe);
      for(const [index,row]of recipe.ingredients.entries()){
        expect(result(values,row.id).grams).toBeCloseTo(measured(preset.recipes[index],weight).grams,6);
      }
    }
  });
  it('reads current ingredient-specific serving conversions instead of cached recipe factors',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[0]),salt=recipe.ingredients[0],c=meals(book);
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(3.4);
    setInput(book,c.source,salt.source!.row,c.origin.get('weight')!,'7');
    expect(ingredientConversion(book,salt.source,'tsp').factor).toBe(7);
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(4);
    const soda=recipe.ingredients.find(row=>row.name==='Baking soda')!;
    salt.source=soda.source;
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(2.7);
    const garlic=recipe.ingredients.find(row=>row.name==='Egg white')!;
    expect(()=>ingredientConversion(book,garlic.source,'tsp')).toThrow('own measurement conversion');
  });
  it('adds, removes and reorders pieces with observable arithmetic effects and supports fractions and zero',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[0]),row=recipe.ingredients[0];
    row.unit='g';row.pieces=[newPiece('start','2/3'),newPiece('multiply','3'),newPiece('round','0')];
    expect(result(evaluateMaker(book,recipe),row.id).grams).toBe(2);
    moveMakerItem(row.pieces,row.pieces[2].id,-1,piece=>piece.id);
    expect(result(evaluateMaker(book,recipe),row.id).grams).toBe(3);
    row.pieces.splice(1,1);row.pieces.push(newPiece('multiply','0'));
    expect(result(evaluateMaker(book,recipe),row.id).grams).toBe(0);
    expect(addMakerIngredient(book,recipe).source).toBeDefined();
  });
  it('keeps ingredient references stable across reordering and recipe duplication',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[0]),salt=recipe.ingredients[0],pepper=recipe.ingredients[1];
    salt.unit='g';const start=newPiece('start');start.operand={kind:'grams',value:'',row:pepper.id};
    salt.pieces=[start,newPiece('multiply','1/2')];
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(1.7);
    moveMakerItem(recipe.ingredients,pepper.id,-1,row=>row.id);
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(1.7);
    const copy=duplicateMakerRecipe(recipe),copiedSalt=copy.ingredients.find(row=>row.name==='Salt')!;
    expect(result(evaluateMaker(book,copy),copiedSalt.id).grams).toBe(1.7);
    expect(copiedSalt.pieces[0].operand.row).not.toBe(pepper.id);
    recipe.ingredients=recipe.ingredients.filter(row=>row!==pepper);
    expect(evaluateMaker(book,recipe).get(salt.id)).toMatchObject({message:expect.stringContaining('referenced ingredient was removed')});
  });
  it('allows conditional multipliers to react to inclusion without circular dependencies',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[0]),salt=recipe.ingredients[0],pepper=recipe.ingredients[1],condition=newPiece('if');
    condition.operand={kind:'included',value:'',row:pepper.id};salt.pieces.push(condition);
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(6.8);
    pepper.enabled=false;
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(3.4);
    expect(result(evaluateMaker(book,recipe),pepper.id).excluded).toBe(true);
  });
  it('exposes editable sodium target, other ingredient sodium and per-gram sodium operands',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[0]),salt=recipe.ingredients[0],soy=recipe.ingredients.find(row=>row.name==='Soy sauce')!;
    soy.enabled=true;salt.unit='g';
    const start=newPiece('start');start.operand.kind='meat';
    const target=newPiece('multiply');target.operand.kind='target';
    const subtract=newPiece('subtract');subtract.operand={kind:'sodium',value:'',row:soy.id};
    const divide=newPiece('divide');divide.operand={kind:'sodium-rate',value:'',row:salt.id};
    salt.pieces=[start,target,newPiece('divide','100'),subtract,divide,newPiece('max','0'),newPiece('round','2')];
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(.82);
    recipe.target='0';
    expect(result(evaluateMaker(book,recipe),salt.id).grams).toBe(0);
  });
  it('reports missing conversions, division by zero and cyclic references without fabricated grams',()=>{
    const book=createMarinadeDemo(),recipe=makerFromPreset(book,presets[0]),salt=recipe.ingredients[0],pepper=recipe.ingredients[1];
    salt.pieces.push(newPiece('divide','0'));
    expect(evaluateMaker(book,recipe).get(salt.id)).toBeInstanceOf(Error);
    salt.pieces=[newPiece('start')];salt.pieces[0].operand={kind:'grams',value:'',row:pepper.id};
    pepper.pieces=[newPiece('start')];pepper.pieces[0].operand={kind:'grams',value:'',row:salt.id};
    expect(evaluateMaker(book,recipe).get(salt.id)).toMatchObject({message:expect.stringContaining('Circular')});
    salt.source=undefined;
    expect(evaluateMaker(book,recipe).get(salt.id)).toMatchObject({message:expect.stringContaining('Choose an ingredient')});
  });
  it('preserves source data and rejects invalid saved drafts without resetting them',()=>{
    const book=createMarinadeDemo(),before=clone(book),state=createMakerState(book);
    evaluateMaker(book,state.recipes[0]);expect(book).toEqual(before);
    expect(()=>validateMakerState(JSON.parse(JSON.stringify(state)))).not.toThrow();
    state.recipes[0].ingredients[0].pieces[0].id='"><script>';
    expect(()=>validateMakerState(state)).toThrow('identities');
  });
});
describe('meal to ingredient links in the isolated prototype',()=>{
  it('unlinks a prepared meal ingredient while retaining its amount and current nutrition',()=>{
    const {book,c,parent,weight}=setup();weight(700);
    const row=saveMealIngredient(book,parent,'Prepared chicken',500);
    const fields=['calories','protein','fat','carbs','sugar','sodium'];
    const read=(field:string)=>scalar(new Engine(book).cell(c.source.id,row,c.origin.get(field)!));
    const nutrition=fields.map(read);
    unlinkMealIngredient(book,row);
    expect(book.marinade!.mealIngredients).toEqual([]);
    expect(read('weight')).toBe(500);expect(read('food')).toBe('Prepared chicken');
    expect(fields.map(read)).toEqual(nutrition);
    expect(fields.every(field=>!getCell(c.source,row,c.origin.get(field)!).formula)).toBe(true);
    weight(1400);refreshMealIngredients(book);
    expect(fields.map(read)).toEqual(nutrition);
    expect(()=>unlinkMealIngredient(book,row)).toThrow('no longer linked');
  });
  it('adds a dated meal plan with complete serving-based nutrition without replacing saved rows or links',()=>{
    const {book,c,parent,weight}=setup();weight(700);applyMarinade(book,parent,presets[1],['salt','pepper']);
    const linked=saveMealIngredient(book,parent,'My saved meal',500),custom=addRow(book,c.source,c.source.rows.length,c.ingredients).id;
    setInput(book,c.source,custom,c.origin.get('food')!,mealPlanIngredients[0][0]);
    setInput(book,c.source,custom,c.origin.get('calories')!,'999');
    const before=clone(book),oldRows=[...c.table.rows];
    expect(addMealPlan(book)).toBe(true);
    for(const row of oldRows)for(const column of c.table.columns)expect(getCell(c.sheet,row,column.column)).toEqual(getCell(meals(before).sheet,row,column.column));
    expect(book.marinade!.links).toEqual(before.marinade!.links);
    expect(book.marinade!.mealIngredients).toEqual(before.marinade!.mealIngredients);
    expect(getCell(c.source,linked,c.origin.get('weight')!).value).toBe(500);
    expect(getCell(c.source,custom,c.origin.get('calories')!).value).toBe(999);
    const firstFood=mealIngredientSource(book,book.marinade!.mealPlan!.headers[0]).rows[0];
    expect(getCell(c.sheet,firstFood,c.target.get('food')!).binding?.row).not.toBe(custom);
    const headers=book.marinade!.mealPlan!.headers;
    expect(headers).toHaveLength(4);
    for(const [index,header]of headers.entries()){
      const source=mealIngredientSource(book,header),recipe=mealPlanRecipes[index],engine=new Engine(book);
      expect(source.native).toBe(true);expect(source.rows).toHaveLength(recipe.ingredients.length);
      expect(c.sheet.rows.find(row=>row.id===header)!.status).toBe('planned');
      expect(typeof scalar(engine.cell(c.sheet.id,header,c.table.columns.find(column=>column.name==='Date')!.column))).toBe('number');
      for(const field of ['calories','protein','fat','carbs','sugar','sodium']){
        const nutrient=['calories','protein','fat','carbs','sugar','sodium'].indexOf(field)+4;
        const total=recipe.ingredients.reduce((sum,[ingredient,grams])=>{
          const record=mealPlanIngredients[ingredient],values=[record[4],record[5],record[6],record[7],record[8],record[9]];
          return sum+values[nutrient-4]*grams/record[1];
        },0);
        const calculated=scalar(engine.cell(c.sheet.id,header,c.target.get(field)!));
        expect(calculated).toBeCloseTo(total/recipe.portions);
        expect(mealIngredientTotals(book,header).get(field)).toBeCloseTo(total);
      }
    }
    const populated=clone(book);expect(addMealPlan(book)).toBe(false);expect(book).toEqual(populated);
    expect(()=>validateBook(book)).not.toThrow();
    const breakfast=headers[0],ingredient=saveMealIngredient(book,breakfast,'Prepared breakfast',650),old=clone(book);
    const oats=mealIngredientSource(book,breakfast).rows[1];setInput(book,c.sheet,oats,c.target.get('weight')!,'100');
    normalizeMarinadeEdit(old,book);refreshMealIngredients(book,old);
    expect(scalar(new Engine(book).cell(c.sheet.id,oats,c.target.get('calories')!))).toBe(375);
    expect(mealIngredientTotals(book,breakfast).get('calories')).toBeCloseTo(826.091304347826);
    expect(scalar(new Engine(book).cell(c.source.id,ingredient,c.origin.get('calories')!))).toBeCloseTo(826.091304347826);
    expect(getCell(c.source,ingredient,c.origin.get('weight')!).value).toBe(650);
  });
  it('uses native recipe totals and portion yield for an actual multi-ingredient meal and live add/remove edits',()=>{
    const {book,c}=setup(),before=clone(book),header=addRow(book,c.sheet,c.sheet.rows.length,c.table).id;
    setInput(book,c.sheet,header,c.table.columns[0].column,'Chicken tofu bowl');
    setInput(book,c.sheet,header,c.table.columns[2].column,'2');initializeMealHeader(book,header);
    const add=(name:string,weight:number)=>{
      const row=addRow(book,c.sheet,c.sheet.rows.length,c.table).id,source=c.ingredients.rows.find(row=>getCell(c.source,row,c.origin.get('food')!).value===name)!;
      writeGridBinding(book,c.sheet,row,c.target.get('food')!,{table:c.ingredients.id,row:source,column:c.ingredients.columns[0].id});
      setInput(book,c.sheet,row,c.target.get('weight')!,String(weight));return row;
    };
    const chicken=add('Chicken breast',100),tofu=add('Extra firm tofu',100);
    normalizeMarinadeEdit(before,book);
    const value=(row:string)=>scalar(new Engine(book).cell(c.sheet.id,row,c.target.get('calories')!));
    expect(value(chicken)).toBe(120);expect(value(tofu)).toBe(106);expect(value(header)).toBe(113);
    expect(getCell(c.sheet,header,c.target.get('calories')!).original).toContain('RECIPECONTENTS');
    const linked=saveMealIngredient(book,header,'Prepared bowl',180);
    const linkedValue=()=>scalar(new Engine(book).cell(c.source.id,linked,c.origin.get('calories')!));
    expect(linkedValue()).toBe(226);
    let old=clone(book);add('Garlic',10);normalizeMarinadeEdit(old,book);refreshMealIngredients(book,old);
    expect(value(header)).toBeCloseTo(120.45);expect(linkedValue()).toBeCloseTo(240.9);
    old=clone(book);deleteRows(book,c.sheet,[tofu]);normalizeMarinadeEdit(old,book);refreshMealIngredients(book,old);
    expect(value(header)).toBeCloseTo(67.45);expect(linkedValue()).toBeCloseTo(134.9);
    old=clone(book);setInput(book,c.sheet,header,c.table.columns[2].column,'4');normalizeMarinadeEdit(old,book);refreshMealIngredients(book,old);
    expect(value(header)).toBeCloseTo(33.725);expect(linkedValue()).toBeCloseTo(134.9);
    expect(getCell(c.source,linked,c.origin.get('weight')!).value).toBe(180);
    const garlic=mealIngredientSource(book,header).rows.find(row=>row!==chicken)!;
    old=clone(book);setInput(book,c.sheet,garlic,c.target.get('protein')!,'=2*7');normalizeMarinadeEdit(old,book);refreshMealIngredients(book,old);
    expect(scalar(new Engine(book).cell(c.sheet.id,garlic,c.target.get('protein')!))).toBe(14);
    old=clone(book);setInput(book,c.sheet,chicken,c.target.get('food')!,'');normalizeMarinadeEdit(old,book);refreshMealIngredients(book,old);
    expect(linkedValue()).toBeCloseTo(14.9);
    old=clone(book);setInput(book,c.sheet,header,c.table.columns[2].column,'0');normalizeMarinadeEdit(old,book);refreshMealIngredients(book,old);
    expect(linkedValue()).toMatchObject({error:'#VALUE!'});
  });
  it('links whole meal totals including marinade, follows source edits and preserves manual yield',()=>{
    const {book,c,parent,weight}=setup();
    applyMarinade(book,parent,presets[1],['salt','pepper']);
    const expected=mealIngredientTotals(book,parent),row=saveMealIngredient(book,parent,'Prepared chicken',500);
    const value=(field:string)=>scalar(new Engine(book).cell(c.source.id,row,c.origin.get(field)!));
    expect(value('calories')).toBe(expected.get('calories'));
    expect(value('sodium')).toBe(expected.get('sodium'));
    const before=clone(book);weight(1230);normalizeMarinadeEdit(before,book);refreshMealIngredients(book,before);
    expect(value('calories')).toBe(mealIngredientTotals(book,parent).get('calories'));
    expect(value('weight')).toBe(500);
    const old=clone(book);setInput(book,c.source,c.ingredients.rows[0],c.origin.get('protein')!,'25');refreshMealIngredients(book,old);
    expect(value('protein')).toBeGreaterThan(expected.get('protein')!*2);
    const edited=clone(book);setInput(book,c.source,row,c.origin.get('amount')!,'450');refreshMealIngredients(book,edited);
    expect(value('weight')).toBe(450);expect(value('amount')).toBe(450);
    const saved=JSON.parse(JSON.stringify(book));expect(()=>validateBook(saved)).not.toThrow();
    expect(scalar(new Engine(saved).cell(c.source.id,row,c.origin.get('weight')!))).toBe(450);
  });
  it('updates one linked record and scales consumption by the manually entered whole-meal grams',()=>{
    const {book,c,parent}=setup(),count=c.ingredients.rows.length;
    const row=saveMealIngredient(book,parent,'Prepared chicken',500);
    expect(saveMealIngredient(book,parent,'Cooked chicken',400)).toBe(row);
    expect(c.ingredients.rows).toHaveLength(count+1);
    const other=c.table.rows[3];
    writeGridBinding(book,c.sheet,other,c.target.get('food')!,{table:c.ingredients.id,row,column:c.ingredients.columns[0].id});
    const before=clone(book);setInput(book,c.sheet,other,c.target.get('weight')!,'100');normalizeMarinadeEdit(before,book);refreshMealIngredients(book,before);
    const calculated=scalar(new Engine(book).cell(c.sheet.id,other,c.target.get('calories')!));
    // The existing consumption calculation is also used for non-protein meals.
    const totals=mealIngredientTotals(book,parent);
    expect(calculated).toBeCloseTo(totals.get('calories')!/4);
    expect(selectedMealIngredient(book,c.source.id,row)).toBe(parent);
  });
  it('tracks changed meal membership and yields an explicit reference fault when its source is deleted',()=>{
    const {book,c,parent}=setup(),row=saveMealIngredient(book,parent,'Prepared chicken',500);
    const before=clone(book);applyMarinade(book,parent,presets[1],['pepper']);refreshMealIngredients(book,before);
    expect(scalar(new Engine(book).cell(c.source.id,row,c.origin.get('calories')!))).toBe(mealIngredientTotals(book,parent).get('calories'));
    expect(mealIngredientSource(book,parent).rows).toHaveLength(2);
    const snapshot=clone(book);removeMarinade(book,parent);deleteRows(book,c.sheet,[parent]);refreshMealIngredients(book);
    expect(scalar(new Engine(book).cell(c.source.id,row,c.origin.get('calories')!))).toMatchObject({error:'#REF!'});
    const undo=applyUndo(book,structuralUndo(snapshot,book)).book;
    expect(scalar(new Engine(undo).cell(c.source.id,row,c.origin.get('calories')!))).toBe(mealIngredientTotals(undo,parent).get('calories'));
  });
  it('rejects invalid quantities, name collisions, manual macro replacement and circular meal ingredients',()=>{
    const {book,c,parent}=setup(),count=c.ingredients.rows.length;
    for(const amount of [0,-1,NaN,Infinity])expect(()=>saveMealIngredient(book,parent,'Prepared chicken',amount)).toThrow('positive');
    expect(()=>saveMealIngredient(book,parent,'Salt',500)).toThrow('already exists');
    expect(c.ingredients.rows).toHaveLength(count);
    const row=saveMealIngredient(book,parent,'Prepared chicken',500),before=clone(book);
    setInput(book,c.source,row,c.origin.get('calories')!,'0');
    expect(()=>refreshMealIngredients(book,before)).toThrow('nutrition is linked');
    const cyclic=clone(before),cc=meals(cyclic);
    writeGridBinding(cyclic,cc.sheet,parent,cc.target.get('food')!,{table:cc.ingredients.id,row,column:cc.ingredients.columns[0].id});
    normalizeMarinadeEdit(before,cyclic);
    expect(()=>refreshMealIngredients(cyclic,before)).toThrow('cannot contain its own');
  });
});
describe('isolated real-app linked marinade',()=>{
  it('preserves attached overridden kitchen quantities when applying the same marinade again',()=>{
    const {book,parent,value}=setup();
    let before=clone(book);applyMarinade(book,parent,presets[1],['salt','pepper'],{salt:2});normalizeMarinadeEdit(before,book);
    const row=linkFor(book,parent)!.rows.salt;
    expect(value(row)).toBe(2);expect(value(row,'amount')).toBeCloseTo(1/3);
    before=clone(book);applyMarinade(book,parent,presets[1],['salt','pepper'],{salt:2});
    expect(()=>normalizeMarinadeEdit(before,book)).not.toThrow();
    expect(value(row)).toBe(2);expect(value(row,'amount')).toBeCloseTo(1/3);
  });
  it('balances all selected sodium sources, scales with meat and uses exact brand records',()=>{
    const {book,c,parent,value,weight}=setup(),preset=clone(presets[1]),selected=['salt','soy','soda'];
    const target={mgPer100g:400},estimate=marinadeSodium(book,preset,selected,{},615,target);
    applyMarinade(book,parent,preset,selected,{},target);
    const link=linkFor(book,parent)!;
    expect(value(link.rows.salt)).toBeCloseTo(estimate.grams.salt);
    expect(estimate.total).toBeLessThanOrEqual(2460);expect(2460-estimate.total).toBeLessThan(3.88);
    const low=c.ingredients.rows.find(row=>getCell(c.source,row,c.origin.get('food')!).value==='Soy sauce · Less sodium')!;
    const soy=preset.recipes.find(recipe=>recipe.id==='soy')!;
    Object.assign(soy,chooseSeasoningSource(book,soy,{table:c.ingredients.id,row:low}));
    const lower=marinadeSodium(book,preset,selected,{},615,target);
    expect(lower.grams.salt).toBeGreaterThan(estimate.grams.salt);
    applyMarinade(book,parent,preset,selected,{},target);
    weight(1230);expect(value(link.rows.salt)).toBeCloseTo(marinadeSodium(book,preset,selected,{},1230,target).grams.salt);
    const before=clone(book);setInput(book,c.source,low,c.origin.get('sodium')!,'600');normalizeMarinadeEdit(before,book);
    expect(value(link.rows.salt)).toBeCloseTo(marinadeSodium(book,preset,selected,{},1230,target).grams.salt);
  });
  it('warns above target, allows zero target and rejects missing sodium without partial insertion',()=>{
    const {book,c,parent,value}=setup(),preset=clone(presets[1]),count=c.table.rows.length;
    const result=marinadeSodium(book,preset,['salt','soy'],{},615,{mgPer100g:0});
    expect(result.grams.salt).toBe(0);expect(result.excess).toBeGreaterThan(0);
    applyMarinade(book,parent,preset,['salt'],{},{mgPer100g:0});expect(value(linkFor(book,parent)!.rows.salt)).toBe(0);
    removeMarinade(book,parent);
    const source=c.ingredients.rows.find(row=>getCell(c.source,row,c.origin.get('food')!).value==='Soy sauce · Sodium not entered')!;
    const soy=preset.recipes.find(recipe=>recipe.id==='soy')!;Object.assign(soy,chooseSeasoningSource(book,soy,{table:c.ingredients.id,row:source}));
    expect(()=>applyMarinade(book,parent,preset,['salt','soy'],{},{mgPer100g:200})).toThrow('cannot guess');
    expect(c.table.rows).toHaveLength(count);expect(book.marinade!.links).toHaveLength(0);
    for(const target of [-1,NaN,Infinity])expect(()=>marinadeSodium(book,presets[1],['salt'],{},615,{mgPer100g:target})).toThrow('target');
    setInput(book,c.source,c.ingredients.rows.find(row=>getCell(c.source,row,c.origin.get('food')!).value==='Salt')!,c.origin.get('sodium')!,'0');
    expect(()=>marinadeSodium(book,presets[1],['salt'],{},615,{mgPer100g:200})).toThrow('greater than zero');
  });
  it('keeps custom salt-balancing roles and copied groups independent',()=>{
    const {book,c,parent,value}=setup(),preset=clone(presets[1]),salt=preset.recipes[0];
    salt.id='custom-salt';salt.balancesSodium=true;
    const selected=['custom-salt','ginger'],target={mgPer100g:200};
    applyMarinade(book,parent,preset,selected,{},target);
    const link=linkFor(book,parent)!,rows=[parent,...Object.values(link.rows)],clipboard=captureMarinadeClipboard(book,c.sheet.id,rows)!;
    const copies=rows.map(()=>addRow(book,c.sheet,c.sheet.rows.length,c.table).id),placements=[];
    rows.forEach((row,index)=>c.table.columns.forEach(({column})=>{
      c.sheet.cells[key(copies[index],column)]=translateCell(clone(getCell(c.sheet,row,column)),book,c.sheet.id,row,column,copies[index],column);
      placements.push({fromRow:row,fromColumn:column,row:copies[index],column});
    }));
    pasteMarinadeClipboard(book,clipboard,c.sheet.id,placements);
    const copy=linkFor(book,copies[0])!,original=value(link.rows['custom-salt']);
    setInput(book,c.sheet,copy.parent,c.target.get('weight')!,'900');
    expect(value(copy.rows['custom-salt'])).toBeCloseTo(marinadeSodium(book,preset,selected,{},900,target).grams['custom-salt']);
    expect(value(link.rows['custom-salt'])).toBe(original);
  });
  it('saves ordered editable recipe defaults without rewriting linked meals and roundtrips the native sheet',()=>{
    const {book,parent,value}=setup();applyMarinade(book,parent,presets[1],['pepper']);
    const before=clone(linkFor(book,parent)!),library=clone([...recipePresets(book)]);
    library.reverse();library[0].name='Air fryer adjusted';library[0].visible=false;
    library[0].recipes.find(recipe=>recipe.id==='pepper')!.perGram=.5/454;
    savePresets(book,library);expect(linkFor(book,parent)).toEqual(before);expect(value(before.rows.pepper)).toBe(1.7);
    expect(recipePresets(book)[0].name).toBe('Air fryer adjusted');
    writeManagerSheet(book,library);
    expect(()=>validateBook(book)).not.toThrow();
    const sheet=book.sheets.find(sheet=>sheet.id===managerSheetId)!;
    const row=sheet.rows[2];setInput(book,sheet,row.id,sheet.columns[5].id,'2/3');
    const draft=readManagerSheet(book);expect(draft[0].recipes[1].perGram).toBeCloseTo((2/3)/454);
    expect(draft[0].recipes.find(recipe=>recipe.id==='salt-after')?.name).toBe('Salt after shio koji');
    expect(draft[0].visible).toBe(false);expect(draft[0].recipes[0].source?.row).toBeTruthy();
    const saved=clone(sheet);writeManagerSheet(book,library);expect(book.sheets.find(sheet=>sheet.id===managerSheetId)).toEqual(saved);
  });
  it('rejects invalid recipe fields and retains original source references including the salt-after defect',()=>{
    const {book}=setup(),library=clone(presets);
    library[1].name=library[0].name;expect(()=>savePresets(book,library)).toThrow('different');
    library[1].name='Other';library[0].recipes[0].quantityDecimals=1.5;expect(()=>savePresets(book,library)).toThrow('rounding');
    const salt=originalFormulas('air-fry',presets[1].recipes[0])!;
    expect(salt.grams).toContain('Table1016[@[Salt]]');
    const after=originalFormulas('air-fry',presets[1].recipes.find(recipe=>recipe.id==='salt-after')!)!;
    expect(after.grams).toContain('FIND(" ",Table1016[@[Salt]])');expect(after.note).toContain('corrects');
  });
  it('creates valid tables and preserves the published second-table rounding',()=>{
    const {book}=setup();expect(()=>validateBook(book)).not.toThrow();
    const sheet=book.sheets.find(s=>s.id==='marinade-presets')!,table=book.tables.find(t=>t.name==='MarinadeAirFry')!,engine=new Engine(book);
    expect(table.columns).toHaveLength(12);
    expect(table.columns.some(column=>column.name==='Corn starch')).toBe(false);
    expect(table.columns.slice(1,5).map(c=>scalar(engine.cell(sheet.id,table.rows[0],c.column)))).toEqual([3.4,1.7,2.1,10.63]);
  });
  it('inserts selected real ingredient rows, recalculates both units and nutrition, and leaves other protein unchanged',()=>{
    const {book,c,parent,value,weight}=setup(),other=c.table.rows[3];
    applyMarinade(book,parent,presets[1],['salt','pepper']);
    const link=linkFor(book,parent)!;expect(value(link.rows.salt)).toBe(3.4);expect(value(link.rows.salt,'amount')).toBe(.57);
    expect(c.sheet.groups.find(g=>g.id===link.group)).toMatchObject({kind:'summary',axis:'row',table:c.table.id,members:[parent,link.rows.salt,link.rows.pepper]});
    expect(c.sheet.rows.find(r=>r.id===link.rows.salt)?.height).toBeUndefined();
    const sodium=value(link.rows.salt,'sodium') as number;expect(sodium).toBeCloseTo(1317.5);
    weight(1230);expect(value(link.rows.salt)).toBe(6.8);expect(value(link.rows.pepper)).toBe(3.4);expect(value(other)).toBe(453);
    expect(getCell(c.sheet,link.rows.salt,c.target.get('food')!).binding?.table).toBe(c.ingredients.id);
  });
  it('updates the same group without duplicates and supports fixed exceptions',()=>{
    const {book,c,parent,value,weight}=setup();
    applyMarinade(book,parent,presets[1],['salt','pepper']);
    const salt=linkFor(book,parent)!.rows.salt;
    const group=linkFor(book,parent)!.group;
    applyMarinade(book,parent,presets[1],['salt','pepper'],{salt:2});
    expect(linkFor(book,parent)!.rows.salt).toBe(salt);
    expect(Object.keys(linkFor(book,parent)!.rows)).toHaveLength(2);
    weight(1230);expect(value(salt)).toBe(2);expect(value(linkFor(book,parent)!.rows.pepper)).toBe(3.4);
    applyMarinade(book,parent,presets[1],['pepper']);
    expect(Object.keys(linkFor(book,parent)!.rows)).toEqual(['pepper']);
    expect(c.sheet.groups.filter(g=>g.id===group)).toHaveLength(1);
  });
  it('freezes values and removes only its own rows; native undo restores the exact group',()=>{
    const {book,c,parent,value,weight}=setup();
    applyMarinade(book,parent,presets[1],['salt']);const salt=linkFor(book,parent)!.rows.salt;
    freezeMarinade(book,parent);weight(1230);expect(value(salt)).toBe(3.4);expect(linkFor(book,parent)).toBeUndefined();
    applyMarinade(book,parent,presets[1],['pepper']);
    const before=clone(book);removeMarinade(book,parent);
    expect(c.table.rows).toContain(salt);
    const history=structuralUndo(before,book,true),restored=applyUndo(book,history).book;
    expect(linkFor(restored,parent)?.rows).toEqual(linkFor(before,parent)?.rows);
  });
  it('blocks contradictory salt combinations and unavailable weight without partial insertion',()=>{
    const {book,c,parent,weight}=setup(),count=c.table.rows.length;
    expect(()=>applyMarinade(book,parent,presets[1],['salt','soy'])).toThrow('Regular salt');
    expect(()=>applyMarinade(book,parent,presets[1],['salt-after'])).toThrow('requires shio koji');
    expect(()=>applyMarinade(book,parent,presets[1],['soy','koji'])).toThrow('either');
    weight(0);expect(()=>applyMarinade(book,parent,presets[1],['pepper'])).toThrow('positive meat weight');
    expect(c.table.rows).toHaveLength(count);expect(book.marinade!.links).toEqual([]);
  });
  it('keeps stable links after sorting and does not present zero as a valid missing weight',()=>{
    const {book,c,parent,value,weight}=setup();
    applyMarinade(book,parent,presets[1],['pepper']);const row=linkFor(book,parent)!.rows.pepper;
    c.sheet.rows.reverse();c.table.rows.reverse();weight(1230);expect(value(row)).toBe(3.4);
    weight(0);expect(isFault(value(row))).toBe(true);
  });
  it('converts amount/unit edits, rejects unknown units visibly, and protects the linked protein from deletion',()=>{
    const {book,c,parent,value}=setup();
    applyMarinade(book,parent,presets[1],['pepper']);
    let before=clone(book);
    setInput(book,c.sheet,parent,c.target.get('amount')!,'1');setInput(book,c.sheet,parent,c.target.get('unit')!,'lb');
    normalizeMarinadeEdit(before,book);expect(value(parent)).toBeCloseTo(453.59237);
    before=clone(book);setInput(book,c.sheet,parent,c.target.get('unit')!,'unknown');normalizeMarinadeEdit(before,book);
    expect(isFault(value(parent))).toBe(true);
    before=clone(book);const pepper=linkFor(book,parent)!.rows.pepper;setInput(book,c.sheet,pepper,c.target.get('weight')!,'9');
    expect(()=>normalizeMarinadeEdit(before,book)).toThrow('linked');
    const deleted=clone(before);deleteRows(deleted,meals(deleted).sheet,[parent]);
    expect(()=>normalizeMarinadeEdit(before,deleted)).toThrow('deleting its protein');
    expect(getCell(meals(before).sheet,pepper,c.target.get('weight')!)).toHaveProperty('formula');
  });
  it('accepts zero scale and retains zero amounts through a saved recipe',()=>{
    const {book,c,parent,value}=setup();
    const preset=clone(presets[1]);preset.recipes.find(recipe=>recipe.id==='pepper')!.scale=0;
    applyMarinade(book,parent,preset,['pepper']);
    const row=linkFor(book,parent)!.rows.pepper;
    expect(value(row)).toBe(0);expect(value(row,'amount')).toBe(0);
    expect(()=>validateBook(JSON.parse(JSON.stringify(book)))).not.toThrow();
    expect(c.table.rows).toContain(row);
  });
  it('deletes individual seasonings, preserves other links, and supports exact native undo',()=>{
    const {book,c,parent,value}=setup();
    applyMarinade(book,parent,presets[1],['salt','pepper']);
    const before=clone(book),salt=linkFor(book,parent)!.rows.salt,pepper=linkFor(book,parent)!.rows.pepper;
    deleteRows(book,c.sheet,[pepper]);normalizeMarinadeEdit(before,book);
    expect(linkFor(book,parent)!.rows).toEqual({salt});
    expect(linkFor(book,parent)!.recipes.some(recipe=>recipe.id==='pepper')).toBe(true);
    expect(value(salt)).toBe(3.4);
    expect(()=>validateBook(book)).not.toThrow();
    const restored=applyUndo(book,structuralUndo(before,book,true)).book;
    expect(linkFor(restored,parent)!.rows).toEqual(linkFor(before,parent)!.rows);
  });
  it('rebuilds sodium balancing after removing a source and disables it when its salt is removed',()=>{
    const {book,c,parent,value}=setup();
    applyMarinade(book,parent,presets[1],['salt','soy'],{},{mgPer100g:250});
    let before=clone(book),link=linkFor(book,parent)!;
    deleteRows(book,c.sheet,[link.rows.soy]);normalizeMarinadeEdit(before,book);
    expect(typeof value(link.rows.salt)).toBe('number');
    before=clone(book);deleteRows(book,c.sheet,[link.rows.salt]);normalizeMarinadeEdit(before,book);
    expect(link.sodium).toBeUndefined();expect(link.rows).toEqual({});
  });
  it('allows any parent Ingredient choice while seasonings keep following the stable row and its grams',()=>{
    const {book,c,parent,value,weight}=setup();
    applyMarinade(book,parent,presets[1],['salt','pepper']);
    const link=linkFor(book,parent)!,before=clone(book),source=c.ingredients.rows[3];
    writeGridBinding(book,c.sheet,parent,c.target.get('food')!,{table:c.ingredients.id,row:source,column:c.ingredients.columns[0].id});
    expect(()=>normalizeMarinadeEdit(before,book)).not.toThrow();
    expect(value(parent,'food')).toBe('Salt');expect(value(parent)).toBe(615);
    expect(value(link.rows.salt)).toBe(3.4);weight(1230);expect(value(link.rows.salt)).toBe(6.8);
    const edited=clone(book);setInput(book,c.sheet,parent,c.target.get('food')!,'Custom protein');
    expect(()=>normalizeMarinadeEdit(edited,book)).not.toThrow();
    expect(value(link.rows.pepper)).toBe(3.4);expect(isFault(value(parent,'calories'))).toBe(true);
    expect(linkFor(book,parent)?.id).toBe(link.id);
  });
  it('upgrades saved groups without resetting amounts or replacing custom row heights',()=>{
    const {book,c,parent,value}=setup();
    applyMarinade(book,parent,presets[1],['salt','pepper']);
    const link=linkFor(book,parent)!;delete link.group;c.sheet.groups=[];
    c.sheet.rows.find(r=>r.id===link.rows.salt)!.height=38;
    c.sheet.rows.find(r=>r.id===link.rows.pepper)!.height=47;
    expect(upgradeMarinadeGroups(book)).toBe(true);
    expect(c.sheet.groups[0].members).toEqual([parent,link.rows.salt,link.rows.pepper]);
    expect(c.sheet.rows.find(r=>r.id===link.rows.salt)!.height).toBeUndefined();
    expect(c.sheet.rows.find(r=>r.id===link.rows.pepper)!.height).toBe(47);
    expect(value(link.rows.salt)).toBe(3.4);expect(upgradeMarinadeGroups(book)).toBe(false);
    freezeMarinade(book,parent);expect(c.sheet.groups[0].members).toHaveLength(3);
  });
  it('creates independent copied links and freezes seasoning-only copies at copy-time values',()=>{
    const {book,c,parent,value,weight}=setup();
    applyMarinade(book,parent,presets[1],['salt','pepper'],{salt:2});
    const original=linkFor(book,parent)!,sourceRows=[parent,...Object.values(original.rows)];
    const copied=captureMarinadeClipboard(book,c.sheet.id,sourceRows)!;
    const cells=sourceRows.map(row=>c.table.columns.map(field=>clone(getCell(c.sheet,row,field.column))));
    weight(900);
    const targets=sourceRows.map(()=>addRow(book,c.sheet,c.sheet.rows.length,c.table).id),placements=[];
    for(let i=0;i<sourceRows.length;i++)for(let j=0;j<c.table.columns.length;j++){
      const column=c.table.columns[j].column;
      c.sheet.cells[key(targets[i],column)]=translateCell(cells[i][j],book,c.sheet.id,sourceRows[i],column,targets[i],column);
      placements.push({fromRow:sourceRows[i],fromColumn:column,row:targets[i],column});
    }
    pasteMarinadeClipboard(book,copied,c.sheet.id,placements);
    const pasted=linkFor(book,targets[0])!;
    expect(pasted.id).not.toBe(original.id);expect(pasted.group).not.toBe(original.group);
    expect(value(pasted.rows.salt)).toBe(2);expect(value(pasted.rows.pepper)).toBe(1.7);
    setInput(book,c.sheet,pasted.parent,c.target.get('weight')!,'1230');
    expect(value(pasted.rows.pepper)).toBe(3.4);expect(value(original.rows.pepper)).toBe(2.5);
    const row=addRow(book,c.sheet,c.sheet.rows.length,c.table).id;
    const partial=[{fromRow:original.rows.pepper,fromColumn:c.target.get('weight')!,row,column:c.target.get('weight')!}];
    pasteMarinadeClipboard(book,copied,c.sheet.id,partial);
    expect(value(row)).toBe(1.7);weight(2000);expect(value(row)).toBe(1.7);
    expect(book.marinade!.links).toHaveLength(2);
  });
  it('does not let inserted ordinary rows inherit seasoning quantity formulas or clear explicit grams',()=>{
    const {book,c,parent,value}=setup();
    applyMarinade(book,parent,presets[1],['water']);
    const water=linkFor(book,parent)!.rows.water,before=clone(book);
    const row=addRow(book,c.sheet,c.sheet.rows.findIndex(r=>r.id===water)+1,c.table).id;
    normalizeMarinadeEdit(before,book);
    expect(getCell(c.sheet,row,c.target.get('weight')!).formula).toBeUndefined();
    expect(getCell(c.sheet,row,c.target.get('amount')!).formula).toBeUndefined();
    const empty=clone(book);
    writeGridBinding(book,c.sheet,row,c.target.get('food')!,{table:c.ingredients.id,row:c.ingredients.rows[0],column:c.ingredients.columns[0].id});
    normalizeMarinadeEdit(empty,book);
    expect(value(row)).toBeNull();
    setInput(book,c.sheet,row,c.target.get('weight')!,'88');
    normalizeMarinadeEdit(clone(book),book);expect(value(row)).toBe(88);
  });
});
