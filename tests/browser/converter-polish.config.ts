import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
  testDir:'.',testMatch:['converter-polish.spec.ts','converter-review.spec.ts'],fullyParallel:false,workers:1,timeout:30000,
  outputDir:'converter-polish-results',reporter:[['list'],['json',{outputFile:'converter-polish-results/results.json'}]],
  use:{baseURL:'http://127.0.0.1:5198',screenshot:'only-on-failure',trace:'retain-on-failure'},
  projects:[
    {name:'desktop',use:{viewport:{width:1365,height:900}}},
    {name:'touch390',testIgnore:'converter-review.spec.ts',use:{...devices['iPhone 13'],viewport:{width:390,height:844},defaultBrowserType:'chromium'}},
    {name:'touch320',testIgnore:'converter-review.spec.ts',use:{...devices['iPhone SE'],viewport:{width:320,height:740},defaultBrowserType:'chromium'}},
  ],
});
