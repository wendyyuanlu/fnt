import {afterEach,beforeEach,expect,it,vi,type Mock} from 'vitest';
import {mountStartupLoadingWorker} from '../src/startup-loading-worker';

interface Deferred<T>{promise:Promise<T>;resolve:(value:T)=>void;reject:(reason:unknown)=>void}
interface Player{
  options:{data?:unknown;src?:unknown;autoplay?:boolean};
  creation:Deferred<void>;
  listeners:Map<string,(reason:unknown)=>void>;
  setCanvas:Mock<(canvas:HTMLCanvasElement)=>Promise<void>>;
  destroy:Mock<()=>Promise<void>>;
  play:Mock<()=>Promise<void>>;
  stop:Mock<()=>Promise<void>>;
}
const doubles=vi.hoisted(()=>{
  const instances:Player[]=[];
  function deferred<T>():Deferred<T>{
    let resolve!:(value:T)=>void,reject!:(reason:unknown)=>void;
    const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});
    return{promise,resolve,reject};
  }
  return{instances,deferred};
});
vi.mock('@lottiefiles/dotlottie-web',()=>({
  DotLottieWorker:class{
    static setWorkerUrl(){}
    static setWasmUrl(){}
    creation=doubles.deferred<void>();
    listeners=new Map<string,(reason:unknown)=>void>();
    setCanvas=vi.fn(async()=>this.creation.promise);
    destroy=vi.fn(async()=>{});
    play=vi.fn(async()=>{});
    stop=vi.fn(async()=>{});
    constructor(public options:Player['options']){doubles.instances.push(this);}
    addEventListener(name:string,listener:(reason:unknown)=>void){this.listeners.set(name,listener);}
  },
}));
vi.mock('@lottiefiles/dotlottie-web/dotlottie.worker.js?url',()=>({default:'fixture-worker.js'}));
vi.mock('@lottiefiles/dotlottie-web/dotlottie-player.wasm?url',()=>({default:'fixture-player.wasm'}));

beforeEach(()=>{
  doubles.instances.length=0;
  vi.stubGlobal('window',{devicePixelRatio:2});
});
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});
const settle=async()=>{for(let turn=0;turn<8;turn++)await Promise.resolve();};
function fixture(){
  const response=doubles.deferred<Response>(),body=doubles.deferred<string>(),events=new EventTarget();
  const fetch=vi.fn(()=>response.promise),failed=vi.fn();
  let reduced=false;
  const motion:MediaQueryList={
    get matches(){return reduced;},media:'(prefers-reduced-motion: reduce)',onchange:null,
    addListener:vi.fn(),removeListener:vi.fn(),
    addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),
    dispatchEvent:events.dispatchEvent.bind(events),
  };
  vi.stubGlobal('fetch',fetch);
  const stop=mountStartupLoadingWorker({} as HTMLCanvasElement,motion,failed);
  const provide=async()=>{
    response.resolve(new Response('{"v":"fixture"}'));await settle();
  };
  return{response,body,failed,fetch,stop,provide,reduce:(value:boolean)=>{reduced=value;events.dispatchEvent(new Event('change'));}};
}

it('does not construct a worker when disposal wins a deferred response',async()=>{
  const f=fixture();f.stop();await f.provide();
  expect(f.fetch).toHaveBeenCalledOnce();expect(doubles.instances).toHaveLength(0);expect(f.failed).not.toHaveBeenCalled();
});

it('does not construct a worker when disposal wins a deferred body read',async()=>{
  const f=fixture(),response=new Response();
  vi.spyOn(response,'text').mockReturnValue(f.body.promise);
  f.response.resolve(response);await settle();f.stop();f.body.resolve('{"v":"fixture"}');await settle();
  expect(doubles.instances).toHaveLength(0);expect(f.failed).not.toHaveBeenCalled();
});

it('waits for pending setCanvas before exactly-once cleanup after disposal',async()=>{
  const f=fixture();await f.provide();const player=doubles.instances[0];
  expect(player.options.data).toBe('{"v":"fixture"}');expect(player.options.src).toBeUndefined();
  expect(player.setCanvas).toHaveBeenCalledOnce();
  player.listeners.get('load')?.({type:'load'});f.stop();f.stop();
  expect(player.destroy).not.toHaveBeenCalled();expect(player.play).not.toHaveBeenCalled();
  player.creation.resolve();await settle();
  expect(player.destroy).toHaveBeenCalledOnce();expect(player.play).not.toHaveBeenCalled();
});

it('cleans up and reports a state-refresh rejection after create succeeded',async()=>{
  const f=fixture();await f.provide();const player=doubles.instances[0],failure=Error('State refresh failed');
  player.creation.reject(failure);await settle();f.stop();
  expect(f.failed).toHaveBeenCalledExactlyOnceWith(failure);expect(player.destroy).toHaveBeenCalledOnce();
});

it('resynchronizes current motion after creation and preserves render errors',async()=>{
  const f=fixture();await f.provide();const player=doubles.instances[0];
  f.reduce(true);player.creation.resolve();await settle();
  expect(player.stop).toHaveBeenCalledOnce();expect(player.play).not.toHaveBeenCalled();
  f.reduce(false);await settle();expect(player.play).toHaveBeenCalledOnce();
  const failure=Error('Renderer failed');player.listeners.get('renderError')?.(failure);
  expect(f.failed).toHaveBeenCalledWith(failure);
  f.stop();f.reduce(true);expect(player.destroy).toHaveBeenCalledOnce();expect(player.stop).toHaveBeenCalledOnce();
});

it('reports HTTP and network failures without constructing a worker',async()=>{
  const http=fixture();http.response.resolve(new Response('',{status:503}));await settle();
  expect(http.failed.mock.calls[0][0].message).toContain('503');
  const network=fixture(),failure=Error('Connection failed');network.response.reject(failure);await settle();
  expect(network.failed).toHaveBeenCalledExactlyOnceWith(failure);expect(doubles.instances).toHaveLength(0);
});
