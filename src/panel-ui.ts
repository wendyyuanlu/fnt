import {toolbarIcon} from './icons';

type PanelChrome='logged'|'capture'|'workflow';
const esc=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));

export function createPanelContainer(label:string,surface:'panel'|'pane'='pane'):HTMLElement{
  const element=document.createElement(surface==='panel'?'aside':'section');
  element.className=surface==='panel'?'meal-log-panel':'capture-pane';
  element.setAttribute('aria-label',label);
  return element;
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
