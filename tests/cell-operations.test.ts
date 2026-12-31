import { expect,it } from 'vitest';
import { cutCells,shiftCells } from '../src/cell-operations';
import { compile,Engine,displayFormula } from '../src/formula';
import { createDemo,getCell,key,setInput,clone } from '../src/model';
import {applyUndo,structuralUndo} from '../src/undo-history';

function fixture(){
  const book=createDemo(),s=book.sheets[3];s.cells={};
  const put=(r:number,c:number,value:string)=>setInput(book,s,s.rows[r].id,s.columns[c].id,value);
  const value=(r:number,c:number)=>new Engine(book).cell(s.id,s.rows[r].id,s.columns[c].id);
  return {book,s,put,value};
}
function tableFixture(){
  const result=fixture(),{book,s,put}=result;
  put(0,0,'Value');put(0,1,'Other');
  const table={id:'content-cut-table',name:'Cut records',sheet:s.id,header:s.rows[0].id,rows:s.rows.slice(1,4).map(row=>row.id),columns:[{id:'cut-value',name:'Value',column:s.columns[0].id},{id:'cut-other',name:'Other',column:s.columns[1].id}]};
  book.tables.push(table);
  return{...result,table};
}
it('shifts freeform cells down and deletes upward, preserving ranges, names, notes and validation',()=>{
  const {book,s,put,value}=fixture();
  put(0,0,'2');put(1,0,'3');put(2,0,'4');put(0,2,'=SUM(A1:A3)');
  s.cells[key(s.rows[1].id,s.columns[0].id)].note='keep this';
  book.names.push({id:crypto.randomUUID(),name:'Picked',context:s.id,original:'=A2',formula:compile('=A2',book,s.id,s.rows[0].id,s.columns[2].id)});
  s.validations.push({id:crypto.randomUUID(),sheet:s.id,rows:[s.rows[1].id],columns:[s.columns[0].id],source:'="a,b"',values:['a','b']});
  shiftCells(book,s,{r1:1,r2:1,c1:0,c2:0},'down');
  expect(value(0,2)).toBe(9);expect(value(1,0)).toBe(null);expect(value(2,0)).toBe(3);
  expect(displayFormula(getCell(s,s.rows[0].id,s.columns[2].id).formula!,book)).toContain('A4');
  expect(getCell(s,s.rows[2].id,s.columns[0].id).note).toBe('keep this');
  expect(s.validations[0].rows).toEqual([s.rows[2].id]);
  expect(new Engine(book).evaluate(book.names[0].formula,s.id,s.rows[0].id,s.columns[2].id)).toBe(3);
  shiftCells(book,s,{r1:2,r2:2,c1:0,c2:0},'up');
  expect(value(0,2)).toBe(6);expect(book.names[0].formula).toMatchObject({kind:'error',value:{error:'#REF!'}});
});
it('cut moves preserve formula targets, not relative copy offsets, including cross-sheet dependents',()=>{
  const {book,s,put,value}=fixture(),other=book.sheets[0];
  put(0,0,'7');put(0,1,'=A1*2');put(0,4,'=B1');
  s.cells[key(s.rows[1].id,s.columns[1].id)]={format:{bold:true}};
  cutCells(book,s,{r1:0,r2:0,c1:1,c2:1},s,1,1);
  expect(value(1,1)).toBe(14);expect(value(0,4)).toBe(14);expect(value(0,1)).toBe(null);
  cutCells(book,s,{r1:1,r2:1,c1:1,c2:1},other,10,9);
  expect(new Engine(book).cell(other.id,other.rows[10].id,other.columns[9].id)).toBe(14);
  expect(value(0,4)).toBe(14);
  expect(displayFormula(getCell(other,other.rows[10].id,other.columns[9].id).formula!,book)).toContain('Notebook');
});
it('rejects fragmented ranges and partial table shifts without changing data',()=>{
  const {book,s,put}=fixture();
  put(0,0,'1');put(1,0,'2');put(2,0,'3');put(0,3,'=SUM(A1:A3)');put(4,2,'occupied');
  const before=clone(book);
  expect(()=>cutCells(book,s,{r1:1,r2:1,c1:0,c2:0},s,4,2)).toThrow(/fragment/);
  expect(()=>shiftCells(book,book.sheets[1],{r1:1,r2:1,c1:0,c2:0},'down')).toThrow(/table records/);
  expect(()=>cutCells(book,s,{r1:0,r2:0,c1:0,c2:0},book.sheets[1],0,0)).toThrow(/table records|headers/);
  expect(()=>cutCells(book,s,{r1:0,r2:1,c1:0,c2:0},s,s.rows.length-1,0)).toThrow(/outside/);
  expect(book).toEqual(before);
});
it('cuts table-body contents without moving records and restores both populated cells exactly',()=>{
  const {book,s,put,value}=tableFixture(),from=key(s.rows[1].id,s.columns[1].id),to=key(s.rows[2].id,s.columns[1].id);
  put(1,0,'7');put(1,1,'=A2*2');put(1,4,'=B2');put(2,1,'Replaced');
  Object.assign(s.cells[from],{note:'Moved note',format:{bold:true},link:'https://example.test/moved'});
  Object.assign(s.cells[to],{note:'Old note',format:{italic:true}});
  s.validations.push(
    {id:'body-source-validation',sheet:s.id,rows:[s.rows[1].id],columns:[s.columns[1].id],source:'="moved"',values:['moved']},
    {id:'body-target-validation',sheet:s.id,rows:[s.rows[2].id],columns:[s.columns[1].id],source:'="old"',values:['old']});
  const before=clone(book),tables=clone(book.tables),rows=clone(s.rows),columns=clone(s.columns),source=clone(s.cells[from]);
  cutCells(book,s,{r1:1,r2:1,c1:1,c2:1},s,2,1);
  expect(s.cells[from]).toBeUndefined();expect(s.cells[to]).toEqual(source);
  expect(value(2,1)).toBe(14);expect(value(1,4)).toBe(14);
  expect(s.validations).toHaveLength(1);expect(s.validations[0]).toMatchObject({id:'body-source-validation',rows:[s.rows[2].id],columns:[s.columns[1].id]});
  expect(book.tables).toEqual(tables);expect(s.rows).toEqual(rows);expect(s.columns).toEqual(columns);
  const after=clone(book),undone=applyUndo(book,structuralUndo(before,book));
  expect(undone.book).toEqual(before);expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
});
it('cuts contents into and out of a table without moving linked record identities',()=>{
  const {book,s,table,put,value}=tableFixture(),binding={table:table.id,column:table.columns[0].id,row:table.rows[0]};
  put(1,0,'22');put(1,4,'=A2');s.cells[key(s.rows[2].id,s.columns[4].id)]={binding};
  const tables=clone(book.tables);
  cutCells(book,s,{r1:1,r2:1,c1:0,c2:0},s,5,3);
  expect(value(1,0)).toBe(null);expect(value(5,3)).toBe(22);expect(value(1,4)).toBe(22);
  expect(getCell(s,s.rows[2].id,s.columns[4].id).binding).toEqual(binding);
  expect(value(2,4)).toBe(null);
  cutCells(book,s,{r1:5,r2:5,c1:3,c2:3},s,2,0);
  expect(value(5,3)).toBe(null);expect(value(2,0)).toBe(22);expect(value(1,4)).toBe(22);
  expect(book.tables).toEqual(tables);
});
it('keeps overlapping body-cell cuts atomic while retaining header and structural-shift protection',()=>{
  const {book,s,put,value}=tableFixture();put(1,0,'1');put(2,0,'2');put(3,0,'3');
  const before=clone(book);
  expect(()=>cutCells(book,s,{r1:0,r2:0,c1:0,c2:0},s,1,1)).toThrow();
  expect(()=>cutCells(book,s,{r1:1,r2:1,c1:0,c2:0},s,0,1)).toThrow();
  expect(()=>shiftCells(book,s,{r1:1,r2:1,c1:0,c2:0},'down')).toThrow(/table records/);
  expect(book).toEqual(before);
  cutCells(book,s,{r1:1,r2:2,c1:0,c2:0},s,2,0);
  expect([value(1,0),value(2,0),value(3,0)]).toEqual([null,1,2]);
});
it('cut-pastes over populated cells, replacing destination notes, links and validation and restoring both sides exactly',()=>{
  const {book,s,put,value}=fixture(),from=key(s.rows[0].id,s.columns[0].id),to=key(s.rows[1].id,s.columns[1].id);
  put(0,0,'12');put(1,1,'=1/0');put(0,4,'=A1');put(1,4,'=B2');
  Object.assign(s.cells[from],{note:'Copied note',link:'https://example.test/source',format:{bold:true}});
  Object.assign(s.cells[to],{note:'Replaced note',link:'https://example.test/destination',format:{italic:true}});
  s.validations.push(
    {id:'cut-source-validation',sheet:s.id,rows:[s.rows[0].id],columns:[s.columns[0].id],source:'="source"',values:['source']},
    {id:'cut-target-validation',sheet:s.id,rows:[s.rows[1].id],columns:[s.columns[1].id],source:'="old"',values:['old']});
  const before=clone(book),source=clone(s.cells[from]);
  cutCells(book,s,{r1:0,r2:0,c1:0,c2:0},s,1,1);
  expect(s.cells[from]).toBeUndefined();expect(s.cells[to]).toEqual(source);
  expect(value(0,4)).toBe(12);expect(value(1,4)).toBe(12);
  expect(s.validations).toHaveLength(1);
  expect(s.validations[0]).toMatchObject({id:'cut-source-validation',rows:[s.rows[1].id],columns:[s.columns[1].id]});
  const after=clone(book),undone=applyUndo(book,structuralUndo(before,book));
  expect(undone.book).toEqual(before);expect(applyUndo(undone.book,undone.inverse).book).toEqual(after);
});
it('overwrites populated cross-sheet destinations while keeping moved bindings and existing destination dependents',()=>{
  const {book,s,put,value}=fixture(),other=book.sheets[0],ingredients=book.tables.find(table=>table.name==='Ingredients')!;
  put(0,0,'7');put(0,4,'=A1');
  const source=s.cells[key(s.rows[0].id,s.columns[0].id)];
  source.binding={table:ingredients.id,column:ingredients.columns[0].id,row:ingredients.rows[0]};
  const expected=new Engine(book).cell(s.id,s.rows[0].id,s.columns[0].id);
  setInput(book,other,other.rows[10].id,other.columns[9].id,'Old target');
  setInput(book,other,other.rows[11].id,other.columns[9].id,'=J11');
  cutCells(book,s,{r1:0,r2:0,c1:0,c2:0},other,10,9);
  expect(getCell(other,other.rows[10].id,other.columns[9].id).binding).toEqual(source.binding);
  expect(new Engine(book).cell(other.id,other.rows[11].id,other.columns[9].id)).toEqual(expected);
  expect(value(0,4)).toEqual(expected);
});
it('clears occupied destinations covered by blank source cells without touching cells outside the rectangle',()=>{
  const {book,s,put}=fixture();put(0,0,'Moved');put(2,1,'Replaced');put(2,2,'Also replaced');put(2,3,'Outside');
  s.cells[key(s.rows[2].id,s.columns[2].id)].note='Discarded note';
  const outside=clone(s.cells[key(s.rows[2].id,s.columns[3].id)]);
  cutCells(book,s,{r1:0,r2:0,c1:0,c2:1},s,2,1);
  expect(getCell(s,s.rows[2].id,s.columns[1].id).value).toBe('Moved');
  expect(s.cells[key(s.rows[2].id,s.columns[2].id)]).toBeUndefined();
  expect(s.cells[key(s.rows[2].id,s.columns[3].id)]).toEqual(outside);
});
it('moves overlapping cuts from a snapshot and shifts right without dropping bottom-edge data',()=>{
  const {book,s,put,value}=fixture();put(0,0,'1');put(0,1,'2');put(0,2,'3');put(0,3,'Overwritten');
  cutCells(book,s,{r1:0,r2:0,c1:0,c2:2},s,0,1);
  expect([value(0,0),value(0,1),value(0,2),value(0,3)]).toEqual([null,1,2,3]);
  put(0,s.columns.length-1,'99');const oldWidth=s.columns.length;
  shiftCells(book,s,{r1:0,r2:0,c1:1,c2:1},'right');
  expect(s.columns).toHaveLength(oldWidth+1);expect(value(0,oldWidth)).toBe(99);
});
it('refuses to cut generated spill followers or split their output with a shift',()=>{
  const {book,s,put}=fixture();
  put(0,0,'=FILTER(Ingredients[Ingredient],Ingredients[Protein (g)]>8)');
  put(5,3,'Source');
  const before=clone(book);
  expect(()=>cutCells(book,s,{r1:1,r2:1,c1:0,c2:0},s,5,0)).toThrow(/spill cells/);
  expect(()=>shiftCells(book,s,{r1:1,r2:1,c1:0,c2:0},'down')).toThrow(/spill cells/);
  expect(()=>cutCells(book,s,{r1:5,r2:5,c1:3,c2:3},s,1,0)).toThrow(/spill cells/);
  expect(book).toEqual(before);
});
