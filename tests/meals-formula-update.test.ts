import {describe,expect,it} from 'vitest';
import {parseArchive,stringifyArchive} from '../src/archive';
import {Engine,scalar} from '../src/formula';
import {addRow,allSheets,clone,getCell,key,move,moveIntoGroup,moveRows,renameColumn,setInput,type Workbook} from '../src/model';
import {updateMealFormulas} from '../src/meals-formula-update';
import {recipeGroupIndex} from '../src/recipe-groups';
import {validateBook} from '../src/storage';
import {mealFormulaFixture} from './fixtures/meals-formula-update';

function reader(book:Workbook,f:ReturnType<typeof mealFormulaFixture>){
  const engine=new Engine(book),sheet=allSheets(book).find(sheet=>sheet.id===f.sheet.id)!;
  return{engine,sheet,value:(index:number,name:string)=>{
    engine.beginPass();return scalar(engine.cell(sheet.id,f.meals.rows[index],f.field(name).column));
  }};
}
describe('Meals notes-safe formula migration',()=>{
  it('expands every organizational duplicate within a recipe component without losing equivalent mixed-scope roots',()=>{
    const f=mealFormulaFixture(),rows=f.meals.rows;
    const group=(id:string,indices:number[])=>({id,label:id,axis:'row' as const,kind:'summary' as const,table:f.meals.id,members:indices.map(index=>rows[index]),collapsed:false});
    f.sheet.groups=[
      group('a-main',[0,1,2,4]),
      {...group('z-main',[0,1,2,3,4,5,6]),table:undefined},
      group('organization-a',[2,3]),group('organization-b',[2,6]),
      group('addon',[4,5]),group('independent',[9,10]),
    ];
    const index=recipeGroupIndex(f.sheet,f.meals,new Set([rows[0],rows[4],rows[9]]));
    expect(index.get(rows[0])).toMatchObject({group:'a-main',children:[rows[4]],ingredients:[rows[1],rows[2],rows[3],rows[6]]});
    expect(index.get(rows[4])?.parent).toBe(rows[0]);
    expect(index.get(rows[9])?.parent).toBeUndefined();
  });
  it.each(['Recipe notes\nKeep two lines','= "Recipe notes"','TRUE',"'2",'=""','2','=1+1','0','-2'])('keeps named ingredient Portions %s as a section before and after nesting',notes=>{
    const f=mealFormulaFixture();f.put(2,'Meal','Invented component');f.put(2,'Portions',notes);
    f.put(2,'Date','Preserve my instructions\nSecond line');
    const original=JSON.stringify(f.book),result=updateMealFormulas(f.book,f.fields),r=reader(result.book,f);
    expect(r.value(2,'isMeal')).toBe(false);expect(r.value(2,'Calories')).toBe(100);expect(r.value(0,'Calories')).toBe(93.75);
    expect(result.sectionRows).toContain(f.meals.rows[2]);
    expect(JSON.stringify(f.book)).toBe(original);
    for(const name of ['Date','Portions','Ingredient','Amount','Unit'])expect(getCell(r.sheet,f.meals.rows[2],f.field(name).column)).toEqual(getCell(f.sheet,f.meals.rows[2],f.field(name).column));
    r.sheet.groups=[];expect(reader(result.book,f).value(0,'Calories')).toBe(93.75);
    r.sheet.groups=clone(f.sheet.groups);r.sheet.groups.forEach(group=>group.collapsed=!group.collapsed);
    expect(reader(result.book,f).value(0,'Calories')).toBe(93.75);
    for(const [index,field]of f.meals.columns.slice(8,14).entries())expect(r.value(0,field.name)).toBeCloseTo(93.75*[1,.1,.2,.3,.05,5][index]);
  });
  it('updates warm dependencies when an unnamed notes row receives a name, then its notes change',()=>{
    const f=mealFormulaFixture(),book=updateMealFormulas(f.book,f.fields).book,r=reader(book,f);
    expect(r.value(0,'Calories')).toBe(93.75);
    for(const [name,input]of [['Portions','Keep a note'],['Meal','Invented first-ingredient label'],['Portions','Another note']] as const){
      setInput(book,r.sheet,f.meals.rows[2],f.field(name).column,input);
      r.engine.invalidate([`${r.sheet.id}:${key(f.meals.rows[2],f.field(name).column)}`]);
      expect(r.value(2,'isMeal')).toBe(false);expect(r.value(0,'Calories')).toBe(93.75);
      expect(r.value(0,'Calories')).toEqual(reader(book,f).value(0,'Calories'));
    }
  });
  it.each(['2','=1+1','0','-2'])('retains numerical recipe boundaries %s without an Ingredient',yieldInput=>{
    const f=mealFormulaFixture();f.put(2,'Meal','Invented portioned recipe');f.put(2,'Portions',yieldInput);f.put(2,'Ingredient','');
    const result=updateMealFormulas(f.book,f.fields),r=reader(result.book,f);
    expect(r.value(2,'isMeal')).toBe(true);expect(r.value(0,'Calories')).toBe(50);
    for(const [index,field]of f.meals.columns.slice(8,14).entries()){
      if(['0','-2'].includes(yieldInput))expect(r.value(2,field.name)).toMatchObject({error:'#VALUE!'});
      else expect(r.value(2,field.name)).toBeCloseTo(37.5*[1,.1,.2,.3,.05,5][index]);
    }
    expect(r.value(4,'Calories')).toBe(20);
  });
  it.each(['=1/0','=#REF!'])('keeps future faulted Portions %s as an error boundary, not a section',input=>{
    const f=mealFormulaFixture();f.put(2,'Ingredient','');
    const book=updateMealFormulas(f.book,f.fields).book,r=reader(book,f);
    setInput(book,r.sheet,f.meals.rows[2],f.field('Meal').column,'Invented invalid yield');
    setInput(book,r.sheet,f.meals.rows[2],f.field('Portions').column,input);
    expect(r.value(2,'isMeal')).toBe(true);
    expect(r.value(0,'Calories')).toBe(50);expect(r.value(4,'Calories')).toBe(20);
    for(const field of f.meals.columns.slice(8,14))expect(r.value(2,field.name)).toMatchObject({error:input==='=1/0'?'#DIV/0!':'#REF!'});
  });
  it('keeps ingredient calculations independent of a Portions error on an organizational row',()=>{
    const f=mealFormulaFixture(),book=updateMealFormulas(f.book,f.fields).book,r=reader(book,f);
    setInput(book,r.sheet,f.meals.rows[2],f.field('Meal').column,'Invented organizational row');
    setInput(book,r.sheet,f.meals.rows[2],f.field('Portions').column,'=1/0');
    expect(r.value(2,'isMeal')).toBe(false);expect(r.value(2,'Calories')).toBe(100);
    expect(r.value(0,'Calories')).toBe(93.75);expect(r.value(2,'Portions')).toMatchObject({error:'#DIV/0!'});
  });
  it.each(['=1/0','=#REF!'])('migrates a preexisting organizational Portions error %s without changing its cell',input=>{
    const f=mealFormulaFixture();f.put(2,'Meal','Invented organizational row');f.put(2,'Portions',input);
    const original=JSON.stringify(f.book),portions=clone(getCell(f.sheet,f.meals.rows[2],f.field('Portions').column));
    const result=updateMealFormulas(f.book,f.fields),r=reader(result.book,f);
    expect(r.value(2,'isMeal')).toBe(false);expect(result.sectionRows).toContain(f.meals.rows[2]);
    expect(r.value(2,'Portions')).toMatchObject({error:input==='=1/0'?'#DIV/0!':'#REF!'});
    expect(getCell(r.sheet,f.meals.rows[2],f.field('Portions').column)).toEqual(portions);
    for(const [index,field]of f.meals.columns.slice(8,14).entries()){
      expect(r.value(2,field.name)).toBeCloseTo(100*[1,.1,.2,.3,.05,5][index]);
      expect(r.value(0,field.name)).toBeCloseTo(93.75*[1,.1,.2,.3,.05,5][index]);
    }
    expect(JSON.stringify(f.book)).toBe(original);
  });
  it.each(['=1/0','=#REF!'])('preserves a preexisting no-Ingredient invalid yield %s as its own boundary',input=>{
    const f=mealFormulaFixture();f.put(4,'Portions',input);
    const r=reader(updateMealFormulas(f.book,f.fields).book,f);
    expect(r.value(4,'isMeal')).toBe(true);
    for(const field of f.meals.columns.slice(8,14))expect(r.value(4,field.name)).toMatchObject({error:input==='=1/0'?'#DIV/0!':'#REF!'});
    expect(r.value(0,'Calories')).toBe(93.75);expect(r.value(6,'Calories')).toBe(30);
  });
  it('keeps a named no-Ingredient invalid yield as a boundary rather than merging recipes',()=>{
    const f=mealFormulaFixture();f.put(4,'Portions','Missing yield note');
    const r=reader(updateMealFormulas(f.book,f.fields).book,f);
    expect(r.value(4,'isMeal')).toBe(true);expect(r.value(4,'Calories')).toMatchObject({error:'#VALUE!'});
    expect(r.value(0,'Calories')).toBe(93.75);expect(r.value(6,'Calories')).toBe(30);
  });
  it('transfers a notes-bearing organizational group with its children to its destination recipe',()=>{
    const f=mealFormulaFixture();f.put(2,'Meal','Invented component');f.put(2,'Portions','Keep this note');
    const book=updateMealFormulas(f.book,f.fields).book,sheet=book.sheets[0];
    moveRows(book,sheet,[f.meals.rows[2]],sheet.rows.findIndex(row=>row.id===f.meals.rows[5]));
    const r=reader(book,f);expect(r.value(2,'isMeal')).toBe(false);
    expect(r.value(0,'Calories')).toBe(50);expect(r.value(4,'Calories')).toBe(107.5);expect(r.value(6,'Calories')).toBe(30);
  });
  it('transfers a single notes-bearing ingredient without retaining its old recipe membership',()=>{
    const f=mealFormulaFixture();f.put(3,'Meal','Invented organizational ingredient');
    const book=updateMealFormulas(f.book,f.fields).book,sheet=book.sheets[0];
    moveRows(book,sheet,[f.meals.rows[3]],sheet.rows.findIndex(row=>row.id===f.meals.rows[5]));
    const r=reader(book,f);expect(r.value(3,'isMeal')).toBe(false);
    expect(r.value(0,'Calories')).toBe(75);expect(r.value(4,'Calories')).toBe(57.5);expect(r.value(6,'Calories')).toBe(30);
  });
  it('keeps main ingredients after a nested add-on in the main total and excludes optional add-ons',()=>{
    const f=mealFormulaFixture();f.put(6,'Meal','');f.put(6,'Portions','');
    const book=updateMealFormulas(f.book,f.fields).book,r=reader(book,f);
    for(const [index,field]of f.meals.columns.slice(8,14).entries()){
      expect(r.value(0,field.name)).toBeCloseTo(108.75*[1,.1,.2,.3,.05,5][index]);
      expect(r.value(4,field.name)).toBeCloseTo(20*[1,.1,.2,.3,.05,5][index]);
    }
    const recipes=new Set(f.meals.rows.filter((_,index)=>r.value(index,'isMeal')===true));
    const graph=recipeGroupIndex(r.sheet,f.meals,recipes);
    expect(graph.get(f.meals.rows[4])?.parent).toBe(f.meals.rows[0]);
    expect(graph.get(f.meals.rows[0])?.ingredients).toContain(f.meals.rows[7]);
    expect(graph.get(f.meals.rows[0])?.ingredients).not.toContain(f.meals.rows[5]);
    expect(graph.get(f.meals.rows[4])?.ingredients).toEqual([f.meals.rows[5]]);
  });
  it('derives add-on ownership again after moving the whole group to another recipe',()=>{
    const f=mealFormulaFixture(),book=updateMealFormulas(f.book,f.fields).book,sheet=book.sheets[0];
    const destination={id:'invented-destination-group',axis:'row' as const,kind:'summary' as const,members:f.meals.rows.slice(10),label:'Invented destination',collapsed:false};
    sheet.groups.push(destination);
    moveIntoGroup(book,sheet,'row',[f.meals.rows[4]],destination.id);
    const r=reader(book,f),recipes=new Set(f.meals.rows.filter((_,index)=>r.value(index,'isMeal')===true));
    const graph=recipeGroupIndex(sheet,book.tables.find(table=>table.id===f.meals.id)!,recipes);
    expect(graph.get(f.meals.rows[4])?.parent).toBe(f.meals.rows[10]);
    expect(graph.get(f.meals.rows[0])?.children).not.toContain(f.meals.rows[4]);
    expect(r.value(10,'Calories')).toBe(150);expect(r.value(4,'Calories')).toBe(20);
  });
  it.each([true,false])('normalizes table-scoped and legacy groups in either nesting direction (scoped parent %s)',scopedParent=>{
    const f=mealFormulaFixture();f.put(6,'Meal','');f.put(6,'Portions','');
    if(scopedParent)f.sheet.groups[0].table=f.meals.id;
    else f.sheet.groups[2].table=f.meals.id;
    const book=updateMealFormulas(f.book,f.fields).book,r=reader(book,f);
    const recipes=new Set(f.meals.rows.filter((_,index)=>r.value(index,'isMeal')===true));
    const graph=recipeGroupIndex(r.sheet,f.meals,recipes);
    expect(graph.get(f.meals.rows[4])?.parent).toBe(f.meals.rows[0]);
    expect(graph.get(f.meals.rows[4])?.ingredients).toEqual([f.meals.rows[5]]);
    for(const [index,field]of f.meals.columns.slice(8,14).entries()){
      expect(r.value(0,field.name)).toBeCloseTo(108.75*[1,.1,.2,.3,.05,5][index]);
      expect(r.value(4,field.name)).toBeCloseTo(20*[1,.1,.2,.3,.05,5][index]);
    }
  });
  it.each(['=1/0','Not a logical flag'])('does not absorb a faulted/custom add-on marker %s despite a manual nutrient override',input=>{
    const f=mealFormulaFixture(),book=updateMealFormulas(f.book,f.fields).book,r=reader(book,f);
    setInput(book,r.sheet,f.meals.rows[4],f.field('Calories').column,'123');
    r.engine.invalidate([`${r.sheet.id}:${key(f.meals.rows[4],f.field('Calories').column)}`]);
    expect(r.value(0,'Calories')).toBe(93.75);
    setInput(book,r.sheet,f.meals.rows[4],f.field('isMeal').column,input);
    r.engine.invalidate([`${r.sheet.id}:${key(f.meals.rows[4],f.field('isMeal').column)}`]);
    for(const field of f.meals.columns.slice(8,14)){
      expect(r.value(0,field.name)).toMatchObject({error:input==='=1/0'?'#DIV/0!':'#VALUE!'});
      expect(r.value(0,field.name)).toEqual(reader(book,f).value(0,field.name));
    }
    expect(r.value(4,'Calories')).toBe(123);
  });
  it('uses the preceding boundary only when an ingredient has no explicit recipe-group owner',()=>{
    const f=mealFormulaFixture();f.put(6,'Meal','');f.put(6,'Portions','');
    f.sheet.groups[0].members=f.sheet.groups[0].members.filter(row=>row!==f.meals.rows[7]);
    const r=reader(updateMealFormulas(f.book,f.fields).book,f);
    expect(r.value(0,'Calories')).toBe(93.75);expect(r.value(4,'Calories')).toBe(50);
  });
  it('does not reuse cached totals after group membership changes, but allows collapse-only layout reuse',()=>{
    const f=mealFormulaFixture();f.put(6,'Meal','');f.put(6,'Portions','');
    const book=updateMealFormulas(f.book,f.fields).book,r=reader(book,f);
    expect(r.value(0,'Calories')).toBe(108.75);
    r.sheet.groups[0].collapsed=true;
    expect(r.engine.rebindLayout(book)).toBe(true);
    setInput(book,r.sheet,f.meals.rows[3],f.field('Date').column,'An unrelated note');
    r.engine.invalidate([`${r.sheet.id}:${key(f.meals.rows[3],f.field('Date').column)}`]);
    r.sheet.groups[2].members.push(f.meals.rows[7]);
    expect(r.engine.rebindLayout(book)).toBe(false);
    expect(reader(book,f).value(0,'Calories')).toBe(93.75);
    expect(reader(book,f).value(4,'Calories')).toBe(50);
  });
  it('shows an explicit error for crossing recipe groups rather than guessing ownership',()=>{
    const f=mealFormulaFixture();
    f.sheet.groups[0].members=[...f.meals.rows.slice(0,4),f.meals.rows[7]];
    f.sheet.groups[2].members.push(f.meals.rows[7]);
    const r=reader(updateMealFormulas(f.book,f.fields).book,f);
    expect(r.value(0,'Calories')).toMatchObject({error:'#VALUE!',detail:expect.stringContaining('overlap')});
  });
  it.each([[false,false],[true,false],[false,true],[true,true]])('rejects divergent duplicate recipe roots without unioning them (reverse %s, mixed scope %s)',(reverse,mixed)=>{
    const f=mealFormulaFixture(),root=f.sheet.groups[0];
    const duplicate={...clone(root),id:'invented-conflicting-root',members:f.meals.rows.slice(0,2)};
    if(mixed)duplicate.table=f.meals.id;
    f.sheet.groups.push(duplicate);if(reverse)f.sheet.groups.reverse();
    const r=reader(updateMealFormulas(f.book,f.fields).book,f);
    expect(r.value(0,'Calories')).toMatchObject({error:'#VALUE!',detail:expect.stringContaining('conflicting')});
  });
  it('accepts equivalent duplicate roots after legitimate organizational and add-on descendants expand',()=>{
    const f=mealFormulaFixture(),root=f.sheet.groups[0];
    root.members=[f.meals.rows[0],f.meals.rows[1],f.meals.rows[2],f.meals.rows[4],f.meals.rows[6],f.meals.rows[7]];
    f.sheet.groups.push({...clone(root),id:'invented-equivalent-root',table:f.meals.id,members:f.meals.rows.slice(0,8)});
    const r=reader(updateMealFormulas(f.book,f.fields).book,f);
    expect(r.value(0,'Calories')).toBe(93.75);expect(r.value(4,'Calories')).toBe(20);
  });
  it('preserves legacy blank-header identities but does not copy their exception to inserted rows',()=>{
    const f=mealFormulaFixture(),book=updateMealFormulas(f.book,f.fields).book,sheet=book.sheets[0],table=book.tables.find(table=>table.id===f.meals.id)!;
    expect(scalar(new Engine(book).cell(sheet.id,f.meals.rows[8],f.field('isMeal').column))).toBe(true);
    const created=addRow(book,sheet,sheet.rows.findIndex(row=>row.id===f.meals.rows[8])+1,table);
    setInput(book,sheet,created.id,f.field('Meal').column,'Invented new section');
    expect(scalar(new Engine(book).cell(sheet.id,created.id,f.field('isMeal').column))).toBe(false);
  });
  it('preserves an existing blank-yield empty-block error but uses new ownership after a yield is entered',()=>{
    const f=mealFormulaFixture();f.put(9,'Meal','Invented following recipe');f.put(9,'Portions','1');f.put(9,'Ingredient','');f.put(9,'Amount','');
    const before=reader(f.book,f).value(8,'Calories');
    expect(before).toMatchObject({error:'#CYCLE!'});
    const book=updateMealFormulas(f.book,f.fields).book,r=reader(book,f);
    expect(r.value(8,'Calories')).toEqual(before);
    setInput(book,r.sheet,f.meals.rows[8],f.field('Portions').column,'2');
    r.engine.invalidate([`${r.sheet.id}:${key(f.meals.rows[8],f.field('Portions').column)}`]);
    expect(r.value(8,'Calories')).toBe(0);
  });
  it.each(['','2','=1/0'])('ends the historical blank-header exception when an Ingredient is entered, with Portions %s',portions=>{
    const f=mealFormulaFixture(),book=updateMealFormulas(f.book,f.fields).book,r=reader(book,f);
    setInput(book,r.sheet,f.meals.rows[8],f.field('Ingredient').column,'Invented seed');
    setInput(book,r.sheet,f.meals.rows[8],f.field('Amount').column,'5');
    setInput(book,r.sheet,f.meals.rows[8],f.field('Unit').column,'g');
    setInput(book,r.sheet,f.meals.rows[8],f.field('Portions').column,portions);
    r.engine.invalidate(['Ingredient','Amount','Unit','Portions'].map(name=>`${r.sheet.id}:${key(f.meals.rows[8],f.field(name).column)}`));
    expect(r.value(8,'isMeal')).toBe(false);expect(r.value(8,'Calories')).toBe(10);
  });
  it('preserves manual values/custom formulas, survives renames/moves and roundtrips idempotently',()=>{
    const f=mealFormulaFixture(),column=f.field('Calories').column,row=f.meals.rows[1];
    f.sheet.cells[key(row,column)]={value:777,calculation:getCell(f.sheet,row,column).formula,note:'Invented override',format:{wrap:false}};
    f.put(3,'Protein (g)','=42');f.put(12,'isMeal','=FALSE');
    const custom=clone(getCell(f.sheet,f.meals.rows[3],f.field('Protein (g)').column));
    const book=updateMealFormulas(f.book,f.fields).book,table=book.tables.find(table=>table.id===f.meals.id)!;
    for(const field of table.columns)renameColumn(book,table,field.id,`Renamed ${field.name}`);
    move(book.sheets[0].columns,0,14);move(table.columns,0,14);
    const restored=parseArchive(stringifyArchive(book)) as Workbook;validateBook(restored);
    expect(reader(restored,f).value(1,'Calories')).toBe(777);
    expect(getCell(restored.sheets[0],f.meals.rows[3],f.field('Protein (g)').column)).toEqual(custom);
    expect(updateMealFormulas(restored,f.fields).changed).toEqual([]);
    expect(updateMealFormulas(restored,f.fields).book).toEqual(restored);
  });
  it('upgrades the exact previous classifier while preserving unrelated custom marker formulas',()=>{
    const f=mealFormulaFixture();
    for(let i=0;i<f.meals.rows.length;i++)f.put(i,'isMeal','=IF([@Meal]="",FALSE,IFERROR([@Portions]<>"",TRUE))');
    f.put(2,'Meal','Invented component');f.put(2,'Portions','Recipe notes');f.put(12,'isMeal','=FALSE');
    const r=reader(updateMealFormulas(f.book,f.fields).book,f);
    expect(r.value(2,'isMeal')).toBe(false);expect(r.value(0,'Calories')).toBe(93.75);
    expect(getCell(r.sheet,f.meals.rows[12],f.field('isMeal').column)).toEqual(getCell(f.sheet,f.meals.rows[12],f.field('isMeal').column));
  });
});
