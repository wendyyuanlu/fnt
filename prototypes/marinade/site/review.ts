import './src/ui-controls.css';
import './src/dialog.css';
import '../../outstanding-drafts/shared-ui/review-ui.css';
import '../../outstanding-drafts/review-layout.css';
import {mountSitePreview} from '../../outstanding-drafts/shared-ui/site-preview.js';
import {toolbarIcon} from './src/icons';

const maker=new URL(location.href).searchParams.get('page')==='recipe-maker',site=maker?'./recipe-maker.html':'./index.html';
const controller=mountSitePreview(document.querySelector<HTMLElement>('#app')!,{
  mobileUrl:site,desktopUrl:site,defaultWidth:390,toolbarIcon,
  mobileTitle:'Fnt prototype - Touch device',desktopTitle:'Fnt prototype - Desktop',
  status:{
    sourceBuild:'Actual Fnt app with local prototype changes',
    dataMode:'Synthetic examples and your saved prototype edits',
    backupStatus:'Prototype storage only; no production data',
    deploymentStatus:'Local prototype; not deployed',
  },
});
document.querySelector('.review-header h1')!.textContent=maker?'Fnt Air fryer recipe':'Fnt prototype';
const pageControl=document.createElement('label');pageControl.textContent='Page';
const pageSelect=document.createElement('select');pageSelect.setAttribute('aria-label','Prototype page');
pageSelect.add(new Option('Meals and marinade','meals'));pageSelect.add(new Option('Air fryer recipe','recipe-maker'));pageSelect.value=maker?'recipe-maker':'meals';pageControl.append(pageSelect);
document.querySelector('.review-header')!.append(pageControl);
pageSelect.onchange=()=>{
  const url=new URL(location.href);if(pageSelect.value==='recipe-maker')url.searchParams.set('page','recipe-maker');else url.searchParams.delete('page');
  location.href=url.href;
};
const sendInputMode=()=>controller.frame.contentWindow?.postMessage({type:'fnt-prototype-input-mode',touch:document.querySelector<HTMLInputElement>('#review-touch')!.checked},location.origin);
controller.frame.addEventListener('load',sendInputMode);
document.querySelector('#review-touch')!.addEventListener('change',sendInputMode);
document.querySelector('#review-desktop')!.addEventListener('change',sendInputMode);
window.addEventListener('message',event=>{
  if(event.source===controller.frame.contentWindow&&event.origin===location.origin&&event.data?.type==='fnt-prototype-input-ready')sendInputMode();
});
window.addEventListener('pagehide',()=>controller.destroy(),{once:true});
