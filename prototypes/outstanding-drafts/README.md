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
- **Draft → Outstanding drafts** at the right end of the date bar: all unlogged dates are grouped, with All,
  Ready to log and Needs attention filters, individual selection and Select visible.
- The date is a compact MM/DD button, sharing Logged's date-dropdown presentation.
  No extra scope-tab row or inline calendar glyph. Press Outstanding drafts again
  to return to the selected day; the selected day's controls are disabled during
  the all-dates view.
- Arty's six distinct Log icon candidates appear together in the review tooling.
  Choosing a candidate changes the real per-food action in the preview; none is
  production-approved. All use the existing `toolbarIcon` renderer, 18px glyph,
  shared `.icon-button` and accessible Log label, not a separate icon family.
- Both entry points open the same date/destination review. Cancel changes nothing.
- **Complete oats nutrition** in review tooling simulates filling the stable linked
  Ingredient's missing macros. The older Saturday draft becomes ready without
  conversion or import. The actual Ingredients editor can also edit synthetic macros.
- Complete macros alone are insufficient: one fixture lacks consumed quantity,
  another has a removed destination. Edit the draft or choose its review destination.
- **Simulate soup save error** demonstrates partial success. Successful items leave
  Outstanding; the failed food and its links remain. Clear the scenario and retry
  only failures. **View logged entry** opens the actual Logged pane.
- **Try duplicate log** reuses a completed draft identity; no second receipt is added.
  Reload preserves receipts and duplicate protection. **Reset demo** resets only this
  prototype's invented state.

All logging is a simulation into a dedicated localStorage key
`fnt-outstanding-drafts-review-v1`, on its own loopback origin. No IndexedDB database,
real Master row, token, private profile, GitHub, photo, import or sync operation is used.
The product page's CSP disallows network connections.

## Build and verification

From this worktree:

```powershell
npx vitest run tests\outstanding-drafts-prototype.test.ts
npx tsc --noEmit -p prototypes\outstanding-drafts\tsconfig.json
npx vite build --config prototypes\outstanding-drafts\vite.config.ts
```

Server/browser windows are coordinated directly with PM. The review server has a
user-review lifetime; finite test browsers close separately. Ports 5289 and 5199 are
not touched. Source/assets/history are retained. The borrowed shared Review kit is
the pinned d020fcb generation supplied by Kit, not the old Recovery wrapper.

## Design choices still open

This candidate keeps completed drafts in the selected day with a View logged link, while
excluding them from Outstanding. It retains selection across filters, labels bulk
selection as Select visible, and defaults the reviewed log date to the original
capture date rather than today. Invalid rows are reported without blocking eligible
rows from a simulated partial batch. These are reviewable design choices, not
production decisions. Bob's queued single-item quantity and selective splitting
implementation is deliberately outside this prototype.
