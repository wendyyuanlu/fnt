import 'fake-indexeddb/auto';
import {describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {backupFilename,bindBackupDeviceName} from '../src/backup-filename';
import {mountDeviceName} from '../src/device-identity';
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
function deferred<T>(){
  let resolve!:(value:T)=>void,reject!:(cause:unknown)=>void;
  const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});
  return{promise,resolve,reject};
}
const settle=async()=>{await Promise.resolve();await Promise.resolve();};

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
describe('Actual backup commands delegate to the shared non-blocking downloader',()=>{
  it('passes the checkpoint time and original archive identity unchanged, without any local-save dependency',async()=>{
    const host={},shared=vi.fn(),flash=vi.fn(),date=new Date(2026,10,20,7,8,9),archive=new Blob(['Original retained archive']);
    const run=controller('downloadNamedBackup',{openNamedBackupDownload:shared,fullBackupHost:()=>host,flash});
    run(archive,date,'Download full recovery archive');
    expect(shared).toHaveBeenCalledOnce();expect(shared.mock.calls[0][0]).toBe(host);
    expect(shared.mock.calls[0][2]).toEqual({capturedAt:date,title:'Download full recovery archive',existing:true});
    expect((await shared.mock.calls[0][1]()).data).toBe(archive);expect(flash).not.toHaveBeenCalled();
  });
  it('rejects invalid checkpoint times before opening a downloader',()=>{
    const shared=vi.fn(),flash=vi.fn(),run=controller('downloadNamedBackup',{openNamedBackupDownload:shared,fullBackupHost:vi.fn(),flash});
    run('Original archive',new Date('invalid'));
    expect(flash).toHaveBeenCalled();expect(shared).not.toHaveBeenCalled();
  });
  it('opens the emergency downloader before archive creation and explicitly passes workbook-only consent',async()=>{
    const data=new TextEncoder().encode('Exact prepared archive'),capture=vi.fn(async()=>({data,missingPhotos:['missing-photo']})),shared=vi.fn();
    const run=controller('exportBackup',{fullBackupHost:()=>({capture}),openNamedBackupDownload:shared,TextDecoder});
    await run();expect(capture).not.toHaveBeenCalled();
    const source=shared.mock.calls[0][1];
    expect(await source(true)).toEqual({data:'Exact prepared archive',warning:expect.stringContaining('1 photo originals are not included')});
    expect(capture).toHaveBeenCalledWith(true,true);
  });
});
describe('Emergency device names never gate transfer',()=>{
  it('uses the entered name without waiting for a stuck preference read or write',async()=>{
    const input=new NameInput();input.value='Phone';
    const write=vi.fn(()=>new Promise<void>(()=>{})),store={comparisonDeviceName:()=>new Promise<string|undefined>(()=>{}),rememberComparisonDeviceName:write};
    const save=mountDeviceName(store,input as unknown as HTMLInputElement,vi.fn(),false);
    await expect(save()).resolves.toBe('Phone');expect(write).toHaveBeenCalledWith('Phone');
  });
  it('reports preference failures but does not prevent transfer or invalidate a valid name',async()=>{
    const input=new NameInput();input.value='Phone';const failures:unknown[]=[];
    const store={comparisonDeviceName:async()=>{throw Error('Read failed');},rememberComparisonDeviceName:async()=>{throw Error('Write failed');}};
    const save=mountDeviceName(store,input as unknown as HTMLInputElement,cause=>failures.push(cause),false);
    await expect(save()).resolves.toBe('Phone');await settle();
    expect(failures.map(cause=>String(cause))).toEqual(expect.arrayContaining(['Error: Read failed','Error: Write failed']));
    expect(input.checkValidity()).toBe(true);
  });
  it('does not replace a typed or deliberately cleared name with a late stored value',async()=>{
    const read=deferred<string|undefined>(),input=new NameInput(),store={comparisonDeviceName:()=>read.promise,rememberComparisonDeviceName:async()=>{}};
    mountDeviceName(store,input as unknown as HTMLInputElement,vi.fn(),false);
    input.value='Typed phone';input.oninput();input.value='';input.oninput();read.resolve('Old desktop');await settle();
    expect(input.value).toBe('');
  });
  it('remembers a valid name edit across cancel and Store reopen without requiring submit',async()=>{
    const name='fnt-backup-name-'+crypto.randomUUID(),first=await Store.open(name);let reopened:Store|undefined;
    try{
      const input=new NameInput();
      mountDeviceName(first,input as unknown as HTMLInputElement,vi.fn(),false);
      input.value='Remember on cancel';input.oninput();
      expect(await first.comparisonDeviceName()).toBe('Remember on cancel');first.close();reopened=await Store.open(name);
      expect(await reopened.comparisonDeviceName()).toBe('Remember on cancel');
    }finally{first.close();reopened?.close();await request(indexedDB.deleteDatabase(name));}
  });
});
describe('Existing shared device-name binder regressions',()=>{
  function binding(read:Promise<string|undefined>=Promise.resolve(undefined)){
    const input=new NameInput(),names:string[]=[],errors:unknown[]=[],writes:ReturnType<typeof deferred<void>>[]=[];let open=true;
    const store={comparisonDeviceName:()=>read,rememberComparisonDeviceName:()=>{const write=deferred<void>();writes.push(write);return write.promise;}};
    const ready=bindBackupDeviceName(input,store,name=>names.push(name),error=>errors.push(error),()=>open);
    return{input,names,errors,writes,ready,close:()=>{open=false;},edit:(name:string)=>{input.value=name;input.oninput();}};
  }
  it('ignores old read/write failures after a newer valid name succeeds',async()=>{
    const read=deferred<string|undefined>(),field=binding(read.promise);
    field.edit('Old name');field.edit('New name');field.writes[1].resolve();await settle();
    field.writes[0].reject(Error('Old write failed'));read.reject(Error('Old read failed'));await field.ready;await settle();
    expect(field.names.at(-1)).toBe('New name');expect(field.input.value).toBe('New name');expect(field.errors).toEqual([]);
  });
  it('ignores a pending write failure after its dialog closes but remains connected',async()=>{
    const field=binding();await field.ready;field.edit('Pixel Chrome');field.close();field.writes[0].reject(Error('Late write failed'));await settle();
    expect(field.input.isConnected).toBe(true);expect(field.errors).toEqual([]);
  });
  it('surfaces the current failure without invalidating a valid name, and allows same-name retry',async()=>{
    const field=binding();await field.ready;field.edit('Pixel Chrome');
    const failure=Error('Device preference could not be saved');field.writes[0].reject(failure);await settle();
    expect(field.errors).toEqual([failure]);expect(field.input.validity).toBe('');
    field.edit('Pixel Chrome');field.writes[1].resolve();await settle();expect(field.names.at(-1)).toBe('Pixel Chrome');
  });
  it('leaves persistence failures during submit to the submit operation',async()=>{
    const field=binding();await field.ready;field.edit('Pixel Chrome');field.input.disabled=true;field.writes[0].reject(Error('Superseded by submit'));await settle();
    expect(field.errors).toEqual([]);
  });
});
