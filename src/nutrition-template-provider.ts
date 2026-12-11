import {readNutritionTemplates,saveNutritionTemplate,type NutritionTemplateHost,type NutritionTemplateSource} from './nutrition-template-library';
import {sameTemplateDestination,validateNutritionTemplateSelection,type NutritionTemplateSelection} from './nutrition-template-selection';
import type {SyncConfig} from './storage';
import photoNutritionPrompt from './nutrition-photos-prompt.txt?raw';

export interface NutritionTemplateConnection{
  config:SyncConfig;token:string;epoch:string|number|object;
}
export interface NutritionTemplateProviderOptions{
  // The host changes epoch on disconnect, account change or connection replacement.
  connection:()=>NutritionTemplateConnection|undefined;
  selection:NutritionTemplateHost['selection'];
  defaultTemplate:string;
  name:NutritionTemplateHost['name'];
  fetcher?:typeof fetch;
}
const configKey=(config:SyncConfig)=>JSON.stringify([config.owner,config.repo,config.branch,config.path]);
const sourceKey=(source:NutritionTemplateSource)=>JSON.stringify([configKey(source.config),source.path,source.sha]);
function selectionKey(selection:NutritionTemplateSelection|undefined){
  if(selection===undefined)return undefined;
  validateNutritionTemplateSelection(selection);
  return selection.kind==='builtin'?'builtin':JSON.stringify([selection.id,selection.sha,selection.owner,selection.repo,selection.branch]);
}
function matches(selection:NutritionTemplateSelection,source:NutritionTemplateSource,id:string){
  return selection.kind==='saved'&&selection.id===id&&sameTemplateDestination(selection,source.config)&&selection.sha.toLowerCase()===source.sha?.toLowerCase();
}
export function createNutritionTemplateHost(options:NutritionTemplateProviderOptions):NutritionTemplateHost{
  const fetcher=options.fetcher??fetch;
  let busy=false;
  let active:{source:NutritionTemplateSource;connection:NutritionTemplateConnection;key:string}|undefined;
  let pending:{selection:NutritionTemplateSelection;connection:NutritionTemplateConnection;previous:string|undefined}|undefined;
  const capture=():NutritionTemplateConnection=>{
    const current=options.connection();
    if(!current?.token||current.epoch===undefined||current.epoch===null)throw Error('Connect the intended private fnt-data repository before loading or saving nutrition templates.');
    return{config:{...current.config},token:current.token,epoch:current.epoch};
  };
  const assertConnection=(snapshot:NutritionTemplateConnection)=>{
    const current=options.connection();
    if(!current||current.epoch!==snapshot.epoch||current.token!==snapshot.token||configKey(current.config)!==configKey(snapshot.config))throw Error('The template connection changed. Reload saved templates before continuing.');
  };
  const guardedFetch=(snapshot:NutritionTemplateConnection):typeof fetch=>async(input,init)=>{
    assertConnection(snapshot);
    const response=await fetcher(input,init);
    assertConnection(snapshot);return response;
  };
  const remember=(source:NutritionTemplateSource,connection:NutritionTemplateConnection)=>{
    active={source,connection,key:sourceKey(source)};
  };
  const operation=async<T>(run:()=>Promise<T>)=>{
    if(busy)throw Error('Wait for the current template operation to finish.');
    busy=true;pending=undefined;
    try{return await run();}
    catch(error){active=undefined;pending=undefined;throw error;}
    finally{busy=false;}
  };
  return{
    defaultTemplate:options.defaultTemplate,name:options.name,
    selection:{
      get:()=>options.selection.get(),
      choose:(selection,text)=>{
        if(busy)throw Error('Wait for the current template operation to finish.');
        validateNutritionTemplateSelection(selection);
        if(selection.kind==='saved'){
          const current=active;
          if(!current)throw Error('Load saved templates before choosing one.');
          assertConnection(current.connection);
          const entry=current.source.file.templates.find(entry=>entry.id===selection.id);
          if(current.key!==sourceKey(current.source)||!matches(selection,current.source,selection.id)||entry?.text!==text)throw Error('The saved template choice changed. Reload and explicitly choose a template.');
        }else if(text!==(selection.preset==='photo'?photoNutritionPrompt:options.defaultTemplate))throw Error('The built-in template choice does not match the built-in default.');
        pending=undefined;
        return options.selection.choose(selection,text);
      },
      record:selection=>{
        const receipt=pending;
        if(!receipt)throw Error('No verified template save is awaiting local selection. Reload saved templates before continuing.');
        pending=undefined;
        try{
          assertConnection(receipt.connection);
          if(selectionKey(selection)!==selectionKey(receipt.selection)||selectionKey(options.selection.get())!==receipt.previous)throw Error('The template selection changed before its receipt was saved.');
          const recorded=options.selection.record(selection);
          if(!recorded)active=undefined;
          return recorded;
        }catch(error){
          active=undefined;
          throw new Error('The template was saved and verified remotely, but its local selection could not be saved. Reload the library before continuing; do not repeat the save.',{cause:error});
        }
      },
    },
    load:()=>operation(async()=>{
      const connection=capture(),source=await readNutritionTemplates(connection.config,connection.token,guardedFetch(connection));
      assertConnection(connection);remember(source,connection);return source;
    }),
    save:(source,change,assertCurrent)=>operation(async()=>{
      const authority=active,previous=selectionKey(options.selection.get());
      const guard=()=>{
        assertCurrent();
        if(!authority||active!==authority||source!==authority.source||sourceKey(source)!==authority.key)throw Error('Reload saved templates before saving; the loaded source is no longer current.');
        assertConnection(authority.connection);
        const selection=options.selection.get();
        if(selectionKey(selection)!==previous)throw Error('The template selection changed. Reload before saving.');
        if(change.id!==undefined&&(!selection||!matches(selection,source,change.id)))throw Error('The selected template revision is stale. Local text is retained; explicitly choose a current template or save as new.');
      };
      guard();
      if(!authority)throw Error('Load saved templates before saving.');
      const receipt=await saveNutritionTemplate(source,authority.connection.token,change,guardedFetch(authority.connection),guard);
      try{
        guard();
        const selection={kind:'saved',id:receipt.id,sha:receipt.source.sha,owner:receipt.source.config.owner,repo:receipt.source.config.repo,branch:receipt.source.config.branch};
        validateNutritionTemplateSelection(selection);
        remember(receipt.source,authority.connection);pending={selection,connection:authority.connection,previous};
      }catch(error){throw new Error('The template was saved and verified remotely, but the panel or connection changed before its local receipt was recorded. Reload and check before saving again.',{cause:error});}
      return receipt;
    }),
  };
}
