import {defineConfig} from '@playwright/test';

const output=process.env.FNT_REHEAT_OUTPUT??'test-results/reheat';
export default defineConfig({
  testDir:'tests/browser',testMatch:'reheat-links.spec.ts',workers:1,fullyParallel:false,timeout:60000,
  globalTimeout:180000,retries:0,outputDir:output,
  reporter:[['line'],['json',{outputFile:output+'.json'}]],
  use:{baseURL:'http://127.0.0.1:57546',headless:true,screenshot:'only-on-failure'},
  projects:[
    {name:'desktop',use:{viewport:{width:1365,height:770}}},
    {name:'touch390',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}},
  ],
  webServer:{
    command:'node node_modules\\vite\\bin\\vite.js --host 127.0.0.1 --port 57546 --strictPort',
    url:'http://127.0.0.1:57546',env:{VITE_FNT_SYNTHETIC_STARTER:'true'},reuseExistingServer:false,
  },
});
