import {afterEach,describe,expect,it,vi} from 'vitest';
import {openPrivateWorkbook,type PrivateWorkbookAction} from '../src/private-workbook-ui';

class Control{
  value='';name='';textContent='';hidden=false;disabled=false;required=false;readOnly=false;placeholder='';
  listeners=new Map<string,(()=>void)[]>();
  classList={add:()=>{}};
  parentElement={firstChild:{textContent:''}};
  onclick:(()=>void)|undefined;
  addEventListener(name:string,listener:()=>void):void{
    this.listeners.set(name,[...(this.listeners.get(name)??[]),listener]);
  }
  emit(name:string):void{for(const listener of this.listeners.get(name)??[])listener();}
  after():void{}
  before():void{}
  insertAdjacentHTML():void{}
}
function setup(options:{mode?:PrivateWorkbookAction}={mode:'replace-local'}){
  const config={owner:'invented',repo:'private',branch:'main',path:'fnt-data.json'};
  const fields=new Map(['owner','repo','branch','path','token'].map(name=>{const field=new Control();field.name=name;return[name,field];}));
  const selectors=new Map<string,Control>();
  for(const name of ['inspect','open-locally','cancel','preview','status','error'])selectors.set(`[data-private-${name}]`,new Control());
  selectors.set('[data-inspect]',new Control());selectors.set('[data-open-locally]',new Control());selectors.set('[data-cancel]',new Control());
  selectors.set('.muted',new Control());
  const form=Object.assign(new Control(),{
    elements:{namedItem:(name:string)=>fields.get(name)},
    querySelector:(selector:string)=>selectors.get(selector),
    querySelectorAll:()=>[...fields.values()],
    reportValidity:()=>true,
    onsubmit:undefined as ((event:Event)=>Promise<void>)|undefined,
  });
  const close=new Control(),dialog=Object.assign(new Control(),{
    open:true,
    querySelector:(selector:string)=>selector==='[data-private-open-form]'?form:close,
    close:()=>{dialog.open=false;dialog.emit('close');},
  });
  vi.stubGlobal('document',{createElement:()=>Object.assign(new Control(),{className:'',dataset:{}})});
  let release:()=>void=()=>{throw Error('Read was not started');};
  const waiting=new Promise<void>(resolve=>{release=resolve;});
  const inspect=vi.fn(async(destination:typeof config,_token:string)=>{
    if(inspect.mock.calls.length===1)await waiting;
    return{config:destination,sha:'a'.repeat(40),book:{title:'Invented only'}};
  });
  const initialize=vi.fn(async()=>{}),opened=vi.fn();
  let html='';
  openPrivateWorkbook({
    mode:options.mode,config,
    canonical:options.mode==='migrate-canonical'?{path:'fnt-data.json',inspect:async()=>undefined}:undefined,
    dialog:(_title,rendered,mount)=>{html=rendered;mount(dialog as unknown as HTMLDialogElement);return dialog as unknown as HTMLDialogElement;},
    ensureReady:async()=>{},inspect,initialize,opened,
  });
  fields.get('token')!.value='invented-token';form.emit('input');
  return{fields,form,dialog,inspect,initialize,opened,release,html,status:selectors.get('[data-private-status]')!};
}
afterEach(()=>vi.unstubAllGlobals());

describe('private workbook source input identity',()=>{
  it.each([
    {mode:'replace-local' as const,scope:'read/write'},
    {mode:'replace-remote' as const,scope:'read/write'},
    {mode:'migrate-canonical' as const,scope:'read/write'},
    {mode:undefined,scope:'read'},
  ])('requests Contents $scope for mode $mode',({mode,scope})=>{
    const ui=setup({mode});
    expect(ui.html).toContain(`<label>Fine-grained token: Contents ${scope}, only this data repository<input name="token"`);
  });
  it.each(['blank-token-event','trim-equivalent'] as const)('does not reject an in-flight read for %s input',async kind=>{
    const ui=setup(),submitted=ui.form.onsubmit!(new Event('submit'));
    await vi.waitFor(()=>expect(ui.inspect).toHaveBeenCalledTimes(1));
    if(kind==='trim-equivalent')ui.fields.get('owner')!.value=' invented ';
    ui.form.emit('input');
    ui.release();await submitted;
    expect(ui.initialize).toHaveBeenCalledTimes(1);
    expect(ui.inspect).toHaveBeenCalledTimes(2);
    expect(ui.opened).toHaveBeenCalledTimes(1);expect(ui.dialog.open).toBe(false);
  });
  it.each(['path','token'] as const)('still invalidates an in-flight read when %s really changes',async field=>{
    const ui=setup(),submitted=ui.form.onsubmit!(new Event('submit'));
    await vi.waitFor(()=>expect(ui.inspect).toHaveBeenCalledTimes(1));
    ui.fields.get(field)!.value=field==='path'?'other.json':'different-token';ui.form.emit('input');
    ui.release();await submitted;
    expect(ui.initialize).not.toHaveBeenCalled();expect(ui.inspect).toHaveBeenCalledTimes(1);
    expect(ui.dialog.open).toBe(true);expect(ui.status.textContent).toContain('Source changed');
  });
});
