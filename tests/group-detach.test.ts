import {expect,it} from 'vitest';
import {blankSheet,clone,setInput,type Group,type Table,type Workbook} from '../src/model';
import {canDetachFromGroup,detachFromGroups,joinPrecedingGroups} from '../src/grouping';
import {Engine,scalar} from '../src/formula';
import {validateBook} from '../src/storage';
import {applyUndo,structuralUndo} from '../src/undo-history';

function fixture(axis:Group['axis'],scoped:boolean){
  const sheet=blankSheet('Groups',16,16);
  const book:Workbook={schema:1,id:'detach-book',title:'Invented groups',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  const make=(id:string,header:number,rows:number[],columns:number[]):Table=>({id,name:id,sheet:sheet.id,header:sheet.rows[header].id,rows:rows.map(i=>sheet.rows[i].id),columns:columns.map((i,n)=>({id:id+'-field-'+n,name:'Field '+n,column:sheet.columns[i].id}))});
  const ten=Array.from({length:10},(_,i)=>i+1),table=make('Main',0,ten,ten);
  const neighbor=axis==='row'?make('Neighbor',0,ten,[12,13]):make('Neighbor',12,[13,14],ten);
  book.tables=[table,neighbor];
  for(const owner of book.tables)for(const field of owner.columns)setInput(book,sheet,owner.header,field.column,field.name);
  const ids=(axis==='row'?sheet.rows:sheet.columns).slice(1,11).map(item=>item.id),scope=scoped?table.id:undefined;
  const group=(id:string,kind:'summary'|'range',members:string[]):Group=>({id,axis,kind,members,collapsed:true,label:id,...(scope?{table:scope}:{})});
  sheet.groups=[
    group('outer','summary',ids),
    group('selected','summary',ids.slice(2,8)),
    group('inner','summary',ids.slice(4,7)),
    group('nested-plain','range',ids.slice(5,7)),
    group('wrapper','range',[ids[2]]),
    group('overlap','range',[ids[1],ids[2],ids[8]]),
    {...group('other-scope','summary',ids),table:neighbor.id}
  ];
  setInput(book,sheet,table.rows[1],table.columns[1].column,'=SUM(1,2)');
  return{book,sheet,ids,scope,table};
}
for(const axis of ['row','column'] as const)for(const scoped of [false,true]){
  it(`detaches a ${scoped?'table':'sheet'} ${axis} summary subtree without losing nested summary/plain groups or identities`,()=>{
    const {book,sheet,ids,scope,table}=fixture(axis,scoped),before=clone(book);
    expect(canDetachFromGroup(sheet,axis,[ids[2]],scope)).toBe(true);
    expect(detachFromGroups(book,sheet,axis,[ids[2]],scope)).toBe(3);
    expect(sheet.groups.find(g=>g.id==='outer')!.members).toEqual([ids[0],ids[1],ids[8],ids[9]]);
    expect(sheet.groups.find(g=>g.id==='overlap')!.members).toEqual([ids[1],ids[8]]);
    expect(sheet.groups.some(g=>g.id==='wrapper')).toBe(false);
    for(const id of ['selected','inner','nested-plain','other-scope'])expect(sheet.groups.find(g=>g.id===id)).toEqual(before.sheets[0].groups.find(g=>g.id===id));
    expect(canDetachFromGroup(sheet,axis,[ids[2]],scope)).toBe(false);
    const expected=clone(before);expected.sheets[0].groups=clone(sheet.groups);expect(book).toEqual(expected);
    expect(scalar(new Engine(book).cell(sheet.id,table.rows[1],table.columns[1].column))).toBe(3);
    validateBook(book);
    const after=clone(book),undo=applyUndo(after,structuralUndo(before,after));
    expect(undo.book).toEqual(before);expect(applyUndo(undo.book,undo.inverse).book).toEqual(after);
    expect(joinPrecedingGroups(book,sheet,axis,[ids[2]],scope,ids[1])).toBeGreaterThan(0);
    expect(sheet.groups.find(g=>g.id==='outer')!.members).toEqual(ids);
    expect(sheet.groups.find(g=>g.id==='nested-plain')).toEqual(before.sheets[0].groups.find(g=>g.id==='nested-plain'));
    expect(canDetachFromGroup(sheet,axis,[ids[2]],scope)).toBe(true);
  });
  it(`detaches an ordinary ${axis} without creating a plain group and supports repeated joins`,()=>{
    const {book,sheet,ids,scope}=fixture(axis,scoped),before=clone(book);
    detachFromGroups(book,sheet,axis,[ids[1]],scope);
    expect(sheet.groups.filter(g=>!before.sheets[0].groups.some(old=>old.id===g.id))).toEqual([]);
    expect(canDetachFromGroup(sheet,axis,[ids[1]],scope)).toBe(false);
    expect(sheet.groups.find(g=>g.id==='other-scope')).toEqual(before.sheets[0].groups.find(g=>g.id==='other-scope'));
    for(let i=0;i<2;i++){
      joinPrecedingGroups(book,sheet,axis,[ids[1]],scope,ids[0]);
      expect(canDetachFromGroup(sheet,axis,[ids[1]],scope)).toBe(true);
      detachFromGroups(book,sheet,axis,[ids[1]],scope);
      expect(sheet.groups.filter(g=>!before.sheets[0].groups.some(old=>old.id===g.id))).toEqual([]);
    }
    expect(sheet.cells).toEqual(before.sheets[0].cells);
    expect(sheet.rows).toEqual(before.sheets[0].rows);expect(sheet.columns).toEqual(before.sheets[0].columns);
    validateBook(book);
  });
}
it('removes a summary with no remaining children without manufacturing a plain group',()=>{
  const {book,sheet,ids}=fixture('row',false);
  sheet.groups=[{id:'one-child',axis:'row',kind:'summary',members:ids.slice(0,2),collapsed:false,label:'Parent'}];
  const before=clone(book);
  detachFromGroups(book,sheet,'row',[ids[1]]);
  expect(sheet.groups).toEqual([]);validateBook(book);
  const expected=clone(before);expected.sheets[0].groups=[];expect(book).toEqual(expected);
  expect(applyUndo(book,structuralUndo(before,book)).book).toEqual(before);
});
it('rejects invalid and cross-table detach selections atomically',()=>{
  const {book,sheet,ids,scope}=fixture('row',true);
  for(const selection of [[],[ids[2],ids[2]],['missing'],[sheet.rows[15].id]]){
    const before=clone(book);expect(()=>detachFromGroups(book,sheet,'row',selection,scope)).toThrow();expect(book).toEqual(before);
  }
  const before=clone(book);expect(()=>detachFromGroups(book,sheet,'row',[ids[2]],'missing')).toThrow();expect(book).toEqual(before);
});
