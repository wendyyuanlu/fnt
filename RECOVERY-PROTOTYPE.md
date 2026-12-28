# Fnt recovery experience prototype

## Open the preserved build

Requires Node.js 20+ (no npm installation needed to run the prebuilt version).

1. Extract the portable archive into Downloads or another non-Desktop folder.
2. Run `node .\serve-recovery.mjs` from the extracted folder, or run `.\Start-recovery-prototype.ps1`.
3. Open the exact loopback URL printed in the terminal. The default is `http://127.0.0.1:5294/recovery-review.html`, the shared Kit previewer. If occupied, a new free port is selected; an existing server is never reused or terminated.
4. Keep that terminal open. Ctrl+C stops only this server.

Do not open the HTML using file://, deploy it, run the normal product dev entry, or use an existing production website origin. Data is tied to this demo's loopback port/browser profile. A different port opens a separate demo.

## Current streamlined workspace and actual-change log

The newer isolated review is `http://127.0.0.1:5316/recovery-review.html`.
Its **Change log** opens `http://127.0.0.1:5316/recovery-log.html`; the log links
back to the preview. Port 5316 serves this worktree's isolated
`dist-recovery-improvements`; the existing 5294 server serves `dist-recovery`.
Do not infer a source revision from a port or old review title. The older
5394 portable reference remains separate.

The current5294 isolated preview now has the same Recovery UI assets and a vendored
snapshot of the29-entry /756-original-image log. Its static server also needs the
canonical `review-ui` folder, `review-live.js`, log JSON/manifest/evidence and
`review-revision.json`; rebuilding Vite alone does not repopulate those log assets.
5316 remains the live source-backed log. Neither address is a production deployment.

Show each UI change once at1050x770 and once at390x770 in the log. Include other
pages or states only for meaningful differences, not near-duplicate screenshots.
Additional diagnostic originals can remain archived without being shown repeatedly.

**Backups & recovery** shows **Back up**, **Recover**, and **Compare & sync**
together, with one contextual working region. Home has Close as its sole exit.
The rejected four-task navigation row is removed. Desktop selection and
existing-file preparation stay in place; the native comparison uses the full
working width. Smaller surfaces retain the same grouped discovery and use
focused nested flows when necessary.
Back up keeps actual contents and natural-width GitHub / Download actions.
Remembered device name, filename and extended contents are
secondary details, not the first form. Missing-file consent stays beside the
actions. Existing backup upload is a separate group that retains file identity.

Recover uses actual native Commit/Backup pickers, a direct Latest action, file
attachment and browser history. Choosing a picker source pins the copy and
prepares its identity, contents and recovery action directly. Optional list
management keeps its own search/type filtering. Desktop list and selected facts
share a bounded layout; narrow screens associate facts/actions with the selected row
before later copies. Optional source details follow the actions. Selecting a source offers optional
native Browse or Compare and direct Recover this copy; Browse is not mandatory.
One final replacement confirmation names the pinned source, destination, missing
files and preservation/sync consequences. Returning from Browse, Compare or
confirmation retains the source/search/file; native Browse keeps its same iframe,
grid tab and scroll. This replaces the user-rejected device-first P1-P4 layout
and its three indistinguishable stretched navigation rows.

Sync has explicit connection/token presentation and a separate initial-source
binding and Enable auto-sync action. Token fields are fixed, read-only
non-credential placeholders; real credentials must never be entered. Successful
actual local saves queue an isolated fixture publish, using Fnt's pure
`mergeSyncWorkbooks` engine for compatible changes and conflict classification.
Acknowledgment is read back before advancing the baseline. Focused desktop/mobile
tests cover actual grid edits, pause/resume and offline pending state without
entering Compare. This is still simulated GitHub storage, not a live transfer.
Backup/download/upload do not enable sync; restore pauses; imports disconnect.
Signing in alone never publishes. Photo bytes are not transferred by sync.

Sign-in returns to preparation without uploading or applying. Inspection does
not pause sync or change current data. Preserve-current failure blocks replacement;
duplicate Apply is guarded. Restore retains sign-in but pauses sync, never publishes.
Leaving or applying native Compare now persists an immutable source/choice
record for read-only reopening after reload. Package identities are opaque
and pinned, not guessed from equal book contents. Merges retain assets from
both selected packages and require an explicit byte-source choice for
same-name collisions. Original files are never substituted from a gallery.
Pending byte-source choices are presented beside their picker, not diagnosed
as lost photos; genuinely absent files retain their separate warning.
The added Left/Right package choices use separate shared option rows with wrapping
source descriptions, including long unbroken paths. Their original radio inputs,
mutual exclusivity, readiness and native Apply behavior are retained.
Reviewed synthetic imports and sample replacement preserve current data before
replacement, refuse on preservation failure and guard duplicate Apply.
If replacement finished but status persistence failed, retry saves status only,
never reimports or regenerates sample data. An unconfirmed replacement routes
to recovery inspection rather than blindly repeating it.
Ingredients append; Meals replaces its current table and retains a uniquely
named pre-import table; Master blocks ambiguous identity until reviewed.
Previewed fixture records are the records applied, with canonical first-match
Meals labels and explicit manual Master values. Whole-copy Excel projection
does not manufacture missing photo or original-file bytes.
 No overall acceptance or
completion is claimed. Results have one
Return to app exit. Excel import/export/originals and settings remain secondary.

Shared shell/icon/scrollbar tokens and mobile targets remain in use.
Action groups wrap naturally; contents details expand on demand.
Shared compact-control variants preserve primary/secondary and navigation styles;
generic compact buttons no longer override `.primary` or `.panel-tabs`.

Comparison source actions are directly available in each source row again.
The rejected side radios and separate "Editing source" toolbar are removed;
choosing Commits, Uploads or a file immediately targets that row's source.
Commits and Uploads use their original native text dropdowns, not the injected
history/upload icon replacements. Device and file controls retain the original
14px source-header glyphs and original sizing: `calc(1.2em + 14px)` on desktop,
30px on narrow screens, sourced from `d3eed891e7c964007df77f72e19c9bc796666a90`.
Full paths remain in titles and Source details. Other mobile controls retain
their 44px targets; no side selector is reintroduced.
The original source-control exception is scoped to the prototype comparison;
shared mobile page rules remain unchanged. Product copy omits repeated "Fnt"
prefixes while retaining actual filenames and identifiers.

The log reuses Kit's canonical `mountTimeline`, stylesheet and screenshot
viewer. It starts at the actual full-page request and records implementation
revisions, exact feedback excerpts/applied influences, preserved historical
images, known capture gaps and current before/after evidence. Historical images
are not recreated or resized. Final 060037 images are explicitly identified as
successor-build evidence, not exact captures of intermediate commits.
Unimplemented Cap proposals are not recorded as completed work.

Build with `npx vite build --config vite.recovery.config.ts --outDir
dist-recovery-improvements`. Set `FNT_REVIEW_LIVE` to the existing approved
serving-owner `review-live.js`, then run
`node scripts\serve-recovery-improvements.mjs 5316`. The read-only server serves
the existing canonical modules and a Recovery-only revision endpoint. The
existing bootstrap is the sole update loop; this does not access Bob's log,
registry, profiles or private data.

Run `npx tsc --noEmit`, `npx vitest run tests\recovery-prototype.test.ts` and
`npx playwright test --config playwright.recovery-improvements.config.ts`.
The current workspace suite replaces the former menu-navigation suite, preserved
as `tests\browser\recovery-prototype.reference.ts`. The alternate Recovery
config also tests the workspace against 5316 (or `FNT_RECOVERY_URL`), not the frozen
5294 build. No historical server is modified.

`prototypes/recovery-log/timeline.json` is the maintained actual-change feed.
Only append implemented changes with source/evidence provenance. Use new
`desktop-vN` evidence names for future captures: the finalizer rejects changed
bytes at an existing name. Individual historical capture times/zoom/DPR remain
unknown where not recorded. Current screenshots are viewport-only at 770px
height; reports distinguish offscreen/closed-disclosure measurements from the
content actually visible in each PNG.

Create a log only when the user specifically requests one for that prototype.
This Recovery log was requested: update it with every improvement before delivery,
without reminders. Include screenshots for visual changes and meaningful
Before/After comparisons; preserve the actual originals and their versions.
Clean product views do not render the repeated Proposed/Synthetic badges. The
single non-live disclosure stays in the external previewer, and direct diagnostic
pages retain their safety markers. Capture new product-facing screenshots from
the trusted clean preview, not the diagnostic entry.

## Source provenance

This is the actual Fnt app, not an HTML imitation. The grid, toolbar, custom SVG icons, shared dialog shell, spacing, controls, scrollbars, comparison engine and XLSX exporter come from the captured Fnt source.

## Full-page revision and dialog reference

Every recovery step now uses the shared full-page dialog variant: a page heading,
Back navigation, scrollable content and persistent action footer. Return to Fnt
closes the flow without applying anything. Mobile status cards and actions stack,
tabs wrap, and touch targets are at least 44px. Comparison and saved-copy browsing
keep the actual Fnt interfaces and return to their originating page.

The unchanged **1845 dialog reference** remains a separate portable version:
`Fnt-recovery-prototype-20261128-1845.zip`, SHA256
`D4DD0E3D217E935DAC15A536305B5ED039ADC3F85524F56FFAA06FD4ADE48D7A`.
Its retained review URL is `http://127.0.0.1:5394/recovery.html`; the new full-page
candidate is separate at `http://127.0.0.1:5294/recovery.html`. Both are laptop-only.
Kit and Polisher reviewed shared-component reuse; the user-liked source tabs are
preserved. Icon alternatives are not integrated without user selection.

Open `http://127.0.0.1:5294/recovery-review.html` for the same shared **Kit previewer**:
Mobile/Desktop, fit/zoom and touch preview controls reuse its exact canonical
modules. The device frame shows the actual recovery app, not a copied mockup.
Non-final synthetic badges and demo controls are moved out of the product flow
into the previewer's header, which explicitly discloses simulated data/transfers
and no live writes. Scenario, sample-file, reset and legacy-filename controls live
there. Direct `recovery.html` remains the diagnostic version with safety markers;
the clean query parameter cannot hide those markers outside this previewer.

Comparison reuses Kit's shared heading: the original Back icon precedes the title,
Sync stays on the right, and mobile/coarse header targets remain 44px without
changing the 18px SVGs. Shared-module and patch identities are recorded in
`recovery-shared-ui-provenance.json`. No canonical Local/Website preview binding,
production renderer, or owner source was changed.

## Cohesive comparison revision

Recovery and comparison now import one `src/page-ui.css`, derived from Kit's
comparison presentation. Both use the same pale canvas, 1640px content frame,
aligned header/content/action gutters, white panels, source cards, metadata and
neutral status tokens. Competing source/header styles were removed rather than
layered over the shared file. Desktop controls use the existing compact foundation;
mobile actions keep 44px hit areas and unchanged 18px toolbar glyphs.

Compare opens the actual comparison immediately. Each source row directly exposes
its own device, Commits, Uploads and file controls; no side selector or detached
toolbar remains. The rejected selector version is preserved in the log as Before,
not described as the current improvement.
The native file picker validates the demo archive in place; it does not open a
second source chooser. Back returns to the originating preview or saved review,
or the Recovery hub for a new comparison.

Filler introductions and admonishing subtitles are removed. The Kit previewer
has one disclosure line and grouped controls. Scenario changes display their
specific effect immediately; the selected scenario is restored after reload.
Prototype safety boundaries are unchanged. The 1845 and 0514 packets remain
historical references, not acceptance of this newer candidate.

- Primary source HEAD: `ed8075c8973daef16345134c646d29652f7ac2c2`.
- Authorized independent export captured: `2026-11-29T00:59:27.5973826Z`.
- Primary tracked/untracked application source and configuration were included, including uncommitted `src/app.ts`, storage, Meal log, ingredient, draft, nutrition/converter, GitHub client and sync changes; untracked `src/private-workbook-ui.ts`, `src/nutrition-converter-import.ts`, and `src/nutrition-ui.css`.
- Parent verified every exported file's hash before copy, in the copy, and after the entire copy. HEAD and porcelain status were unchanged. See `source-provenance.json` and the complete original `recovery-source-provenance.json`.
- No code/build/install/script was executed in the primary checkout; no owner's files were changed. Prototype development and dependencies were confined to the isolated worktree.
- This is a fixed source snapshot, not an assertion that subsequent owner changes are integrated. Coauthor-only future backup work was not overlaid.
- The portable source deliberately excludes unused published test datasets, public builds, profiles, credentials and dependency trees. The recovery build uses `publicDir:false`; it never loads published testing data.

## What is interactive

| Family | Working prototype flows |
|---|---|
| Status | Separate local save, sync, and full-backup facts; explicit scope; current device; synthetic destination. |
| Back up | GitHub full-backup creation simulation, optional real synthetic-file download, one capture identity, collision-safe filenames, persisted shared device name, incomplete-photo warning, progress and independent result wording. |
| Existing file | Actual synthetic JSON file picker, format/book/asset manifest validation, original capture preview, file-only upload simulation, no current-data mutation. Downloadable fixture, damaged and oversize fixtures. |
| GitHub restore | Latest / Commits / Backups inside Recover; search, select, pinned revision/path, counts and availability, optional Browse/Compare, one whole-copy confirmation, preserve-first replacement, retained sign-in with paused sync. |
| File restore | Validated fixture selection inside Recover, optional Browse, one whole-copy confirmation and post-restore receipt. No restore on file selection. |
| Browse before restore | Selected copy opens in the actual Fnt app in a read-only frame: switch tabs, scroll and inspect cell values/formulas. A unique temporary prototype database keeps the source separate from current Fnt data; closing cleans it up. Completeness metadata is secondary, under Source details. Comparison Back returns to the originating preview. |
| Local history | This browser source tab; single selection, optional Browse/Compare and named Download for actual archives. Thin entries cannot be downloaded as full backups. |
| Compare | Actual Fnt engine with direct per-side controls, cell/bulk choices and one host-owned final confirmation. Choices survive Back; sources/assets retained in demo recovery metadata. File comparison needs no GitHub connection. |
| Connection / sync | Operation-specific sign-in simulation, remembered identity without tokens, sync kept separate, pause/recheck/disconnect. No invented conflicts, compatible-merge guarantees or persisted previous-review claims. |
| Import | Separate Ingredients / Meals / Master source pickers, attached Meals original option, exact target descriptions, preflight table, Master ambiguity resolution, report download marked Not a backup, confirmation, synthetic grid mutation and pre-import recovery. Advanced whole-copy Excel replacement is separate. |
| Export | Real synthetic XLSX via existing Fnt exporter; unchanged generated original-XLSX download; native demo backup; distinct embedded-snapshot restore simulation warning that later Excel edits are ignored. |
| Advanced | Conditional filename migration with device / legacy / canonical previews and four directions; create-if-absent and stale-head branches; explicit shared-copy replacement with photo exclusion and displaced-source preservation. |
| Settings / demo | Collection title, storage-protection simulation (not a backup), save locally / reload, separate sample-data confirmation, synthetic-demo reset. |
| Adverse states | Missing photo files, offline, simulated 503 transfer failure, proposed 64 MiB archive limit, stale source/destination head, preservation failure, Master ambiguity, invalid file, incomplete restore. |

Use **Scenario**, **Reset data**, **Sample file** and **Legacy filenames** in the
Kit previewer header. A short status explains each selected condition immediately:
missing photos affect backup contents, offline/error block GitHub actions,
oversized backups fail size checks, and changed revisions block restoration.
The raw diagnostic hub retains its Demo controls. The default fixture has six
Fnt tabs, 22 food records, six tiny PNGs and two generated original Excel fixtures.
Supporting-tab records are not counted as food records.

Latest synced Fnt data is a separately persisted fixture, not a copy regenerated
from the current local tabs. It starts with the two review differences and survives
comparison navigation and reload. Only confirmed simulated remote updates change
it; local restores and independent full backups do not.

To inspect **Paused - review needed**, open the retained review from the sync working screen. It opens the two synthetic edits directly in the original **Compare versions** UI. Its existing **Reset**, **Review choices**, **Submit decision** and **Submit decision?** confirmation are preserved. Missing package counts and photo/original-file byte choices are added inside that existing confirmation, not a replacement page. Native Back returns to Recovery with its source and working state retained. Closing without applying leaves current Fnt tabs unchanged.

Comparison mounts the original template, styles and controller in the same document
through a scoped ShadowRoot; it is not a nested comparison iframe. Native source
pickers, choice review and confirmation remain the original controls. A file-only
difference can use the existing Submit decision action without inventing a data
choice. Required same-name file decisions must be complete before Apply.

Save, recheck, progress and completion feedback stay inline on the current working
screen. Download invokes the supported native save-location picker from the explicit
user gesture; cancellation retains the screen. Saved is reported only after close
and exact file read-back. Unsupported browsers use their download UI with an explicit
unconfirmed-disk-save disclosure. Native-save handles and cancellation are exercised
with browser-test mocks; the physical OS picker Cancel path has not been manually
verified. Input cancellation and intercepted empty selection retain Recovery and its
drafts; neither is treated as Close or Back.

## Safety and honest limitations

Uploads and downloads identify their actual destination; history reports available
photo and original-Excel counts independently of stored-copy type. The wrapper
labels the example size cap as a prototype limit. Source/build mappings above,
not an old portable-build title, identify the served candidate.

- **Prototype only.** No deployment, PR, public hosting, real GitHub write, sign-in, sync, gallery transfer or production recovery.
- Separate loopback origin, `fnt-recovery-prototype-*` IndexedDB namespace and demo-only metadata key. Runtime refuses other database names, external fetches and all network mutations; the portable server is read-only and sets a restrictive CSP. Service-worker registration, published starters, startup credential retrieval, production migrations and sync scheduling are disabled. An origin already controlled by a service worker is refused without changing its storage or registrations; launch on another fresh port.
- No personal file, real photo, token, production storage or private GitHub content is required or seeded. Use only generated fixtures. Production backup formats are deliberately rejected by the demo file picker.
- All remote receipts say **simulation**. A file-download request does not prove a disk save. Offline and failures never turn into fake success.
- Downloaded `.fnt.json` files use the deliberately distinct `fnt-recovery-demo` format. They are **not production-restorable backups**.
- The synthetic PNGs are small image fixtures, not real food photos. Original Excel files are generated fixtures. Their counts are real within this demo package, not measurements of a user's installation.
- Complete-backup sources retain available asset payloads in the demo package; real comparison still works on Fnt document objects. The prototype preserves accompanying packages in demo metadata but **does not implement a production transactional asset resolver, historic private-gallery retrieval or resumable binary transfer**.
- Excel imports and embedded-snapshot extraction use named fixtures, not arbitrary XLSX parsing. The real existing XLSX exporter does run; its output embeds synthetic tabs, not the richer proposed companion asset metadata.
- A 64 MiB backup boundary and 30 MiB safe Excel reimport boundary are demonstrated design constraints, not verified size suitability for real archives.
- Comparison drafts are not promised to survive reload in this prototype; completed local synthetic mutations and demo backups/history/device identity persist.
- Browser-storage protection and authentication are simulated; no browser permission request or credential is performed.
- Friendly backup titles and commit messages in the seeded picker are fixed example descriptions, not user-entered names. There is no backup-title or commit-message editor. Device name changes the generated backup filename only.
- Saved-copy preview uses the real Fnt grid with editing controls disabled, not an editable restore or an independent production website. Photo/gallery recovery remains subject to the synthetic-asset limitations above.
- Six prototype action icons use Arty's original SVG design candidates, retaining the existing 18px inline toolbar-icon mechanism. Additional alternatives remain in Arty's shared selection UI and are not integrated or approved here.
- Mobile checks use desktop/mobile browser contexts and 320px portrait/short-landscape viewport cases. Physical-phone and on-screen-keyboard behavior are not certified. The preserved tab appearance is not a claim of full roving-keyboard accessibility.

## Rebuild or run validation

From `source` in the portable folder (or the isolated development worktree):

```powershell
npm ci --ignore-scripts
npx tsc --noEmit
npx vite build --config vite.recovery.config.ts
node .\serve-recovery.mjs
```

The normal production Vite configuration must not be used for this prototype. The dedicated build has no published data or service worker.

Focused checks:

```powershell
npx vitest run tests\recovery-prototype.test.ts
npx playwright test --config playwright.recovery-improvements.config.ts
```

The current browser suite expects `dist-recovery-improvements` on
`127.0.0.1:5316`. It uses disposable desktop/mobile contexts and synthetic fixtures
only. For product-only originals at1440/1050/390/320, use
`node scripts\capture-recovery-workspace.mjs 5316 prototypes\recovery-log\evidence vN native`
with a fresh version. Existing reports and images must never be overwritten.
