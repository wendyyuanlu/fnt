import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir:'.\\tests\\browser',
  testMatch:'sync-recovery.spec.ts',
  fullyParallel:false,
  workers:1,
  retries:0,
  maxFailures:1,
  timeout:30_000,
  expect:{timeout:10_000},
  use:{baseURL:process.env.FNT_SYNC_RECOVERY_URL,serviceWorkers:'block',trace:'retain-on-failure',screenshot:'only-on-failure'},
  projects:[
    {name:'desktop',use:{viewport:{width:1280,height:770}}},
    {name:'touch',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}},
  ],
});
