import type {AnimationItem} from 'lottie-web';
import './startup-loading.css';

export function mountStartupLoading(root:HTMLElement):()=>void{
  root.innerHTML='<main class="startup" data-loading-workbook role="status" aria-label="Opening your local workbook" aria-busy="true"><div data-loading-animation aria-hidden="true"></div></main>';
  let container=root.querySelector<HTMLElement>('[data-loading-animation]')!;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let animation:AnimationItem|undefined,disposed=false;
  let stopWorker:(()=>void)|undefined;
  const updateMotion=()=>{
    if(motion.matches)animation?.goToAndStop(0,true);
    else animation?.play();
  };
  const failed=(reason:unknown)=>{
    if(disposed)return;
    console.error('Workbook loading animation failed.',reason);
    stopWorker?.();stopWorker=undefined;animation?.destroy();
    if(container instanceof HTMLCanvasElement){
      const fallback=document.createElement('div');fallback.dataset.loadingAnimation='';
      container.replaceWith(fallback);container=fallback;
    }
    container.removeAttribute('aria-hidden');
    container.textContent='Opening your local workbook...';
  };
  if('Worker'in window&&'OffscreenCanvas'in window&&'transferControlToOffscreen'in HTMLCanvasElement.prototype){
    const canvas=document.createElement('canvas');canvas.width=700;canvas.height=700;
    canvas.dataset.loadingAnimation='';canvas.setAttribute('aria-hidden','true');
    container.replaceWith(canvas);container=canvas;
    void import('./startup-loading-worker').then(({mountStartupLoadingWorker})=>{
      if(!disposed)stopWorker=mountStartupLoadingWorker(canvas,motion,failed);
    }).catch(failed);
  }else{
    motion.addEventListener('change',updateMotion);
    void import('lottie-web/build/player/lottie_light').then(({default:lottie})=>{
      if(disposed)return;
      animation=lottie.loadAnimation({
        container,renderer:'svg',loop:true,autoplay:!motion.matches,
        path:new URL('./curled.json',import.meta.url).href,
      });
      animation.addEventListener('data_failed',failed);
      animation.addEventListener('error',failed);
      animation.addEventListener('DOMLoaded',updateMotion);
    }).catch(failed);
  }
  return()=>{
    if(disposed)return;
    disposed=true;
    motion.removeEventListener('change',updateMotion);
    stopWorker?.();
    animation?.destroy();
  };
}
