import { expect,it,vi } from 'vitest';
import { ArchiveEncoder,bytes64,compressArchive,decompressArchive,parseArchive,readArchive,stringifyArchive,unbase64 } from '../src/archive';
import { Engine,flatten } from '../src/formula';
import { createDemo, getCell } from '../src/model';
import { validateBook } from '../src/storage';
import {gzipSync,strToU8} from 'fflate';
import {captureData} from '../src/food-capture';

it('streams captured history without stringifying the entire food-capture branch',()=>{
  const book=createDemo(),data=captureData(book);
  data.nameVersions=Array.from({length:1000},(_,index)=>({
    id:`version-${index}`,time:'2027-01-02T00:00:00Z',batch:'retained-batch',
    names:[{id:`food-${index}`,key:`source-${index}`,originalName:'\u4e2d\u6587',name:'Retained food',restaurant:'Retained restaurant'}],
  }));
  const encoder=new ArchiveEncoder(),stringify=encoder.stringify.bind(encoder);
  vi.spyOn(encoder,'stringify').mockImplementation(value=>{
    if(value===data)throw Error('Whole food-capture serialization');
    return stringify(value);
  });
  const restored=decompressArchive(encoder.compress(encoder.bookParts(book))) as typeof book;
  expect(restored.foodCapture).toEqual(JSON.parse(JSON.stringify(data)));
});
it('retains JSON field, array, Unicode, toJSON and formula-reference semantics when streaming nested values',()=>{
  const formula={kind:'literal' as const,value:'\u4e2d\u6587\ud800'};
  const value={
    text:'\\u4e2d\u4e2d\ud800',omitted:undefined,fn:()=>1,
    array:[undefined,()=>1,Symbol('omitted'),NaN,Infinity],
    custom:{toJSON(key:string){return{key,text:'Retained'};}},
    left:{formula},right:{formula:structuredClone(formula)},
  };
  const encoder=new ArchiveEncoder(),body=[...encoder.jsonParts(value)].join('');
  expect(JSON.parse(body)).toEqual(JSON.parse(new ArchiveEncoder().stringify(value)));
  const restored=parseArchive(encoder.finish(body)) as typeof value;
  expect(restored.left.formula).toBe(restored.right.formula);
  expect(restored.text).toBe(value.text);
  const circular:{self?:unknown}={};circular.self=circular;
  expect(()=>[...new ArchiveEncoder().jsonParts(circular)]).toThrow('circular');
  expect(()=>[...new ArchiveEncoder().jsonParts({big:1n})]).toThrow();
});

it('calls nonplain toJSON once and retains boxed primitive serialization while streaming',()=>{
  class Retained{
    calls=0;
    text='Retained';
    toJSON(){this.calls++;return this;}
  }
  const retained=new Retained(),value={
    retained,number:new Number(3),text:new String('Retained'),flag:new Boolean(false),
    returned:{toJSON(){return new Date('2027-01-02T00:00:00Z');}},
  };
  const body=[...new ArchiveEncoder().jsonParts(value)].join('');
  expect(retained.calls).toBe(1);
  expect(JSON.parse(body)).toEqual(JSON.parse(JSON.stringify({...value,retained:new Retained()})));
  expect(()=>[...new ArchiveEncoder().jsonParts(Object(1n))]).toThrow(TypeError);
});
it('roundtrips identity-bound formulas through independent and compressed sync archives',()=>{
  const book=createDemo(),source=book.sheets[0],restored=parseArchive(stringifyArchive(book)),compressed=decompressArchive(compressArchive(book));
  validateBook(restored);validateBook(compressed);
  expect(flatten(new Engine(restored).cell(source.id,source.rows[1].id,source.columns[3].id))[0]).toBeCloseTo(208.8);
  expect(getCell(compressed.sheets[0],source.rows[1].id,source.columns[3].id).formula).toEqual(getCell(source,source.rows[1].id,source.columns[3].id).formula);
});
it('rejects missing formula templates',()=>{
  expect(()=>parseArchive('{"format":"fnt-packed-v1","asts":[],"data":{"formula":{"$ast":0}}}')).toThrow('Missing archived formula');
});
it('decodes binary archives across chunk boundaries and whitespace without changing their bytes',()=>{
  const bytes=new Uint8Array(100003);
  for(let index=0;index<bytes.length;index++)bytes[index]=index%256;
  const encoded=bytes64(bytes).replace(/.{76}/g,'$&\r\n');
  expect(unbase64(encoded)).toEqual(bytes);
  expect(()=>unbase64('not base64!')).toThrow();
});
it('shares formula templates across Blob parts and reads the established packed format',async()=>{
  const encoder=new ArchiveEncoder(),formula={kind:'literal' as const,value:'Synthetic formula'};
  const left=encoder.stringify({formula}),right=encoder.stringify({formula:structuredClone(formula)});
  const blob=encoder.finishBlob(['{"left":',new Blob([left]),',"right":',new Blob([right]),'}']);
  const restored=await readArchive(blob) as {left:{formula:unknown};right:{formula:unknown}};
  expect(restored).toEqual({left:{formula},right:{formula}});
  expect(restored.left.formula).toBe(restored.right.formula);
  expect(JSON.parse(await blob.text()).asts).toHaveLength(1);
});
it('decodes Unicode keys, escapes and formulas across compressed archive chunks',()=>{
  let seed=123456789;
  const text=Array.from({length:150000},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return String.fromCharCode(32+seed%90);
  }).join('');
  const formula={kind:'literal' as const,value:'\u4e2d\u6587 \ud83e\udd57 \u2028 \u00e9'};
  const value={'\u98df\u54c1':text+'\u4e2d\u6587\ud83e\udd57',escaped:'\\u4e2d\\n"\\',left:{formula},right:{formula}};
  const compressed=compressArchive(value);
  expect(unbase64(compressed).length).toBeGreaterThan(16384);
  const restored=decompressArchive(compressed) as typeof value;
  expect(restored).toEqual(value);
  expect(restored.left.formula).toBe(restored.right.formula);
});
it('retains JSON and compressed-data refusal when decoding in chunks',()=>{
  expect(()=>decompressArchive(bytes64(gzipSync(strToU8('{"broken":'))))).toThrow();
  const invalidEscape='"'+'\\'+'\u4e2d'+'"';
  expect(()=>decompressArchive(bytes64(gzipSync(strToU8(invalidEscape))))).toThrow();
  expect(()=>decompressArchive('')).toThrow();
  expect(()=>decompressArchive(bytes64(new Uint8Array([1,2,3])))).toThrow();
});
it('rejects truncated gzip trailers instead of accepting their complete JSON body',()=>{
  const value={text:'\u4e2d\u6587',rows:[1,2,3]};
  for(const level of [0,6] as const){
    const compressed=gzipSync(strToU8(JSON.stringify(value)),{level});
    expect(decompressArchive(bytes64(compressed))).toEqual(value);
    for(let missing=1;missing<=8;missing++){
      expect(()=>decompressArchive(bytes64(compressed.subarray(0,-missing)))).toThrow();
    }
  }
});
it('retains optional gzip header fields and rejects an undersized output declaration',()=>{
  const value={text:'\u4e2d\u6587'},compressed=gzipSync(strToU8(JSON.stringify(value)));
  const header=compressed.slice(0,10);header[3]=4|8|16|2;
  const fields=new Uint8Array([3,0,7,8,9,...strToU8('fixture.json\0note\0'),0,0]);
  const decorated=new Uint8Array(compressed.length+fields.length);
  decorated.set(header);decorated.set(fields,10);decorated.set(compressed.subarray(10),10+fields.length);
  expect(decompressArchive(bytes64(decorated))).toEqual(value);
  const undersized=compressed.slice();
  undersized.fill(0,undersized.length-4);
  expect(()=>decompressArchive(bytes64(undersized))).toThrow();
  const invalidExtra=decorated.slice();
  invalidExtra[10]=255;invalidExtra[11]=255;
  expect(()=>decompressArchive(bytes64(invalidExtra))).toThrow();
});
it('preserves a multibyte character split across stored gzip chunk boundaries',()=>{
  const value='a'.repeat(16367)+'\u4e2d\ud83e\udd57';
  const compressed=bytes64(gzipSync(strToU8(JSON.stringify(value)),{level:0}));
  expect(decompressArchive(compressed)).toBe(value);
});
it('retains the existing decoder when TextDecoder is unavailable',()=>{
  const value={text:'\u4e2d\u6587\ud83e\udd57'},compressed=compressArchive(value);
  vi.stubGlobal('TextDecoder',undefined);
  try{expect(decompressArchive(compressed)).toEqual(value);}
  finally{vi.unstubAllGlobals();}
});
it('packs worksheet and dropdown cells incrementally without changing fields or shared formulas',()=>{
  const book=createDemo(),formula={kind:'literal' as const,value:'\u4e2d\u6587\ud83e\udd57'};
  book.title='\u98df\u54c1';
  const sheet=book.sheets[0];
  sheet.cells['synthetic-one']={formula,value:'\\u4e2d'};
  sheet.cells['synthetic-two']={formula,value:'\u4e2d\u6587'};
  book.dropdownData={sheets:[structuredClone(sheet)],tables:[]};
  const encoder=new ArchiveEncoder(),body=[...encoder.bookParts(book)].join(''),text=encoder.finish(body);
  expect(text).not.toMatch(/[\u0080-\uffff]/);
  const restored=parseArchive(text) as typeof book;
  expect(restored).toEqual(parseArchive(stringifyArchive(book)));
  expect(decompressArchive(encoder.compress([body]))).toEqual(restored);
  const streamed=new ArchiveEncoder();
  expect(decompressArchive(streamed.compress(streamed.bookParts(book)))).toEqual(restored);
  expect(restored.sheets[0].cells['synthetic-one'].formula).toBe(restored.sheets[0].cells['synthetic-two'].formula);
});
it('streams backup state blobs without serializing the complete workbook in one string',async()=>{
  const book=createDemo(),formula={kind:'literal' as const,value:'\u4e2d\u6587\ud83e\udd57'};
  book.sheets[0].cells['streamed-one']={formula,value:'a'.repeat(70000)+'\u4e2d'};
  book.sheets[0].cells['streamed-two']={formula};
  const state={book,version:7,pending:[{id:'synthetic',label:'\u4e2d',time:''}],updated:'',sync:undefined};
  const encoder=new ArchiveEncoder(),originalStringify=encoder.stringify.bind(encoder);
  const stringify=vi.spyOn(encoder,'stringify').mockImplementation(value=>{
    if(value===book||value===state)throw Error('Whole workbook stringification is not bounded.');
    return originalStringify(value);
  });
  const body=encoder.partsBlob(encoder.stateParts(state)),restored=await readArchive(encoder.finishBlob([body])) as typeof state;
  expect(restored).toEqual(JSON.parse(JSON.stringify(state)));
  expect(restored.book.sheets[0].cells['streamed-one'].formula).toBe(restored.book.sheets[0].cells['streamed-two'].formula);
  expect(await body.text()).not.toMatch(/[\u0080-\uffff]/);
  stringify.mockRestore();
});
