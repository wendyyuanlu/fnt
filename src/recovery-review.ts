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
header.querySelector('h1')!.textContent='Recovery preview';
header.querySelectorAll(':scope > span').forEach(span=>span.remove());
const disclosure=document.createElement('span');disclosure.textContent='Synthetic data · no live writes · not deployed';header.append(disclosure);
const toolRow=document.createElement('div');toolRow.className='button-row';header.append(toolRow);
const changeLog=document.createElement('a');changeLog.href='./recovery-log.html';
changeLog.className='icon-button review-text-button';changeLog.textContent='Change log';toolRow.append(changeLog);
const controls=document.createElement('label');controls.textContent='Scenario ';
const scenario=document.createElement('select');scenario.setAttribute('aria-label','Review scenario');
const scenarioStatus=document.createElement('span');scenarioStatus.setAttribute('role','status');scenarioStatus.hidden=true;
const scenarioEffects:Record<string,string>={normal:'',missing:'Current backup: 5/6 photos',offline:'GitHub backup blocked; downloads work',error:'GitHub backup returns a transfer error',oversize:'Prototype limit: 64 MiB; sample backup: 72 MiB',stale:'Restore refuses a changed source revision'};
for(const [value,label] of [['normal','Complete'],['missing','Missing photo'],['offline','Offline'],['error','Transfer error'],['oversize','Oversized backup'],['stale','Changed source']]){
  const option=document.createElement('option');option.value=value;option.textContent=label;scenario.append(option);
}
const send=(command:string,value?:string)=>document.querySelectorAll<HTMLIFrameElement>('iframe').forEach(frame=>frame.contentWindow?.postMessage({type:'recovery-review-control',command,value},location.origin));
scenario.onchange=()=>send('scenario',scenario.value);
controls.append(scenario);toolRow.append(controls,scenarioStatus);
window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.data?.type!=='recovery-review-state'||!Object.hasOwn(scenarioEffects,event.data.scenario))return;
  if(![...document.querySelectorAll<HTMLIFrameElement>('iframe')].some(frame=>frame.contentWindow===event.source))return;
  scenario.value=event.data.scenario;scenarioStatus.textContent=scenarioEffects[event.data.scenario];scenarioStatus.hidden=!scenarioStatus.textContent;
});
const reset=document.createElement('button');reset.type='button';reset.textContent='Reset data';reset.onclick=()=>send('reset');toolRow.append(reset);
const fixture=document.createElement('button');fixture.type='button';fixture.textContent='Sample file';fixture.onclick=()=>send('fixture');toolRow.append(fixture);
const legacy=document.createElement('label'),toggle=document.createElement('input');toggle.type='checkbox';
toggle.onchange=()=>send('legacy',String(toggle.checked));legacy.append(toggle,' Legacy filenames');toolRow.append(legacy);
window.addEventListener('pagehide',()=>controller.destroy(),{once:true});
