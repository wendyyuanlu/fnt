import {describe,expect,it} from 'vitest';
import {TextEditGroups,type TextEditState} from '../src/text-edit-groups';

const state=(value:string,start=value.length,end=start,direction:TextEditState['direction']='none'):TextEditState=>({value,start,end,direction});
describe('shared text edit groups',()=>{
  it('reports only affected groups so input adapters can join history without copying the whole stack',()=>{
    const history=new TextEditGroups(),first=history.record(state(''),state('a'),'insertText',0);
    expect(first).toEqual([{newGroup:true,group:{before:state(''),after:state('a'),kind:'typing'}}]);
    const next=history.record(state('a'),state('a'.repeat(42)),'insertText',1);
    expect(next).toEqual([
      {newGroup:false,group:{before:state(''),after:state('a'.repeat(40)),kind:'typing'}},
      {newGroup:true,group:{before:state('a'.repeat(40)),after:state('a'.repeat(42)),kind:'typing'}}
    ]);
    expect(first[0].group.after).toEqual(state('a'));
    next[0].group.after.value='Not live history';
    expect(history.undo()).toEqual(state('a'.repeat(40)));
  });
  it('reports completed composition atomically and emits no change for a cancelled composition',()=>{
    const history=new TextEditGroups();
    history.beginComposition(state(''));
    expect(history.record(state(''),state('draft'),'insertCompositionText',0)).toEqual([]);
    expect(history.endComposition(state('accepted'))).toEqual({newGroup:true,group:{before:state(''),after:state('accepted'),kind:'composition'}});
    history.undo();history.beginComposition(state(''));
    expect(history.endComposition(state(''))).toBeUndefined();
    expect(history.redo()).toEqual(state('accepted'));
  });
  it('captures cancelled composition for native enrollment without consuming the composition or its Redo provenance',()=>{
    const history=new TextEditGroups();
    history.record(state(''),state('a'),'insertReplacementText',0);history.undo();
    history.beginComposition(state(''));
    expect(()=>history.snapshot()).toThrow('Finish the active text composition');
    const captured=history.snapshot(state(''));
    expect(captured.lastMove).toBe('undo');expect(captured.redo).toHaveLength(1);
    expect(history.composing).toBe(true);expect(history.redoCount).toBe(1);
    history.endComposition(state(''));
    expect(history.snapshot()).toEqual(captured);expect(history.redo()).toEqual(state('a'));
    expect(()=>history.snapshot(state('a'))).toThrow('There is no active text composition');
  });
  it('projects one atomic completed composition before a live native write with the same retained boundary as actual completion',()=>{
    const history=new TextEditGroups();
    for(let index=0;index<1000;index++)history.record(state(index?String(index):''),state(String(index+1)),'insertReplacementText',index);
    const before=state('1000'),after=state('\u754c'.repeat(47));
    history.beginComposition(before);
    const captured=history.snapshot(after),expected=structuredClone(captured);
    expect(captured.origin).toEqual(state(''));expect(captured.discarded).toBe(1);
    expect(captured.undo).toHaveLength(1000);
    expect(captured.undo.at(-1)).toEqual({before,after,kind:'composition'});
    expect(history.composing).toBe(true);expect(history.discardedCount).toBe(0);
    captured.undo.at(-1)!.before.value='Not live history';after.value='Not captured history';
    history.endComposition(state('\u754c'.repeat(47)));
    expect(history.snapshot()).toEqual(expected);expect(history.undo()).toEqual(before);
  });
  it.each([
    ['ASCII','a'],['combined accent','a\u0301'],['family emoji','\u{1f468}\u200d\u{1f469}\u200d\u{1f467}\u200d\u{1f466}']
  ])('ends at forty user-perceived characters, not UTF-16 units: %s',(_name,character)=>{
    const history=new TextEditGroups(),text=character.repeat(39);
    history.record(state(''),state(text),'insertText',0);
    history.record(state(text),state(text+character),'insertText',1);
    history.record(state(text+character),state(text+character.repeat(2)),'insertText',2);
    expect(history.groups.map(group=>group.after.value)).toEqual([character.repeat(40),character.repeat(41)]);
    expect(history.undo()).toEqual(state(character.repeat(40)));
    expect(history.undo()).toEqual(state(''));
    expect(history.redo()).toEqual(state(character.repeat(40)));
    expect(history.redo()).toEqual(state(character.repeat(41)));
  });
  it('counts spaces and punctuation and splits a multi-character typing event at the exact boundary',()=>{
    const history=new TextEditGroups(),text='a'.repeat(38)+' ';
    history.record(state(''),state(text),'insertText',0);
    history.record(state(text),state(text+'!?'),'insertText',1);
    expect(history.undo()).toEqual(state(text+'!'));
    expect(history.undo()).toEqual(state(''));
  });
  it('joins a 749ms pause but ends on a pause of exactly 750ms',()=>{
    const history=new TextEditGroups();
    history.record(state(''),state('a'),'insertText',0);
    history.record(state('a'),state('ab'),'insertText',749);
    history.record(state('ab'),state('abc'),'insertText',1499);
    expect(history.undo()).toEqual(state('ab'));
    expect(history.undo()).toEqual(state(''));
  });
  it('keeps deletion separate from typing even without a pause',()=>{
    const history=new TextEditGroups();
    history.record(state(''),state('abc'),'insertText',0);
    history.record(state('abc'),state('ab'),'deleteContentBackward',1);
    expect(history.undo()).toEqual(state('abc'));
    expect(history.undo()).toEqual(state(''));
  });
  it.each(['Backward','Forward'])('splits accelerated %s deletion at forty, including repeated text',direction=>{
    const history=new TextEditGroups(),text='x'.repeat(41),backward=direction==='Backward';
    history.record(state(text,backward?41:0),state('',0),'deleteWord'+direction,0);
    expect(history.groups.map(group=>group.after.value)).toEqual(['x','']);
    expect(history.undo()).toEqual(state('x',backward?1:0));
    expect(history.undo()).toEqual(state(text,backward?41:0));
  });
  it('makes paste and cut standalone without joining neighboring typing',()=>{
    const history=new TextEditGroups(),pasted='x'.repeat(80);
    history.record(state(''),state('a'),'insertText',0);
    history.record(state('a'),state('a'+pasted),'insertFromPaste',1);
    history.record(state('a'+pasted,1,81,'backward'),state('a',1),'deleteByCut',2);
    history.record(state('a'),state('ab'),'insertText',3);
    expect(history.undo()).toEqual(state('a'));
    expect(history.undo()).toEqual(state('a'+pasted,1,81,'backward'));
    expect(history.undo()).toEqual(state('a'));
    expect(history.undo()).toEqual(state(''));
  });
  it('keeps a large selection replacement together and restores both selection directions',()=>{
    const history=new TextEditGroups(),before=state('hello',1,4,'backward'),after=state('h'+'y'.repeat(60)+'o',61);
    history.record(before,after,'insertText',0);
    expect(history.groups).toHaveLength(1);
    expect(history.undo()).toEqual(before);
    expect(history.redo()).toEqual(after);
  });
  it('ends a group when the caret moves or a field boundary is explicitly reported',()=>{
    const history=new TextEditGroups();
    history.record(state(''),state('a'),'insertText',0);
    history.record(state('a',0),state('Xa',1),'insertText',1);
    history.boundary();
    history.record(state('Xa',1),state('XYa',2),'insertText',2);
    expect(history.undo()).toEqual(state('Xa',1));
    expect(history.undo()).toEqual(state('a',0));
    expect(history.undo()).toEqual(state(''));
  });
  it('never splits an active composition at the character or pause threshold',()=>{
    const history=new TextEditGroups(),text='\u4e2d'.repeat(47);
    history.beginComposition(state(''));
    history.record(state(''),state('\u4e2d'),'insertCompositionText',0);
    history.record(state('\u4e2d'),state(text),'insertCompositionText',10000);
    expect(history.undo()).toBeUndefined();
    history.boundary();
    history.endComposition(state(text));
    history.record(state(text),state(text+'a'),'insertText',10001);
    expect(history.undo()).toEqual(state(text));
    expect(history.undo()).toEqual(state(''));
    expect(history.redo()).toEqual(state(text));
  });
  it('does not add an undo entry for cancelled composition',()=>{
    const history=new TextEditGroups();
    history.beginComposition(state('before'));
    history.record(state('before'),state('during'),'insertCompositionText',0);
    history.endComposition(state('before'));
    expect(history.groups).toEqual([]);
  });
  it('clears redo on a new edit, but not on a cancelled composition',()=>{
    const history=new TextEditGroups();
    history.record(state(''),state('a'),'insertText',0);
    history.undo();
    history.beginComposition(state(''));
    history.record(state(''),state('temporary'),'insertCompositionText',1);
    history.endComposition(state(''));
    expect(history.redo()).toEqual(state('a'));
    history.undo();
    history.record(state(''),state('b'),'insertText',2);
    expect(history.canRedo).toBe(false);
    expect(history.redo()).toBeUndefined();
  });
  it('retains the true origin and chronological Redo across the exact local truncation boundary',()=>{
    const history=new TextEditGroups(),origin=state('origin',1,5,'backward');
    let before=origin;
    for(let index=0;index<1001;index++){
      const after=state(`value-${index}`);
      history.record(before,after,'insertReplacementText',index);before=after;
    }
    const retained=history.snapshot();
    expect(retained.origin).toEqual(origin);expect(retained.discarded).toBe(1);
    expect(retained.undo).toHaveLength(1000);expect(retained.undo[0].before.value).toBe('value-0');
    history.undo();history.undo();
    const partial=history.snapshot();
    expect(partial.undo).toHaveLength(998);
    expect(partial.redo.map(group=>group.after.value)).toEqual(['value-999','value-1000']);
    partial.origin!.value='Not the origin';partial.undo[0].before.value='Not the baseline';partial.redo[0].after.value='Not the future';
    expect(history.redo()).toEqual(state('value-999'));
    expect(history.undo()).toEqual(state('value-998'));
    history.record(state('value-998'),state('branch'),'insertReplacementText',1002);
    const branched=history.snapshot();
    expect(branched.origin).toEqual(origin);expect(branched.discarded).toBe(1);
    expect(branched.redo).toEqual([]);expect(branched.undo[0].before.value).toBe('value-0');
  });
  it('captures composition origin only after completion without exposing an active or cancelled composition',()=>{
    const history=new TextEditGroups(),before=state('before',0,6,'backward'),after=state('\u4e2d'.repeat(47));
    history.beginComposition(before);
    expect(()=>history.snapshot()).toThrow(/active text composition/);
    history.endComposition(before);
    expect(history.snapshot()).toEqual({origin:undefined,undo:[],redo:[],discarded:0});
    history.beginComposition(before);history.endComposition(after);
    const snapshot=history.snapshot();
    expect(snapshot.origin).toEqual(before);
    expect(snapshot.undo).toEqual([{before,after,kind:'composition'}]);
    expect(snapshot.redo).toEqual([]);expect(snapshot.discarded).toBe(0);
  });
});
