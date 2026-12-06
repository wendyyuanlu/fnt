import {summaryMoveMembers,type Group,type Sheet,type Table} from './model';

export interface RecipeGroup {
  row:string;
  group?:string;
  parent?:string;
  children:string[];
  ingredients:string[];
}
export class RecipeGroupError extends Error {}

export function recipeGroupIndex(sheet:Sheet,table:Table,recipes:ReadonlySet<string>):Map<string,RecipeGroup> {
  const rows=new Set(table.rows),sheetRows=new Set(sheet.rows.map(row=>row.id));
  const summaries=sheet.groups.filter(group=>group.axis==='row'&&group.kind==='summary'&&(!group.table||group.table===table.id)&&rows.has(group.members[0]));
  for(const group of summaries)if(group.members.some(row=>!sheetRows.has(row)||group.table&&!rows.has(row)))
    throw new RecipeGroupError('A recipe summary group contains missing or out-of-table rows. Resolve its membership before using recipe totals or add-ons.');
  const scoped={...sheet,groups:summaries.map(group=>({...group,table:table.id,members:group.members.filter(row=>rows.has(row))}))};
  const roots=new Map<string,number>();
  const headers=new Map<string,number[]>(),parents=scoped.groups.map((_,index)=>index);
  for(const [index,group]of scoped.groups.entries()){
    roots.set(group.members[0],(roots.get(group.members[0])??0)+1);
    const indices=headers.get(group.members[0])??[];indices.push(index);headers.set(group.members[0],indices);
  }
  const component=(index:number):number=>{
    while(parents[index]!==index){parents[index]=parents[parents[index]];index=parents[index];}
    return index;
  };
  for(const [index,group]of scoped.groups.entries())for(const member of group.members)for(const other of headers.get(member)??[])
    parents[component(other)]=component(index);
  const components=new Map<number,typeof scoped.groups>();
  for(const [index,group]of scoped.groups.entries()){
    const id=component(index),members=components.get(id)??[];members.push(group);components.set(id,members);
  }
  const entries=new Map<string,{group:Group;members:Set<string>}>();
  for(const [index,group]of summaries.entries()){
    if(!recipes.has(group.members[0]))continue;
    const connected=components.get(component(index))!;
    const candidates=roots.get(group.members[0])===1?connected:connected.filter(candidate=>candidate===scoped.groups[index]||candidate.members[0]!==group.members[0]);
    const members=new Set(summaryMoveMembers({...scoped,groups:candidates},'row',scoped.groups[index].members,table.id));
    const previous=entries.get(group.members[0]);
    if(previous){
      if(previous.members.size!==members.size||[...members].some(row=>!previous.members.has(row)))
        throw new RecipeGroupError('A recipe row has conflicting summary groups. Resolve its group membership before using recipe totals or add-ons.');
      if(group.table&&!previous.group.table||group.table===previous.group.table&&group.id<previous.group.id)
        entries.set(group.members[0],{group,members});
    }else entries.set(group.members[0],{group,members});
  }
  const grouped=[...entries.entries()];
  const contains=(parent:Set<string>,child:Set<string>)=>child.size<parent.size&&[...child].every(row=>parent.has(row));
  const memberships=new Map<string,typeof grouped>();
  for(const entry of grouped){
    const [,current]=entry,checked=new Set<string>();
    for(const member of current.members){
      const holders=memberships.get(member)??[];
      for(const [other,candidate]of holders)if(!checked.has(other)){
        checked.add(other);
        if(!contains(current.members,candidate.members)&&!contains(candidate.members,current.members))
          throw new RecipeGroupError('Recipe summary groups overlap without nesting. Resolve the overlapping groups before using recipe totals or add-ons.');
      }
      holders.push(entry);memberships.set(member,holders);
    }
  }
  const result=new Map<string,RecipeGroup>(table.rows.filter(row=>recipes.has(row)).map(row=>[row,{row,group:entries.get(row)?.group.id,children:[],ingredients:[]}]));
  for(const [row,entry]of grouped){
    const parent=(memberships.get(row)??[]).filter(([other,candidate])=>other!==row&&contains(candidate.members,entry.members))
      .sort((a,b)=>a[1].members.size-b[1].members.size)[0]?.[0];
    if(parent){result.get(row)!.parent=parent;result.get(parent)!.children.push(row);}
  }
  const owners=new Map<string,string>();
  for(const [row,entry]of grouped.sort((a,b)=>b[1].members.size-a[1].members.size)){
    for(const member of entry.members){
      owners.set(member,row);
    }
  }
  let preceding:string|undefined;
  for(const row of table.rows){
    if(recipes.has(row)){preceding=row;continue;}
    const owner=preceding&&!entries.has(preceding)?preceding:owners.get(row)??preceding;
    if(owner)result.get(owner)!.ingredients.push(row);
  }
  const positions=new Map(table.rows.map((row,index)=>[row,index]));
  for(const recipe of result.values())recipe.children.sort((a,b)=>positions.get(a)!-positions.get(b)!);
  return result;
}
