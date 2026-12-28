export function protectMarinadePrototype():void{
  if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname))throw Error('This prototype requires a separate loopback origin.');
  if(navigator.serviceWorker?.controller)throw Error('Use a fresh loopback port without a service worker. Existing data was not changed.');
  const nativeFetch=window.fetch.bind(window);
  window.fetch=(input,init)=>{
    const url=new URL(input instanceof Request?input.url:String(input),location.href);
    const method=(init?.method??(input instanceof Request?input.method:'GET')).toUpperCase();
    if(url.origin!==location.origin||!['GET','HEAD'].includes(method))return Promise.reject(Error('Prototype: remote access and network writes are disabled.'));
    return nativeFetch(input,init);
  };
  const nativeOpen=indexedDB.open.bind(indexedDB);
  indexedDB.open=(name,version)=>{
    if(name!=='fnt-marinade-prototype-v1')throw Error('Prototype refused a non-prototype database.');
    return nativeOpen(name,version);
  };
  if('serviceWorker'in navigator)navigator.serviceWorker.register=()=>Promise.reject(Error('Service workers are disabled in this prototype.'));
  XMLHttpRequest.prototype.open=function():never{throw Error('Remote requests are disabled in this prototype.');};
  navigator.sendBeacon=()=>false;
}
