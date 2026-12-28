type Axis='row'|'column';
export function mountMoveAutoScroll(grid:HTMLElement,hooks:{
  dragAxis:(event:DragEvent)=>Axis|undefined;
  pointerAxis?:(event:PointerEvent)=>Axis|undefined;
  active:(axis:Axis)=>boolean;
  preview:(axis:Axis,x:number,y:number)=>void;
}):{stop:()=>void;dispose:()=>void}{
  const controller=new AbortController(),options={capture:true,signal:controller.signal};
  let frame=0,axis:Axis|undefined,x=0,y=0,previous=0;
  const stop=()=>{cancelAnimationFrame(frame);frame=0;axis=undefined;previous=0;};
  const velocity=()=>{
    const bounds=grid.getBoundingClientRect();
    if(x<bounds.left||x>bounds.right||y<bounds.top||y>bounds.bottom)return 0;
    const position=axis==='row'?y:x,min=axis==='row'?bounds.top:bounds.left,max=axis==='row'?bounds.bottom:bounds.right;
    const band=Math.min(48,(max-min)/3);
    return position<min+band?-24*Math.min(1,(min+band-position)/band):position>max-band?24*Math.min(1,(position-max+band)/band):0;
  };
  const tick=(now:number)=>{
    frame=0;
    if(!grid.isConnected||!axis||!hooks.active(axis)){stop();return;}
    const speed=velocity();if(!speed){previous=0;return;}
    const elapsed=previous?Math.min(50,now-previous):1000/60;previous=now;
    const before=axis==='row'?grid.scrollTop:grid.scrollLeft;
    if(axis==='row')grid.scrollTop+=speed*elapsed/(1000/60);else grid.scrollLeft+=speed*elapsed/(1000/60);
    const after=axis==='row'?grid.scrollTop:grid.scrollLeft;
    hooks.preview(axis,x,y);
    if(after!==before)frame=requestAnimationFrame(tick);else previous=0;
  };
  const update=(event:DragEvent|PointerEvent,next:Axis|undefined)=>{
    if(!next){stop();return;}axis=next;x=event.clientX;y=event.clientY;
    if(!velocity()){cancelAnimationFrame(frame);frame=0;previous=0;return;}
    event.preventDefault();if(!frame)frame=requestAnimationFrame(tick);
  };
  document.addEventListener('dragover',event=>update(event,hooks.dragAxis(event)),options);
  if(hooks.pointerAxis)document.addEventListener('pointermove',event=>update(event,hooks.pointerAxis!(event)),options);
  for(const event of ['drop','dragend','pointerup'])document.addEventListener(event,stop,options);
  for(const type of ['keydown','keyup'] as const)document.addEventListener(type,event=>{if(event.key==='Escape')stop();},options);
  document.addEventListener('pointercancel',stop,options);
  window.addEventListener('blur',stop,{signal:controller.signal});
  return{stop,dispose:()=>{stop();controller.abort();}};
}
