import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {dirname,extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'dist-recovery');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.png':'image/png'};
const policy="default-src 'self' blob: data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' blob: data:; worker-src 'self' blob:; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";
await stat(resolve(root,'recovery-review.html'));
const server=createServer(async(request,response)=>{
  response.setHeader('Cache-Control','no-store');
  response.setHeader('X-Content-Type-Options','nosniff');
  response.setHeader('Content-Security-Policy',policy);
  if(!['GET','HEAD'].includes(request.method??'')){response.writeHead(405);response.end('Read-only prototype server.');return;}
  try{
    const url=new URL(request.url??'/','http://127.0.0.1');
    let path=decodeURIComponent(url.pathname);if(path==='/')path='/recovery-review.html';
    const file=resolve(root,'.'+path);
    if(!file.startsWith(root+sep)){response.writeHead(403);response.end('Outside prototype build.');return;}
    const contents=await readFile(file);
    response.setHeader('Content-Type',mime[extname(file)]??'application/octet-stream');
    response.writeHead(200);response.end(request.method==='HEAD'?undefined:contents);
  }catch(error){
    const code=error&&typeof error==='object'&&'code' in error?error.code:'';
    if(code==='ENOENT'||code==='EISDIR'){response.writeHead(404);response.end('Prototype file not found.');}
    else{console.error('Prototype request failed:',error);response.writeHead(400);response.end('Prototype request failed.');}
  }
});
let port=Number(process.argv[2]??5294);
if(!Number.isSafeInteger(port)||port<1024||port>65535)throw Error('Use an unprivileged loopback port between 1024 and 65535.');
server.on('error',error=>{
  if(error.code==='EADDRINUSE'&&port<65535){port++;server.listen(port,'127.0.0.1');}
  else{console.error(error);process.exitCode=1;}
});
server.on('listening',()=>{
  console.log(`Fnt recovery prototype: http://127.0.0.1:${port}/recovery-review.html`);
  console.log('Synthetic data only. No live GitHub, sign-in or sync. Keep this window open; Ctrl+C stops it.');
});
server.listen(port,'127.0.0.1');
