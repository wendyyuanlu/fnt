import {defineConfig} from '@playwright/test';
import base from './playwright.recovery.config';

export default defineConfig({
  ...base,
  testMatch:['recovery-workspace.spec.ts','recovery-log.spec.ts'],
  outputDir:'test-results-recovery-improvements',
  workers:2,
  reporter:[['list'],['json',{outputFile:'test-results-recovery-improvements/runner-results.json'}]],
  use:{...base.use,baseURL:'http://127.0.0.1:5316'},
  projects:[
    {name:'desktop',use:{viewport:{width:1440,height:770}}},
    {name:'mobile',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}},
  ],
});
