import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir:'tests/browser',testMatch:'ingredient-links.spec.ts',workers:1,fullyParallel:false,timeout:60000,
  use:{baseURL:'http://127.0.0.1:5493',headless:true,serviceWorkers:'block',screenshot:'only-on-failure'},
  projects:[{name:'desktop',use:{viewport:{width:1440,height:900}}},{name:'touch',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}],
  webServer:{command:'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5493 --strictPort',url:'http://127.0.0.1:5493',reuseExistingServer:false},
  reporter:[['list'],['json',{outputFile:'ingredient-links-results.json'}]],
  outputDir:'ingredient-links-results',
});
