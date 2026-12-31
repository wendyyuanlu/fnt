import {expect,it} from 'vitest';
import {compile,Engine} from '../src/formula';
import {blankSheet,clone,duplicateRows,getCell,key,type Workbook} from '../src/model';

function fixture(){
  const sheet=blankSheet('Rows',12,4),book:Workbook={schema:1,id:'book',title:'Rows',revision:0,sheets:[sheet],tables:[],names:[],pickerSources:{}};
  const table={id:'items',name:'Items',sheet:sheet.id,header:sheet.rows[0].id,rows:sheet.rows.slice(1,4).map(row=>row.id),columns:sheet.columns.slice(0,2).map((column,i)=>({id:'field-'+i,column:column.id,name:i?'Value':'Food'})),autoAddSummary:true};
  book.tables.push(table);
  const put=(r:number,c:number,value:string|number)=>{sheet.cells[key(sheet.rows[r].id,sheet.columns[c].id)]={value};};
  put(0,0,'Food');put(0,1,'Value');put(1,0,'Day');put(2,0,'Oats');put(3,0,'Yogurt');put(2,1,7);put(3,1,9);
  sheet.cells[key(sheet.rows[2].id,sheet.columns[2].id)]={formula:compile('=B3*2',book,sheet.id,sheet.rows[2].id,sheet.columns[2].id),note:'Keep note',format:{wrap:false}};
  sheet.cells[key(sheet.rows[8].id,sheet.columns[3].id)]={formula:compile('=B3',book,sheet.id,sheet.rows[8].id,sheet.columns[3].id)};
  sheet.groups=[{id:'day',axis:'row',kind:'summary',table:table.id,members:[...table.rows],collapsed:true,label:'Day'},{id:'sheet-day',axis:'row',kind:'summary',members:[...table.rows],collapsed:true,label:'Day'},{id:'nested',axis:'row',kind:'range',members:table.rows.slice(1),collapsed:true,label:'Foods'}];
  return{book,sheet,table,put};
}
it('duplicates an entire selected summary and nested groups, formulas, dropdowns and row metadata without consuming the original group',()=>{
  const {book,sheet,table}=fixture(),original=clone(sheet),source=sheet.rows[2].id,column=sheet.columns[0].id;
  sheet.rows[2].height=47;sheet.rows[2].hypotheticalTables={[table.id]:true};
  sheet.validations.push({id:'food-dd',sheet:sheet.id,rows:[source],columns:[column],source:'',values:['Oats'],extendRows:true});
  const copied=duplicateRows(book,sheet,[table.rows[0]]);
  expect(copied).toHaveLength(3);expect(table.rows).toHaveLength(6);expect(table.rows.slice(3)).toEqual(copied);
  for(const group of original.groups){
    expect(sheet.groups.find(current=>current.id===group.id)).toEqual(group);
    const copy=sheet.groups.find(current=>current.id!==group.id&&current.table===group.table&&current.label===group.label)!;
    expect(copy).toMatchObject({...group,id:copy.id,members:group.members.map(row=>copied[original.rows.findIndex(item=>item.id===row)-1])});
  }
  const formula=getCell(sheet,copied[1],sheet.columns[2].id);
  expect(formula).toMatchObject({note:'Keep note',format:{wrap:false}});
  const engine=new Engine(book);expect(engine.cell(sheet.id,copied[1],sheet.columns[2].id)).toBe(14);
  expect(engine.cell(sheet.id,original.rows[8].id,sheet.columns[3].id)).toBe(7);
  expect(sheet.rows.find(row=>row.id===copied[1])).toMatchObject({height:47,hypotheticalTables:{[table.id]:true}});
  expect(sheet.validations.filter(validation=>validation.rows.includes(copied[1]))).toEqual([expect.objectContaining({values:['Oats'],rows:[copied[1]],columns:[column]})]);
});
it('duplicates a plain sheet row without a table or neighboring-row mutation',()=>{
  const {book,sheet}=fixture(),source=sheet.rows[8].id,original=clone(sheet);
  const [copy]=duplicateRows(book,sheet,[source]);
  expect(sheet.rows[9].id).toBe(copy);expect(new Engine(book).cell(sheet.id,copy,sheet.columns[3].id)).toBe(9);
  for(const row of original.rows)for(const column of original.columns)expect(getCell(sheet,row.id,column.id)).toEqual(getCell(original,row.id,column.id));
});
it('rejects headers, missing source rows and incompatible table boundaries without modifying the source',()=>{
  const {book,sheet,table}=fixture();
  for(const ids of [[table.header],['removed-row'],[table.rows[1],sheet.rows[8].id]]){
    const before=clone(book);expect(()=>duplicateRows(book,sheet,ids)).toThrow();expect(book).toEqual(before);
  }
});
