import {undoLimit} from './undo-history';

export interface TextEditState {
  value:string;
  start:number;
  end:number;
  direction:'forward'|'backward'|'none';
}
export interface TextEditGroup {
  before:TextEditState;
  after:TextEditState;
  kind:'typing'|'deleting'|'standalone'|'composition';
}
export interface TextEditChange {
  newGroup:boolean;
  group:TextEditGroup;
}
export interface TextEditSnapshot {
  origin?:TextEditState;
  undo:TextEditGroup[];
  redo:TextEditGroup[];
  discarded:number;
  lastMove?:'undo'|'redo';
}
const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
const graphemes=(value:string)=>[...segmenter.segment(value)].map(part=>part.segment);
const copy=(state:TextEditState):TextEditState=>({...state});
const copyGroup=(group:TextEditGroup):TextEditGroup=>({...group,before:copy(group.before),after:copy(group.after)});
const same=(first:TextEditState,second:TextEditState)=>first.value===second.value&&first.start===second.start&&first.end===second.end&&first.direction===second.direction;
function validate(state:TextEditState):void {
  if(!Number.isInteger(state.start)||!Number.isInteger(state.end)||state.start<0||state.end<state.start||state.end>state.value.length)throw Error('Invalid text edit selection.');
}

export class TextEditGroups {
  private backward:TextEditGroup[]=[];
  private forward:TextEditGroup[]=[];
  private active:{group:TextEditGroup;count:number;at:number}|undefined;
  private composition:{before:TextEditState}|undefined;
  private initial:TextEditState|undefined;
  private discarded=0;
  private lastMove:'undo'|'redo'|undefined;

  get groups():TextEditGroup[]{return this.backward.map(copyGroup);}
  get undoCount():number{return this.backward.length;}
  get redoCount():number{return this.forward.length;}
  get discardedCount():number{return this.discarded;}
  get composing():boolean{return !!this.composition;}
  get canUndo():boolean{return !this.composition&&this.backward.length>0;}
  get canRedo():boolean{return !this.composition&&this.forward.length>0;}

  snapshot(afterComposition?:TextEditState):TextEditSnapshot {
    // Live writes need the final IME group before the event observer completes.
    if(this.composition&&!afterComposition)throw Error('Finish the active text composition before capturing its checkpoints.');
    if(afterComposition){
      validate(afterComposition);
      if(!this.composition)throw Error('There is no active text composition to capture.');
    }
    const snapshot:TextEditSnapshot={origin:this.initial?copy(this.initial):undefined,undo:this.backward.map(copyGroup),redo:[...this.forward].reverse().map(copyGroup),discarded:this.discarded,...(this.lastMove?{lastMove:this.lastMove}:{})};
    if(this.composition&&afterComposition&&this.composition.before.value!==afterComposition.value){
      snapshot.origin??=copy(this.composition.before);
      snapshot.undo.push({before:copy(this.composition.before),after:copy(afterComposition),kind:'composition'});
      if(snapshot.undo.length>undoLimit){snapshot.undo.shift();snapshot.discarded++;}
      snapshot.redo.length=0;delete snapshot.lastMove;
    }
    return snapshot;
  }
  boundary():void {
    if(!this.composition)this.active=undefined;
  }
  checkpoint(state:TextEditState):TextEditChange {
    validate(state);
    if(this.composition)throw Error('Finish the active text composition before changing its mode.');
    return{newGroup:true,group:copyGroup(this.append(state,state,'standalone'))};
  }
  beginComposition(before:TextEditState):void {
    validate(before);
    if(this.composition)return;
    this.boundary();this.composition={before:copy(before)};
  }
  endComposition(after:TextEditState):TextEditChange|undefined {
    validate(after);
    const composition=this.composition;
    if(!composition)return;
    this.composition=undefined;
    if(composition.before.value!==after.value)return{newGroup:true,group:copyGroup(this.append(composition.before,after,'composition'))};
  }
  record(before:TextEditState,after:TextEditState,inputType:string,at:number):TextEditChange[] {
    validate(before);validate(after);
    if(!Number.isFinite(at))throw Error('Invalid text edit time.');
    if(this.composition)return[];
    if(before.value===after.value){if(!same(before,after))this.boundary();return[];}
    const insertion=inputType==='insertText'||inputType==='insertLineBreak'||inputType==='insertParagraph';
    const deletion=/^delete(?:Content|Word|SoftLine|HardLine)(?:Backward|Forward)$/.test(inputType);
    if(before.start!==before.end||!insertion&&!deletion){
      this.boundary();return[{newGroup:true,group:copyGroup(this.append(before,after,'standalone'))}];
    }
    let start=before.start,inserted='',removed='';
    if(insertion){
      const length=after.value.length-before.value.length;
      if(length<0){this.boundary();return[{newGroup:true,group:copyGroup(this.append(before,after,'standalone'))}];}
      inserted=after.value.slice(start,start+length);
      if(before.value.slice(0,start)+inserted+before.value.slice(start)!==after.value){
        this.boundary();return[{newGroup:true,group:copyGroup(this.append(before,after,'standalone'))}];
      }
    }else{
      const length=before.value.length-after.value.length;
      if(inputType.endsWith('Backward'))start-=length;
      if(length<0||start<0||before.value.slice(0,start)+before.value.slice(start+length)!==after.value){
        this.boundary();return[{newGroup:true,group:copyGroup(this.append(before,after,'standalone'))}];
      }
      removed=before.value.slice(start,start+length);
    }
    const kind=insertion?'typing':'deleting';
    if(this.active&&(this.active.group.kind!==kind||!same(this.active.group.after,before)||at-this.active.at>=750||at<this.active.at))this.boundary();
    const parts=graphemes(insertion?inserted:removed),backward=deletion&&inputType.endsWith('Backward');
    let state=copy(before),remaining=removed,added='';
    const changes:TextEditChange[]=[];
    for(let offset=0;offset<parts.length;){
      const count=Math.min(40-(this.active?.count??0),parts.length-offset);
      let value:string,caret:number;
      if(insertion){
        added+=parts.slice(offset,offset+count).join('');
        value=before.value.slice(0,start)+added+before.value.slice(start);caret=start+added.length;
      }else{
        const piece=backward?parts.slice(parts.length-offset-count,parts.length-offset).join(''):parts.slice(offset,offset+count).join('');
        remaining=backward?remaining.slice(0,remaining.length-piece.length):remaining.slice(piece.length);
        value=before.value.slice(0,start)+remaining+before.value.slice(start+removed.length);caret=backward?start+remaining.length:start;
      }
      offset+=count;
      const next=offset===parts.length?copy(after):{value,start:caret,end:caret,direction:'none' as const};
      const newGroup=!this.active;
      if(!this.active){
        const group=this.append(state,next,kind);
        this.active={group,count:0,at};
      }else this.active.group.after=copy(next);
      this.active.count+=count;this.active.at=at;state=next;
      changes.push({newGroup,group:copyGroup(this.active.group)});
      if(this.active.count===40)this.boundary();
    }
    return changes;
  }
  undo():TextEditState|undefined {
    if(this.composition)return;
    this.boundary();
    const group=this.backward.pop();if(!group)return;
    this.forward.push(group);this.lastMove='undo';return copy(group.before);
  }
  redo():TextEditState|undefined {
    if(this.composition)return;
    this.boundary();
    const group=this.forward.pop();if(!group)return;
    this.backward.push(group);this.lastMove='redo';return copy(group.after);
  }
  private append(before:TextEditState,after:TextEditState,kind:TextEditGroup['kind']):TextEditGroup {
    const group={before:copy(before),after:copy(after),kind};
    this.initial??=copy(before);
    this.backward.push(group);if(this.backward.length>undoLimit){this.backward.shift();this.discarded++;}
    this.forward.length=0;this.active=undefined;this.lastMove=undefined;return group;
  }
}
