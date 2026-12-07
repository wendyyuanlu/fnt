import type {NutritionFreeformLine} from './food-capture';
import {nutritionFreeformEditBase,spliceNutritionFreeformLines} from './nutrition-freeform-inputs';
import {TextEditGroups,type TextEditChange,type TextEditState} from './text-edit-groups';

type Lines=readonly NutritionFreeformLine[];
type Commit=(lines:NutritionFreeformLine[])=>boolean;
interface Point{state:TextEditState;lineIds:string[]}
interface LineGroup{before:Point;after:Point}
const point=(lines:Lines,state:TextEditState):Point=>({state:{...state},lineIds:lines.map(line=>line.id)});
const restore=(saved:Point):NutritionFreeformLine[]=>{
  const text=saved.state.value.split('\n');
  if(text.length!==saved.lineIds.length)throw Error('The saved freeform text checkpoints no longer match their line identities.');
  return text.map((text,index)=>({id:saved.lineIds[index],text}));
};
function edited(lines:Lines,before:TextEditState,after:TextEditState,inputType:string):NutritionFreeformLine[]{
  const base=nutritionFreeformEditBase(lines);
  if(base.text!==before.value)throw Error('The freeform editor no longer matches its saved text.');
  if(inputType==='historyUndo'||inputType==='historyRedo')throw Error('Freeform Undo and Redo require the recorded line checkpoints.');
  let start=before.start,end=before.end;
  if(start===end&&/^delete.*(?:Backward|Forward)$/.test(inputType)){
    const length=before.value.length-after.value.length;
    if(inputType.endsWith('Backward'))start-=length;else end+=length;
  }
  const length=after.value.length-(before.value.length-(end-start)),insert=after.value.slice(start,start+Math.max(0,length));
  if(length<0||start<0||end>before.value.length||before.value.slice(0,start)+insert+before.value.slice(end)!==after.value)throw Error('This browser edit did not provide a matching freeform replacement range. No inputs were saved.');
  return spliceNutritionFreeformLines(lines,base,start,end,insert);
}
export class NutritionFreeformEdit{
  private groups=new TextEditGroups();
  private backward:LineGroup[]=[];
  private forward:LineGroup[]=[];
  private current:ReturnType<typeof nutritionFreeformEditBase>|undefined;
  private composition:{before:TextEditState;lines:NutritionFreeformLine[]}|undefined;
  get composing():boolean{return !!this.composition||this.groups.composing;}
  boundary():void{this.groups.boundary();}
  reset():void{
    this.groups=new TextEditGroups();this.backward=[];this.forward=[];this.current=undefined;this.composition=undefined;
  }
  matches(lines:Lines):boolean{
    const base=nutritionFreeformEditBase(lines),saved=this.current;
    return!saved||base.text===saved.text&&base.lineIds.length===saved.lineIds.length&&base.lineIds.every((id,index)=>id===saved.lineIds[index]);
  }
  private assertCurrent(lines:Lines):void{
    if(!this.matches(lines))throw Error('These freeform inputs changed outside the active editor. Reopen them before editing.');
  }
  private accept(lines:NutritionFreeformLine[],commit:Commit):void{
    if(!commit(lines))throw Error('The freeform edit was not saved. Reopen the current inputs before editing again.');
    this.current=nutritionFreeformEditBase(lines);
  }
  private append(change:TextEditChange,before:Lines,after:Lines):void{
    const saved={before:point(before,change.group.before),after:point(after,change.group.after)};
    if(change.newGroup)this.backward.push(saved);
    else{
      const previous=this.backward.at(-1);
      if(!previous)throw Error('The active freeform text group lost its line checkpoint.');
      previous.after=saved.after;
    }
    if(this.backward.length>this.groups.undoCount)this.backward.splice(0,this.backward.length-this.groups.undoCount);
    this.forward=[];
  }
  record(lines:Lines,before:TextEditState,after:TextEditState,inputType:string,at:number,commit:Commit):void{
    try{
      if(this.composing)throw Error('Finish the active text composition before recording another freeform edit.');
      this.assertCurrent(lines);
      if(before.value===after.value){this.groups.record(before,after,inputType,at);return;}
      const next=edited(lines,before,after,inputType),changes=this.groups.record(before,after,inputType,at);
      const first=Math.max(0,changes.length-this.groups.undoCount);
      let staged=first?edited(lines,before,changes[first].group.before,inputType):lines,state=before;
      if(first)this.backward=[];
      for(let index=first;index<changes.length;index++){
        const change=changes[index];
        // Group boundaries must not reinterpret one native replacement as multiple line edits.
        const updated=index===changes.length-1?next:edited(lines,before,change.group.after,inputType);
        this.append(change,staged,updated);staged=updated;state=change.group.after;
      }
      if(!changes.length||state.value!==after.value)throw Error('The freeform native edit did not produce complete text checkpoints.');
      this.accept(staged.map(line=>({...line})),commit);
    }catch(error){this.reset();throw error;}
  }
  beginComposition(lines:Lines,before:TextEditState):void{
    this.assertCurrent(lines);
    if(this.composing||nutritionFreeformEditBase(lines).text!==before.value)throw Error('The freeform composition no longer matches its saved inputs.');
    this.groups.beginComposition(before);this.composition={before:{...before},lines:lines.map(line=>({...line}))};
  }
  endComposition(lines:Lines,after:TextEditState,commit:Commit):void{
    try{
      const active=this.composition;
      if(!active)throw Error('The freeform composition has no captured edit range.');
      this.assertCurrent(lines);
      const expected=nutritionFreeformEditBase(active.lines),current=nutritionFreeformEditBase(lines);
      if(expected.text!==current.text||expected.lineIds.length!==current.lineIds.length||expected.lineIds.some((id,index)=>id!==current.lineIds[index]))throw Error('The saved freeform inputs changed during text composition.');
      const next=edited(lines,active.before,after,'insertFromComposition'),change=this.groups.endComposition(after);
      if(!change){this.composition=undefined;return;}
      this.append(change,lines,next);this.accept(next,commit);
      this.composition=undefined;
    }catch(error){this.reset();throw error;}
  }
  move(lines:Lines,direction:'undo'|'redo',commit:Commit):TextEditState|undefined{
    this.assertCurrent(lines);
    if(this.composing)throw Error('Finish the active text composition before using freeform Undo or Redo.');
    const stack=direction==='undo'?this.backward:this.forward,group=stack.at(-1);
    if(!group)return;
    const saved=direction==='undo'?group.before:group.after,next=restore(saved);
    this.accept(next,commit);
    const state=direction==='undo'?this.groups.undo():this.groups.redo();
    if(!state||state.value!==saved.state.value)throw Error('The freeform text and line history no longer match.');
    stack.pop();(direction==='undo'?this.forward:this.backward).push(group);
    return{...state};
  }
}
