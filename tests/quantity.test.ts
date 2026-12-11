import {describe,expect,it} from 'vitest';
import {displayFraction,parseFraction} from '../src/quantity';
import {compile,Engine} from '../src/formula';
import {blankSheet,clone,createDemo,getCell,key,moveColumns,renameColumn,setInput,type Workbook} from '../src/model';

describe('Fraction quantity display',()=>{
  it.each([
    [2,'2'],[-2,'-2'],[0,'0'],[0.5,'1/2'],[1/3,'1/3'],[0.25,'1/4'],
    [1/6,'1/6'],[0.125,'1/8'],[0.75,'3/4'],[2/3,'2/3'],[0.625,'5/8'],
    [1.875,'1 7/8'],[-1.875,'-1 7/8'],[-1/3,'-1/3'],
    [0.81,'0.81'],[0.2,'0.2'],[1/7,'0.14'],[2.805,'2.81'],[1.005,'1.01'],
    [0.3344,'0.33'],[1.0000000000000002,'1'],[-0.0000000000000002,'0'],
    [4503599627370495.5,'4503599627370495 1/2']
  ])('displays %s as %s',(value,expected)=>expect(displayFraction(value)).toBe(expected));

  it.each([0.5,1/3,0.25,1/6,0.125])('uses the original value and inclusive tolerance around %s',fraction=>{
    const expected=displayFraction(fraction);
    for(const sign of [-1,1]){
      for(const delta of [-0.001,-0.000999999,0.000999999,0.001]){
        expect(displayFraction(sign*(fraction+delta))).toBe((sign<0?'-':'')+expected);
      }
      for(const delta of [-0.001000001,0.001000001]){
        expect(displayFraction(sign*(fraction+delta))).not.toContain('/');
      }
    }
  });

  it.each([['1/2',0.5,'1/2'],['2/4',0.5,'1/2'],['1 1/2',1.5,'1 1/2'],['-1 1/2',-1.5,'-1 1/2'],['1½',1.5,'1 1/2'],['2 ⅔',2+2/3,'2 2/3'],['⅛',0.125,'1/8'],['3 ⁄ 4',0.75,'3/4'],['7/3',7/3,'2 1/3']] as const)('reads %s without concatenating mixed-fraction digits',(input,value,text)=>{
    expect(parseFraction(input)).toEqual({kind:'fraction',value,text});
    expect(displayFraction(value,input)).toBe(text);
  });
  it('distinguishes invalid fractions from intact notes while using the shared display rules',()=>{
    expect(parseFraction('1/0')).toMatchObject({kind:'invalid',error:'#DIV/0!'});
    for(const input of ['1//2','1/-2','1.5/2','1/2/3'])expect(parseFraction(input)).toMatchObject({kind:'invalid',error:'#VALUE!'});
    expect(parseFraction('9007199254740992/3')).toMatchObject({kind:'invalid',error:'#NUM!'});
    for(const text of ['1/2 shot glass  ','Recipe: 1/2 cup','tbsp','0.5'])expect(parseFraction(text)).toEqual({kind:'text'});
    expect(displayFraction(1/3)).toBe('1/3');expect(displayFraction(0.3333)).toBe('1/3');
    expect(displayFraction(0.123456789123)).toBe('0.12');
  });
  it.each([['¼',1/4],['¾',3/4],['⅐',1/7],['⅑',1/9],['⅒',1/10],['⅓',1/3],['⅔',2/3],['⅕',1/5],['⅖',2/5],['⅗',3/5],['⅘',4/5],['⅙',1/6],['⅚',5/6],['⅜',3/8],['⅝',5/8],['⅞',7/8],['−½',-1/2]] as const)('understands fraction glyph %s',(input,value)=>{
    expect(parseFraction(input)).toMatchObject({kind:'fraction',value});
  });
  it('keeps quantity inputs numeric with exact editable input and refuses invalid replacement',()=>{
    const book=createDemo(),s=book.sheets.at(-1)!,row=s.rows[0].id,column=s.columns[0].id;
    s.cells[key(row,column)]={value:4,note:'Preserve',format:{number:'fraction',wrap:false}};
    setInput(book,s,row,column,'1½');expect(getCell(s,row,column)).toMatchObject({value:1.5,fractionInput:'1½',note:'Preserve',format:{wrap:false}});
    const previous=structuredClone(getCell(s,row,column));
    expect(()=>setInput(book,s,row,column,'1/0')).toThrow('zero');expect(getCell(s,row,column)).toEqual(previous);
    setInput(book,s,row,column,"'1/2");expect(new Engine(book).cell(s.id,row,column)).toBe('1/2');
    setInput(book,s,row,column,'1/2 shot glass  ');expect(new Engine(book).cell(s.id,row,column)).toBe('1/2 shot glass  ');
  });
  it('interprets legacy fraction quantities and VALUE explicitly without rewriting text or formula results',()=>{
    const book=createDemo(),s=book.sheets.at(-1)!,row=s.rows[0].id,a=s.columns[0].id,b=s.columns[1].id;
    s.cells[key(row,a)]={value:'1/8',format:{number:'fraction'}};
    setInput(book,s,row,b,'=IF(ISNUMBER(A1),A1*80,0)');
    expect(new Engine(book).cell(s.id,row,b)).toBe(10);expect(getCell(s,row,a).value).toBe('1/8');
    const engine=new Engine(book);
    expect(engine.evaluate(compile('=VALUE("1 1/2")',book,s.id,row,a),s.id,row,a)).toBe(1.5);
    expect(engine.evaluate(compile('=VALUE("1/0")',book,s.id,row,a),s.id,row,a)).toMatchObject({error:'#DIV/0!'});
  });
  it('keeps fraction quantities and calculations attached through field moves and renames',()=>{
    const book=createDemo(),table=book.tables.find(t=>t.name==='DailyLog')!,s=book.sheets.find(s=>s.id===table.sheet)!,row=table.rows[0],amount=table.columns[2],calories=table.columns[3];
    s.cells[key(row,amount.column)]={value:0.5,fractionInput:'½',format:{number:'fraction'}};
    setInput(book,s,row,calories.column,'=DailyLog[@[Amount (g)]]*80');
    renameColumn(book,table,amount.id,'Fraction amount');moveColumns(book,s,[amount.column],s.columns.length);
    expect(new Engine(book).cell(s.id,row,calories.column)).toBe(40);
    expect(getCell(s,row,amount.column)).toMatchObject({value:0.5,fractionInput:'½'});
  });

  it('does not expand the tolerance to the next representable value outside the boundary',()=>{
    expect(displayFraction(0.499-Number.EPSILON)).toBe('0.5');
    expect(displayFraction(0.501+Number.EPSILON)).toBe('0.5');
    expect(displayFraction(0.499+Number.EPSILON)).toBe('1/2');
    expect(displayFraction(0.501-Number.EPSILON)).toBe('1/2');
  });

  it('reduces duplicate denominator candidates and does not preserve ineligible authored fractions in display',()=>{
    expect(displayFraction(0.5,'4/8')).toBe('1/2');
    expect(displayFraction(2,'2/1')).toBe('2');
    expect(displayFraction(2,'2 0/8')).toBe('2');
    expect(displayFraction(0.81,'81/100')).toBe('0.81');
    expect(displayFraction(0.2,'1/5')).toBe('0.2');
    expect(parseFraction('81/100')).toEqual({kind:'fraction',value:0.81,text:'81/100'});
    expect(parseFraction('1/0')).toMatchObject({kind:'invalid',error:'#DIV/0!'});
    expect(parseFraction('Preserved text')).toEqual({kind:'text'});
    expect(parseFraction('')).toEqual({kind:'text'});
  });

  it('does not round stored numbers or formulas',()=>{
    const sheet=blankSheet('Invented fractions',4,3);
    const book:Workbook={schema:1,id:'fraction-display',title:'Invented display',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
    const row=sheet.rows[1].id,column=sheet.columns[0].id,result=sheet.columns[1].id;
    sheet.cells[key(row,column)]={format:{number:'fraction'}};
    setInput(book,sheet,row,column,'1.0006');setInput(book,sheet,row,result,'=A2*3');
    const before=clone(book),engine=new Engine(book),value=engine.cell(sheet.id,row,column);
    if(typeof value!=='number')throw Error('Expected the numeric fixture value.');
    expect(value).toBe(1.0006);expect(displayFraction(value)).toBe('1');
    expect(getCell(sheet,row,column).value).toBe(1.0006);
    expect(engine.cell(sheet.id,row,result)).toBe(1.0006*3);
    expect(book).toEqual(before);
  });
});
