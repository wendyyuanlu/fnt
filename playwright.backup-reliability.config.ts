import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'tests/browser',testMatch:'transfer-reliability.spec.ts',
  workers:1,timeout:60000,outputDir:'transfer-reliability-results',reporter:[['list'],['json',{outputFile:'transfer-reliability-report.json'}]],
  use:{headless:true,screenshot:'only-on-failure'},
  projects:[{name:'desktop',use:{viewport:{width:1365,height:770}}},{name:'touch',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}}],
  webServer:{command:'node scripts/serve-transfer-reliability.mjs',url:'http://127.0.0.1:58565',reuseExistingServer:false},
});
