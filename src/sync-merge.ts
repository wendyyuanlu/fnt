import {allSheets,clone,retainFoodCaptureCapability,type Workbook,type Cell} from './model';
import {applyUndo,structuralUndo,type UndoHistory,type History} from './undo-history';
import {nativeTextHistory,validateCommittedTextHistory,type CommittedTextEntry} from './committed-text-history';
import type {DraftLogRefusal} from './draft-log-sync';
import {nutritionFlow,nutritionFlows,refreshNutritionPrompt} from './food-capture';

type RecordValue=Record<string,unknown>;
export interface SyncMerge{local:Workbook;remote:Workbook;conflicts:string[];draftLogRefusal?:DraftLogRefusal}
const record=(value:unknown):value is RecordValue=>!!value&&typeof value==='object'&&!Array.isArray(value);
export function syncEqual(a:unknown,b:unknown):boolean{
  if(Object.is(a,b))return true;
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length&&a.every((value,i)=>syncEqual(value,b[i]));
  if(!record(a)||!record(b))return false;
  const keys=new Set([...Object.keys(a),...Object.keys(b)]);
  for(const key of keys)if(!syncEqual(a[key],b[key]))return false;
  return true;
}
const deviceFields=['sheetTabCollapsed','tableManagerSort','tableActivity'] as const;
function shared(book:Workbook):Workbook{
  const result={...book,revision:0};
  for(const key of deviceFields)delete result[key];
  const sheet=(s:Workbook['sheets'][number])=>{
    const result={...s,groups:s.groups.map(group=>({...group,collapsed:false}))};
    delete result.outlineView;return result;
  };
  result.sheets=book.sheets.map(sheet);
  if(book.dropdownData)result.dropdownData={...book.dropdownData,sheets:book.dropdownData.sheets.map(sheet)};
  return result;
}
export const sameSharedWorkbook=(a:Workbook,b:Workbook):boolean=>syncEqual(shared(a),shared(b));
export function withDevicePreferences(incoming:Workbook,local:Workbook):Workbook{
  const result={...incoming};
  for(const key of deviceFields){
    if(local[key]===undefined)delete result[key];
    else Object.assign(result,{[key]:local[key]});
  }
  const previous=new Map(allSheets(local).map(sheet=>[sheet.id,sheet]));
  const sheet=(s:Workbook['sheets'][number])=>{
    const old=previous.get(s.id);if(!old)return s;
    const groups=new Map(old.groups.map(group=>[group.id,group]));
    const result={...s,groups:s.groups.map(group=>({...group,collapsed:groups.get(group.id)?.collapsed??group.collapsed}))};
    if(old.outlineView===undefined)delete result.outlineView;else result.outlineView=old.outlineView;
    return result;
  };
  result.sheets=incoming.sheets.map(sheet);
  if(incoming.dropdownData)result.dropdownData={...incoming.dropdownData,sheets:incoming.dropdownData.sheets.map(sheet)};
  return result;
}

// Preserve insertion anchors and ordering by stable identity, not array position.
function sequence(base:string[],local:string[],remote:string[],ids:Set<string>):string[]|undefined{
  const filter=(items:string[])=>items.filter(id=>ids.has(id)),b=filter(base),l=filter(local),r=filter(remote),baseIds=new Set(base);
  const reordered=(items:string[])=>{const present=new Set(items);return!syncEqual(items.filter(id=>baseIds.has(id)),b.filter(id=>present.has(id)));};
  const lm=reordered(l),rm=reordered(r),edges=new Map([...ids].map(id=>[id,new Set<string>()])),degree=new Map([...ids].map(id=>[id,0]));
  const add=(items:string[],insertionsOnly:boolean,other:string[])=>{
    let anchor=baseIds.has(items[0])?items[0]:undefined;
    const following=new Map<string,string>();let next:string|undefined;
    for(let i=other.length-1;i>=0;i--){if(next!==undefined)following.set(other[i],next);if(baseIds.has(other[i]))next=other[i];}
    for(let i=1;i<items.length;i++){
      const a=items[i-1],z=items[i];
      // An insertion follows a moved anchor rather than pinning its old successor.
      const target=insertionsOnly&&!baseIds.has(a)&&baseIds.has(z)&&anchor!==undefined?following.get(anchor):z;
      if(!(insertionsOnly&&baseIds.has(a)&&baseIds.has(z))&&target!==undefined&&!edges.get(a)!.has(target)){
        edges.get(a)!.add(target);degree.set(target,degree.get(target)!+1);
      }
      if(baseIds.has(z))anchor=z;
    }
  };
  add(l,rm&&!lm,r);add(r,lm&&!rm,l);
  const rank=new Map(b.map((id,i)=>[id,i]));
  const compare=(a:string,z:string)=>(rank.get(a)??Infinity)-(rank.get(z)??Infinity)||(a<z?-1:a>z?1:0);
  const ready=[...ids].filter(id=>degree.get(id)===0).sort(compare),result:string[]=[];
  while(ready.length){
    const id=ready.shift()!;result.push(id);
    for(const next of edges.get(id)!){
      degree.set(next,degree.get(next)!-1);
      if(degree.get(next)===0){
        let lo=0,hi=ready.length;while(lo<hi){const mid=(lo+hi)>>>1;if(compare(ready[mid],next)<0)lo=mid+1;else hi=mid;}ready.splice(lo,0,next);
      }
    }
  }
  return result.length===ids.size?result:undefined;
}
const inputFields=new Set(['value','formula','calculation','original','spillHint','dateLiteral','fractionInput','fractionLiteral','binding','recipeSelection','sharedText']);
const restaurantFields=new Set(['restaurant','restaurantText']);
const nutritionNameFields=new Set(['name','nameLineIds']);
const nutritionRequestFields=new Set(['builder','builderRequest','converter']);
const nutritionRecoveryFields=new Set(['paste','recoveryDraft']);
function assertSafeNutritionMergeValues(values:unknown[]){
  const pending=values.slice(),seen=new WeakSet<object>();
  while(pending.length){
    const value=pending.pop();
    if(!record(value)&&!Array.isArray(value))continue;
    if(seen.has(value))continue;
    seen.add(value);
    if(Array.isArray(value)){
      for(const child of value)if(record(child)||Array.isArray(child))pending.push(child);
    }else{
      for(const key of Object.keys(value)){
        if(['__proto__','constructor','prototype'].includes(key))throw Error('Unsafe workbook property in sync merge.');
        const child=value[key];if(record(child)||Array.isArray(child))pending.push(child);
      }
    }
  }
}
function valueMerger(conflicts:Set<string>){
  const captureVersion=(value:unknown):value is 1|2|3|4|5|6=>value===1||value===2||value===3||value===4||value===5||value===6;
  const visit=(b:unknown,l:unknown,r:unknown,path:string[],side:'local'|'remote'):unknown=>{
    if(syncEqual(l,r))return l;
    if(syncEqual(b,l))return r;
    if(syncEqual(b,r))return l;
    // Independent compatibility upgrades share the higher recognized fence, not a side's older version.
    if(path.length===2&&path[0]==='foodCapture'&&path[1]==='schema'&&
      (b===undefined||captureVersion(b))&&captureVersion(l)&&captureVersion(r)&&
      (b===undefined||l>=b&&r>=b))return Math.max(l,r);
    const collision=()=>{conflicts.add(path.join('/'));return side==='local'?l:r;};
    const nutritionPath=path[0]==='foodCapture'?path.slice(['ingredientNutrition','mealNutrition'].includes(path[1])?2:1):[];
    if(nutritionPath.length===1&&['builder','converter'].includes(nutritionPath[0])&&record(l)&&record(r)){
      const identity=nutritionPath[0]==='builder'?'id':'batch';
      if(l[identity]!==r[identity]){assertSafeNutritionMergeValues([b,l,r]);return collision();}
    }
    if(nutritionPath.length===3&&nutritionPath[0]==='requestHistory'&&nutritionPath[2]==='batch'){assertSafeNutritionMergeValues([b,l,r]);return collision();}
    if(nutritionPath.length===2&&nutritionPath[0]==='converter'&&nutritionPath[1]==='paste'){assertSafeNutritionMergeValues([b,l,r]);return collision();}
    const recoveryIndex=nutritionPath[0]==='converter'?1:nutritionPath[0]==='requestHistory'&&nutritionPath[2]==='converter'?3:-1;
    if(recoveryIndex!==-1&&nutritionPath.length===recoveryIndex+3&&nutritionPath[recoveryIndex]==='standalone'&&nutritionPath[recoveryIndex+1]==='target'&&nutritionPath[recoveryIndex+2]==='meal')return collision();
    if(recoveryIndex!==-1&&nutritionPath.length===recoveryIndex+3&&['choices','linkedChoices'].includes(nutritionPath[recoveryIndex])&&nutritionPath[recoveryIndex+2]==='meal')return collision();
    if(recoveryIndex!==-1&&nutritionPath[recoveryIndex]==='recoveryDraft'&&
      (nutritionPath.length===recoveryIndex+1&&(!record(l)||!record(r)||l.raw!==r.raw||l.html!==r.html)||
       nutritionPath.length===recoveryIndex+3&&nutritionPath[recoveryIndex+1]==='choices')){
      assertSafeNutritionMergeValues([b,l,r]);return collision();
    }
    if(path[0]==='foodCapture'&&path.at(-1)==='typeSelection'&&path.at(-3)==='items'&&
      (path.length===5&&path[1]==='builder'||path.length===6&&['ingredientNutrition','mealNutrition'].includes(path[1])&&path[2]==='builder'))return collision();
    if(path[0]==='foodCapture'&&path.at(-1)==='typeSelection'){
      const start=path[1]==='converter'?2:['ingredientNutrition','mealNutrition'].includes(path[1])&&path[2]==='converter'?3:-1;
      if(start!==-1&&(path.length===start+3&&path[start]==='preview'||path.length===start+4&&path[start]==='standalone'&&path[start+1]==='preview'))return collision();
    }
    if(path.at(-2)==='cells'&&(l===undefined||record(l))&&(r===undefined||record(r))){l??={};r??={};}
    if(Array.isArray(l)&&Array.isArray(r)&&(b===undefined||Array.isArray(b))){
      const before=Array.isArray(b)?b:[],all=[...before,...l,...r];
      const strings=all.every(value=>typeof value==='string'),entities=all.every(value=>record(value)&&typeof value.id==='string');
      if((!strings&&!entities)||[before,l,r].some(items=>new Set(items.map(item=>strings?item:(item as RecordValue).id)).size!==items.length))return collision();
      const entries=(items:unknown[])=>new Map(items.map(item=>[String(strings?item:(item as RecordValue).id),item]));
      const bm=entries(before),lm=entries(l),rm=entries(r),values=new Map<string,unknown>();
      for(const id of new Set([...bm.keys(),...lm.keys(),...rm.keys()])){
        const value=visit(bm.get(id),lm.get(id),rm.get(id),[...path,id],side);
        if(value!==undefined)values.set(id,value);
      }
      const ids=new Set(values.keys()),order=sequence([...bm.keys()],[...lm.keys()],[...rm.keys()],ids);
      if(order)return order.map(id=>values.get(id));
      conflicts.add([...path,'order'].join('/'));
      const preferred=side==='local'?[...lm.keys()]:[...rm.keys()],preferredIds=new Set(preferred);
      return [...preferred.filter(id=>ids.has(id)),...[...ids].filter(id=>!preferredIds.has(id)).sort()].map(id=>values.get(id));
    }
    if(record(l)&&record(r)&&(b===undefined||record(b))){
      const nutritionItem=path[0]==='foodCapture'&&path.at(-2)==='items'&&
        (path.length===4&&path[1]==='builder'||path.length===5&&['ingredientNutrition','mealNutrition'].includes(path[1])&&path[2]==='builder');
      const mappedName=nutritionItem&&[b,l,r].some(value=>record(value)&&value.nameLineIds!==undefined);
      const requestReplacement=path[0]==='foodCapture'&&nutritionPath.length===0&&
        ((record(l.builder)?l.builder.id:undefined)!==(record(r.builder)?r.builder.id:undefined)||l.builderRequest!==r.builderRequest);
      const converterPath=nutritionPath.length===1&&nutritionPath[0]==='converter'||
        nutritionPath.length===3&&nutritionPath[0]==='requestHistory'&&nutritionPath[2]==='converter';
      let recoveryReplacement=false;
      if(converterPath&&[b,l,r].some(value=>record(value)&&value.recoveryDraft!==undefined)){
        const source=(value:RecordValue)=>record(value.paste)?value.paste:record(value.recoveryDraft)?{raw:value.recoveryDraft.raw,html:value.recoveryDraft.html}:undefined;
        recoveryReplacement=!syncEqual(source(l),source(r));
      }
      const fields=path.at(-2)==='cells'?inputFields:path.length===3&&path[0]==='foodCapture'&&['foods','loggedDetails'].includes(path[1])?restaurantFields:mappedName?nutritionNameFields:requestReplacement?nutritionRequestFields:recoveryReplacement?nutritionRecoveryFields:undefined;
      if(fields){
        if(fields===nutritionRequestFields)assertSafeNutritionMergeValues([record(b)?b.builder:undefined,l.builder,r.builder,record(b)?b.converter:undefined,l.converter,r.converter]);
        if(fields===nutritionRecoveryFields)assertSafeNutritionMergeValues([b,l,r]);
        const content=(value:RecordValue|undefined)=>{
          const result=Object.fromEntries(Object.entries(value??{}).filter(([key,value])=>
            fields.has(key)&&value!==undefined&&!(key==='value'&&value===null)&&
            !(fields===restaurantFields&&key==='restaurantText'&&typeof value==='string'&&!value.trim())
          ));
          if(fields===nutritionRequestFields&&record(result.converter)){
            const converter={...result.converter};delete converter.paste;delete converter.recoveryDraft;result.converter=converter;
          }
          return result;
        };
        const bc=content(b as RecordValue|undefined),lc=content(l),rc=content(r);
        let chosen:RecordValue;
        if(syncEqual(lc,rc)||syncEqual(bc,rc))chosen=lc;
        else if(syncEqual(bc,lc))chosen=rc;
        else{conflicts.add([...path,fields===inputFields?'input':fields===restaurantFields?'restaurant':fields===nutritionRequestFields?'request':fields===nutritionRecoveryFields?'recovery':'name'].join('/'));chosen=side==='local'?lc:rc;}
        const result:RecordValue={...chosen};
        for(const key of new Set([...Object.keys(b??{}),...Object.keys(l),...Object.keys(r)])){
          if((fields===nutritionNameFields||fields===nutritionRequestFields||fields===nutritionRecoveryFields)&&['__proto__','constructor','prototype'].includes(key))throw Error('Unsafe workbook property in sync merge.');
          if(fields.has(key))continue;
          let value=visit(record(b)?b[key]:undefined,l[key],r[key],[...path,key],side);
          if(fields===nutritionRequestFields&&key==='requestHistory'&&chosen.builderRequest===undefined&&record(chosen.builder)&&Array.isArray(value)){
            // A rejected generation must not shadow the chosen legacy request; unrelated history still merges.
            const selected=chosen===lc?l:r,history=selected.requestHistory,activeId=chosen.builder.id;
            const own=Array.isArray(history)?history.find(entry=>record(entry)&&entry.id===activeId):undefined;
            const entries:unknown[]=value.flatMap(entry=>record(entry)&&entry.id===activeId?own?[own]:[]:[entry]);
            if(own&&!entries.some(entry=>record(entry)&&entry.id===activeId))entries.push(own);
            value=entries.length||history!==undefined?entries:undefined;
          }
          if(value!==undefined)result[key]=value;
        }
        if(fields===nutritionRequestFields&&record(result.converter)){
          const context=(value:unknown)=>{
            const converter=record(value)&&record(value.converter)?value.converter:undefined;
            return converter&&(converter.paste!==undefined||converter.recoveryDraft!==undefined)?{...(converter.paste!==undefined?{paste:converter.paste}:{}),...(converter.recoveryDraft!==undefined?{recoveryDraft:converter.recoveryDraft}:{})}:undefined;
          };
          const merged=visit(context(b),context(l),context(r),[...path,'converter'],side);
          if(record(merged))result.converter={...result.converter,...merged};
        }
        return result;
      }
      if(['formula','calculation'].includes(path.at(-1)??''))return collision();
      const result:RecordValue={};
      for(const key of new Set([...Object.keys(b??{}),...Object.keys(l),...Object.keys(r)])){
        if(['__proto__','constructor','prototype'].includes(key))throw Error('Unsafe workbook property in sync merge.');
        const value=visit(record(b)?b[key]:undefined,l[key],r[key],[...path,key],side);
        if(value!==undefined)result[key]=value;
      }
      return result;
    }
    return collision();
  };
  return visit;
}
export function mergeSyncWorkbooks(base:Workbook,local:Workbook,remote:Workbook):SyncMerge{
  if(base.id!==local.id||base.id!==remote.id){
    if(sameSharedWorkbook(base,local)||sameSharedWorkbook(local,remote))return{local:withDevicePreferences(remote,local),remote:withDevicePreferences(remote,local),conflicts:[]};
    if(sameSharedWorkbook(base,remote))return{local,remote:local,conflicts:[]};
    return{local,remote,conflicts:['workbook/identity']};
  }
  const conflicts=new Set<string>(),visit=valueMerger(conflicts);
  const promptFlows=nutritionFlows.filter(flow=>[base,local,remote].every(book=>{
    const batch=nutritionFlow(book,flow)?.builder;
    if(!batch?.generated||batch.id!==nutritionFlow(base,flow)?.builder?.id)return false;
    const expected={...batch};refreshNutritionPrompt(expected);
    return expected.prompt===batch.prompt&&expected.promptIssue===batch.promptIssue;
  }));
  const input=(book:Workbook)=>{
    const result=shared(book);
    if(!result.foodCapture)return result;
    // Only proven derived text can be rebuilt; custom or stale prompts retain ordinary conflict handling.
    for(const flow of promptFlows){
      const state=nutritionFlow(result,flow);
      if(!state?.builder)continue;
      const builder={...state.builder,prompt:''};delete builder.promptIssue;
      result.foodCapture={...result.foodCapture,...(flow==='master'?{builder}:{[flow==='ingredients'?'ingredientNutrition':'mealNutrition']:{...state,builder}})};
    }
    return result;
  };
  const b=input(base),l=input(local),r=input(remote);
  const left=visit(b,l,r,[],'local') as Workbook,right=conflicts.size?visit(b,l,r,[],'remote') as Workbook:left;
  for(const merged of new Set([left,right]))retainFoodCaptureCapability(merged,base,local,remote);
  for(const merged of new Set([left,right]))for(const flow of promptFlows){
    const builder=nutritionFlow(merged,flow)?.builder;if(builder)refreshNutritionPrompt(builder);
  }
  left.revision=right.revision=Math.max(local.revision,remote.revision);
  const merged=withDevicePreferences(left,local);
  return{local:merged,remote:right===left?merged:withDevicePreferences(right,local),conflicts:[...conflicts]};
}
export function rebaseSyncHistory(before:Workbook,after:Workbook,history:UndoHistory,merge:(base:Workbook,local:Workbook,remote:Workbook)=>SyncMerge):UndoHistory{
  const entries:CommittedTextEntry[]=[...history.undo,...history.redo];
  if(entries.some(entry=>entry.textHistory!==undefined)){
    validateCommittedTextHistory(history);
    if(!syncEqual({...before,revision:0},{...after,revision:0})){
      const stableTextContext=(entry:History):boolean=>'cells'in entry||'patch'in entry&&entry.patch.every(({path})=>{
        const offset=path[0]==='sheets'?1:path[0]==='dropdownData'&&path[1]==='sheets'?2:undefined;
        if(offset!==undefined)return typeof path[offset]==='number'&&path[offset+1]==='cells';
        return !['id','schema','tables','references','dropdownData'].includes(String(path[0]));
      });
      if(entries.every(stableTextContext)){
        const sheetWithoutCells=(sheet:Workbook['sheets'][number])=>({...sheet,cells:{}});
        const withoutCells=(source:Workbook)=>({...source,revision:0,title:'',sheets:source.sheets.map(sheetWithoutCells),
          ...(source.dropdownData?{dropdownData:{...source.dropdownData,sheets:source.dropdownData.sheets.map(sheetWithoutCells)}}:{})});
        if(syncEqual(withoutCells(before),withoutCells(after))){
          const previousSheets=new Map(allSheets(before).map(sheet=>[sheet.id,sheet])),incomingSheets=new Map(allSheets(after).map(sheet=>[sheet.id,sheet])),changedCells=new Set<string>();
          for(const sheet of previousSheets.values()){
            const incoming=incomingSheets.get(sheet.id);
            if(!incoming)throw Error('The incoming text history context changed. Neither workbook nor Undo history was replaced.');
            for(const key of new Set([...Object.keys(sheet.cells),...Object.keys(incoming.cells)])){
              if(!syncEqual(sheet.cells[key],incoming.cells[key]))changedCells.add(`${sheet.id}/${key}`);
            }
          }
          const disjointCells=(entry:History):boolean=>{
            if('cells'in entry)return entry.cells.every(change=>!changedCells.has(`${change.sheet}/${change.key}`));
            if(!('patch'in entry))return false;
            return entry.patch.every(({path})=>{
              const offset=path[0]==='sheets'?1:path[0]==='dropdownData'&&path[1]==='sheets'?2:undefined;
              if(offset===undefined)return false;
              const index=path[offset];
              if(typeof index!=='number'||path[offset+1]!=='cells'||typeof path[offset+2]!=='string')return false;
              const sheet=(offset===1?before.sheets:before.dropdownData?.sheets)?.[index];
              return !!sheet&&!changedCells.has(`${sheet.id}/${path[offset+2]}`);
            });
          };
          const targetAxes=new Map<string,{rows:Set<string>;columns:Set<string>}>();
          const independentCells=entries.every(entry=>{
            const text=entry.textHistory;if(!text)return true;
            const target=text.target,sheet=previousSheets.get(target.sheet);
            if(target.editor==='meal'||target.book!==before.id||!sheet||changedCells.has(`${target.sheet}/${target.row}:${target.column}`))return false;
            let axes=targetAxes.get(sheet.id);
            if(!axes){axes={rows:new Set(sheet.rows.map(row=>row.id)),columns:new Set(sheet.columns.map(column=>column.id))};targetAxes.set(sheet.id,axes);}
            return axes.rows.has(target.row)&&axes.columns.has(target.column)&&disjointCells(entry)&&
              text.anchors.every(edge=>!edge||disjointCells(edge.backward)&&disjointCells(edge.forward));
          });
          if(independentCells){
            const rebased=rebaseSyncHistory(before,after,{...history,undo:history.undo.map(nativeTextHistory),redo:history.redo.map(nativeTextHistory)},merge);
            const retain=(stack:CommittedTextEntry[],updated:History[])=>stack.map((entry,index)=>clone(entry.textHistory?entry:updated[index]));
            const result={...history,undo:retain(history.undo,rebased.undo),redo:retain(history.redo,rebased.redo)};
            validateCommittedTextHistory(result);return result;
          }
        }
      }
      const withoutPins=(source:Workbook)=>{
        const result=clone(source);result.revision=0;
        for(const sheet of allSheets(result))for(const column of sheet.columns)delete column.pinned;
        return result;
      };
      const pinDisjoint=(entry:History):boolean=>'cells'in entry||'patch'in entry&&entry.patch.every(({path})=>{
        const start=path[0]==='sheets'?1:path[0]==='dropdownData'&&path[1]==='sheets'?2:undefined;
        if(start!==undefined)return path.length>start+1&&path[start+1]!=='columns';
        return path.length>0&&path[0]!=='dropdownData';
      });
      // Retain pin-disjoint text anchors; rebase native column edges through the existing merge.
      const columnEntries=new Set<History>();
      const safeStack=(stack:CommittedTextEntry[])=>{
        for(const entry of stack){
          if(!pinDisjoint(entry)){
            if(entry.textHistory||!('patch'in entry)||!entry.patch.every(({path})=>
              path[0]==='sheets'&&path[2]==='columns'&&path.length>=3||
              path[0]==='dropdownData'&&path[1]==='sheets'&&path[3]==='columns'&&path.length>=4
            ))return false;
            columnEntries.add(entry);
          }
          if(entry.textHistory&&!entry.textHistory.anchors.every(edge=>!edge||pinDisjoint(edge.backward)&&pinDisjoint(edge.forward)))return false;
        }
        return true;
      };
      const safePins=syncEqual(withoutPins(before),withoutPins(after))&&safeStack(history.undo)&&safeStack(history.redo);
      if(!safePins)throw Error('Incoming workbook changes cannot safely rebase committed text checkpoints. Your workbook and Undo history have not been replaced.');
      if(columnEntries.size){
        const native=(stack:CommittedTextEntry[])=>stack.map(entry=>{const result=clone(entry);delete result.textHistory;return result;});
        const rebased=rebaseSyncHistory(before,after,{...history,undo:native(history.undo),redo:native(history.redo)},merge);
        const retain=(stack:CommittedTextEntry[],updated:History[])=>stack.map((entry,index)=>clone(columnEntries.has(entry)?updated[index]:entry));
        return{...history,undo:retain(history.undo,rebased.undo),redo:retain(history.redo,rebased.redo)};
      }
    }
    return clone(history);
  }
  const visit=valueMerger(new Set<string>()),axes=new WeakMap<object,Set<string>>();
  const ids=(items:{id:string}[])=>{let result=axes.get(items);if(!result)axes.set(items,result=new Set(items.map(item=>item.id)));return result;};
  const rebase=(stack:History[]):History[]=>{
    let original=before,merged=after;
    const originalCells=new Map<string,Extract<History,{cells:unknown}>['cells'][number]>(),mergedCells=new Map<string,Extract<History,{cells:unknown}>['cells'][number]>();
    const result:History[]=[];
    for(const entry of [...stack].reverse()){
      if('cells'in entry){
        const oldSheets=new Map(allSheets(original).map(sheet=>[sheet.id,sheet])),newSheets=new Map(allSheets(merged).map(sheet=>[sheet.id,sheet]));
        const cells:Extract<History,{cells:unknown}>['cells']=[];
        for(const change of entry.cells){
          const target=newSheets.get(change.sheet),old=oldSheets.get(change.sheet),[row,column]=change.key.split(':');
          const address=`${change.sheet}/${change.key}`,oldValue=originalCells.has(address)?originalCells.get(address)!.value:old?.cells[change.key];
          originalCells.set(address,change);
          if(!target||!old||!ids(target.rows).has(row)||!ids(target.columns).has(column))continue;
          const current=mergedCells.has(address)?mergedCells.get(address)!.value:target.cells[change.key];
          const value=visit(oldValue,change.value,current,['cells',change.key],'remote') as Cell|undefined;
          if(!syncEqual(value,current)){const rebased={...change,value};cells.push(rebased);mergedCells.set(address,rebased);}
        }
        result.unshift({cells});continue;
      }
      if(originalCells.size){original=applyUndo(original,{cells:[...originalCells.values()]}).book;originalCells.clear();}
      if(mergedCells.size){merged=applyUndo(merged,{cells:[...mergedCells.values()]}).book;mergedCells.clear();}
      const previous=applyUndo(original,entry).book;
      const next=merge(original,previous,merged).remote;
      result.unshift(structuralUndo(next,merged));original=previous;merged=next;
    }
    return result;
  };
  return{...history,undo:rebase(history.undo),redo:rebase(history.redo)};
}
