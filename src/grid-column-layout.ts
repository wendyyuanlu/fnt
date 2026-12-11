interface GridColumn {id:string;width?:number;pinned?:boolean}
interface OwnedColumns {id:string;rows:ReadonlySet<string>;columns:ReadonlySet<string>}
interface Interval {left:number;right:number}

export function projectionColumnRuns(columns:readonly GridColumn[],owned:ReadonlySet<string>):string[][]{
  const runs:string[][]=[];let run:string[]|undefined;
  for(const column of columns){
    if(!owned.has(column.id)){run=undefined;continue;}
    if(!run||column.pinned){run=[];runs.push(run);}
    run.push(column.id);
    if(column.pinned)run=undefined;
  }
  return runs;
}

export function gridColumnLayout(columns:readonly GridColumn[],tables:readonly OwnedColumns[],source:(table:string,column:string)=>string|undefined){
  const base=new Map<string,Interval>(),edges=new Set<number>([0]);let end=0;
  for(const column of columns){
    const width=Math.round((column.width??145)*64);
    if(!Number.isSafeInteger(width)||width<=0)throw Error('A displayed column has an invalid width.');
    base.set(column.id,{left:end,right:end+width});edges.add(end+=width);
  }
  const layouts=tables.flatMap(table=>{
    const runs=projectionColumnRuns(columns,table.columns).map(run=>({run,members:new Set(run),sources:run.map(column=>source(table.id,column))}));
    // Keep the existing geometry for gap/pin-crossing projections until their behavior is chosen.
    if(runs.some(({members,sources})=>sources.some(id=>id!==undefined&&!members.has(id))))return[];
    const cells=new Map<string,Interval>();let changed=false;
    for(const {run,sources}of runs){
      const visible=new Set(sources.filter((id):id is string=>id!==undefined));
      if(visible.size!==sources.filter(id=>id!==undefined).length)throw Error('A table column projection repeats a source column.');
      const hidden=run.filter(id=>!visible.has(id));let hiddenIndex=0,position=base.get(run[0])!.left;
      run.forEach((slot,index)=>{
        const identity=sources[index]??hidden[hiddenIndex++],original=base.get(identity)!;
        const interval={left:position,right:position+original.right-original.left};
        cells.set(slot,interval);position=interval.right;
        if(interval.left!==base.get(slot)!.left||interval.right!==base.get(slot)!.right)changed=true;
      });
      if(position!==base.get(run.at(-1)!)!.right)throw Error('Projected table widths do not tile their original column band.');
    }
    if(!changed)return[];
    for(const interval of cells.values()){edges.add(interval.left);edges.add(interval.right);}
    return[{rows:table.rows,cells}];
  });
  const boundaries=[...edges].sort((a,b)=>a-b),positions=new Map(boundaries.map((value,index)=>[value,index]));
  const geometry=(interval:Interval)=>{
    const colspan=positions.get(interval.right)!-positions.get(interval.left)!;
    if(colspan<1||colspan>1000)throw Error('This projected column layout exceeds the browser native table span limit. Show some table columns before combining more distinct widths.');
    return{left:interval.left/64,width:(interval.right-interval.left)/64,colspan};
  };
  for(const interval of base.values())geometry(interval);
  for(const layout of layouts)for(const interval of layout.cells.values())geometry(interval);
  return{
    widths:boundaries.slice(1).map((right,index)=>(right-boundaries[index])/64),
    sheet:(column:string)=>geometry(base.get(column)!),
    cell:(row:string,column:string)=>geometry(layouts.find(layout=>layout.rows.has(row)&&layout.cells.has(column))?.cells.get(column)??base.get(column)!),
    projected:layouts.length>0
  };
}
