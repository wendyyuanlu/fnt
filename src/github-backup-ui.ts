import {backupIdentity,mountDeviceName} from './device-identity';
import {githubFormDefaults} from './github-client';
import {listFullBackups,prepareExistingFullBackup,readFullBackup,uploadFullBackup,type GitHubBackupEntry,type PreparedFullBackup} from './github-backups';
import type {Backup,Store,SyncConfig} from './storage';

export interface FullBackupHost{
  store:Store;
  dialog:(title:string,html:string)=>HTMLDialogElement;
  connection:()=>{config?:SyncConfig;token:string};
  run:<T>(operation:()=>Promise<T>,saveCurrent?:boolean)=>Promise<T>;
  capture:(allowMissingPhotos:boolean,withoutPhotos?:boolean)=>Promise<PreparedFullBackup>;
  current:()=>string;
  restore:(backup:Backup)=>Promise<void>;
  download:(filename:string,blob:string|Blob,withoutBlob?:boolean)=>void;
}
const deviceField='<label>Device name<input name="device" required maxlength="64" autocomplete="off" placeholder="For example, Pixel - Chrome"></label>';
const notices='<p data-backup-status role="status"></p><p data-backup-error role="alert" hidden></p>';
const imageWarning='Warning: if photo originals are missing, continue without those images. Available images are still included and missing references are retained. Uncheck to require every photo original before uploading.';
const repositoryFields='<details data-backup-repository><summary>Private GitHub repository</summary><label>Owner<input name="owner" required autocomplete="off"></label><label>Repository<input name="repo" required autocomplete="off"></label><label>Branch<input name="branch" required autocomplete="off"></label><label>Sync file path (backups use a separate folder beside it)<input name="path" required autocomplete="off"></label><label>GitHub token<input name="token" type="password" autocomplete="off"></label><p class="muted">Uses the connected token when available, or the token entered here for this dialog only. This does not change your sync connection. The repository must be private with GitHub Pages disabled.</p></details>';
export async function prepareWithDeadline<T>(operation:()=>Promise<T>):Promise<T>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{return await Promise.race([operation(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('Backup preparation did not finish within 15 seconds. No transfer was started. Use the workbook-only rescue option to bypass photo and attachment storage.')),15000);})]);}
  finally{clearTimeout(timer);}
}
function controls(d:HTMLDialogElement){
  const notice=d.querySelector<HTMLElement>('[data-backup-status]')!,error=d.querySelector<HTMLElement>('[data-backup-error]')!;
  let running=false;
  const fail=(cause:unknown)=>{error.hidden=false;error.textContent=cause instanceof Error?cause.message:String(cause);};
  const execute=async(task:()=>Promise<void>)=>{
    if(running)return;running=true;error.hidden=true;
    const disabled=[...d.querySelectorAll<HTMLInputElement|HTMLButtonElement>('input,button')].map(control=>({control,disabled:control.disabled}));
    disabled.forEach(({control})=>{control.disabled=true;});
    try{await task();}catch(cause){notice.textContent='Operation did not finish normally. Review the error before retrying.';fail(cause);}
    finally{running=false;disabled.forEach(({control,disabled})=>{control.disabled=disabled;});}
  };
  d.addEventListener('cancel',event=>{if(running)event.preventDefault();});
  const close=d.querySelector<HTMLButtonElement>('.close');if(close)close.onclick=()=>{if(!running)d.close();};
  return{notice,fail,execute};
}
function repository(host:FullBackupHost,d:HTMLDialogElement){
  const existing=host.connection(),defaults=githubFormDefaults(existing.config);
  const field=(name:string)=>d.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
  for(const name of ['owner','repo','branch','path'] as const)field(name).value=defaults[name];
  if(!existing.token)d.querySelector<HTMLDetailsElement>('[data-backup-repository]')!.open=true;
  let credential=existing.token;
  return()=>{
    const entered=field('token').value;field('token').value='';
    if(entered)credential=entered;
    return{config:{owner:field('owner').value.trim(),repo:field('repo').value.trim(),branch:field('branch').value.trim(),path:field('path').value.trim()},token:credential};
  };
}
function filenamePreview(d:HTMLDialogElement,input:HTMLInputElement){
  const notice=d.querySelector<HTMLElement>('[data-backup-filename]')!;
  const update=()=>{
    if(!input.value.trim()){notice.textContent='Enter this device name to preview the backup filename.';return;}
    try{notice.textContent=`Backup filename: ${backupIdentity(input.value).filename}`;}catch(cause){notice.textContent=cause instanceof Error?cause.message:String(cause);}
  };
  input.addEventListener('input',update);input.addEventListener('focus',update);
  return update;
}
export function openFullBackupUpload(host:FullBackupHost,source:'current'|'file'):void{
  const current=source==='current',title=current?'Upload current full backup to GitHub':'Upload backup file to GitHub';
  const d=host.dialog(title,`<p>${current?'Create a full backup from the current in-memory workbook, including edits that could not be saved locally, settings, pending edits and available photo originals. This does not wait for local saving. Original Excel files are not included; files already saved on this device are unchanged.':'Choose an existing native Fnt .fnt.json backup. Its exact bytes are uploaded without importing, restoring or replacing your current workbook or changing the source file. Older backups can still contain original Excel files; this action does not remove them.'}</p><p>Creates a separate repository snapshot, not a sync replacement. Damaged photos still cause an error.${current?'':' Legacy backups must still contain valid, nonempty original-byte encoding for attachments they claim to include. Explicitly omitted original files are allowed. Encoding checks do not prove XLSX content integrity.'} GitHub stores verified 1 MiB parts and an index for selection and restore in Fnt. Native archive creation, parsing and restore still materialize the archive in browser memory; chunking does not bound total memory.${current?'':' Legacy compressed wrappers are limited to 64 MiB decoded; plain and packed native backups have no new total byte limit.'}</p><form>${deviceField}${current?'<label class="inline"><input name="download" type="checkbox">Also download to this device</label><label class="inline"><input name="workbook-only" type="checkbox">Workbook-only rescue: omit all photo originals and bypass local photo storage</label>':'<label>Existing Fnt backup file<input name="backup" type="file" accept=".json,application/json" required></label>'}<label class="inline"><input name="without-images" type="checkbox" checked>Upload without images</label><p class="muted" data-backup-image-warning>${imageWarning}</p><p data-backup-filename class="muted"></p>${repositoryFields}<button class="primary" type="submit">${current?'Create and upload full backup':'Upload selected backup file'}</button></form><button type="button" data-download-verified hidden>Download verified backup</button>${notices}`);
  const {notice,fail,execute}=controls(d),input=d.querySelector<HTMLInputElement>('[name="device"]')!,saveDevice=mountDeviceName(host.store,input,fail,false),connection=repository(host,d),preview=filenamePreview(d,input);
  const verified=d.querySelector<HTMLButtonElement>('[data-download-verified]')!;
  const invalidateVerified=()=>{verified.hidden=true;verified.onclick=null;};
  d.querySelector<HTMLFormElement>('form')!.addEventListener('input',invalidateVerified);
  for(const field of d.querySelectorAll<HTMLInputElement>('[name="backup"],[name="without-images"]'))field.addEventListener('change',()=>{d.querySelector<HTMLElement>('[data-backup-image-warning]')!.textContent=imageWarning;});
  void host.store.comparisonDeviceName().then(()=>{if(d.isConnected)preview();}).catch(fail);
  d.querySelector<HTMLFormElement>('form')!.onsubmit=event=>{
    event.preventDefault();
    void execute(async()=>{
      invalidateVerified();
      const identity=backupIdentity(await saveDevice()),target=connection();
      const file=d.querySelector<HTMLInputElement>('[name="backup"]')?.files?.[0],alsoDownload=d.querySelector<HTMLInputElement>('[name="download"]')?.checked===true,allowMissingPhotos=d.querySelector<HTMLInputElement>('[name="without-images"]')!.checked;
      if(!current&&!file)throw Error('Choose an existing Fnt full-backup file.');
      d.querySelector<HTMLElement>('[data-backup-filename]')!.textContent=`Backup filename: ${identity.filename}`;
      await host.run(async()=>{
        notice.textContent=current?'Creating backup from current app data...':`Validating ${file!.name}; your current workbook is not being read or restored...`;
        const archive=await prepareWithDeadline(()=>current?host.capture(allowMissingPhotos,d.querySelector<HTMLInputElement>('[name="workbook-only"]')!.checked):prepareExistingFullBackup(file!,allowMissingPhotos));
        const warning=archive.missingPhotos?.length?` Warning: ${archive.missingPhotos.length} photo original${archive.missingPhotos.length===1?' is':'s are'} missing; their references and all available images are retained.`:'';
        d.querySelector<HTMLElement>('[data-backup-image-warning]')!.textContent=warning.trim()||'All referenced photo originals are included.';
        notice.textContent=`Uploading ${identity.filename}...`;
        const saved=await uploadFullBackup(target.config,target.token,archive,identity,fetch,(done,total)=>{notice.textContent=`Uploading ${identity.filename}: verified part ${done} of ${total}...`;});
        notice.textContent=`Uploaded and verified ${saved.filename} (${archive.originals} original workbook attachments, ${archive.photos} photo originals).${warning} ${current?'Current data and pending sync edits are unchanged.':`Source file ${file!.name} and current app data are unchanged.`} No device copy was requested.`;
        if(alsoDownload){
          const button=d.querySelector<HTMLButtonElement>('[data-download-verified]')!;
          button.hidden=false;
          button.onclick=()=>openNamedBackupDownload(host,async()=>({data:archive.data?new TextDecoder().decode(archive.data):archive.blob,warning:warning.trim()||undefined}),{device:identity.device,capturedAt:new Date(identity.time)});
          notice.textContent=`Uploaded and verified ${saved.filename}. Choose Download verified backup for a separate, direct download gesture.${warning}`;
        }
      });
    });
  };
}
export function openNamedBackupDownload(host:FullBackupHost,source:(withoutPhotos?:boolean)=>Promise<{data:string|Blob;warning?:string}>,options?:{device?:string;capturedAt:Date;existing?:boolean;title?:string}):void{
  const capturedAt=options?.capturedAt??new Date();
  const d=host.dialog(options?.title??'Download independent full backup',`<p>${options?.existing?'Download the selected saved recovery archive unchanged. Older archives may include original Excel files and photos. The current workbook is not substituted or resaved. Nothing is uploaded.':'Prepare a separate native backup of the current in-memory workbook without waiting for local saving. Newly created backups exclude original Excel files. Nothing is uploaded. Uncommitted cell text, when present, is retained as recovery notes and is not automatically applied on restore.'}</p><form>${deviceField}<p data-backup-filename class="muted"></p><button class="primary" type="submit">Create device backup</button>${options?.existing?'':'<button type="button" data-workbook-only>Prepare workbook-only backup</button>'}</form>${options?.existing?'':'<p class="muted">Workbook-only rescue bypasses photo storage, omits all photo originals and retains their references with an explicit missing-photo manifest.</p>'}<button type="button" data-download-prepared hidden>Download prepared backup</button><button type="button" data-copy-backup hidden>Copy backup text</button><label data-backup-text hidden>Native backup text<textarea readonly rows="6"></textarea></label>${notices}`);
  const {notice,fail,execute}=controls(d),input=d.querySelector<HTMLInputElement>('[name="device"]')!,saveDevice=mountDeviceName(host.store,input,cause=>fail(`The device name could not be read or remembered: ${cause instanceof Error?cause.message:String(cause)}. You can still download this backup using the entered name; it may need to be entered again next time.`),false),preview=filenamePreview(d,input);
  const invalidatePrepared=()=>{
    for(const selector of ['[data-download-prepared]','[data-copy-backup]','[data-backup-text]'])d.querySelector<HTMLElement>(selector)!.hidden=true;
    d.querySelector<HTMLButtonElement>('[data-download-prepared]')!.onclick=null;
    d.querySelector<HTMLButtonElement>('[data-copy-backup]')!.onclick=null;
    d.querySelector<HTMLTextAreaElement>('[data-backup-text] textarea')!.value='';
    d.querySelector('[data-incomplete-backup]')?.remove();
  };
  input.addEventListener('input',invalidatePrepared);
  input.value=options?.device??'This device';
  void host.store.comparisonDeviceName().then(()=>{if(d.isConnected)preview();}).catch(fail);
  const prepare=(withoutPhotos=false)=>void execute(async()=>{
      invalidatePrepared();
      const identity=backupIdentity(await saveDevice(),capturedAt);notice.textContent='Preparing independent device backup from current memory...';
      await host.run(async()=>{
        const archive=await prepareWithDeadline(()=>source(withoutPhotos));
        d.querySelector<HTMLElement>('[data-backup-filename]')!.textContent=`Backup filename: ${identity.filename}`;
        const download=d.querySelector<HTMLButtonElement>('[data-download-prepared]')!,copy=d.querySelector<HTMLButtonElement>('[data-copy-backup]')!,text=d.querySelector<HTMLTextAreaElement>('[data-backup-text] textarea')!;
        const warning=archive.warning?` ${archive.warning}`:'';
        let readable=true;
        try{await prepareWithDeadline(()=>new Blob([archive.data]).slice(0,1).arrayBuffer());}
        catch(cause){readable=false;fail(`Browser Blob preparation failed: ${cause instanceof Error?cause.message:String(cause)}. ${typeof archive.data==='string'?'The prepared download will use a text-backed data URL instead. Copy backup text is also available.':'This saved archive cannot be read; choose another recovery source.'} No device file is confirmed.`);}
        download.hidden=!readable&&typeof archive.data!=='string';copy.hidden=typeof archive.data!=='string';
        if(typeof archive.data==='string'){text.value=archive.data;d.querySelector<HTMLElement>('[data-backup-text]')!.hidden=false;}
        download.onclick=()=>{
          try{host.download(identity.filename,archive.data,!readable);notice.textContent=`Sent ${identity.filename} to your browser${!readable?' using the Blob-free text-backed route':''}. Check Downloads and confirm the file exists; the app cannot confirm browser saving.${warning}`;}
          catch(cause){fail(cause);}
        };
        copy.onclick=()=>{
          text.focus();text.select();
          if(!navigator.clipboard?.writeText){fail('Clipboard access is unavailable. The complete native backup text is selected; copy it manually and save it as a .fnt.json file.');return;}
          void navigator.clipboard.writeText(text.value).then(()=>{if(d.open)notice.textContent=`Copied complete native backup text. Paste it into a text file named ${identity.filename}; no device file has been saved by the app.${warning}`;}).catch(cause=>fail(`Clipboard copy failed: ${cause instanceof Error?cause.message:String(cause)}. The text remains selected for manual copying.`));
        };
        notice.textContent=`${options?.existing?'Selected recovery archive prepared unchanged.':'Backup prepared from current memory.'}${warning} ${readable?'Choose Download prepared backup to start the browser download.':typeof archive.data==='string'?'Choose Download prepared backup for the Blob-free route, or copy the complete native backup text.':'The saved archive could not be read; no download was started.'}`;
      });
    });
  d.querySelector<HTMLFormElement>('form')!.onsubmit=event=>{
    event.preventDefault();prepare();
  };
  const workbookOnly=d.querySelector<HTMLButtonElement>('[data-workbook-only]');if(workbookOnly)workbookOnly.onclick=()=>prepare(true);
}
export function openGitHubBackupRestore(host:FullBackupHost):void{
  const d=host.dialog('Restore a full backup from GitHub',`<p>Listing or previewing a backup does not restore it. Restore requires a separate confirmation, saves a pre-restore recovery archive of available local data (already-missing photos remain marked missing), retains pending operations and disconnects sync. Full backups can belong to a different workbook.</p><form>${repositoryFields}<button type="submit">List GitHub full backups</button></form><div data-backup-list class="menu"></div><div data-backup-preview hidden></div>${notices}`);
  const {notice,execute}=controls(d),connection=repository(host,d),list=d.querySelector<HTMLElement>('[data-backup-list]')!,preview=d.querySelector<HTMLElement>('[data-backup-preview]')!;
  const invalidate=()=>{list.replaceChildren();preview.replaceChildren();preview.hidden=true;notice.textContent='Repository changed. List backups again before selecting one.';};
  d.querySelectorAll<HTMLInputElement>('[data-backup-repository] input').forEach(input=>input.addEventListener('input',invalidate));
  d.querySelector<HTMLFormElement>('form')!.onsubmit=event=>{
    event.preventDefault();void execute(async()=>{
      const target=connection();list.replaceChildren();preview.replaceChildren();preview.hidden=true;
      await host.run(async()=>{
        notice.textContent='Listing complete backup snapshots in the private repository...';
        const entries=await listFullBackups(target.config,target.token);
        notice.textContent=entries.length?`${entries.length} full backup snapshots. Select one to validate and preview; nothing has been restored.`:'No uploaded full backups in this repository folder. Normal sync files and comparison copies are not full backups.';
        let page=0;
        const draw=()=>{
          list.replaceChildren();
          for(const entry of entries.slice(page*20,(page+1)*20)){
            const button=document.createElement('button');button.type='button';button.textContent=entry.filename;
            button.onclick=()=>read(entry);list.append(button);
          }
          for(const [text,change,disabled]of [['Previous backups',-1,page===0],['Next backups',1,(page+1)*20>=entries.length]] as const){
            const button=document.createElement('button');button.type='button';button.textContent=text;button.disabled=disabled;button.onclick=()=>{page+=change;draw();};list.append(button);
          }
        };
        const read=(entry:GitHubBackupEntry)=>void execute(async()=>{
          preview.replaceChildren();preview.hidden=true;
          await host.run(async()=>{
            const version=host.current();notice.textContent=`Validating ${entry.filename}, including original attachments and photos...`;
            const backup=await readFullBackup(target.config,target.token,entry);
            const text=document.createElement('p');text.textContent=`${entry.filename}: ${backup.state.book.title}; ${backup.originals.filter(original=>!original.omitted).length} original workbook attachments; ${backup.photos?.length??0} photo originals.${backup.originals.some(original=>original.omitted)?' Original Excel file bytes are intentionally not included.':''}${backup.missingPhotos?.length?` Warning: ${backup.missingPhotos.length} photo original${backup.missingPhotos.length===1?' is':'s are'} missing; only their references can be restored.`:''} This replaces your local workbook, not GitHub.`;
            const confirm=document.createElement('button');confirm.type='button';confirm.className='danger';confirm.textContent='Restore selected backup on this device';
            confirm.onclick=()=>void execute(()=>host.run(async()=>{
              if(host.current()!==version)throw Error('Local data changed after the preview. Select the backup again; nothing was restored.');
              notice.textContent='Restoring the selected backup locally and preserving pre-restore recovery...';
              await host.restore(backup);preview.replaceChildren();preview.hidden=true;list.replaceChildren();
              notice.textContent=`Restored ${entry.filename} locally. Sync is disconnected; the pre-restore recovery archive is retained.${backup.missingPhotos?.length?` Warning: ${backup.missingPhotos.length} photo original${backup.missingPhotos.length===1?' remains':'s remain'} missing.`:''}`;
            },true));
            preview.append(text,confirm);preview.hidden=false;notice.textContent='Backup validated. Review the selection and explicitly confirm restore.';
          },true);
        });
        draw();
      });
    });
  };
}
