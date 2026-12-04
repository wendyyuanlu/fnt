import {backupIdentity,mountDeviceName} from './device-identity';
import {githubFormDefaults} from './github-client';
import {listFullBackups,prepareExistingFullBackup,readFullBackup,uploadFullBackup,type GitHubBackupEntry,type PreparedFullBackup} from './github-backups';
import type {Backup,Store,SyncConfig} from './storage';

export interface FullBackupHost{
  store:Store;
  dialog:(title:string,html:string)=>HTMLDialogElement;
  connection:()=>{config?:SyncConfig;token:string};
  run:<T>(operation:()=>Promise<T>,saveCurrent?:boolean)=>Promise<T>;
  capture:(allowMissingPhotos:boolean)=>Promise<PreparedFullBackup>;
  current:()=>string;
  restore:(backup:Backup)=>Promise<void>;
  download:(filename:string,blob:string|Blob)=>void;
}
const deviceField='<label>Device name<input name="device" required maxlength="64" autocomplete="off" placeholder="For example, Pixel - Chrome"></label>';
const notices='<p data-backup-status role="status"></p><p data-backup-error role="alert" hidden></p>';
const imageWarning='Warning: if photo originals are missing, continue without those images. Available images are still included and missing references are retained. Uncheck to require every photo original before uploading.';
const repositoryFields='<details data-backup-repository><summary>Private GitHub repository</summary><label>Owner<input name="owner" required autocomplete="off"></label><label>Repository<input name="repo" required autocomplete="off"></label><label>Branch<input name="branch" required autocomplete="off"></label><label>Sync file path (backups use a separate folder beside it)<input name="path" required autocomplete="off"></label><label>GitHub token<input name="token" type="password" autocomplete="off"></label><p class="muted">Uses the connected token when available, or the token entered here for this dialog only. This does not change your sync connection. The repository must be private with GitHub Pages disabled.</p></details>';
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
  const d=host.dialog(title,`<p>${current?'Create a full backup with workbook data, settings, pending edits and available photo originals. Original Excel files are not included; files already saved on this device are unchanged.':'Choose an existing native Fnt .fnt.json backup. Its exact bytes are uploaded without importing, restoring or replacing your current workbook or changing the source file. Older backups can still contain original Excel files; this action does not remove them.'}</p><p>Creates a separate repository snapshot, not a sync replacement. Damaged photos still cause an error.${current?'':' Legacy backups must still contain valid, nonempty original-byte encoding for attachments they claim to include. Explicitly omitted original files are allowed. Encoding checks do not prove XLSX content integrity.'} GitHub stores verified 1 MiB parts and an index for selection and restore in Fnt. Native archive creation, parsing and restore still materialize the archive in browser memory; chunking does not bound total memory.${current?'':' Legacy compressed wrappers are limited to 64 MiB decoded; plain and packed native backups have no new total byte limit.'}</p><form>${deviceField}${current?'<label class="inline"><input name="download" type="checkbox">Also download to this device</label>':'<label>Existing Fnt backup file<input name="backup" type="file" accept=".json,application/json" required></label>'}<label class="inline"><input name="without-images" type="checkbox" checked>Upload without images</label><p class="muted" data-backup-image-warning>${imageWarning}</p><p data-backup-filename class="muted"></p>${repositoryFields}<button class="primary" type="submit">${current?'Create and upload full backup':'Upload selected backup file'}</button></form>${notices}`);
  const {notice,fail,execute}=controls(d),input=d.querySelector<HTMLInputElement>('[name="device"]')!,saveDevice=mountDeviceName(host.store,input,fail),connection=repository(host,d),preview=filenamePreview(d,input);
  for(const field of d.querySelectorAll<HTMLInputElement>('[name="backup"],[name="without-images"]'))field.addEventListener('change',()=>{d.querySelector<HTMLElement>('[data-backup-image-warning]')!.textContent=imageWarning;});
  void host.store.comparisonDeviceName().then(()=>{if(d.isConnected)preview();}).catch(fail);
  d.querySelector<HTMLFormElement>('form')!.onsubmit=event=>{
    event.preventDefault();
    void execute(async()=>{
      const identity=backupIdentity(await saveDevice()),target=connection();
      const file=d.querySelector<HTMLInputElement>('[name="backup"]')?.files?.[0],alsoDownload=d.querySelector<HTMLInputElement>('[name="download"]')?.checked===true,allowMissingPhotos=d.querySelector<HTMLInputElement>('[name="without-images"]')!.checked;
      if(!current&&!file)throw Error('Choose an existing Fnt full-backup file.');
      d.querySelector<HTMLElement>('[data-backup-filename]')!.textContent=`Backup filename: ${identity.filename}`;
      await host.run(async()=>{
        notice.textContent=current?'Creating backup from current app data...':`Validating ${file!.name}; your current workbook is not being read or restored...`;
        const archive=current?await host.capture(allowMissingPhotos):await prepareExistingFullBackup(file!,allowMissingPhotos);
        const warning=archive.missingPhotos?.length?` Warning: ${archive.missingPhotos.length} photo original${archive.missingPhotos.length===1?' is':'s are'} missing; their references and all available images are retained.`:'';
        d.querySelector<HTMLElement>('[data-backup-image-warning]')!.textContent=warning.trim()||'All referenced photo originals are included.';
        notice.textContent=`Uploading ${identity.filename}...`;
        const saved=await uploadFullBackup(target.config,target.token,archive,identity,fetch,(done,total)=>{notice.textContent=`Uploading ${identity.filename}: verified part ${done} of ${total}...`;});
        notice.textContent=`Uploaded and verified ${saved.filename} (${archive.originals} original workbook attachments, ${archive.photos} photo originals).${warning} ${current?'Current data and pending sync edits are unchanged.':`Source file ${file!.name} and current app data are unchanged.`} No device copy was requested.`;
        if(alsoDownload){
          notice.textContent=`Uploaded and verified ${saved.filename}. Starting the requested device copy...`;
          try{host.download(saved.filename,archive.blob);}
          catch(cause){fail(`GitHub backup is verified, but the device download could not start: ${cause instanceof Error?cause.message:String(cause)}`);return;}
          notice.textContent=`Uploaded and verified ${saved.filename}; the same backup was sent to your browser for download. Check browser downloads to confirm it was saved.${warning}`;
        }
      },current);
    });
  };
}
export function openNamedBackupDownload(host:FullBackupHost,source:()=>Promise<{data:string|Blob;warning?:string}>):void{
  const d=host.dialog('Download independent full backup',`<p>Save a separate native full backup to this device. Newly created backups exclude original Excel files. Nothing is uploaded.</p><form>${deviceField}<p data-backup-filename class="muted"></p><button class="primary" type="submit">Create device backup</button></form>${notices}`);
  const {notice,fail,execute}=controls(d),input=d.querySelector<HTMLInputElement>('[name="device"]')!,saveDevice=mountDeviceName(host.store,input,cause=>fail(`The device name could not be read or remembered: ${cause instanceof Error?cause.message:String(cause)}. You can still download this backup using the entered name; it may need to be entered again next time.`),false),preview=filenamePreview(d,input);
  input.addEventListener('input',()=>d.querySelector('[data-incomplete-backup]')?.remove());
  void host.store.comparisonDeviceName().then(()=>{if(d.isConnected)preview();}).catch(fail);
  d.querySelector<HTMLFormElement>('form')!.onsubmit=event=>{
    event.preventDefault();void execute(async()=>{
      d.querySelector('[data-incomplete-backup]')?.remove();
      const identity=backupIdentity(await saveDevice());notice.textContent='Preparing independent device backup...';
      await host.run(async()=>{
        const archive=await source();
        const save=()=>{host.download(identity.filename,archive.data);notice.textContent=`Sent ${identity.filename} to your browser for download. Check browser downloads to confirm it was saved.`;};
        d.querySelector<HTMLElement>('[data-backup-filename]')!.textContent=`Backup filename: ${identity.filename}`;
        if(archive.warning){
          notice.textContent=archive.warning;
          const confirm=document.createElement('button');confirm.type='button';confirm.className='danger';confirm.dataset.incompleteBackup='';confirm.textContent='Download incomplete backup';
          confirm.onclick=()=>{try{save();confirm.remove();}catch(cause){fail(cause);}};
          d.querySelector('form')!.append(confirm);
        }else save();
      });
    });
  };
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
