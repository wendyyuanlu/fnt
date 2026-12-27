import {afterAll,describe,expect,it,vi} from 'vitest';
import {readPrivateWorkbook,readPrivateWorkbookMetadata} from '../src/storage';
import {createDemo} from '../src/model';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';

const config={owner:'invented',repo:'private-data',branch:'main',path:'fnt-data.json'};
describe('replacement revision-only preflight',()=>{
  describe('comparative measurement',()=>{
  const book=createDemo(),original={id:'invented-large-original',name:'Invented.xlsx',data:Buffer.alloc(4*1024*1024,71).toString('base64')};
  const raw=Buffer.from(JSON.stringify({format:'fnt-sync-v1',book,originals:[original],operations:[]}));
  const sha=createHash('sha1').update(`blob ${raw.length}\0`).update(raw).digest('hex');
  const reports:{mode:string;requests:number;receivedBytes:number;blobReads:number;wallMs:number}[]=[];
  it.each([false,true])('measures retained-original preflight independently: metadata=%s',async optimized=>{
      let requests=0,receivedBytes=0,blobReads=0;
      const fetcher:typeof fetch=async input=>{
        requests++;await new Promise(resolve=>setTimeout(resolve,8));
        let response:Response;
        if(String(input).includes('/git/blobs/')){blobReads++;response=Response.json({sha,encoding:'base64',content:raw.toString('base64')});}
        else if(String(input).includes('/contents/'))response=Response.json({sha,size:raw.length,encoding:'none',content:''});
        else response=Response.json({private:true,has_pages:false});
        receivedBytes+=Buffer.byteLength(await response.clone().text());return response;
      };
      const start=performance.now(),source=await readPrivateWorkbook(config,'invented',fetcher);
      const checked=optimized?await readPrivateWorkbookMetadata(config,'invented',fetcher):await readPrivateWorkbook(config,'invented',fetcher);
      expect(checked.sha).toBe(source.sha);expect(source.book).toEqual(book);expect(source.originals).toEqual([original]);
      reports.push({mode:optimized?'metadata-recheck':'baseline-full-recheck',requests,receivedBytes,blobReads,wallMs:performance.now()-start});
  });
  afterAll(()=>{
    expect(reports).toHaveLength(2);
    expect(reports[0].requests).toBe(6);expect(reports[1].requests).toBe(5);
    expect(reports[0].blobReads).toBe(2);expect(reports[1].blobReads).toBe(1);
    expect(reports[1].receivedBytes).toBeLessThan(reports[0].receivedBytes/2+200);
    const report={fixture:'4 MiB invented original; real parse/validation; fake private GitHub endpoint with injected 8 ms per request; not user-device timing',reports};
    console.log('COPY_PREFLIGHT_MEASUREMENT '+JSON.stringify(report));
    if(process.env.FNT_COPY_PREFLIGHT_MEASUREMENT)writeFileSync(process.env.FNT_COPY_PREFLIGHT_MEASUREMENT,JSON.stringify(report,null,2));
  });
  });
  it('does not fetch or decode the immutable workbook blob again',async()=>{
    const fetcher:typeof fetch=vi.fn(async input=>{
      if(String(input).includes('/contents/'))return Response.json({sha:'a'.repeat(40),size:16*1024*1024,encoding:'none',content:''});
      if(String(input).includes('/git/blobs/'))throw Error('Redundant blob download');
      return Response.json({private:true,has_pages:false});
    });
    expect(await readPrivateWorkbookMetadata(config,'invented',fetcher)).toEqual({config,sha:'a'.repeat(40)});
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it.each([404,403,500])('refuses status %i rather than treating it as unchanged',async status=>{
    const fetcher:typeof fetch=async input=>String(input).includes('/contents/')?Response.json({},{status}):Response.json({private:true,has_pages:false});
    await expect(readPrivateWorkbookMetadata(config,'invented',fetcher)).rejects.toThrow(String(status));
  });
  it('refuses metadata without a revision',async()=>{
    const fetcher:typeof fetch=async input=>Response.json(String(input).includes('/contents/')?{}:{private:true,has_pages:false});
    await expect(readPrivateWorkbookMetadata(config,'invented',fetcher)).rejects.toThrow('file revision');
  });
});
