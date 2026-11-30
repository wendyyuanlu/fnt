import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir:'.',testMatch:'ingredient-workflows.spec.ts',workers:1,fullyParallel:false,timeout:60000,
  outputDir:'../../ingredient-workflows-results',
  use:{baseURL:'http://127.0.0.1:5288',headless:true,screenshot:'only-on-failure'},
  projects:[
    {name:'desktop',use:{viewport:{width:1365,height:770}}},
    {name:'touch',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}}
  ],
  webServer:{command:'npm run dev -- --port 5288 --strictPort',url:'http://127.0.0.1:5288',
    env:{VITE_FNT_EXISTING_DATA_ONLY:'true'},reuseExistingServer:false}
});
