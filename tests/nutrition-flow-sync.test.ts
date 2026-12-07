import 'fake-indexeddb/auto';
import {describe,expect,it} from 'vitest';
import {clone,setInput,uid,type Workbook} from '../src/model';
import {captureData,ensureNutritionFlow,newNutritionBatch,nutritionFlow,nutritionIngredientTypeTarget,refreshNutritionPrompt,saveNameVersion,type NutritionFlow} from '../src/food-capture';
import {ingredientTypeDropdown,ingredientTypeOptions} from '../src/ingredient-type';
import {addIngredientTableRow} from '../src/ingredient-table';
import {mergeSyncWorkbooks,rebaseSyncHistory} from '../src/sync-merge';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {newConverterState} from '../src/nutrition-converter';
import {newStandaloneConverterState,prepareStandaloneImport,standaloneDestinations,standaloneReview} from '../src/nutrition-converter-import';
import {mapNutritionTable,parseNutritionTable} from '../src/nutrition-table';
import {Store,validateBook} from '../src/storage';
import {syntheticConverterBook} from './converter-polish-fixture';
import {capturedBatch} from './nutrition-captured-fixture';

const flows=['master','ingredients'] as const;
const batch=(book:Workbook,flow:NutritionFlow)=>capturedBatch(nutritionFlow(book,flow)!.builder);
const flowState=(book:Workbook,flow:NutritionFlow)=>{
  const {builder,converter,promptTemplate}=nutritionFlow(book,flow)!;
  return{builder,converter,promptTemplate};
};
const promptPath=(flow:NutritionFlow)=>flow==='master'?'foodCapture/builder/prompt':'foodCapture/ingredientNutrition/builder/prompt';
function fixture(){
  const book=syntheticConverterBook(),identity=addIngredientTableRow(book),sheet=book.sheets[1],table=book.tables[1];
  for(const [name,value]of [['Ingredients',"'Synthetic second Ingredient"],['Serving (g)','50'],['Conversion Amount','1'],['Conversion Unit',"'each"]]){
    setInput(book,sheet,identity.row,table.columns.find(column=>column.name===name)!.column,value);
  }
  for(const flow of flows){
    const state=ensureNutritionFlow(book,flow);
    state.builder=newNutritionBatch(book,flow==='master'?[45000]:[],flow+' template',undefined,flow);
    for(const item of state.builder.items)item.selected=item.kind==='ingredient';
    state.builder.generated=true;refreshNutritionPrompt(state.builder);
    state.converter={...newConverterState(state.builder.id),raw:flow+' retained response'};
    state.promptTemplate=flow+' default';
  }
  validateBook(book);return book;
}
function choose(book:Workbook,flow:NutritionFlow,index:number,value:string){
  const request=batch(book,flow),item=request.items.filter(item=>item.kind==='ingredient')[index];
  const context=ingredientTypeDropdown(book,nutritionIngredientTypeTarget(book,item),item.reference!.row);
  const option=ingredientTypeOptions(context).find(option=>option.selection.value===value);
  if(!option)throw Error('Missing fixture Type option.');
  item.typeSelection=clone(option.selection);refreshNutritionPrompt(request);
}
function expectDerived(book:Workbook,flow:NutritionFlow){
  const expected=clone(batch(book,flow));refreshNutritionPrompt(expected);
  expect(batch(book,flow).prompt).toBe(expected.prompt);expect(batch(book,flow).promptIssue).toBe(expected.promptIssue);
}
describe('fixed-flow derived prompt reconciliation',()=>{
  it.each(flows)('merges independent %s choices without changing the other flow or creating an island',flow=>{
    const base=fixture(),other=flow==='master'?'ingredients':'master',untouched=clone(flowState(base,other));
    const local=clone(base),remote=clone(base);
    choose(local,flow,0,'Packaged');choose(remote,flow,1,'Homemade');
    const originals=[base,local,remote].map(clone);
    for(const [left,right]of [[local,remote],[remote,local]]){
      const merged=mergeSyncWorkbooks(base,left,right);
      expect(merged.conflicts).toEqual([]);
      expect(batch(merged.local,flow).items.filter(item=>item.kind==='ingredient').map(item=>item.typeSelection))
        .toEqual([batch(local,flow).items[0].typeSelection,batch(remote,flow).items[1].typeSelection]);
      expectDerived(merged.local,flow);expect(flowState(merged.local,other)).toEqual(untouched);
      validateBook(merged.local);expect(merged.remote).toEqual(merged.local);
    }
    expect([base,local,remote]).toEqual(originals);
    delete base.foodCapture!.ingredientNutrition;
    const legacy=mergeSyncWorkbooks(base,clone(base),clone(base));
    expect(legacy.local.foodCapture).not.toHaveProperty('ingredientNutrition');
  });
  it('merges simultaneous changes in both islands without mixing prompts, defaults or converter responses',()=>{
    const base=fixture(),local=clone(base),remote=clone(base);
    for(const flow of flows){choose(local,flow,0,'Packaged');choose(remote,flow,1,'Homemade');}
    const merged=mergeSyncWorkbooks(base,local,remote);
    expect(merged.conflicts).toEqual([]);
    for(const flow of flows){
      expectDerived(merged.local,flow);
      expect(batch(merged.local,flow).prompt).toContain(flow+' template');
      expect(batch(merged.local,flow).prompt).not.toContain((flow==='master'?'ingredients':'master')+' template');
      expect(nutritionFlow(merged.local,flow)!.converter).toEqual(nutritionFlow(base,flow)!.converter);
      expect(nutritionFlow(merged.local,flow)!.promptTemplate).toBe(flow+' default');
    }
    expect(batch(merged.local,'ingredients').scope).toBe('ingredients');
    expect(batch(merged.local,'ingredients').days).toEqual([]);
    expect(batch(merged.local,'ingredients').items.every(item=>item.kind==='ingredient')).toBe(true);
    validateBook(merged.local);
  });
  it.each(flows)('protects custom %s prompt text without disabling independent reconciliation in the other flow',flow=>{
    const other=flow==='master'?'ingredients':'master',base=fixture(),local=clone(base),remote=clone(base);
    choose(local,flow,0,'Packaged');batch(remote,flow).prompt='Keep this custom '+flow+' text';
    choose(local,other,0,'Packaged');choose(remote,other,1,'Homemade');
    const merged=mergeSyncWorkbooks(base,local,remote);
    expect(merged.conflicts).toContain(promptPath(flow));expect(merged.conflicts).not.toContain(promptPath(other));
    expect(batch(merged.remote,flow).prompt).toBe('Keep this custom '+flow+' text');
    expectDerived(merged.local,other);expectDerived(merged.remote,other);
  });
  it.each(flows)('preserves actual %s item/template conflicts while both alternatives retain the other island choices',flow=>{
    const other=flow==='master'?'ingredients':'master';
    for(const kind of ['choice','template'] as const){
      const base=fixture(),local=clone(base),remote=clone(base);
      if(kind==='choice'){choose(local,flow,0,'Packaged');choose(remote,flow,0,'Homemade');}
      else{
        batch(local,flow).template='Local '+flow;batch(remote,flow).template='Remote '+flow;
        refreshNutritionPrompt(batch(local,flow));refreshNutritionPrompt(batch(remote,flow));
      }
      choose(local,other,0,'Packaged');choose(remote,other,1,'Homemade');
      const merged=mergeSyncWorkbooks(base,local,remote);
      expect(merged.conflicts.some(path=>path.includes(kind==='choice'?'typeSelection':'template'))).toBe(true);
      for(const path of flows.map(promptPath))expect(merged.conflicts).not.toContain(path);
      for(const alternative of [merged.local,merged.remote]){
        for(const target of flows)expectDerived(alternative,target);
        expect(batch(alternative,other).items[1].typeSelection).toEqual(batch(remote,other).items[1].typeSelection);
      }
      if(kind==='choice'){
        expect(batch(merged.local,flow).items[0].typeSelection).toEqual(batch(local,flow).items[0].typeSelection);
        expect(batch(merged.remote,flow).items[0].typeSelection).toEqual(batch(remote,flow).items[0].typeSelection);
      }else{
        expect(batch(merged.local,flow).template).toBe('Local '+flow);
        expect(batch(merged.remote,flow).template).toBe('Remote '+flow);
      }
    }
  });
  it.each(flows)('rebases %s Undo and Redo without undoing incoming choices or touching the other flow',flow=>{
    const base=fixture(),local=clone(base),remote=clone(base),other=flow==='master'?'ingredients':'master';
    choose(local,flow,0,'Packaged');choose(remote,flow,1,'Homemade');choose(remote,other,1,'Packaged');
    const merged=mergeSyncWorkbooks(base,local,remote);
    const history=rebaseSyncHistory(local,merged.local,{undo:[structuralUndo(base,local)],redo:[]},mergeSyncWorkbooks);
    const undone=applyUndo(merged.local,history.undo[0]).book;
    expect(batch(undone,flow).items[0].typeSelection).toBeUndefined();
    expect(batch(undone,flow).items[1].typeSelection).toEqual(batch(remote,flow).items[1].typeSelection);
    expect(flowState(undone,other)).toEqual(flowState(merged.local,other));
    expectDerived(undone,flow);
    const redo=structuralUndo(merged.local,undone);
    expect(applyUndo(undone,redo).book).toEqual(merged.local);
  });
  it('persists merged islands, historical global receipts, batch-keyed name history and reviews through a synthetic Store reload',async()=>{
    const original=fixture(),state=newStandaloneConverterState();
    state.raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium\nSynthetic historical food,100,4,2,18,0,45';
    state.parsed=parseNutritionTable(state.raw);state.processedRaw=state.raw;state.rows=mapNutritionTable(state.parsed);
    state.target=standaloneDestinations(original).find(target=>target.kind==='master')!;state.date='2023-03-16';
    const historical=prepareStandaloneImport(original,standaloneReview(state)),base=historical.book;
    captureData(base).nutritionImports=[historical.receipt];
    const local=clone(base),remote=clone(base);
    choose(local,'master',0,'Packaged');choose(remote,'ingredients',1,'Homemade');
    saveNameVersion(captureData(local),batch(local,'master'));saveNameVersion(captureData(remote),batch(remote,'ingredients'));
    const merged=mergeSyncWorkbooks(base,local,remote);
    expect(merged.conflicts).toEqual([]);
    const store=await Store.open(uid());
    try{
      await store.save(merged.local,0,'Synthetic merged nutrition islands');
      const restored=(await store.load())!.book;
      expect(restored.foodCapture).toEqual(merged.local.foodCapture);
      expect(restored.foodCapture!.nutritionImports).toEqual([historical.receipt]);
      expect(new Set(restored.foodCapture!.nameVersions.map(version=>version.batch)))
        .toEqual(new Set(flows.map(flow=>batch(base,flow).id)));
      for(const flow of flows)expectDerived(restored,flow);
      validateBook(restored);
    }finally{store.close();}
  });
});
