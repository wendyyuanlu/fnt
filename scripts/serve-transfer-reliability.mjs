import {createServer} from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {build} from 'vite';
const root=path.resolve(import.meta.dirname,'..');
const fixtureBuild=await build({configFile:false,publicDir:false,logLevel:'silent',build:{write:false,target:'es2022',lib:{entry:path.join(root,'tests','browser','github-backup-fixture-entry.ts'),formats:['es']}}});
const outputs=(Array.isArray(fixtureBuild)?fixtureBuild:[fixtureBuild]).flatMap(result=>result.output);
const fixtureEntry=outputs.find(output=>output.type==='chunk'&&output.isEntry);
if(!fixtureEntry)throw Error('Synthetic transfer fixture did not compile.');
const docs=process.env.FNT_TRANSFER_BUILD?path.resolve(process.env.FNT_TRANSFER_BUILD):path.join(root,'dist');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'};
createServer((request,response)=>{
  const pathname=new URL(request.url,'http://127.0.0.1:58565').pathname,fixture=pathname==='/tests/browser/github-backup-fixture-entry.ts';
  if(pathname==='/__fixture'){response.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Backup acceptance</title>');return;}
  const name=pathname.replace(/^\/fnt\//,'/').replace(/^\//,'')||'index.html';
  if(name.split('/').includes('..')||name.includes('testing-workbook.json')){response.writeHead(404).end();return;}
  const builtFixture=fixture?fixtureEntry:outputs.find(output=>output.fileName===name);
  if(builtFixture){response.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'}).end(builtFixture.type==='chunk'?builtFixture.code:builtFixture.source);return;}
  const file=path.join(docs,name);
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){response.writeHead(404).end();return;}
  response.writeHead(200,{'Content-Type':fixture?'text/javascript':types[path.extname(file)]??'application/octet-stream','Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(response);
}).listen(58565,'127.0.0.1',()=>console.log('Compiled backup acceptance ready58565'));
