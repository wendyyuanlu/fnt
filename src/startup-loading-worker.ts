import {DotLottieWorker} from '@lottiefiles/dotlottie-web';
import workerUrl from '@lottiefiles/dotlottie-web/dotlottie.worker.js?url';
import wasmUrl from '@lottiefiles/dotlottie-web/dotlottie-player.wasm?url';

DotLottieWorker.setWorkerUrl(workerUrl);
DotLottieWorker.setWasmUrl(wasmUrl);

export function mountStartupLoadingWorker(canvas:HTMLCanvasElement,motion:MediaQueryList,failed:(reason:unknown)=>void):()=>void{
  let animation:DotLottieWorker|undefined,disposed=false,initialized=false,destroyed=false;
  const cleanup=()=>{
    if(!animation||destroyed)return;
    destroyed=true;
    void animation.destroy().catch(reason=>console.error('Workbook loading worker cleanup failed.',reason));
  };
  const updateMotion=()=>{
    if(disposed||!animation||!initialized)return;
    void(motion.matches?animation.stop():animation.play()).catch(failed);
  };
  void fetch(new URL('./curled.json',import.meta.url).href).then(response=>{
    if(!response.ok)throw Error('Workbook loading animation returned '+response.status);
    return response.text();
  }).then(async data=>{
    if(disposed)return;
    animation=new DotLottieWorker({
      data,
      loop:true,autoplay:!motion.matches,
      renderConfig:{autoResize:true,devicePixelRatio:window.devicePixelRatio,freezeOnOffscreen:true},
    });
    animation.addEventListener('load',updateMotion);
    animation.addEventListener('loadError',failed);
    animation.addEventListener('renderError',failed);
    await animation.setCanvas(canvas);
    initialized=true;
    if(disposed){cleanup();return;}
    motion.addEventListener('change',updateMotion);
    updateMotion();
  }).catch(reason=>{
    motion.removeEventListener('change',updateMotion);
    cleanup();failed(reason);
  });
  return()=>{
    if(disposed)return;
    disposed=true;motion.removeEventListener('change',updateMotion);
    if(initialized)cleanup();
  };
}
