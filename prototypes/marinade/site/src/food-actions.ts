import {navigationIcon,toolbarIcon} from './icons';

export function foodActionButtons(mode:'draft'|'log'):string{
  const draft=mode==='draft',name=draft?'draft food':'food';
  const button=(label:string,svg:string,attribute:string)=>`<button type="button" class="icon-button" aria-label="${label}" title="${label}" ${attribute}>${svg}</button>`;
  return button(`Move ${name} up`,navigationIcon('up','toolbar'),draft?'data-draft-move="-1"':'data-log-move="-1"')
    +button(`Move ${name} down`,navigationIcon('down','toolbar'),draft?'data-draft-move="1"':'data-log-move="1"')
    +button(`Copy ${name}`,toolbarIcon('copy'),`data-${mode}-copy`)
    +button(`Paste ${name}`,toolbarIcon('paste'),`data-${mode}-paste`)
    +button('+ Food',toolbarIcon('add-food'),draft?'data-draft-insert':'data-log-insert')
    +button(`Delete ${name}`,toolbarIcon('trash'),draft?'data-draft-delete':'data-log-delete');
}
