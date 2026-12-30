import {describe,expect,it} from 'vitest';
import {syntheticConverterBook} from './converter-polish-fixture';
import {addDraftFood,addDraftIngredient,captureData,ingredientList,setRestaurant} from '../src/food-capture';
import {addMealIngredient} from '../src/meal-log';
import {confirmedIngredientValues,ingredientReferenceValues,promotedIngredientValues,type IngredientReference} from '../src/ingredient-promotion';
import {setInput} from '../src/model';

describe('confirmed Ingredient reference',()=>{
  it('distinguishes per-piece grams from an already-total serving',()=>{
    const promotion=promotedIngredientValues({food:'Synthetic dumpling (8x 25g)'},'Synthetic kitchen (Fictional city)');
    expect(promotion.values).toMatchObject({food:'Synthetic dumpling (Synthetic kitchen)',weight:'200',amount:'8',unit:'each',notes:'Restaurant: Fictional city'});
    expect(promotion.reference).toEqual({weight:'25',amount:'8',unit:'each',totalWeight:false});
    expect(ingredientReferenceValues({...promotion.reference!,amount:'2'}).weight).toBe('50');
    expect(ingredientReferenceValues({...promotion.reference!,amount:'2',totalWeight:true}).weight).toBe('25');
    expect(promotedIngredientValues({food:'1 Meat bun (55g raw frozen weight)'},'Synthetic kitchen').values).toMatchObject({food:'Meat bun (Synthetic kitchen)',weight:'55',amount:'1',unit:'each',notes:'55g raw frozen weight'});
  });
  it('scales all known nutrients to an edited total and rejects invalid quantities',()=>{
    expect(confirmedIngredientValues({food:'Dated dish 2026-12-29',weight:'20',calories:'40',protein:'2'},{weight:'20',amount:'3',unit:'each',totalWeight:false,food:'Reviewed dish 2026-12-29',notes:'Edited notes'})).toMatchObject({food:'Reviewed dish 2026-12-29',weight:'60',calories:'120',protein:'6',notes:'Edited notes'});
    for(const grams of ['','0','-1','Infinity'])expect(()=>ingredientReferenceValues({weight:grams,amount:'2',unit:'each',totalWeight:false})).toThrow();
  });
  it.each(['draft','logged'] as const)('saves edited name/Notes and rejects invalid edits without %s data loss',kind=>{
    const book=syntheticConverterBook(),data=captureData(book);data.foods=[];delete data.builder;
    const original='2 14g Synthetic cookie',restaurant='Synthetic kitchen (Fictional city)';
    let promote:(reference:IngredientReference)=>{table:string;row:string};
    if(kind==='draft'){
      const food=addDraftFood(book,45000);food.values={food:original};setRestaurant(book,food,restaurant);
      promote=reference=>addDraftIngredient(book,food,undefined,reference);
    }else{
      const sheet=book.sheets[0],table=book.tables[0],row=table.rows[1],fields=sheet.mealLog!.fields;
      for(const field of ['food','weight','amount','unit','calories'] as const){
        const column=table.columns.find(column=>column.id===fields[field])!;
        setInput(book,sheet,row,column.column,field==='food'?"'"+original:'');
      }
      const details={};setRestaurant(book,details,restaurant);data.loggedDetails={[`${table.id}:${row}`]:details};
      promote=reference=>addMealIngredient(book,sheet,row,reference);
    }
    const reference={weight:'14',amount:'2',unit:'each',totalWeight:false,food:'Reviewed cookie (Synthetic kitchen)',notes:'Edited notes\nSecond line'};
    const before=structuredClone(book);
    expect(()=>promote({...reference,food:' '})).toThrow('Enter an ingredient name');
    expect(book).toEqual(before);
    const identity=promote(reference),saved=ingredientList(book).find(item=>item.table.id===identity.table&&item.row===identity.row)!;
    expect(saved.values).toMatchObject({food:reference.food,weight:'28',amount:'2',unit:'each'});
    expect(data.ingredientDetails[`${identity.table}:${identity.row}`]).toMatchObject({notes:reference.notes,origin:{kind,food:original}});
  });
});
