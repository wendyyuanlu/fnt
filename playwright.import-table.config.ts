import {defineConfig} from '@playwright/test';

const output=process.env.FNT_IMPORT_TABLE_OUTPUT??'test-results/import-table-r44-attempt-1';
export default defineConfig({
  testDir:'tests/browser',testMatch:['import-table-panel.spec.ts','import-table-recurrence.spec.ts'],workers:1,fullyParallel:false,timeout:20000,
  // Leave the original 300s slot headroom for runner startup and native cleanup.
  globalTimeout:210000,retries:0,
  outputDir:output,
  reporter:[['line'],['json',{outputFile:output+'.json'}]],
  use:{baseURL:'http://127.0.0.1:57444',headless:true,screenshot:'only-on-failure'},
  projects:[
    {name:'desktop',use:{viewport:{width:1365,height:770}}},
    {name:'touch390',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}},
  ],
  webServer:{
    command:'node node_modules\\vite\\bin\\vite.js --host 127.0.0.1 --port 57444 --strictPort',
    url:'http://127.0.0.1:57444',env:{VITE_FNT_SYNTHETIC_STARTER:'true'},reuseExistingServer:false,
  },
});
