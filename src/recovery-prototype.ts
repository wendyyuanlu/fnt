import './recovery-prototype.css';
import {allSheets,allTables,clone,duplicateSheet,key,setInput,uniqueName,type Workbook} from './model';
import {validateBook} from './storage';
import {navigationIcon,toolbarIcon} from './icons';
import {mountWorkbookComparison} from './sync-comparison';
import {mergeComparison} from './comparison-merge';
import {mountCommitPicker,mountUploadPicker} from './commit-picker';
import {reconcileRecoveryBooks} from './recovery-prototype-sync';
import type {ComparisonReview,ComparisonSource,ComparisonApplyRequest} from './comparison-host';
import {recoveryPresentation,recoveryDisplayText,recoveryTitle} from './recovery-prototype-safety';
import {backupFilename,createRecoveryDemo,historicalCopy,localCaptureTimestamp,makeCopy,mergeRecoveryPackage,retainedComparisonSource,scopeCounts,validateDemoCopy,type DemoCopy} from './recovery-prototype-fixtures';

type Dialog=(title:string,html:string,mount?:(dialog:HTMLDialogElement)=>void,preserve?:HTMLDialogElement)=>HTMLDialogElement;
interface Host {
  dialog:Dialog;
  current:()=>Workbook;
  replace:(book:Workbook,label:string)=>Promise<void>;
  save:()=>Promise<void>;
  idle:()=>boolean;
}
type Scenario='normal'|'missing'|'offline'|'error'|'oversize'|'stale';
type SaveDestination={kind:'native';handle:FileSystemFileHandle}|{kind:'browser'}|{kind:'cancelled'}|{kind:'error';message:string};
type SavePicker=(options:{suggestedName:string;startIn:'downloads';types:{description:string;accept:Record<string,string[]>}[]})=>Promise<FileSystemFileHandle>;
const isSavePicker=(value:unknown):value is SavePicker=>typeof value==='function';
interface DemoState {
  device:string;
  connected:boolean;
  sync:'paused'|'ready'|'conflict'|'disconnected'|'pending'|'syncing'|'offline'|'error';
  remember:boolean;
  lastBackup:string;
  scenario:Scenario;
  legacy:boolean;
  backups:DemoCopy[];
  history:DemoCopy[];
  reviews:{id:string;captured:string;stage:'draft'|'prepared'|'applied';review:ComparisonReview;sources:Record<string,DemoCopy>}[];
  currentPackage?:Pick<DemoCopy,'assets'|'missingPhotos'|'requiredPhotos'>;
  importedFixtures?:string[];
  syncedCopy?:DemoCopy;
  commits?:DemoCopy[];
  autoSync?:boolean;
  syncBase?:DemoCopy;
  pendingBook?:Workbook;
  syncError?:string;
  syncConflict?:{base:DemoCopy;local:DemoCopy;remote:DemoCopy};
}
interface CompareSession {left:DemoCopy;known:DemoCopy[];review?:ComparisonReview;sync?:boolean;sources?:Record<string,DemoCopy>;currentAtOpen?:Workbook;destinationRevision?:string;appliedProjection?:boolean;preparedDecision?:string;packageSourceIds?:{left?:string;right?:string};packageMerge?:{left:DemoCopy;right:DemoCopy;book:Workbook;selections:Record<string,'left'|'right'>}}
const storageKey='fnt-recovery-prototype-ui-v1';
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const shortTime=(value:string)=>{
  const offset=/([+-])(\d{2}):(\d{2})$/.exec(value);
  const minutes=offset?(Number(offset[2])*60+Number(offset[3]))*(offset[1]==='+'?1:-1):0;
  const captured=new Date(Date.parse(value)+minutes*60000);
  return captured.toLocaleString(undefined,{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'UTC'})+
    (offset?` UTC${offset[1]}${offset[2]}:${offset[3]}`:' UTC');
};
const btn=(id:string,label:string,kind='')=>`<button type="button" data-do="${id}" class="${kind}">${label}</button>`;
const badge=(label:string,kind='')=>`<span class="recovery-badge pill ${kind}">${esc(label)}</span>`;
const note=(text:string,kind='',role?:'alert'|'status')=>`<div class="recovery-note page-note ${kind}"${role?` role="${role}"`:''}>${text}</div>`;
const footer=(back:string,primary='',extra='')=>`<div class="recovery-footer">${btn('back',back,'recovery-back')}${extra}${primary}</div>`;
const tick=()=>new Promise<void>(resolve=>setTimeout(resolve,240));

export class RecoveryPrototype {
  private state:DemoState;
  private selected?:DemoCopy;
  private githubTab:'latest'|'commit'|'backup'='backup';
  private query='';
  private file?:DemoCopy;
  private fileName='';
  private captureTime=new Date();
  private preparedAssets:DemoCopy['assets']=[];
  private comparisonDispose?:()=>void;
  private intent:'sync'|'backup'|'recover'='backup';
  private recoverKind:'github'|'file'|'browser'='github';
  private backupCopy?:DemoCopy;
  private optionalDownload=false;
  private allowIncomplete=false;
  private uploadTime?:Date;
  private embedded=false;
  private fileError='';
  private applying=false;
  private activeSurface?:HTMLDialogElement;
  private preview?:{key:string;dialog:HTMLDialogElement};
  private recoverScroll=0;
  private backupDetailsOpen=false;
  private inlineHome?:HTMLDialogElement;
  private pickerDisposers:(()=>void)[]=[];
  private pinnedPicker=false;
  private syncJob?:Promise<void>;
  private syncEpoch=0;
  private incomingSync=false;
  private setupSource?:'device'|'remote';
  private remoteRevision?:string;

  constructor(private host:Host) {
    const saved=localStorage.getItem(storageKey);
    this.state=saved?JSON.parse(saved) as DemoState:{
      device:'pixel-chrome',connected:true,sync:'paused',remember:false,lastBackup:'2026-11-28T14:13:40-07:00',
      scenario:'normal',legacy:false,backups:[],history:[],reviews:[],
    };
    this.state.reviews=this.state.reviews.filter(review=>typeof review==='object'&&review!==null&&review.review&&review.sources);
    if(this.state.sync==='conflict'&&!this.state.syncConflict)this.state.sync='paused';
    this.remoteRevision=this.state.syncedCopy?.revision;
    document.querySelector<HTMLButtonElement>('[data-demo-hub]')!.onclick=()=>this.hub();
    if(recoveryPresentation)window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==window.parent||event.data?.type!=='recovery-review-control')return;
      if(event.data.command==='scenario'&&['normal','missing','offline','error','oversize','stale'].includes(event.data.value)){
        this.state.scenario=event.data.value as Scenario;this.save();this.hub();
      }else if(event.data.command==='reset')this.reset();
      else if(event.data.command==='fixture'){
        if(!document.querySelector('[data-do=fixture]'))this.filePicker('restore');
        document.querySelector<HTMLButtonElement>('[data-do=fixture]')!.click();
      }else if(event.data.command==='legacy'){
        this.state.legacy=event.data.value==='true';this.save();this.hub();
      }
    });
    window.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&this.comparisonDispose&&!this.activeSurface?.open){this.comparisonDispose();this.comparisonDispose=undefined;}
    });
  }
  private save():void {
    const saved=localStorage.getItem(storageKey),remote=saved?(JSON.parse(saved) as DemoState).syncedCopy:undefined;
    if(this.remoteRevision&&remote&&remote.revision!==this.remoteRevision)this.state.syncedCopy=clone(remote);
    localStorage.setItem(storageKey,JSON.stringify(this.state));this.remoteRevision=this.state.syncedCopy?.revision;
  }
  async initialize():Promise<void> {
    const {exportXlsx}=await import('./xlsx-export');
    const book=clone(this.host.current());
    const bytes=await exportXlsx({format:'fnt-backup',version:1,state:{book,version:1,pending:[],updated:new Date().toISOString()},originals:[]});
    let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
    this.preparedAssets=['ingredients-original-demo.xlsx','meals-original-demo.xlsx'].map(name=>({name,kind:'excel',data:btoa(binary)}));
    if(!this.state.currentPackage){
      const current=this.withAssets(makeCopy(book));
      this.state.currentPackage={assets:clone(current.assets),missingPhotos:[],requiredPhotos:6};
    }
    if(!this.state.backups.length)this.state.backups=[
      this.withAssets(makeCopy(book)),
      this.withAssets(makeCopy(book,{label:'Laptop - morning backup',device:'Laptop / Edge',captured:'2026-11-28T09:05:12-07:00',revision:'demo-c81f02a',path:'backups/laptop-edge_26-11-28_09-05-12.fnt.json'})),
    ];
    if(!this.state.history.length)this.state.history=[
      this.withAssets(makeCopy(book,{kind:'checkpoint',label:'Before Ingredients import',captured:'2026-11-28T13:52:10-07:00',revision:'local-demo-18',path:'This browser / recovery archive'})),
      makeCopy(book,{kind:'checkpoint',label:'Automatic local save',captured:'2026-11-28T12:15:00-07:00',revision:'local-demo-17',path:'This browser / tabs and records checkpoint',assets:[],missingPhotos:makeCopy(book).assets.map(a=>a.name),requiredPhotos:6,archive:false}),
    ];
    if(!this.state.syncedCopy)this.state.syncedCopy=this.withAssets(makeCopy(this.state.sync==='ready'?book:historicalCopy(book).book,{kind:'latest',archive:false,label:'Latest synced Fnt data',captured:'2026-11-28T14:02:18-07:00',revision:'demo-48bc19d',path:'main / fnt-data.json',assets:[],missingPhotos:['breakfast-demo.png','dinner-demo.png','oats-demo.png','yogurt-demo.png','salmon-demo.png','lentils-demo.png']}));
    if(!this.state.commits)this.state.commits=[
      historicalCopy(book),
      this.withAssets(makeCopy(book,{kind:'commit',archive:false,label:'After lunch - pinned commit',captured:'2026-11-27T13:05:00-07:00',revision:'demo-f09a772',path:'fnt-data.json @ demo-f09a772'})),
    ];
    this.save();
    if(this.state.autoSync&&this.state.sync!=='paused')this.localSaved(clone(book));
    if(new URLSearchParams(location.search).get('hub')!=='closed')this.hub();
  }
  private withAssets(copy:DemoCopy):DemoCopy {
    copy.assets.push(...clone(this.preparedAssets));return copy;
  }
  private current():DemoCopy {
    const copy=this.withAssets(makeCopy(this.host.current(),{kind:'device',label:'Current device - synthetic copy',device:this.state.device,captured:localCaptureTimestamp(),revision:`local-demo-${this.host.current().revision}`,path:'This browser / prototype-only storage'}));
    if(this.state.currentPackage)Object.assign(copy,clone(this.state.currentPackage));
    if(this.state.scenario==='missing'){
      const removed=copy.assets.findIndex(a=>a.kind==='photo'&&a.name==='salmon-demo.png');
      if(removed!==-1){copy.assets.splice(removed,1);copy.missingPhotos.push('salmon-demo.png');}
    }
    return copy;
  }
  private show(title:string,html:string,actions:Record<string,()=>void|Promise<void>>={},tag='PROPOSED EXPERIENCE',root=false,inlineTask?:'backup'|'recover'|'sync',preserve?:HTMLDialogElement):HTMLDialogElement {
    if(!preserve&&(root||inlineTask&&innerWidth>=900))return this.showInline(title,html,actions,tag,inlineTask??this.intent,root);
    const parent=preserve??(this.preview?.dialog.open?this.preview.dialog:undefined);
    this.activeSurface?.removeAttribute('data-recovery-active');
    if(parent)parent.inert=true;
    if(recoveryPresentation){
      const template=document.createElement('template');template.innerHTML=html;
      const texts=document.createTreeWalker(template.content,NodeFilter.SHOW_TEXT);
      while(texts.nextNode()){
        const node=texts.currentNode;if(!node.parentElement?.closest('code,output,select'))node.textContent=recoveryDisplayText(node.textContent??'');
      }
      html=template.innerHTML;
    }
    const kicker=recoveryPresentation?'':`<div class="recovery-kicker">${esc(tag)} ${badge('Synthetic demo','neutral')}</div>`;
    const d=this.host.dialog(recoveryDisplayText(title),`${kicker}${html}`,surface=>{
      surface.classList.add('recovery-dialog','full-page','page-ui','compact-controls');
      surface.dataset.recoveryActive='';this.activeSurface=surface;
      const heading=surface.querySelector<HTMLElement>('.dialog-heading')!;
      heading.classList.add('page-header');
      const content=document.createElement('main');content.className='recovery-page-content page-content page-form';
      while(heading.nextSibling)content.append(heading.nextSibling);
      const actionBar=content.querySelector<HTMLElement>(':scope > .recovery-footer');
      actionBar?.classList.add('page-actions','button-row');
      actionBar?.querySelector('.recovery-back')?.classList.add('page-back');
      content.querySelectorAll('.recovery-section').forEach(section=>section.classList.add('page-panel','page-panel-content'));
      content.querySelectorAll('.recovery-source-row').forEach(row=>{
        row.classList.add('source');row.querySelector(':scope > div')?.classList.add('source-description');
      });
      content.querySelectorAll('.recovery-history-row').forEach(row=>row.classList.add('page-panel','page-panel-content'));
      content.querySelectorAll('.recovery-preview-details').forEach(details=>{
        details.classList.add('source-details');details.querySelector('summary')?.insertAdjacentHTML('afterbegin',navigationIcon('next'));
      });
      surface.append(content);if(actionBar)surface.append(actionBar);
      if(root){
        actionBar?.querySelector('[data-do=back]')?.remove();
        if(actionBar&&!actionBar.children.length)actionBar.remove();
      }
      if(actions.back&&!root){
        const back=actionBar?.querySelector<HTMLButtonElement>('[data-do=back]');
        if(!actionBar||!back)throw Error('Recovery page is missing its original Back control.');
        const label=back.textContent?.trim()||'Back to previous screen';
        back.classList.add('icon-button');back.dataset.pageBack='';
        back.setAttribute('aria-label',label);back.title=label;back.innerHTML=toolbarIcon('previous');
        heading.prepend(back);
        if(!actionBar.children.length)actionBar.remove();
      }
      const close=heading.querySelector<HTMLButtonElement>('.close')!;
      close.classList.add('icon-button');close.setAttribute('aria-label','Return to app');close.title='Return to app';
      close.onclick=()=>{this.finishPreview();surface.close();};
      surface.querySelectorAll<HTMLButtonElement>('[data-do]').forEach(button=>button.onclick=()=>{
        const action=actions[button.dataset.do!];
        if(!action)throw Error(`Missing prototype action: ${button.dataset.do}`);
        void Promise.resolve(action()).catch(error=>this.failure(error instanceof Error?error.message:String(error),actions.back??(()=>this.hub())));
      });
      surface.addEventListener('cancel',event=>{
        if(event.defaultPrevented||event.target!==surface)return;
        if(root){event.preventDefault();close.click();}
        else if(actions.back){event.preventDefault();surface.querySelector<HTMLButtonElement>('[data-do=back]')?.click();}
      });
      const title=heading.querySelector<HTMLElement>('.dialog-title')!;
      title.tabIndex=-1;title.focus({preventScroll:true});
    },parent);
    return d;
  }
  private actionMap():string {
    const action=(id:string,label:string)=>`<button type="button" id="recovery-map-${id}" data-map="${id}">${label}</button>`;
    return `<div class="recovery-action-map" aria-label="Backup, recovery and sync actions">
      <section class="recovery-task-group source-actions" aria-labelledby="recovery-backup-heading"><h2 id="recovery-backup-heading">Back up</h2><div class="button-row source-actions" data-backup-map>${action('backup','Back up to GitHub')}${action('download','Download backup')}${action('upload','Upload existing file')}</div></section>
      <section class="recovery-task-group source-actions" aria-labelledby="recovery-recover-heading"><h2 id="recovery-recover-heading">Recover</h2><div class="button-row source-actions">${action('latest','Latest GitHub')}${action('commits','Commits')}${action('backups','Backups')}
      <label class="file-action">Attach file<input type="file" data-map-file accept=".json,.fnt.json"></label>${action('browser','This browser')}</div></section>
      <section class="recovery-task-group source-actions" aria-labelledby="recovery-comparison-heading"><h2 id="recovery-comparison-heading">Compare &amp; sync</h2><div class="button-row source-actions">${action('compare','Compare copies')}${action('sync',!this.state.connected?'Connect GitHub':!this.state.syncBase?'Set up auto-sync':this.state.syncConflict?'Resolve sync conflict':this.state.autoSync?'Manage auto-sync':'Resume auto-sync')}</div></section></div>`;
  }
  private showInline(title:string,html:string,actions:Record<string,()=>void|Promise<void>>,tag:string,task:'backup'|'recover'|'sync',root:boolean):HTMLDialogElement {
    this.comparisonDispose?.();this.comparisonDispose=undefined;
    this.pickerDisposers.splice(0).forEach(dispose=>dispose());
    const template=document.createElement('template');template.innerHTML=html;
    template.content.querySelectorAll('.recovery-intent-tabs,.recovery-workspace-status').forEach(node=>node.remove());
    [...template.content.children].forEach(node=>{
      if(root&&node.classList.contains('recovery-footer')||node.tagName==='DETAILS'&&node.querySelector('[data-do=connection],[data-scenario]'))node.remove();
    });
    const wrap=document.createElement('section');wrap.className='recovery-inline-workspace';wrap.dataset.kind=task;
    wrap.setAttribute('aria-label',recoveryDisplayText(title));wrap.append(template.content);
    if(!wrap.querySelector('.recovery-compare-shell,.recovery-recover-layout'))wrap.classList.add('page-panel','page-panel-content');
    if(title!==recoveryTitle)wrap.insertAdjacentHTML('afterbegin',`<h2>${esc(recoveryDisplayText(title))}</h2>`);
    let d=this.inlineHome;
    if(!d?.open){
      d=this.show(recoveryTitle,`${this.workspaceHeader(task)}${this.actionMap()}<section class="recovery-inline-workspace"></section>${this.workspaceExtras()}`,{},tag,false);
      this.inlineHome=d;
      d.querySelector('.recovery-intent-tabs')?.remove();
      d.querySelector('.page-actions')?.remove();
      d.addEventListener('cancel',event=>{if(event.defaultPrevented||event.target!==d)return;event.preventDefault();d!.querySelector<HTMLButtonElement>('.close')!.click();});
      d.addEventListener('close',()=>{if(this.inlineHome===d){this.pickerDisposers.splice(0).forEach(dispose=>dispose());this.inlineHome=undefined;}},{once:true});
    }
    d.inert=false;d.dataset.recoveryActive='';this.activeSurface=d;
    d.querySelector('.recovery-action-map')!.outerHTML=this.actionMap();
    d.querySelector('.recovery-inline-workspace')!.replaceWith(wrap);
    d.querySelector('.recovery-workspace-status')!.outerHTML=this.workspaceHeader(task).split('<div class="recovery-tabs')[0];
    if(recoveryPresentation){
      const texts=document.createTreeWalker(wrap,NodeFilter.SHOW_TEXT);
      while(texts.nextNode())if(!texts.currentNode.parentElement?.closest('code,output,select'))texts.currentNode.textContent=recoveryDisplayText(texts.currentNode.textContent??'');
    }
    wrap.querySelectorAll('.recovery-source-row').forEach(row=>{row.classList.add('source');row.querySelector(':scope > div')?.classList.add('source-description');});
    wrap.querySelectorAll('.page-panel').forEach(node=>node.classList.remove('page-panel','page-panel-content'));
    const choices=wrap.querySelector('.recovery-source-choices');
    if(choices){choices.previousElementSibling?.remove();choices.remove();}
    if(this.pinnedPicker)wrap.querySelector('[data-github-type]')?.closest('label')?.remove();
    if(task==='recover'&&this.pinnedPicker&&this.selected){
      const layout=wrap.querySelector<HTMLElement>('.recovery-recover-layout')!;
      layout.firstElementChild!.setAttribute('hidden','');
      layout.classList.add('recovery-pinned-source');
      if(this.recoverKind==='file')layout.querySelector('.recovery-selected-panel')!.insertAdjacentHTML('afterbegin',`<p>${esc(this.fileName)}</p>`);
    }
    const bind=(button:HTMLButtonElement,action:()=>void|Promise<void>)=>{button.onclick=()=>void Promise.resolve(action()).catch(error=>this.failure(error instanceof Error?error.message:String(error),()=>this.hub()));};
    wrap.querySelectorAll<HTMLButtonElement>('[data-do]').forEach(button=>{
      const action=actions[button.dataset.do!];if(!action)throw Error(`Missing inline action: ${button.dataset.do}`);bind(button,action);
    });
    const shared=this.workspaceActions();
    d.querySelectorAll<HTMLButtonElement>('main > details [data-do]').forEach(button=>bind(button,shared[button.dataset.do!]));
    const select=(copy:DemoCopy,tab:'latest'|'commit'|'backup')=>{this.pinnedPicker=true;this.githubTab=tab;this.recoverKind='github';this.selected=clone(copy);this.query='';this.recoverWorkspace();};
    const read=()=>{if(this.state.scenario==='offline')throw Error('Offline: no GitHub read attempted.');if(this.state.scenario==='error')throw Error('Simulated GitHub read failed (503). No data changed.');};
    const prepare=(kind:'github'|'file'|'browser')=>{this.pinnedPicker=false;this.recoverKind=kind;this.recoverWorkspace();};
    const map:Record<string,()=>void>={backup:()=>{this.backup('github');d!.querySelector<HTMLButtonElement>('[data-do=create-github]')!.click();},download:()=>{this.backup('download');d!.querySelector<HTMLButtonElement>('[data-do=download]')!.click();},
      upload:()=>{this.file=undefined;this.fileError='';this.uploadPreview();},
      latest:()=>{const copy=this.githubCopies('latest')[0];if(!this.state.connected){this.connectFor(()=>select(copy,'latest'),'Read latest GitHub copy',()=>this.hub());return;}read();select(copy,'latest');},
      browser:()=>prepare('browser'),compare:()=>this.compareStart(),sync:()=>this.sync()};
    d.querySelectorAll<HTMLButtonElement>('[data-map]').forEach(button=>{const action=map[button.dataset.map!];if(action)bind(button,action);});
    const commits=mountCommitPicker(d.querySelector<HTMLButtonElement>('[data-map=commits]')!,{
      available:()=>this.state.connected,connectionLabel:'Sign in to GitHub',latestLabel:'Latest saved Fnt data',
      sync:()=>this.connectFor(()=>this.githubPicker(),'Read GitHub copies',()=>this.hub()),
      latest:{choose:()=>map.latest(),selected:()=>this.selected?.kind==='latest'},
      selected:()=>this.githubTab==='commit'?this.selected?.revision:undefined,
      list:async()=>{read();return{commits:this.state.commits!.map(copy=>({sha:copy.revision,time:copy.captured,message:copy.label}))};},
      choose:entry=>{const copy=this.state.commits!.find(copy=>copy.revision===entry.sha);if(!copy)throw Error('Selected commit is unavailable.');select(copy,'commit');}});
    const uploads=mountUploadPicker(d.querySelector<HTMLButtonElement>('[data-map=backups]')!,{
      labelOverride:'Backups',connectionLabel:'Sign in to GitHub',available:()=>this.state.connected,
      sync:()=>this.connectFor(()=>this.githubPicker(),'Read separate backups',()=>this.hub()),
      selected:()=>this.githubTab==='backup'?this.selected?.path:undefined,manage:()=>{this.githubTab='backup';prepare('github');},
      list:async()=>{read();return this.state.backups.map(copy=>({path:copy.path,sha:copy.revision,time:copy.captured,device:copy.device,workbook:copy.book.id}));},
      choose:entry=>{const copy=this.state.backups.find(copy=>copy.path===entry.path);if(!copy)throw Error('Selected backup is unavailable.');select(copy,'backup');}});
    this.pickerDisposers.push(commits.close,uploads.close);
    d.querySelectorAll('.recovery-action-map .dropdown-field').forEach(button=>button.classList.add('dropdown-fit-options'));
    const attach=d.querySelector<HTMLInputElement>('[data-map-file]')!;
    attach.onchange=async()=>{
      const file=attach.files?.[0];if(!file)return;
      this.file=undefined;this.selected=undefined;this.fileName=file.name;this.fileError='';
      try{if(file.size>64*1024*1024)throw Error('File exceeds the proposed 64 MiB limit. Nothing was read.');const parsed:unknown=JSON.parse(await file.text());validateDemoCopy(parsed);validateBook(parsed.book);this.file=parsed;this.selected=parsed;}
      catch(error){this.fileError=error instanceof Error?error.message:String(error);}
      this.pinnedPicker=!!this.file;this.recoverKind='file';this.recoverWorkspace();
    };
    const backupMap=d.querySelector<HTMLElement>('[data-backup-map]')!;
    if(task==='backup'&&wrap.querySelector('[data-do=create-github]')){
      for(const id of ['create-github','download'])backupMap.querySelector(`[data-map=${id==='create-github'?'backup':'download'}]`)!.replaceWith(wrap.querySelector(`[data-do=${id}]`)!);
    }
    this.bindWorkspace(d);
    return d;
  }
  private finishPreview():void {const preview=this.preview;this.preview=undefined;preview?.dialog.close();}
  private preserveCurrent(label:string):void {
    const copy=this.current();copy.kind='checkpoint';copy.label=label;
    const next={...this.state,history:[copy,...this.state.history]};
    localStorage.setItem(storageKey,JSON.stringify(next));this.state=next;
  }
  private facts(copy:DemoCopy,details=true,sourceCard=true,pendingPhotos:readonly string[]=[]):string {
    const n=scopeCounts(copy),missing=copy.missingPhotos.filter(name=>!pendingPhotos.includes(name));
    const capture=`${esc(copy.revision)} · ${esc(shortTime(copy.captured))}`,contents=`${n.tabs} tabs · ${n.records} food records · ${pendingPhotos.length?`${n.photos} selected photo files`:`${n.photos}/${copy.requiredPhotos} photos`} · ${n.originals} original Excel files`;
    return `${sourceCard?`<section class="source" aria-label="Selected Fnt source"><span class="source-description"><b>${esc(copy.label)}</b><small>${capture}</small><small>${contents}</small></span></section>`:`<p class="muted" data-source-capture>${capture}</p><p>${contents}</p>`}
      ${missing.length?note(`${missing.length} photo files unavailable: ${missing.map(esc).join(', ')}. No substitution from current files.`,'warning'):''}
      ${details?`<details class="recovery-preview-details"><summary>Contents and capture details</summary>${this.provenance(copy,copy.path)}${this.scope(copy,pendingPhotos).slice(this.scope(copy,pendingPhotos).indexOf('<table'))}</details>`:''}`;
  }
  private workspaceHeader(active:'sync'|'backup'|'recover'):string {
    return `<div class="recovery-workspace-status"><span>${this.state.connected?'Signed in · demo-user':'Signed out'} · ${this.state.connected?(this.state.sync==='ready'?'GitHub copy updated':'Updates paused'):'Not connected'}${this.state.scenario==='offline'?' · Offline':''}</span></div>
      <div class="recovery-tabs recovery-intent-tabs" role="tablist" aria-label="Recovery task">${(['sync','backup','recover','compare'] as const).map(tab=>`<button type="button" role="tab" data-do="${tab}" aria-selected="${tab===active}">${tab==='sync'?'Sync':tab==='backup'?'Back up':tab==='recover'?'Recover':'Compare'}</button>`).join('')}</div>`;
  }
  private workspaceActions():Record<string,()=>void> {
    return {sync:()=>this.sync(),backup:()=>{this.backupCopy=undefined;this.hub('backup');},recover:()=>this.hub('recover'),compare:()=>this.compareStart(),connection:()=>this.connection(),import:()=>this.importStart(),export:()=>this.exportStart(),settings:()=>this.settings(),remote:()=>this.remoteReplace(),migration:()=>this.migration(),sample:()=>this.sample(),reset:()=>this.reset()};
  }
  private workspaceExtras():string {
    return `<details><summary>Excel, settings and advanced actions</summary><div class="button-row">${btn('import','Import Excel')}${btn('export','Download Excel / originals')}${btn('connection','GitHub account and repository')}${btn('settings','Settings')}${btn('remote','Replace synced GitHub data…')}${this.state.legacy?btn('migration','Filename migration…'):''}</div></details>
      <details data-review-only><summary>Demo controls · scenarios and sample tabs</summary><label>Scenario<select data-scenario>${(['normal','missing','offline','error','oversize','stale'] as const).map(value=>`<option value="${value}">${value}</option>`).join('')}</select></label><label class="inline"><input type="checkbox" data-legacy ${this.state.legacy?'checked':''}>Legacy filename migration</label><div class="button-row">${btn('sample','Load sample tabs…')}${btn('reset','Reset synthetic demo…')}</div></details>`;
  }
  private bindWorkspace(d:HTMLDialogElement):void {
    const connection=d.querySelector<HTMLButtonElement>('[data-do=connection]')!;
    connection.setAttribute('aria-label','GitHub connection and sync');connection.title='GitHub connection and sync';
    const scenario=d.querySelector<HTMLSelectElement>('[data-scenario]')!;scenario.value=this.state.scenario;
    scenario.onchange=()=>{this.state.scenario=scenario.value as Scenario;this.backupCopy=undefined;this.save();this.hub();};
    d.querySelector<HTMLInputElement>('[data-legacy]')!.onchange=e=>{this.state.legacy=(e.target as HTMLInputElement).checked;this.save();this.hub();};
    if(recoveryPresentation)window.parent.postMessage({type:'recovery-review-state',scenario:this.state.scenario},location.origin);
  }
  private scope(copy:DemoCopy,pendingPhotos:readonly string[]=[]):string {
    const n=scopeCounts(copy),missing=copy.missingPhotos.filter(name=>!pendingPhotos.includes(name)),partial=n.photos<copy.requiredPhotos-pendingPhotos.length;
    return `<section class="source" aria-label="Selected Fnt source"><span class="source-description"><b>${esc(copy.label)}</b><small>${esc(copy.device)} · ${esc(shortTime(copy.captured))}</small><small>${esc(copy.path)} · ${esc(copy.revision)}</small></span><div class="workbook-totals"><span><b>${n.tabs}</b> tabs</span><span><b>${n.records}</b> records</span><span><b>${n.photos}/${copy.requiredPhotos}</b> photos</span></div></section><table class="recovery-scope"><tbody>
      <tr><th>All Fnt tabs and food records</th><td><strong>${n.tabs} tabs · ${n.records} food records</strong><small>${allSheets(copy.book).map(s=>esc(s.name)).join(', ')}. Includes formulas, formatting and photo references; ${n.supporting} supporting tabs.</small></td></tr>
      <tr><th>Photo files</th><td>${pendingPhotos.length?`${n.photos} selected`:`${n.photos} of ${copy.requiredPhotos} available`} ${badge(partial?'Incomplete':pendingPhotos.length?'Source review':'Available',partial?'warning':'')}<small>${partial?`Missing: ${missing.map(esc).join(', ')}. No current-gallery substitution.`:pendingPhotos.length?'Selected bytes are retained; source choices are listed below.':'Available file bytes are included; photo references alone are not file bytes.'}</small></td></tr>
      <tr><th>Original imported Excel files</th><td>${n.originals} available<small>${n.originals?copy.assets.filter(a=>a.kind==='excel').map(a=>esc(a.name)).join(', '):'Not included. No claim that current attachments match this historical copy.'}</small></td></tr>
      <tr><th>Backup metadata</th><td>Capture identity, source device and revision<small>No credentials, device settings or complete recovery history.</small></td></tr>
      <tr><th>Compact JSON size</th><td>${(new TextEncoder().encode(JSON.stringify(copy)).length/1024).toFixed(1)} KiB<small>Includes available file bytes.</small></td></tr>
    </tbody></table>`;
  }
  private provenance(copy:DemoCopy,destination:string):string {
    return `<dl class="recovery-meta"><dt>Captured</dt><dd>${esc(shortTime(copy.captured))} · ${esc(copy.captured)}</dd><dt>Source device</dt><dd>${esc(copy.device)}</dd><dt>Revision</dt><dd><code>${esc(copy.revision)}</code></dd><dt>Source</dt><dd>${esc(copy.path)}</dd><dt>Destination</dt><dd>${esc(destination)}</dd></dl>`;
  }
  hub(intent=this.intent):void {
    this.finishPreview();this.intent=intent;
    if(intent==='sync')this.sync();else if(intent==='recover')this.recoverWorkspace();else this.backup('github',true);
  }
  private deviceInput(copy:DemoCopy):string {
    return `<label>Device name<input data-device maxlength="64" required value="${esc(this.state.device)}" autocomplete="off"></label>
      <label>Filename preview<output class="recovery-filename" data-filename>${esc(backupFilename(this.state.device,this.captureTime))}</output></label>
      <p class="muted">Device name remembered on this browser. Filename uses local 24-hour time.</p>`;
  }
  private bindDevice(d:HTMLDialogElement):void {
    d.querySelector<HTMLInputElement>('[data-device]')!.oninput=event=>{
      const input=event.target as HTMLInputElement,name=input.value.trim();
      input.setCustomValidity(!name||!/^[a-zA-Z0-9][a-zA-Z0-9 /_.-]*$/.test(name)?'Use a device name beginning with a letter or number.':'');
      if(!input.checkValidity())return;
      this.state.device=name;this.save();
      d.querySelector<HTMLOutputElement>('[data-filename]')!.textContent=backupFilename(name,this.captureTime);
      d.querySelectorAll<HTMLElement>('[data-capture-filename]').forEach(node=>{node.textContent=backupFilename(name,this.captureTime);});
      d.querySelectorAll<HTMLElement>('[data-device-summary]').forEach(node=>{node.textContent=name;});
    };
  }
  backup(mode:'github'|'download',reuseCapture=false):void {
    this.intent='backup';
    if(!reuseCapture||!this.backupCopy){this.captureTime=new Date();this.backupCopy=this.current();this.backupCopy.captured=localCaptureTimestamp(this.captureTime);}
    const copy=this.backupCopy;
    this.captureTime=new Date(copy.captured);
    const run=async(remote:boolean)=>{
        if(this.applying)return;
        const input=d.querySelector<HTMLInputElement>('[data-device]')!;
        if(!input.checkValidity()){d.querySelector<HTMLDetailsElement>('[data-backup-details]')!.open=true;input.reportValidity();return;}
        if(copy.missingPhotos.length&&!d.querySelector<HTMLInputElement>('[data-incomplete]')!.checked){d.querySelector<HTMLInputElement>('[data-incomplete]')!.focus();return;}
        copy.device=this.state.device;copy.path='backups/'+backupFilename(this.state.device,this.captureTime);
        await this.performBackup(copy,remote,this.optionalDownload);
    };
    const d=this.show(recoveryTitle,`
      ${this.workspaceHeader('backup')}
      <section class="page-panel page-panel-content"><div class="recovery-create-row"><div><h2>Create a backup</h2>
      <p>${scopeCounts(copy).tabs} tabs · ${scopeCounts(copy).records} food records · ${scopeCounts(copy).photos}/${copy.requiredPhotos} photo files · ${scopeCounts(copy).originals} original Excel files</p>
      ${copy.missingPhotos.length?`${note(`${copy.missingPhotos.length} photo files are missing. Their references remain, but their file bytes will not be included.`,'warning')}<label class="inline"><input type="checkbox" data-incomplete ${this.allowIncomplete?'checked':''}>Back up without the missing files</label>`:''}</div><div>
      <label class="inline"><input type="checkbox" data-optional-download ${this.optionalDownload?'checked':''}>Also download when backing up to GitHub</label>
      <div class="button-row recovery-backup-actions">${btn('create-github','Back up to GitHub','primary')}${btn('download','Download backup')}</div></div></div>
      <p class="muted">Creates a separate GitHub backup, not a replacement of synced data.</p>
      <details class="source-details" data-backup-details ${this.backupDetailsOpen?'open':''}><summary>Backup options</summary>
      ${this.deviceInput(copy)}<p class="muted">GitHub destination: demo-user/fnt-private · main · backups/</p><p class="muted">Captured ${esc(shortTime(copy.captured))} · ${esc(copy.revision)}</p>${this.scope(copy).slice(this.scope(copy).indexOf('<table'))}</details>
      </section>
      ${this.workspaceExtras()}
      ${footer('Return to Fnt')}`,
      {...this.workspaceActions(),back:()=>this.activeSurface?.close(),'create-github':()=>run(true),download:()=>run(false)},'PROPOSED EXPERIENCE',true);
    this.bindDevice(d);this.bindWorkspace(d);
    d.querySelector<HTMLDetailsElement>('[data-backup-details]')!.ontoggle=e=>{this.backupDetailsOpen=(e.target as HTMLDetailsElement).open;};
    d.querySelector<HTMLInputElement>('[data-optional-download]')!.onchange=e=>{this.optionalDownload=(e.target as HTMLInputElement).checked;};
    const consent=d.querySelector<HTMLInputElement>('[data-incomplete]');
    if(consent){
      const update=()=>{this.allowIncomplete=consent.checked;d.querySelector<HTMLButtonElement>('[data-do=create-github]')!.disabled=!consent.checked;d.querySelector<HTMLButtonElement>('[data-do=download]')!.disabled=!consent.checked;};
      consent.onchange=update;update();
    }
  }
  private missingWarning(copy:DemoCopy,proceed:()=>void|Promise<void>,back:()=>void):void {
    this.show('Backup is missing photo files',`
      ${note(`<strong>${copy.missingPhotos.length} of ${copy.requiredPhotos} photo originals are unavailable.</strong> Their references will remain, but the missing bytes cannot be reconstructed.`,'warning')}
      ${this.scope(copy)}
      <p>Retrieve the missing originals from a complete copy before relying on this backup. The demo can continue only as an explicitly incomplete package.</p>
      ${footer('Go back',btn('incomplete','Continue with incomplete backup','danger'))}`,
      {back,incomplete:proceed});
  }
  private async progress(title:string,steps:string[],action:()=>Promise<void>|void):Promise<void> {
    const d=this.activeSurface;
    if(!d?.open)throw Error('Recovery operation has no open working screen.');
    const feedback=this.feedback(title,`<p>Running the operation. Completion is reported only after the work succeeds.</p><div class="recovery-progress">${steps.map((s,i)=>`<div data-step="${i}">${i+1}. ${esc(s)}</div>`).join('')}</div>`);
    const controls=[...d.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('button,input,select,textarea')].map(control=>({control,disabled:control.disabled}));
    controls.forEach(({control})=>{control.disabled=true;});
    const preventCancel=(event:Event)=>{if(event.target===d)event.preventDefault();};
    d.addEventListener('cancel',preventCancel);
    try{
      await tick();await action();
      feedback.querySelectorAll<HTMLElement>('[data-step]').forEach(step=>step.className='done');
    }finally{
      d.removeEventListener('cancel',preventCancel);
      controls.forEach(({control,disabled})=>{control.disabled=disabled;});
    }
  }
  private networkCheck(retry:()=>void):boolean {
    const scenario=this.state.scenario;
    if(scenario==='offline'){this.failure('Offline. No GitHub operation was attempted. Local autosave and device downloads remain available.',retry);return false;}
    if(scenario==='error'){this.failure('Simulated GitHub transfer failure (503). No remote result is claimed; current tabs and records remain unchanged.',retry);return false;}
    if(scenario==='oversize'){this.failure('Demo size check: 72 MiB exceeds the proposed 64 MiB archive limit. No partial upload or tabs-only fallback occurred. This proposed limit is not verified for real user archives.',retry);return false;}
    return true;
  }
  private async performBackup(copy:DemoCopy,remote:boolean,downloadAlso:boolean):Promise<void> {
    if(this.applying)return;
    if(remote&&!this.state.connected){this.connectFor(()=>this.backup('github',true),'Back up to GitHub',()=>this.backup('github',true));return;}
    if(remote&&!this.networkCheck(()=>this.backup('github',true)))return;
    if(!remote&&this.state.scenario==='oversize'){this.failure('Demo archive size is 72 MiB. The proposed safe archive limit is 64 MiB. Nothing was downloaded.',()=>this.backup('download',true));return;}
    this.applying=true;
    try{
      const destination=!remote||downloadAlso?await this.saveDestination(copy.path.split('/').pop()!):undefined;
      if(!remote&&destination?.kind==='cancelled'){this.result('Save cancelled','<p>No file was written. Your current screen, selections and data are unchanged.</p>');return;}
      if(!remote&&destination?.kind==='error'){this.failure(destination.message,()=>void this.performBackup(copy,false,false),'Choose save location again');return;}
      await this.progress(remote?'Creating demo GitHub backup':'Saving backup file',['Inspect tabs, records and available files',remote?'Store a separate simulated backup':'Save the selected backup'],async()=>{
      if(remote){
        if(this.state.backups.some(b=>b.path===copy.path))copy.path=copy.path.replace('.fnt.json',`-${copy.id.slice(0,6)}.fnt.json`);
        const next={...this.state,backups:[{...clone(copy),kind:'backup' as const},...this.state.backups],lastBackup:copy.captured};
        localStorage.setItem(storageKey,JSON.stringify(next));this.state=next;
      }
      const saved=destination?await this.writeBackup(destination,copy.path.split('/').pop()!,JSON.stringify(copy,null,2)):'';
      this.result(copy.missingPhotos.length?'Incomplete backup prepared':remote?'GitHub backup stored in the simulation':'Backup save result',`
        ${remote?'<p><strong>Separate GitHub backup stored in the simulation.</strong></p>':''}${saved}
        <code class="recovery-filename">${esc(copy.path.split('/').pop())}</code>
        <p>Synced data and local tabs unchanged.</p>`,
        remote?{label:'Browse demo GitHub backups',action:()=>{this.githubTab='backup';this.githubPicker();}}:undefined);
    });}catch(error){this.failure(error instanceof Error?error.message:String(error),()=>this.backup(remote?'github':'download',true));}finally{this.applying=false;}
  }
  private async saveDestination(name:string):Promise<SaveDestination> {
    const picker:unknown=Reflect.get(window,'showSaveFilePicker');
    if(!isSavePicker(picker))return{kind:'browser'};
    try{
      const handle=await picker.call(window,{suggestedName:name,startIn:'downloads',types:[{description:'Fnt backup',accept:{'application/json':['.json']}}]});
      return{kind:'native',handle};
    }catch(error){
      if(error instanceof DOMException&&error.name==='AbortError')return{kind:'cancelled'};
      return{kind:'error',message:`The save-location picker could not open: ${error instanceof Error?error.message:String(error)}. No backup was written.`};
    }
  }
  private async writeBackup(destination:SaveDestination,name:string,contents:string):Promise<string> {
    if(destination.kind==='cancelled')return'<p>Optional save cancelled. No file was written.</p>';
    if(destination.kind==='error')return note(esc(destination.message),'danger','alert');
    if(destination.kind==='browser'){
      this.download(name,contents);
      return'<p>This browser does not support a save-location picker here. The backup was sent to its download UI; your browser controls the destination. Disk persistence is not confirmed.</p>';
    }
    let writer:FileSystemWritableFileStream|undefined,closed=false;
    try{
      writer=await destination.handle.createWritable();
      await writer.write(new Blob([contents],{type:'application/json'}));await writer.close();closed=true;
      const file=await destination.handle.getFile();
      if(await file.text()!==contents)throw Error('The saved file does not match the prepared backup.');
      return`<p><strong>Saved ${esc(destination.handle.name)}.</strong> The selected file was closed and its contents verified.</p>`;
    }catch(error){
      if(writer&&!closed)await writer.abort().catch(abortError=>console.error('Backup stream cleanup failed',abortError));
      return note(`Save could not be confirmed: ${esc(error instanceof Error?error.message:String(error))}. Inspect the selected file before retrying; it may be incomplete.`,'danger','alert');
    }
  }
  private download(name:string,contents:string|Uint8Array,mime='application/json'):void {
    const blob=new Blob([typeof contents==='string'?contents:Uint8Array.from(contents)],{type:mime}),url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  private result(title:string,html:string,next?:{label:string;action:()=>void}):void {
    const feedback=this.feedback(title,html);
    if(next){
      const button=document.createElement('button');button.type='button';button.dataset.do='next';button.textContent=next.label;button.onclick=next.action;
      feedback.append(button);
    }
  }
  private feedback(title:string,html:string,error=false):HTMLElement {
    const d=this.activeSurface;
    if(!d?.open)throw Error('Recovery feedback has no open working screen.');
    const working=d.querySelector<HTMLElement>('.recovery-inline-workspace,.page-content')??d;
    working.querySelector('.recovery-operation-feedback')?.remove();
    const feedback=document.createElement('div');feedback.className=`recovery-note recovery-operation-feedback${error?' danger':''}`;
    feedback.setAttribute('role',error?'alert':'status');
    feedback.innerHTML=`<p><strong>${esc(recoveryPresentation?recoveryDisplayText(title):title)}</strong></p>${html}`;
    working.append(feedback);
    return feedback;
  }
  private failure(message:string,retry:()=>void,retryLabel='Return and retry'):void {
    const feedback=this.feedback('Action not completed',`<p>${esc(message)}</p>`,true);
    const button=document.createElement('button');button.type='button';button.dataset.do='retry';button.textContent=retryLabel;button.onclick=retry;feedback.append(button);
  }
  private fixture():DemoCopy {return this.state.backups[0]??this.current();}
  private filePicker(mode:'upload'|'restore'|'embedded'):void {
    if(mode==='upload'){this.uploadTime??=new Date();this.uploadPreview(this.file);return;}
    this.embedded=mode==='embedded';this.recoverKind='file';this.intent='recover';this.recoverWorkspace();
  }
  private fileControls():string {
    return `<label class="file-action">Attach file<input type="file" data-file accept=".json,.fnt.json"></label>
      <p data-file-status role="${this.fileError?'alert':'status'}">${this.fileError?esc(this.fileError):this.file?`${esc(this.fileName)} · validated; capture metadata retained`:'No file selected.'}</p>
      <div class="button-row" data-review-only>${btn('fixture',this.embedded?'Load example Excel snapshot':'Load example backup')}${btn('partial','Load example with missing photos')}${btn('invalid','Test unreadable file')}${btn('oversize','Test oversized file')}</div>
      <p class="muted" data-review-only>Only synthetic recovery-demo archives are accepted. Do not select personal data.</p>`;
  }
  private fileActions(refresh:()=>void):Record<string,()=>void> {
    const choose=(copy:DemoCopy,name:string)=>{this.file=clone(copy);this.fileName=name;this.fileError='';this.selected=this.file;refresh();};
    return {
      fixture:()=>choose(this.fixture(),this.embedded?'synthetic-export-snapshot.fnt.json':'synthetic-recovery-fixture.fnt.json'),
      partial:()=>{const copy=clone(this.state.commits![0]);copy.archive=true;choose(copy,'synthetic-incomplete.fnt.json');},
      invalid:()=>{this.file=undefined;this.selected=undefined;this.fileError='Invalid archive: damaged contents. No data changed.';refresh();},
      oversize:()=>{this.file=undefined;this.selected=undefined;this.fileError='72 MiB exceeds the proposed 64 MiB limit. Nothing was read.';refresh();},
    };
  }
  private bindFile(d:HTMLDialogElement,refresh:()=>void):void {
    d.querySelector<HTMLInputElement>('[data-file]')!.onchange=async event=>{
      const file=(event.target as HTMLInputElement).files?.[0];if(!file)return;
      this.file=undefined;this.selected=undefined;this.fileName=file.name;this.fileError='';
      if(file.size>64*1024*1024){this.fileError='File exceeds the proposed 64 MiB limit. Nothing was read.';refresh();return;}
      try{const parsed:unknown=JSON.parse(await file.text());validateDemoCopy(parsed);validateBook(parsed.book);this.file=parsed;this.selected=parsed;}
      catch(error){this.fileError=error instanceof Error?error.message:'Invalid synthetic fixture.';}
      refresh();
    };
  }
  private uploadPreview(copy?:DemoCopy):void {
    this.intent='backup';this.uploadTime??=new Date();this.captureTime=this.uploadTime;
    const original=copy?clone(copy):undefined,refresh=()=>this.uploadPreview(this.file);
    const d=this.show('Upload an existing backup file',`
      ${this.fileControls()}${original?this.facts(original,false):''}
      <p>Separate GitHub backup: demo-user/fnt-private · main · <code>backups/<span data-capture-filename>${esc(backupFilename(this.state.device,this.uploadTime))}</span></code>. Current tabs and synced data stay unchanged.</p>
      ${original?`<p class="muted">Original capture: ${esc(shortTime(original.captured))}, ${esc(original.device)}. Upload time is separate.</p>`:''}
      ${original?.missingPhotos.length?`<label class="inline"><input type="checkbox" data-incomplete>Upload without the missing files</label>`:''}
      ${footer('Back to Back up',btn('upload','Upload selected backup','primary'))}
      <details><summary>Edit upload filename</summary>${this.deviceInput(original??this.current())}</details>`,
      {back:()=>this.hub('backup'),...this.fileActions(refresh),upload:async()=>{
        if(this.applying||!original)return;
        if(!d.querySelector<HTMLInputElement>('[data-device]')!.reportValidity())return;
        if(original.missingPhotos.length&&!d.querySelector<HTMLInputElement>('[data-incomplete]')!.checked)return;
          if(!this.state.connected){this.connectFor(()=>this.uploadPreview(original),'Upload selected backup',()=>this.uploadPreview(original));return;}
          if(!this.networkCheck(()=>this.uploadPreview(original)))return;
          this.applying=true;
          const before=JSON.stringify(this.host.current());
          try{await this.progress('Uploading demo file only',['Validate archive and preserve capture identity','Store separate simulated upload'],()=>{
            const uploaded={...clone(original),originalPath:original.path,uploadedAt:localCaptureTimestamp(this.uploadTime),path:'backups/'+backupFilename(this.state.device,this.uploadTime),kind:'backup' as const};
            if(this.state.backups.some(b=>b.path===uploaded.path))uploaded.path=uploaded.path.replace('.fnt.json',`-${uploaded.id.slice(0,6)}.fnt.json`);
            const next={...this.state,backups:[uploaded,...this.state.backups]};localStorage.setItem(storageKey,JSON.stringify(next));this.state=next;
            if(JSON.stringify(this.host.current())!==before)throw Error('Demo invariant failed: file-only upload changed current tabs.');
            this.result('Existing file upload simulated',`<p>Capture identity, time and device retained. Current data unchanged.</p><code class="recovery-filename">${esc(uploaded.path)}</code><p>Upload time: ${esc(shortTime(uploaded.uploadedAt))}.</p>`);
          });}catch(error){this.failure(error instanceof Error?error.message:String(error),()=>this.uploadPreview(original));}finally{this.applying=false;}
      }},'YOUR REQUEST R2 / R4 / R5 · PROPOSED VALIDATION',false,'backup');
    this.bindDevice(d);
    this.bindFile(d,refresh);
    const upload=d.querySelector<HTMLButtonElement>('[data-do=upload]')!,consent=d.querySelector<HTMLInputElement>('[data-incomplete]');
    upload.disabled=!original||!!consent;if(consent)consent.onchange=()=>{upload.disabled=!consent.checked;};
  }
  private githubCopies(tab=this.githubTab):DemoCopy[] {
    if(tab==='backup')return this.state.backups;
    if(!this.state.syncedCopy)throw Error('The synced-copy fixture has not been initialized.');
    const current=clone(this.state.syncedCopy);
    return tab==='latest'?[current]:[current,...clone(this.state.commits??[])];
  }
  private updateSyncedCopy(copy:DemoCopy):void {
    this.state.syncedCopy={...clone(copy),kind:'latest',archive:false,label:'Latest synced Fnt data',path:'main / fnt-data.json',captured:localCaptureTimestamp(),revision:`demo-remote-${crypto.randomUUID().slice(0,8)}`,assets:clone(copy.assets.filter(asset=>asset.kind==='excel')),missingPhotos:[...new Set([...copy.missingPhotos,...copy.assets.filter(asset=>asset.kind==='photo').map(asset=>asset.name)])]};
  }
  localSaved(book:Workbook):void {
    if(this.incomingSync)return;
    this.state.pendingBook=clone(book);this.save();
    if(this.state.autoSync&&this.state.sync!=='paused'&&this.state.sync!=='conflict'){
      this.state.sync='pending';this.state.syncError=undefined;this.save();this.queueSync();
    }
    this.syncStatus();
  }
  private syncStatus():void {
    const message=this.state.syncError??(this.state.sync==='ready'?'Saved edits synced · acknowledged':this.state.sync==='syncing'?'Publishing saved edits…':this.state.sync==='pending'?'Saved edits pending':this.state.sync==='offline'?'Offline · saved edits retained':this.state.sync==='conflict'?'Conflicting edits · uploads paused':this.state.syncBase?'Automatic updates paused':'Automatic sync is not enabled');
    document.querySelectorAll<HTMLElement>('[data-sync-status]').forEach(node=>node.textContent=message);
    const status=this.inlineHome?.querySelector<HTMLElement>('.recovery-workspace-status span');
    if(status)status.textContent=`${this.state.connected?'Signed in · demo-user':'Signed out'} · ${message}`;
  }
  private queueSync():void {
    if(this.syncJob)return;
    this.syncJob=this.publishPending().finally(()=>{this.syncJob=undefined;if(this.state.autoSync&&this.state.sync==='pending'&&!this.state.syncError&&this.state.pendingBook)this.queueSync();});
  }
  private async publishPending():Promise<void> {
    const epoch=this.syncEpoch;
    try{
      while(this.state.autoSync&&epoch===this.syncEpoch&&this.state.pendingBook){
        if(!this.state.connected)throw Error('Sign in to resume pending updates.');
        if(this.state.scenario==='offline'){this.state.sync='offline';throw Error('Offline · saved edits remain pending.');}
        if(this.state.scenario==='error')throw Error('Simulated GitHub write failed (503) · saved edits remain pending.');
        const base=this.state.syncBase;if(!base)throw Error('Choose an initial source before enabling automatic sync.');
        this.save();
        const captured=clone(this.state.pendingBook),remote=clone(this.state.syncedCopy!);
        const local={...this.current(),book:captured};
        const result=await reconcileRecoveryBooks(base.book,captured,remote.book);
        if(result.conflicts.length){
          this.state.syncConflict={base:clone(base),local:clone(local),remote:clone(remote)};this.state.sync='conflict';this.state.autoSync=false;this.save();this.syncStatus();return;
        }
        const merged=result.book!;
        this.state.sync='syncing';this.state.syncError=undefined;this.save();this.syncStatus();
        await tick();
        if(epoch!==this.syncEpoch||!this.state.autoSync)return;
        this.save();
        if(this.state.syncedCopy!.revision!==remote.revision)continue;
        const queued=this.state.pendingBook;
        const rebase=queued&&JSON.stringify(queued)!==JSON.stringify(captured)?await reconcileRecoveryBooks(captured,queued,merged):undefined;
        if(rebase?.conflicts.length){
          this.state.syncConflict={base:local,local:{...local,book:clone(queued!)},remote:{...remote,book:merged}};this.state.sync='conflict';this.state.autoSync=false;this.save();this.syncStatus();return;
        }
        if(JSON.stringify(merged)!==JSON.stringify(captured)||rebase){
          if(!this.host.idle()||JSON.stringify(this.host.current())!==JSON.stringify(queued)) {
            this.state.sync='pending';this.state.syncError='Incoming compatible changes wait for the current edit to be saved. Retry when it is finished.';this.save();this.syncStatus();return;
          }
          this.incomingSync=true;
          try{await this.host.replace(rebase?.book??merged,'Automatic compatible sync');}finally{this.incomingSync=false;}
        }
        const published=result.cloud!;
        this.updateSyncedCopy({...local,book:published});this.save();
        const receipt=JSON.parse(localStorage.getItem(storageKey)!) as DemoState;
        if(JSON.stringify(receipt.syncedCopy?.book)!==JSON.stringify(published))throw Error('GitHub fixture acknowledgment did not match the captured update.');
        this.state.syncBase=clone(this.state.syncedCopy!);
        this.state.pendingBook=rebase?.book??(JSON.stringify(this.state.pendingBook)===JSON.stringify(captured)?undefined:this.state.pendingBook);
        this.state.sync=this.state.pendingBook?'pending':'ready';this.state.syncError=undefined;this.save();this.syncStatus();
      }
    }catch(error){
      if(epoch!==this.syncEpoch)return;
      if(this.state.sync!=='offline')this.state.sync='error';
      this.state.syncError=error instanceof Error?error.message:String(error);this.save();this.syncStatus();
    }
  }
  private pauseAutomatic():void {
    this.syncEpoch++;this.state.autoSync=false;this.state.sync='paused';this.state.syncError=undefined;this.save();this.syncStatus();
  }
  private async enableAutomatic(expectedRevision:string):Promise<void> {
    if(!this.state.connected){this.connectFor(()=>this.sync(),'Set up automatic sync',()=>this.sync());return;}
    if(this.state.syncConflict)throw Error('Resolve the retained conflicting edits before resuming automatic sync.');
    if(!this.networkCheck(()=>this.sync()))return;
    this.save();
    if(!this.state.syncBase&&this.state.syncedCopy?.revision!==expectedRevision)throw Error('The initial GitHub source changed after setup opened. Recheck it before binding; browser data is unchanged.');
    if(!this.state.syncBase){
      if(!this.setupSource)throw Error('Choose the starting data source.');
      const remote=clone(this.state.syncedCopy!);this.state.syncBase=remote;
      if(this.setupSource==='remote'){
        this.preserveCurrent('Before initial GitHub sync binding');this.incomingSync=true;
        try{await this.host.replace(remote.book,'Initial GitHub sync source');this.state.currentPackage={assets:clone(remote.assets),missingPhotos:clone(remote.missingPhotos),requiredPhotos:remote.requiredPhotos};}
        finally{this.incomingSync=false;}
      }
    }
    this.state.syncConflict=undefined;this.state.autoSync=true;this.state.sync='pending';this.state.syncError=undefined;this.state.pendingBook=clone(this.host.current());this.save();this.queueSync();this.sync();
  }
  githubPicker():void {
    this.intent='recover';this.recoverKind='github';this.recoverWorkspace();
  }
  private recoverWorkspace():void {
    this.intent='recover';this.finishPreview();
    const copies=this.recoverKind==='github'?this.githubCopies():this.recoverKind==='browser'?this.state.history:[];
    if(this.recoverKind==='file')this.selected=this.file;
    else this.selected=copies.find(copy=>copy.id===this.selected?.id&&copy.path===this.selected.path&&copy.revision===this.selected.revision)??copies[0];
    const back=()=>this.recoverWorkspace(),chooseKind=(kind:typeof this.recoverKind)=>{this.recoverKind=kind;this.selected=undefined;this.recoverScroll=0;this.recoverWorkspace();};
    const prepare=(action:'browse'|'compare'|'review')=>{
      if(!this.selected)return;
      this.recoverScroll=d.querySelector<HTMLElement>('.recovery-page-content')!.scrollTop;
      if(this.recoverKind==='github'){
        if(!this.state.connected){this.connectFor(back,'Recover from GitHub',back);return;}
        if(!this.networkCheck(back))return;
      }
      const selected=clone(this.selected);
      if(action==='browse')this.sourcePreview(selected,back,this.embedded&&this.recoverKind==='file');
      else if(action==='compare')this.openComparison(selected,false,back);
      else this.restoreConfirm(selected,back);
    };
    const d=this.show(recoveryTitle,`
      ${this.workspaceHeader('recover')}
      <h2>Recover from</h2>
      <div class="panel-tabs recovery-source-choices" role="tablist" aria-label="Recovery source">${(['github','file','browser'] as const).map(kind=>`<button type="button" role="tab" data-do="source-${kind}" aria-selected="${this.recoverKind===kind}">${kind==='github'?'GitHub':kind==='file'?'File':'This browser'}</button>`).join('')}</div>
      <div class="recovery-recover-layout"><section class="page-panel page-panel-content" aria-label="Recovery source browser">
      ${this.recoverKind==='github'?`<h2>GitHub copies</h2><p class="muted">demo-user/fnt-private · main${!this.state.connected?' · Sign in to read a copy':''}</p>
      <div class="recovery-list-tools"><label>Search copies<input data-search placeholder="Device, date, message or revision" value="${esc(this.query)}"></label><label>Show<select data-github-type aria-label="GitHub source type">${(['backup','latest','commit'] as const).map(tab=>`<option value="${tab}" ${this.githubTab===tab?'selected':''}>${tab==='latest'?'Latest':tab==='commit'?'Commits':'Backups'}</option>`).join('')}</select></label></div>`:`<h2>${this.recoverKind==='file'?'Backup file':'Saved in this browser'}</h2>`}
      ${this.recoverKind==='file'?`${this.fileControls()}${this.embedded?note('Synthetic export-time Excel snapshot. Later Excel edits are ignored; this prototype does not parse real Excel archives.','warning'):btn('embedded','Recover an embedded Excel snapshot…')}`:''}
      <div class="recovery-source-list" role="radiogroup" aria-label="Saved copies">${copies.map((copy,i)=>`<label class="recovery-source-row inline" data-copy="${i}"><input type="radio" name="recovery-copy" value="${i}" ${copy.id===this.selected?.id&&copy.path===this.selected.path?'checked':''}><div class="source-description"><b>${esc(copy.label)}</b><small>${esc(shortTime(copy.captured))} · ${esc(copy.device)} · ${esc(copy.revision)}</small></div></label>${this.recoverKind==='browser'&&copy.archive?btn(`download-${i}`,'Download this recovery archive'):''}`).join('')}</div>
      <p data-no-copies class="muted" hidden>No copies match this search.</p>
      </section><section class="page-panel page-panel-content recovery-selected-panel" aria-label="Selected copy"><h2>Selected copy</h2>
      <div data-selected-summary>${this.selected?this.facts(this.selected,false,false):'<p>Select a valid source to prepare replacement.</p>'}</div>
      <div class="button-row">${btn('review','Recover this copy','primary')}${btn('browse','Browse contents')}${btn('compare-source','Compare')}</div>
      <div data-selected-details></div></section></div>
      ${this.workspaceExtras()}
      ${footer('Return to Fnt')}`,
      {...this.workspaceActions(),...this.fileActions(back),back:()=>this.activeSurface?.close(),'source-github':()=>chooseKind('github'),'source-file':()=>chooseKind('file'),'source-browser':()=>chooseKind('browser'),
        ...Object.fromEntries(copies.map((copy,i)=>[`download-${i}`,()=>this.historyDownload(copy)])),
        embedded:()=>{this.embedded=true;back();},browse:()=>prepare('browse'),'compare-source':()=>prepare('compare'),review:()=>prepare('review')},'PROPOSED EXPERIENCE',true);
    this.bindWorkspace(d);
    if(this.recoverKind==='file')this.bindFile(d,back);
    const update=()=>{
      const summary=d.querySelector<HTMLElement>('[data-selected-summary]')!;
      d.querySelector<HTMLElement>('.recovery-selected-panel h2')!.textContent=this.selected?recoveryDisplayText(this.selected.label):'Selected copy';
      summary.innerHTML=this.selected?this.facts(this.selected,false,false):'<p>Select a valid source to prepare replacement.</p>';
      const details=d.querySelector<HTMLElement>('[data-selected-details]')!;
      details.innerHTML=this.selected?this.facts(this.selected,true,false).slice(this.facts(this.selected,true,false).indexOf('<details')):'';
      if(recoveryPresentation){const texts=document.createTreeWalker(summary,NodeFilter.SHOW_TEXT);while(texts.nextNode())texts.currentNode.textContent=recoveryDisplayText(texts.currentNode.textContent??'');}
      for(const action of ['browse','compare-source','review'])d.querySelector<HTMLButtonElement>(`[data-do="${action}"]`)!.disabled=!this.selected;
      placeSelected();
    };
    const layout=d.querySelector<HTMLElement>('.recovery-recover-layout')!,list=d.querySelector<HTMLElement>('.recovery-source-list')!,panel=d.querySelector<HTMLElement>('.recovery-selected-panel')!;
    const placeSelected=()=>{
      const row=list.querySelector<HTMLElement>('[data-copy]:has(input:checked)');
      const nested=d.clientWidth<900&&!!row&&row.style.display!=='none'&&!row.closest('[hidden]');
      panel.querySelector('h2')!.hidden=nested;
      panel.classList.toggle('page-panel',!nested);panel.classList.toggle('page-panel-content',!nested);
      if(nested){if(row.nextElementSibling!==panel)row.after(panel);}
      else if(panel.parentElement!==layout)layout.append(panel);
    };
    const resize=new ResizeObserver(placeSelected);resize.observe(d);d.addEventListener('close',()=>resize.disconnect(),{once:true});
    d.querySelectorAll<HTMLInputElement>('[name=recovery-copy]').forEach(input=>input.onchange=()=>{this.selected=copies[Number(input.value)];update();});
    const search=d.querySelector<HTMLInputElement>('[data-search]');
    const githubType=d.querySelector<HTMLSelectElement>('[data-github-type]');
    if(githubType)githubType.onchange=()=>{this.githubTab=githubType.value as typeof this.githubTab;this.selected=undefined;this.recoverScroll=0;back();};
    if(search){
      const filter=()=>{this.query=search.value;let visible=0;d.querySelectorAll<HTMLElement>('[data-copy]').forEach(row=>{const copy=copies[Number(row.dataset.copy)],match=[copy.label,copy.device,copy.revision,copy.captured].some(value=>value.toLowerCase().includes(this.query.toLowerCase()));row.style.display=match?'':'none';if(match)visible++;});d.querySelector<HTMLElement>('[data-no-copies]')!.hidden=visible>0;placeSelected();};
      search.oninput=filter;filter();
    }
    update();d.querySelector<HTMLElement>('.recovery-page-content')!.scrollTop=this.recoverScroll;
  }
  private sourcePreview(copy:DemoCopy,back:()=>void,embedded=false):void {
    const key=JSON.stringify(copy);
    if(this.preview?.key===key&&this.preview.dialog.open){
      if(this.activeSurface!==this.preview.dialog)this.activeSurface?.close();
      this.preview.dialog.inert=false;this.preview.dialog.dataset.recoveryActive='';this.activeSurface=this.preview.dialog;return;
    }
    this.finishPreview();
    const id=crypto.randomUUID(),database=`fnt-recovery-prototype-preview-${id}`;
    sessionStorage.setItem(database,JSON.stringify(copy));
    const d=this.show('Preview selected Fnt copy',`
      <p><strong>${esc(copy.label)}</strong> · ${esc(copy.revision)} ${badge('Read-only saved copy','neutral')}</p>
      ${copy.missingPhotos.length?note(`${copy.missingPhotos.length} of ${copy.requiredPhotos} photo files are missing from this copy. No current-gallery substitution.`,'warning'):''}
      <details class="recovery-preview-details"><summary>Source details and file availability</summary>${this.provenance(copy,`This browser · ${location.origin}`)}${this.scope(copy)}</details>
      ${embedded?note('<strong>Later Excel edits are ignored.</strong> This restores the embedded export-time snapshot, not edited cells from the Excel file.','warning'):''}
      <iframe title="Browse saved copy" class="recovery-preview-frame" src="./recovery.html?preview=${id}${recoveryPresentation?'&presentation=clean':''}"></iframe>
      ${footer('Back to sources',btn('restore','Review replacement','primary'),btn('compare','Compare'))}`,
      {back:()=>{this.finishPreview();back();},compare:()=>this.openComparison(copy,false,()=>this.sourcePreview(copy,back,embedded)),restore:()=>this.restoreConfirm(copy,()=>this.sourcePreview(copy,back,embedded))});
    d.classList.add('recovery-preview-dialog');
    this.preview={key,dialog:d};
    d.addEventListener('close',()=>{
      d.querySelector('iframe')?.remove();sessionStorage.removeItem(database);
      const request=indexedDB.deleteDatabase(database);
      request.onerror=()=>console.error('Could not clean up isolated saved-copy preview storage:',request.error);
    },{once:true});
  }
  private restoreConfirm(copy:DemoCopy,back:()=>void):void {
    const pinned=clone(copy),signature=JSON.stringify(copy);
    const d=this.show('Replace all Fnt data in this browser?',`
      ${this.facts(pinned,false)}
      <p>Target: <strong>${esc(location.origin)}</strong> · this browser's prototype data, including all tabs—not only the visible tab.</p>
      <p>Preserve the current copy first. Keep the existing demo sign-in, pause sync, and leave GitHub unchanged. No credentials are imported.</p>
      <label class="inline"><input type="checkbox" data-confirm> I understand that this replaces all Fnt tabs and food records in this browser${copy.missingPhotos.length?' and leaves the listed photo originals unavailable':''}.</label>
      ${footer('Back to selected source',btn('apply','Replace all Fnt data in this browser','danger'))}`,
      {back,apply:async()=>{
        if(this.applying)return;
        if(!d.querySelector<HTMLInputElement>('[data-confirm]')!.checked){d.querySelector<HTMLInputElement>('[data-confirm]')!.focus();return;}
        if(this.state.scenario==='stale'||JSON.stringify(copy)!==signature){this.failure('Source/destination revision changed. Replacement refused; reselect the source.',back);return;}
        this.applying=true;d.querySelector<HTMLButtonElement>('[data-do=apply]')!.disabled=true;
        try{await this.progress('Replacing prototype Fnt data',['Validate the pinned source','Preserve current data before replacement','Replace local data and pause sync'],async()=>{
          validateDemoCopy(pinned);validateBook(pinned.book);
          this.pauseAutomatic();await this.host.save();this.preserveCurrent('Before restore - '+pinned.label);
          await this.host.replace(pinned.book,'Prototype restore: '+pinned.label);
          this.state.currentPackage={assets:clone(pinned.assets),missingPhotos:[...pinned.missingPhotos],requiredPhotos:pinned.requiredPhotos};this.state.sync=this.state.connected?'paused':'disconnected';this.save();
          this.result(pinned.missingPhotos.length||!pinned.archive?'Synthetic restore complete - limited assets':'Synthetic restore complete',`
            <p>Replaced this browser's prototype data from <strong>${esc(pinned.label)}</strong> · ${esc(pinned.revision)}.</p>
            <p>Previous copy preserved in This browser recovery history. ${this.state.connected?'Sign-in retained; sync paused.':'Still signed out.'} GitHub unchanged.${pinned.missingPhotos.length?` ${pinned.missingPhotos.length} photo files remain unavailable.`:''}</p>`,
            {label:'Inspect local recovery',action:()=>this.history()});
        });}catch(error){this.failure(`Replacement not completed: ${error instanceof Error?error.message:String(error)}`,()=>this.restoreConfirm(pinned,back));}finally{this.applying=false;}
      }});
    const apply=d.querySelector<HTMLButtonElement>('[data-do=apply]')!;apply.disabled=true;
    d.querySelector<HTMLInputElement>('[data-confirm]')!.onchange=e=>{apply.disabled=!(e.target as HTMLInputElement).checked;};
  }
  history():void {
    this.intent='recover';this.recoverKind='browser';this.recoverWorkspace();
  }
  private async historyDownload(copy:DemoCopy):Promise<void> {
    if(this.applying)return;
    this.captureTime=new Date();
    const name=backupFilename(this.state.device,this.captureTime);this.applying=true;
    try{
      const destination=await this.saveDestination(name);
      if(destination.kind==='cancelled'){this.result('Save cancelled','<p>No file was written. The selected recovery source is unchanged.</p>');return;}
      if(destination.kind==='error'){this.failure(destination.message,()=>void this.historyDownload(copy),'Choose save location again');return;}
      await this.progress('Saving selected recovery backup',['Retain the original source capture and files','Save the selected package'],async()=>{
        const saved=await this.writeBackup(destination,name,JSON.stringify(copy,null,2));
        this.result('Recovery backup save result',`${saved}<p>Original source: ${esc(copy.label)} · ${esc(shortTime(copy.captured))}. Current Fnt data and recovery history are unchanged.</p>`);
      });
    }finally{this.applying=false;}
  }
  compareStart():void {
    this.file=undefined;this.fileName='';
    this.openComparison(this.githubCopies('latest')[0],false,()=>this.hub());
  }
  private openComparison(copy:DemoCopy,readOnly=false,back:()=>void=()=>this.hub(),session?:CompareSession,syncOperation=false):void {
    const inline=this.inlineHome?.open?this.inlineHome:undefined;
    const parent=this.preview?.dialog??inline,container=inline?.querySelector<HTMLElement>('.recovery-inline-workspace')??parent;
    const suspended=container?[...container.children].filter((node):node is HTMLElement=>node instanceof HTMLElement).map(node=>({node,display:node.style.display})):[];
    const chrome=inline?[inline.querySelector<HTMLElement>(':scope > .page-header'),...[...container!.parentElement!.children].filter((node):node is HTMLElement=>node instanceof HTMLElement&&node!==container)].filter((node):node is HTMLElement=>!!node).map(node=>({node,display:node.style.display})):[];
    chrome.forEach(({node})=>{node.style.display='none';});
    const containerMargin=container?.style.marginTop;
    if(container)container.style.marginTop='0px';
    const panelClasses=container?['page-panel','page-panel-content'].filter(name=>container.classList.contains(name)):[];
    if(container)container.classList.remove(...panelClasses);
    if(parent){parent.inert=false;if(!inline)parent.removeAttribute('data-recovery-active');suspended.forEach(({node})=>{node.style.display='none';});}
    else this.activeSurface?.close();
    this.activeSurface=undefined;
    const shell=document.createElement('section');shell.className='recovery-compare-shell';
    shell.innerHTML=`<header><strong>${readOnly?'Read-only previous review':'PROPOSED · Synthetic merge review'}</strong><span>${readOnly?'Inspect preserved sources and choices. Applying is disabled.':'Choose the values to keep. Review merge before Apply. Nothing is live.'}</span><button type="button" data-compare-close>Back to previous screen</button></header>`;
    (container??document.body).append(shell);
    if(inline){inline.querySelector<HTMLElement>('.recovery-inline-workspace')!.dataset.kind='compare';this.activeSurface=inline;}
    let disposeFrame:()=>void=()=>{},closed=false,applied=false,receipt:string|undefined;
    const close=()=>{
      if(closed)return false;
      if(!readOnly)this.rememberReview(context,applied?'applied':'draft');
      closed=true;parent?.removeEventListener('cancel',cancelComparison,true);
      disposeFrame();shell.remove();suspended.forEach(({node,display})=>{node.style.display=display;});chrome.forEach(({node,display})=>{node.style.display=display;});
      if(container){container.style.marginTop=containerMargin??'';container.classList.add(...panelClasses);}
      this.comparisonDispose=undefined;return true;
    };
    const cancelComparison=(event:Event)=>{if(event.target===parent){event.preventDefault();if(close())back();}};
    parent?.addEventListener('cancel',cancelComparison,true);
    shell.querySelector<HTMLButtonElement>('[data-compare-close]')!.onclick=()=>{if(close())back();};
    const left=session?.left??this.current();
    const latest=this.githubCopies('latest')[0];
    const knownSources=session?.known??[left,copy,latest,...clone(this.state.backups),...clone(this.state.commits??[])];
    const context:CompareSession=session??{left,known:knownSources};
    context.sources??={};context.currentAtOpen??=clone(this.host.current());context.destinationRevision??=this.state.syncedCopy?.revision;
    const source=(value:DemoCopy):ComparisonSource=>{
      const sourceId=crypto.randomUUID();context.sources![sourceId]=clone(value);
      return{sourceId,book:clone(value.book),kind:value.kind==='device'?'This device':recoveryDisplayText(value.label),label:recoveryPresentation&&value.kind==='device'?'This browser':value.path,revision:value.revision,freshness:recoveryDisplayText(`${shortTime(value.captured)} · ${scopeCounts(value).photos}/${value.requiredPhotos} synthetic photo files; ${scopeCounts(value).originals} original Excel files. Exact source package retained.`)};
    };
    let completedCopy:DemoCopy|undefined,completedUpdate=false,allowApply:((allowed:boolean)=>void)|undefined,preparation=0;
    const commits=clone(this.state.commits??[]);
    const readAvailable=()=>{if(!this.state.connected)throw Error('Sign in to read GitHub copies.');if(this.state.scenario==='offline')throw Error('Offline: no GitHub read attempted. Cached comparison sources remain available.');if(this.state.scenario==='error')throw Error('Simulated GitHub read failed (503). Current data and selected copies are unchanged.');};
    const comparison=mountWorkbookComparison(shell,{
      readOnly,
      local:source(left),remote:source(copy),
      readRemote:readOnly?undefined:async()=>{readAvailable();return source(latest);},
      review:{load:async()=>context.review,save:async review=>{
        if(!readOnly){
          const sameSources=review.left.sourceId===context.review?.left.sourceId&&review.right?.sourceId===context.review?.right?.sourceId;
          context.review={...clone(review),assetChoices:sameSources?context.review?.assetChoices:undefined};
        }
      }},
      readFile:async file=>{
        if(readOnly)throw Error('This preserved review is read-only.');
        if(file.size>64*1024*1024)throw Error('File exceeds the proposed 64 MiB limit. Nothing was read.');
        const parsed:unknown=JSON.parse(await file.text());validateDemoCopy(parsed);validateBook(parsed.book);
        const item={...parsed,label:file.name,path:file.name};knownSources.push(item);return source(item);
      },
      connection:readOnly?undefined:{connected:()=>this.state.connected,connect:()=>new Promise<boolean>(resolve=>{
        const done=(connected:boolean)=>{if(this.activeSurface!==parent)this.activeSurface?.close();this.activeSurface=parent;if(parent){parent.inert=false;parent.dataset.recoveryActive='';}resolve(connected);};
        this.connectFor(()=>done(true),'Compare saved GitHub sources',()=>done(false),parent);
      })},
      commits:readOnly?undefined:{
        list:async()=>{readAvailable();return{commits:commits.map(item=>({sha:item.revision,time:item.captured,message:item.label}))};},
        read:async entry=>{
          readAvailable();
          const item=commits.find(item=>item.revision===entry.sha);if(!item)throw Error('Synthetic commit no longer available.');
          return source(item);
        },
      },
      uploads:readOnly?undefined:{
        list:async()=>{readAvailable();return this.state.backups.map(item=>({path:item.path,sha:item.revision,time:item.captured,device:item.device,workbook:item.book.id}));},
        read:async entry=>{
          readAvailable();
          const item=this.state.backups.find(item=>item.path===entry.path);if(!item)throw Error('Synthetic backup no longer available.');
          knownSources.push(item);return source(item);
        },
        delete:async entry=>{readAvailable();this.state.backups=this.state.backups.filter(item=>item.path!==entry.path);this.save();},
      },
      syncDestination:()=>this.state.connected?'demo-user/fnt-private · main · fnt-data.json':undefined,
      additionalChanges:readOnly?undefined:(leftId,rightId)=>{
        const leftCopy=leftId?context.sources![leftId]:undefined,rightCopy=rightId?context.sources![rightId]:undefined;
        return!!leftCopy&&!!rightCopy&&JSON.stringify([leftCopy.assets,leftCopy.missingPhotos,leftCopy.requiredPhotos])!==JSON.stringify([rightCopy.assets,rightCopy.missingPhotos,rightCopy.requiredPhotos]);
      },
      prepareApply:readOnly?undefined:async(request,details,ready)=>{
        const generation=++preparation;
        if(completedCopy){ready(false);return;}
        allowApply=ready;
        const merged=request.choices.length?await mergeComparison(request.left,request.right,request.choices):clone(request.left);validateBook(merged);
        if(closed||generation!==preparation)return;
        const leftPackage=retainedComparisonSource(context.sources!,request.leftSourceId,request.left),rightPackage=retainedComparisonSource(context.sources!,request.rightSourceId,request.right);
        const sameSources=context.packageSourceIds?.left===request.leftSourceId&&context.packageSourceIds?.right===request.rightSourceId;
        const selections=sameSources&&context.packageMerge?context.packageMerge.selections:{};
        context.packageSourceIds={left:request.leftSourceId,right:request.rightSourceId};
        context.preparedDecision=JSON.stringify([request.leftSourceId,request.rightSourceId,request.choices]);
        context.packageMerge={left:leftPackage,right:rightPackage,book:merged,selections};
        this.comparisonPackageDetails(context,details,ready);
      },
      apply:readOnly?undefined:async request=>{
        if(completedCopy)throw Error('The merge was already applied. Save its status only; do not apply it again.');
        if(context.preparedDecision!==JSON.stringify([request.leftSourceId,request.rightSourceId,request.choices]))throw Error('The comparison decisions changed. Reopen the existing confirmation before applying.');
        const packageMerge=context.packageMerge;if(!packageMerge)throw Error('Review the selected package contents before applying.');
        retainedComparisonSource(context.sources!,request.leftSourceId,request.left);retainedComparisonSource(context.sources!,request.rightSourceId,request.right);
        const resolved=mergeRecoveryPackage(packageMerge.left,packageMerge.right,packageMerge.book,packageMerge.selections);
        if(resolved.conflicts.some(conflict=>!packageMerge.selections[conflict.key]))throw Error('Choose the retained bytes for every conflicting file.');
        const copy=resolved.copy,update=request.sync;
        if(update&&!this.state.connected)throw Error('Connect GitHub before requesting a synced-data update.');
        if(update&&['offline','error','oversize'].includes(this.state.scenario))throw Error('The simulated destination is unavailable. No reviewed result was written.');
        this.applying=true;
        try{
          this.save();
          if(JSON.stringify(this.host.current())!==JSON.stringify(context.currentAtOpen))throw Error('Browser data changed after this review opened. The sources and choices are retained; reopen against current data.');
          if(update&&context.destinationRevision!==this.state.syncedCopy?.revision)throw Error('The GitHub destination changed after this review opened. No reviewed result was written.');
          request.progress?.('Flush current saved data',1,6);this.pauseAutomatic();await this.host.save();
          if(update&&context.destinationRevision!==this.state.syncedCopy?.revision)throw Error('The GitHub destination changed while saving. No reviewed result was written.');
          this.preserveCurrent('Before comparison merge');request.progress?.('Current data preserved',2,6);
          await this.host.replace(copy.book,'Prototype comparison merge');completedCopy=copy;completedUpdate=update;
          request.progress?.('Reviewed data applied',3,6);
          receipt=this.finishComparisonApply(copy,update,context);applied=true;request.progress?.('Applied result saved and verified',6,6);
        }catch(error){
          if(completedCopy){
            allowApply?.(false);
            const details=comparison.document.querySelector<HTMLElement>('[data-apply-details]')!;
            const retry=comparison.document.createElement('button');retry.type='button';retry.textContent='Save applied-result status only';
            retry.onclick=()=>{
              retry.disabled=true;
              try{receipt=this.finishComparisonApply(completedCopy!,completedUpdate,context);applied=true;if(close()){back();this.result('Merge applied',receipt);}}
              catch(statusError){comparison.document.getElementById('apply-error')!.textContent=`The merge is already applied; status is still unsaved: ${String(statusError)}`;retry.disabled=false;}
            };
            details.append(retry);
            throw Error(`The merge was applied, but its status could not be confirmed: ${String(error)}. Do not apply again; use the status-only retry.`);
          }
          throw error;
        }finally{this.applying=false;}
      },
      close:()=>{
        if(close()){back();if(receipt)this.result('Merge applied',receipt);}
      },
    });
    disposeFrame=comparison.dispose;
    void comparison.ready.then(()=>{
      if(closed)return;
      const doc=comparison.document;
      if(inline)doc.body.style.setProperty('--dialog-padding','0px');
      if(!readOnly){
        doc.body.classList.add('recovery-source-actions');
        for(const side of ['left','right'] as const){
          const path=doc.getElementById(`${side}-source`)!;
          const fullPath=doc.createElement('span');
          doc.querySelector(`[aria-label="${side==='left'?'Left':'Right'} source details"]`)!.append(fullPath);
          const updatePath=()=>{path.title=path.textContent??'';fullPath.textContent=path.textContent;};
          updatePath();
          new MutationObserver(updatePath).observe(path,{childList:true,characterData:true,subtree:true});
        }
      }
      if(syncOperation||context.sync!==undefined)doc.querySelector<HTMLInputElement>('#apply-sync')!.checked=context.sync??true;
      doc.querySelectorAll<HTMLInputElement>('input[type=file]').forEach(input=>{input.title=recoveryPresentation?'Choose a backup file.':'Choose an Fnt recovery prototype backup file.';});
      if(readOnly){
        doc.querySelectorAll<HTMLButtonElement>('button.submit-decision,#review-submit,#apply-selection').forEach(button=>{button.disabled=true;button.title='This preserved review is read-only.';});
        doc.querySelectorAll<HTMLButtonElement|HTMLInputElement>('.source-actions button,.source-actions input,.pick-buttons button,.selection-actions button,.bulk-disclosure button,header.top button[aria-label=Sync]').forEach(control=>{control.disabled=true;});
        if(context.review?.assetChoices){
          const files=doc.createElement('p');files.textContent=`Preserved file decisions: ${Object.entries(context.review.assetChoices).map(([key,side])=>`${key} — ${side} package`).join('; ')}`;
          doc.querySelector('.source-details')!.append(files);
        }
      }
      const heading=doc.querySelector<HTMLElement>('header.top h1');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
    }).catch(error=>{
      console.error('Recovery comparison mount failed',error);
      if(close()){back();this.failure(`Comparison could not be opened: ${String(error)}`,()=>this.openComparison(copy,readOnly,back,context,syncOperation));}
    });
    this.comparisonDispose=()=>{if(close())back();};
  }
  private rememberReview(session:CompareSession,stage:'draft'|'prepared'|'applied'):void {
    if(!session.review||!session.sources)return;
    const review=clone(session.review),sources:Record<string,DemoCopy>={};
    for(const source of [review.left,review.right]){
      if(!source)continue;
      const copy=retainedComparisonSource(session.sources,source.sourceId,source.book);sources[source.sourceId!]=copy;
    }
    const previous=this.state.reviews.at(-1);
    if(previous?.stage===stage&&JSON.stringify(previous.review)===JSON.stringify(review))return;
    this.state.reviews.push({id:crypto.randomUUID(),captured:localCaptureTimestamp(),stage,review,sources});this.save();
  }
  private comparisonPackageDetails(session:CompareSession,details:HTMLElement,ready:(allowed:boolean)=>void):void {
    const packages=session.packageMerge!;
    const resolved=mergeRecoveryPackage(packages.left,packages.right,packages.book,packages.selections);
    details.innerHTML=`<p data-package-scope></p><p data-package-warning role="status"></p>
      ${resolved.conflicts.map((conflict,index)=>`<fieldset><legend>Choose bytes for ${esc(conflict.left.name)} (${conflict.left.kind})</legend>${(['left','right'] as const).map(side=>`<label class="source-actions"><input type="radio" name="comparison-asset-${index}" data-asset="${esc(conflict.key)}" value="${side}" ${packages.selections[conflict.key]===side?'checked':''}><span class="source-description dialog-title">${side==='left'?'Left':'Right'} package: ${esc(packages[side].path)} · ${esc(packages[side].revision)}</span></label>`).join('')}</fieldset>`).join('')}
      <p>Current data is preserved before applying. Available files come from the selected packages; identical bytes are deduplicated. Ordinary GitHub sync includes original Excel files and photo references, not photo file bytes.</p>`;
    const update=()=>{
      const result=mergeRecoveryPackage(packages.left,packages.right,packages.book,packages.selections),counts=scopeCounts(result.copy);
      const pending=result.conflicts.filter(conflict=>!packages.selections[conflict.key]),pendingPhotos=new Set(pending.filter(conflict=>conflict.left.kind==='photo').map(conflict=>conflict.left.name));
      const missing=result.copy.missingPhotos.filter(name=>!pendingPhotos.has(name));
      details.querySelector<HTMLElement>('[data-package-scope]')!.textContent=`${counts.tabs} tabs · ${counts.records} food records · ${counts.photos}/${result.copy.requiredPhotos} photo files available · ${counts.originals} original Excel files`;
      const warning=details.querySelector<HTMLElement>('[data-package-warning]')!;
      warning.textContent=[pending.length?`${pending.length} file source ${pending.length===1?'choice is':'choices are'} pending; these files are not missing.`:'',missing.length?`${missing.length} photo files are genuinely unavailable: ${missing.join(', ')}.`:''].filter(Boolean).join(' ');
      warning.hidden=!warning.textContent;ready(pending.length===0);
    };
    details.querySelectorAll<HTMLInputElement>('[data-asset]').forEach(input=>input.onchange=()=>{
      if(!input.checked)return;
      packages.selections[input.dataset.asset!]=input.value==='right'?'right':'left';
      if(session.review)session.review.assetChoices={...packages.selections};update();
    });
    update();
  }
  private finishComparisonApply(copy:DemoCopy,update:boolean,session:CompareSession):string {
    if(!session.appliedProjection){
      if(update)this.updateSyncedCopy(copy);
      this.state.currentPackage={assets:clone(copy.assets),missingPhotos:[...copy.missingPhotos],requiredPhotos:copy.requiredPhotos};
      this.state.pendingBook=undefined;this.state.syncConflict=undefined;
      if(update)this.state.syncBase=clone(this.state.syncedCopy!);
      this.state.sync=this.state.connected?'paused':'disconnected';session.appliedProjection=true;
    }
    this.rememberReview(session,'applied');this.save();
    if(update){
      const stored=JSON.parse(localStorage.getItem(storageKey)!) as DemoState;
      if(JSON.stringify(stored.syncedCopy?.book)!==JSON.stringify(copy.book))throw Error('The saved GitHub source does not match the reviewed result.');
    }
    return`<p>Comparison result saved. Previous data and selected file bytes preserved. ${update?'The simulated GitHub data source matches the reviewed result; photo bytes were not transferred.':'GitHub unchanged.'} Auto-sync remains paused.</p>`;
  }
  sync():void {
    this.intent='sync';this.finishPreview();
    const copy=this.githubCopies('latest')[0],counts=scopeCounts(this.current());
    const initial=!this.state.syncBase;
    const d=this.show(recoveryTitle,`
      ${this.workspaceHeader('sync')}
      <section class="page-panel page-panel-content"><h2>Sync with GitHub</h2>
      <p class="muted">demo-user/fnt-private · main · fnt-data.json · ${esc(copy.revision)}</p>
      <details ${!this.state.connected?'open':''}><summary>GitHub connection and token</summary>${this.connectionFields()}</details>
      <p>${counts.tabs} tabs · ${counts.records} food records · ${counts.originals} original Excel files</p>
      <p class="muted">Photo references are included. Photo file bytes need a separate transfer or full backup.</p>
      ${initial?`<fieldset><legend>Starting data for this destination</legend>
        <label class="inline"><input type="radio" name="sync-start" value="device" ${this.setupSource==='device'?'checked':''}>Use this browser's data · replace the initial GitHub data copy when enabling</label>
        <label class="inline"><input type="radio" name="sync-start" value="remote" ${this.setupSource==='remote'?'checked':''}>Use the saved GitHub data · preserve this browser's current data first</label>
        </fieldset><p>Choose the initial source explicitly. This is destination setup, not a merge conflict.</p>`:''}
      <p data-sync-status role="status"></p>
      <div class="button-row">
        ${!this.state.connected?btn('connect-sync','Connect GitHub','primary'):!this.state.autoSync&&!this.state.syncConflict?btn('enable-sync',initial?'Enable auto-sync':'Resume auto-sync','primary'):this.state.autoSync?btn('pause-auto','Pause auto-sync'):''}
        ${this.state.autoSync?btn('sync-now','Sync now'):''}${btn('recheck-auto','Recheck GitHub')}${btn('previous-auto','Previous reviews')}
        ${this.state.syncConflict?btn('resolve-conflict','Resolve conflicting edits','primary'):''}
      </div>
      <p class="muted">Signing in does not enable updates. After enabling, saved edits publish automatically; compatible remote edits merge automatically. Network errors keep changes pending. Compare is only needed for conflicting edits.</p>
      <details><summary>Destination and baseline</summary>${this.provenance(copy,'demo-user/fnt-private · main · fnt-data.json')}<p>Baseline: ${esc(this.state.syncBase?.revision??'Not bound yet')}</p></details></section>
      ${this.workspaceExtras()}${footer('Return to app')}`,
      {...this.workspaceActions(),back:()=>this.activeSurface?.close(),
        'connect-sync':()=>this.connectFor(()=>this.sync(),'Set up automatic sync',()=>this.sync()),
        'enable-sync':()=>this.enableAutomatic(copy.revision),'pause-auto':()=>{this.pauseAutomatic();this.sync();},
        'sync-now':()=>{this.state.sync='pending';this.state.syncError=undefined;this.localSaved(clone(this.host.current()));},
        'recheck-auto':()=>this.recheck(),
        'previous-auto':()=>this.previousReviews(),
        'resolve-conflict':()=>{const conflict=this.state.syncConflict;if(!conflict)throw Error('No conflicting source pair is retained.');this.openComparison(conflict.remote,false,()=>this.sync(),{left:clone(conflict.local),known:[clone(conflict.local),clone(conflict.remote)],sync:true},true);}},
      'PROPOSED EXPERIENCE',true);
    this.bindWorkspace(d);
    const enable=d.querySelector<HTMLButtonElement>('[data-do=enable-sync]');
    if(enable)enable.disabled=initial&&!this.setupSource;
    d.querySelectorAll<HTMLInputElement>('[name=sync-start]').forEach(input=>input.onchange=()=>{this.setupSource=input.value as 'device'|'remote';if(enable)enable.disabled=false;});
    this.syncStatus();
  }
  connection():void {
    const d=this.show('GitHub connection and sync',`
      <div class="recovery-status"><div><small>CONNECTION</small><b>${this.state.connected?'Signed in · demo-user':'Signed out'}</b><span>${recoveryPresentation?'demo-user/fnt-private':'Synthetic account only'}</span></div><div><small>SYNC</small><b>${esc(this.state.sync)}</b><span>${recoveryPresentation?'Sync state for this browser':'No live automation'}</span></div><div><small>FULL BACKUP</small><b>Separate action</b><span>Includes available file bytes</span></div></div>
      ${this.connectionFields()}
      <label class="inline"><input type="checkbox" data-remember ${this.state.remember?'checked':''}>Stay signed in on this browser</label>
      <p class="muted" data-review-only>No real token is requested or stored. This checkbox changes only a prototype preference.</p>
      ${note('Ordinary sync: all tabs and food records + original imported Excel files. Photo references are included; photo file bytes require separate transfer or a full backup.')}
      <div class="recovery-linklist">
      ${btn('browse',this.state.connected?'Browse saved GitHub copies':'Connect to browse GitHub copies')}
      ${btn('sync','Connect and sync Fnt tabs and records…')}
      ${btn('pause',this.state.autoSync?'Pause auto-sync':'Set up / resume auto-sync')}
      ${btn('recheck','Recheck GitHub')}
      ${btn('previous','Previous comparison reviews')}
      ${btn('disconnect','Disconnect this device…')}
      ${this.state.legacy?btn('migration','Finish GitHub filename migration…'):''}
      </div>${footer('Back to hub')}`,
      {back:()=>this.hub(),browse:()=>this.state.connected?this.githubPicker():this.connectFor(()=>this.githubPicker()),sync:()=>this.sync(),pause:()=>{
        if(!this.state.autoSync)this.sync();else{this.pauseAutomatic();this.connection();}
      },recheck:()=>this.recheck(),previous:()=>this.previousReviews(),disconnect:()=>this.disconnect(),migration:()=>this.migration()});
    d.querySelector<HTMLInputElement>('[data-remember]')!.onchange=e=>{this.state.remember=(e.target as HTMLInputElement).checked;this.save();};
  }
  private connectFor(next:()=>void|Promise<void>,operation='Browse GitHub copies',back:()=>void=()=>this.hub(),preserve?:HTMLDialogElement):void {
    if(this.state.connected){void next();return;}
    const d=this.show('Sign in to GitHub',`
      <p>Sign-in does not start sync.</p>
      ${recoveryPresentation?'':note('Demo sign-in only. Do not enter a real GitHub token. The synthetic account and destination cannot access any repository.')}
      ${this.connectionFields()}
      <label class="inline"><input type="checkbox" data-remember ${this.state.remember?'checked':''}>Remember on this trusted device</label>
      <p>Account: demo-user · demo-user/fnt-private · main.</p><p>Return to <strong>${esc(operation)}</strong> to continue. Sign-in itself does not upload, replace data or resume sync.</p>
      ${footer('Cancel sign-in',btn('connect','Sign in and return','primary'))}`,
      {back,connect:async()=>{this.state.connected=true;if(this.state.sync==='disconnected')this.state.sync='paused';this.save();await next();}},'PROPOSED EXPERIENCE',false,undefined,preserve);
    const close=d.querySelector<HTMLButtonElement>('.close')!;close.setAttribute('aria-label','Cancel sign-in');close.title='Cancel sign-in';close.onclick=back;
    d.querySelector<HTMLInputElement>('[data-remember]')!.onchange=event=>{this.state.remember=(event.target as HTMLInputElement).checked;this.save();};
  }
  private connectionFields():string {
    return `
      <label>Personal repository owner<input value="demo-user" readonly></label>
      <label>Private data repository<input value="fnt-private" readonly></label>
      <label>Existing branch<input value="main" readonly></label>
      <label>JSON path<input value="fnt-data.json" readonly></label>
      <label>Fine-grained token · Contents read/write for this data repository<input type="password" value="demo-token-not-a-credential" readonly autocomplete="off" aria-describedby="demo-token-help"></label>
      <p id="demo-token-help">Token access: Contents read/write, restricted to this private data repository. Credentials are excluded from backups.</p>`;
  }
  private async recheck():Promise<void> {
    if(!this.state.connected){this.failure('Sign in before rechecking GitHub. No credentials were imported by restore.',()=>this.connection());return;}
    if(!this.networkCheck(()=>this.connection()))return;
    const before=clone(this.state.syncedCopy!);this.save();const latest=clone(this.state.syncedCopy!);
    const result=this.state.syncBase?await reconcileRecoveryBooks(this.state.syncBase.book,this.host.current(),latest.book):undefined;
    if(result?.conflicts.length){this.pauseAutomatic();this.state.sync='conflict';this.state.syncConflict={base:clone(this.state.syncBase!),local:this.current(),remote:latest};this.save();}
    const automatic=!!result&&!result.conflicts.length&&this.state.autoSync;
    if(automatic){this.localSaved(clone(this.host.current()));await this.syncJob;}
    this.syncStatus();
    this.result('GitHub source rechecked',`
      <p>Previously read revision: ${esc(before.revision)}. Current revision: ${esc(latest.revision)}.</p>
      <p>${result?.conflicts.length?'Conflicting edits detected; both copies retained and publishing paused.':!result?'Initial source binding is still needed.':before.revision===latest.revision?'No newer saved source found.':'Compatible changes detected; manual comparison is not required.'} ${automatic?'Automatic sync reconciled saved data; see its status for the acknowledgment or pending error.':'Local data was not replaced by this read.'}</p>
      `,result?.conflicts.length?{label:'Resolve conflicting edits',action:()=>{
        const conflict=this.state.syncConflict;if(!conflict)throw Error('The retained conflict is no longer available.');
        this.openComparison(conflict.remote,false,()=>this.sync(),{left:clone(conflict.local),known:[clone(conflict.local),clone(conflict.remote)],sync:true},true);
      }}:undefined);
  }
  private previousReviews():void {
    const reviews=[...this.state.reviews].reverse(),actions:Record<string,()=>void>={back:()=>this.sync()};
    reviews.forEach((item,index)=>actions[`review-${index}`]=()=>{
      const left=retainedComparisonSource(item.sources,item.review.left.sourceId,item.review.left.book),right=item.review.right?retainedComparisonSource(item.sources,item.review.right.sourceId,item.review.right.book):left;
      this.openComparison(right,true,()=>this.previousReviews(),{left,known:Object.values(item.sources),sources:clone(item.sources),review:clone(item.review)});
    });
    this.show('Previous comparison reviews',`
      <p>Exact source pairs and choices saved when leaving or applying a comparison. Reopening is read-only; later source changes do not rewrite these records.</p>
      ${reviews.length?reviews.map((item,index)=>`<div class="recovery-source-row"><div><strong>${esc(shortTime(item.captured))} · ${item.stage}</strong><p>${esc(item.review.left.label)} ↔ ${esc(item.review.right?.label??'No right source')} · ${item.review.view?.choices.length??0} choices</p></div>${btn(`review-${index}`,'Open read-only')}</div>`).join(''):'<p>No previous comparison reviews have been saved.</p>'}
      ${footer('Back to sync')}`,actions);
  }
  private disconnect():void {
    this.show('Disconnect this device?',`
      <p>Keep all current Fnt tabs and food records in this browser. Remove the demo connection and remembered sign-in preference from this browser only.</p>
      ${note('This does not delete remote Fnt data, GitHub backups, photos, or other devices. It is not the same as Pause.')}
      ${footer('Cancel',btn('disconnect','Disconnect this device','danger'))}`,
      {back:()=>this.connection(),disconnect:()=>{this.pauseAutomatic();this.state.connected=false;this.state.remember=false;this.state.sync='disconnected';this.save();this.result('Demo device disconnected','<p>Current local tabs and files retained. Demo connection and remembered sign-in preference removed. No remote deletion or real credential access occurred.</p>');}});
  }
  private importStart():void {
    this.show('Import Excel data',`
      <div class="recovery-linklist">${btn('ingredients','Import Ingredients from Excel… <small>Add/merge · retain other tabs</small>')}${btn('meals','Import Meals from Excel… <small>Preserve previous Meals and matching policy</small>')}${btn('master','Import Master from Excel… <small>Preview and resolve identity conflicts first</small>')}</div>
      <details><summary>Advanced import</summary><div class="recovery-linklist">${btn('replace','Replace this device from an Excel file…')}</div></details>
      ${footer('Back to hub')}`,
      {back:()=>this.hub(),ingredients:()=>this.importSource('Ingredients'),meals:()=>this.importSource('Meals'),master:()=>this.importSource('Master'),replace:()=>this.importSource('Replace all')});
  }
  private importSource(target:'Ingredients'|'Meals'|'Master'|'Replace all'):void {
    this.show(target==='Replace all'?'Replace this device from an Excel file':`Import ${target} from Excel`,`
      <p>File selection does not import data.</p>
      ${note('Only generated demo Excel fixtures are used. Real personal files are outside this prototype.')}
      <div class="recovery-linklist">${btn('choose','Choose synthetic Excel fixture <small>'+esc(target.toLowerCase().replace(' ','-'))+'-demo.xlsx</small>')}${target==='Meals'?btn('attached','Use attached original <small>meals-original-demo.xlsx · Nov 28, 9:05 AM</small>'):''}</div>
      <p class="muted">Attached original means the file as imported, not current Fnt edits. The preview states exact target behavior.</p>
      ${footer('Back to imports')}`,
      {back:()=>this.importStart(),choose:()=>this.importPreview(target,false),attached:()=>this.importPreview(target,true)});
  }
  private importRows(target:'Ingredients'|'Meals'|'Master'):(string|number)[][] {
    if(target==='Ingredients')return [
      ['Roasted zucchini',100,17,1.2,'g','=[@[Calories (kcal)]]/[@[Serving (g)]]'],
      ['Cooked lentils',100,116,9,'g','=[@[Calories (kcal)]]/[@[Serving (g)]]'],
      ['Red bell pepper',100,31,1,'g','=[@[Calories (kcal)]]/[@[Serving (g)]]'],
    ];
    if(target==='Meals')return [
      ['Demo roasted vegetables','baby spinach',30,7,'Imported synthetic fixture'],
      ['Demo grain bowl','red lentils',180,209,'Imported synthetic fixture'],
    ];
    return [
      ['2026-11-28','Demo roasted vegetables',100,17,1.2,'Imported manual nutrition'],
      ['2026-11-28','Demo grain bowl',180,209,17,'Imported manual nutrition'],
      ['2026-11-28','Greek yogurt',170,100,17,'Explicitly reviewed ingredient identity'],
      ['2026-11-28','Red bell pepper',100,31,1,'Imported manual nutrition'],
    ];
  }
  private importPreview(target:'Ingredients'|'Meals'|'Master'|'Replace all',attached:boolean,resolve=false):void {
    if(this.state.importedFixtures?.includes(target+':'+attached)){
      this.show('Unchanged source already imported',`${note('This exact synthetic source was already imported for '+esc(target)+'. Importing it again would duplicate records. Choose an updated source deliberately or restore the pre-import recovery copy.','warning')}${footer('Back to imports',btn('history','Open local recovery history'))}`,
        {back:()=>this.importStart(),history:()=>this.history()});
      return;
    }
    const master=target==='Master',replace=target==='Replace all',conflict=master&&!resolve;
    const incoming=replace?[]:this.importRows(target),rows=replace?scopeCounts(makeCopy(createRecoveryDemo())).records:incoming.length;
    const ingredientSheet=this.host.current().sheets.find(sheet=>sheet.name==='Ingredients')!,ingredientCount=allTables(this.host.current()).find(table=>table.sheet===ingredientSheet.id)!.rows.length;
    const detail=target==='Ingredients'?`Add 3 synthetic Ingredients records; retain ${ingredientCount} existing Ingredients and every other tab. No silent duplicate-source import.`:
      target==='Meals'?'Replace current Meals with 2 synthetic records. Preserve the prior Meals table as Meals_PreImport. Match ingredient labels using the first case-insensitive Ingredients match from the top; unmatched text stays manual.':
      master?'Add 4 synthetic Master records without replacing other tabs. Ambiguous source identity blocks the entire import until resolved.':
      'Replace every Fnt tab and food record with the supported Excel projection. No photo file bytes supplied by this Excel fixture.';
    this.show(`${target==='Replace all'?'Excel replacement':target+' import'} preview`,`
      <p>${attached?'Attached unchanged original':'Chosen synthetic Excel fixture'} · ${rows} incoming records</p>
      ${note(esc(detail),replace?'danger':'')}
      <table class="recovery-import-table"><thead><tr><th>Incoming record</th><th>Action</th><th>Target</th></tr></thead><tbody>
      ${replace?`<tr><td>All fixture tabs · ${rows} food records</td><td>Replace copy</td><td>All Fnt data</td></tr>`:incoming.map(row=>`<tr><td>${esc(row[master?1:0])}</td><td>${conflict&&row[1]==='Greek yogurt'?'Identity review required':master?'Retain reviewed manual nutrition':target==='Meals'?'Replace current Meals record':'Add record'}</td><td>${esc(target)}</td></tr>`).join('')}</tbody></table>
      ${conflict?note('One ambiguous “Greek yogurt” match. Import blocked. Choose a named source identity; no automatic first-match policy for Master.','warning'):note('Preflight ready. Current data is still unchanged. A pre-import recovery archive is created before apply; demo sync disconnects afterward.')}
      ${conflict?`<div class="button-row">${btn('resolve','Resolve: use Ingredients / Greek yogurt (row 2)')}</div>`:''}
      <p>${master?'Master: explicit identities, no fallback on ambiguous matches.':target==='Meals'?'Meals: matching policy is disclosed; old Meals retained.':''} Available original fixtures remain separate from later Fnt edits. This selected row fixture does not supply new original-file or photo bytes.</p>
      ${footer('Back to source',conflict?'':btn('apply',replace?'Review whole-copy replacement…':`Import reviewed ${target} data…`,'primary'),btn('report','Download import review report'))}`,
      {back:()=>this.importSource(target),resolve:()=>this.importPreview(target,attached,true),report:()=>this.download('synthetic-import-review.json',JSON.stringify({synthetic:true,notABackup:true,target,incomingRecords:rows,conflict,applied:false})),apply:()=>this.importConfirm(target,attached)},'EXISTING IMPORT TARGETS · PROPOSED CONSISTENT PREFLIGHT');
  }
  private importConfirm(target:'Ingredients'|'Meals'|'Master'|'Replace all',attached:boolean):void {
    const d=this.show('Confirm reviewed Excel import',`
      ${note(target==='Replace all'?'Whole-copy replacement: all current synthetic Fnt tabs and records will be replaced.':'Only '+esc(target)+' is affected; other current Fnt tabs are retained.',target==='Replace all'?'danger':'warning')}
      <p>Full pre-import synthetic recovery is preserved first. Demo sync disconnects after apply. ${target==='Replace all'?'No original-file or photo bytes are supplied; previous files remain in the pre-import recovery copy.':'Available original files retained.'} No remote update.</p>
      ${footer('Back to preview',btn('apply',target==='Replace all'?'Replace all Fnt data in this browser':`Import reviewed ${target} data`,'danger'))}`,
      {back:()=>this.importPreview(target,attached,true),apply:async()=>{
        if(this.applying)return;
        this.applying=true;d.querySelector<HTMLButtonElement>('[data-do=apply]')!.disabled=true;
        let replacing=false,applied=false;
        const finish=()=>{
          this.save();
          this.result('Synthetic import applied',`<p>Real prototype grid updated for ${esc(target)}. Pre-import recovery retained; demo sync disconnected. No real Excel file, production data or GitHub was read or written.</p>`);
        };
        try{
        this.pauseAutomatic();await this.host.save();
        const book=target==='Replace all'?createRecoveryDemo():clone(this.host.current());
        if(target!=='Replace all'){
          const sheet=book.sheets.find(s=>s.name===target)!,table=allTables(book).find(t=>t.sheet===sheet.id)!;
          if(target==='Meals'){
            const previousName=uniqueName([...allSheets(book).map(s=>s.name),...allTables(book).map(t=>t.name)],'Meals_PreImport');
            const previousSheet=duplicateSheet(book,sheet);previousSheet.name=previousName;
            const previous=book.tables.find(t=>t.sheet===previousSheet.id)!;previous.name=previousName;
            for(const row of table.rows)for(const column of sheet.columns)delete sheet.cells[key(row,column.id)];
            table.rows=[];
          }
          for(const values of this.importRows(target)){
            const row=sheet.rows.find(r=>!allTables(book).some(t=>t.sheet===sheet.id&&(t.header===r.id||t.rows.includes(r.id))))!;
            table.rows.push(row.id);
            values.forEach((value,index)=>{
              if(target==='Meals'&&index===1){
                const ingredients=book.sheets.find(s=>s.name==='Ingredients')!,ingredientsTable=allTables(book).find(t=>t.sheet===ingredients.id)!;
                const match=ingredientsTable.rows.map(id=>ingredients.cells[key(id,ingredients.columns[0].id)]?.value).find(label=>String(label??'').trim().toLowerCase()===String(value).trim().toLowerCase());
                if(match!==undefined)value=String(match);
              }
              setInput(book,sheet,row.id,sheet.columns[index].id,String(value));
            });
          }
        }
        this.preserveCurrent('Before '+target+' import');
        replacing=true;await this.host.replace(book,'Prototype reviewed '+target+' import');applied=true;this.state.sync='disconnected';this.state.connected=false;
        this.state.importedFixtures??=[];this.state.importedFixtures.push(target+':'+attached);
        if(target==='Replace all'){
          const source=makeCopy(book);
          this.state.currentPackage={assets:[],missingPhotos:source.assets.filter(asset=>asset.kind==='photo').map(asset=>asset.name),requiredPhotos:source.requiredPhotos};
        }
        finish();
        }catch(error){
          const message=error instanceof Error?error.message:String(error);
          if(applied)this.failure(`Import data changed, but final status could not be saved: ${message}. Previous data is preserved. Retry saves status only; it does not import again.`,finish,'Retry saving import status');
          else if(replacing)this.failure(`Replacement began but completion was not confirmed: ${message}. Current data may have changed. Inspect the preserved recovery copy before trying another replacement.`,()=>this.history(),'Inspect preserved recovery');
          else this.failure(`Import not completed: ${message}`,()=>this.importConfirm(target,attached));
        }finally{this.applying=false;}
      }});
  }
  private exportStart():void {
    this.show('Download Excel files',`
      <div class="recovery-linklist">
      ${btn('excel','Export to Excel… <small>Supported projection + embedded Fnt archive</small>')}
      ${btn('original','Download original imported Excel file… <small>Unchanged source · not current Fnt edits</small>')}
      ${btn('embedded','Restore embedded Fnt backup from Excel… <small>Ignores later Excel edits · local replacement</small>')}
      ${btn('backup','Download full Fnt backup… <small>Preferred native recovery package</small>')}
      </div>${footer('Back to hub')}`,
      {back:()=>this.hub(),excel:()=>this.excelExport(),original:()=>this.originals(),embedded:()=>this.filePicker('embedded'),backup:()=>this.backup('download')});
  }
  private excelExport():void {
    this.show('Export to Excel',`
      <p>Supported cells, formulas, tables and formatting, with an embedded Fnt snapshot.</p>
      ${this.scope(this.current())}
      ${note('Not full Excel presentation fidelity: charts, merged layouts, print settings and other unsupported presentation remain in archived originals. Other apps can remove embedded metadata. Keep a separate native backup.','warning')}
      <p>Privacy: the embedded native archive can include hidden supporting tabs and stored original files. Nothing is uploaded. Proposed import safety boundary: 30 MiB.</p>
      ${footer('Back to exports',btn('download','Download Excel export','primary'))}`,
      {back:()=>this.exportStart(),download:async()=>{
        if(this.state.scenario==='oversize'){this.failure('Synthetic export exceeds the 30 MiB safe reimport boundary. No file was produced.',()=>this.excelExport());return;}
        const copy=this.current(),run=async()=>{
          const {exportXlsx}=await import('./xlsx-export');
          const bytes=await exportXlsx({format:'fnt-backup',version:1,state:{book:clone(this.host.current()),version:1,pending:[],updated:new Date().toISOString()},originals:[]});
          this.download('synthetic-fnt-export.xlsx',bytes,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          this.result('Synthetic Excel export requested','<p>A real XLSX generated by Fnt’s existing exporter was offered for download. It embeds the synthetic tabs only. Proposed richer demo asset package is shown for UX review but is not embedded by the existing exporter.</p>');
        };
        if(copy.missingPhotos.length)this.missingWarning(copy,run,()=>this.excelExport());else await run();
      }},'EXISTING EXCEL EXPORT · PROPOSED COMPLETENESS REVIEW');
  }
  private originals():void {
    const available=this.current().assets.filter(asset=>asset.kind==='excel');
    this.show('Original imported Excel files',`
      <p>Original imported files. Subsequent Fnt edits and photos are not included.</p>
      ${available.map((asset,i)=>`<article class="recovery-history-row"><header><b>${esc(asset.name)}</b>${badge('Synthetic original','neutral')}</header><p>Generated fixture · captured Nov 28, 2026 · contains synthetic Fnt tables</p>${btn(`file-${i}`,'Download original file')}</article>`).join('')||note('No original imported Excel files are available in this restored copy. Files from the previous copy were not silently substituted.','warning')}
      ${footer('Back to exports')}`,
      {back:()=>this.exportStart(),...Object.fromEntries(available.map((asset,i)=>[`file-${i}`,()=>{
        this.download(asset.name,Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      }]))});
  }
  private remoteReplace():void {
    const inspected=this.githubCopies('latest')[0];
    const d=this.show('Replace synced Fnt data on GitHub',`
      ${note('<strong>Not a backup.</strong> Replaces the shared current sync copy that other devices may later receive. Existing independent backups and Git history are not erased.','danger')}
      <dl class="recovery-meta"><dt>Destination</dt><dd>demo-user/fnt-private · main · fnt-data.json</dd><dt>Inspected head</dt><dd>${esc(inspected.revision)}</dd><dt>Local source</dt><dd>${esc(this.state.device)} · current synthetic tabs</dd></dl>
      <p>Transfers: all ${scopeCounts(this.current()).tabs} tabs and ${scopeCounts(this.current()).records} food records + 2 original Excel files. <strong>No photo file bytes.</strong></p>
      <p>Preserve the displaced remote revision locally first. Recheck current head before the simulated write. Sync stays paused afterward.</p>
      <label class="inline"><input type="checkbox" data-confirm>I understand this replaces the shared synced copy, not a separate backup.</label>
      ${footer('Cancel',btn('apply','Replace synced Fnt data','danger'))}`,
      {back:()=>this.hub(),apply:()=>{
        if(!d.querySelector<HTMLInputElement>('[data-confirm]')!.checked)return;
        if(!this.networkCheck(()=>this.remoteReplace()))return;
        if(this.state.scenario==='stale'||this.githubCopies('latest')[0].revision!==inspected.revision){this.failure('GitHub head changed after inspection. Conditional replacement refused; no overwritten remote result is claimed.',()=>this.remoteReplace());return;}
        this.pauseAutomatic();const old=this.githubCopies('latest')[0];old.label='Displaced synced copy - simulation';old.kind='checkpoint';this.state.history.unshift(old);this.updateSyncedCopy(this.current());this.state.sync='paused';this.save();
        this.result('Shared-copy replacement simulated','<p>No live GitHub write occurred. Demo displaced revision retained in local history. Tabs and records + originals were in simulated sync scope; photo files were excluded. Demo sync remains paused.</p>');
      }});
    const apply=d.querySelector<HTMLButtonElement>('[data-do=apply]')!;apply.disabled=true;
    d.querySelector<HTMLInputElement>('[data-confirm]')!.onchange=e=>{apply.disabled=!(e.target as HTMLInputElement).checked;};
  }
  private migration():void {
    this.show('Finish GitHub filename migration',`
      <table class="recovery-import-table"><thead><tr><th>Source</th><th>State</th></tr></thead><tbody><tr><td>This browser</td><td>${scopeCounts(this.current()).records} synthetic records</td></tr><tr><td>legacy-nutrition.json</td><td>Older copy · demo-9e72c31</td></tr><tr><td>fnt-data.json</td><td>Current canonical copy · demo-48bc19d</td></tr></tbody></table>
      ${note('Legacy file is retained in every branch. Sync stays paused. No photo bytes transferred. No automatic direction is chosen.','warning')}
      <div class="recovery-linklist">${btn('create','Create fnt-data.json from this device <small>Demo branch: canonical file absent</small>')}${btn('canonical','Replace this device with fnt-data.json')}${btn('remote','Replace fnt-data.json with this browser’s Fnt data')}${btn('legacy','Replace this device with legacy-nutrition.json')}</div>
      ${footer('Back to hub')}`,
      {back:()=>this.hub(),create:()=>this.migrationCreate(),canonical:()=>this.sourcePreview({...this.current(),label:'Canonical fnt-data.json - demo',path:'main / fnt-data.json'},()=>this.migration()),remote:()=>this.remoteReplace(),legacy:()=>this.sourcePreview(historicalCopy(this.host.current()),()=>this.migration())});
  }
  private migrationCreate():void {
    this.show('Create canonical synced file',`
      ${note('Scenario: fnt-data.json does not exist. Create it from this device without deleting the legacy file. This is migration, not an independent full backup.','warning')}
      <p>All tabs, food records and original Excel attachments; photo files excluded. A real implementation must refuse if the target appears concurrently.</p>
      ${footer('Back to migration',btn('create','Create fnt-data.json from this device','primary'))}`,
      {back:()=>this.migration(),create:()=>{
        if(!this.networkCheck(()=>this.migrationCreate()))return;
        if(this.state.scenario==='stale'){this.failure('Canonical file appeared after preview. Create-if-absent refused; re-read both sources.',()=>this.migration());return;}
        this.pauseAutomatic();this.state.legacy=false;this.state.sync='paused';this.save();
        this.result('Filename migration simulated','<p>Canonical-file creation simulated only. Legacy source retained. Demo migration task cleared; sync paused.</p>');
      }});
  }
  private settings():void {
    const d=this.show('Settings',`
      <label>Fnt data title<input data-title value="${esc(this.host.current().title)}" maxlength="120"></label>
      <p>Names the entire collection of tabs and records, not only the current tab. Renaming is not a backup.</p>
      ${btn('title','Save title','primary')}
      <section class="recovery-section"><h2>Protect browser storage</h2><p>Reduces automatic eviction risk if the browser grants it. Does not protect against manual deletion, device loss, corruption or app errors. <strong>Not a backup.</strong></p>${btn('persist','Request protection (simulation)')}</section>
      <section class="recovery-section"><h2>App updates</h2><p>“Save locally and reload app” updates application code. It does not create an independent backup or prove photo sync. Service workers and automatic migrations are disabled in this demo.</p>${btn('reload','Save locally and reload app…')}</section>
      ${footer('Back to hub')}`,
      {back:()=>this.hub(),title:async()=>{
        const value=d.querySelector<HTMLInputElement>('[data-title]')!.value.trim();if(!value)return;
        const book=clone(this.host.current());book.title=value;await this.host.replace(book,'Prototype title change');this.result('Synthetic title saved','<p>Entire Fnt collection renamed in prototype storage only. No backup or remote update was created.</p>');
      },persist:()=>this.result('Storage protection simulation','<p>Demo outcome: browser did not grant persistent storage. No real permission was requested. Keep independent backup files.</p>'),reload:()=>this.reload()});
  }
  private reload():void {
    this.show('Save locally and reload app',`
      ${note('Application update only. Not a full backup. Demo sync is '+esc(this.state.sync)+'. No photo transfer is performed.','warning')}
      <p>Only already-saved synthetic data will be reopened. Close this dialog and finish any current grid edit before reloading.</p>
      ${footer('Cancel',btn('reload','Reload demo app','primary'))}`,
      {back:()=>this.settings(),reload:async()=>{await this.host.save();location.reload();}});
  }
  private sample():void {
    const d=this.show('Replace Fnt data with sample tabs',`
      ${note('Demo/testing area only. Replaces current synthetic tabs after preserving a local recovery copy. Not private GitHub recovery.','warning')}
      ${footer('Cancel',btn('apply','Load synthetic sample tabs','danger'))}`,
      {back:()=>this.hub(),apply:async()=>{
        if(this.applying)return;
        this.applying=true;d.querySelector<HTMLButtonElement>('[data-do=apply]')!.disabled=true;
        let replacing=false,applied=false;
        const finish=()=>{this.save();this.hub();};
        try{
          this.pauseAutomatic();await this.host.save();this.preserveCurrent('Before loading sample tabs');
          replacing=true;await this.host.replace(createRecoveryDemo(),'Load synthetic sample tabs');applied=true;this.state.currentPackage=undefined;this.state.importedFixtures=[];this.state.sync='disconnected';this.state.connected=false;finish();
        }catch(error){
          const message=error instanceof Error?error.message:String(error);
          if(applied)this.failure(`Sample data changed, but final status could not be saved: ${message}. Previous data is preserved. Retry saves status only; it does not replace data again.`,finish,'Retry saving sample status');
          else if(replacing)this.failure(`Replacement began but completion was not confirmed: ${message}. Current data may have changed. Inspect the preserved recovery copy before trying another replacement.`,()=>this.history(),'Inspect preserved recovery');
          else this.failure(`Sample replacement not completed: ${message}`,()=>this.sample());
        }finally{this.applying=false;}
      }});
  }
  private reset():void {
    this.show('Reset synthetic demo?',`
      <p>Discard only this prototype’s demo choices, backups and history. Reload a fresh synthetic dataset. No production site storage or other origin is touched.</p>
      ${footer('Cancel',btn('reset','Reset synthetic demo','danger'))}`,
      {back:()=>this.hub(),reset:async()=>{
        await this.host.replace(createRecoveryDemo(),'Reset synthetic recovery prototype');localStorage.removeItem(storageKey);location.reload();
      }});
  }
}
