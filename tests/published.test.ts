import {expect,it,vi} from 'vitest';
vi.mock('../src/storage',async importOriginal=>{
  const storage=await importOriginal<typeof import('../src/storage')>();
  return {...storage,validateBook:vi.fn(storage.validateBook),validateBackup:vi.fn(storage.validateBackup)};
});
import {validateBook,validateBackup} from '../src/storage';
import {createDemo} from '../src/model';
import {loadPublishedTesting,publishedTestingId,untouchedStarter} from '../src/published';
import type {LocalState} from '../src/storage';
import {captureData} from '../src/food-capture';
import {encodePhotoArchives,inspectPhoto} from '../src/food-photos';
import {compressArchive,unbase64} from '../src/archive';

const starter=():LocalState=>({book:createDemo(),version:1,pending:[{id:'first',label:'Create starter workbook',time:''}],updated:''});
it('only upgrades untouched starters, never user edits, sync copies, empty journals or original archives',()=>{
  const state=starter();expect(untouchedStarter(state,0)).toBe(true);
  expect(untouchedStarter({...state,pending:[...state.pending,{id:'edit',label:'Edit workbook',time:''}]},0)).toBe(false);
  expect(untouchedStarter({...state,pending:[]},0)).toBe(false);
  expect(untouchedStarter({...state,sync:{owner:'example',repo:'data',branch:'main',path:'book.json'}},0)).toBe(false);
  expect(untouchedStarter(state,1)).toBe(false);
  const migrated={...state,pending:[...state.pending,{id:'migration',label:'Move dropdown records into DD storage',time:''},{id:'visit',label:'Visit table',time:''},{id:'page-init',label:'Initialize Master date pages',time:''}]};
  expect(untouchedStarter(migrated,0)).toBe(true);
  expect(untouchedStarter({...migrated,pending:[...migrated.pending,{id:'edit',label:'Edit cell',time:''}]},0)).toBe(false);
});
it('loads complete identity-backed testing data but rejects snapshots requiring private originals',async()=>{
  const book=createDemo(),snapshot={format:'fnt-published-testing',version:1,id:'testing',book};
  const fetcher=(async()=>new Response(JSON.stringify(snapshot))) as typeof fetch;
  expect((await loadPublishedTesting(fetcher)).book).toEqual(book);
  book.importReport={originalId:'private',entries:[],formulaCount:0,unsupported:{}};
  await expect(loadPublishedTesting(fetcher)).rejects.toThrow('private original');
});
it('reports unavailable and invalid snapshots instead of silently creating an empty demo',async()=>{
  await expect(loadPublishedTesting((async()=>new Response('',{status:404})) as typeof fetch)).rejects.toThrow('404');
  await expect(loadPublishedTesting((async()=>new Response('{}')) as typeof fetch)).rejects.toThrow('Invalid published');
});
it('loads full published originals without changing the workbook or weakening the legacy private-original guard',async()=>{
  const book=createDemo();book.importReport={originalId:'preserved',entries:[],formulaCount:0,unsupported:{}};
  const originals=[{id:'preserved',name:'Reference.xlsx',data:'AQID'}],snapshot={format:'fnt-published-testing',version:2,id:'full',book,originals};
  const result=await loadPublishedTesting(async()=>new Response(JSON.stringify(snapshot)),'full');
  expect(result.book).toEqual(book);expect(result.originals).toEqual(originals);expect(result.photos).toEqual([]);
  const compressed=await loadPublishedTesting(async()=>new Response(JSON.stringify({format:'fnt-compressed-v1',payload:compressArchive(snapshot)})),'full');
  expect(compressed.book).toEqual(book);expect(compressed.originals).toEqual(originals);
  await expect(loadPublishedTesting(async()=>new Response(JSON.stringify({...snapshot,originals:[]})))).rejects.toThrow('missing its preserved original');
  await expect(loadPublishedTesting(async()=>new Response(JSON.stringify({...snapshot,originals:[{...originals[0],data:''}]})))).rejects.toThrow('byte encoding');
  await expect(loadPublishedTesting(async()=>new Response(JSON.stringify({...snapshot,originals:[{...originals[0],omitted:true,data:''}]})))).rejects.toThrow('cannot omit');
});
it('retains declared missing photo references but rejects undeclared omissions in full publications',async()=>{
  const book=createDemo();captureData(book).photos.push({id:'missing-photo',name:'Meal.jpg',date:46000,mime:'image/jpeg',bytes:3,digest:'0'.repeat(64)});
  const snapshot={format:'fnt-published-testing',version:2,id:'full',book,originals:[]};
  await expect(loadPublishedTesting(async()=>new Response(JSON.stringify(snapshot)))).rejects.toThrow('missing photo originals');
  const result=await loadPublishedTesting(async()=>new Response(JSON.stringify({...snapshot,missingPhotos:['missing-photo']})));
  expect(result.book).toEqual(book);expect(result.missingPhotos).toEqual(['missing-photo']);expect(result.photos).toEqual([]);
});
it('validates a full publication through its backup without a duplicate workbook pass',async()=>{
  vi.mocked(validateBook).mockClear();vi.mocked(validateBackup).mockClear();
  const snapshot={format:'fnt-published-testing',version:2,id:'full',book:createDemo(),originals:[]};
  await loadPublishedTesting(async()=>new Response(JSON.stringify(snapshot)));
  expect(validateBook).not.toHaveBeenCalled();
  expect(validateBackup).toHaveBeenCalledTimes(1);
  await expect(loadPublishedTesting(async()=>new Response(JSON.stringify({...snapshot,book:{}})))).rejects.toThrow();
});
it('loads available photo bytes exactly and rejects contradictory missing declarations',async()=>{
  const bytes=new Uint8Array(unbase64('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=')),photo=await inspectPhoto('published-photo',new Blob([bytes],{type:'image/png'})),book=createDemo();
  captureData(book).photos.push({id:photo.id,name:'Pixel.png',date:46000,mime:photo.mime,bytes:photo.bytes,digest:photo.digest});
  const snapshot={format:'fnt-published-testing',version:2,id:'photos',book,originals:[],photos:await encodePhotoArchives([photo])},result=await loadPublishedTesting(async()=>new Response(JSON.stringify(snapshot)));
  expect(result.book).toEqual(book);expect(result.photos).toHaveLength(1);expect(new Uint8Array(await result.photos![0].blob.arrayBuffer())).toEqual(bytes);
  await expect(loadPublishedTesting(async()=>new Response(JSON.stringify({...snapshot,missingPhotos:[photo.id]})))).rejects.toThrow('conflicts with workbook metadata');
});
it('checks a small published version without downloading or parsing workbook data',async()=>{
  const paths:string[]=[];
  const fetcher=(async path=>{paths.push(String(path));return new Response(JSON.stringify({format:'fnt-published-version',version:1,id:'current'}));}) as typeof fetch;
  expect(await publishedTestingId(fetcher)).toBe('current');
  expect(paths).toEqual(['./testing-workbook-version.json']);
});
it('rejects invalid version checks and publication changes rather than replacing local data',async()=>{
  await expect(publishedTestingId((async()=>new Response('',{status:503})) as typeof fetch)).rejects.toThrow('503');
  await expect(publishedTestingId((async()=>new Response('{}')) as typeof fetch)).rejects.toThrow('Invalid published testing version');
  await expect(loadPublishedTesting((async()=>new Response(JSON.stringify({format:'fnt-published-testing',version:1,id:'changed',book:createDemo()}))) as typeof fetch,'expected')).rejects.toThrow('changed while loading');
});
it('bypasses HTTP cache and refuses to treat an offline cached manifest as a verified latest revision',async()=>{
  await expect(publishedTestingId(async(_url,init)=>{
    expect(init?.cache).toBe('no-store');
    return new Response(JSON.stringify({format:'fnt-published-version',version:1,id:'old'}),{headers:{'X-Fnt-Offline-Cache':'1'}});
  })).rejects.toThrow('not a verified latest version');
});
