const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/main-Uj4Iqai-.js","assets/github-snapshots-DgorxNYy.js","assets/navigation-ui-BCGu1jrJ.js","assets/main-Bc3DfHYS.css"])))=>i.map(i=>d[i]);
import"./modulepreload-polyfill-B5Qt9EMX.js";import{_ as t}from"./preload-helper-B3yvP535.js";const s=`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fnt - Visual comparison prototype</title><link rel="stylesheet" href="style.css"></head>
<body class="compact-controls" data-control-style="after" data-dropdown-style="dd" data-filter-design="tabs">
<header class="top"><h1>Compare versions</h1></header>
<main>
  <section class="sources" aria-label="Comparison sources">
    <div class="source" id="left-source-card" role="group" aria-label="Left comparison source"><span class="source-description"><b id="left-kind">Left copy</b><small id="left-source">Reading comparison source...</small></span><div class="source-actions"><button id="left-local" class="icon-button" type="button" aria-label="Use this device's local changes" title="Use this device's local changes" disabled></button><button id="left-commits" aria-label="Commits for left comparison">Commits</button><button id="left-github" aria-label="Browse uploaded snapshots for left side">Uploads</button><label class="file-action icon-button" title="Attach a local JSON copy"><input id="left-file" aria-label="Choose local JSON for left side" type="file" accept=".json"></label></div></div>
    <span class="versus">vs</span>
    <div class="source" id="right-source-card" role="group" aria-label="Right comparison source"><span class="source-description"><b id="right-kind">GitHub</b><small id="right-source">Reading comparison source...</small></span><div class="source-actions"><button id="right-local" class="icon-button" type="button" aria-label="Use this device's local changes for right comparison" title="Use this device's local changes for right comparison" disabled></button><button id="right-commits" aria-label="Commits for right comparison">Commits</button><button id="right-github" aria-label="Browse uploaded snapshots for right side">Uploads</button><label class="file-action icon-button" title="Attach a local JSON copy"><input id="right-file" aria-label="Choose local JSON for right side" type="file" accept=".json"></label></div></div>
  </section>
  <p id="source-auth-note" class="notice" role="status" hidden></p>
  <details class="source-details"><summary>Source details</summary>
    <p class="notice" aria-label="Left source details"><span id="left-detail-kind">Left</span><span id="left-source-freshness"></span></p>
    <p class="notice" aria-label="Right source details"><span id="right-detail-kind">Right</span><span id="right-source-freshness"></span><span id="right-source-fetched" hidden></span><span id="right-source-commit" hidden></span></p>
  </details>
  <dialog id="upload-manager" class="dialog-surface" aria-label="Manage uploaded copies">
    <div class="dialog-heading"><h1>Manage uploads</h1><button id="upload-manager-close" class="icon-button" type="button" aria-label="Close upload manager">Close</button></div>
    <p>Delete removes the uploaded file from the current GitHub branch, not your workbook or loaded comparison. Older commits may retain it; deletion does not necessarily reclaim repository storage.</p>
    <div class="upload-manager-list"><table aria-label="Uploaded copies"><thead><tr class="find-sheet-header"><th><input id="upload-select-all" type="checkbox" aria-label="Select all uploaded copies"></th><th>Date</th><th>Device</th><th></th></tr></thead><tbody id="upload-manager-rows"></tbody></table></div>
    <p id="upload-manager-status" role="status"></p>
    <div class="button-row"><button id="upload-manager-refresh" type="button">Refresh uploads</button><button id="upload-delete-selected" type="button" hidden>Delete selected (0)</button></div>
  </dialog>
  <dialog id="upload-delete-confirmation" class="dialog-surface" aria-label="Delete uploaded copy">
    <div class="dialog-heading"><h1>Delete uploaded copy?</h1></div>
    <div id="upload-delete-copy"></div><p>The selected uploaded files will be removed from GitHub. Your workbook and loaded comparison copies stay unchanged.</p>
    <p id="upload-delete-error" role="alert" hidden></p>
    <div class="button-row"><button id="upload-delete-cancel" type="button">Cancel</button><button id="upload-delete" type="button">Delete from GitHub</button></div>
  </dialog>
  <dialog id="choice-review" class="dialog-surface" aria-label="Review selection draft">
    <div class="dialog-heading"><div><p class="eyebrow">SELECTION DRAFT</p><h2>Review your choices</h2></div><button id="review-close" aria-label="Close selection review">Close</button></div>
    <p id="review-summary"></p>
    <p id="apply-note" class="notice">Unchosen differences keep the left copy. Applying validates structural and formula dependencies and saves both sources plus a full pre-apply recovery archive before replacing this device’s workbook.</p>
    <div id="review-groups"></div>
    <div class="button-row review-submit-row"><button id="next-unresolved">Go to next undecided change</button><button id="review-submit" class="primary submit-decision" disabled>Submit decision</button></div>
  </dialog>
  <dialog id="submit-confirmation" class="dialog-surface" aria-label="Confirm comparison decision">
    <div class="dialog-heading"><h1>Submit decision?</h1><button id="submit-back" type="button">Back to comparison</button></div>
    <p id="submit-summary"></p>
    <p>Unchosen differences keep the left copy. Your selections replace this device’s workbook only after validation and recovery backups succeed.</p>
    <label id="apply-sync-label" class="inline" hidden><input id="apply-sync" type="checkbox">Also replace the private GitHub sync workbook: <span id="apply-sync-destination"></span></label>
    <p>Unchecked: GitHub is left unchanged and automatic sync is paused until you explicitly Save or reconnect.</p>
    <p id="apply-error" role="alert" hidden></p>
    <div class="button-row"><button id="submit-review" type="button">Review choices</button><button id="apply-selection" class="primary submit-decision" disabled>Submit decision</button></div>
  </dialog>
  <p id="error" role="alert" hidden></p>
  <div class="workspace" id="workspace" aria-busy="true">
    <aside><div class="aside-heading">AFFECTED SHEETS</div><nav id="navigation" aria-label="Sheets and tables with differences"></nav></aside>
    <section class="comparison">
      <section class="bulk-panel" aria-label="Selection review and bulk choices">
        <span class="selection-progress" role="group" aria-label="Selection progress"><span class="selection-counts"><b id="selection-progress" role="status">No choices yet</b><span class="totals" id="totals" role="status">Reading saved cells...</span></span><span class="selection-actions"><button id="undo-choice" disabled>Undo choice</button><button id="reset-choices" disabled>Reset</button><span class="submit-actions"><button id="review-choices">Review choices</button><button id="submit-decision" class="primary submit-decision" disabled>Submit decision</button></span></span></span>
        <details class="bulk-disclosure">
        <summary><span class="bulk-summary-title">Bulk choices <span id="bulk-summary-target"></span></span></summary>
        <section class="bulk-choice" aria-label="Choose multiple changes">
          <div class="bulk-target"><label>Apply to<select id="choice-scope" aria-label="Selection scope" aria-describedby="choice-target-description"><option value="filtered">Matching change types in this table</option><option value="area">Changes listed in the current preview</option><option value="row">Selected row</option><option value="column">Selected column</option><option value="scope">Every difference in this table</option><option value="sheet">Every difference on this sheet</option><option value="settings">Toolbar and other workbook-wide settings</option><option value="workbook">Every difference in both copies</option></select></label><span id="choice-target-count"></span></div>
          <p id="choice-target-description"></p>
          <div id="bulk-buttons" class="pick-buttons" role="group" aria-label="Bulk source choice"></div>
          <details class="bulk-help"><summary>How bulk choices work</summary><p id="bulk-choice-note">Individual choices can override a bulk choice. Undo reverses the batch.</p><p>Choices remain a draft until you use Apply selected data in Review choices. Unchosen changes keep the left copy. Reloading or changing sources clears unapplied choices.</p></details>
        </section>
      </details>
      </section>
      <div class="scope-heading"><div><p class="eyebrow" id="sheet-name">COMPARING</p><h2 id="scope-name">Reading saved cells...</h2></div></div>
      <div class="filter-toolbar">
        <div class="categories" role="group" aria-label="Difference category"><button data-category="all" aria-pressed="true">All <span id="all-count" class="count">0</span></button><button data-category="value" aria-pressed="false"><i class="swatch amber"></i>Values & formulas <span id="value-count">0</span></button><button data-category="structure" aria-pressed="false"><i class="swatch violet"></i>Structure <span id="structure-count">0</span></button></div>
        <div class="type-filter"><label id="type-label"><select id="change-kind" aria-label="Specific change type"><option value="">All change types</option></select></label><label id="combined-type-label" hidden><select id="change-filter" aria-label="Change category and type" disabled><option data-filter-category="all" value="">All changes</option></select></label></div>
      </div>
      <div class="review-layout">
        <div class="review-main">
          <div class="region-toolbar"><div class="navigator"><button id="previous" class="icon-button" data-action="prev" aria-label="Previous changed area" disabled></button><button id="next" class="icon-button" data-action="next" aria-label="Next changed area" disabled></button><label class="region-label"><select id="region-picker" aria-label="Jump to changed area"></select></label></div></div>
          <section id="inspector" class="inspector" aria-label="Selected change details">
            <header><b id="detail-title">Select a highlighted cell</b><span id="detail-location"></span></header>
            <div class="individual-choice"><span id="individual-status">Undecided</span><label class="context keep-scope">Apply to<select id="keep-scope" aria-label="Inspector choice scope"><option value="difference">Single cell</option><option value="row">Selected row</option><option value="column">Selected column</option></select></label><div id="individual-buttons" class="pick-buttons" role="group" aria-label="Defer inspector choices"></div></div>
            <p id="change-explanation" class="notice" hidden></p>
            <div class="previews detail-pair" id="previews">
              <section class="pane left-pane"><header><b>Your backup</b><div id="keep-left" class="pick-buttons" role="group" aria-label="Keep left source"></div></header><pre id="detail-left" class="source-detail"></pre><div class="pane-range" id="left-range"></div><div class="grid-scroll" id="left-grid" tabindex="0" aria-label="Backup spreadsheet preview"></div></section>
              <section class="pane right-pane"><header><b>GitHub</b><div id="keep-right" class="pick-buttons" role="group" aria-label="Keep right source"></div></header><pre id="detail-right" class="source-detail"></pre><div class="pane-range" id="right-range"></div><div class="grid-scroll" id="right-grid" tabindex="0" aria-label="GitHub spreadsheet preview"></div></section>
            </div>
          </section>
          <p class="grid-hint"><span class="swatch amber"></span> Value / formula <span class="swatch violet"></span> Structure <span class="ghost-key">///</span> Not in this copy / table <span class="muted">Same stable row and column identities are aligned, even after moves.</span></p>
          <div class="view-options"><label class="context"><select id="context" aria-label="Surrounding context"><option value="1">Context: 1</option><option value="2" selected>Context: 2</option><option value="3">Context: 3</option></select></label><label class="linked first-cell-option"><input id="first-cell" type="checkbox" checked>First cell</label><label class="linked"><input id="linked" type="checkbox" checked>Linked scrolling</label></div>
        </div>
        <section class="decision-rail" aria-label="Comparison choices and change list">
          <div class="area-changes" role="group" aria-label="Changes in this area">
            <div id="change-list" class="change-list"></div>
          </div>
        </section>
      </div>
    </section>
  </div>
</main>
<script type="module" src="./main.ts"><\/script>
</body></html>
`,i=new DOMParser().parseFromString(s,"text/html").body;i.querySelectorAll("script").forEach(e=>e.remove());for(const e of i.attributes)document.body.setAttribute(e.name,e.value);document.body.dataset.production="true";document.body.replaceChildren(...i.childNodes);t(()=>import("./main-Uj4Iqai-.js"),__vite__mapDeps([0,1,2,3])).then(()=>{var e,a;(a=(e=navigator.serviceWorker)==null?void 0:e.controller)==null||a.postMessage({type:"fnt-shell-loaded",file:import.meta.url})}).catch(e=>{const a=document.querySelector("#error");a.hidden=!1,a.textContent=`Comparison could not be opened. Your workbook is unchanged. ${String(e)}`,document.body.dataset.loading="false"});
