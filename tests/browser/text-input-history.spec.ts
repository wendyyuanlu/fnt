import {test,expect} from '@playwright/test';

test('shared text history observes native editing boundaries and completed composition without taking over writes',async({page})=>{
  await page.route('**/__text_history',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><textarea id="first" aria-label="First field"></textarea><textarea id="second" aria-label="Second field"></textarea>'}));
  await page.goto('/__text_history');
  const harness=await page.evaluateHandle(async()=>{
    const groupsModule='/src/text-edit-groups.ts',inputModule='/src/text-input-history.ts';
    const {TextEditGroups}=await import(/* @vite-ignore */groupsModule) as typeof import('../../src/text-edit-groups');
    const {trackTextInput,textInputState,restoreTextSelection}=await import(/* @vite-ignore */inputModule) as typeof import('../../src/text-input-history');
    const groups=new TextEditGroups(),first=document.querySelector<HTMLTextAreaElement>('#first')!,second=document.querySelector<HTMLTextAreaElement>('#second')!;
    const errors:string[]=[],notifications:{inputType:string;groups:number;value:string;written:string}[]=[],preparations:{inputType:string;groups:number;value:string;written:string;composing:boolean}[]=[];
    let written='';
    const host={
      groups:()=>groups,error:(error:unknown)=>errors.push(String(error)),
      prepare:(change:import('../../src/text-input-history').TextInputChange)=>{
        preparations.push({inputType:change.inputType,groups:change.changes.length,value:change.after.value,written,composing:groups.composing});
        change.after.value='Must not mutate the observer state';
        if(change.changes.length)change.changes[0].group.before.value='Must not mutate the live group';
      },
      capture:()=>((change:import('../../src/text-input-history').TextInputChange)=>{
        notifications.push({inputType:change.inputType,groups:change.changes.length,value:change.after.value,written});
      })
    };
    const bindings=[trackTextInput(first,host),trackTextInput(second,host)];
    document.addEventListener('input',event=>{if(!(event instanceof InputEvent)||!event.isComposing)written=(event.target as HTMLTextAreaElement).value;});
    document.addEventListener('compositionend',event=>{written=(event.target as HTMLTextAreaElement).value;});
    return{groups,first,second,errors,notifications,preparations,bindings,textInputState,restoreTextSelection,write:(value:string)=>{written=value;}};
  });
  const first=page.getByRole('textbox',{name:'First field'}),second=page.getByRole('textbox',{name:'Second field'});
  await first.focus();await first.pressSequentially('a'.repeat(41));
  expect(await harness.evaluate(h=>h.groups.groups.map(group=>group.after.value.length))).toEqual([40,41]);
  expect(await harness.evaluate(h=>h.notifications.every(change=>change.value===change.written))).toBe(true);
  expect(await harness.evaluate(h=>h.preparations[0])).toMatchObject({value:'a',written:'',composing:false});
  expect(await harness.evaluate(h=>h.groups.groups[0].before.value)).toBe('');
  await first.press('ArrowLeft');await first.press('ArrowRight');await first.pressSequentially('b');
  expect(await harness.evaluate(h=>h.groups.groups.map(group=>group.after.value.length))).toEqual([40,41,42]);
  await second.fill('a'.repeat(41)+'b');
  await second.pressSequentially('c');
  const beforeSwitch=await harness.evaluate(h=>h.groups.groups.length);
  await first.focus();await first.press('End');await first.pressSequentially('c');
  expect(await harness.evaluate(h=>h.groups.groups.length)).toBe(beforeSwitch+1);
  await first.press('Backspace');
  expect(await harness.evaluate(h=>h.groups.groups.at(-1)?.kind)).toBe('deleting');
  await first.press('Shift+ArrowLeft');await first.pressSequentially('x');
  expect(await harness.evaluate(h=>h.groups.groups.at(-1)?.kind)).toBe('standalone');
  const composition=await harness.evaluate(async h=>{
    const settle=()=>new Promise<void>(resolve=>queueMicrotask(resolve)),input=h.first;
    input.focus();input.setSelectionRange(input.value.length,input.value.length);
    const before=h.groups.groups.length,base=input.value,completed='\u754c'.repeat(45);
    input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    input.value=base+completed;input.setSelectionRange(input.value.length,input.value.length);
    input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertCompositionText',isComposing:true,data:completed}));
    const activeCount=h.groups.groups.length,activeUndo=h.groups.canUndo;
    input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:completed}));await settle();
    const group=h.groups.groups.at(-1)!,state=h.groups.undo()!;
    input.value=state.value;h.restoreTextSelection(input,state);h.write(state.value);
    const redoBefore=h.groups.canRedo,compositionStart=h.textInputState(input);
    input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    input.value+='cancelled';input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertCompositionText',isComposing:true}));
    input.value=compositionStart.value;input.setSelectionRange(compositionStart.start,compositionStart.end,compositionStart.direction);
    input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));await settle();
    const redoAfter=h.groups.canRedo,restored=h.groups.redo()!;
    input.value=restored.value;h.restoreTextSelection(input,restored);
    return{before,activeCount,activeUndo,kind:group.kind,inserted:group.after.value.slice(group.before.value.length),redoBefore,redoAfter,selection:h.textInputState(input),restored,notifications:h.notifications.slice(-2),preparations:h.preparations.slice(-2)};
  });
  expect(composition.activeCount).toBe(composition.before);
  expect(composition.activeUndo).toBe(false);
  expect(composition.kind).toBe('composition');
  expect(composition.inserted).toBe('\u754c'.repeat(45));
  expect(composition.redoBefore&&composition.redoAfter).toBe(true);
  expect(composition.selection).toEqual(composition.restored);
  expect(composition.notifications.map(change=>change.groups)).toEqual([1,0]);
  expect(composition.preparations.map(change=>({groups:change.groups,composing:change.composing}))).toEqual([{groups:1,composing:true},{groups:0,composing:true}]);
  expect(composition.preparations[0].value).not.toBe(composition.preparations[0].written);
  expect(composition.preparations[1].value).toBe(composition.preparations[1].written);
  const reset=await harness.evaluate(h=>{
    const input=h.first;
    input.value='Restored endpoint';input.setSelectionRange(3,8,'backward');
    h.bindings[0].reset();
    input.value='Restored endpoint!';
    input.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:'!'}));
    const group=h.groups.groups.at(-1)!;
    input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    let message='';try{h.bindings[0].reset();}catch(error){message=String(error);}
    input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}));
    return{before:group.before,message};
  });
  expect(reset.before).toEqual({value:'Restored endpoint',start:3,end:8,direction:'backward'});
  expect(reset.message).toContain('Finish the active text composition');
  const stopped=await harness.evaluate(async h=>{
    h.second.addEventListener('input',event=>{h.write(h.second.value);event.stopPropagation();},{once:true});
    h.second.value='Stopped propagation';
    h.second.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertReplacementText'}));
    await new Promise<void>(resolve=>setTimeout(resolve,0));
    h.second.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));
    const during=h.groups.canUndo;h.bindings[1].dispose();h.bindings[1].dispose();
    return{notification:h.notifications.at(-1),during,after:h.groups.canUndo};
  });
  expect(stopped.notification).toMatchObject({value:'Stopped propagation',written:'Stopped propagation'});
  expect(stopped.during).toBe(false);expect(stopped.after).toBe(true);
  expect(await harness.evaluate(h=>h.errors)).toEqual([]);
  await harness.evaluate(h=>h.bindings.forEach(binding=>binding.dispose()));
});
