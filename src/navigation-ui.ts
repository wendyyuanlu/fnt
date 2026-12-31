export function navigationChoice(label:string,button:HTMLButtonElement=document.createElement('button')):HTMLButtonElement{
  const text=document.createElement('span');
  button.type='button';button.classList.add('navigation-choice');text.textContent=label;button.replaceChildren(text);
  return button;
}

export function horizontalPanelNavigation(root:HTMLElement):void{
  for(const previous of root.querySelectorAll<HTMLElement>('nav.panel-tabs')){
    const navigation=document.createElement('div');
    for(const attribute of previous.attributes)if(attribute.name!=='class')navigation.setAttribute(attribute.name,attribute.value);
    navigation.className='panel-navigation navigation-strip';
    if(!navigation.hasAttribute('role'))navigation.setAttribute('role','group');
    for(const button of previous.querySelectorAll<HTMLButtonElement>(':scope > button'))navigationChoice(button.textContent??'',button);
    navigation.append(...previous.childNodes);previous.replaceWith(navigation);
  }
}
