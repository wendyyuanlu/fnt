import {describe,expect,it} from 'vitest';
import {navigationIcon,toolbarIcon} from '../src/icons';
import panelUp from './fixtures/approved-panel-up.svg?raw';
import panelDown from './fixtures/approved-panel-down.svg?raw';
import mealLog from './fixtures/approved-meal-log.svg?raw';
import draft from './fixtures/approved-draft.svg?raw';
import addDay from './fixtures/approved-add-day.svg?raw';
import addFood from './fixtures/approved-add-food.svg?raw';
import addRestaurant from './fixtures/approved-add-restaurant.svg?raw';
import addIngredient from './fixtures/approved-add-ingredient.svg?raw';
import unlinkRestaurant from './fixtures/approved-unlink-restaurant.svg?raw';
import importTable from './fixtures/approved-import-table.svg?raw';
import getNutrition from './fixtures/approved-get-nutrition.svg?raw';
import today from './fixtures/approved-today.svg?raw';
import generatePrompt from './fixtures/approved-generate-prompt.svg?raw';
import gemini from './fixtures/approved-gemini.svg?raw';
import doubleChevronUp from './fixtures/approved-double-chevron-up.svg?raw';

const normalizedDrawing=(svg:string)=>svg.slice(svg.indexOf('>')+1,svg.lastIndexOf('</svg>'))
  .replace(/id="[^"]+"/g,'id="approved-mask"')
  .replace(/url\(#[^)]+\)/g,'url(#approved-mask)');

describe('approved toolbar artwork',()=>{
  it.each([['up',panelUp],['down',panelDown]] as const)('uses the exact submitted %s artwork only for explicit toolbar placements',(direction,approved)=>{
    expect(navigationIcon(direction,'toolbar')).toBe(approved.trim());
    const path=direction==='up'?'M12 19V5m-6 6 6-6 6 6':'M12 5v14m-6-6 6 6 6-6';
    expect(navigationIcon(direction)).toBe(`<svg class="navigation-icon" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`);
  });
  it.each([
    ['meal-log',mealLog],['draft',draft],['add-day',addDay],['add-food',addFood],
    ['add-restaurant',addRestaurant],['add-ingredient',addIngredient],
    ['unlink-restaurant',unlinkRestaurant],['import-table',importTable],['get-nutrition',getNutrition],
    ['today',today],['generate-prompt',generatePrompt],['gemini',gemini],['double-chevron-up',doubleChevronUp]
  ] as const)('renders the exact approved %s drawing', (name,approved)=>{
    const icon=toolbarIcon(name);
    expect(normalizedDrawing(icon)).toBe(normalizedDrawing(approved));
    expect(icon).toContain('class="toolbar-icon" width="18" height="18" viewBox="0 0 24 24"');
  });

  it('keeps badge masks unique across repeated buttons and different approved glyphs',()=>{
    const names=['add-day','add-food','add-restaurant','add-ingredient','today'] as const;
    const icons=[...names,...names].map(name=>toolbarIcon(name));
    const masks=icons.map(icon=>icon.match(/<mask id="([^"]+)"/)![1]);
    expect(new Set(masks).size).toBe(icons.length);
    for(const [index,icon] of icons.entries()){
      expect(icon.match(/mask="url\(#([^)]+)\)"/)?.[1]).toBe(masks[index]);
    }
  });
  it('keeps the approved Gemini fill local to that icon',()=>{
    expect(toolbarIcon('gemini')).toContain('fill="currentColor"');
    expect(toolbarIcon('generate-prompt')).toContain('fill="none"');
    expect(toolbarIcon('today')).toContain('fill="none"');
  });
});
