import {expect,it} from 'vitest';
import {cachedCellText,cellDisplayError,dateFormatContext,displayNumber,displayedDecimals,numericCellText,nutritionCell,nutritionCellDecimals,nutritionFieldText,nutritionMetadata,nutritionText} from '../src/display-values';
import {Engine,scalar} from '../src/formula';
import {blankSheet,createDemo,duplicateSheet,getCell,key,moveColumns,setInput,uid} from '../src/model';
import {displayExcelDate,excelDate} from '../src/dates';
import {applyUndo,capturePatch} from '../src/undo-history';
import {validateBook} from '../src/storage';

it('formats nutrition without unnecessary zeroes while retaining explicit precision and legacy formats',()=>{
  expect([7,7.1,7.125,1.005,-0.001].map(value=>displayNumber(value))).toEqual(['7','7.1','7.13','1.01','0']);
  expect(numericCellText(7,{number:'decimal'})).toBe('7');
  expect(numericCellText(7.123456,{decimals:4},true)).toBe('7.1235');
  expect(numericCellText(.123456,{number:'percent',decimals:3})).toBe('12.346%');
  expect(numericCellText(3.125,undefined,true)).toBe('3.13');
  expect(numericCellText(3.125,undefined,false)).toBe('3.125');
  expect(numericCellText(-0.001,{decimals:2})).toBe('0');
  expect(displayNumber(7,0)).toBe('7');
  expect(displayNumber(1,100,true)).toBe('1.'+'0'.repeat(100));
  expect(['1.230','1e-7','1.23e+3'].map(displayedDecimals)).toEqual([3,7,0]);
  for(const precision of [-1,.5,101,NaN])expect(()=>displayNumber(1,precision)).toThrow('0 to 100');
});
it('shares canonical macro metadata ordering, missing-first values and scoped subsets',()=>{
  const values={sodium:'6',sugar:'5',carbs:'4',fat:'3',protein:'2',calories:'100'};
  expect(nutritionMetadata(values)).toBe('100Cal · 2P · 3F · 4C · 5S · 6So');
  expect(nutritionMetadata({...values,calories:'',sugar:' '})).toBe('Missing calories, sugar | 2P · 3F · 4C · 6So');
  expect(nutritionMetadata({})).toBe('Missing calories, protein, fat, carbs, sugar, sodium');
  expect(nutritionMetadata({...values,calories:'0',sugar:'0',sodium:'0'})).toBe('0Cal · 2P · 3F · 4C · 0S · 0So');
  expect(nutritionMetadata(values,['protein','calories'])).toBe('100Cal · 2P');
  expect(nutritionMetadata({protein:'0'},['calories','protein'])).toBe('Missing calories | 0P');
});
it('composes already formatted cell overrides without re-rounding or mutating source precision',()=>{
  const raw={calories:'120.7654',protein:'4.56789'};
  expect(nutritionMetadata({calories:nutritionFieldText('calories',raw.calories),protein:nutritionFieldText('protein',raw.protein)},['calories','protein'])).toBe('121Cal · 4.6P');
  expect(nutritionMetadata({calories:numericCellText(Number(raw.calories),{decimals:4},0),protein:numericCellText(Number(raw.protein),{decimals:3},1)},['calories','protein'])).toBe('120.7654Cal · 4.568P');
  expect(raw).toEqual({calories:'120.7654',protein:'4.56789'});
  expect(nutritionText('120.7654Cal · 4.56789S · 6.789So')).toBe('121Cal · 4.6S · 6.8So');
});
it('retains unavailable nonblank error detail in missing metadata without treating it as a valid macro',()=>{
  const values={calories:'',protein:'4.5678',fat:'0',carbs:'8',sugar:'not numeric',sodium:'#DIV/0!'};
  expect(nutritionMetadata(values,undefined,['sugar','sodium'])).toBe('Missing calories, sugar (not numeric), sodium (#DIV/0!) | 4.5678P · 0F · 8C');
  expect(nutritionMetadata({...values,calories:'#N/A'},['protein','calories'],['calories','sodium'])).toBe('Missing calories (#N/A) | 4.5678P');
  expect(values.sodium).toBe('#DIV/0!');
});
it('treats current and legacy two-decimal formats as a maximum without changing other precision contracts',()=>{
  const values=[5,5.2,5.236,0,-5.2,1.005,-.001],expected=['5','5.2','5.24','0','-5.2','1.01','0'];
  for(const format of [{decimals:2},{number:'decimal'},{number:'decimal',decimals:2}]){
    expect(values.map(value=>numericCellText(value,format))).toEqual(expected);
  }
  expect(numericCellText(5.2,{decimals:3})).toBe('5.200');
  expect(numericCellText(.52,{number:'percent',decimals:2})).toBe('52.00%');
  expect(numericCellText(5.236,undefined)).toBe('5.236');
});
it('formats identified nutrition strings but retains dates, fractions, percentages and unrelated numbers',()=>{
  expect(nutritionText('120.1234 cal · 4.5678P · 0F')).toBe('120 cal · 4.6P · 0F');
  expect(nutritionText('Calories: 120.1234; Protein (g): 4.5678; sodium 3.1000 mg')).toBe('Calories: 120; Protein (g): 4.6; sodium 3.1 mg');
  expect(nutritionText('2026/12/01; 1/3 cal; 3.1234%; 8.1234 s; reference 7.1234 g')).toBe('2026/12/01; 1/3 cal; 3.1234%; 8.1234 s; reference 7.1234 g');
  expect(nutritionFieldText('protein','3.123456')).toBe('3.1');
  expect(nutritionFieldText('weight','3.123456')).toBe('3.123456');
  expect(nutritionFieldText('calories','120.7654')).toBe('121');
  expect(nutritionText('-1.5 kcal; 0.04F; 1.25e2 cal; 3.25e-1P')).toBe('-2 kcal; 0F; 125 cal; 0.3P');
});
it('uses overridable nutrition defaults for table display without rounding stored values or formulas',()=>{
  const book=createDemo(),table=book.tables.find(table=>table.name==='Ingredients')!,sheet=book.sheets.find(sheet=>sheet.id===table.sheet)!,row=table.rows[0],calories=table.columns[2],protein=table.columns[3],source=table.columns[1];
  setInput(book,sheet,row,source.column,'120.7654');setInput(book,sheet,row,calories.column,'=[@[Serving (g)]]');setInput(book,sheet,row,protein.column,'4.56789');
  const engine=new Engine(book),snapshot=JSON.stringify(book),display=(column:string)=>numericCellText(Number(engine.cell(sheet.id,row,column)),getCell(sheet,row,column).format,nutritionCellDecimals(book,sheet,row,column));
  expect(display(calories.column)).toBe('121');expect(display(protein.column)).toBe('4.6');
  expect(JSON.stringify(book)).toBe(snapshot);expect(engine.cell(sheet.id,row,calories.column)).toBe(120.7654);
  getCell(sheet,row,calories.column).format={decimals:4};expect(display(calories.column)).toBe('120.7654');
  getCell(sheet,row,protein.column).format={decimals:3};expect(display(protein.column)).toBe('4.568');
  expect(engine.cell(sheet.id,row,protein.column)).toBe(4.56789);
  calories.name='Renamed energy';sheet.mealLog={table:table.id,fields:{calories:calories.id}};book.revision++;
  expect(nutritionCellDecimals(book,sheet,row,calories.column)).toBe(0);
  moveColumns(book,sheet,[calories.column],sheet.columns.length);
  expect(nutritionCellDecimals(book,sheet,row,calories.column)).toBe(0);
  expect(nutritionCellDecimals(book,sheet,sheet.rows[10].id,calories.column)).toBeUndefined();
  expect(nutritionCellDecimals(book,sheet,row,source.column)).toBeUndefined();
});
it('limits nutrition defaults to table records and excludes Ingredients O-T helpers',()=>{
  const book=createDemo(),sheet=blankSheet('Precision fixtures',5,21);book.sheets.push(sheet);
  const names=['Food','Calories (kcal)','Protein (g)','Fat (g)','Carbs (g)','Sugar (g)','Sodium (mg)',...Array.from({length:7},(_,i)=>'Other '+i),'Calories2','Fat','Carbs','Sugar','Protein','Sodium','Notes'];
  const table={id:uid(),name:'Ingredients',sheet:sheet.id,header:sheet.rows[0].id,rows:[sheet.rows[1].id],columns:names.map((name,i)=>({id:uid(),name,column:sheet.columns[i].id}))};book.tables.push(table);
  for(let c=1;c<=6;c++)expect(nutritionCell(book,sheet,sheet.rows[1].id,sheet.columns[c].id)).toBe(true);
  for(let c=14;c<=19;c++)expect(nutritionCell(book,sheet,sheet.rows[1].id,sheet.columns[c].id)).toBe(false);
  for(let c=14;c<=19;c++)expect(nutritionCellDecimals(book,sheet,sheet.rows[1].id,sheet.columns[c].id)).toBe(c===14?0:1);
  expect(nutritionCell(book,sheet,sheet.rows[3].id,sheet.columns[1].id)).toBe(false);
  table.columns[20].name='Protein';book.revision++;
  expect(nutritionCell(book,sheet,sheet.rows[1].id,sheet.columns[20].id)).toBe(true);
  table.columns[20].name='Renamed energy';sheet.mealLog={table:table.id,fields:{calories:table.columns[20].id}};book.revision++;
  expect(nutritionCell(book,sheet,sheet.rows[1].id,sheet.columns[20].id)).toBe(true);
});
it.each(['date','date-compact','date-weekday'])('validates precision metadata and parses %s cells with compact-year inputs',number=>{
  const book=createDemo(),sheet=book.sheets.at(-1)!,row=sheet.rows[0].id,column=sheet.columns[0].id;
  sheet.cells[key(row,column)]={value:7.12345,format:{decimals:3}};
  expect(()=>validateBook(book)).not.toThrow();
  for(const decimals of [-1,.5,101]){sheet.cells[key(row,column)].format!.decimals=decimals;expect(()=>validateBook(book)).toThrow('0 to 100');}
  sheet.cells[key(row,column)]={value:0,format:{number}};
  setInput(book,sheet,row,column,'25/9/01');
  expect(getCell(sheet,row,column).value).toBe(excelDate(2025,9,1));
  setInput(book,sheet,row,column,"'nov 22");expect(getCell(sheet,row,column)).toMatchObject({value:'nov 22',dateLiteral:true});
});

it('distinguishes literal hash text from evaluated faults and genuine date-display errors',()=>{
  const book=createDemo(),s=book.sheets.at(-1)!,column=s.columns[0].id;
  const inputs=['#','#tag','#DIV/0!','="#formula text"','=1/0','=NA()'];
  inputs.forEach((value,i)=>setInput(book,s,s.rows[i].id,column,value));
  const engine=new Engine(book),hasError=(i:number)=>cellDisplayError(engine,book,s.id,s.rows[i].id,column,getCell(s,s.rows[i].id,column));
  expect(inputs.map((_,i)=>hasError(i))).toEqual([false,false,false,false,true,true]);
  const date=s.rows[6].id;s.cells[key(date,column)]={value:-1,format:{number:'date'}};
  expect(hasError(6)).toBe(true);
  s.cells[key(date,column)]={value:123,format:{number:'date',dateWhen:{table:'missing',column:'missing'}}};
  engine.invalidate([`${s.id}:${key(date,column)}`]);expect(hasError(6)).toBe(true);
});

it.each(['date-compact','date-weekday'])('conditional %s dates track label edits, renamed/moved columns, copied sheets and the current year',number=>{
  const book=createDemo(),table=book.tables.find(table=>table.name==='Meals')!,s=book.sheets.find(s=>s.id===table.sheet)!,row=table.rows[0],label=table.columns[0],column=table.columns[4].column;
  s.cells[key(row,column)]={value:excelDate(2026,9,1)!,format:{number,dateWhen:{table:table.id,column:label.id}}};
  const engine=new Engine(book),date=getCell(s,row,column);
  const text=(year:number)=>{const context=dateFormatContext(engine,book,s.id,row,date,year);return cachedCellText(engine,s.id,row,column,date,value=>context.enabled?displayExcelDate(Number(value),year,number==='date-weekday')!:String(value),context.key);};
  expect(text(2026)).toBe(number==='date-weekday'?'Tue, 9/1':'9/1');
  setInput(book,s,row,column,'nov 22');expect(getCell(s,row,column).value).toBe(excelDate(new Date().getFullYear(),11,22));
  s.cells[key(row,column)]=date;
  setInput(book,s,row,label.column,'');engine.invalidate([`${s.id}:${key(row,label.column)}`]);
  expect(text(2026)).toBe(String(excelDate(2026,9,1)));
  setInput(book,s,row,column,'nov 22');expect(getCell(s,row,column).value).toBe('nov 22');
  setInput(book,s,row,column,"'nov 22");expect(getCell(s,row,column).value).toBe('nov 22');
  s.cells[key(row,column)]=date;
  setInput(book,s,row,label.column,'New meal');engine.invalidate([`${s.id}:${key(row,label.column)}`]);
  expect(text(2027)).toBe(number==='date-weekday'?'Tue, 26/9/1':'26/9/1');
  label.name='Renamed meal';moveColumns(book,s,[label.column],s.columns.length);
  expect(dateFormatContext(new Engine(book),book,s.id,row,date).enabled).toBe(true);
  const copy=duplicateSheet(book,s),copiedTable=book.tables.find(table=>table.sheet===copy.id)!;
  const conditional=Object.values(copy.cells).find(cell=>cell.format?.dateWhen)!;
  expect(dateFormatContext(new Engine(book),book,copy.id,copiedTable.rows[0],conditional).enabled).toBe(true);
  table.columns=table.columns.filter(field=>field.id!==label.id);
  expect(dateFormatContext(new Engine(book),book,s.id,row,date).error).toBe('#REF!');
});
it('reuses displayed text only while the cell and dependency-tracked value remain current',()=>{
  const book=createDemo(),s=book.sheets.at(-1)!,row=s.rows[0].id,column=s.columns[0].id,formula=s.columns[1].id;
  setInput(book,s,row,column,'4');setInput(book,s,row,formula,'=A1*2');
  const engine=new Engine(book);let calls=0;
  const display=(c:string)=>cachedCellText(engine,s.id,row,c,getCell(s,row,c),value=>{calls++;return String(scalar(value));});
  expect(display(formula)).toBe('8');expect(display(formula)).toBe('8');expect(calls).toBe(1);
  setInput(book,s,row,column,'5');engine.invalidate([`${s.id}:${key(row,column)}`]);
  expect(display(formula)).toBe('10');expect(calls).toBe(2);
  s.cells[key(row,formula)]={...getCell(s,row,formula),format:{number:'decimal'}};
  expect(display(formula)).toBe('10');expect(calls).toBe(3);
  engine.cache.clear();expect(display(formula)).toBe('10');expect(calls).toBe(4);
});

it('retains valid calculations across layout replay and binds subsequent cell invalidation to the new sheet',()=>{
  const book=createDemo(),s=book.sheets.at(-1)!,row=s.rows[0].id,column=s.columns[0].id,formula=s.columns[1].id;
  setInput(book,s,row,column,'4');setInput(book,s,row,formula,'=A1*2');
  const engine=new Engine(book),value=engine.cell(s.id,row,formula);
  const next=applyUndo(book,capturePatch(book,[['sheets',book.sheets.length-1,'outlineView']])).book;
  expect(engine.rebindLayout(next)).toBe(true);expect(engine.cell(s.id,row,formula)).toBe(value);
  const rebound=next.sheets.at(-1)!;setInput(next,rebound,row,column,'6');
  engine.invalidate([`${s.id}:${key(row,column)}`]);expect(scalar(engine.cell(s.id,row,formula))).toBe(12);
  const structural={...next,sheets:next.sheets.map(sheet=>({...sheet,rows:[...sheet.rows].reverse()}))};
  expect(engine.rebindLayout(structural)).toBe(false);
});
it('rebinds proven cell-only Undo without retaining stale dependents or invalidating unrelated calculations',()=>{
  const book=createDemo(),s=book.sheets.at(-1)!,row=s.rows[0].id,a=s.columns[0].id,b=s.columns[1].id,c=s.columns[2].id;
  setInput(book,s,row,a,'4');setInput(book,s,row,b,'=A1*2');setInput(book,s,row,c,'=3+7');
  const engine=new Engine(book);engine.cell(s.id,row,b);const independent=engine.cell(s.id,row,c);
  const changes=[{sheet:s.id,key:key(row,a),value:{value:6}}],next=applyUndo(book,{cells:changes}).book;
  expect(engine.rebindCells(next,changes.map(c=>`${c.sheet}:${c.key}`))).toBe(true);
  expect(engine.cell(s.id,row,b)).toBe(12);expect(engine.cache.get(`${s.id}:${key(row,c)}`)).toBe(independent);
  const structural={...next,sheets:next.sheets.map(s=>({...s,rows:[...s.rows].reverse()}))};
  expect(engine.rebindCells(structural,[`${s.id}:${key(row,a)}`])).toBe(false);
});
it('shares reference and range work without stale matches, numeric results or hidden errors after edits',()=>{
  const book=createDemo(),s=book.sheets.at(-1)!,a=s.columns[0].id,b=s.columns[1].id,c=s.columns[2].id;
  for(let i=0;i<3;i++)setInput(book,s,s.rows[i].id,a,String(i+1));
  setInput(book,s,s.rows[0].id,b,'=SUM(A1:A3)');setInput(book,s,s.rows[0].id,c,'=XMATCH(2,A1:A3,0,-1)');
  const engine=new Engine(book),row=s.rows[0].id;
  expect(engine.cell(s.id,row,b)).toBe(6);expect(engine.cell(s.id,row,c)).toBe(2);
  setInput(book,s,s.rows[2].id,a,'2');engine.invalidate([`${s.id}:${key(s.rows[2].id,a)}`]);
  expect(engine.cell(s.id,row,b)).toBe(5);expect(engine.cell(s.id,row,c)).toBe(3);
  setInput(book,s,s.rows[1].id,a,'=1/0');engine.invalidate([`${s.id}:${key(s.rows[1].id,a)}`]);
  expect(engine.cell(s.id,row,b)).toMatchObject({error:'#DIV/0!'});expect(engine.cell(s.id,row,c)).toBe(3);
});
it('reuses suffix match boundaries with duplicate order, blank comparisons and relevant error propagation',()=>{
  const book=createDemo(),s=book.sheets.at(-1)!,a=s.columns[0].id,b=s.columns[1].id,c=s.columns[2].id;
  for(const [i,value]of ['=1/0','x','X','','x',''].entries())setInput(book,s,s.rows[i].id,a,value);
  const expressions=['=XMATCH("x",A1:A6,0,1)','=XMATCH("x",A3:A6,0,1)','=XMATCH("x",A3:A6,0,-1)','=XMATCH(0,A3:A6,0,1)','=XMATCH("missing",A2:A6,0,1)','=XMATCH("missing",A1:A6,0,1)'];
  expressions.forEach((formula,i)=>setInput(book,s,s.rows[i].id,b,formula));
  const engine=new Engine(book),values=()=>s.rows.slice(0,6).map(r=>engine.cell(s.id,r.id,b));
  expect(values()).toEqual([2,1,3,2,{error:'#N/A'},{error:'#DIV/0!'}]);
  setInput(book,s,s.rows[0].id,a,'=UNKNOWN(1)');engine.invalidate([`${s.id}:${key(s.rows[0].id,a)}`]);
  expect(engine.cell(s.id,s.rows[0].id,b)).toMatchObject({error:'#UNSUPPORTED!'});
  expect(engine.cell(s.id,s.rows[1].id,b)).toBe(1);
  setInput(book,s,s.rows[4].id,a,'=UNKNOWN(1)');engine.invalidate([`${s.id}:${key(s.rows[4].id,a)}`]);
  expect(engine.cell(s.id,s.rows[1].id,b)).toMatchObject({error:'#UNSUPPORTED!'});
  setInput(book,s,s.rows[4].id,a,'z');engine.invalidate([`${s.id}:${key(s.rows[4].id,a)}`]);
  expect(engine.cell(s.id,s.rows[2].id,b)).toBe(1);
  setInput(book,s,s.rows[0].id,c,'=XMATCH("z",A5:A6,0,1)');
  setInput(book,s,s.rows[1].id,c,'=XMATCH("x",A2:A6,0,1)');
  const narrow=new Engine(book);expect(narrow.cell(s.id,s.rows[0].id,c)).toBe(1);expect(narrow.cell(s.id,s.rows[1].id,c)).toBe(1);
});
