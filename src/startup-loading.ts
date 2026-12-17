import type {AnimationItem} from 'lottie-web';
import './startup-loading.css';

export function mountStartupLoading(root:HTMLElement):()=>void{
  root.innerHTML='<main class="startup" data-loading-workbook role="status" aria-label="Opening your local workbook" aria-busy="true"><div data-loading-animation aria-hidden="true"></div></main>';
  const container=root.querySelector<HTMLElement>('[data-loading-animation]')!;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let animation:AnimationItem|undefined,disposed=false;
  const updateMotion=()=>{
    if(motion.matches)animation?.goToAndStop(0,true);
    else animation?.play();
  };
  const failed=(reason:unknown)=>{
    if(disposed)return;
    console.error('Workbook loading animation failed.',reason);
    container.removeAttribute('aria-hidden');
    container.textContent='Opening your local workbook...';
  };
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
  return()=>{
    if(disposed)return;
    disposed=true;
    motion.removeEventListener('change',updateMotion);
    animation?.destroy();
  };
}
