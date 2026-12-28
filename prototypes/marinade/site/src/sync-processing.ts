import {syncCodec,type DraftLogCodecRequest,type SyncCodecRequest,type SyncCodecMessage} from './sync-codec';
import {reviewDraftLogGroup,type PreparedDraftLogGroupData} from './draft-logging';
import type {NutritionTarget} from './food-capture';
import type {Workbook} from './model';

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
function validDraftPreparation(value:unknown):boolean{
  if(!record(value)||'sourceBook'in value||!Number.isSafeInteger(value.sourceRevision)||!Array.isArray(value.issues)||!Array.isArray(value.alreadyLogged))return false;
  const logged=(item:unknown)=>{
    if(!record(item)||typeof item.id!=='string'||typeof item.name!=='string'||!record(item.receipt)||!Number.isSafeInteger(item.receipt.date)||!record(item.receipt.target))return false;
    const target=item.receipt.target;return['sheet','table','row'].every(field=>typeof target[field]==='string'&&!!target[field]);
  };
  if(!value.issues.every((item:unknown)=>record(item)&&typeof item.id==='string'&&typeof item.name==='string'&&typeof item.message==='string')||!value.alreadyLogged.every(logged))return false;
  if(value.kind==='nothing-to-log')return!('book'in value)&&!('logged'in value);
  return value.kind==='prepared'&&record(value.book)&&typeof value.book.id==='string'&&typeof value.book.schema==='number'&&[1,2,3].includes(value.book.schema)&&Number.isSafeInteger(value.book.revision)
    &&Array.isArray(value.book.sheets)&&Array.isArray(value.book.tables)&&Array.isArray(value.book.names)&&Array.isArray(value.logged)&&value.logged.length>0&&value.logged.every(logged);
}

export async function prepareDraftLogWithWorker(book:Workbook,ids:readonly string[],scope:{date:number;target:NutritionTarget}):Promise<PreparedDraftLogGroupData>{
  const {ready,...review}=reviewDraftLogGroup(book,ids,scope);
  if(!ready.length)return{...review,kind:'nothing-to-log'};
  return runSyncCodec({kind:'draft-log-prepare',book,ids:[...ids],scope:{date:scope.date,target:{...scope.target}}});
}

const afterPaint=(done:()=>void)=>{
  if(typeof document==='undefined'||document.visibilityState!=='visible'){setTimeout(done,0);return;}
  let completed=false,frame=0;
  const finish=()=>{if(completed)return;completed=true;clearTimeout(timer);cancelAnimationFrame(frame);done();};
  const timer=setTimeout(finish,50);
  frame=requestAnimationFrame(()=>setTimeout(finish,0));
};
export function runSyncCodec(request:DraftLogCodecRequest,options?:{snapshots?:boolean}):Promise<PreparedDraftLogGroupData>;
export function runSyncCodec(request:SyncCodecRequest,options?:{snapshots?:boolean}):Promise<unknown>;
export function runSyncCodec(request:SyncCodecRequest,options?:{snapshots?:boolean}):Promise<unknown>{
  if(typeof Worker==='undefined')return Promise.resolve().then(()=>syncCodec(request));
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./sync-codec-worker.ts',import.meta.url),{type:'module'});
    let finished=false;
    const finish=()=>{if(finished)return;finished=true;clearTimeout(timer);worker.terminate();};
    const timer=setTimeout(()=>{finish();reject(Error('Workbook processing timed out. Local edits retained.'));},90000);
    worker.onmessage=event=>{
      if(finished)return;
      try{
        const result:unknown=event.data;
        if(!record(result)||Object.prototype.hasOwnProperty.call(result,'value')===Object.prototype.hasOwnProperty.call(result,'error'))throw Error('Workbook processing returned an invalid response. Local edits retained.');
        if('error'in result){
          if(typeof result.error!=='string'||!result.error)throw Error('Workbook processing returned an invalid error. Local edits retained.');
          throw Error(result.error);
        }
        if(request.kind==='draft-log-prepare'&&!validDraftPreparation(result.value))throw Error('Workbook processing returned invalid Draft preparation. Local edits retained.');
        finish();afterPaint(()=>resolve(result.value));
      }catch(error){finish();reject(error);}
    };
    worker.onerror=event=>{if(finished)return;finish();reject(Error(`Workbook processing failed: ${event.message}`));};
    worker.onmessageerror=()=>{if(finished)return;finish();reject(Error('Workbook processing returned unreadable data. Local edits retained.'));};
    const post=(message:SyncCodecMessage)=>worker.postMessage(message);
    if(options?.snapshots&&(request.kind==='merge'||request.kind==='equal'||request.kind==='history'||request.kind==='nutrition')){
      // These callers own immutable snapshots, so large books can yield separately.
      const send=async()=>{
        post({kind:'start',operation:request.kind});
        for(const [field,value]of Object.entries(request)){
          if(field==='kind')continue;
          await new Promise<void>(afterPaint);if(finished)return;
          post({kind:'part',field,value});
        }
        post({kind:'run'});
      };
      void send().catch(error=>{finish();reject(error);});
    }else{
      try{post({kind:'complete',request});}
      catch(error){finish();reject(error);}
    }
  });
}
