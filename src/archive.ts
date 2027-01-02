import { Gzip, gzipSync, Inflate, gunzipSync, strFromU8, strToU8 } from 'fflate';
import type { Ast } from './formula';
import type {Sheet,Workbook} from './model';

export function narrowArchiveJSON(text:string):string{
  const escaped=text.replace(/[\u0080-\uffff]/g,char=>'\\u'+char.charCodeAt(0).toString(16).padStart(4,'0'));
  return escaped===text?text:strFromU8(strToU8(escaped),true);
}

export class ArchiveEncoder {
  private templates:Ast[]=[];
  private ids=new Map<Ast,number>();
  private signatures=new Map<string,number>();
  private formulaReference(ast:Ast):{$ast:number}{
    let index=this.ids.get(ast);
    if(index===undefined){
      const signature=JSON.stringify(ast);index=this.signatures.get(signature);
      if(index===undefined){index=this.templates.length;this.templates.push(ast);this.signatures.set(signature,index);}
      this.ids.set(ast,index);
    }
    return{$ast:index};
  }
  stringify(value:unknown):string {
    return JSON.stringify(value,(key,v:unknown)=>{
      if(key!=='formula'||!v||typeof v!=='object')return v;
      return this.formulaReference(v as Ast);
    });
  }
  *jsonParts(value:unknown):Generator<string>{
    const encoder=this,parents=new WeakSet<object>();
    const prepare=(value:unknown,key:string):unknown=>{
      if(value&&typeof value==='object'){
        const toJSON=Reflect.get(value,'toJSON');
        if(typeof toJSON==='function')value=Reflect.apply(toJSON,value,[key]);
      }
      return key==='formula'&&value&&typeof value==='object'?encoder.formulaReference(value as Ast):value;
    };
    const omitted=(value:unknown)=>value===undefined||typeof value==='function'||typeof value==='symbol';
    const write=function*(value:unknown):Generator<string>{
      if(!value||typeof value!=='object'){yield narrowArchiveJSON(JSON.stringify(value));return;}
      if(value instanceof Number){yield JSON.stringify(Number(value));return;}
      if(value instanceof String){yield narrowArchiveJSON(JSON.stringify(String(value)));return;}
      if(value instanceof Boolean){yield JSON.stringify(Boolean.prototype.valueOf.call(value));return;}
      if(Object.getPrototypeOf(value)===BigInt.prototype)throw new TypeError('Do not know how to serialize a BigInt');
      if(parents.has(value))throw new TypeError('Converting circular structure to JSON');
      parents.add(value);
      try{
        if(Array.isArray(value)){
          yield'[';
          for(let index=0;index<value.length;index++){
            if(index)yield',';
            const child=prepare(value[index],String(index));
            yield*write(omitted(child)?null:child);
          }
          yield']';
        }else{
          yield'{';let first=true;
          for(const key of Object.keys(value)){
            const child=prepare(Reflect.get(value,key),key);
            if(omitted(child))continue;
            if(!first)yield',';first=false;
            yield narrowArchiveJSON(JSON.stringify(key));yield':';yield*write(child);
          }
          yield'}';
        }
      }finally{parents.delete(value);}
    };
    const prepared=prepare(value,'');
    if(!omitted(prepared))yield*write(prepared);
  }
  *bookParts(book:Workbook):Generator<string>{
    const encoder=this;
    const value=function*(value:unknown){yield narrowArchiveJSON(encoder.stringify(value));};
    const object=function*(source:object,write:(key:string,value:unknown)=>Generator<string>):Generator<string>{
      yield'{';let first=true;
      for(const key of Object.keys(source)){
        const child=Reflect.get(source,key);
        if(child===undefined)continue;
        if(!first)yield',';first=false;
        yield narrowArchiveJSON(JSON.stringify(key));yield':';yield*write(key,child);
      }
      yield'}';
    };
    const sheets=function*(sheets:Sheet[]):Generator<string>{
      yield'[';
      for(let index=0;index<sheets.length;index++){
        if(index)yield',';
        const sheet=sheets[index];
        yield*object(sheet,(key,child)=>key==='cells'?object(sheet.cells,(_key,cell)=>value(cell)):value(child));
      }
      yield']';
    };
    yield*object(book,(key,child)=>{
      if(key==='sheets')return sheets(book.sheets);
      if(key==='dropdownData'&&book.dropdownData)return object(book.dropdownData,(key,child)=>key==='sheets'?sheets(book.dropdownData!.sheets):value(child));
      if(key==='foodCapture')return this.jsonParts(child);
      return value(child);
    });
  }
  *stateParts(state:{book:Workbook}):Generator<string>{
    yield'{';let first=true;
    for(const key of Object.keys(state)){
      const value=Reflect.get(state,key);
      if(value===undefined)continue;
      if(!first)yield',';first=false;
      yield JSON.stringify(key);yield':';
      if(key==='book')yield*this.bookParts(state.book);
      else yield narrowArchiveJSON(this.stringify(value));
    }
    yield'}';
  }
  partsBlob(parts:Iterable<string>):Blob{
    const blobs:BlobPart[]=[];
    let pending:string[]=[],length=0;
    const flush=()=>{if(length){blobs.push(new Blob([pending.join('')]));pending=[];length=0;}};
    for(const source of parts){
      const part=narrowArchiveJSON(source);
      for(let offset=0;offset<part.length;){
        const count=Math.min(32768-length,part.length-offset);
        pending.push(part.slice(offset,offset+count));length+=count;offset+=count;
        if(length===32768)flush();
      }
    }
    flush();
    return new Blob(blobs,{type:'application/json'});
  }
  header():string{return`{"format":"fnt-packed-v1","asts":${narrowArchiveJSON(JSON.stringify(this.templates))},"data":`;}
  finish(body:string):string{return`${this.header()}${body}}`;}
  finishBlob(parts:BlobPart[],header=this.header()):Blob{return new Blob([header,...parts,'}'],{type:'application/json'});}
  compress(parts:Iterable<string>):string{
    const output:Uint8Array[]=[];
    const stream=new Gzip(bytes=>output.push(bytes));
    let pending:string[]=[],length=0;
    const flush=()=>{if(length){stream.push(strToU8(pending.join('')),false);pending=[];length=0;}};
    const write=(part:string)=>{
      part=narrowArchiveJSON(part);
      for(let offset=0;offset<part.length;){
        const count=Math.min(32768-length,part.length-offset);
        pending.push(part.slice(offset,offset+count));length+=count;offset+=count;
        if(length===32768)flush();
      }
    };
    write('{"format":"fnt-packed-v1","data":');
    for(const part of parts)write(part);
    write(',"asts":'+narrowArchiveJSON(JSON.stringify(this.templates))+'}');
    flush();
    stream.push(new Uint8Array(),true);
    const bytes=new Uint8Array(output.reduce((length,part)=>length+part.length,0));
    let offset=0;for(const part of output){bytes.set(part,offset);offset+=part.length;}
    return bytes64(bytes);
  }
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
function gzipBody(compressed:Uint8Array):Uint8Array{
  if(compressed.length<18||compressed[0]!==31||compressed[1]!==139||compressed[2]!==8)throw Error('Invalid gzip data.');
  const flags=compressed[3];let start=10;
  if(flags&4){
    if(compressed.length<12)throw Error('Invalid gzip data.');
    start+=2+compressed[10]+(compressed[11]<<8);
  }
  for(const flag of [8,16]){
    if(flags&flag){
      while(start<compressed.length&&compressed[start]!==0)start++;
      start++;
    }
  }
  if(flags&2)start+=2;
  const end=compressed.length-8;
  if(start>end)throw Error('Invalid gzip data.');
  return compressed.subarray(start,end);
}
export function decompressArchive(value:string):unknown{
  const compressed=unbase64(value);
  if(typeof TextDecoder==='undefined')return parseArchive(strFromU8(gunzipSync(compressed)));
  const data=gzipBody(compressed);
  const size=new DataView(compressed.buffer,compressed.byteOffset+compressed.length-4,4).getUint32(0,true);
  const decoder=new TextDecoder(),parts:string[]=[];
  let trailingBackslashes=0,decodedLength=0;
  // Keep large JSON strings narrow without changing Unicode keys or values.
  const narrow=(text:string)=>{
    const result=text.replace(/[\u0080-\uffff]/g,(char,offset:number)=>{
      let start=offset;while(start>0&&text[start-1]==='\\')start--;
      if((offset-start+(start===0?trailingBackslashes:0))%2)throw new SyntaxError('Invalid escaped character in archive JSON.');
      return'\\u'+char.charCodeAt(0).toString(16).padStart(4,'0');
    });
    let last=text.length;while(last>0&&text[last-1]==='\\')last--;
    trailingBackslashes=text.length-last+(last===0?trailingBackslashes:0);
    return result===text?text:strFromU8(strToU8(result),true);
  };
  const stream=new Inflate((bytes,final)=>{
    decodedLength+=bytes.length;
    if(decodedLength>size)throw Error('Invalid gzip length.');
    parts.push(narrow(decoder.decode(bytes,{stream:!final})));
  });
  // Gunzip decodes permissively before final validation; raw Inflate stays strict.
  for(let offset=0;offset<data.length;offset+=16384){
    stream.push(data.subarray(offset,offset+16384),offset+16384>=data.length);
  }
  if(!data.length)stream.push(data,true);
  const text=parts.join('');parts.length=0;
  return parseArchive(text);
}
