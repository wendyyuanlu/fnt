import {allSheets,clone,retainFoodCaptureCapability,type Cell,type Workbook} from './model';
import type {TextEditState} from './text-edit-groups';
import type {TextHistoryTarget} from './anchored-text-history';

export const undoLimit=1000;
export interface Patch {path:(string|number)[];exists:boolean;value?:unknown}
export type History={book:Workbook}|{cells:{sheet:string;key:string;value?:Cell}[]}|{patch:Patch[]};
export interface UndoTextEditor extends Pick<TextEditState,'start'|'end'|'direction'> {
  target:TextHistoryTarget;
  stack:'undo'|'redo';
  cursor:number;
}
export interface UndoHistory {undo:History[];redo:History[];navigationVersion?:number;textEditor?:UndoTextEditor}
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const own=(value:object,key:string|number)=>Object.prototype.hasOwnProperty.call(value,key);

export function coalesceUndoWithoutContext(earlier:History,later:History):History|undefined{
  if('book'in earlier)return earlier;
  if('book'in later)return{book:applyUndo(later.book,earlier).book};
  if('cells'in earlier&&'cells'in later){
    const seen=new Set<string>();
    return{cells:[...earlier.cells,...later.cells].filter(change=>{
      const address=JSON.stringify([change.sheet,change.key]);
      if(seen.has(address))return false;
      seen.add(address);return true;
    })};
  }
  if('patch'in earlier&&'patch'in later)return{patch:[...later.patch,...earlier.patch]};
}

export function coalesceUndo(current:Workbook,earlier:History,later:History):History{
  if('book'in earlier)return earlier;
  if('book'in later)return{book:applyUndo(later.book,earlier).book};
  const joined=coalesceUndoWithoutContext(earlier,later);
  if(joined)return joined;
  const patches=(entry:Exclude<History,{book:Workbook}>,source:Workbook):Patch[]=>{
    if('patch'in entry)return entry.patch;
    const paths=new Map<string,Patch['path']>();
    source.sheets.forEach((sheet,index)=>paths.set(sheet.id,['sheets',index]));
    source.dropdownData?.sheets.forEach((sheet,index)=>paths.set(sheet.id,['dropdownData','sheets',index]));
    return entry.cells.map(change=>{
      const path=paths.get(change.sheet);
      if(!path)throw Error('Undo target no longer exists. Restore from recovery.');
      return{path:[...path,'cells',change.key],exists:change.value!==undefined,value:change.value};
    });
  };
  return{patch:[...patches(later,current),...patches(earlier,'cells'in earlier?applyUndo(current,later).book:current)]};
}

export function structuralUndo(before:unknown,after:unknown,skipCells=false):History{
  const patch:Patch[]=[],path:Patch['path']=[];
  const emit=(exists:boolean,value:unknown)=>patch.push({path:[...path],exists,value:clone(value)});
  const child=(key:string|number,first:unknown,second:unknown,exists=true)=>{
    if(Object.is(first,second))return;
    path.push(key);visit(first,second,exists);path.pop();
  };
  const visit=(first:unknown,second:unknown,exists=true)=>{
    if(Object.is(first,second))return;
    if(Array.isArray(first)&&Array.isArray(second)&&first.length!==second.length&&!first.slice(0,Math.min(first.length,second.length)).some((item,i)=>record(item)&&record(second[i])&&typeof item.id==='string'&&item.id!==second[i].id)){
      if(first.length>second.length){path.push('length');emit(true,first.length);path.pop();}
      for(let i=0;i<Math.max(first.length,second.length);i++){
        if(i<first.length&&i<second.length)child(i,first[i],second[i]);
        else{path.push(i);emit(i<first.length,first[i]);path.pop();}
      }
      if(first.length<second.length){path.push('length');emit(true,first.length);path.pop();}
      return;
    }
    if(Array.isArray(first)&&Array.isArray(second)&&first.length===second.length&&!first.some((item,i)=>record(item)&&record(second[i])&&typeof item.id==='string'&&item.id!==second[i].id)){
      first.forEach((value,i)=>child(i,value,second[i]));return;
    }
    if(record(first)&&record(second)){
      for(const key of Object.keys(first)){
        if(skipCells&&key==='cells'&&typeof first.id==='string'&&Array.isArray(first.rows))continue;
        if(own(second,key))child(key,first[key],second[key]);
        else{path.push(key);emit(true,first[key]);path.pop();}
      }
      for(const key of Object.keys(second)){
        if(own(first,key)||skipCells&&key==='cells'&&typeof first.id==='string'&&Array.isArray(first.rows))continue;
        path.push(key);emit(false,undefined);path.pop();
      }
      return;
    }
    emit(exists,first);
  };
  visit(before,after);
  return{patch};
}

// Editing commands replace stored cells; unchanged cells and ASTs can stay shared.
export function editSnapshot(book:Workbook,cellSheets?:ReadonlySet<string>):Workbook{
  const empty=(s:ReturnType<typeof allSheets>[number])=>({...s,cells:{}});
  const snapshot=clone({...book,sheets:book.sheets.map(empty),...(book.dropdownData?{dropdownData:{...book.dropdownData,sheets:book.dropdownData.sheets.map(empty)}}:{})});
  const sources=new Map(allSheets(book).map(s=>[s.id,s]));
  for(const s of allSheets(snapshot)){
    const cells=sources.get(s.id)!.cells;
    s.cells=!cellSheets||cellSheets.has(s.id)?{...cells}:cells;
  }
  return snapshot;
}

export function invertCellUndo(current:Workbook,entry:Extract<History,{cells:unknown}>):Extract<History,{cells:unknown}>{
  const sheets=new Map(allSheets(current).map(sheet=>[sheet.id,sheet]));
  const staged=new Map<string,Map<string,Cell|undefined>>();
  return{cells:entry.cells.map(change=>{
    const sheet=sheets.get(change.sheet);
    if(!sheet)throw Error('Undo target no longer exists. Restore from recovery.');
    if(['__proto__','constructor','prototype'].includes(change.key))throw Error('Invalid undo cell key. Restore from recovery.');
    let cells=staged.get(change.sheet);
    if(!cells){cells=new Map();staged.set(change.sheet,cells);}
    const value=cells.has(change.key)?cells.get(change.key):sheet.cells[change.key];
    cells.set(change.key,change.value||undefined);
    return{sheet:change.sheet,key:change.key,value:clone(value)};
  })};
}

export function applyUndo(current:Workbook,entry:History):{book:Workbook;inverse:History}{
  if('book'in entry){
    const book={...clone(entry.book),schema:current.schema>entry.book.schema?current.schema:entry.book.schema};
    retainFoodCaptureCapability(book,current);
    return{book,inverse:{book:clone(current)}};
  }
  let book:Workbook;
  if('cells'in entry){
    book={...current,sheets:[...current.sheets],...(current.dropdownData?{dropdownData:{...current.dropdownData,sheets:[...current.dropdownData.sheets]}}:{})};
    const copied=new Map<string,ReturnType<typeof allSheets>[number]>();
    const inverse:Extract<History,{cells:unknown}>={cells:[]};
    for(const change of entry.cells){
      let sheet=copied.get(change.sheet);
      if(!sheet){
        const list=book.sheets.some(sheet=>sheet.id===change.sheet)?book.sheets:book.dropdownData?.sheets;
        const index=list?.findIndex(sheet=>sheet.id===change.sheet)??-1;
        if(!list||index<0)throw Error('Undo target no longer exists. Restore from recovery.');
        sheet={...list[index],cells:{...list[index].cells}};list[index]=sheet;copied.set(change.sheet,sheet);
      }
      if(['__proto__','constructor','prototype'].includes(change.key))throw Error('Invalid undo cell key. Restore from recovery.');
      inverse.cells.push({sheet:sheet.id,key:change.key,value:clone(sheet.cells[change.key])});
      if(change.value)sheet.cells[change.key]=clone(change.value);else delete sheet.cells[change.key];
    }
    return{book,inverse};
  }
  book={...current};
  const copied=new WeakSet<object>([book]);
  const inverse:Patch[]=[];
  for(const change of entry.patch){
    if(!change.path.length||change.path.some(key=>['__proto__','constructor','prototype'].includes(String(key))))throw Error('Invalid undo history path. Restore from recovery.');
    let target:unknown=book;
    for(const key of change.path.slice(0,-1)){
      if(!target||typeof target!=='object'||!own(target,key))throw Error('Undo history does not match this workbook. Restore from recovery.');
      const container=target as Record<string|number,unknown>,child=container[key];
      if(!child||typeof child!=='object')throw Error('Undo history does not match this workbook. Restore from recovery.');
      if(!copied.has(child)){
        const copy=Array.isArray(child)?[...child]:{...child};
        container[key]=copy;copied.add(copy);
      }
      target=container[key];
    }
    if(!target||typeof target!=='object')throw Error('Undo history target is unavailable. Restore from recovery.');
    const container=target as Record<string|number,unknown>,key=change.path.at(-1)!;
    inverse.push({path:change.path,exists:own(container,key),value:clone(container[key])});
    if(change.exists)container[key]=clone(change.value);else delete container[key];
  }
  if(current.schema>book.schema)book.schema=current.schema;
  retainFoodCaptureCapability(book,current);
  return{book,inverse:{patch:inverse.reverse()}};
}

export function capturePatch(book:Workbook,paths:Patch['path'][]):Extract<History,{patch:unknown}>{
  return{patch:clone(paths.map(path=>{
    if(!path.length||path.some(key=>['__proto__','constructor','prototype'].includes(String(key))))throw Error('Invalid change path.');
    let target:unknown=book;
    for(const key of path.slice(0,-1)){
      if(!target||typeof target!=='object'||!own(target,key))throw Error('Change target no longer exists.');
      target=(target as Record<string|number,unknown>)[key];
    }

    if(!target||typeof target!=='object')throw Error('Change target no longer exists.');
    const container=target as Record<string|number,unknown>,key=path.at(-1)!;
    return{path,exists:own(container,key),value:container[key]};
  }))};
}

export function patchDifference(before:Extract<History,{patch:unknown}>,after:Extract<History,{patch:unknown}>):Extract<History,{patch:unknown}>{
  const patch:Patch[]=[];
  before.patch.forEach((first,i)=>{
    const second=after.patch[i];
    if(first.exists!==second.exists){patch.push(first);return;}
    const difference=structuralUndo({value:first.value},{value:second.value});
    if('patch'in difference)for(const change of difference.patch)patch.push({...change,path:[...first.path,...change.path.slice(1)]});
  });
  return{patch};
}
