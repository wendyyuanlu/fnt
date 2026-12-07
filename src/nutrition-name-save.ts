import {createFoodCaptureContext,ingredientKey,ingredientSource,nutritionCandidates,nutritionFlow,updateDraftText,validateFoodCapture,withSavedNutritionSourceName,type DraftFood,type FoodCapture,type FoodCaptureContext,type IngredientIdentity,type NutritionBatch,type NutritionFlow,type NutritionItem} from './food-capture';
import {masterLogging} from './day-logging';
import {mealLogContext} from './meal-log';
import {clone,getCell,key,setInput,type Cell,type Sheet,type Table,type Workbook} from './model';
import {isPendingNutritionItem,nutritionItemInDays} from './nutrition-request-items';

interface NameCellTarget{sheet:string;table:string;row:string;column:string;field:string}
interface NameCellChange extends NameCellTarget{
  item:NutritionItem;name:string;before:Cell;
  ingredient?:IngredientIdentity;pending?:FoodCapture['ingredientEdits'][string];
}
interface NameDraftChange{row:string;before:DraftFood;names:Map<string,string>}
export interface PreparedNutritionNameSave{
  book:Workbook;source:Workbook;sourceBatch:NutritionBatch;batchSnapshot:string;
  batch:string;flow:NutritionFlow;revision:number;changedItems:string[];pendingItems:string[];
  cells:NameCellChange[];drafts:NameDraftChange[];
}
function nameCellReader(context:FoodCaptureContext){
  const writable=new Set(context.book.sheets),logs=new Map<string,{sheet:Sheet;table:Table;column:Table['columns'][number];rows:Set<string>}>();
  return(item:NutritionItem):NameCellTarget=>{
  let sheet:Sheet|undefined,table:Table|undefined,column:Table['columns'][number]|undefined;
  if(item.kind==='ingredient'){
    if(!item.reference||item.reference.table!==item.source.table||item.reference.row!==item.source.row)throw Error('The Ingredient name target changed.');
    const source=ingredientSource(context,item.reference);
    sheet=source.sheet;table=source.table;column=source.columns.get('food');
  }else if(item.kind==='logged'){
    let mapped=logs.get(item.source.table??'');
    if(!mapped){
      table=context.tablesById.get(item.source.table??'');sheet=table?context.sheetsById.get(table.sheet):undefined;
      if(!table||!sheet)throw Error('The original logged name target was removed.');
      const log=mealLogContext(context.book,sheet,context.engine),day=masterLogging(context.book,sheet);
      column=log.fields.get('food');
      if(log.table.id!==table.id||!column||[day.date.column,day.marker.column,day.label.column].includes(column.column))throw Error('Restore a separate Food field before saving names.');
      mapped={table,sheet,column,rows:new Set(table.rows)};logs.set(table.id,mapped);
    }
    ({table,sheet,column}=mapped);
    if(sheet.id!==item.source.sheet||!mapped.rows.has(item.source.row))throw Error('The original logged name target was removed.');
  }else throw Error('A Draft name is not a table-cell target.');
  if(!sheet||!table||!column||!writable.has(sheet)||item.source.sheet!==sheet.id)throw Error('The source name field is missing, archived or no longer writable.');
  const cell=getCell(sheet,item.source.row,column.column);
  if(cell.formula||cell.binding)throw Error('A calculated or linked name cannot be replaced. Edit its original source instead.');
  return{sheet:sheet.id,table:table.id,row:item.source.row,column:column.column,field:column.id};
  };
}
function pendingName(book:Workbook,identity:IngredientIdentity,expected:string){
  const pending=book.foodCapture?.ingredientEdits[ingredientKey(identity)];
  if(pending&&[pending.values.food,pending.base.food].some(name=>name!==undefined&&name!==expected))throw Error('The Ingredient has a different pending name. Apply or discard its draft edits before saving reviewed names.');
  return pending;
}
function draftNameText(change:NameDraftChange):string{
  const food=change.before;
  if(food.mode!=='multi'){
    const name=change.names.get(food.id);
    if(name===undefined||change.names.size!==1)throw Error('The original Draft name identity changed.');
    return name;
  }
  const text=food.values.food??'',lines=text.split(/\r?\n/),separators=text.match(/\r?\n/g)??[];
  if(lines.length!==food.parts.length||food.parts.some((part,index)=>part.text!==lines[index]))throw Error('The Multi Draft line layout changed. Review it before saving names.');
  const ids=new Set(food.parts.map(part=>part.id));
  for(const [id,name]of change.names){
    if(!ids.has(id)||/[\r\n]/.test(name))throw Error('Keep each existing Multi dish on its own line before saving names.');
  }
  return food.parts.map((part,index)=>(index?separators[index-1]:'')+(change.names.get(part.id)??part.text)).join('');
}
export function prepareNutritionNameSave(book:Workbook,flow:NutritionFlow='master'):PreparedNutritionNameSave{
  const batch=nutritionFlow(book,flow)?.builder;
  if(!batch)throw Error('Open a nutrition batch first.');
  const context=createFoodCaptureContext(book),candidates=new Map(nutritionCandidates(book,batch.days,context,flow).map(item=>[item.key,item]));
  const readCell=nameCellReader(context),foods=new Map(book.foodCapture?.foods.map(food=>[food.id,food]));
  const cells=new Map<string,NameCellChange>(),drafts=new Map<string,NameDraftChange>(),updates:{index:number;item:NutritionItem}[]=[];
  const days=new Set(batch.days),pendingItems:string[]=[];
  batch.items.forEach((item,index)=>{
    if(!item.selected||!nutritionItemInDays(item,days))return;
    if(isPendingNutritionItem(item)){pendingItems.push(item.id);return;}
    const current=candidates.get(item.key);
    if(!current||current.kind!==item.kind||current.fingerprint!==item.fingerprint)throw Error('The captured source changed. Review a fresh batch before saving names.');
    const updated=withSavedNutritionSourceName(item,item.name);
    if(item.name===(item.savedSourceName??item.originalName))return;
    if(item.kind==='draft'){
      const food=foods.get(item.source.row);
      if(!food||!item.source.part)throw Error('The original Draft name identity was removed.');
      let change=drafts.get(food.id);
      if(!change){change={row:food.id,before:clone(food),names:new Map()};drafts.set(food.id,change);}
      if(change.names.has(item.source.part)&&change.names.get(item.source.part)!==item.name)throw Error('Two reviewed names conflict for the same Draft.');
      change.names.set(item.source.part,item.name);
    }else{
      const target=readCell(item),identity=JSON.stringify([target.sheet,target.row,target.column]),existing=cells.get(identity);
      if(existing&&existing.name!==item.name)throw Error('Two reviewed names conflict for the same source cell.');
      const sheet=context.sheetsById.get(target.sheet)!;
      const pending=item.kind==='ingredient'?pendingName(book,item.reference!,item.savedSourceName??item.originalName):undefined;
      const change:NameCellChange=existing??{...target,item,name:item.name,before:clone(getCell(sheet,target.row,target.column))};
      if(item.kind==='ingredient'){change.ingredient={...item.reference!};change.pending=pending?clone(pending):undefined;}
      cells.set(identity,change);
    }
    updates.push({index,item:updated});
  });
  const texts=new Map([...drafts].map(([id,change])=>[id,draftNameText(change)]));
  const next=updates.length?clone(book):book;
  if(updates.length){
    const sheets=new Map(next.sheets.map(sheet=>[sheet.id,sheet])),foods=new Map(next.foodCapture!.foods.map(food=>[food.id,food]));
    for(const change of cells.values()){
      const sheet=sheets.get(change.sheet)!;
      setInput(next,sheet,change.row,change.column,"'"+change.name);
      const literal=getCell(sheet,change.row,change.column),cell={...change.before,...literal};
      for(const field of ['original','spillHint','dateLiteral','fractionInput','fractionLiteral'] as const)if(!(field in literal))delete cell[field];
      sheet.cells[key(change.row,change.column)]=cell;
      if(change.ingredient&&change.pending){
        const pending=next.foodCapture!.ingredientEdits[ingredientKey(change.ingredient)];
        if(pending.values.food!==undefined)pending.values.food=change.name;
        if(pending.base.food!==undefined)pending.base.food=change.name;
      }
    }
    for(const change of drafts.values()){
      const food=foods.get(change.row)!;
      if(food.mode==='multi'){
        for(const part of food.parts)part.text=change.names.get(part.id)??part.text;
        food.values.food=texts.get(food.id)!;
      }else updateDraftText(food,texts.get(food.id)!);
    }
    const target=nutritionFlow(next,flow)!.builder!;
    for(const update of updates)target.items[update.index]=update.item;
    const renamed=new Map(updates.map(update=>[update.item.key,update.item]));
    for(const entry of nutritionFlow(next,flow)!.requestHistory??[]){
      const additions:[string,string][]=[];
      for(const original of entry.batch.items){
        if(isPendingNutritionItem(original))continue;
        const updated=renamed.get(original.key);
        if(updated?.savedSourceName===undefined)continue;
        const expected=withSavedNutritionSourceName(original,updated.savedSourceName);
        if(expected.fingerprint===updated.fingerprint)additions.push([original.id,updated.savedSourceName]);
      }
      if(additions.length)entry.sourceNames={...entry.sourceNames,...Object.fromEntries(additions)};
    }
    validateFoodCapture(next.foodCapture);
  }
  return{book:next,source:book,sourceBatch:batch,batchSnapshot:JSON.stringify(batch),batch:batch.id,flow,revision:book.revision,changedItems:updates.map(update=>update.item.id),pendingItems,cells:[...cells.values()],drafts:[...drafts.values()]};
}
export function assertNutritionNameSaveSource(book:Workbook,prepared:PreparedNutritionNameSave):void{
  const batch=nutritionFlow(book,prepared.flow)?.builder;
  if(!batch||book!==prepared.source||book.revision!==prepared.revision||batch!==prepared.sourceBatch||JSON.stringify(batch)!==prepared.batchSnapshot)throw Error('The prepared name-save source changed. Review the current batch before saving.');
  const context=createFoodCaptureContext(book),candidates=new Map(nutritionCandidates(book,batch.days,context,prepared.flow).map(item=>[item.key,item]));
  const readCell=nameCellReader(context),foods=new Map(book.foodCapture?.foods.map(food=>[food.id,food]));
  const changed=new Set(prepared.changedItems);
  for(const item of batch.items)if(changed.has(item.id)&&candidates.get(item.key)?.fingerprint!==item.fingerprint)throw Error('A source changed before its reviewed name could be saved.');
  for(const change of prepared.cells){
    const target=readCell(change.item),sheet=context.sheetsById.get(target.sheet)!;
    if(JSON.stringify(target)!==JSON.stringify({sheet:change.sheet,table:change.table,row:change.row,column:change.column,field:change.field})||JSON.stringify(getCell(sheet,target.row,target.column))!==JSON.stringify(change.before))throw Error('The source name cell or mapping changed before saving.');
    if(change.ingredient&&JSON.stringify(book.foodCapture?.ingredientEdits[ingredientKey(change.ingredient)])!==JSON.stringify(change.pending))throw Error('The pending Ingredient editor changed before saving names.');
  }
  for(const change of prepared.drafts)if(JSON.stringify(foods.get(change.row))!==JSON.stringify(change.before))throw Error('The Draft or its line identities changed before saving names.');
}
