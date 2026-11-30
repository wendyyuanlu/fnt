import {parseArchive} from './archive';
import {validateBackup,type Backup} from './storage';
import type {Workbook} from './model';
import {comparisonSnapshot} from './github-snapshots';
import type {ComparisonHost} from './comparison-host';

export function comparisonBackup(contents:string):Workbook{
  const backup=parseArchive(contents) as Backup;
  if((backup as {format:string}).format==='fnt-comparison-snapshot')return comparisonSnapshot(contents);
  validateBackup(backup);
  return backup.state.book;
}

export function mountWorkbookComparison(container:HTMLElement,host:ComparisonHost):{document:Document;ready:Promise<void>;dispose:()=>void}{
  const element=document.createElement('section');element.className='comparison-frame';element.setAttribute('aria-label','Compare versions');
  const shadow=element.attachShadow({mode:'open'}),head=document.createElement('head'),body=document.createElement('body');
  body.classList.add('comparison-root');shadow.append(head,body);container.append(element);
  const scoped=new Proxy(document,{
    get(target,key){
      if(key==='body')return body;if(key==='head')return head;if(key==='documentElement')return element;
      if(key==='activeElement')return shadow.activeElement;
      if(key==='getElementById'||key==='querySelector'||key==='querySelectorAll'||key==='addEventListener'||key==='removeEventListener')return shadow[key].bind(shadow);
      const value:unknown=Reflect.get(target,key,target);
      return typeof value==='function'?value.bind(target):value;
    },
  });
  let active=true,native:{ready:Promise<void>;dispose:()=>void}|undefined;
  body.textContent='Opening comparison...';
  const ready=Promise.all([import('../prototypes/comparison/style.css?inline'),import('../prototypes/comparison/index.html?raw'),import('../prototypes/comparison/main')]).then(async([css,template,module])=>{
    if(!active)return;
    const sheet=new CSSStyleSheet();sheet.replaceSync(css.default);
    const scope=(rule:CSSRule)=>{
      if(rule instanceof CSSStyleRule)rule.selectorText=rule.selectorText.replace(/:root/g,':host').replace(/(^|[\s,>+~])body(?=$|[\s,.#:[>+~])/g,'$1.comparison-root').replace(/(^|[\s,>+~])html(?=$|[\s,.#:[>+~])/g,'$1:host');
      if(rule instanceof CSSGroupingRule)[...rule.cssRules].forEach(scope);
    };
    [...sheet.cssRules].forEach(scope);
    const style=document.createElement('style');style.textContent=[...sheet.cssRules].map(rule=>rule.cssText).join('\n')+'\n:host{display:block;min-width:0;min-height:0}.comparison-root{margin:0}';
    head.append(style);
    const source=new DOMParser().parseFromString(template.default,'text/html').body;source.querySelectorAll('script').forEach(script=>script.remove());
    for(const attribute of source.attributes)body.setAttribute(attribute.name,attribute.value);
    body.classList.add('comparison-root');body.dataset.production='true';body.replaceChildren(...source.childNodes);
    native=module.mountNativeComparison(scoped,host);await native.ready;
  }).catch(error=>{
    if(active){body.textContent=`Comparison could not be opened. Your data is unchanged. ${String(error)}`;body.setAttribute('role','alert');}
    throw error;
  });
  return{document:scoped,ready,dispose:()=>{active=false;native?.dispose();element.remove();}};
}
