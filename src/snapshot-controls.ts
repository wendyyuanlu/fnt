export function snapshotControls(element:HTMLElement,navigation=''):void{
  element.setAttribute('aria-readonly','true');
  for(const control of element.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement|HTMLButtonElement>('input,textarea,select,button')){
    if(navigation&&control.matches(navigation))continue;
    if(control instanceof HTMLTextAreaElement||control instanceof HTMLInputElement&&!['checkbox','radio','file','range','color','submit','button'].includes(control.type))control.readOnly=true;
    else control.disabled=true;
  }
}
export function guardSnapshotEvents(element:HTMLElement,signal:AbortSignal):void{
  const prevent=(event:Event)=>{
    if(event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement||event.target instanceof HTMLSelectElement){
      event.preventDefault();event.stopImmediatePropagation();
    }
  };
  for(const name of ['beforeinput','input','change'])element.addEventListener(name,prevent,{capture:true,signal});
  element.addEventListener('click',event=>{
    const control=event.target instanceof Element?event.target.closest('button,input,select'):undefined;
    if(control instanceof HTMLButtonElement||control instanceof HTMLInputElement||control instanceof HTMLSelectElement){
      if(control.disabled){event.preventDefault();event.stopImmediatePropagation();}
    }
  },{capture:true,signal});
}
