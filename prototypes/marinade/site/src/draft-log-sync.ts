import {allSheets,allTables,clone,key,type Workbook} from './model';
import type {DraftLogReceipt} from './food-capture';
import {Engine,type Ast} from './formula';
import {masterDayBlocks} from './day-logging';

export const draftLogConflict='draft-logs/concurrent-new-graphs';
export const draftLogRefusalMessage='The same Draft has incompatible newly logged day graphs, dates or targets. Sync and comparison apply are blocked; no day graph or date was chosen automatically. Preserve both source copies in Recovery. Current local versus latest GitHub whole-copy recovery is a separate, deliberate replacement: displaced work is recoverable, not combined.';
interface DraftLogDayGraph {
  header:string|null;
  formula:string|null;
  calculation:string|null;
  groups:number;
  group:{id:string;header:string}|null;
}
export interface DraftLogRefusal {
  kind:typeof draftLogConflict;
  book:string;
  conflicts:{key:string;baseRevision:number;local:DraftLogReceipt;remote:DraftLogReceipt;graph?:{local:DraftLogDayGraph;remote:DraftLogDayGraph}}[];
}
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const identity=(value:unknown):value is string=>typeof value==='string'&&/^[\w.-]{1,128}$/.test(value);
const sameReceipt=(a:DraftLogReceipt,b:DraftLogReceipt)=>a.date===b.date&&a.target.sheet===b.target.sheet&&a.target.table===b.target.table&&a.target.row===b.target.row;
function receipt(value:unknown):value is DraftLogReceipt{
  if(!record(value)||!record(value.target))return false;
  const target=value.target;
  return Number.isSafeInteger(value.date)&&Number(value.date)>=1&&Number(value.date)<=2958465&&['sheet','table','row'].every(key=>identity(target[key]));
}
function graph(value:unknown):value is DraftLogDayGraph{
  return record(value)&&['header','formula','calculation'].every(key=>value[key]===null||identity(value[key]))&&
    Number.isSafeInteger(value.groups)&&Number(value.groups)>=0&&
    (value.group===null?value.groups===0:record(value.group)&&identity(value.group.id)&&identity(value.group.header)&&Number(value.groups)>0);
}
function sameDayGraph(a:DraftLogDayGraph,b:DraftLogDayGraph):boolean{
  // Inheriting another food can retain the same day's date formula; absence is equivalent.
  return a.header===b.header&&a.formula===b.formula&&
    (a.calculation===a.header?null:a.calculation)===(b.calculation===b.header?null:b.calculation)&&
    a.groups===b.groups&&a.group?.id===b.group?.id&&a.group?.header===b.group?.header;
}
interface DayWitness extends Omit<DraftLogDayGraph,'groups'|'group'>{
  groups:Map<string,{id:string;header:string}>;
}
function dayWitnesses(book:Workbook,targets:Map<string,{sheet:string;rows:Set<string>}>):Map<string,Map<string,DayWitness>>{
  const sheets=new Map(allSheets(book).map(sheet=>[sheet.id,sheet])),tables=new Map(allTables(book).map(table=>[table.id,table]));
  const result=new Map<string,Map<string,DayWitness>>();
  let engine:Engine|undefined;
  for(const [id,target]of targets){
    const table=tables.get(id),sheet=sheets.get(target.sheet),config=sheet?.dayLogging;
    if(!sheet||!table||table.sheet!==sheet.id||config?.table!==table.id)continue;
    const date=table.columns.find(field=>field.id===config.date);
    if(!date)continue;
    const blocks=masterDayBlocks(book,sheet,engine??=new Engine(book)),headers=new Set(blocks.filter(block=>block.isDay).map(block=>block.header));
    const rows=new Map<string,DayWitness>();
    const reference=(ast:Ast|undefined)=>ast?.kind==='ref'&&ast.sheet===sheet.id&&ast.column===date.column?ast.row:null;
    for(const block of blocks)for(const row of block.rows)if(target.rows.has(row)){
      const cell=sheet.cells[key(row,date.column)];
      rows.set(row,{header:block.isDay?block.header:null,formula:reference(cell?.formula),calculation:reference(cell?.calculation),groups:new Map()});
    }
    for(const group of sheet.groups){
      const header=group.members[0];
      if(group.axis!=='row'||group.kind!=='summary'||group.table&&group.table!==id||!headers.has(header))continue;
      const owner={id:group.id,header},identity=JSON.stringify([group.id,header]);
      for(const row of group.members)rows.get(row)?.groups.set(identity,owner);
    }
    result.set(id,rows);
  }
  return result;
}
function graphPair(a:DayWitness,b:DayWitness):{local:DraftLogDayGraph;remote:DraftLogDayGraph}{
  const first=(witness:DayWitness,other:DayWitness)=>{
    const distinct=[...witness.groups.keys()].filter(key=>!other.groups.has(key)).sort()[0];
    const selected=distinct??[...witness.groups.keys()].sort()[0];
    return selected?witness.groups.get(selected)!:null;
  };
  return{
    local:{header:a.header,formula:a.formula,calculation:a.calculation,groups:a.groups.size,group:first(a,b)},
    remote:{header:b.header,formula:b.formula,calculation:b.calculation,groups:b.groups.size,group:first(b,a)},
  };
}
export function validateDraftLogRefusal(value:unknown):asserts value is DraftLogRefusal{
  if(!record(value)||value.kind!==draftLogConflict||!identity(value.book)||!Array.isArray(value.conflicts)||!value.conflicts.length||value.conflicts.length>100000)throw Error('Saved Draft logging refusal is damaged. Apply remains blocked; preserve Recovery before continuing.');
  const keys=new Set<string>();
  for(const entry of value.conflicts){
    if(!record(entry)||typeof entry.key!=='string'||!entry.key.startsWith('draft.')||!identity(entry.key.slice(6))||keys.has(entry.key)||!Number.isSafeInteger(entry.baseRevision)||Number(entry.baseRevision)<0||!receipt(entry.local)||!receipt(entry.remote)||
      entry.graph!==undefined&&(!record(entry.graph)||!graph(entry.graph.local)||!graph(entry.graph.remote)||sameDayGraph(entry.graph.local,entry.graph.remote))||
      sameReceipt(entry.local,entry.remote)&&entry.graph===undefined)throw Error('Saved Draft logging refusal is damaged. Apply remains blocked; preserve Recovery before continuing.');
    keys.add(entry.key);
  }
}
// Only concurrent additions against verified ancestry establish this refusal.
export function newDraftLogRefusal(base:Workbook,local:Workbook,remote:Workbook):DraftLogRefusal|undefined{
  if(base.id!==local.id||base.id!==remote.id)return;
  const before=base.foodCapture?.draftLogs,left=local.foodCapture?.draftLogs,right=remote.foodCapture?.draftLogs;
  if(!left||!right)return;
  const conflicts:DraftLogRefusal['conflicts']=[],equal:string[]=[],targets=new Map<string,{sheet:string;rows:Set<string>}>();
  for(const key of Object.keys(left)){
    if(before&&Object.hasOwn(before,key)||!Object.hasOwn(right,key))continue;
    if(!sameReceipt(left[key],right[key]))conflicts.push({key,baseRevision:base.revision,local:clone(left[key]),remote:clone(right[key])});
    else{
      equal.push(key);
      const target=left[key].target,destination=targets.get(target.table)??{sheet:target.sheet,rows:new Set<string>()};
      destination.rows.add(target.row);targets.set(target.table,destination);
    }
  }
  if(equal.length){
    const a=dayWitnesses(local,targets),b=dayWitnesses(remote,targets);
    for(const key of equal){
      const target=left[key].target,localGraph=a.get(target.table)?.get(target.row),remoteGraph=b.get(target.table)?.get(target.row);
      if(!localGraph||!remoteGraph)continue;
      const graph=graphPair(localGraph,remoteGraph);
      if(!sameDayGraph(graph.local,graph.remote))conflicts.push({key,baseRevision:base.revision,local:clone(left[key]),remote:clone(right[key]),graph});
    }
  }
  if(conflicts.length)return{kind:draftLogConflict,book:base.id,conflicts};
}
export function combineDraftLogRefusals(...values:(DraftLogRefusal|undefined)[]):DraftLogRefusal|undefined{
  let result:DraftLogRefusal|undefined;
  const keys=new Set<string>();
  for(const value of values){
    if(value===undefined)continue;
    validateDraftLogRefusal(value);
    if(result&&result.book!==value.book)throw Error('Draft logging recovery sources have different workbook identities. Nothing was applied.');
    result??={kind:draftLogConflict,book:value.book,conflicts:[]};
    for(const entry of value.conflicts)if(!keys.has(entry.key)){keys.add(entry.key);result.conflicts.push(clone(entry));}
  }
  return result;
}
export function assertDraftLogAdmission(...values:(DraftLogRefusal|undefined)[]):void{
  if(combineDraftLogRefusals(...values))throw Error(draftLogRefusalMessage);
}
