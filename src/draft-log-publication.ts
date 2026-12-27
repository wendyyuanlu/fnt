import {prepareDraftLogGroup,type DraftLogIssue,type LoggedDraftResult,type PreparedDraftLogGroupData} from './draft-logging';
import type {NutritionTarget} from './food-capture';
import {Engine} from './formula';
import {captureNutritionReview,queueNutritionReview} from './ingredient-edit';
import {allTables,key,type Workbook} from './model';
import {validateBook,type LocalState} from './storage';
import {recordTableEdits} from './table-management';
import {structuralUndo,undoLimit,type UndoHistory} from './undo-history';

export interface DraftLogPublicationSource{
  book:Workbook;engine:Engine;version:number;generation:number;undoHistory:UndoHistory;
}
export interface DraftLogPublisher{
  current:()=>DraftLogPublicationSource;
  prepare?:(book:Workbook,ids:readonly string[],scope:{date:number;target:NutritionTarget})=>Promise<PreparedDraftLogGroupData>;
  save:(book:Workbook,expected:number,label:string,history:UndoHistory)=>Promise<LocalState>;
  adopt:(book:Workbook,saved:LocalState,history:UndoHistory)=>void;
}
export interface DraftLogOutcome{
  logged:LoggedDraftResult[];issues:DraftLogIssue[];alreadyLogged:LoggedDraftResult[];
  failure?:unknown;
}
export class DraftLogSavedButUnpublished extends Error{
  constructor(readonly saved:LocalState,reason:'source-changed'|'adoption-failed',cause?:unknown){
    super(reason==='source-changed'
      ?'Draft logging was saved locally, but the current edits changed before it could be displayed. Those current edits were not replaced. Preserve both copies before continuing.'
      :'Draft logging was saved locally, but refreshing its display failed. Do not retry logging until the saved workbook and current view have been reconciled.',{cause});
    this.name='DraftLogSavedButUnpublished';
  }
}

export async function publishDraftLogGroup(host:DraftLogPublisher,ids:readonly string[],scope:{date:number;target:NutritionTarget}):Promise<DraftLogOutcome>{
  const initial=host.current(),source={...initial,revision:initial.book.revision,undoHistory:{undo:[...initial.undoHistory.undo],redo:[...initial.undoHistory.redo]}};
  const unchanged=()=>{
    const current=host.current();
    return current.book===source.book&&current.book.revision===source.revision&&current.version===source.version&&current.generation===source.generation;
  };
  const prepared=await(host.prepare?host.prepare(source.book,ids,scope):prepareDraftLogGroup(source.book,ids,scope));
  if(!unchanged()||('sourceBook'in prepared&&prepared.sourceBook!==source.book)||prepared.sourceRevision!==source.revision)
    throw Error('The Draft logging source changed. Refresh Outstanding before retrying; no prepared result was published.');
  if(prepared.kind==='nothing-to-log')return{logged:[],issues:prepared.issues,alreadyLogged:prepared.alreadyLogged};

  const next=prepared.book,beforeNutrition=captureNutritionReview(source.book,source.engine,'all');
  queueNutritionReview(next,beforeNutrition,new Engine(next));
  const tables=new Map(allTables(next).map(table=>[table.id,table]));
  const changes=prepared.logged.flatMap(({receipt})=>{
    const table=tables.get(receipt.target.table);
    if(!table)throw Error('The prepared logging destination is missing.');
    return table.columns.map(column=>({sheet:table.sheet,key:key(receipt.target.row,column.column)}));
  });
  recordTableEdits(source.book,next,changes);
  // Native Undo preserves the current revision rather than rewinding its counter.
  const inverse=structuralUndo(source.book,next),history:UndoHistory={undo:[...source.undoHistory.undo,inverse].slice(-undoLimit),redo:[]};
  next.revision=source.revision+1;
  validateBook(next);
  if(!unchanged())throw Error('The workbook changed before Draft logging could be saved. No prepared result was published.');
  const saved=await host.save(next,source.version,'Log Draft foods',history);
  if(!unchanged())throw new DraftLogSavedButUnpublished(saved,'source-changed');
  try{host.adopt(next,saved,history);}
  catch(error){throw new DraftLogSavedButUnpublished(saved,'adoption-failed',error);}
  return{logged:prepared.logged,issues:prepared.issues,alreadyLogged:prepared.alreadyLogged};
}
