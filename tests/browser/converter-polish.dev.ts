import {defineConfig,mergeConfig} from 'vite';
import app from '../../vite.config';
export default defineConfig(mergeConfig(app,{
  server:{watch:{ignored:['**/dist*/**','**/tests/browser/converter-polish-results/**','**/test-results/**','**/playwright-report/**']}},
}));
