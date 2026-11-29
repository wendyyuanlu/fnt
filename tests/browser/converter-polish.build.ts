import {defineConfig,mergeConfig,type Plugin} from 'vite';
import {resolve} from 'node:path';
import app from '../../vite.config';
const offline=app.plugins?.find((plugin):plugin is Plugin=>!!plugin&&typeof plugin==='object'&&'name' in plugin&&plugin.name==='fnt-offline-shell');
if(!offline||typeof offline.generateBundle!=='function')throw Error('Expected the captured offline-shell bundle hook.');
// Multiple HTML entries can remove facade chunks; cache only the final bundle.
offline.generateBundle={order:'post',handler:offline.generateBundle};
export default defineConfig(mergeConfig(app,{
  build:{target:'es2022',outDir:'dist-converter-polish',rollupOptions:{input:{main:resolve('index.html'),comparison:resolve('comparison.html'),converter:resolve('tests/browser/converter-polish.html'),review:resolve('tests/browser/converter-review.html'),desktop:resolve('converter-desktop-review.html')}}},
}));
