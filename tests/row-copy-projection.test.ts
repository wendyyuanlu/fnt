import {expect,it} from 'vitest';
import {blankSheet,clone,getCell,setInput,type Table,type Workbook} from '../src/model';
import {tableGroupProjection} from '../src/grouping';

function fixture(){
  const sheet=blankSheet('Copy rows',12,8),rows=sheet.rows.map(row=>row.id),columns=sheet.columns.map(column=>column.id);
  const table=(id:string,start:number):Table=>({
    id,name:id,sheet:sheet.id,header:rows[2],rows:rows.slice(3,8),
    columns:columns.slice(start,start+3).map((column,index)=>({id:id+index,name:'Field '+index,column}))
  });
  const left=table('Left',1),right=table('Right',5);
  const book:Workbook={schema:1,id:'row-copy',title:'Synthetic row copy',revision:0,sheets:[sheet],tables:[left,right],names:[],pickerSources:{}};
  return{book,sheet,rows,columns,left,right};
}

it('projects whole rows without packing hidden columns or dropping the trailing field',()=>{
  const {book,sheet,left,right,rows,columns}=fixture();
  sheet.groups=[
    {id:'hidden-row-details',axis:'row',kind:'summary',table:left.id,members:left.rows.slice(0,3),collapsed:true,label:'Rows'},
    {id:'hidden-field',axis:'column',kind:'range',table:left.id,members:[columns[2]],collapsed:true,label:'Field'}
  ];
  setInput(book,sheet,rows[6],columns[1],'First');
  setInput(book,sheet,rows[6],columns[2],'Hidden');
  setInput(book,sheet,rows[6],columns[3],'=2+3');
  const before=clone(book),project=tableGroupProjection(book,sheet,rows,columns);
  expect(project.source(rows[4],columns[2])).toEqual({row:rows[6],column:columns[3]});
  expect(project.source(rows[4],columns[3])).toEqual({row:rows[4],column:columns[4]});
  for(const column of columns.slice(1,4)){
    expect(project.source(rows[4],column,'row')).toEqual({row:rows[6],column});
    expect(project.display(rows[6],column,'row')).toEqual({row:rows[4],column});
  }
  expect(project.source(rows[4],right.columns[0].column,'row')).toEqual({row:rows[4],column:right.columns[0].column});
  expect(project.source(rows[7],columns[2],'row')).toBeUndefined();
  expect(book).toEqual(before);
});

it('retains hidden blank column positions in whole-row projections',()=>{
  const {book,sheet,left,rows,columns}=fixture(),row=left.rows[0];
  sheet.groups=[{id:'hidden-blank',axis:'column',kind:'range',table:left.id,members:[columns[2]],collapsed:true,label:'Blank'}];
  setInput(book,sheet,row,columns[1],'Before');
  setInput(book,sheet,row,columns[3],'After');
  const before=clone(book),project=tableGroupProjection(book,sheet,rows,columns);
  const values=columns.slice(1,4).map(column=>{
    const position=project.source(row,column,'row')!;
    return getCell(sheet,position.row,position.column).value??'';
  });
  expect(values).toEqual(['Before','','After']);
  expect(project.display(row,columns[2],'row')).toEqual({row,column:columns[2]});
  expect(project.display(row,columns[2])).toBeUndefined();
  expect(book).toEqual(before);
});
