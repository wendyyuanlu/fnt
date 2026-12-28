import './ui-controls.css';
import './dialog.css';
import {toolbarIcon} from './icons';
import type {TimelineController,TimelineState} from '../tests/browser/review-ui/index.js';

declare global {
  interface Window {
    fntReviewLive?:{
      initialState:()=>{controller?:Partial<TimelineState>}|null;
      register:(controller:TimelineController)=>Promise<void>;
    };
  }
}

async function mountRecoveryLog():Promise<void> {
  const root=document.querySelector<HTMLElement>('#app');
  if(!root)throw Error('Missing Recovery log mount.');
  const live=window.fntReviewLive;
  if(!live)throw Error('Recovery log requires its configured review update bootstrap.');
  const stylesheet=document.createElement('link');
  stylesheet.rel='stylesheet';stylesheet.href='/review-ui/review-ui.css';
  const styled=new Promise<void>((resolve,reject)=>{
    stylesheet.onload=()=>resolve();
    stylesheet.onerror=()=>reject(Error('Could not load the canonical review stylesheet.'));
  });
  document.head.append(stylesheet);await styled;
  const canonicalModule='/review-ui/index.js';
  const review:typeof import('../tests/browser/review-ui/index.js')=await import(/* @vite-ignore */ canonicalModule);
  if(typeof review.mountTimeline!=='function')throw Error('Canonical timeline renderer is unavailable.');
  const controller=review.mountTimeline(root,{
    title:'Recovery implementation log',
    sourceUrl:'/recovery-log.json',
    preferencesKey:'fnt.recovery.timeline.preferences.v1',
    refreshMs:0,
    initialState:live.initialState()?.controller,
    icon:toolbarIcon,
    captureEvidenceNote:'Original PNG bytes, source revisions and capture gaps are recorded in /recovery-log-manifest.json. Historical images are not regenerated. New captures use 770px viewport height.',
    imageUrl(image){
      if(!/^recovery-log-evidence\/[a-zA-Z0-9._-]+\.png$/.test(image.file))throw Error('Invalid Recovery evidence path.');
      const url=new URL('/'+image.file,location.origin);
      if(url.origin!==location.origin)throw Error('Recovery evidence must remain on this origin.');
      return url.href;
    },
  });
  const preview=document.createElement('a');preview.href='./recovery-review.html';preview.textContent='Recovery preview';
  root.querySelector('.header-actions')!.append(preview);
  await controller.ready;await live.register(controller);
  window.addEventListener('pagehide',()=>controller.destroy(),{once:true});
}
void mountRecoveryLog().catch(error=>{
  const message=document.createElement('p');message.setAttribute('role','alert');
  message.textContent=`Recovery log could not open: ${error instanceof Error?error.message:String(error)}`;
  (document.querySelector('#app')??document.body).append(message);
  console.error('Recovery log startup failed:',error);
});
