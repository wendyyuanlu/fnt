import type {Workbook} from './model';
import type {ComparisonSnapshot,ComparisonCommit,ComparisonCommitPage} from './github-snapshots';
import type {ComparisonChoice} from './comparison-merge';

export interface ComparisonSource {
  sourceId?:string;
  book:Workbook;
  kind:string;
  label:string;
  freshness?:string;
  revision?:string;
}
export interface ComparisonReviewView {
  choices:{key:string;side:'left'|'right'}[];
  history:{key:string;side:'left'|'right'}[][];
  scope?:string;
  category:'all'|'value'|'structure';
  specific:string;
  region:number;
  selected?:string;
  focus?:{key:string;row?:string;column?:string};
  context:string;
  firstCell:boolean;
  linked:boolean;
  choiceScope:string;
  keepScope:string;
  latest:('left'|'right')[];
  uploads:Partial<Record<'left'|'right',string>>;
}
export interface ComparisonReview {
  left:ComparisonSource;
  right?:ComparisonSource;
  view?:ComparisonReviewView;
  assetChoices?:Record<string,'left'|'right'>;
}
export interface ComparisonApplyRequest {
  left:Workbook;
  right:Workbook;
  leftSourceId?:string;
  rightSourceId?:string;
  choices:ComparisonChoice[];
  sync:boolean;
  progress?:(message:string,completed:number,total:number)=>void;
}
export interface StoredComparisonReview extends ComparisonReview {
  baseRevision:number;
  sync?:{config:import('./storage').SyncConfig;path:string;sha:string};
}
export function assertUndecidedReview(review?:Pick<StoredComparisonReview,'view'>):void{
  if(review?.view&&(review.view.choices.length||review.view.history.some(choices=>choices.length))){
    throw Error('This review has decisions or decision history. Recheck did not reset or reinterpret them. Continue the preserved review instead.');
  }
}
export interface ComparisonHost {
  readOnly?:boolean;
  // The host's apply callback prepares a result and owns the final confirmation.
  externalConfirmation?:boolean;
  local:ComparisonSource;
  remote?:ComparisonSource;
  readRemote?:()=>Promise<ComparisonSource>;
  readFile?:(file:File)=>Promise<ComparisonSource>;
  connection?:{connected:()=>boolean;connect:()=>Promise<boolean>};
  uploads?:{
    list:(workbook:string)=>Promise<ComparisonSnapshot[]>;
    read:(entry:ComparisonSnapshot)=>Promise<ComparisonSource>;
    delete?:(entry:ComparisonSnapshot)=>Promise<void>;
  };
  commits?:{
    list:(page:number)=>Promise<ComparisonCommitPage>;
    read:(entry:ComparisonCommit)=>Promise<ComparisonSource>;
  };
  syncDestination?:()=>string|undefined;
  review?:{
    load:()=>Promise<ComparisonReview|undefined>;
    save:(review:ComparisonReview)=>Promise<void>;
  };
  additionalChanges?:(leftSourceId?:string,rightSourceId?:string)=>boolean;
  prepareApply?:(request:ComparisonApplyRequest,details:HTMLElement,ready:(allowed:boolean)=>void)=>Promise<void>;
  apply?:(request:ComparisonApplyRequest)=>Promise<void>;
  close:()=>void;
}
export interface ComparisonFrame extends HTMLIFrameElement {
  comparisonHost?:ComparisonHost;
}
