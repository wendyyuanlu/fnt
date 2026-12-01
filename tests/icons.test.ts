import {describe,expect,it} from 'vitest';
import {toolbarIcon} from '../src/icons';
import mealLog from './fixtures/approved-meal-log.svg?raw';
import draft from './fixtures/approved-draft.svg?raw';
import addDay from './fixtures/approved-add-day.svg?raw';
import addFood from './fixtures/approved-add-food.svg?raw';
import addRestaurant from './fixtures/approved-add-restaurant.svg?raw';
import addIngredient from './fixtures/approved-add-ingredient.svg?raw';
import unlinkRestaurant from './fixtures/approved-unlink-restaurant.svg?raw';
import importTable from './fixtures/approved-import-table.svg?raw';
import getNutrition from './fixtures/approved-get-nutrition.svg?raw';

const normalizedDrawing=(svg:string)=>svg.slice(svg.indexOf('>')+1,svg.lastIndexOf('</svg>'))
  .replace(/id="[^"]+"/g,'id="approved-mask"')
  .replace(/url\(#[^)]+\)/g,'url(#approved-mask)');

describe('approved toolbar artwork',()=>{
  it.each([
    ['meal-log',mealLog],['draft',draft],['add-day',addDay],['add-food',addFood],
    ['add-restaurant',addRestaurant],['add-ingredient',addIngredient],
    ['unlink-restaurant',unlinkRestaurant],['import-table',importTable],['get-nutrition',getNutrition]
  ] as const)('renders the exact approved %s drawing', (name,approved)=>{
    const icon=toolbarIcon(name);
    expect(normalizedDrawing(icon)).toBe(normalizedDrawing(approved));
    expect(icon).toContain('class="toolbar-icon" width="18" height="18" viewBox="0 0 24 24"');
  });

  it('keeps badge masks unique across repeated buttons and different approved glyphs',()=>{
    const names=['add-day','add-food','add-restaurant','add-ingredient'] as const;
    const icons=[...names,...names].map(name=>toolbarIcon(name));
    const masks=icons.map(icon=>icon.match(/<mask id="([^"]+)"/)![1]);
    expect(new Set(masks).size).toBe(icons.length);
    for(const [index,icon] of icons.entries()){
      expect(icon.match(/mask="url\(#([^)]+)\)"/)?.[1]).toBe(masks[index]);
    }
  });
});
