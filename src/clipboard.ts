export function nativeTextClipboardTarget(target:EventTarget|null):boolean {
  return target instanceof HTMLElement&&(target.isContentEditable||!!target.closest('input,textarea,select'));
}
export function hasNativeTextSelection():boolean {
  const selection=window.getSelection();
  return !!selection&&!selection.isCollapsed;
}
export function enableButtonTextSelection():void {
  const caret=(x:number,y:number)=>{
    const position=document.caretPositionFromPoint?.(x,y);
    if(position)return{node:position.offsetNode,offset:position.offset};
    const range=document.caretRangeFromPoint?.(x,y);
    return range?{node:range.startContainer,offset:range.startOffset}:undefined;
  };
  let press:{button:HTMLButtonElement;pointer:number;x:number;y:number;node:Node;offset:number}|undefined;
  let selectedButton:HTMLButtonElement|undefined;
  document.addEventListener('pointerdown',event=>{
    press=undefined;selectedButton=undefined;
    if(event.pointerType!=='mouse'||!event.isPrimary||event.button!==0||!(event.target instanceof Element))return;
    const button=event.target.closest('button');
    if(!button||button.disabled||!button.textContent?.trim()||button.closest('[draggable="true"],.arranging-toolbar,.spreadsheet-grid'))return;
    const point=caret(event.clientX,event.clientY);
    if(point&&button.contains(point.node))press={button,pointer:event.pointerId,x:event.clientX,y:event.clientY,...point};
  },{capture:true});
  document.addEventListener('mousedown',event=>{
    if(event.defaultPrevented||!press||!(event.target instanceof Node)||!press.button.contains(event.target))return;
    window.getSelection()?.removeAllRanges();press.button.focus({preventScroll:true});event.preventDefault();
  });
  document.addEventListener('pointermove',event=>{
    if(!press||event.pointerId!==press.pointer||!press.button.isConnected||Math.hypot(event.clientX-press.x,event.clientY-press.y)<4)return;
    const point=caret(event.clientX,event.clientY),selection=window.getSelection();
    if(!point||!selection)return;
    selection.setBaseAndExtent(press.node,press.offset,point.node,point.offset);
    if(!selection.isCollapsed){selectedButton=press.button;event.preventDefault();}
  },{capture:true});
  document.addEventListener('mousemove',event=>{if(press&&selectedButton)event.preventDefault();});
  for(const type of ['pointerup','pointercancel']as const)document.addEventListener(type,event=>{
    if(event.pointerId===press?.pointer)press=undefined;
    if(type==='pointercancel')selectedButton=undefined;
  },{capture:true});
  document.addEventListener('click',event=>{
    if(event.detail&&selectedButton&&event.target instanceof Node&&selectedButton.contains(event.target)&&hasNativeTextSelection()){
      selectedButton=undefined;event.preventDefault();event.stopImmediatePropagation();
    }
  },{capture:true});
}
export function parseTsv(text:string):string[][] {
  const rows:string[][]=[],row:string[]=[];let field='',quoted=false,closed=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){
      if(c==='"'&&text[i+1]==='"'){field+='"';i++;}
      else if(c==='"'){quoted=false;closed=true;}else field+=c;
    }else if(c==='"'&&!field&&!closed)quoted=true;
    else if(c==='\t'){row.push(field);field='';closed=false;}
    else if(c==='\r'||c==='\n'){
      if(c==='\r'&&text[i+1]==='\n')i++;
      row.push(field);rows.push([...row]);row.length=0;field='';closed=false;
    }else{
      if(closed)throw Error('Unexpected text after a quoted clipboard field.');
      field+=c;
    }
  }
  if(quoted)throw Error('Clipboard text has an unclosed quoted field.');
  if(field||row.length||closed||!rows.length){row.push(field);rows.push(row);}
  return rows;
}
export function serializeTsv(rows:string[][]):string {
  return rows.map(row=>row.map(cell=>/[\t\r\n"]/.test(cell)?`"${cell.replace(/"/g,'""')}"`:cell).join('\t')).join('\r\n');
}
