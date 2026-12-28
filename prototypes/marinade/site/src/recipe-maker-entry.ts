import {protectMarinadePrototype} from './prototype-safety';
protectMarinadePrototype();
void import('./recipe-maker-ui').then(({startRecipeMaker})=>startRecipeMaker(document.querySelector<HTMLElement>('#app')!)).catch(error=>{
  const alert=document.createElement('p');alert.setAttribute('role','alert');
  alert.textContent=error instanceof Error?error.message:String(error);
  document.querySelector('#app')!.replaceChildren(alert);
});
