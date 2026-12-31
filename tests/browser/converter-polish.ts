import '../../src/style.css';
import '../../src/scrollbars';
import '../../src/meal-log.css';
import {clone,type Workbook} from '../../src/model';
import {appliedConverterPayload,newConverterState,validateConverterState,removeConverterRow,type ConverterState} from '../../src/nutrition-converter';
import {converterSignature,prepareNutritionApply,type ConverterReceipt} from '../../src/nutrition-apply';
import {importTableReview} from '../../src/nutrition-converter';
import {prepareStandaloneImport,standaloneReview,standaloneSignature,type StandaloneReceipt} from '../../src/nutrition-converter-import';
import {mountConverterPanel} from '../../src/nutrition-converter-ui';
import type {ConverterField} from '../../src/nutrition-table';
import {syntheticConverterBook} from '../converter-polish-fixture';
import {beginLoggedNutritionCorrection,nutritionRequestBatch,stageNutritionRequestReview} from '../../src/nutrition-requests';
import {stageNutritionRecovery} from '../../src/nutrition-recovery';
import {newNutritionBatch} from '../../src/food-capture';
interface Saved{book:Workbook;converter:ConverterState;receipts:ConverterReceipt[];imports:StandaloneReceipt[]}
const storageKey='fnt-converter-polish-synthetic-v1',saved=localStorage.getItem(storageKey);
const fresh=():Saved=>{
  const params=new URLSearchParams(location.search),book=syntheticConverterBook(params.has('linked-only'));
  const converter=newConverterState(book.foodCapture!.builder!.id);
  if(params.has('linked-reviewed')){
    const intent=book.foodCapture!.builder!.linkedIntents?.[0];
    if(!intent)throw Error('The saved synthetic linked review has no captured source.');
    converter.linkedChoices[intent.key]={include:true,values:{food:'Synthetic mochi',weight:'50',amount:'2',unit:'each',
      calories:params.get('linked-reviewed')==='incomplete'?'-':'140',protein:'2',fat:'4',carbs:'24',sugar:'0',sodium:'20'}};
    stageNutritionRequestReview(book,converter);
  }
  return{book,converter,receipts:[],imports:[]};
};
let current:Saved=saved?JSON.parse(saved):fresh(),undo:Saved|undefined;
let fail=false,stagedFailure=false,delay=0,stagedApply=false,applyCalls=0,importCalls=0;
const errors:string[]=[];
const previewRow=(index:number)=>{
  const state=current.converter,review=state.mode==='tracked'?state:state.standalone,row=review?.rows[index];
  if(!Number.isInteger(index)||index<0||!row)throw Error('The synthetic review row is unavailable.');
  if(state.mode==='untracked')return{key:`${state.standalone!.operation}:${index}`,grid:state.standalone!.target?.kind==='ingredients'?'ingredients':'master',id:row.id};
  const request=nutritionRequestBatch(current.book,state.batch,'master'),item=request?.items.find(item=>item.id===row.id);
  if(!item||state.rows.filter(candidate=>candidate.id===row.id).length!==1)throw Error('The synthetic captured response identity is unavailable or ambiguous.');
  return{key:item.key,grid:item.kind==='ingredient'||item.kind==='pending-ingredient'?'ingredients':'master',id:item.id};
};
const durable=async()=>{
  if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
  if(fail)throw Error('Synthetic persistence failure');
  localStorage.setItem(storageKey,JSON.stringify(current));
};
const tracked=appliedConverterPayload;
const panel=mountConverterPanel({
  book:()=>current.book,state:()=>current.converter,receipts:()=>current.receipts,imports:()=>current.imports,sourceVersion:()=>current.book.revision,
  stage:next=>{
    validateConverterState(next);
    if(stagedFailure)throw Error('Synthetic staging failure');
    if(next.batch!==current.converter.batch)throw Error('Stale synthetic batch');
    if(current.converter.status==='applied'&&JSON.stringify(tracked(next))!==JSON.stringify(tracked(current.converter)))throw Error('Tracked review is already applied.');
    stageNutritionRequestReview(current.book,next);
    current.converter=clone(next);
  },
  beginLoggedCorrection:(table,input)=>{
    current.book.foodCapture!.converter=clone(current.converter);
    current.book.foodCapture!.nutritionReceipts=clone(current.receipts);
    current.converter=beginLoggedNutritionCorrection(current.book,table,input);
    return clone(current.converter);
  },
  recover:(batch,review)=>{
    current.book.foodCapture!.converter=clone(current.converter);
    current.book.foodCapture!.nutritionReceipts=clone(current.receipts);
    stageNutritionRecovery(current.book,batch,review);
    current.converter=clone(current.book.foodCapture!.converter!);
    return clone(current.converter);
  },
  change:async()=>{await durable();},
  apply:async review=>{
    applyCalls++;
    const batch=nutritionRequestBatch(current.book,current.converter.batch)!;
    if(converterSignature(importTableReview(current.converter,batch))!==converterSignature(review))throw Error('Saved synthetic review changed');
    const prepared=prepareNutritionApply(current.book,batch,review,current.receipts);
    if(prepared.alreadyApplied)return prepared.receipt;
    const before=clone(current),next={...current,book:prepared.book,converter:{...clone(current.converter),status:'applied' as const},receipts:[...current.receipts,prepared.receipt]};
    next.book.foodCapture!.nutritionReceipts=clone(next.receipts);
    stageNutritionRequestReview(next.book,next.converter);
    next.book.revision++;
    if(!stagedApply&&fail)throw Error('Synthetic persistence failure before publish');
    current=next;undo=before;await durable();return prepared.receipt;
  },
  applyImport:async review=>{
    importCalls++;
    if(standaloneSignature(standaloneReview(current.converter.standalone!))!==standaloneSignature(review))throw Error('Saved synthetic standalone review changed');
    const prepared=prepareStandaloneImport(current.book,review,current.imports);
    if(prepared.alreadyApplied)return prepared.receipt;
    const before=clone(current),next={...current,book:prepared.book,converter:{...clone(current.converter),standalone:{...clone(current.converter.standalone!),status:'applied' as const}},imports:[...current.imports,prepared.receipt]};
    next.book.revision++;
    if(!stagedApply&&fail)throw Error('Synthetic persistence failure before publish');
    current=next;undo=before;await durable();return prepared.receipt;
  },error:error=>{errors.push(error instanceof Error?error.message:String(error));},
});
let capturedEditor:ReturnType<typeof panel.rowEditor>|undefined;
let incomingRestore:((publish?:boolean)=>void)|undefined;
let capturedLiteral:ReturnType<typeof panel.captureLiteralType>|undefined;
const root=document.querySelector<HTMLElement>('#converter-root')!;
const touch=new URLSearchParams(location.search).get('touch');
document.documentElement.classList.toggle('touch-input-device',touch===null?navigator.maxTouchPoints>0:touch==='1');
const heading=document.createElement('header');heading.style.cssText='padding:10px 12px;border-bottom:1px solid var(--line);font-size:12px';
heading.textContent='Converter polish - work in progress. Disposable synthetic data only; shared panel shell is integrated separately.';
heading.hidden=new URLSearchParams(location.search).get('embedded')==='1';
root.append(heading,panel.element);
declare global{interface Window{converterPolish:{
  read:()=>Saved;readErrors:()=>string[];previewRow:(index:number)=>{key:string;grid:string;id:string};reset:()=>Promise<void>;fail:(value:boolean)=>void;stageFailure:(value:boolean)=>void;
  delay:(value:number)=>void;stagedApply:(value:boolean)=>void;counts:()=>{applyCalls:number;importCalls:number};undo:()=>Promise<void>;sourceChanged:()=>void;dispose:()=>void;
  captureEditor:(index:number)=>void;editCaptured:(field:Exclude<ConverterField,'type'>,value:string)=>void;
  captureLiteralType:(index:number)=>void;literalTypeCurrent:()=>boolean;readLiteralType:()=>string;editLiteralType:(value:string)=>void;
  loseRequest:()=>Promise<void>;
  breakDestinations:()=>void;
  incomingReview:(state:ConverterState,removeRow?:number)=>Promise<void>;
  captureIncomingEditor:(preserve?:boolean)=>boolean;restoreIncomingEditor:(publish?:boolean)=>void;
}}}
window.converterPolish={read:()=>clone(current),readErrors:()=>[...errors],previewRow,reset:async()=>{current=fresh();undo=undefined;fail=false;stagedFailure=false;stagedApply=false;delay=0;applyCalls=0;importCalls=0;errors.length=0;await durable();panel.refresh();},
  captureIncomingEditor:(preserve=false)=>{incomingRestore=document.activeElement instanceof HTMLElement?panel.incomingEditor(document.activeElement,preserve):undefined;return !!incomingRestore;},
  restoreIncomingEditor:publish=>{if(!incomingRestore)throw Error('No owned incoming editor was captured.');incomingRestore(publish);},
  incomingReview:async(state,removeRow)=>{if(removeRow!==undefined)removeConverterRow(state,removeRow);validateConverterState(state);current.converter=clone(state);await durable();panel.refresh();},
  breakDestinations:()=>{current.book.sheets[0].dayLogging!.table='removed-synthetic-table';current.book.revision++;panel.refresh();},
  loseRequest:async()=>{
    const data=current.book.foodCapture!;
    data.builder=newNutritionBatch(current.book,[45000],'Synthetic replacement request');
    delete data.builderRequest;delete data.requestHistory;
    current.converter=newConverterState(data.builder.id);data.converter=clone(current.converter);
    current.book.revision++;await durable();panel.refresh();
  },
  fail:value=>{fail=value;},stageFailure:value=>{stagedFailure=value;},delay:value=>{delay=value;},stagedApply:value=>{stagedApply=value;},counts:()=>({applyCalls,importCalls}),
  undo:async()=>{if(!undo)throw Error('No synthetic operation to undo');current=undo;undo=undefined;await durable();panel.refresh();},sourceChanged:()=>{current.book.revision++;panel.refresh();},dispose:()=>panel.dispose(),
  captureEditor:index=>{capturedEditor=panel.rowEditor(index);},editCaptured:(field,value)=>{if(!capturedEditor)throw Error('Capture a review row before editing it.');capturedEditor(field,value);},
  captureLiteralType:index=>{capturedLiteral=panel.captureLiteralType(index);},
  literalTypeCurrent:()=>{if(!capturedLiteral)throw Error('Capture a returned Type before reading it.');return capturedLiteral.current();},
  readLiteralType:()=>{if(!capturedLiteral)throw Error('Capture a returned Type before reading it.');return capturedLiteral.value();},
  editLiteralType:value=>{if(!capturedLiteral)throw Error('Capture a returned Type before editing it.');capturedLiteral.set(value);}};
await durable();
