import {expect,it} from 'vitest';
import {gridColumnLayout} from '../src/grid-column-layout';
import {blankSheet,clone,type Workbook} from '../src/model';
import {tableGroupProjection} from '../src/grouping';

function fixture(){
  const sheet=blankSheet('Invented',5,9),ids=sheet.columns.map(column=>column.id),rows=sheet.rows.map(row=>row.id);
  [100,118,80,207,90,286,145,150,160].forEach((width,index)=>{sheet.columns[index].width=width;});
  const book:Workbook={schema:1,id:'width-book',title:'Invented widths',revision:0,sheets:[sheet],tables:[
    {id:'left',name:'Left',sheet:sheet.id,header:rows[0],rows:[rows[1],rows[2]],columns:[1,3,5].map(index=>({id:'field-'+index,name:'Field '+index,column:ids[index]}))},
    {id:'right',name:'Right',sheet:sheet.id,header:rows[0],rows:[rows[1]],columns:[7,8].map(index=>({id:'right-'+index,name:'Right '+index,column:ids[index]}))}
  ],names:[],pickerSources:{}};
  sheet.groups=[{id:'hide',axis:'column',kind:'range',table:'left',members:[ids[3]],collapsed:true,label:'Hidden'}];
  const plan=()=>{
    const projection=tableGroupProjection(book,sheet,rows,ids),sources=new Map(projection.columnLayouts.flatMap(plan=>[...plan.rows].map(row=>[row,plan.sourceColumns] as const)));
    const layout=gridColumnLayout(sheet.columns,projection.columnLayouts,(row,column)=>sources.get(row)!.get(column));
    return{projection,layout};
  };
  return{sheet,book,ids,rows,plan};
}

it('reclaims hidden width without a gap while preserving source order including unowned and neighboring table cells',()=>{
  const {sheet,book,ids,rows,plan}=fixture(),before=clone(book),{projection,layout}=plan(),visible=ids.filter(id=>id!==ids[3]);
  let end=0;
  for(let index=0;index<visible.length;index++){
    const source=visible[index],slot=ids[index],width=sheet.columns.find(column=>column.id===source)!.width!;
    expect(projection.source(rows[1],slot)).toEqual({row:rows[1],column:source});
    expect(projection.display(rows[1],source)).toEqual({row:rows[1],column:slot});
    expect(layout.cell(rows[1],slot)).toMatchObject({left:end,width});end+=width;
  }
  expect(projection.display(rows[1],ids[3])).toBeUndefined();
  expect(projection.source(rows[1],ids.at(-1)!)).toBeUndefined();
  expect(projection.axis('left','column',ids[2])).toBeUndefined();
  expect(projection.axis('left','column',ids[4])).toBe(ids[5]);
  expect(projection.axis('right','column',ids[6])).toBe(ids[7]);
  expect(layout.tail(rows[1])).toMatchObject({left:end,width:207});
  expect(layout.cell(rows[1],ids.at(-1)!)).toMatchObject({width:0,colspan:0});
  for(const id of ids)expect(layout.cell(rows[3],id)).toEqual(layout.sheet(id));
  expect(book).toEqual(before);
});

it('combines side-by-side hidden scopes by row and never projects a source twice',()=>{
  const {sheet,book,ids,rows,plan}=fixture();
  sheet.groups.push({id:'right-hide',axis:'column',kind:'range',table:'right',members:[ids[7]],collapsed:true,label:'Right hidden'});
  const {projection,layout}=plan();
  expect(projection.source(rows[1],ids[6])?.column).toBe(ids[8]);
  expect(projection.source(rows[2],ids[6])?.column).toBe(ids[7]);
  expect(layout.tail(rows[1])!.width).toBe(357);
  expect(layout.tail(rows[2])!.width).toBe(207);
  expect(projection.columnLayouts).toHaveLength(2);
  for(const row of rows.slice(0,3)){
    const spans=ids.reduce((sum,id)=>sum+layout.cell(row,id).colspan,0)+(layout.tail(row)?.colspan??0);
    expect(spans).toBe(layout.widths.length);
  }
});

it('keeps pin behavior attached to visible source identity across shifted slots and removes hidden pin offsets',()=>{
  const {sheet,ids,rows,plan}=fixture();
  sheet.columns[1].pinned=true;sheet.columns[3].pinned=true;sheet.columns[5].pinned=true;
  const {projection,layout}=plan(),slot=projection.display(rows[1],ids[5])!.column;
  expect(layout.pin(rows[1],ids[1])).toEqual({left:0,right:286});
  expect(layout.pin(rows[1],slot)).toEqual({left:118,right:0});
  expect(layout.pin(rows[1],ids[3])).toBeUndefined();
  expect(layout.cell(rows[1],slot).width).toBe(286);
});

it('retains row-only clipboard projection and scoped row compaction under full-row column packing',()=>{
  const {sheet,book,ids,rows,plan}=fixture();
  sheet.groups.push({id:'rows-hide',axis:'row',kind:'range',table:'left',members:[rows[1]],collapsed:true,label:'Rows'});
  const before=clone(book),{projection}=plan();
  expect(projection.source(rows[1],ids[3],'row')).toEqual({row:rows[2],column:ids[3]});
  expect(projection.display(rows[2],ids[3],'row')).toEqual({row:rows[1],column:ids[3]});
  expect(projection.source(rows[1],ids[4])).toEqual({row:rows[2],column:ids[5]});
  expect(projection.source(rows[1],ids[2])).toEqual({row:rows[1],column:ids[2]});
  expect(projection.display(rows[2],ids[5])).toEqual({row:rows[1],column:ids[4]});
  expect(book).toEqual(before);
});

it('preserves nonzero row-compaction blank intervals before unrelated cells while eliding only zero-width column tails',()=>{
  const {sheet,ids,rows,plan}=fixture();
  sheet.groups=[{id:'row-only',axis:'row',kind:'range',table:'left',members:[rows[1]],collapsed:true,label:'Rows'}];
  const {projection,layout}=plan();
  for(const column of [ids[1],ids[3],ids[5]]){
    expect(projection.source(rows[2],column)).toBeUndefined();
    expect(layout.cell(rows[2],column)).toEqual(layout.sheet(column));
    expect(layout.cell(rows[2],column).colspan).toBeGreaterThan(0);
  }
  for(const column of [ids[0],ids[2],ids[4],ids[6],ids[7],ids[8]])expect(projection.source(rows[2],column)).toEqual({row:rows[2],column});
  expect(layout.tail(rows[2])).toBeUndefined();
});

it('restores the original row geometry after show and preserves fractional source widths',()=>{
  const {sheet,ids,rows,plan}=fixture();
  sheet.columns[5].width=286.125;
  const hidden=plan();expect(hidden.layout.cell(rows[1],ids[4]).width).toBe(286.125);
  sheet.groups[0].collapsed=false;
  const shown=plan();expect(shown.projection.columnLayouts).toHaveLength(0);
  expect(shown.layout.projected).toBe(false);expect(shown.layout.widths).toEqual(sheet.columns.map(column=>column.width));
  for(const id of ids)expect(shown.layout.cell(rows[1],id)).toEqual(shown.layout.sheet(id));
});

it('rejects repeated or missing source identities instead of stretching or silently dropping data',()=>{
  const columns=[{id:'a',width:100},{id:'b',width:200}],plans=[{rows:new Set(['row'])}];
  expect(()=>gridColumnLayout(columns,plans,()=> 'a')).toThrow(/repeats a source/);
  expect(()=>gridColumnLayout(columns,plans,(_,id)=>id==='a'?'missing':undefined)).toThrow(/no longer exists/);
});

it('splits only the far-right inert remainder at the native thousand-track boundary',()=>{
  const columns=Array.from({length:1005},(_,index)=>({id:String(index),width:1}));
  const layout=gridColumnLayout(columns,[{rows:new Set(['row'])}],(_,slot)=>slot==='0'?'1004':undefined);
  expect(layout.cell('row','0')).toEqual({left:0,width:1,colspan:1});
  expect(layout.tail('row')).toEqual({left:1,width:1004,colspan:1004,spans:[1000,4]});
});
