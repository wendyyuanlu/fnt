import {afterEach,describe,expect,it,vi} from 'vitest';
import {gitBlobByteLimit,GitHubAuthenticationError,GitHubTimeoutError,readGitHubBlob,withPrivateGitHub} from '../src/github-client';

const config={owner:'invented',repo:'private-data',branch:'main',path:'fnt-data.json'};
const token='invented-session-token';
afterEach(()=>vi.useRealTimers());

describe('private GitHub connection failures',()=>{
  it.each([
    {path:'/contents/fnt-data.json?ref=main',method:'GET',stage:'reading the current workbook revision'},
    {path:'/contents/fnt-data.json?ref=main',method:'PUT',stage:'uploading the workbook'},
    {path:'/git/refs/heads/main',method:'PATCH',stage:'publishing the recovery backup commit'},
    {path:'/git/blobs',method:'POST',stage:'uploading recovery backup data'},
    {path:'/git/trees/abc',method:'GET',stage:'verifying recovery backup files'},
  ])('identifies failed fetch at $stage without retrying or exposing credentials',async({path,method,stage})=>{
    const cause=new TypeError('Failed to fetch'),fetcher:typeof fetch=vi.fn(async input=>{
      if(String(input).endsWith('/private-data'))return Response.json({private:true,has_pages:false});
      throw cause;
    });
    const operation=withPrivateGitHub(config,token,fetcher,client=>client.request(client.root+path,{headers:client.headers,method}));
    await expect(operation).rejects.toThrow(stage);
    await expect(operation).rejects.toThrow('does not prove that an earlier write failed');
    await expect(operation).rejects.toHaveProperty('cause',cause);
    await expect(operation).rejects.not.toThrow(token);
    await expect(operation).rejects.not.toThrow(config.repo);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('cancels a raw saved-blob response beyond the GitHub transport maximum without allocating the reported oversized chunk',async()=>{
    const chunk=new Uint8Array(0),cancel=vi.fn();
    Object.defineProperty(chunk,'byteLength',{value:gitBlobByteLimit+1});
    const response=new Response(new ReadableStream<Uint8Array>({start(controller){controller.enqueue(chunk);},cancel}),{headers:{'Content-Length':'1'}});
    await expect(readGitHubBlob(response)).rejects.toThrow('GitHub API 100 MiB transport limit');
    expect(cancel).toHaveBeenCalledOnce();
  });
  it('retains exact supported raw bytes across transport chunks and refuses an empty saved blob',async()=>{
    const response=new Response(new ReadableStream<Uint8Array>({start(controller){controller.enqueue(new Uint8Array([0,255,1]));controller.enqueue(new Uint8Array([128,2]));controller.close();}}));
    const blob=await readGitHubBlob(response);
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(new Uint8Array([0,255,1,128,2]));
    await expect(readGitHubBlob(new Response(new Uint8Array()))).rejects.toThrow('empty saved workbook');
  });
  it.each(['repository','file'] as const)('requests reauthentication only for an actual 401 at the %s boundary',async stage=>{
    const fetcher:typeof fetch=vi.fn(async input=>String(input).endsWith('/private-data')&&stage==='file'
      ?Response.json({private:true,has_pages:false}):new Response(null,{status:401}));
    const failure=withPrivateGitHub(config,token,fetcher,client=>client.request(client.contentURL(config.path),{headers:client.headers}));
    await expect(failure).rejects.toBeInstanceOf(GitHubAuthenticationError);
    await expect(failure).rejects.not.toThrow(token);
    expect(fetcher).toHaveBeenCalledTimes(stage==='repository'?1:2);
  });
  it.each([403,429,503])('does not classify permission, rate or transient status %i as a revoked token',async status=>{
    const fetcher:typeof fetch=async()=>new Response(null,{status});
    const failure=withPrivateGitHub(config,token,fetcher,async()=>{throw Error('Unexpected verified repository');});
    await expect(failure).rejects.not.toBeInstanceOf(GitHubAuthenticationError);
    await expect(failure).rejects.toThrow(String(status));
  });
  it('allows an acknowledged upload beyond thirty seconds without retrying the write',async()=>{
    vi.useFakeTimers();
    let writes=0;
    const fetcher:typeof fetch=async(_input,init)=>{
      if(init?.method!=='PUT')return Response.json({private:true,has_pages:false});
      writes++;
      return new Promise(resolve=>setTimeout(()=>resolve(Response.json({content:{sha:'invented-confirmed'}})),45000));
    };
    const operation=withPrivateGitHub(config,token,fetcher,async client=>(await client.request(client.contentURL(config.path),{method:'PUT',headers:client.headers,body:'invented-content'})).json());
    await vi.advanceTimersByTimeAsync(45000);
    await expect(operation).resolves.toEqual({content:{sha:'invented-confirmed'}});
    expect(writes).toBe(1);
  });
  it('does not spend the upload deadline on preceding local recovery and packing',async()=>{
    vi.useFakeTimers();
    let writes=0;
    const fetcher:typeof fetch=async(_input,init)=>{
      if(init?.method!=='PUT')return Response.json({private:true,has_pages:false});
      writes++;
      return new Promise(resolve=>setTimeout(()=>resolve(Response.json({content:{sha:'invented-confirmed'}})),45000));
    };
    const operation=withPrivateGitHub(config,token,fetcher,async client=>{
      await new Promise(resolve=>setTimeout(resolve,80000));
      client.assertActive();
      return (await client.request(client.contentURL(config.path),{
        method:'PUT',headers:client.headers,body:'invented-content',
      })).json();
    });
    const completed=operation.then(value=>({value}),error=>({error}));
    await vi.advanceTimersByTimeAsync(125000);
    expect(await completed).toEqual({value:{content:{sha:'invented-confirmed'}}});
    expect(writes).toBe(1);
  });
  it('bounds an uncertain upload without acknowledging or retrying it',async()=>{
    vi.useFakeTimers();
    let writes=0,signal:AbortSignal|undefined;
    const fetcher:typeof fetch=async(_input,init)=>{
      if(init?.method!=='PUT')return Response.json({private:true,has_pages:false});
      writes++;signal=init.signal!;
      return new Promise((_resolve,reject)=>signal!.addEventListener('abort',()=>reject(signal!.reason),{once:true}));
    };
    const operation=withPrivateGitHub(config,token,fetcher,client=>client.request(client.contentURL(config.path),{method:'PUT',headers:client.headers,body:'invented-content'}));
    const failed=expect(operation).rejects.toBeInstanceOf(GitHubTimeoutError);
    await vi.advanceTimersByTimeAsync(90000);await failed;
    expect(signal?.aborted).toBe(true);expect(writes).toBe(1);
  });
  it('still bounds a stalled acknowledgement body after successful upload headers',async()=>{
    vi.useFakeTimers();
    let writes=0,signal:AbortSignal|undefined;
    const fetcher:typeof fetch=async(_input,init)=>{
      if(init?.method!=='PUT')return Response.json({private:true,has_pages:false});
      writes++;signal=init.signal!;
      return new Response(new ReadableStream({start(){}}));
    };
    const operation=withPrivateGitHub(config,token,fetcher,async client=>{
      await new Promise(resolve=>setTimeout(resolve,80000));
      return (await client.request(client.contentURL(config.path),{
        method:'PUT',headers:client.headers,body:'invented-content',
      })).json();
    });
    const failure=expect(operation).rejects.toBeInstanceOf(GitHubTimeoutError);
    await vi.advanceTimersByTimeAsync(169999);
    expect(signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);await failure;
    expect(signal?.aborted).toBe(true);expect(writes).toBe(1);
  });
  it('allows a progressing response body beyond the original deadline without another write',async()=>{
      vi.useFakeTimers();
      let writes=0;
      const fetcher:typeof fetch=async(_input,init)=>{
        if(init?.method!=='PUT')return Response.json({private:true,has_pages:false});
        writes++;
        return new Response(new ReadableStream<Uint8Array>({
          start(controller){
            const chunks=['{"content":','{"sha":','"saved"','}}'];
            chunks.forEach((chunk,index)=>setTimeout(()=>{
              controller.enqueue(new TextEncoder().encode(chunk));
              if(index===chunks.length-1)controller.close();
            },45000*(index+1)));
          },
        }));
      };
      const operation=withPrivateGitHub(config,token,fetcher,async client=>
        (await client.request(client.contentURL(config.path),{method:'PUT',headers:client.headers,body:'invented'})).json());
      const result=operation.then(value=>({value}),error=>({error}));
      await vi.advanceTimersByTimeAsync(180000);
      expect(await result).toEqual({value:{content:{sha:'saved'}}});
      expect(writes).toBe(1);
      expect(vi.getTimerCount()).toBe(0);
    });
    it('still rejects a response body that stops progressing and does not retry its write',async()=>{
      vi.useFakeTimers();
      let writes=0;
      const fetcher:typeof fetch=async(_input,init)=>{
        if(init?.method!=='PUT')return Response.json({private:true,has_pages:false});
        writes++;
        return new Response(new ReadableStream<Uint8Array>({
          start(controller){controller.enqueue(new TextEncoder().encode('{"content":'));},
        }));
      };
      const operation=withPrivateGitHub(config,token,fetcher,async client=>
        (await client.request(client.contentURL(config.path),{method:'PUT',headers:client.headers,body:'invented'})).json());
      const failed=expect(operation).rejects.toBeInstanceOf(GitHubTimeoutError);
      await vi.advanceTimersByTimeAsync(90000);await failed;
      expect(writes).toBe(1);
    });
  it('does not restart an expired deadline when an abort-ignoring request resolves late',async()=>{
    vi.useFakeTimers();
    let release!:(response:Response)=>void,writes=0;
    const fetcher:typeof fetch=async(_input,init)=>{
      if(init?.method==='PUT')writes++;
      return new Promise(resolve=>{release=resolve;});
    };
    const operation=withPrivateGitHub(config,token,fetcher,client=>client.request(client.contentURL(config.path),{
      method:'PUT',headers:client.headers,body:'invented-content',
    }));
    const failure=expect(operation).rejects.toBeInstanceOf(GitHubTimeoutError);
    await vi.advanceTimersByTimeAsync(30000);await failure;
    release(Response.json({private:true,has_pages:false}));
    await vi.advanceTimersByTimeAsync(0);
    expect(writes).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('normalizes fetch abort races into a retained-connection timeout, then permits a new request with the same token',async()=>{
    vi.useFakeTimers();
    const stalled:typeof fetch=async(_input,init)=>new Promise((_resolve,reject)=>{
      init!.signal!.addEventListener('abort',()=>reject(new DOMException('Invented fetch aborted','AbortError')),{once:true});
    });
    const operation=withPrivateGitHub(config,token,stalled,async()=>undefined);
    const failure=expect(operation).rejects.toBeInstanceOf(GitHubTimeoutError);
    await vi.advanceTimersByTimeAsync(30000);await failure;
    await expect(operation).rejects.toThrow('Private GitHub request timed out. Local edits are retained.');
    const recovered:typeof fetch=async(_input,init)=>{
      expect(new Headers(init?.headers).get('Authorization')).toBe(`Bearer ${token}`);
      return Response.json({private:true,has_pages:false});
    };
    await expect(withPrivateGitHub(config,token,recovered,async()=>true)).resolves.toBe(true);
  });
  it('does not send a late upload after a timed-out operation resumes its asynchronous work',async()=>{
    vi.useFakeTimers();
    let writes=0;
    const fetcher:typeof fetch=async(_input,init)=>{
      if(init?.method==='PUT')writes++;
      return Response.json({private:true,has_pages:false});
    };
    const failed=expect(withPrivateGitHub(config,token,fetcher,async client=>{
      await new Promise(resolve=>setTimeout(resolve,95000));
      return client.request(client.contentURL(config.path),{method:'PUT',headers:client.headers,body:'invented-content'});
    })).rejects.toBeInstanceOf(GitHubTimeoutError);
    await vi.advanceTimersByTimeAsync(90000);await failed;
    await vi.advanceTimersByTimeAsync(5000);expect(writes).toBe(0);
  });
});
