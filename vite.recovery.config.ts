import {defineConfig} from 'vite';
import {resolve} from 'node:path';

export default defineConfig({
  base:'./',
  publicDir:false,
  server:{host:'127.0.0.1',strictPort:true},
  preview:{host:'127.0.0.1',strictPort:true},
  build:{
    outDir:'dist-recovery',
    rollupOptions:{input:{recovery:resolve('recovery.html'),comparison:resolve('comparison.html'),review:resolve('recovery-review.html'),log:resolve('recovery-log.html')}},
  },
});
