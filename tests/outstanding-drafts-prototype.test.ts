import {describe,expect,it} from 'vitest';
import {captureData} from '../prototypes/outstanding-drafts/frozen/src/food-capture';
import {clone} from '../prototypes/outstanding-drafts/frozen/src/model';
import {completeOatsNutrition,createDemoState,demoDay,destination,outstanding,readiness,simulateLog} from '../prototypes/outstanding-drafts/state';

describe('isolated Outstanding drafts review semantics',()=>{
  it('re-evaluates older linked drafts when Ingredient nutrition completes, without conversion/import',()=>{
    const state=createDemoState(),before=clone(state.book),oats=captureData(state.book).foods[0];
    expect(readiness(state,oats).ready).toBe(false);
    completeOatsNutrition(state);
    expect(readiness(state,oats).ready).toBe(true);
    expect(Number(readiness(state,oats).values.calories)).toBeCloseTo(233.4);
    expect(oats.ingredient).toEqual(before.foodCapture!.foods[0].ingredient);
    expect(oats.date).toBe(demoDay-2);expect(state.book.tables).toEqual(before.tables);
    expect(state.logged).toEqual([]);
  });
  it('requires consumed quantity and a usable destination even when Ingredient macros are complete',()=>{
    const state=createDemoState(),foods=captureData(state.book).foods;
    expect(readiness(state,foods.find(food=>food.id==='draft-quantity')!).ready).toBe(false);
    expect(readiness(state,foods.find(food=>food.id==='draft-quantity')!).issues.join(' ')).not.toContain('Needs nutrition');
    expect(readiness(state,foods.find(food=>food.id==='draft-destination')!).issues).toContain('Choose an available Master destination.');
    const ready=foods.find(food=>food.id==='draft-yogurt')!;
    ready.values.weight='Infinity';expect(readiness(state,ready).ready).toBe(false);
    ready.values.weight='0';expect(readiness(state,ready).ready).toBe(false);
  });
  it('retains failed drafts and links, prevents duplicates across retries and preserves reviewed dates',()=>{
    const state=createDemoState();state.failSoup=true;
    const foods=captureData(state.book).foods,source=clone(foods.find(food=>food.id==='draft-yogurt')!);
    const requests=['draft-yogurt','draft-soup'].map(draftId=>({draftId,date:demoDay-3,target:destination}));
    expect(simulateLog(state,requests).map(result=>result.kind)).toEqual(['logged','error']);
    expect(outstanding(state).some(food=>food.id==='draft-yogurt')).toBe(false);
    expect(outstanding(state).some(food=>food.id==='draft-soup')).toBe(true);
    expect(state.logged[0]).toMatchObject({date:demoDay-3,ingredient:source.ingredient,restaurant:source.restaurant});
    expect(simulateLog(state,requests)[0].kind).toBe('duplicate');expect(state.logged).toHaveLength(1);
    state.failSoup=false;simulateLog(state,requests);expect(state.logged).toHaveLength(2);
    expect(foods.find(food=>food.id==='draft-yogurt')).toEqual(source);
  });
  it('refuses invalid dates and missing destination without making a simulated entry',()=>{
    const state=createDemoState();
    expect(simulateLog(state,[{draftId:'draft-yogurt',date:NaN,target:destination}])[0].kind).toBe('error');
    expect(simulateLog(state,[{draftId:'draft-yogurt',date:demoDay,target:{sheet:'removed',table:'removed'}}])[0].kind).toBe('error');
    expect(state.logged).toHaveLength(0);
  });
});
