import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFile,readdir,stat} from 'node:fs/promises';
import {dirname,extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const buildName=process.argv[3]??'dist-recovery-improvements';
if(!['dist-recovery-improvements','dist-recovery-before-desktop'].includes(buildName))throw Error('Use an isolated Recovery improvement build.');
const build=resolve(repo,buildName),log=resolve(repo,'prototypes/recovery-log'),canonical=resolve(repo,'tests/browser/review-ui');
const liveFile=process.env.FNT_REVIEW_LIVE;
if(!liveFile)throw Error('Set FNT_REVIEW_LIVE to the approved existing review-live.js bootstrap.');
const port=Number(process.argv[2]??5316);
if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('Use an unprivileged loopback port.');
await Promise.all([stat(resolve(build,'recovery-review.html')),stat(liveFile)]);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.patch':'text/plain; charset=utf-8'};
const policy="default-src 'self' blob: data:; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' blob: data:; frame-src 'self'; worker-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'";
async function fingerprints(){
  const assets=(await readdir(resolve(build,'assets'))).filter(name=>/\.(js|css)$/.test(name)).sort();
  const files=[resolve(build,'recovery-log.html'),...assets.map(name=>resolve(build,'assets',name)),resolve(canonical,'index.js'),resolve(canonical,'review-ui.css'),liveFile];
  const code=createHash('sha256');
  for(const file of files)code.update(await readFile(file));
  const data=createHash('sha256');
  for(const file of ['timeline.json','evidence-manifest.json'])data.update(await readFile(resolve(log,file)));
  return {version:1,revision:code.digest('hex'),dataRevision:data.digest('hex')};
}
const server=createServer(async(request,response)=>{
  response.setHeader('Cache-Control','no-store');
  response.setHeader('X-Content-Type-Options','nosniff');
  response.setHeader('Content-Security-Policy',policy);
  if(!['GET','HEAD'].includes(request.method??'')){response.writeHead(405);response.end('Read-only Recovery review.');return;}
  try{
    const url=new URL(request.url??'/','http://127.0.0.1');
    const path=decodeURIComponent(url.pathname);
    if(path==='/review-revision.json'){
      if(url.searchParams.get('document')!=='recovery-log'){response.writeHead(404);response.end('Unknown review document.');return;}
      response.setHeader('Content-Type',mime['.json']);response.end(JSON.stringify(await fingerprints()));return;
    }
    let file;
    if(path==='/review-live.js')file=liveFile;
    else if(path==='/review-ui/index.js')file=resolve(canonical,'index.js');
    else if(path==='/review-ui/review-ui.css')file=resolve(canonical,'review-ui.css');
    else if(path==='/recovery-log.json')file=resolve(log,'timeline.json');
    else if(path==='/recovery-log-manifest.json')file=resolve(log,'evidence-manifest.json');
    else if(/^\/recovery-log-evidence\/[a-zA-Z0-9._-]+\.(png|patch|json)$/.test(path))file=resolve(log,'evidence',path.slice('/recovery-log-evidence/'.length));
    else{
      file=resolve(build,'.'+(path==='/'?'/recovery-review.html':path));
      if(!file.startsWith(build+sep)){response.writeHead(403);response.end('Outside isolated build.');return;}
    }
    let contents=await readFile(file);
    if(file===resolve(build,'recovery-log.html')){
      const current=await fingerprints();
      contents=Buffer.from(contents.toString().replace('data-review-revision=""',`data-review-revision="${current.revision}"`).replace('data-review-data=""',`data-review-data="${current.dataRevision}"`));
    }
    response.setHeader('Content-Type',mime[extname(file)]??'application/octet-stream');
    response.writeHead(200);response.end(request.method==='HEAD'?undefined:contents);
  }catch(error){
    if(error?.code==='ENOENT'||error?.code==='EISDIR'){response.writeHead(404);response.end('Recovery review file not found.');}
    else{console.error('Recovery review request failed:',error);response.writeHead(500);response.end('Recovery review request failed.');}
  }
});
server.on('error',error=>{console.error('Recovery review server failed:',error);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.log(`Isolated Recovery review: http://127.0.0.1:${port}/recovery-review.html\nActual-change log: http://127.0.0.1:${port}/recovery-log.html`));
