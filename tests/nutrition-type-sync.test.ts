import {describe,expect,it} from 'vitest';
import {blankSheet,clone,setInput,uid,type Workbook} from '../src/model';
import {captureData,ensureNutritionFlow,newNutritionBatch,nutritionFlow,nutritionIngredientTypeTarget,refreshNutritionPrompt} from '../src/food-capture';
import {compile} from '../src/formula';
import {ingredientTypeDropdown,ingredientTypeOptions} from '../src/ingredient-type';
import {addIngredientTableRow} from '../src/ingredient-table';
import {mergeSyncWorkbooks,rebaseSyncHistory} from '../src/sync-merge';
import {applyUndo,structuralUndo} from '../src/undo-history';
import {syntheticConverterBook} from './converter-polish-fixture';
import {newConverterState} from '../src/nutrition-converter';
import {newStandaloneConverterState} from '../src/nutrition-converter-import';
import {validateBook} from '../src/storage';
import {capturedBatch} from './nutrition-captured-fixture';

function fixture(){
  const book=syntheticConverterBook(),identity=addIngredientTableRow(book),sheet=book.sheets[1],table=book.tables[1];
  for(const [name,value]of [['Ingredients',"'Synthetic second Ingredient"],['Serving (g)','50'],['Conversion Amount','1'],['Conversion Unit',"'each"]]){
    setInput(book,sheet,identity.row,table.columns.find(column=>column.name===name)!.column,value);
  }
  const batch=captureData(book).builder=capturedBatch(newNutritionBatch(book,[45000],'Synthetic request'));
  for(const item of batch.items)item.selected=item.kind==='ingredient';
  batch.generated=true;refreshNutritionPrompt(batch);
  expect(batch.items.filter(item=>item.selected)).toHaveLength(2);
  return book;
}
const batch=(book:Workbook)=>capturedBatch(book.foodCapture!.builder);
function choose(book:Workbook,index:number,value:string){
  const item=batch(book).items.filter(item=>item.kind==='ingredient')[index];
  const context=ingredientTypeDropdown(book,nutritionIngredientTypeTarget(book,item),item.reference!.row);
  const option=ingredientTypeOptions(context).find(option=>option.selection.value===value);
  if(!option)throw Error('Missing fixture Type option.');
  item.typeSelection=clone(option.selection);refreshNutritionPrompt(batch(book));
}
function expectDerived(book:Workbook){
  const expected=clone(batch(book));refreshNutritionPrompt(expected);
  expect(batch(book).prompt).toBe(expected.prompt);expect(batch(book).promptIssue).toBe(expected.promptIssue);
}
describe('canonical nutrition prompt reconciliation',()=>{
  it.each(['master','ingredients'] as const)('keeps competing Import table Type identities atomic in both %s review modes',flow=>{
    for(const mode of ['tracked','untracked'] as const){
      const base=fixture(),state=ensureNutritionFlow(base,flow);
      state.converter={...newConverterState(state.builder?.id),mode};
      if(mode==='untracked')state.converter.standalone=newStandaloneConverterState();
      const table=base.tables[1],type=table.columns.find(column=>column.name==='Type')!;
      const options=ingredientTypeOptions(ingredientTypeDropdown(base,{table:table.id,column:type.id}));
      const local=clone(base),remote=clone(base);
      const owner=(book:Workbook)=>{
        const converter=nutritionFlow(book,flow)!.converter!;
        return mode==='tracked'?converter:converter.standalone!;
      };
      owner(local).preview={'reviewed-row':{typeSelection:clone(options[0].selection),reference:{weight:'50'}}};
      owner(remote).preview={'reviewed-row':{typeSelection:clone(options[1].selection)},'another-row':{ingredient:true}};
      const merged=mergeSyncWorkbooks(base,local,remote);
      expect(merged.conflicts).toEqual([`foodCapture/${flow==='ingredients'?'ingredientNutrition/':''}converter/${mode==='untracked'?'standalone/':''}preview/reviewed-row/typeSelection`]);
      expect(owner(merged.local).preview!['reviewed-row'].typeSelection).toEqual(options[0].selection);
      expect(owner(merged.remote).preview!['reviewed-row'].typeSelection).toEqual(options[1].selection);
      for(const book of [merged.local,merged.remote]){
        expect(owner(book).preview!['reviewed-row'].reference).toEqual({weight:'50'});
        expect(owner(book).preview!['another-row']).toEqual({ingredient:true});
        validateBook(book);
      }
      const history=rebaseSyncHistory(local,merged.local,{undo:[structuralUndo(base,local)],redo:[]},mergeSyncWorkbooks);
      const undone=applyUndo(merged.local,history.undo[0]).book;
      expect(owner(undone).preview!['another-row']).toEqual({ingredient:true});validateBook(undone);
    }
  });
  it.each(['master','ingredients'] as const)('keeps competing literal and linked Type identities atomic in the %s flow',flow=>{
    const base=fixture(),source=blankSheet('Synthetic sync Type source',2,1),column=source.columns[0].id;
    const options={id:uid(),name:'SyncTypes',sheet:source.id,header:source.rows[0].id,rows:[source.rows[1].id],columns:[{id:uid(),name:'Type',column}]};
    base.sheets.push(source);base.tables.push(options);
    setInput(base,source,source.rows[0].id,column,'Type');setInput(base,source,source.rows[1].id,column,"'Linked B");
    const table=base.tables[1],sheet=base.sheets[1],field=table.columns.find(field=>field.name==='Type')!;
    for(const validation of sheet.validations.filter(validation=>validation.columns.includes(field.column))){
      delete validation.values;
      validation.source=JSON.stringify(compile('=VSTACK("Literal A",SyncTypes[Type])',base,sheet.id,table.rows[0],field.column));
    }
    const batch=ensureNutritionFlow(base,flow).builder=capturedBatch(newNutritionBatch(base,flow==='ingredients'?[]:[45000],'Synthetic request',undefined,flow));
    for(const item of batch.items)item.selected=item.kind==='ingredient';
    batch.generated=true;refreshNutritionPrompt(batch);
    const item=batch.items.find(item=>item.kind==='ingredient')!,context=ingredientTypeDropdown(base,nutritionIngredientTypeTarget(base,item),item.reference!.row);
    const choices=ingredientTypeOptions(context),literal=choices.find(option=>option.selection.value==='Literal A')!.selection,linked=choices.find(option=>option.selection.value==='Linked B')!.selection;
    expect(literal.binding).toBeUndefined();expect(linked.binding).toBeDefined();
    const local=clone(base),remote=clone(base),current=(book:Workbook)=>capturedBatch(nutritionFlow(book,flow)?.builder);
    current(local).items.find(candidate=>candidate.id===item.id)!.typeSelection=clone(literal);
    current(remote).items.find(candidate=>candidate.id===item.id)!.typeSelection=clone(linked);
    const other=current(remote).items.find(candidate=>candidate.kind==='ingredient'&&candidate.id!==item.id)!;
    other.name='Independent remote name';captureData(local).selectedDate=45001;
    refreshNutritionPrompt(current(local));refreshNutritionPrompt(current(remote));
    for(const [left,right]of [[local,remote],[remote,local]]){
      const merged=mergeSyncWorkbooks(base,left,right);
      expect(merged.conflicts).toEqual([`foodCapture/${flow==='ingredients'?'ingredientNutrition/':''}builder/items/${item.id}/typeSelection`]);
      for(const [result,preferred]of [[merged.local,left],[merged.remote,right]]){
        expect(current(result).items.find(candidate=>candidate.id===item.id)!.typeSelection).toEqual(current(preferred).items.find(candidate=>candidate.id===item.id)!.typeSelection);
        expect(current(result).items.find(candidate=>candidate.id===other.id)!.name).toBe('Independent remote name');
        expect(result.foodCapture!.selectedDate).toBe(45001);
        const expected=clone(current(result));refreshNutritionPrompt(expected);expect(current(result).prompt).toBe(expected.prompt);
      }
    }
  });
  it('merges independent captured Types and reconstructs the prompt in both directions without mutating inputs',()=>{
    const base=fixture(),local=clone(base),remote=clone(base);
    choose(local,0,'Packaged');choose(remote,1,'Homemade');
    const before=[base,local,remote].map(clone);
    for(const [left,right]of [[local,remote],[remote,local]]){
      const merged=mergeSyncWorkbooks(base,left,right);
      expect(merged.conflicts).toEqual([]);
      expect(batch(merged.local).items.filter(item=>item.kind==='ingredient').map(item=>item.typeSelection))
        .toEqual([batch(local).items[0].typeSelection,batch(remote).items[1].typeSelection]);
      expectDerived(merged.local);expect(merged.remote).toEqual(merged.local);
    }
    expect([base,local,remote]).toEqual(before);
  });
  it('keeps genuine competing choices and template edits as conflicts with coherent prompts on each side',()=>{
    for(const kind of ['choice','template'] as const){
      const base=fixture(),local=clone(base),remote=clone(base);
      if(kind==='choice'){choose(local,0,'Packaged');choose(remote,0,'Homemade');}
      else{
        batch(local).template='Local template';batch(remote).template='Remote template';
        refreshNutritionPrompt(batch(local));refreshNutritionPrompt(batch(remote));
      }
      const merged=mergeSyncWorkbooks(base,local,remote);
      expect(merged.conflicts.some(path=>path.includes(kind==='choice'?'typeSelection':'template'))).toBe(true);
      expect(merged.conflicts).not.toContain('foodCapture/builder/prompt');
      expectDerived(merged.local);expectDerived(merged.remote);
      if(kind==='choice'){
        expect(batch(merged.local).items[0].typeSelection).toEqual(batch(local).items[0].typeSelection);
        expect(batch(merged.remote).items[0].typeSelection).toEqual(batch(remote).items[0].typeSelection);
      }else{
        expect(batch(merged.local).template).toBe('Local template');
        expect(batch(merged.remote).template).toBe('Remote template');
      }
    }
  });
  it('does not discard a custom or stale prompt that cannot be proven derived',()=>{
    const base=fixture(),local=clone(base),remote=clone(base);
    choose(local,0,'Packaged');batch(remote).prompt='Preserved custom prompt text';
    const merged=mergeSyncWorkbooks(base,local,remote);
    expect(merged.conflicts).toContain('foodCapture/builder/prompt');
    expect(batch(merged.remote).prompt).toBe('Preserved custom prompt text');
  });
  it('merges clearing one captured choice with a different request choice',()=>{
    const base=fixture();choose(base,0,'Packaged');
    const local=clone(base),remote=clone(base);
    delete batch(local).items[0].typeSelection;refreshNutritionPrompt(batch(local));
    choose(remote,1,'Homemade');
    const merged=mergeSyncWorkbooks(base,local,remote);
    expect(merged.conflicts).toEqual([]);
    expect(batch(merged.local).items[0].typeSelection).toBeUndefined();
    expect(batch(merged.local).items[1].typeSelection).toEqual(batch(remote).items[1].typeSelection);
    expectDerived(merged.local);
  });
  it('recomputes promptIssue when merged canonical selections leave no selected requests',()=>{
    const base=fixture(),local=clone(base),remote=clone(base);
    batch(local).items[0].selected=false;refreshNutritionPrompt(batch(local));
    batch(remote).items[1].selected=false;refreshNutritionPrompt(batch(remote));
    const merged=mergeSyncWorkbooks(base,local,remote);
    expect(merged.conflicts).toEqual([]);
    expect(batch(merged.local).prompt).toBe('');
    expect(batch(merged.local).promptIssue).toBe('Select at least one item.');
    expectDerived(merged.local);
  });
  it('does not reinterpret ungenerated batches as derived generated prompts',()=>{
    const base=fixture();batch(base).generated=false;batch(base).prompt='';
    const local=clone(base),remote=clone(base);
    batch(local).prompt='Unfinished local prompt';batch(remote).prompt='Unfinished remote prompt';
    const merged=mergeSyncWorkbooks(base,local,remote);
    expect(merged.conflicts).toContain('foodCapture/builder/prompt');
    expect(batch(merged.local).prompt).toBe('Unfinished local prompt');
    expect(batch(merged.remote).prompt).toBe('Unfinished remote prompt');
  });
  it('rebases Undo so removing the local Type choice retains the incoming choice and its regenerated prompt',()=>{
    const base=fixture(),local=clone(base),remote=clone(base);
    choose(local,0,'Packaged');choose(remote,1,'Homemade');
    const merged=mergeSyncWorkbooks(base,local,remote);
    const history=rebaseSyncHistory(local,merged.local,{undo:[structuralUndo(base,local)],redo:[]},mergeSyncWorkbooks);
    const undone=applyUndo(merged.local,history.undo[0]).book;
    expect(batch(undone).items[0].typeSelection).toBeUndefined();
    expect(batch(undone).items[1].typeSelection).toEqual(batch(remote).items[1].typeSelection);
    expectDerived(undone);
  });
});
