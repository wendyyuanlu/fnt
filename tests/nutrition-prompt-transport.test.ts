import {it,expect} from 'vitest';
import {NutritionPromptTransport,nutritionPromptDataStart} from '../src/nutrition-prompt-transport';

function fixture(group='Draft food / Restaurant'){
  const instructions='Preserve every supplied dish and return its nutrition.\n'.repeat(100);
  const data=`\n\n### ${group}\n\`\`\`json\n${JSON.stringify(Array.from({length:150},(_,index)=>({id:index,name:'Noodles 🍜',notes:'Preserve these notes.\nDo not invent an extra dish.'})),null,2)}\n\`\`\`\n\nAdditional photo instructions.`;
  const original=`${instructions}\n\n## Current batch\nBatch ID: test-batch\n\nUse these exact IDs.${data}`;
  return{original,transport:new NutritionPromptTransport(original,nutritionPromptDataStart(original,'test-batch'))};
}
it.each(['Ingredients','Logged food','Draft food / Restaurant'])('splits the explicit %s data boundary and retains trailing instructions',group=>{
  const {original,transport}=fixture(group);transport.split();
  expect(transport.parts).toHaveLength(2);
  expect(transport.parts[0].payload).not.toContain('```json');
  expect(transport.parts[1].payload).toContain(`### ${group}`);
  expect(transport.parts.map(part=>part.payload).join('')).toBe(original);
  expect(transport.text(0)).not.toMatch(/\ngenerate response$/);
  expect(transport.text(1)).toMatch(/\ngenerate response$/);
});
it('repeatedly repairs subsequent parts within the observed budget without changing earlier source',()=>{
  const {original,transport}=fixture();transport.split();
  const first=transport.text(0),result=transport.recover(1,transport.text(1).slice(0,2600));
  expect(result.count).toBeGreaterThan(2);expect(transport.text(0)).toBe(first);
  for(let index=1;index<transport.parts.length;index++)expect(transport.text(index).length).toBeLessThanOrEqual(2600);
  const earlier=transport.text(1);transport.recover(2,transport.text(2).slice(0,1400));
  expect(transport.text(0)).toBe(first);expect(transport.text(1)).toBe(earlier);
  expect(transport.parts.map(part=>part.payload).join('')).toBe(original);
  for(let index=0;index<transport.parts.length;index++){
    expect(transport.text(index).endsWith('\ngenerate response')).toBe(index===transport.parts.length-1);
    if(index>=2)expect(transport.text(index).length).toBeLessThanOrEqual(1400);
    expect(transport.parts[index].payload).not.toMatch(/[\uD800-\uDBFF]$/);
  }
});
it('keeps all parts unchanged on unrelated, complete or insufficient cut-off text',()=>{
  const {transport}=fixture();transport.split();const before=structuredClone(transport.parts);
  expect(()=>transport.recover(1,'Unrelated prompt')).toThrow('does not match');
  expect(()=>transport.recover(1,transport.text(1))).toThrow('complete text');
  expect(()=>transport.recover(1,transport.text(1).slice(0,30))).toThrow('too short');
  expect(transport.parts).toEqual(before);
});
it('accepts normalized Windows pasted prefixes while preserving the original source and long inner fences',()=>{
  const {original}=fixture('Ingredients'),source=original.replace('Preserve every','``````\nPreserve every').replace(/\n/g,'\r\n');
  const transport=new NutritionPromptTransport(source,nutritionPromptDataStart(source,'test-batch'));
  transport.split();
  const prefix=transport.text(1).replace(/\r\n/g,'\n').slice(0,2600);transport.recover(1,prefix);
  expect(transport.parts.map(part=>part.payload).join('')).toBe(source);
  expect(transport.fence.length).toBeGreaterThan(6);
});
