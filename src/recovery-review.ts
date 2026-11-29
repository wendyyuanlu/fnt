import './ui-controls.css';
import './dialog.css';
import '../tests/browser/review-ui/review-ui.css';
import {mountSitePreview} from '../tests/browser/review-ui/site-preview.js';
import {toolbarIcon} from './icons';
import {installRecoverySafety} from './recovery-prototype-safety';

installRecoverySafety(false);
const controller=mountSitePreview(document.querySelector<HTMLElement>('#app')!,{
  mobileUrl:'./recovery.html?presentation=clean',desktopUrl:'./recovery.html?presentation=clean',
  mobileTitle:'Mobile full-page recovery prototype',
  desktopTitle:'Desktop full-page recovery prototype',
  defaultWidth:390,toolbarIcon,
  status:{
    sourceBuild:'Full-page recovery using captured Fnt source',
    dataMode:'Isolated synthetic prototype only; all transfers simulated, no live writes',
    backupStatus:'Dialog 1845 reference preserved; this view is not a backup',
    deploymentStatus:'Not deployed; laptop-only review',
  },
});
const header=document.querySelector<HTMLElement>('.review-header')!;
const controls=document.createElement('label');controls.textContent='Review scenario ';
const scenario=document.createElement('select');scenario.setAttribute('aria-label','Review scenario');
for(const [value,label] of [['normal','Complete'],['missing','Missing photo'],['offline','Offline'],['error','Transfer error'],['oversize','Oversized backup'],['stale','Changed source']]){
  const option=document.createElement('option');option.value=value;option.textContent=label;scenario.append(option);
}
const send=(command:string,value?:string)=>document.querySelectorAll<HTMLIFrameElement>('iframe').forEach(frame=>frame.contentWindow?.postMessage({type:'recovery-review-control',command,value},location.origin));
scenario.onchange=()=>send('scenario',scenario.value);
controls.append(scenario);header.append(controls);
const reset=document.createElement('button');reset.type='button';reset.textContent='Reset sample data';reset.onclick=()=>send('reset');header.append(reset);
const fixture=document.createElement('button');fixture.type='button';fixture.textContent='Load sample file';fixture.onclick=()=>send('fixture');header.append(fixture);
const legacy=document.createElement('label'),toggle=document.createElement('input');toggle.type='checkbox';
toggle.onchange=()=>send('legacy',String(toggle.checked));legacy.append(toggle,' Legacy filenames');header.append(legacy);
window.addEventListener('pagehide',()=>controller.destroy(),{once:true});
