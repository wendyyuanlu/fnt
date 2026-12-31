import { gzipSync, gunzipSync, strFromU8, strToU8 } from 'fflate';
import type { Ast } from './formula';

export class ArchiveEncoder {
  private templates:Ast[]=[];
  private ids=new Map<Ast,number>();
  private signatures=new Map<string,number>();
  stringify(value:unknown):string {
    return JSON.stringify(value,(key,v:unknown)=>{
      if(key!=='formula'||!v||typeof v!=='object')return v;
      const ast=v as Ast;let index=this.ids.get(ast);
      if(index===undefined){
        const signature=JSON.stringify(ast);index=this.signatures.get(signature);
        if(index===undefined){index=this.templates.length;this.templates.push(ast);this.signatures.set(signature,index);}
        this.ids.set(ast,index);
      }
      return{$ast:index};
    });
  }
  private header():string{return`{"format":"fnt-packed-v1","asts":${JSON.stringify(this.templates)},"data":`;}
  finish(body:string):string{return`${this.header()}${body}}`;}
  finishBlob(parts:BlobPart[]):Blob{return new Blob([this.header(),...parts,'}'],{type:'application/json'});}
}
export function stringifyArchive(value:unknown):string {
  const encoder=new ArchiveEncoder(),body=encoder.stringify(value);
  return encoder.finish(body);
}
export function parseArchive(source:string,decodeCompressed:(payload:string)=>unknown=decompressArchive):unknown {
  const parsed=JSON.parse(source);
  if(parsed?.format==='fnt-compressed-v1'){
    if(typeof parsed.payload!=='string')throw Error('Invalid compressed archive.');
    return decodeCompressed(parsed.payload);
  }
  if(parsed?.format!=='fnt-packed-v1')return parsed;
  if(!Array.isArray(parsed.asts)||!('data'in parsed))throw Error('Invalid formula archive.');
  const restore=(value:unknown):unknown=>{
    if(Array.isArray(value)){for(let i=0;i<value.length;i++)value[i]=restore(value[i]);return value;}
    if(value&&typeof value==='object'){
      const object=value as Record<string,unknown>;
      if('$ast'in object){
        if(Object.keys(object).length!==1||!Number.isInteger(object.$ast)||Number(object.$ast)<0||Number(object.$ast)>=parsed.asts.length)throw Error('Missing archived formula.');
        return parsed.asts[Number(object.$ast)];
      }
      for(const key of Object.keys(object))object[key]=restore(object[key]);
      return object;
    }
    return value;
  };
  return restore(parsed.data);
}
export async function readArchive(source:string|Blob):Promise<unknown>{
  return parseArchive(typeof source==='string'?source:await source.text());
}
export function bytes64(bytes:Uint8Array):string {
  let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(binary);
}
export function unbase64(source:string):Uint8Array<ArrayBuffer>{
  const binary=atob(source.replace(/\s/g,'')),bytes=new Uint8Array(binary.length);
  for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
  return bytes;
}
export function compressArchive(value:unknown):string{return bytes64(gzipSync(strToU8(stringifyArchive(value))));}
export function decompressArchive(value:string):unknown{return parseArchive(strFromU8(gunzipSync(unbase64(value))));}
