# Review UI kit 1.0.0

Development-only browser ESM. Do not import this directory from production entrypoints or copy its renderer into consumer pages. Serve the canonical `index.js` and `review-ui.css` at `/review-ui/`; TypeScript consumers resolve `index.d.ts`. Include the existing `src/ui-controls.css` (which imports `scrollbars.css`) and `src/dialog.css` as the consumer's foundation. There is no package installation or build step.

## Timeline consumer

```js
import { mountTimeline } from '/review-ui/index.js';

const live = globalThis.fntReviewLive; // Optional, supplied by the serving owner.
const controller = mountTimeline(document.querySelector('#app'), {
  title: 'Feature implementation timeline',
  sourceUrl: 'feature-log.json',
  preferencesKey: 'feature.timeline.preferences.v1',
  refreshMs: live ? 0 : 5000,
  initialState: live?.initialState()?.controller,
  imageUrl(image) {
    if (!/^evidence\/[a-zA-Z0-9._-]+\.png$/.test(image.file)) throw Error('Invalid evidence path');
    return image.file;
  },
});
await controller.ready;
if (live) await live.register(controller);
```

Mount in the existing shared `#app` field scope (or within a real shared dialog), not a parallel field-style facsimile. A standalone viewer can use `<div id="app"></div>`.

Provide JSON with `context` and chronological `entries`:

```json
{
  "context": "Published-to-candidate review; not a deployment claim.",
  "entries": [{
    "id": "stable-change-id",
    "title": "Descriptive implementation change",
    "panel": "Actual panel",
    "tab": "Actual tab",
    "occurredAt": null,
    "timeBasis": "Original time has not been recovered.",
    "stage": "Local candidate",
    "changes": ["What actually changed."],
    "visualChange": true,
    "visualGap": "A verified historical Before is unavailable.",
    "gaps": ["Do not substitute the final state for historical evidence."]
  }]
}
```

`visuals` accepts standalone `{file, alt, caption, capturedAt, width?, height?}` images or `{before?, after?, beforeLabel?, afterLabel?, caption}` comparisons. Images may carry additional evidence metadata. Preserve original timestamps, stage, SHA256, capture time, dimensions, viewport, DPR, zoom, operation and fixture provenance; the renderer never writes content or PNGs. Supply actual dimensions when known, or use `imageSize(image)` to resolve them from an immutable manifest. Missing comparison sides remain explicit. `visualChange` is independent of image presence.

Screenshots are keyboard-accessible buttons that open the original image in a full-window, translucent-black overlay. Its explicit fullscreen `.dialog-surface` variant uses shared shell tokens with zero outer gutter and 4px inner padding, rather than a centered dialog. Fit uses the available image stage without upscaling; the Zoom percentage accepts positive numbers with an optional `%`, and 100% displays one image pixel per CSS pixel. Larger images scroll in the overlay, not the log. Manual zoom is retained between Before/After and resets to Fit when opening another table; Fit tracks viewport changes. Close (the canonical X glyph when an icon adapter is supplied) or Escape closes it and restores focus without moving the reader. Left/Right and Before/After controls switch only within that same comparison table, stopping at its ends; arrow keys in the zoom field retain their normal editing behavior. Missing sides and standalone images never navigate into another proof or log entry. The viewer stays open across feed refreshes and is cleaned up on controller destruction. Pass the consumer's canonical `toolbarIcon` as `icon` for its close/previous/next glyphs; ordinary accessible text controls remain available without that adapter, never a text-X icon substitute. No alternate SVG family or image copies are bundled.

Use `scopeLabel` for a non-panel breadcrumb, `links` for evidence, and `captureEvidenceNote` for the consumer's manifest locations. Feature-specific read-only embeds belong in `renderComponent`, not in the kit. Do not put converter operations or workbook logic in this module.

## Preferences and live updates

Fnt retains **`fnt.timeline.preferences.v1`**, including its existing version-1 fields. The only newly optional saved field is `cell-bg`, defaulting to the recovered reference's `#f6f8fa`. Explicit false toggles and hidden stroke are preserved; unknown saved fields survive writes. Visual-only and styling controls default off. Invalid drafts never overwrite valid saved fields. Storage errors are visible. Reader position uses a separate `<preferencesKey>.reader.v1` record.

Different ports/profiles **do not share browser storage**. Give each consumer its own explicit key; shared code is not cross-origin preference synchronization.

`captureState()` includes the reader anchor/offset, expanded evidence details, preferences and unsaved form drafts. `destroy()` removes observers/listeners/polling while leaving the DOM for replacement. Remount with `initialState`; partial state is supported, including a reader-only legacy migration without replacing stored preferences. A migration adapter must map its legacy anchor, offset, scroll position and saved hash before mounting so the controller does not replay a conflicting deep link. `ready` resolves to load success; `isReady()` guards failed initial loads. Failed refreshes report errors and preserve already loaded entries.

The serving owner's external `/review-live.js` bootstrap owns code/CSS revision detection and same-tab document refresh, including focus and legacy DOM-state migration. It injects before adapters and exposes `fntReviewLive.initialState()` / `register(controller)`. Set `refreshMs:0` under that bootstrap. Fingerprint **both canonical files**, the adapter/HTML, bootstrap and shared foundation. Do not create another live-update loop. New content calls `controller.refresh()`; a code update restores `initialState().controller`.

Incremental updates preserve the visible anchor/offset, including at the bottom; they do not follow new entries automatically. Media added to an existing entry appears on the same refresh and preserves the reader after decoding. The existing owner poll must also call `refresh()` when `needsRefresh()` is true: unchanged JSON then retries only currently failed same-origin image nodes, with a cache-busting request parameter, without rebuilding articles or adding another timer. User navigation cancels pending reader corrections. Wrapper controllers must forward `needsRefresh()`.

## Device consumer

```ts
import { mountDevicePreview } from '/review-ui/index.js';
import { toolbarIcon } from '../../src/icons';

const root = document.getElementById('app');
if (!root) throw Error('Missing shared review mount');
const review = mountDevicePreview(root, {
  mobileUrl: './feature-mobile.html',
  desktopUrl: './feature-desktop.html',
  defaultWidth: 412,
  icon: toolbarIcon,
  configureFrame(frame, touch) {
    // Keep the existing consumer's feature-specific touch bridge here.
  },
  disposeFrame() {
    // Abort the consumer's existing iframe listeners.
  },
});
```

The shared wrapper owns phone/desktop framing, width, zoom, Fit, 100%, Reset and Contract. URLs and touch behavior stay in the adapter. Custom width survives Desktop-to-Mobile; Reset returns to the supplied default. 100% scrolls only the **outer stage** to its bottom, not the iframe document. Icons use the consumer's actual `toolbarIcon`; no alternate icon family is bundled. Every toolbar button reuses `.icon-button`.

Screenshot **display** in the log shrinks only when available width requires it, never upscales. Overlay zoom is an explicit viewing choice and never modifies the images. This does not change capture policy: new actual-app screenshots remain viewport-only, 770 CSS pixels tall, matching width/zoom/DPR; historical originals remain unchanged.

## Normal-site preview

`site-preview.js` exports `mountSitePreview(root, options)`, reusing the device controller and the existing preview adapter's mouse-to-touch bridge. Pass `toolbarIcon`, explicit same-origin `mobileUrl`/`desktopUrl`, and `status` strings for `sourceBuild`, `dataMode`, `backupStatus` and `deploymentStatus`. Missing identities are errors; unknown owner status must be stated explicitly. No synthetic URL or production/data identity is inferred.

The bridge pans noninteractive surfaces only. Native inputs, textareas, links, buttons, editable content and ARIA controls retain their original mouse gestures; it does not synthesize touch or scroll their ancestors. No physical-device/workflow equivalence is implied.

Serve the preview **document** at the normal application's origin, even when its canonical shared module comes from a separately served review origin with narrowly scoped CORS. Relative iframe URLs resolve against the preview document, not the shared module. Opening the normal application does not copy, reset or adopt another origin/profile's data. An empty profile may still receive the owner's configured starter; that is not proof of the user's saved data.

## Canonical review hub

`hub.js` exports `mountReviewHub(root, { registryUrl, pollMs? })`. It consumes the PM-owned schema-1 registry directly; it does not create another master or discover endpoints. Serve `prototypes/reviews/index.html` at `/review/`, the canonical registry at `/review/registry.json`, and the shared modules/foundation at `/review-ui/`. The explicitly configured backup `statusUrl`, when present, is resolved against the registry URL and must share its origin. Missing/failed backup status remains visible alongside the registry's backup state, never as a successful backup.

Registry and backup reads reject redirects before following them. The normal-site entry reads that same canonical registry once when opened, validates the selected app origin, and labels its source identity with the registry revision; it does not reload the workbook to follow metadata changes.

Hub details distinguishes the worker's active phase, overdue and local-only flags from its historical successful checkpoint. It shows the checkpoint's `backedUpThrough.registryRevision`, commit and coverage scope separately from the current registry revision. A past successful backup never implies coverage of the latest pages or that a background worker is running.

Load the canonical `hub.css` in addition to the unchanged timeline foundation stylesheet. The provided hub entry uses the serving owner's narrow `/review/hub.css` alias (an exact copy of `tests/browser/review-ui/hub.css` in its allowlisted hub assets). This keeps timeline/device CSS and legacy revision fingerprints unchanged.

The primary content is one table: Page (short name and purpose), Website, Latest localhost, Agent and More details. Optional canonical entry `presentation` strings (`name`, `purpose`, `agent`) provide concise labels; missing names/agents fall back to the existing title/owner, and a missing purpose stays explicit. There is no separate presentation registry. Website links come only from `website.url`; absent websites say Not deployed, never link to backup/source repositories.

Each row retains artifact/build/data/deployment/backup metadata and owner notes in a real three-line text clamp, with an accessible More details/Less details button. Hub-wide status and requests are in a secondary Hub details disclosure. Narrow layouts keep a keyboard-scrollable table and sticky Page column, using the existing shared scrollbars and buttons. Registry metadata is text; links accept only HTTP(S) without credentials. Refreshes retain the reader, focused link/details button, expanded rows and horizontal scroll; unchanged data leaves nodes intact. `ready`, `refresh()`, `isReady()`, `needsRefresh()`, `captureState()` and `destroy()` support owner integration. Remount with `initialState` to retain this state. Polling defaults to 10 seconds; use `pollMs: 0` under the existing owner bootstrap, as the provided entry does. The owner tracks metadata changes and calls `refresh()` or retries when `needsRefresh()` is true.

## Validation

Run `node scripts/check-review-ui.mjs`. It uses disposable synthetic browser/profile fixtures. A real-log pass additionally accepts the owning log's files directory and staged adapter directory as arguments; it reads them without modifying history or image bytes. Actual app/capture windows and live consumer promotion remain coordinated with their owners.
