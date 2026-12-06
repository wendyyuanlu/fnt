import {toolbarIcon} from './icons';
import {virtualKeyboard} from './touch-keyboard';

type PanelChrome='logged'|'capture'|'workflow';
const esc=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));

export function createPanelContainer(label:string,surface:'panel'|'pane'='pane'):HTMLElement{
  const element=document.createElement(surface==='panel'?'aside':'section');
  element.className=surface==='panel'?'meal-log-panel':'capture-pane';
  element.setAttribute('aria-label',label);
  return element;
}

export function createPanelPosition(element:HTMLElement,focusMode:()=>boolean,observer:()=>ResizeObserver):()=>void{
  let observedHeader:Element|undefined,fullHeight=window.visualViewport?.height??innerHeight;
  return()=>{
    if(!element.isConnected||!document.body.classList.contains('touch-input-device')){element.style.removeProperty('top');element.style.removeProperty('height');return;}
    const header=document.querySelector('.app-header'),resize=observer();
    if(header!==observedHeader){if(observedHeader)resize.unobserve(observedHeader);observedHeader=header??undefined;if(header)resize.observe(header);}
    const viewport=window.visualViewport,top=Math.max(viewport?.offsetTop??0,header?.getBoundingClientRect().bottom??0);
    const height=viewport?.height??innerHeight;if(!focusMode())fullHeight=height;
    const viewportBottom=(viewport?.offsetTop??0)+height,bounds=virtualKeyboard?.boundingRect,overlay=!!bounds&&bounds.height>0&&bounds.top<viewportBottom&&bounds.bottom>top;
    const bottom=overlay?Math.max(top,bounds.top):viewportBottom,keyboard=overlay||innerHeight-height>80||focusMode()&&fullHeight-height>80;
    document.body.classList.toggle('meal-log-keyboard',keyboard);
    const tabs=keyboard?0:document.querySelector('.sheet-bar')?.getBoundingClientRect().height??0;
    element.style.top=top+'px';element.style.height=Math.max(0,bottom-top-tabs)+'px';
  };
}

export function panelHeaderHtml(content:string,options:{kind?:PanelChrome;close?:{label:string;action?:string}}={}):string{
  const {kind='logged',close}=options;
  const className=kind==='logged'?'meal-log-header':kind==='workflow'?'capture-toolbar nutrition-header':'capture-toolbar';
  const button=close?`<button type="button" class="icon-button" aria-label="${esc(close.label)}" title="${esc(close.label)}"${close.action?` data-action="${esc(close.action)}"`:''}>${toolbarIcon('close')}</button>`:'';
  return`<header class="${className}">${content}${button}</header>`;
}

export function panelBodyHtml(content='',options:{logged?:boolean;attributes?:string}={}):string{
  return`<div class="${options.logged?'meal-log-scroll':'capture-foods'}"${options.attributes?' '+options.attributes:''}>${content}</div>`;
}

export function panelFooterHtml(content:string,options:{kind?:PanelChrome;hidden?:boolean;tag?:'footer'|'div'}={}):string{
  const {kind='capture',hidden=false,tag='footer'}=options;
  const className=kind==='logged'?'meal-log-footer':kind==='workflow'?'capture-footer nutrition-footer':'capture-footer';
  return`<${tag} class="${className}"${hidden?' hidden':''}>${content}</${tag}>`;
}
