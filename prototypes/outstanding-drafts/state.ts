import {captureData,createFoodCaptureContext,ingredientRecord,numberValue,nutrients,scaledDraft,type DraftFood,type FoodValues,type IngredientIdentity,type NutritionTarget} from './frozen/src/food-capture';
import {excelDate,excelDateText,parseDateInput} from './frozen/src/dates';
import {Engine} from './frozen/src/formula';
import {blankSheet,clone,setInput,type Workbook} from './frozen/src/model';

export interface LoggedDraft{
  id:string;draftId:string;date:number;target:NutritionTarget;values:FoodValues;
  ingredient?:IngredientIdentity;restaurant?:string;restaurantText?:string;
}
export interface DemoState{schema:1;book:Workbook;logged:LoggedDraft[];failSoup:boolean}
export interface DraftReadiness{ready:boolean;values:FoodValues;issues:string[]}
export const demoDay=excelDate(2026,11,30)!;
export const dateText=(day:number)=>excelDateText(day)??'Invalid date';
export const destination={sheet:'demo-master-sheet',table:'demo-master'};
export function validDate(day:number):boolean{return Number.isSafeInteger(day)&&parseDateInput(dateText(day))===day;}
export function validTarget(book:Workbook,target:NutritionTarget|undefined):target is NutritionTarget{
  return!!target&&book.sheets.some(sheet=>sheet.id===target.sheet)&&book.tables.some(table=>table.id===target.table&&table.sheet===target.sheet&&table.name==='Master');
}
export function readiness(state:DemoState,food:DraftFood,target=food.loggingTarget):DraftReadiness{
  const issues:string[]=[];
  let resolved:ReturnType<typeof scaledDraft>;
  try{resolved=scaledDraft(state.book,food,createFoodCaptureContext(state.book,new Engine(state.book)));}
  catch(error){return{ready:false,values:food.values,issues:[error instanceof Error?error.message:String(error)]};}
  if(!resolved.values.food?.trim())issues.push('Add a food name.');
  if(resolved.issue)issues.push(resolved.issue);
  const missing=food.ingredient&&resolved.issue?nutrients.filter(field=>numberValue(ingredientRecord(state.book,food.ingredient!).values[field])===undefined&&!food.values[field]?.trim()):resolved.missing;
  if(missing.length)issues.push('Needs nutrition: '+missing.join(', ')+'.');
  if(nutrients.some(field=>{const value=numberValue(resolved.values[field]);return value!==undefined&&value<0;}))issues.push('Nutrition must be finite and nonnegative.');
  const weight=numberValue(food.values.weight),amount=numberValue(food.values.amount);
  if(!(weight!==undefined&&weight>0||amount!==undefined&&amount>0&&!!food.values.unit?.trim()))issues.push('Enter consumed grams or a positive amount and unit.');
  for(const field of ['weight','amount'] as const)if(food.values[field]?.trim()&&(numberValue(food.values[field])===undefined||numberValue(food.values[field])!<=0))issues.push('Consumed quantities must be positive finite numbers.');
  if(!validTarget(state.book,target))issues.push('Choose an available Master destination.');
  return{ready:issues.length===0,values:resolved.values,issues:[...new Set(issues)]};
}
export const outstanding=(state:DemoState)=>captureData(state.book).foods.filter(food=>!state.logged.some(entry=>entry.draftId===food.id));
export function simulateLog(state:DemoState,items:{draftId:string;date:number;target:NutritionTarget}[]){
  const results:{draftId:string;kind:'logged'|'duplicate'|'error';message:string;entry?:LoggedDraft}[]=[];
  for(const item of items){
    const previous=state.logged.find(entry=>entry.draftId===item.draftId);
    if(previous){results.push({draftId:item.draftId,kind:'duplicate',message:'Already logged. No second entry created.',entry:previous});continue;}
    const food=captureData(state.book).foods.find(food=>food.id===item.draftId);
    if(!food){results.push({draftId:item.draftId,kind:'error',message:'Draft no longer available. Nothing logged.'});continue;}
    const check=readiness(state,food,item.target);
    if(!validDate(item.date)||!check.ready){results.push({draftId:item.draftId,kind:'error',message:!validDate(item.date)?'Choose a valid log date.':check.issues.join(' ')});continue;}
    if(state.failSoup&&food.id==='draft-soup'){results.push({draftId:food.id,kind:'error',message:'Simulated save error. This draft and its links are retained; retry when ready.'});continue;}
    const entry:LoggedDraft={id:'demo-log-'+food.id,draftId:food.id,date:item.date,target:clone(item.target),values:clone(check.values),ingredient:clone(food.ingredient),restaurant:food.restaurant,restaurantText:food.restaurantText};
    state.logged.push(entry);results.push({draftId:food.id,kind:'logged',message:'Logged in this simulation.',entry});
  }
  return results;
}
export function completeOatsNutrition(state:DemoState){
  const sheet=state.book.sheets.find(sheet=>sheet.id==='demo-ingredients-sheet')!;
  const values={calories:389,protein:16.9,fat:6.9,carbs:66.3,sugar:.9,sodium:2};
  for(const [field,value]of Object.entries(values))setInput(state.book,sheet,'ingredient-oats',field,String(value));
}
export function createDemoState():DemoState{
  const fields={food:'Ingredients',weight:'Serving (g)',amount:'Conversion Amount',unit:'Conversion Unit',calories:'Calories',protein:'Protein',fat:'Fat',carbs:'Carbs',sugar:'Sugar',sodium:'Sodium'};
  const ingredients=blankSheet('Ingredients',4,Object.keys(fields).length);ingredients.id='demo-ingredients-sheet';
  ingredients.rows=['ingredient-header','ingredient-oats','ingredient-yogurt','ingredient-soup'].map(id=>({id}));
  ingredients.columns=Object.entries(fields).map(([id,name])=>({id,label:name}));
  const master=blankSheet('Master',8,6);master.id=destination.sheet;
  const book:Workbook={schema:1,id:'outstanding-drafts-synthetic',title:'Fnt · invented food journal',revision:0,names:[],pickerSources:{},sheets:[master,ingredients],tables:[
    {id:destination.table,name:'Master',sheet:master.id,header:master.rows[0].id,rows:master.rows.slice(1).map(row=>row.id),columns:['Date','Food','Calories','Protein','Grams','Notes'].map((name,index)=>({id:'master-'+index,name,column:master.columns[index].id}))},
    {id:'demo-ingredients',name:'Ingredients',sheet:ingredients.id,header:'ingredient-header',rows:['ingredient-oats','ingredient-yogurt','ingredient-soup'],columns:Object.entries(fields).map(([id,name])=>({id,name,column:id}))},
  ]};
  const data=captureData(book);data.selectedDate=demoDay;
  data.restaurants=[{id:'restaurant-home',name:'Home kitchen'},{id:'restaurant-garden',name:'Garden café'}];
  for(const [row,name,values]of [
    ['ingredient-oats','Rolled oats',{weight:'100',unit:'g'}],
    ['ingredient-yogurt','Greek yogurt',{weight:'100',unit:'g',calories:'97',protein:'9',fat:'5',carbs:'3.8',sugar:'3.8',sodium:'35'}],
    ['ingredient-soup','Tomato soup',{weight:'100',unit:'g',calories:'45',protein:'1.2',fat:'1.5',carbs:'7',sugar:'4',sodium:'240'}],
  ] as const){
    for(const [field,value]of Object.entries({food:name,...values}))setInput(book,ingredients,row,field,value);
  }
  data.foods=[
    {id:'draft-oats',date:demoDay-2,mode:'ingredient',values:{weight:'60',notes:'Captured Saturday. Ingredient nutrition was missing.'},ingredient:{table:'demo-ingredients',row:'ingredient-oats'},restaurant:'restaurant-home',loggingTarget:clone(destination),parts:[],photos:[]},
    {id:'draft-yogurt',date:demoDay-1,mode:'ingredient',values:{weight:'170',notes:'Breakfast'},ingredient:{table:'demo-ingredients',row:'ingredient-yogurt'},restaurant:'restaurant-home',loggingTarget:clone(destination),parts:[],photos:[]},
    {id:'draft-quantity',date:demoDay-1,mode:'ingredient',values:{notes:'Nutrition is complete; consumed quantity still missing.'},ingredient:{table:'demo-ingredients',row:'ingredient-yogurt'},restaurant:'restaurant-home',loggingTarget:clone(destination),parts:[],photos:[]},
    {id:'draft-soup',date:demoDay,mode:'ingredient',values:{weight:'250',notes:'Demonstrates a retryable partial save.'},ingredient:{table:'demo-ingredients',row:'ingredient-soup'},restaurant:'restaurant-garden',loggingTarget:clone(destination),parts:[],photos:[]},
    {id:'draft-destination',date:demoDay,mode:'ingredient',values:{weight:'100'},ingredient:{table:'demo-ingredients',row:'ingredient-yogurt'},restaurant:'restaurant-home',loggingTarget:{sheet:'removed-sheet',table:'removed-master'},parts:[],photos:[]},
  ];
  return{schema:1,book,logged:[],failSoup:false};
}
