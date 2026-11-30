import './frozen/src/ui-controls.css';
import './frozen/src/dialog.css';
import './shared-ui/review-ui.css';
import './review-layout.css';
import {mountSitePreview} from './shared-ui/site-preview.js';
import {toolbarIcon} from './frozen/src/icons';
import {loggingIcon,loggingIcons,type LoggingIcon} from './logging-icons';

const controller=mountSitePreview(document.querySelector<HTMLElement>('#app')!,{
  mobileUrl:'./index.html',desktopUrl:'./index.html',
  mobileTitle:'Outstanding drafts · mobile review',desktopTitle:'Outstanding drafts · desktop review',
  defaultWidth:390,toolbarIcon,
  status:{
    sourceBuild:'Actual frozen Raw/Notes4 Meal log panes; proposed Outstanding extension',
    dataMode:'Invented fixtures; every Log is simulated',
    backupStatus:'Synthetic local state only; not a backup or real food log',
    deploymentStatus:'Local review only; no production integration',
  },
});
const header=document.querySelector<HTMLElement>('.review-header')!;
header.querySelector('h1')!.textContent='Outstanding drafts';
const tools=document.createElement('div');tools.className='button-row';
const status=document.createElement('p');status.setAttribute('role','status');
const send=(action:string,value?:boolean|LoggingIcon)=>controller.frame.contentWindow?.postMessage({type:'outstanding-drafts-control',action,value},location.origin);
for(const [label,action]of [['Complete oats nutrition','complete-oats'],['Try duplicate log','duplicate'],['Reset demo','reset']]){
  const button=document.createElement('button');button.type='button';button.className='icon-button review-text-button';button.textContent=label;button.onclick=()=>send(action);tools.append(button);
}
const fail=document.createElement('label');fail.className='inline';const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.onchange=()=>send('partial-error',checkbox.checked);
fail.append(checkbox,'Simulate soup save error');tools.append(fail);
header.append(tools,status);
const candidates=document.createElement('fieldset');candidates.className='button-row';
let iconChoice:LoggingIcon='table-entry';
controller.frame.addEventListener('load',()=>send('logging-icon',iconChoice));
const legend=document.createElement('legend');legend.textContent='Log icon · approved default and earlier studies';candidates.append(legend);
for(const [index,icon]of loggingIcons.entries()){
  const button=document.createElement('button');button.type='button';button.className='icon-button review-text-button'+(index===0?' primary':'');button.setAttribute('aria-pressed',String(index===0));button.title=icon.label;
  button.innerHTML=`${loggingIcon(icon.id)}<span>${index+1}. ${icon.label}${index===0?' · approved':''}</span>`;
  button.onclick=()=>{iconChoice=icon.id;for(const other of candidates.querySelectorAll('button')){other.setAttribute('aria-pressed',String(other===button));other.classList.toggle('primary',other===button);}send('logging-icon',iconChoice);};
  candidates.append(button);
}
header.append(candidates);
controller.layout();
window.addEventListener('message',event=>{
  if(event.origin!==location.origin||event.source!==controller.frame.contentWindow||event.data?.type!=='outstanding-drafts-state')return;
  status.textContent=event.data.notice;checkbox.checked=!!event.data.failSoup;
});
window.addEventListener('pagehide',()=>controller.destroy(),{once:true});
