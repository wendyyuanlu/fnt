import {describe,expect,it} from 'vitest';
import {converterFields,converterLabels,hasNutritionTableIdentity,mapNutritionTable,parseNutritionTable,separateDescription,strictNutritionNumber} from '../src/nutrition-table';
import {converterReview,importTableReview,includeCapturedLinkedDrafts,newConverterState,remapConverterTable,reviewNutritionTable,validateConverterState} from '../src/nutrition-converter';
import type {NutritionBatch,NutritionItem} from '../src/food-capture';
import {ensureNutritionFlow,newNutritionBatch,nutritionFlow,validateFoodCapture} from '../src/food-capture';
import {syntheticConverterBook} from './converter-polish-fixture';
import {generateNutritionRequest,nutritionResponseRequest,replaceNutritionRequest,resolveNutritionResponseBatch,stageNutritionRequestReview} from '../src/nutrition-requests';
import {prepareNutritionApply} from '../src/nutrition-apply';
import {newStandaloneConverterState} from '../src/nutrition-converter-import';
import photoPrompt from '../src/nutrition-photos-prompt.txt?raw';

const header=converterFields.map(field=>converterLabels[field]);
const cells=['I00001','Rice','100','2','1','20','0','3','','',''];
const markdown=(row=cells)=>`Batch ID: batch-1\n\n| ${header.join(' | ')} |\n| ${header.map(()=>'---').join(' | ')} |\n| ${row.join(' | ')} |`;
function batch(kind:NutritionItem['kind']='draft'):NutritionBatch{
  return{id:'batch-1',created:'',days:[45000],multiDay:false,generated:true,selectOpen:false,reviewNames:false,promptOpen:false,template:'',prompt:'',items:[{id:'I00001',key:'key',kind,name:'Rice',originalName:'Rice',selected:true,includeNotes:false,values:{weight:'47'},restaurant:'',date:45000,source:{row:'draft',part:'part'},photos:[],basis:'',missing:[],fingerprint:'snapshot'}]};
}
function review(source=markdown(),kind:NutritionItem['kind']='draft'){
  const parsed=parseNutritionTable(source);
  return reviewNutritionTable(batch(kind),{batch:parsed.batch,rows:mapNutritionTable(parsed),choices:{},removeDescription:false});
}
describe('nutrition table parser and tracked review',()=>{
  it.each([
    {amount:'',unit:''},{amount:'2',unit:''},{amount:'',unit:'each'},{amount:'2',unit:'each'},
  ])('accepts estimated Grams while preserving each omitted Ingredient quantity: %j',quantities=>{
    const request=batch('ingredient');request.items[0].values={food:'Rice',weight:'',...quantities};
    const parsed=parseNutritionTable(markdown(['I00001','Rice','100','2','1','20','0','3','80',quantities.amount,quantities.unit]));
    const input={batch:request.id,rows:mapNutritionTable(parsed),choices:{},removeDescription:false};
    const result=reviewNutritionTable(request,input);
    expect(result.issues).toEqual([]);expect(result.items[0].values).toMatchObject({weight:'80',...quantities});
    for(const weight of ['','0','-1','not grams'])expect(reviewNutritionTable(request,{...input,rows:input.rows.map(row=>({...row,weight}))}).issues.length).toBeGreaterThan(0);
    request.items[0].values.weight='40';
    expect(reviewNutritionTable(request,input).issues[0].message).toContain('captured reference');
    const preserved=reviewNutritionTable(request,{...input,rows:input.rows.map(row=>({...row,weight:'40'}))});
    expect(preserved.issues).toEqual([]);expect(preserved.items[0].values).toMatchObject({weight:'40',...quantities});
  });
  it('resolves known requests from either import entry without treating their Batch or Item IDs as orphaned',()=>{
    for(const knownFlow of ['master','ingredients'] as const){
      const book=syntheticConverterBook(),request=structuredClone(book.foodCapture!.builder!),openFlow=knownFlow==='master'?'ingredients':'master';
      request.generated=true;
      if(knownFlow==='ingredients')request.scope=knownFlow;else delete request.scope;
      const open=ensureNutritionFlow(book,openFlow);delete open.builder;delete open.builderRequest;delete open.requestHistory;
      ensureNutritionFlow(book,knownFlow).builder=request;
      const item=request.items.find(item=>item.selected)!;
      const parsed=parseNutritionTable(markdown([item.id,...cells.slice(1)]));parsed.batch=request.id;
      expect(resolveNutritionResponseBatch(book,parsed,openFlow)).toBe(request);
      parsed.batch='';
      expect(resolveNutritionResponseBatch(book,parsed,openFlow)).toBe(request);
      expect(resolveNutritionResponseBatch(book,{...parsed,batch:request.id},knownFlow)).toBe(request);
    }
  });
  it('checks retained opposite-flow histories and recovered aliases without repeated history lookup',()=>{
    const book=syntheticConverterBook(),open=ensureNutritionFlow(book,'master'),other=ensureNutritionFlow(book,'ingredients');
    delete open.builder;delete open.builderRequest;delete open.requestHistory;
    const request=batch('ingredient');request.scope='ingredients';
    other.requestHistory=Array.from({length:64},(_,index)=>{
      const retained=structuredClone(request);retained.id=`retained-${index}`;retained.items[0].id=`item-${index}`;
      return{id:retained.id,batch:retained};
    });
    const parsed=parseNutritionTable(markdown());parsed.batch='';
    parsed.rows[0][0]='item-63';
    expect(resolveNutritionResponseBatch(book,parsed)).toBe(other.requestHistory[63].batch);
    parsed.rows[0][0]='unknown-response';
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('original request is missing');
    other.requestHistory[63].batch.recovery={responseBatch:'returned-batch',itemIds:{'returned-alias':'item-63'}};
    parsed.rows[0][0]='returned-alias';
    expect(resolveNutritionResponseBatch(book,parsed)).toBe(other.requestHistory[63].batch);
    other.builderRequest='absent-bound-request';
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('no matching captured request');
  });
  it('refuses cross-flow identity collisions and mixed requests instead of choosing a panel or matching names',()=>{
    const book=syntheticConverterBook(),master=batch(),ingredient=batch('ingredient');
    book.foodCapture!.builder=master;ingredient.id='ingredient-request';ingredient.scope='ingredients';
    ensureNutritionFlow(book,'ingredients').builder=ingredient;
    const parsed=parseNutritionTable(markdown());parsed.batch='';
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('more than one captured request');
    expect(resolveNutritionResponseBatch(book,{...parsed,batch:ingredient.id})).toBe(ingredient);
    ingredient.items[0].id='ingredient-item';parsed.rows.push(['ingredient-item',...cells.slice(1)]);
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('different captured requests');
    ingredient.id=master.id;
    expect(()=>resolveNutritionResponseBatch(book,{...parsed,batch:master.id})).toThrow('more than one nutrition flow');
  });
  it.each([false,true])('stages and applies an Ingredient response in Master while preserving independent builders and standalone reviews (generated entry: %s)',generated=>{
    const book=syntheticConverterBook(),masterBatch=generated?generateNutritionRequest(book):book.foodCapture!.builder!;
    if(!generated)masterBatch.generated=false;
    ensureNutritionFlow(book,'ingredients').builder=newNutritionBatch(book,[],'Ingredient request',undefined,'ingredients');
    const ingredientBatch=generateNutritionRequest(book,'ingredients'),item=ingredientBatch.items[0];
    const master=nutritionFlow(book,'master')!,ingredientFlow=nutritionFlow(book,'ingredients')!;
    expect(item.kind).toBe('ingredient');
    const localStandalone=newStandaloneConverterState();localStandalone.raw='Retain Master input';
    const originalStandalone=newStandaloneConverterState();originalStandalone.raw='Retain Ingredients input';
    master.converter??=newConverterState(masterBatch.id);
    master.converter!.standalone=localStandalone;ingredientFlow.converter!.standalone=originalStandalone;
    const beforeMaster=structuredClone(master.builder),beforeIngredient=structuredClone(ingredientFlow.builder);
    const raw=`Batch ID: ${ingredientBatch.id}\nItem ID,Dish Name,Calories (kcal),Protein (g),Fat (g),Carbs (g),Sugar (g),Sodium (mg),Grams,Amount,Unit\n${item.id},Synthetic mochi,100,2,1,20,0,3,25,1,each`;
    const parsed=parseNutritionTable(raw),review={...newConverterState(ingredientBatch.id,localStandalone),raw,html:'',processedRaw:raw,parsed,rows:mapNutritionTable(parsed)};
    stageNutritionRequestReview(book,review,'master');
    expect(master.builder).toEqual(beforeMaster);expect(ingredientFlow.builder).toEqual(beforeIngredient);
    expect(master.requestHistory?.some(entry=>entry.id===ingredientBatch.id)??false).toBe(false);
    if(generated)expect(master.requestHistory!.find(entry=>entry.id===masterBatch.id)!.converter!.standalone!.raw).toBe('Retain Master input');
    else{
      master.builder!.items[0].selected=false;validateFoodCapture(book.foodCapture);
      master.builder!.items[0].selected=beforeMaster!.items[0].selected;
    }
    expect(master.converter!.standalone!.raw).toBe('Retain Master input');
    expect(ingredientFlow.converter!.standalone!.raw).toBe('Retain Ingredients input');
    expect(nutritionResponseRequest(book,review.batch)).toEqual(ingredientBatch);
    const prepared=prepareNutritionApply(book,ingredientBatch,importTableReview(review,ingredientBatch));
    prepared.book.foodCapture!.nutritionReceipts=[prepared.receipt];
    stageNutritionRequestReview(prepared.book,{...review,status:'applied'},'master');
    expect(prepared.book.sheets[0]).toEqual(book.sheets[0]);
    expect(prepareNutritionApply(prepared.book,ingredientBatch,importTableReview(review,ingredientBatch),[prepared.receipt]).alreadyApplied).toBe(true);
    validateFoodCapture(prepared.book.foodCapture);
    replaceNutritionRequest(book,newNutritionBatch(book,[45000],'New Master request'),'master');
    expect(nutritionFlow(book,'ingredients')!.builder).toEqual(beforeIngredient);
    expect(nutritionFlow(book,'ingredients')!.requestHistory!.find(entry=>entry.id===ingredientBatch.id)!.converter!.raw).toBe(raw);
    validateFoodCapture(book.foodCapture);
  });
  it('retains a captured Ingredient Type when the optional response Type is absent or blank, but rejects a conflicting supplied Type',()=>{
    const request=batch('ingredient'),item=request.items[0];
    if(item.kind!=='ingredient')throw Error('Missing captured Ingredient fixture.');
    item.typeSelection={target:{table:'ingredients',column:'type'},validation:'validation',group:'group',definition:'definition',value:'premade'};
    const selection=structuredClone(item.typeSelection),row=mapNutritionTable(parseNutritionTable(markdown()))[0];
    row.weight='47';
    for(const type of [undefined,'',' ']){
      row.type=type;
      expect(reviewNutritionTable(request,{batch:request.id,rows:[row],choices:{},removeDescription:false}).issues).toEqual([]);
      expect(item.typeSelection).toEqual(selection);
    }
    row.type='Homemade';
    expect(reviewNutritionTable(request,{batch:request.id,rows:[row],choices:{},removeDescription:false}).issues[0].message).toContain('Returned Type must match');
    expect(item.typeSelection).toEqual(selection);
  });
  it('does not require a captured Type when AI returns an optional Type label',()=>{
    const row=mapNutritionTable(parseNutritionTable(markdown()))[0];
    row.type='premade';
    const checked=reviewNutritionTable(batch(),{batch:'batch-1',rows:[row],choices:{},removeDescription:false});
    expect(checked.issues).toEqual([]);
    expect(checked.items).toHaveLength(1);
    expect(checked.items[0].values).not.toHaveProperty('type');
  });
  it('ignores detached Markdown closing pipes with blank lines and nonbreaking spaces',()=>{
    const headings=header.slice(1),row=[...cells.slice(1,8),'14','1','package'];
    const input=`| ${headings.join(' | ')} |\n\n| ${headings.map(()=>'---').join(' | ')} |\n\n`+
      Array.from({length:6},(_,index)=>`| ${[...row.slice(0,1).map(name=>name+index),...row.slice(1)].join(' | ')}\n\n\n\u00a0|`).join('\n\n');
    const parsed=parseNutritionTable(input);
    expect(parsed.rows).toHaveLength(6);
    expect(parsed.rows.every(cells=>cells.length===headings.length)).toBe(true);
    expect(mapNutritionTable(parsed).map(row=>row.name)).toEqual(['Rice0','Rice1','Rice2','Rice3','Rice4','Rice5']);
  });
  it('still rejects incomplete Markdown rows rather than discarding their data',()=>{
    expect(()=>parseNutritionTable('| Dish Name | Grams |\n| --- | --- |\n| Incomplete |\n\u00a0|')).toThrow('has 1 cells; expected 2');
  });
  it('recognizes identity-bearing tables even when IDs are blank or remapped away',()=>{
    const parsed=parseNutritionTable(markdown(['',...cells.slice(1)]).replace('Batch ID: batch-1',''));
    expect(hasNutritionTableIdentity(parsed)).toBe(true);
    parsed.mapping[0]='extra';
    expect(hasNutritionTableIdentity(parsed)).toBe(true);
    parsed.headers[0]='**Item_ID**';
    expect(hasNutritionTableIdentity(parsed)).toBe(true);
    const plain=parseNutritionTable('Food,Calories\nRice,100');
    expect(hasNutritionTableIdentity(plain)).toBe(false);
    plain.batch='unknown';
    expect(hasNutritionTableIdentity(plain)).toBe(true);
  });
  it('does not silently classify a malformed Batch ID with an ID-less table as new rows',()=>{
    for(const id of ['','<supplied-batch-id>','unknown?']){
      expect(()=>parseNutritionTable(`Batch ID: ${id}\nFood,Calories\nRice,100`)).toThrow('complete original Batch ID');
    }
  });
  it('accepts the Photo prompt CSV header with quoted commas, quotes, literal pipes and an unresolved Type',()=>{
    const header=photoPrompt.split(/\r?\n/).find(line=>line.startsWith('Dish Name,Calories (kcal),'))!;
    const parsed=parseNutritionTable(`${header}\n"Cracker, ""Original"" | Snack",100,2,3,20,1,25,30,1,"each",""`);
    expect(parsed.headers).toHaveLength(11);expect(parsed.rows[0]).toHaveLength(11);
    expect(mapNutritionTable(parsed)[0]).toMatchObject({id:'',name:'Cracker, "Original" | Snack',calories:'100',weight:'30',amount:'1',unit:'each',type:''});
    expect(parsed.batch).toBe('');
  });
  it('resolves Batch-free logged correction histories only when every returned ID has the same exact destination',()=>{
    const book=syntheticConverterBook(),batch=book.foodCapture!.builder!,item=batch.items.find(item=>item.kind==='logged')!;
    if(item.kind!=='logged')throw Error('Missing synthetic logged request');
    const parsed=parseNutritionTable(markdown([item.id,...cells.slice(1)]).replace('Batch ID: batch-1',''));
    const other=structuredClone(batch);other.id='same-target-correction';
    book.foodCapture!.requestHistory=[{id:other.id,batch:other}];
    expect(resolveNutritionResponseBatch(book,parsed).items.find(row=>row.id===item.id)).toMatchObject({source:item.source});
    const changed=other.items.find(row=>row.id===item.id)!;
    if(changed.kind!=='logged')throw Error('Missing synthetic logged request');
    changed.source.table='a-different-table-with-the-same-row-label';
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('more than one captured request');
  });
  it('resolves a missing Batch line only from a unique captured selection of exact Item IDs',()=>{
    const book=syntheticConverterBook(),batch=book.foodCapture!.builder!,item=batch.items.find(item=>item.kind==='ingredient')!;
    const parsed=parseNutritionTable(markdown([item.id,...cells.slice(1)]).replace('Batch ID: batch-1','')),before=structuredClone(parsed);
    expect(resolveNutritionResponseBatch(book,parsed).id).toBe(batch.id);
    expect(parsed).toEqual(before);
    const other={...structuredClone(batch),id:'another-captured-request'};
    book.foodCapture!.requestHistory=[{id:other.id,batch:other}];
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('more than one captured request');
    for(const item of batch.items)item.selected=false;
    expect(resolveNutritionResponseBatch(book,parsed).id).toBe(other.id);
    parsed.batch='unknown';
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('original request is missing');
  });
  it('does not resolve missing Batch IDs by names, positions, duplicate IDs or unselected items',()=>{
    const book=syntheticConverterBook(),batch=book.foodCapture!.builder!,item=batch.items[0];
    const parsed=parseNutritionTable(markdown([item.id,...cells.slice(1)]).replace('Batch ID: batch-1',''));
    expect(resolveNutritionResponseBatch(book,parsed,'ingredients')).toBe(batch);
    parsed.rows.push([...parsed.rows[0]]);
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('Duplicate');
    parsed.rows.pop();item.selected=false;
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('original request is missing');
    item.selected=true;parsed.rows[0][0]='I99999';
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('original request is missing');
  });
  it('resolves retained responses with linear history reads and the captured builder binding',()=>{
    const book=syntheticConverterBook(),batch=book.foodCapture!.builder!,item=batch.items[0];
    const parsed=parseNutritionTable(markdown([item.id,...cells.slice(1)]).replace('Batch ID: batch-1',''));
    let historyReads=0;
    const history=Array.from({length:128},(_,index)=>{
      const captured=structuredClone(batch);
      if(index<127){
        captured.id=`history-${index}`;
        for(const item of captured.items)item.id=`history-${index}-${item.id}`;
      }
      return{get id(){historyReads++;return captured.id;},batch:captured};
    });
    book.foodCapture!.requestHistory=history;book.foodCapture!.builderRequest=batch.id;
    expect(resolveNutritionResponseBatch(book,parsed)).toBe(history.at(-1)!.batch);
    expect(historyReads).toBeLessThanOrEqual(4*history.length);
  });
  it('preserves active, retained, flow and builder binding guards during indexed response lookup',()=>{
    const book=syntheticConverterBook(),state=book.foodCapture!,batch=state.builder!,item=batch.items[0],captured=structuredClone(batch);
    const parsed=parseNutritionTable(markdown([item.id,...cells.slice(1)]).replace('Batch ID: batch-1',''));
    state.requestHistory=[{id:batch.id,batch:captured}];state.builderRequest=batch.id;
    batch.items[0].name='Uncaptured working edit';
    expect(resolveNutritionResponseBatch(book,parsed)).toBe(captured);
    captured.generated=false;
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('no matching captured request');
    captured.generated=true;state.builderRequest='unknown';
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('no matching captured request');
    delete state.builderRequest;
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('active and retained');
    captured.scope='ingredients';
    expect(()=>resolveNutritionResponseBatch(book,parsed)).toThrow('another flow or identity');
  });
  it('maps Gemini total nutrient headings and keeps missing Sugar editable and unknown, never Fiber or zero',()=>{
    const parsed=parseNutritionTable('| Item ID | Dish Name | Grams | Amount | Unit | Calories (kcal) | Protein (g) | Total Fat (g) | Total Carbs (g) | Fiber (g) | Sodium (mg) |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n| I00001 | Synthetic snack | 12 | 1 | each | 57 | 0.7 | 3.0 | 7.0 | 0.2 | 28 |');
    const row=mapNutritionTable(parsed)[0];
    expect(row).toMatchObject({fat:'3.0',carbs:'7.0',sugar:'',weight:'12',amount:'1',unit:'each'});
    expect(parsed.mapping[9]).toBe('extra');
    expect(()=>strictNutritionNumber(row.sugar,'Sugar')).toThrow('blank is not zero');
  });
  it('does not turn a captured linked Draft into a table import without a processed response',()=>{
    const b=syntheticConverterBook(true).foodCapture!.builder!,state=newConverterState(b.id);
    includeCapturedLinkedDrafts(state,b);
    const before=structuredClone(state);
    expect(()=>importTableReview(state,b)).toThrow('Process the current paste');
    expect(state).toEqual(before);
  });
  it('excludes legacy linked choices only from the table response without changing saved or explicit linked reviews',()=>{
    const b=syntheticConverterBook(true).foodCapture!.builder!,raw=markdown().replace('batch-1',b.id),parsed=parseNutritionTable(raw);
    const state={...newConverterState(b.id),raw,processedRaw:raw,parsed,rows:mapNutritionTable(parsed)};
    includeCapturedLinkedDrafts(state,b);
    const before=structuredClone(state);
    expect(importTableReview(state,b)).toEqual({...converterReview(state),linkedChoices:{}});
    expect(converterReview(state).linkedChoices).toEqual(before.linkedChoices);
    expect(state).toEqual(before);
  });
  it('omits only captured linked preview choices while retaining actual response and unknown-key safeguards',()=>{
    const book=syntheticConverterBook(),b=book.foodCapture!.builder!,raw=markdown().replace('batch-1',b.id),parsed=parseNutritionTable(raw),item=b.items.find(item=>item.kind==='ingredient')!;
    const state={...newConverterState(b.id),raw,processedRaw:raw,parsed,rows:mapNutritionTable(parsed),preview:{[b.linkedIntents![0].key]:{overwriteMaster:true},[item.key]:{reference:{weight:'25'}},unknown:{ingredient:true}}};
    const before=structuredClone(state);
    expect(importTableReview(state,b).preview).toEqual({[item.key]:{reference:{weight:'25'}},unknown:{ingredient:true}});
    expect(()=>importTableReview(state,{...b,id:'wrong-request'})).toThrow('another Batch ID');
    expect(state).toEqual(before);
  });
  it('automatically includes captured linked Drafts and preserves saved manual and destination decisions',()=>{
    const b=syntheticConverterBook(true).foodCapture!.builder!,state=newConverterState(b.id),intent=b.linkedIntents![0];
    state.linkedChoices[intent.key]={include:false,manual:'keep',target:{sheet:'chosen-sheet',table:'chosen-table'}};
    const before=structuredClone(b);
    expect(includeCapturedLinkedDrafts(state,b)).toBe(true);
    expect(state.linkedChoices[intent.key]).toEqual({include:true,manual:'keep',target:{sheet:'chosen-sheet',table:'chosen-table'}});
    expect(converterReview(state).linkedChoices).toEqual(state.linkedChoices);
    expect(includeCapturedLinkedDrafts(state,b)).toBe(false);
    expect(b).toEqual(before);
  });
  it('includes only captured selected-day linked Drafts without adding out-of-scope choices',()=>{
    const b=syntheticConverterBook(true).foodCapture!.builder!,state=newConverterState(b.id),intent=b.linkedIntents![0];
    b.linkedIntents!.push({...structuredClone(intent),key:'outside-day',date:intent.date+1});
    expect(includeCapturedLinkedDrafts(state,b)).toBe(true);
    expect(state.linkedChoices).toEqual({[intent.key]:{include:true}});
  });
  it('does not rewrite standalone, mismatched-batch or already-applied reviews',()=>{
    const b=syntheticConverterBook(true).foodCapture!.builder!;
    for(const change of [{mode:'untracked' as const},{batch:'another-batch'},{status:'applied' as const}]){
      const state={...newConverterState(b.id),...change},before=structuredClone(state);
      expect(includeCapturedLinkedDrafts(state,b)).toBe(false);
      expect(state).toEqual(before);
    }
  });
  it('preserves blank quantities, real zeros and escaped literal pipes inside fenced Markdown',()=>{
    const row=[...cells];row[1]='Rice \\| noodles';
    const parsed=parseNutritionTable('```markdown\n'+markdown(row)+'\n```');
    expect(mapNutritionTable(parsed)[0]).toMatchObject({name:'Rice | noodles',weight:'',sugar:'0'});
    expect(review().issues).toEqual([]);
    expect(review().items[0].values.weight).toBe('47');
  });
  it('handles quoted commas, escaped quotes, multiline cells and blank trailing CSV/TSV cells',()=>{
    for(const delimiter of [',','\t']){
      const row=[...cells];row[1]='"Rice, ""soup""\nwith vegetables"';
      const parsed=parseNutritionTable(`Batch ID: batch-1\n${header.join(delimiter)}\n${row.join(delimiter)}`);
      expect(mapNutritionTable(parsed)[0]).toMatchObject({name:'Rice, "soup"\nwith vegetables',unit:''});
    }
  });
  it.each(['','-1','1,200','~2','1g','1e3','Infinity','NaN','1/2'])('rejects invalid required numeric cell %j',text=>{
    expect(()=>strictNutritionNumber(text,'protein')).toThrow();
  });
  it('rejects unclosed quotes, ragged rows, duplicated Batch lines and incompatible mapped units',()=>{
    expect(()=>parseNutritionTable(header.join(',')+'\n"I00001,')).toThrow('Unclosed');
    expect(()=>parseNutritionTable(markdown().replace('| 100 |','| 100 | 9 |'))).toThrow('cells');
    expect(()=>parseNutritionTable('Batch ID: batch-1\n'+markdown())).toThrow('exactly one');
    const parsed=parseNutritionTable(markdown());parsed.headers[7]='Sodium (g)';
    expect(()=>mapNutritionTable(parsed)).toThrow('incompatible units');
    parsed.headers[7]='Sodium (mg)';parsed.mapping[7]='calories';
    expect(()=>mapNutritionTable(parsed)).toThrow('only once');
  });
  it('does not select a literal quoted pipe as the CSV delimiter',()=>{
    const parsed=parseNutritionTable(`Batch ID: batch-1\n${header.join(',')},"Description | context"\n${cells.join(',')},"A | B"`);
    expect(mapNutritionTable(parsed)[0].id).toBe('I00001');expect(parsed.rows[0][11]).toBe('A | B');
  });
  it.each(['Sodium (g/serving)','Sodium (g per serving)','Sodium grams per serving'])('blocks qualified sodium gram units: %s',header=>{
    const parsed=parseNutritionTable(markdown());parsed.headers[7]=header;parsed.mapping[7]='sodium';
    expect(()=>mapNutritionTable(parsed)).toThrow('incompatible units');
  });
  it('never matches by a translated name, position or an unknown, duplicate or wrong-batch identity',()=>{
    const row=[...cells];row[1]='Translated meal';
    expect(review(markdown(row)).issues).toEqual([]);
    row[0]='I99999';expect(review(markdown(row)).issues.map(issue=>issue.message).join()).toContain('unknown');
    expect(review(markdown().replace('batch-1','wrong')).issues[0].message).toContain('Batch ID');
    expect(review(markdown()+'\n| '+cells.join(' | ')+' |').issues[0].message).toContain('Duplicate');
  });
  it('blocks unexplained missing requests without requiring a nutrition-replacement approval',()=>{
    const b=batch(),parsed=parseNutritionTable(markdown()),rows=mapNutritionTable(parsed);
    b.items.push({...b.items[0],id:'I00002',key:'second'});b.items[0].values.calories='50';
    const result=reviewNutritionTable(b,{batch:b.id,rows,choices:{},removeDescription:false});
    expect(result.issues).toHaveLength(1);expect(result.issues[0].message).toContain('Missing result');
    expect(result.items[0].values.calories).toBe('100');expect(b.items[0].values.calories).toBe('50');
    expect(reviewNutritionTable(b,{batch:b.id,rows,choices:{I00002:{missingReason:'Will estimate later'}},removeDescription:false}).issues).toEqual([]);
  });
  it('never takes response quantities as Ingredient nutrient basis and requires explicit acknowledgment',()=>{
    const b=batch('ingredient');b.items[0].values.weight='25';
    const parsed=parseNutritionTable(markdown()),rows=mapNutritionTable(parsed);rows[0].weight='50';
    expect(reviewNutritionTable(b,{batch:b.id,rows,choices:{},removeDescription:false}).issues[0].message).toContain('captured reference');
    const result=reviewNutritionTable(b,{batch:b.id,rows,choices:{I00001:{referenceAcknowledged:true}},removeDescription:false});
    expect(result.issues).toEqual([]);expect(result.items[0].values.weight).toBe('25');
    expect(rows[0].weight).toBe('50');
  });
  it.each(['draft','logged'] as const)('accepts valid returned %s quantities without an approval checklist, including a saved unchecked choice',kind=>{
    const request=batch(kind),rows=mapNutritionTable(parseNutritionTable(markdown()));
    Object.assign(rows[0],{weight:'75',amount:'3',unit:'each'});
    for(const quantityAcknowledged of [undefined,false,true]){
      const result=reviewNutritionTable(request,{batch:request.id,rows,choices:{I00001:{quantityAcknowledged}},removeDescription:false});
      expect(result.issues).toEqual([]);
      expect(result.items[0].values).toMatchObject({weight:'75',amount:'3',unit:'each'});
      expect(request.items[0].values).toEqual({weight:'47'});
    }
  });
  it('keeps numeric quantity validation without requiring a paired Unit',()=>{
    const row=[...cells];row[8]='-1';
    expect(review(markdown(row)).issues[0].message).toContain('nonnegative');
    row[8]='75';row[9]='3';
    const result=review(markdown(row));
    expect(result.issues).toEqual([]);
    expect(result.items[0].values).toMatchObject({weight:'75',amount:'3',unit:''});
  });
  it('preserves incomplete captured logged quantities while accepting returned Grams',()=>{
    const request=batch('logged'),rows=mapNutritionTable(parseNutritionTable(markdown()));
    request.items[0].values={amount:'4',unit:''};rows[0].weight='8';
    const original=structuredClone(request);
    const result=reviewNutritionTable(request,{batch:request.id,rows,choices:{},removeDescription:false});
    expect(result.issues).toEqual([]);
    expect(result.items[0].values).toMatchObject({weight:'8',amount:'4',unit:''});
    expect(request).toEqual(original);
  });
  it('preserves a Unit-only response without inventing an Amount',()=>{
    const row=[...cells];row[8]='75';row[10]='portion';
    const result=review(markdown(row));
    expect(result.issues).toEqual([]);
    expect(result.items[0].values).toMatchObject({weight:'75',unit:'portion'});
    expect(result.items[0].values.amount).toBeUndefined();
  });
  it('splits only a final balanced description and retains original row text for reversal',()=>{
    expect(separateDescription('Soup (vegetables (fresh))')).toEqual({name:'Soup',description:' (vegetables (fresh))'});
    expect(separateDescription('Soup (open')).toEqual({name:'Soup (open',description:''});
    const row=[...cells];row[1]='Soup (vegetables)';
    const parsed=parseNutritionTable(markdown(row)),rows=mapNutritionTable(parsed);
    const result=reviewNutritionTable(batch(),{batch:'batch-1',rows,choices:{},removeDescription:true});
    expect(result.items[0]).toMatchObject({values:{food:'Soup'},description:' (vegetables)'});
    expect(rows[0].name).toBe('Soup (vegetables)');
  });
  it('validates persisted state, without accepting malformed mappings or choices',()=>{
    const state=newConverterState();expect(()=>validateConverterState(state)).not.toThrow();
    expect(()=>validateConverterState({...state,choices:{I00001:{overwrite:'yes'}}})).toThrow();
    const parsed=parseNutritionTable(markdown());expect(()=>validateConverterState({...state,parsed})).not.toThrow();
    parsed.mapping.pop();expect(()=>validateConverterState({...state,parsed})).toThrow();
  });
  it('restores pending column choices without applying them, and commits only a successful explicit rebuild',()=>{
    const raw=markdown(),parsed=parseNutritionTable(raw),state={...newConverterState('batch-1'),raw,processedRaw:raw,parsed,rows:mapNutritionTable(parsed),pendingMapping:[...parsed.mapping]};
    [state.pendingMapping[3],state.pendingMapping[4]]=[state.pendingMapping[4],state.pendingMapping[3]];
    const restored=JSON.parse(JSON.stringify(state));validateConverterState(restored);
    expect(()=>converterReview(restored)).toThrow('Rebuild the pending column mapping');
    expect(restored.rows[0]).toMatchObject({protein:'2',fat:'1'});
    const before=structuredClone(restored),invalid=[...restored.pendingMapping!];invalid[3]=invalid[4];
    expect(()=>remapConverterTable(restored,invalid)).toThrow('only once');
    expect(restored).toEqual(before);
    const rebuilt=remapConverterTable(restored,restored.pendingMapping!);
    expect(rebuilt.pendingMapping).toBeUndefined();
    expect(converterReview(rebuilt).rows[0]).toMatchObject({protein:'1',fat:'2'});
    expect(restored).toEqual(before);
    expect(()=>validateConverterState({...state,pendingMapping:['name']})).toThrow('pending converter mapping');
    expect(()=>validateConverterState({...state,pendingMapping:state.pendingMapping.map(()=>'unknown')})).toThrow('pending converter mapping');
  });
});
