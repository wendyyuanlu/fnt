import {describe,expect,it} from 'vitest';
import {compare} from '../prototypes/comparison/comparison-model';
import {mergeComparison} from '../src/comparison-merge';
import {addDraftFood,captureData,newNutritionBatch,type NutritionBatch} from '../src/food-capture';
import {newConverterState} from '../src/nutrition-converter';
import {clone,createDemo} from '../src/model';
const semantics='features-v1' as const;
const diff=(left:ReturnType<typeof createDemo>,right:ReturnType<typeof createDemo>)=>compare(left,right,undefined,undefined,semantics);
const pair=()=>{
  const left=createDemo(),food=addDraftFood(left,46000);
  food.values={food:'Rice',notes:'Keep notes',raw:'TRUE'};
  captureData(left).restaurants.push({id:'cafe',name:'Cafe'});food.restaurant='cafe';
  return{left,right:clone(left),id:food.id};
};
describe('versioned feature comparison',()=>{
  it('chooses a cleared field independently from false values, dates and restaurant moves without changing sources',async()=>{
    const {left,right}=pair(),food=right.foodCapture!.foods[0],before=clone(left);
    food.values.food='';food.values.raw='FALSE';food.date++;delete food.restaurant;
    const differences=await diff(left,right),name=differences.find(d=>d.target?.kind==='feature'&&d.target.path.at(-1)==='food')!;
    const result=await mergeComparison(left,right,[{id:name.id,side:'right'}],{semantics});
    expect(result.foodCapture!.foods[0].values).toEqual({food:'',notes:'Keep notes',raw:'TRUE'});
    expect(result.foodCapture!.foods[0].date).toBe(46000);expect(result.foodCapture!.foods[0].restaurant).toBe('cafe');
    expect(left).toEqual(before);expect(await mergeComparison(left,right,differences.map(d=>({id:d.id,side:'right'})),{semantics})).toEqual(right);
  });
  it('keeps entity identity separate from additions, deletions and order',async()=>{
    const {left,right}=pair(),added=addDraftFood(right,46001);added.values.food='Soup';
    const second=addDraftFood(left,46000);second.values.food='Unchanged ID';
    right.foodCapture!.foods=[added,right.foodCapture!.foods[0]];
    const differences=await diff(left,right);
    expect(await mergeComparison(left,right,differences.map(d=>({id:d.id,side:'right'})),{semantics})).toEqual(right);
    const order=differences.find(d=>d.target?.kind==='feature'&&d.target.order)!;
    const result=await mergeComparison(left,right,[{id:order.id,side:'right'}],{semantics});
    expect(result.foodCapture!.foods.map(food=>food.id)).toEqual(left.foodCapture!.foods.map(food=>food.id));
    expect(result.foodCapture!.foods).not.toContainEqual(added);
  });
  it('does not split saved legacy foodCapture choices or keys',async()=>{
    const {left,right}=pair();right.foodCapture!.foods[0].values.food='Other';
    const legacy=await compare(left,right),coarse=legacy.find(d=>d.target?.kind==='workbook'&&d.target.property==='foodCapture')!;
    expect(coarse).toBeDefined();expect(legacy.filter(d=>d.target?.kind==='feature')).toEqual([]);
    expect(await mergeComparison(left,right,[{id:coarse.id,side:'right'}])).toEqual(right);
    expect((await diff(left,right)).some(d=>d.target?.kind==='workbook'&&d.target.property==='foodCapture')).toBe(false);
  });
  it('treats a new nutrition batch as a whole identity, not a combination of mismatched batch IDs',async()=>{
    const {left,right}=pair();
    const batch:NutritionBatch={id:'a',created:'2026-01-01T00:00:00.000Z',days:[46000],multiDay:false,items:[],generated:false,selectOpen:true,reviewNames:false,promptOpen:false,template:'',prompt:''};
    left.foodCapture!.builder=batch;right.foodCapture!.builder={...clone(batch),id:'b'};
    const differences=await diff(left,right);
    expect(differences.filter(d=>d.target?.kind==='feature').map(d=>d.target?.kind==='feature'?d.target.path:[])).toEqual([['foodCapture','builder']]);
    expect(await mergeComparison(left,right,differences.map(d=>({id:d.id,side:'right'})),{semantics})).toEqual(right);
  });
  it('rejects a mixed photo removal that strands a retained link, but accepts consistent removal',async()=>{
    const {left,right}=pair();
    const photo={id:'photo',date:46000,name:'saved.jpg',mime:'image/jpeg',bytes:12,digest:'a'.repeat(64)};
    left.foodCapture!.photos.push(photo);left.foodCapture!.foods[0].photos=['photo'];
    const differences=await diff(left,right),removal=differences.find(d=>d.target?.kind==='feature'&&d.target.feature==='gallery'&&!d.target.order)!;
    await expect(mergeComparison(left,right,[{id:removal.id,side:'right'}],{semantics})).rejects.toThrow('dependencies');
    expect(await mergeComparison(left,right,differences.map(d=>({id:d.id,side:'right'})),{semantics})).toEqual(right);
    expect(left.foodCapture!.photos).toEqual([photo]);
  });
  it('keeps converter rows bound to retained nutrition items when choosing a deletion',async()=>{
    const {left}=pair(),data=captureData(left),batch=newNutritionBatch(left,[46000],'');
    batch.items=batch.items.filter(item=>item.kind==='draft');
    const item=batch.items[0],converter=newConverterState(batch.id);
    converter.rows=[{id:item.id,name:item.name,calories:'1',protein:'1',fat:'1',carbs:'1',sugar:'1',sodium:'1',weight:'',amount:'',unit:''}];
    data.builder=batch;data.converter=converter;
    const right=clone(left);right.foodCapture!.builder!.items=[];right.foodCapture!.converter!.rows=[];
    const differences=await diff(left,right),remove=differences.find(d=>d.target?.kind==='feature'&&d.target.path[2]==='items'&&typeof d.target.path.at(-1)==='object')!;
    await expect(mergeComparison(left,right,[{id:remove.id,side:'right'}],{semantics})).rejects.toThrow('nutrition item');
    expect(await mergeComparison(left,right,differences.map(d=>({id:d.id,side:'right'})),{semantics})).toEqual(right);
  });
  it('rejects mixing a processed source batch with a different converter and nutrition batch',async()=>{
    const {left}=pair(),data=captureData(left),batch=newNutritionBatch(left,[46000],'');
    data.builder=batch;data.converter=newConverterState(batch.id);
    data.converter.parsed={batch:batch.id,headers:[],mapping:[],rows:[]};
    const right=clone(left);right.foodCapture!.builder!.id='replacement-batch';
    right.foodCapture!.converter!.batch='replacement-batch';right.foodCapture!.converter!.parsed!.batch='replacement-batch';
    const differences=await diff(left,right),parsed=differences.find(d=>d.target?.kind==='feature'&&d.target.path.includes('parsed'))!;
    await expect(mergeComparison(left,right,[{id:parsed.id,side:'right'}],{semantics})).rejects.toThrow('source requires batch');
    expect(await mergeComparison(left,right,differences.map(d=>({id:d.id,side:'right'})),{semantics})).toEqual(right);
  });
});
