import {describe,expect,it} from 'vitest';
import {converterFields,converterLabels,mapNutritionTable,parseNutritionTable,validConverterRow} from '../src/nutrition-table';
import {newConverterState,remapConverterTable,validateConverterState} from '../src/nutrition-converter';
import {newStandaloneConverterState,remapStandaloneTable,validateStandaloneState} from '../src/nutrition-converter-import';

const headers=converterFields.map(field=>converterLabels[field]);
const cells=['I00001','Invented rice','100','2','1','20','0','3','','',''];
describe('optional Ingredient Type response column',()=>{
  it.each([',','\t','|'])('retains Type separately from nutrition and quantities for %s tables',delimiter=>{
    const line=(values:string[])=>delimiter==='|'?'| '+values.join(' | ')+' |':values.join(delimiter);
    const source='Batch ID: batch-1\n'+line([...headers,'Type'])+'\n'+(delimiter==='|'?line([...headers,'Type'].map(()=>'---'))+'\n':'')+line([...cells,'Homemade']);
    const parsed=parseNutritionTable(source),row=mapNutritionTable(parsed)[0];
    expect(parsed.mapping.at(-1)).toBe('type');expect(row).toMatchObject({id:'I00001',type:'Homemade',calories:'100',unit:''});
    const state={...newConverterState('batch-1'),raw:source,processedRaw:source,parsed,rows:[row]};
    validateConverterState(JSON.parse(JSON.stringify(state)));
  });
  it('preserves legacy row shape and rejects duplicate Type mappings or invalid optional values',()=>{
    const parsed=parseNutritionTable(headers.join(',')+'\n'+cells.join(',')),row=mapNutritionTable(parsed)[0];
    expect(row).not.toHaveProperty('type');
    validateConverterState({...newConverterState('batch-1'),rows:[row]});
    validateStandaloneState({...newStandaloneConverterState(),rows:[row]});
    expect(validConverterRow({...row,type:42})).toBe(false);
    expect(validConverterRow({...row,type:{binding:'invented'}})).toBe(false);
    const duplicates=parseNutritionTable([...headers,'Type','Type'].join(',')+'\n'+[...cells,'Homemade','Packaged'].join(','));
    expect(()=>mapNutritionTable(duplicates)).toThrow('only once');
  });
  it('keeps Type mapped through saved pending mapping repair without binding inference',()=>{
    const parsed=parseNutritionTable([...headers,'Type'].join(',')+'\n'+[...cells,'Same label'].join(','));
    const rows=mapNutritionTable(parsed),state={...newConverterState('batch-1'),parsed,rows,pendingMapping:[...parsed.mapping]};
    validateConverterState(JSON.parse(JSON.stringify(state)));
    expect(rows[0]).toMatchObject({type:'Same label'});expect(rows[0]).not.toHaveProperty('binding');
    expect(()=>validateConverterState({...state,rows:[{...rows[0],type:null}]})).toThrow('saved nutrition converter');
  });
  it('round-trips tracked and standalone Type mapping repair without changing required fields or inferring a binding',()=>{
    const raw=[...headers,'Type'].join(',')+'\n'+[...cells,'Same label'].join(','),parsed=parseNutritionTable(raw),rows=mapNutritionTable(parsed);
    const tracked={...newConverterState('batch-1'),raw,processedRaw:raw,parsed,rows,pendingMapping:[...parsed.mapping]};
    const standalone={...newStandaloneConverterState(),raw,processedRaw:raw,parsed,rows,types:['Same label'],pendingMapping:[...parsed.mapping]};
    validateStandaloneState(JSON.parse(JSON.stringify(standalone)));
    const extra=[...parsed.mapping];extra[extra.length-1]='extra';
    const withoutTracked=remapConverterTable(tracked,extra),withoutStandalone=remapStandaloneTable(standalone,extra);
    expect(withoutTracked.rows[0]).not.toHaveProperty('type');expect(withoutStandalone.rows[0]).not.toHaveProperty('type');
    const restoredTracked=remapConverterTable(withoutTracked,parsed.mapping),restoredStandalone=remapStandaloneTable(withoutStandalone,parsed.mapping);
    for(const state of [restoredTracked,restoredStandalone]){
      expect(state.rows[0]).toEqual(rows[0]);expect(state.rows[0]).not.toHaveProperty('binding');expect(state.pendingMapping).toBeUndefined();
      expect(converterFields.every(field=>state.rows[0][field]===rows[0][field])).toBe(true);
    }
    validateConverterState(restoredTracked);validateStandaloneState(restoredStandalone);
    expect(()=>validateStandaloneState({...standalone,rows:[{...rows[0],type:42}]})).toThrow('standalone converter');
  });
});
