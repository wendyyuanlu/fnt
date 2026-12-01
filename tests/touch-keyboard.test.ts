import {describe,it,expect} from 'vitest';
import {blankSheet,key,type Workbook,type Table} from '../src/model';
import {captureData} from '../src/food-capture';
import {isKeyboardRefocus,numericKeyboardFields,numericKeyboardCell,refocusKeyboard,setKeyboardMode,unitKeyboardCell} from '../src/touch-keyboard';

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
  it('targets exactly the requested fields in each nutrition table',()=>{
    for(const [name,numeric,plain]of [
      ['Master',['Weight','Amount (g)','Amount'],['Date','Food','Unit','Calories']],
      ['Meals',['Amount (g)','Amount'],['Meal','Portions','Unit','Protein (g)']],
      ['Ingredients',['Serving (g)','Conversion Amount','Calories (kcal)','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)'],['Ingredients','Conversion Unit','Type']],
    ] as const){
      const {book,sheet,table}=fixture(),owner=table(name,[...numeric,...plain]),fields=numericKeyboardFields(book);
      for(const field of owner.columns)expect(numericKeyboardCell(book,sheet.id,sheet.rows[1].id,field.column,fields)).toBe((numeric as readonly string[]).includes(field.name));
    }
  });

  describe('shared keyboard switching and unit case',()=>{
    it('returns decimal and integer hints from full keyboard without changing text',()=>{
      const input={inputMode:'decimal',value:'1e2'},labels=new Map<string,string>();
      const toggle={textContent:'',setAttribute:(name:string,value:string)=>{labels.set(name,value);}};
      setKeyboardMode(input,toggle,true,true);
      expect([input.inputMode,toggle.textContent,labels.get('aria-label'),input.value]).toEqual(['text','123','Use number keyboard','1e2']);
      setKeyboardMode(input,toggle,true,false);
      expect([input.inputMode,toggle.textContent]).toEqual(['decimal','ABC']);
      setKeyboardMode(input,toggle,true,false,'numeric');
      expect(input.inputMode).toBe('numeric');
      setKeyboardMode(input,toggle,false,false);
      expect(input.inputMode).toBe('text');
    });
    it('marks only the mode-switch blur/focus and restores backward selection',()=>{
      const sequence:string[]=[],range:unknown[][]=[];
      const input:Parameters<typeof refocusKeyboard>[0]={
        selectionStart:2,selectionEnd:4,selectionDirection:'backward',
        blur(){expect(isKeyboardRefocus(input)).toBe(true);sequence.push('blur');},
        focus(options){expect(options).toEqual({preventScroll:true});expect(isKeyboardRefocus(input)).toBe(true);sequence.push('focus');},
        setSelectionRange(start,end,direction){range.push([start,end,direction]);}
      };
      refocusKeyboard(input,()=>sequence.push('change'));
      expect(sequence).toEqual(['change','blur','focus']);
      expect(range).toEqual([[2,4,'backward']]);
      expect(isKeyboardRefocus(input)).toBe(false);
    });
    it('does not call unsupported selection APIs on number inputs and clears a failed refocus',()=>{
      let ranges=0;
      const input:Parameters<typeof refocusKeyboard>[0]={
        selectionStart:null,selectionEnd:null,selectionDirection:null,
        blur(){},focus(){},setSelectionRange(){ranges++;}
      };
      refocusKeyboard(input,()=>{});
      expect(ranges).toBe(0);
      expect(()=>refocusKeyboard(input,()=>{throw Error('Switch failed');})).toThrow('Switch failed');
      expect(isKeyboardRefocus(input)).toBe(false);
    });
    it('recognizes unit aliases and configured renamed unit columns without targeting headers',()=>{
      const {book,sheet,table}=fixture(),owner=table('Ingredients',['Conversion Unit','Unrelated']);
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
    const {book,sheet,table}=fixture(),owner=table('Ingredients',['Serving (g)','Ingredients']),field=owner.columns[0],remembered=numericKeyboardFields(book);
    owner.name='Pantry';field.name='Portion mass';sheet.columns.reverse();owner.columns.reverse();
    const loaded=structuredClone(book),fields=numericKeyboardFields(loaded,new Set(JSON.parse(JSON.stringify([...remembered]))));
    expect(numericKeyboardCell(loaded,sheet.id,sheet.rows[1].id,field.column,fields)).toBe(true);
    loaded.tables[0].columns=loaded.tables[0].columns.filter(c=>c.id!==field.id);
    expect(numericKeyboardFields(loaded,fields).size).toBe(0);
    expect(book.sheets[0].cells[key(sheet.rows[1].id,field.column)]).toBeUndefined();
  });
});
