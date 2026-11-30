import {toolbarIcon,toolbarIconPaths} from './frozen/src/icons';

export const loggingIcons=[
  {id:'table-entry',label:'Log in table',path:'M3 6V2h19v20H3v-4M3 6h19M3 18h19M10 2v4m0 12v4M1 12h15m-4-4 4 4-4 4'},
  {id:'ledger-entry',label:'Write to log',path:'M6 9V5q0-3 3-3h11v20H9q-3 0-3-3v-4M10 2v7m0 7v6M13 6h4m-4 12h4M2 12h12m-3-3 3 3-3 3'},
  {id:'append-row',label:'Add logged row',path:'M3 3h18v9H3ZM3 7h18M9 3v9M3 16h10v5H3ZM8 16v5M18 15v7m-3-3.5h6'},
  {id:'new-record',label:'Create entry',path:'M13 3H4v18h16V11M7 8h4m-4 5h6m-6 4h9M18 2v6m-3-3h6'},
  {id:'item-to-table',label:'Item to table',path:'M2 3h6v6H2ZM4 5h2M4 7h2M13 3h9v18h-9v-6M13 8h9M13 15h9M17.5 3v18M5 12v5q0 2 2 2h3m-2-2 2 2-2 2'},
  {id:'table-add-badge',label:'Master plus',path:'M14 3H3v18h18V11M3 8h9M3 14h18M9 3v18M22 5a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM18 3v4m-2-2h4'},
] as const;
export type LoggingIcon=typeof loggingIcons[number]['id'];
export const isLoggingIcon=(id:unknown):id is LoggingIcon=>loggingIcons.some(icon=>icon.id===id);
export function loggingIcon(id:LoggingIcon):string{
  const path=loggingIcons.find(icon=>icon.id===id)!.path;
  return toolbarIcon('add').replace(`d="${toolbarIconPaths.add}"`,`d="${path}"`);
}
