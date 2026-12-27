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
function setup(options:{mode?:PrivateWorkbookAction;metadata?:boolean;changed?:boolean;metadataError?:boolean}={mode:'replace-local'}){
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
    return{config:destination,sha:(options.changed&&inspect.mock.calls.length>1?'b':'a').repeat(40),book:{title:'Invented only'}};
  });
  const initialize=vi.fn(async(_source:object,_token:string,_action?:PrivateWorkbookAction,_legacy?:object,_progress?:(message:string)=>void)=>{}),opened=vi.fn();
  const inspectRevision=vi.fn(async(destination:typeof config,_token:string)=>{
    if(options.metadataError)throw Error('Invented revision request failed');
    return{config:destination,sha:(options.changed?'b':'a').repeat(40)};
  });
  let html='';
  openPrivateWorkbook({
    mode:options.mode,config,
    canonical:options.mode==='migrate-canonical'?{path:'fnt-data.json',inspect:async()=>undefined}:undefined,
    dialog:(_title,rendered,mount)=>{html=rendered;mount(dialog as unknown as HTMLDialogElement);return dialog as unknown as HTMLDialogElement;},
    ensureReady:async()=>{},inspect,inspectRevision:options.metadata?inspectRevision:undefined,initialize,opened,
  });
  fields.get('token')!.value='invented-token';form.emit('input');
  return{fields,form,dialog,inspect,inspectRevision,initialize,opened,release,html,status:selectors.get('[data-private-status]')!};
}
afterEach(()=>vi.unstubAllGlobals());

describe('private workbook source input identity',()=>{
  it('shows live phases in the existing status element and ignores callbacks after completion',async()=>{
    const ui=setup({mode:'replace-remote',metadata:true});
    let finish!:()=>void,progress!:(message:string)=>void;
    ui.initialize.mockImplementation(async(_source,_token,_action,_legacy,report)=>{
      progress=report!;await new Promise<void>(resolve=>{finish=resolve;});
    });
    const submitted=ui.form.onsubmit!(new Event('submit'));
    ui.release();await vi.waitFor(()=>expect(ui.initialize).toHaveBeenCalledTimes(1));
    for(const phase of ['Preserving the displaced GitHub copy...','Writing replacement to GitHub...','Verifying GitHub acknowledgement...']){
      progress(phase);expect(ui.status.textContent).toBe(phase);
    }
    finish();await submitted;expect(ui.dialog.open).toBe(false);
    const terminal=ui.status.textContent;progress('Late callback');expect(ui.status.textContent).toBe(terminal);
  });
  it('preserves terminal failure text against a late phase callback',async()=>{
    const ui=setup({mode:'replace-remote',metadata:true});
    let progress!:(message:string)=>void;
    ui.initialize.mockImplementation(async(_source,_token,_action,_legacy,report)=>{
      progress=report!;progress('Preserving the displaced GitHub copy...');throw Error('Invented failed backup');
    });
    const submitted=ui.form.onsubmit!(new Event('submit'));ui.release();await submitted;
    expect(ui.status.textContent).toContain('Replacement needs attention');
    const terminal=ui.status.textContent;progress('Writing replacement to GitHub...');expect(ui.status.textContent).toBe(terminal);
    expect(ui.opened).not.toHaveBeenCalled();
  });
  it('ignores callbacks when the dialog is closed during initialization',async()=>{
    const ui=setup({mode:'replace-remote',metadata:true});
    let finish!:()=>void,progress!:(message:string)=>void;
    ui.initialize.mockImplementation(async(_source,_token,_action,_legacy,report)=>{
      progress=report!;await new Promise<void>(resolve=>{finish=resolve;});
    });
    const submitted=ui.form.onsubmit!(new Event('submit'));ui.release();
    await vi.waitFor(()=>expect(ui.initialize).toHaveBeenCalledTimes(1));ui.dialog.close();
    const terminal=ui.status.textContent;progress('Late closed-dialog callback');expect(ui.status.textContent).toBe(terminal);
    finish();await submitted;
  });
  it.each(['replace-local','replace-remote'] as const)('%s rechecks identity without decoding the same workbook twice',async mode=>{
    const ui=setup({mode,metadata:true}),submitted=ui.form.onsubmit!(new Event('submit'));
    await vi.waitFor(()=>expect(ui.inspect).toHaveBeenCalledTimes(1));
    ui.release();await submitted;
    expect(ui.inspect).toHaveBeenCalledTimes(1);expect(ui.inspectRevision).toHaveBeenCalledTimes(1);
    expect(ui.initialize).toHaveBeenCalledTimes(1);expect(ui.dialog.open).toBe(false);
  });
  it('refreshes a changed revision as a full preview without applying either copy',async()=>{
    const ui=setup({mode:'replace-local',metadata:true,changed:true}),submitted=ui.form.onsubmit!(new Event('submit'));
    await vi.waitFor(()=>expect(ui.inspect).toHaveBeenCalledTimes(1));
    ui.release();await submitted;
    expect(ui.inspect).toHaveBeenCalledTimes(2);expect(ui.inspectRevision).toHaveBeenCalledTimes(1);
    expect(ui.initialize).not.toHaveBeenCalled();expect(ui.status.textContent).toContain('GitHub changed');
  });
  it('does not apply when revision-only verification fails',async()=>{
    const ui=setup({mode:'replace-remote',metadata:true,metadataError:true}),submitted=ui.form.onsubmit!(new Event('submit'));
    await vi.waitFor(()=>expect(ui.inspect).toHaveBeenCalledTimes(1));
    ui.release();await submitted;
    expect(ui.initialize).not.toHaveBeenCalled();expect(ui.status.textContent).toContain('Check GitHub before retrying');
  });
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
