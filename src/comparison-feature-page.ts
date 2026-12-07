import './style.css';
import {allSheets,clone} from './model';
import {Engine} from './formula';
import {nutritionFlow,isIngredientsSheet} from './food-capture';
import {mountDraftPanel} from './draft-ui';
import {mountNutritionPanel} from './nutrition-ui';
import {mountConverterPanel,type ConverterPanelHost} from './nutrition-converter-ui';
import {mountIngredientsPanel} from './ingredients-ui';
import {createPhotoUI} from './photo-ui';
import {mountMealLog,type FoodPanel,type MealLogHost,type MealLogTab} from './meal-log-ui';
import {workbookToolbarHtml} from './workbook-toolbar';
import {mountToolbar} from './toolbar';
import {getHypotheticalStyle} from './hypothetical';
import {isMasterSheet} from './sheet-space';
import {snapshotControls,guardSnapshotEvents} from './snapshot-controls';
import type {FeatureSnapshotFrame} from './comparison-feature-frame';
import {featureNames,featureValue} from './comparison-features';
import {mountSelectDropdown} from './dropdown-ui';
import {groupControlsIcon} from './grouping-ui';

const host=(window.frameElement as FeatureSnapshotFrame|null)?.featureSnapshotHost;
const deny=():never=>{throw Error('This is a read-only saved comparison snapshot. Return to the workbook to edit, apply, import or acquire photos.');};
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
if(host){
  try{
    const book=clone(host.book),engine=new Engine(book),{target}=host,disposals:(()=>void)[]=[],root=document.querySelector<HTMLElement>('#app')!;
    document.body.classList.toggle('touch-input-device',host.touch);
    document.body.classList.toggle('meal-log-open',target.feature!=='toolbar');
    const note=(text:string)=>{const message=document.createElement('p');message.textContent=text;root.append(message);};
    const source=featureValue(book,target.path);
    if(source===undefined)note('Not present in this saved copy.');
    if(target.feature==='toolbar'){
      const contexts=[
        ...allSheets(book).map(sheet=>({name:sheet.name,referenceId:book.dropdownData?.sheets.includes(sheet)?sheet.id:undefined,
          ingredients:isIngredientsSheet(book,sheet),master:isMasterSheet(book,sheet)})),
        ...(book.references??[]).map(reference=>({name:reference.name,referenceId:reference.id,ingredients:false,master:false})),
      ];
      const select=document.createElement('select');select.setAttribute('aria-label','Toolbar sheet context');select.replaceChildren(...contexts.map((context,index)=>new Option(context.name,String(index))));root.append(select);
      const picker=mountSelectDropdown(select);disposals.push(picker.dispose);
      let disposeToolbar=()=>{};
      const draw=()=>{
        disposeToolbar();for(const nav of root.querySelectorAll('nav.toolbar,nav.master-toolbar'))nav.remove();
        const context=contexts[Number(select.value)];if(!context)throw Error('No saved sheet context is available.');
        document.body.classList.toggle('dd-mode',!!context.referenceId);
        root.insertAdjacentHTML('beforeend',workbookToolbarHtml({...context,master:!context.referenceId&&context.master,undo:[],redo:[],current:()=>({}),pins:[],hypotheticalStyle:getHypotheticalStyle(book),showHypothetical:true,arrangingToolbar:false,esc}));
        root.querySelector('.group-menu-button')!.innerHTML=groupControlsIcon;
        disposeToolbar=mountToolbar(root.querySelector<HTMLElement>('nav.toolbar')!,{order:book.toolbarOrder,dividers:book.toolbarDividers,editing:false,selection:{ids:new Set()},change:deny});
        for(const nav of root.querySelectorAll<HTMLElement>('nav.toolbar,nav.master-toolbar'))snapshotControls(nav);
      };
      select.onchange=draw;draw();disposals.push(()=>disposeToolbar());
    }else{
      const date=host.date??book.foodCapture?.selectedDate??book.foodCapture?.foods[0]?.date??0;
      const photos=createPhotoUI({snapshot:true,book:()=>book,date:()=>date,add:deny,attach:deny,remove:deny,preview:deny,original:deny,dialog:deny,error:host.error});
      const flow=target.path.includes('ingredientNutrition')?'ingredients':'master';
      const converter:ConverterPanelHost={snapshot:true,flow,book:()=>book,state:()=>nutritionFlow(book,flow)?.converter,stage:deny,change:deny,apply:deny,applyImport:deny,sourceVersion:()=>book.revision,error:host.error};
      let panel:FoodPanel|undefined,tab:MealLogTab='draft';
      if(target.feature==='drafts')panel=mountDraftPanel({snapshot:{date},book:()=>book,engine:()=>engine,write:deny,addIngredient:deny,linkIngredient:deny,historyState:()=>({undo:false,redo:false}),loggingTarget:()=>undefined,dialog:deny,error:host.error,photos});
      else if(target.feature==='gallery'){tab='gallery';panel=photos.gallery();panel.refresh();}
      else if(target.feature==='food-details'){tab='ingredients';panel=mountIngredientsPanel({snapshot:true,book:()=>book,engine:()=>engine,sourceVersion:()=>book.revision,write:deny,apply:deny,add:deny,review:deny,error:host.error,photos});}
      else if(target.feature==='converter'){tab='nutrition';panel=mountConverterPanel(converter);}
      else if(nutritionFlow(book,flow)?.builder){
        tab='nutrition';panel=mountNutritionPanel({snapshot:true,flow,book:()=>book,engine:()=>engine,sourceVersion:()=>book.revision,converter,write:deny,days:deny,checkNew:deny,generate:deny,flush:async()=>deny(),reset:deny,back:deny,close:deny,exportNames:deny,importNames:deny,versions:deny,saveNames:deny,error:host.error});
      }else note('No saved nutrition batch in this copy. Saved field values remain available in the comparison details.');
      if(panel){
        const actions:MealLogHost={snapshot:true,view:deny,close:deny,today:deny,day:deny,activateTab:deny,tabChanged:deny,date:deny,write:deny,select:deny,dropdown:deny,add:deny,move:deny,remove:deny,copy:deny,paste:deny,canPaste:()=>false,dialog:deny,ingredient:deny,history:deny,error:host.error};
        if(tab==='draft')actions.draft=panel;else if(tab==='ingredients')actions.ingredients=panel;else if(tab==='gallery')actions.gallery=panel;else actions.nutrition=panel;
        const meal=mountMealLog(actions,tab);meal.element.setAttribute('aria-label',`${featureNames[target.feature]} saved comparison snapshot`);
        root.append(meal.element);meal.refresh();disposals.push(meal.dispose);
      }
      if(target.feature==='gallery')note('Photo references and saved metadata only. Originals and previews are not fetched.');
    }
    const controller=new AbortController();
    if(target.feature!=='toolbar')guardSnapshotEvents(document.body,controller.signal);
    const dispose=()=>{controller.abort();for(const action of disposals.splice(0))action();};
    (window.frameElement as FeatureSnapshotFrame).disposeSnapshot=dispose;
    window.addEventListener('pagehide',dispose,{once:true});
  }catch(error){host.error(error);const message=document.createElement('p');message.setAttribute('role','alert');message.textContent=error instanceof Error?error.message:String(error);document.body.append(message);}
}else{
  const message=document.createElement('p');message.textContent='Open a saved feature snapshot from Compare versions. No workbook or private images are loaded by this page.';document.body.append(message);
}
