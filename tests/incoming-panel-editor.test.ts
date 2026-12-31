import {describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import ts from 'typescript';
import {rawValue} from '../src/meal-fields';

function controller(file:string,owner:string,name?:string){
  const source=ts.createSourceFile(file,readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
  const fn=source.statements.find((node):node is ts.FunctionDeclaration=>ts.isFunctionDeclaration(node)&&node.name?.text===owner);
  if(!fn?.body)throw Error('Missing actual controller: '+owner);
  let selected:ts.Node=fn;
  if(name){
    const declaration=fn.body.statements.filter(ts.isVariableStatement).flatMap(statement=>[...statement.declarationList.declarations]).find(node=>node.name.getText(source)===name);
    const listener=fn.body.statements.filter(ts.isExpressionStatement).map(node=>node.expression).filter(ts.isCallExpression).find(node=>ts.isPropertyAccessExpression(node.expression)&&node.expression.name.text==='addEventListener'&&ts.isStringLiteral(node.arguments[0])&&node.arguments[0].text===name);
    const callback=declaration?.initializer??listener?.arguments[1];
    if(!callback)throw Error('Missing actual callback: '+name);
    selected=callback;
  }
  const code=ts.transpileModule(`(${selected.getText(source).replace(/^export\s+/,'')})`,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  return(context:object)=>{
    const execute=new Script(code).runInNewContext(context);
    if(typeof execute!=='function')throw Error('Controller did not compile');
    return(...args:unknown[])=>execute(...args);
  };
}
class NodeStub extends EventTarget{
  children:NodeStub[]=[];parentElement:NodeStub|null=null;inert=false;disabled=false;hidden=false;
  dataset:Record<string,string>={};
  constructor(parent?:NodeStub){super();if(parent){this.parentElement=parent;parent.children.push(this);}}
  contains(node:NodeStub):boolean{return node===this||this.children.some(child=>child.contains(node));}
  querySelectorAll(){return this.children;}
  querySelector(selector:string){return this.children.find(node=>node instanceof Editor&&
    (selector==='[data-restaurant-input]'?node.restaurant:selector==='[data-draft-raw]'?node.raw:selector===`[data-draft-field="${node.dataset.draftField}"]`?!!node.dataset.draftField:false));}
}
class Editor extends NodeStub{
  value='';type='text';checked=false;raw=false;readOnly=false;selectionStart:number|null=2;selectionEnd:number|null=2;
  selectionDirection:'forward'|'backward'|'none'|null='backward';restaurant=false;
  focus=vi.fn();
  closest(selector:string){return selector==='[data-draft-card]'?this.parentElement:selector==='[hidden]'&&this.hidden?this:null;}
  hasAttribute(name:string){return name==='data-restaurant-input'&&this.restaurant||name==='data-draft-raw'&&this.raw;}
  setSelectionRange(start:number,end:number,direction?:'forward'|'backward'|'none'){this.selectionStart=start;this.selectionEnd=end;this.selectionDirection=direction??'none';}
}
const draftController=controller('draft-ui.ts','mountDraftPanel','incomingEditor');
const restaurantRefresh=controller('restaurant-ui.ts','mountRestaurantField','refresh');
const blockedController=controller('app.ts','incomingSyncBlocked');
const publicationLock=controller('app.ts','lockIncomingPublication');
const draftChange=controller('draft-ui.ts','mountDraftPanel','change');
const draftInput=controller('draft-ui.ts','mountDraftPanel','input');
const closedDropdownField=controller('dropdown-ui.ts','isClosedDropdownField')({HTMLInputElement:Editor});
function fixture(restaurant=true,raw=false){
  const root=new NodeStub(),list=new NodeStub(root),card=new NodeStub(list),input=new Editor(card);
  card.dataset.draftCard='invented-food';input.restaurant=restaurant;
  if(!restaurant&&!raw)input.dataset.draftField='amount';
  input.raw=raw;if(raw){input.type='checkbox';input.checked=true;input.selectionStart=input.selectionEnd=null;}
  const food={id:'invented-food',restaurantText:'Desktop cafe',values:{amount:'02',raw:'TRUE'}};
  const capture={foods:[food]},document={activeElement:input,querySelector:vi.fn(()=>null)};
  const composing=new WeakSet<object>(),host={book:()=>({})};
  const value=()=>input.restaurant?food.restaurantText:String(Number(food.values.amount));
  input.value=raw?'on':restaurant?food.restaurantText:food.values.amount;
  const refreshRestaurant=restaurantRefresh({host,current:()=>food,restaurantName:()=>food.restaurantText,input,document,trigger:new NodeStub(),unlink:new NodeStub(),popup:{close:vi.fn()}});
  const refresh=vi.fn((incoming=false)=>{if(raw)input.checked=rawValue(food.values.raw);else if(restaurant)refreshRestaurant(false,incoming);else if(incoming||document.activeElement!==input)input.value=value();});
  const incoming=draftController({
    element:root,composing,foodById:()=>food,host,titles:{amount:'Amount',raw:'Raw'},restaurantName:()=>food.restaurantText,
    resolveFood:()=>({values:{amount:String(Number(food.values.amount))}}),rawValue,data:()=>capture,refresh,list,document,HTMLInputElement:Editor,
  });
  input.focus.mockImplementation(()=>{document.activeElement=input;});
  const gateContext={document,root,HTMLInputElement:Editor,HTMLTextAreaElement:Editor,isClosedDropdownField:closedDropdownField,
    mealPanel:{incomingEditor:(editor:Editor)=>incoming(editor)},busy:false,draft:undefined,
    touchCell:undefined,appendDraft:undefined,colorPicker:undefined,resizing:undefined,movingRows:undefined,movingColumns:undefined,selectionPaintFrame:0};
  const blocked=blockedController(gateContext);
  return{root,list,card,input,food,capture,document,composing,incoming,refresh,refreshRestaurant,blocked,gateContext};
}
function rawDraftChangeContext(f:ReturnType<typeof fixture>,writeFood:(id:string,field:string,value:string)=>boolean){
  const filterChoice=Object.assign(new NodeStub(f.root),{value:'ready'});
  const date=Object.assign(new Editor(f.root),{type:'date',value:'2026-01-01'});
  return{
    HTMLInputElement:Editor,filterChoice,filter:'ready',page:0,
    matchingIds:[] as string[],selected:new Set<string>(),shape:'',
    list:f.list,date,writeFood,refresh:f.refresh,host:{error:vi.fn()},
  };
}
function accepted(callback:unknown):()=>void{
  if(typeof callback!=='function')throw Error('Expected committed-editor publication callback');
  return()=>callback();
}
describe('incoming Draft editor publication using actual controllers',()=>{
  it('accepts a clean focused restaurant and displays its changed accepted value without a blur',()=>{
    const f=fixture(),restore=accepted(f.incoming(f.input));
    expect(f.blocked()).toBe(false);
    f.food.restaurantText='Phone restaurant';restore();
    expect(f.input.value).toBe('Phone restaurant');expect(f.input.focus).toHaveBeenCalledOnce();
    expect(f.document.activeElement).toBe(f.input);
    expect([f.input.selectionStart,f.input.selectionEnd,f.input.selectionDirection]).toEqual([2,2,'backward']);
  });
  it('does not replace committed typing presentation for an independently changed field',()=>{
    const f=fixture(false),restore=accepted(f.incoming(f.input));
    f.food.restaurantText='Independent phone change';restore();
    expect(f.input.value).toBe('02');expect(f.input.selectionStart).toBe(2);
  });
  it('uses the accepted changed Draft value and clamps the retained caret',()=>{
    const f=fixture(false),restore=accepted(f.incoming(f.input));
    f.food.values.amount='7';restore();
    expect(f.input.value).toBe('7');expect(f.input.selectionStart).toBe(1);expect(f.input.selectionEnd).toBe(1);
  });
  it('retains a newer caret move made before publication finishes',()=>{
    const f=fixture(),restore=accepted(f.incoming(f.input));
    f.input.setSelectionRange(4,6,'forward');f.food.restaurantText='Phone restaurant';restore();
    expect([f.input.selectionStart,f.input.selectionEnd,f.input.selectionDirection]).toEqual([4,6,'forward']);
  });
  it.each([true,false])('defers composing and failed/uncommitted text, restaurant=%s',restaurant=>{
    const f=fixture(restaurant);
    f.composing.add(f.input);expect(f.incoming(f.input)).toBeUndefined();expect(f.blocked()).toBe(true);
    f.composing.delete(f.input);f.input.value='Uncommitted typing';
    expect(f.incoming(f.input)).toBeUndefined();expect(f.blocked()).toBe(true);expect(f.refresh).not.toHaveBeenCalled();
  });
  it('does not focus another field when the accepted source removes the food',()=>{
    const f=fixture(),restore=accepted(f.incoming(f.input));
    f.capture.foods=[];restore();expect(f.input.focus).not.toHaveBeenCalled();expect(f.refresh).not.toHaveBeenCalled();
  });
  it('retains the staged/unsupported editor and busy guards',()=>{
    const f=fixture(false);delete f.input.dataset.draftField;
    expect(f.blocked()).toBe(true);
    f.input.dataset.draftField='amount';f.gateContext.busy=true;expect(f.blocked()).toBe(true);
  });
  it('forces focused restaurant text only for incoming publication, not ordinary typing refresh',()=>{
    const f=fixture();f.food.restaurantText='Phone restaurant';
    f.refreshRestaurant();expect(f.input.value).toBe('Desktop cafe');
    f.refreshRestaurant(false,true);expect(f.input.value).toBe('Phone restaurant');
  });
  it.each([['FALSE',false],['TRUE',true]] as const)('accepts committed focused Raw and publishes %s without changing checkbox value or losing focus',(value,checked)=>{
    const f=fixture(false,true),restore=accepted(f.incoming(f.input));
    expect(f.blocked()).toBe(false);f.food.values.raw=value;restore();
    expect(f.input.checked).toBe(checked);expect(f.input.value).toBe('on');expect(f.input.focus).toHaveBeenCalledOnce();
    expect(f.document.activeElement).toBe(f.input);expect(f.input.selectionStart).toBeNull();
  });
  it('defers mismatched Raw checked state and rejects an unsupported Raw-shaped text input',()=>{
    const f=fixture(false,true);f.input.checked=false;
    expect(f.incoming(f.input)).toBeUndefined();expect(f.blocked()).toBe(true);
    f.input.checked=true;f.input.type='text';
    expect(f.incoming(f.input)).toBeUndefined();expect(f.blocked()).toBe(true);
  });
  it('retains a failed Raw change without refresh until its checked state is successfully committed',()=>{
    const f=fixture(false,true),writeFood=vi.fn(()=>false);
    const context=rawDraftChangeContext(f,writeFood),change=draftChange(context);
    const requestAnimationFrame=vi.fn(),input=draftInput({HTMLInputElement:Editor,HTMLTextAreaElement:Editor,InputEvent:Event,requestAnimationFrame});
    input({target:f.input});expect(requestAnimationFrame).not.toHaveBeenCalled();
    f.input.checked=false;change({target:f.input});
    expect(writeFood).toHaveBeenCalledWith('invented-food','raw','FALSE');expect(f.refresh).not.toHaveBeenCalled();
    expect(f.input.checked).toBe(false);expect(f.blocked()).toBe(true);
    expect(context.host.error).not.toHaveBeenCalled();expect(f.document.activeElement).toBe(f.input);
    writeFood.mockImplementation(()=>{f.food.values.raw='FALSE';return true;});change({target:f.input});
    expect(f.refresh).toHaveBeenCalledOnce();expect(f.blocked()).toBe(false);
    expect(context.host.error).not.toHaveBeenCalled();expect(f.document.activeElement).toBe(f.input);
    expect(f.input.checked).toBe(false);
  });
});
describe('incoming publication interaction lock using actual controller',()=>{
  it('locks sibling subtrees and the editor without making its ancestors inert',()=>{
    const root=new NodeStub(),header=new NodeStub(root),panel=new NodeStub(root),row=new NodeStub(panel),other=new NodeStub(panel),input=new Editor(row),button=new NodeStub(row);
    other.inert=true;
    const lock=publicationLock({root,HTMLElement:NodeStub}),release=accepted(lock(input));
    expect(root.inert||panel.inert||row.inert||input.inert).toBe(false);
    expect(input.readOnly&&header.inert&&other.inert&&button.inert).toBe(true);
    release();expect(input.readOnly||header.inert||button.inert).toBe(false);expect(other.inert).toBe(true);
  });
  it('uses the existing root lock without an eligible editor and restores existing readonly state',()=>{
    const root=new NodeStub(),input=new Editor(root),lock=publicationLock({root,HTMLElement:NodeStub});
    const releaseRoot=accepted(lock());expect(root.inert).toBe(true);releaseRoot();expect(root.inert).toBe(false);
    input.readOnly=true;accepted(lock(input))();expect(input.readOnly).toBe(true);
  });
  it.each(['Enter','Escape','Tab'])('blocks %s blur/close/navigation handlers only while publication is locked',key=>{
    const root=new NodeStub(),input=new Editor(root),lock=publicationLock({root,HTMLElement:NodeStub});
    const release=accepted(lock(input)),handler=vi.fn();
    input.addEventListener('keydown',handler);
    const event=(pressed=key)=>{const event=new Event('keydown',{cancelable:true,bubbles:true});Object.defineProperty(event,'key',{value:pressed});return event;};
    const during=event();input.dispatchEvent(during);
    expect(during.defaultPrevented).toBe(true);expect(handler).not.toHaveBeenCalled();
    const arrow=event('ArrowLeft');
    input.dispatchEvent(arrow);expect(arrow.defaultPrevented).toBe(false);expect(handler).toHaveBeenCalledOnce();
    release();const after=event();input.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);expect(handler).toHaveBeenCalledTimes(2);
  });
  it.each([' ','Spacebar','click'])('blocks checkbox %s activation only during publication',activation=>{
    const root=new NodeStub(),input=new Editor(root);input.type='checkbox';
    const lock=publicationLock({root,HTMLElement:NodeStub}),release=accepted(lock(input)),handler=vi.fn();
    const type=activation==='click'?'click':'keydown';
    input.addEventListener(type,handler);
    const event=()=>{const event=new Event(type,{cancelable:true,bubbles:true});if(type==='keydown')Object.defineProperty(event,'key',{value:activation});return event;};
    const during=event();input.dispatchEvent(during);
    expect(during.defaultPrevented).toBe(true);expect(handler).not.toHaveBeenCalled();expect(input.inert||input.disabled).toBe(false);
    release();const after=event();input.dispatchEvent(after);
    expect(after.defaultPrevented).toBe(false);expect(handler).toHaveBeenCalledOnce();
  });
  it('reuses canonical context only until book revision, book identity or Engine changes',()=>{
    let book={revision:1},engine={};
    const createFoodCaptureContext=vi.fn(()=>({})),context={editorContext:undefined,host:{book:()=>book,engine:()=>engine},createFoodCaptureContext};
    const get=controller('draft-ui.ts','mountDraftPanel','currentEditorContext')(context);
    const first=get();expect(get()).toBe(first);expect(createFoodCaptureContext).toHaveBeenCalledOnce();
    book.revision++;expect(get()).not.toBe(first);expect(createFoodCaptureContext).toHaveBeenCalledTimes(2);
    book={revision:book.revision};get();expect(createFoodCaptureContext).toHaveBeenCalledTimes(3);
    engine={};get();expect(createFoodCaptureContext).toHaveBeenCalledTimes(4);
  });
});

describe('grid draft status beside an open Meal panel',()=>{
  const draftController=controller('app.ts','syncDraft'),statusController=controller('app.ts','renderStatus');
  const fixture=()=>{
    const formula=new Editor(),refresh=vi.fn(),renderSaveStatus=vi.fn(),updateCalculationState=vi.fn();
    const context={
      busy:false,generation:5,book:{id:'draft-book'},selectionKind:'rows',draft:undefined as string|undefined,draftLiteral:false,
      selected:{r:1,c:1},expandedEditor:undefined,touchInputDevice:false,
      root:{querySelector:(selector:string)=>selector==='#formula'?formula:null},
      editableReference:()=>true,gridReference:()=>undefined,flash:vi.fn(),resizeExerciseEditor:vi.fn(),ensureCellTextEdit:vi.fn(),
      selectionMode:()=>'cells',referenceId:undefined,sheetId:'master',mealSheet:'master',mealPanel:{refresh},
      renderSaveStatus,updateCalculationState,renderStatus:(_refreshMeal?:boolean)=>{}
    };
    context.renderStatus=statusController(context);
    return{context,formula,refresh,renderSaveStatus,updateCalculationState,input:draftController(context)};
  };
  it('updates draft/save/calculation status without rebuilding an unchanged Meal view',()=>{
    const f=fixture(),book=f.context.book;
    f.input('Uncommitted grid note',false,true);
    expect(f.context.draft).toBe('Uncommitted grid note');expect(f.context.draftLiteral).toBe(true);
    expect(f.context.selectionKind).toBe('cells');expect(f.formula.value).toBe('Uncommitted grid note');
    expect(f.renderSaveStatus).toHaveBeenCalledOnce();expect(f.updateCalculationState).toHaveBeenCalledOnce();
    expect(f.refresh).not.toHaveBeenCalled();expect(f.context.book).toBe(book);expect(f.context.generation).toBe(5);
    expect(f.context.ensureCellTextEdit).toHaveBeenCalledOnce();
  });
  it.each(['generation','book','busy'])('retains the Meal refresh if synchronous editor handling changes %s',changed=>{
    const f=fixture();
    f.context.resizeExerciseEditor.mockImplementationOnce(()=>{
      if(changed==='generation')f.context.generation++;
      else if(changed==='book')f.context.book={id:'replacement'};
      else f.context.busy=true;
    });
    f.input('Focused grid note',true);
    expect(f.refresh).toHaveBeenCalledOnce();expect(f.renderSaveStatus).toHaveBeenCalledOnce();
  });
  it('keeps ordinary model/save status refreshes live after draft-only typing',()=>{
    const f=fixture();
    f.input('Pending note');expect(f.refresh).not.toHaveBeenCalled();
    f.context.renderStatus();
    expect(f.refresh).toHaveBeenCalledOnce();expect(f.updateCalculationState).toHaveBeenCalledTimes(2);
  });
  it('retains a model change made by synchronous text tracking',()=>{
    const f=fixture();
    f.context.ensureCellTextEdit.mockImplementationOnce(()=>{f.context.generation++;});
    f.input('Tracked grid note');
    expect(f.refresh).toHaveBeenCalledOnce();
  });
});
