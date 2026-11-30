import '../prototypes/comparison/style.css';
import template from '../prototypes/comparison/index.html?raw';
import {recoveryPrototype,recoveryPresentation,recoveryDisplayText,installRecoverySafety} from './recovery-prototype-safety';
import type {ComparisonFrame} from './comparison-host';

if(recoveryPrototype)installRecoverySafety(false);

const source=new DOMParser().parseFromString(template,'text/html').body;
source.querySelectorAll('script').forEach(script=>script.remove());
for(const attribute of source.attributes)document.body.setAttribute(attribute.name,attribute.value);
document.body.dataset.production='true';
delete document.body.dataset.comparisonStandalone;
document.body.replaceChildren(...source.childNodes);
if(recoveryPresentation){
  const title=document.querySelector<HTMLElement>('.top h1');
  if(title)title.textContent=recoveryDisplayText(title.textContent??'');
}
void import('../prototypes/comparison/main').then(async module=>{
  await module.mountNativeComparison(document,(window.frameElement as ComparisonFrame|null)?.comparisonHost).ready;
  navigator.serviceWorker?.controller?.postMessage({type:'fnt-shell-loaded',file:import.meta.url});
}).catch(error=>{
  const notice=document.querySelector<HTMLElement>('#error')!;
  notice.hidden=false;notice.textContent=`Comparison could not be opened. Your workbook is unchanged. ${String(error)}`;
  document.body.dataset.loading='false';
});
