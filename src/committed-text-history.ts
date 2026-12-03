import {clone,type Workbook} from './model';
import {undoLimit,type History,type UndoHistory} from './undo-history';
import type {TextEditGroup,TextEditSnapshot} from './text-edit-groups';
import {
  branchTextHistory,createTextHistory,extendTextHistory,moveTextHistory,textHistorySize,trimTextHistoryStart,validateTextHistory,validateTextModelEdge,
  type AnchoredTextHistory,type TextHistoryEnrollment,type TextHistoryPlan,type TextHistoryPoint,type TextHistoryTarget
} from './anchored-text-history';

export type CommittedTextEntry=History&{textHistory?:AnchoredTextHistory};
export interface CommittedUndoHistory extends UndoHistory {
  undo:CommittedTextEntry[];
  redo:CommittedTextEntry[];
}
type Planner=(book:Workbook,target:TextHistoryTarget,point:TextHistoryPoint)=>TextHistoryPlan;
export interface CommittedTextMove {
  book:Workbook;
  history:CommittedUndoHistory;
  point:TextHistoryPoint;
  forward?:History;
}
export interface CommittedTextCapture {
  readonly target:Readonly<TextHistoryTarget>;
  readonly points:ReadonlyArray<Readonly<TextHistoryPoint>>;
  readonly options:Readonly<TextHistoryEnrollment>;
}

export function captureCommittedTextHistory(target:TextHistoryTarget,snapshot:TextEditSnapshot,modes:readonly {before:boolean;after:boolean}[],redoModes:readonly {before:boolean;after:boolean}[],originMode:Readonly<Pick<TextHistoryPoint,'literal'|'draft'>>):CommittedTextCapture {
  if(modes.length!==snapshot.undo.length||redoModes.length!==snapshot.redo.length)throw Error('The captured text checkpoints no longer match their literal mode stacks.');
  if(!snapshot.origin)throw Error('The captured text checkpoints have lost their original editor state.');
  if(!Number.isSafeInteger(snapshot.discarded)||snapshot.discarded<0)throw Error('The captured discarded text checkpoint count is invalid.');
  const points=committedTextPoints([...snapshot.undo,...snapshot.redo],[...modes,...[...redoModes].reverse()],snapshot.discarded?undefined:originMode.draft)
    .map(point=>({...point,...(point.undoSelection?{undoSelection:{...point.undoSelection}}:{})}));
  const origin={value:snapshot.origin.value,literal:originMode.literal,...(originMode.draft!==undefined?{draft:originMode.draft}:{})};
  if(points.length>undoLimit+1||!snapshot.discarded&&(points[0].value!==origin.value||points[0].literal!==origin.literal||points[0].draft!==origin.draft)){
    throw Error('The captured text checkpoints no longer match their retained origin.');
  }
  for(const point of points){if(point.undoSelection)Object.freeze(point.undoSelection);Object.freeze(point);}
  const options=Object.freeze({
    cursor:snapshot.undo.length,origin:Object.freeze(origin),discarded:snapshot.discarded,
    ...(snapshot.lastMove!==undefined?{lastMove:snapshot.lastMove}:{})
  });
  const capturedTarget={...target,...(target.meal?{meal:Object.freeze({...target.meal})}:{})};
  return Object.freeze({target:Object.freeze(capturedTarget),points:Object.freeze(points),options});
}

export function committedTextPoints(groups:readonly TextEditGroup[],modes:readonly {before:boolean;after:boolean}[],initialDraft?:string):TextHistoryPoint[] {
  if(!groups.length||groups.length!==modes.length)throw Error('The committed text checkpoints no longer match their literal modes.');
  const points:TextHistoryPoint[]=[{...groups[0].before,literal:modes[0].before,...(initialDraft?{draft:initialDraft}:{})}];
  for(let index=0;index<groups.length;index++){
    const group=groups[index],mode=modes[index],previous=points.at(-1)!;
    if(previous.value!==group.before.value||previous.literal!==mode.before)throw Error('The committed text checkpoints are not continuous.');
    previous.undoSelection={start:group.before.start,end:group.before.end,direction:group.before.direction};
    points.push({...group.after,literal:mode.after});
  }
  return points;
}

export function nativeTextHistory(entry:CommittedTextEntry):History {
  if('cells'in entry)return{cells:clone(entry.cells)};
  if('patch'in entry)return{patch:clone(entry.patch)};
  return{book:clone(entry.book)};
}

export function attachCommittedTextHistory(book:Workbook,entry:History,target:TextHistoryTarget,points:readonly TextHistoryPoint[],options:TextHistoryEnrollment={}):CommittedTextEntry&{textHistory:AnchoredTextHistory} {
  const native=nativeTextHistory(entry);
  return{...native,textHistory:createTextHistory(book,target,points,native,options)};
}

export function enrollCommittedTextHistory(book:Workbook,history:CommittedUndoHistory,entry:History,target:TextHistoryTarget,points:readonly TextHistoryPoint[],options:TextHistoryEnrollment={}):CommittedUndoHistory {
  const attached=attachCommittedTextHistory(book,entry,target,points,options);
  let base=history;
  if(options.discarded){
    validateCommittedTextHistory(history);
    // A shifted 1,000-group local ring has already expired every earlier action.
    base={...history,undo:[],redo:[]};
  }
  if(attached.textHistory.cursor>0)return appendCommittedUndoHistory(base,attached);
  return retainCommittedHistory({...branchCommittedTextHistory(base),redo:[attached]});
}

export function appendCommittedUndoHistory(history:CommittedUndoHistory,entry:CommittedTextEntry):CommittedUndoHistory {
  const branched=branchCommittedTextHistory(history);
  return retainCommittedHistory({...branched,undo:[...branched.undo,entry],redo:[]});
}

function retainCommittedHistory(history:CommittedUndoHistory):CommittedUndoHistory {
  validateCommittedTextHistory(history);
  const size=(entry:CommittedTextEntry)=>entry.textHistory?textHistorySize(entry.textHistory):1;
  const undo=[...history.undo],redo=[...history.redo];
  if([...undo,...redo].some(entry=>size(entry)>undoLimit))throw Error('The saved text checkpoints need more model bridges than Undo can retain.');
  let total=[...undo,...redo].reduce((count,entry)=>count+size(entry),0);
  while(total>undoLimit){
    const entry=undo[0];
    if(!entry)throw Error('The available text Redo checkpoints exceed the Undo capacity.');
    const before=size(entry),text=entry.textHistory;
    const count=text?Math.min(total-undoLimit,text.points.length-2,text.cursor):0;
    if(text&&count>0){
      const next={...entry,textHistory:trimTextHistoryStart(text,count)},after=size(next);
      if(after<before){
        undo.shift();
        if(next.textHistory.cursor)undo.unshift(next);
        else redo.push(next);
        total-=before-after;continue;
      }
    }
    undo.shift();total-=before;
  }
  const next={...history,undo,redo};validateCommittedTextHistory(next);return next;
}

export function validateCommittedTextHistory(history:CommittedUndoHistory):void {
  if(history.navigationVersion!==undefined&&(!Number.isSafeInteger(history.navigationVersion)||history.navigationVersion<0)){
    throw Error('Saved text history has an invalid navigation version.');
  }
  for(const [stack,redo]of [[history.undo,false],[history.redo,true]] as const){
    for(let index=0;index<stack.length;index++){
      const entry=stack[index];
      if(!entry||typeof entry!=='object'||Array.isArray(entry))throw Error('Saved Undo history contains an invalid entry.');
      const text=entry.textHistory;
      if(text===undefined)continue;
      validateTextModelEdge(entry);
      validateTextHistory(text);
      if(redo?text.cursor!==0:text.cursor===0||index<stack.length-1&&text.cursor!==text.points.length-1){
        throw Error('Saved text history does not match its Undo or Redo position.');
      }
    }
  }
  const editor=history.textEditor;
  if(editor!==undefined){
    const text=(editor?.stack==='undo'?history.undo:history.redo).at(-1)?.textHistory,top=history.undo.at(-1)?.textHistory;
    if(!editor||typeof editor!=='object'||Array.isArray(editor)||!['undo','redo'].includes(editor.stack)||
      !editor.target||typeof editor.target!=='object'||Array.isArray(editor.target)||!text||editor.cursor!==text.cursor||
      (['book','sheet','row','column','reference','editor'] as const).some(key=>editor.target[key]!==text.target[key])||
      editor.target.meal?.day!==text.target.meal?.day||editor.target.meal?.field!==text.target.meal?.field||
      !Number.isSafeInteger(editor.start)||!Number.isSafeInteger(editor.end)||editor.start<0||editor.end<editor.start||editor.end>text.points[text.cursor].value.length||
      !['forward','backward','none'].includes(editor.direction)||
      editor.stack==='redo'&&!!top&&top.cursor<top.points.length-1
    )throw Error('The saved active text editor no longer matches its committed history.');
  }
}

export function branchCommittedTextHistory(history:CommittedUndoHistory):CommittedUndoHistory {
  validateCommittedTextHistory(history);
  const undo=[...history.undo],top=undo.at(-1);
  if(top?.textHistory&&top.textHistory.cursor<top.textHistory.points.length-1){
    undo[undo.length-1]={...top,textHistory:branchTextHistory(top.textHistory)};
  }
  const next={...history,undo,redo:[]};delete next.textEditor;return next;
}

export function extendCommittedTextHistory(current:Workbook,history:CommittedUndoHistory,entry:CommittedTextEntry,tail:readonly TextHistoryPoint[],inverse:History):CommittedUndoHistory {
  validateCommittedTextHistory(history);
  if(history.undo.at(-1)!==entry||history.redo.length||!entry.textHistory){
    throw Error('Another action replaced the active live text group. Start a new group before writing.');
  }
  const textHistory=extendTextHistory(current,entry.textHistory,tail,nativeTextHistory(inverse));
  const native=textHistory.anchors[textHistory.activeAnchor]?.backward??{patch:[]};
  const updated={...nativeTextHistory(native),textHistory};
  const next=branchCommittedTextHistory(history);
  next.undo[next.undo.length-1]=updated;
  return retainCommittedHistory(next);
}

export function moveCommittedTextHistory(book:Workbook,history:CommittedUndoHistory,direction:'undo'|'redo',plan:Planner):CommittedTextMove|undefined {
  validateCommittedTextHistory(history);
  const top=history.undo.at(-1),partial=top?.textHistory&&top.textHistory.cursor<top.textHistory.points.length-1;
  const fromUndo=direction==='undo'||!!partial,entry=(fromUndo?history.undo:history.redo).at(-1);
  if(!entry?.textHistory)return;
  const moved=moveTextHistory(book,entry.textHistory,direction,plan);
  const undo=[...history.undo],redo=[...history.redo],updated={...entry,textHistory:moved.history};
  if(fromUndo){
    undo.pop();
    if(moved.history.cursor===0)redo.push(updated);
    else undo.push(updated);
  }else{
    redo.pop();undo.push(updated);
  }
  const next={...history,undo,redo};
  delete next.textEditor;
  validateCommittedTextHistory(next);
  return{book:moved.book,history:next,point:moved.point,forward:moved.native};
}
