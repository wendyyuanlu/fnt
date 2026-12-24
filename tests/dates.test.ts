import { describe,expect,it,vi } from 'vitest';
import { compile,Engine } from '../src/formula';
import { addRow,blankSheet,createDemo,key,renameColumn,setInput,uid,type Workbook } from '../src/model';
import { displayExcelDate,displayPanelDate,excelDate,excelDateText,parseDateInput } from '../src/dates';

describe('year-aware date display',()=>{
  it.each([
    [2026,12,3,2026,'Thu, 12/3'],
    [2025,12,3,2026,'Wed, 25/12/3'],
    [2000,1,2,2026,'Sun, 00/1/2'],
    [2027,12,3,2026,'Fri, 12/3'],
    [2024,2,29,2026,'Thu, 24/2/29']
  ] as const)('labels panel date %s-%s-%s relative to %s',(year,month,day,currentYear,expected)=>{
    const serial=excelDate(year,month,day)!;
    expect(displayPanelDate(serial,currentYear)).toBe(expected);
    expect(displayPanelDate(serial+.5,currentYear)).toBe(expected);
    expect(excelDateText(serial)).toBe(`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`);
  });
  it('updates panel year labels at the local year boundary without changing invalid-date handling',()=>{
    vi.useFakeTimers();
    try{
      const serial=excelDate(2026,12,31)!;
      vi.setSystemTime(new Date(2026,11,31,23,59));expect(displayPanelDate(serial)).toBe('Thu, 12/31');
      vi.setSystemTime(new Date(2027,0,1,0,1));expect(displayPanelDate(serial)).toBe('Thu, 26/12/31');
      for(const value of [-1,Infinity,NaN,2958466])expect(displayPanelDate(value)).toBeUndefined();
    }finally{vi.useRealTimers();}
  });
  it('uses unpadded month/day and two-digit years only for earlier years',()=>{
    expect(displayExcelDate(excelDate(2026,9,29)!,2026)).toBe('9/29');
    expect(displayExcelDate(excelDate(2026,10,2)!,2026)).toBe('10/2');
    expect(displayExcelDate(excelDate(2025,9,29)!,2026)).toBe('25/9/29');
    expect(displayExcelDate(excelDate(2000,1,2)!,2026)).toBe('00/1/2');
    expect(displayExcelDate(excelDate(2027,1,2)!,2026)).toBe('1/2');
  });
  it('changes the display at a year boundary without changing the stored serial or ISO date',()=>{
    const serial=excelDate(2026,12,31)!;
    expect(displayExcelDate(serial,2026)).toBe('12/31');
    expect(displayExcelDate(serial,2027)).toBe('26/12/31');
    expect(excelDateText(serial)).toBe('2026-12-31');
  });
  it('adds abbreviated weekdays without changing the prior/future-year policy',()=>{
    expect(displayExcelDate(excelDate(2026,12,1)!,2026,true)).toBe('Tue, 12/1');
    expect(displayExcelDate(excelDate(2025,12,1)!,2026,true)).toBe('Mon, 25/12/1');
    expect(displayExcelDate(excelDate(2027,1,2)!,2026,true)).toBe('Sat, 1/2');
    expect(displayExcelDate(excelDate(2026,12,1)!,2027,true)).toBe('Tue, 26/12/1');
  });
  it.each([[0,'Sat, 00/1/0'],[1,'Sun, 00/1/1'],[59,'Tue, 00/2/28'],[60,'Wed, 00/2/29'],[61,'Thu, 00/3/1'],[excelDate(2024,2,29)!,'Thu, 24/2/29'],[2958465,'Fri, 12/31']] as const)('uses the Excel weekday sequence for serial %s',(serial,expected)=>{
    expect(displayExcelDate(serial,2026,true)).toBe(expected);
    expect(displayExcelDate(serial+.5,2026,true)).toBe(expected);
  });
  it('retains explicit invalid-date handling',()=>{
    for(const value of [-1,Infinity,NaN,2958466]){expect(displayExcelDate(value,2026)).toBeUndefined();expect(displayExcelDate(value,2026,true)).toBeUndefined();}
  });
  it('parses whole date inputs while retaining recipe notes and invalid calendar dates as text',()=>{
    expect(parseDateInput('nov 22',2026,true)).toBe(excelDate(2026,11,22));
    expect(parseDateInput('November 22, 2025',2026,true)).toBe(excelDate(2025,11,22));
    expect(parseDateInput('11/01',2026,true)).toBe(excelDate(2026,11,1));
    expect(parseDateInput('25/9/01',2026,true)).toBe(excelDate(2025,9,1));
    expect(parseDateInput('2025-09-01',2026,true)).toBe(excelDate(2025,9,1));
    for(const value of ['nov 31','feb 29 2025','Recipe: nov 22','100g','nov 22 then chill'])expect(parseDateInput(value,2026,true)).toBeUndefined();
  });
});

describe('Excel date boundaries without cached values',()=>{
  const cases:[string,number|string][]=[
    ['DATE(1900,1,1)',1],['DATE(1900,2,28)',59],['DATE(1900,2,29)',60],['DATE(1900,3,1)',61],
    ['DATE(1900,3,0)',60],['DATE(1900,2,30)',61],['DATE(1900,1,0)',0],
    ['DATE(0,1,1)',1],['DATE(99,1,1)',36161],['DATE(2025,5,5)',45782],
    ['DATE(2025.9,5.9,5.9)',45782],['DATE(2025,13,1)',46023],['DATE(2025,1,0)',45657],
    ['DATE(9999,12,31)',2958465],['DATE(9999,13,1)','#NUM!'],['DATE(-1,1,1)','#NUM!'],['DATE(1900,0,1)','#NUM!'],
    ['DATEDIF(DATE(2001,1,1),DATE(2003,1,1),"Y")',2],
    ['DATEDIF(DATE(2001,6,1),DATE(2002,8,15),"D")',440],
    ['DATEDIF(DATE(2001,6,15),DATE(2002,8,15),"M")',14],
    ['DATEDIF(DATE(2001,6,15),DATE(2002,8,14),"YM")',1],
    ['DATEDIF(DATE(2020,2,29),DATE(2021,2,28),"Y")',0],
    ['DATEDIF(59,61,"D")',2],['DATEDIF(1.75,2.25,"D")',1],
    ['DATEDIF(2,1,"D")','#NUM!'],['DATEDIF(-1,1,"D")','#NUM!'],['DATEDIF(1,2958466,"D")','#NUM!'],
    ['DATEDIF(1,2,"invalid")','#NUM!'],['DATEDIF(1,2,"MD")','#UNSUPPORTED!'],['DATEDIF(1,2,"YD")','#UNSUPPORTED!'],
  ];
  it.each(cases)('%s → %s',(source,expected)=>{
    const book=createDemo(),s=book.sheets[0],r=s.rows[10].id,c=s.columns[10].id;
    const result=new Engine(book).evaluate(compile('='+source,book,s.id,r,c),s.id,r,c);
    if(typeof expected==='number')expect(result).toBe(expected);
    else expect(result).toMatchObject({error:expected});
  });

  it('inherits date parsing and symbolic Weight lookups for inserted and adjacent future Measurements rows',()=>{
    vi.useFakeTimers();vi.setSystemTime(new Date(2030,0,10));
    try{
      const master=blankSheet('Master',8,3),measurements=blankSheet('Measurements',8,2);
      const book:Workbook={schema:1,id:uid(),title:'Invented date lookup regression',revision:0,sheets:[master,measurements],tables:[],names:[],pickerSources:{}};
      function table(sheet:typeof master,name:string,headers:string[],count:number){
        const table={id:uid(),name,sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,count+1).map(r=>r.id),columns:headers.map((name,i)=>({id:uid(),column:sheet.columns[i].id,name}))};
        book.tables.push(table);return table;
      }
      const source=table(master,'Master',['Date','Weight','isDay'],2),target=table(measurements,'Measurements',['Date','Weight'],1);
      for(let i=0;i<2;i++)for(const[c,value]of [[0,String(excelDate(2030,1,8+i))],[1,String(60+i)],[2,'TRUE']] as const)
        setInput(book,master,source.rows[i],source.columns[c].column,value);
      const initial=target.rows[0],dateColumn=target.columns[0].column,weightColumn=target.columns[1].column;
      measurements.cells[key(initial,dateColumn)]={format:{number:'date-compact'}};
      setInput(book,measurements,initial,weightColumn,'=IFERROR(XLOOKUP(Measurements[@[Date]],FILTER(Master[Date],Master[isDay]),FILTER(Master[Weight],Master[isDay]),""),"")');
      const inserted=addRow(book,measurements,2,target);
      setInput(book,measurements,inserted.id,dateColumn,'jan 8');
      expect(new Engine(book).cell(measurements.id,inserted.id,weightColumn)).toEqual([60]);
      renameColumn(book,source,source.columns[0].id,'Recorded date');
      source.name='Daily records';master.columns.reverse();master.rows.reverse();
      const adjacent=measurements.rows[3].id;
      setInput(book,measurements,adjacent,dateColumn,'1/9');
      expect(target.rows).toContain(adjacent);
      expect(measurements.cells[key(adjacent,dateColumn)].value).toBe(excelDate(2030,1,9));
      expect(new Engine(book).cell(measurements.id,adjacent,weightColumn)).toEqual([61]);
    }finally{vi.useRealTimers();}
  });
});
