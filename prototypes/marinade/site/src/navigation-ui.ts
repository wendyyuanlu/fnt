export function navigationChoice(label:string,button:HTMLButtonElement=document.createElement('button')):HTMLButtonElement{
  const text=document.createElement('span');
  button.type='button';button.classList.add('navigation-choice');text.textContent=label;button.replaceChildren(text);
  return button;
}

export function navigationAside(title:string,label:string):HTMLElement{
  const aside=document.createElement('aside'),heading=document.createElement('div'),nav=document.createElement('nav');
  heading.className='aside-heading';heading.textContent=title;
  nav.id='navigation';nav.setAttribute('aria-label',label);aside.append(heading,nav);
  return aside;
}

export function navigationScopeChoice(label:string,current:boolean,count:number):HTMLButtonElement{
  const button=navigationChoice(label),total=document.createElement('span');
  button.classList.add('scope-button');button.title=label;button.setAttribute('aria-current',String(current));
  total.className='count';total.textContent=String(count);button.append(total);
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
