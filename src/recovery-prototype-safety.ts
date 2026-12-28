export const recoveryPrototype = document.documentElement.dataset.recoveryPrototype === 'true' ||
  window.frameElement?.ownerDocument.documentElement.dataset.recoveryPrototype === 'true';
const requestedPreview=new URLSearchParams(location.search).get('preview');
export const recoveryPreview=requestedPreview&&/^[a-f0-9-]{36}$/.test(requestedPreview)?requestedPreview:undefined;
export const prototypeDatabase = recoveryPreview?`fnt-recovery-prototype-preview-${recoveryPreview}`:'fnt-recovery-prototype-v1';
export const recoveryTitle='Backups & recovery';
export const recoveryPresentation=new URLSearchParams(location.search).get('presentation')==='clean'&&
  !!window.frameElement&&(window.frameElement.ownerDocument.documentElement.dataset.recoveryPresentation==='true'||
  !!window.frameElement.ownerDocument.querySelector('.review-header'));
export const recoveryDisplayText=(text:string):string=>recoveryPresentation?
  text.replace(/\s*\((?:simulation(?: only)?|simulated|prototype-only|synthetic demo)\)/gi,'')
    .replace(/\bReturn to Fnt\b/g,'Return to app')
    .replace(/(?<![\w-])\bFnt\b(?![-/.])[ \t]*/gi,'')
    .replace(/(?<![\w-])\b(?:synthetic|demo|prototype(?:-only)?|simulated)\b(?![-.]?[a-z0-9])[ \t]*/gi,'').replace(/\bsimulation only\b/gi,''):text;

export function installRecoverySafety(showBanner=true):void {
  if (!recoveryPrototype) throw Error('Recovery demo must use its dedicated entry page.');
  if(recoveryPresentation)document.documentElement.dataset.recoveryPresentation='true';
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)) {
    document.body.textContent = 'This prototype runs only on a separate local loopback origin.';
    throw Error('Non-loopback recovery prototype origin refused.');
  }
  if(navigator.serviceWorker?.controller){
    document.body.textContent='This origin already has a service worker. Stop here and launch the prototype on a different fresh loopback port. Existing browser storage and registrations were not changed.';
    throw Error('Recovery prototype refused an origin controlled by an existing service worker.');
  }
  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input), location.href);
    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    if (url.origin !== location.origin || !['GET', 'HEAD'].includes(method)) {
      return Promise.reject(Error('Demo safety boundary: live network transfers and mutations are disabled.'));
    }
    return nativeFetch(input, init);
  };
  const nativeOpen = indexedDB.open.bind(indexedDB);
  indexedDB.open = (name, version) => {
    if (!name.startsWith('fnt-recovery-prototype-')) throw Error('Demo refused a non-prototype database.');
    return nativeOpen(name, version);
  };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register = () => Promise.reject(Error('Service workers are disabled in this demo.'));
  }
  XMLHttpRequest.prototype.open = function ():never {
    throw Error('Demo safety boundary: XMLHttpRequest is disabled.');
  };
  navigator.sendBeacon = () => false;
  const policy=document.createElement('meta');
  policy.httpEquiv='Content-Security-Policy';
  policy.content="connect-src 'self'; img-src 'self' blob: data:; form-action 'none'; object-src 'none'";
  document.head.append(policy);
  if(recoveryPreview){
    document.documentElement.dataset.recoveryPreview='true';
    const allowed='[data-sheet],[data-sheet-group],[data-reference],[data-reference-group],[data-action=references],.navigator [data-action=top],.navigator [data-action=bottom],.navigator [data-action=prev],.navigator [data-action=next],#row-jump';
    const stop=(event:Event)=>{event.preventDefault();event.stopImmediatePropagation();};
    for(const name of ['click','pointerdown'] as const)document.addEventListener(name,event=>{
      const target=event.target;
      if(!(target instanceof Element))return;
      const control=target.closest('button,input,textarea,select,a,[draggable=true],.fill-handle,.resize-edge');
      if(control&&!control.matches(allowed))stop(event);
    },true);
    for(const name of ['dblclick','contextmenu','paste','cut','drop','submit'])document.addEventListener(name,stop,true);
    document.addEventListener('beforeinput',event=>{if(!(event.target instanceof Element)||!event.target.matches('#row-jump'))stop(event);},true);
    document.addEventListener('keydown',event=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='f'){event.stopImmediatePropagation();return;}
      if(event.target instanceof Element&&event.target.matches('#row-jump'))return;
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab','Escape','PageUp','PageDown','Home','End'].includes(event.key))return;
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='c')return;
      stop(event);
    },true);
    new MutationObserver(()=>{
      document.querySelectorAll<HTMLButtonElement>('button').forEach(button=>{if(!button.matches(allowed))button.disabled=true;});
      document.querySelectorAll<HTMLInputElement|HTMLTextAreaElement>('input,textarea').forEach(input=>{if(!input.matches('#row-jump'))input.readOnly=true;});
    }).observe(document.body,{childList:true,subtree:true});
    return;
  }
  if(!showBanner)return;
  const banner = document.createElement('aside');
  banner.className = 'recovery-demo-banner';
  banner.setAttribute('aria-label', 'Prototype safety');
  banner.innerHTML = `<strong>Recovery prototype</strong><span>Synthetic records only · Proposed experience · No live GitHub, sync or photo transfer</span><button type="button" data-demo-hub>${recoveryTitle}</button>`;
  document.body.prepend(banner);
}
