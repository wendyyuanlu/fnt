import {toolbarIcon} from './icons';
import './dialog.css';
import './modeless-review.css';

export function mountModelessReview(options:{
  title:string;content:HTMLElement;home?:HTMLElement;
  measure:()=>{width:number;height:number};layout?:()=>void;onClose?:()=>void;
}){
  const element=document.createElement('section'),heading=document.createElement('div'),title=document.createElement('h1'),button=document.createElement('button'),body=document.createElement('div'),controller=new AbortController();
  element.className='dialog-surface modeless-review-dialog';element.hidden=true;
  element.setAttribute('role','dialog');element.setAttribute('aria-modal','false');
  heading.className='dialog-heading';heading.tabIndex=0;
  heading.setAttribute('aria-label','Move table review; drag this header or use arrow keys');
  title.className='dialog-title';title.id='table-review-'+crypto.randomUUID();title.textContent=options.title;
  element.setAttribute('aria-labelledby',title.id);
  button.type='button';button.className='close icon-button';button.setAttribute('aria-label','Close dialog');button.innerHTML=toolbarIcon('close');
  body.className='modeless-review-body';heading.append(title,button);element.append(heading,body);
  let position:{left:number;top:number}|undefined,opener:HTMLElement|undefined,frame:number|undefined,disposed=false,drag:{pointer:number;x:number;y:number;left:number;top:number}|undefined;
  const bounds=()=>{const viewport=window.visualViewport;return{left:(viewport?.offsetLeft??0)+10,top:(viewport?.offsetTop??0)+10,width:Math.max(1,(viewport?.width??innerWidth)-20),height:Math.max(1,(viewport?.height??innerHeight)-20)};};
  const place=()=>{
    if(element.hidden)return;
    const area=bounds(),rect=element.getBoundingClientRect(),preferred=position??{left:area.left+(area.width-rect.width)/2,top:area.top+(area.height-rect.height)/2};
    const left=Math.max(area.left,Math.min(preferred.left,area.left+area.width-rect.width)),top=Math.max(area.top,Math.min(preferred.top,area.top+area.height-rect.height));
    element.style.left=left+'px';element.style.top=top+'px';if(position)position={left,top};
  };
  const fit=()=>{
    if(disposed||element.hidden||!element.isConnected||!element.getClientRects().length)return;
    options.layout?.();
    const area=bounds(),style=getComputedStyle(element),header=getComputedStyle(heading),size=options.measure(),px=(value:string)=>Number.parseFloat(value)||0;
    const horizontal=px(style.paddingLeft)+px(style.paddingRight)+px(style.borderLeftWidth)+px(style.borderRightWidth);
    const vertical=px(style.paddingTop)+px(style.paddingBottom)+px(style.borderTopWidth)+px(style.borderBottomWidth);
    element.style.setProperty('--dialog-size',Math.min(area.width,size.width+horizontal)+'px');
    element.style.setProperty('--dialog-available-width',area.width+'px');
    element.style.setProperty('--dialog-height',Math.min(area.height,size.height+vertical+heading.offsetHeight+px(header.marginBottom))+'px');
    element.style.setProperty('--dialog-max-height',area.height+'px');
    element.style.setProperty('--dialog-available-height',area.height+'px');place();
  };
  const schedule=()=>{if(disposed||element.hidden||frame!==undefined)return;frame=requestAnimationFrame(()=>{frame=undefined;fit();});};
  const endDrag=()=>{const pointer=drag?.pointer;drag=undefined;if(pointer!==undefined&&heading.hasPointerCapture(pointer))heading.releasePointerCapture(pointer);};
  const close=(restoreFocus=true)=>{
    if(element.hidden)return;
    if(frame!==undefined){cancelAnimationFrame(frame);frame=undefined;}
    endDrag();options.onClose?.();
    if(options.home?.isConnected)options.home.append(options.content);
    element.hidden=true;opener?.setAttribute('aria-expanded','false');
    if(restoreFocus&&opener?.isConnected)opener.focus({preventScroll:true});
  };
  heading.addEventListener('pointerdown',event=>{
    if(drag||!event.isPrimary||event.button!==0||event.target instanceof Element&&event.target.closest('button,a,input,select'))return;
    if(event.target instanceof Node&&title.contains(event.target)){
      const range=document.createRange();range.selectNodeContents(title);
      if([...range.getClientRects()].some(rect=>event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom))return;
    }
    const rect=element.getBoundingClientRect();heading.setPointerCapture(event.pointerId);
    drag={pointer:event.pointerId,x:event.clientX,y:event.clientY,left:rect.left,top:rect.top};
    heading.focus({preventScroll:true});event.preventDefault();
  },{signal:controller.signal});
  heading.addEventListener('pointermove',event=>{if(drag?.pointer===event.pointerId){position={left:drag.left+event.clientX-drag.x,top:drag.top+event.clientY-drag.y};place();}},{signal:controller.signal});
  for(const name of ['pointerup','pointercancel','lostpointercapture']as const)heading.addEventListener(name,endDrag,{signal:controller.signal});
  heading.addEventListener('keydown',event=>{
    if(event.target!==heading)return;
    const directions:Partial<Record<string,readonly[number,number]>>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},offset=directions[event.key];
    if(!offset)return;event.preventDefault();
    const rect=element.getBoundingClientRect(),step=event.shiftKey?1:10;position={left:rect.left+offset[0]*step,top:rect.top+offset[1]*step};place();
  },{signal:controller.signal});
  button.addEventListener('click',()=>close(),{signal:controller.signal});
  element.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}},{signal:controller.signal});
  window.addEventListener('resize',schedule,{signal:controller.signal});window.addEventListener('orientationchange',schedule,{signal:controller.signal});
  window.visualViewport?.addEventListener('resize',schedule,{signal:controller.signal});window.visualViewport?.addEventListener('scroll',schedule,{signal:controller.signal});
  return{element,heading,title,button,body,fit,schedule,close,open:(trigger:HTMLElement)=>{
    if(disposed)throw Error('Table review has been disposed.');
    if(!element.hidden){button.focus({preventScroll:true});return;}
    opener=trigger;body.append(options.content);element.hidden=false;trigger.setAttribute('aria-expanded','true');fit();button.focus({preventScroll:true});
  },dispose:()=>{close(false);disposed=true;controller.abort();}};
}
