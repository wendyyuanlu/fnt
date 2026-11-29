import {Store} from '../../src/storage';
import {captureData} from '../../src/food-capture';
import {newConverterState} from '../../src/nutrition-converter';
import {syntheticConverterBook} from '../converter-polish-fixture';
const originalOpen=Store.open.bind(Store),database='fnt-converter-desktop-review-only-v1';
const touchMode=new URLSearchParams(location.search).get('touch')==='1';
Store.open=(name?:string)=>originalOpen(name===undefined||name==='fnt-workbook-v1'?database:name);
try{
  const store=await originalOpen(database);
  try{
    if(!await store.load()){
      const book=syntheticConverterBook(),data=captureData(book);data.converter=newConverterState(data.builder!.id);data.builder!.workflow='converter';
      await store.save(book,0,'Create disposable converter website review');
    }
  }finally{store.close();}
  await import('../../src/app');
  const open=()=>{
    document.documentElement.classList.toggle('touch-input-device',touchMode);document.body.classList.toggle('touch-input-device',touchMode);
    const button=document.querySelector<HTMLButtonElement>('[data-action="nutrition-convert"]');
    if(!button)return false;
    button.click();return true;
  };
  if(!open()){
    const observer=new MutationObserver(()=>{if(open()){observer.disconnect();clearTimeout(timeout);}});
    const timeout=setTimeout(()=>{observer.disconnect();const error=document.createElement('p');error.role='alert';error.textContent='The synthetic website did not finish opening. The review preview has not replaced or cleared any other workbook.';document.body.append(error);},15000);
    observer.observe(document.querySelector('#app')!,{childList:true,subtree:true});
  }
}catch(error){
  const alert=document.createElement('p');alert.role='alert';alert.textContent='Could not open the synthetic website review: '+(error instanceof Error?error.message:String(error));document.querySelector('#app')!.replaceChildren(alert);
}
