import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {describe,expect,it,vi} from 'vitest';
import {syntheticConverterBook} from './converter-polish-fixture';
import {allSheets,allTables,blankSheet,clone,getCell,key,setInput,type Cell,type Sheet} from '../src/model';
import {Engine} from '../src/formula';
import {createFoodCaptureContext,ensureIngredientFields,ingredientKey,ingredientSource,type FoodValues,type IngredientIdentity} from '../src/food-capture';
import {captureNutritionReview,queueNutritionReview,writeIngredientValues} from '../src/ingredient-edit';
import {assertMealDetailTarget,mealFields} from '../src/meal-fields';
import {markMealNeedsNutrition,mealQuantityMutationColumns} from '../src/meal-log';
import {recordTableEdits} from '../src/table-management';
import {validateBook,validateCellChanges} from '../src/storage';
import {applyUndo,capturePatch,patchDifference,undoLimit,type History} from '../src/undo-history';
import {appendCommittedUndoHistory,validateCommittedTextHistory} from '../src/committed-text-history';
import {cellTextCheckpointDraftReason} from '../src/cell-text-checkpoint';
import {reheatMealCell} from '../src/reheat-links';

const app=readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),parsed=ts.createSourceFile('app.ts',app,ts.ScriptTarget.ES2022,true);
const controllerNames=new Set(['autoApplyIngredientValue','mutateCell','sheetPath','currentUndoHistory','applyUndoHistory','pushNativeUndo']);
const controllers=parsed.statements.filter(node=>ts.isFunctionDeclaration(node)&&node.name&&controllerNames.has(node.name.text)).map(node=>node.getText(parsed));
if(controllers.length!==controllerNames.size)throw Error('Missing automatic Ingredient controller functions.');
const executable=ts.transpileModule(controllers.join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;

function fixture(){
  const book=syntheticConverterBook(true),data=book.foodCapture!;
  delete data.builder;delete data.converter;
  const identity={table:book.tables[1].id,row:book.tables[1].rows[0]};
  data.ingredientDetails[ingredientKey(identity)]={notes:'Original note',photos:[]};
  const mapping=ensureIngredientFields(book),table=book.tables[1],sheet=book.sheets[1];
  validateBook(book);
  return{book,identity,mapping,table,sheet};
}
function controller(book:ReturnType<typeof fixture>['book']){
  // Run the actual bounded app functions; only rendering, save scheduling and dialog delegation are hooks.
  const state={
    book,engine:new Engine(book),busy:false,error:'',draft:undefined as string|undefined,undo:[] as History[],redo:[] as History[],scopedChanges:[] as History[],displayedVersion:0,
    undoNavigationVersion:undefined,committedTextEditor:undefined,committedTextEditorInput:undefined,
    createFoodCaptureContext,ingredientSource,ingredientKey,writeIngredientValues,assertMealDetailTarget,allTables,allSheets,getCell,reheatMealCell,key,clone,
    captureNutritionReview,queueNutritionReview,markMealNeedsNutrition,mealQuantityMutationColumns,mealFields,capturePatch,patchDifference,applyUndo,undoLimit,
    appendCommittedUndoHistory,validateCommittedTextHistory,cellTextCheckpointDraftReason,
    validateCellChanges,recordTableEdits,Engine,applyIngredientDraft:vi.fn(()=>false),
    drawRowWindow:vi.fn(),groupManager:undefined,renderStatus:vi.fn(),render:vi.fn(),reviewNutritionChanges:vi.fn(),
    flash:vi.fn<(error:unknown)=>void>(),changed:vi.fn<(label:string,reset:boolean,quiet:boolean,forward:History)=>void>()
  };
  state.flash.mockImplementation(error=>{state.error=error instanceof Error?error.message:String(error);});
  state.changed.mockImplementation(()=>{state.book.revision++;});
  const context=vm.createContext(state);
  vm.runInContext(executable,context);
  const apply:(identity:IngredientIdentity,field:keyof (FoodValues&{type?:string}),value:string,binding?:NonNullable<Cell['binding']>)=>boolean=vm.runInContext('autoApplyIngredientValue',context);
  const mutate:(sheet:Sheet,row:string,column:string,change:()=>void,reuseRows?:boolean)=>boolean=vm.runInContext('mutateCell',context);
  return{state,apply,mutate};
}
function legacyNotesFixture(){
  const f=fixture(),raw=f.mapping.fields.raw;
  f.table.columns=f.table.columns.filter(column=>column.id!==raw);
  delete f.mapping.fields.raw;
  for(const sheet of allSheets(f.book)){
    const target=sheet.mealLog?.ingredients;
    if(target?.table===f.table.id)delete target.fields.raw;
  }
  validateBook(f.book);
  return f;
}
describe('Needs nutrition automatic source transactions',()=>{
  it('keeps legacy Notes without Raw structurally unchanged when scoped validation fails',()=>{
    const f=legacyNotesFixture(),before=structuredClone(f.book),{state,apply}=controller(f.book);
    state.validateCellChanges=()=>{throw Error('Injected legacy Notes validation refusal');};
    expect(()=>apply(f.identity,'notes','Do not retain legacy write')).toThrow('Injected legacy Notes validation refusal');
    expect(state.book).toEqual(before);
    expect(state.undo).toEqual([]);
    expect(state.changed).not.toHaveBeenCalled();
  });
  it('keeps legacy Notes without Raw structurally unchanged through source write and Undo',()=>{
    const f=legacyNotesFixture(),before=structuredClone(f.book),{state,apply}=controller(f.book);
    expect(apply(f.identity,'notes','Updated legacy note')).toBe(true);
    expect(state.book.sheets[1].columns).toEqual(before.sheets[1].columns);
    expect(state.book.tables).toEqual(before.tables);
    expect(state.book.foodCapture!.ingredientMappings).toEqual(before.foodCapture!.ingredientMappings);
    const reverted=applyUndo(state.book,state.undo[0]).book;
    validateBook(reverted);
    expect(reverted.sheets[1].cells).toEqual(before.sheets[1].cells);
    expect(reverted.foodCapture!.ingredientDetails).toEqual(before.foodCapture!.ingredientDetails);
  });
  it('updates the actual source immediately without staging a second draft or scanning unrelated cell objects',()=>{
    const f=fixture(),unrelated=blankSheet('Unrelated synthetic cells',50,1);
    const column=f.table.columns.find(column=>column.id===f.mapping.fields.calories)!;
    setInput(f.book,f.sheet,f.identity.row,column.column,'100');
    for(const row of unrelated.rows)unrelated.cells[key(row.id,unrelated.columns[0].id)]={value:'Unrelated'};
    f.book.sheets.push(unrelated);
    const {state,apply}=controller(f.book);
    let enumerations=0;
    unrelated.cells=new Proxy(unrelated.cells,{ownKeys(target){enumerations++;return Reflect.ownKeys(target);}});
    expect(apply(f.identity,'calories','0')).toBe(true);
    expect(state.book.sheets[1].cells[key(f.identity.row,column.column)].value).toBe(0);
    expect(state.book.foodCapture!.ingredientEdits).toEqual({});
    expect(state.undo).toHaveLength(1);
    expect(enumerations).toBe(0);
  });
  it('keeps literal Notes and their compatibility metadata in one inverse and forward transaction',()=>{
    const f=fixture(),{state,apply}=controller(f.book),column=f.table.columns.find(column=>column.id===f.mapping.fields.notes)!;
    expect(apply(f.identity,'notes',"=Literal 'note'\nSecond line")).toBe(true);
    const address=key(f.identity.row,column.column),details=ingredientKey(f.identity);
    expect(state.book.sheets[1].cells[address]).toMatchObject({value:"=Literal 'note'\nSecond line"});
    expect(state.book.sheets[1].cells[address].formula).toBeUndefined();
    expect(state.book.foodCapture!.ingredientDetails[details]).toEqual({notes:"=Literal 'note'\nSecond line",photos:[]});
    expect(apply(f.identity,'notes',"=Literal 'note'\nSecond line")).toBe(true);
    expect(state.undo).toHaveLength(1);
    const reverted=applyUndo(state.book,state.undo.at(-1)!);
    validateBook(reverted.book);
    expect(reverted.book.sheets[1].cells[address].value).toBe('Original note');
    expect(reverted.book.foodCapture!.ingredientDetails[details]).toEqual({notes:'Original note',photos:[]});
    const redone=applyUndo(reverted.book,reverted.inverse).book;
    expect(redone.sheets[1].cells[address].value).toBe("=Literal 'note'\nSecond line");
    expect(redone.foodCapture!.ingredientDetails[details].notes).toBe("=Literal 'note'\nSecond line");
  });
  it('preserves redo and save scheduling when an unchanged source value is emitted again',()=>{
    const f=fixture(),{state,apply}=controller(f.book);
    expect(apply(f.identity,'notes','Updated note')).toBe(true);
    const reverted=applyUndo(state.book,state.undo.pop()!);
    state.book=reverted.book;state.engine=new Engine(state.book);state.redo.push(reverted.inverse);
    const before=structuredClone(state.book),pending=structuredClone(state.scopedChanges),redo=structuredClone(state.redo);
    expect(apply(f.identity,'notes','Original note')).toBe(true);
    expect(state.book).toEqual(before);
    expect(state.undo).toEqual([]);
    expect(state.redo).toEqual(redo);
    expect(state.scopedChanges).toEqual(pending);
    expect(state.changed).toHaveBeenCalledTimes(1);
  });
  it('retains a metadata-only Notes change even when its source cell is already identical',()=>{
    const f=fixture(),details=ingredientKey(f.identity),literal='=Literal note';
    writeIngredientValues(f.book,f.identity,{notes:literal},undefined,undefined,false);
    f.book.foodCapture!.ingredientDetails[details].notes='Original metadata';
    const {state,apply}=controller(f.book),column=f.table.columns.find(column=>column.id===f.mapping.fields.notes)!,address=key(f.identity.row,column.column);
    expect(apply(f.identity,'notes',literal)).toBe(true);
    expect(state.undo).toHaveLength(1);
    expect(state.book.foodCapture!.ingredientDetails[details].notes).toBe(literal);
    const reverted=applyUndo(state.book,state.undo.at(-1)!).book;
    expect(reverted.sheets[1].cells[address].value).toBe(literal);
    expect(reverted.foodCapture!.ingredientDetails[details].notes).toBe('Original metadata');
  });
  it('finishes an unchanged active grid draft without adding history or scheduling a save',()=>{
    const f=fixture(),column=f.table.columns.find(column=>column.id===f.mapping.fields.notes)!;
    setInput(f.book,f.sheet,f.identity.row,column.column,"'Original note");
    const {state,mutate}=controller(f.book);
    state.draft='Original note';
    expect(mutate(f.sheet,f.identity.row,column.column,()=>{
      setInput(state.book,f.sheet,f.identity.row,column.column,"'Original note");
      state.draft=undefined;
    })).toBe(true);
    expect(state.draft).toBeUndefined();
    expect(state.undo).toEqual([]);
    expect(state.redo).toEqual([]);
    expect(state.changed).not.toHaveBeenCalled();
    expect(state.drawRowWindow).toHaveBeenCalledExactlyOnceWith(true,false);
    expect(state.renderStatus).toHaveBeenCalledTimes(1);
  });
  it('rolls back both the cell and Notes metadata when cell validation refuses the transaction',()=>{
    const f=fixture(),before=structuredClone(f.book),{state,apply}=controller(f.book);
    state.validateCellChanges=()=>{throw Error('Injected cell validation refusal');};
    expect(()=>apply(f.identity,'notes','Do not retain this source write')).toThrow('Injected cell validation refusal');
    expect(state.book).toEqual(before);
    expect(state.undo).toEqual([]);
    expect(state.changed).not.toHaveBeenCalled();
  });
  it.each(['food','notes','raw'] as const)('rejects a mapped %s destination which is another table header before changing source or history',field=>{
    const f=fixture(),column=f.table.columns.find(column=>column.id===f.mapping.fields[field])!,name=field==='raw'?'TRUE':'Other header';
    f.sheet.cells[key(f.identity.row,column.column)]={value:name};
    f.book.tables.push({id:'synthetic-overlap',name:'SyntheticOverlap',sheet:f.sheet.id,header:f.identity.row,rows:[f.sheet.rows[2].id],columns:[{id:'overlap-field',name,column:column.column}]});
    validateBook(f.book);
    const before=structuredClone(f.book),{state,apply}=controller(f.book);
    expect(()=>apply(f.identity,field,field==='raw'?'FALSE':'Do not replace')).toThrow('overlaps a table header');
    expect(state.book).toEqual(before);
    expect(state.undo).toEqual([]);
  });
  it('preserves consumed quantities and manual nutrition while queuing a linked recalculation review',()=>{
    const f=fixture(),linked=f.book.foodCapture!.foods[1];linked.values.calories='77';
    const values=structuredClone(linked.values),{state,apply}=controller(f.book);
    expect(apply(f.identity,'calories','200')).toBe(true);
    expect(state.book.foodCapture!.foods[1].values).toEqual(values);
    const review=state.book.foodCapture!.nutritionConflicts!.find(review=>review.kind!=='logged'&&review.food===linked.id);
    expect(review).toMatchObject({fields:['calories'],manual:{calories:'77'},calculated:{calories:'400'}});
  });
  it('delegates an existing saved field edit to the established stale-source review path',()=>{
    const f=fixture(),edit={values:{calories:'11'},base:{calories:'0'}};
    f.book.foodCapture!.ingredientEdits[ingredientKey(f.identity)]=edit;
    const {state,apply}=controller(f.book),before=structuredClone(state.book);
    expect(apply(f.identity,'calories','12')).toBe(false);
    expect(state.applyIngredientDraft).toHaveBeenCalledExactlyOnceWith(f.identity,{calories:'12'},{calories:'0'});
    expect(state.book).toEqual(before);
    expect(state.undo).toEqual([]);
  });
});
