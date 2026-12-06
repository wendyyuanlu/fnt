// Extracted from app.ts's shortcut hint renderer; the existing shared CSS is unchanged.
export function mountHint(anchor:HTMLElement,text:string,shortcutKeys:readonly string[]=[]):()=>void{
  const tip=document.createElement('div');tip.id='shortcut-hint';tip.className='shortcut-hint';tip.setAttribute('role','tooltip');
  const label=document.createElement('span');label.textContent=text;tip.append(label);
  if(shortcutKeys.length){
    const keys=document.createElement('span');keys.className='shortcut-hint-keys';
    for(const key of shortcutKeys){const badge=document.createElement('kbd');badge.textContent=key;keys.append(badge);}tip.append(keys);
  }
  (anchor.closest('dialog[open]')??document.body).append(tip);
  const rect=anchor.getBoundingClientRect(),bounds=tip.getBoundingClientRect(),left=Math.max(6,Math.min(rect.left,innerWidth-bounds.width-6)),above=rect.bottom+bounds.height+10>innerHeight;
  tip.style.left=left+'px';tip.style.top=Math.max(6,above?rect.top-bounds.height-8:rect.bottom+8)+'px';tip.classList.toggle('above',above);
  tip.style.setProperty('--hint-arrow-left',Math.max(12,Math.min(rect.left+rect.width/2-left,bounds.width-12))+'px');
  anchor.setAttribute('aria-describedby',[anchor.getAttribute('aria-describedby'),'shortcut-hint'].filter(Boolean).join(' '));
  return()=>{
    const ids=(anchor.getAttribute('aria-describedby')??'').split(' ').filter(id=>id&&id!=='shortcut-hint');
    if(ids.length)anchor.setAttribute('aria-describedby',ids.join(' '));else anchor.removeAttribute('aria-describedby');
    tip.remove();
  };
}
