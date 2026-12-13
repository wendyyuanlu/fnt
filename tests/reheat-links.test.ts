import {afterEach,describe,expect,it} from 'vitest';
import 'fake-indexeddb/auto';
import {applyReheatLinks,prepareReheatLinks,refreshReheatLinks} from '../src/reheat-links';
import {allSheets,assignCellInput,blankSheet,clone,deleteRows,getCell,key,outlineMembers,setInput,withSharedTextWrites} from '../src/model';
import {cookingContext,cookingInputTarget,createCookingConfig,createFrozenMealsConfig,frozenMealsContext} from '../src/cooking';
import {Engine} from '../src/formula';
import {Store,validateBook} from '../src/storage';
import {applyUndo,editSnapshot,structuralUndo} from '../src/undo-history';
import {mergeSyncWorkbooks} from '../src/sync-merge';
import {textPasteCellSheets,writeGridCell} from '../src/reference-grid';
import {prepareCellTextCheckpoint} from '../src/cell-text-checkpoint';
import {reheatFixture as fixture} from './reheat-fixture';
import {tableGroupProjection} from '../src/grouping';
import {gridColumnLayout} from '../src/grid-column-layout';
function enabled(){
  const original=fixture(),book=applyReheatLinks(original.book,prepareReheatLinks(original.book,original.mt.id,original.ft.id));
  const meals=book.sheets[0],frozen=book.sheets[1],config=book.reheatLinks!,mt=book.tables[0],ft=book.tables[1];
  const source=mt.columns.find(column=>column.id===config.reheat)!.column,alias=ft.columns[2].column;
  return{book,meals,frozen,mt,ft,source,alias};
}
const stores:Store[]=[];
afterEach(()=>{for(const store of stores.splice(0))store.close();});

function frozenMobileFixture(linked=false){
  const f=linked?enabled():fixture();
  f.frozen.columns.push(...blankSheet('Disposable extra columns',1,2).columns);
  for(const [index,name]of ['Calories','Protein','# servings'].entries()){
    const column=f.frozen.columns[index+3].id;
    f.ft.columns.push({id:`frozen-mobile-${index}`,column,name});
    f.frozen.cells[key(f.ft.header,column)]={value:name};
  }
  const row=f.ft.rows[0];
  f.frozen.cells[key(row,f.ft.columns[3].column)]={value:321.25};
  f.frozen.cells[key(row,f.ft.columns[4].column)]={value:18.34};
  return f;
}

describe('frozen meals Cooking source',()=>{
  it('resolves selected recipe and ingredient rows through canonical nested ownership without writing',()=>{
    const sheet=blankSheet('Meals',8,11),labels=['Meal','Date','Portions','Ingredient','Amount (g)','Amount','Unit','OG unit','Calories','Protein','isMeal'];
    const table={id:'selected-cooking',name:'Meals',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,7).map(row=>row.id),
      columns:labels.map((name,index)=>({id:`selected-field-${index}`,column:sheet.columns[index].id,name}))};
    const book={...fixture().book,sheets:[sheet],tables:[table]},[first,firstIngredient,second,nested,nestedIngredient,secondIngredient]=table.rows;
    for(const row of [first,second,nested]){sheet.cells[key(row,sheet.columns[0].id)]={value:row};sheet.cells[key(row,sheet.columns[10].id)]={value:true};}
    sheet.groups=[
      {id:'outer-meal',label:'Outer meal',axis:'row',kind:'summary',table:table.id,members:[second,nested,secondIngredient],collapsed:false},
      {id:'nested-meal',label:'Nested meal',axis:'row',kind:'summary',table:table.id,members:[nested,nestedIngredient],collapsed:false}
    ];
    const config=createCookingConfig(table),before=clone(book),context=cookingContext(book,config);
    for(const row of [first,second,nested])expect(context.recipeForRow(row)).toBe(row);
    expect(context.recipeForRow(firstIngredient)).toBe(first);
    expect(context.recipeForRow(nestedIngredient)).toBe(nested);
    expect(context.recipeForRow(secondIngredient)).toBe(second);
    expect(context.recipeForRow(table.header)).toBeUndefined();expect(context.recipeForRow('not-in-table')).toBeUndefined();
    expect(book).toEqual(before);
    for(const field of table.columns)field.name='Renamed '+field.name;table.columns.reverse();
    expect(cookingContext(book,config).recipeForRow(nestedIngredient)).toBe(nested);
    sheet.rows.find(row=>row.id===nested)!.hypotheticalTables={[table.id]:true};
    expect(cookingContext(book,config).recipeForRow(nested)).toBeUndefined();
  });
  it('retains existing Cooking recipe discovery and date, fractional quantity and grams presentation',()=>{
    const sheet=blankSheet('Meals',4,11),labels=['Meal','Date','Portions','Ingredient','Amount (g)','Amount','Unit','OG unit','Calories','Protein','isMeal'];
    const table={id:'regular-cooking',name:'Meals',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,3).map(row=>row.id),
      columns:labels.map((name,index)=>({id:`cooking-field-${index}`,column:sheet.columns[index].id,name}))};
    const book={...fixture().book,sheets:[sheet],tables:[table]},row=table.rows[0],ingredient=table.rows[1];
    const put=(row:string,index:number,value:string|number|boolean)=>{sheet.cells[key(row,sheet.columns[index].id)]={value};};
    put(row,0,'Recipe');put(row,1,46000);put(row,2,2);put(row,8,600);put(row,9,24);put(row,10,true);
    put(ingredient,3,'Ingredient');put(ingredient,4,12.34);put(ingredient,5,0.5);
    const context=cookingContext(book,createCookingConfig(table));
    expect(context.choices).toEqual([{row,title:'Recipe'}]);
    expect(context.recipe(row).metadata).toBe('600 cal \u00b7 24P | 2 servings | 12/9');
    expect(context.read(ingredient,'amount').text).toBe('1/2');
    expect(context.read(ingredient,'grams').text).toBe('12.3');
  });
  it('maps all six fields, preserves table order, and displays blank servings as one without writing it',()=>{
    const f=frozenMobileFixture(),before=clone(f.book),config=createFrozenMealsConfig(f.ft),context=frozenMealsContext(f.book,config);
    const row=f.ft.rows[0],recipe=context.recipe(row);
    expect(context.choices.map(choice=>choice.row)).toEqual(f.ft.rows);
    expect(recipe).toEqual({row,title:'Example 0',metadata:`${context.read(row,'date').text} | 321 cal \u00b7 18.3P | 1 servings`,items:[]});
    expect(context.read(row,'reheat').text).toBe('Instructions 0');
    expect(context.read(row,'portions').text).toBe('');
    expect(f.book).toEqual(before);
  });
  it('keeps captured field identities after header renames and reordering, and does not replace explicit zero servings',()=>{
    const f=frozenMobileFixture(),config=createFrozenMealsConfig(f.ft),row=f.ft.rows[0],portions=f.ft.columns[5].column;
    for(const field of f.ft.columns)field.name='Renamed '+field.name;
    f.ft.columns.reverse();
    f.frozen.cells[key(row,portions)]={value:0};
    const context=frozenMealsContext(f.book,config);
    expect(context.read(row,'reheat').text).toBe('Instructions 0');
    expect(context.recipe(row).metadata).toContain(' | 0 servings');
  });
  it('opens every table row without a servings mapping and leaves the workbook unchanged',()=>{
    const f=frozenMobileFixture();
    f.ft.columns=f.ft.columns.filter(field=>field.name!=='# servings');
    f.frozen.rows.find(row=>row.id===f.ft.rows[0])!.hypotheticalTables={[f.ft.id]:true};
    const before=clone(f.book),context=frozenMealsContext(f.book,createFrozenMealsConfig(f.ft));
    expect(context.choices.map(choice=>choice.row)).toEqual(f.ft.rows);
    expect(context.fields.has('portions')).toBe(false);
    expect(context.recipe(f.ft.rows[0]).metadata).toContain(' | 1 servings');
    expect(()=>cookingInputTarget(context,f.ft.rows[0],'portions')).toThrow('no longer mapped');
    expect(f.book).toEqual(before);
  });
  it('does not guess between multiple servings columns or block opening the meals',()=>{
    const f=frozenMobileFixture(),servings=f.ft.columns[5];
    f.ft.columns.push({...servings,id:'other-servings',name:'Portions'});
    const before=clone(f.book),context=frozenMealsContext(f.book,createFrozenMealsConfig(f.ft));
    expect(context.choices).toHaveLength(f.ft.rows.length);
    expect(context.fields.has('portions')).toBe(false);
    expect(context.recipe(f.ft.rows[0]).metadata).toContain(' | 1 servings');
    expect(f.book).toEqual(before);
  });
  it('uses one serving only for empty displayed values and preserves explicit servings and stored inputs',()=>{
    const f=frozenMobileFixture(),row=f.ft.rows[0],column=f.ft.columns[5].column,config=createFrozenMealsConfig(f.ft);
    for(const [cell,display]of [
      [{value:null},'1'],[{value:''},'1'],[{value:' \t '},'1'],[{value:0},'0'],[{value:2},'2']
    ] as const){
      f.frozen.cells[key(row,column)]={...cell};
      const before=clone(f.book),context=frozenMealsContext(f.book,config);
      expect(context.recipe(row).metadata).toContain(` | ${display} servings`);
      expect(f.book).toEqual(before);
    }
    for(const [input,display]of [['=""','1'],['=3','3']]){
      setInput(f.book,f.frozen,row,column,input);
      const before=clone(f.book),context=frozenMealsContext(f.book,config);
      expect(context.recipe(row).metadata).toContain(` | ${display} servings`);
      expect(f.book).toEqual(before);
    }
  });
  it('maps the canonical # column by identity before legacy aliases and preserves its provided servings',()=>{
    const f=frozenMobileFixture(),row=f.ft.rows[0],servings=f.ft.columns[5];
    servings.name='#';
    const decoy=f.frozen.columns[2].id;
    f.ft.columns.push({id:'legacy-servings-decoy',name:'Servings',column:decoy});
    f.frozen.cells[key(row,decoy)]={value:99};
    const config=createFrozenMealsConfig(f.ft);
    expect(config.fields.portions).toBe(servings.id);
    for(const [input,display]of [['','1'],['0','0'],['3','3'],['1/2','1/2']]){
      setInput(f.book,f.frozen,row,servings.column,input);
      const before=clone(f.book),context=frozenMealsContext(f.book,config);
      expect(context.fields.get('portions')!.id).toBe(servings.id);
      expect(context.recipe(row).metadata).toContain(` | ${display} servings`);
      expect(f.book).toEqual(before);
    }
    servings.name='Renamed canonical servings';f.ft.columns.reverse();
    expect(frozenMealsContext(f.book,config).recipe(row).metadata).toContain(' | 1/2 servings');
  });
  it('refuses missing or ambiguous semantic mappings instead of guessing by position',()=>{
    const f=frozenMobileFixture(),calories=f.ft.columns[3];
    calories.name='Unmapped energy';
    expect(()=>createFrozenMealsConfig(f.ft)).toThrow('Map one Calories field');
    calories.name='Calories';
    f.ft.columns.push({...calories,id:'other-calories',name:'Cal'});
    expect(()=>createFrozenMealsConfig(f.ft)).toThrow('Map one Calories field');
  });
  it('captures the canonical shared Reheat target, including concurrent edits invisible in the alias cell',()=>{
    const f=frozenMobileFixture(true),config=createFrozenMealsConfig(f.ft),row=f.ft.rows[0],context=frozenMealsContext(f.book,config);
    const alias=clone(context.read(row,'reheat').cell),before=cookingInputTarget(context,row,'reheat');
    expect(before).toMatchObject({sheet:f.meals.id,row:f.mt.rows[0],column:f.mt.columns.find(field=>field.id===f.book.reheatLinks!.reheat)!.column});
    setInput(f.book,f.meals,f.mt.rows[0],before.column,'Newer shared instructions');
    const current=frozenMealsContext(f.book,config);
    expect(current.read(row,'reheat').cell).toEqual(alias);
    expect(current.read(row,'reheat').text).toBe('Newer shared instructions');
    expect(cookingInputTarget(current,row,'reheat')).not.toEqual(before);
  });
  it('reports a removed captured field or row explicitly',()=>{
    const f=frozenMobileFixture(),config=createFrozenMealsConfig(f.ft),row=f.ft.rows[0];
    f.ft.columns=f.ft.columns.filter(field=>field.id!==config.fields.reheat);
    expect(()=>frozenMealsContext(f.book,config)).toThrow('mapped frozen meals reheat field is missing');
    const other=frozenMobileFixture(),otherConfig=createFrozenMealsConfig(other.ft),context=frozenMealsContext(other.book,otherConfig);
    expect(()=>context.read(row+'-missing','meal')).toThrow('no longer in its table');
  });
});

describe('shared editable Reheat values',()=>{
  it('preserves initial text, positions and hides the new plain-group column, and leaves the input unchanged',()=>{
    const f=fixture(),before=clone(f.book),plan=prepareReheatLinks(f.book,f.mt.id,f.ft.id),book=applyReheatLinks(f.book,plan);
    expect(f.book).toEqual(before);validateBook(book);
    const mt=book.tables[0],column=mt.columns[3],sheet=book.sheets[0];
    expect(column.name).toBe('Reheat');expect(mt.columns[2].name).toBe('Portions');
    expect(sheet.columns.find(item=>item.id===column.column)?.hidden).not.toBe(true);
    expect(sheet.groups).toContainEqual(expect.objectContaining({kind:'range',members:[column.column],collapsed:true}));
    expect(sheet.groups.find(group=>group.members.includes(column.column))).not.toHaveProperty('table');
    for(let i=0;i<2;i++){
      expect(getCell(sheet,mt.rows[i],column.column)).toMatchObject({value:'Instructions '+i,sharedText:true});
      expect(getCell(book.sheets[1],book.tables[1].rows[i],book.tables[1].columns[2].column)).toMatchObject({binding:{table:mt.id,row:mt.rows[i],column:column.id,writeThrough:true}});
    }
    const neighbor=mt.columns[4].column;
    sheet.columns.find(item=>item.id===neighbor)!.width=211;
    const displayed=()=>{
      const hidden=new Set(sheet.groups.filter(group=>group.axis==='column'&&group.collapsed&&!group.table).flatMap(group=>outlineMembers(group,sheet.groups)));
      const columns=sheet.columns.filter(item=>!item.hidden&&!hidden.has(item.id));
      const projection=tableGroupProjection(book,sheet,sheet.rows.map(row=>row.id),columns.map(item=>item.id));
      return{columns,projection,layout:gridColumnLayout(columns,projection.columnLayouts,(row,column)=>projection.source(row,column,'column')?.column)};
    };
    const hidden=displayed();
    expect(hidden.columns.some(item=>item.id===column.column)).toBe(false);
    expect(hidden.projection.display(mt.rows[0],neighbor)).toEqual({row:mt.rows[0],column:neighbor});
    expect(hidden.layout.sheet(neighbor).width).toBe(211);
    expect(hidden.layout.cell(mt.rows[0],neighbor)).toEqual(hidden.layout.sheet(neighbor));
    sheet.groups.find(group=>group.members.includes(column.column))!.collapsed=false;
    expect(displayed().columns.some(item=>item.id===column.column)).toBe(true);
    expect(displayed().projection.display(mt.rows[0],column.column)).toEqual({row:mt.rows[0],column:column.column});
  });
  it('preserves existing user-created table-scoped groups when adding the sheet helper',()=>{
    const f=fixture(),group={id:'existing-table-group',axis:'column' as const,kind:'range' as const,table:f.mt.id,members:[f.mt.columns[0].column],collapsed:true,label:'Custom table scope'};
    f.meals.groups.push(group);
    const before=clone(f.book),book=applyReheatLinks(f.book,prepareReheatLinks(f.book,f.mt.id,f.ft.id));
    expect(f.book).toEqual(before);
    expect(book.sheets[0].groups.find(item=>item.id===group.id)).toEqual(group);
    const projection=tableGroupProjection(book,book.sheets[0],book.sheets[0].rows.map(row=>row.id),book.sheets[0].columns.map(column=>column.id));
    expect(projection.display(f.mt.rows[0],group.members[0])).toBeUndefined();
    validateBook(book);
  });
  it('writes and clears through either view without replacing the alias or interpreting instruction text as a formula',()=>{
    const f=enabled(),row=f.ft.rows[0],target=f.mt.rows[0],binding=clone(getCell(f.frozen,row,f.alias).binding);
    writeGridCell(f.book,f.frozen,row,f.alias,'=Keep this as text');
    expect(getCell(f.meals,target,f.source).value).toBe('=Keep this as text');
    expect(getCell(f.frozen,row,f.alias).binding).toEqual(binding);
    setInput(f.book,f.meals,target,f.source,'Canonical edit');
    expect(new Engine(f.book).cell(f.frozen.id,row,f.alias)).toBe('Canonical edit');
    assignCellInput(f.book,f.frozen,row,f.alias,{value:'Native paste'});
    expect(getCell(f.meals,target,f.source).value).toBe('Native paste');
    assignCellInput(f.book,f.frozen,row,f.alias,clone(getCell(f.frozen,f.ft.rows[1],f.alias)));
    expect(getCell(f.meals,target,f.source).value).toBe('Instructions 1');
    setInput(f.book,f.frozen,row,f.alias,'');
    expect(new Engine(f.book).cell(f.frozen.id,row,f.alias)).toBeNull();validateBook(f.book);
    expect(textPasteCellSheets(f.book,f.frozen,[{row,column:f.alias,value:'Paste'}])).toBeUndefined();
  });
  it('retains existing ordinary link editing behavior and rejects a conflicting bulk alias/canonical write',()=>{
    const f=enabled(),row=f.ft.rows[0],target=f.mt.rows[0];
    expect(()=>withSharedTextWrites(f.book,()=>{
      setInput(f.book,f.frozen,row,f.alias,'First');
      setInput(f.book,f.meals,target,f.source,'Second');
    })).toThrow('different text');
    f.frozen.cells[key(row,f.alias)]={binding:{table:f.mt.id,row:target,column:f.mt.columns[0].id}};
    setInput(f.book,f.frozen,row,f.alias,'Independent');
    expect(getCell(f.frozen,row,f.alias)).toMatchObject({value:'Independent'});
    expect(getCell(f.frozen,row,f.alias).binding).toBeUndefined();
  });
  it('reads overlapping copied aliases from their prewrite values rather than earlier paste destinations',()=>{
    const original=fixture(3),book=applyReheatLinks(original.book,prepareReheatLinks(original.book,original.mt.id,original.ft.id));
    const frozen=book.sheets[1],table=book.tables[1],column=table.columns[2].column;
    const copied=table.rows.slice(0,2).map(row=>clone(getCell(frozen,row,column)));
    withSharedTextWrites(book,()=>copied.forEach((input,index)=>assignCellInput(book,frozen,table.rows[index+1],column,input)));
    const engine=new Engine(book);
    expect(table.rows.map(row=>engine.cell(frozen.id,row,column))).toEqual(['Instructions 0','Instructions 0','Instructions 1']);
    expect(table.rows.every(row=>getCell(frozen,row,column).binding?.writeThrough)).toBe(true);
  });
  it('refuses a combined Meal retarget and instruction paste so the caller can atomically roll back both targets',()=>{
    const f=enabled(),before=editSnapshot(f.book),row=f.ft.rows[0];
    expect(()=>withSharedTextWrites(f.book,()=>{
      setInput(f.book,f.frozen,row,f.ft.columns[0].column,'Example 1');
      setInput(f.book,f.frozen,row,f.ft.columns[1].column,'46001');
      setInput(f.book,f.frozen,row,f.alias,'New B');
      refreshReheatLinks(before,f.book);
    })).toThrow('Change the meal selection before editing');
    const restored=applyUndo(f.book,structuralUndo(before,f.book)).book;
    const engine=new Engine(restored);
    expect(f.ft.rows.map(row=>engine.cell(f.frozen.id,row,f.alias))).toEqual(['Instructions 0','Instructions 1']);
  });
  it('requires schema 3 for editable authority and keeps the upgrade after setup Undo and Redo',()=>{
    const original=fixture(),book=applyReheatLinks(original.book,prepareReheatLinks(original.book,original.mt.id,original.ft.id));
    expect(book.schema).toBe(3);
    const downgraded=clone(book);downgraded.schema=2;
    expect(()=>validateBook(downgraded)).toThrow('schema 3');
    delete downgraded.reheatLinks;
    expect(()=>validateBook(downgraded)).toThrow('schema 3');
    const undone=applyUndo(book,structuralUndo(original.book,book));
    expect(undone.book.schema).toBe(3);expect(undone.book.reheatLinks).toBeUndefined();validateBook(undone.book);
    const redone=applyUndo(undone.book,undone.inverse).book;
    expect(redone.schema).toBe(3);validateBook(redone);
  });
  it('refuses new editable metadata in an old-schema journal until a full upgraded save',async()=>{
    const f=fixture(),store=await Store.open('reheat-old-'+crypto.randomUUID());stores.push(store);
    const state=await store.save(f.book,0,'Old schema');
    await expect(store.saveChanges(f.book.id,1,state.version,'Unsafe alias',[{cells:[{sheet:f.frozen.id,key:key(f.ft.rows[0],f.ft.columns[2].column),
      value:{binding:{table:f.mt.id,row:f.mt.rows[0],column:f.mt.columns[0].id,writeThrough:true}}}]}],{undo:[],redo:[]})).rejects.toThrow('complete schema 3 save');
    expect((await store.load())!.book).toEqual(f.book);
  });
  it.each(['missing','different','ambiguous','conflict','stale'] as const)('refuses %s initial matches without modifying the source',kind=>{
    const f=fixture();
    if(kind==='missing')f.frozen.cells[key(f.ft.rows[0],f.ft.columns[1].column)]={};
    if(kind==='different')f.frozen.cells[key(f.ft.rows[0],f.ft.columns[1].column)]={value:48000};
    if(kind==='ambiguous')f.meals.cells[key(f.mt.rows[1],f.mt.columns[0].column)]={value:'Example 0'};
    if(kind==='conflict'){
      f.frozen.cells[key(f.ft.rows[1],f.ft.columns[0].column)]={value:'Example 0'};
      f.frozen.cells[key(f.ft.rows[1],f.ft.columns[1].column)]={value:46000};
    }
    const before=clone(f.book);
    if(kind==='stale'){
      const plan=prepareReheatLinks(f.book,f.mt.id,f.ft.id);
      f.frozen.cells[key(f.ft.rows[0],f.ft.columns[2].column)]={value:'Concurrent edit'};
      const changed=clone(f.book);
      expect(()=>applyReheatLinks(f.book,plan)).toThrow('changed');expect(f.book).toEqual(changed);
    }else{
      expect(()=>prepareReheatLinks(f.book,f.mt.id,f.ft.id)).toThrow();expect(f.book).toEqual(before);
    }
  });
  it('keeps stable links after source name/date changes, reports missing targets, and restores them with native Undo',()=>{
    const f=enabled(),row=f.mt.rows[0],alias=f.ft.rows[0],before=editSnapshot(f.book);
    setInput(f.book,f.meals,row,f.mt.columns[0].column,'Renamed');
    setInput(f.book,f.meals,row,f.mt.columns[1].column,'48000');
    refreshReheatLinks(before,f.book);
    expect(new Engine(f.book).cell(f.frozen.id,alias,f.alias)).toBe('Instructions 0');
    const previous=clone(f.book);deleteRows(f.book,f.meals,[row]);
    expect(new Engine(f.book).cell(f.frozen.id,alias,f.alias)).toMatchObject({error:'#REF!'});
    expect(()=>setInput(f.book,f.frozen,alias,f.alias,'Do not guess')).toThrow('missing');
    const restored=applyUndo(f.book,structuralUndo(previous,f.book)).book;
    expect(new Engine(restored).cell(f.frozen.id,alias,f.alias)).toBe('Instructions 0');
  });
  it('includes canonical cross-sheet edits in native Undo/Redo and committed text checkpoints',()=>{
    const f=enabled(),before=editSnapshot(f.book),row=f.ft.rows[0];
    setInput(f.book,f.frozen,row,f.alias,'Changed');
    const undo=structuralUndo(before,f.book),undone=applyUndo(f.book,undo),redone=applyUndo(undone.book,undone.inverse);
    expect(new Engine(undone.book).cell(f.frozen.id,row,f.alias)).toBe('Instructions 0');
    expect(new Engine(redone.book).cell(f.frozen.id,row,f.alias)).toBe('Changed');
    const point={value:'Checkpoint',start:10,end:10,direction:'none' as const,literal:false};
    const plan=prepareCellTextCheckpoint(redone.book,{editor:'inline',book:f.book.id,sheet:f.frozen.id,row,column:f.alias},point);
    expect(plan.kind).toBe('accepted');
    if(plan.kind==='accepted')expect(new Engine(plan.book).cell(f.frozen.id,row,f.alias)).toBe('Checkpoint');
  });
  it('retargets only an explicitly changed Meal selection and refuses contradictory dates',()=>{
    const f=enabled(),before=editSnapshot(f.book),row=f.ft.rows[0];
    setInput(f.book,f.frozen,row,f.ft.columns[0].column,'Example 1');
    setInput(f.book,f.frozen,row,f.ft.columns[1].column,'46001');
    refreshReheatLinks(before,f.book);
    expect(new Engine(f.book).cell(f.frozen.id,row,f.alias)).toBe('Instructions 1');
    expect(getCell(f.meals,f.mt.rows[0],f.source).value).toBe('Instructions 0');
    const prior=editSnapshot(f.book);
    setInput(f.book,f.frozen,row,f.ft.columns[0].column,'Example 0');
    expect(()=>refreshReheatLinks(prior,f.book)).toThrow('dates disagree');
  });
  it('produces explicit offline input conflicts when different views edit the same canonical text',()=>{
    const f=enabled(),local=clone(f.book),remote=clone(f.book);
    setInput(local,local.sheets[1],f.ft.rows[0],f.alias,'Local');
    setInput(remote,remote.sheets[0],f.mt.rows[0],f.source,'Remote');
    const result=mergeSyncWorkbooks(f.book,local,remote);
    expect(result.conflicts.some(path=>path.endsWith('/input'))).toBe(true);
    expect(new Engine(result.local).cell(f.frozen.id,f.ft.rows[0],f.alias)).toBe('Local');
    expect(new Engine(result.remote).cell(f.frozen.id,f.ft.rows[0],f.alias)).toBe('Remote');
  });
  it('persists aliases and the canonical value through the real Store journal reload',async()=>{
    const f=enabled(),store=await Store.open('reheat-'+crypto.randomUUID());stores.push(store);
    const state=await store.save(f.book,0,'Set up Reheat');
    const row=f.ft.rows[0];setInput(f.book,f.frozen,row,f.alias,'Persisted');f.book.revision++;
    const address=key(f.mt.rows[0],f.source);
    await store.saveChanges(f.book.id,f.book.revision,state.version,'Edit linked text',[{cells:[{sheet:f.meals.id,key:address,value:getCell(f.meals,f.mt.rows[0],f.source)}]}],{undo:[],redo:[]});
    const loaded=await store.load();expect(loaded).toBeDefined();
    expect(new Engine(loaded!.book).cell(f.frozen.id,row,f.alias)).toBe('Persisted');validateBook(loaded!.book);
    expect(allSheets(loaded!.book)[1].cells[key(row,f.alias)].binding?.writeThrough).toBe(true);
  });
});
