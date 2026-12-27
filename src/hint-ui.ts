// Extracted from app.ts's shortcut hint renderer; the existing shared CSS is unchanged.
let activeHint:(()=>void)|undefined;
export function mountHint(anchor:HTMLElement,text:string|HTMLElement,shortcutKeys:readonly string[]=[],action?:{label:string;icon?:string;run:()=>void}):(()=>void)&{reposition:(anchor:HTMLElement)=>void}{
  activeHint?.();
  const tip=document.createElement('div');tip.id='shortcut-hint';tip.className='shortcut-hint';tip.setAttribute('role','tooltip');
  const label=document.createElement('span');if(typeof text==='string')label.textContent=text;else label.append(text);tip.append(label);
  if(action){
    const button=document.createElement('button');button.type='button';
    if(action.icon){button.className='icon-button';button.innerHTML=action.icon;button.setAttribute('aria-label',action.label);button.title=action.label;}
    else button.textContent=action.label;
    button.addEventListener('pointerdown',event=>event.preventDefault());
    button.addEventListener('click',action.run);tip.append(button);
  }else if(shortcutKeys.length){
    const keys=document.createElement('span');keys.className='shortcut-hint-keys';
    for(const key of shortcutKeys){const badge=document.createElement('kbd');badge.textContent=key;keys.append(badge);}tip.append(keys);
  }
  (anchor.closest('dialog[open]')??document.body).append(tip);
  const position=()=>{
    const rect=anchor.getBoundingClientRect(),bounds=tip.getBoundingClientRect(),left=Math.max(6,Math.min(rect.left,innerWidth-bounds.width-6)),above=rect.bottom+bounds.height+10>innerHeight;
    tip.style.left=left+'px';tip.style.top=Math.max(6,above?rect.top-bounds.height-8:rect.bottom+8)+'px';tip.classList.toggle('above',above);
    tip.style.setProperty('--hint-arrow-left',Math.max(12,Math.min(rect.left+rect.width/2-left,bounds.width-12))+'px');
  };
  position();
  anchor.setAttribute('aria-describedby',[anchor.getAttribute('aria-describedby'),'shortcut-hint'].filter(Boolean).join(' '));
  let disposed=false;
  const dispose=()=>{
    if(disposed)return;disposed=true;
    const ids=(anchor.getAttribute('aria-describedby')??'').split(' ').filter(id=>id&&id!=='shortcut-hint');
    if(ids.length)anchor.setAttribute('aria-describedby',ids.join(' '));else anchor.removeAttribute('aria-describedby');
    tip.remove();
    if(activeHint===dispose)activeHint=undefined;
  };
  activeHint=dispose;
  return Object.assign(dispose,{reposition:(next:HTMLElement)=>{
    if(disposed)return;
    if(next!==anchor){
      const ids=(anchor.getAttribute('aria-describedby')??'').split(' ').filter(id=>id&&id!=='shortcut-hint');
      if(ids.length)anchor.setAttribute('aria-describedby',ids.join(' '));else anchor.removeAttribute('aria-describedby');
      anchor=next;
      anchor.setAttribute('aria-describedby',[anchor.getAttribute('aria-describedby'),'shortcut-hint'].filter(Boolean).join(' '));
    }
    position();
  }});
}

export function safeHyperlink(value:string):boolean{
  try{
    if(typeof URL.canParse==='function'&&URL.canParse(value)===false)return false;
    return ['https:','http:','mailto:'].includes(new URL(value).protocol);
  }catch{return false;}
}

export interface HyperlinkHint {anchor:HTMLElement;text:string;url:string}
export function mountHyperlinkHints(resolve:(target:Element)=>HyperlinkHint|undefined):()=>void{
  const controller=new AbortController(),options={capture:true,signal:controller.signal};
  let disposeHint:ReturnType<typeof mountHint>|undefined,shown:HyperlinkHint|undefined,pointer:{id:number;x:number;y:number;target:Element}|undefined;
  let leaveTimer:ReturnType<typeof setTimeout>|undefined,hovered=false,generation=0;
  let pending:HyperlinkHint|undefined,dismissed:HyperlinkHint|undefined;
  const cancelLeave=()=>{clearTimeout(leaveTimer);leaveTimer=undefined;};
  const close=()=>{generation++;cancelLeave();disposeHint?.();disposeHint=undefined;shown=undefined;pending=undefined;hovered=false;};
  const open=(link:HyperlinkHint)=>{if(safeHyperlink(link.url))window.open(link.url,'_blank','noopener,noreferrer');};
  const resolveLink=(target:Element)=>{
    if(target.closest('#shortcut-hint'))return;
    const custom=resolve(target);
    if(custom&&safeHyperlink(custom.url))return custom;
    const anchor=target.closest<HTMLElement>('a[href],input,textarea,[contenteditable="true"],[role="textbox"],[data-hyperlink]')??
      (target instanceof HTMLElement&&!target.children.length?target:undefined);
    if(!anchor||anchor instanceof HTMLInputElement&&['password','hidden','file'].includes(anchor.type))return;
    const text=anchor instanceof HTMLInputElement||anchor instanceof HTMLTextAreaElement?anchor.value:anchor.textContent??'';
    const url=anchor.dataset.hyperlink??(anchor instanceof HTMLAnchorElement?anchor.href:text);
    if(safeHyperlink(url))return{anchor,text,url};
  };
  const show=(link:HyperlinkHint)=>{
    close();
    if(!link.anchor.isConnected)return;
    shown=link;
    const preview=link.text.length>96?link.text.slice(0,95)+'\u2026':link.text;
    disposeHint=mountHint(link.anchor,preview,[],{label:'Open link',run:()=>open(link)});
  };
  const reposition=()=>{
    if(!shown)return;
    const current=resolveLink(shown.anchor)??shown,rect=current.anchor.getBoundingClientRect();
    if(!current.anchor.isConnected||rect.bottom<=0||rect.top>=innerHeight){close();return;}
    if(current.url!==shown.url||current.text!==shown.text){show(current);return;}
    shown=current;disposeHint?.reposition(current.anchor);
  };
  document.addEventListener('pointerover',event=>{
    if(event.pointerType==='touch'||!(event.target instanceof Element))return;
    if(event.target.closest('#shortcut-hint')){cancelLeave();return;}
    const link=resolveLink(event.target);if(!link)return;
    if(dismissed&&(resolveLink(dismissed.anchor)??dismissed).anchor===link.anchor)return;
    cancelLeave();
    if(shown?.anchor!==link.anchor){show(link);hovered=true;}
  },options);
  document.addEventListener('pointerout',event=>{
    if(dismissed&&event.target instanceof Node){
      const anchor=(resolveLink(dismissed.anchor)??dismissed).anchor;
      if(anchor.contains(event.target)&&!(event.relatedTarget instanceof Node&&anchor.contains(event.relatedTarget)))dismissed=undefined;
    }
    if(!hovered||!shown||!(event.target instanceof Node))return;
    const tip=document.getElementById('shortcut-hint');
    if(!shown.anchor.contains(event.target)&&!tip?.contains(event.target))return;
    if(event.relatedTarget instanceof Node&&(shown.anchor.contains(event.relatedTarget)||tip?.contains(event.relatedTarget)))return;
    cancelLeave();
    leaveTimer=setTimeout(()=>{
      if(shown?.anchor.contains(document.activeElement)||tip?.contains(document.activeElement))return;
      close();
    },150);
  },options);
  document.addEventListener('pointerdown',event=>{
    if(event.target instanceof Element&&event.target.closest('#shortcut-hint'))return;
    dismissed=undefined;
    close();pointer=undefined;
    if(event.button!==0||!(event.target instanceof Element))return;
    const link=resolveLink(event.target);if(!link)return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY,target:event.target};
    if(event.ctrlKey){event.preventDefault();event.stopImmediatePropagation();}
  },options);
  document.addEventListener('pointercancel',()=>{pointer=undefined;},options);
  document.addEventListener('pointerup',event=>{
    if(pointer?.id===event.pointerId&&Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>8)pointer=undefined;
  },options);
  document.addEventListener('click',event=>{
    if(!(event.target instanceof Element)||event.target.closest('#shortcut-hint'))return;
    const link=resolveLink(event.target)??(pointer?resolveLink(pointer.target):undefined);
    const tapped=!!pointer;pointer=undefined;
    if(!link)return;
    if(event.target.closest('a[href]'))event.preventDefault();
    if(event.ctrlKey){event.preventDefault();event.stopImmediatePropagation();close();open(link);return;}
    if(!tapped&&event.detail!==0)return;
    pending=link;
    const currentGeneration=generation;
    queueMicrotask(()=>{
      if(controller.signal.aborted||currentGeneration!==generation)return;
      show(resolveLink(link.anchor)??link);
    });
  },options);
  document.addEventListener('input',close,options);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){dismissed=shown??pending;close();}},options);
  document.addEventListener('scroll',reposition,options);
  window.addEventListener('resize',reposition,{signal:controller.signal});
  window.visualViewport?.addEventListener('resize',reposition,{signal:controller.signal});
  return()=>{close();controller.abort();};
}
