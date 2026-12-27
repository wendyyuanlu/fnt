import {Engine,scalar} from './formula';
import {meals} from './ingredient-relationships';
import {ingredientName,ingredientRows,ingredientLinkCandidates,saveIngredientLinks,unlinkIngredientAmount,type IngredientAmountLink} from './ingredient-links';
import {mountSelectDropdown} from './dropdown-ui';
import {renderTablePreview,fitTablePreviewColumns} from './table-preview';
import {mountHint} from './hint-ui';
import {toolbarIcon} from './icons';
import type {Workbook} from './model';

interface Host{
  current:()=>Workbook;
  dialog:(title:string,html:string,mount:(dialog:HTMLDialogElement)=>void)=>HTMLDialogElement;
  change:(label:string,operation:()=>void)=>boolean;
}
const esc=(text:unknown)=>String(text??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
export function openIngredientLinks(host:Host,selected:readonly string[]):void{
  const book=host.current(),c=meals(book),engine=new Engine(book),all=new Set(ingredientRows(book,engine)),rows=selected.filter(row=>all.has(row));
  if(!rows.length)throw Error('Select ingredient rows in Meals.');
  const available=ingredientLinkCandidates(book,rows,engine);
  const existing=book.ingredientRelationships?.ingredientLinks??[];
  const names=new Map<string,string>(),positions=new Map(c.sheet.rows.map((row,index)=>[row.id,index+1]));
  const name=(row:string)=>{
    if(!names.has(row))names.set(row,String(scalar(engine.cell(c.sheet.id,row,c.target.get('food')!))??''));
    return names.get(row)!;
  };
  const editing=rows.some(row=>existing.some(link=>link.row===row));
  const checked=new Set(rows.filter(row=>!editing||existing.some(link=>link.row===row)));
  const grams=(row:string)=>scalar(engine.cell(c.sheet.id,row,c.target.get('weight')!));
  const initial=existing.find(link=>rows.includes(link.row))?.base??(rows.length>1?rows[0]:available.find(row=>row!==rows[0])??rows[0]);
  host.dialog('Link ingredients',`
    <label class="meal-log-field"><span>Base ingredient</span><select aria-label="Base ingredient">${available.map(row=>`<option value="${esc(row)}"${row===initial?' selected':''}>${esc(name(row))} · row ${positions.get(row)}</option>`).join('')}</select></label>
    <div class="entry-grid" data-ingredient-ratios tabindex="0" role="region" aria-label="Ingredient links"></div>
    <p role="alert" data-ingredient-link-error hidden></p>
    <footer class="button-row"><span class="panel-footer-controls"><button type="button" class="primary" data-apply-ingredient-links>Apply</button></span></footer>
  `,dialog=>{
    const select=dialog.querySelector<HTMLSelectElement>('select')!,dropdown=mountSelectDropdown(select,{separatorBefore:(option,previous)=>rows.length>1&&!rows.includes(option.value)&&!!previous&&rows.includes(previous.value)}),region=dialog.querySelector<HTMLElement>('[data-ingredient-ratios]')!;
    const drafts=new Map<string,number|undefined>(),error=dialog.querySelector<HTMLElement>('[role="alert"]')!;
    const show=(failure:unknown)=>{error.textContent=failure instanceof Error?failure.message:String(failure);error.hidden=false;};
    const draw=()=>{
      const base=grams(select.value),targets=rows.filter(row=>row!==select.value);
      const table=renderTablePreview(region,{label:'Ingredient links',rowHeader:false,columns:[{label:'',width:44},{label:'Ingredient',width:220}],rows:targets.map(row=>{
        const prior=existing.find(link=>link.row===row);
        const amount=grams(row);
        const ratio=drafts.get(row)??(prior?.base===select.value?prior.ratio:
          typeof amount==='number'&&Number.isFinite(amount)&&amount>=0&&typeof base==='number'&&Number.isFinite(base)&&base>0?amount/base:undefined);
        drafts.set(row,ratio);
        const cell=document.createElement('td');
        cell.innerHTML=`<span class="cell-display"><span class="cell-value">${esc(name(row))}</span></span>`;
        const choice=document.createElement('td');choice.className='entry-check';
        const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=checked.has(row);
        checkbox.setAttribute('aria-label',`Link ${name(row)}`);
        checkbox.onchange=()=>{if(checkbox.checked)checked.add(row);else checked.delete(row);updateAll();error.hidden=true;};
        const target=document.createElement('label');target.className='entry-check-target';
        const label=document.createElement('span');label.className='sr-only';label.textContent=`Link ${name(row)}`;
        target.append(label,checkbox);choice.append(target);
        return{key:row,cells:[choice,cell]};
      })});
      region.classList.remove('table-preview');
      table.classList.add('grid','spreadsheet-grid');
      for(const header of table.tHead!.rows[0].cells){
        const cell=document.createElement('td');cell.className='table-header';cell.setAttribute('role','columnheader');
        cell.innerHTML=`<span class="cell-display"><span class="cell-value">${esc(header.textContent)}</span></span>`;header.replaceWith(cell);
      }
      const all=document.createElement('input');all.type='checkbox';all.setAttribute('aria-label','Select all ingredients');
      const updateAll=()=>{all.checked=targets.length>0&&targets.every(row=>checked.has(row));all.indeterminate=targets.some(row=>checked.has(row))&&!all.checked;all.disabled=!targets.length;};
      const heading=table.tHead!.rows[0].cells[0];heading.classList.add('entry-check');
      const allTarget=document.createElement('label');allTarget.className='entry-check-target';
      const allName=document.createElement('span');allName.className='sr-only';allName.textContent='Select all ingredients';
      allTarget.append(allName,all);heading.replaceChildren(allTarget);
      all.onchange=()=>{for(const row of targets)if(all.checked)checked.add(row);else checked.delete(row);
        for(const checkbox of table.tBodies[0].querySelectorAll<HTMLInputElement>('input[type="checkbox"]'))checkbox.checked=all.checked;
        updateAll();error.hidden=true;
      };
      updateAll();
      fitTablePreviewColumns([region]);
    };
    select.onchange=()=>{drafts.clear();error.hidden=true;draw();};
    dialog.addEventListener('close',()=>dropdown.dispose(),{once:true});
    dialog.querySelector<HTMLButtonElement>('[data-apply-ingredient-links]')!.onclick=()=>{
      const targets:IngredientAmountLink[]=rows.filter(row=>row!==select.value&&checked.has(row)).map(row=>({row,base:select.value,ratio:drafts.get(row)!}));
      const apply=(book:Workbook)=>{
        for(const row of rows.filter(row=>row!==select.value&&!checked.has(row)))
          if(book.ingredientRelationships?.ingredientLinks.some(link=>link.row===row))unlinkIngredientAmount(book,row);
        if(targets.length)saveIngredientLinks(book,select.value,targets,rows);
      };
      try{
        apply(structuredClone(host.current()));
        if(host.change('Link ingredients',()=>apply(host.current())))dialog.close();
      }catch(failure){show(failure);}
    };
    draw();
  });
}
export function ingredientLinkLabel(book:Workbook,row:string):string|undefined{
  const direct=book.ingredientRelationships?.ingredientLinks?.find(link=>link.row===row);
  if(direct)return ingredientName(book,direct.base);
}
export function mealIngredientLinkLabel(book:Workbook,row:string):{meal:string;label:string}|undefined{
  const link=book.ingredientRelationships?.mealIngredients?.find(link=>link.ingredient===row);
  if(!link)return;
  const c=meals(book),name=scalar(new Engine(book).cell(c.sheet.id,link.meal,c.table.columns.find(field=>field.name==='Meal')!.column));
  return{meal:link.meal,label:typeof name==='string'&&name.trim()?name:'Source meal unavailable'};
}
export function ingredientLinkButton(label:string,row:string,meal?:string):HTMLButtonElement{
  const button=document.createElement('button');button.type='button';button.className='cell-dropdown-trigger';button.dataset.ingredientLink=label;
  button.dataset.ingredientLinkRow=row;
  if(meal)button.dataset.ingredientLinkMeal=meal;
  button.setAttribute('aria-label',label);button.innerHTML=toolbarIcon('ingredient-link');return button;
}
export function mountIngredientLinkHints(unlink:(row:string)=>boolean,openMeal:(meal:string)=>boolean,unlinkMeal:(row:string)=>boolean):()=>void{
  let close:ReturnType<typeof mountHint>|undefined,anchor:HTMLElement|undefined;
  let timer:number|undefined,suppressed:string|undefined,shown:string|undefined,hovered=false;
  const clear=()=>{window.clearTimeout(timer);close?.();close=undefined;shown=undefined;anchor=undefined;hovered=false;};
  const show=(button:HTMLElement)=>{
    window.clearTimeout(timer);
    if(anchor===button&&close){close.reposition(button);return;}
    clear();anchor=button;shown=button.dataset.ingredientLink;
    const meal=button.dataset.ingredientLinkMeal;
    let label:string|HTMLElement=shown!;
    if(meal){
      const link=document.createElement('a');link.href='#meal-'+encodeURIComponent(meal);link.textContent=shown!;
      link.addEventListener('click',event=>{event.preventDefault();if(openMeal(meal))clear();});label=link;
    }
    close=mountHint(button,label,[],{label:'Unlink',icon:toolbarIcon('unlink-restaurant'),run:()=>{if((meal?unlinkMeal:unlink)(button.dataset.ingredientLinkRow!))clear();}});
  };
  document.addEventListener('pointerover',event=>{
    if(!(event.target instanceof Element))return;
    if(anchor&&!anchor.getAttribute('aria-describedby')?.split(' ').includes('shortcut-hint'))clear();
    if(event.target.closest('#shortcut-hint')){window.clearTimeout(timer);return;}
    const button=event.target.closest<HTMLElement>('[data-ingredient-link]');
    if(button&&(!anchor||hovered)&&event.pointerType!=='touch'&&!document.body.classList.contains('touch-input-device')&&button.dataset.ingredientLink!==suppressed){show(button);hovered=true;}
    else if(!button)suppressed=undefined;
  });
  document.addEventListener('pointerout',event=>{
    if(!hovered||!(event.target instanceof Element))return;
    const anchor=event.target.closest('[data-ingredient-link],#shortcut-hint');
    if(!anchor||event.relatedTarget instanceof Node&&anchor.contains(event.relatedTarget))return;
    if(event.relatedTarget instanceof Element&&event.relatedTarget.closest('[data-ingredient-link],#shortcut-hint'))return;
    window.clearTimeout(timer);timer=window.setTimeout(()=>{
      if(anchor?.contains(document.activeElement)||document.getElementById('shortcut-hint')?.contains(document.activeElement))return;
      clear();
    },180);
  });
  document.addEventListener('pointerdown',event=>{
    if(!(event.target instanceof Element)||event.target.closest('#shortcut-hint'))return;
    const button=event.target.closest<HTMLElement>('[data-ingredient-link]');clear();suppressed=undefined;
    if(button){event.preventDefault();event.stopImmediatePropagation();}
  },true);
  document.addEventListener('click',event=>{if(!(event.target instanceof Element))return;const button=event.target.closest<HTMLElement>('[data-ingredient-link]');if(button){event.preventDefault();event.stopImmediatePropagation();suppressed=undefined;show(button);hovered=false;}},true);
  document.addEventListener('focusin',event=>{const button=(event.target as Element).closest?.<HTMLElement>('[data-ingredient-link]');if(button){show(button);hovered=false;}});
  document.addEventListener('focusout',event=>{
    if(event.relatedTarget instanceof Element&&event.relatedTarget.closest('[data-ingredient-link],#shortcut-hint'))return;
    const previous=anchor;
    queueMicrotask(()=>{if(previous&&!previous.isConnected)reposition();else if(anchor===previous)clear();});
  });
  const reposition=()=>{
    if(!anchor)return;
    if(!anchor.isConnected){
      const next=[...document.querySelectorAll<HTMLElement>('[data-ingredient-link-row]')].find(button=>
        button.dataset.ingredientLinkRow===anchor!.dataset.ingredientLinkRow&&button.dataset.ingredientLinkMeal===anchor!.dataset.ingredientLinkMeal);
      if(!next){clear();return;}
      if(next.dataset.ingredientLink!==shown){const wasHovered=hovered;show(next);hovered=wasHovered;return;}
      anchor=next;
    }
    const rect=anchor.getBoundingClientRect();
    const grid=anchor.closest('.grid-scroll')?.getBoundingClientRect();
    if(!anchor.isConnected||rect.width===0||rect.bottom<=0||rect.top>=innerHeight||rect.right<=0||rect.left>=innerWidth||
      grid&&(rect.bottom<=grid.top||rect.top>=grid.bottom||rect.right<=grid.left||rect.left>=grid.right)){clear();return;}
    const foreground=document.elementsFromPoint(rect.left+rect.width/2,rect.top+rect.height/2)
      .find(element=>anchor!.contains(element)||element.closest('thead,.sticky-table-header'));
    if(foreground&&!anchor.contains(foreground)){clear();return;}
    close?.reposition(anchor);
  };
  document.addEventListener('scroll',reposition,true);
  window.addEventListener('resize',reposition);
  window.visualViewport?.addEventListener('resize',reposition);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){suppressed=shown;clear();}},true);
  return reposition;
}
