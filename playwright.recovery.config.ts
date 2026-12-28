import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir:'tests/browser',
  testMatch:'recovery-workspace.spec.ts',
  outputDir:'test-results-recovery',
  workers:1,
  timeout:30000,
  reporter:'list',
  use:{baseURL:process.env.FNT_RECOVERY_URL??'http://127.0.0.1:5316',headless:true,screenshot:'only-on-failure'},
  projects:[
    {name:'desktop',use:{viewport:{width:1440,height:1000}}},
    {name:'mobile',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}},
  ],
});
