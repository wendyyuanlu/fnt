import {defineConfig} from '@playwright/test';
import path from 'node:path';

const origin=process.env.FNT_MEAL_MASTER_ORIGIN,output=process.env.FNT_MEAL_MASTER_OUTPUT;
if(!origin||!output)throw Error('A named synthetic host and output directory are required.');
export default defineConfig({
  testDir:'./tests/browser',testMatch:'meal-master-initialization.spec.ts',
  outputDir:path.join(output,'meal-master-initialization-1-artifacts'),
  reporter:[['json',{outputFile:path.join(output,'meal-master-initialization-1.json')}]],
  workers:1,retries:0,fullyParallel:false,maxFailures:1,timeout:30_000,
  use:{baseURL:origin,browserName:'chromium',headless:true,serviceWorkers:'block',screenshot:'off',trace:'off',video:'off'},
  projects:[
    {name:'Desktop',use:{viewport:{width:1280,height:770}}},
    {name:'Touch',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}},
  ],
});
