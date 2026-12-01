# Outstanding drafts — local review only

This prototype mounts the **actual frozen Meal log, Draft and Ingredients components**.
It adds no fourth main panel tab and changes no production application source.

The pane reference is Bob's undeployed Raw/Notes4 snapshot, not an accepted complete
application release. `source-provenance.json` binds every copied dependency.
The host header and spreadsheet-shell markup come from `src/app.ts` at deployed
revision `1d8706e364ae267d62d4acdc2ba50390776f51ac`: the real save-state/Save/Recovery
header, not a new brand/title/demo header. The shell's unrelated spreadsheet and
Recovery actions are disabled in this review; it is not the complete live app.
The invented Master context is read-only. No production auth/sync controller runs.

## Try it

Open the shared review route printed by the isolated preview server. Review tooling
owns Mobile/Desktop, Phone mockup, Touch interactions, width, zoom and Fit controls;
these do not appear in the proposed product UI.

- **Draft:** the Log icon sits directly beside Paste on each food.
- **Draft → Outstanding** at the right end of the date bar: all unlogged dates are grouped.
  Dates use Compare's native details/summary chevron headers and shared
  `prototypes/comparison/disclosure.css`, not separate H2 styling.
  Collapse/expand retains food selection and is remembered while changing filters.
  Header content starts at the same left edge as Select all and the food checkboxes.
  One compact row contains selection on the left and the All/Ready to log/Needs attention dropdown on the right.
  **Ready to log** is the default filter.
  The filter uses the existing `mountSelectDropdown` DD picker, shared options,
  keyboard handling and SVG caret, not a platform-native select popup.
  Its choice-only input uses the same shared input/caret control as Draft Ingredient.
- The date is a compact MM/DD button, sharing Logged's date-dropdown presentation.
  No extra scope-tab row or inline calendar glyph. Press Outstanding again
  to return to the selected day; the selected day's controls are disabled during
  the all-dates view.
- The active Log icon is the exact user-approved **Log in table** artwork,
  approval `2ab74704-e024-4278-9549-7f32a0f9de03`, SVG SHA256
  `b5fd9acc7dc98acfd7ee96a0b79f6e3f8831ebcf37df07605c104052b2b6311f`.
  The earlier five alternatives remain in review tooling, not production.
  Choosing a candidate changes the real per-food action in the preview.
  All use the existing `toolbarIcon` renderer, 18px glyph,
  shared `.icon-button` and accessible Log label, not a separate icon family.
- Outstanding mounts the actual native Draft component for each date, with a compact
  presentation for already-linked Ingredients: checkbox/name, then nutrition metadata,
  native Grams/Amount/Unit fields, and Log(left)/Delete(right). Everything below the
  heading aligns with the Ingredient name; Select all aligns with item checkboxes.
  The name and metadata reuse Compare's actual `source-description` structure
  (`b` + `small`) and `src/page-ui.css`, including its 3px gap and typography.
  The gap is not inflated by the broad touch-input minimum height on checkboxes.
  Each checkbox centers on its food-name row, including wrapped names, not the
  combined name-and-metadata block.
  Metadata uses interpuncts, for example `140 cal · 30S · Missing protein, fat, carbs, sugar.`
  Its dedicated read-only line is independent of native validation messages, so
  the native editor's animation-frame refresh cannot erase it after inline editing.
  (`P` protein, `F` fat, `C` carbs, `Su` sugar, `S` sodium in mg; accessible names spell them out).
  Restaurant/Ingredient pickers, macros, Raw/Notes,
  copy/paste and mode controls are hidden here, not duplicated into a new editor.
  Stable source links remain intact. The full selected-day Draft editor is unchanged.
  Quantity editing is inline; there is no separate Edit draft dialog.
  Scoped edits and deletions preserve other drafts and their original order.
- The shared Meal log footer replaces + Food with **Add to Master** for the selected
  Outstanding rows. The redundant Review logging button is removed.
- Both entry points immediately add to Master; there is no confirmation/date-review
  dialog or destination picker. Each draft keeps its capture date.
  Simulated entries join that date's existing summary
  group when enabled; an ungrouped day stays ungrouped. Invented Nov 29/30 have summary
  groups and Nov 28 does not. The inline receipt retains a View logged entry shortcut.
- **Complete oats nutrition** in review tooling simulates filling the stable linked
  Ingredient's missing macros. The older Saturday draft becomes ready without
  conversion or import. The actual Ingredients editor can also edit synthetic macros.
- Complete macros alone are insufficient: one fixture lacks consumed quantity.
  Its native inline quantity fields make it ready. A stale per-draft destination
  no longer blocks logging into the current Master table.
- **Simulate soup save error** demonstrates partial success. Successful items leave
  Outstanding; the failed food, its links and selection remain, with its error shown
  inline. Clear the scenario and use Add to Master again to retry only failures.
  **View logged entry** opens the actual Logged pane.
- **Try duplicate log** reuses a completed draft identity; no second receipt is added.
  Reload preserves receipts and duplicate protection. **Reset demo** resets only this
  prototype's invented state.

All logging is a simulation into a dedicated localStorage key
`fnt-outstanding-drafts-review-v1`, on its own loopback origin. No IndexedDB database,
real user Master row, token, private profile, GitHub, photo, import or sync operation is used.
The invented Master preview is updated, including its synthetic summary-group members.
The product page's CSP disallows network connections.

The shared input-based dropdown provider and wrapper CSS include Kit's bounded
`1013f8a8462593985ffc267341656562109b2e73` update and its
`21b61a617a5fb72a93368ce2f9fdca4c671878e8` composition-key guard. The Ingredient picker preserves
this prototype's newer scope checks and filtering rather than replacing Draft with
Kit's older module. Restaurant remains editable; choice-only fields remain read-only.
These deltas extend the original frozen-source provenance, not its historical hashes.

## Build and verification

From this worktree:

```powershell
npx vitest run tests\outstanding-drafts-prototype.test.ts
npx tsc --noEmit -p prototypes\outstanding-drafts\tsconfig.json
node --input-type=module -e "import {build} from 'vite';await build({configFile:'prototypes\\outstanding-drafts\\vite.config.ts',configLoader:'native',build:{emptyOutDir:false}});"
```

Server/browser windows are coordinated directly with PM. The review server has a
user-review lifetime; finite test browsers close separately. Ports 5289 and 5199 are
not touched. The nonemptying build also preserves other prototypes temporarily hosted
by the existing review server. Source/assets/history are retained. The borrowed shared Review kit is
the pinned d020fcb generation supplied by Kit, not the old Recovery wrapper.

## Design choices still open

This candidate keeps completed drafts in the selected day with a View logged link, while
excluding them from Outstanding. It retains selection across filters; Select all
selects only filtered foods, including collapsed date groups. Logging uses the original
capture date rather than today. Invalid rows are reported without blocking eligible
rows from a simulated partial batch. These are reviewable design choices, not
production decisions. Bob's production single-item quantity and selective splitting
implementation remains separate; this review only exposes the native fields locally.
