import {dropdownArrowHtml} from './dropdown-ui';
import {toolbarIcon} from './icons';
import type {ReferenceSource,Sheet,Workbook} from './model';

const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
export function categoryTabHtml(kind:'sheet'|'reference',group:string,label:string,expanded:boolean,source?:ReferenceSource):string{
  return`<button type="button" class="sheet-tab tab-category${source?.archived?' archived':''}" data-${kind}-group="${esc(group)}"${source?` data-reference="${source.id}"`:''} aria-expanded="${expanded}">${esc(label)}<span class="category-chevron">${dropdownArrowHtml}</span></button>`;
}
export function addTabHtml(reference:boolean):string{
  const label=reference?'Add dropdown source':'Add sheet';
  return`<button type="button" class="tab-add-action" data-action="${reference?'new-reference':'new-sheet'}" title="${label}" aria-label="${label}">${toolbarIcon('add')}</button>`;
}
export function workbookTabsHtml(book:Workbook,sheetId:string):string{
  const button=(tab:Sheet)=>`<button class="sheet-tab ${tab.id===sheetId?'current':''}" data-sheet="${tab.id}" style="--tab-color:${esc(tab.color)}">${esc(tab.name)}</button>`,seen=new Set<string>();
  const tabs=book.sheets.map(tab=>{
    const group=book.sheetTabGroups?.[tab.id];if(!group)return button(tab);
    if(seen.has(group))return'';seen.add(group);
    const collapsed=book.sheetTabCollapsed?.includes(group);
    return`<span class="reference-tab-group reference-group-depth-1 sheet-tab-group" role="group" aria-label="${esc(group)}">${categoryTabHtml('sheet',group,group,!collapsed)}<span class="reference-group-members"${collapsed?' hidden':''}>${book.sheets.filter(sheet=>book.sheetTabGroups?.[sheet.id]===group).map(button).join('')}</span></span>`;
  }).join('');
  return`<div class="tabs">${tabs}${addTabHtml(false)}<span class="tab-drop-marker" hidden></span></div>`;
}
export function workbookStatusHtml(status:string,actions:string):string{
  return`<header class="app-header"><div class="workbook-heading"><span id="save-state" class="save-state">${esc(status)}</span></div><div class="save-area">${actions}</div></header>`;
}
export function pageHeaderHtml(title:string,leading=''):string{
  const heading=`<h1>${esc(title)}</h1>`;
  return`<header class="top">${leading?`<div>${leading}${heading}</div>`:heading}</header>`;
}
export function sheetBarHtml(tabs:string,reference:boolean):string{
  return`<footer class="sheet-bar" aria-label="${reference?'Dropdown sources':'Workbook sheets'}">${tabs}<div class="tab-actions"><button type="button" data-action="${reference?'reference-settings':'sheet-settings'}" title="${reference?'Dropdown settings':'Sheet settings'}" aria-label="${reference?'Dropdown settings':'Sheet settings'}">${toolbarIcon('settings')}</button></div><button class="reference-manager" data-action="references" title="Dropdown sources" aria-label="DD">${toolbarIcon('references')}</button></footer>`;
}
