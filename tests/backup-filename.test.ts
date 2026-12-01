import 'fake-indexeddb/auto';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {backupFilename,bindBackupDeviceName} from '../src/backup-filename';
import {comparisonDeviceName} from '../src/github-snapshots';
import {Store,request} from '../src/storage';

const app=ts.createSourceFile('app.ts',readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
function controller(name:string,environment:Record<string,unknown>){
  const node=app.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text===name);
  if(!node)throw Error('Missing actual app command '+name);
  const code=ts.transpileModule(node.getText(app),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  return new Function(...Object.keys(environment),code+'\nreturn '+name+';')(...Object.values(environment));
}
class NameInput extends EventTarget{
  value='This device';disabled=false;isConnected=true;validity='';
  setCustomValidity=vi.fn((value:string)=>{this.validity=value;});
  checkValidity=()=>!this.validity&&!!this.value;
  reportValidity=()=>this.checkValidity();
  focus=vi.fn();
  oninput=()=>{this.dispatchEvent(new Event('input'));};
}
function harness(deviceStore?:Pick<Store,'comparisonDeviceName'|'rememberComparisonDeviceName'>){
  const input=new NameInput();
  const button={disabled:false,textContent:''},filename={textContent:''},failure={hidden:true,textContent:''},form={onsubmit:undefined as ((event:{preventDefault:()=>void})=>Promise<void>)|undefined};
  const closeButton={onclick:undefined as (()=>void)|undefined},events:Record<string,(event:{preventDefault:()=>void})=>void>={};
  const controls:Record<string,unknown>={'#backup-device':input,'#backup-download':button,'#backup-filename':filename,'#backup-name-error':failure,'#named-backup':form,'#snapshot-device':input,'#snapshot-upload':button,'#snapshot-upload-error':failure,'#snapshot-upload-status':{textContent:''},form,'.close':closeButton};
  const surface={open:true,isConnected:true,querySelector:(selector:string)=>controls[selector],addEventListener:(name:string,handler:(event:{preventDefault:()=>void})=>void)=>{events[name]=handler;},close:()=>{surface.open=false;surface.isConnected=false;input.isConnected=false;}};
  const store=deviceStore??{comparisonDeviceName:vi.fn(async()=> 'Remembered desktop'),rememberComparisonDeviceName:vi.fn(async(_name:string)=>{})};
  const download=vi.fn(),flash=vi.fn(),dialog=vi.fn((_title:string,_html:string,mount?:((surface:unknown)=>void))=>{mount?.(surface);return surface;});
  const environment={store,download,flash,dialog,comparisonDeviceName,backupFilename,bindBackupDeviceName,esc:(value:string)=>value};
  const run=controller('downloadNamedBackup',environment) as (data:string|Blob,date:Date)=>void;
  const runUpload=controller('openSnapshotUpload',environment) as (back:()=>void)=>void;
  return{input,button,filename,failure,form,events,surface,download,flash,dialog,store,run,runUpload,submit:()=>form.onsubmit!({preventDefault:vi.fn()})};
}

afterEach(()=>vi.useRealTimers());

describe('Backup filenames',()=>{
  it('uses the requested device slug and local 24-hour capture time',()=>{
    expect(backupFilename('Pixel Chrome',new Date(2026,10,28,14,13,40))).toBe('pixel-chrome_26-11-28_14-13-40.fnt.json');
    expect(backupFilename(' Phone / Chrome ',new Date(2026,0,2,0,4,5))).toBe('phone-chrome_26-01-02_00-04-05.fnt.json');
  });
  it('retains the selected capture time and filesystem-safe fallback for valid non-Latin device names',()=>{
    const captured=new Date(2026,10,28,23,59,58);
    expect(backupFilename('\u684c\u9762',captured)).toBe('this-device_26-11-28_23-59-58.fnt.json');
    expect(captured.getTime()).toBe(new Date(2026,10,28,23,59,58).getTime());
  });
  it.each(['','   ','Phone\nChrome','x'.repeat(65)])('rejects invalid remembered names rather than inventing a filename',device=>{
    expect(()=>backupFilename(device,new Date(2026,10,28))).toThrow('Enter a device name');
  });
  it('rejects invalid capture dates rather than using download time',()=>{
    expect(()=>backupFilename('Phone',new Date('invalid'))).toThrow('capture time is invalid');
  });
});

describe('Actual backup download commands with controlled dialog hosts',()=>{
  it('uses the existing shared device setting across Store reopen and preserves Blob identity',async()=>{
    const name='fnt-backup-name-'+crypto.randomUUID(),first=await Store.open(name);
    let second:Store|undefined;
    try{
      await first.rememberComparisonDeviceName('Remembered desktop');
      const h=harness(first),data=new Blob(['synthetic original archive']),captured=new Date(2026,10,28,14,13,40);
      h.run(data,captured);await Promise.resolve();await new Promise(resolve=>setTimeout(resolve,0));
      h.input.value='Phone Chrome';h.input.oninput!();await h.submit();
      expect(h.download).toHaveBeenCalledWith('phone-chrome_26-11-28_14-13-40.fnt.json',data);
      expect(h.download.mock.calls[0][1]).toBe(data);
      first.close();second=await Store.open(name);
      expect(await second.comparisonDeviceName()).toBe('Phone Chrome');
    }finally{first.close();second?.close();await request(indexedDB.deleteDatabase(name));}
  });
  it('does not overwrite typed or deliberately cleared device names with a delayed stored value',async()=>{
    let resolveName!:(name:string)=>void;
    const remembered=new Promise<string>(resolve=>{resolveName=resolve;});
    const h=harness({comparisonDeviceName:()=>remembered,rememberComparisonDeviceName:vi.fn(async()=>{})});
    h.run('original archive',new Date(2026,10,28));
    h.input.value='New phone';h.input.oninput!();h.input.value='';h.input.oninput!();
    resolveName('Old desktop');await Promise.resolve();
    expect(h.input.value).toBe('');
    await h.submit();
    expect(h.failure.hidden).toBe(false);expect(h.download).not.toHaveBeenCalled();
  });
  it('reports preference-write failure without blocking the independent archive download',async()=>{
    const h=harness({comparisonDeviceName:async()=>undefined,rememberComparisonDeviceName:async()=>{throw Error('Synthetic preference write refused');}});
    h.run('unchanged archive bytes',new Date(2026,10,28,14,13,40));h.input.value='Phone';h.input.oninput!();
    await h.submit();
    expect(h.flash.mock.calls.some(([message])=>String(message).includes('could not be remembered'))).toBe(true);
    expect(h.download).toHaveBeenCalledWith('phone_26-11-28_14-13-40.fnt.json','unchanged archive bytes');
  });
  it('shows a current remembered-name read failure and allows a valid correction and download',async()=>{
    const h=harness({comparisonDeviceName:async()=>{throw Error('Synthetic remembered name is damaged');},rememberComparisonDeviceName:vi.fn(async()=>{})});
    h.run('unchanged archive',new Date(2026,10,28,14,13,40));
    await Promise.resolve();await Promise.resolve();
    expect(h.failure.hidden).toBe(false);expect(h.failure.textContent).toBe('Synthetic remembered name is damaged');
    h.input.value='Typed phone';h.input.oninput();
    expect(h.input.value).toBe('Typed phone');
    await h.submit();
    expect(h.download).toHaveBeenCalledWith('typed-phone_26-11-28_14-13-40.fnt.json','unchanged archive');
  });
  it('prevents duplicate downloads while the shared preference write is pending',async()=>{
    let finish!:()=>void;
    const remembered=new Promise<void>(resolve=>{finish=resolve;});
    const save=vi.fn(()=>remembered),h=harness({comparisonDeviceName:async()=>undefined,rememberComparisonDeviceName:save});
    h.run('original',new Date(2026,10,28));h.input.value='Phone';h.input.oninput!();
    const pending=h.submit();await h.submit();
    expect(save).toHaveBeenCalledTimes(2);expect(h.download).not.toHaveBeenCalled();
    finish();await pending;expect(h.download).toHaveBeenCalledTimes(1);
  });
  it('does not download after a pending dialog closes but remains connected',async()=>{
    let finish!:()=>void;
    const pendingWrite=new Promise<void>(resolve=>{finish=resolve;});
    const h=harness({comparisonDeviceName:async()=>undefined,rememberComparisonDeviceName:()=>pendingWrite});
    h.run('original archive',new Date(2026,10,28));h.input.value='Phone';h.input.oninput();
    const pending=h.submit();h.surface.open=false;
    expect(h.surface.isConnected).toBe(true);
    finish();await pending;expect(h.download).not.toHaveBeenCalled();
  });
  it.each(['backup','upload'] as const)('remembers a valid %s name edit without submitting, across cancel and Store reopen',async(kind)=>{
    const name='fnt-backup-cancel-name-'+crypto.randomUUID(),first=await Store.open(name);
    let second:Store|undefined;
    try{
      const h=harness(first);
      if(kind==='backup')h.run('original archive',new Date(2026,10,28));else h.runUpload(()=>{});
      h.input.value='Remember on cancel';h.input.oninput();h.surface.close();
      expect(await first.comparisonDeviceName()).toBe('Remember on cancel');
      first.close();second=await Store.open(name);
      expect(await second.comparisonDeviceName()).toBe('Remember on cancel');
      expect(h.download).not.toHaveBeenCalled();
    }finally{first.close();second?.close();await request(indexedDB.deleteDatabase(name));}
  });
  it('rejects invalid checkpoint times before opening a name dialog or downloading',()=>{
    const h=harness();h.run('original',new Date('invalid'));
    expect(h.flash).toHaveBeenCalled();expect(h.dialog).not.toHaveBeenCalled();expect(h.download).not.toHaveBeenCalled();
  });
  it('captures full-backup time once before asynchronous capture and missing-photo confirmation',async()=>{
    vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date(2026,10,28,14,13,40));
    let finish!:(value:unknown)=>void,confirm!:()=>void;
    const backup={state:{pending:[]},missingPhotos:['synthetic-photo']},downloadBackup=vi.fn(),stringifyArchive=vi.fn(()=> 'exact synthetic archive');
    const run=controller('exportBackup',{flush:async()=>{},store:{backup:()=>new Promise(resolve=>{finish=resolve;})},state:{},clone:structuredClone,book:{id:'synthetic'},pendingPhotoBlobs:new Map(),savedGeneration:0,generation:0,uid:vi.fn(),downloadNamedBackup:downloadBackup,stringifyArchive,flash:vi.fn(),dialog:(_title:string,_html:string,bind:(surface:unknown)=>void)=>{
      const button={onclick:undefined as (()=>void)|undefined};bind({querySelector:()=>button,close:vi.fn()});confirm=()=>button.onclick!();
    }}) as ()=>Promise<void>;
    const pending=run();await Promise.resolve();
    vi.setSystemTime(new Date(2026,10,29,1,2,3));finish(backup);await pending;
    expect(downloadBackup).not.toHaveBeenCalled();confirm();
    expect(stringifyArchive).toHaveBeenCalledWith(backup);
    expect(downloadBackup).toHaveBeenCalledWith('exact synthetic archive',new Date(2026,10,28,14,13,40),'Download incomplete backup');
  });
  it('passes the checkpoint original time and unmodified archive Blob to the shared downloader',async()=>{
    const archive=new Blob(['retained synthetic archive']),time=new Date(2026,10,20,7,8,9).toISOString();
    const button={dataset:{recoveryBackup:'0'},onclick:undefined as (()=>void)|undefined},downloadBackup=vi.fn();
    const run=controller('openHistory',{store:{history:async()=>[{label:'Synthetic checkpoint',time,backup:archive}]},esc:(value:string)=>value,downloadNamedBackup:downloadBackup,flash:vi.fn(),dialog:(_title:string,_html:string,bind:(surface:unknown)=>void)=>bind({querySelectorAll:(selector:string)=>selector==='[data-recovery-backup]'?[button]:[]})}) as ()=>Promise<void>;
    await run();button.onclick!();
    expect(downloadBackup).toHaveBeenCalledWith(archive,new Date(time),'Download full recovery archive');
    expect(downloadBackup.mock.calls[0][0]).toBe(archive);
  });

  function deferred<T>(){
    let resolve!:(value:T)=>void,reject!:(cause:unknown)=>void;
    const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});
    return{promise,resolve,reject};
  }
  function binding(read:Promise<string|undefined>=Promise.resolve(undefined)){
    const input=new NameInput(),names:string[]=[],errors:unknown[]=[],writes:ReturnType<typeof deferred<void>>[]=[];
    let open=true;
    const store={comparisonDeviceName:()=>read,rememberComparisonDeviceName:()=>{const write=deferred<void>();writes.push(write);return write.promise;}};
    const ready=bindBackupDeviceName(input,store,name=>names.push(name),error=>errors.push(error),()=>open);
    return{input,names,errors,writes,ready,close:()=>{open=false;},edit:(name:string)=>{input.value=name;input.oninput();}};
  }
  const settle=async()=>{await Promise.resolve();await Promise.resolve();};

  describe('Existing shared device-name binder regressions',()=>{
    it('ignores old read/write failures after a newer valid name succeeds',async()=>{
      const read=deferred<string|undefined>(),field=binding(read.promise);
      field.edit('Old name');field.edit('New name');field.writes[1].resolve();await settle();
      field.writes[0].reject(Error('Old write failed'));read.reject(Error('Old read failed'));
      await field.ready;await settle();
      expect(field.names.at(-1)).toBe('New name');expect(field.input.value).toBe('New name');expect(field.errors).toEqual([]);
    });
    it('ignores a pending write failure after its dialog closes but remains connected',async()=>{
      const field=binding();await field.ready;field.edit('Pixel Chrome');field.close();
      field.writes[0].reject(Error('Late write failed'));await settle();
      expect(field.input.isConnected).toBe(true);expect(field.errors).toEqual([]);
    });
    it('surfaces the current failure without invalidating a valid name, and allows same-name retry',async()=>{
      const field=binding();await field.ready;field.edit('Pixel Chrome');
      const failure=Error('Device preference could not be saved');field.writes[0].reject(failure);await settle();
      expect(field.errors).toEqual([failure]);expect(field.input.validity).toBe('');
      field.edit('Pixel Chrome');field.writes[1].resolve();await settle();
      expect(field.names.at(-1)).toBe('Pixel Chrome');
    });
    it('leaves persistence failures during submit to the submit operation',async()=>{
      const field=binding();await field.ready;field.edit('Pixel Chrome');field.input.disabled=true;
      field.writes[0].reject(Error('Superseded by submit'));await settle();
      expect(field.errors).toEqual([]);
    });
  });
});
