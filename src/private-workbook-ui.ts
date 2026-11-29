import {githubFormDefaults} from './github-client';
import type {SyncConfig} from './storage';

interface PrivateWorkbookPreview{
  config:SyncConfig;sha:string;book:{title:string};
}
interface PrivateWorkbookHost<T extends PrivateWorkbookPreview>{
  dialog:(title:string,html:string,mount:(dialog:HTMLDialogElement)=>void)=>HTMLDialogElement;
  ensureEmpty:()=>Promise<void>;
  inspect:(config:SyncConfig,token:string)=>Promise<T>;
  initialize:(source:T)=>Promise<void>;
  opened:()=>void;
}

export function openPrivateWorkbook<T extends PrivateWorkbookPreview>(host:PrivateWorkbookHost<T>):void{
  host.dialog('Open existing private workbook',`<p>Read an existing workbook from your private data repository. Reading does not save it here or upload anything. Review the source, then separately choose Open locally.</p><form data-private-open-form><label>Personal repository owner<input name="owner" required autocomplete="off"></label><label>Private data repository<input name="repo" required autocomplete="off"></label><label>Existing branch<input name="branch" required autocomplete="off"></label><label>JSON path<input name="path" required autocomplete="off"></label><label>Fine-grained token: Contents read, only this data repository<input name="token" type="password" required autocomplete="off"></label><p class="muted">The token is used only for this read and is not remembered. Opening locally keeps sync paused. Connecting and syncing later is a separate action. Existing local workbooks are never replaced.</p><div class="button-row"><button type="submit" data-inspect>Read private workbook</button><button type="button" class="primary" data-open-locally disabled>Open locally</button><button type="button" data-cancel>Cancel</button></div><p class="capture-original" data-private-preview hidden></p><p data-private-status role="status"></p><p data-private-error role="alert"></p></form>`,dialog=>{
    const form=dialog.querySelector<HTMLFormElement>('[data-private-open-form]')!;
    form.querySelector('.muted')!.insertAdjacentHTML('afterend','<p class="muted">Workbook metadata and original workbook attachments are included. Photo originals are not downloaded here; you may need to retrieve them separately from your private gallery, another device or a complete backup.</p>');
    const fields=[...form.querySelectorAll('input')],inspect=form.querySelector<HTMLButtonElement>('[data-inspect]')!,confirm=form.querySelector<HTMLButtonElement>('[data-open-locally]')!,cancel=form.querySelector<HTMLButtonElement>('[data-cancel]')!;
    const previewText=form.querySelector<HTMLElement>('[data-private-preview]')!,status=form.querySelector<HTMLElement>('[data-private-status]')!,error=form.querySelector<HTMLElement>('[data-private-error]')!;
    const close=dialog.querySelector<HTMLButtonElement>('.close')!;
    const input=(name:string)=>form.elements.namedItem(name) as HTMLInputElement;
    for(const [name,value]of Object.entries(githubFormDefaults()))input(name).value=value;
    let preview:T|undefined,revision=0,reading=false,opening=false;
    const invalidate=()=>{
      revision++;preview=undefined;previewText.textContent='';previewText.hidden=true;confirm.disabled=true;error.textContent='';
      status.textContent=reading?'Source changed. Read the workbook again when the current request finishes.':'';
    };
    const report=(reason:unknown)=>{error.textContent=reason instanceof Error?reason.message:String(reason);};
    form.addEventListener('input',invalidate);
    dialog.addEventListener('cancel',event=>{if(opening)event.preventDefault();});
    dialog.addEventListener('close',()=>{revision++;preview=undefined;input('token').value='';});
    cancel.onclick=()=>dialog.close();
    form.onsubmit=async event=>{
      event.preventDefault();
      if(reading||opening||!form.reportValidity())return;
      invalidate();reading=true;inspect.disabled=true;status.textContent='Verifying and reading the private workbook...';
      const request=revision,config={owner:input('owner').value.trim(),repo:input('repo').value.trim(),branch:input('branch').value.trim(),path:input('path').value.trim()};
      const token=input('token').value.trim();
      input('token').value='';
      try{
        await host.ensureEmpty();
        if(!dialog.open||request!==revision)return;
        const source=await host.inspect(config,token);
        if(!dialog.open||request!==revision)return;
        await host.ensureEmpty();
        if(!dialog.open||request!==revision)return;
        preview=source;
        previewText.textContent=`Workbook: ${source.book.title}. Source: ${source.config.owner}/${source.config.repo}, branch ${source.config.branch}, path ${source.config.path}. Revision: ${source.sha}.`;
        previewText.hidden=false;confirm.disabled=false;status.textContent='Read complete. Nothing saved locally or uploaded. Choose Open locally to save this verified copy with sync paused.';
      }catch(reason){
        if(dialog.open&&request===revision){preview=undefined;confirm.disabled=true;status.textContent='Nothing opened locally.';report(reason);}
      }finally{
        reading=false;if(dialog.open)inspect.disabled=false;
      }
    };
    confirm.onclick=async()=>{
      const source=preview;
      if(!source||opening||reading)return;
      opening=true;for(const field of fields)field.disabled=true;inspect.disabled=confirm.disabled=cancel.disabled=close.disabled=true;
      error.textContent='';status.textContent='Opening the verified copy locally with sync paused...';
      try{
        await host.ensureEmpty();
        if(!dialog.open||preview!==source){opening=false;return;}
        await host.initialize(source);
      }catch(reason){
        preview=undefined;previewText.hidden=true;status.textContent='Open failed. Existing local data was not replaced.';report(reason);
        opening=false;for(const field of fields)field.disabled=false;inspect.disabled=cancel.disabled=close.disabled=false;return;
      }
      opening=false;dialog.close();host.opened();
    };
  });
}
