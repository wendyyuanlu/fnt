const control=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const mobile=control<HTMLInputElement>('review-mobile'),phone=control<HTMLInputElement>('review-phone'),touch=control<HTMLInputElement>('review-touch'),desktop=control<HTMLInputElement>('review-desktop');
const slider=control<HTMLInputElement>('review-width'),pixels=control<HTMLInputElement>('review-width-text'),screen=control<HTMLDivElement>('review-screen'),frame=control<HTMLIFrameElement>('review-frame');
const stage=control<HTMLElement>('review-stage'),viewport=control<HTMLDivElement>('review-viewport');
const component=new URLSearchParams(location.search).get('component')==='1';
let width=412,phonePreference=true,frameEvents:AbortController|undefined;
function fitToScreen(){
  const style=getComputedStyle(stage),availableWidth=stage.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-4;
  const availableHeight=stage.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-4;
  const scale=Math.max(0.01,Math.min(1,availableWidth/screen.offsetWidth,availableHeight/screen.offsetHeight));
  screen.style.transform=`scale(${scale})`;
  viewport.style.width=screen.offsetWidth*scale+'px';viewport.style.height=screen.offsetHeight*scale+'px';
  control<HTMLOutputElement>('review-scale').value=`${Math.round(scale*100)}%`;
}
function configureFrame(){
  frameEvents?.abort();frameEvents=new AbortController();
  const document=frame.contentDocument,win=frame.contentWindow;if(!document||!win)return;
  document.documentElement.classList.toggle('touch-input-device',touch.checked);document.body.classList.toggle('touch-input-device',touch.checked);
  let gesture:{target:Element;id:number;x:number;y:number;lastX:number;lastY:number;dragged:boolean}|undefined,ignoreClick=false;
  const signal=frameEvents.signal;
  const isElement=(value:EventTarget|null):value is Element=>!!value&&'nodeType'in value&&value.nodeType===1;
  const emit=(type:'touchstart'|'touchmove'|'touchend'|'touchcancel',event:PointerEvent)=>{
    if(!gesture||typeof Touch==='undefined'||typeof TouchEvent==='undefined')return;
    const point=new Touch({identifier:gesture.id,target:gesture.target,clientX:event.clientX,clientY:event.clientY,pageX:event.pageX,pageY:event.pageY,screenX:event.screenX,screenY:event.screenY});
    const active=type==='touchend'||type==='touchcancel'?[]:[point];
    gesture.target.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:active,targetTouches:active,changedTouches:[point]}));
  };
  document.addEventListener('pointerdown',event=>{
    if(!touch.checked||event.pointerType!=='mouse'||event.button!==0||!isElement(event.target))return;
    gesture={target:event.target,id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,dragged:false};emit('touchstart',event);
  },{signal});
  document.addEventListener('pointermove',event=>{
    if(!gesture||!touch.checked||event.pointerType!=='mouse')return;
    const horizontal=Math.abs(event.clientX-gesture.x)>Math.abs(event.clientY-gesture.y);
    if(Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)<7)return;
    let scroller:Element|null=gesture.target;
    while(scroller){
      const style=win.getComputedStyle(scroller),overflow=horizontal?style.overflowX:style.overflowY;
      if(/auto|scroll/.test(overflow)&&(horizontal?scroller.scrollWidth>scroller.clientWidth:scroller.scrollHeight>scroller.clientHeight))break;
      scroller=scroller.parentElement;
    }
    if(scroller){
      if(horizontal)scroller.scrollLeft+=gesture.lastX-event.clientX;else scroller.scrollTop+=gesture.lastY-event.clientY;
      gesture.dragged=true;event.preventDefault();
    }
    gesture.lastX=event.clientX;gesture.lastY=event.clientY;emit('touchmove',event);
  },{signal,passive:false});
  document.addEventListener('pointerup',event=>{if(gesture){emit('touchend',event);ignoreClick=gesture.dragged;gesture=undefined;}},{signal});
  document.addEventListener('pointercancel',event=>{if(gesture){emit('touchcancel',event);gesture=undefined;}},{signal});
  document.addEventListener('click',event=>{if(ignoreClick){ignoreClick=false;event.preventDefault();event.stopImmediatePropagation();}},{capture:true,signal});
  win.addEventListener('blur',()=>{gesture=undefined;ignoreClick=false;},{signal});
}
function render(){
  const mockup=mobile.checked&&phone.checked;
  phone.disabled=desktop.checked;
  screen.classList.toggle('phone',mockup);screen.classList.toggle('desktop',desktop.checked);
  screen.style.setProperty('--screen-width',width+'px');
  control<HTMLDivElement>('width-controls').hidden=mockup;
  slider.value=pixels.value=String(width);
  const path=desktop.checked?'../../converter-desktop-review.html?touch=0':component?'./converter-polish.html?embedded=1':'../../converter-desktop-review.html?touch=1';
  frame.title=desktop.checked?'Converter panel in the full synthetic website':'Converter mobile review';
  const next=new URL(path,location.href).href;
  if(frame.src!==next)frame.src=next;else configureFrame();
  control<HTMLParagraphElement>('review-context').textContent=component&&!desktop.checked?'Synthetic component test host; full headers are shown in the normal review preview.':'Unpublished current app with disposable synthetic data. Review controls are not production UI.';
  fitToScreen();
}
function displayMode(fullWebsite:boolean){
  if(fullWebsite&&!phone.disabled)phonePreference=phone.checked;
  desktop.checked=fullWebsite;mobile.checked=!fullWebsite;phone.checked=fullWebsite?false:phonePreference;
  touch.checked=!fullWebsite;width=fullWebsite?1280:412;render();
}
mobile.addEventListener('change',()=>displayMode(!mobile.checked));
desktop.addEventListener('change',()=>displayMode(desktop.checked));
phone.addEventListener('change',()=>{phonePreference=phone.checked;render();});
touch.addEventListener('change',configureFrame);
function updateWidth(input:HTMLInputElement){
  if(!/^\d+$/.test(input.value)||Number(input.value)<280||Number(input.value)>1600){input.setCustomValidity('Choose a width from 280 to 1600 pixels.');return;}
  input.setCustomValidity('');width=Number(input.value);slider.value=pixels.value=String(width);screen.style.setProperty('--screen-width',width+'px');fitToScreen();
}
slider.addEventListener('input',()=>updateWidth(slider));pixels.addEventListener('input',()=>updateWidth(pixels));
frame.addEventListener('load',()=>{configureFrame();fitToScreen();});
control<HTMLButtonElement>('review-fit').addEventListener('click',fitToScreen);
new ResizeObserver(fitToScreen).observe(stage);
window.addEventListener('resize',fitToScreen);
render();
export {};
