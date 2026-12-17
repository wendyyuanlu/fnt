import {allSheets,allTables,clone,type Workbook} from './model';
import {applyUndo,coalesceUndo,coalesceUndoWithoutContext,invertCellUndo,structuralUndo,undoLimit,type History} from './undo-history';
import type {TextEditState} from './text-edit-groups';
import type {CellTextTarget} from './cell-text-operation';
import {mealFields,type MealField} from './meal-fields';
import {assertMealLogTextTarget} from './meal-log';

export interface TextHistoryTarget extends CellTextTarget {
  editor:'formula'|'inline'|'expanded'|'meal';
  meal?:{day:string;field:Exclude<MealField,'raw'>|'dayWeight'|'dayExercise'};
}
export interface TextHistoryPoint extends TextEditState {
  literal:boolean;
  anchor?:number;
  draft?:string;
  undoSelection?:Pick<TextEditState,'start'|'end'|'direction'>;
}
export interface TextHistoryEnrollment {
  cursor?:number;
  origin?:Pick<TextHistoryPoint,'value'|'literal'|'draft'>;
  discarded?:number;
  lastMove?:'undo'|'redo';
}
interface AnchorEdge {parent:number;backward:History;forward:History}
export interface AnchoredTextHistory {
  version:1;
  target:TextHistoryTarget;
  points:TextHistoryPoint[];
  anchors:(AnchorEdge|null)[];
  cursor:number;
  activeAnchor:number;
  lastMove?:'undo'|'redo';
}
export type TextHistoryPlan={kind:'draft';reason:string}|{kind:'accepted';book:Workbook;inverse?:History};
export interface TextHistoryMove {
  history:AnchoredTextHistory;
  point:TextHistoryPoint;
  book:Workbook;
  native?:History;
}
type PlanTextHistory=(book:Workbook,target:TextHistoryTarget,point:TextHistoryPoint)=>TextHistoryPlan;
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const integer=(value:unknown,min:number,max:number):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
const copyPoint=(point:TextHistoryPoint):TextHistoryPoint=>({...point,...(point.undoSelection?{undoSelection:{...point.undoSelection}}:{})});

function validateNative(value:unknown,allowEmptyPatch=false):asserts value is History {
  if(!record(value))throw Error('Invalid text history model edge.');
  if('book'in value){if(!record(value.book))throw Error('Invalid text history workbook edge.');return;}
  if('cells'in value){
    if(!Array.isArray(value.cells)||!value.cells.length||value.cells.some(change=>!record(change)||typeof change.sheet!=='string'||typeof change.key!=='string'))throw Error('Invalid text history cell edge.');
    return;
  }
  if(!Array.isArray(value.patch)||!allowEmptyPatch&&!value.patch.length||value.patch.some(change=>
    !record(change)||typeof change.exists!=='boolean'||!Array.isArray(change.path)||!change.path.length||
    change.path.some(part=>typeof part!=='string'&&!integer(part,0,Number.MAX_SAFE_INTEGER)||['__proto__','constructor','prototype'].includes(String(part)))
  ))throw Error('Invalid text history patch edge.');
}
export function validateTextHistory(value:unknown):asserts value is AnchoredTextHistory {
  if(!record(value)||!record(value.target))throw Error('Invalid or unsupported text history.');
  const target=value.target;
  if(value.version!==1||
    ['book','sheet','row','column'].some(key=>typeof target[key]!=='string'||!target[key])||
    typeof target.editor!=='string'||!['formula','inline','expanded','meal'].includes(target.editor)||
    target.reference!==undefined&&(typeof target.reference!=='string'||!target.reference)||
    !Array.isArray(value.points)||value.points.length<2||value.points.length>undoLimit+1||
    !Array.isArray(value.anchors)||value.anchors.length<1||value.anchors.length>undoLimit+1||
    !integer(value.cursor,0,value.points.length-1)||!integer(value.activeAnchor,0,value.anchors.length-1)||
    value.lastMove!==undefined&&value.lastMove!=='undo'&&value.lastMove!=='redo'
  )throw Error('Invalid or unsupported text history.');
  if(target.editor==='meal'){
    const meal=target.meal;
    if(target.reference!==undefined||!record(meal)||typeof meal.day!=='string'||!meal.day||
      !mealFields.some(field=>field!=='raw'&&field===meal.field)&&meal.field!=='dayWeight'&&meal.field!=='dayExercise'){
      throw Error('Invalid Meal log text history target.');
    }
  }else if(target.meal!==undefined)throw Error('Unexpected Meal log context on a cell text history target.');
  for(const point of value.points){
    if(!record(point)||typeof point.value!=='string'||typeof point.literal!=='boolean'||
      !integer(point.start,0,point.value.length)||!integer(point.end,point.start,point.value.length)||
      typeof point.direction!=='string'||!['forward','backward','none'].includes(point.direction)||
      point.anchor!==undefined&&!integer(point.anchor,0,value.anchors.length-1)||
      point.draft!==undefined&&(typeof point.draft!=='string'||!point.draft)
    )throw Error('Invalid text history checkpoint.');
    const selection=point.undoSelection;
    if(selection!==undefined&&(!record(selection)||!integer(selection.start,0,point.value.length)||
      !integer(selection.end,selection.start,point.value.length)||typeof selection.direction!=='string'||
      !['forward','backward','none'].includes(selection.direction)))throw Error('Invalid text history Undo selection.');
  }
  if(value.anchors[0]!==null||value.points[value.cursor].anchor!==value.activeAnchor)throw Error('Text history does not match its model anchor.');
  value.anchors.slice(1).forEach((edge,index)=>{
    if(!record(edge)||!integer(edge.parent,0,index))throw Error('Invalid text history anchor chain.');
    validateNative(edge.backward);validateNative(edge.forward);
  });
}
export function currentTextHistoryPoint(history:AnchoredTextHistory):TextHistoryPoint {
  validateTextHistory(history);
  const point=history.points[history.cursor];
  return{...copyPoint(point),...(history.lastMove==='undo'?point.undoSelection:undefined)};
}
function assertTarget(book:Workbook,target:TextHistoryTarget):void {
  const sheet=allSheets(book).find(sheet=>sheet.id===target.sheet);
  if(book.id!==target.book||!sheet||!sheet.rows.some(row=>row.id===target.row)||!sheet.columns.some(column=>column.id===target.column))throw Error('The text history target no longer exists. Its draft has not been applied.');
  if(target.reference){
    const source=book.references?.find(source=>source.id===target.reference),table=allTables(book).find(table=>table.id===source?.table);
    if(!source||!table||table.sheet!==sheet.id||table.header!==target.row&&!table.rows.includes(target.row)||!table.columns.some(field=>field.column===target.column))throw Error('The text history source changed. Its draft has not been applied.');
  }
  if(target.editor==='meal'){
    if(target.reference||!target.meal)throw Error('The saved Meal log text target is incomplete.');
    assertMealLogTextTarget(book,sheet,target.row,target.column,target.meal.field,target.meal.day);
  }
}
export function createTextHistory(current:Workbook,target:TextHistoryTarget,points:readonly TextHistoryPoint[],inverse:History,options:TextHistoryEnrollment={}):AnchoredTextHistory {
  assertTarget(current,target);validateNative(inverse,true);
  if(points.length<2||points.length>undoLimit+1)throw Error('Text history checkpoints exceed the Undo limit.');
  const cursor=options.cursor??points.length-1;
  if(!integer(cursor,0,points.length-1))throw Error('The committed text position is outside its retained checkpoints.');
  const first=points[0],origin=options.origin;
  const discarded=options.discarded??0;
  if(!integer(discarded,0,Number.MAX_SAFE_INTEGER)||discarded>0&&!origin)throw Error('The discarded text checkpoints need their captured original state.');
  if(!discarded&&origin&&(first.value!==origin.value||first.literal!==origin.literal||first.draft!==origin.draft)){
    throw Error('The retained text checkpoints no longer include their original text and literal state.');
  }
  const unchanged='patch'in inverse&&!inverse.patch.length;
  if(cursor===0&&!unchanged&&!discarded)throw Error('A committed initial checkpoint cannot change its native baseline.');
  const restored=target.editor!=='meal'&&'cells'in inverse
    ?{book:current,inverse:invertCellUndo(current,inverse)}
    :applyUndo(current,inverse);
  assertTarget(restored.book,target);
  const states:TextHistoryPoint[]=points.map(point=>({...copyPoint(point),anchor:undefined}));
  if(!discarded)states[0].anchor=0;
  states[cursor].anchor=unchanged?0:1;
  const history:AnchoredTextHistory={
    version:1,target:clone(target),points:states,
    anchors:unchanged?[null]:[null,{parent:0,backward:clone(inverse),forward:restored.inverse}],
    cursor,activeAnchor:unchanged?0:1,...(options.lastMove!==undefined?{lastMove:options.lastMove}:{})
  };
  return compactTextHistory(history);
}
export function extendTextHistory(current:Workbook,history:AnchoredTextHistory,tail:readonly TextHistoryPoint[],inverse:History):AnchoredTextHistory {
  validateTextHistory(history);validateNative(inverse,true);assertTarget(current,history.target);
  const active=history.activeAnchor,edge=history.anchors[active];
  if(!tail.length||history.cursor!==history.points.length-1||history.lastMove!==undefined||history.anchors.length>2||
    active!==history.anchors.length-1||edge&&edge.parent!==0||
    active>0&&history.points.slice(0,-1).some(point=>point.anchor===active)){
    throw Error('The active live text group changed. Start a new group before writing.');
  }
  const unchanged='patch'in inverse&&!inverse.patch.length;
  const backward=unchanged?edge?.backward:edge?coalesceUndo(current,edge.backward,inverse):inverse;
  const restored=backward?(history.target.editor!=='meal'&&'cells'in backward
    ?{book:current,inverse:invertCellUndo(current,backward)}
    :applyUndo(current,backward)):undefined;
  if(restored)assertTarget(restored.book,history.target);
  const anchors:AnchoredTextHistory['anchors']=backward&&restored?[null,{parent:0,backward:clone(backward),forward:restored.inverse}]:[null];
  const points=[...history.points.slice(0,-1).map(copyPoint),...tail.map(point=>({...copyPoint(point),anchor:undefined}))].slice(-undoLimit-1);
  const cursor=points.length-1,activeAnchor=anchors.length-1;
  points[cursor].anchor=activeAnchor;
  return compactTextHistory({...history,points,anchors,cursor,activeAnchor});
}
function modelPath(current:Workbook,history:AnchoredTextHistory,from:number,to:number):History|undefined {
  if(from===to)return;
  const ancestors=new Set<number>();let at=from;
  for(;;){
    ancestors.add(at);const edge=history.anchors[at];if(!edge)break;at=edge.parent;
  }
  const descending:AnchorEdge[]=[];at=to;
  while(!ancestors.has(at)){
    const edge=history.anchors[at];if(!edge)throw Error('The text history model anchors are disconnected.');
    descending.push(edge);at=edge.parent;
  }
  const common=at,entries:History[]=[];at=from;
  while(at!==common){
    const edge=history.anchors[at];if(!edge)throw Error('The text history model anchors are disconnected.');
    entries.push(edge.backward);at=edge.parent;
  }
  entries.push(...descending.reverse().map(edge=>edge.forward));
  let result:History|undefined;
  for(const entry of entries)result=result?coalesceUndo(current,entry,result):clone(entry);
  return result;
}
export function moveTextHistory(current:Workbook,history:AnchoredTextHistory,direction:'undo'|'redo',plan:PlanTextHistory):TextHistoryMove {
  validateTextHistory(history);assertTarget(current,history.target);
  const cursor=history.cursor+(direction==='undo'?-1:1);
  if(cursor<0||cursor>=history.points.length)throw Error('No further text checkpoint is available.');
  const point=copyPoint(history.points[cursor]),points=[...history.points],anchors=[...history.anchors];
  let book=current,native:History|undefined,activeAnchor=history.activeAnchor;
  if(point.anchor!==undefined){
    native=modelPath(current,history,activeAnchor,point.anchor);
    if(native){
      const restored=applyUndo(current,native).book,difference=structuralUndo(current,restored);
      if('patch'in difference&&!difference.patch.length)native=undefined;
      else book=restored;
    }
    activeAnchor=point.anchor;
  }else{
    const planned=plan(current,history.target,copyPoint(point));
    if(planned.kind==='draft'){
      if(!planned.reason)throw Error('The text checkpoint refusal has no explanation.');
      point.draft=planned.reason;point.anchor=activeAnchor;
    }else{
      book=planned.book;point.draft=undefined;
      if(planned.inverse){
        validateNative(planned.inverse);
        const restored=applyUndo(book,planned.inverse);
        native=restored.inverse;
        anchors.push({parent:activeAnchor,backward:clone(planned.inverse),forward:clone(native)});
        activeAnchor=anchors.length-1;
      }else if(book!==current)throw Error('A changed text checkpoint requires its native inverse.');
      point.anchor=activeAnchor;
    }
  }
  points[cursor]=point;
  const next={...history,points,anchors,cursor,activeAnchor,lastMove:direction};
  assertTarget(book,history.target);
  validateTextHistory(next);
  return{history:next,point:{...copyPoint(point),...(direction==='undo'?point.undoSelection:undefined)},book,native};
}
export function branchTextHistory(history:AnchoredTextHistory):AnchoredTextHistory {
  validateTextHistory(history);
  const points=history.points.slice(0,history.cursor+1);
  if(points.length<2)throw Error('A fully undone text history must be removed from its Undo stack.');
  return compactTextHistory({...history,points});
}
export function trimTextHistoryStart(history:AnchoredTextHistory,count:number):AnchoredTextHistory {
  validateTextHistory(history);
  if(!integer(count,1,Math.min(history.cursor,history.points.length-2)))throw Error('The text history retention boundary is outside its applied checkpoints.');
  return compactTextHistory({...history,points:history.points.slice(count),cursor:history.cursor-count});
}
function compactTextHistory(history:AnchoredTextHistory):AnchoredTextHistory {
  validateTextHistory(history);
  const visible=new Set(history.points.flatMap(point=>point.anchor===undefined?[]:[point.anchor]));
  visible.add(history.activeAnchor);
  const needed=new Set([0,...visible]),edges=new Map<number,AnchorEdge>();
  for(let index=history.anchors.length-1;index>0;index--){
    if(!needed.has(index))continue;
    let edge=history.anchors[index]!;
    while(edge.parent&&!visible.has(edge.parent)){
      const parent=history.anchors[edge.parent]!;
      const backward=coalesceUndoWithoutContext(parent.backward,edge.backward);
      const forward=coalesceUndoWithoutContext(edge.forward,parent.forward);
      if(!backward||!forward)break;
      edge={parent:parent.parent,backward,forward};
    }
    edges.set(index,edge);needed.add(edge.parent);
  }
  const mapping=new Map([[0,0]]),anchors:(AnchorEdge|null)[]=[null];
  for(let index=1;index<history.anchors.length;index++){
    if(!needed.has(index))continue;
    const edge=edges.get(index)!;
    mapping.set(index,anchors.length);
    anchors.push({...edge,parent:mapping.get(edge.parent)!});
  }
  const points=history.points.map(point=>({...copyPoint(point),anchor:point.anchor===undefined?undefined:mapping.get(point.anchor)!}));
  const activeAnchor=mapping.get(history.activeAnchor)!;
  const children=anchors.map(()=>[] as number[]);
  anchors.forEach((edge,index)=>{if(edge)children[edge.parent].push(index);});
  const exposed=new Set(points.flatMap(point=>point.anchor===undefined?[]:[point.anchor]));
  exposed.add(activeAnchor);
  let root=0;
  while(!exposed.has(root)&&children[root].length===1)root=children[root][0];
  const next={
    ...history,points:points.map(point=>({...point,anchor:point.anchor===undefined?undefined:point.anchor-root})),
    anchors:anchors.slice(root).map((edge,index)=>index===0?null:{...edge!,parent:edge!.parent-root}),
    activeAnchor:activeAnchor-root
  };
  validateTextHistory(next);return next;
}
export function textHistorySize(history:AnchoredTextHistory):number {
  const visible=new Set(history.points.flatMap(point=>point.anchor?[point.anchor]:[]));
  return history.points.length-1+history.anchors.length-1-visible.size;
}
export function validateTextModelEdge(value:unknown):asserts value is History {
  validateNative(value,true);
}
