import {mountSelectDropdown} from './dropdown-ui';
import {toolbarIcon} from './icons';
import {NutritionPromptTransport,nutritionPromptDataStart} from './nutrition-prompt-transport';

export function mountNutritionPromptParts(element:HTMLElement,host:{read:()=>{prompt:string;batch:string};error:(error:unknown)=>void;signal:AbortSignal}){
  const original=element.querySelector<HTMLTextAreaElement>('[data-prompt-text]')!,originalLabel=original.closest('label')!;
  const originalCopy=element.querySelector<HTMLButtonElement>('[data-action=copy]')!,footer=element.querySelector<HTMLElement>('.capture-footer')!;
  const status=element.querySelector<HTMLElement>('[data-copy-status]')!,fields=document.createElement('div'),controls=document.createElement('div'),repair=document.createElement('div');
  fields.dataset.promptParts='';controls.className='button-row';
  controls.innerHTML='<button type="button" class="group-control summary-chevron" data-transport-action="split">Split up prompt</button><button type="button" class="group-control summary-chevron" data-transport-action="cutoff">Prompt cut off</button>';
  repair.hidden=true;
  repair.innerHTML='<label class="meal-log-field"><span>Cut-off part</span><select aria-label="Cut-off part"></select></label><label class="meal-log-field"><span>Paste the text Gemini kept</span><textarea rows="6" aria-label="Cut-off prompt"></textarea></label><div class="button-row"><button type="button" class="group-control summary-chevron" data-transport-action="submit">Submit</button></div><p class="error" role="alert" data-cutoff-error hidden></p>';
  originalLabel.after(fields,controls,repair);
  const choose=repair.querySelector<HTMLSelectElement>('select')!,pasted=repair.querySelector<HTMLTextAreaElement>('textarea')!,error=repair.querySelector<HTMLElement>('[data-cutoff-error]')!;
  const picker=mountSelectDropdown(choose),actions=document.createElement('div');
  actions.className='button-row';
  for(const child of [...footer.children])if(!child.matches('.panel-footer-controls,[data-action=save-names]'))actions.append(child);
  footer.prepend(actions);
  const pageSize=30;
  let transport:NutritionPromptTransport|undefined,lastCopied=0,page=0,renderedPage=-1,enabled=false,message='',rendered:NutritionPromptTransport['parts']|undefined|null=null;
  const fail=(failure:unknown)=>{error.textContent=failure instanceof Error?failure.message:String(failure);error.hidden=false;host.error(failure);};
  function current(){
    if(!enabled)throw Error('Generate a valid current prompt before splitting or copying.');
    const {prompt,batch}=host.read();
    if(transport?.original===prompt)return transport;
    return new NutritionPromptTransport(prompt,nutritionPromptDataStart(prompt,batch));
  }
  function render(){
    const parts=transport?.parts,count=parts?.length||1;
    page=Math.min(page,Math.ceil(count/pageSize)-1);
    const changed=rendered!==parts;
    if(changed){
      choose.replaceChildren();
      for(let index=0;index<count;index++)choose.add(new Option(`Prompt ${index+1}`,String(index)));
      choose.value=String(Math.min(lastCopied,count-1));picker.refresh();
    }
    if(changed||renderedPage!==page){
      rendered=parts;renderedPage=page;fields.replaceChildren();
      for(const button of actions.querySelectorAll('[data-transport-action=copy]'))button.remove();
      if(count<=pageSize)actions.querySelector('[data-prompt-pagination]')?.remove();
      for(let index=page*pageSize;index<Math.min(count,(page+1)*pageSize);index++){
        if(!parts?.[index])continue;
        const label=document.createElement('label'),text=document.createElement('textarea');
        label.className='meal-log-field';label.append(`Prompt ${index+1} - ${parts[index].kind.toLowerCase()}`);
        text.rows=14;text.readOnly=true;text.value=transport!.text(index);text.dataset.promptPart=String(index+1);text.setAttribute('aria-label',`Prompt part ${index+1}`);
        label.append(text);fields.append(label);
        const copy=document.createElement('button');
        copy.type='button';copy.className='icon-button outline-text';copy.dataset.transportAction='copy';copy.dataset.part=String(index);
        copy.setAttribute('aria-label',`Copy prompt part ${index+1}`);copy.title=`Copy prompt part ${index+1}`;
        copy.innerHTML=toolbarIcon('copy');copy.append(` ${index+1}`);(actions.querySelector('[data-prompt-pagination]')??originalCopy).before(copy);
      }
      if(count>pageSize){
        let pagination=actions.querySelector<HTMLDivElement>('[data-prompt-pagination]');
        if(!pagination){
          pagination=document.createElement('div');pagination.className='find-pagination';pagination.dataset.promptPagination='';
          pagination.innerHTML='<button type="button" class="icon-button outline-text" data-transport-action="page" data-transport-step="-1">Previous</button><span></span><button type="button" class="icon-button outline-text" data-transport-action="page" data-transport-step="1">Next</button>';
          originalCopy.before(pagination);
        }
        pagination.querySelector('span')!.textContent=`${page*pageSize+1}-${Math.min(count,(page+1)*pageSize)} of ${count}`;
      }
    }
    const split=!!parts?.length;
    originalLabel.hidden=split;originalCopy.hidden=split;
    for(const button of controls.querySelectorAll<HTMLButtonElement>('button'))button.disabled=!enabled||button.dataset.transportAction==='split'&&split;
    repair.querySelector<HTMLButtonElement>('[data-transport-action=submit]')!.disabled=!enabled;
    for(const button of actions.querySelectorAll<HTMLButtonElement>('[data-transport-action=copy]'))button.disabled=!enabled;
    for(const button of actions.querySelectorAll<HTMLButtonElement>('[data-transport-action=page]')){
      const next=page+Number(button.dataset.transportStep);
      button.disabled=!enabled||next<0||next*pageSize>=count;
    }
    if(message)status.textContent=message;
  }
  async function copy(index:number){
    const candidate=current(),text=candidate.text(index);
    if(!navigator.clipboard?.writeText)throw Error('Clipboard is unavailable. Select the prompt part and copy it using your browser.');
    await navigator.clipboard.writeText(text);
    if(host.signal.aborted)return;
    if(host.read().prompt!==candidate.original)throw Error('The prompt changed during copying. Copy its current parts again.');
    lastCopied=index;choose.value=String(index);picker.refresh();message=`Copied prompt part ${index+1}.`;status.textContent=message;
  }
  element.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>('[data-transport-action]'):null;
    if(!button||!element.contains(button))return;
    event.stopImmediatePropagation();
    try{
      switch(button.dataset.transportAction){
        case'split':{const candidate=current();candidate.split();transport=candidate;message='Copy the parts in order. Only the last part asks Gemini to generate a response.';error.hidden=true;render();fields.querySelector<HTMLTextAreaElement>('[data-prompt-part="1"]')?.focus();break;}
        case'cutoff':if(!enabled)throw Error('Generate a valid current prompt first.');render();repair.hidden=false;error.hidden=true;choose.value=String(Math.min(lastCopied,(transport?.parts.length||1)-1));picker.refresh();pasted.focus();break;
        case'submit':{const candidate=current(),result=candidate.recover(Number(choose.value),pasted.value);transport=candidate;page=Math.floor((result.firstChanged-1)/pageSize);render();repair.hidden=true;pasted.value='';error.hidden=true;message=`Resplit from prompt ${result.firstChanged} into ${result.count} parts. Earlier parts are unchanged. Copy the replacement parts from ${result.firstChanged} onward.`;status.textContent=message;fields.querySelector<HTMLTextAreaElement>(`[data-prompt-part="${result.firstChanged}"]`)?.focus();break;}
        case'page':page+=Number(button.dataset.transportStep);render();if(button.disabled)actions.querySelector<HTMLButtonElement>('[data-transport-action=page]:not(:disabled)')?.focus();break;
        case'copy':void copy(Number(button.dataset.part)).catch(failure=>{if(!host.signal.aborted)fail(failure);});break;
      }
    }catch(failure){fail(failure);}
  },{signal:host.signal});
  return{
    refresh:(prompt:string,available:boolean)=>{
      enabled=available;
      if(transport&&transport.original!==prompt){transport=undefined;lastCopied=0;page=0;message='Prompt changed — split its current text again. Any unfinished cut-off text was kept.';}
      render();
    },
    dispose:()=>picker.dispose(),
  };
}
