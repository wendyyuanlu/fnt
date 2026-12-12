interface GridColumn {id:string;width?:number;pinned?:boolean}
interface OwnedColumns {rows:ReadonlySet<string>}
interface Interval {left:number;right:number}

export function gridColumnLayout(columns:readonly GridColumn[],tables:readonly OwnedColumns[],source:(row:string,column:string)=>string|undefined){
  const base=new Map<string,Interval>(),edges=new Set<number>([0]);let end=0;
  for(const column of columns){
    const width=Math.round((column.width??145)*64);
    if(!Number.isSafeInteger(width)||width<=0)throw Error('A displayed column has an invalid width.');
    base.set(column.id,{left:end,right:end+width});edges.add(end+=width);
  }
  const columnById=new Map(columns.map(column=>[column.id,column]));
  const layouts=tables.flatMap(table=>{
    const row=table.rows.values().next().value;if(row===undefined)return[];
    const sources=columns.map(column=>source(row,column.id)),visible=new Set(sources.filter((id):id is string=>id!==undefined));
    if(visible.size!==sources.filter(id=>id!==undefined).length)throw Error('A table column projection repeats a source column.');
    const cells=new Map<string,Interval>(),pins=new Map<string,{left:number;right:number}>();let position=0,pinLeft=0;
    for(let index=0;index<columns.length;index++){
      const identity=sources[index];if(identity===undefined)continue;
      const original=base.get(identity);if(!original)throw Error('A projected column no longer exists.');
      const interval={left:position,right:position+original.right-original.left};cells.set(columns[index].id,interval);position=interval.right;
      if(columnById.get(identity)!.pinned){pins.set(columns[index].id,{left:pinLeft/64,right:0});pinLeft+=original.right-original.left;}
    }
    let pinRight=0;
    for(let index=columns.length-1;index>=0;index--){
      const pin=pins.get(columns[index].id);if(!pin)continue;pin.right=pinRight/64;
      const interval=cells.get(columns[index].id)!;pinRight+=interval.right-interval.left;
    }
    for(const interval of cells.values()){edges.add(interval.left);edges.add(interval.right);}
    return[{rows:table.rows,cells,pins,tail:position<end?{left:position,right:end}:undefined}];
  });
  const boundaries=[...edges].sort((a,b)=>a-b),positions=new Map(boundaries.map((value,index)=>[value,index]));
  const geometry=(interval:Interval,cell=true)=>{
    const colspan=positions.get(interval.right)!-positions.get(interval.left)!;
    if(colspan<1||cell&&colspan>1000)throw Error('This projected column layout exceeds the browser native table span limit. Show some table columns before combining more distinct widths.');
    return{left:interval.left/64,width:(interval.right-interval.left)/64,colspan};
  };
  for(const interval of base.values())geometry(interval);
  for(const layout of layouts){for(const interval of layout.cells.values())geometry(interval);if(layout.tail)geometry(layout.tail,false);}
  const byRow=new Map(layouts.flatMap(layout=>[...layout.rows].map(row=>[row,layout] as const)));
  return{
    widths:boundaries.slice(1).map((right,index)=>(right-boundaries[index])/64),
    sheet:(column:string)=>geometry(base.get(column)!),
    cell:(row:string,column:string)=>{
      const layout=byRow.get(row),interval=layout?layout.cells.get(column):base.get(column);
      return interval?geometry(interval):{left:(layout?.tail?.left??end)/64,width:0,colspan:0};
    },
    tail:(row:string)=>{const interval=byRow.get(row)?.tail;if(!interval)return;const value=geometry(interval,false);return{...value,spans:Array.from({length:Math.ceil(value.colspan/1000)},(_,index)=>Math.min(1000,value.colspan-index*1000))};},
    pin:(row:string,column:string)=>byRow.has(row)?byRow.get(row)!.pins.get(column):undefined,
    projected:layouts.length>0
  };
}
