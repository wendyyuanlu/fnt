# Fnt

Link ingredients accepts named manual Meals rows as well as Ingredients dropdown
selections. Manual formula grams scale without requiring an Ingredients record;
mapped rows retain their native Amount-to-grams conversion. Deleting a linked
Meals row removes its link automatically. Deleting its base also removes dependent
links and preserves surviving ingredients' last quantities, units and cell
metadata. Native Undo/Redo and local autosave retain these changes.

Find waits 150ms after typing before starting a scan and cancels obsolete queries.
It previews up to 200 matches while scanning; navigation and replacement wait for
complete, sorted results. Wildcard matching reuses its state buffers and stops
once a match is established; highlighting and replacement retain the full span.
During a full scan, progress updates wait at least 100ms and unchanged match
counts are not rewritten, avoiding repeated layout work for zero-match searches.
Idle rendering and edits no longer warm every workbook cell for a future search;
Find still evaluates formula results on demand.

A custom, local-first spreadsheet for a personal nutrition workbook. No external
spreadsheet runtime, analytics, or backend account. Local development and the
published review build start with the same owner-authorized roleplay testing
workbook. The current full publication includes its preserved original Excel
attachment and ten matching current photo originals. Historical whole recovery
archives and local playground edits are not published.

**Review build, not a certified Excel replacement. Keep the original Excel file
authoritative until calculation compatibility and recovery are proven.**

Imported spill-wrapped named dropdowns retain their original source row and field
identities. Frozen meal selections therefore follow source meal renames instead
of saving only the displayed name. Ordinary text and computed lists without an
identifiable source remain ordinary choices; duplicate labels are not guessed.
Measurements Date inputs use numeric Excel dates with the existing date format,
and new or adjacent table rows inherit the Weight lookup from existing formulas.

Processed nutrition tables accept valid returned quantities without a separate
consumed-quantity checklist. Edit the existing table directly; changing one
quantity preserves the other returned fields. Adding reviewed nutrition
intentionally replaces existing nutrition values without another approval
checkbox. Existing parsing, Amount/Unit pairing, source identity, reference and
duplicate-receipt checks still apply. Changes to linked Master servings still use
the existing Overwrite Master serving control. An omitted optional Type retains
the captured ingredient selection.
Legacy saved quantity flags remain compatible, but are not a manual Add gate.
Draft and logged-food **Add as ingredient** accepts independently blank Grams,
Amount and Unit. Supplied numbers must still be positive; existing nutrient
values are not scaled to zero when a weight is cleared. In **Get nutrition**,
blank Ingredient references explicitly ask Gemini to estimate weight from the
description, Notes and restaurant/product context. New freeform inputs start
blank rather than silently choosing 100g or 1 tbsp. Returned positive estimated
Grams become the Ingredient reference; supplied reference quantities, exact
request identities and duplicate-receipt checks remain protected.
Tracked edits prepare the same validated preview with private copies of destination
worksheet cells, without copying unrelated worksheet cells. Preview results never
expose a workbook; Add still performs full isolated preparation before writing.
Workbooks with write-through shared text aliases use full isolated preview copies
because their writes can target cells outside the selected destination worksheets.
Autosave completion and the existing source, numerical and receipt checks remain
required.

Large primary workbook saves and ordinary journal compaction use a compressed
local record to avoid Chromium's per-record IndexedDB limit. Formula templates,
undefined properties, pending operations and journal versions are retained;
smaller primary records keep their existing format. Reload older open clients
before editing a packed local record: they cannot decode it and must refuse it,
not replace it with an empty workbook. This does not change exports or remote
workbook data. Large explicit replacements also use this encoding for their
checkpoint and sync base; existing plain records remain readable.
Checkpoint menus read only metadata; an explicit restore reads the selected
workbook or its independent recovery archive, not every historical workbook.
Packed primary reloads decode in the existing codec worker, then recheck the
exact primary bytes and replay the journal inside one read transaction. A
concurrent primary change retries from its new bytes rather than adopting stale
decoded data; unchanged validated replacement state retains its reuse path.
Compressed archives decode incrementally and retain Unicode through JSON escapes,
avoiding a full inflated byte buffer and a workbook-sized two-byte JSON string.
The archive format, formula templates, validation and recovery fields are unchanged.
Packed primary saves stream worksheet cells into gzip instead of assembling
workbook-sized JSON and UTF-8 buffers before compression.
Recovery backup Blobs stream workbook cells and food-capture history rather
than constructing a full-workbook JSON string. Exact replacement recovery
freezes data and formula templates before asynchronous photo/original reads
without cloning the whole workbook. Large GitHub copies are read as
checksum-verified raw Blobs; the replacement preview retains metadata and a
verified packed snapshot instead of another full remote workbook. Adoption
revalidates the decoded book and retains the previous local copy in recovery.

Footer Copy prompt controls use the shared Copy icon button across nutrition
panels, retaining their accessible names, disabled states and copy feedback.
Copy prompt controls higher in a panel, including Copy photo prompt in Import
table, retain their text.
Copy and Paste use the approved shared SVG paths without changing glyph sizing
or button styling. Selected visible text, including errors, dialog prose,
modeless titles and plain button labels, takes precedence over grid clipboard
actions. Inputs, selects, contenteditable fields and already-handled clipboard events
retain their native behavior; grid range/formula copy and blank-heading dialog
dragging remain available.
New day settings omit the food Macros, Notes and Quantities disclosure sections
entirely. Food selectors, include checkboxes and existing toolbar actions remain;
stored food quantities, notes and other values are preserved when applying.
Linked meal totals use the existing lazy `LET` binding so validation and output
reuse one aggregate evaluation without duplicating its editable expression.

Draft logging saves locally without waiting for an in-progress private GitHub
request; remote sync remains separate. **Changes saved; recovery compaction needs
retry** means local journal edits were saved but consolidation of the recovery
snapshot failed, not that remote sync succeeded. Ingredient relationships retain
the producer's valid origin Type mapping through saving, compaction and reload;
unsupported fields and invalid identifiers still fail validation.
Draft logging reuses one calculation Engine for destination and day reviews
before structural insertion, then reads inserted rows with fresh indexes.
Post-insertion nutrition review creates an Engine only when its existing checks
need calculated values. Preparation copies editable workbook structure while
sharing unchanged cells; edits replace cells rather than mutate that shared data.
Undo comparison allocates paths only for changed values. Logging saves through
the existing local change journal, retaining receipt validation, persistent Undo,
version checks and independent recovery. Schema changes still use a full save;
the existing 10-second/32-write compaction policy applies to logged changes.

## Run locally

Selection has circular drag handles: opposite corners for cells, top/bottom
for rows, and left/right for columns. Row/column handles stay centered in the
visible sheet area while scrolling. The outline tracks the pointer while
dragging and snaps to cell boundaries on release. Corner dots resize the
selection, not its contents. The 10px drag-fill square sits at the top-right
of a cell selection; Fill down also remains in the toolbar.

For single-cell editing on touch devices, the first cell tap opens the existing bottom input, focuses
the keyboard and opens its applicable automatic dropdown. A second tap opens
Fnt's shortcut menu (not Android's native text-selection menu). The explicit
dropdown chevron still opens its dropdown, including on the second tap and for
manual-default cells. Cells offer Copy, Paste, Cut, Clear and Autofill.
Tapping within an existing multi-cell or axis selection opens its range menu
without discarding the selection. Selections are restored after reload; tap a
cell outside the range to return to single-cell editing.
Autofill uses the first selected cell, carries its dropdown assignment and
bindings, and increments trailing numbers only for non-dropdown text labels.
Rows/columns also offer summary Group/Ungroup, Delete, count-matched insertion
on either side, and Pin/Unpin. Clipboard permission failures are shown
explicitly, with a manual paste field when clipboard reading is blocked.

Pastes onto the last table row/column and eligible adjacent extensions join
preceding groups only for the enabled summary/plain Table settings. Both
preferences can be enabled independently; old workbooks are not silently
opted in. Adjacent columns must be empty and unambiguously belong to one table.
Whole-column pastes apply plain-text header names through the existing stable
field-rename operation, making duplicate names unique; ordinary cell-range
pastes still cannot overwrite existing table headers. Copied Master food rows
inherit the destination day's header date. Autofill affecting Master day inputs
uses the existing day-edit transaction, date anchoring and Undo safeguards.

Requires Node.js 22+.

In Meals, **Link** follows Delete and links the selected ingredient amounts to a
base ingredient. Missing or unresolved grams do not prevent linking. One
selected ingredient keeps sheet order in the base picker; multiple selected
ingredients appear first, separated from the remaining ingredients. Editing a
linked Amount or Grams removes that amount link.

**Add as ingredient**, before Pin, creates an Ingredients record with the
whole prepared meal's amount in grams and live source-meal nutrition. Its name
cell offers the source-meal hyperlink and an icon-only Unlink action. Unlink
retains the current amount and nutrition. Both features use normal local
saving, Undo/Redo, backups and sync; they do not add meat marinade.
Finite signed recipe adjustments, such as removed fat, are included when
creating and refreshing a linked meal ingredient. The whole meal must still have
finite nonnegative nutrition totals and a positive finite recipe yield; missing,
invalid or overflowing values remain explicit errors. Existing ingredient IDs,
links and quantities are retained. The creation and linked confirmation dialogs
use shared dialog action spacing even when their error message is hidden.
Link hints opened by click or keyboard stay with their visible source across
grid redraws; hover-only hints retain the normal leave delay. A source moving
behind a pinned header dismisses its hint, including beneath a transparent
selection handle.

Meals Table settings offers **Link Reheat instructions** when the separate
FrozenMeals23 table is present. Setup checks unique meal matches and matching
dates, preserves existing instructions in a new hidden Reheat column after
Portions, and adds a sheet-wide plain column group so sheet letters and table
cells share the same hidden-column geometry. Existing table-scoped groups are
not converted. FrozenMeals23 instruction cells then
edit the same ordinary text by stable record identity; they are not formulas.
Source name/date edits do not retarget established links. Missing sources show
reference errors, and conflicting setup values are refused without replacement.
Change a meal selection separately from its instructions; a combined paste is
refused rather than writing to the previous meal.

Frozen meals Mobile mode opens every table row in reverse table-row order.
Calorie and protein metadata uses an interpunct separator; other metadata separators are unchanged.
Servings uses the canonical **#** column when present; legacy **# servings**,
**Servings** and **Portions** headers remain supported when **#** is absent.
A missing or ambiguous servings column does not block entry or create a column:
the existing panel displays **1 servings** without an editable servings field.
Blank mapped servings also mean one serving; this display default never writes
to the stored source or replaces explicit nonblank values, including zero.
Unambiguous servings fields and existing shared Reheat edits retain their normal
editing, Undo and saved-state behavior.

Ctrl+click opens a safe external hyperlink. A normal click or tap shows the
displayed text preview and **Open link** action instead; editable fields retain
their normal focus and keyboard behavior. This also applies to panel fields
whose displayed labels have a separate hyperlink target.

Open panels retain their page and scroll position independently for each sheet
while switching sheets, including Frozen meals. Closing a panel explicitly
keeps it closed when returning to that sheet. This is in-session navigation
state, not a new reload or cross-device persistence setting.

Update Fnt on every device before setup and syncing. Editable links upgrade the
workbook to schema 3, which older clients refuse to open. Undo restores the data
but does not downgrade that compatibility boundary. Divergent offline edits to
the same canonical instruction use the existing explicit conflict review.

```powershell
npm install
npm run dev -- --port 5173
```

Open `http://127.0.0.1:5173`. Development updates appear immediately.
To reconnect a local preview to **only the workbook already saved at that
address and browser profile**, use this explicit development-only mode:

```powershell
$env:VITE_FNT_EXISTING_DATA_ONLY='true'
npm run dev -- --port 5173 --strictPort
```

Do not restart an occupied or previously used preview origin without checking
for unsaved work: an open development tab can reload when its server reconnects.
This mode does not seed a demo, import the published workbook, perform startup
workbook/catalog migrations, initialize date-page settings, restore a remembered
sync credential, or automatically reopen a comparison. Existing sync/review
metadata, pending edits and recovery history remain saved unchanged. If the
origin/profile has no workbook, it shows **No saved workbook at this address**
instead of substituting sample data. **Open existing private workbook** is an
explicit alternative at that empty origin: enter a private data repository and
read-only token, read and review its actual title/source/revision, then separately
choose **Open locally**. Reading uploads and saves nothing. Confirmation refuses
an existing workbook or protected recovery data, including another tab's
in-flight save. It preserves the inspected sync ancestor with sync paused and no
remembered token; connecting and syncing later is separate. Original workbook
attachments are included, but photo originals are not downloaded by this action
and may require a separate private-gallery retrieval or complete backup.
Editing and explicit local saves remain
available after an existing workbook opens; private sync requires an explicit
connection. Remove the environment variable to return to the ordinary starter
behavior. This flag has no effect on a production build.

**Recovery > Use latest GitHub copy** does not require the displaced local
workbook to save first. It checkpoints the current in-memory workbook and
available photo originals, then atomically adopts the verified GitHub copy.
An authenticated connection to that exact destination resumes even if it was
paused. If sync was disconnected, Replace also sets up sync to the verified
private repository using the token entered for replacement. That sign-in stays
temporary; replacement does not enable trusted-device credential storage.
An existing different sync destination is not automatically connected.
Comparison submission and paused-sync recheck likewise preserve current
unsaved edits without a preliminary ordinary save. Concurrent local changes and
changed GitHub revisions still require a fresh review; failed final storage
transactions never claim successful replacement.

**Recovery > Replace GitHub with local copy** first pins and verifies the exact
displaced Git blob in a separate backup commit. It uploads only a small manifest,
not another serialized/chunked copy of workbook and attachment bytes already on
GitHub. The backup remains reachable after the live file is replaced and can be
listed, previewed and restored through the existing full-backup controls.
Older chunked full backups remain readable; older application versions must be
refreshed before opening the new GitHub-workbook snapshot format.
Only after that verified backup does it start the
live replacement's transfer deadline; a progressing backup cannot consume that
deadline. The replacement rechecks the GitHub revision and local editing context
before writing, preserves current photo originals, and never retries an
unconfirmed live write automatically. Destination checks, backup publication,
the selected-copy download, local packing and acknowledgement checks still take
time; this is not a promise of immediate replacement or a longer live-upload timeout.

The final preflight rechecks the selected GitHub revision using metadata instead
of downloading and decoding that same copy again. Replacement requires GitHub's
acknowledgement to equal the Git blob SHA of the exact packed upload, followed by
a fresh matching Contents revision. The existing status identifies preservation,
writing and acknowledgement verification; phase text alone is not success.
A failed fetch or missing/mismatched acknowledgement can leave the remote write
uncertain: check GitHub before retrying. Request-initiation errors include safe
stage context, but later response-body failures may not.

An ordinary aborted Draft logging save releases its transient controls and shows
a terminal warning rather than leaving Saving displayed. A fully visible matching
inline warning suppresses only its duplicate global toast; clipped or unrelated
warnings still use the global notification. This does not automatically reconcile
a locally saved but unpublished operation or diagnose every cause of a frozen tab.

Recovery dialogs keep controls, progress, errors and data-loss or attachment
warnings, without redundant descriptions of the current browser's workbook.
Reopening a saved comparison retains its sources, decisions and history. A
revision-only change or device-local navigation does not block submission when
the saved device source still matches the current shared workbook content.
Current device preferences are preserved. Real content changes, concurrent edits and
reviews without an identifiable local ancestor retain their safety checks.

For the offline-capable production build:

```powershell
npm run build
npm run preview
```

Open `http://127.0.0.1:4173` online once, then reload after the service worker
installs. Development mode deliberately has no service worker.
The workbook-loading screen uses the unchanged `src/curled.json` in an
OffscreenCanvas worker so workbook startup cannot block its rendering.
Its `#e4eed8` background applies only while the loading screen is shown;
the workbook's normal background is unchanged.
The worker and WASM engine are bundled locally for offline use. Older browsers
without OffscreenCanvas retain the SVG player. Both paths stay centered, respect
reduced motion, and stop when startup finishes or displays a storage/error message.
These are **local-computer URLs**, not internet deployments. Each origin/browser
has separate local storage; use backup/restore or explicit sync to move data.
Browser profiles (including isolated app preview tabs) also have separate
storage, even at the same address. Importing in the agent's shared preview does
not import into an unshared user tab. **Recovery** shows that profile's origin,
Ingredients record count and whether an Excel source is attached; use
**Import Ingredients into this workbook** in the browser you actually use.
Save and wait for confirmation before refreshing to pick up a code update.
Refreshing does not sync edits from another browser profile. Both development and production load
`testing-workbook.json` into new profiles and upgrades untouched old starters,
preserving a full recovery checkpoint first. Existing edited, synced or imported
workbooks are never automatically replaced. **Recovery > Load published testing
workbook** explicitly loads that snapshot while preserving the previous archive.
The explicitly authorized game-character snapshot contains all current workbook
sheets, settings and required dropdown/conversion dependencies. The qualified
native Meals migration updates only the permitted recipe/ingredient formulas;
all other cells, cell properties, notes, formats and existing workbook settings
are conserved. Original attachment and matching photo bytes are preserved.
The editable current-workbook and Meals-formula release does not expose Cooking
mode while its separate focused native checks are completed. Unrelated panel
reviews do not block this editable-data release.
The staged Cooking mode on the Meals sheet reuses the panel controls, field identities and
native table edits; organization groups start open and add-ons start closed.
Opening Cooking mode from a selected meal or one of its ingredient cells starts
at that meal, using the existing stable table and recipe-group identities.
Selections outside its visible recipes retain the first-recipe fallback.
Add-on nutrition metadata stays visible below its disclosure title while closed
and refreshes with the recipe. Each expanded group, including the final group,
has its own bottom divider; collapsing that group removes only its divider.
Focused native disclosure headers own their keyboard activation rather than
starting a grid edit.
Ingredient Date and Portions notes show an arrow prefix. Expanded notes indent
every wrapped line; the prefix is presentation only and does not change cell text.
The staged FrozenMeals23 mobile view reuses that Cooking renderer and footer.
It presents all visible meals in reverse table order without moving source rows,
with Date, Calories - Protein, then servings. Blank servings display as 1 without
writing a default. Reheat instructions are read-only until Edit is enabled;
edits use the existing shared save and Undo path. Unique exact headers resolve
to field IDs when the panel opens, and those IDs remain captured while it is
open. Reopening after header renames requires the headers to remain resolvable;
missing or ambiguous mappings are reported rather than guessed.
Missing servings are identified without hiding inherited formula errors, and a
blank recipe date does not leave an empty trailing separator. A full
independent local backup is retained and checked against the publication before
uploading; the live browser workbook and its recovery history are not replaced.
The next empty row below a table offers the neighboring column's dropdown.
Opening or cancelling it does not extend the table; choosing a value extends it
with the existing formula and validation inheritance. Gaps and occupied rows
remain freeform.
Inserted and appended table rows also inherit date formatting and its calendar
picker. Ordinary `Weight` or `Meal` fields do not make a table a day/meal log;
only explicit `isDay`/`isMeal` markers select different log-row templates.
Literal hash labels such as `#` are text, not calculation errors.
The authorized testing snapshot is the only published workbook data. Original
Excel packages, recovery histories, tokens and subsequent browser edits are not
automatically bundled or published.

Browser tests run their synthetic starter on a separate development server at
`http://127.0.0.1:5184`, with `VITE_FNT_SYNTHETIC_STARTER=true`, public development
on port 5185, and production on port 4184. The runner owns these test-only servers
and refuses to reuse an existing server; user previews on 4173/5173 stay separate. Normal development
does not enable that test-only setting. Merely visiting demo tables or migrating
their supporting dropdown records does not prevent an untouched demo upgrade;
actual user edits, sync configuration and attached originals still do.

Selection-dependent toolbar state enumerates the selected row/column intervals,
not every dimension in the sheet. Overlapping ranges remain deduplicated and in
sheet order; selections themselves, grouping scope and edit/history behavior are
unchanged. This removes one source of repeated work during typing and selection,
not a claim that overall desktop latency meets an interactive frame budget.

Uncommitted grid/formula typing still updates save/calculation and selection
status, but does not rebuild an open Meal panel from unchanged workbook data.
If synchronous editor handling changes the workbook, generation or busy state,
the ordinary panel refresh is retained. Commits, saves and Meal-panel field
inputs keep their existing refresh paths; this is not delayed saving.

For isolated performance checks without using an existing browser workbook:

```powershell
npm run build
npx vite preview --host 127.0.0.1 --port 4187 --strictPort
# In another terminal; each measurement uses a new, disposable Edge context:
node scripts\measure-performance.mjs http://127.0.0.1:4187
npx playwright test --config playwright.perf.config.ts performance.spec.ts
```

The dedicated browser-test configuration uses ports 5188, 5189 and 4187 and never
connects to the normal development or preview ports. The measurement script separates the
first uncached scroll, the first adjacent window and 20 cached scroll samples.
Set `FNT_CPU_RATE=4` in the environment for a CPU-throttled comparison.
These synchronous calculations can still exceed interactive frame budgets;
the measurement script does not assert that latency targets have been met.

Spreadsheet-action comparisons use separate production build directories and
fresh disposable profiles, not an existing edited workbook:

```powershell
npm run build -- --outDir C:\temp\fnt-after
npx vite preview --host 127.0.0.1 --port 4289 --strictPort --outDir C:\temp\fnt-after
# Run serially, with no concurrent browser tests or profiling:
node scripts\measure-actions.mjs http://127.0.0.1:4289/ C:\temp\fnt-actions.json
node scripts\measure-actions.mjs http://127.0.0.1:4289/ C:\temp\fnt-followup.json followup
$env:FNT_ACTION_PREVIEW_PORT='4289'
npx playwright test --config playwright.actions.config.ts action-performance.spec.ts
```

The action script records served bundle/snapshot hashes, settled paint and save
times, long tasks and formula/cell fingerprints. Its optional fourth argument
is `manager`, `find`, `columns`, or `followup` for an isolated subset. `followup`
includes an immediate cold one-character Find, cell/history and structural
actions, and native wheel geometry with a screenshot. Compare preserved
before/after builds with the same script, snapshot and viewport; these samples
are observations, not statistical latency guarantees. The action test
configuration uses 5388/5389/4289. `FNT_ACTION_BASELINE_ROOT` selects preserved
baseline source instead, on 5398/5399/4288.
`FNT_ACTION_PREVIEW_PORT` overrides the published-build test port.

Group-manager cards and source previews hydrate near the viewport. Find scans
current calculated/formatted values in cancellable slices; its complete
200-result pages include collapsed and off-screen matches, and choosing one
reveals the source cell. Source and option paging never truncates the list.
Find replacements retain their result rows in gray without rescanning the
workbook. Find all or changes to the query/scope start a new search; formulas
and linked cells remain protected. Show first column pins the original sheet's
first field alongside each row preview without changing workbook pin settings.
Known layout-only commands and Undo use scoped metadata records; cell-only
repaints retain the existing toolbar and headers. Structural edits still take
the conservative reference/conflict path when unrelatedness is not proven.
Nutrition write-back validates structural Ingredient identities without reading
unused nutrition values. An already prepared review is reused only for its exact
source revision and target; table-layout changes still take the full review path.
Tracked Type writes share one operation Engine, invalidating changed Ingredient
cells between rows and rebuilding it if detail-field creation changes columns.
Each row still resolves its own current dropdown. Competing captured Type choices
merge atomically in both nutrition flows, never mixing a literal choice with
another choice's linked identity.
Tracked new Ingredient imports retain the pre-creation Type source when native
row insertion splits or extends its validation rule. Repeated imports preserve
literal choices and linked identities; actual source or rule replacement still
requires reviewing the Type again before any rows are written.
Logged day controls are indexed by stable row and field IDs; changing days
rebuilds that index rather than repeatedly scanning the full panel for each cell.
Food mode, insertion, deletion and ordering changes retain unrelated row cards,
live fields and restaurant controls instead of rebuilding the whole day.
Unchanged control properties and summary text are not rewritten; nutrition
field mappings and table membership are reused only within each fresh day view.
Full grid/chrome renders keep the visible panel and its workspace ancestors
connected; the spreadsheet itself still refreshes against the current workbook.
Card-owned DOM references are released on row/shape changes. Grid and tab
bindings query their own containers; panel actions retain their own handlers.
Restaurant controls resolve their configured table without rescanning day blocks.
Table headers use native sticky bands bounded by their displayed table rows,
including table-end push-off and naturally pinned columns; table and sheet
grouping semantics are unchanged. Relevant collapsed-member masks are reused.
Proven cell-only edits and Undo retain dependency-valid calculation caches;
reference/range reuse is bounded, and progressive formatted-value search priming
cancels when its calculation generation changes or an actual query starts.
Priming also yields to saves, dialogs and text editing. Generic operators build
numeric vectors only when they actually consume them.

Content autosave keeps the existing 350ms delay and writes transactional change
records with persistent Undo. Complete recoverable states are materialized on
load, backup, recovery and sync; journal compaction runs after 10 seconds or
32 writes, and explicit Save compacts and checkpoints before reporting success.
Incremental autosave acknowledges the durable primary transaction without waiting
for the independent recovery copy. Its pending or failed protection remains
visible, and closing the page still warns while that copy is pending or failed.
Keep the page open until protection finishes; primary save success is not proof
that an independent copy or GitHub sync has completed. Full saves and restores
retain their protected completion requirements.
Its compaction and recovery checkpoint share one independently captured exact
logical version in an atomic transaction, rather than materializing it twice.
Existing complete states migrate without discarding cells, visits or history.
Full-save fallback remains for unscoped changes. Compaction, full checkpoints
and inherently expensive calculations can still block; heavy-job workers and
chunked calculation/import/export are not part of these action optimizations.

Independent local recovery uses a second IndexedDB database, not the primary
workbook's Recovery checkpoints. After a consistent initial capture, committed
transactions mirror only their changed records in primary commit order.
The mirror includes the workbook journal, pending operation IDs, persistent Undo,
saved comparison sources and decisions, checkpoints, original files and photo
blobs. Device sign-in credentials are excluded. Primary save success and a failed
additional recovery copy are reported separately; a recovery failure never
replays an already committed save or acknowledges an uncommitted operation.

Enabling this protocol upgrades local storage once. Before that upgrade starts,
save or download backups of edits in other tabs and installed app windows, then
close those copies and confirm. **Not now** retains the old primary storage and
local saving, with independent recovery explicitly unavailable. Older clients
cannot continue writing after the upgrade, so do not leave their memory edits
unpreserved.

If primary storage disappears while a page remains open, retained memory and Undo
are captured in a separate per-page recovery branch; input capture keeps the
existing 350ms autosave delay. Unconfirmed edits still trigger the close warning.
Known storage-availability errors remain in the actionable header rather than
repeatedly covering editor controls; click the header to reopen details and retry.
Draft logging and nutrition save preflights can recover a confirmed missing
primary from the current page: independently preserve the captured workbook,
Undo, pending operations, navigation and available attachments first, then create
and populate the primary in one atomic transaction. Only a committed primary
with verified identity and current-state readback satisfies the save gate.
An independent snapshot alone is never reported as primary saving. Existing or
competing databases are not overwritten; quota, preservation and identity/schema
failures remain explicit. Historical unavailable photos/originals retain their
references and warnings rather than permanently preventing new rows.
Edits made during recovery remain unacknowledged until a later full save commits
them. Active cell/new-option text remains dirty and independently captured, not
silently treated as primary-durable workbook content.
On a fresh startup with an empty primary, available independent copies are
offered **before** any starter workbook is loaded. Explicit recovery requires an
unchanged empty target, rotates its storage identity, retains the original
recovery copies and starts private sync paused. A divergent memory base is not
silently combined with a newer saved copy; download it separately for review.
**Recovery > Independent local recovery copies** also exposes downloads without
replacing the open workbook. Native workbook backup files do not contain Undo or
comparison decisions; those remain in the independent local copy.

This is additional same-origin durability, not an external backup or a guarantee
against whole-site eviction, clearing browser data, storage denial or device loss.
It cannot recover edits already lost before independent capture was enabled.
Keep downloaded backups or verified private GitHub copies as well.

Shared text history separates raw editor checkpoints from native model edges.
Grid cell-only checkpoint enrollment captures the inverse cell values without
materializing a discarded workbook copy. Structural edits and Meal log target
validation retain full replay. Scoped grid cell commits recompute all visible
dependencies and reuse the existing unchanged-row retention path; changed rows,
controls and layout measurements still refresh normally.
`TextEditGroups` keeps typing/deletion boundaries, standalone replacements and
atomic IME groups. An explicit `snapshot(finalCompositionState)` can project the
final IME group before a live native write without completing the observer's
composition; ordinary capture still refuses an active composition.
`captureCommittedTextHistory` copies and freezes both directional stacks and
their origin, literal modes and caret provenance before cell commit.
Choosing Custom during shared cell editing records a same-text mode checkpoint
before further typing, preserving the literal transition through Undo/Redo.
`extendCommittedTextHistory` can replace an explicitly owned, un-navigated live
tail before native history bookkeeping. It combines actual native inverses,
retains refused raw text beside its accepted model, and refuses stale ownership
or a tail already moved through Undo/Redo. It does not annotate history after
the native write has been journaled. The isolated App candidate now carries Meal
field preparation, immutable day/field identity and owner/generation guards. It keeps
the current write's inverse separate from the coalesced global Undo entry when
recording the current journal operation.
`prepareCellTextCheckpoint` and `prepareMealLogTextCheckpoint` plan on a separate
native snapshot and return the actual native inverse or a known raw refusal;
stale target identities throw rather than redirecting a write. The Meal planner
uses the same domain writer as the panel, including unmeasured Weight and literal
Exercise semantics. Its Meal restoration route reopens the original day without
running normal panel setup metadata actions, and restores raw text and selection.
Raw remains a checkbox with ordinary structural history, not a grouped text field.
Shared input preparation is consumed once, including a refused write; composition
and preparation errors guard history commands, and programmatic restoration resets
the observer's raw baseline. Ordinary focus and picker entry finish the previous
editor before changing the selected Meal field; rejected entry does not leave
that field focused. Programmatic restoration bypasses edit-entry preflight rather
than committing another pending edit after Undo has already applied.
Pending color previews finish before history lookup, not during restored focus;
active text composition still prevents that history command.
Raw-only committed navigation uses the guarded
history-only storage transaction, not a workbook, journal, pending-sync or
recovery-checkpoint write. The selected reload policy preserves explicit
open/dismissed intent for saved committed text checkpoints. After startup sync,
only an explicitly active editor whose workbook, sheet, reference, row, column
and saved leaf still match the selected target is reopened, with its raw text
and selection. Meal restoration also validates the original day and field.
Escape, successful cell commit and explicit panel closure clear that intent
without deleting the checkpoint or changing its last valid model value.
New history branches, extensions and moves clear stale intent before the App
records a restored or still-active endpoint. Saved history alone never implies
an open editor. It does not persist otherwise-unsaved local keystrokes.
The existing Undo capacity remains shared with
structural actions; these helpers do not establish a separate byte/performance
retention policy.

For captured publication branches, `Store.backup(state, pendingPhotos, {exact:true})`
snapshots the supplied native state and pending photo records before asynchronous
reads, without substituting the current journal or merging newer navigation.
It validates the existing backup/photo format and leaves disk state unchanged.
Default backups still materialize the current matching journal and navigation.
This primitive does not provide app recovery controls or persistent Undo.

The self-contained `dialog-audit.html` preserves Audit 1 and the pre-deletion
Audit 2 with all 50 dialogs. Current contains 47; the three unused N/A dialogs
remain viewable only in history.

## Use

- **Recovery > Rename workbook** changes the workbook name; save status sits at the
  left of the header, with Recovery at the right. Automatic persistence and
  explicit sync/save keyboard and Recovery actions remain available. Master logging is a
  sheet-specific sub-toolbar below the spreadsheet tools, within the same margins.
- **One page / Date pages** in the bottom navigator opens Page settings.
  Master defaults to the most recent 90-calendar-day window, with entries in
  chronological order inside each page; other sheets default to the existing
  continuous view. Next shows the previous 90-day window; `<` returns to a
  newer window and `<<` returns to the latest. Master opens at the table's
  bottom with two plain sheet rows visible below it, including on website
  load; returning after scrolling up restores the previous page and position.
  `<<` resets Master to the latest page's table bottom. Master reserves 20
  plain sheet rows below its tables without expanding table membership.
  One page keeps adjacent Top and Bottom controls without row pagination;
  use Select a range to jump to a specific cell. In Date pages, Top and Bottom
  scroll within the current page. Click its date range to choose a page using a lightweight
  calendar picker. The final page can be shorter,
  and unlogged calendar gaps can produce empty windows.
  **Recovery > Page settings for this sheet** changes the day count, date table,
  date field and optional day-header marker. Following detail rows stay with
  their header's date; undated records and independent worksheet notes have
  an **Undated** view. Pagination changes only the display, not records,
  dates, formulas or group identities. Settings use stable field/table IDs
  and survive moves, renames and native backups. Missing configured fields
  display an error and keep One page available.
  Cell editing, row insertion, row grips, group moves, Move to top/bottom and
  whole-row cut/move work in Date pages. Whole dated groups still appear
  chronologically; moving rows does not change their saved day dates.
  Master day-header formulas become stable date anchors before row moves,
  with their original calculations retained for Undo/recovery.
  Cell rectangles and tab-separated multi-row text paste into the displayed
  Date-page rows in chronological display order, even when source row indices
  are out of order, without changing hidden dates. Date paste and page
  navigation keep the selected record clear of sticky headers.
  Pasting into the blank tail
  retains adjacent-table expansion, formula translation and one-step history.
  Use One page for partial-cell cut/move, whole-axis copy/paste and fill.
  Sheets start unlocked; an explicit table lock is remembered per sheet.
- **Sheet settings** includes per-sheet extra blank rows below and columns to
  the right of the combined tables and used content. This works for one or many
  tables without moving them or changing their intervening gaps. Notes, formulas,
  formatting, group members, dropdown ranges and pinned fields remain in bounds.
  Leave a count blank to retain the existing grid/default behavior; zero trims
  only the visible blank tail, never stored cells or stable row/column identities.
  Larger counts add real blank capacity as needed. Settings, growth and edits
  remain undoable and use normal autosave, backups and private sync.
- **Join group / Detach from group**, immediately before Hypo, is a toggle.
  Separate row or column headers join the plain and/or summary groups immediately
  above or to the left. Grouped selections detach from their enclosing groups;
  selecting a summary header takes its whole subtree, preserving nested summary
  and plain groups. Turning it off leaves ordinary detached members ungrouped;
  it never manufactures a new plain group. Empty parent summaries are removed.
  Cells and axis order stay intact, joining retains group Hypo inheritance, and
  each action uses one Undo step. Table selection confines it to that table's groups.
  Focused toolbar buttons retain native keyboard activation instead of starting
  the grid's cell editor.
- Master has a separate **Meal log / Draft / + Day / + Food** bar; **New day settings**
  and hypothetical days are in the right-hand + Day split menu.
  Add day always creates a top-level day summary, even with auto-add to summary
  groups enabled. Ordinary inserted rows and Add food retain their auto-add behavior.
  Its saved
  next logging date and Forward/Backward direction are independent of existing
  days; Reset to today changes only the settings draft until Apply.
  **Weight**, at the top of New day settings, defaults to **4** and accepts a
  finite numeric default for newly created real days instead of `x`. Apply saves
  the setting; existing day weights and hypothetical-day labels are unchanged.
  **Pull exercise from 4 days ago** is checked by default. Its positive whole-day
  offset is relative to the real date being added, not today or the logging cursor.
  It copies the exact real source day's calculated Exercise value as independent
  data; a missing day or empty Exercise stays blank, without a nearest-day fallback.
  Hypothetical days never pull Exercise. Checkbox and offset edits use the existing
  private workbook settings/save-and-sync path; public code contains only the
  implementation and defaults, never personal preferences. A future
  Reset + Apply in Forward also opts into a local-calendar today floor: a stale
  next date catches up to today, but an advanced cursor never moves backward.
  Choosing a date (even the same value) or Backward cancels that intent;
  switching back to Forward alone does not restore it. Existing unmarked
  settings are not migrated or inferred, and manual/backfill dates remain fixed.
  Only a newly
  created real day advances the cursor. New day options creates an immediate,
  undated hypothetical group with an editable name and its own totals.
  New day preserves the Date cell's inherited number format or explicit
  override; the Date preset is only a fallback when no number format exists.
  Its native landing reveals the new header below sticky table headings.
  Day-header dates are anchored before date-sensitive moves; the original
  formulas remain available as calculations and in Undo/recovery. Correcting a
  day date chronologically moves its complete block, preserving identities,
  grouping, notes and overrides. Food and ordinary grid entry remain available
  without a required logging dialog.
  New day settings also reuse Logged food cards and their Ingredient/Meal picker.
  Add, remove, reorder, copy or paste preset foods, and check those to include in
  the next explicit New day or hypothetical-day command. Apply saves the draft;
  closing discards it. Existing days and internal day creation for logging/import
  do not receive duplicate presets. Stored cells and stable field/row identities
  preserve formulas and links across column moves and renames; removed checked
  sources require an explicit correction or an unchecked preset before creation.
- **Delete**, immediately after Find / replace on the toolbar, uses the same
  action as the keyboard Delete key. Row/column selections delete their selected
  axes within the enabled table constraint; cell selections clear cell contents.
  Normal text-editor Delete remains text editing. Undo/Redo remain available.
- A rejected spreadsheet dropdown choice rolls back its cell/table changes.
  Master day-marker faults identify the attempted sheet address and calculation
  reason before rollback; Find subsequently searches the restored workbook.
  Final-physical-row table growth allocates the trailing row before translating
  inherited forward references.
- **Meal log** edits the same Master cells live, using the existing autosave,
  Undo/Redo, Food dropdown and retained calculations.
  Food's shared chevron remains available in Manual mode to reopen the picker.
  Prepped meals hide Raw and the Amount disclosure without clearing stored
  values. Food source tabs retain the typed search when switching sources and
  use selected-tab styling without checkmark glyphs across grid and panel
  endpoints. Draft Ingredient selection has no unlink action; restaurant unlink
  retains the approved shared `unlink-restaurant` icon.
  Desktop uses a 450px
  side panel; touch uses the space between the app header and sheet tabs, with
  a keyboard-aware footer with one shared field-navigation set. Opening follows the selected
  day/field, or the bottom of the most recent day if nothing was selected.
  Right, Down and Left arrows sit beside Undo/Redo, without a duplicate Next field action, and commit accepted edits
  before moving; Draft and Ingredients share these touch controls. Sheet touch
  editing has the same three directions. Laptop fine-pointer input keeps desktop
  controls even when the device also supports touch; input-mode layout changes
  wait until the current click completes. Successfully logged foods leave the
  date, Flat and Outstanding Draft views. Source records and logging receipts
  remain intact; the success notice offers View logged entry for the existing
  Master row without duplicating it. Failed logging keeps the food in Draft.
  Missing nutrition does not prevent insertion; Ready to log describes valid
  logging inputs and destination, not complete nutrition. Outstanding displays
  the actual Needs attention reason. Raw describes the Ingredient nutrition
  basis and remains in the Ingredient and Draft source. Master logging omits
  Raw from consumed values and does not add a Raw column or require its mapping.
  Table imports and Draft logging retain independently supplied Grams, Amount
  and Unit. A blank Amount or Unit does not block insertion or a tracked
  nutrition update, and no missing quantity or unit is invented. Existing
  captured quantities remain intact when a response supplies only Grams.
  Numeric validation, destination preservation and reference-basis checks
  still apply when an actual conversion needs a compatible reference.
  A pending response can use a logging quantity already corrected to exactly
  its returned values when every other captured source field is unchanged.
  This preserves the current quantity and the original request history rather
  than restoring an obsolete Amount; other concurrent changes still refuse.
  Invalid values or incompatible consumed quantities still require correction.
  Switching sheets preserves its open state and scroll. Calculated fields use
  the grid's lighter text; icon-only controls remain square on desktop and touch.
  Food opens the shared picker from anywhere in the field unless manual input
  is selected; + Food opens it automatically for the new row. Picker search
  focuses immediately on touch as well as desktop, retaining the keyboard-aware
  footer; remembered manual mode focuses Food directly instead. Food label and field
  taps keep DD search focused through keyboard viewport changes. Sheet tabs stay
  hidden while the keyboard is open, including overlay-keyboard layouts.
  Viewport changes and passive focus loss are not commit or selection actions.
  Spreadsheet drafts remain open until an intentional option choice, Done/Enter,
  outside action or cancellation. Pointer option activation requires its own
  completed press; an opening release or cancelled drag cannot choose an option.
  Large option sets scroll continuously without a pager.
  Logged's **Flat view** checklist shows foods needing nutrition across all dates,
  grouped with the existing date disclosures and paged in sets of thirty.
  Returning to day view preserves the selected day. Fields keep their original
  Master row/day identity, including a completed row while its editor is active.
  Day-only Weight/Exercise editors and day navigation/add/move actions are
  unavailable in Flat view. Pagination retains keyboard focus at boundaries.
  Undo and Redo restore their original day view, including off-page or completed
  foods. Delete validates the food's captured original day without changing the
  selected day. Eligibility is read across dates, but field payloads are built
  only for the current page; focus/blur reads the original field directly.
  Logged and Draft foods reuse one row action bar: Move up/down, Copy, Paste,
  then + Food and Delete (with Draft's logging actions retained). Logged Paste
  copies stored cells without rounding, translates formulas and preserves the
  destination day and row identity. The header Photos icon opens the shared
  gallery in a dialog directly; it does not open a dropdown.
  Desktop panels share the spreadsheet's outer frame and page gutter. Panel
  header navigation reuses Comparison's navigation choices in a horizontal
  strip, retaining existing actions and tab state without its headings/counts.
  Panel date controls share content-fit month/day labels and the same calendar
  field, retaining the full year in the calendar and control title. Logged and
  Draft day bars use the same control sizing; Outstanding is a checklist icon.
  Toolbar top corners match footer bottom corners; both are square on touch.
  The panel has two header bars: shared **Logged / Draft** tabs with **Get
  Nutrition** and Close above the existing day navigation and totals. The
  toolbar's **Draft** button, immediately after Meal log, opens the Draft tab.
  Draft capture autosaves separate, dated foods, restaurants and retained
  Single/Multi/Pre-packaged/Ingredient modes without creating consumption rows.
  Opening Draft does not create a logging day, add foods or change groups.
  Switching tabs retains the Logged day, field values, expanded sections and
  scroll position. This two-bar header is specific to Meal log, not a required
  layout for every future panel.
  Panel construction is shared in `src/panel-ui.ts`: `createPanelContainer`
  creates the existing outer panel or nested content pane; `panelHeaderHtml`,
  `panelBodyHtml` and `panelFooterHtml` own their existing chrome and Close glyph.
  Markup slots (including body attributes) are internal templates, not raw user
  input. Logged, Draft, Ingredients/TABLE, nutrition, converter and gallery reuse
  these components rather than defining new frame markup or visual defaults.
  `mountMealLog` remains the single outer-frame/lifecycle owner; `FoodPanel`
  supplies retained content through `element`, `refresh` and `dispose`.
  Header actions and body/footer contents remain feature-owned. Existing classes
  in `meal-log.css` still own width, responsive placement, white background,
  shared scrolling and spacing; `navigation-ui.ts`, `panel-date-ui.ts` and the
  shared toolbar controls retain their existing interactions. These constructors
  run only when mounting, not during refresh, tab switching or grid redraw.
  Panel date triggers and Nutrition's date options share `displayPanelDate`:
  `ddd, m/d` for the current year, `ddd, yy/m/d` for previous years. The existing
  future-year policy remains unchanged. Stored serials, ISO calendar fields and
  tooltips, fallback labels, picker behavior and shared sizing are unchanged.
  Nutrition's nested workflow chrome and the gallery's existing footer element
  type are retained; moving the gallery into its dialog moves the same node.
  **Weight**, above the foods, maps to the selected day-summary row's `Weight`.
  Clearing Weight keeps the existing `x` placeholder underneath, so retyping
  never removes a day boundary or moves its foods; original marker/date/total
  formulas and groups remain intact. Direct spreadsheet edits retain their
  intentional day-boundary behavior. Today uses the device's local calendar
  date without consuming the next-day cursor; the date button opens the shared
  native date picker to navigate or create that day.
  **Exercise**, directly below Weight, edits literal multiline text in the
  selected day-summary row's mapped Master `Exercise` column. It uses the
  existing autosave and Undo history; clearing it leaves food-row Notes intact.
  Live Exercise typing coalesces textarea auto-sizing into an animation frame;
  field writes and history remain synchronous. Initial sizing, history
  restoration and viewport adjustments retain their immediate sizing path.
  A mapped cell that is also another table's header is rejected to keep the
  edit cell-only. Exercise text remains literal even when used by a units list.
  In the spreadsheet, mapped Master Exercise day summaries wrap by default,
  including days without visible row groups. Ordinary new rows default to a
  single line rather than inheriting another cell or column's wrap choice.
  The existing **Wrap text** control
  saves an explicit per-cell on/off choice, which takes precedence over that
  default, including summary-row off and ordinary-row on. Their editors still grow
  as text is entered. Enter inserts a newline; Ctrl/Command+Enter or Tab commits,
  and Escape cancels. Touch requests the newline keyboard action; leaving the
  editor uses the existing save path.
  **Grams** maps to Master `Grams`; choosing a linked Meals entry collapses
  Grams/Amount/Unit behind the shared **Amount** chevron.
  An inherited Grams formula's zero is shown as blank while Amount/Unit are
  empty, without removing its calculation. Explicitly entered zero stays zero.
  New Master foods evaluate column formulas imported from Excel even when the
  stored default omits `=`; entering Amount updates calculated Grams rather than
  leaving formula text in the cell. Existing rows and manual inputs are not rewritten.
  Promoting a Draft also switches it to Ingredient mode. Its entered nutrition
  becomes the new reference, rather than a stale per-food override. A usable
  consumed amount keeps following that reference's serving changes; grams-only
  consumption remains explicit. A blank linked unit displays the current
  reference unit without storing a stale copy, while later manual nutrition
  overrides remain authoritative. Editing a linked Draft's amount or unit
  restores calculated grams, just as in Logged foods; editing Grams makes that
  explicit consumed weight authoritative again. Undo restores both quantity
  inputs together. Draft logging and linked converter logging do not mistake a
  displayed reference unit for an entered quantity: grams-only consumption
  needs no Amount/Unit pair, while an entered Amount can use the current
  reference unit. An explicitly entered Unit without Amount remains invalid.
  Single foods reuse Pre-packaged Grams/Amount/Unit, with **Add as ingredient**
  immediately below those inputs and above Raw/Notes. Promoting a Draft or Logged
  food linked to a restaurant appends its current name once in parentheses,
  omitting a trailing parenthesized restaurant description. Descriptive dish
  parentheses and comma-separated commentary move to Notes; original-language
  names and identifying dates stay intact. An explicit `8x 25g` serving becomes
  numeric Grams `25`, Amount `8`, Unit `each`; a leading `1 14g` similarly becomes
  numeric Grams `14`, Amount `1`, Unit `each`. A following cooking description, such as
  `. Boiled: 228g`, is context, not a replacement reference serving. Unmapped
  cooking and restaurant descriptions append to existing Notes; recognized
  serving quantities go into their fields without duplication in Notes.
  Newly promoted Ingredients retain a stable-ID
  original food/restaurant snapshot and Draft/Logged origin for later nutrition
  requests; ordinary manual Ingredients are not marked and historical rows are
  not renamed or backfilled. A bare leading `190g` fills numeric Grams `190`,
  Amount `190`, Unit `g`. Explicit cooking parentheses move to
  Notes, but dates remain with the dish and seasoning amounts are not servings.
  An explicit leading count fills Amount and Unit even when Grams was already
  entered; an unknown weight is never invented. Missing fields are inferred
  independently, and matching piece servings retain the per-piece reference.
  Fractional and mixed-number counts use the shared quantity parser: `3/4 150g`
  is Amount `0.75`, Unit `each`, and total Grams `112.5`, while the review keeps
  the `150g` per-piece reference. Invalid fractions are rejected explicitly.
  Existing structured quantities remain authoritative: conflicting description
  servings stay in Notes instead of silently rebasing nutrition. When quantity
  fields are empty, an explicit described serving also supplies the consumed
  quantity so promoting a food retains its nutrition.
  Conversion itself does not translate names.
  Nutrition requests freeze that explicit origin as per-item `ingredientOrigin`
  context for Gemini, including the original food and restaurant descriptions.
  Gemini uses `DishName (Restaurant) [ForeignDishName (ForeignRestaurantName)]`
  with official English names or phonetic/romanized fallbacks, retaining dates
  that identify the dish and omitting missing restaurant/name placeholders.
  Unmarked Ingredients keep their existing clean names verbatim. This adds no
  output column and does not change captured reference quantities or optional Type.
  Original context and generated prompts must fit the existing saved-request text
  limits; oversized context is rejected before replacing a batch, and an
  oversized generated prompt reports an error instead of being saved or copied.
  No original context is silently truncated or omitted.
  New owned Draft/Logged promotions establish Food capture compatibility version4.
  Update Fnt on every device before using this feature: older clients refuse the
  workbook rather than erasing its original context. This capability remains on
  retained Food capture data through Undo and merges, even after live Ingredient
  details are removed. Existing unpromoted workbooks are not bulk-upgraded.
  Multi foods offer
  **Break into single item**: non-empty lines start checked, **Select all**
  controls the selection, and **Turn into single item** moves selected lines
  into Single foods immediately below the original, in text order. Restaurant
  identities, date, logging destination and per-line Notes/Raw context
  are retained. Photos stay only on the original while food lines remain;
  when every food line is moved, only the first new Single keeps the photos.
  Photo assets are preserved, not duplicated, and no photo-organization step
  is required. The original Multi record keeps unselected/blank lines and
  aggregate nutrition; aggregate values are not copied onto unlinked Single
  foods. Existing Ingredient-linked per-line quantities/overrides stay linked.
  Undo restores the whole operation; changed source text requires reopening
  the dialog.
  Touch panel pickers stay between visible panel headers, the footer and the
  keyboard. They retain the active option when space shrinks, or close and
  restore field focus when the search controls and an option cannot fit.
  Editable numeric fields request the native full text keyboard, not an
  in-page ABC / 123 switch. Android's keyboard controls its own alphabet and
  number pages; a website cannot guarantee a particular native key or layout.
  Native number controls retain their numeric validation. Closed readonly
  dropdowns keep their existing picker. Unit fields disable automatic
  capitalization, including renamed grid columns retained by Unit mappings.
  **Raw**, immediately above the Notes chevron, records whether a Logged or
  Draft food is raw. Ingredients has the same checkbox and collapsible Notes,
  backed by real `Raw` and `Notes` table columns with stable column identities.
  Existing Ingredient notes migrate only when creating the Notes column; existing
  source Notes take precedence. Adding a Logged or Draft food as an Ingredient
  copies its Raw and Notes values. Nutrition prompts always include checked Raw
  and Ingredient Notes; Logged and Draft Notes remain unchecked, opt-in context.
  On first preparation, ungrouped Ingredient Notes move directly after an
  ungrouped mapped Type column and use the existing plain column group's
  initially collapsed Show/Hide control. Hiding belongs to the group, not an
  independent hidden-column flag. Existing column groups remain intact.
  The one-time layout decision survives subsequent opening, manual moves,
  renaming, expansion and ungrouping. Undo can decline the default layout
  without silently reapplying it on the next opening. Notes values, formulas
  and column identities are retained; this does not change cell wrapping.
  Update every writing device and close older app tabs before syncing Raw
  changes. Older clients, including website revision `1d8706e`, reject Raw-bearing
  workbooks with a generic validation error before merge or upload. Their local
  and remote copies are retained, but sync cannot resume until those clients
  load the updated app. Notes-only workbooks remain readable by that revision.
  Collapsed **Notes**, below Raw, maps to `Exercise` for Logged foods and
  preserves literal multiline content. Nutrition summaries share the display
  defaults and explicit cell overrides; field values retain precision. Today and the
  calendar open an existing day or create one without advancing the logging
  cursor. Inline + Food inserts below that food and joins its day summary.
  New + Day/+ Food slots do not reuse another linked food's generated portion
  or nutrition recipes, including retained calculations. Custom formulas and
  explicit column defaults still inherit; existing rows and ordinary worksheet
  inserts are not rewritten.
  Manual Food keeps macros collapsed by default. Switching an unnamed slot to
  manual input clears inherited macro outputs without evaluating them, retaining
  their restore calculations; named foods still reject faulted macro conversion.
  Named foods show **Needs
  nutrition** when any of Calories, Protein, Fat, Carbs, Sugar or Sodium is blank
  or a calculation error; genuine zero is complete. Linked Ingredients are checked against their reference
  nutrition, not zero-filled consumption formulas. The tag is recalculated
  from current data, including after reload and Ingredient edits; it does not
  turn an existing logged food into a Draft or change its quantities or link.
  Adding to Ingredients creates a new row and links Food to that row, hides
  the checkbox, and can be undone back to manual input in one action:
  blank amount/unit inherit entered weight and `g`, while completely blank
  quantities stay blank. This requires the Ingredients serving, conversion
  and nutrition fields; missing fields or duplicate names produce explicit
  errors. Promotions also preserve Notes and set the existing Type field to
  Premade. Field mappings use stable identities across column moves/renames.
  Logged and Draft share the same restaurant field, searchable picker and
  restaurant manager. Inline + Food inherits its source food's restaurant;
  renaming a restaurant updates both panels. Deletion previews affected foods,
  keeps every food and its restaurant text, and can be undone. Logged restaurant
  metadata follows stable table/row identities without adding spreadsheet columns
  or changing nutrition cells. Unlinked Logged nutrition requests retain this
  restaurant context in their captured batch.
  Home cooked is always the first restaurant choice, without creating a saved
  restaurant entry. It uses ordinary restaurant text and the existing Draft
  request grouping. Existing case/space variants resolve to the same label
  without rewriting stored restaurant links or saved batches.
  The default prompt's homemade/lower-oil guidance also
  covers this label; explicit oil amounts still take priority. Selecting it
  never changes nutrient values or overwrites saved/custom prompt templates.
  Manual nutrient overrides are never silently replaced when source values,
  consumed quantities, conversion factors or formula dependencies change.
  Logged overrides with retained calculations, explicitly Ingredient-linked
  manual Logged values without a prior formula, and linked Draft overrides join
  the same per-field review, including after bulk spreadsheet edits or reviewed
  nutrition imports. The header's **Review nutrition changes** action reopens pending
  choices after closing or reloading. Keep individual/all manual values or
  resume individual/all live calculations; unavailable or jointly circular
  calculations cannot be applied. Choices and their pending state support
  Undo/Redo without changing consumed portions or Ingredient reference servings.
  Plain linked values reuse the converter's stable-ID portion calculations;
  free text is never linked by matching its name. Missing nutrition or portions
  remain unavailable rather than becoming an assumed serving or zero.
  Cell-only edits project affected dependencies with per-expression and total
  calculation-pass work limits, without constructing a historical calculation
  engine when no affected value is read;
  uncertain, cyclic or spill-dependent paths conservatively remain in review.
  Structural and mapping changes retain the full review path.

  **Split up prompt** divides a generated text request at its tracked JSON
  boundary into instructions and data, with a Copy button for each part.
  **Prompt cut off** accepts the exact prefix Gemini retained for the selected
  part. Submit splits that part and later parts to fit the observed character
  budget, including continuation instructions. Earlier parts stay unchanged;
  only the final part ends with `generate response`. Repeat for another cut-off.
  More than 30 parts use the existing panel pagination, with a Copy button for
  each visible part. Navigation does not drop or change any part.
  Invalid or insufficient pasted text retains both the parts and the paste.
  This is character-based transport, not an estimate of Gemini's token limit.
  Part state is local to the open panel; the complete saved prompt is unchanged.

  Fresh Logged requests include Notes by default. Explicit unchecked choices
  remain unchecked; ordinary Ingredient requests also respect Include notes.
  Text JSON omits photosToAttachManually; knownNutrition retains captured
  nonblank nutrient values, not an additional estimate.
  Photo references align directly below each item's nutrition metadata, above
  Include notes, without changing the shared card or checkbox presentation.

  Shared panel cards use 16px vertical padding and direct inline labels have
  10px top margin. Include notes retains a 4px gap to its Notes preview.
  Footer padding remains 8px on both sides, with symmetric shared button margins.
  Nutrition template pickers reuse the normal dropdown's natural button height.

  **Ingredients tab** means the nested tab in the Master sheet's **Meal log**
  panel, available from **Logged** or **Draft** mode. Its **Get nutrition** uses
  the same Master meal flow and batch as Logged and Draft.
  **Ingredients panel** means the standalone panel opened from the Ingredients
  sheet. Only that origin uses the separate Ingredients nutrition flow.
  Both ingredient-editing surfaces edit real source rows and automatically save
  valid field changes through normal local autosave, without Apply/Discard
  controls. This applies to All as well as Needs nutrition. The active row stays
  visible while editing, even when its nutrition becomes complete.
  Complete Ingredients have no completion status line; missing-nutrition,
  retained-edit and stale-source messages remain visible when relevant.
  Existing pending drafts are preserved, not silently applied or discarded on
  opening, focus, navigation or close; editing a field retries that field only.
  Failed or conflicting changes remain available for recovery, with explicit
  save errors or the existing stale-source/manual-nutrition review.
  Source cells and Notes metadata share one Undo/Redo transaction.
  Repeated unchanged cell events do not add Undo entries, clear Redo or restart
  autosave; a real Notes metadata change still records its own transaction.
  Automatic cell-only edits never initialize missing detail columns or mappings;
  mapped legacy Notes can be edited without adding an unrelated Raw column.
  Consumed quantities remain separate from Ingredient reference servings.
  Opening Ingredients or switching All / Needs nutrition starts at the last
  matching Ingredient. Draft's shared picker retains table order in All and
  shows the last matching table row first in Needs nutrition.
  Its Type picker uses the source field's shared dropdown even when another
  sheet is active. In All and Needs nutrition the choice updates the source
  immediately and retains its stable dropdown identity.
  A removed or renamed staged option must be
  selected again before saving; merely opening the editor leaves the source unchanged.
  Change the dropdown assignment in the source spreadsheet.
  The Ingredients sheet's phone button opens **TABLE**, a continuous,
  virtualized view of those same rows, initially at the last Ingredient.
  Valid field changes automatically persist without waiting for Enter or blur.
  Unfinished or rejected changes remain recoverable without a hidden Apply step.
  Virtual redraws preserve the caret; Save retains the active field, selection
  and visible position.
  The renderer's `revealSelection(identity, field?)` API uses exact table/row
  identity, mounts the matching virtual or paged card, opens the requested
  Notes/Macros section and cancels an older queued bottom restore. It returns
  false for missing, filtered, unmapped or unavailable targets rather than
  revealing another row. Leaving another editor first uses the existing commit
  contract: a failed commit preserves that editor and stops navigation; thrown
  failures use the host error surface. Exact identity and field availability are
  checked again after commit/blur callbacks, since those can change the source.
  This is not a write-free operation when a pending edit must be committed.
  The shared App/shell opening paths reveal a selected Ingredients table cell's
  mapped field after mounting the panel. With no applicable selected row they
  retain the existing bottom landing; a refused reveal does not jump to another
  row or the bottom. Callback hosts decide the initial Ingredients landing after
  mounting, without an earlier blind bottom request; hosts without that callback
  retain their automatic bottom landing.
  Add/insert creates an immediate real table row;
  move/delete and Undo/Redo preserve stable identities. Deletion refuses linked,
  shared or uncertain name/dynamic-formula uses rather than silently breaking them.
  Choosing a Logged Ingredient fills blank manual nutrient cells with live
  portion calculations. Promoting a manual Logged food copies its current
  serving and nutrition into a Premade Ingredient, then links its supported
  manual grams and nutrient cells to that reference. Amount and Unit changes
  restore managed grams after a manual grams override; Undo/Redo includes both
  quantities. Empty Amount keeps calculated Grams empty even with a default
  Unit; explicit zero remains zero. Existing unrelated formulas, annotations
  and formatting are preserved.
  Logged hides Photos; Draft and Ingredients retain it. Both Ingredients
  surfaces reuse the shared date-row styling for the existing navigation and
  search-picker controls below the header. Standalone Ingredients search and
  the Reference serving notice are removed; the picker retains its search.
  The Master second bar and Ingredients main toolbar place **Get nutrition**
  immediately before **Import table**, reusing the existing nutrition flow.
  Every **Get nutrition** entry explicitly selects Get nutrition; every
  **Import table** entry explicitly selects Import table, even when the panel
  is already open or remembers the opposite workflow. Switching the entry
  preserves the existing batch, prompt edits and pasted response.
  Ingredients and Cooking mode navigation reuse the existing toolbar chevrons
  for Previous, Next and Jump to bottom; spreadsheet footer controls are unchanged.
  Cooking mode also places **Go to top** before Previous. It uses the upward
  double chevron and scrolls the panel to its start without choosing another recipe.
  It is disabled while the first meal is selected, using the shared disabled
  button styling, and updates when Previous, Next, Last or Search changes meals.
  **Get nutrition** retains a batch with stable request/source identities:
  choose days, foods and Ingredients, fill missing reference servings, opt Notes
  in or out, edit the template and generate/copy a prompt. A missing reference
  can include both grams and an amount/unit in the same field: `14g, 1 each`
  and `14 g 1 each` both mean 14 grams for 1 each. Ingredients, Draft
  and Logged have separate lists, with restaurant subgroups under Draft.
  Each Notes checkbox and its note text align with the ingredient or dish name;
  Ingredient notes retain their automatic inclusion.
  The Prompt header's **Text / Photo** dropdown appears before **Copy prompt**.
  Text keeps the selected-item requirement. Photo can generate without selected
  items and, by default, does not append tracked Batch or Item IDs. Photo's
  **Include freeform text** checkbox is opt-in and autosaved with the batch.
  When enabled, Generate captures only the selected freeform Ingredients and
  dated dishes using the Text request's stable IDs, reference servings and
  destinations. Label attached photos with those Item IDs; unlabelled photos
  must not be matched by name or position. The tracked output contains only
  the requested freeform rows. Ingredients go to Ingredients; dated dishes go
  to their captured Master with the existing **Add as ingredient** option.
  Disabling the checkbox retains the raw text and prior generated requests.
  The chosen template is
  editable under **Edit prompt template**; generating Photo does not discard
  captured Text requests, reviewed names or unfinished freeform inputs.
  **Copy photo prompt** in Import table copies the same built-in Photo template.
  Import Photo output independently, without matching it to tracked Item IDs.
  Returned Type labels match unique existing dropdown options, including linked
  Premade options, without requiring manual selection. Type can remain blank,
  including when importing into empty Ingredients. Ambiguous or unknown labels
  are not guessed. Replaying an unchanged saved import receipt does not depend
  on the current dropdown; new writes still validate its current identity.
  An untracked table opened from Master defaults to Master; its **Add to**
  dropdown can select either Master or Ingredients. Opening Import table from
  Ingredients fixes the destination to its configured Ingredients table and
  hides both destination and date controls.
  A response whose captured request is absent uses the ordinary table review,
  not a per-item recovery wizard. Its original paste and returned IDs remain
  retained; known requests from the other flow and ambiguous matches remain
  errors rather than silently creating new rows. No destination or day is
  guessed from an unknown ID.
  The Master date defaults to local today only when no supplied or retained
  date exists. Destination/date choices and editable review cells survive
  reload; a missing required date or invalid destination blocks Add.
  Returned Type text stays in the review/receipt when Master is chosen and is
  not written as a Master field. It does not block the Add; Ingredients writes
  still require a unique existing Type option or an explicit blank.
  Enabling Photo first requires confirming that Fnt is updated on every device:
  older clients refuse the new workbook state rather than treating Photo as Text.
  Switching back to Text retains this compatibility marker while Photo history
  exists. Ordinary legacy Text library creates/updates do not enable Photo or
  require that upgrade. Saved Text templates remain available; Photo template
  edits are retained with the batch, not saved into the Text-only library.
  Text mode offers independent **Attach food photo** and **Attach nutrition
  photo** checkboxes. Neither adds no appendix; food adds the existing editable
  food-photo appendix; nutrition adds the nutrition-label appendix; both append
  each once. Both settings persist with the batch and missing-item requests.
  Label nutrition is scaled to supplied selection/freeform quantities, not
  automatically to the label serving or package size. Captured Ingredient
  reference servings and Draft blank output-quantity rules stay authoritative.
  Photo mode ignores both Text attachments without clearing their settings.
  The Ingredients checklist initially shows Needs nutrition items. Its shared
  Add ingredient picker can append any Ingredient below the existing checklist
  without duplicating requests or replacing captured values and reviewed names.
  Manually added items remain listed when unchecked and after reload.
  Saved prompt Type checks reuse deterministic failures until the batch,
  source version or selected Types change. Explicit Generate/Copy still
  revalidates; transient engine acquisition and failed host writes remain
  retryable on the next refresh.
  Group selections include items on other pages. Choose dates with the calendar
  or searchable Single day/Multi days picker. It defaults to Needs nutrition;
  All shows every eligible day and retains the search. All available days
  selects only dates matching the current filter and search. Reopen the picker
  if its source changes. The bulk 100g reference option changes only requests with
  completely missing servings, not source servings or consumed quantities.
  Reviewed dish names and each Draft restaurant group's request name
  update that prompt without overwriting original descriptions or source
  restaurants. **Review dish names** opens the selected-name editors inside
  Prompt, ordered Ingredients / Logged / Draft, and collapses Select. Its
  footer provides Regenerate prompt and Save name version; reopening Select
  returns to food selection without discarding reviewed names. Back returns to the originating Meal log tab; reloads
  resume the batch and selected Get nutrition/Import table tab; Check new
  appends only unseen sources; Reset alone repulls
  existing snapshots. Dated name versions and identity-checked JSON name
  backups support recovery, with dish and restaurant names shown before
  restoring a version. Generated prompt text is read-only; its template
  and reviewed names are editable. Generate uses current committed panel inputs
  without requiring a preliminary local save. If saving the generated tracked
  request fails, its prompt and identities remain available in memory with the
  storage warning; they are not guaranteed to survive reload. Import write-back
  still requires the request and review to be saved successfully.
  Reference input is available only when all
  captured serving fields are blank; correct an existing or partial serving at
  its Ingredient source and explicitly reset the batch.
  Nutrition host integration can select a fixed `NutritionFlow` per renderer:
  legacy Master state keeps its existing `foodCapture.builder`, `converter`
  and `promptTemplate` paths; Ingredients state uses the optional
  `foodCapture.ingredientNutrition` island. Use the read-only `nutritionFlow`,
  transaction-only `ensureNutritionFlow`, and `nutritionFlowPath` helpers.
  Ingredients batches carry `scope: 'ingredients'`, no Master dates, and no
  Draft/Logged requests or linked-consumption logging intents. Saved name
  versions and receipts remain global and are identified by their Batch IDs;
  pass the selected batch explicitly to `saveNameVersion`. Both native hosts
  must use the same fixed flow. `deactivate()` closes their transient popups
  without clearing edits or disposing saved state. This source contract still
  requires the App's fixed-flow callback/factory join and native acceptance;
  helper tests alone do not establish that the separate entry point is live.
  **Import table** automatically recognizes tracked responses from Batch or Item
  IDs, including Item IDs without a Batch line, and retains the editable review
  across reload. Unknown, mixed, duplicate, ambiguous or malformed identities
  cannot fall back to creating new rows. An ID-less table requires an explicit
  Ingredients or Master destination; Master also requires its date. A changed
  ID-less paste starts a fresh import operation without losing earlier receipts.
  Markdown tables tolerate detached pipe-only closing lines and blank lines;
  incomplete nonempty rows still produce an explicit error.
  The shared spreadsheet preview displays Ingredients
  first, then Master, without row headers. Tracked freeform ingredients remain
  under Ingredients after review, using their captured Ingredients destination;
  freeform dishes retain their captured Master destination. Optional Ingredient checkboxes,
  original-name context and reference serving edits stay synchronized between
  the panel and expanded review. Type uses the assigned dropdown's exact option
  identity, including an explicit blank; no options are invented or matched by
  label alone. New Ingredient rows may inherit a split copy of a shared-column
  dropdown rule without losing the reviewed Type selection. Only a rule created
  by that insertion with the same source is eligible; genuinely changed or
  replaced dropdown sources still block Add. Tracked serving changes preserve consumed portions unless
  **Overwrite Master** is explicitly selected. Manual nutrition conflicts are
  checked against the final reviewed reference and consumed serving.
  Editing invalidates Add immediately; one coalesced preparation after a typing
  pause refreshes the authoritative preview, and final Add validates again.
  Batch and Item IDs remain correctable, with pagination for larger responses;
  duplicate or unknown IDs cannot route a response editor to another row.
  Custom review renderers can capture `rowEditor(index)` from the controller.
  The returned editor is bound to the actual active review and row object:
  reprocessing, replacing or applying that review rejects an old editor.
  Completed incoming review updates rebind focused Name editors to the current
  review. Pending edits and text composition retain their existing identity
  guards. A replaced editor restores its caret once; disconnected blur work
  cannot read or alter a newer review.
  Field changes reuse native review choices, reviewed values, autosave,
  failure recovery and Apply guards; they do not write workbook rows directly.
  Type is excluded: change it through the existing exact-selection Type picker,
  which owns its row value, chosen label and binding together.
  This controller API alone does not make custom preview cells editable.
  **Import table** opens that same saved review from the Master toolbar
  after New day, or from the Ingredients toolbar after its TABLE phone button.
  It preserves the current batch and commits active TABLE edits before opening;
  unresolved source conflicts keep the editor open for review.
  Apply writes the reviewed Ingredient, original Logged and dated Draft routes
  together with a durable receipt and Undo history. Failed saves are not
  reported as applied; retrying persistence cannot log the operation twice.
  Captured Ingredient-linked Drafts on the batch's selected dates are included
  automatically, without a separate logging checkbox. Review and Apply are
  still required, including any manual-value conflicts or missing destinations.
  Their consumed portions and Ingredient links are preserved; later uncaptured
  Drafts are not added, and saved original responses are retained.
  **Expand table** opens a synchronized editable preview in a centered, movable,
  non-blocking dialog. Drag its heading or use arrow keys (Shift for one-pixel
  steps). It fits the available viewport without shrinking cell text; tables
  larger than the screen retain scrolling and existing review pagination.
  Closing preserves the panel preview and every saved edit. The standalone
  Ingredients workflow has no header Back action; Master retains its Back action.
  Ingredient editor drafts with real changes must first be applied or
  discarded in Ingredients; the converter identifies the Ingredient and
  fields. Unchanged plain-value drafts do not block conversion and are retired
  only in its applied clone. Review never clears live pending edits.
  The retained-Draft integration has a separate read/validation foundation:
  captured-food schema 1 remains the default; schema 2 supports historical
  whole-Draft receipts in `draftLogs`, keyed by `draft.<draft-id>`, with the
  captured date and destination sheet/table/row identities. A source or target
  may later be deleted without deleting this historical fact. Fresh converter
  selection excludes receipted Drafts; stale captured apply routes cannot log
  or remove them again. Readers supporting only schema 1 must reject schema 2,
  rather than silently ignoring these receipts. Opening or reading old data
  does not upgrade it. These receipt records alone do not provide the Outstanding
  logging writer or UI: the logging writer atomically couples receipts with stable
  row/day identities and history, and promotes the schema only on a successful
  logging mutation. Receipt lookup alone is not cross-device idempotency.
  Concurrent new receipts for the same Draft with different captured dates or
  target identities now refuse composition against a verified shared ancestor.
  Equal new receipt tuples also refuse when the same newly logged Draft has
  different native day headers, owning day groups or date-reference graphs,
  including independently created ungrouped days. Witnesses are indexed once
  per workbook/destination; they exclude whole member lists, absolute row
  positions and display preferences. An additional food in the same canonical
  day is not a competing day graph. The durable refusal records only the
  differing header/reference identities and bounded group evidence.
  Both original workbook sources remain separate; unrelated local work stays
  active and incoming work stays recoverable, not silently combined. The local
  refusal survives reload, remote-baseline advancement and paused rechecks;
  ordinary comparison choices and compatible-preview shortcuts cannot apply it.
  The comparison's existing error surface keeps the refusal visible even when
  the copies match or sources are refreshed; refused rechecks label the copies
  as uncombined. View/choice saves retain the refusal in separate small review
  metadata without rereading or rewriting both workbook sources.
  Historical receipts already present in the ancestor do not impose active
  row/date ownership. No winning-date or coupled-graph resolver is supplied.
  Deliberate whole-copy recovery still chooses this browser's current copy or
  the reread latest GitHub copy, preserving displaced work and the previous
  saved review in Recovery rather than keeping both copies' edits active.
  The insertion foundation accepts caller-supplied row identities before
  formula, date and group inheritance, including single, sequential and bulk
  food insertion. A new day can receive its header, first-food and group
  identities together. Invalid or occupied row identity batches are rejected
  before insertion; invalid new-day identities are rejected before existing
  date formulas are anchored. Omitted identities retain random-ID behavior.
  This is a low-level insertion API, not a canonical-ID generator, concurrent
  graph reconciler or completed logging transaction. Supplied-ID collision
  checks scan the native workbook identity namespace; sequential insertion
  still has its existing per-row costs.
  The retained-Draft preparation core now exposes `reviewDraftLogging` and
  `prepareDraftLogGroup`. It evaluates current Ingredient nutrition and
  quantities, respects the captured destination and original date, and
  retains Drafts, Multi parts, photos and restaurant/Ingredient identities.
  Complete manual Multi nutrition is logged as one aggregate; linked Multi
  parts require separation or conversion rather than an invented allocation.
  A group prepares one private clone, stable SHA-256-based Draft/day identities
  and whole-Draft receipts, then validates the complete result. Existing
  ungrouped days stay ungrouped and collapsed groups stay collapsed. Failed
  preflight items remain explicit named issues, including the current linked
  Ingredient name when a consumed quantity is missing or incompatible; an initializer failure
  discards the private preparation rather than publishing a partial graph.
  A prepared result is not a successful save: its caller must recheck the
  original live object/revision and native Store version, then publish the
  workbook and history together before acknowledging success. The
  `publishDraftLogGroup` coordinator now checks live object, revision,
  generation and Store-version tokens around preparation and saving. Its
  native save host receives the complete row/receipt snapshot and Undo
  history for one version-fenced transaction; aborted saves leave the live
  source unchanged. Undo and Redo keep rows and receipts coupled without
  rewinding the revision counter. Saved-but-unpublished outcomes are explicit
  failures, not unsaved results or permission to overwrite newer edits.
  The native Draft component now includes an optional Outstanding view over the
  real workbook: readiness filters, cross-date disclosures, ID-based selection,
  shared quantity fields, per-food logging, named failures and receipt navigation.
  It does not create per-date shadow books or duplicate the Draft event handlers.
  Readiness and display can share one current read-operation Engine and capture
  context; contexts must be discarded after workbook edits or Engine invalidation.
  Shared Compare metadata/disclosure primitives supply its presentation rather
  than importing the comparison page shell. The actual Meal log host now connects
  the controls to native publication: commit current editors, settle incoming sync
  before acquiring busy, drain navigation/local saves and serialize each captured
  date/destination's prepare/save/adoption on the existing saving chain. It installs
  the real saved book/metadata and supplied Undo history without a mutate/flush
  shortcut or a rendering-time workbook normalization after commit. Selection is
  remapped through stable row/column IDs. A failed batch retains named issues and
  leaves later batches explicitly unattempted; earlier successful batches remain.
  View logged entry selects the historical current table/row rather than creating
  or advancing a logging day.
  Saved-but-unpublished errors pause editing/autosave/automatic sync and retain
  captured live/pre-display/history/photo context separately from the saved
  snapshot and a fresh stored copy. Exact book checkpoints and native full-backup
  downloads do not adopt any branch. The body-level shared dialog can be reopened
  while the app root is inert; incomplete-photo downloads require an explicit
  warning/confirmation. Native backups do not export the in-memory Undo stack.
  Mounted interactions, actual failure recovery access, browser publication and
  responsive/focus behavior still require execution; source/type checks are not
  that acceptance or a review-ready-site claim.
  Pure private Draft preparation can now use the existing workbook codec worker.
  Selected validation/partition runs before transport, so an all-unready request
  constructs no Worker and sends/clones no full book. A nonempty ready group sends
  one complete input, repeats authoritative native checks in the worker and returns
  one prepared book without the worker's cloned `sourceBook`. The coordinator keeps
  the original live identity/revision/version/generation fences; nutrition review,
  structural Undo, final validation, native Store save and adoption remain on the
  main side. The worker awaits async results before posting and reports transport,
  processing and timeout failures without a silent retry. Browsers without Worker
  use the existing Promise-assimilating codec fallback.
  This moves a cost off the main thread; it does not remove the inherited
  formula-marker sequential fallback's repeated Engines/scans, eliminate input and
  output structured clones or establish a browser responsiveness improvement.
  Five focused native tests exercise wire/default parity, no-copy all-unready,
  actual async worker-entry cloneability/error handling, durable publication and
  the original live generation fence. They are not real browser Worker evidence.
  Paused-publication recovery also hard-blocks Save and update before and after
  awaits and participates in the best-effort unload warning even at equal saved
  generations. A recovery dialog/clone presentation failure is reported but does
  not skip attempted exact checkpoint preservation. Deferred incomplete-download
  serialization errors remain visible instead of escaping the backup handler.
  Concurrent admission must
  also preserve coherent row/day ownership: equal receipt tuples alone do
  not establish compatible independently created manual-day graphs.
  **New table** retains an independent paste, mapping and editable review.
  Column selections autosave separately in both modes, including before Rebuild.
  Pending selections survive navigation and reload; explicitly rebuild them
  before reviewing or applying. A rejected rebuild retains the saved choices
  and existing rows.
  Explicitly choose Master with a calendar date, or Ingredients with each row's
  existing Type dropdown option, then review the complete Add before confirming.
  Tracked Batch/Item IDs are refused in this mode. All rows are preflighted and
  added atomically using ordinary workbook history, with original names/response
  retained in durable receipts. Retrying a failed post-Add save cannot insert
  duplicate rows. A tracked batch reset preserves this independent review and
  its receipts; it cannot unlock or alter already-applied tracked values.
  Linked quantity formulas use Fnt's `UNITFACTOR(from,to)` with live conversion
  dependencies and stable conversion-column identities. Excel export preserves
  this Fnt-defined function, but Excel cannot recalculate it as a native function.
  Draft foods and Ingredients share camera/upload controls and an FNT photo
  picker. The Draft footer camera adds an unassigned day photo. The local
  gallery supports selection, organization, reusable food links, removal and
  Undo; originals remain available to recovery. Image bytes and their workbook
  references save atomically, and emergency full backups include pending
  originals after a failed save. Images are limited to 12 MB and 32 megapixels,
  with at most eight selected files per import.
  The original viewer supports browser-native opening, download, fullscreen
  and sharing where available. Device downloads are requested after capture;
  browser permissions determine the result, and saving into a Photos app is
  not guaranteed. Physical-device camera and native gesture behavior remain
  unverified. Workbook sync carries photo references, not image bytes.
  **Photos > Private photo gallery** optionally connects to a separate private
  data repository with Pages disabled and a gallery JSON path distinct from the
  workbook. Connection and token stay only in this tab's memory. Connecting
  reads/verifies without uploading existing photos; automatic new-photo upload
  requires its own opt-in. Originals upload sequentially after local saving,
  without blocking food edits. Failures pause automatic transfers; explicit
  Upload local originals verifies existing content before retrying. Reloading
  disconnects; local originals remain available for reconnect/retry.
  Private name/date conflicts require explicit review. Selected downloads verify
  checksums, preserve existing local names and links, and restore missing bytes
  or add new gallery identities. Local removal never deletes remote originals.
  Transfer behavior is covered against a synthetic GitHub endpoint; no actual
  private repository or physical-device transfer has been verified.

  Logged overrides are not rewritten when adding an ingredient. Returning to a
  linked Food restores untouched nutrition snapshots from this panel, but keeps
  explicitly edited nutrition overrides; their calculations remain restorable.
- **123 > Fraction quantity** accepts `1/2`, `1 1/2`, `1½`, `⅛`, and signed
  fractions. Quantities are numeric for arithmetic, lookups and nutrition
  calculations; the editor retains exactly what you typed. Display uses integers
  for whole numbers, otherwise the closest reduced fraction with denominator
  2, 3, 4, 6 or 8 within 0.001 of the original value (smaller denominator on a tie),
  using mixed numbers above one. Other values display up to two decimal places
  without trailing zeros. Fraction eligibility is checked before decimal rounding;
  near-whole values are not snapped to integers by the fraction tolerance.
  Stored values and calculation precision do not change. Existing whole-fraction text in this format is interpreted
  without rewriting its stored value. Invalid fractions and zero denominators
  produce explicit errors; a leading apostrophe keeps a fraction literal.
  `VALUE("1/2")` also reads fraction text explicitly. Ordinary text/formula
  results and dates are not globally converted to quantities.
  Apply this to **Amount** in Master/Meals, not their **Unit** labels.
  `1/2 shot glass  ` remains intact freeform text, not a silently split quantity.
  Column moves/renames, Undo and native backups retain fraction input and values.
  Excel projection writes numeric fraction quantities with a fraction format;
  Excel's external display may approximate them, but its stored numeric values
  and the embedded native archive do not change. Imported Excel fraction-formatted
  text remains literal. Combined/split quantity columns are not implemented.
- Date-formatted cells display `m/d` (for example `9/29` or `10/2`).
  Dates before the current calendar year display `yy/m/d`, such as
  `25/9/29`. Existing saved Date styles remain compatible. Stored serials,
  formulas, notes, parsing and the future-year policy are unchanged.
- **123 > Date: ddd, m/d; previous years ddd, yy/m/d** adds abbreviated
  weekdays: `Tue, 12/1` or `Mon, 25/12/1`. It uses Excel's serial-based weekday
  sequence, including serial 0 and the fictitious 1900 leap day, without a
  time-zone conversion. Excel projections use the matching weekday date code.
- **123 > Date: m/d; previous years yy/m/d** provides the non-weekday style:
  `9/29`, `11/1`, or `25/9/1`. Choose **Only when Meal is filled** for Meals'
  Date column; recipe notes and numeric entries on ingredient rows stay freeform.
  The condition follows stable table/field identities through moves and renames.
  Click an enabled date cell for a light, cell-anchored picker below the cell
  without a modal dialog or blurred spreadsheet, or enter `nov 22`, `11/01`,
  `25/9/01`, or an ISO date. Missing years use the current year. A leading
  apostrophe keeps date-looking text literal; invalid dates and whole recipe
  notes remain text. Opening/cancelling the calendar never changes a cell.
  Native backups/Excel recovery archives retain this rule; the external Excel
  view cannot reproduce the Meal-dependent condition for numeric recipe notes.
- **Move to top** and **Move to bottom**, together before Table manager, move the
  selected records or a complete nested summary group below its table header
  or to the end of that table, respectively, and reveal it. These move records;
  they are separate from the footer's scrolling controls.
  Table-constrained mode leaves neighboring columns/tables alone; sheet mode
  moves whole physical rows. Both preserve formulas and support Undo.
  Unwrapped cell text now clips at the right border instead of leaving a gutter.
  Setting Wrap on a selected column remembers its default for newly inserted
  and appended rows, including empty tables. Table-scoped column defaults stay
  with their fields through renames and moves without affecting neighboring
  tables; individual cell overrides do not change the column default.
- Dialogs fit their contents and grow only as needed, up to 1000px or the
  available screen height. Dropdown lists and search results use that room
  before scrolling; short dialogs remain compact.
- **Ctrl/Cmd+T** creates a table from the selected rectangle. **My table has
  headers** uses the first row as headers; uncheck it to insert generated headers
  above all selected records, shifting cells below in those columns while keeping
  formula references attached. Unsafe shifts are refused without changing data.
  **Table manager** reuses the DD picker's searchable card layout and previews
  every workbook table with its sheet name and row/column counts. Click the sheet
  name to jump to that table's header. Double-click a table name (or focus it
  and press Enter) to rename it inline. With a single table cell selected, the
  toolbar button opens that table's **Table settings** dialog. Its independent
  **Auto-add to summary groups** and **Auto-add to plain groups** switches control
  membership for inserted records/fields and adjacent table extensions. Both can
  be enabled, including eligible nested groups; no existing items are regrouped.
  **Not configured** preserves legacy interior insertion behavior without enabling
  new boundary joins. An explicit off excludes that group kind; an explicit on
  also joins the immediately preceding eligible group at its end. Preferences
  belong to the stable table identity and survive native save, backup, import,
  copy and sync. Apply saves changed preferences and the name in one Undo step.
  Renames retain table/field identities, formulas and DD links.
  **Delete table** requires confirmation and
  retains sheet cell contents; references to the deleted table show errors until
  restored with Undo.
  Sort tables by **Last activity** (cell edits, including formatting), **Frequently
  used** (visits when entering a table), **A-Z**, or **Z-A**. The sort choice and
  activity are saved with the workbook. Older tables have no inferred history;
  alphabetical order breaks ties until activity is recorded.
  Visits write a small, transactional IndexedDB sidecar, not the workbook-content
  autosave. Existing visit counts seed it without clearing history; concurrent
  tabs increment serially. Loads merge the counters, and real content saves,
  explicit Save/private sync, independent backups and recovery checkpoints
  include them in the existing workbook format. Pending visit journals are
  coalesced until incorporated into a full save. Explicit backup restore restores
  that backup's counters and archives the prior counters first.
  Navigation alone does not increment the content version, reset calculation
  caches or create undo entries. Content edits retain the existing autosave,
  conflict and undo checks. Each sheet remembers its selection and scroll
  position in this tab's session storage; switching sheets commits pending
  cell edits before leaving.
- Supporting dropdown-data sheets migrate into DD-owned storage, after an atomic
  full pre-migration recovery archive. They disappear from workbook tabs and the
  table manager, but their original table, field, row and sheet identities remain
  live for formulas and linked cells. Ordinary workbook tables (including
  Ingredients) stay in the workbook even when a DD reads their columns.
  Imports, restores and remote adoption normalize this ownership too.
- Select a cell and type, or edit in the formula bar. Both editors show the same
  live draft, committed once by Enter/Apply or selecting another cell. Escape
  cancels the draft; formulas display their results after commit. Enter/F2 starts
  in-cell editing; double-click or **Expand** opens a multiline textarea over the
  cell, not a dialog. It adapts to the visible viewport on mobile. Clicking outside
  applies changes; Escape cancels and Ctrl/Cmd+Enter applies from the keyboard.
  Rejected edits, such as duplicate table headers, retain their draft and focused
  editor for correction or cancellation without navigating away.
  Autosave reports **Saved** only when its acknowledged edit generation is still
  current; completion of an older save cannot mark newer pending edits as saved.
  Cells never show horizontal or vertical scrollbars, including while typing.
  Long in-cell drafts still scroll to the caret; double-click opens the full editor.
  Editing notes does not change wrapping. Formula-column cells can be manually overridden.
  On touch devices, the formula bar starts hidden. Tap one cell to focus a compact
  bottom input in the same gesture. Android Chrome is asked to resize the content
  viewport for its keyboard; the editor also follows visual-viewport and supported
  keyboard-boundary changes. Assigned dropdowns appear above that input, which also filters their
  choices without a second search field. The shared chevron hides/reopens choices
  for direct entry; source tabs, Custom entry and choice identities are retained.
  The check button immediately right of the touch input applies the draft and
  closes the keyboard while keeping the same cell selected. Enter or dismissing
  the keyboard also applies the draft; Escape cancels. Explicit
  touch-drag range selection does not open this editor. Double-tap or **Expand**
  still opens the multiline editor without changing wrapping. Desktop editing is unchanged.
  A fine-primary hybrid returns to desktop controls on mouse or pen input after
  its touch editor closes. Switching input does not commit or discard an active
  touch draft. Primary-coarse devices retain touch controls, including when a
  compatibility mouse event arrives. Hybrid touch choices remain bound even
  when the current view was first rendered for desktop input. The touch
  input's opening tap consumes its own compatibility click even if the editor
  moves the original cell away from that point; a later outside tap still applies
  and closes the editor normally. Closing the touch
  editor retires its positioning, choice control and combobox attributes before
  desktop input resumes.
  Touch spreadsheet and toolbar surfaces cover the outer page-background
  gutters without removing toolbar internal left/right or vertical padding.
  The footer's selection-status group is hidden. **Rows & columns > Select a range** retains explicit
  range entry, drag selection and extension from a row or column header.
  The Master toolbar has its separator above it and no bottom stroke. The main
  toolbar keeps its white fill and left/right strokes. The Save/Recovery
  application header has a transparent background and retains its border.
  Sheet navigation has no outer stroke or gap above it; other vertical padding
  and internal control spacing remain unchanged.
  Choice-only form fields use the shared `mountDropdownField` input and separate
  `.icon-button` caret, not `button.dropdown-field.group-control.summary-chevron`.
  The input is read-only: select a listed option rather than entering arbitrary
  text. Draft Ingredient uses this control; `mountSelectDropdown` uses it for
  Nutrition/converter filters, Find selectors, table sorting and Hypo styling.
  Existing editable Restaurant and manual Food inputs keep their editing rules.
  Approved logging-toolbar and Add Food/Restaurant/Ingredient actions use the
  shared `toolbarIcon` renderer and `.icon-button`, retaining their accessible
  names, tooltips and handlers. Badged glyphs allocate a separate mask for every
  rendered button. Meal log, Draft and Ingredient panel footers share
  `.panel-footer-controls` to keep Undo/Redo and field navigation aligned on the right;
  primary add actions remain on the left.
  Popup search and option rendering still use the shared dropdown engine.
  Option rows display actual option labels, without redundant dropdown/source
  titles or source-name suffixes. Field names remain in accessible labels and
  source navigation, not invented options; genuine options and explicit unset
  choices keep their stored identities. Get nutrition labels its field **Type**,
  while leaving it blank still preserves the existing source Type.
  `mountSelectDropdown` preserves native select changes, disabled options and
  fit-to-options sizing; its `renderOption` decorates popup options, while the
  selected input displays the option text. Call `refresh` after changing disabled
  state and `dispose` when removing a mounted field. Carets reuse
  `dropdownArrowHtml`; actual group disclosures and toolbar actions stay buttons.
  On touch, **123 > Restore calculation** retains access to a manually overridden formula
  without adding status controls to the compact input.
  Master **Weight / Grams / Amount**, Meals **Grams / Amount**, and
  Ingredients **Grams / Amount / Calories (kcal) / Protein (g) /
  Fat (g) / Carbs (g) / Sugar (g) / Sodium (mg)** request the native full text
  keyboard so the keyboard can provide its own ABC / 123 navigation. The actual
  keys and layout depend on the Android keyboard. Formulas, fractions, and text
  placeholders remain supported; there is no website keyboard-switch button.
  The formula bar marks **Calculated** versus **Manual**; **Restore** recovers
  the exact previous formula (or asks which existing column calculation to use).
  Overrides/default formulas survive save, copy/fill, moves and native backups.
  **Check units** opens a conversion diagnostic without altering formula text,
  XLOOKUP/IFERROR semantics, or a zero returned by an imported formula.
- Use Shift-click, row/column headers, or the cell-count button to select ranges
  on desktop or mobile. The cell-count menu also enables touch-drag selection
  without converting ordinary scrolling into edits.
  Ctrl/Cmd-click adds cells, rows or columns without losing a Shift-selected
  range. Formatting and clearing affect only the selection, not the gaps;
  operations requiring one rectangle explicitly reject disjoint selections.
  **Table selection** uses the compact lock/chevron split control in the grid
  corner. The lock toggles table bounds; the chevron chooses **Auto** or a named
  table, enabling table selection if necessary. Group controls occupy its former
  toolbar position and share the other toolbar icon-button styling.
  There are no Excel-style cell-edge targets or extra handles.
  Auto selects the matching table nearest the sticky column headers in the
  current viewport, including a table partially scrolled behind those headers.
  Row-header clicks use the same rule horizontally: the matching table nearest
  the visible row-number headers wins, including after horizontal scrolling.
  Visible matches take priority over offscreen tables. Equally near tables use
  the active cell's table if possible; otherwise a chooser resolves the tie.
  Rows/columns with no tables select the whole sheet axis without turning Auto
  off. The toolbar target picker can lock a particular table instead; a lock
  refuses headers outside that table. Shift extends within the same owner.
  On touch, use the cell-count menu's **Extend row/column selection on next header
  tap**. DD assignment stays in the chosen owner; assign different scopes
  separately. Discontiguous table fields never include the intervening cells.
  The selection owner and mode survive reload and returning from DD in the
  same browser tab.
  Row/column rearrange grips use the same table scope as their header labels.
  Their grey moving highlight covers only that table's records and fields;
  starting a drag also refreshes the scoped selection and its owner label.
  Summary/plain groups and **hypo** tags inherit the selected table or sheet
  scope; different table and sheet scopes can coexist on the same physical axes.
  Direct group controls allow both expansion and collapse when Auto has no
  selected table. A selected table still blocks toggles in other table or sheet scopes.
  Table-only group collapse compacts visible records and fields up/left within
  that table's existing slots. Neighboring tables and sheet coordinates stay fixed;
  editing, keyboard navigation and formulas retain the original cell identities.
  Expanding restores the original layout without moving stored data.
  Hypo hiding similarly compacts tagged records and fields within their own table,
  preserving stored data and neighboring tables. Hide/show keeps the nearby viewport,
  even when the selected hypo cell disappears. Sheet-axis selection highlights the
  displayed axis; custom cell fills remain underneath its selection tint.
  Sheet-axis drops into a compacted table group explicitly request Table selection
  when the displayed and underlying member identities differ. Valid table member
  drops retain the viewport rather than scrolling to the moved or hidden selection.
  Sheet-axis copy/paste follows displayed table cells and translates formulas from
  their actual source identities. Whole-sheet row/column copies align to their axis,
  rather than overflowing from the clicked cell's column/row. Empty DD searches
  permit grid Copy and internal linked-cell Paste; selected search text stays native.
  Copied outlines follow stable cell identities and table relocations through Undo.
  Cell-content cut-paste can replace populated freeform or table-body cells, including their
  notes, links and validation. Blank source cells clear their destination slots;
  cells outside the rectangle stay unchanged. Undo restores both source and
  replaced destination exactly. Table records and field identities stay in place;
  headers, structural table shifts, spill, bounds and reference checks remain protected.
  A header insertion keeps the selected record count when another boundary in the
  same table or whole-sheet selection is chosen. Whole-sheet row insertion inside
  a table's record span registers the new rows in every crossing table before
  inheriting editable formulas, validations and scoped groups. Inheritance reuses
  calculation and translation indexes across the batch. Whole-sheet record paste
  also rejoins interior membership gaps when the copied cells belong to that same
  table; it does not absorb unrelated rows outside the table.
  Insertion, deletion, duplication, movement,
  clipboard operations, fill, grouping and hiding stay within the selected table.
  Table record moves relocate owned cells and follow exact references, DD links
  and validations without moving neighboring tables. Field identities survive
  rearrangement; deleted references become explicit errors.
  Growth into occupied space asks before shifting the sheet below/right by the
  required number of rows/columns. When formulas are affected, the dialog audits
  their actual before/after results and shows their surrounding cells, flagging
  new errors and calculations requiring review. Otherwise it mentions only the
  shift. Optional finite skips apply to subsequent matching-risk shifts in this
  browser session, not newly risky shifts. Cancel makes no changes.
  Row heights and column widths are shared sheet geometry: turn table selection
  off to resize them. Hiding table-scoped columns reclaims their width in the
  affected rows: remaining visible cells shift left in their original source
  order, including intervening cells and neighboring tables, without internal
  gaps or changes to their individual widths. Hidden cells are not selectable
  blank placeholders; unused space is confined to the far right of the sheet.
  Pinned behavior follows each visible source column, with offsets based only
  on the visible pinned columns. Sheet headers and unrelated rows retain their
  geometry. Hiding/showing never changes saved widths, data or table membership.
  Partial cell shifts that would split table records remain
  explicitly refused. DD deletions retain linked-use/archive safeguards.
  Native backups preserve scope.
  XLSX export emits only sheet-wide Excel outlines; table-scoped groups remain
  in the embedded native archive, not misleading full-sheet Excel outlines.
  Arrow keys commit an in-cell or formula-bar edit and immediately navigate;
  rejected edits stay open. The expanded editor retains normal text navigation.
  Enter applies formula-bar edits. Ctrl/Cmd+Z, Y, F, S, A, C, X, V work.
  Undo retains up to 1,000 actions, including structural edits, with no separate
  three-snapshot limit. Undo/redo stacks autosave atomically with the workbook
  in this browser and survive reloads. Structural history stores changes rather
  than repeated full workbooks. A new edit clears redo. Import, restore and remote
  replacement start a fresh undo history; full pre-replacement recovery archives
  remain available. Undo stacks are browser-local, not synced or exported.
  Scrollable surfaces share hover-only overlay scrollbars without arrow buttons; cell displays
  and in-cell editors remain scrollbar-free. Tables have solid right and bottom
  edges matching their header underline, following visible table
  identities through moves, hiding and virtual scrolling. Table headers stay
  below the sheet column headers while scrolling through that table, including
  virtualized rows, and disappear after its last visible row.
  Sheets retain at least four sheet rows below their last table and two sheet
  columns to the right, within the sheet size limits. These are editable sheet
  cells, not table records or fields. Existing space and contents are preserved;
  newly needed space is autosaved locally.
  Ctrl/Cmd+G creates a summary group; Ctrl/Cmd+Shift+G ungroups it.
  The summary toolbar split control creates/removes the current matching group
  on the left. The whole split control shows its active state; **+** is enabled
  only while grouped and adds another, nested group without removing the parent.
  Cell selections prompt for rows or columns. Identical
  duplicate groups are refused without removing the existing group.
  The first cell of the first visible row has a master chevron to collapse or
  expand all summary groups, including nested groups, in one undoable action.
  It shares ordinary chevron styling and text padding, respects Table selection,
  and leaves plain eye-controlled groups unchanged. Row chevrons center on the
  first text line, or vertically in the cell when that first cell is empty;
  the master control remains available in its sticky table header.
  Table headers use the regular default row height; explicit row heights and
  wrapped-content growth remain intact.
  Single-line cell text stays vertically centered in saved-height rows across
  sheets and date pages; summary chevrons continue to follow the first text line.
  Select the summary row/column along with its details: the topmost row or
  leftmost column stays visible on collapse. Moving it moves its group together.
  Wrapped cells can grow beyond an imported/fixed row height to display every
  line; the stored height remains unchanged. Unwrapped cells retain clipping.
  Ctrl/Cmd+Alt+G creates a plain range group (all members hide);
  Ctrl/Cmd+Alt+Shift+G ungroups plain ranges.
  **Ungroup all plain groups (workbook)** in the group manager removes only plain
  groups on every sheet, preserving summaries, cells and a recovery checkpoint.
  Ctrl/Cmd+H toggles a hypothetical tag on selected entire rows/columns;
  Ctrl/Cmd+Shift+H removes it. Summary descendants inherit dynamically, so moving
  them out removes inherited tags while explicit tags remain. Explicit clearing
  overrides inheritance, including for a nested summary's descendants.
  Changing a summary tag highlights children with manual tags or explicit
  clears and asks whether to overwrite them with automatic inheritance or
  cancel. Overwriting removes child flags rather than
  stamping them, so future parent changes and move-out behavior remain dynamic.
  Scrolling reuses the grid's hypothetical membership for toolbar state instead
  of rescanning grouped rows; edits and tag changes refresh that membership.
  The confirmation uses one table with shared headers and complete row/column
  contents, including calculated values and multiline notes. Manually tagged
  rows/columns reuse their configured hypothetical treatment; manual exclusions
  stay untreated, without a separate status column.
  The dialog fits its contents, scrolling only when needed, so reviewing overrides
  does not depend on seeing the spreadsheet behind it.
  **Don't show again for … times** repeats **Overwrite** for the next specified
  number of manual-tag confirmations in the current session. Only successful
  overwrites consume the count; cancel does not activate it, and reload resets it.
  Tagged rows/columns default to option D: 2px diagonal strokes, 6px clear gaps,
  and existing text colors at 80% opacity, without badges or added row height.
  **Arrange toolbar** enables individual tool dragging, including touch dragging.
  Use Alt+Left/Right for keyboard rearrangement, then **Finish arranging toolbar**
  to restore normal tool actions. The order is undoable and saved with the workbook,
  including native backups and private sync, across sheets and DD views.
  Normal private sync and **Replace GitHub with this copy** share the saved tool
  order and dividers across devices; tab collapse and table-manager preferences
  remain local to each device.
  In arrange mode, hover between tools and click the ghost divider to add one;
  click an existing divider to remove it. Gap controls also support touch and
  keyboard activation. All dividers share one fixed-height style, and their
  positions are saved with the toolbar layout.
  Shift-click selects a range of tools; Ctrl-click (Cmd-click on Mac) toggles
  individual tools. Drag any selected tool to move the selection together in
  toolbar order. Rearranging tools or editing dividers preserves the toolbar's
  current scroll position.
  **Toolbar styling rule:** every new toolbar button must reuse the shared
  `.icon-button` styling, including its responsive sizing and interaction states.
  Do not add per-button sizing or styling overrides.
  Dialog close controls use the shared 18px SVG close icon, not a text x or toggle.
  All dialogs reuse `.dialog-surface` and the shared `src/dialog.css` tokens for
  padding, corners and typography. H1 follows Find and Replace; H2 follows
  Dropdown settings. The default width is 600px, including DD/sheet settings;
  the 336px `.popover` variant uses an H2 title. The manual-tag overwrite
  comparison retains its 1,950px maximum. All share a 10px minimum page-edge gutter.
  The stamp-framed H toggles tags and reflects the selection's effective tags
  (including inherited and mixed states). The crossed-out, frame-free H toggles
  visibility of tagged rows and columns; they are visible by default. Hiding is
  view-only and respects explicit child exclusions without changing workbook
  contents or saved hidden/collapsed settings. The old status filter and Set status
  button have been removed without rewriting stored status metadata.

  The dashed-frame H **Hypothetical tag styling** toolbar button opens workbook-wide,
  live-preview settings: pattern family, color, opacity, width, spacing, angle,
  text color/opacity and added emphasis, background fill, optional square H
  badges and colors, solid or dashed badge borders with adjustable dash size
  and gap, and a custom display name (for example, Planned or Draft).
  Rows/columns share settings by default; unlink them for independent treatments.
  Row treatment takes priority at intersections. **Save** persists
  through local saves, native backups and configured private sync; Cancel leaves
  saved settings untouched.
  Optional badges appear once per tagged row (first visible column) or column
  (top visible row), after summary chevrons and before cell text. Tags preserve
  entry statuses and do not change formulas, values or totals. The stamp H
  marking button and **Set status > Remove hypothetical tag** provide
  pointer/touch equivalents.
  Cell selections ask which axis to use. Ungroup removes the exact group, or
  the innermost containing group; spanning separate groups removes their outer
  level while retaining nested groups. These operations are undoable and do not
  change cells or formulas. Shortcuts leave active text editors alone.
  **Operation left chevron** puts summary-group buttons before the text in the
  first visible cell of a summary row (or the first visible row of a summary
  column). Buttons stay outlined at rest, with 24px targets, 14px glyphs and no
  counts. Tree view indents nested rows in 24px steps; lines connect to nested
  buttons and skip horizontal branches for blank intermediate cells. Every
  expanded group has a vertical line ending at a centered horizontal cap on its
  last visible grouped row, even when that cell is blank. The corner menu retains
  independent nested-level controls.
  Plain-group buttons retain their header placement: an open eye means visible,
  and a slashed eye means hidden. Drag grips stay in the headers at fixed
  positions: row grips stay beside row numbers, and column grips stay above the
  letters. Column grouping buttons sit beside the letters, never in a band below
  them. Gutters and rendered columns widen as needed to prevent overlap; headers
  return to their compact profile when controls are absent. Saved column widths
  and cell contents stay unchanged.
  Inserting rows/columns between a group's first and last current members
  automatically adds them to every enclosing summary/plain group, including
  nested groups. Insertions immediately before or after a group stay outside it.
  Summary anchors, collapse states and existing formula identities are preserved.
  Moving existing rows/columns into a group's interior also adds them to all
  enclosing groups. Moving outside an old group removes that membership.
  Moving a summary preserves its own group and anchor, without retaining old
  enclosing memberships when dropped outside them.
  Rearranging shows a stroke across the full row or column at each visible
  boundary, including boundaries inside expanded groups. Receiving groups also
  highlight their first cell. Only collapsed-group destinations hide the stroke.
  Dropping into a collapsed group appends the moved items without expanding it;
  nested destinations highlight the innermost collapsed group.
  Dragging and tap-then-boundary moves use the same membership prediction;
  Escape cancels moving and clears the cue.
  The corner hierarchy icon opens row/column
  level toggles, independent plain-range eye controls and **Tree view** brackets.
  One nesting level shows one button per axis without redundant level headings.
  **Plain group hints** default on; the eye controls remain available whether
  groups are expanded or collapsed. Toggle them off explicitly to hide them.
  Table-constrained summaries also show nested tree indentation, chevrons and
  connector rails inside their own table, including compacted rows/columns.
  Drop onto an expanded or collapsed table summary to join it and its parent
  groups; only the table's cells move, with neighboring data unchanged.
  Tree view and hint preferences are stored with each sheet in autosave, manual
  saves, native backups and optional private sync, not as a global setting.
  Plain-group eye controls stay in row/column headers at the boundary where the
  group begins, never in data cells. Column headers reserve a middle row between
  drag handles and column letters for these controls. Groups sharing a boundary use one eye and
  a small chooser. Row labels include the first cell's displayed value; column
  labels list each member's first-cell value, separated by an interpunct.
  Summary chevron labels likewise use the summary row's displayed first-cell
  value or the member column labels instead of imported outline names.
  Group controls never add totals or rewrite formulas.
  Rows and columns can belong to both group types. A plain group containing a
  summary identity hides that summary and its entire current group, including
  nested summary details. Showing it again preserves the summary's independent
  collapsed/expanded state. The same hiding semantics are projected into XLSX.
  **Manage groups** opens an unblurred, non-modal panel beside the sheet
  (a bottom panel on mobile). Summary/plain cards show current coordinates,
  included cell previews and explicit hiding behavior; **Locate on sheet**
  highlights the visible members or their hint. A plain group selected on one
  summary lists the full affected range, rather than just its single anchor.
  Delete structurally removes row/column header selections (Shift-click selects
  several); ordinary cell selections clear contents without shifting cells.
  Both are undoable in one step. Delete remains text editing inside an editor.
  Toolbar Copy/Paste retains internal formulas, formatting, and source bindings;
  external clipboard text supports quoted multiline/tab-separated fields.
  Whole-row copy and paste retain every column position, including hidden
  plain-group fields and blanks. Compacted table rows still use their displayed
  record identities without packing later fields into hidden columns.
  The dashed copy indication survives selection changes; Escape clears it.
- **Rows & columns** inserts, deletes, hides, resizes, and moves records/columns.
  Its insertion controls open a count chooser for 1-1000 rows or columns.
  Duplicate selected rows (also in the row menu) uses an overlapping-squares-plus
  toolbar icon distinct from Copy. It copies the selected rows or
  complete summary and nested groups as siblings, retaining formulas, dropdowns
  and formatting. Table selection keeps duplication inside its table; copying
  headers or incompatible table boundaries is refused. Header + quick inserts
  retain their previous behavior, and ordinary Undo reverses these operations.
  Hover headers to reveal grab handles and boundary **+** buttons. Moving does
  not require selecting the header first; drag, or tap a handle then a boundary.
  Native drags scroll continuously near the grid's top/bottom (rows) or left/right
  (columns), including across virtual row windows. A dashed overlay shows the
  destination group without changing layout, and stays visible beside the
  insertion line within a group. Summary targets outline the entire sheet axis,
  or only the owning table's axis. Drop just inside a group's trailing edge to
  append; shared nested edges ask which group to join before changing anything.
  Drop just beyond the edge to remain outside. Cancelling leaves data unchanged.
  Shift-select headers to move multiple rows/columns together. Inserting with
  multiple same-axis headers selected adds the same number in one undoable step.
  Drag header edges to resize; double-click an edge to auto-fit without changing
  wrapping. Saved row heights are display minimums: wrapped and unwrapped text
  can grow the row to prevent vertical clipping without rewriting saved heights.
  Unwrapped text flows through following empty cells, stopping at stored
  values (including zero and false), formulas, bindings and pin boundaries.
  Numeric and wrapped values stay within their cells; empty neighbors remain
  selectable. Longer values scroll horizontally with hidden scrollbars.
  Natural start/end padding remains, while intermediate clipping reaches the
  cell borders. Sticky headers retain the cell's wrapping.
  Auto-fit includes nested summary controls and indentation, including
  values outside the current viewport. Sheet tabs support drag reordering,
  double-click rename and a right-click command menu.
  Scrollbars share `--scrollbar-size` (4px), `--scrollbar-color` (RGB channels
  `0,0,0`), and `--scrollbar-opacity` (`.5`), combined in `--scrollbar-thumb`;
  existing hidden-scrollbar rules remain. Native scrollbars stay hidden, reserving
  no gutter in either axis. One shared pair of fixed overlay controls appears
  only over the hovered scroll area, with the same 4px rounded half-opacity black
  thumbs. Hovering never changes its content viewport. Wheel/trackpad scrolling,
  scrollbar dragging, track clicks and keyboard control remain available.
  Touch-only interaction keeps the indicators hidden and uses native touch scrolling.
  Bottom navigation uses the approved 02 padding/spacing variables on
  `.sheet-bar`, green/purple nested categories and rounded selection underlines.
  Add follows the final tab inside the scrolling rail in workbook and DD modes;
  Settings remains outside it, with the same 4px gap to the first tab as between
  the final tab and Add. Add and DD share a 32px button box and 18px glyphs.
  Shared overlay tracks use an 8px hit area without taking layout space.
  The conditional right-edge fade is a
  CSS enhancement for browsers supporting scroll timelines.
  **Fill down** copies formulas with relative/absolute reference handling and
  increments trailing text numbers (`Raisin 1`, `Raisin 2`, ...).
  The selected range's corner handle also supports mouse/touch drag-fill,
  including relative formulas and trailing numbers from a single text seed.
  Cell insert/delete shifts work in freeform areas; **Cut > Paste** also moves
  table-body cell contents without restructuring records. Both rebind A1 formulas,
  named expressions and validation sources instead of applying copy offsets.
  Cut replaces occupied destinations atomically. Structural shifts that split
  table records, cuts that move or overwrite table headers, fragmented reference
  ranges and generated spill intersections are refused without changing the
  workbook. Structural changes remain undoable.
- **Recovery > Review Master import** stages the original Master table locally before
  writing anything. Food is matched case-insensitively against actual active
  Ingredients and filtered Meals DD records together; only a unique record can
  become an automatic stable binding, and only when all six nutrient fields retain their
  original table-default formulas. Literal overrides, changed formulas and
  explicit cleared overrides keep Food manual; uncertain formula/default
  provenance requires review. Cached formula results are not manual overrides.
  Unmatched text remains manual. Duplicate records,
  missing DD identities (including a broken MealDD target), unknown validation
  sources and unresolved formula dependencies block the entire import and can
  be downloaded as a private review report. Suggested live Meals targets are
  review candidates, never automatic repairs or static-label fallbacks.
  Existing Custom cells and other sheets are not relinked. A conflict-free
  preflight exposes an explicit Apply action with a current-version check,
  full pre-import recovery, preserved original XLSX and persistent Undo.
  Submitted per-cell review choices can explicitly select a duplicate record
  without changing nutrient overrides. Exact MATCH, XMATCH and XLOOKUP against
  registered record-label columns follow that record identity rather than the
  first equal label. Reviewed MealDD repair keeps its existing source/name IDs;
  stale decisions or changed connection impact block application.
  Manual nutrition, original formula expressions, notes, formats, outlines and
  non-Food validations remain intact; sync is disconnected on application.
  Ingredients and Convert can remain workbook-only navigation sources:
  their existing backing sheets and tables stay intact, while source definitions,
  dropdown choices and bindings remain available. This preference survives DD
  migration and reload; it does not delete or duplicate the underlying records.
  Convert owns its From/To unit names directly, as in Excel. Supporting imports
  and conversion editing do not create an additional Units registry.
- **Recovery > Import Meals and link matching Ingredients** adds the Excel Meals
  sheet without replacing other sheets. The previous Meals table keeps its
  identities under `Meals_PreImport`. Existing Ingredients and conversion tables
  supply the imported formulas; missing dependencies stop the import explicitly.
  The ingredient column uses the Ingredients DD. Literal names link
  case-insensitively to the first active exact match in physical Ingredients row
  order; unmatched text and formula inputs stay intact. All manual nutrition,
  notes, formatting and row/column layout are retained. The attached-original
  button uses the locally archived Excel package. Imports save a full recovery
  archive and disconnect sync.
- **Recovery > Import Ingredients** merges a source Ingredients table into
  the existing table instead of replacing the workbook. Source records are added
  first; existing records, custom columns and other sheets are retained. Matching
  columns keep their identities, including the starter's `Ingredient` /
  `Ingredients` and `Calories per g` / `Calories2` equivalents.
  If Ingredients was deliberately deleted, import creates a new sheet/table;
  references to the deleted identities are not silently reconnected.
  Excel full-column validations apply throughout the imported data. Validated
  literal values link to existing active website DD records, not copied labels.
  Original-source provenance identifies DDs even after website renames. Exact
  matches in the declared DD take priority; otherwise a value must match exactly
  one active website DD record. Missing, archived or ambiguous matches stop the
  import without changing the workbook. DD sources can expand to include the
  additional matched website lists. Formulas remain formulas, and record labels
  with self/external validations are retained without circular or invented links.
  Legacy imports without website DDs retain referenced Dropdowns tables without
  overwriting same-named data.
  Missing dependencies remain explicit reference errors, never links to examples.
  A full pre-import recovery archive is downloadable from Recovery checkpoints.
  Imports disconnect sync and refuse repeat imports of an unchanged attached file,
  except when recreating deleted Ingredients; that reuses the archived original.
  The current tab is remembered across reloads in the same browser tab.
- **Tables** creates independent tables from selected rectangles, renames tables,
  configures/removes dropdowns, and edits scoped named formulas. Table headers
  are renamed as identities rather than overwritten as ordinary cell values.
  Freeform cells and multiple independent tables can coexist on one sheet.
  Typing directly below a table extends it using existing row IDs, calculated
  columns, formatting, and adjacent-row validation. A blank separating row, other
  table, or existing content in the target table area prevents auto-expansion.
  Moving sheet rows between existing table members also joins the destination
  table, including moved summary/detail blocks. Existing values, formulas, links,
  notes, formats, and explicit dropdown rules are preserved; empty calculated
  fields inherit matching table formulas. Conflicting table overlaps are rejected.
  Double-click a table column header to rename it, add/manage/remove its applied
  dropdowns, or edit column formulas. Matching-pattern edits retain other formula
  patterns and manual overrides, updating their saved restore calculations.
  Replacing all manual values requires explicitly choosing **All data rows**.
  **Calculated and empty cells; preserve manual values** can add Unit lookups
  such as `=XLOOKUP(Master[@[Food]],Ingredients[Ingredients],Ingredients[Unit],"")`
  without replacing entered units. These use the same lighter calculated-cell
  presentation as Meals and are inherited by new table rows.
- **Assign DD** assigns a source to selected cells or a table's selected columns
  without changing their contents. The button highlights when the active cell has
  a dropdown assignment, even with a manual value; it reflects assignments, not
  whether the popup is open. Click an assigned cell or its dropdown arrow
  to search and choose options; Alt+Down opens it from the keyboard. Escape
  dismisses the list. After keyboard navigation, typing opens and filters the
  assigned list without replacing the existing value. A cell with a Custom
  value, or a remembered Custom column default, stays in direct text editing.
  **Manual**, F2 and the expanded editor remain
  available. Choices retain exact source identities, including duplicate labels
  and distinct blank/space options. Selecting a table-backed option links it
  automatically; there is no separate linking step. Manual text never silently
  relinks. Explicit text XLOOKUP formulas retain ordinary first-match semantics.
  Select multiple sources to combine their options without merging duplicate
  record identities. **Grid view** provides checkbox cards with at most four
  preview options per source; previews do not limit the actual dropdown.
  Assignment opens in Grid view by default. Grid/List fit the visible sources
  and shrink when filtering removes sources.
  Source tabs above the searchable options mark the active list with a check.
  A lightweight **manual** action uses a solid green pencil and bold text when
  active. It closes the picker and starts direct cell editing, committed with
  Enter, Tab or selecting another cell; there is no separate Apply step.
  Only the chosen source's options scroll. The last source
  choice is saved per column for subsequent empty cells; existing linked entries
  retain their exact record and manual entries remain free text. Switching tabs
  does not change existing cells. There is no picker footer; the small **+**
  beside the tabs opens source assignment. Manual mode starts direct editing
  for subsequent empty cells. Reopening its picker (cell arrow or Alt+Down)
  immediately shows the last-used list's searchable options, without a manual
  panel or status row. Manual text never automatically matches a source record.
- Formatting controls use consistent local SVG icons. Bold, italic, underline,
  strikethrough and wrapping are independent; text-color and background-color
  buttons open palettes and support custom colors.
  With the grid selected: Ctrl+B bold, Ctrl+I italic, Ctrl+U underline,
  Ctrl+5 strikethrough, Ctrl+Alt+W wrap, Ctrl+Alt+C text color,
  Ctrl+Alt+B background color, and Ctrl+Alt+N number format. Compact hover/focus
  hints show the action name and keyboard-key badges for buttons with shortcuts.
  On macOS use Command instead of Ctrl and Option instead of Alt.
  Shortcuts do not intercept typing inside inputs or dialogs.
  Decrease/increase decimal-place buttons immediately before Bold format numeric
  selections without changing stored values or formulas. Cell formatting has a
  **Decimals** field (whole numbers 0-100, initially the cell's explicit or
  nutrition-default precision, otherwise 2). Two-decimal formatting
  shows up to two places without trailing zeroes; other explicit precision
  retains trailing zeroes. Dates and fractions keep their own display semantics.
  Macro metadata uses `nutritionMetadata` in `src/display-values.ts`: canonical
  Cal/P/F/C/S/So order, interpunct separators, and `Missing calories, sugar |`
  before available values. Calorie/protein-only contexts keep that subset.
  Nonblank unavailable values retain their error detail beside the missing name.
  Callers pass display-ready values so explicit cell precision is retained.
  Missing Draft nutrition does not prevent logging in Master. Unknown nutrient
  cells stay blank rather than becoming zero; invalid entered values and
  unrelated destination, quantity, or source errors remain explicit.
  Website-wide nutrition display defaults are defined in
  `nutritionDisplayPrecision` in `src/display-values.ts`: calories show zero
  decimal places and other macros at most one, without unnecessary zeroes.
  Table display includes Ingredients helper nutrition columns. Explicit cell
  or selected-column decimal formatting takes precedence over table defaults;
  existing decimal-place controls remain available. This is display-only:
  stored values, formulas, calculations and native archive/XLSX precision are unchanged.
  Plain-text clipboard TSV follows displayed precision; native archives, XLSX
  and the internal copy payload retain raw numeric values.
  Panel fields, including New day food presets, show full precision while editing; merely
  focusing or leaving a field does not round its saved value. Legacy
  Two decimals metadata uses the same up-to-two-place display. Legacy Date cells use
  **Date: M/DD; past years YY/M/DD**, including compact past-year input and Excel
  projection, without rewriting stored dates.
  The formula bar remains visually one line on non-touch devices. On touch
  devices, the same editor grows with its content up to five text lines before
  scrolling internally, whether the cell is wrapped or unwrapped. Empty or short
  input stays compact. Editing does not change cell, row or column wrap settings.
- **DD** at the bottom right toggles **Lists & conversions**, independently of the
  scrolling sheet tabs. Click **DD** again to return to
  your previous sheet and selection. Source tabs use the same spreadsheet grid,
  preserving formulas and formatting. Purple accents replace green tints in DD
  mode; white surfaces and stored cell colors are unchanged. Create, rename,
  reorder and archive lists; edit options or derived table/field/filter sources;
  connect them to selected cells without changing existing contents. Exact
  selections follow option renames, while manual strings stay manual. Removal
  shows usages and replacement/archive/cancel controls. Formula/text-dependent
  removals require explicit reference changes first; archival is nondestructive.
  Archived options are excluded from new choices, not from legacy table formulas.
  Blank imported records remain editable and available as explicit blank choices.
  Unit records are shared with the conversion-rule editor. Ingredient-specific
  serving conversions stay separate in Ingredients; changed universal rules can
  recalculate historical records and show an impact confirmation, not a freeze.
  Supporting sheets stay out of ordinary tabs; DD displays their canonical cells.
- DD categories use compact Chrome-style pills, with one faint trailing divider
  per top-level category. Group paths such as `Snack / Chocolate / Imported`
  support three nested levels. Collapse, rename, and reorder preserve record IDs.
- **DD > Import attached Excel sources** reads the original already saved in
  this browser. The seven original Dropdowns catalogs are also bundled with the
  app: IngredientType, Period, AnimalType, Table14, SnackCountry, SnackFlavour,
  and SnackCategory (28 records, including the original blank and space-only
  entry). They appear automatically in DD and the source picker for new and old
  browsers; no file chooser is needed for these catalogs. Save before reloading
  an already-open older tab. Startup preserves a full pre-update recovery archive
  and all pending edits. Verified original imports retain their edited options,
  archived identities and links; unrelated same-named sources remain separate.
  Removed catalogs do not reappear on every reload. No personal records, meals,
  Ingredients or workbook package are included in this bundled catalog.
- **Recovery > Import or restore > Add sheets from Excel** stages selected sheets
  without replacing current records, tables, dropdown catalogs or connections.
  Choose the first source row and whether to remove a sheet's validation, then
  review explicit current table/field and live dropdown-anchor identities using
  the shared dropdown controls. Unresolved dependencies and name collisions block
  the entire import; labels never create arbitrary ingredient-record bindings.
  Final confirmation creates one undoable change and a full pre-import recovery
  archive, preserves the original Excel attachment, rejects stale browser saves,
  and retains current sync settings and pending edits. Repeating the same file
  and selection retains subsequent imported edits without duplicating sheets.
  Full-column Excel validation keeps growing with new rows without allocating
  Excel's unused rows; native recovery and Excel projection retain that extent.
- Importing additional supporting Excel data reads the original already saved in
  this browser, or select the original local XLSX in the manager. This targeted
  import retains Ingredients/logs, imports the seven Dropdowns lists and Convert,
  preserves a full pre-import archive, and disconnects sync. Reimporting the
  unchanged original keeps later edits instead of duplicating options. Known
  legacy formatting without raw Excel-code metadata is retained; actual value,
  format, shape or provenance conflicts are refused.
  MealDD retains its original FILTER definition and scoped names. If its actual
  source Meals is absent, it explicitly stays unavailable: sample Meals and cached
  labels are never substituted. Choosing another source is an explicit action.
- **Groups** handles nested row/column groups. **Meal / day** selects, groups,
  and moves whole header/detail blocks and creates explicit dated headers without
  a measured weight. It does not repair or rewrite imported chronology.
  **Group & move to top** moves the owning header and its details in one undoable
  action, collapses only the details, and preserves positional membership.
  New header totals handle the final/empty block; imported formulas are untouched.
  Planned/hypothetical/real metadata can filter the view but **does not silently
  exclude rows from existing calculations**.
- Tabs can be duplicated, renamed (double-click the active tab or use settings),
  reordered, colored, and deleted. Ctrl/Cmd+F commits the current draft and opens
  Find and Replace at the available viewport height, retaining 10px top/bottom gutters.
  Search controls fit their contents without an inner scrollbar; the results
  area grows or shrinks around them. **Text** combines finding and
  replacement; drafts survive tab switches. **All** selects every search sheet.
  **Rows/Columns** scans the workbook for sheet-only rows/columns inside table
  spans. Select results and **Convert to table** to join the indicated existing
  table, undoably and without replacing populated cells. This never repairs gaps
  automatically; table borders continue to expose actual membership.
  The **Convert to table** toolbar icon joins the selection to its surrounding
  existing table, not a new table. Selecting a summary includes all nested
  members, even when collapsed. Multiple possible tables require an explicit choice.
  Fields and buttons reuse the app's common dialog styles. Within and Direction
  use the spreadsheet's shared chevron and custom popup options instead of native
  browser menus. The focused Find input shares the dropdown's active field
  treatment: a single 1px border, with no offset outer focus ring. Copilot's shared Browser
  panel intercepts Ctrl/Cmd+F before forwarding it to the page; use the
  **Find / replace** toolbar button there. The shortcut works in a normal browser.
  Results show the matched address and up to eight surrounding cells in the same
  row, with the matched cell highlighted and one subheader per sheet. Source
  table field names appear once per preview window and remain sticky only while
  that table's results are in view; cell addresses are not repeated inside previews.
  Previews share the spreadsheet's `.spreadsheet-grid` cell and header styling,
  retaining strokes and the matched-cell highlight. Each table has a `Table: name`
  subheader below its sheet label; cell positions use the spreadsheet's row-header
  styling in a left-aligned 50px column. Columns containing matches are 160px wide;
  surrounding columns remain 110px. Only matching characters are semibold; the
  matched cell retains its fill without an extra outline. Empty results show no
  column headers.
  Rows/Columns previews also keep up to eight source values in individual cells,
  including blanks. Click a result or press Enter/Space on it to close Find and
  select its source row/column; checkboxes only select memberships for conversion.
  Both Find tabs position the target as the second visible row when a preceding
  row exists, accounting for hidden rows and individual row heights.
  Formula and linked-cell values are evaluated; long result sets
  have explicit pagination. Case, entire-cell matching, `*`, `?`, escaped
  wildcards and upward/downward Find next are supported. Replace/Replace all are
  undoable and only change literal text, never formula source or linked cells.
- Bottom places the last row containing an entered value, linked choice or note
  at the viewport bottom, ignoring formula-only trailing rows. Top, row
  navigation, and saved selected-column pinning keep large
  sheets navigable. One page mode uses a continuous scrollable sheet; a bounded
  rendering window keeps large sheets responsive. Date pages provide calendar
  windows without rearranging the underlying records. Column moves
  retain the current vertical and horizontal viewport.
  Pinned columns use IDs and can be
  non-first or multi-column selections. Pins are saved with each column, follow
  column moves, support Undo/Redo, and sync across connected devices and browsers.
  Older workbooks without saved pins remain unpinned; previous session-only pins
  must be selected once more because they were never stored.
  Frozen columns retain their natural order and position while visible, then
  stick to the left or right edge as scrolling takes them out of view.

## Reference integrity

The public app is served at `https://wendyyuanlu.github.io/fnt/`. GitHub Pages
publishes the `docs` build from `website`. Run `npm run build:pages` before
pushing app updates; this builds `/fnt/` assets without changing local `dist`.
Branch publishing avoids requiring an OAuth workflow scope. Local development
and production preview keep their existing root URLs.
The manifest, icon and offline cache use project-relative URLs. The deployed
origin has separate browser storage from either local preview; the authorized
testing snapshot supplies the review data without publishing the original XLSX.
Online navigation fetches current HTML rather than pinning an old offline shell.
The app shell is installed independently of the large published testing
workbook. Explicit testing-workbook requests still use network-first, on-demand
caching. Registration checks for worker updates; installation failures are
reported without issuing a redundant immediate update.
Updates activate without waiting for every old tab to close; old assets remain
available until open clients acknowledge the current bundle. A **Save and update**
notice applies later code updates without silently discarding drafts. It commits
the current editor before waiting for an existing sync, displays progress, and
temporarily suppresses new sync attempts while saving locally. Pending GitHub
operations and remembered connection consent survive the update; a successful
GitHub upload is not required to install website code. An unfinished local save,
photo save or paused publication still prevents reload with an explicit error.
Close an open dialog or dropdown before updating. The notice
shares the viewport height with the app, including when its text wraps; the app
contracts instead of moving its footer below the viewport. Touch panels follow
the current header position as the notice appears, hides or changes height.
Offline reload continues to use the cached shell and testing snapshot.
Returning to an unchanged published workbook checks only a small version file;
the complete workbook is downloaded and unpacked only for a new snapshot or an
explicit restore. Saved browser edits skip published-data replacement entirely.
`scripts/check-dropdown-catalog.mjs` compares the bundled catalog with a read-only
local XLSX supplied through `FNT_REFERENCE`, in an isolated browser with
non-local network blocked. It prints only aggregate results.

Sheets, physical columns, row records, table columns, tables, and names have
independent stable IDs. Formulas are parsed into a serializable AST, never
evaluated with `eval` or `Function`. Structured references and A1 references
bind IDs, not header strings or visual indexes. Renames and moves retain
bindings. Deleted references do not rebind to later same-named replacements.
Copy/duplicate explicitly translate/remap identities.

The evaluator includes IF, IFERROR, lazy LET, SUM, AVERAGE, INDEX (including
range endpoints), MATCH, XMATCH, XLOOKUP, FILTER/spills, scoped names, ROW/ROWS,
ISNUMBER, DATE, DATEDIF, FIND, LEFT, ROUND, VALUE, INDIRECT, and additional basic
functions. Cell/vector dependency tracking invalidates affected calculations
after ordinary edits. Structural edits conservatively rebuild the calculation
context. Cycles, unsupported functions, blocked spills, and calculation limits
are explicit errors. Compatibility/limit errors are not hidden by IFERROR.
`INDIRECT` is text-based by definition and cannot automatically follow renames.

## Save, recover, and sync

IndexedDB commits the workbook and pending operation IDs in one transaction.
The saved indicator appears only after commit. Stale-tab revisions and quota
errors leave the previous durable workbook intact and show an explicit error.
Errors appear in a dismissible bottom-corner toast, at most 400px wide, without
moving the grid. Dismissing a toast never clears unsaved changes.
Autosave is local; **Save** creates a local checkpoint or attempts connected
sync. Undo/redo is session-local (up to 30 actions, at most three full structural
snapshots; ordinary edits use cell deltas).

Ordinary external text pastes with a verified single-sheet footprint copy only
that sheet's cell dictionary for rollback and change discovery. Unit-source
renames, Master and meal-log edits, formulas, table growth and uncertain
footprints retain the full transaction path. Both paths preserve nutrition
review, independent old/new calculations, atomic failures and the same saved
Undo/Redo records. Review-only metadata changes keep the existing grid and
unchanged visible rows for these verified cell-only pastes, while retaining
structural history for the review metadata.

**Recovery > Download independent full backup** includes IDs, formulas/ASTs, layout,
notes, links, validation sources, groups, pending operations, and available photo
originals. Newly created native backups omit original XLSX bytes explicitly;
existing saved recovery archives are downloaded unchanged.
Formula dictionaries keep repeated expressions compact.
Restore atomically saves a full pre-restore recovery archive first, disconnects
sync and retains pending operation IDs. Recovery checkpoint restores use the
same guarded path as backup restores, not an unprotected workbook replacement.
Recovery checkpoints
share device storage; they are not independent backups. Browser storage can be
evicted/cleared, devices can fail, and persistence permission is not a guarantee.
Keep downloaded backups privately on independent storage.

Full-backup and recovery-archive downloads use
`device-slug_YY-MM-DD_HH-mm-ss.fnt.json`, with local 24-hour capture time.
Valid device-name edits are remembered immediately on this browser, including
when the dialog is cancelled, and shared with comparison uploads. Both name
fields preserve typed names against late preference reads. Preference reads and
writes are not prerequisites for an emergency transfer. The filename uses the
fixed capture time; changing the name invalidates the previously prepared download.
Preparation and the actual browser download use separate user gestures.
Recovery downloads use the checkpoint's original time
and preserve its archive string or Blob unchanged. A failure to remember
the name is reported without blocking the independent backup download.

Independent downloads, comparison uploads, full-backup uploads and explicit
remote replacement freeze current memory without waiting for local saving.
Uncommitted cell text and new-option drafts are retained as native recovery notes,
not silently applied on restore. If photo storage or Blob reads fail or hang,
choose workbook-only rescue: it bypasses storage, retains photo references and
explicitly lists omitted originals. Native text can download through a Blob-free
data URL, with manual text copy also available. A browser download request is not
proof that a device file was saved.

XLSX export likewise prepares a frozen current-memory copy before a separate
download gesture; workbook-only rescue explicitly omits original files and photos.
Photo capture and private-gallery retrieval do not require derived thumbnails;
preview decode failures do not hide already-available original download controls.
Camera captures offer a separate device-download gesture before local saving;
a failed or stalled local save cannot block that original-file download.
Listing and validating existing GitHub full backups also work without local
saving. Only the separate destructive restore confirmation requires saving and
preserving the current workbook first.
After emergency GitHub replacement, automatic sync is held in the current tab.
Replacement does not confirm local saving: keep the page open until local saving
succeeds or an independent device backup has been saved and verified.

If IndexedDB reports a closing connection, the next transaction can reopen the
same existing database once. Concurrent reconnection attempts share one open
request. Already-started transactions are never replayed, explicit closure remains
terminal, and an unavailable or incompatible database produces an error rather
than a new empty database or starter workbook. A confirmed missing-database
refusal is cached instead of repeating create-and-abort probes; an explicit
availability check remains fresh. Current-memory save recovery is the separate
atomic populated-primary path described above, not a replay of a failed write.
A separate local database identity
is initialized once without changing the workbook, pending operations or revision.
Reconnect verifies that identity, not just the database name, schema and workbook
revision; a same-name replacement cannot silently receive an older tab's writes.
Unexpected closure invalidates the saved indicator immediately. Resume/focus
checks verify existing storage before routine sync resumes; an offline message or
an unchanged edit count cannot hide unavailable storage. The page retains current
memory and warns before leaving, while independent backups explicitly report
that local saving is unconfirmed. Download/upload rescue controls remain usable.
When the same existing database becomes available again, resume/focus checks
retry retained edits even without a private sync connection. Dismissing its
current storage error suppresses repeat notifications from checks and failed
autosaves, not the persistent unavailable header or the unload warning. Select
that header to reopen the error and retry storage. A different failure or a new
failure after recovery is reported normally.
Use **Recovery > Request persistent browser storage** to ask the browser to reduce
automatic eviction, and keep independent verified device backups. Persistence
does not protect against explicit site-data clearing, browser/profile changes,
device failure or every eviction. The missing-database error alone cannot identify
which of those occurred or recover bytes that are no longer available.
Connection continuity checks do not provide an independent durable copy after
the database itself disappears. They cannot restore missing bytes after closing
the last tab retaining them, and a fresh startup cannot infer lost workbook
contents from an absent database.

Private GitHub sync is optional, configured only in **Recovery > Private GitHub
sync**. Supply an existing **separate private data repository and branch with no
Pages publishing**, and a fine-grained token scoped to that repository with
Contents read/write. The website source repository is explicitly rejected as a
data destination. Tokens stay in tab memory unless explicitly remembered on a
trusted device, and never enter backups, logs, or source. No repository/account
is provisioned automatically. A failed local credential read does not uncheck a
previously trusted-device choice or revoke a still-working in-memory sign-in.
Reopening the connection dialog can reuse the saved token for the exact same
destination without displaying it in the password field. Network/offline,
permission, rate-limit and timeout errors are not token-rejection responses;
GitHub HTTP 401 still requires a new sign-in. Remembered credentials share browser
storage and cannot survive its actual deletion or clearing.

Save batches pending edits; there is no per-keystroke network upload. Uploads
check repository privacy, require GitHub Pages to be disabled, and use the remote
file SHA for compare-and-swap. Routine Save/sync never locks editing, rebuilds the
grid, closes a dropdown, or changes Meal log scroll. Acknowledgements clear only
the captured operation IDs; edits made during transfer remain locally saved and
pending. Sync compression runs in a worker rather than on the UI thread.
Compressed archives include original imported packages; larger files use the
Git blob read endpoint. Operation IDs recognize lost-ack retries. Compatible
changes merge automatically; incompatible changes preserve both versions in
recovery and require an explicit choice, never a last-write-wins overwrite. Network/API
failures retain pending local edits. Authorized synthetic-only live checks
against private `wendyyuanlu/fnt-data` passed actual GitHub writes/reads, independent
desktop/mobile-emulated clients, offline reload/divergence, a real stale-SHA 409,
lost-ack idempotency, explicit conflict recovery and a concurrent local-tab edit.
The credential remained in a bounded keyring-authenticated Node process behind
an allowlisted test transport, not in browser storage. This is not physical-device
credential setup, proof of fine-grained token permissions on a user's device, or
authorization to migrate a personal workbook. Tokens must be reentered after
reload unless the user opts into remembering a repository-only token on that
trusted device; offline local editing remains available without authentication.
Reconnecting reads the remembered choice from this device's saved credential,
including immediately after filename migration. A memory-only connection remains
opt-in temporary and its sync status warns that reloading requires reconnecting.
An unreadable saved credential shows an error without blocking the connection
dialog: enter a new token to reconnect, or Disconnect to forget this device's
saved connection while keeping the local workbook and pending edits.
GitHub history is not an independent backup.

While a private connection is authenticated, saved edits batch after about two
seconds; clean visible tabs check remote revisions about every ten seconds.
Offline edits remain durably pending. Compatible changes merge by stable identity
against the last confirmed shared revision, including edits made while offline.
Input/formula/binding changes stay atomic; independent formatting can merge.
A Logged or Draft food's linked restaurant identity and free text also stay one
choice: incompatible concurrent selections on the same food preserve both
coherent alternatives for review. Different foods, independent cell changes and
identical selections still merge automatically.
Generated nutrition prompts are reconciled independently for Master and
Ingredients. When each copy's prompt matches its captured requests, sync rebuilds
that flow's prompt from the merged requests instead of conflicting on derived
text. Real item/template conflicts and custom or stale prompt text retain normal
conflict protection; one flow never supplies the other flow's prompt.
Before using New table or editing linked restaurant choices across devices,
load the updated app code on every device that can write and close older open
tabs. Older clients can discard an unknown New table draft when resetting a
tracked batch, or merge restaurant identity and text independently. Updating the
Website does not update code already loaded in another tab or an older local
development checkout. Do not mix those older writers with these flows; complete
the explicit per-device destination review and reconnect separately.
Incoming changes wait for uncommitted editors, composition or an open dialog,
unless the active panel supplies its guarded editor-preservation capability.
Ordinary cell text checkpoints can retain their full Undo/Redo anchors across
incoming changes to other cells and the workbook title when their native edges
are provably disjoint and their structural context is unchanged. Overlapping
cell history, Meal log text checkpoints and unproved structural/formula-metadata
changes still refuse adoption rather than silently discarding history.
An already-saved Draft field may remain focused: compatible remote changes
refresh that field without requiring a blur or reload, retaining its caret and
any unchanged committed typing presentation. This includes a committed Raw
checkbox: incoming publication refreshes its checked state and retains focus.
Checkbox activation is blocked while publication is pending; failed Raw writes
remain uncommitted and defer incoming updates rather than being refreshed away.
Processed nutrition reviews retain unchanged row editors across compatible
incoming settings changes, including active text composition. Restoration uses
the current row, source and mapping owner; changed rows or mappings invalidate
stale callbacks instead of writing to a different target. Retained composition
is still unsaved editor text until ordinary editing finishes and local saving
succeeds. If composition finishes during compatible incoming publication, the
owned editor's normal commit waits until the publication lock and busy state
are released. A changed owner or failed publication does not flush that text
into a stale target; preserve unsaved work before closing the review or page.
A private-revision check replaces
the previous synced message until the check and incoming publication finish.
Toolbar layout,
navigation activity and outline collapse preferences remain device-local.
Recovery and the private GitHub sync dialog expose both whole-copy actions.
Compare remains available independently of whole-copy replacement. **Use latest
GitHub copy** saves a full local recovery archive before changing this browser.
**Replace GitHub with this copy** freezes current local memory and saves the actual
displaced GitHub workbook as a separately verified GitHub full backup before
uploading the explicitly selected copy. It does not depend on local saving.
The exact packed upload's Git blob SHA and a fresh matching Contents revision
are required before reporting replacement. A lost network acknowledgement is
reconciled with a new read-only connection, never a repeated write. The already
preserved displaced workbook is not downloaded or decoded again before upload.
Progressing response-body chunks renew the transfer deadline; stalled transfers
still time out without acknowledging local edits.
Pending local operations are not acknowledged; automatic sync stays paused until
deliberate reconnection and local saving can be confirmed. Inside
either dialog, **Replace** reads and verifies the current GitHub revision, then
performs the selected upload or download without a separate read click. The
verified revision must still match; a changed revision or rejected conditional
write stops the operation instead of forcing a retry. Choosing **Replace** again
reads and verifies the current revision again.
Both actions retain saved comparison reviews. Reading does not disconnect or
pause an existing connection. For the exact saved owner/repository/branch/path,
the controls reuse the current tab's token without putting it in an input.
Applying the verified same-destination copy preserves that connection and records
the actual remote revision; automatic sync continues only if it was already
active and confirmation succeeds. Previously paused connections retain their
authorized credentials but require an explicit Save or reconnect to resume.
Other destinations and disconnected imports remain paused until explicitly
connected. Remembering a token still requires the existing trusted-device choice;
recovery never silently enables persistent sign-in.
If the selected GitHub copy is saved locally but refreshing its view fails,
editing and autosave stay paused even after the dialog closes. The saved copy
is not rolled back; the displaced local copy remains in Recovery. Preserve any
unsaved work before reopening the page to load the saved copy. A failure before
the local transaction commits leaves the previous copy editable.
The controls start from the exact saved owner, repository, branch and file path.
Editing the normal connection form does not change that saved destination until
you explicitly connect. Replacement previews show the selected source and its
revision before a separate confirmation; changing it requires reading it again.
New connections and private-workbook opens use the fixed filename
`fnt-data.json`. A device still configured for another filename shows that exact
saved destination and stops ordinary sync rather than silently switching files.
Use **Use fnt-data.json on this device** in Recovery or private sync to read both
the legacy and canonical files. Neither file is assumed to be newest. If the
canonical file exists, **Download GitHub data and replace this browser** uses
the GitHub copy locally; **Upload this browser and replace GitHub data** keeps
this browser's data and replaces GitHub. Previews include Master row counts when
available; neither row count nor a file revision proves which copy is newest.
If it is absent, separately confirm creation from
this browser; adopting the legacy GitHub workbook locally first is a different
choice. Recovery retains the displaced copies, and the legacy file is not
deleted. A changed source, racing canonical creation or uncertain upload requires
a fresh review, not a forced retry. Reading alone never changes the saved
destination, and confirmed choices leave automatic sync paused. Complete this
review on each device; changing one device does not change another device's
local configuration or publish a new app version.
Recovery archives include available local photo originals; reading a GitHub
workbook does not download its separate private-gallery photo originals.
Missing local photo originals do not pause workbook sync or prevent a paused
sync recheck. The save status links to a warning with the unique missing-photo
count and each photo's recorded date, food and source. **Sync without these
photos** is checked by default; unchecking disables **Sync**, and **Pause**
durably pauses sync. Existing workbook conflict decisions still apply.
Photo references and all available originals are retained; missing local bytes
never instruct the private gallery to delete its originals. Damaged available
originals and other integrity or stale-review errors still block unsafe changes.
The storage migration archives full local state and the confirmed legacy copy
before adding a durable intent; pending edits, comparison reviews, Undo and photo
recovery remain intact while the old saved destination is retained. Creation is
a single conditional PUT without an overwrite SHA. A verified transfer readback
and version-checked local finalization must both succeed before the saved path
and ancestry change or captured operations are acknowledged. Remembered
credentials move only within the identical owner/repository/branch; unresolved
comparison review remains pending and automatic sync stays paused.
Unchanged remote revisions with a saved shared base do not download/decompress
the workbook blob or create another full local checkpoint. Older profiles without
a local base record first try to recover their exact last-synced Git blob using
the saved revision SHA. Missing or different-workbook historical copies still
require deliberate comparison; the app never invents a shared ancestor.
An empty pending-change list is not proof that local content matches its shared
revision. Sync checks actual shared content, including unchanged-SHA and comparison
preflight paths; differing copies without verified ancestry are retained for
comparison rather than silently accepting the remote copy.
Read response headers time out after 30 seconds; uploads can use the full
90-second request budget instead of failing after thirty seconds. Each request
and subsequent processing phase gets its own deadline, so local recovery and
packing do not consume a later upload's allowance. Stalled response bodies and
local processing remain bounded; expiry aborts the operation and prevents late
uploads. An uncertain write is not retried by the transport. Transient failures retain the connection,
local edits and uncertain-upload receipts; automatic retries back off from five
seconds to at most one minute. Transfer receipts retain the local input and its
saved sync revision separately from the published merged copy. A proven upload
does not imply that incoming changes were adopted locally: retries preserve
incoming values after a failed adoption, while later deliberate edits after a
successful adoption still sync. Older receipts without that input use verified
saved ancestry or require comparison; they never invent an adopted baseline.
A subsequent confirmed sync clears only its own
stale error. An actual HTTP 401 requests reauthentication and forgets only the
rejected matching credential; permission/rate-limit errors do not erase sign-in.
After entering a new token for a verified replacement at the saved destination,
that authenticated session is retained even if the earlier token was missing.
Explicit sync pauses and unresolved reviews remain paused; selecting a different
destination does not reuse the previous connection.
Copy verification invalidates its captured source only when the trimmed
destination or token actually changes, not for duplicate input events or
equivalent whitespace. Real local changes and moved GitHub revisions still
require fresh verification.
Navigation-only visit journals do not
create remote commits. Accepted incoming changes retain a pre-adoption recovery
copy and rebase local Undo/Redo without undoing other devices' changes.
The incoming workbook, recovery checkpoint, sync ancestry and rebased history
commit together before the app replaces its displayed workbook or formula engine.
Editing pauses during this short local transaction; a rejected transaction keeps
the previous workbook, engine and Undo/Redo intact. A failure to display an already
committed update instead fences editing and autosave, so stale controls cannot
overwrite the accepted workbook. It reports the saved update and does not reload
or navigate automatically; preserve any unsaved work before reopening the page.
An incomplete local save, including pending photo bytes, blocks adoption rather
than marking unsaved data durable. Incoming Ingredient changes preserve manual
Draft/Logged nutrition and queue recalculated choices; that new review metadata
remains pending for sync. Applying comparison selections performs the same review
and keeps its choices with the selected workbook through Undo/Redo and reload.
Incompatible changes preserve both alternatives and
pause uploads for explicit comparison. Opening comparison or finding a conflict
persistently pauses uploads across reloads until a decision is submitted.
Save alone cannot bypass an unresolved review.
**Recovery > Recheck paused sync** explicitly prepares a new merge against the
latest GitHub revision and a verified shared ancestor. Preflight never uploads,
acknowledges pending edits or replaces the workbook. It uses the current saved
workbook, including edits made after the old comparison opened. Reviews with
choices or decision-bearing Undo history cannot be reinterpreted by recheck.
The exact old sources and review remain available read-only under **Recovery >
Preserved paused reviews**; a pre-recheck archive of all available originals (with
an explicit manifest of missing photos) and the newly read
GitHub source are also retained in recovery checkpoints. Missing ancestry,
unsaved photos, storage failures or stale local/connection/review state leave
the original review paused and unchanged.
The complete local archive is saved durably before loading the old sources or
reading and merging GitHub. Preview staging carries only its verified checkpoint
identity, not another in-memory copy of every photo and attachment. The archive
is assembled as immutable Blob parts, encoding one photo at a time rather than
retaining one giant base64 JSON string. Recovery reads both these Blob archives
and existing string checkpoints. Blob archives retain the same formula-template
packing as independent backups, so repeated formulas are not expanded in every
cell. Recheck state/review guards compare structural values without allocating
whole-workbook JSON strings. If planning
or staging fails, this extra full recovery checkpoint remains available; no
partial review or workbook replacement is committed.
The eventual comparison confirmation uses the same incremental full-archive
path, retaining its pre-apply metadata, photo and original-package validation.
Compatible changes require an explicit **Confirm merged workbook and sync**;
real collisions open a fresh review containing only the incompatible choices,
with compatible changes included on both sides. Both use the normal guarded
comparison submission path, including a fresh remote revision check, recovery,
nutrition review and Undo. Closing an unapplied connected review preserves its
sources and choices rather than deleting them.
The compact **Compare** button and linked conflict/status message open the
comparison directly with this device and the exact preserved GitHub revision.
That conflicting revision remains available after reload; newer remote revisions
are loaded only when explicitly requested in comparison.
Exact remote conflict checkpoints are not substituted with the local journal.

Recovery keeps Download independent full backup and Rename workbook on separate
full-width rows. Page settings remain in the spreadsheet controls rather than
being repeated in Recovery.
Request persistent browser storage is available directly in Recovery; its result
is shown there. It reduces eviction risk when granted, but is not a backup.
Dialog close buttons keep their accessible label and Escape shortcut without
opening a tooltip on automatic focus, touch, or hover.

**Recovery > Compare versions for merge conflict**, **Private GitHub sync >
Compare copies**, and the conflict dialog all open the polished visual comparison.
It replaces the old text-list inspector with aligned spreadsheet previews,
affected sheets/tables, change-type filters, individual and bulk choices,
Undo and selection review. **Submit decision**, beside **Review choices** and
at the bottom right of its dialog, opens confirmation with Review choices and
Back to comparison options. Confirming replaces this device's workbook with
the selected data; unchosen differences retain the left copy. Dependency
validation, stale-edit checks and recovery backups must succeed first. Submission
shows its current stage and completed-step progress; only this deliberate
whole-workbook replacement asks you to wait.
Cells containing only formatting, retained calculations or empty saved records
are included when their row or column is added or removed. Structural choices
cannot silently strand those cells outside the selected sheet.
Older saved reviews keep all decisions: newly exposed metadata-only cells follow
an explicitly selected parent deletion unless that cell has an explicit keep
decision. Meaningful contents still require their own compatible choices.
Both source workbooks and the complete pre-apply backup remain in Recovery;
Undo restores the previous workbook. GitHub replacement requires the separate
unchecked confirmation option and a fresh remote SHA check. Local-only submission
pauses automatic sync persistently until an explicit Save or reconnect.
Closing without submitting or successfully changing sources clears the choices.
Load a native full Fnt backup on either side; this does not restore,
save or upload it. **Commits → Latest saved workbook** reads the newest saved
GitHub copy onto either side, never syncing or uploading, including when local
edits are pending. Source dropdowns open immediately, without waiting for an
automatic opening read. Preserved conflict copies still preload. Disconnected
browsers offer **Sync GitHub** inside the dropdown; it opens the existing private
sync dialog in a read-only connection mode. Connecting there verifies private
access and reads copies without uploading the workbook or resuming automatic sync.
Local JSON comparisons still work offline.
Older open website versions do not automatically fetch newer-schema data:
save locally and use **Update website** before loading that copy.
The conflict dialog also offers **Compare versions or a
backup**, initially comparing this device with the received GitHub version.
Cells match by stable identities, not current row/column positions. Values,
formulas, notes, formatting, rows/columns, table definitions, groups, dropdowns
and settings are compared; changed areas have their own navigator and long values
remain readable in the inspector. Scanning yields to the browser. Revision/activity counters are
ignored. There is no common-base three-way merge: differences do not prove both
devices changed the same cell. The tool does not merge or replace either copy;
whole-workbook resolution remains separate and explicit.
New comparisons also group saved Drafts, Get nutrition, Import table, FNT gallery
and toolbar changes by their feature. Previews reuse the feature's existing
panels and toolbar renderer. Draft dates, disclosure sections, converter pages
and saved sheet contexts can be browsed locally, without editing either source.
Gallery previews show saved references and metadata only; they never fetch photo
originals or thumbnails. Text stays selectable, while editing, acquisition,
generation and apply controls inside previews are read-only.
Changes use stable entity IDs and individual fields where identity is unambiguous;
entity additions, removals and ordering remain separate decisions. Apply checks
newly introduced photo, restaurant, Ingredient, nutrition and converter
dependencies. New reviews persist their comparison version with their immutable
sources and choices. Previously saved reviews retain their original coarse
settings choices, stable keys and Undo history; they are not silently migrated.
If a standard legacy `workbook.json` or `personal-workbook.json` destination
returns 404, comparison alone can read the renamed `fnt-data.json` in the same
private repository and branch. It shows the path actually read and preserves
the saved connection, acknowledgment and pending edits. Existing files, custom
destinations and permission failures are not redirected. Ordinary sync still
refuses to recreate a removed file; reconnect explicitly to change its destination.

Comparison sources each have **Commits**: a read-only private GitHub history
picker with sticky Time/Changes/Commit columns and collapsible device-local date
sections. Times include the device's time zone. Changes shows only a recorded
pending-save record count, or a dash if no count was recorded; messages are not substituted
for counts. The count is not a cell diff or an exact UI-action count: autosave can batch rapid
edits into one record, and navigation records can also be included. Picker times
include seconds; uploaded-copy dates retain the `M/D @ time` format.
Earlier history loads on request; reopening fetches fresh history. **Latest saved workbook** fetches the
branch's newest copy when chosen, whereas dated rows retain their fixed commit
versions even if another device saves meanwhile. The content-fitting Commits
trigger shares the region navigator's dropdown rendering and styling.
Commits and Uploads reuse the DD popup, options panel, search field and keyboard
navigation. Their date subheaders reuse Find's `find-sheet-header` presentation,
with the shared dropdown chevron and its padding/alignment. Do not introduce
independent picker search fields, subheader styling or chevrons.
Picker fields use the workbook's shared field rules, including focus styling.
Both pickers have a 380px preferred width, bounded by the viewport, without
normal count/helper paragraphs. Loading and failures remain explicit.
Dialog action footers reuse the shared `.button-row` spacing and button styles;
never place adjacent unwrapped actions or add independent footer styles.
The top-level Sync text button and underlined connection notice open the same
read-only private-sync dialog.
Each source's computer icon selects this device's local workbook, including
pending local edits, without refreshing or reading GitHub. It preserves the
opposite source and resets choices only when replacing the selected source.
Computer and attachment controls share their button and glyph sizing. On narrower
screens, source-picker chevrons disappear before the source cards stack.
Refreshing a tab reopens its comparison and restores locally saved sources,
choices, choice Undo, filters and display preferences. Reviews are stored only in
IndexedDB, separately from workbook data and sync, and are isolated per tab.
Back to workbook or a successful submission clears that tab's review. Reloading
never submits choices, reconnects, or fetches a replacement source automatically;
if workbook content changed while a review was closed by refresh, applying its
older choices is blocked until a new comparison is opened or the computer icon
explicitly selects the current local copy and resets the stale choices.
Selecting a commit loads only that comparison side; it never restores,
uploads, or syncs until a decision is explicitly submitted. Recognized historical
JSON filenames remain readable across the default private-data filename rename;
custom destinations are never guessed or changed. Large historical files use
their immutable blob revisions, not the latest branch contents or download URLs.

**Upload local data to GitHub**, below Upload current full backup in Recovery
and at the top of the conflict dialog, saves a separate, immutable `.json`
comparison snapshot in `fnt-snapshots/<workbook-id>/` beside the configured
sync file. It never replaces that file, acknowledges pending operations, or
resolves conflicts. It uses the existing private, non-Pages data repository and
restricted token. A device name is saved separately in this browser; uploaded
snapshots contain the workbook and its date/device metadata, not credentials
or original Excel attachments. Keep independent full backups for recovery.
Snapshot compression uses the existing workbook worker before connecting.
If an upload acknowledgement is lost, a read-only check of the same unique path
must verify the frozen bytes before success; it never repeats the upload.
Comparison's **Uploads** dropdowns offer uploaded copies for either side, sorted
newest first, with sticky **Date** and **Device** column headers and plain device
names. A fixed **Manage** footer opens the shared dialog listing these copies.
Upload date subheaders are hidden; the flat list retains the Date/Device header.
The manager has per-row checkboxes, header Select all, square shared trash-icon
controls and a **Delete selected (#)** footer action. Bulk deletion runs only after
confirmation, proceeds one file at a time, and stops on a failure with an explicit
partial-result report. Refresh is required before retrying uncertain deletions.
Deleting requires confirmation, verifies the current file SHA, and removes only
that snapshot file from the configured private GitHub branch. It does not change
the synced workbook, local data, or already loaded comparison copies. Git history
can retain deleted files; this does not necessarily reclaim repository storage.
Failed or uncertain deletions require refreshing the list before retrying.
Listing and selecting copies only read GitHub. Snapshot dates do not establish
which divergent workbook is authoritative, and revisions are not global clocks.

### Independent full backups in GitHub

Recovery offers three distinct GitHub actions:
**Upload current full backup to GitHub** creates a native archive from the
current app data; **Upload backup file to GitHub** validates an existing device
file and uploads its exact bytes without importing it or reading/replacing the
current workbook; **Restore a full backup from GitHub** lists saved archives,
validates the selected contents and requires a separate restore confirmation.
Current-data upload has an **Also download to this device** checkbox, off by
default. After verified publication, **Download verified backup** opens a separate
direct download gesture using the same archive bytes and filename.
Starting another upload invalidates the previous prepared download.
Browser download initiation is not
confirmation that the file was saved to disk. Existing independent device and
recovery downloads retain their current capture timestamps and name handling.

GitHub full backups use `device-slug_YY-MM-DD_HH-mm-ss.fnt.json` with the creating
browser's local 24-hour time. The human-readable device name is shared with the
comparison-upload dialog and remembered in this browser; it is not a synced
workbook preference. Existing source files are never renamed or modified; their
original filename remains in the GitHub snapshot metadata.

New full backups include workbook data, settings, pending operations and available
referenced photo originals, not original or supporting Excel file bytes or the
remembered GitHub token. This applies to current-data GitHub uploads, their optional
identical device copy, independent device downloads and new logging-recovery
downloads. Original file identities/names remain as explicit byte-omission metadata
so imported workbook and supporting-source references remain intact. Creating or
restoring these backups never removes an original already saved on the device.
Original-only actions require a separately saved Excel file when its bytes are
unavailable. Internal recovery checkpoints and Excel projection exports retain
their existing available-original policy; saved recovery downloads and selected
backup files are copied unchanged, including any older embedded originals.
Both current-data and existing-file uploads show a warning and an
**Upload without images** checkbox, checked by default. It permits missing photo
originals only: available images and every photo reference are retained. Uncheck
it to require all photo originals before any GitHub request. Upload confirmation
and restore preview identify missing images rather than claiming they were saved;
legacy files without a missing-photo list retain their exact uploaded bytes and
derive the missing references when read. Older backups remain readable and keep
their exact bytes. Missing undeclared original attachments, empty/malformed
unmarked original-byte encoding and damaged images still stop existing-file upload
or GitHub restore. An explicit omission contains no original file bytes; it is not
treated as a corrupt legacy attachment. Included original
attachments must contain nonempty base64-encoded bytes; this is not an XLSX
package-integrity check or an original-file checksum. Photo originals are
checksum-verified, and Git object hashes verify transfer fidelity, not whether
the original XLSX content was already damaged. A confirmed restore saves a
pre-restore recovery archive of available local data (already-missing photos
remain marked as missing), retains pending operation identities and disconnects
sync; listing, previewing and uploading never restore or acknowledge pending
edits.

Uploads reuse the private, non-Pages repository/token controls; they never replace
the live sync file or comparison snapshots. Each upload creates a unique
directory under `fnt-full-backups/` beside the configured sync file, containing
verified 1 MiB Git blob parts and a JSON transport index. These are storage parts,
not individually restorable native archives: select their canonical `.fnt.json`
name in Fnt's GitHub restore picker. Same-second uploads have distinct directories
and do not overwrite each other. Publication uses non-forced branch updates,
up to three refetch/rebase attempts, and exact tree readback. On an uncertain
upload, inspect the backup list before retrying. GitHub history retains uploaded
contents; keep this repository private.

The transfer/index overhead is bounded (1 MiB per object/index; complete tree
responses up to 8 MiB; a 10-minute asynchronous/network upload/read timer).
Oversized indexes are rejected before writes, and truncated listings are rejected
rather than shown as complete. Plain and packed native backups have no new
total-byte cap, but archive parsing, creation and restore still materialize the
backup and retain their existing browser-memory limits. Byte chunking does not
prove that arbitrarily large backups are safe on a phone. The transfer timer does
not cover current-data capture or pre-upload file validation, cannot bound
synchronous parsing/encoding/CPU work, and is not cooperative cancellation.

File-upload/GitHub-read validation also accepts the existing
`fnt-compressed-v1` input wrapper: its `payload` is base64 gzip containing plain
or `fnt-packed-v1` JSON. These GitHub paths reject wrappers exceeding 64 MiB
decoded JSON or containing another compressed wrapper, with a visible error
before upload or restore. Those are newly unsupported existing-input cases, not
a limit on normal packed `.fnt.json` outputs; local restore parsing is unchanged.
Current app backup downloads do not produce that compressed wrapper.

### Visual comparison and private review harness

The deployed comparison uses the same renderer and styles as the reviewed prototype.
It opens full-window within the workbook, with **Back to workbook** returning
without restoring a copy. Authenticated source reads reuse the website's current
private-sync configuration; tokens are not copied into the comparison frame or
its URL. Automatic sync pauses while comparing. Local JSON selection works offline;
the comparison page and its assets are included in the offline shell.

Run `npm run preview:comparison` for the separate, loopback-only review harness.
Its default inputs are invented sample data, not a personal workbook. The build
never publishes personal source JSON or the private review wrapper. `npm run test:comparison` checks the
selection workflow and responsive layout using only invented data.
The review page's **Mobile mode** toggle constrains the comparison to an actual
390 px iframe viewport (or the available width on smaller screens), exercising
the same responsive CSS without reloading or clearing your choices. Toggle it
off to return to full width. This is a prototype-only review control, not a
production feature or touch/virtual-keyboard emulator.
Before Mobile mode, **Tabs / Dropdown** compares two full-interface filter designs.
Tabs is the default: category buttons and a specific-change-type dropdown share
one toolbar. The dropdown sits to the right and wraps below, left-aligned, only when space is
insufficient. Neither filter design has a visible Show label. Filter pickers
fit their longest option, up to 280 px and within the available space.
Dropdown combines categories and their detailed types in one menu, retaining
colored markers and count pills. Switching designs preserves filters, the
selected area/change and choices without reloading sources. The old button/menu
style switches have been replaced; all other controls retain shared DD-picker
styling and the approved category-button appearance.
The inspector scope picker sizes to its longest
option and contracts to the available space on narrower screens.
DD dropdowns use 6 px outer padding and match the grid's cell font size.
Source-detail boxes fit their text rather than reserving a 70 px row; long
details retain their scrolling limit, and the paired grid panes stay aligned.
Source metadata uses two stacked paragraphs, left then right, with each field
on its own line: source, timestamps and available commit.
Source details and Bulk choices use the spreadsheet's outlined collapse
chevron, pointing right when closed and down when open.
Collapsed Source details keeps the same 8 px bottom gap as its expanded contents.
The app and previews share `src/scrollbars.css` through the common controls
stylesheet and load `src/scrollbars.ts` for overlay interaction, retaining the
established scrollbar appearance and explicit hidden-scrollbar cases.
Overlay clipping follows fixed positioning and its containing blocks rather
than underlying panel bounds, including expanded modeless reviews.
The left navigation becomes a horizontal strip at 1099 px, using the sheet-tab
category divider between sheets, with none after the last sheet. The change
list moves below the grids at 850 px. Context and Linked scrolling share the
bottom controls row, aligned left and right. The area picker aligns its text
left and chevron right, with Previous / Next together before it; the redundant
change-list heading is omitted.
Category buttons and area controls match the filter picker's height; the
Previous / Next buttons remain square.
Row locations use L:/R: labels;
scope explanations remain in accessible descriptions/tooltips rather than
an additional visible notice.
The inspector's Apply to picker appears only when its current comparison area
contains distinct changed cells sharing the selected row or column. Multiple
conflict aspects in one cell do not qualify; hiding the picker restores its
single-conflict scope. Attachment icons are 14 px, inside buttons matching
Browse uploads, and the bulk panel clips its content to its rounded border.
All uses the shared navigation count pill. At 850 px and narrower, the fully
stacked workspace fills the page width without side/bottom borders or corner
rounding. The title and source area keep their page padding, and the comparison
section retains its inner padding. Trailing page padding is omitted; the top
spacing and separator remain. The redundant privacy footer is omitted.
On narrow screens, inspector status and Decide later share the first row;
the optional Apply to label and picker share the next row, left-aligned.
The label stays beside the picker and vertically centered at every width.
Change-list buttons grow to fit both text lines instead of shrinking in the scrollable list.
The redundant inspector dependency notice is omitted; structural merge limitations
remain explained in the selection review and documentation.
Area navigation is shown only when the current filters produce multiple areas.
The checked-by-default **First cell** control includes and pins each copy's first
physical column beside the row numbers, independent of Context. Unchecking it
hides those identity columns in both previews without changing choices or data.
Context options are **Context: 1**, **Context: 2** and **Context: 3**.
Stable identities stay aligned if the
first columns differ after a move. Pinned widths contract on narrow screens to
leave room for changed cells; full cell text remains available in tooltips.

Each source card offers **Browse uploads** (read an existing uploaded snapshot)
and an **Attach** icon (open a local JSON file without uploading it). GitHub access
requires a restricted token in this tab only; it is not persisted. Source
changes clear the selection draft only after a successful comparison.

**Bulk choices** is collapsed above the sheet heading. Its options identify
the current table/sheet by name; progress, Undo, Reset and Review choices live
above its collapsible Bulk choices row in the same box. Its options explain exactly what is included:
selected change types in the current table, changes listed beside the current
preview, every difference in the table, every difference on the sheet,
toolbar/other workbook-wide settings, or all differences across both copies.
Row-only and column-only choices are also available in Bulk choices and the
inspector's **Apply to** picker above its Keep buttons. They use stable identities
on the selected sheet, include all cell-conflict types regardless of filters,
and can include conflicts outside the current preview or table. Changes spanning
other rows/columns and whole-table/sheet settings are excluded and require
separate choices. Keep, Decide later and Undo operate on the selected batch.
Table/sheet-wide choices ignore the change-type filters; the selected-change
types option respects them. Counts update with the current target.
The inspector's **Keep** buttons use its selected conflict/row/column scope and
can override earlier bulk choices.
Undo, reset and the review dialog affect only the in-memory draft.
Reloading or switching sources clears it. Structural dependency validation,
merged-workbook generation, saving and uploading are **not implemented**.
Preview columns fit the visible contents of both copies, capped at 160 px.
Selecting a different change reveals its highlighted cells within both grids;
manual scrolling is left alone until another change or preview area is selected.
Controls, dropdowns, navigation icons and dialog surfaces reuse the spreadsheet
UI's shared styles/components rather than maintaining a separate control design.
Action buttons use the spreadsheet's compact white Save-button styling. Sheet
navigation uses the original flat selected style as a shared navigation control,
with rounded black-alpha number pills and labels constrained to the wider sidebar.
The comparison panes stay side-by-side even in mobile mode, while the
source cards and change rail stack. Each grid scrolls independently or in sync.
Source headings and details use neutral
surfaces; amber/purple grid highlights still identify value/structural differences.
Identical displayed/saved values appear once without a label; differently
formatted values keep both labels so the stored value remains clear.
GitHub connection forms prefill `wendyyuanlu`, `fnt-data`, branch `main` and
`fnt-data.json`. For the standard `wendyyuanlu/fnt-data`, `main` destination,
saved `workbook.json` and `personal-workbook.json` paths now suggest
`fnt-data.json` with an explanation. Custom destinations remain unchanged.
All fields remain editable. Opening a form does not rename a repository/file
or redirect active sync; no token is prefilled. Reconnect explicitly to apply
the suggested path; saved connections are not rewritten automatically.

For private local review, set `FNT_COMPARISON_DATA_DIR` to an absolute directory
**outside this repository** containing `left.json`, `right.json` (native Fnt
workbooks/backups/sync files) and `source-meta.json` (display labels). Only those
three files and compiled UI assets are served, under a random access path on
`127.0.0.1`. Never put private inputs in the repository or Pages assets.
Optional `FNT_COMPARISON_PORT` changes port 5188; `FNT_COMPARISON_LOCATION` writes
the current URL to an external local file. The server has no write endpoints.

**Publication is not device sync.** An edited local workbook is never replaced
by a website snapshot. A browser with no private connection is explicitly local-only.
Tokens stay in tab memory by default. **Remember on this trusted device** stores
the token in a separate IndexedDB record bound to the exact repository/branch/path,
never in workbook data, backups, recovery snapshots or Git. It is not encrypted
against someone with browser access or malicious same-origin app code. Use only a
fine-grained token restricted to the private data repository. Disconnect, local
workbook replacement and backup restore forget the saved credential. Authenticated
online startup checks the remote revision immediately; offline startup retains
pending edits and retries on reconnection. Without a remembered credential, the
status asks the user to sign in again. No personal workbook migration or
new destination is authorized by the synthetic integration checks above.
Publication/HTML requests bypass HTTP cache; offline manifest fallback is labeled
and cannot be treated as a verified latest revision. Automatic Page settings
initialization does not make an otherwise untouched testing starter ineligible
for publication updates.

## Excel import and current limits

All ZIP/XML processing happens locally. Imports preserve every original XLSX
byte separately; **Recovery > Download unchanged original XLSX** recovers it.
Edits are saved in Fnt format; the original is never overwritten. Cached formula results
are never passed off as calculated values. Shared formulas expand with proper
copy translation; cached spill followers do not become manual overrides.
Imported behavior/errors and name scopes are not silently repaired.

The compatibility report identifies unsupported calculations/validation sources
and preserved-only features. Print layout, merged-cell presentation, drawings,
conditional formatting, protection, rich text/themes, internal hyperlink
navigation, and some outline/validation/totals metadata remain only in the
original package. Original-file preservation is lossless; the editable grid is
**not** a full-fidelity Excel renderer.

**Recovery > Export Excel projection + embedded Fnt archive** downloads a new XLSX
locally. Its Excel view includes supported cells/formulas, tables, dropdowns,
basic styles and raw number formats, row heights, row/column outlines, comments
and hyperlinks. It omits cached formula results and requests recalculation.
Excel validation sources use named helpers for cross-sheet/table references.
The ZIP also contains an integrity-checked, compressed native backup: workbook
identities and ASTs, exact picker bindings, manual overrides, layout, pending
operations and all preserved original file bytes. Unchanged exports reimport
that native snapshot exactly. The export can include private sheets that are
only in an archived original, even if they were not imported into the grid.

**Keep independent native backups authoritative.** Excel projection is not
lossless original-package write-back: merged layouts, charts, rich text,
conditional formatting, themes, print and totals metadata are not recreated.
Reference-manager identities, archival and recoverable calculation defaults are
preserved in the native archive. Excel-only dropdowns can expose archived rows
retained for legacy formulas; the website filters them from new choices.
Unsupported/nonrectangular layouts or unrepresentable values fail explicitly;
text is not truncated. XML and synthetic projection roundtrips are checked, but
opening/recalculation in Excel is not certified. Other programs can
discard the embedded archive. Recognizable package edits import the edited
projection with new identities, never a stale snapshot; all non-native imports
warn that exact app identities/bindings cannot be restored from Excel alone.
**Recovery > Recover embedded Fnt snapshot** deliberately ignores later external
Excel edits when an intact snapshot remains. Imports/restores disconnect sync,
retain pending journals and atomically store a downloadable full pre-restore
archive. Same-origin recovery is not an independent backup until downloaded.

Other remaining work before migration:

- Comprehensive Excel result parity, including approximate/wildcard lookup edge
  cases, array branching, full-row/column references and unusual reference syntax.
  DATE and date display share Excel's 1900 serial system (including serial 60),
  normalize month/day overflow and reject out-of-range dates. DATEDIF supports
  numeric serial dates with Y/M/D/YM; MD/YD remain explicit unsupported errors
  rather than approximations of Excel's legacy boundary quirks. Locale-dependent
  date-string arguments are not inferred.
- Large-workbook/mobile profiling. Calculations have explicit work/depth limits
  rather than unbounded freezes. Import/backup can use substantial memory.
- Partial-table structural cell shifts and fragmented reference ranges are
  intentionally refused; ordinary body-cell cuts retain record identities. Cross-page touch
  autoscrolling and advanced multi-seed numeric-series inference remain missing;
  explicit range selection and fill down work across pages.
- Automatic nonconflicting content merging, closed-app/background sync,
  and physical-device credential setup. Live synthetic authenticated integration
  passed; current conflict resolution is conservative and user-directed.
- OCR/photo entry and tailored workflows for secondary sheets remain deferred.

Import safety limits: 30 MB compressed, 180 MB expanded, 100,000 rows and
512 columns per sheet. Unsupported date systems are rejected without replacing
the current workbook. No external converter or data upload is used.

## Verification

```powershell
npm test
npx playwright install chromium
npm run test:browser
npm run test:transfers
```

Browser tests build/type-check the app and start/reuse both local servers. They
exercise desktop and 390px mobile editing, rename/move integrity, undo/redo,
record binding/renames, multiline notes without wrapping, backup/restore,
synthetic XLSX shared formulas/scoped validation/spills, and real offline
production reload/edit/reload. Unit tests cover formula references, deletion
tombstones, duplicate semantics, copying, named scopes, cycles, incremental
invalidation, portable archives, atomic storage, stale-tab/quota failures, and
private/CAS/idempotent/conflict sync paths.

The separate transfer suite uses a normal production build and synthetic browser
profiles with fake GitHub transport. Desktop and touch cases inject rejected,
stalled and closing-connection local saving, unreadable Blobs, and a recoverable
native database close. They read downloaded native/XLSX files back from disk and
verify newest unsaved edits, exact selected-file uploads, displaced-remote
preservation, SHA-pinned replacement and remote readback. Photo cases verify that
failed preview decoding and rejected/stalled saving do not gate original or camera
downloads. No real private destination or existing browser profile is used.

For an explicitly authorized synthetic-only live integration check against the
private personal test repository:

```powershell
$env:FNT_LIVE_SYNC = '1'
node scripts\check-live-sync.mjs
```

It uses the personal `wendyyuanlu` gh keyring credential only inside the bounded
test process, verifies private/no-Pages storage before writing, and restricts
uploads to isolated invented workbooks with no original XLSX packages. It removes
only its uniquely named test file afterward; synthetic Git commit history remains.
It never creates a repository, changes accounts, configures the user's saved app,
or uses their workbook. Do not run without explicit storage/test authorization.

An optional read-only local check accepts a private workbook path via
`FNT_REFERENCE` and prints only aggregate compatibility counts:

```powershell
$env:FNT_REFERENCE = 'C:\private\reference.xlsx'
node scripts\check-private-import.mjs
```

It blocks nonlocal network requests, uses a disposable browser context, checks
import/persist/reload/archive roundtrips and bounded calculation samples, then
confirms the original file hash is unchanged. Never add private workbooks,
backups, tokens, or generated personal data to source or test fixtures.

## Master recipe selections

Click a main recipe label to select it immediately. Its existing caret reveals
associated add-ons; selecting add-ons stages the selection until **Apply**.
**Cancel** leaves the saved entry unchanged. New add-ons start at one portion;
saved independent add-on quantities are retained. The picker does not add
individual quantity editors: the existing **Amount** field controls the main
recipe quantity.

Associated recipe nutrition uses identity-bound `RECIPEPORTIONS` calculations
for the selected components, without multiplying the main quantity or dividing
by the recipe yield again. Main-only recipes retain their separate lookup and
Amount calculation. Only mapped nutrition cells are promoted; authored formulas,
recoverable custom calculations, notes and formats remain protected.

Source recipe formulas, including `RECIPECONTENTS`, are not replaced by this
selection. Stable table, row and field identities preserve references through
renames and column moves. Copying an associated entry translates its Food and
Amount references to the copied row rather than retaining the original quantity.

## Meal recipe totals

`RECIPECONTENTS` excludes ingredient rows with an effective hypothetical row tag
from their owning meal's nutrition totals, including tags inherited from nested
organizational groups. Table-scoped tags and explicit real-row exceptions follow
the same rules as the grid. Removing a tag restores that row's contribution;
ingredient values and formulas are not rewritten.
Exclusion starts below the meal being totaled: a hypothetical meal retains its
own scenario nutrition, and an ancestor's tag does not zero a nested recipe's
independently calculated serving.

Ordinary nested ingredients still contribute, while independently portioned
recipes remain separate optional add-ons. Collapsing a group does not change its
totals. Column tags and legacy planned/hypothetical status-only metadata do not
exclude ingredient rows, and authored custom aggregation formulas remain intact.
# Startup validation

Full published workbooks are validated once through the complete backup validator,
including preserved originals and photo metadata, rather than scanning the workbook
again before that validation. Legacy publications retain direct workbook validation.
Base64 archives decode directly into a byte buffer without constructing an
intermediate array containing one entry for every decoded byte.
Photo restoration reuses the decoded buffer without copying its bytes; image
signatures, checksums, metadata and independent recovery remain checked.
Independent recovery applies an already-contiguous batch directly in its durable
transaction, avoiding a second full snapshot round-trip through the pending-batch
store. Gaps still queue and drain in sequence; recovery remains independent.

