import {expect,it} from 'vitest';
import {allTables,blankSheet,clone,createDemo,key,renameColumn,setInput} from '../src/model';
import {applyUndo,editSnapshot,structuralUndo,type History} from '../src/undo-history';
import {currentTextHistoryPoint,type TextHistoryPoint,type TextHistoryTarget} from '../src/anchored-text-history';
import {TextEditGroups,type TextEditGroup} from '../src/text-edit-groups';
import {prepareCellTextCheckpoint} from '../src/cell-text-checkpoint';
import {mergeSyncWorkbooks,rebaseSyncHistory} from '../src/sync-merge';
import {appendCommittedUndoHistory,attachCommittedTextHistory,branchCommittedTextHistory,captureCommittedTextHistory,committedTextPoints,enrollCommittedTextHistory,extendCommittedTextHistory,moveCommittedTextHistory,nativeTextHistory,validateCommittedTextHistory,type CommittedUndoHistory} from '../src/committed-text-history';

const point=(value:string,draft?:string):TextHistoryPoint=>({value,start:value.length,end:value.length,direction:'none',literal:false,draft});
it('retains a literal-mode boundary between typing groups without changing their text',()=>{
  const {target}=fixture(),groups=new TextEditGroups(),initial=point(''),draft=point('=draft'),literal=point('=draftx');
  groups.record(initial,draft,'insertText',0);
  groups.checkpoint(draft);
  expect(groups.record(draft,literal,'insertText',1)[0].newGroup).toBe(true);
  const captured=captureCommittedTextHistory(target,groups.snapshot(),[
    {before:false,after:false},{before:false,after:true},{before:true,after:true}
  ],[],{literal:false});
  expect(captured.points.map(point=>[point.value,point.literal])).toEqual([
    ['',false],['=draft',false],['=draft',true],['=draftx',true]
  ]);
  expect(groups.undo()?.value).toBe('=draft');
  expect(groups.undo()?.value).toBe('=draft');
  expect(groups.undo()?.value).toBe('');
  expect(groups.redo()?.value).toBe('=draft');
  expect(groups.redo()?.value).toBe('=draft');
  expect(groups.redo()?.value).toBe('=draftx');
});

it('captures independent chronological checkpoints from both local stacks before editor state is cleared',()=>{
  const {target}=fixture(),groups=new TextEditGroups(),initial=point('original'),first=point('first'),second=point('second'),third=point('third');
  groups.record({...initial,start:0,end:initial.value.length},first,'insertText',0);
  groups.record({...first,start:0,end:first.value.length},second,'insertText',1);
  groups.record({...second,start:0,end:second.value.length},third,'insertText',2);
  groups.undo();groups.undo();
  const snapshot=groups.snapshot(),modes=[{before:false,after:true}],redoModes=[{before:false,after:true},{before:true,after:false}];
  const captured=captureCommittedTextHistory(target,snapshot,modes,redoModes,{literal:false}),original=clone(captured);
  expect(captured.points.map(point=>[point.value,point.literal])).toEqual([['original',false],['first',true],['second',false],['third',true]]);
  expect(captured.options).toMatchObject({cursor:1,discarded:0,lastMove:'undo',origin:{value:'original',literal:false}});
  expect(()=>captureCommittedTextHistory(target,snapshot,[...modes,redoModes[0]],[redoModes[1]],{literal:false})).toThrow(/literal mode stacks/);
  snapshot.origin!.value='Changed origin';snapshot.undo[0].after.value='Changed current';snapshot.redo[0].before.value='Changed future';
  modes[0].after=false;redoModes[1].before=false;target.row='Changed selected row';
  expect(captured).toEqual(original);
});

it('keeps discarded original draft provenance separate from the first retained raw checkpoint',()=>{
  const {target}=fixture(),origin=point('original'),before=point('retained'),after=point('new');
  const captured=captureCommittedTextHistory(target,{
    origin,undo:[{kind:'standalone',before,after}],redo:[],discarded:1
  },[{before:true,after:false}],[],{literal:false,draft:'Original refused checkpoint'});
  expect(captured.points[0]).toMatchObject({value:'retained',literal:true});
  expect(captured.points[0].draft).toBeUndefined();
  expect(captured.options).toMatchObject({cursor:1,discarded:1,origin:{value:'original',literal:false,draft:'Original refused checkpoint'}});
});

it('captures independent Meal day and field identities before later editor context changes',()=>{
  const {target}=fixture(),before=point('original'),after=point('replacement');
  target.editor='meal';target.meal={day:'original-day',field:'food'};
  const captured=captureCommittedTextHistory(target,{
    origin:before,undo:[{kind:'standalone',before,after}],redo:[],discarded:0
  },[{before:true,after:true}],[],{literal:true});
  target.meal.day='another-day';target.meal.field='notes';
  expect(captured.target.meal).toEqual({day:'original-day',field:'food'});
  expect(()=>{captured.target.meal!.day='must not alter a queued capture';}).toThrow(TypeError);
  expect(captured.target.meal).toEqual({day:'original-day',field:'food'});
});

it('keeps the actual local Undo-before and Redo-after selections when capturing its current committed cursor',()=>{
  const {initial,target,plan}=fixture(),name=initial.tables[0].columns[0].name,groups=new TextEditGroups();
  const eighty=point('A'.repeat(80)),last={...point('A'.repeat(8)+'X'+'A'.repeat(68)),start:9,end:9};
  groups.record({...point(name),start:0,end:name.length,direction:'backward'},eighty,'insertText',0);
  groups.record({...eighty,start:8,end:12,direction:'backward'},last,'insertText',1);
  const capture=(current:ReturnType<TextEditGroups['undo']>)=>{
    if(!current)throw Error('Expected a local text position.');
    const snapshot=groups.snapshot(),ordered=[...snapshot.undo,...snapshot.redo];
    const points=committedTextPoints(ordered,ordered.map(()=>({before:false,after:false})));
    const prepared=plan(initial,target,{...current,literal:false});
    if(prepared.kind!=='accepted'||!prepared.inverse)throw Error('Expected a valid current header model.');
    const entry=attachCommittedTextHistory(prepared.book,prepared.inverse,target,points,{
      cursor:snapshot.undo.length,origin:{...snapshot.origin!,literal:false},discarded:snapshot.discarded,lastMove:snapshot.lastMove
    });
    expect(currentTextHistoryPoint(entry.textHistory)).toMatchObject(current);
  };
  capture(groups.undo());
  capture(groups.redo());
});

function fixture(){
  const initial=createDemo(),table=initial.tables[0],field=table.columns[0],name=field.name;
  renameColumn(initial,table,table.columns[1].id,'A'.repeat(40));
  table.columns[2].formulaDefault=`=[@[${name}]]`;
  const target:TextHistoryTarget={book:initial.id,sheet:table.sheet,row:table.header,column:field.column,editor:'formula'};
  const plan=prepareCellTextCheckpoint;
  const final=editSnapshot(initial);
  renameColumn(final,allTables(final).find(item=>item.id===table.id)!,field.id,'A'.repeat(100));
  const entry=attachCommittedTextHistory(final,structuralUndo(initial,final),target,[point(name),point('A'.repeat(40)),point('A'.repeat(80)),point('A'.repeat(100))]);
  return{initial,final,target,plan,entry};
}

it('binds persisted active editor provenance to the actual committed leaf and clears it on a branch or move',()=>{
  const {final,plan,entry}=fixture(),moved=moveCommittedTextHistory(final,{undo:[entry],redo:[]},'undo',plan)!;
  const text=moved.history.undo.at(-1)!.textHistory!;
  const history:CommittedUndoHistory={...moved.history,textEditor:{target:clone(text.target),stack:'undo',cursor:text.cursor,start:2,end:6,direction:'backward'}};
  const original=clone(history);
  expect(()=>validateCommittedTextHistory(history)).not.toThrow();
  for(const changed of [
    {...history.textEditor!,cursor:1},
    {...history.textEditor!,target:{...text.target,row:'Missing saved row'}},
    {...history.textEditor!,start:-1},
    {...history.textEditor!,end:text.points[text.cursor].value.length+1},
    {...history.textEditor!,stack:'redo' as const}
  ])expect(()=>validateCommittedTextHistory({...history,textEditor:changed})).toThrow('saved active text editor');
  expect(branchCommittedTextHistory(history).textEditor).toBeUndefined();
  const next=moveCommittedTextHistory(moved.book,history,'undo',plan)!;
  expect(next.history.textEditor).toBeUndefined();
  expect(history).toEqual(original);
});

it('retains explicit editor provenance at a fully undone Redo origin without reopening it on the next logical move',()=>{
  const {final,plan,entry}=fixture();
  let book=final,history:CommittedUndoHistory={undo:[entry],redo:[]};
  for(let index=0;index<3;index++){
    const next=moveCommittedTextHistory(book,history,'undo',plan)!;book=next.book;history=next.history;
  }
  const text=history.redo.at(-1)!.textHistory!;
  history={...history,textEditor:{target:clone(text.target),stack:'redo',cursor:0,start:0,end:0,direction:'none'}};
  expect(()=>validateCommittedTextHistory(history)).not.toThrow();
  const restored=clone(history),next=moveCommittedTextHistory(book,restored,'redo',plan)!;
  expect(next.history.textEditor).toBeUndefined();expect(restored.textEditor).toEqual(history.textEditor);
});

it('extends an owned live group using the actual mixed native inverses without adding an Undo action',()=>{
  const original=createDemo(),table=original.tables[0],sheet=original.sheets.find(sheet=>sheet.id===table.sheet)!,row=table.rows[0],column=table.columns[0].column,address=key(row,column);
  setInput(original,sheet,row,column,'Origin');
  const target:TextHistoryTarget={book:original.id,sheet:sheet.id,row,column,editor:'formula'};
  const first=editSnapshot(original);
  setInput(first,first.sheets.find(sheet=>sheet.id===target.sheet)!,row,column,'OriginA');
  const origin={...point('Origin'),start:1,end:4,direction:'backward' as const};
  const history=enrollCommittedTextHistory(first,{undo:[],redo:[]},{cells:[{sheet:sheet.id,key:address,value:clone(sheet.cells[address])}]},target,[origin,point('OriginA')]);
  const entry=history.undo.at(-1)!,saved=clone({original,first,history});
  const second=editSnapshot(first);
  setInput(second,second.sheets.find(sheet=>sheet.id===target.sheet)!,row,column,'OriginAA');
  const inverse=structuralUndo(first,second),after={...point('OriginAA'),start:2,end:5,direction:'backward' as const};
  const extended=extendCommittedTextHistory(second,history,entry,[after],inverse);
  expect(extended.undo).toHaveLength(1);expect(extended.undo[0].textHistory!.points).toHaveLength(2);
  const noReplay=()=>{throw Error('Cached live edges must not replay a domain writer.');};
  const undone=moveCommittedTextHistory(second,extended,'undo',noReplay)!;
  expect(undone.book).toEqual(original);expect(undone.point).toMatchObject(origin);
  const redone=moveCommittedTextHistory(undone.book,undone.history,'redo',noReplay)!;
  expect(redone.book).toEqual(second);expect(redone.point).toMatchObject(after);
  expect(()=>extendCommittedTextHistory(second,history,clone(entry),[after],inverse)).toThrow('Another action replaced');
  expect(()=>extendCommittedTextHistory(second,redone.history,redone.history.undo.at(-1)!,[after],{patch:[]})).toThrow('active live text group changed');
  expect({original,first,history}).toEqual(saved);
});

it('extends a refused raw endpoint without replacing its last accepted live model or losing its cached Redo',()=>{
  const {initial,target,plan}=fixture(),accepted=plan(initial,target,point('A'.repeat(39)));
  if(accepted.kind!=='accepted'||!accepted.inverse)throw Error('Expected the accepted live endpoint.');
  const history=enrollCommittedTextHistory(accepted.book,{undo:[],redo:[]},accepted.inverse,target,[point(initial.tables[0].columns[0].name),point('A'.repeat(39))]);
  const original=clone({book:accepted.book,history}),refused=point('A'.repeat(40),'Column names must be nonempty and unique in the table.');
  const extended=extendCommittedTextHistory(accepted.book,history,history.undo.at(-1)!,[refused],{patch:[]});
  const noReplay=()=>{throw Error('Cached refused endpoints must not invoke a domain writer.');};
  const undone=moveCommittedTextHistory(accepted.book,extended,'undo',noReplay)!;
  expect(undone.book).toEqual(initial);
  const redone=moveCommittedTextHistory(undone.book,undone.history,'redo',noReplay)!;
  expect(redone.book).toEqual(accepted.book);expect(redone.point).toMatchObject(refused);
  expect({book:accepted.book,history}).toEqual(original);
});

it('expires only the old raw prefix when an extended live input crosses the shared checkpoint capacity',()=>{
  const {initial,final,target,plan}=fixture();
  const points=[point(initial.tables[0].columns[0].name),...Array.from({length:999},(_,index)=>point(`Retained live ${index+1}`)),point(final.tables[0].columns[0].name)];
  const history=enrollCommittedTextHistory(final,{undo:[],redo:[]},structuralUndo(initial,final),target,points);
  const next=plan(final,target,point('Latest live endpoint'));
  if(next.kind!=='accepted'||!next.inverse)throw Error('Expected the next live endpoint.');
  const extended=extendCommittedTextHistory(next.book,history,history.undo.at(-1)!,[point('Intermediate live endpoint'),point('Latest live endpoint')],next.inverse);
  const retained=extended.undo.at(-1)!.textHistory!;
  expect(retained.points).toHaveLength(1001);expect(retained.points[0].value).toBe('Retained live 1');
  expect(retained.points[0].anchor).toBeUndefined();
  expect(currentTextHistoryPoint(retained).value).toBe('Latest live endpoint');
  const undone=moveCommittedTextHistory(next.book,extended,'undo',plan)!;
  expect(undone.point.value).toBe('Intermediate live endpoint');
  expect(undone.book.tables[0].columns[0].name).toBe('Intermediate live endpoint');
  expect(history.undo[0].textHistory!.points[0].value).toBe(initial.tables[0].columns[0].name);
});

it('keeps partially undone groups ahead of later native Redo entries and forwards only actual model transitions',()=>{
  const {initial,final,plan,entry}=fixture(),original=clone({initial,final,entry});
  const later={cells:[{sheet:'later',key:'row:column'}]},start:CommittedUndoHistory={undo:[entry],redo:[later],navigationVersion:7};
  const eighty=moveCommittedTextHistory(final,start,'undo',plan)!;
  expect(eighty.history.undo[0].textHistory?.cursor).toBe(2);
  expect(eighty.history.navigationVersion).toBe(7);
  expect(eighty.history.redo).toEqual([later]);
  expect(applyUndo(final,eighty.forward!).book).toEqual(eighty.book);
  const forty=moveCommittedTextHistory(eighty.book,eighty.history,'undo',plan)!;
  expect(forty.book).toBe(eighty.book);expect(forty.forward).toBeUndefined();expect(forty.point.draft).toContain('unique');
  const again=moveCommittedTextHistory(forty.book,forty.history,'redo',plan)!;
  expect(again.point.value).toBe('A'.repeat(80));expect(again.forward).toBeUndefined();
  const back=moveCommittedTextHistory(forty.book,forty.history,'undo',plan)!;
  expect(back.book).toEqual(initial);expect(back.history.undo).toEqual([]);expect(back.history.redo).toHaveLength(2);
  const restored=moveCommittedTextHistory(back.book,back.history,'redo',plan)!;
  expect(restored.point.draft).toContain('unique');expect(restored.book).toEqual(eighty.book);
  const next=moveCommittedTextHistory(restored.book,restored.history,'redo',plan)!;
  const finished=moveCommittedTextHistory(next.book,next.history,'redo',plan)!;
  expect(finished.book).toEqual(final);expect(finished.history.redo).toEqual([later]);
  expect(moveCommittedTextHistory(finished.book,finished.history,'redo',plan)).toBeUndefined();
  expect({initial,final,entry}).toEqual(original);
});

it('branches raw40/model80 through native41 without reviving the pruned raw80/100 futures',()=>{
  const {initial,final,target,plan,entry}=fixture();
  const eighty=moveCommittedTextHistory(final,{undo:[entry],redo:[],navigationVersion:3},'undo',plan)!;
  const forty=moveCommittedTextHistory(eighty.book,eighty.history,'undo',plan)!;
  const branch=branchCommittedTextHistory(forty.history);
  expect(branch.navigationVersion).toBe(3);
  expect(branch.undo[0].textHistory?.points.map(point=>point.value)).toEqual([initial.tables[0].columns[0].name,'A'.repeat(40)]);
  const value=point('A'.repeat(40)+'X'),prepared=plan(forty.book,target,value);
  if(prepared.kind!=='accepted'||!prepared.inverse)throw Error('Expected valid native41.');
  const points=committedTextPoints([{kind:'typing',before:forty.point,after:value}],[{before:forty.point.literal,after:value.literal}],forty.point.draft);
  const committed=enrollCommittedTextHistory(prepared.book,forty.history,prepared.inverse,target,points,{origin:forty.point}),added=committed.undo.at(-1)!;
  expect(committed.navigationVersion).toBe(3);
  const undoNew=moveCommittedTextHistory(prepared.book,committed,'undo',plan)!;
  expect(undoNew.book).toEqual(eighty.book);expect(undoNew.point.value).toBe('A'.repeat(40));
  const undoOld=moveCommittedTextHistory(undoNew.book,undoNew.history,'undo',plan)!;
  expect(undoOld.book).toEqual(initial);
  const redoOld=moveCommittedTextHistory(undoOld.book,undoOld.history,'redo',plan)!;
  expect(redoOld.book).toEqual(eighty.book);expect(redoOld.point.value).toBe('A'.repeat(40));
  const redoNew=moveCommittedTextHistory(redoOld.book,redoOld.history,'redo',plan)!;
  expect(redoNew.book).toEqual(prepared.book);expect(redoNew.point.value).toBe(value.value);
  expect(nativeTextHistory(added)).not.toHaveProperty('textHistory');
  validateCommittedTextHistory(JSON.parse(JSON.stringify(redoNew.history)));
  expect(()=>validateCommittedTextHistory({undo:[],redo:[added]})).toThrow(/position/);
  expect(()=>validateCommittedTextHistory({...redoNew.history,navigationVersion:-1})).toThrow(/navigation version/);
});

it('preserves committed checkpoints on unchanged sync models and refuses changed models without stripping either stack',()=>{
  const {final,plan,entry}=fixture();
  const eighty=moveCommittedTextHistory(final,{undo:[entry],redo:[],navigationVersion:4},'undo',plan)!;
  const forty=moveCommittedTextHistory(eighty.book,eighty.history,'undo',plan)!;
  const before=clone({book:forty.book,history:forty.history});
  const synced={...forty.book,revision:forty.book.revision+1};
  const preserved=rebaseSyncHistory(forty.book,synced,forty.history,mergeSyncWorkbooks);
  expect(preserved).toEqual(forty.history);expect(preserved).not.toBe(forty.history);
  const redo=moveCommittedTextHistory(synced,preserved,'redo',plan)!;
  expect(redo.point.value).toBe('A'.repeat(80));expect(redo.forward).toBeUndefined();
  const first=moveCommittedTextHistory(forty.book,forty.history,'undo',plan)!;
  for(const current of [forty,first]){
    const changed={...current.book,title:'Incoming independent title'};
    expect(()=>rebaseSyncHistory(current.book,changed,current.history,mergeSyncWorkbooks)).toThrow(/cannot safely rebase committed text checkpoints/);
  }
  expect({book:forty.book,history:forty.history}).toEqual(before);
});
it('preserves independent incoming cells and titles through ordinary text checkpoints at committed and partial Undo positions',()=>{
  const initial=createDemo(),sheet=blankSheet('Independent text',4,3);initial.sheets.push(sheet);
  const address=key(sheet.rows[1].id,sheet.columns[0].id),other=key(sheet.rows[2].id,sheet.columns[1].id);
  sheet.cells[address]={value:'Before'};
  const final=clone(initial),target:TextHistoryTarget={book:initial.id,sheet:sheet.id,row:sheet.rows[1].id,column:sheet.columns[0].id,editor:'formula'};
  final.sheets.at(-1)!.cells[address]={value:'After'};
  const entry=attachCommittedTextHistory(final,{cells:[{sheet:sheet.id,key:address,value:clone(sheet.cells[address])}]},target,[point('Before'),point('Middle'),point('After')]);
  const full={book:final,history:{undo:[entry],redo:[]}};
  const partial=moveCommittedTextHistory(full.book,full.history,'undo',prepareCellTextCheckpoint)!;
  const origin=moveCommittedTextHistory(partial.book,partial.history,'undo',prepareCellTextCheckpoint)!;
  for(const current of [full,partial,origin]){
    const incoming=clone(current.book);incoming.title='Other device title';incoming.sheets.at(-1)!.cells[other]={value:'Other device cell'};
    const original=clone(current.history),history=rebaseSyncHistory(current.book,incoming,current.history,mergeSyncWorkbooks);
    expect(current.history).toEqual(original);validateCommittedTextHistory(history);
    let position={book:incoming,history};
    while(position.history.undo.length){
      position=moveCommittedTextHistory(position.book,position.history,'undo',prepareCellTextCheckpoint)!;
      expect(position.book.title).toBe(incoming.title);expect(position.book.sheets.at(-1)!.cells[other]?.value).toBe('Other device cell');
    }
    expect(position.book.sheets.at(-1)!.cells[address]?.value).toBe('Before');
    for(let checkpoint=0;checkpoint<2;checkpoint++){
      position=moveCommittedTextHistory(position.book,position.history,'redo',prepareCellTextCheckpoint)!;
      expect(position.book.title).toBe(incoming.title);expect(position.book.sheets.at(-1)!.cells[other]?.value).toBe('Other device cell');
    }
    expect(position.book.sheets.at(-1)!.cells[address]?.value).toBe('After');
    const collision=clone(current.book);collision.sheets.at(-1)!.cells[address]={value:'Incompatible peer edit'};
    expect(()=>rebaseSyncHistory(current.book,collision,current.history,mergeSyncWorkbooks)).toThrow('cannot safely rebase');
    const removed=clone(current.book);removed.sheets.at(-1)!.rows.splice(1,1);
    expect(()=>rebaseSyncHistory(current.book,removed,current.history,mergeSyncWorkbooks)).toThrow('cannot safely rebase');
    const formatted=clone(current.book);formatted.sheets.at(-1)!.cells[address].format={bold:true};
    const metadata=clone(current.book);metadata.tables[0].columns[0].formulaDefault='=1+1';
    const identity=clone(current.book);identity.id='Other workbook';
    for(const incompatible of [formatted,metadata,identity])expect(()=>rebaseSyncHistory(current.book,incompatible,current.history,mergeSyncWorkbooks)).toThrow('cannot safely rebase');
    const overlapping=clone(current.history),textEntry=[...overlapping.undo,...overlapping.redo].find(entry=>entry.textHistory)!;
    if(!('cells'in textEntry))throw Error('Expected native cell history.');
    textEntry.cells.push({sheet:sheet.id,key:other});
    expect(()=>rebaseSyncHistory(current.book,incoming,overlapping,mergeSyncWorkbooks)).toThrow('cannot safely rebase');
    for(const structural of [
      {book:clone(current.book)},
      {patch:[{path:['sheets',current.book.sheets.length-1,'rows'],exists:true,value:clone(sheet.rows)}]},
      {patch:[{path:['tables',0,'columns',0,'formulaDefault'],exists:true,value:'=2+2'}]},
    ] satisfies History[]){
      expect(()=>rebaseSyncHistory(current.book,incoming,{...current.history,undo:[structural,...current.history.undo]},mergeSyncWorkbooks)).toThrow('cannot safely rebase');
    }
  }
});

it('Basher refuses a peer edit to the target of an all-draft committed group with no model edges',()=>{
  const book=createDemo(),sheet=blankSheet('No-op draft',3,2);book.sheets.push(sheet);
  const row=sheet.rows[1].id,column=sheet.columns[0].id,address=key(row,column);
  sheet.cells[address]={value:'Before'};
  const target:TextHistoryTarget={book:book.id,sheet:sheet.id,row,column,editor:'formula'};
  const entry=attachCommittedTextHistory(book,{patch:[]},target,[point('Before'),point('=1+','Incomplete formula')]);
  const history={undo:[entry],redo:[]};
  validateCommittedTextHistory(history);
  const incoming=clone(book);incoming.sheets.at(-1)!.cells[address]={value:'Remote replacement'};
  expect(()=>rebaseSyncHistory(book,incoming,history,mergeSyncWorkbooks)).toThrow('cannot safely rebase');
});
it('retains all-draft text checkpoints for different-cell updates and refuses missing target identities',()=>{
  const book=createDemo(),sheet=blankSheet('No-op draft',3,2);book.sheets.push(sheet);
  const row=sheet.rows[1].id,column=sheet.columns[0].id,address=key(row,column),other=key(sheet.rows[2].id,sheet.columns[1].id);
  sheet.cells[address]={value:'Before'};
  const target:TextHistoryTarget={book:book.id,sheet:sheet.id,row,column,editor:'formula'};
  const entry=attachCommittedTextHistory(book,{patch:[]},target,[point('Before'),point('=1+','Incomplete formula')]),history={undo:[entry],redo:[]},original=clone(history);
  const incoming=clone(book);incoming.sheets.at(-1)!.cells[other]={value:'Independent value'};
  const rebased=rebaseSyncHistory(book,incoming,history,mergeSyncWorkbooks);
  expect(rebased).toEqual(original);expect(history).toEqual(original);
  const undone=moveCommittedTextHistory(incoming,rebased,'undo',prepareCellTextCheckpoint)!;
  const redone=moveCommittedTextHistory(undone.book,undone.history,'redo',prepareCellTextCheckpoint)!;
  expect(redone.book).toEqual(incoming);expect(redone.point.draft).toBe('Incomplete formula');
  for(const field of ['book','sheet','row','column'] as const){
    const invalid=clone(history);invalid.undo[0].textHistory.target[field]='Missing target';
    validateCommittedTextHistory(invalid);
    expect(()=>rebaseSyncHistory(book,incoming,invalid,mergeSyncWorkbooks)).toThrow('cannot safely rebase');
  }
});
it('preserves pin-only incoming changes through committed text Undo and Redo without weakening other history guards',()=>{
  const {final,plan,entry}=fixture(),original={undo:[entry],redo:[]},before=clone(original);
  const incoming=clone(final);incoming.sheets[0].columns[1].pinned=true;
  const history=rebaseSyncHistory(final,incoming,original,mergeSyncWorkbooks);
  expect(history).toEqual(original);expect(original).toEqual(before);
  let current={book:incoming,history};
  for(let index=0;index<3;index++){
    const moved=moveCommittedTextHistory(current.book,current.history,'undo',plan)!;
    expect(moved.book.sheets[0].columns[1].pinned).toBe(true);
    current={book:moved.book,history:moved.history};
  }
  for(let index=0;index<3;index++){
    const moved=moveCommittedTextHistory(current.book,current.history,'redo',plan)!;
    expect(moved.book.sheets[0].columns[1].pinned).toBe(true);
    current={book:moved.book,history:moved.history};
  }
  const unpinned=clone(current.book);delete unpinned.sheets[0].columns[1].pinned;
  expect(()=>rebaseSyncHistory(current.book,unpinned,current.history,mergeSyncWorkbooks)).not.toThrow();
  for(const native of [
    {book:clone(final)},
    {patch:[{path:['sheets',0],exists:true,value:clone(final.sheets[0])}]},
  ] satisfies History[]){
    expect(()=>rebaseSyncHistory(final,incoming,{undo:[native,entry],redo:[]},mergeSyncWorkbooks)).toThrow(/cannot safely rebase/);
  }
  const changed=clone(incoming);changed.title='Unrelated incoming change';
  expect(()=>rebaseSyncHistory(final,changed,original,mergeSyncWorkbooks)).toThrow(/cannot safely rebase/);
});

it('rebases prior pin Undo edges alongside unchanged text anchors through successive incoming pin changes',()=>{
  const {final,plan,entry}=fixture(),resized=clone(final);resized.sheets[0].columns[1].width=220;
  const pinned=clone(resized);pinned.sheets[0].columns[1].pinned=true;
  const localHistory:CommittedUndoHistory={undo:[entry,structuralUndo(final,resized),structuralUndo(resized,pinned)],redo:[]};
  const incoming=clone(pinned);delete incoming.sheets[0].columns[1].pinned;incoming.sheets[0].columns[2].pinned=true;
  const history=rebaseSyncHistory(pinned,incoming,localHistory,mergeSyncWorkbooks);
  validateCommittedTextHistory(JSON.parse(JSON.stringify(history)));
  const native=applyUndo(incoming,history.undo.at(-1)!);
  expect(native.book.sheets[0].columns[1].pinned).not.toBe(true);
  expect(native.book.sheets[0].columns[2].pinned).toBe(true);
  const width=applyUndo(native.book,history.undo.at(-2)!);
  expect(width.book.sheets[0].columns[1].width).toBe(final.sheets[0].columns[1].width);
  expect(width.book.sheets[0].columns[2].pinned).toBe(true);
  const text=moveCommittedTextHistory(width.book,{undo:history.undo.slice(0,-2),redo:[]},'undo',plan)!;
  expect(text.point.value).toBe('A'.repeat(80));
  expect(text.book.sheets[0].columns[2].pinned).toBe(true);
  const bad=clone(localHistory);bad.undo[0].textHistory!.anchors[1]!.backward={book:clone(final)};
  expect(()=>rebaseSyncHistory(pinned,incoming,bad,mergeSyncWorkbooks)).toThrow(/cannot safely rebase/);
});

it('enrolls text groups with their directional selections without confusing Undo-before and Redo-after carets',()=>{
  const {initial,target,plan}=fixture(),name=initial.tables[0].columns[0].name,forty='A'.repeat(40),value='A'.repeat(8)+'X'+'A'.repeat(28);
  const groups:TextEditGroup[]=[
    {kind:'standalone',before:{value:name,start:0,end:name.length,direction:'backward'},after:point(forty)},
    {kind:'standalone',before:{value:forty,start:8,end:12,direction:'backward'},after:{value,start:9,end:9,direction:'none'}}
  ];
  const modes=[{before:false,after:false},{before:false,after:false}],original=clone({groups,modes});
  const points=committedTextPoints(groups,modes),final=editSnapshot(initial);
  renameColumn(final,allTables(final).find(table=>table.id===initial.tables[0].id)!,initial.tables[0].columns[0].id,value);
  const entry=attachCommittedTextHistory(final,structuralUndo(initial,final),target,points);
  const undone=moveCommittedTextHistory(final,{undo:[entry],redo:[]},'undo',plan)!;
  expect(undone.point).toMatchObject({value:forty,start:8,end:12,direction:'backward',draft:expect.stringContaining('unique')});
  expect(currentTextHistoryPoint(JSON.parse(JSON.stringify(undone.history.undo[0].textHistory)))).toEqual(undone.point);
  undone.point.undoSelection!.start=0;
  expect(currentTextHistoryPoint(undone.history.undo[0].textHistory!).start).toBe(8);
  const first=moveCommittedTextHistory(undone.book,undone.history,'undo',plan)!;
  expect(first.point).toMatchObject({value:name,start:0,end:name.length,direction:'backward'});
  const redo=moveCommittedTextHistory(first.book,first.history,'redo',plan)!;
  expect(redo.point).toMatchObject({value:forty,start:40,end:40,direction:'none'});
  const finalRedo=moveCommittedTextHistory(redo.book,redo.history,'redo',plan)!;
  expect(finalRedo.point).toMatchObject({value,start:9,end:9,direction:'none'});
  expect({groups,modes}).toEqual(original);
  expect(()=>committedTextPoints(groups,[modes[0]])).toThrow(/literal modes/);
  expect(()=>committedTextPoints(groups,[modes[0],{before:true,after:true}])).toThrow(/not continuous/);
});

it('retains invalid raw checkpoints from a no-op commit without emitting empty model forwards',()=>{
  const {initial,target,plan}=fixture(),name=initial.tables[0].columns[0].name,raw='A'.repeat(40);
  const entry=attachCommittedTextHistory(initial,{patch:[]},target,[point(name),point(raw),point(name)]);
  const original=clone(entry);
  let current={book:initial,history:{undo:[entry],redo:[]} as CommittedUndoHistory};
  for(const [direction,value]of [['undo',raw],['undo',name],['redo',raw],['redo',name]] as const){
    const moved=moveCommittedTextHistory(current.book,current.history,direction,plan)!;
    expect(moved.book).toBe(initial);expect(moved.forward).toBeUndefined();expect(moved.point.value).toBe(value);
    if(value===raw)expect(moved.point.draft).toContain('unique');
    validateCommittedTextHistory(JSON.parse(JSON.stringify(moved.history)));
    current=moved;
  }
  expect(entry).toEqual(original);
});

it('replays valid intermediate model changes within a no-op commit and returns to its shared initial/final anchor',()=>{
  const {initial,target,plan}=fixture(),name=initial.tables[0].columns[0].name,value='Valid intermediate header';
  const entry=attachCommittedTextHistory(initial,{patch:[]},target,[point(name),point(value),point(name)]);
  let current={book:initial,history:{undo:[entry],redo:[]} as CommittedUndoHistory};
  for(const [direction,expected]of [['undo',value],['undo',name],['redo',value],['redo',name]] as const){
    const moved=moveCommittedTextHistory(current.book,current.history,direction,plan)!;
    expect(moved.point.value).toBe(expected);expect(moved.forward).toBeDefined();
    expect(applyUndo(current.book,moved.forward!).book).toEqual(moved.book);
    expect(moved.book.tables[0].columns[0].name).toBe(expected);
    validateCommittedTextHistory(JSON.parse(JSON.stringify(moved.history)));
    current=moved;
  }
  expect(current.book).toEqual(initial);
});

it('branches partial text futures before appending an unrelated native action while preserving navigation metadata',()=>{
  const {initial,final,plan,entry}=fixture();
  const eighty=moveCommittedTextHistory(final,{undo:[entry],redo:[],navigationVersion:8},'undo',plan)!;
  const forty=moveCommittedTextHistory(eighty.book,eighty.history,'undo',plan)!;
  const original=clone(forty.history),changed={...forty.book,title:'Synthetic later native title'},native=structuralUndo(forty.book,changed);
  const history=appendCommittedUndoHistory(forty.history,native);
  expect(history.navigationVersion).toBe(8);expect(history.redo).toEqual([]);
  expect(history.undo[0].textHistory!.points.map(point=>point.value)).toEqual([initial.tables[0].columns[0].name,'A'.repeat(40)]);
  expect(history.undo[1]).toBe(native);
  const restored=applyUndo(changed,native).book;
  const earlier=moveCommittedTextHistory(restored,{...history,undo:history.undo.slice(0,-1)},'undo',plan)!;
  expect(earlier.book).toEqual(initial);
  expect(forty.history).toEqual(original);
});

it('refuses to pair a retained suffix with a different native text origin without changing either history stack',()=>{
  const {initial,final,target}=fixture(),origin=point(initial.tables[0].columns[0].name);
  const earlier=structuralUndo({...initial,title:'Earlier native title'},initial);
  const source:CommittedUndoHistory={undo:[earlier],redo:[],navigationVersion:9},original=clone(source);
  const inverse=structuralUndo(initial,final),points=[point('A'.repeat(40)),point('A'.repeat(80)),point('A'.repeat(100))];
  expect(()=>enrollCommittedTextHistory(final,source,inverse,target,points,{origin})).toThrow(/original text and literal state/);
  expect(()=>attachCommittedTextHistory(final,inverse,target,[origin,points[2]],{origin:{...origin,literal:true}})).toThrow(/original text and literal state/);
  expect(()=>attachCommittedTextHistory(final,inverse,target,[origin,points[2]],{origin:{...origin,draft:'Prior invalid draft'}})).toThrow(/original text and literal state/);
  const attached=attachCommittedTextHistory(final,inverse,target,[origin,points[2]],{origin});
  expect(nativeTextHistory(attached)).toEqual(inverse);
  expect(source).toEqual(original);
});

it('enrolls the current local cursor without discarding its later text Redo checkpoints',()=>{
  const {initial,target,plan}=fixture(),name=initial.tables[0].columns[0].name;
  const prepared=plan(initial,target,point('A'.repeat(80)));
  if(prepared.kind!=='accepted'||!prepared.inverse)throw Error('Expected valid native80.');
  const history=enrollCommittedTextHistory(prepared.book,{undo:[],redo:[]},prepared.inverse,target,
    [point(name),point('A'.repeat(80)),point('A'.repeat(100))],{cursor:1});
  expect(history.undo[0].textHistory!.cursor).toBe(1);
  const later=moveCommittedTextHistory(prepared.book,history,'redo',plan)!;
  expect(later.book.tables[0].columns[0].name).toBe('A'.repeat(100));expect(later.forward).toBeDefined();
  const current=moveCommittedTextHistory(later.book,later.history,'undo',plan)!;
  expect(current.book).toEqual(prepared.book);
  const first=moveCommittedTextHistory(current.book,current.history,'undo',plan)!;
  expect(first.book).toEqual(initial);
  validateCommittedTextHistory(JSON.parse(JSON.stringify(first.history)));
});

it('keeps fully locally undone text as Redo above an unchanged native Undo stack',()=>{
  const {initial,target,plan}=fixture(),name=initial.tables[0].columns[0].name;
  const earlier=structuralUndo({...initial,title:'Earlier native title'},initial),discarded={patch:[]};
  const source:CommittedUndoHistory={undo:[earlier],redo:[discarded],navigationVersion:6},original=clone(source);
  const history=enrollCommittedTextHistory(initial,source,{patch:[]},target,
    [point(name),point('A'.repeat(80)),point('A'.repeat(100))],{cursor:0});
  expect(history.undo).toEqual([earlier]);expect(history.navigationVersion).toBe(6);
  expect(history.redo).toHaveLength(1);expect(history.redo[0].textHistory!.cursor).toBe(0);
  expect(moveCommittedTextHistory(initial,history,'undo',plan)).toBeUndefined();
  const redone=moveCommittedTextHistory(initial,history,'redo',plan)!;
  expect(redone.book.tables[0].columns[0].name).toBe('A'.repeat(80));expect(redone.forward).toBeDefined();
  expect(redone.history.undo).toHaveLength(2);
  expect(()=>attachCommittedTextHistory(redone.book,earlier,target,[point(name),point('A'.repeat(80))],{cursor:0})).toThrow(/native baseline/);
  expect(()=>attachCommittedTextHistory(initial,{patch:[]},target,[point(name),point('A'.repeat(80))],{cursor:2})).toThrow(/outside/);
  expect(source).toEqual(original);
});

it('does not forward a cached anchor route whose intermediate model changes cancel out',()=>{
  const {initial,final,target,plan}=fixture(),name=initial.tables[0].columns[0].name;
  const entry=attachCommittedTextHistory(final,structuralUndo(initial,final),target,
    [point(name),point('A'.repeat(40)),point(name),point('A'.repeat(80)),point('A'.repeat(100))]);
  let current={book:final,history:{undo:[entry],redo:[]} as CommittedUndoHistory};
  for(const [index,forward]of [true,true,false,false].entries()){
    const previous=current.book,moved=moveCommittedTextHistory(current.book,current.history,'undo',plan)!;
    expect(!!moved.forward).toBe(forward);
    if(index>=2)expect(moved.book).toBe(previous);
    if(index===2)expect(moved.point.draft).toContain('unique');
    current=moved;
  }
  expect(current.book).toEqual(initial);
  validateCommittedTextHistory(JSON.parse(JSON.stringify(current.history)));
});

it('retains the documented action budget across native entries and grouped checkpoints rather than counting envelopes',()=>{
  const {initial,final,target,entry}=fixture();
  const natives=Array.from({length:1000},(_,index)=>structuralUndo({title:`before-${index}`},{title:`after-${index}`}));
  const source:CommittedUndoHistory={undo:natives,redo:[],navigationVersion:12};
  const history=enrollCommittedTextHistory(final,source,nativeTextHistory(entry),target,entry.textHistory!.points);
  expect(history.undo).toHaveLength(998);
  expect(history.undo[0]).toBe(natives[3]);
  expect(history.undo.at(-1)!.textHistory!.points).toHaveLength(4);
  expect(history.navigationVersion).toBe(12);
  expect(source.undo).toHaveLength(1000);
  expect(initial.tables[0].columns[0].name).not.toBe(final.tables[0].columns[0].name);
});

it('retains an oldest partial envelope at its actual earliest remaining raw/model boundary',()=>{
  const {initial,final,plan,entry}=fixture();
  const natives=Array.from({length:998},(_,index)=>structuralUndo({title:`before-${index}`},{title:`after-${index}`}));
  const source:CommittedUndoHistory={undo:[entry,...natives],redo:[],navigationVersion:13};
  const extra=structuralUndo({title:'last'},{title:'new'});
  const history=appendCommittedUndoHistory(source,extra),oldest=history.undo[0];
  expect(history.undo).toHaveLength(1000);
  expect(oldest.textHistory!.points.map(point=>point.value)).toEqual(['A'.repeat(80),'A'.repeat(100)]);
  const first=moveCommittedTextHistory(final,{undo:[oldest],redo:[]},'undo',plan)!;
  expect(first.book.tables[0].columns[0].name).toBe('A'.repeat(80));
  expect(first.book).not.toEqual(initial);expect(first.forward).toBeDefined();
  expect(first.history.undo).toEqual([]);
  expect(moveCommittedTextHistory(first.book,first.history,'redo',plan)!.book).toEqual(final);
  expect(entry.textHistory!.points).toHaveLength(4);
  validateCommittedTextHistory(JSON.parse(JSON.stringify(history)));
});

it.each([false,true])('keeps the first retained checkpoint after1001 local actions with invalid=%s without exposing expired native origin',invalid=>{
  const {initial,target,plan}=fixture(),name=initial.tables[0].columns[0].name,groups=new TextEditGroups();
  let before=point(name);
  for(let index=0;index<1001;index++){
    const after=point(index===0&&invalid?'A'.repeat(40):`Retained-${index}`);
    groups.record(before,after,'insertReplacementText',index);before=after;
  }
  for(let index=0;index<1000;index++)groups.undo();
  const snapshot=groups.snapshot(),first=snapshot.redo[0].before,prepared=plan(initial,target,{...first,literal:false});
  const current=prepared.kind==='accepted'?prepared.book:initial,inverse=prepared.kind==='accepted'?prepared.inverse??{patch:[]}:{patch:[]};
  const points=committedTextPoints(snapshot.redo,snapshot.redo.map(()=>({before:false,after:false})),prepared.kind==='draft'?prepared.reason:undefined);
  const prior=structuralUndo({title:'earlier'},{title:'later'}),source:CommittedUndoHistory={undo:[prior],redo:[],navigationVersion:14};
  const history=enrollCommittedTextHistory(current,source,inverse,target,points,{
    cursor:0,origin:{...snapshot.origin!,literal:false},discarded:snapshot.discarded
  });
  expect(snapshot.discarded).toBe(1);expect(history.undo).toEqual([]);expect(history.redo).toHaveLength(1);
  expect(history.redo[0].textHistory!.points[0].value).toBe(first.value);
  expect(history.navigationVersion).toBe(14);
  const next=moveCommittedTextHistory(current,history,'redo',plan)!;
  expect(next.book.tables[0].columns[0].name).toBe('Retained-1');expect(next.forward).toBeDefined();
  const returned=moveCommittedTextHistory(next.book,next.history,'undo',plan)!;
  expect(returned.book).toEqual(current);expect(returned.point.value).toBe(first.value);
  expect(!!returned.point.draft).toBe(invalid);expect(returned.history.undo).toEqual([]);
  expect(moveCommittedTextHistory(returned.book,returned.history,'undo',plan)).toBeUndefined();
  expect(source.undo).toEqual([prior]);
  validateCommittedTextHistory(JSON.parse(JSON.stringify(returned.history)));
});

it('does not spend the remaining action capacity on removable pruned model ancestors',()=>{
  const {final,plan,entry}=fixture();
  const natives=Array.from({length:997},(_,index)=>structuralUndo({title:`before-${index}`},{title:`after-${index}`}));
  const eighty=moveCommittedTextHistory(final,{undo:[...natives,entry],redo:[]},'undo',plan)!;
  const forty=moveCommittedTextHistory(eighty.book,eighty.history,'undo',plan)!;
  let history=forty.history;
  for(let index=0;index<2;index++)history=appendCommittedUndoHistory(history,structuralUndo({title:`later-${index}`},{title:`new-${index}`}));
  expect(history.undo).toHaveLength(1000);expect(history.undo[0]).toBe(natives[0]);
  expect(history.undo[997].textHistory!.points.map(point=>point.value)).toEqual([entry.textHistory!.points[0].value,'A'.repeat(40)]);
  validateCommittedTextHistory(JSON.parse(JSON.stringify(history)));
});

it('retains and budgets a mixed native-cell and planned-patch bridge after pruning a raw future',()=>{
  const initial=createDemo(),sheet=initial.sheets[0],row=sheet.rows[1].id,column=sheet.columns[0].id,address=key(row,column);
  setInput(initial,sheet,row,column,'Origin');
  const target:TextHistoryTarget={book:initial.id,sheet:sheet.id,row,column,editor:'inline'},final=clone(initial);
  setInput(final,final.sheets[0],row,column,'100');
  const inverse:History={cells:[{sheet:sheet.id,key:address,value:clone(sheet.cells[address])}]};
  const entry=attachCommittedTextHistory(final,inverse,target,[point('Origin'),point('40'),point('80'),point('100')]);
  const plan:typeof prepareCellTextCheckpoint=(book,target,state)=>state.value==='40'
    ?{kind:'draft',reason:'Synthetic retained draft boundary.'}:prepareCellTextCheckpoint(book,target,state);
  const eighty=moveCommittedTextHistory(final,{undo:[entry],redo:[]},'undo',plan)!;
  expect(eighty.history.undo[0].textHistory!.anchors[2]!.backward).toHaveProperty('patch');
  const forty=moveCommittedTextHistory(eighty.book,eighty.history,'undo',plan)!;
  const branched=branchCommittedTextHistory(forty.history),text=branched.undo[0].textHistory!;
  expect(text.points.map(state=>state.value)).toEqual(['Origin','40']);
  expect(text.anchors).toHaveLength(3);
  expect(text.anchors[1]!.backward).toHaveProperty('cells');
  expect(text.anchors[2]!.backward).toHaveProperty('patch');
  const preserved=clone({initial,final,entry,branched}),current={...forty.book,title:'Unrelated title'};
  const undone=moveCommittedTextHistory(current,branched,'undo',plan)!;
  expect(undone.book).toEqual({...initial,title:current.title});
  expect(applyUndo(current,undone.forward!).book).toEqual(undone.book);
  const redone=moveCommittedTextHistory(undone.book,undone.history,'redo',plan)!;
  expect(redone.book).toEqual(current);expect(redone.point.draft).toContain('Synthetic retained draft');
  expect(applyUndo(undone.book,redone.forward!).book).toEqual(current);
  const natives=Array.from({length:998},(_,index)=>structuralUndo({title:`before-${index}`},{title:`after-${index}`}));
  const retained=appendCommittedUndoHistory({undo:[...natives,...branched.undo],redo:[]},structuralUndo({title:'last'},{title:'new'}));
  expect(retained.undo).toHaveLength(999);expect(retained.undo[0]).toBe(natives[1]);
  expect(retained.undo.at(-2)!.textHistory!.anchors).toHaveLength(3);
  validateCommittedTextHistory(JSON.parse(JSON.stringify(retained)));
  expect({initial,final,entry,branched}).toEqual(preserved);
});
