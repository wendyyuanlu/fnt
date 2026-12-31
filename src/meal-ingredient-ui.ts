import {scalar,Engine} from './formula';
import {mealIngredientSource,saveMealIngredient} from './meal-ingredient';
import type {Workbook} from './model';

interface Host{
  current:()=>Workbook;
  dialog:(title:string,html:string,mount:(dialog:HTMLDialogElement)=>void)=>HTMLDialogElement;
  change:(label:string,operation:()=>void)=>boolean;
  seeIngredient:(row:string)=>void;
}
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
export function openMealIngredient(host:Host,meal:string):void{
  const book=host.current(),c=mealIngredientSource(book,meal),engine=new Engine(book);
  const existing=book.ingredientRelationships?.mealIngredients.find(link=>link.meal===meal&&c.ingredients.rows.includes(link.ingredient));
  const read=(field:string)=>existing?scalar(engine.cell(c.source.id,existing.ingredient,c.origin.get(field)!)):undefined;
  host.dialog(existing?'Edit linked meal ingredient':'Add meal as ingredient',`
    <div class="meal-log-fields">
      <label class="meal-log-field"><span>Ingredient name</span><input aria-label="Ingredient name" data-linked-meal-name value="${esc(read('food')??c.name)}"></label>
      <label class="meal-log-field"><span>Grams</span><span class="meal-log-input"><input aria-label="Whole meal grams" data-linked-meal-amount type="number" min="0.01" step="any" inputmode="decimal" value="${esc(read('weight')??'')}"></span></label>
    </div>
    <p role="alert" data-linked-meal-error hidden></p>
    <footer class="button-row dialog-actions"><span class="panel-footer-controls"><button type="button" class="primary" data-save-linked-meal>${existing?'Apply':'Create linked ingredient'}</button></span></footer>
  `,dialog=>{
    const error=dialog.querySelector<HTMLElement>('[data-linked-meal-error]')!;
    dialog.querySelectorAll<HTMLInputElement>('[data-linked-meal-name],[data-linked-meal-amount]').forEach(input=>input.addEventListener('input',()=>{error.hidden=true;}));
    dialog.querySelector<HTMLButtonElement>('[data-save-linked-meal]')!.onclick=()=>{
      const name=dialog.querySelector<HTMLInputElement>('[data-linked-meal-name]')!.value;
      const amount=Number(dialog.querySelector<HTMLInputElement>('[data-linked-meal-amount]')!.value);
      try{
        saveMealIngredient(structuredClone(host.current()),meal,name,amount);
        let ingredient:string|undefined;
        if(host.change('Save linked meal ingredient',()=>{ingredient=saveMealIngredient(host.current(),meal,name,amount);})){
          dialog.close();
          host.dialog('Ingredient linked',`<p>${esc(name.trim())} linked.</p><footer class="button-row dialog-actions"><span class="panel-footer-controls"><button type="button" class="primary" data-see-linked-ingredient>See ingredient</button></span></footer>`,receipt=>{
            receipt.querySelector<HTMLButtonElement>('[data-see-linked-ingredient]')!.onclick=()=>{receipt.close();host.seeIngredient(ingredient!);};
          });
        }
      }catch(failure){error.textContent=failure instanceof Error?failure.message:String(failure);error.hidden=false;}
    };
  });
}
