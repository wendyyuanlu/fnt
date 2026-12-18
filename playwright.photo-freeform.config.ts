import {defineConfig} from '@playwright/test';
import original from './playwright.reheat.config';

const output=process.env.FNT_PHOTO_OUTPUT??'test-results/photo-freeform';
export default defineConfig({
  ...original,
  testMatch:'freeform-ingredient-destination.spec.ts',
  outputDir:output,
  reporter:[['line'],['json',{outputFile:output+'.json'}]],
  webServer:{
    ...original.webServer,
    command:'node node_modules\\vite\\bin\\vite.js '+(process.env.FNT_LABEL_BEFORE==='1'?'..\\nutrition-photo-freeform-current ':process.env.FNT_PHOTO_BEFORE==='1'?'..\\nutrition-photo-freeform-before ':'')+'--host 127.0.0.1 --port 57546 --strictPort',
  },
});
