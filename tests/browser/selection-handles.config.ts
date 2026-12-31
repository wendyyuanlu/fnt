import {defineConfig} from '@playwright/test';
import {fileURLToPath} from 'node:url';
const root=process.env.FNT_SELECTION_ROOT??fileURLToPath(new URL('../..',import.meta.url));
export default defineConfig({
  testDir:'.',testMatch:'selection-handles.spec.ts',fullyParallel:false,workers:1,timeout:30000,
  use:{baseURL:'http://127.0.0.1:5184',headless:true,serviceWorkers:'block',screenshot:'only-on-failure'},
  projects:[{name:'desktop',use:{viewport:{width:1365,height:770}}},{name:'mobile',use:{viewport:{width:390,height:770},isMobile:true,hasTouch:true}}],
  webServer:{command:'node node_modules/vite/bin/vite.js --config tests/browser/selection-handles.vite.ts --port 5184 --strictPort',cwd:root,url:'http://127.0.0.1:5184',env:{VITE_FNT_SYNTHETIC_STARTER:'true'},reuseExistingServer:false,timeout:30000},
});
