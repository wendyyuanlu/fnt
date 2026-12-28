import { allSheets,allTables,letters,uid,type Sheet,type Workbook} from './model';

export function isMasterSheet(book:Workbook,sheet:Sheet):boolean{
  return sheet.name==='Master'||allTables(book).some(table=>table.sheet===sheet.id&&(table.name==='Master'||table.id===sheet.dayLogging?.table));
}
export function validateSheetSpace(value:unknown):asserts value is NonNullable<Sheet['gridSpace']>{
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.entries(value).some(([axis,count])=>
    !['rows','columns'].includes(axis)||typeof count!=='number'||!Number.isSafeInteger(count)||count<0||count>(axis==='rows'?100_000:512)))
    throw Error('Extra sheet rows and columns must be nonnegative whole numbers within the worksheet limits.');
}
export function sheetGridExtent(book:Workbook,sheet:Sheet):{rows:number;columns:number;usedRows:number;usedColumns:number}{
  const rowPositions=new Map(sheet.rows.map((row,index)=>[row.id,index+1])),columnPositions=new Map(sheet.columns.map((column,index)=>[column.id,index+1]));
  let usedRows=0,usedColumns=0;
  const rows=(ids:Iterable<string>)=>{for(const id of ids)usedRows=Math.max(usedRows,rowPositions.get(id)??0);};
  const columns=(ids:Iterable<string>)=>{for(const id of ids)usedColumns=Math.max(usedColumns,columnPositions.get(id)??0);};
  for(const table of allTables(book))if(table.sheet===sheet.id){rows([table.header,...table.rows]);columns(table.columns.map(field=>field.column));}
  for(const [address,cell]of Object.entries(sheet.cells))if(Object.entries(cell).some(([field,value])=>value!==undefined&&value!==null&&value!==''&&(field!=='format'||Object.keys(value).length>0))){
    const [row,column]=address.split(':');rows([row]);columns([column]);
  }
  for(const group of sheet.groups)(group.axis==='row'?rows:columns)(group.members);
  for(const validation of sheet.validations){rows(validation.rows);columns(validation.columns);}
  columns(sheet.columns.filter(column=>column.pinned).map(column=>column.id));
  const rowCount=sheet.gridSpace?.rows===undefined?sheet.rows.length:Math.max(1,usedRows+sheet.gridSpace.rows);
  const columnCount=sheet.gridSpace?.columns===undefined?sheet.columns.length:Math.max(1,usedColumns+sheet.gridSpace.columns);
  if(rowCount>100_000||columnCount>512)throw Error('The requested extra space exceeds the worksheet limit of 100,000 rows or 512 columns. Reduce the extra space; existing cells were not removed.');
  return{rows:rowCount,columns:columnCount,usedRows,usedColumns};
}
export function sheetTableTail(book:Workbook,sheet:Sheet,count:number):number[]{
  if(sheet.gridSpace?.rows!==undefined){
    const extent=sheetGridExtent(book,sheet);
    return sheet.rows.slice(extent.usedRows,extent.rows).map((_,i)=>extent.usedRows+i);
  }
  const owned=new Set(allTables(book).filter(table=>table.sheet===sheet.id).flatMap(table=>[table.header,...table.rows]));
  const end=sheet.rows.reduce((last,row,index)=>owned.has(row.id)?index:last,-1);
  return end<0?[]:sheet.rows.slice(end+1,end+count+1).map((_,i)=>end+1+i);
}

export function sheetSpaceCounts(book:Workbook,sheet:Sheet,calendar:boolean):{rows:number;columns:number}{
  const extent=sheetGridExtent(book,sheet);
  return{
    rows:sheet.gridSpace?.rows??(calendar?sheetTableTail(book,sheet,20).filter(row=>row>=extent.usedRows).length:Math.max(0,extent.rows-extent.usedRows)),
    columns:sheet.gridSpace?.columns??Math.max(0,extent.columns-extent.usedColumns)
  };
}

export function ensureTableSheetSpace(book:Workbook):boolean{
  let changed=false;
  for(const sheet of allSheets(book)){
    const tables=allTables(book).filter(table=>table.sheet===sheet.id);
    if(!tables.length&&!sheet.gridSpace)continue;
    const rows=new Set(tables.flatMap(table=>[table.header,...table.rows])),columns=new Set(tables.flatMap(table=>table.columns.map(field=>field.column)));
    const lastRow=sheet.rows.reduce((last,row,index)=>rows.has(row.id)?index:last,-1),lastColumn=sheet.columns.reduce((last,column,index)=>columns.has(column.id)?index:last,-1);
    const master=isMasterSheet(book,sheet);
    if(master&&sheet.gridSpace?.rows===undefined&&lastRow+21>100_000)throw Error('There is not enough worksheet space for 20 plain rows below Master.');
    const extent=sheet.gridSpace?sheetGridExtent(book,sheet):undefined;
    const rowCount=sheet.gridSpace?.rows===undefined?(tables.length?Math.min(100_000,lastRow+(master?21:5)):sheet.rows.length):extent!.rows,columnCount=sheet.gridSpace?.columns===undefined?(tables.length?Math.min(512,lastColumn+3):sheet.columns.length):extent!.columns;
    while(sheet.rows.length<rowCount){sheet.rows.push({id:uid()});changed=true;}
    while(sheet.columns.length<columnCount){sheet.columns.push({id:uid(),label:letters(sheet.columns.length),width:145});changed=true;}
  }
  return changed;
}
