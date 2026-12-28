import {dropdownOptionsKey,mountDropdownField,mountDropdownOptions,mountDropdownPopup} from './dropdown-ui';
import {ingredientKey,ingredientList,type IngredientIdentity} from './food-capture';
import type {Engine} from './formula';
import type {Workbook} from './model';

export function mountIngredientPicker(trigger:HTMLButtonElement|HTMLInputElement|HTMLTableCellElement,host:{
  book:()=>Workbook;engine:()=>Engine;error:(error:unknown)=>void;
  selection:()=>Iterable<IngredientIdentity>;choose:(identity:IngredientIdentity)=>boolean;
  reverseMissing?:boolean;
  nutritionFilter?:boolean;
  scope?:()=>unknown;
}){
  const render:Parameters<typeof mountDropdownPopup>[2]=(panel,position,close,popup)=>{
    const filter=host.nutritionFilter===false?undefined:document.createElement('div'),options=document.createElement('div');
    if(filter){filter.className='button-row';panel.replaceChildren(filter,options);}
    else panel.replaceChildren(options);
    const book=host.book(),scope=host.scope?.(),choices=ingredientList(book,host.engine()),missing=choices.filter(item=>item.missing.length);
    const selected=new Set([...host.selection()].map(ingredientKey));
    if(host.reverseMissing)missing.reverse();
    let needs=false,dispose:(()=>void)|undefined;
    const draw=()=>{
      dispose?.();
      if(filter){
        filter.replaceChildren();
        for(const [label,value]of [['All',false],['Needs nutrition',true]] as const){
          const button=document.createElement('button');button.type='button';button.textContent=label;
          button.setAttribute('aria-pressed',String(needs===value));button.onclick=()=>{needs=value;draw();};filter.append(button);
        }
      }
      const view=mountDropdownOptions(options,{choices:needs?missing:choices,name:'Ingredients',
        value:item=>item.values.food??'',selected:item=>selected.has(ingredientKey({table:item.table.id,row:item.row})),position,
        choose:item=>{
          try{
            if(host.book()!==book||host.scope?.()!==scope)throw Error('The workbook or request changed. Reopen the Ingredients picker.');
            if(host.choose({table:item.table.id,row:item.row}))close();
          }catch(error){host.error(error);}
        },
        renderOption:(button,item)=>{if(item.missing.length){const tag=document.createElement('span');tag.className='count';tag.textContent='Needs nutrition';button.append(' ',tag);}}
      });
      dispose=view.dispose;popup.onkeydown=event=>dropdownOptionsKey(event,view.search,view.list);
      position();view.search.focus({preventScroll:true});
    };
    draw();return()=>dispose?.();
  };
  return trigger instanceof HTMLInputElement
    ?mountDropdownField(trigger,'Ingredients',render,380)
    :mountDropdownPopup(trigger,'Ingredients',render,380);
}
