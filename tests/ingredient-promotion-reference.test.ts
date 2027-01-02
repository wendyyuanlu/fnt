import {describe,expect,it} from 'vitest';
import {syntheticConverterBook} from './converter-polish-fixture';
import {addDraftFood,addDraftIngredient,captureData,ingredientList,setRestaurant} from '../src/food-capture';
import {addMealIngredient} from '../src/meal-log';
import {confirmedIngredientValues,ingredientReferenceValues,promotedIngredientValues,type IngredientReference} from '../src/ingredient-promotion';
import {setInput} from '../src/model';

describe('confirmed Ingredient reference',()=>{
  it.each([
    ['3/4','0.75','112.5'],['1/2','0.5','75'],['1 1/2','1.5','225'],['¾','0.75','112.5'],
  ])('parses fractional serving %s without losing its per-piece reference',(count,amount,weight)=>{
    const promotion=promotedIngredientValues({food:`${count} 150g Synthetic bun (large, juicy and lean)`},'Synthetic kitchen');
    expect(promotion.values).toMatchObject({food:'Synthetic bun (Synthetic kitchen)',weight,amount,unit:'each',notes:'large, juicy and lean'});
    expect(promotion.reference).toEqual({weight:'150',amount,unit:'each',totalWeight:false});
    expect(ingredientReferenceValues(promotion.reference!)).toEqual({weight,amount,unit:'each'});
    expect(ingredientReferenceValues({...promotion.reference!,amount:count})).toEqual({weight,amount,unit:'each'});
  });
  it('preserves a conflicting entered total and nutrients for a fractional serving',()=>{
    const promotion=promotedIngredientValues({food:'Synthetic bun (3/4x 150g)',weight:'120',amount:'3/4',calories:'240'},'');
    expect(promotion.values).toMatchObject({food:'Synthetic bun',weight:'120',amount:'3/4',unit:'each',calories:'240'});
    expect(promotion.values.notes).toContain('Serving: 3/4x 150g');
    expect(promotion.reference).toEqual({weight:'120',amount:'3/4',unit:'each',totalWeight:true});
    expect(confirmedIngredientValues(promotion.values,promotion.reference)).toMatchObject({weight:'120',amount:'0.75',calories:'240'});
  });
  it.each(['1/0','-1/2','0/3'])('rejects an invalid fractional serving %s',count=>{
    expect(()=>promotedIngredientValues({food:`${count} 150g Synthetic bun`},'')).toThrow('positive');
  });
  it('does not invent grams for a fractional count without a measured serving',()=>{
    const promotion=promotedIngredientValues({food:'1/2 Synthetic bun (with cheese)'},'');
    expect(promotion.values).toMatchObject({food:'Synthetic bun',amount:'0.5',unit:'each',notes:'with cheese'});
    expect(promotion.values.weight).toBeUndefined();
  });
  it.each([
    {food:'1 Synthetic pineapple bun (medium size, fatty pork, one pineapple slice)',weight:'152',expected:{food:'Synthetic pineapple bun (Synthetic kitchen)',weight:'152',amount:'1',unit:'each'},notes:'medium size, fatty pork, one pineapple slice'},
    {food:'3x Synthetic rice dumpling (ground pork, no shrimp)',expected:{food:'Synthetic rice dumpling (Synthetic kitchen)',amount:'3',unit:'each'},notes:'ground pork, no shrimp'},
    {food:'Synthetic tofu (lightly breaded + deep fried, 8x 2.5cm cubes, 15g each)',expected:{food:'Synthetic tofu (Synthetic kitchen)',weight:'120',amount:'8',unit:'each'},notes:'lightly breaded + deep fried, 8x 2.5cm cubes, 15g each'},
    {food:'Handmade synthetic dumpling, pork + cabbage 8x 25g. Boiled: 228g',expected:{food:'Handmade synthetic dumpling (Synthetic kitchen)',weight:'200',amount:'8',unit:'each'},notes:'pork + cabbage'},
  ])('separates explicit serving and description in $food',({food,weight,expected,notes})=>{
    const promotion=promotedIngredientValues({food,...(weight?{weight}:{})},'Synthetic kitchen (Fictional city)');
    expect(promotion.values).toMatchObject(expected);expect(promotion.values.notes).toContain(notes);
    expect(promotion.values.notes).toContain('Restaurant: Fictional city');
    if(!('weight'in expected))expect(promotion.values.weight).toBeUndefined();
  });
  it.each([
    {weight:'200'},
    {amount:'8'},
    {unit:'each'},
    {weight:'200',amount:'8',unit:'each'},
  ])('fills missing serving fields and uses per-piece reference when stored fields agree: %j',fields=>{
    const promotion=promotedIngredientValues({food:'Synthetic dumpling 8x 25g',...fields},'');
    expect(promotion.values).toMatchObject({food:'Synthetic dumpling',weight:'200',amount:'8',unit:'each'});
    expect(promotion.reference).toEqual({weight:'25',amount:'8',unit:'each',totalWeight:false});
  });
  it('preserves an authoritative conflicting total and nutrients while filling explicit count and Unit',()=>{
    const promotion=promotedIngredientValues({food:'Synthetic dumpling 8x 25g',weight:'228',calories:'300'},'');
    expect(promotion.values).toMatchObject({food:'Synthetic dumpling',weight:'228',amount:'8',unit:'each',calories:'300'});
    expect(promotion.values.notes).toContain('Serving: 8x 25g');
    expect(promotion.reference).toEqual({weight:'228',amount:'8',unit:'each',totalWeight:true});
  });
  it('does not use an ingredient amount in a description as the dish serving or strip a date',()=>{
    expect(promotedIngredientValues({food:'Synthetic bun 2026-12-29 (one pineapple slice, 15g pork)'},'').values).toMatchObject({food:'Synthetic bun 2026-12-29',notes:'one pineapple slice, 15g pork'});
    expect(promotedIngredientValues({food:'Synthetic bun (2026-12-29)'},'').values.food).toBe('Synthetic bun (2026-12-29)');
    expect(promotedIngredientValues({food:'Synthetic bun (11/26)'},'').values.food).toBe('Synthetic bun (11/26)');
    expect(promotedIngredientValues({food:'homemade 16g Synthetic bread, no added sugar'},'').values).toMatchObject({food:'homemade Synthetic bread',weight:'16',amount:'16',unit:'g',notes:'no added sugar'});
  });
  it.each(['3x3cm cubes, 15g each','3x 3x 3cm cubes, 15g each'])('does not turn geometric dimensions into a piece count: %s',description=>{
    const promotion=promotedIngredientValues({food:`Synthetic tofu (${description})`},'');
    expect(promotion.values).toEqual({food:'Synthetic tofu',notes:description});
    expect(promotion.reference).toBeUndefined();
  });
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
    for(const grams of ['0','-1','Infinity'])expect(()=>ingredientReferenceValues({weight:grams,amount:'2',unit:'each',totalWeight:false})).toThrow();
  });
  it.each([
    {weight:'',amount:'',unit:''},{weight:'',amount:'2',unit:''},
    {weight:'',amount:'',unit:'each'},{weight:'40',amount:'',unit:''},
    {weight:'40',amount:'',unit:'each'},{weight:'40',amount:'2',unit:''},
  ])('accepts independently omitted Ingredient quantities without inventing values: %j',fields=>{
    expect(ingredientReferenceValues({...fields,totalWeight:true})).toEqual(fields);
    expect(confirmedIngredientValues({food:'Synthetic serving',weight:'20',calories:'40'}, {...fields,totalWeight:true}))
      .toMatchObject({...fields,calories:fields.weight?'80':'40'});
  });
  it.each(['0','-1','not a number','Infinity'])('rejects an invalid supplied Amount without requiring omitted fields: %s',amount=>{
    expect(()=>ingredientReferenceValues({weight:'',amount,unit:'',totalWeight:true})).toThrow('positive amount');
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
