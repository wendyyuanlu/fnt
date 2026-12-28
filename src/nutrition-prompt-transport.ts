const WAIT='This prompt is incomplete. Don\'t generate anything until I say "generate response".';
const FINAL='All parts are complete. Reassemble the source text in order, then follow the complete prompt.\n\ngenerate response';
const PROTOCOL='I will send one request in numbered parts. Join only the source text inside each outer text fence, in order, without inserting characters. JSON can continue across parts. A replacement supersedes the incomplete attempt at that part and every later part. Wait for the final separate "generate response" command.';
const normalized=(text:string)=>text.replace(/\r\n?/g,'\n');
export interface NutritionPromptPart{kind:'Instructions'|'Data';payload:string;replacement:boolean}
export function nutritionPromptDataStart(prompt:string,batch:string):number{
  const lf=`\n\n## Current batch\nBatch ID: ${batch}\n\n`,lfStart=prompt.indexOf(lf),marker=lfStart>=0?lf:lf.replace(/\n/g,'\r\n'),start=lfStart>=0?lfStart:prompt.indexOf(marker);
  const match=start<0?undefined:/\r?\n\r?\n### [^\r\n]+\r?\n```json\r?\n/.exec(prompt.slice(start+marker.length));
  if(!match)throw Error('This prompt has no tracked JSON data to split. Generate a text nutrition prompt first.');
  return start+marker.length+match.index;
}
export class NutritionPromptTransport{
  readonly fence:string;
  parts:NutritionPromptPart[]=[];
  constructor(readonly original:string,readonly dataStart:number){
    if(!original||!Number.isInteger(dataStart)||dataStart<=0||dataStart>=original.length)throw Error('The generated prompt needs an explicit instructions/data boundary.');
    this.fence='`'.repeat([...original.matchAll(/`+/g)].reduce((longest,match)=>Math.max(longest,match[0].length+1),4));
  }
  split():void{
    if(this.parts.length)return;
    this.parts=[{kind:'Instructions',payload:this.original.slice(0,this.dataStart),replacement:false},
      {kind:'Data',payload:this.original.slice(this.dataStart),replacement:false}];
    this.verify();
  }
  text(index:number,parts:readonly NutritionPromptPart[]=this.parts):string{
    const part=parts[index];if(!part)throw Error('Choose a current prompt part.');
    return this.partText(index,part,index===parts.length-1);
  }
  private partText(index:number,part:NutritionPromptPart,final:boolean):string{
    const header=`Prompt part ${index+1} - ${part.kind}${part.replacement?' (replacement)':''}\n`+
      (part.replacement?`Discard the incomplete attempt at part ${index+1} and all later parts. Use these replacement parts instead.\n`:'')+
      (index===0?`${PROTOCOL}\n`:'');
    return `${header}\n${this.fence}text\n${part.payload}\n${this.fence}\n\n${final?FINAL:WAIT}`;
  }
  recover(index:number,pasted:string):{firstChanged:number;count:number;observedLength:number}{
    const prefix=normalized(pasted);
    if(!prefix.trim())throw Error('Paste the text that Gemini kept.');
    const hadParts=this.parts.length>0,selected=hadParts?this.parts[index]:undefined;
    const currentText=normalized(hadParts?this.text(index):this.original),payload=selected?normalized(selected.payload):undefined;
    if(!currentText.startsWith(prefix)&&!payload?.startsWith(prefix))throw Error('This text does not match the selected current part. Choose the correct part and paste its cut-off text again.');
    if(prefix===currentText||prefix===payload)throw Error('This is the complete text, not a cut-off prefix.');
    const initial:NutritionPromptPart[]=hadParts?this.parts:[
      {kind:'Instructions',payload:this.original.slice(0,this.dataStart),replacement:false},
      {kind:'Data',payload:this.original.slice(this.dataStart),replacement:false}];
    const start=hadParts?index:0;
    if(!Number.isInteger(start)||start<0||start>=initial.length)throw Error('Choose a current prompt part.');
    const segments:Pick<NutritionPromptPart,'kind'|'payload'>[]=[];
    for(const part of initial.slice(start)){
      const previous=segments.at(-1);
      if(previous?.kind===part.kind)previous.payload+=part.payload;
      else segments.push({kind:part.kind,payload:part.payload});
    }
    const next=initial.slice(0,start),budget=prefix.length;
    for(const segment of segments){
      let remaining=segment.payload;
      while(remaining){
        const position=next.length,probe:NutritionPromptPart={kind:segment.kind,payload:'',replacement:position===start};
        const overhead=Math.max(this.partText(position,probe,true).length,this.partText(position,probe,false).length);
        const capacity=budget-overhead;
        if(capacity<2)throw Error('This cut-off is too short to fit the continuation instructions. Paste a longer prefix; the current parts were kept unchanged.');
        let end=Math.min(capacity,remaining.length);
        if(end<remaining.length){
          const line=remaining.lastIndexOf('\n',end-1);if(line>=Math.floor(end*.6))end=line+1;
          const last=remaining.charCodeAt(end-1),following=remaining.charCodeAt(end);
          if(last>=0xd800&&last<=0xdbff&&following>=0xdc00&&following<=0xdfff)end--;
        }
        if(end<1)throw Error('The cut-off cannot safely hold a source character.');
        next.push({...probe,payload:remaining.slice(0,end)});remaining=remaining.slice(end);
      }
    }
    for(let position=start;position<next.length;position++)if(this.text(position,next).length>budget)throw Error('The replacement would exceed the observed paste length. The current parts were kept unchanged.');
    if(next.map(part=>part.payload).join('')!==this.original)throw Error('Prompt text preservation failed; no replacement was accepted.');
    this.parts=next;this.verify();
    return{firstChanged:start+1,count:next.length,observedLength:budget};
  }
  verify():void{
    if(this.parts.map(part=>part.payload).join('')!==this.original)throw Error('The prompt source text changed.');
    for(let index=0;index<this.parts.length;index++)if(this.text(index).endsWith('\ngenerate response')!==(index===this.parts.length-1))throw Error('The generation command must appear only at the end of the final part.');
  }
}
