import {mountSelectDropdown} from './dropdown-ui';
import {allSheets,allTables,type Workbook} from './model';
import {importXlsx,xlsxSheetNames} from './xlsx';
import {applySheetImport,sheetImportDependencies,sheetImportOperation,stageSheetImport,type SheetImportBindings,type SheetImportRule,type SheetImportStage} from './sheets-import';

export interface SheetImportHost {
  book:Workbook;
  version:number;
  current():{book:Workbook;version:number};
  dialog(title:string,html:string,mount:(surface:HTMLDialogElement)=>void):void;
  busy(value:boolean):void;
  closed():void;
  error(error:unknown):void;
  apply(stage:SheetImportStage,original:{id:string;name:string;data:string},version:number):Promise<void>;
}
const escape=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));

export async function reviewSheetImport(file:File,host:SheetImportHost):Promise<void>{
  const bytes=await file.arrayBuffer(),names=xlsxSheetNames(bytes),revision=host.book.revision;
  const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  const fresh=()=>{const current=host.current();if(current.version!==host.version||current.book.id!==host.book.id||current.book.revision!==revision)throw Error('Fnt data changed during import review. Select the file again against the latest saved data.');};
  fresh();
  host.dialog('Add sheets from Excel',`<p>Existing sheets, records and connections will not be replaced. Choose source sheets and any excluded leading rows. No changes are applied until the final review.</p><form data-sheet-selection>${names.map((name,index)=>`<fieldset data-sheet-rule="${index}"><legend><label class="inline"><input type="checkbox" name="selected">${escape(name)}</label></legend><label>First source row to include<input type="number" inputmode="numeric" name="start" min="1" max="100000" value="1"></label><label class="inline"><input type="checkbox" name="clear">Remove all validation from this sheet</label></fieldset>`).join('')}<button class="primary">Review connections</button></form><p data-import-feedback role="status"></p>`,surface=>{
    let advancing=false;
    const active=()=>surface.isConnected&&surface.open;
    surface.addEventListener('close',()=>{if(!advancing)host.closed();},{once:true});
    surface.querySelector<HTMLFormElement>('form')!.onsubmit=async event=>{
      event.preventDefault();const submit=surface.querySelector<HTMLButtonElement>('.primary')!;if(submit.disabled)return;submit.disabled=true;host.busy(true);
      try{
        fresh();
        const choices=[...surface.querySelectorAll<HTMLElement>('[data-sheet-rule]')].filter(row=>row.querySelector<HTMLInputElement>('[name=selected]')!.checked).map(row=>{
          const first=Number(row.querySelector<HTMLInputElement>('[name=start]')!.value);
          if(!Number.isInteger(first)||first<1||first>100000)throw Error('Choose a whole source row from 1 to 100,000.');
          return{name:names[Number(row.dataset.sheetRule)],first,clear:row.querySelector<HTMLInputElement>('[name=clear]')!.checked};
        });
        if(!choices.length)throw Error('Choose at least one source sheet.');
        const source=await importXlsx(bytes,file.name,{sheets:choices.map(choice=>choice.name)});
        if(!active())return;
        if(source.nativeBackup)throw Error('Restore a native Fnt backup instead of reimporting its identities as Excel sheets.');
        fresh();
        const rules:SheetImportRule[]=choices.map(choice=>({sheet:source.book.sheets.find(sheet=>sheet.name===choice.name)!.id,excludeRows:Array.from({length:choice.first-1},(_,index)=>index),clearValidations:choice.clear}));
        const operation=await sheetImportOperation(digest,source.book,rules),dependencies=sheetImportDependencies(source.book,rules),bindings:SheetImportBindings={tables:{},cells:{},names:{}};
        if(!active())return;fresh();
        const nameConflicts=dependencies.names.filter(name=>!name.scoped&&host.book.names.some(current=>!current.sheet&&current.name.toLowerCase()===name.name.toLowerCase()));
        const currentTables=allTables(host.book);
        const tableLabel=(id:string)=>{const table=currentTables.find(table=>table.id===id)!;const ref=host.book.references?.find(ref=>ref.table===id);return `${ref?.label??ref?.name??table.name} (${allSheets(host.book).find(sheet=>sheet.id===table.sheet)!.name})`;};
        advancing=true;surface.close();
        host.dialog('Review sheet connections',`<p>Map required source fields to their actual current identities. Dropdowns in the imported sheets will use Fnt's existing shared options and source controls, not copied Excel lists.</p><div data-import-tables>${dependencies.tables.map((_dependency,index)=>`<fieldset data-import-table="${index}"><legend>${escape(dependencies.tables[index].name)}</legend><label>Current table<select data-table><option value="">Choose current table</option>${currentTables.map(table=>`<option value="${escape(table.id)}">${escape(tableLabel(table.id))}</option>`).join('')}</select></label><div data-fields></div></fieldset>`).join('')}</div>${dependencies.cells.map((cell,index)=>`<label>${escape(cell.sheet)} - source row ${cell.row}, column ${cell.column}<select data-import-anchor="${index}"><option value="">Choose current live source</option>${(host.book.references??[]).filter(ref=>ref.anchor&&!ref.archived).map(ref=>`<option value="${escape(ref.id)}">${escape(ref.label??ref.name)}</option>`).join('')}${host.book.names.filter(name=>!name.sheet).map(name=>`<option value="name:${escape(name.id)}">${escape(name.name)} (live named expression)</option>`).join('')}</select></label>`).join('')}${nameConflicts.map((name,index)=>`<label class="inline"><input type="checkbox" data-inline-name="${index}">Use the source ${escape(name.name)} definition locally with the mapped current identities; leave the existing named expression untouched</label>`).join('')}<button type="button" class="primary" data-stage-sheets>Review additions</button><p data-import-feedback role="status"></p>`,mapping=>{
          const disposers:(()=>void)[]=[];
          let confirming=false;
          const wrap=(select:HTMLSelectElement)=>{const field=mountSelectDropdown(select);disposers.push(field.dispose);};
          for(const [index,dependency]of dependencies.tables.entries()){
            const group=mapping.querySelector<HTMLElement>(`[data-import-table="${index}"]`)!,select=group.querySelector<HTMLSelectElement>('[data-table]')!,fields=group.querySelector<HTMLElement>('[data-fields]')!;
            const known=(host.book.references??[]).filter(ref=>!ref.archived&&(ref.origin?.table===dependency.name||ref.catalog?.table===dependency.name));
            const matches=known.length===1?currentTables.filter(table=>table.id===known[0].table):currentTables.filter(table=>table.name.toLowerCase()===dependency.name.toLowerCase());
            if(matches.length===1)select.value=matches[0].id;
            const choose=()=>{
              const target=currentTables.find(table=>table.id===select.value);
              fields.replaceChildren();delete bindings.tables[dependency.name];
              if(!target)return;
              const binding:SheetImportBindings['tables'][string]={table:target.id,columns:{}};bindings.tables[dependency.name]=binding;
              for(const name of dependency.columns){
                const label=document.createElement('label'),field=document.createElement('select');label.append(document.createTextNode(name),field);fields.append(label);
                field.add(new Option('Choose current field',''));
                for(const column of target.columns)field.add(new Option(column.name,column.id));
                const same=target.columns.filter(column=>column.name.toLowerCase()===name.toLowerCase());
                if(same.length===1)field.value=same[0].id;
                else if(target.columns.length===1&&dependency.columns.length===1&&known.some(ref=>ref.table===target.id&&ref.column===target.columns[0].id))field.value=target.columns[0].id;
                const changed=()=>{binding.columns[name]=field.value;};field.onchange=changed;changed();wrap(field);
              }
            };
            select.onchange=choose;choose();wrap(select);
          }
          for(const [index,cell]of dependencies.cells.entries()){
            const select=mapping.querySelector<HTMLSelectElement>(`[data-import-anchor="${index}"]`)!;
            const same=(host.book.references??[]).filter(ref=>ref.anchor&&!ref.archived&&ref.name.toLowerCase()===cell.sheet.toLowerCase());
            if(same.length===1)select.value=same[0].id;
            const named=host.book.names.filter(name=>!name.sheet&&name.name.toLowerCase()===cell.sheet.toLowerCase());
            if(!select.value&&named.length===1)select.value='name:'+named[0].id;
            const changed=()=>{const ref=host.book.references?.find(ref=>ref.id===select.value);if(ref?.anchor)bindings.cells![cell.key]={...ref.anchor};else if(select.value.startsWith('name:'))bindings.cells![cell.key]={name:select.value.slice(5)};else delete bindings.cells![cell.key];};
            select.onchange=changed;changed();wrap(select);
          }
          for(const[index,name]of nameConflicts.entries())mapping.querySelector<HTMLInputElement>(`[data-inline-name="${index}"]`)!.onchange=event=>{
            if((event.currentTarget as HTMLInputElement).checked)bindings.names![name.key]={inline:true};else delete bindings.names![name.key];
          };
          mapping.addEventListener('close',()=>{disposers.forEach(dispose=>dispose());if(!confirming)host.closed();},{once:true});
          mapping.querySelector<HTMLButtonElement>('[data-stage-sheets]')!.onclick=()=>{
            try{
              fresh();const stage=stageSheetImport(host.book,source.book,{operation,sheets:rules,bindings});
              if(!stage.changed){mapping.querySelector<HTMLElement>('[data-import-feedback]')!.textContent='These sheets were already imported. Current imported edits were retained; nothing changed.';return;}
              confirming=true;mapping.close();
              host.dialog('Apply sheet additions',`<p>No current Fnt data has been changed. Applying creates a full pre-import recovery archive and one undoable change. Current sync settings and pending changes are retained.</p><ul>${stage.additions.map(addition=>`<li>${escape(addition.source)}: ${addition.cells} stored cells; ${addition.formulas} formulas; ${addition.validations} validation regions${addition.excludedRows.length?`; source rows 1–${addition.excludedRows.at(-1)} excluded`:''}</li>`).join('')}</ul><button type="button" class="primary" data-apply-sheets>Add reviewed sheets</button><p data-import-feedback role="status"></p>`,confirmation=>{
                const apply=confirmation.querySelector<HTMLButtonElement>('[data-apply-sheets]')!;
                let applying=false,attempted=false;
                confirmation.addEventListener('cancel',event=>{if(applying)event.preventDefault();});
                confirmation.addEventListener('close',()=>{if(!attempted)host.closed();},{once:true});
                apply.onclick=async()=>{
                  if(applying)return;applying=true;attempted=true;
                  const buttons=[...confirmation.querySelectorAll<HTMLButtonElement>('button')].map(button=>({button,disabled:button.disabled}));
                  for(const{button}of buttons)button.disabled=true;
                  confirmation.querySelector<HTMLElement>('[data-import-feedback]')!.textContent='Saving additions atomically. A save already in progress cannot be cancelled.';
                  host.busy(true);
                  try{fresh();applySheetImport(host.current().book,stage);await host.apply(stage,source.original,host.version);confirmation.close();}
                  catch(error){confirmation.querySelector<HTMLElement>('[data-import-feedback]')!.textContent=String(error);host.error(error);}
                  finally{applying=false;host.busy(false);for(const{button,disabled}of buttons)if(button.isConnected)button.disabled=disabled;}
                };
              });
            }catch(error){mapping.querySelector<HTMLElement>('[data-import-feedback]')!.textContent=String(error);host.error(error);}
          };
        });
      }catch(error){if(active()){surface.querySelector<HTMLElement>('[data-import-feedback]')!.textContent=String(error);host.error(error);}}
      finally{host.busy(false);if(submit.isConnected)submit.disabled=false;}
    };
  });
}
