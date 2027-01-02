import {ingredientReferenceValues,promotedIngredientValues,type IngredientReference} from './ingredient-promotion';
import type {MealField} from './meal-fields';

const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));

export function reviewIngredientPromotion(
  dialog:(title:string,html:string,mount:(surface:HTMLDialogElement)=>void)=>HTMLDialogElement,
  values:Partial<Record<MealField,string>>,restaurant:string,confirm:(reference:IngredientReference)=>boolean,
):void{
  const promotion=promotedIngredientValues(values,restaurant),initial=promotion.reference??{
    weight:promotion.values.weight??'',amount:promotion.values.amount??'',unit:promotion.values.unit??'',totalWeight:true,
  };
  dialog('Add as ingredient',`<form data-ingredient-promotion><div class="meal-log-fields"><label class="meal-log-field meal-log-field-wide source-description-ui"><span>Ingredient</span><span class="source-description"><span class="meal-log-input"><input name="food" aria-label="Ingredient" value="${esc(promotion.values.food)}" required></span><small class="capture-original" data-original-name>${esc(values.food)}</small></span></label><label class="meal-log-field meal-log-field-wide"><span>Notes</span><span class="meal-log-input"><textarea name="notes" aria-label="Notes" rows="3">${esc(promotion.values.notes)}</textarea></span></label>${(['weight','amount','unit'] as const).map(field=>`<label class="meal-log-field"><span>${field==='weight'?'Grams':field==='amount'?'Amount':'Unit'}</span><span class="meal-log-input"><input name="${field}" aria-label="${field==='weight'?'Grams':field==='amount'?'Amount':'Unit'}" value="${esc(initial[field])}" ${field==='unit'?'':'inputmode="decimal"'}></span></label>`).join('')}</div><label class="inline"><input type="checkbox" name="totalWeight" ${initial.totalWeight?'checked':''}><span data-reference-total role="status">Total weight</span></label><p class="muted">Grams, Amount and Unit are optional. Leave them blank to ask Gemini to estimate the weight in Get nutrition.</p><p class="bad" data-reference-error role="alert" hidden></p><div class="button-row"><button type="submit" class="primary">Add ingredient</button><button type="button" data-cancel>Cancel</button></div></form>`,surface=>{
    const form=surface.querySelector('form')!,error=surface.querySelector<HTMLElement>('[data-reference-error]')!,total=surface.querySelector<HTMLElement>('[data-reference-total]')!;
    const input=(name:string)=>form.elements.namedItem(name) as HTMLInputElement;
    const reference=():IngredientReference=>({weight:input('weight').value,amount:input('amount').value,unit:input('unit').value,totalWeight:input('totalWeight').checked,food:input('food').value,notes:(form.elements.namedItem('notes') as HTMLTextAreaElement).value});
    const update=()=>{
      const current=reference();
      try{const grams=ingredientReferenceValues(current).weight;total.textContent=current.totalWeight||!grams?'Total weight':`Total weight: ${grams}g`;error.hidden=true;}
      catch(cause){total.textContent='Total weight';error.textContent=cause instanceof Error?cause.message:String(cause);error.hidden=false;}
    };
    form.addEventListener('input',update);form.addEventListener('change',update);update();
    surface.querySelector<HTMLButtonElement>('[data-cancel]')!.onclick=()=>surface.close();
    form.onsubmit=event=>{
      event.preventDefault();
      try{const current=reference();ingredientReferenceValues(current);if(confirm(current))surface.close();}
      catch(cause){error.textContent=cause instanceof Error?cause.message:String(cause);error.hidden=false;}
    };
  });
}
