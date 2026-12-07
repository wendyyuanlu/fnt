import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import ts from 'typescript';
import {afterEach,describe,expect,it,vi} from 'vitest';

function handler(context:Record<string,unknown>){
  const source=ts.createSourceFile('app.ts',readFileSync(new URL('../src/app.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
  let callback:ts.ArrowFunction|undefined;
  const visit=(node:ts.Node)=>{
    if(ts.isBinaryExpression(node)&&node.left.getText(source)==='update.onclick'&&ts.isArrowFunction(node.right))callback=node.right;
    ts.forEachChild(node,visit);
  };
  visit(source);
  if(!callback)throw Error('Actual website update handler is missing');
  return new Script(ts.transpileModule(`(${callback.getText(source)})`,{
    compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None},
  }).outputText).runInNewContext(context) as ()=>void;
}
function fixture(){
  const context={
    incomingPublicationFailed:false,pausedDraftLogging:undefined,busy:false,
    websiteUpdateRequested:false,privateSyncFlight:undefined as Promise<void>|undefined,
    commitDraft:vi.fn(()=>true),mealPanel:{commit:vi.fn(()=>true)},
    showDraftLoggingRecovery:vi.fn(),flash:vi.fn(),
    navigationSaving:Promise.resolve(),flush:vi.fn(async()=>{}),
    savedGeneration:4,generation:4,pendingPhotoBlobs:new Map(),navigationError:undefined,
    document:{querySelector:vi.fn(()=>null)},root:{inert:false},
    update:{disabled:false,textContent:'Save and update'},privateSyncTimer:undefined,
    schedulePrivateSync:vi.fn(),location:{reload:vi.fn()},setTimeout,clearTimeout,Error,
  };
  return context;
}
afterEach(()=>vi.useRealTimers());
const settle=async()=>{for(let i=0;i<12;i++)await Promise.resolve();};
describe('actual website update controller',()=>{
  it('commits the current editor before waiting for sync and saves locally without a new sync',async()=>{
    const c=fixture();let release!:()=>void;
    c.privateSyncFlight=new Promise(resolve=>{release=resolve;});
    const run=handler(c);run();run();
    expect(c.commitDraft).toHaveBeenCalledTimes(1);
    expect(c.update.disabled).toBe(true);
    expect(c.update.textContent).toContain('Waiting');
    expect(c.websiteUpdateRequested).toBe(true);
    expect(c.location.reload).not.toHaveBeenCalled();
    c.privateSyncFlight=undefined;release();await settle();
    expect(c.flush).toHaveBeenCalledTimes(1);
    expect(c.location.reload).toHaveBeenCalledTimes(1);
    expect(c.root.inert).toBe(false);
    expect(c.websiteUpdateRequested).toBe(false);
  });
  it('does not reload if incoming publication pauses while the existing sync settles',async()=>{
    const c=fixture();let release!:()=>void;
    c.privateSyncFlight=new Promise(resolve=>{release=resolve;});
    handler(c)();
    c.incomingPublicationFailed=true;c.privateSyncFlight=undefined;release();await settle();
    expect(c.location.reload).not.toHaveBeenCalled();
    expect(c.root.inert).toBe(true);
    expect(c.update.disabled).toBe(false);
  });
  it('does not reload when local saving fails, and restores the update control',async()=>{
    const c=fixture();c.flush.mockRejectedValue(Error('Invented storage full'));
    handler(c)();await settle();
    expect(c.flash).toHaveBeenCalledWith(expect.objectContaining({message:'Invented storage full'}));
    expect(c.location.reload).not.toHaveBeenCalled();
    expect(c.root.inert).toBe(false);
    expect(c.websiteUpdateRequested).toBe(false);
  });
  it('bounds waiting without cancelling or forgetting the active transfer',async()=>{
    vi.useFakeTimers();
    const c=fixture();c.setTimeout=setTimeout;c.clearTimeout=clearTimeout;
    const flight=new Promise<void>(()=>{});c.privateSyncFlight=flight;
    handler(c)();await vi.advanceTimersByTimeAsync(120000);await settle();
    expect(c.privateSyncFlight).toBe(flight);
    expect(c.location.reload).not.toHaveBeenCalled();
    expect(c.flash).toHaveBeenCalledWith(expect.objectContaining({message:expect.stringContaining('no update was started')}));
    expect(c.update.disabled).toBe(false);
  });
});
