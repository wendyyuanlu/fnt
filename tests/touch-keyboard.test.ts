import {describe,it,expect} from 'vitest';
import {blankSheet,key,type Workbook,type Table} from '../src/model';
import {captureData} from '../src/food-capture';
import {numericKeyboardFields,numericKeyboardCell,prefersTouchInput,quantityKeyboardCell,touchNavigationButtonsHtml,unitKeyboardCell} from '../src/touch-keyboard';

it('renders one Right, Down, Left set with full shared arrow glyphs',()=>{
  const html=touchNavigationButtonsHtml();
  expect([...html.matchAll(/data-touch-navigation="([^"]+)"/g)].map(match=>match[1])).toEqual(['right','down','left']);
  expect(html.match(/class="icon-button"/g)).toHaveLength(3);
  expect(html.match(/d="M4 12h16m-6-6 6 6-6 6"/g)).toHaveLength(3);
  expect(html).toContain('rotate(90 12 12)');
  expect(html).toContain('rotate(180 12 12)');
  expect(html).not.toContain('d="M9 6l6 6-6 6"');
});

it('prefers desktop input when a laptop has a fine pointer, retaining touch-only phones',()=>{
  expect(prefersTouchInput(10,true,true)).toBe(false);
  expect(prefersTouchInput(10,false,true)).toBe(false);
  expect(prefersTouchInput(0,true,false)).toBe(false);
  expect(prefersTouchInput(5,true,false)).toBe(true);
});

function fixture(){
  const sheet=blankSheet('Keyboard',8,20);
  const book:Workbook={schema:1,id:'book',title:'Invented',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  const table=(name:string,headers:string[],offset=0)=>{
    const table:Table={id:name, name,sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,4).map(r=>r.id),columns:headers.map((name,i)=>({id:`field-${i}`,column:sheet.columns[offset+i].id,name}))};
    book.tables.push(table);return table;
  };
  return{book,sheet,table};
}
describe('touch number-keyboard hints',()=>{
  it('preserves decimal Grams and fraction-capable Amount behavior after the field migration',()=>{
    const {book,sheet,table}=fixture(),owner=table('Ingredients',['Grams','Amount','Unit']),[grams,amount,unit]=owner.columns,row=owner.rows[0];
    expect(quantityKeyboardCell(book,sheet.id,row,grams.column)).toBe(true);
    expect(numericKeyboardCell(book,sheet.id,row,grams.column,numericKeyboardFields(book))).toBe(true);
    expect(quantityKeyboardCell(book,sheet.id,row,amount.column)).toBe(false);
    expect(unitKeyboardCell(book,sheet.id,row,unit.column)).toBe(true);
    const remembered=numericKeyboardFields(book);
    captureData(book).ingredientMappings.push({table:owner.id,fields:{weight:grams.id,amount:amount.id,unit:unit.id}});
    grams.name='Portion mass';amount.name='Portion count';unit.name='Measure';
    expect(quantityKeyboardCell(book,sheet.id,row,grams.column)).toBe(true);
    expect(numericKeyboardCell(book,sheet.id,row,grams.column,numericKeyboardFields(book,remembered))).toBe(true);
    expect(quantityKeyboardCell(book,sheet.id,row,amount.column)).toBe(false);
    expect(unitKeyboardCell(book,sheet.id,row,unit.column)).toBe(true);
  });
  it('requests quantity keyboards for all named Amount and Grams body cells, not headers or unrelated fields',()=>{
    const {book,sheet,table}=fixture(),owner=table('Custom quantities',['Amount',' Grams ',' Amount   (g) ','Amount(g)','Food','Unit','Calories']);
    for(const [index,field]of owner.columns.entries()){
      expect(quantityKeyboardCell(book,sheet.id,owner.rows[0],field.column)).toBe(index<4);
      expect(quantityKeyboardCell(book,sheet.id,owner.header,field.column)).toBe(false);
      expect(quantityKeyboardCell(book,sheet.id,sheet.rows[7].id,field.column)).toBe(false);
    }
  });
  it('retains quantity semantics through configured field renames without changing Unit or nutrient hints',()=>{
    const {book,sheet,table}=fixture(),owner=table('Pantry',['Renamed mass','Renamed amount','Renamed unit','Renamed protein']);
    const [weight,amount,unit,protein]=owner.columns;
    captureData(book).ingredientMappings.push({table:owner.id,fields:{weight:weight.id,amount:amount.id,unit:unit.id,protein:protein.id}});
    expect(quantityKeyboardCell(book,sheet.id,owner.rows[0],weight.column)).toBe(true);
    expect(quantityKeyboardCell(book,sheet.id,owner.rows[0],amount.column)).toBe(true);
    expect(quantityKeyboardCell(book,sheet.id,owner.rows[0],unit.column)).toBe(false);
    expect(quantityKeyboardCell(book,sheet.id,owner.rows[0],protein.column)).toBe(false);
    book.foodCapture!.ingredientMappings=[];
    sheet.mealLog={table:owner.id,fields:{weight:weight.id,amount:amount.id}};
    expect(quantityKeyboardCell(book,sheet.id,owner.rows[0],weight.column)).toBe(true);
    sheet.mealLog={table:'Other',fields:{},ingredients:{table:owner.id,fields:{weight:weight.id,amount:amount.id}}};
    expect(quantityKeyboardCell(book,sheet.id,owner.rows[0],amount.column)).toBe(true);
    owner.columns=owner.columns.filter(field=>field!==amount);
    expect(quantityKeyboardCell(book,sheet.id,owner.rows[0],amount.column)).toBe(false);
  });
  it('targets exactly the requested fields in each nutrition table',()=>{
    for(const [name,numeric,plain]of [
      ['Master',['Weight','Grams','Amount'],['Date','Food','Unit','Calories']],
      ['Meals',['Grams','Amount'],['Meal','Portions','Unit','Protein (g)']],
      ['Ingredients',['Grams','Amount','Calories (kcal)','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)'],['Ingredients','Unit','Type']],
    ] as const){
      const {book,sheet,table}=fixture(),owner=table(name,[...numeric,...plain]),fields=numericKeyboardFields(book);
      for(const field of owner.columns)expect(numericKeyboardCell(book,sheet.id,sheet.rows[1].id,field.column,fields)).toBe((numeric as readonly string[]).includes(field.name));
    }
  });

  describe('unit case',()=>{
    it('recognizes unit aliases and configured renamed unit columns without targeting headers',()=>{
      const {book,sheet,table}=fixture(),owner=table('Ingredients',['Unit','Unrelated']);
      const unit=owner.columns[0],other=owner.columns[1],row=sheet.rows[1].id;
      expect(unitKeyboardCell(book,sheet.id,row,unit.column)).toBe(true);
      expect(unitKeyboardCell(book,sheet.id,row,other.column)).toBe(false);
      expect(unitKeyboardCell(book,sheet.id,owner.header,unit.column)).toBe(false);
      unit.name='Dose measure';sheet.mealLog={table:owner.id,fields:{unit:unit.id}};
      expect(unitKeyboardCell(book,sheet.id,row,unit.column)).toBe(true);
      sheet.mealLog={table:'Master',fields:{},ingredients:{table:owner.id,fields:{unit:unit.id}}};
      expect(unitKeyboardCell(book,sheet.id,row,unit.column)).toBe(true);
      expect(unitKeyboardCell(book,sheet.id,sheet.rows[7].id,unit.column)).toBe(false);
    });
    it('recognizes a renamed Ingredient Unit from its stable capture mapping without a Master sheet',()=>{
      const {book,sheet,table}=fixture(),owner=table('Pantry',['Dose measure','Description']),unit=owner.columns[0],row=sheet.rows[1].id;
      captureData(book).ingredientMappings.push({table:owner.id,fields:{unit:unit.id}});
      expect(unitKeyboardCell(book,sheet.id,row,unit.column)).toBe(true);
      expect(unitKeyboardCell(book,sheet.id,row,owner.columns[1].column)).toBe(false);
      expect(unitKeyboardCell(book,sheet.id,owner.header,unit.column)).toBe(false);
    });
  });
  it('does not apply hints to headers, outside-table cells, or unrelated tables',()=>{
    const {book,sheet,table}=fixture(),owner=table('Master',['Weight','Amount']),unrelated=table('Notes',['Amount'],5);
    table('constructor',['Amount'],8);
    const fields=numericKeyboardFields(book);
    expect(numericKeyboardCell(book,sheet.id,owner.header,owner.columns[0].column,fields)).toBe(false);
    expect(numericKeyboardCell(book,sheet.id,sheet.rows[7].id,owner.columns[0].column,fields)).toBe(false);
    expect(numericKeyboardCell(book,sheet.id,sheet.rows[1].id,unrelated.columns[0].column,fields)).toBe(false);
  });
  it('retains semantic field identities after moves, renames and reloading remembered identities',()=>{
    const {book,sheet,table}=fixture(),owner=table('Ingredients',['Grams','Ingredients']),field=owner.columns[0],remembered=numericKeyboardFields(book);
    owner.name='Pantry';field.name='Portion mass';sheet.columns.reverse();owner.columns.reverse();
    const loaded=structuredClone(book),fields=numericKeyboardFields(loaded,new Set(JSON.parse(JSON.stringify([...remembered]))));
    expect(numericKeyboardCell(loaded,sheet.id,sheet.rows[1].id,field.column,fields)).toBe(true);
    loaded.tables[0].columns=loaded.tables[0].columns.filter(c=>c.id!==field.id);
    expect(numericKeyboardFields(loaded,fields).size).toBe(0);
    expect(book.sheets[0].cells[key(sheet.rows[1].id,field.column)]).toBeUndefined();
  });
});
