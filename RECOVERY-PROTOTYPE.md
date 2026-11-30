# Fnt recovery experience prototype

## Open the preserved build

Requires Node.js 20+ (no npm installation needed to run the prebuilt version).

1. Extract the portable archive into Downloads or another non-Desktop folder.
2. Run `node .\serve-recovery.mjs` from the extracted folder, or run `.\Start-recovery-prototype.ps1`.
3. Open the exact loopback URL printed in the terminal. The default is `http://127.0.0.1:5294/recovery-review.html`, the shared Kit previewer. If occupied, a new free port is selected; an existing server is never reused or terminated.
4. Keep that terminal open. Ctrl+C stops only this server.

Do not open the HTML using file://, deploy it, run the normal product dev entry, or use an existing production website origin. Data is tied to this demo's loopback port/browser profile. A different port opens a separate demo.

## Current desktop improvements and actual-change log

The newer isolated review is `http://127.0.0.1:5316/recovery-review.html`.
Its **Change log** opens `http://127.0.0.1:5316/recovery-log.html`; the log links
back to the preview. This does not replace the preserved 5294/060037 or
5394/1845 references.

Recovery now uses two desktop section columns at 1100px and intrinsic-width,
wrapping ancillary actions instead of full-sheet button strips. At 600px and
below it keeps stacked rows and 44px touch targets. Raw connection status fields
are stacked separately; hub source cards, shared shell tokens, icons, original
Back, confirmations and functional routes are unchanged.

Comparison source actions are directly available in each source row again.
The rejected side radios and separate "Editing source" toolbar are removed;
choosing Commits, Uploads or a file immediately targets that row's source.
Commits and Uploads reuse Fnt's existing history/upload icons and `.icon-button`;
full paths remain in tooltips and the existing Source details disclosure.
The shared wrapping controls and 44px mobile hit areas remain unchanged.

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

`prototypes/recovery-log/timeline.json` is the maintained actual-change feed.
Only append implemented changes with source/evidence provenance. Use new
`desktop-vN` evidence names for future captures: the finalizer rejects changed
bytes at an existing name. Individual historical capture times/zoom/DPR remain
unknown where not recorded. Current screenshots are viewport-only at 770px
height; reports distinguish offscreen/closed-disclosure measurements from the
content actually visible in each PNG.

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

Compare opens the actual comparison immediately. Select Left or Right in either
source card; one shared strip contains the original device, Commits, Uploads and
file controls. Original DOM nodes and side-bound handlers move together. Changing
the target closes its open picker without redirecting an in-flight source read.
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
| GitHub restore | Latest / Commit history / Full backups; search, select, pinned revision/path, full counts and availability, optional Compare first, direct whole-copy confirmation, pre-restore preservation, actual synthetic grid replacement, disconnected-sync receipt. |
| File restore | Validated fixture selection, preview, same explicit whole-copy confirmation and post-restore receipt. No restore on file selection. |
| Browse before restore | Selected copy opens in the actual Fnt app in a read-only frame: switch tabs, scroll and inspect cell values/formulas. A unique temporary prototype database keeps the source separate from current Fnt data; closing cleans it up. Completeness metadata is secondary, under Source details. Comparison Back returns to the originating preview. |
| Local history | Full and tabs-only entries, completeness disclosure, Preview / Restore / named Download, explicit unavailable download for thin entries. Pre-action recovery is also written by the real Fnt Store. |
| Compare | Opens the actual Fnt side-by-side engine directly. Left/Right source cards share one set of native device, Commits (including Latest), Uploads and file controls. Cell/bulk choices, undo/clear, review and final confirmation remain intact; actual merged synthetic grid saved; optional remote-update simulation. File comparison needs no GitHub connection. Sources/assets remain in demo recovery metadata. |
| Connection / sync | Browse-only sign-in simulation, remember preference (no token), separate write-capable sync confirmation, pause, recheck, compatible-merge branch, overlapping-review branch, preserved read-only reviews, disconnect confirmation. |
| Import | Separate Ingredients / Meals / Master source pickers, attached Meals original option, exact target descriptions, preflight table, Master ambiguity resolution, report download marked Not a backup, confirmation, synthetic grid mutation and pre-import recovery. Advanced whole-copy Excel replacement is separate. |
| Export | Real synthetic XLSX via existing Fnt exporter; unchanged generated original-XLSX download; native demo backup; distinct embedded-snapshot restore simulation warning that later Excel edits are ignored. |
| Advanced | Conditional filename migration with device / legacy / canonical previews and four directions; create-if-absent and stale-head branches; explicit shared-copy replacement with photo exclusion and displaced-source preservation. |
| Settings / demo | Collection title, storage-protection simulation (not a backup), save locally / reload, separate sample-data confirmation, synthetic-demo reset. |
| Adverse states | Missing photo files, offline, simulated 503 transfer failure, proposed 64 MiB archive limit, stale source/destination head, paused overlap conflict, Master ambiguity, invalid file, incomplete restore. |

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

To inspect **Paused - review needed**, click **Review differences** inside the GitHub sync status card. It opens the two synthetic edits directly. Choose the source values to keep, use **Review merge**, then continue to the separate final Apply confirmation. Closing without applying leaves current Fnt tabs unchanged.

## Safety and honest limitations

The staged UX4 source slice reuses the original Back button in the heading and
keeps only forward actions in the footer. Uploads and downloads show their actual
destination; history reports available photo and original-Excel counts independently
of the stored-copy type. The wrapper labels the example size cap as a prototype
limit. These source changes are not promoted to the preserved 060037 build.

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
npx playwright test --config playwright.recovery.config.ts
```

The browser suite expects the dedicated build to be served on `127.0.0.1:5294`. It uses disposable desktop/mobile contexts and synthetic fixtures only. Screenshots and final run evidence are included in `evidence`.
