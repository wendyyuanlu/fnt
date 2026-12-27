import type {SelectionBounds,SelectionKind} from './selection';

type Point={r:number;c:number};
type Rect={left:number;top:number;right:number;bottom:number};
type End='start'|'end';
interface SelectionHost {
  state:()=>{kind:SelectionKind;bounds:SelectionBounds;enabled:boolean;identity:string};
  position:(cell:HTMLElement)=>Point|undefined;
  extend:(fixed:Point,moving:Point,kind:SelectionKind)=>void;
  menu:(x:number,y:number)=>void;
}
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
export function selectionHandlePoints(kind:SelectionKind,rect:Rect,view:Rect):{start:{x:number;y:number};end:{x:number;y:number}}{
  const x=(Math.max(rect.left,view.left)+Math.min(rect.right,view.right))/2;
  const y=(Math.max(rect.top,view.top)+Math.min(rect.bottom,view.bottom))/2;
  return{start:{x:kind==='rows'?x:rect.left,y:kind==='columns'?y:rect.top},
    end:{x:kind==='rows'?x:rect.right,y:kind==='columns'?y:rect.bottom}};
}
export function selectionFixedPoint(bounds:SelectionBounds,end:End):Point{
  return end==='start'?{r:bounds.r2,c:bounds.c2}:{r:bounds.r1,c:bounds.c1};
}

export function mountSelectionHandles(grid:HTMLElement,host:SelectionHost):{refresh:()=>void;close:()=>void}{
  const controller=new AbortController(),signal=controller.signal,layer=document.createElement('div'),stroke=document.createElement('div');
  layer.className='selection-handles';stroke.className='selection-stroke';stroke.setAttribute('aria-hidden','true');layer.append(stroke);
  const handles=(['start','end'] as const).map(end=>{
    const button=document.createElement('button');button.type='button';button.className='selection-handle';button.dataset.selectionHandle=end;layer.append(button);return button;
  });
  grid.append(layer);
  let drag:{pointer:number;end:End;fixed:Point;moving:Point;kind:SelectionKind;x:number;y:number;startX:number;startY:number;moved:boolean;scrollLeft:number;scrollTop:number;fixedX:number;fixedY:number}|undefined;
  let tap:{pointer:number;x:number;y:number}|undefined;
  let frame=0,suppressClick=false,painted:Rect|undefined;
  function viewport():Rect{
    const box=grid.getBoundingClientRect(),table=grid.querySelector('.grid')!.getBoundingClientRect(),corner=grid.querySelector('.corner')!.getBoundingClientRect(),header=grid.querySelector('thead')!.getBoundingClientRect();
    const vv=window.visualViewport;
    return{left:Math.max(corner.right,box.left+grid.clientLeft,vv?.offsetLeft??0),top:Math.max(header.bottom,box.top+grid.clientTop,vv?.offsetTop??0),
      right:Math.min(table.right,box.left+grid.clientLeft+grid.clientWidth,(vv?.offsetLeft??0)+(vv?.width??innerWidth)),
      bottom:Math.min(table.bottom,box.top+grid.clientTop+grid.clientHeight,(vv?.offsetTop??0)+(vv?.height??innerHeight))};
  }
  function cells():{element:HTMLElement;point:Point;rect:DOMRect}[]{
    return [...grid.querySelectorAll<HTMLElement>('td[data-r][data-c]:not(.scoped-hidden)')].flatMap(element=>{
      const point=host.position(element);return point?[{element,point,rect:element.getBoundingClientRect()}]:[];
    });
  }
  function refresh(measured?:ReturnType<typeof cells>):void{
    const state=host.state();
    if(!state.enabled){layer.hidden=true;return;}
    const view=viewport();measured??=cells();
    const chosen=measured.filter(({point})=>point.r>=state.bounds.r1&&point.r<=state.bounds.r2&&point.c>=state.bounds.c1&&point.c<=state.bounds.c2);
    layer.hidden=!chosen.length||view.right<=view.left||view.bottom<=view.top;
    if(layer.hidden)return;
    const rectangles=chosen.map(cell=>cell.rect);
    let rect:Rect={left:Math.min(...rectangles.map(r=>r.left)),top:Math.min(...rectangles.map(r=>r.top)),right:Math.max(...rectangles.map(r=>r.right)),bottom:Math.max(...rectangles.map(r=>r.bottom))};
    const firstRow=chosen.some(cell=>cell.point.r===state.bounds.r1),lastRow=chosen.some(cell=>cell.point.r===state.bounds.r2);
    if(!firstRow)rect.top=Math.min(rect.top,view.top-2);
    if(!lastRow)rect.bottom=Math.max(rect.bottom,view.bottom+2);
    let fixedX=drag?drag.fixedX+drag.scrollLeft-grid.scrollLeft:0,fixedY=drag?drag.fixedY+drag.scrollTop-grid.scrollTop:0;
    if(drag){
      const fixed=measured.find(cell=>cell.point.r===drag!.fixed.r&&cell.point.c===drag!.fixed.c);
      if(fixed){fixedX=drag.end==='start'?fixed.rect.right:fixed.rect.left;fixedY=drag.end==='start'?fixed.rect.bottom:fixed.rect.top;}
    }
    if(drag?.moved){
      // The outline follows the pointer between cell boundaries; data stays snapped to cells.
      rect={...rect};
      if(drag.kind!=='columns'){rect.top=Math.min(fixedY,drag.y);rect.bottom=Math.max(fixedY,drag.y);}
      if(drag.kind!=='rows'){rect.left=Math.min(fixedX,drag.x);rect.right=Math.max(fixedX,drag.x);}
    }
    if(state.kind==='rows'&&!state.bounds.c1){rect.left=Math.max(rect.left,view.left);}
    if(state.kind==='columns'){rect.top=Math.max(rect.top,view.top);rect.bottom=Math.min(rect.bottom,view.bottom);}
    painted=rect;
    const box=grid.getBoundingClientRect();
    Object.assign(layer.style,{left:view.left-box.left-grid.clientLeft+grid.scrollLeft+'px',top:view.top-box.top-grid.clientTop+grid.scrollTop+'px',width:view.right-view.left+'px',height:view.bottom-view.top+'px'});
    Object.assign(stroke.style,{left:rect.left-view.left+'px',top:rect.top-view.top+'px',width:Math.max(0,rect.right-rect.left)+'px',height:Math.max(0,rect.bottom-rect.top)+'px'});
    const singleCell=state.kind==='cells'&&state.bounds.r1===state.bounds.r2&&state.bounds.c1===state.bounds.c2;
    if(singleCell&&!drag&&(rect.right<=view.left||rect.left>=view.right||rect.bottom<=view.top||rect.top>=view.bottom)){layer.hidden=true;return;}
    const handleRect=singleCell&&!drag?{left:Math.max(rect.left,view.left),top:Math.max(rect.top,view.top),right:Math.min(rect.right,view.right),bottom:Math.min(rect.bottom,view.bottom)}:rect;
    const points=selectionHandlePoints(state.kind,handleRect,view);
    handles.forEach((button,i)=>{
      const end=i===0?'start':'end',point=points[end],active=drag?.end===end;
      const x=drag&&drag.kind!=='rows'?(active?drag.x:fixedX):point.x,y=drag&&drag.kind!=='columns'?(active?drag.y:fixedY):point.y;
      button.hidden=x<view.left-1||x>view.right+1||y<view.top-1||y>view.bottom+1||
        state.kind!=='columns'&&!active&&!(end==='start'?firstRow:lastRow);
      button.setAttribute('aria-label',`Drag ${end} of ${state.kind==='cells'?'cell':state.kind==='rows'?'row':'column'} selection`);
      Object.assign(button.style,{left:x-view.left+'px',top:y-view.top+'px'});
    });
  }
  function update():void{
    frame=0;if(!drag?.moved)return;
    const view=viewport(),margin=24,speed=14;
    if(drag.kind!=='columns')grid.scrollTop+=drag.y<view.top+margin?-speed:drag.y>view.bottom-margin?speed:0;
    if(drag.kind!=='rows')grid.scrollLeft+=drag.x<view.left+margin?-speed:drag.x>view.right-margin?speed:0;
    const x=clamp(drag.x,view.left+1,view.right-1),y=clamp(drag.y,view.top+1,view.bottom-1);
    const measured=cells();
    let nearest:ReturnType<typeof cells>[number]|undefined,distance=Infinity;
    for(const cell of measured){
      if(cell.rect.right<=view.left||cell.rect.left>=view.right||cell.rect.bottom<=view.top||cell.rect.top>=view.bottom)continue;
      const dx=Math.max(cell.rect.left-x,0,x-cell.rect.right),dy=Math.max(cell.rect.top-y,0,y-cell.rect.bottom);
      const d=drag.kind==='rows'?dy:drag.kind==='columns'?dx:dx*dx+dy*dy;
      if(d<distance){nearest=cell;distance=d;}
    }
    if(nearest&&(nearest.point.r!==drag.moving.r&&drag.kind!=='columns'||nearest.point.c!==drag.moving.c&&drag.kind!=='rows')){
      drag.moving=nearest.point;host.extend(drag.fixed,nearest.point,drag.kind);
    }
    refresh(measured);
    const canScrollY=drag.kind!=='columns'&&(drag.y<view.top+margin&&grid.scrollTop>0||drag.y>view.bottom-margin&&grid.scrollTop+grid.clientHeight<grid.scrollHeight-1);
    const canScrollX=drag.kind!=='rows'&&(drag.x<view.left+margin&&grid.scrollLeft>0||drag.x>view.right-margin&&grid.scrollLeft+grid.clientWidth<grid.scrollWidth-1);
    if(canScrollY||canScrollX)frame=requestAnimationFrame(update);
  }
  function schedule():void{if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(drag)update();else refresh();});}
  function selectedTarget(target:Element):boolean{
    if(target.closest('td.selected'))return true;
    const state=host.state(),row=target.closest<HTMLElement>('[data-row-select]'),column=target.closest<HTMLElement>('thead [data-col]');
    return state.kind==='rows'&&!!row&&Number(row.dataset.rowSelect)>=state.bounds.r1&&Number(row.dataset.rowSelect)<=state.bounds.r2||
      state.kind==='columns'&&!!column&&Number(column.dataset.col)>=state.bounds.c1&&Number(column.dataset.col)<=state.bounds.c2;
  }
  grid.addEventListener('pointerdown',event=>{
    if(!(event.target instanceof Element)||event.button!==0)return;
    if(event.target.closest('button:not([data-selection-handle]),input,textarea')){suppressClick=false;return;}
    const state=host.state();
    if(!state.enabled)return;
    const handle=event.target.closest<HTMLElement>('[data-selection-handle]');
    if(handle&&painted){
      if(event.pointerType==='touch'){
        const box=handle.getBoundingClientRect();
        const onGlyph=Math.hypot(event.clientX-(box.left+box.width/2),event.clientY-(box.top+box.height/2))<=6;
        const action=!onGlyph?document.elementsFromPoint(event.clientX,event.clientY).find(element=>
          element instanceof HTMLButtonElement&&element.matches('.cell-dropdown-trigger')&&!element.disabled&&grid.contains(element)):undefined;
        if(action instanceof HTMLButtonElement){
          // Transparent handle padding must not swallow a neighboring cell action.
          event.preventDefault();event.stopImmediatePropagation();tap=undefined;suppressClick=false;
          action.click();suppressClick=true;return;
        }
      }
      event.preventDefault();event.stopImmediatePropagation();tap=undefined;suppressClick=true;
      const end=handle.dataset.selectionHandle as End,state=host.state(),fixed=selectionFixedPoint(state.bounds,end);
      drag={pointer:event.pointerId,end,fixed,moving:selectionFixedPoint(state.bounds,end==='start'?'end':'start'),kind:state.kind,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,moved:false,scrollLeft:grid.scrollLeft,scrollTop:grid.scrollTop,
        fixedX:end==='start'?painted.right:painted.left,fixedY:end==='start'?painted.bottom:painted.top};
      grid.setPointerCapture(event.pointerId);grid.focus({preventScroll:true});return;
    }
    if(event.pointerType==='touch'&&(state.kind!=='cells'||state.bounds.r1!==state.bounds.r2||state.bounds.c1!==state.bounds.c2)&&selectedTarget(event.target)){
      event.preventDefault();event.stopImmediatePropagation();suppressClick=true;tap={pointer:event.pointerId,x:event.clientX,y:event.clientY};
    }else suppressClick=false;
  },{capture:true,signal});
  grid.addEventListener('pointermove',event=>{
    if(tap?.pointer===event.pointerId&&Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>8)tap=undefined;
    if(!drag||drag.pointer!==event.pointerId)return;
    event.preventDefault();event.stopImmediatePropagation();drag.x=event.clientX;drag.y=event.clientY;
    drag.moved ||= Math.hypot(drag.x-drag.startX,drag.y-drag.startY)>2;
    if(!frame)frame=requestAnimationFrame(update);
  },{capture:true,signal});
  const finish=(event:PointerEvent,cancel=false)=>{
    if(drag?.pointer===event.pointerId){
      event.preventDefault();event.stopImmediatePropagation();cancelAnimationFrame(frame);frame=0;
      const showMenu=!cancel&&!drag.moved&&event.pointerType==='touch';
      if(!cancel)update();
      cancelAnimationFrame(frame);frame=0;drag=undefined;if(grid.hasPointerCapture(event.pointerId))grid.releasePointerCapture(event.pointerId);refresh();
      if(showMenu)host.menu(event.clientX,event.clientY);
    }
    if(tap?.pointer!==event.pointerId)return;
    const previous=tap;tap=undefined;if(cancel)return;
    event.preventDefault();event.stopImmediatePropagation();
    host.menu(previous.x,previous.y);
  };
  grid.addEventListener('pointerup',event=>finish(event),{capture:true,signal});
  grid.addEventListener('pointercancel',event=>finish(event,true),{capture:true,signal});
  grid.addEventListener('lostpointercapture',()=>{if(drag){cancelAnimationFrame(frame);frame=0;drag=undefined;refresh();}},{signal});
  grid.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopImmediatePropagation();suppressClick=false;}},{capture:true,signal});
  handles.forEach((button,i)=>button.addEventListener('keydown',event=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();const state=host.state(),end=i===0?'start':'end',fixed=selectionFixedPoint(state.bounds,end);
    const moving=selectionFixedPoint(state.bounds,end==='start'?'end':'start');
    moving.r+=event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0;moving.c+=event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;
    host.extend(fixed,moving,state.kind);refresh();
  },{signal}));
  handles.forEach(button=>button.addEventListener('click',event=>{
    if(event.detail===0){const box=button.getBoundingClientRect();host.menu(box.left,box.top);}
  },{signal}));
  grid.addEventListener('touchstart',event=>{
    if(event.target instanceof Element&&event.target.closest('[data-selection-handle]'))event.preventDefault();
  },{passive:false,signal});
  window.addEventListener('resize',schedule,{signal});window.visualViewport?.addEventListener('resize',schedule,{signal});
  return{refresh:schedule,close:()=>{controller.abort();cancelAnimationFrame(frame);layer.remove();}};
}
