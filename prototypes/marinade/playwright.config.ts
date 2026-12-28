import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'../../tests/browser',testMatch:['marinade-prototype.spec.ts','meal-plan-prototype.spec.ts','recipe-maker-prototype.spec.ts',...(process.env.FNT_PROTOTYPE_TEST_URL?['scroll.spec.ts']:[])],
  outputDir:'../../test-results-marinade',timeout:30000,workers:1,
  reporter:[['list'],['json',{outputFile:'test-results-marinade/results.json'}]],
  use:{baseURL:process.env.FNT_PROTOTYPE_TEST_URL??'http://127.0.0.1:5488',headless:true,screenshot:'only-on-failure'},
  projects:[
    {name:'desktop',use:{viewport:{width:1440,height:900}}},
    {name:'mobile',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}},
  ],
});
