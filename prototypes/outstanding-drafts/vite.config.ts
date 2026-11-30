import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({
  base:'./',publicDir:false,
  build:{outDir:resolve('dist-outstanding-drafts'),emptyOutDir:true,rollupOptions:{input:{app:resolve('prototypes/outstanding-drafts/index.html'),review:resolve('prototypes/outstanding-drafts/review.html')}}},
});
