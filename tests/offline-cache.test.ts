import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {registerOfflineCache} from '../src/offline-cache';

beforeEach(()=>vi.stubGlobal('location',{href:'https://fnt.test/fnt/'}));
afterEach(()=>vi.unstubAllGlobals());

class Worker extends EventTarget{
  state:ServiceWorkerState='installing';
  change(state:ServiceWorkerState){this.state=state;this.dispatchEvent(new Event('statechange'));}
}
class Registration extends EventTarget{
  scope='https://fnt.test/fnt/';
  installing:Worker|null=null;
  waiting:Worker|null=null;
  active:Worker|null=null;
  update=vi.fn();
}

it('monitors a first installation without issuing a second update and reports an installation failure once',async()=>{
  const registration=new Registration(),worker=new Worker(),failed=vi.fn();
  registration.installing=worker;
  const register=vi.fn(async()=>registration);
  await registerOfflineCache({getRegistration:async()=>undefined,register},failed);
  expect(register).toHaveBeenCalledWith('./sw.js',{updateViaCache:'none'});
  expect(failed).not.toHaveBeenCalled();
  worker.change('redundant');worker.change('redundant');
  expect(failed).toHaveBeenCalledOnce();
  expect(failed.mock.calls[0][0].message).toContain('Offline cache installation failed');
  expect(registration.update).not.toHaveBeenCalled();
});

it('accepts activation, but does not hide a first installation that failed before register returned',async()=>{
  const registration=new Registration(),worker=new Worker(),failed=vi.fn();
  registration.installing=worker;
  await registerOfflineCache({getRegistration:async()=>undefined,register:async()=>registration},failed);
  worker.change('activated');worker.change('redundant');
  expect(failed).not.toHaveBeenCalled();
  const missing=new Registration();
  await registerOfflineCache({getRegistration:async()=>undefined,register:async()=>missing},failed);
  expect(failed.mock.calls[0][0].message).toContain('no service worker is available');
});

it('observes a failed update even when it disappears before register returns, preserving the active worker',async()=>{
  const registration=new Registration(),previous=new Worker(),next=new Worker(),failed=vi.fn();
  previous.change('activated');registration.active=previous;
  await registerOfflineCache({
    getRegistration:async()=>registration,
    register:async()=>{
      registration.installing=next;registration.dispatchEvent(new Event('updatefound'));
      next.change('redundant');registration.installing=null;
      return registration;
    },
  },failed);
  expect(failed).toHaveBeenCalledOnce();
  expect(failed.mock.calls[0][0].message).toContain('previous service worker is still active');
  expect(registration.active).toBe(previous);
  expect(registration.update).not.toHaveBeenCalled();
});

it('observes later successful updates and propagates registration errors instead of swallowing them',async()=>{
  const registration=new Registration(),previous=new Worker(),next=new Worker(),failed=vi.fn();
  previous.change('activated');registration.active=previous;
  await registerOfflineCache({getRegistration:async()=>registration,register:async()=>registration},failed);
  registration.installing=next;registration.dispatchEvent(new Event('updatefound'));
  next.change('activated');expect(failed).not.toHaveBeenCalled();
  const unavailable=Error('Worker script returned 503');
  await expect(registerOfflineCache({
    getRegistration:async()=>undefined,register:async()=>{throw unavailable;},
  },failed)).rejects.toBe(unavailable);
});

it('does not report a waiting worker superseded by a successful newer installation as cache failure',async()=>{
  const registration=new Registration(),previous=new Worker(),waiting=new Worker(),next=new Worker(),failed=vi.fn();
  previous.change('activated');waiting.change('installed');
  registration.active=previous;registration.waiting=waiting;
  await registerOfflineCache({
    getRegistration:async()=>registration,
    register:async()=>{
      registration.installing=next;registration.dispatchEvent(new Event('updatefound'));
      next.change('installed');
      registration.installing=null;registration.waiting=next;
      waiting.change('redundant');
      registration.waiting=null;registration.active=next;
      next.change('activated');
      return registration;
    },
  },failed);
  expect(registration.active).toBe(next);
  expect(failed).not.toHaveBeenCalled();
});

it('accepts an installed waiting update without forcing activation or misreporting replacement',async()=>{
  const registration=new Registration(),previous=new Worker(),waiting=new Worker(),failed=vi.fn();
  previous.change('activated');waiting.change('installed');
  registration.active=previous;registration.waiting=waiting;
  await registerOfflineCache({getRegistration:async()=>registration,register:async()=>registration},failed);
  expect(registration.active).toBe(previous);expect(failed).not.toHaveBeenCalled();
  waiting.change('redundant');
  expect(failed).not.toHaveBeenCalled();
});

it('does not monitor an unrelated parent-scope worker when registering the application',async()=>{
  const parent=new Registration(),registration=new Registration(),parentWorker=new Worker(),worker=new Worker(),failed=vi.fn();
  parent.scope='https://fnt.test/';parent.installing=parentWorker;
  worker.change('activated');registration.active=worker;
  await registerOfflineCache({getRegistration:async()=>parent,register:async()=>registration},failed);
  parentWorker.change('redundant');
  expect(failed).not.toHaveBeenCalled();
});

it('does not report a disappearing first installation twice',async()=>{
  const registration=new Registration(),worker=new Worker(),failed=vi.fn();
  registration.installing=worker;
  await registerOfflineCache({
    getRegistration:async()=>registration,
    register:async()=>{worker.change('redundant');registration.installing=null;return registration;},
  },failed);
  expect(failed).toHaveBeenCalledOnce();
});
