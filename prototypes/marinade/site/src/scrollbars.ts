type Axis='x'|'y';
interface Track{element:HTMLDivElement;thumb:HTMLSpanElement;length:number;travel:number;range:number;start:number}
const tracks=new Map<Axis,Track>();
let target:HTMLElement|undefined,frame=0,pointer={x:0,y:0};
let drag:{axis:Axis;pointer:number;coordinate:number;offset:number;range:number;travel:number}|undefined;
const observer=new ResizeObserver(schedule);
const mutations=new MutationObserver(schedule);
for(const axis of ['x','y'] as const){
  const element=document.createElement('div'),thumb=document.createElement('span');
  element.className='scrollbar-overlay';element.hidden=true;element.tabIndex=0;
  element.setAttribute('role','scrollbar');element.setAttribute('aria-orientation',axis==='x'?'horizontal':'vertical');
  element.setAttribute('aria-label',axis==='x'?'Scroll horizontally':'Scroll vertically');
  element.setAttribute('aria-valuemin','0');element.append(thumb);
  tracks.set(axis,{element,thumb,length:0,travel:0,range:0,start:0});
  element.addEventListener('wheel',event=>{
    if(!target)return;
    event.preventDefault();event.stopPropagation();
    const scale=event.deltaMode===1?16:event.deltaMode===2?target.clientHeight:1;
    target.scrollBy({left:(event.deltaX||(event.shiftKey?event.deltaY:0))*scale,top:(event.shiftKey?0:event.deltaY)*scale,behavior:'instant'});
  },{passive:false});
  element.addEventListener('keydown',event=>{
    if(!target)return;
    const current=offset(axis),page=axis==='x'?target.clientWidth:target.clientHeight;
    const delta=event.key==='Home'?-current:event.key==='End'?range(axis)-current:event.key==='PageDown'?page:event.key==='PageUp'?-page:
      event.key===(axis==='x'?'ArrowRight':'ArrowDown')?40:event.key===(axis==='x'?'ArrowLeft':'ArrowUp')?-40:undefined;
    if(delta===undefined)return;
    event.preventDefault();event.stopPropagation();scrollTo(axis,current+delta);schedule();
  });
}
function range(axis:Axis){return target?Math.max(0,axis==='x'?target.scrollWidth-target.clientWidth:target.scrollHeight-target.clientHeight):0;}
function rtl(){return !!target&&getComputedStyle(target).direction==='rtl';}
function offset(axis:Axis){return target?axis==='y'?target.scrollTop:rtl()?range('x')+target.scrollLeft:target.scrollLeft:0;}
function scrollTo(axis:Axis,value:number){
  if(!target)return;
  const clamped=Math.max(0,Math.min(range(axis),value));
  target.scrollTo({[axis==='x'?'left':'top']:axis==='x'&&rtl()?clamped-range(axis):clamped,behavior:'instant'});
}
function allowed(element:HTMLElement,axis:Axis){
  const style=getComputedStyle(element);
  return style.getPropertyValue('--scrollbar-overlay').trim()!=='none'&&
    (element===document.scrollingElement||/^(auto|scroll|overlay)$/.test(axis==='x'?style.overflowX:style.overflowY))&&
    (axis==='x'?element.scrollWidth-element.clientWidth:element.scrollHeight-element.clientHeight)>0;
}
function ownTrack(node:EventTarget|null){return node instanceof Element?node.closest<HTMLElement>('.scrollbar-overlay'):null;}
function nearest(node:EventTarget|null){
  for(let element=node instanceof Element?node:null;element;element=element.parentElement){
    if(element instanceof HTMLElement&&(allowed(element,'x')||allowed(element,'y')))return element;
  }
}
function hide(){
  for(const track of tracks.values())track.element.hidden=true;
  observer.disconnect();mutations.disconnect();target=undefined;
}
function activate(element:HTMLElement|undefined){
  if(element===target){schedule();return;}
  hide();target=element;
  if(!element)return;
  const dialog=element.closest<HTMLElement>('dialog[open],[role="dialog"]');
  let host:HTMLElement=dialog??document.body;
  if(dialog&&!dialog.matches('dialog[open]')){
    for(let parent:HTMLElement|null=dialog;parent;parent=parent.parentElement){
      if(fixedContainingBlock(getComputedStyle(parent))){host=document.body;break;}
    }
  }
  element.id||='scroll-area-'+crypto.randomUUID();
  for(const track of tracks.values()){
    host.append(track.element);
    track.element.setAttribute('aria-controls',element.id);
  }
  observer.observe(element);
  if(element.firstElementChild)observer.observe(element.firstElementChild);
  mutations.observe(element,{childList:true,subtree:true,characterData:true});
  schedule();
}
function schedule(){if(target&&!frame)frame=requestAnimationFrame(render);}
function fixedContainingBlock(style:CSSStyleDeclaration){
  return[style.transform,style.perspective,style.filter,style.backdropFilter].some(value=>!!value&&value!=='none')||
    /(?:layout|paint|strict|content)/.test(style.contain)||style.contentVisibility==='auto'||
    /(?:transform|perspective|filter|backdrop-filter|contain)/.test(style.willChange);
}
function render(){
  frame=0;
  if(!target?.isConnected){hide();return;}
  const hit=document.elementFromPoint(pointer.x,pointer.y);
  if(!drag&&!ownTrack(document.activeElement)&&(!hit||!target.contains(hit)&&!ownTrack(hit))){hide();return;}
  const rect=target.getBoundingClientRect(),root=target===document.scrollingElement,viewport=window.visualViewport;
  let left=root?0:rect.left+target.clientLeft,top=root?0:rect.top+target.clientTop;
  let right=left+target.clientWidth,bottom=top+target.clientHeight;
  let fixed=getComputedStyle(target).position==='fixed';
  for(let parent=target.parentElement;parent;parent=parent.parentElement){
    const style=getComputedStyle(parent),bounds=parent.getBoundingClientRect();
    // Fixed descendants escape overflow ancestors until a containing block.
    if(fixed&&!fixedContainingBlock(style))continue;
    if(style.overflowX!=='visible'){left=Math.max(left,bounds.left+parent.clientLeft);right=Math.min(right,bounds.left+parent.clientLeft+parent.clientWidth);}
    if(style.overflowY!=='visible'){top=Math.max(top,bounds.top+parent.clientTop);bottom=Math.min(bottom,bounds.top+parent.clientTop+parent.clientHeight);}
    fixed=style.position==='fixed';
  }
  left=Math.max(left,viewport?.offsetLeft??0);top=Math.max(top,viewport?.offsetTop??0);
  right=Math.min(right,(viewport?.offsetLeft??0)+(viewport?.width??innerWidth));bottom=Math.min(bottom,(viewport?.offsetTop??0)+(viewport?.height??innerHeight));
  const both=allowed(target,'x')&&allowed(target,'y');
  for(const [axis,track]of tracks){
    const horizontal=axis==='x',length=(horizontal?right-left:bottom-top)-(both?8:0);
    track.element.hidden=length<=0||!allowed(target,axis);
    if(track.element.hidden)continue;
    const view=horizontal?target.clientWidth:target.clientHeight,total=horizontal?target.scrollWidth:target.scrollHeight;
    const thumb=Math.min(length,Math.max(20,length*view/total)),maximum=range(axis);
    track.length=length;track.travel=length-thumb;track.range=maximum;track.start=horizontal?left:top;
    Object.assign(track.element.style,{left:(horizontal?left:right-8)+'px',top:(horizontal?bottom-8:top)+'px',width:horizontal?length+'px':'8px',height:horizontal?'8px':length+'px'});
    Object.assign(track.thumb.style,{[horizontal?'left':'top']:track.travel*Math.max(0,Math.min(1,offset(axis)/maximum))+'px',[horizontal?'width':'height']:thumb+'px'});
    track.element.setAttribute('aria-valuemax',String(maximum));track.element.setAttribute('aria-valuenow',String(Math.round(offset(axis))));
  }
}
document.addEventListener('pointerover',event=>{
  if(event.pointerType!=='mouse'&&event.pointerType!=='pen')return;
  pointer={x:event.clientX,y:event.clientY};
  if(!drag&&!ownTrack(event.target))activate(nearest(event.target));
},{capture:true,passive:true});
document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'&&event.pointerType!=='pen')return;
  pointer={x:event.clientX,y:event.clientY};
  if(drag){
    const coordinate=drag.axis==='x'?event.clientX:event.clientY;
    if(drag.travel>0)scrollTo(drag.axis,drag.offset+(coordinate-drag.coordinate)*drag.range/drag.travel);
    schedule();return;
  }
},{capture:true,passive:true});
document.addEventListener('pointerdown',event=>{
  const element=ownTrack(event.target);
  if(event.pointerType==='touch'&&!element){hide();return;}
  if(!element)return;
  event.preventDefault();event.stopImmediatePropagation();
  const axis=element.getAttribute('aria-orientation')==='horizontal'?'x':'y',track=tracks.get(axis)!;
  const coordinate=axis==='x'?event.clientX:event.clientY,thumb=track.thumb.getBoundingClientRect(),start=axis==='x'?thumb.left:thumb.top,end=axis==='x'?thumb.right:thumb.bottom;
  if(coordinate<start||coordinate>end)scrollTo(axis,(coordinate-track.start-(track.length-track.travel)/2)*track.range/track.travel);
  drag={axis,pointer:event.pointerId,coordinate,offset:offset(axis),range:track.range,travel:track.travel};
  element.setPointerCapture(event.pointerId);schedule();
},{capture:true});
function release(event:PointerEvent){
  if(drag?.pointer!==event.pointerId)return;
  const track=tracks.get(drag.axis)!;drag=undefined;
  if(track.element.hasPointerCapture(event.pointerId))track.element.releasePointerCapture(event.pointerId);
  const hit=document.elementFromPoint(event.clientX,event.clientY);
  if(ownTrack(hit))schedule();else activate(nearest(hit));
}
document.addEventListener('pointerup',release,true);document.addEventListener('pointercancel',release,true);
document.addEventListener('pointerout',event=>{if(!event.relatedTarget&&!drag)hide();},{passive:true});
document.addEventListener('scroll',schedule,{capture:true,passive:true});
document.addEventListener('input',schedule,{capture:true,passive:true});
document.addEventListener('focusout',()=>{if(!drag)schedule();},{passive:true});
window.addEventListener('resize',schedule,{passive:true});
window.addEventListener('blur',()=>{drag=undefined;hide();});
window.visualViewport?.addEventListener('resize',schedule,{passive:true});
window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
