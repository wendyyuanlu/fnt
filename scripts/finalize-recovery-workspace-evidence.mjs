import {readFile,readdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';

const root=resolve('prototypes/recovery-log'),evidence=resolve(root,'evidence');
const manifestPath=resolve(root,'evidence-manifest.json'),timelinePath=resolve(root,'timeline.json');
const manifest=JSON.parse(await readFile(manifestPath,'utf8')),timeline=JSON.parse(await readFile(timelinePath,'utf8'));
const originalCount=manifest.images.length;
const recordedAt=new Date().toISOString(),names=await readdir(evidence);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
async function index(image,report){
  const bytes=await readFile(resolve(evidence,image.file)),sha256=hash(bytes);
  if(image.sha256&&image.sha256!==sha256)throw Error(`Changed capture: ${image.file}`);
  const file=`recovery-log-evidence/${image.file}`,existing=manifest.images.find(item=>item.file===file);
  if(existing&&existing.sha256!==sha256)throw Error(`Do not replace historical evidence: ${file}`);
  if(!existing)manifest.images.push({...image,file,sha256,bytes:bytes.length,width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20),source:resolve(evidence,image.file),captureReport:report??null,revision:image.sourceRevision??null,captureTimeBasis:image.captureTimeBasis??(image.capturedAt?'Actual browser capture timestamp; implementation time is separate.':'Capture interrupted before its report was written; individual capture time, DPR and zoom were not preserved and remain unknown.')});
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
const repairOnly=process.argv[2]==='repair';
const rootOnly=process.argv[2]==='root';
const inlineOnly=process.argv[2]==='inline';
const packagesOnly=process.argv[2]==='packages';
const lifecycleOnly=process.argv[2]==='lifecycle';
const readOnlyOnly=process.argv[2]==='read-only';
const importsOnly=process.argv[2]==='imports';
const verifyOnly=process.argv[2]==='verify';
const indexOnly=process.argv[2]==='index';
const nativeOnly=process.argv[2]==='native';
const progressOnly=process.argv[2]==='native-progress';
const assetRowsOnly=process.argv[2]==='asset-rows';
const revisionMode=['restoration','hierarchy'].includes(process.argv[2]);
if(assetRowsOnly){
  const [sha,run,capture]=process.argv.slice(3);
  if(!/^[0-9a-f]{40}$/.test(sha??'')||![run,capture].every(value=>/^v[1-9]\d*$/.test(value??'')))throw Error('Provide the committed option-row source and fresh evidence versions.');
  const report=JSON.parse(await readFile(resolve(evidence,`workspace-${run}-browser-report.json`),'utf8'));
  if(report.stats.expected!==2||report.stats.unexpected||report.stats.skipped||report.stats.flaky)throw Error('Require both option-row regression projects to pass.');
  const captures=JSON.parse(await readFile(resolve(evidence,`workspace-${capture}-capture-report.json`),'utf8'));
  if(captures.length!==8||new Set(captures.map(item=>`${item.panel}:${item.viewport.width}`)).size!==8||captures.some(item=>item.sourceRevision!==sha||!['asset-conflict','asset-selected'].includes(item.panel)||![1440,1050,390,320].includes(item.viewport.width)||item.overflow!==0||item.comparisonIframeCount!==0||!item.controlBounds?.length||item.controlBounds.some(control=>!control.withinViewport)||item.assetOptionRows?.length!==2||item.assetOptionRows[1].top<item.assetOptionRows[0].bottom||item.assetOptionRows.some(row=>row.overflow!==0||row.left<0||row.right>item.viewport.width)))throw Error('Require8 source-bound product-only option-row originals.');
  const id=`asset-option-rows-${sha.slice(0,7)}`,patch=`${id}.patch`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('This option-row correction is already logged.');
  await writeFile(resolve(evidence,patch),execFileSync('git',['show','--format=','--no-ext-diff',sha,'--','src/recovery-prototype.ts','tests/browser/recovery-workspace.spec.ts']),{flag:'wx'});
  timeline.entries.push({
    id,title:'Keep added Left and Right file-source options on separate wrapping rows',scopeLabel:'Additive file-choice layout only',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Actual option-row source commit timestamp; original before/after browser captures retain their separate source/time metadata.',
    stage:'Verified isolated markup correction; original native flow unchanged',visualChange:true,
    changes:[
      'Kit and Cap identified that the added Left/Right package radio labels shared one wrapping line at320px. The existing fieldset, input attributes, label text, opaque source identity and handlers remain unchanged.',
      'Each added label now reuses shared source-actions block-flex presentation; its text uses source-description/dialog-title for a shrinkable, wrapping description. No native CSS, paragraph spacing, control size, original comparison page or confirmation flow was changed.',
      'The existing mixed-assets test verifies separate row bounds, zero label overflow and viewport containment with a long unbroken synthetic package path at320px. Right/Left remain mutually exclusive; pending readiness and the exact chosen bytes after Apply are verified. Both projects pass; the earlier six-case focused report is also retained.',
      'Eight product-only after originals show pending/selected options at1440/1050/390/320. The prior v26 originals are preserved as Before, not recreated or overwritten. Viewport/control bounds remain valid; the separate inset-host metric is retained.',
      'Prototype-only. No Recovery production publication, new page, actor, native style overhaul or physical OS-picker acceptance.'
    ],
    visuals:[1440,1050,390,320].flatMap(width=>['asset-conflict','asset-selected'].map(panel=>pair(`workspace-v26-${panel}-${width}.png`,`workspace-${capture}-${panel}-${width}.png`,`${width}x770: existing confirmation, separate added file-source option rows.`))),
    links:[
      {label:'Exact additive markup/test patch',url:`recovery-log-evidence/${patch}`},
      {label:'Option-row and selection regression',url:`recovery-log-evidence/workspace-${run}-browser-report.json`},
      {label:'Earlier native/asset six-case regression',url:'recovery-log-evidence/workspace-v46-browser-report.json'},
      {label:'Original option-row after captures',url:`recovery-log-evidence/workspace-${capture}-capture-report.json`}
    ]
  });
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length},null,2));
}
if(progressOnly){
  const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  const diff=execFileSync('git',['diff','--','src','prototypes/comparison','tests/browser/recovery-workspace.spec.ts']);
  const id=`native-recovery-progress-${hash(diff).slice(0,12)}`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('This exact source-progress record is already present.');
  const report=JSON.parse(await readFile(resolve(evidence,'workspace-v43-browser-report.json'),'utf8'));
  timeline.entries.push({
    id,title:'Current native-comparison restoration was built, but the log update was late',
    scopeLabel:'Current source/build progress; not overall acceptance',provenance:`Working changes over ${head}; diff SHA256 ${hash(diff)}`,
    recordedAt,timeBasis:'Recorded now. Earlier implementation times were not logged contemporaneously and are not fabricated.',
    stage:`Current isolated5316 build: ${report.stats.expected} passing / ${report.stats.unexpected} failing; physical OS-picker and overall UX acceptance remain unverified`,
    visualChange:false,
    changes:[
      'Yes, changes were implemented during the recent window: restore original Compare versions controls and Submit decision? confirmation, mount it directly without a comparison iframe, add missing package/file capabilities inside that existing confirmation, and keep save/recheck/completion feedback inline.',
      'Recovery input cancellation and native-save mocks retain the same working screen. Actual physical OS-picker Cancel has not been manually verified. File-only Apply and status-only metadata retry are covered without replacing the original comparison flow.',
      'The source was uncommitted and dist-recovery-improvements was built/served on5316, while the visible log still ended at the previous evidence cohort. I delayed the feed update while consolidating failed iterations; the absence of a log entry did not mean no implementation, and delaying truthful progress reporting was my mistake.',
      'v42 had94 passes and2 selected-source CTA failures, including830.84375>770. The rebuilt shared action grouping removes redundant shells without shrinking44px controls; current v43 has96 passes, no failures, skips or flaky cases. Failed originals remain available.',
      '5294 has not yet adopted this candidate. Product-only captures and the final committed-source evidence record are being completed in the existing workflow; no new actor, production deployment or expanded runtime campaign.'
    ],
    links:['v37','v38','v39','v40','v41','v42','v43'].map(version=>({label:`Original ${version} runner report`,url:`recovery-log-evidence/workspace-${version}-browser-report.json`}))
  });
  await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,recordedAt},null,2));
}
if(nativeOnly){
  const [sha,run,capture]=process.argv.slice(3);
  if(!/^[0-9a-f]{40}$/.test(sha??'')||![run,capture].every(value=>/^v[1-9]\d*$/.test(value??'')))throw Error('Provide the committed source SHA and fresh runner/capture versions.');
  const report=JSON.parse(await readFile(resolve(evidence,`workspace-${run}-browser-report.json`),'utf8'));
  if(report.stats.expected!==98||report.stats.unexpected||report.stats.skipped||report.stats.flaky)throw Error('The complete98-case current suite must pass before this correction is recorded as verified.');
  const originals=JSON.parse(await readFile(resolve(evidence,`workspace-${capture}-capture-report.json`),'utf8'));
  if(originals.length!==40||originals.some(item=>item.sourceRevision!==sha||item.overflow!==0||item.comparisonIframeCount>0))throw Error('Require40 product-only originals from this source, without overflow or a comparison iframe.');
  const id=`native-recovery-flow-${sha.slice(0,7)}`,patch=`${id}.patch`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('This correction is already logged.');
  await writeFile(resolve(evidence,patch),execFileSync('git',['diff','77f681186bb080a404741ab7214cee5c2e65af7c',sha,'--','src','prototypes/comparison','tests/browser/recovery-workspace.spec.ts','scripts/capture-recovery-workspace.mjs','RECOVERY-PROTOTYPE.md']),{flag:'wx'});
  timeline.entries.push({
    id,title:'Restore the original comparison flow and keep Recovery outcomes inline',scopeLabel:'User-directed preservation and cancellation correction',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Committed implementation timestamp; original browser capture timestamps and served fingerprints are recorded independently.',
    stage:'Verified isolated prototype correction; physical OS-picker and overall UX acceptance remain unverified',visualChange:true,
    changes:[
      'The previous prototype did replace the final comparison Apply confirmation. That exceeded the preservation request; an unchanged grid was not an unchanged flow. The original Compare versions template/controller, source controls, Reset, Review choices, Submit decision and Submit decision? confirmation are restored.',
      'Native Compare mounts directly in the same document with scoped original styles, not a nested comparison iframe. Native Back, sign-in cancellation and source-file cancellation retain its parent Recovery screen, pinned sources and choices. Shared dropdown ownership crosses the ShadowRoot without placing inert menus outside the modal.',
      'Only missing package capabilities are added inside the existing confirmation: real synthetic tab/record/file counts, explicit same-name photo/original-file byte choices and genuine unavailable-file facts. A file-only difference uses the existing Submit decision action. Selected bytes and source-bound decisions are preserved; core data merge still requires a data choice.',
      'Save, progress, recheck, errors and completion stay inline rather than introducing status pages. The native save-location API is invoked from the original user gesture; Saved requires stream close and exact read-back. Unsupported browsers disclose browser-controlled download destination and unconfirmed disk persistence.',
      'Recovery ignores bubbled input cancellation, retaining its screen/device draft/optional download/filename/data/history. Coverage includes emulated input cancel and intercepted empty selection; native-save handles use mocks. This is not a manually observed physical OS-picker Cancel path, and those limits are not presented as physical-device proof.',
      'An already applied comparison with failed final metadata uses a status-only retry, never a repeated data replacement or remote projection. Source changes discard file decisions from the former opaque source pair. Preservation, destination/current-data guards and read-only historical reviews remain.',
      'Kit owns the Recovery-only presentation deltas; this session owns controller/lifecycle/integration. Failed spacing candidates and actual threshold failures are retained, not accepted from estimated savings. The final complete98-case report includes the selected-source CTA threshold, original native controls and truthful Recorded-time fallback in the logger.',
      'Original v24 stopped after four captures because its collector looked for Recheck on the wrong working screen; all four originals remain. v25 recorded6px beyond an inset native host, not the actual viewport. The final collector preserves that host measurement separately and verifies actual outer viewport overflow and visible control bounds. No clipping or original-Compare style changes mask that measurement; internal grid scrolling remains intact.',
      'Forty actual product-only originals cover1440/1050/390/320; previewer chrome is excluded, not retouched into the product. Historical Before originals are preserved as the rejected prototype surfaces, not fabricated original-UI captures. Different capture times and synthetic identifiers remain explicit.',
      'No production deployment, PR, real credentials, private files, live GitHub mutation or new actors. Bob retains the separate filename-only production slice. Remaining physical-device and broader UX acceptance are not silently marked complete.'
    ],
    visuals:[1440,1050,390,320].flatMap(width=>[
      pair(`workspace-v20-asset-conflict-${width}.png`,`workspace-${capture}-asset-conflict-${width}.png`,`${width}x770: rejected replacement page versus file capabilities inside the restored original Submit decision? confirmation.`,'Before / rejected replacement page','After / existing native confirmation'),
      {...image(`workspace-${capture}-compare-${width}.png`,'Original native comparison mounted directly'),caption:`${width}x770: original Compare versions controls and layout; no comparison iframe.`},
      {...image(`workspace-${capture}-save-inline-${width}.png`,'Download feedback on the retained working screen'),caption:`${width}x770: browser-download fallback disclosed inline; not proof of disk persistence.`}
    ]),
    links:[
      {label:'Exact restoration patch',url:`recovery-log-evidence/${patch}`},
      {label:'Complete98-case current regression report',url:`recovery-log-evidence/workspace-${run}-browser-report.json`},
      {label:'Product-only originals and served/source fingerprint',url:`recovery-log-evidence/workspace-${capture}-capture-report.json`},
      {label:'Retained interrupted capture originals',url:'recovery-log-evidence/workspace-v24-capture-report.json'},
      {label:'Retained inset-host measurement originals',url:'recovery-log-evidence/workspace-v25-capture-report.json'},
      ...['v37','v38','v39','v40','v41','v42'].map(version=>({label:`Preserved ${version} original runner report`,url:`recovery-log-evidence/workspace-${version}-browser-report.json`}))
    ]
  });
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
if(importsOnly){
  const sha=process.argv[3],base='c73b6e9cde44de391296d57eff676f3f0c4f43a3';
  if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('Provide the actual final import/source-choice commit SHA.');
  const complete=JSON.parse(await readFile(resolve(evidence,'workspace-v35-browser-report.json'),'utf8'));
  if(complete.stats.expected!==78||complete.stats.unexpected||complete.stats.skipped||complete.stats.flaky)throw Error('Preserve a complete successful current regression report before logging acceptance evidence.');
  const id=`preserved-imports-${sha.slice(0,7)}`,patch=`${id}.patch`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('Import/source-choice correction is already logged.');
  await writeFile(resolve(evidence,patch),execFileSync('git',['diff',base,sha,'--','src','tests','scripts/capture-recovery-workspace.mjs','RECOVERY-PROTOTYPE.md']),{flag:'wx'});
  timeline.entries.push({
    id,title:'Preserve imports first and distinguish pending file choices',scopeLabel:'Proactive source defect and current Kit feedback',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Final source commit timestamp; earlier guard implementation dd912fe and original captures have their own timestamps.',stage:'Verified isolated corrections; advanced/source edge cases and overall UX acceptance remain open',visualChange:true,
    changes:[
      'Found that reviewed imports and sample replacement recorded recovery after replacing current data. They now flush saved data and preserve the full current package first, refuse replacement on preservation failure, surface the error with a retry, and guard duplicate Apply. Corrected original v30 reproduces actual former data mutation after failed preservation; it is retained.',
      'Actual Ingredients, Meals, Master and whole-copy fixture imports are exercised with automatic sync enabled. Each preserves the previous data/package, disconnects automatic updates afterward and leaves the simulated remote copy unchanged. Ingredients appends three records; Meals replaces its current table with two records and retains a uniquely named previous table; Master adds four records only after its identity review. Previewed fixture rows are the applied rows, including numeric values and first case-insensitive Meals label matching.',
      'Whole-copy Excel projection no longer generates photo/original-file bytes that its selected fixture does not supply. Those originals remain available in the pre-import recovery package. Ingredients counts reflect the actual current table, not a hard-coded retained count.',
      'Kit inspected actual8320 original images and identified that a pending photo-byte choice was incorrectly diagnosed as unavailable twice. Pending source choices are now presented once beside their picker. The genuine absent-file warning is retained independently; the executed package case includes both a genuinely absent photo and a pending same-name photo. Apply stays disabled until source choices are complete.',
      'A later final-status failure must not blindly import or regenerate samples again. Applied data is now explicitly disclosed; Retry saves only final status. If replacement completion is unconfirmed, the next action is inspection of the preserved recovery, not another write. Both import and sample post-replacement retries are exercised and preserve identical already-applied data and one recovery copy.',
      'Original complete v35 has78 passes, no failures, skips or flaky cases:74 workspace cases plus4 canonical logger cases. Earlier complete v32 (74 cases), the final wording v33 (2 cases), and partial/preservation v34 (8 cases) are retained separately. Fourteen focused cases and eight existing fixture/merge/asset unit cases also passed. These checks do not establish production transactional or CAS guarantees.',
      'Retained original v27 metadata-sensitive probe, v28 empty path-regex selection, and v29 unpromoted-build run (60 passes/14 failures). Corrected testing excludes only real table-view activity metadata, not data/cells/revisions. The actual served dist-recovery-improvements build was then verified; a successful build to a different directory was not treated as a live update.',
      'Twenty-four original v17 before captures,24 v18 import/sample captures,16 v19 intermediate package/review captures,16 v20 package/review captures and4 each v21/v22 partial-save captures cover1440/1050/390/320. All measured horizontal overflow is zero. Earlier bytes and original reports remain unchanged.',
      'Canonical after-append logger v36 passes all four cases. Original runner images and error contexts are also archived before temporary-output cleanup; these actual-app diagnostic originals are not clean-preview replacements. Their exact individual capture times were not recorded; filesystem timestamps are labeled separately. Runner source-commit bindings identify matching tested UI bytes and can postdate the capture; they do not claim HEAD at capture time.',
      'Remaining acceptance includes real original-file/source ingestion and export/settings/migration scenarios, authentication/incoming-unsaved-draft/in-flight historical replacement and other partial-progress edges, and overall UX review. Reviewed synthetic target behavior is verified, not claimed as full original-file parsing. Recovery remains prototype-only; Bob owns the separate filename-only production slice.'
    ],
    visuals:[1440,1050,390,320].flatMap(width=>[
      ...['import-ingredients','import-meals','import-master','import-master-resolved','import-replace','sample-confirm'].map(panel=>pair(`workspace-v17-${panel}-${width}.png`,`workspace-v18-${panel}-${width}.png`,`${panel},${width}x770: exact fixture target and preservation consequences.`)),
      pair(`workspace-v14-asset-conflict-${width}.png`,`workspace-v20-asset-conflict-${width}.png`,`${width}x770: pending byte choice presented once, not diagnosed as a lost photo.`),
      pair(`workspace-v21-import-partial-${width}.png`,`workspace-v22-import-partial-${width}.png`,`${width}x770: disclose changed data and retry only its status, not the import.`)
    ]),
    links:[
      {label:'Exact combined correction patch',url:`recovery-log-evidence/${patch}`},
      ...[
        ['Original complete78-case report','workspace-v35-browser-report.json'],
        ['Earlier complete74-case report','workspace-v32-browser-report.json'],
        ['Preservation/partial-status8-case report','workspace-v34-browser-report.json'],
        ['Final pending-file2-case report','workspace-v33-browser-report.json'],
        ['Original14-case focused report','workspace-v31-browser-report.json'],
        ['Corrected former-defect reproduction','workspace-v30-browser-report.json'],
        ['Retained unpromoted-build run','workspace-v29-browser-report.json'],
        ['Retained empty selection report','workspace-v28-browser-report.json'],
        ['Retained metadata-sensitive probe','workspace-v27-browser-report.json'],
        ['Original24-image before report','workspace-v17-capture-report.json'],
        ['Original24-image import report','workspace-v18-capture-report.json'],
        ['Original16-image intermediate report','workspace-v19-capture-report.json'],
        ['Original16-image final package report','workspace-v20-capture-report.json'],
        ['Original4-image partial-save before report','workspace-v21-capture-report.json'],
        ['Original4-image safe status-retry report','workspace-v22-capture-report.json']
        ,['Original4-case after-append logger report','workspace-v36-browser-report.json']
        ,['Original runner image archive and provenance','workspace-v23-runner-capture-report.json']
      ].map(([label,file])=>({label,url:`recovery-log-evidence/${file}`}))
    ]
  });
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
if(readOnlyOnly){
  const sha=process.argv[3];
  if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('Provide the actual preserved-review commit SHA.');
  const id=`truthful-preserved-review-${sha.slice(0,7)}`,patch=`${id}.patch`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('Preserved-review correction is already logged.');
  await writeFile(resolve(evidence,patch),execFileSync('git',['diff',`${sha}^`,sha,'--','src','prototypes/comparison/main.ts','tests']),{flag:'wx'});
  timeline.entries.push({
    id,title:'Remove the false sign-in route from preserved reviews',scopeLabel:'Proactive correction identified in actual capture',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Actual implementation and original capture timestamps.',stage:'Implemented isolated correction; not overall acceptance',visualChange:true,
    changes:['The actual read-only screenshot incorrectly said sync was disconnected and suggested hidden Commits/Uploads controls. Preserved reviews now show a truthful noninteractive retained-pair notice, not a dead sign-in route. The title says comparison review, not an invented sync history.','Six focused desktop/mobile cases pass: retained sources/choices after reload, real conflict resolution with explicit paused outcome, and unchanged original native source glyphs/controls. Four new original v16 screenshots at all supported widths have zero measured horizontal overflow.','The preceding original captures remain unchanged. Advanced-flow and deeper edge acceptance recorded in the lifecycle entry remains open; no production deployment or new actor is introduced.'],
    visuals:[1050,390,320].map(width=>pair(`workspace-v14-review-readonly-${width}.png`,`workspace-v16-review-readonly-${width}.png`,`${width}x770: false disconnected/sign-in link replaced with a truthful preserved-pair notice.`)),
    links:[{label:'Exact retained-review correction',url:`recovery-log-evidence/${patch}`},{label:'Original6-case report',url:'recovery-log-evidence/workspace-v26-browser-report.json'},{label:'Original4-image report',url:'recovery-log-evidence/workspace-v16-capture-report.json'}]
  });
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
if(lifecycleOnly){
  const sha=process.argv[3];
  if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('Provide the actual lifecycle/source commit SHA.');
  const id=`saved-edit-lifecycle-${sha.slice(0,7)}`,patch=`${id}.patch`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('Lifecycle iteration is already logged.');
  await writeFile(resolve(evidence,patch),execFileSync('git',['diff',`${sha}^`,sha,'--','src','tests','scripts/capture-recovery-workspace.mjs']),{flag:'wx'});
  timeline.entries.push({
    id,title:'Verify saved-edit races and complete current review evidence',
    scopeLabel:'Actual isolated lifecycle and shared-control correction',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Actual source commit and original browser capture timestamps.',stage:'Current isolated candidate; not production or overall user acceptance',visualChange:true,
    changes:[
      'Fixed the actual shared file-action margin/direction in ui-controls.css, not a This browser height override. The form-label fallback no longer stretches the row. All native source controls still use their original glyphs/sizing.',
      'Connection settings now reuse the same token/destination fields as setup. Merged results have their own actual local capture time/revision rather than masquerading as the left source capture.',
      'Final confirmation owns the sole remote-update consent. An actual conflict resolver defaults that consent appropriately; normal Compare does not silently enable updates. Applying a resolved result retains explicit pause until Resume.',
      'Actual saved-grid-edit tests verify first331 acknowledgment does not clear queued332, a changed destination preserves a compatible129 remote edit, compatible recheck applies without Compare, and conflicting445/446 edits preserve both sources/pending data before explicit resolution. These are executed cases, not a general production CAS guarantee.',
      'The original complete v23 report has56 passes and two responsive-test harness failures. The corrected original v25 report passes those two cases against the trusted clean product at1440/1050/390/320. The taller diagnostic view, iframe detachment and outer viewport were corrected in the test, not hidden by relaxing the770px requirement. Eight fixture/merge/asset unit cases pass separately.',
      'Original v20/v21/v22/v23/v24 reports and v13 partial package captures remain preserved. The repaired collector now has16 original v14 asset-choice/history/read-only captures and52 original v15 workspace captures, all four widths, all zero measured horizontal overflow. Previous bytes remain unchanged.',
      'Full current workspace behavior is exercised, including preservation failure/retry, one Apply, source/file/search retention, actual Browse iframe/tab/scroll retention and original Compare controls. Remaining deeper acceptance includes advanced import/export/settings/migration scenarios, authentication/incoming-draft/partial-progress edges, and final UX review. No Recovery or filename production deployment is claimed.'
    ],
    visuals:[1050,390,320].flatMap(width=>['backup','recover','upload'].map(panel=>pair(`workspace-v11-${panel}-${width}.png`,`workspace-v15-${panel}-${width}.png`,`${panel},${width}x770: shared file-action margins corrected and primary recovery placed first.`))),
    links:[{label:'Exact lifecycle/source patch',url:`recovery-log-evidence/${patch}`},{label:'Original complete56-pass report',url:'recovery-log-evidence/workspace-v23-browser-report.json'},{label:'Corrected exact-product2-case report',url:'recovery-log-evidence/workspace-v25-browser-report.json'},{label:'Original first complete report',url:'recovery-log-evidence/workspace-v20-browser-report.json'},{label:'Original race/consent report',url:'recovery-log-evidence/workspace-v21-browser-report.json'},{label:'Original package16-image report',url:'recovery-log-evidence/workspace-v14-capture-report.json'},{label:'Original workspace52-image report',url:'recovery-log-evidence/workspace-v15-capture-report.json'}]
  });
  timeline.entries.at(-1).visuals.push(...[1050,390,320].flatMap(width=>['asset-conflict','asset-selected','review-history','review-readonly'].map(panel=>({...image(`workspace-v14-${panel}-${width}.png`,panel),caption:`Actual ${width}x770 ${panel}; exact selected packages and retained review.`}))));
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
if(packagesOnly){
  const sha=process.argv[3];
  if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('Provide the actual package/review implementation SHA.');
  const id=`pinned-packages-reviews-${sha.slice(0,7)}`,patch=`${id}.patch`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('Package/review iteration is already logged.');
  await writeFile(resolve(evidence,patch),execFileSync('git',['diff',`${sha}^`,sha,'--','src','prototypes/comparison/main.ts','tests','RECOVERY-PROTOTYPE.md']),{flag:'wx'});
  timeline.entries.push({
    id,title:'Pin selected packages and preserve real read-only reviews',
    scopeLabel:'Actual isolated implementation and bounded UI repairs',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Actual source commit and original browser capture timestamps.',stage:'Partial candidate; full concurrency/regression work remains',visualChange:true,
    changes:[
      'Native Compare now carries opaque selected-package identities through Apply. Equal books can no longer resolve to another file manifest. Both selected photo/Excel asset sets are retained; different-byte same-name files require an explicit source choice before Apply. Unavailable bytes are never replaced from a gallery.',
      'Leaving or applying a real comparison persists immutable source pairs and choices. Previous reviews reopen read-only after reload, retaining their own package identities rather than rereading current remote data. Legacy fabricated initial review strings are removed.',
      'Review application guards changed browser data and destination revisions, pauses publishing before applying and preserves current data. Resolving a reviewed result does not silently resume auto-sync. Unresolved conflicts cannot bypass review through Resume.',
      'Kit c018 findings applied: intrinsic shared dropdown variant; compact native file-action upload with one selected-file status; embedding root owns the native Compare gutter; next-step Sync label; duplicate lower Upload removed. The remaining global form-label margin still stretches This browser in the v11 captures; its shared root-cause correction is next, not claimed complete.',
      'Eight unit cases and the original v19 twenty-case desktop/mobile report pass. Original v17 records16 passes/two obsolete offline-setup assertions; v18 records16 passes/four incorrectly edited test preconditions. Both failed originals remain linked. Corrected v19 separately verifies blocked offline initial binding and pending offline enabled sync.',
      'Fifty-two original v11 captures cover thirteen states at four widths with zero measured horizontal overflow. The v12 package collector retained two original1440 asset-choice images, then timed out on a case-sensitive clean-title locator; remaining widths/history captures were not produced and are not claimed.',
      'Still open: lifecycle race/conditional/incoming/retry proof, full legacy-flow regression migration, remaining shared file-label margin, complete package/review capture coverage, progress failure/partial-outcome regression and visual acceptance. No production or filename deployment is performed by this prototype session.'
    ],
    visuals:[1050,390,320].flatMap(width=>['backup','upload','compare-selected'].map(panel=>pair(`workspace-v10-${panel}-${width}.png`,`workspace-v11-${panel}-${width}.png`,`${panel},${width}x770: intrinsic source actions, compact attachment and single embedding gutter candidate.`))),
    links:[{label:'Exact package/review patch',url:`recovery-log-evidence/${patch}`},{label:'Current20-case browser report',url:'recovery-log-evidence/workspace-v19-browser-report.json'},{label:'Retained v17 failure report',url:'recovery-log-evidence/workspace-v17-browser-report.json'},{label:'Retained v18 failure report',url:'recovery-log-evidence/workspace-v18-browser-report.json'},{label:'Original52-image report',url:'recovery-log-evidence/workspace-v11-capture-report.json'},{label:'Original partial package capture report',url:'recovery-log-evidence/workspace-v12-capture-report.json'}]
  });
  timeline.entries.at(-1).visuals.push(...['asset-conflict','asset-selected'].map(panel=>({...image(`workspace-v12-${panel}-1440.png`,panel),caption:'Actual retained1440 asset-byte confirmation; collector stopped later and other widths are not claimed.'})));
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
if(inlineOnly){
  const sha=process.argv[3];
  if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('Provide the actual inline implementation SHA.');
  const id=`inline-automatic-sync-${sha.slice(0,7)}`,patch=`${id}.patch`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('Inline iteration is already logged.');
  await writeFile(resolve(evidence,patch),execFileSync('git',['diff',`${sha}^`,sha,'--','src','tests','scripts/capture-recovery-workspace.mjs','RECOVERY-PROTOTYPE.md']),{flag:'wx'});
  timeline.entries.push({
    id,title:'One-page actions, inline upload and normal automatic-sync setup',
    scopeLabel:'User-directed corrections; isolated candidate, not production',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Actual implementation commit and separate original browser capture timestamps.',
    stage:'Partial implementation; no overall acceptance or deployment',visualChange:true,
    changes:[
      'All three action groups remain visible together. Desktop selected sources, existing-file preparation and native Compare occupy one contextual region, rather than separate task pages. Root Close remains the sole exit. Horizontal backup working-row stacking was removed.',
      'Existing-file upload visibly retains original capture identity, contents and destination; it creates a separate backup and never replaces browser or canonical synced data. The repeated lower Upload shortcut is still visible in this candidate and is queued for removal.',
      'Normal Sync now exposes connection/token configuration, explicit initial source binding and Enable auto-sync. The credential field is a read-only non-credential presentation; no real authentication or cloud write is made. Compare is not a normal setup prerequisite.',
      'Actual successful grid saves feed isolated pending/publish/read-back acknowledgment. Pause retains edits; resume publishes them. Offline data stays pending rather than being classified as a merge conflict. The real pure Fnt merge engine preserves local preferences and distinguishes conflicting from compatible edits.',
      'Original v14 preserves six passes and two worker-wrapper failures. Replacing that unsupported worker route with the actual pure merge core produced the original eight-pass v15 report. The current v16 eight-pass report additionally verifies retained desktop Home identity during upload. These focused results are not full concurrency, conflict-resolution or regression acceptance.',
      'Fifty-two original v10 captures cover thirteen states at1440/1050/390/320 with zero measured horizontal overflow. Source, viewport and capture time are retained; no original image or rejected predecessor is replaced.',
      'Still open: exact pinned mixed photo/Excel packages, immutable historical reviews, conditional/newer-edit/incoming/retry tests, complete conflict application, full legacy-flow regression migration, visual refinements and continued matched logging. Recheck and connection-manager pause corrections compile but have no dedicated browser acceptance yet.'
    ],
    visuals:[1050,390,320].flatMap(width=>['backup','upload','sync'].map(panel=>pair(`workspace-v9-${panel}-${width}.png`,`workspace-v10-${panel}-${width}.png`,`${panel}, ${width}x770: separate-page/one-off predecessor versus grouped inline/automatic-sync candidate.`,'Before / superseded candidate','After / inline candidate'))),
    links:[{label:'Exact implementation patch',url:`recovery-log-evidence/${patch}`},{label:'Original failed worker report',url:'recovery-log-evidence/workspace-v14-browser-report.json'},{label:'Original pure-engine correction report',url:'recovery-log-evidence/workspace-v15-browser-report.json'},{label:'Current focused report',url:'recovery-log-evidence/workspace-v16-browser-report.json'},{label:'Original52-image capture report',url:'recovery-log-evidence/workspace-v10-capture-report.json'}]
  });
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
if(rootOnly){
  const sha=process.argv[3];
  if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('Provide the actual root-navigation commit SHA.');
  const id=`single-root-exit-${sha.slice(0,7)}`,patch=`${id}.patch`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('Root correction is already logged.');
  await writeFile(resolve(evidence,patch),execFileSync('git',['diff',`${sha}^`,sha,'--','src','tests/browser/recovery-workspace.spec.ts']),{flag:'wx'});
  timeline.entries.push({
    id,title:'Keep one home exit and distinguish recovery from review',
    scopeLabel:'User-directed home navigation / working-row candidate',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Actual implementation commit and separate browser capture timestamps.',
    stage:'Current candidate; one-page inline desktop action map is still in progress',visualChange:true,
    changes:[
      'User47: the home Back button duplicated Close. Back up/Recover/Sync roots now have only Close; no duplicate footer exit. Nested source/preview/confirmation/sign-in and native Compare Back controls remain. Escape closes a root rather than clicking a removed Back.',
      'Removed the mostly empty40%-width Existing backup file card. Existing-file upload is a compact secondary row; contents and direct backup actions share the desktop working area. Recover gives its list flexible width and bounds the selected pane, with selected identity explicit.',
      'Recover this copy now names the actual recovery action and still opens the existing final scoped replacement confirmation. Sync uses Review changes to name review, not promise a write on entry.',
      'Eight targeted native cases pass, including one root exit, nested Back/consent, Escape, responsive action placement and exact original Compare source controls. The previous whole-iteration report had44 passes and2 obsolete test-locator timeouts; opening the now-secondary account disclosure resolves both in the original2-case successor report.',
      'Fifty-two original v9 images at1440/1050/390/320 show this exact root/working-row iteration with0 overflow. Prior images and reports remain original and preserved.',
      'User48 clarified why the older design was more discoverable: all actions grouped on one page. This iteration is NOT the final requested discovery model. Cap and Kit are reviewing the desktop inline action map and native Compare picker reuse; no behavior is removed and no overall acceptance is claimed.',
      'Automatic sync, real retained reviews and pinned mixed-package assets remain mandatory functionality work. A reported filter/selected-identity edge is being corrected; normal-state captures do not claim that edge is verified.'
    ],
    visuals:[1050,390,320].flatMap(width=>['backup','recover','sync'].map(panel=>pair(`workspace-v8-${panel}-${width}.png`,`workspace-v9-${panel}-${width}.png`,`${panel},${width}x770: duplicate home Back before; sole Close exit and compact working-row candidate after. This is not acceptance of separate task pages.`,'Before / duplicate home exit','After / sole Close exit'))),
    links:[{label:'Exact root/working-row patch',url:`recovery-log-evidence/${patch}`},{label:'Original8-case navigation report',url:'recovery-log-evidence/workspace-v13-browser-report.json'},{label:'Original52-image report',url:'recovery-log-evidence/workspace-v9-capture-report.json'},{label:'Original full-iteration report',url:'recovery-log-evidence/workspace-v11-browser-report.json'},{label:'Corrected secondary-account test report',url:'recovery-log-evidence/workspace-v12-browser-report.json'}]
  });
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
if(repairOnly){
  const sha=process.argv[3];
  if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('Provide the actual repair commit SHA.');
  const id=`shared-hierarchy-repair-${sha.slice(0,7)}`,patch=`${id}.patch`;
  if(timeline.entries.some(entry=>entry.id===id))throw Error('Repair is already logged.');
  await writeFile(resolve(evidence,patch),execFileSync('git',['diff',`${sha}^`,sha,'--','src','tests/browser/recovery-workspace.spec.ts']),{flag:'wx'});
  timeline.entries.push({
    id,title:'Repair actual action/tab styling and mobile selected-copy placement',
    scopeLabel:'Shared variants / Back up / Recover / Sync',
    provenance:sha,occurredAt:execFileSync('git',['show','-s','--format=%aI',sha],{encoding:'utf8'}).trim(),recordedAt,
    timeBasis:'Actual implementation commit and separate original capture timestamps.',
    stage:'Current isolated candidate; no overall completion or user acceptance claim',visualChange:true,
    changes:[
      'Actual v6 images showed the compact-controls base overriding primary and panel-tab variants. Shared variant precedence now preserves primary/secondary colors and tab borders, including hover. Recovery task tabs now render their intended active state rather than four equal white buttons.',
      'On narrow screens, the existing selected-copy facts/warnings/actions are placed immediately after its selected radio row, before later copies. No extra opening click, proxy source control or unrelated pinned footer. Desktop retains list/detail columns. Source-list form margins are removed; optional details follow the actions.',
      'Reduced the header by moving secondary account/repository management into the existing settings disclosure. Sync keeps saved-copy identity beside its review context, with extended metadata disclosed rather than a second equal card. Backup keeps the independent-backup meaning visible while technical path/filename remain editable in details.',
      'Six targeted native cases pass, including actual primary/secondary color distinction, one-row navigation, visible narrow Review replacement and original14px/30px Compare source controls. Full successor regression is still pending at this entry; earlier reports remain preserved.',
      'The first v7 collector timed out on its own incorrectly scoped settings locator after12 desktop captures. Those original images/report remain. The corrected v8 collector records52 actual images at1440/1050/390/320, all0 overflow; no earlier images were overwritten.',
      'This is a concrete visual/placement correction, not completion of missing automatic-sync, saved-review or mixed-package asset behavior. Those remain mandatory work, not approved omissions.',
      'User clarified the logging rule: prototype changes and matching entry/screenshots should be nearly simultaneous. Changes may happen first with prompt logging in the same iteration; the earlier before-preview requirement is replaced, not retained.'
    ],
    visuals:[1050,390,320].flatMap(width=>['backup','recover','sync'].map(panel=>pair(`workspace-v6-${panel}-${width}.png`,`workspace-v8-${panel}-${width}.png`,`${panel},${width}x770: actual previous candidate versus repaired shared variants and placement. This is rendered evidence, not acceptance.`,'Before / prior candidate','After / hierarchy repair'))),
    links:[{label:'Exact repair patch',url:`recovery-log-evidence/${patch}`},{label:'Focused original6-case report',url:'recovery-log-evidence/workspace-v10-browser-report.json'},{label:'Original52-image capture report',url:'recovery-log-evidence/workspace-v8-capture-report.json'},{label:'Preserved partial collector report',url:'recovery-log-evidence/workspace-v7-capture-report.json'}]
  });
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  await writeFile(timelinePath,JSON.stringify(timeline,null,2)+'\n');
  console.log(JSON.stringify({id,entries:timeline.entries.length,originalImages:manifest.images.length,recordedAt},null,2));
}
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
if(verifyOnly){
  if(originalCount!==manifest.images.length)throw Error('New captures are not yet indexed. Append their actual iteration before verifying.');
  console.log(JSON.stringify({entries:timeline.entries.length,originalImages:manifest.images.length,verified:true},null,2));
}
if(indexOnly){
  await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  console.log(JSON.stringify({entries:timeline.entries.length,originalImages:manifest.images.length,indexed:manifest.images.length-originalCount},null,2));
}
if(!assetRowsOnly&&!progressOnly&&!nativeOnly&&!presentationOnly&&!revisionMode&&!repairOnly&&!rootOnly&&!inlineOnly&&!packagesOnly&&!lifecycleOnly&&!readOnlyOnly&&!importsOnly&&!verifyOnly&&!indexOnly){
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
