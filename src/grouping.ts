import { allSheets,allTables,outlineMembers,setHypotheticalTag,summaryMoveMembers,uid,type Group,type Sheet,type Workbook} from './model';

const memberships=new WeakMap<ReturnType<typeof allTables>[number],{signature:string;value:{owner:ReturnType<typeof allTables>[number];rows:Set<string>;columns:Set<string>;hiddenRows:Set<string>;hiddenColumns:Set<string>}}>();
export function tableGroupMembership(book:Workbook,sheet:Sheet){
  return allTables(book).filter(owner=>owner.sheet===sheet.id).map(owner=>{
    const groups=sheet.groups.filter(group=>group.table===owner.id);
    const signature=JSON.stringify([owner.header,owner.rows,owner.columns.map(c=>c.column),groups.map(g=>[g.axis,g.kind,g.members,g.collapsed])]);
    const previous=memberships.get(owner);if(previous?.signature===signature)return previous.value;
    const hidden=(axis:Group['axis'])=>new Set(groups.filter(g=>g.axis===axis&&g.collapsed).flatMap(g=>outlineMembers(g,groups)));
    const value={owner,rows:new Set([owner.header,...owner.rows]),columns:new Set(owner.columns.map(c=>c.column)),hiddenRows:hidden('row'),hiddenColumns:hidden('column')};
    memberships.set(owner,{signature,value});return value;
  });
}
const projectionCache=new WeakMap<Workbook,Map<string,{signature:string;projection:ReturnType<typeof buildTableGroupProjection>}>>();
export function tableGroupProjection(book:Workbook,sheet:Sheet,rows:string[],columns:string[],hidden?:Map<string,{rows:Set<string>;columns:Set<string>}>){
  const tables=allTables(book).filter(table=>table.sheet===sheet.id);
  const signature=JSON.stringify([rows,columns,sheet.groups,tables.map(t=>[t.id,t.header,t.rows,t.columns.map(c=>c.column)]),hidden?[...hidden].map(([id,value])=>[id,[...value.rows],[...value.columns]]):undefined]);
  let cache=projectionCache.get(book);if(!cache){cache=new Map();projectionCache.set(book,cache);}
  const previous=cache.get(sheet.id);if(previous?.signature===signature)return previous.projection;
  const projection=buildTableGroupProjection(book,sheet,rows,columns,hidden);
  cache.set(sheet.id,{signature,projection});return projection;
}
function buildTableGroupProjection(book:Workbook,sheet:Sheet,rows:string[],columns:string[],hidden?:Map<string,{rows:Set<string>;columns:Set<string>}>){
  const entries=tableGroupMembership(book,sheet).flatMap(({owner:table,rows:rowIds,columns:columnIds,hiddenRows:groupRows,hiddenColumns:groupColumns})=>{
    const extra=hidden?.get(table.id),hiddenRows=extra?new Set([...groupRows,...extra.rows]):groupRows,hiddenColumns=extra?new Set([...groupColumns,...extra.columns]):groupColumns;
    if(!hiddenRows.size&&!hiddenColumns.size)return[];
    const rowSlots=rows.filter(id=>rowIds.has(id)),columnSlots=columns.filter(id=>columnIds.has(id));
    const visibleRows=rowSlots.filter(id=>!hiddenRows.has(id)),visibleColumns=columnSlots.filter(id=>!hiddenColumns.has(id));
    return[{table:table.id,rows:new Set(rowSlots),columns:new Set(columnSlots),
      sourceRows:new Map(rowSlots.map((id,i)=>[id,visibleRows[i]])),sourceColumns:new Map(columnSlots.map((id,i)=>[id,visibleColumns[i]])),
      displayRows:new Map(visibleRows.map((id,i)=>[id,rowSlots[i]])),displayColumns:new Map(visibleColumns.map((id,i)=>[id,columnSlots[i]]))}];
  });
  const owner=(row:string,column:string)=>entries.find(entry=>entry.rows.has(row)&&entry.columns.has(column));
  const entryByTable=new Map(entries.map(entry=>[entry.table,entry])),tableOwners=new Map(allTables(book).filter(table=>table.sheet===sheet.id).map(table=>[table.id,{header:table.header,columns:new Set(table.columns.map(field=>field.column))}]));
  const columnGroups=entries.flatMap(entry=>{
    const hidden=[...entry.columns].filter(column=>!entry.displayColumns.has(column));
    return hidden.length?[{rows:entry.rows,hidden}]:[];
  }),groupsByRow=new Map<string,number[]>();
  columnGroups.forEach((group,index)=>{for(const row of group.rows){
    const groups=groupsByRow.get(row);if(groups)groups.push(index);else groupsByRow.set(row,[index]);
  }});
  const plans=new Map<string,{rows:Set<string>;sourceColumns:Map<string,string|undefined>;displayColumns:Map<string,string>}>();
  const columnPlanByRow=new Map<string,NonNullable<ReturnType<typeof plans.get>>>();
  for(const [row,groups]of groupsByRow){
    const signature=groups.join(',');let plan=plans.get(signature);
    if(!plan){
      const hidden=new Set(groups.flatMap(index=>columnGroups[index].hidden));
      const visible=columns.filter(column=>!hidden.has(column));
      plan={rows:new Set(),sourceColumns:new Map(columns.map((slot,index)=>[slot,visible[index]])),displayColumns:new Map(visible.map((column,index)=>[column,columns[index]]))};
      plans.set(signature,plan);
    }
    plan.rows.add(row);columnPlanByRow.set(row,plan);
  }
  const sourceColumn=(row:string,column:string)=>columnPlanByRow.get(row)?.sourceColumns.get(column)??(columnPlanByRow.has(row)?undefined:column);
  const displayColumn=(row:string,column:string)=>columnPlanByRow.get(row)?.displayColumns.get(column)??(columnPlanByRow.has(row)?undefined:column);
  return{
    columnLayouts:[...plans.values()],
    source(row:string,column:string,axis?:Group['axis']):{row:string;column:string}|undefined{
      const mappedColumn=axis==='row'?column:sourceColumn(row,column);if(!mappedColumn)return;
      const entry=owner(row,mappedColumn),sourceRow=axis==='column'||!entry?row:entry.sourceRows.get(row);
      return sourceRow?{row:sourceRow,column:mappedColumn}:undefined;
    },
    display(row:string,column:string,axis?:Group['axis']):{row:string;column:string}|undefined{
      const entry=owner(row,column),displayRow=axis==='column'||!entry?row:entry.displayRows.get(row);if(!displayRow)return;
      const mappedColumn=axis==='row'?column:displayColumn(displayRow,column);
      return mappedColumn?{row:displayRow,column:mappedColumn}:undefined;
    },
    axis(table:string,axis:Group['axis'],slot:string):string|undefined{
      if(axis==='column'){
        const owner=tableOwners.get(table),source=owner?sourceColumn(owner.header,slot):undefined;
        return source&&owner?.columns.has(source)?source:undefined;
      }
      const entry=entryByTable.get(table);
      return entry?.rows.has(slot)?entry.sourceRows.get(slot):slot;
    }
  };
}

export function ungroupPlainGroups(book:Workbook):number{
  let count=0;
  for(const sheet of allSheets(book)){const summaries=sheet.groups.filter(group=>group.kind==='summary');count+=sheet.groups.length-summaries.length;sheet.groups=summaries;}
  return count;
}
export function hypotheticalMembers(sheet:Sheet,axis:Group['axis']):Set<string>{
  const items=axis==='row'?sheet.rows:sheet.columns,flags=new Map(items.map(item=>[item.id,item.hypothetical]));
  const groups=sheet.groups.filter(g=>!g.table);
  const parents=groups.filter(group=>group.axis===axis&&group.kind==='summary'&&flags.get(group.members[0])!==undefined)
    .map(group=>({anchor:group.members[0],members:new Set(summaryMoveMembers({...sheet,groups},axis,group.members))})).sort((a,b)=>a.members.size-b.members.size);
  return new Set(items.filter(item=>{
    if(item.hypothetical!==undefined)return item.hypothetical;
    const parent=parents.find(parent=>parent.anchor!==item.id&&parent.members.has(item.id));
    return parent!==undefined&&flags.get(parent.anchor)===true;
  }).map(item=>item.id));
}
export function groupContainsCell(book:Workbook,sheet:Sheet,group:Pick<Group,'table'>,row:string,column:string):boolean{
  if(!group.table)return true;
  const table=allTables(book).find(t=>t.id===group.table&&t.sheet===sheet.id);
  return!!table&&(table.header===row||table.rows.includes(row))&&table.columns.some(c=>c.column===column);
}
function detachmentPlan(sheet:Sheet,axis:Group['axis'],ids:string[],table?:string){
  const chosen=new Set(ids),groups=sheet.groups.filter(group=>group.table===table&&group.axis===axis);
  const moving=new Set(summaryMoveMembers({...sheet,groups},axis,ids,table));
  const roots=new Set(groups.filter(group=>group.kind==='summary'&&chosen.has(group.members[0])).map(group=>group.members[0]));
  const parents=groups.filter(group=>group.members.some(id=>moving.has(id))&&(group.kind==='summary'
    ?!moving.has(group.members[0])
    :!group.members.every(id=>moving.has(id))||group.members.some(id=>roots.has(id))));
  return{groups,moving,parents};
}
export function canDetachFromGroup(sheet:Sheet,axis:Group['axis'],ids:string[],table?:string):boolean{
  return detachmentPlan(sheet,axis,ids,table).parents.length>0;
}
export function detachFromGroups(book:Workbook,sheet:Sheet,axis:Group['axis'],ids:string[],table?:string):number{
  const items=axis==='row'?sheet.rows:sheet.columns,existing=new Set(items.map(item=>item.id));
  if(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!existing.has(id)))throw Error('Select existing row or column headers to detach from a group.');
  const owner=table?allTables(book).find(owner=>owner.id===table&&owner.sheet===sheet.id):undefined;
  const {groups,moving,parents}=detachmentPlan(sheet,axis,ids,table);
  const owned=owner?new Set(axis==='row'?owner.rows:owner.columns.map(field=>field.column)):undefined;
  if(table&&(!owned||[...moving].some(id=>!owned.has(id))))throw Error('Detach only members of the selected table from its groups.');
  if(!parents.length)throw Error('The selected rows or columns are already separate from their enclosing groups.');
  const removing=new Set(parents);
  for(const group of parents)group.members=group.members.filter(id=>!moving.has(id));
  sheet.groups=sheet.groups.filter(group=>!removing.has(group)||group.members.length>=(group.kind==='summary'?2:1));
  return parents.length;
}
export function joinPrecedingGroups(book:Workbook,sheet:Sheet,axis:Group['axis'],ids:string[],table?:string,previous?:string):number{
  const items=axis==='row'?sheet.rows:sheet.columns,positions=new Map(items.map((item,i)=>[item.id,i])),chosen=new Set(ids);
  if(!ids.length||chosen.size!==ids.length||ids.some(id=>!positions.has(id)))throw Error('Select existing row or column headers to add to a group.');
  const owner=table?allTables(book).find(owner=>owner.id===table&&owner.sheet===sheet.id):undefined;
  if(table&&(!owner||ids.some(id=>!(axis==='row'?owner.rows:owner.columns.map(field=>field.column)).includes(id))))throw Error('Add only members of the selected table to its groups.');
  const first=ids.reduce((first,id)=>Math.min(first,positions.get(id)!),items.length);
  previous??=items[first-1]?.id;
  const groups=sheet.groups.filter(group=>group.table===table&&group.axis===axis);
  const coverage=(group:Group)=>new Set(group.kind==='summary'?summaryMoveMembers({...sheet,groups},axis,group.members,table):outlineMembers(group,groups));
  const targets=previous&&!chosen.has(previous)?groups.filter(group=>coverage(group).has(previous!)):[];
  if(!targets.length)throw Error(`There is no plain or summary group immediately ${axis==='row'?'above':'to the left of'} the selection.`);
  const projection=table?hypotheticalProjection(book,sheet,axis):undefined,global=hypotheticalMembers(sheet,axis);
  const tagged=(id:string)=>owner&&projection?(axis==='row'?projection(id,owner.columns[0].column):projection(owner.header,id)):global.has(id);
  const summaryTag=targets.some(group=>group.kind==='summary'&&tagged(group.members[0]));
  const plainTag=targets.some(group=>group.kind!=='summary'&&[...coverage(group)].every(tagged));
  const joining=new Set(summaryMoveMembers({...sheet,groups},axis,ids,table));
  if(targets.some(group=>group.kind==='summary'&&joining.has(group.members[0])))throw Error('A summary cannot be added to itself or one of its descendants.');
  if(owner&&[...joining].some(id=>!(axis==='row'?owner.rows:owner.columns.map(field=>field.column)).includes(id)))throw Error('The selected summary contains members outside this table.');
  for(const group of targets){
    const members=new Set([...group.members,...joining]),header=group.kind==='summary'?group.members[0]:undefined;
    group.members=[...(header?[header]:[]),...items.filter(item=>item.id!==header&&members.has(item.id)).map(item=>item.id)];
  }
  if(summaryTag){
    for(const item of items)if(chosen.has(item.id)){if(table)delete item.hypotheticalTables?.[table];else delete item.hypothetical;}
  }else if(plainTag)setHypotheticalTag(sheet,axis,ids,true,false,table);
  return targets.length;
}
export function hypotheticalProjection(book:Workbook,sheet:Sheet,axis:Group['axis']):(row:string,column:string)=>boolean{
  const global=hypotheticalMembers(sheet,axis),items=axis==='row'?sheet.rows:sheet.columns;
  const globalFlags=new Map(items.map(item=>[item.id,item.hypothetical]));
  const owners=allTables(book).filter(t=>t.sheet===sheet.id).map(table=>{
    const rows=new Set([table.header,...table.rows]),columns=new Set(table.columns.map(c=>c.column));
    const owned=axis==='row'?rows:columns,groups=sheet.groups.filter(g=>g.table===table.id);
    const flags=new Map(items.map(item=>[item.id,item.hypotheticalTables?.[table.id]]));
    const parents=groups.filter(g=>g.axis===axis&&g.kind==='summary').map(g=>({
      group:g,anchor:g.members[0],
      enabled:flags.get(g.members[0]),
      seed:globalFlags.get(g.members[0])??(global.has(g.members[0])?true:undefined)
    })).filter(parent=>parent.enabled!==undefined||parent.seed!==undefined)
      .map(({group,...parent})=>({...parent,members:new Set(summaryMoveMembers({...sheet,groups},axis,group.members,table.id))}))
      .sort((a,b)=>a.members.size-b.members.size);
    const members=new Set(items.filter(item=>{
      if(!owned.has(item.id))return false;
      const explicit=flags.get(item.id);if(explicit!==undefined)return explicit;
      const parent=parents.find(p=>p.enabled!==undefined&&p.anchor!==item.id&&p.members.has(item.id));
      if(parent)return parent.enabled!;
      if(item.hypothetical!==undefined)return item.hypothetical;
      const seeded=parents.find(p=>p.seed!==undefined&&p.anchor!==item.id&&p.members.has(item.id));
      return seeded?.seed??global.has(item.id);
    }).map(item=>item.id));
    return{rows,columns,members};
  });
  return(row,column)=>{
    const owner=owners.find(t=>t.rows.has(row)&&t.columns.has(column)),id=axis==='row'?row:column;
    return owner?owner.members.has(id):global.has(id);
  };
}

export interface OutlineGroup {group:Group;depth:number;members:Set<string>}
export function outlineGroups(groups:Group[]):OutlineGroup[] {
  const entries=groups.map(group=>({group,depth:1,members:new Set(group.kind==='summary'?group.members:outlineMembers(group,groups))}));
  const summaries=entries.filter(e=>e.group.kind==='summary').sort((a,b)=>b.members.size-a.members.size);
  for(const entry of summaries){
    const parents=summaries.filter(parent=>parent.group.table===entry.group.table&&parent.group.axis===entry.group.axis&&parent.members.size>entry.members.size&&[...entry.members].every(id=>parent.members.has(id)));
    entry.depth=1+Math.max(0,...parents.map(parent=>parent.depth));
  }
  return entries;
}
export function precedingGroupMember(sheet:Sheet,group:Group,visible:string[]):string|undefined {
  const ids=(group.axis==='row'?sheet.rows:sheet.columns).map(item=>item.id);
  const positions=group.members.map(id=>ids.indexOf(id)).filter(i=>i>=0);
  const first=positions.length?Math.min(...positions):0,shown=new Set(visible);
  return ids.slice(0,first).reverse().find(id=>shown.has(id))??visible[0];
}
export function outlineGutter(entries:OutlineGroup[],rows:string[],_tree:boolean,lastRowNumber=rows.length,hints=true):number {
  const controls=hints&&entries.some(e=>e.group.axis==='row'&&e.group.kind!=='summary');
  return 29+(controls?24:0)+Math.max(3,String(lastRowNumber).length)*6;
}
export interface SummaryRowLayout {
  inset:number;
  buttons:{group:Group;depth:number;left:number}[];
  rails:{group:Group;left:number;start:boolean;end:boolean;branch:boolean;width:number}[];
}
const summaryLayouts=new WeakMap<Group,{signature:string;groups:Group[];layout:Map<string,SummaryRowLayout>}>();
export function constantSummaryRowLayout(groups:Group[],rows:string[],tree:boolean):Map<string,SummaryRowLayout>{
  if(!groups.length)return new Map();
  const signature=JSON.stringify([groups,rows,tree]),previous=summaryLayouts.get(groups[0]);
  if(previous?.signature===signature&&groups.every((group,i)=>previous.groups[i]===group))return previous.layout;
  const layout=summaryRowLayout(groups,rows,tree,()=>true);
  summaryLayouts.set(groups[0],{signature,groups,layout});return layout;
}
export function summaryRowLayout(groups:Group[],rows:string[],tree:boolean,filled:(row:string)=>boolean):Map<string,SummaryRowLayout> {
  const positions=new Map(rows.map((id,i)=>[id,i])),layout=new Map<string,SummaryRowLayout>();
  const entries=outlineGroups(groups).filter(e=>e.group.axis==='row'&&e.group.kind==='summary'&&positions.has(e.group.members[0])).sort((a,b)=>a.depth-b.depth);
  const parents=new Map<string,number>(),texts=new Map<string,boolean>();
  const node=(id:string):SummaryRowLayout=>{
    let value=layout.get(id);
    if(!value){value={inset:0,buttons:[],rails:[]};layout.set(id,value);}
    return value;
  };
  for(const entry of entries){
    const anchor=entry.group.members[0],value=node(anchor),desired=tree?(entry.depth-1)*24:0;
    const left=Math.max(desired,...value.buttons.map(b=>b.left+26));
    value.buttons.push({group:entry.group,depth:entry.depth,left});value.inset=Math.max(value.inset,left+24);
    if(!tree)continue;
    for(const id of entry.members)if(id!==anchor&&positions.has(id)){
      parents.set(id,Math.max(parents.get(id)??0,entry.depth));
      node(id).inset=Math.max(node(id).inset,entry.depth*24);
    }
  }
  if(!tree)return layout;
  const hasText=(id:string):boolean=>{
    if(!texts.has(id))texts.set(id,filled(id));
    return texts.get(id)!;
  };
  for(const entry of entries.filter(e=>!e.group.collapsed)){
    const start=positions.get(entry.group.members[0])!,branches=new Set<string>();let end=start;
    for(const id of entry.members){
      const at=positions.get(id);
      if(at===undefined||at<=start)continue;
      end=Math.max(end,at);
      if(parents.get(id)===entry.depth&&hasText(id))branches.add(id);
    }
    if(end===start)continue;
    const control=node(rows[start]).buttons.find(b=>b.group.id===entry.group.id)!;
    for(let i=start;i<=end;i++){
      const value=node(rows[i]),left=18+control.left,target=value.buttons[0]?.left??entry.depth*24;
      value.rails.push({group:entry.group,left,start:i===start,end:i===end,branch:i===end||branches.has(rows[i]),width:Math.max(12,6+target-left)});
    }
  }
  return layout;
}
export const outlineLayer=(depth:number):string=>{
  let label='';
  for(let n=depth;n>0;n=Math.floor((n-1)/26))label=String.fromCharCode(97+(n-1)%26)+label;
  return label;
};
