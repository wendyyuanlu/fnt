import {describe,expect,it,vi} from 'vitest';
import {captureData,generateNutritionPrompt,newNutritionBatch,nutritionIngredientTypeTarget} from '../src/food-capture';
import {compile,Engine,scalar} from '../src/formula';
import * as formulaApi from '../src/formula';
import {blankSheet,clone,getCell,renameColumn,setInput,uid} from '../src/model';
import {ingredientTypeDropdown,selectIngredientType} from '../src/ingredient-type';
import {addIngredientTableRow} from '../src/ingredient-table';
import * as typeApi from '../src/ingredient-type';
import {converterReview,newConverterState,reviewNutritionTable} from '../src/nutrition-converter';
import {prepareNutritionApply,validateConverterReceipt} from '../src/nutrition-apply';
import {newStandaloneConverterState,preflightStandaloneImport,prepareStandaloneImport,standaloneDestinations,standaloneReview,standaloneSignature,standaloneTypeSelections,validateStandaloneReceipt} from '../src/nutrition-converter-import';
import {converterFields,converterLabels,mapNutritionTable,parseNutritionTable} from '../src/nutrition-table';
import {validateBook} from '../src/storage';
import {syntheticConverterBook} from './converter-polish-fixture';
import {capturedBatch} from './nutrition-captured-fixture';

function fixture(){
  const book=syntheticConverterBook(),table=book.tables[1],sheet=book.sheets[1],field=table.columns.find(column=>column.name==='Type')!;
  const source=blankSheet('Synthetic Type source',4,1),column=source.columns[0].id;
  ['Type','Solid','Liquid','Liquid'].forEach((value,index)=>setInput(book,source,source.rows[index].id,column,"'"+value));
  const options={id:uid(),name:'SyntheticTypes',sheet:source.id,header:source.rows[0].id,rows:source.rows.slice(1).map(row=>row.id),columns:[{id:uid(),column,name:'Type'}]};
  book.sheets.push(source);book.tables.push(options);
  const validation=sheet.validations[0];delete validation.values;
  validation.source=JSON.stringify(compile('=SyntheticTypes[Type]',book,sheet.id,table.rows[0],field.column));
  const batch=capturedBatch(captureData(book).builder),item=batch.items.find(item=>item.kind==='ingredient')!;
  for(const candidate of batch.items)candidate.selected=candidate===item;
  const target=nutritionIngredientTypeTarget(book,item),context=ingredientTypeDropdown(book,target,item.reference!.row),group=context.groups[0];
  item.typeSelection=selectIngredientType(book,target,item.reference!.row,group.id,group.choices[2]);
  batch.prompt=generateNutritionPrompt(batch);batch.generated=true;
  const headers=[...converterFields.map(field=>converterLabels[field]),'Type'],cells=[item.id,'Synthetic mochi','100','4','2','18','0','45','25','1','each','Liquid'];
  const raw=`Batch ID: ${batch.id}\n${headers.join(',')}\n${cells.join(',')}`,parsed=parseNutritionTable(raw);
  const review=converterReview({...newConverterState(batch.id),raw,processedRaw:raw,parsed,rows:mapNutritionTable(parsed)});
  return{book,batch,item,table,sheet,source,options,validation,target,review};
}
describe('captured Ingredient Type response and write-back',()=>{
  it('shares a write Engine while re-resolving a Type formula after each preceding Ingredient write',()=>{
    const {book,table,sheet,source,options}=fixture();
    const added=addIngredientTableRow(book),fields=new Map(table.columns.map(column=>[column.name,column.column]));
    for(const [field,value]of [['Ingredients',"'Synthetic second Ingredient"],['Grams','25'],['Amount','1'],['Unit',"'each"]]){
      setInput(book,sheet,added.row,fields.get(field)!,value);
    }
    setInput(book,source,options.rows[2],options.columns[0].column,'=IF(INDEX(Ingredients[Calories],1)=100,"Changed","Liquid")');
    const batch=captureData(book).builder=capturedBatch(newNutritionBatch(book,[45000],'Synthetic request'));
    for(const item of batch.items){
      item.selected=item.kind==='ingredient';
      if(!item.selected)continue;
      const target=nutritionIngredientTypeTarget(book,item),context=ingredientTypeDropdown(book,target,item.reference!.row),group=context.groups[0];
      item.typeSelection=selectIngredientType(book,target,item.reference!.row,group.id,group.choices[2]);
    }
    batch.generated=true;batch.prompt=generateNutritionPrompt(batch);
    const raw=`Batch ID: ${batch.id}\n${[...converterFields.map(field=>converterLabels[field]),'Type'].join(',')}\n`+
      batch.items.filter(item=>item.selected).map(item=>[item.id,item.name,'100','4','2','18','0','45','25','1','each','Liquid'].join(',')).join('\n');
    const parsed=parseNutritionTable(raw),review=converterReview({...newConverterState(batch.id),raw,processedRaw:raw,parsed,rows:mapNutritionTable(parsed)});
    const resolve=vi.spyOn(typeApi,'resolveIngredientTypeSelection'),before=clone(book),OriginalEngine=formulaApi.Engine;
    const engines=vi.spyOn(formulaApi,'Engine').mockImplementation(function(book){return new OriginalEngine(book);});
    try{
      const result=prepareNutritionApply(book,batch,review),writes=resolve.mock.calls.filter(call=>call[0]===result.book);
      const multipleRowEngines=engines.mock.calls.length;
      expect(writes).toHaveLength(2);expect(writes.every(call=>call[4] instanceof OriginalEngine)).toBe(true);
      expect(new Set(writes.map(call=>call[4])).size).toBe(1);
      expect(result.receipt.entries.map(entry=>entry.type)).toEqual(['Liquid','Changed']);
      expect(result.receipt.entries.every(entry=>entry.typeBinding?.row===options.rows[2])).toBe(true);
      expect(book).toEqual(before);validateBook(result.book);validateConverterReceipt(result.receipt);
      const single=clone(book),singleBatch=single.foodCapture!.builder!,first=singleBatch.items.find(item=>item.selected)!;
      for(const item of singleBatch.items)item.selected=item.id===first.id;
      singleBatch.prompt=generateNutritionPrompt(singleBatch);
      const singleRaw=raw.split('\n').slice(0,3).join('\n'),singleParsed=parseNutritionTable(singleRaw);
      const singleReview=converterReview({...newConverterState(singleBatch.id),raw:singleRaw,processedRaw:singleRaw,parsed:singleParsed,rows:mapNutritionTable(singleParsed)});
      engines.mockClear();prepareNutritionApply(single,singleBatch,singleReview);
      expect(multipleRowEngines).toBeGreaterThan(0);
      expect(engines.mock.calls.length).toBe(multipleRowEngines);
    }finally{engines.mockRestore();resolve.mockRestore();}
  });
  it('matches the captured Type exactly and applies its explicit duplicate-label binding without mutating input',()=>{
    const {book,batch,item,table,review}=fixture(),before=clone(book);
    expect(reviewNutritionTable(batch,review).issues).toEqual([]);
    const result=prepareNutritionApply(book,batch,review),field=table.columns.find(column=>column.name==='Type')!;
    expect(book).toEqual(before);
    expect(getCell(result.book.sheets[1],item.reference!.row,field.column).binding).toEqual(item.typeSelection!.binding);
    expect(result.receipt.entries[0]).toMatchObject({type:'Liquid',typeBinding:item.typeSelection!.binding});
    validateConverterReceipt(JSON.parse(JSON.stringify(result.receipt)));validateBook(result.book);
    const retry=prepareNutritionApply(result.book,result.book.foodCapture!.builder!,review,[result.receipt]);
    expect(retry.alreadyApplied).toBe(true);expect(retry.book).toEqual(result.book);
  });
  it('accepts omitted or blank optional response Type and preserves the captured selection without extra approval',()=>{
    for(const type of [undefined,'','  ']){
      const {book,batch,item,review}=fixture(),before=clone(book);
      if(type===undefined)delete review.rows[0].type;else review.rows[0].type=type;
      expect(reviewNutritionTable(batch,review).issues).toEqual([]);
      const result=prepareNutritionApply(book,batch,review),field=result.book.tables[1].columns.find(column=>column.name==='Type')!;
      expect(result.receipt.entries[0]).toMatchObject({type:'Liquid',typeBinding:item.typeSelection!.binding});
      expect(getCell(result.book.sheets[1],item.reference!.row,field.column).binding).toEqual(item.typeSelection!.binding);
      expect(book).toEqual(before);
      validateConverterReceipt(result.receipt);validateBook(result.book);
    }
  });
  it('rejects changed or uncaptured response Type and remapped or deleted dropdown sources atomically',()=>{
    for(const kind of ['changed','uncaptured','source','deleted'] as const){
      const {book,batch,item,source,validation,review}=fixture();
      if(kind==='changed')review.rows[0].type='Solid';
      if(kind==='uncaptured')delete item.typeSelection;
      if(kind==='source')validation.values=['Liquid'];
      if(kind==='deleted')source.rows=source.rows.filter(row=>row.id!==item.typeSelection!.binding!.row);
      const before=clone(book);
      expect(()=>prepareNutritionApply(book,batch,review)).toThrow();
      expect(book).toEqual(before);
    }
  });
  it('keeps the same captured binding across source field and label renames while comparing Gemini to the original selected value',()=>{
    const {book,batch,item,source,options,review}=fixture();
    renameColumn(book,options,options.columns[0].id,'Renamed Type');
    setInput(book,source,item.typeSelection!.binding!.row,options.columns[0].column,"'Beverage");
    const result=prepareNutritionApply(book,batch,review),field=result.book.tables[1].columns.find(column=>column.name==='Type')!;
    expect(result.receipt.entries[0].type).toBe('Beverage');
    expect(result.receipt.entries[0].source).toMatchObject({typeSelection:{value:'Liquid'}});
    expect(scalar(new Engine(result.book).cell(result.book.sheets[1].id,item.reference!.row,field.column))).toBe('Beverage');
    validateConverterReceipt(result.receipt);
  });
  it('rejects a retry whose captured selection switches to another equal-label binding',()=>{
    const {book,batch,item,target,review}=fixture(),result=prepareNutritionApply(book,batch,review);
    const changed=clone(capturedBatch(result.book.foodCapture!.builder)),current=changed.items.find(candidate=>candidate.id===item.id)!;
    const context=ingredientTypeDropdown(result.book,target,item.reference!.row),group=context.groups[0];
    current.typeSelection=selectIngredientType(result.book,target,item.reference!.row,group.id,group.choices[1]);
    const before=clone(result.book);
    expect(()=>prepareNutritionApply(result.book,changed,review,[result.receipt])).toThrow(new Error('The captured nutrition request changed or is unknown. Reopen the matching review before applying.'));
    expect(result.book).toEqual(before);
  });
  it('continues applying legacy tracked nutrition without a captured or returned Type',()=>{
    const {book,batch,item,review}=fixture();
    delete item.typeSelection;delete review.rows[0].type;
    batch.prompt=generateNutritionPrompt(batch);
    const result=prepareNutritionApply(book,batch,review);
    expect(result.receipt.entries[0]).not.toHaveProperty('type');
    validateConverterReceipt(result.receipt);
  });
  it('requires applied Type evidence whenever a tracked receipt retains a captured selection',()=>{
    const {book,batch,review}=fixture(),result=prepareNutritionApply(book,batch,review),malformed=clone(result.receipt);
    delete malformed.entries[0].type;delete malformed.entries[0].typeBinding;
    expect(()=>validateConverterReceipt(malformed)).toThrow('applied Ingredient Type receipt');
  });
  it('writes an explicitly selected standalone Type binding, retains legacy literal receipts, and never guesses duplicate labels',()=>{
    const {book,table}=fixture(),state=newStandaloneConverterState(),target=standaloneDestinations(book).find(target=>target.kind==='ingredients')!;
    state.target=target;state.raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Type\nInvented ingredient,100,4,2,18,0,45,Liquid';
    state.parsed=parseNutritionTable(state.raw);state.processedRaw=state.raw;state.rows=mapNutritionTable(state.parsed);state.types=['Liquid'];
    expect(()=>prepareStandaloneImport(book,standaloneReview(state))).toThrow(new Error('Row 1: this label has no unique existing Type option. Choose an existing Type or leave it blank.'));
    const mapped={table:target.table,column:target.fields.type!},context=ingredientTypeDropdown(book,mapped),group=context.groups[0];
    const selection=selectIngredientType(book,mapped,undefined,group.id,group.choices[2]);state.typeSelections=[selection];
    const before=clone(book),review=standaloneReview(state),result=prepareStandaloneImport(book,review),row=result.receipt.entries[0].target.row,field=table.columns.find(column=>column.name==='Type')!;
    expect(book).toEqual(before);expect(getCell(result.book.sheets[1],row,field.column).binding).toEqual(selection.binding);
    validateStandaloneReceipt(JSON.parse(JSON.stringify(result.receipt)));
    expect(prepareStandaloneImport(result.book,review,[result.receipt]).alreadyApplied).toBe(true);
    const reordered=clone(review),binding=selection.binding!;
    reordered.typeSelections=[{definition:selection.definition,group:selection.group,validation:selection.validation,
      target:{column:selection.target.column,table:selection.target.table},source:selection.source,
      binding:{column:binding.column,row:binding.row,table:binding.table},value:selection.value}];
    expect(prepareStandaloneImport(result.book,JSON.parse(JSON.stringify(reordered)),[result.receipt]).alreadyApplied).toBe(true);
    const malformed=clone(result.receipt);malformed.review.rows[0].type='Solid';
    malformed.signature=standaloneSignature(malformed.review);
    expect(()=>validateStandaloneReceipt(malformed)).toThrow('returned Type must match');
    const literal=clone(book);literal.sheets[1].validations[0].values=['Liquid'];delete state.typeSelections;
    const legacy=prepareStandaloneImport(literal,standaloneReview(state));validateStandaloneReceipt(legacy.receipt);
    expect(legacy.receipt.entries[0]).not.toHaveProperty('typeSelection');
  });
  it('blocks standalone deleted and remapped Type sources without touching the workbook',()=>{
    for(const kind of ['deleted','remapped'] as const){
      const {book,source,validation}=fixture(),state=newStandaloneConverterState(),target=standaloneDestinations(book).find(target=>target.kind==='ingredients')!;
      state.target=target;state.raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Type\nInvented ingredient,100,4,2,18,0,45,Liquid';
      state.parsed=parseNutritionTable(state.raw);state.processedRaw=state.raw;state.rows=mapNutritionTable(state.parsed);state.types=['Liquid'];
      const mapped={table:target.table,column:target.fields.type!},context=ingredientTypeDropdown(book,mapped),group=context.groups[0];
      const selection=selectIngredientType(book,mapped,undefined,group.id,group.choices[2]);state.typeSelections=[selection];
      if(kind==='deleted')source.rows=source.rows.filter(row=>row.id!==selection.binding!.row);
      else validation.values=['Liquid'];
      const before=clone(book);
      expect(()=>prepareStandaloneImport(book,standaloneReview(state))).toThrow();
      expect(book).toEqual(before);
    }
  });
  it('resolves options and a multirow standalone preflight in one fresh context per operation',()=>{
    const {book}=fixture(),state=newStandaloneConverterState(),target=standaloneDestinations(book).find(target=>target.kind==='ingredients')!;
    const resolve=vi.spyOn(typeApi,'ingredientTypeDropdown');
    try{
      const selections=standaloneTypeSelections(book,target);
      expect(resolve).toHaveBeenCalledTimes(1);
      state.target=target;state.raw=['Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Type',...Array.from({length:100},()=> 'Invented ingredient,100,4,2,18,0,45,Liquid')].join('\n');
      state.parsed=parseNutritionTable(state.raw);state.processedRaw=state.raw;
      state.rows=mapNutritionTable(state.parsed);state.types=state.rows.map(()=>'Liquid');state.typeSelections=state.rows.map(()=>clone(selections[2]));
      resolve.mockClear();
      const before=clone(book),result=preflightStandaloneImport(book,standaloneReview(state));
      expect(resolve).toHaveBeenCalledTimes(1);
      expect(result.types).toHaveLength(100);
      expect(result.types!.every(type=>JSON.stringify(type.choice.binding)===JSON.stringify(selections[2].binding))).toBe(true);
      expect(book).toEqual(before);
    }finally{resolve.mockRestore();}
  });
  it('revalidates Type after structural writes, including changed formulas and inherited empty-table validation',()=>{
    for(const change of ['rename','remove','empty'] as const){
      const {book,table,source,validation,item}=fixture(),state=newStandaloneConverterState(),target=standaloneDestinations(book).find(target=>target.kind==='ingredients')!;
      if(change==='empty'){table.rows=[];validation.rows=[table.header];}
      else setInput(book,source,item.typeSelection!.binding!.row,source.columns[0].id,
        `=IF(COUNTA(Ingredients[Ingredients])=1,"Liquid","${change==='rename'?'Beverage':''}")`);
      state.target=target;state.raw='Food,Calories,Protein,Fat,Carbs,Sugar,Sodium,Type\nInvented ingredient,100,4,2,18,0,45,Liquid';
      state.parsed=parseNutritionTable(state.raw);state.processedRaw=state.raw;state.rows=mapNutritionTable(state.parsed);state.types=['Liquid'];
      const mapped={table:target.table,column:target.fields.type!},context=ingredientTypeDropdown(book,mapped),group=context.groups[0];
      const choice=group.choices.find(choice=>choice.binding?.row===item.typeSelection!.binding!.row)!;
      const selection=selectIngredientType(book,mapped,undefined,group.id,choice);state.typeSelections=[selection];
      const before=clone(book);
      if(change==='remove')expect(()=>prepareStandaloneImport(book,standaloneReview(state))).toThrow('selected Type option');
      else{
        const result=prepareStandaloneImport(book,standaloneReview(state)),entry=result.receipt.entries[0],column=table.columns.find(column=>column.name==='Type')!;
        expect(entry.type).toBe(change==='rename'?'Beverage':'Liquid');
        expect(entry.typeSelection).toEqual(selection);
        expect(getCell(result.book.sheets[1],entry.target.row,column.column).binding).toEqual(selection.binding);
        validateStandaloneReceipt(result.receipt);
      }
      expect(book).toEqual(before);
    }
  });
});
