import {readFile,readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

const root=resolve('prototypes/recovery-log'),evidence=resolve(root,'evidence');
const manifestPath=resolve(root,'evidence-manifest.json'),timelinePath=resolve(root,'timeline.json');
const manifest=JSON.parse(await readFile(manifestPath,'utf8')),timeline=JSON.parse(await readFile(timelinePath,'utf8'));
const recordedAt=new Date().toISOString(),names=await readdir(evidence);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
async function index(image,report){
  const bytes=await readFile(resolve(evidence,image.file)),sha256=hash(bytes);
  if(image.sha256&&image.sha256!==sha256)throw Error(`Changed capture: ${image.file}`);
  const file=`recovery-log-evidence/${image.file}`,existing=manifest.images.find(item=>item.file===file);
  if(existing&&existing.sha256!==sha256)throw Error(`Do not replace historical evidence: ${file}`);
  if(!existing)manifest.images.push({...image,file,sha256,bytes:bytes.length,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),source:resolve(evidence,image.file),captureReport:report??null,revision:image.sourceRevision??null,captureTimeBasis:image.capturedAt?'Actual browser capture timestamp; implementation time is separate.':'Capture interrupted before its report was written; individual capture time, DPR and zoom were not preserved and remain unknown.'});
}
for(const report of names.filter(name=>/^(source-actions-|workspace-).*capture-report\.json$/.test(name))){
  for(const image of JSON.parse(await readFile(resolve(evidence,report),'utf8')))await index(image,report);
}
for(const file of names.filter(name=>/^workspace-v1-.*\.png$/.test(name))){
  await index({file,stage:'interrupted diagnostic capture v1',sourceRevision:'9a0f798b0b35228cf8225384ab38c5d7028f9484',fixture:'Original partial desktop captures from the diagnostic entry. Seven PNGs survived; the collector failed at Compare before writing a report. Not final clean-product evidence.'});
}
const image=(name,alt)=>{
  const item=manifest.images.find(item=>item.file===`recovery-log-evidence/${name}`);
  if(!item)throw Error(`Missing indexed image: ${name}`);
  return {file:item.file,alt,width:item.width,height:item.height,sourceSha256:item.sha256,stage:item.stage,capturedAt:item.capturedAt,captureTimeBasis:item.captureTimeBasis};
};
const pair=(before,after,caption,beforeLabel='Before',afterLabel='After')=>({before:image(before,`${beforeLabel}: ${caption}`),after:image(after,`${afterLabel}: ${caption}`),beforeLabel,afterLabel,caption});
const after=(panel,width,caption)=>({...image(`workspace-v3-${panel}-${width}.png`,caption),caption});
const presentationOnly=process.argv[2]==='presentation';
const revisionMode=['restoration','hierarchy'].includes(process.argv[2]);
if(revisionMode){
  const restoration=process.argv[2]==='restoration',sha=process.argv[3];
  if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('Provide the actual implementation commit SHA.');
  const id=`${restoration?'native-source-restoration':'action-first-sync-candidate'}-${sha.slice(0,7)}`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('Revision is already logged; preserve its history.');
  const patch=`${id}.patch`;
  await writeFile(resolve(evidence,patch),execFileSync('git',['diff',`${sha}^`,sha,'--','src','prototypes/comparison','tests/browser/recovery-workspace.spec.ts','RECOVERY-PROTOTYPE.md']),{flag:'wx'});
  const visuals=restoration?
    [1440,390,320].map(width=>pair(`source-actions-v3-after-selected-${width}.png`,`workspace-v5-compare-selected-${width}.png`,`${width}x770: rejected icon-only source controls versus original native Commits/Uploads text and 14px device/file glyphs. Separate original captures; not pixel-identical fixture identities.`,'Before / rejected source controls','After / native restoration')):
    [1440,1050,390,320].flatMap(width=>[
      pair(`workspace-v5-backup-${width}.png`,`workspace-v6-backup-${width}.png`,`${width}x770: device-first preparation versus actions first and secondary editable details. This is the actual candidate, not user acceptance.`,'Before / rejected device-first layout','After / current candidate'),
      pair(`workspace-v5-recover-${width}.png`,`workspace-v6-recover-${width}.png`,`${width}x770: three uniform navigation rows versus named source choices and a list-owned Show filter. Narrow selected actions are still below the fold; this is recorded as unfinished.`,'Before / uniform navigation rows','After / current candidate'),
      pair(`workspace-v5-connection-${width}.png`,`workspace-v6-sync-${width}.png`,`${width}x770: Sync buried in account settings versus a directly discoverable reviewed-update view. Automatic-sync lifecycle is not implemented in this revision.`,'Before / buried connection menu','After / direct one-off Sync')
    ]);
  if(!restoration)for(const panel of ['backup-details','sync-confirmation']){
    const item=image(`workspace-v6-${panel}-390.png`,`${panel}: actual current candidate,390x770`);
    visuals.push({...item,caption:panel==='backup-details'?'Remembered device and filename controls remain usable in secondary details.':'Actual final reviewed-sync confirmation, with explicit local/GitHub effects. This is not an automatic-sync lifecycle receipt.'});
  }
  timeline.entries.push({
    id,title:restoration?'Restore original native Compare controls and simplify the name':'Action-first layout and direct Sync: candidate remains incomplete',
    scopeLabel:restoration?'User-directed restoration / concise naming':'Back up / Recover / Sync / user-rejected candidate',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Actual commit and separate original browser capture timestamps.',
    stage:'Isolated5316 prototype, no production change or user acceptance',visualChange:true,
    changes:restoration?[
      'User correction: restore the source card before injected icon-only and enlarged controls. Commits/Uploads are original native text dropdowns; device/file glyphs are14px, desktop hit areas calc(1.2em +14px), narrow30px. Original d3eed891e7c964007df77f72e19c9bc796666a90 source supplies sizing/spacing; other mobile controls retain shared targets.',
      'Rename the experience Backups & recovery and remove redundant Fnt wording without changing actual filenames/identifiers.',
      'Original workspace-v7 report records36 passing cases. Forty original v5 captures cover10 routes at1440/1050/390/320. This includes the still-rejected device-first layout preserved as the next revision’s Before.',
      'Source/tests and actual new images establish the implemented restoration; no claim that the user accepted it or that every historical source is pixel-identical.'
    ]:[
      'Cap retracted the metadata-first and demoted-Sync proposals. I own implementation and completeness; proposals did not authorize removing requested behavior. User39–41 rejected omissions and the delayed log. This entry records the actual iteration, not a claimed successful final UX.',
      'Back up places contents and GitHub/Download actions before device metadata. Existing-file upload remains distinct. Remembered device/filename and full contents remain in Edit details; incomplete consent and optional same-capture download remain beside the actions.',
      'Recover has named GitHub/File/This browser choices, one searchable GitHub Show selector, and desktop list/selected-summary columns. Source/grid/confirmation Back behavior remains. Real390 render shows selected actions below the fold; primary controls still appear too similar. Both need correction, not a final acceptance claim.',
      'Sync is directly discoverable in one compact Sync/Back up/Recover/Compare row and from the original app Sync control. The actual comparison engine prepares a result and one final confirmation explicitly applies it locally and optionally updates the GitHub fixture. The stored source is read back and checked against the reviewed data.',
      'LIMITATION in this exact revision: ongoing automatic sync and persisted historical reviews are not implemented. This is a one-off reviewed update. Backup/download/file-upload do not enable sync; restore pauses; Excel import disconnects. No fabricated pending/syncing/synced history is claimed.',
      'Original workspace-v9 report records42 passing cases. Earlier v8 has40 passes and2 failures: the diagnostic alert exposed a generic disclaimer rather than the actual offline message; the shared Recovery failure surface was corrected. All reports are retained.',
      'Fifty-two actual v6 images capture13 routes at1440/1050/390/320, with0 horizontal overflow. Images show the actual current hierarchy and remaining weaknesses; no source-only update is presented as accepted visual evidence.',
      'The log was again behind the visible build. That was my failure, not a refresh defect. Logging is now explicitly required before exposing each changed preview, including rejected or incomplete iterations.'
    ],
    visuals,
    links:[{label:'Exact implementation patch',url:`recovery-log-evidence/${patch}`},{label:'Original browser report',url:`recovery-log-evidence/workspace-v${restoration?'7':'9'}-browser-report.json`},{label:'Original capture report',url:`recovery-log-evidence/workspace-v${restoration?'5':'6'}-capture-report.json`}]
  });
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
if(presentationOnly){
  const id='nested-product-labels-24df538',sha='24df538656aaeeefbbb1563f09d850e0ef96b188';
  if(timeline.entries.some(entry=>entry.id===id))throw Error('This presentation revision is already logged.');
  timeline.entries.push({
    id,title:'Remove demo notices added after native Compare mounts',scopeLabel:'Compare / connection / product content',
    occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),
    recordedAt,timeBasis:'Actual implementation commit timestamp; original image captures are separately dated.',
    provenance:sha,stage:'Current isolated clean product view; no production deployment or acceptance claim',visualChange:true,
    changes:[
      'The rendered 320px comparison revealed another marker: its late native-frame callback set the title to Compare and merge copies · demo, bypassing the clean text handling. Clean Compare now uses the normal title and removes the simulation suffix from its remote-update label and prototype wording from file-picker titles.',
      'Connection status now shows meaningful account/destination and browser sync facts instead of Synthetic account only / No live automation. Technical prototype asset-resolver notes stay outside product-facing content; parenthesized simulation-only labels are removed cleanly rather than leaving empty parentheses.',
      'The single disclosure remains outside the actual product UI. Safety guards, diagnostic entry behavior, source/file identity, choice preservation and final confirmation are unchanged.',
      'Original workspace-v5 report:36 passing desktop/mobile cases,0 failures/flakes/skips. The clean-presentation case now checks the nested native Compare title and remote-update label as well as the blocked live-transfer and isolated-database boundary.',
      'Twenty-seven original current24df538 PNGs capture nine actual routes at1440/390/320px, all with0 horizontal overflow. Earlier24-image sets and the original demo-suffix Before remain preserved, not silently replaced.'
    ],
    visuals:[1440,390,320].map(width=>pair(`workspace-v3-compare-${width}.png`,`workspace-v4-compare-${width}.png`,`${width}x770 actual clean-product Compare: late demo suffix before, ordinary product heading after. Separate fresh synthetic profiles, with original image bytes retained.`,'Before / late demo suffix','After / product heading')),
    links:[{label:'Current36-case original report',url:'recovery-log-evidence/workspace-v5-browser-report.json'},{label:'Current27 original capture metadata',url:'recovery-log-evidence/workspace-v4-capture-report.json'},{label:'Exact presentation patch',url:'recovery-log-evidence/nested-product-labels-24df538.patch'}]
  });
  timeline.entries.at(-1).visuals.push({...image('workspace-v4-connection-390.png','Current account/sync settings without repeated prototype disclaimers'),caption:'Actual390x770 product connection view. The external disclosure is intentionally outside this product-only capture.'});
  await writeFile(resolve(evidence,'nested-product-labels-24df538.patch'),execFileSync('git',['diff',`${sha}^`,sha,'--','src/recovery-prototype.ts','src/recovery-prototype-safety.ts']),{flag:'wx'});
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
if(!presentationOnly&&!revisionMode){
const entry=id=>{
  const found=timeline.entries.find(item=>item.id===id);if(!found)throw Error(`Missing implementation entry: ${id}`);return found;
};
const direct=entry('direct-source-actions-158e9c5');
direct.recordedAt=recordedAt;
direct.changes[direct.changes.length-1]='This is a concrete interaction/height correction, not the overall workspace reorganization. Original Before, intermediate and final v3 PNGs/reports are preserved and indexed; intermediate attempts are not final acceptance.';
direct.visuals=[1440,390,320].map(width=>pair(`source-actions-v1-before-selected-${width}.png`,`source-actions-v3-after-selected-${width}.png`,`${width}x770 original selected-source captures: rejected side selector versus compact direct actions. Same source-selection workflow; independently generated synthetic profile identifiers can differ.`,'Before / rejected selector','After / final direct actions'));
const workspace=entry('streamlined-workspace-9a0f798');
workspace.recordedAt=recordedAt;
workspace.changes[workspace.changes.length-1]='The feed was initially delayed because its new commit entries had not been authored. Actual implementation is now recorded with original screenshots. Final clean-product captures use successor be60d66/fdec54b, explicitly not exact 9a0f798 renders. No production deployment or user acceptance is claimed.';
workspace.changes.push('Kit reviewed current source and the owner-provided 32-case report, finding no shared-composition blocker. Kit did not rerun the suite or accept the final screenshots; this remains source plus owner-evidence review.');
workspace.visuals=[
  pair('060037-hub-desktop.png','workspace-v3-backup-1440.png','Historical full-page hub/menu versus the immediate Back up form. Original Before is 1440x1000; After is 1440x770, a later clean-product successor build. Neither is resized or recreated.','Before / historical hub 060037','After / immediate preparation'),
  pair('desktop-v2-after-hub-390.png','workspace-v3-backup-390.png','390x770: the earlier menu/status organization versus the one Back up form. Historical diagnostic chrome is preserved in Before; the product view omits it.','Before / earlier menu','After / direct Back up'),
  pair('060037-confirmation-mobile.png','workspace-v3-confirmation-390.png','Original 390x844 confirmation versus the later 390x770 concise pinned-source confirmation. Different heights and successor revisions are explicit.','Before / historical confirmation','After / concise confirmation'),
  after('recover',1440,'Recover source workspace: selection, optional Browse/Compare and direct Review replacement. Actual fdec54b clean product, 1440x770.'),
  after('upload',390,'Existing-file validation and explicit Upload on one page; original capture identity retained. Actual clean product, 390x770.'),
  after('file',390,'File source selected inside Recover; Browse and review remain optional/direct actions. Actual clean product, 390x770.'),
  after('browser',390,'This browser history shares the Recover workspace, rather than adding another entry menu. Actual clean product, 390x770.'),
  after('browse',1440,'Optional read-only Browse uses the actual Fnt grid, not a counts-only substitute. Actual clean product, 1440x770.'),
  after('confirmation',320,'Actual narrow confirmation at 320x770: pinned source, missing-file warning, destination, consent and shared footer.'),
];
function commitInfo(sha){
  return {provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim()};
}
const updates=[
  {
    id:'clean-product-presentation-be60d66',title:'Keep repeated prototype disclaimers outside the product UI',
    scopeLabel:'Product presentation / user-directed',...commitInfo('be60d665a65fd1f96094e66b8762ba1d5cf40f9f'),
    changes:[
      'User-directed: stop showing Proposed experience / Synthetic demo badges inside the product view. Clean presentation now omits their DOM rather than only hiding it with CSS; the single disclosure stays in the external previewer.',
      'Earlier workspace-v1 screenshots came from the diagnostic entry and contained the rejected badges. Those originals are preserved as diagnostic evidence, not relabeled as historical clean-preview renders. The existing clean preview already had a CSS hiding rule; this change does not claim that rule was absent.',
      'New captures use the actual clean Fnt iframe within its trusted previewer at exact 1440/390/320px widths. They omit external review chrome from product-only screenshots without changing the app, fixture or no-live-write boundary.',
      'The clean query parameter alone still cannot weaken the direct diagnostic safety boundary. Original 34-case report includes badge omission through Recover/confirmation, blocked external mutation and prototype-only database checks.',
      'The user clarified global instructions: create logs only for specifically requested prototypes, then keep them current with visual screenshots and meaningful Before/After. For every prototype, keep synthetic disclaimers out of the UI and one disclosure outside it. These instructions are saved globally, not just in this README.'
    ],
    visuals:[pair('workspace-v1-backup-1440.png','workspace-v2-backup-1440.png','Original diagnostic screenshot with badges versus actual clean-product capture. Both 1440x770, but different presentation modes: this is not a claim that badges were previously visible in the clean preview.','Before / diagnostic capture','After / product-only capture'),after('backup',320,'Current clean product at 320x770; no repeated Proposed/Synthetic badge inside the UI.')],
    links:[{label:'Original 34-case clean-presentation report',url:'recovery-log-evidence/workspace-v3-browser-report.json'},{label:'Exact clean-product capture report',url:'recovery-log-evidence/workspace-v2-capture-report.json'}],
  },
  {
    id:'inline-source-rows-fdec54b',title:'Fix stretched source rows exposed by the real screenshots',
    scopeLabel:'Recover source layout / product progress',...commitInfo('fdec54b7c686d059e00969d58f221d30d7a94795'),
    changes:[
      'Rendered review found source radios centered above their text: the existing label:not(.inline) grid rule overrode the shared .source flex layout. Source labels now reuse the existing .inline behavior; no new CSS family or independent shell was added.',
      'Radio and source description remain side by side at 1440/390/320px. The added regression case checks their actual rectangles, rather than merely counting controls.',
      'Removed repeated simulation/no-live-transfer progress notices from clean product content. Errors retain an alert role and concrete failure message without repeating the prototype disclaimer. Diagnostic safety reporting and the single external disclosure remain intact.',
      'Final original workspace-v4 report:36 expected,0 failures/flakes/skips. Previous 30/32/34-case reports and earlier PNGs remain preserved. Twenty-four final clean-product PNGs capture eight routes at each of 1440/390/320px, all with0 horizontal overflow.',
      'Before/After are actual separate fresh synthetic profiles at matching viewports; identifiers/capture timestamps can differ. The final screenshots are fdec54b, not retroactively attributed to9a0f798 or accepted by the user.'
    ],
    visuals:[1440,390,320].map(width=>pair(`workspace-v2-recover-${width}.png`,`workspace-v3-recover-${width}.png`,`${width}x770 clean-product source rows: centered radio/extra row before, shared inline control beside its description after.`,'Before / stretched rows','After / shared inline rows')),
    links:[{label:'Final 36-case original report',url:'recovery-log-evidence/workspace-v4-browser-report.json'},{label:'Final24 original capture metadata',url:'recovery-log-evidence/workspace-v3-capture-report.json'}],
  }
];
for(const update of updates){
  const found=timeline.entries.find(item=>item.id===update.id);
  if(found)throw Error(`Entry already exists; do not silently rewrite history: ${update.id}`);
  timeline.entries.push({...update,recordedAt,timeBasis:'Actual implementation commit author timestamp; rendered captures have their own metadata.',stage:'Isolated5316 prototype; not production deployment or user acceptance',visualChange:true});
}
const patchPaths=['src/recovery-prototype.ts','src/recovery-prototype.css','src/comparison-host.ts','src/app.ts','prototypes/comparison/main.ts','prototypes/comparison/style.css'];
for(const [name,sha] of [['workspace-implementation-9a0f798','9a0f798b0b35228cf8225384ab38c5d7028f9484'],['product-presentation-be60d66','be60d665a65fd1f96094e66b8762ba1d5cf40f9f'],['source-row-correction-fdec54b','fdec54b7c686d059e00969d58f221d30d7a94795']]){
  const patch=execFileSync('git',['diff',`${sha}^`,sha,'--',...patchPaths]);
  await writeFile(resolve(evidence,`${name}.patch`),patch,{flag:'wx'});
}
workspace.links.push({label:'Exact workspace implementation patch',url:'recovery-log-evidence/workspace-implementation-9a0f798.patch'});
for(const entry of timeline.entries)for(const visual of entry.visuals??[])for(const item of visual.before||visual.after?[visual.before,visual.after].filter(Boolean):[visual]){
  if(!manifest.images.some(image=>image.file===item.file))throw Error(`Unindexed log screenshot: ${item.file}`);
}
await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
console.log(JSON.stringify({entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
