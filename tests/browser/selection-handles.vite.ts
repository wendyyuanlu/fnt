import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({
  publicDir:false,server:{host:'127.0.0.1'},
  build:{rollupOptions:{input:{main:resolve('index.html'),comparison:resolve('comparison.html')}}},
});
