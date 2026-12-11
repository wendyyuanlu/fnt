import {expect,it} from 'vitest';
import {gridColumnLayout,projectionColumnRuns} from '../src/grid-column-layout';
import {blankSheet,clone,type Workbook} from '../src/model';
import {tableGroupProjection} from '../src/grouping';

const columns=[{id:'A',width:145},{id:'B',width:118},{id:'C',width:207},{id:'D',width:286},{id:'E',width:145}];
it('retains the source field width while sheet headers and unrelated rows keep their own geometry',()=>{
  const before=clone(columns),table={id:'table',rows:new Set(['header','record']),columns:new Set(['B','C','D'])};
  const plan=gridColumnLayout(columns,[table],(_,slot)=>slot==='C'?'D':slot==='D'?undefined:slot);
  expect(plan.sheet('C')).toMatchObject({left:263,width:207});
  expect(plan.sheet('D')).toMatchObject({left:470,width:286});
  expect(plan.cell('record','C')).toMatchObject({left:263,width:286});
  expect(plan.cell('header','C')).toEqual(plan.cell('record','C'));
  expect(plan.cell('record','D')).toMatchObject({left:549,width:207});
  expect(plan.cell('record','B')).toMatchObject({left:145,width:118});
  expect(plan.cell('neighbor','C')).toEqual(plan.sheet('C'));
  expect(columns).toEqual(before);
  for(const row of ['record','neighbor']){
    let end=0;
    for(const column of columns){const cell=plan.cell(row,column.id);expect(cell.left).toBe(end);end+=cell.width;}
    expect(end).toBe(columns.reduce((sum,column)=>sum+column.width,0));
  }
});
it('tiles several independently collapsed table bands without creating synthetic selectable cells',()=>{
  const tables=[{id:'one',rows:new Set(['one']),columns:new Set(['B','C','D'])},{id:'two',rows:new Set(['two']),columns:new Set(['B','C','D'])}];
  const plan=gridColumnLayout(columns,tables,(table,slot)=>table==='one'?(slot==='C'?'D':slot==='D'?undefined:slot):(slot==='B'?'C':slot==='C'?'D':slot==='D'?undefined:slot));
  for(const row of ['one','two','outside']){
    const cells=columns.map(column=>plan.cell(row,column.id));
    expect(cells.reduce((sum,cell)=>sum+cell.colspan,0)).toBe(plan.widths.length);
    cells.forEach((cell,index)=>{if(index)expect(cell.left).toBe(cells[index-1].left+cells[index-1].width);});
  }
  expect(plan.cell('two','B').width).toBe(207);expect(plan.cell('two','C').width).toBe(286);
});
it('retains the released mapping and geometry for unselected gap and pin crossings',()=>{
  const sheet=blankSheet('Invented',3,6),book:Workbook={schema:1,id:'width-book',title:'Invented widths',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  const ids=sheet.columns.map(column=>column.id),owned=new Set([ids[0],ids[2],ids[3],ids[4]]);
  sheet.columns[3].pinned=true;
  book.tables=[{id:'table',name:'Table',sheet:sheet.id,header:sheet.rows[0].id,rows:[sheet.rows[1].id],columns:[...owned].map((column,index)=>({id:'field-'+index,name:'Field '+index,column}))}];
  sheet.groups=[{id:'hide',axis:'column',kind:'range',table:'table',members:[ids[0],ids[2]],collapsed:true,label:'Hidden'}];
  expect(projectionColumnRuns(sheet.columns,owned)).toEqual([[ids[0]],[ids[2]],[ids[3]],[ids[4]]]);
  const before=clone(book),project=tableGroupProjection(book,sheet,sheet.rows.map(row=>row.id),ids);
  expect(project.source(sheet.rows[1].id,ids[0])).toEqual({row:sheet.rows[1].id,column:ids[3]});
  expect(project.source(sheet.rows[1].id,ids[2])).toEqual({row:sheet.rows[1].id,column:ids[4]});
  const plan=gridColumnLayout(sheet.columns,[{id:'table',rows:new Set([sheet.rows[0].id,sheet.rows[1].id]),columns:owned}],(table,id)=>project.axis(table,'column',id));
  expect(plan.projected).toBe(false);
  for(const id of ids)expect(plan.cell(sheet.rows[1].id,id)).toEqual(plan.sheet(id));
  expect(book).toEqual(before);
});
it('isolates an incompatible table without holding an independent contiguous table',()=>{
  const input=columns.map(column=>({...column})),before=clone(input);
  const tables=[{id:'normal',rows:new Set(['normal']),columns:new Set(['B','C','D'])},{id:'gap',rows:new Set(['gap']),columns:new Set(['B','D'])}];
  const plan=gridColumnLayout(input,tables,(table,slot)=>table==='normal'?(slot==='C'?'D':slot==='D'?undefined:slot):(slot==='B'?'D':undefined));
  expect(plan.cell('normal','C').width).toBe(286);
  for(const column of input)expect(plan.cell('gap',column.id)).toEqual(plan.sheet(column.id));
  expect(input).toEqual(before);
});
it('leaves ordinary layouts one track per column and uses native fractional width precision',()=>{
  const plain=gridColumnLayout(columns,[],(_,id)=>id);
  expect(plain.projected).toBe(false);expect(plain.widths).toEqual(columns.map(column=>column.width));
  expect(columns.map(column=>plain.sheet(column.id).colspan)).toEqual([1,1,1,1,1]);
  const fractional=gridColumnLayout([{id:'one',width:118.1},{id:'two',width:207.2}],[],(_,id)=>id);
  expect(fractional.sheet('one').width).toBeCloseTo(118.1,1);
  expect(fractional.sheet('two').left).toBe(fractional.sheet('one').width);
});
it('rejects native cell spans the browser would clamp instead of silently distorting widths',()=>{
  const input=[{id:'hidden-wide',width:1000},...Array.from({length:10},(_,i)=>({id:'small-'+i,width:40+2**i/64})),{id:'last-wide',width:1000}];
  const before=clone(input),tables=Array.from({length:1024},(_,i)=>({id:String(i),rows:new Set([String(i)]),columns:new Set(input.map(column=>column.id))}));
  expect(()=>gridColumnLayout(input,tables,(table,slot)=>{
    const visible=input.filter(column=>column.id!=='hidden-wide'&&(!column.id.startsWith('small-')||(Number(table)&2**Number(column.id.slice(6)))===0));
    return visible[input.findIndex(column=>column.id===slot)]?.id;
  })).toThrow(/native table span limit/);
  expect(input).toEqual(before);
});
