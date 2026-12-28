import {toolbarIcon} from './icons';

const esc=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));

export function createDialogSurface(title:string,html:string):HTMLDialogElement{
  const dialog=document.createElement('dialog');
  dialog.className='dialog-surface';dialog.setAttribute('aria-label',title);
  dialog.innerHTML=`<div class="dialog-heading"><h1 class="dialog-title">${esc(title)}</h1><button type="button" class="close" aria-label="Close dialog">${toolbarIcon('close')}</button></div>${html}`;
  return dialog;
}
