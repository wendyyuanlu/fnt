import {copyFile,mkdir,readFile,stat,utimes,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

const downloads=process.argv[2];
if(!downloads)throw Error('Provide the explicit Downloads directory containing preserved Recovery artifacts.');
const destination=resolve('prototypes/recovery-log/evidence');
await mkdir(destination,{recursive:true});
const plans=[
  ['1845','hub-desktop','test-results-recovery/recovery-prototype-real-Fn-8237d-rate-save-sync-backup-facts-desktop/hub.png'],
  ['1845','hub-mobile','test-results-recovery/recovery-prototype-real-Fn-8237d-rate-save-sync-backup-facts-mobile/hub.png'],
  ['1845','confirmation-mobile','test-results-recovery/recovery-prototype-selecte-7eae2-ly-after-final-confirmation-mobile/whole-copy-confirmation.png'],
  ['1845','preview-desktop','test-results-recovery/recovery-prototype-saved-c-f076b-ack-returns-to-that-preview-desktop/interactive-source-preview.png'],
  ['1845','comparison-chooser-desktop','test-results-recovery/recovery-prototype-compari-d758e-ooser-or-premature-mutation-desktop/unified-comparison-source-picker.png'],
  ['1845','comparison-chooser-mobile','test-results-recovery/recovery-prototype-compari-d758e-ooser-or-premature-mutation-mobile/unified-comparison-source-picker.png'],
  ['0514','hub-desktop','recovery-prototype-full-pa-59d3f-rate-save-sync-backup-facts-desktop/hub.png'],
  ['0514','hub-mobile','recovery-prototype-full-pa-59d3f-rate-save-sync-backup-facts-mobile/hub.png'],
  ['0514','confirmation-mobile','recovery-prototype-selecte-7eae2-ly-after-final-confirmation-mobile/whole-copy-confirmation.png'],
  ['0514','preview-desktop','recovery-prototype-saved-c-f076b-ack-returns-to-that-preview-desktop/interactive-source-preview.png'],
  ['060037','hub-desktop','recovery-prototype-Recover-88052-nd-source-card-presentation-desktop/cohesive-recovery-hub.png'],
  ['060037','hub-mobile','recovery-prototype-Recover-88052-nd-source-card-presentation-mobile/cohesive-recovery-hub.png'],
  ['060037','source-strip-desktop','recovery-prototype-compari-68349-ithout-duplicating-controls-desktop/shared-comparison-source-controls.png'],
  ['060037','source-strip-mobile','recovery-prototype-compari-68349-ithout-duplicating-controls-mobile/shared-comparison-source-controls.png'],
  ['060037','confirmation-desktop','recovery-prototype-Recover-88052-nd-source-card-presentation-desktop/cohesive-restore-confirmation.png'],
  ['060037','confirmation-mobile','recovery-prototype-Recover-88052-nd-source-card-presentation-mobile/cohesive-restore-confirmation.png'],
  ['081140','confirmation-desktop','recovery-prototype-Recover-88052-nd-source-card-presentation-desktop/cohesive-restore-confirmation.png'],
  ['081140','confirmation-mobile','recovery-prototype-Recover-88052-nd-source-card-presentation-mobile/cohesive-restore-confirmation.png'],
  ['081140','upload-desktop','recovery-prototype-clean-p-15cdd--upload-history-asset-facts-desktop/clean-upload-destination-and-native-back.png'],
  ['081140','assets-mobile','recovery-prototype-clean-p-15cdd--upload-history-asset-facts-mobile/clean-history-actual-asset-facts.png'],
];
const builds={
  '1845':{folder:'Fnt-recovery-prototype-20261128-1845',revision:null},
  '0514':{folder:'Fnt-recovery-full-page-20261129-0514',revision:'e1347fcedec1c03b6193456565fbbb48a1fae361'},
  '060037':{folder:'Fnt-recovery-cohesive-20261129-060037',revision:'e44235d14eada968e38267654ecff9b4125cdea7'},
  '081140':{folder:'Fnt-recovery-ux4-source-slice-20261129-081140',revision:'fdcd7d7be4cc70400e3b1ff38d6108995fa8bc4f'},
};
const images=[];
for(const [stage,name,relative] of plans){
  const source=resolve(downloads,builds[stage].folder,'evidence',...relative.split('/'));
  const original=await readFile(source),info=await stat(source),file=`${stage}-${name}.png`;
  if(original.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error(`Not a PNG: ${source}`);
  await copyFile(source,resolve(destination,file));
  await utimes(resolve(destination,file),info.atime,info.mtime);
  const copied=await readFile(resolve(destination,file));
  if(!original.equals(copied))throw Error(`Historical image bytes changed: ${file}`);
  images.push({file:`recovery-log-evidence/${file}`,stage,revision:builds[stage].revision,source,sha256:createHash('sha256').update(original).digest('hex'),bytes:original.length,width:original.readUInt32BE(16),height:original.readUInt32BE(20),originalFileModifiedAt:info.mtime.toISOString(),captureTimeBasis:'Individual browser capture timestamp not recorded; file modification time is not relabeled as capture time.',dpr:null,browserZoom:null,fixture:'Synthetic archived Recovery browser-test evidence; exact operation is preserved in the original source path.'});
}
const patches=[
  ['full-page-e1347fce','d3eed891','e1347fce',['src/recovery-prototype.ts','src/recovery-prototype.css','src/dialog.css','src/recovery-review.ts']],
  ['cohesion-88597187','e1347fce','88597187',['src/recovery-prototype.ts','src/recovery-prototype.css','src/recovery-review.ts','src/page-ui.css']],
  ['synced-fixture-f584a0cb','88597187','f584a0cb',['src/recovery-prototype.ts','prototypes/comparison/style.css']],
  ['truth-back-fdcd7d7','e44235d1','fdcd7d7',['src/recovery-prototype.ts','src/recovery-review.ts']],
];
for(const [name,before,after,paths] of patches){
  const bytes=execFileSync('git',['--no-pager','diff',before,after,'--',...paths]);
  await writeFile(resolve(destination,`${name}.patch`),bytes);
}
await writeFile(resolve('prototypes/recovery-log/evidence-manifest.json'),JSON.stringify({version:1,policy:'Preserved historical PNGs are byte-identical. Missing individual capture timestamps/zoom/DPR remain unknown. New screenshot metadata is recorded separately.',images},null,2)+'\n');
console.log(`Verified and preserved ${images.length} historical images and ${patches.length} exact source diffs.`);
