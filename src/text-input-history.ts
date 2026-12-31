import {type TextEditChange,type TextEditGroups,type TextEditState} from './text-edit-groups';

type TextInput=HTMLInputElement|HTMLTextAreaElement;
export interface TextInputChange {
  before:TextEditState;
  after:TextEditState;
  changes:TextEditChange[];
  inputType:string;
}
interface TextInputHistoryHost {
  groups:()=>TextEditGroups;
  prepare?:(change:TextInputChange)=>void;
  capture?:()=>(change:TextInputChange)=>void;
  error:(error:unknown)=>void;
}
const completions=new WeakMap<Event,()=>void>(),observers=new WeakMap<Window,{count:number;complete:(event:Event)=>void}>();
function observeEventEnd(view:Window):()=>void {
  let observer=observers.get(view);
  if(!observer){
    observer={count:0,complete:event=>completions.get(event)?.()};observers.set(view,observer);
    view.addEventListener('input',observer.complete);view.addEventListener('compositionend',observer.complete);
  }
  observer.count++;
  return()=>{
    if(--observer.count)return;
    view.removeEventListener('input',observer.complete);view.removeEventListener('compositionend',observer.complete);observers.delete(view);
  };
}

export function textInputState(input:TextInput):TextEditState {
  const {value,selectionStart:start,selectionEnd:end,selectionDirection}=input;
  if(start===null||end===null)throw Error('This input does not support text selection.');
  return{value,start,end,direction:selectionDirection??'none'};
}

export function restoreTextSelection(input:TextInput,state:TextEditState):void {
  if(input.value!==state.value)throw Error('The editor changed before its selection could be restored.');
  input.focus({preventScroll:true});input.setSelectionRange(state.start,state.end,state.direction);
}

export function trackTextInput(input:TextInput,host:TextInputHistoryHost,signal?:AbortSignal):{dispose:()=>void;flush:()=>void;reset:()=>void} {
  const view=input.ownerDocument.defaultView;
  if(!view)throw Error('The text editor has no active window.');
  const controller=new AbortController(),options={capture:true,signal:controller.signal};
  let last=textInputState(input),before:TextEditState|undefined,current:TextEditGroups|undefined;
  let composition:{groups:TextEditGroups;before:TextEditState;finish?:ReturnType<NonNullable<TextInputHistoryHost['capture']>>}|undefined,ending=false;
  const pending=new Map<Event,()=>void>(),unobserve=observeEventEnd(view);
  let timer:ReturnType<typeof setTimeout>|undefined,disposed=false;
  const report=(fn:()=>void)=>{try{fn();}catch(error){host.error(error);}};
  const prepare=(change:TextInputChange)=>{
    host.prepare?.({...change,before:{...change.before},after:{...change.after},changes:change.changes.map(change=>({
      ...change,group:{...change.group,before:{...change.group.before},after:{...change.group.after}}
    }))});
  };
  const flush=()=>{for(const [event,finish]of pending)if(event.eventPhase===Event.NONE)finish();};
  const later=(event:Event,fn:()=>void)=>{
    const finish=()=>{
      pending.delete(event);completions.delete(event);
      if(!pending.size&&timer!==undefined){clearTimeout(timer);timer=undefined;}
      report(fn);
    };
    pending.set(event,finish);completions.set(event,finish);
    // Native event microtasks can run between listeners. Bubble completion, or
    // a task for stopped events, observes the component's completed live write.
    timer??=setTimeout(()=>{timer=undefined;flush();},0);
  };
  const boundary=()=>{
    flush();
    before=undefined;
    if(!composition){current?.boundary();last=textInputState(input);}
  };
  input.addEventListener('beforeinput',()=>report(()=>{
    flush();
    if(composition)return;
    current=host.groups();before=textInputState(input);
  }),options);
  input.addEventListener('input',event=>report(()=>{
    flush();
    if(composition||ending||event instanceof InputEvent&&event.isComposing)return;
    const finish=host.capture?.(),groups=host.groups(),first=before??last,after=textInputState(input);
    const inputType=event instanceof InputEvent&&event.inputType?event.inputType:'insertReplacementText';
    const change={before:first,after,changes:groups.record(first,after,inputType,performance.now()),inputType};
    current=groups;before=undefined;last=after;
    if(finish)later(event,()=>finish(change));
    if(host.prepare)prepare(change);
  }),options);
  input.addEventListener('compositionstart',()=>report(()=>{
    flush();if(composition)return;
    const groups=host.groups(),state=textInputState(input);
    groups.beginComposition(state);current=groups;before=undefined;
    composition={groups,before:state,finish:host.capture?.()};
  }),options);
  input.addEventListener('compositionend',event=>report(()=>{
    if(!composition||ending)return;
    ending=true;
    const active=composition;
    later(event,()=>{
      const active=composition!;
      const after=textInputState(input),change=active.groups.endComposition(after);
      composition=undefined;ending=false;before=undefined;last=after;
      active.finish?.({before:active.before,after,changes:change?[change]:[],inputType:'insertFromComposition'});
    });
    if(host.prepare){
      const after=textInputState(input),snapshot=active.groups.snapshot(after);
      const group=active.before.value!==after.value?snapshot.undo.at(-1):undefined;
      prepare({before:active.before,after,changes:group?[{newGroup:true,group}]:[],inputType:'insertFromComposition'});
    }
  }),options);
  const selection=()=>report(()=>{
    if(composition||input.ownerDocument.activeElement!==input)return;
    const state=textInputState(input);
    if(state.value===last.value&&(state.start!==last.start||state.end!==last.end||state.direction!==last.direction))current?.boundary();
    last=state;
  });
  input.addEventListener('select',selection,options);
  input.addEventListener('selectionchange',selection,options);
  input.addEventListener('keydown',event=>report(()=>{
    flush();
    if(!(event instanceof KeyboardEvent)||event.isComposing||event.keyCode===229)return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key)||(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='a')boundary();
  }),options);
  input.addEventListener('pointerdown',()=>report(boundary),options);
  input.addEventListener('focusin',()=>report(()=>{current=host.groups();boundary();}),options);
  input.addEventListener('focusout',()=>report(boundary),options);
  const dispose=()=>{
    if(disposed)return;
    flush();disposed=true;
    controller.abort();signal?.removeEventListener('abort',dispose);unobserve();
    for(const event of pending.keys())completions.delete(event);
    pending.clear();
    if(timer!==undefined){clearTimeout(timer);timer=undefined;}
    if(composition){
      composition.groups.endComposition(composition.before);composition=undefined;before=undefined;
    }
    current?.boundary();
  };
  const reset=()=>{
    flush();
    if(disposed)throw Error('The text editor is no longer being observed.');
    if(composition||ending)throw Error('Finish the active text composition before restoring this editor.');
    before=undefined;last=textInputState(input);current=host.groups();current.boundary();
  };
  if(signal?.aborted)dispose();else signal?.addEventListener('abort',dispose,{once:true});
  return{dispose,flush,reset};
}
