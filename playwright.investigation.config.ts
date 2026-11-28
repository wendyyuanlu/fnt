import {defineConfig} from '@playwright/test';
import assert from 'node:assert/strict';
import path from 'node:path';

const origin=process.env.FNT_MEAL_MASTER_ORIGIN,output=process.env.FNT_MEAL_MASTER_OUTPUT;
assert(origin&&/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)&&output);
export default defineConfig({
  testDir:'./tests/browser',testMatch:'meal-master-investigation.spec.ts',
  outputDir:path.join(output,'meal-master-visibility-2-artifacts'),
  reporter:[['json',{outputFile:path.join(output,'meal-master-visibility-2.json')}]],
  workers:1,retries:0,fullyParallel:false,maxFailures:1,timeout:30_000,
  use:{baseURL:origin,browserName:'chromium',headless:true,serviceWorkers:'block',screenshot:'off',trace:'off',viewport:{width:1280,height:770}},
  projects:[{name:'Desktop'},{name:'Touch',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}}],
});
