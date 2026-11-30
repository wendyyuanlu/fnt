import {copyFile,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';

const captureRoot=process.argv[2];
if(!captureRoot)throw Error('Provide the owned before/after capture directory.');
const prefix=process.argv[3]??'desktop-v1';
if(!/^desktop-v\d+$/.test(prefix))throw Error('Use a distinct desktop-vN evidence version.');
const logRoot=resolve('prototypes/recovery-log'),manifestPath=resolve(logRoot,'evidence-manifest.json');
const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
for(const stage of prefix==='desktop-v1'?['before','after']:['after']){
  const report=JSON.parse(await readFile(resolve(captureRoot,`${stage}-capture-report.json`),'utf8'));
  for(const image of report){
    if(!new RegExp(`^${stage}-(hub|connection|history)-\\d+\\.png$`).test(image.file))throw Error('Unexpected capture filename.');
    const source=resolve(captureRoot,image.file),bytes=await readFile(source);
    if(createHash('sha256').update(bytes).digest('hex')!==image.sha256)throw Error(`Capture hash mismatch: ${image.file}`);
    const filename=`${prefix}-${image.file}`,file=`recovery-log-evidence/${filename}`;
    const existing=manifest.images.find(item=>item.file===file);
    if(existing&&existing.sha256!==image.sha256)throw Error(`Do not overwrite earlier evidence: ${file}`);
    await copyFile(source,resolve(logRoot,'evidence',filename));
    if(!existing)manifest.images.push({...image,file,source,revision:null,sourceRevisionBase:'fdcd7d7be4cc70400e3b1ff38d6108995fa8bc4f',captureTimeBasis:'Actual browser capture timestamp; implementation time is separate.',measurementNote:'Computed action rectangles may include offscreen or closed-disclosure descendants. The PNG establishes only painted viewport content; these are not screenshots of every measured action.'});
  }
  await copyFile(resolve(captureRoot,`${stage}-capture-report.json`),resolve(logRoot,'evidence',`${prefix}-${stage}-capture-report.json`));
}
const timelinePath=resolve(logRoot,'timeline.json'),timeline=JSON.parse(await readFile(timelinePath,'utf8'));
for(const entry of timeline.entries){
  if(!entry.recordedAt)entry.recordedAt=new Date().toISOString();
  for(const proof of entry.visuals??[]){
    for(const image of proof.before||proof.after?[proof.before,proof.after].filter(Boolean):[proof]){
      const evidence=manifest.images.find(item=>item.file===image.file);
      if(!evidence)throw Error(`Missing original evidence: ${image.file}`);
      Object.assign(image,{width:evidence.width,height:evidence.height,sourceSha256:evidence.sha256,stage:evidence.stage,captureTimeBasis:evidence.captureTimeBasis});
      if(evidence.capturedAt)image.capturedAt=evidence.capturedAt;
    }
  }
}
await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
console.log(`Recovery log references verified originals; ${manifest.images.length} immutable historical/current captures indexed.`);
