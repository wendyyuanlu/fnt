import {describe,expect,it,vi} from 'vitest';
import {createNutritionTemplateHost} from '../src/nutrition-template-provider';
import photoNutritionPrompt from '../src/nutrition-photos-prompt.txt?raw';

describe('built-in nutrition template authority',()=>{
  it('accepts each canonical preset without a remote connection and rejects mismatched text',()=>{
    const choose=vi.fn(()=>true);
    const host=createNutritionTemplateHost({
      defaultTemplate:'Canonical Text fixture',connection:()=>undefined,
      selection:{get:()=>undefined,choose,record:()=>{throw Error('Unexpected save receipt.');}},
      name:()=>{throw Error('Unexpected name prompt.');},
    });
    expect(host.selection.choose({kind:'builtin'},'Canonical Text fixture')).toBe(true);
    expect(host.selection.choose({kind:'builtin',preset:'text'},'Canonical Text fixture')).toBe(true);
    expect(host.selection.choose({kind:'builtin',preset:'photo'},photoNutritionPrompt)).toBe(true);
    expect(()=>host.selection.choose({kind:'builtin',preset:'photo'},'Canonical Text fixture')).toThrow('does not match');
    expect(()=>host.selection.choose({kind:'builtin'},photoNutritionPrompt)).toThrow('does not match');
    expect(()=>host.selection.choose({kind:'builtin',preset:'photo'},photoNutritionPrompt+'Edited')).toThrow('does not match');
    expect(choose).toHaveBeenCalledTimes(3);
  });
});
