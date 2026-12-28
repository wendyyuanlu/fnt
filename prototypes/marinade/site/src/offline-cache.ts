type OfflineWorker=Pick<EventTarget,'addEventListener'|'removeEventListener'>&{readonly state:ServiceWorkerState};
type OfflineRegistration=Pick<EventTarget,'addEventListener'>&{
  readonly scope:string;
  readonly installing:OfflineWorker|null;
  readonly waiting:OfflineWorker|null;
  readonly active:OfflineWorker|null;
};
type OfflineContainer={
  getRegistration(clientURL?:string):Promise<OfflineRegistration|undefined>;
  register(scriptURL:string,options?:RegistrationOptions):Promise<OfflineRegistration>;
};

export async function registerOfflineCache(container:OfflineContainer,failed:(error:Error)=>void):Promise<void>{
  const watched=new WeakSet<OfflineWorker>(),registrations=new WeakSet<OfflineRegistration>();
  let reportedInstallationFailure=false;
  const monitor=(registration:OfflineRegistration)=>{
    const watch=()=>{
      const worker=registration.installing??registration.waiting??registration.active;
      if(!worker||watched.has(worker))return;
      watched.add(worker);
      const changed=()=>{
        // Installed workers may later become redundant through successful replacement.
        if(!['installed','activating','activated','redundant'].includes(worker.state))return;
        worker.removeEventListener('statechange',changed);
        if(worker.state==='redundant'){
          const previous=registration.active?.state==='activated';
          reportedInstallationFailure=true;
          failed(Error(`Offline cache installation failed. ${previous?'The previous service worker is still active. ':''}Your workbook was not changed.`));
        }
      };
      worker.addEventListener('statechange',changed);changed();
    };
    if(registrations.has(registration))return;
    registrations.add(registration);
    registration.addEventListener('updatefound',watch);watch();
  };
  // Subscribe before registering again: an update can fail before register() returns.
  const candidate=await container.getRegistration('./');
  const existing=candidate?.scope===new URL('./',location.href).href?candidate:undefined;
  if(existing)monitor(existing);
  const registration=await container.register('./sw.js',{updateViaCache:'none'});
  monitor(registration);
  if(!registration.installing&&!registration.waiting&&!registration.active&&!reportedInstallationFailure){
    failed(Error('Offline cache installation failed: no service worker is available. Your workbook was not changed.'));
  }
}
