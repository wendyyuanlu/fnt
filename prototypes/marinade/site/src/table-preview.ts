import './table-preview.css';

export interface PreviewColumn{
  label:string;coordinate?:string;identity?:boolean;width?:number;
}
export interface PreviewRow{
  key?:string;header?:string|Node;cells:HTMLTableCellElement[];
}
const columnsByTable=new WeakMap<HTMLTableElement,readonly PreviewColumn[]>();

export function renderTablePreview(root:HTMLElement,options:{
  label:string;columns:readonly PreviewColumn[];rows:readonly PreviewRow[];rowHeader?:boolean;
}):HTMLTableElement{
  const document=root.ownerDocument,table=document.createElement('table'),head=table.createTHead(),heading=head.insertRow(),body=table.createTBody();
  const rowHeader=options.rowHeader!==false;
  root.classList.add('table-preview');table.setAttribute('aria-label',options.label);
  table.dataset.rowHeader=String(rowHeader);columnsByTable.set(table,options.columns);
  if(rowHeader){
    const corner=document.createElement('th');corner.scope='col';corner.className='row-number';corner.textContent='#';heading.append(corner);
  }
  for(const column of options.columns){
    const cell=document.createElement('th');cell.scope='col';cell.textContent=column.label;
    if(column.identity)cell.className='row-identity';
    if(column.coordinate!==undefined){const coordinate=document.createElement('small');coordinate.textContent=column.coordinate;cell.append(coordinate);}
    heading.append(cell);
  }
  for(const row of options.rows){
    if(row.cells.length!==options.columns.length)throw Error('Table preview row does not match its columns.');
    const element=body.insertRow();
    if(row.key!==undefined)element.dataset.row=row.key;
    if(rowHeader){
      const cell=document.createElement('th');cell.scope='row';cell.className='row-number';
      cell.append(row.header??'');element.append(cell);
    }
    options.columns.forEach((column,index)=>{if(column.identity)row.cells[index].classList.add('row-identity');});
    element.append(...row.cells);
  }
  root.replaceChildren(table);return table;
}

export function fitTablePreviewColumns(grids:readonly HTMLElement[],fillWidth=false):void{
  const mounted:HTMLTableElement[]=[];
  for(const grid of grids){const table=grid.querySelector('table');if(!table)return;mounted.push(table);}
  if(!mounted.length)return;
  const rowHeader=mounted[0].dataset.rowHeader==='true';
  if(mounted.some(table=>(table.dataset.rowHeader==='true')!==rowHeader))throw Error('Paired table previews must use the same row-header mode.');
  const widths:number[]=[],identities=[...mounted[0].querySelectorAll<HTMLTableCellElement>('thead .row-identity')];
  if(rowHeader)for(const table of mounted){
    const header=table.querySelector<HTMLElement>('thead .row-number');
    if(!header)throw Error('Table preview is missing its row header.');
    header.style.width=header.style.minWidth=header.style.maxWidth='';
    widths[0]=Math.max(widths[0]??0,parseFloat(getComputedStyle(header).minWidth));
  }
  const first=rowHeader?1:0,gutter=rowHeader?widths[0]:0;
  const identityLimit=Math.max(1,Math.floor((Math.min(...grids.map(grid=>grid.clientWidth))-gutter)*.45/Math.max(1,identities.length)));
  for(const table of mounted){
    for(const row of table.rows)for(const [index,cell]of [...row.cells].entries()){
      if(index<first)continue;
      const preferred=columnsByTable.get(table)?.[index-first]?.width;
      if(preferred!==undefined){widths[index]=Math.max(widths[index]??0,preferred);continue;}
      const range=document.createRange(),text=document.createTreeWalker(cell,NodeFilter.SHOW_TEXT);
      let content=0;while(text.nextNode()){range.selectNodeContents(text.currentNode);content=Math.max(content,range.getBoundingClientRect().width);}
      const style=getComputedStyle(cell),padding=parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+parseFloat(style.borderLeftWidth)+parseFloat(style.borderRightWidth);
      widths[index]=Math.max(widths[index]??0,Math.min(cell.classList.contains('row-identity')?identityLimit:160,Math.ceil(content+padding)));
    }
  }
  if(fillWidth){
    const total=widths.reduce((sum,width)=>sum+width,0),available=Math.min(...grids.map(grid=>grid.clientWidth));
    if(available>total)for(let index=0;index<widths.length;index++)widths[index]*=available/total;
  }
  for(const table of mounted){
    table.style.width=widths.reduce((sum,width)=>sum+width,0)+'px';table.style.minWidth='0';
    for(const row of table.rows)for(const [index,cell]of [...row.cells].entries()){
      cell.style.width=cell.style.minWidth=cell.style.maxWidth=widths[index]+'px';
      if(cell.classList.contains('row-identity'))cell.style.left=widths.slice(0,index).reduce((sum,width)=>sum+width,0)+'px';
    }
  }
}
