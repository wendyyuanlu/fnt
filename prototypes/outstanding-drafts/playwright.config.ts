import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'.',testMatch:'browser.spec.ts',workers:1,fullyParallel:false,
  timeout:30000,use:{baseURL:'http://127.0.0.1:5326',browserName:'chromium',headless:true,screenshot:'only-on-failure',trace:'off'},
  projects:[{name:'desktop',use:{viewport:{width:1050,height:770}}},{name:'mobile',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}}],
});
