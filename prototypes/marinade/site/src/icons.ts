const boxyH='M7.5 7h3v3.5h3V7h3v10h-3v-3.5h-3V17h-3Z';
const ingredientPath='M12 2C8 2 4 10 4 15a8 8 0 0 0 16 0c0-5-4-13-8-13ZM14 3l-3 5 3 3-4 4';
const stampFrame='M2 2h2.5a1.5 1.5 0 0 0 3 0h3a1.5 1.5 0 0 0 3 0h3a1.5 1.5 0 0 0 3 0H22v2.5a1.5 1.5 0 0 0 0 3v3a1.5 1.5 0 0 0 0 3v3a1.5 1.5 0 0 0 0 3V22h-2.5a1.5 1.5 0 0 0-3 0h-3a1.5 1.5 0 0 0-3 0h-3a1.5 1.5 0 0 0-3 0H2v-2.5a1.5 1.5 0 0 0 0-3v-3a1.5 1.5 0 0 0 0-3v-3a1.5 1.5 0 0 0 0-3Z';
const navigationIconPaths={up:'M12 19V5m-6 6 6-6 6 6',down:'M12 5v14m-6-6 6 6 6-6',newest:'M13 6l-6 6 6 6M20 6l-6 6 6 6',previous:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6'};
export const toolbarIconPaths={
  ingredient:ingredientPath,
  'convert-ingredient':ingredientPath,
  'ingredient-link':'M10.5 6.5l2-2a4.5 4.5 0 0 1 7 7l-2 2M6.5 10.5l-2 2a4.5 4.5 0 0 0 7 7l2-2M8 16l8-8',
  meat:'M3 15c0-2 1-3 3-4s2-3 3-5c2-4 8-4 11-1 4 4 0 9-4 12-4 3-10 4-12 1-1-1-1-2-1-3ZM3 15v3c0 3 4 5 8 4 6-1 11-6 11-11V8M17 7.5a1.5 1 0 1 1-3 0 1.5 1 0 0 1 3 0Z',
  cooking:'M5 11C1 11 1 5 5 5c0-4 6-4 7-1 1-3 7-3 7 1 4 0 4 6 0 6v11H5ZM5 18h14M9 10v5m6-5v5',
  edit:'M10 4H6q-3 0-3 3v11q0 3 3 3h11q3 0 3-3v-4M8 12L17 3q1-1 2 0l2 2q1 1 0 2L12 16l-5 1 1-5ZM15 5l4 4',
  undo:'M9 5l-5 5 5 5M4 10h9a7 7 0 0 1 7 7v2',
  redo:'M15 5l5 5-5 5M20 10h-9a7 7 0 0 0-7 7v2',
  close:'M6 6l12 12M18 6 6 18',
  check:'M5 12l4 4L19 6',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  'next-field':'M4 12h16m-6-6 6 6-6 6',
  add:'M12 4v16M4 12h16',
  'meal-log':'M7 2h10q3 0 3 3v14q0 3-3 3H7q-3 0-3-3V5q0-3 3-3ZM8 2v20M12 2v8l2-2 2 2V2M11 15h6m-6 3h4',
  draft:'M15 2v4q0 2 2 2h3m-8 10 7-7 3 3-7 7-4 1 1-4Zm5-5 3 3',
  'add-day':'M3 5h17v16H3ZM7 2v6m9-6v6M3 10h17',
  today:'M3 5h17v16H3ZM7 2v6m9-6v6M3 10h17',
  'generate-prompt':'M6 3h12q4 0 4 4v7q0 4-4 4H9l-4 3v-4q-3 0-3-3V7q0-4 4-4ZM12 6 13.5 9 16.5 10.5 13.5 12 12 15 10.5 12 7.5 10.5 10.5 9Z',
  gemini:'M12 2C12.5 8.5 15.5 11.5 22 12C15.5 12.5 12.5 15.5 12 22C11.5 15.5 8.5 12.5 2 12C8.5 11.5 11.5 8.5 12 2Z',
  'add-food':'M3 18h18q1 0 1 1v1q0 2-2 2H4q-2 0-2-2v-1q0-1 1-1ZM4 15a8 8 0 0 1 16 0M12 7V4m-2 0h4',
  'add-restaurant':'M3 9h18l-3-6H6L3 9ZM3 9v3c0 3 5 3 5 0 0 3 8 3 8 0 0 3 5 3 5 0V9M5 15v7h14v-7M9 22v-6h6v6M9 3 8 9m7-6 1 6',
  'add-ingredient':ingredientPath,
  'unlink-restaurant':'m10 5 2-2a4 4 0 0 1 6 6l-2 2M8 13l-2 2a4 4 0 0 0 6 6l2-2M3 4l18 16',
  'import-table':'M14 3h6q2 0 2 2v15q0 2-2 2H5q-2 0-2-2v-6M18 3v19M3 18h19M5.5 1 7 4 10 5.5 7 7 5.5 10 4 7 1 5.5 4 4ZM10 10l4 4m-4 0h4v-4',
  'get-nutrition':'M3 14h18c-1 5-4 7-9 7s-8-2-9-7ZM8 23h8M12 14v-3q-1-3-5-4M12 11q1-4 6-7M9 10C6 11 3 8 3 5c4-2 7 0 7 1M15 10c5 0 7-4 6-8-6 0-9 2-8 4',
  previous:navigationIconPaths.previous,
  next:navigationIconPaths.next,
  'chevron-up':navigationIconPaths.previous,
  'chevron-down':navigationIconPaths.previous,
  'double-chevron-up':navigationIconPaths.previous,
  'double-chevron-down':navigationIconPaths.previous,
  attach:'M7 15l7-7a2.1 2.1 0 0 1 3 3l-8 8a4.2 4.2 0 0 1-6-6l9-9a6.4 6.4 0 0 1 9 9l-8 8',
  camera:'M3 6h4l2-3h6l2 3h4v15H3ZM17 13a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
  upload:'M12 16V3m-5 5 5-5 5 5M3 15v6h18v-6',
  photos:'M3 3h18v18H3ZM3 17l6-6 4 4 3-3 5 5M17 7h.01',
  computer:'M3 4h18v13H3ZM12 17v4M8 21h8',
  phone:'M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM6 5h12M6 18h12M11 20h2',
  references:'M7 16H3V4h5a6 6 0 0 1 4.472 2',
  settings:'M10 2h4l.7 3 2 .9 2.8-.9 2 3.5-2.1 2.1V13l2.1 2.1-2 3.5-2.8-.9-2 .9L14 22h-4l-.7-3-2-.9-2.8.9-2-3.5L4.6 13v-2.4L2.5 8.5l2-3.5 2.8.9 2-.9ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  'convert-table':'M3 2h18v9H3ZM3 6.5h18M9 2v9M3 19h18v4H3ZM9 19v4M12 17v-4m-3 3 3-3 3 3',
  tables:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 9h18M3 15h18M10 3v18',
  'move-to-top':'M4 4h16M12 20V8m-5 5 5-5 5 5',
  'jump-to-bottom':'M12 4v11M6 9l6 6 6-6M6 14l6 6 6-6',
  'dropdown-source':'M5 2h14q2 0 2 2v3q0 2-2 2H5q-2 0-2-2V4q0-2 2-2ZM6 14h12M6 19h12',
  bold:'M7 5h5a3.5 3.5 0 0 1 0 7H7m5 0h1a3.5 3.5 0 0 1 0 7H7V5',
  'decrease-decimals':'M3 9h.01M7 3h4v8H7ZM4 18h16m-4-4 4 4-4 4',
  'increase-decimals':'M2 9h.01M6 3h4v8H6ZM14 3h4v8h-4ZM20 18H4m4-4-4 4 4 4',
  italic:'M10 5h8M6 19h8M15 5l-6 14',
  underline:'M6 5v6a6 6 0 0 0 12 0V5M5 21h14',
  strikethrough:'M17 7c-1-1.5-3-2-5-2-3 0-5 1.5-5 3.5 0 5 10 2 10 7 0 2-2 3.5-5 3.5-2 0-4-.5-5-2M4 12h16',
  wrap:'M4 5h16M4 10h12a4 4 0 0 1 0 8h-4m2-2-2 2 2 2M4 15h3',
  find:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  hypothetical:boxyH,
  'hypothetical-badge':'M4 4h5v6h6V4h5v16h-5v-6H9v6H4Z',
  'hypothetical-settings':boxyH,
  'hypothetical-visibility':'M4 4h5v6h6V4h5v16h-5v-6H9v6H4ZM3 21 21 3',
  copy:'M9 9h12v12H9ZM5 15H3V3h12v2',
  duplicate:'M9 9h12v12H9ZM5 15H3V3h12v2M12 15h6M15 12v6',
  cut:'M8 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 8l12 12M8 16 20 4',
  paste:'M9 4H5v17h14V4h-4M9 2h6v4H9ZM8 11h8M8 15h6',
  checklist:'m3 5 2 2 3-4M11 5h10M3 12l2 2 3-4M11 12h10M3 19l2 2 3-4M11 19h10',
  'log-in-table':'M3 6V2h19v20H3v-4M3 6h19M3 18h19M10 2v4m0 12v4M1 12h15m-4-4 4 4-4 4',
  fill:'M3 3h11v18H3ZM3 9h11M3 15h11M19 5v13m-3-3 3 3 3-3',
  structure:'M3 3h18v18H3ZM3 9h18M9 3v18M13 15h6M16 12v6',
  'summary-group':'M5 4h14q1 0 1 1v2q0 1-1 1H5q-1 0-1-1V5q0-1 1-1ZM6 8v12h3m-3-6h3m3 0h8m-8 6h8',
  'plain-group':'M6 5H3v14h3m-3-7h3M8 3h13v4H8ZM8 10h13v4H8ZM8 17h13v4H8Z',
  'add-to-group':'M3 3h13v4H3ZM4 7v14h3M9 11h12M9 17h12M17 14v6',
  pin:'M8 3h8M9 3v6l-3 4v2h12v-2l-3-4V3M12 15v7',
  'text-color':'M6 17l6-13 6 13M8 13h8',
  'background-color':'M5 3l10 10M9 5l7 7-6 6-7-7 6-6ZM4 12h12M20 12s-2 3-2 4a2 2 0 0 0 4 0c0-1-2-4-2-4'
};
let toolbarMaskId=0;
export const spreadsheetGrip=(horizontal:boolean)=>`<svg aria-hidden="true" width="${horizontal?12:8}" height="${horizontal?8:12}" viewBox="0 0 ${horizontal?12:8} ${horizontal?8:12}">${Array.from({length:6},(_,i)=>`<circle cx="${i%(horizontal?3:2)*4+2}" cy="${Math.floor(i/(horizontal?3:2))*4+2}" r="1" fill="currentColor"/>`).join('')}</svg>`;
export function navigationIcon(name:'up'|'down'|'newest'|'previous'|'next',presentation:'navigation'|'toolbar'='navigation'):string{
  if(presentation==='toolbar'&&(name==='up'||name==='down'))return toolbarIcon('next-field').replace('<path ',`<path transform="rotate(${name==='up'?-90:90} 12 12)" `);
  return `<svg class="navigation-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="${navigationIconPaths[name]}"/></svg>`;
}
export function toolbarIcon(name:keyof typeof toolbarIconPaths,color?:string):string{
  const safeColor=color?.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
  let drawing=`<path vector-effect="non-scaling-stroke" d="${toolbarIconPaths[name]}"/>`;
  if(name==='convert-ingredient'){
    const mask=`toolbar-mask-${++toolbarMaskId}`;
    drawing=`<defs><mask id="${mask}"><rect width="24" height="24" fill="white" stroke="none"/><rect x="0" y="7.1" width="11" height="10.8" fill="black" stroke="none"/></mask></defs><g mask="url(#${mask})">${drawing}</g><path vector-effect="non-scaling-stroke" transform="translate(5.5 12.5) scale(0.65) rotate(90) translate(-12 -12)" d="M12 19V5m-6 6 6-6 6 6"/>`;
  }
  if(name==='chevron-up'||name==='chevron-down'||name==='double-chevron-up'||name==='double-chevron-down'){
    drawing=`<path transform="rotate(${name==='chevron-up'||name==='double-chevron-up'?90:-90} 12 12)" vector-effect="non-scaling-stroke" d="${toolbarIconPaths[name]}"/>`;
    if(name==='double-chevron-up'||name==='double-chevron-down')drawing=`<g transform="translate(0 -3)">${drawing}</g><g transform="translate(0 3)">${drawing}</g>`;
  }
  if(name==='today'){
    const mask=`toolbar-mask-${++toolbarMaskId}`;
    drawing=`<defs><mask id="${mask}"><rect vector-effect="non-scaling-stroke" width="24" height="24" fill="white" stroke="none"/><rect vector-effect="non-scaling-stroke" x="9.5" y="19" width="4" height="5" fill="black" stroke="none"/></mask></defs><g mask="url(#${mask})">${drawing}</g><path vector-effect="non-scaling-stroke" d="M11.5 23v-9m-3.5 3.5 3.5-3.5 3.5 3.5"/>`;
  }
  if(name==='draft')drawing+='<path vector-effect="non-scaling-stroke" stroke-dasharray="3 3" d="M6 2h9l5 5v3M6 2q-2 0-2 2v16q0 2 2 2h3"/>';
  if(name==='add-day'||name==='add-food'||name==='add-restaurant'||name==='add-ingredient'){
    const mask=`toolbar-mask-${++toolbarMaskId}`;
    drawing=`<defs><mask id="${mask}"><rect vector-effect="non-scaling-stroke" width="24" height="24" fill="white" stroke="none"/><circle vector-effect="non-scaling-stroke" cx="18" cy="18" r="7" fill="black" stroke="none"/></mask></defs><g mask="url(#${mask})">${drawing}</g><circle vector-effect="non-scaling-stroke" cx="18" cy="18" r="5"/><path vector-effect="non-scaling-stroke" transform="translate(13.5 13.5) scale(.375)" d="${toolbarIconPaths.add}"/>`;
  }
  return `<svg class="toolbar-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="${name==='gemini'?'currentColor':'none'}" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">${name==='hypothetical'?`<path class="stamp-frame" vector-effect="non-scaling-stroke" d="${stampFrame}" fill="var(--stamp-fill,none)" stroke="var(--stamp-frame-color,currentColor)"/>`:''}${drawing}${name==='references'?'<path vector-effect="non-scaling-stroke" d="M9 8h5a6 6 0 0 1 0 12H9Z"/>':''}${name==='dropdown-source'?'<path vector-effect="non-scaling-stroke" d="M15 4h4l-2 2Z" fill="currentColor"/>':''}${name==='hypothetical-settings'?'<rect vector-effect="non-scaling-stroke" x="3" y="3" width="18" height="18" rx="1.5" stroke-dasharray="2 2"/>':''}${safeColor?`<path vector-effect="non-scaling-stroke" d="M4 22h16" stroke="${safeColor}"/>`:''}</svg>`;
}
