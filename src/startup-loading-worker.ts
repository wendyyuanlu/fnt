import {DotLottieWorker} from '@lottiefiles/dotlottie-web';
import workerUrl from '@lottiefiles/dotlottie-web/dotlottie.worker.js?url';
import wasmUrl from '@lottiefiles/dotlottie-web/dotlottie-player.wasm?url';

DotLottieWorker.setWorkerUrl(workerUrl);
DotLottieWorker.setWasmUrl(wasmUrl);

export function mountStartupLoadingWorker(canvas:HTMLCanvasElement,motion:MediaQueryList,failed:(reason:unknown)=>void):()=>void{
  const animation=new DotLottieWorker({
    canvas,src:new URL('./curled.json',import.meta.url).href,
    loop:true,autoplay:!motion.matches,
    renderConfig:{autoResize:true,devicePixelRatio:window.devicePixelRatio,freezeOnOffscreen:true},
  });
  let disposed=false;
  const updateMotion=()=>{
    if(disposed)return;
    void(motion.matches?animation.stop():animation.play()).catch(failed);
  };
  animation.addEventListener('load',updateMotion);
  animation.addEventListener('loadError',failed);
  animation.addEventListener('renderError',failed);
  motion.addEventListener('change',updateMotion);
  return()=>{
    if(disposed)return;
    disposed=true;motion.removeEventListener('change',updateMotion);
    void animation.destroy().catch(reason=>console.error('Workbook loading worker cleanup failed.',reason));
  };
}
