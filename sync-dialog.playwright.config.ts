import {defineConfig} from '@playwright/test';
const compiled=process.env.SYNC_COMPILED==='true';
const live=process.env.SYNC_LIVE_BASE;
export default defineConfig({
  testDir:'tests/browser',testMatch:'sync-dialog-cleanup.spec.ts',workers:1,fullyParallel:false,timeout:60000,
  outputDir:live?'../live-results':compiled?'../compiled-final-results':process.env.SYNC_STAGE==='before'?'../before-results':'../after-results',
  reporter:[['json',{outputFile:live?'../live-report.json':compiled?'../compiled-final-report.json':process.env.SYNC_STAGE==='before'?'../before-report.json':'../after-report.json'}]],
  use:{baseURL:live??(compiled?'http://127.0.0.1:58565':'http://127.0.0.1:57583'),headless:true},
  projects:[{name:'desktop',use:{viewport:{width:1365,height:900}}},{name:'touch',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}],
  webServer:compiled?{command:'node scripts/serve-transfer-reliability.mjs',url:'http://127.0.0.1:58565/__fixture',env:{FNT_TRANSFER_BUILD:'docs'},reuseExistingServer:false,timeout:60000}:{command:'npm run dev -- --port 57583 --strictPort',url:'http://127.0.0.1:57583',env:{VITE_FNT_SYNTHETIC_STARTER:'true'},reuseExistingServer:false,timeout:60000},
});
