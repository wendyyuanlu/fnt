import {describe,expect,it} from 'vitest';
import {captureData} from '../prototypes/outstanding-drafts/frozen/src/food-capture';
import {clone} from '../prototypes/outstanding-drafts/frozen/src/model';
import {completeOatsNutrition,createDemoState,demoDay,destination,masterDayId,nutritionMetadata,outstanding,readiness,simulateLog,upgradeMasterPreview} from '../prototypes/outstanding-drafts/state';

describe('isolated Outstanding drafts review semantics',()=>{
  it('summarizes known nutrition with interpuncts and names only genuinely missing nutrients',()=>{
    const state=createDemoState(),food=captureData(state.book).foods[0];
    food.ingredient=undefined;food.values={food:'Partial nutrition',weight:'100',calories:'140',sodium:'30'};
    expect(nutritionMetadata(readiness(state,food))).toBe('140 cal · 30S · Missing protein, fat, carbs, sugar.');
    const quantity=captureData(state.book).foods.find(food=>food.id==='draft-quantity')!;
    expect(nutritionMetadata(readiness(state,quantity))).toBe('Add quantity');
  });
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
  it('requires consumed quantity and defaults to Master rather than a stale per-food destination',()=>{
    const state=createDemoState(),foods=captureData(state.book).foods;
    expect(readiness(state,foods.find(food=>food.id==='draft-quantity')!).ready).toBe(false);
    expect(readiness(state,foods.find(food=>food.id==='draft-quantity')!).issues.join(' ')).not.toContain('Needs nutrition');
    expect(readiness(state,foods.find(food=>food.id==='draft-destination')!).ready).toBe(true);
    const ready=foods.find(food=>food.id==='draft-yogurt')!;
    ready.values.weight='Infinity';expect(readiness(state,ready).ready).toBe(false);
    ready.values.weight='0';expect(readiness(state,ready).ready).toBe(false);
  });
  it('retains failed drafts and links, prevents duplicates across retries and preserves reviewed dates',()=>{
    const state=createDemoState();state.failSoup=true;
    const foods=captureData(state.book).foods,source=clone(foods.find(food=>food.id==='draft-yogurt')!);
    const requests=['draft-yogurt','draft-soup'].map(draftId=>({draftId,date:demoDay-3}));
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
    expect(simulateLog(state,[{draftId:'draft-yogurt',date:NaN}])[0].kind).toBe('error');
    state.book.tables=state.book.tables.filter(table=>table.id!==destination.table);
    expect(simulateLog(state,[{draftId:'draft-yogurt',date:demoDay}])[0].kind).toBe('error');
    expect(state.logged).toHaveLength(0);
  });
  it('appends into the reviewed date summary group without creating a group for an ungrouped day',()=>{
    const state=createDemoState(),sheet=state.book.sheets[0],group=sheet.groups.find(group=>group.members[0]===masterDayId(demoDay-1))!;
    const groupCount=sheet.groups.length,existing=[...group.members];
    simulateLog(state,[{draftId:'draft-yogurt',date:demoDay-1}]);
    expect(group.members).toEqual([...existing,'demo-log-draft-yogurt']);
    expect(state.logged[0]).toMatchObject({target:destination,summaryGroup:group.id});
    simulateLog(state,[{draftId:'draft-soup',date:demoDay-2}]);
    expect(state.logged[1].summaryGroup).toBeUndefined();expect(sheet.groups).toHaveLength(groupCount);
    const rows=state.book.tables[0].rows;
    expect(rows.indexOf('demo-log-draft-soup')).toBeGreaterThan(rows.indexOf(masterDayId(demoDay-2)));
    expect(rows.indexOf('demo-log-draft-soup')).toBeLessThan(rows.indexOf(masterDayId(demoDay-1)));
    simulateLog(state,[{draftId:'draft-yogurt',date:demoDay}]);
    expect(group.members.filter(id=>id==='demo-log-draft-yogurt')).toHaveLength(1);
  });
  it('upgrades the old synthetic Master context without resetting edited drafts or duplicate receipts',()=>{
    const state=createDemoState();simulateLog(state,[{draftId:'draft-yogurt',date:demoDay-1}]);
    captureData(state.book).foods[0].values.notes='Keep my inline edit';
    const saved=clone(state.logged);
    state.book.sheets[0].rows=state.book.sheets[0].rows.filter(row=>!row.id.startsWith('demo-master-day-'));
    upgradeMasterPreview(state);
    expect(captureData(state.book).foods[0].values.notes).toBe('Keep my inline edit');
    expect(state.logged.map(entry=>entry.id)).toEqual(saved.map(entry=>entry.id));
    expect(simulateLog(state,[{draftId:'draft-yogurt',date:demoDay-1}])[0].kind).toBe('duplicate');
    expect(state.book.sheets[0].groups.find(group=>group.id===state.logged[0].summaryGroup)!.members).toContain(state.logged[0].id);
  });
});
