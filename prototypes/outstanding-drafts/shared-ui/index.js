export const version = '1.0.0';

const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const zoomPercentage = input => {
  const text = input.value.trim(), value = Number(text.replace(/%$/, ''));
  if (!/^\d+(?:\.\d+)?%?$/.test(text) || !Number.isFinite(value) || value <= 0) {
    input.setCustomValidity('Enter a positive zoom percentage, such as 100%.');
    input.reportValidity(); return;
  }
  input.setCustomValidity('');
  return value;
};
const fields = [
  ['shadow-color', 'Color', 'color', '#000000'],
  ['shadow-opacity', 'Opacity (%)', 'number', '20', 0, 100, 1],
  ['shadow-x', 'X (px)', 'number', '0', -120, 120, .5],
  ['shadow-y', 'Y (px)', 'number', '4', -120, 120, .5],
  ['shadow-blur', 'Blur (px)', 'number', '16', 0, 100, .5],
  ['shadow-spread', 'Spread (px)', 'number', '0', -50, 100, .5],
  ['stroke-color', 'Color', 'color', '#153e36'],
  ['stroke-opacity', 'Opacity (%)', 'number', '35', 0, 100, 1],
  ['stroke-width', 'Width (px)', 'number', '1', 0, 20, .5],
  ['stroke-visible', 'Visible', 'checkbox', true],
  ['cell-bg', 'Cell bg', 'color', '#f6f8fa'],
];

export function mountTimeline(root, options) {
  if (!root.closest('#app,dialog,.cell-dropdown')) throw Error('Mount the review inside the shared #app control scope');
  const lifetime = new AbortController(), { signal } = lifetime;
  const on = (target, type, listener, extra = {}) => target.addEventListener(type, listener, { ...extra, signal });
  root.classList.add('review-timeline');
  root.innerHTML = `
    <header class="review-header"><h1></h1><div class="header-actions">
      <label class="visual-toggle"><input id="visual-only" type="checkbox" role="switch">Visual changes only</label>
      <label class="visual-toggle"><input id="effects-toggle" type="checkbox" role="switch" aria-controls="screenshot-previewer">Screenshot styling</label>
      <a href="#latest" id="latest-top">Latest entry</a>
    </div></header>
    <div class="review-layout"><aside aria-label="Timeline navigation">
      <div class="jump-ends"><a href="#oldest" id="oldest">Oldest</a><a href="#latest" id="latest">Latest</a></div>
      <div class="sidebar-body"><label class="scrub-label"><input id="scrub" type="range" min="0" max="1000" value="0" aria-label="Scrub the full implementation timeline"></label>
      <nav id="index" aria-label="Jump to an implementation update"></nav></div><output id="current" for="scrub"></output>
    </aside><main id="feed" aria-label="Continuous implementation log" tabindex="0">
      <div class="notice" id="context"></div><div id="entries"></div><p id="state" role="status">Loading the persistent log...</p>
    </main></div>
    <section id="screenshot-previewer" role="region" aria-label="Screenshot styling" hidden>
      <form class="effect-controls" id="effect-controls"><p id="effect-status" role="status"></p></form>
    </section>`;
  const $ = selector => root.querySelector(selector);
  $('.review-header h1').textContent = options.title ?? 'Implementation timeline';
  const feed = $('#feed'), entries = $('#entries'), index = $('#index'), scrub = $('#scrub');
  const visualOnly = $('#visual-only'), effectsToggle = $('#effects-toggle'), form = $('#effect-controls');
  const screenshotGroups = new WeakMap();
  const lightbox = element('dialog', undefined, 'dialog-surface review-lightbox');
  lightbox.setAttribute('aria-label', 'Screenshot viewer');
  const lightboxHeading = element('div', undefined, 'dialog-heading');
  const closeImage = element('button', 'Close', 'icon-button close review-text-button');
  closeImage.type = 'button'; closeImage.setAttribute('aria-label', 'Close screenshot');
  if (options.icon) { closeImage.innerHTML = options.icon('close'); closeImage.classList.remove('review-text-button'); }
  lightboxHeading.append(element('h1', 'Screenshot'), closeImage);
  const imageNavigation = element('div', undefined, 'review-lightbox-navigation');
  const beforeImage = element('button', 'Before', 'icon-button review-text-button');
  const afterImage = element('button', 'After', 'icon-button review-text-button');
  for (const [button, name] of [[beforeImage, 'previous'], [afterImage, 'next']]) {
    button.type = 'button';
    if (options.icon) {
      const label = element('span', button.textContent);
      button.innerHTML = options.icon(name); button.append(label);
    }
  }
  const imageLabel = element('output');
  imageLabel.setAttribute('aria-live', 'polite');
  imageNavigation.append(beforeImage, imageLabel, afterImage);
  const imageZoomControls = element('div', undefined, 'review-lightbox-zoom');
  const imageZoomLabel = element('label', 'Zoom');
  const imageZoom = element('input');
  imageZoom.type = 'text'; imageZoom.inputMode = 'decimal';
  imageZoom.setAttribute('aria-label', 'Screenshot zoom percent');
  imageZoomLabel.append(imageZoom);
  const fitImage = element('button', 'Fit', 'icon-button review-text-button');
  const actualImage = element('button', '100%', 'icon-button review-text-button');
  fitImage.type = actualImage.type = 'button';
  imageZoomControls.append(imageZoomLabel, fitImage, actualImage);
  lightboxHeading.insertBefore(imageNavigation, closeImage);
  lightboxHeading.insertBefore(imageZoomControls, closeImage);
  const imageStage = element('div', undefined, 'review-lightbox-stage');
  const imageViewport = element('div', undefined, 'review-lightbox-viewport');
  imageStage.append(imageViewport);
  const imageCaption = element('p', undefined, 'review-lightbox-caption');
  const imageError = element('p', undefined, 'review-lightbox-error');
  imageError.setAttribute('role', 'alert'); imageError.hidden = true;
  lightbox.append(lightboxHeading, imageStage, imageCaption, imageError);
  root.append(lightbox);
  let openImages, imageIndex = 0, imageOpener, manualImageZoom;
  function layoutImage(center = false) {
    const image = imageViewport.firstChild;
    if (!lightbox.open || !image?.naturalWidth || !imageStage.clientWidth || !imageStage.clientHeight) return;
    const scale = manualImageZoom === undefined ?
      Math.min(1, imageStage.clientWidth / image.naturalWidth, imageStage.clientHeight / image.naturalHeight) :
      manualImageZoom / 100;
    image.style.width = image.naturalWidth * scale + 'px';
    image.style.height = image.naturalHeight * scale + 'px';
    image.hidden = false;
    imageZoom.disabled = fitImage.disabled = actualImage.disabled = false;
    if (document.activeElement !== imageZoom) imageZoom.value = `${manualImageZoom ?? Math.round(scale * 100)}%`;
    fitImage.setAttribute('aria-pressed', String(manualImageZoom === undefined));
    actualImage.setAttribute('aria-pressed', String(manualImageZoom === 100));
    if (center) {
      imageStage.scrollLeft = (imageStage.scrollWidth - imageStage.clientWidth) / 2;
      imageStage.scrollTop = (imageStage.scrollHeight - imageStage.clientHeight) / 2;
    }
  }
  const imageSize = new ResizeObserver(() => layoutImage());
  imageSize.observe(imageStage);
  function updateImageZoom() {
    const value = zoomPercentage(imageZoom), image = imageViewport.firstChild;
    if (value === undefined) return;
    if (image && (!Number.isFinite(image.naturalWidth * value / 100) || !Number.isFinite(image.naturalHeight * value / 100))) {
      imageZoom.setCustomValidity('This zoom is too large for the screenshot. Enter a smaller percentage.');
      imageZoom.reportValidity(); return;
    }
    manualImageZoom = value; imageZoom.value = value + '%'; layoutImage(true);
  }
  function showImage(next) {
    const focused = document.activeElement;
    imageIndex = Math.max(0, Math.min(next, openImages.images.length - 1));
    const selected = openImages.images[imageIndex], image = element('img', undefined, 'review-lightbox-image');
    image.alt = selected.image.alt || selected.label;
    imageLabel.textContent = selected.label;
    imageCaption.textContent = openImages.caption ?? '';
    imageCaption.hidden = !imageCaption.textContent;
    beforeImage.disabled = imageIndex === 0;
    afterImage.disabled = imageIndex === openImages.images.length - 1;
    if (lightbox.open && (focused === beforeImage && beforeImage.disabled || focused === afterImage && afterImage.disabled)) closeImage.focus({ preventScroll: true });
    imageNavigation.hidden = openImages.images.length === 1;
    lightbox.querySelector('h1').textContent = imageNavigation.hidden ? selected.label : 'Screenshot';
    imageError.hidden = true; imageError.textContent = '';
    imageZoom.disabled = fitImage.disabled = actualImage.disabled = true;
    image.hidden = true;
    image.addEventListener('load', () => {
      if (imageViewport.firstChild === image) layoutImage(true);
    }, { once: true });
    image.addEventListener('error', () => {
      if (lightbox.open && imageViewport.firstChild === image) {
        imageError.textContent = `Screenshot could not be loaded: ${selected.image.dataset.source}`;
        imageError.hidden = false;
      }
    }, { once: true });
    imageViewport.replaceChildren(image);
    image.src = selected.image.currentSrc || selected.image.src;
  }
  function openImage(frame) {
    const group = screenshotGroups.get(frame);
    if (!group) return;
    openImages = group; imageOpener = frame; manualImageZoom = undefined;
    imageZoom.setCustomValidity('');
    showImage(group.images.findIndex(item => item.frame === frame));
    lightbox.showModal(); layoutImage(); closeImage.focus({ preventScroll: true });
  }
  on(entries, 'click', event => {
    const frame = event.target.closest('.effect-image-frame');
    if (frame && entries.contains(frame)) openImage(frame);
  });
  on(closeImage, 'click', () => lightbox.close());
  on(beforeImage, 'click', () => showImage(imageIndex - 1));
  on(afterImage, 'click', () => showImage(imageIndex + 1));
  on(imageZoom, 'input', () => imageZoom.setCustomValidity(''));
  on(imageZoom, 'change', updateImageZoom);
  on(imageZoom, 'keydown', event => {
    if (event.key === 'Enter') { event.preventDefault(); updateImageZoom(); }
  });
  on(fitImage, 'click', () => {
    manualImageZoom = undefined; imageZoom.setCustomValidity(''); imageZoom.blur(); layoutImage(true);
  });
  on(actualImage, 'click', () => {
    imageZoom.value = '100%'; updateImageZoom(); imageZoom.blur();
  });
  on(lightbox, 'keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest('input,textarea,select,[contenteditable=true]')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showImage(imageIndex + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  on(lightbox, 'close', () => {
    const opener = imageOpener;
    openImages = imageOpener = undefined;
    imageViewport.replaceChildren();
    if (!disposed) (opener?.isConnected ? opener : feed).focus({ preventScroll: true });
  });
  for (const [heading, definitions] of [['Drop shadow', fields.slice(0, 6)], ['Outside stroke', fields.slice(6, 10)], ['Screenshot', fields.slice(10)]]) {
    const group = element('fieldset'), legend = element('legend', heading);
    group.append(legend);
    for (const [id, label, type, value, min, max, step] of definitions) {
      const wrapper = element('label', label), input = element('input');
      input.id = id; input.type = type;
      if (type === 'checkbox') input.defaultChecked = value;
      else input.defaultValue = value;
      if (type === 'number') { input.min = min; input.max = max; input.step = step; input.required = true; }
      wrapper.append(input); group.append(wrapper);
    }
    form.insertBefore(group, $('#effect-status'));
  }
  const inputs = [...form.querySelectorAll('input')], rows = new Map(), navLinks = new Map(), missing = new Set(), retrying = new Map();
  const key = options.preferencesKey, readerKey = key + '.reader.v1';
  const short = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
  const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  const day = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  const stamp = value => value ? short.format(new Date(value)) : 'Original time not yet recovered';
  let active, payload = '', loading = false, refreshError = '', preferenceError = '', readerError = '';
  let extraFields = {}, extraPreferences = {}, lastValidFields, pendingReader = options.initialState?.reader, disposed = false;
  let scrollFrame, readerTimer;
  const status = () => { $('#state').textContent = [refreshError, preferenceError, readerError, ...[...new Set([...missing].map(image => image.dataset.source))].map(file => `Missing visual: ${file}`)].filter(Boolean).join('\n'); };
  const values = () => Object.fromEntries(inputs.map(input => [input.id, input.type === 'checkbox' ? input.checked : input.value]));
  const valid = (input, value) => {
    if (input.type === 'checkbox') return typeof value === 'boolean';
    if (typeof value !== 'string' || input.type === 'color' && !/^#[0-9a-f]{6}$/i.test(value)) return false;
    const candidate = input.cloneNode();
    candidate.value = value;
    return candidate.checkValidity() && (input.type !== 'number' || Number.isFinite(candidate.valueAsNumber));
  };
  const restore = saved => {
    if (!saved || saved.version !== 1 || typeof saved.visualOnly !== 'boolean' || typeof saved.showEffects !== 'boolean' || !saved.fields || typeof saved.fields !== 'object') throw Error('Unsupported preference record');
    for (const input of inputs) {
      if (input.id === 'cell-bg' && saved.fields[input.id] === undefined) continue;
      if (!valid(input, saved.fields[input.id])) throw Error(`Invalid ${input.id}`);
    }
    extraFields = { ...saved.fields };
    extraPreferences = { ...saved };
    for (const input of inputs) {
      if (input.id === 'cell-bg' && saved.fields[input.id] === undefined) continue;
      if (input.type === 'checkbox') input.checked = saved.fields[input.id];
      else input.value = saved.fields[input.id];
    }
    visualOnly.checked = saved.visualOnly; effectsToggle.checked = saved.showEffects;
  };
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) restore(JSON.parse(raw));
  } catch (error) {
    preferenceError = `Saved preferences could not be loaded: ${error.message}. Defaults are in use; the stored record was left unchanged.`;
  }
  if (options.initialState?.preferences !== undefined) restore(options.initialState.preferences);
  const preferences = () => ({ ...extraPreferences, version: 1, visualOnly: visualOnly.checked, showEffects: effectsToggle.checked, fields: lastValidFields });
  function save() {
    try { localStorage.setItem(key, JSON.stringify(preferences())); preferenceError = ''; }
    catch (error) { preferenceError = `Preferences could not be saved: ${error.message}. Changes are active for this page only.`; }
    status();
  }
  function effects() {
    if (!form.checkValidity()) { $('#effect-status').textContent = 'Enter valid values within the displayed field limits to update the log.'; return false; }
    const number = id => $('#' + id).valueAsNumber;
    const color = (id, opacity) => {
      const hex = $('#' + id).value;
      return `rgba(${[1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16)).join(',')},${opacity / 100})`;
    };
    const stroke = $('#stroke-visible').checked ? number('stroke-width') : 0;
    root.style.setProperty('--drop-shadow', `${number('shadow-x')}px ${number('shadow-y')}px ${number('shadow-blur')}px ${number('shadow-spread')}px ${color('shadow-color', number('shadow-opacity'))}`);
    root.style.setProperty('--outside-stroke', `0 0 0 ${stroke}px ${color('stroke-color', number('stroke-opacity'))}`);
    root.style.setProperty('--stroke-clearance', `${number('stroke-opacity') > 0 ? stroke : 0}px`);
    root.style.setProperty('--review-cell-bg', $('#cell-bg').value);
    lastValidFields = { ...extraFields, ...values() }; $('#effect-status').textContent = '';
    return true;
  }
  effects();
  if (options.initialState?.draftFields) {
    for (const input of inputs) {
      const draft = options.initialState.draftFields[input.id];
      if (input.type === 'checkbox' && typeof draft === 'boolean') input.checked = draft;
      else if (input.type !== 'checkbox' && typeof draft === 'string') input.value = draft;
    }
    if (!form.checkValidity()) $('#effect-status').textContent = 'Enter valid values within the displayed field limits to update the log.';
  }
  $('#screenshot-previewer').hidden = !effectsToggle.checked;
  on(form, 'submit', event => event.preventDefault());
  on(form, 'input', () => { if (effects()) save(); });
  on(effectsToggle, 'change', () => { $('#screenshot-previewer').hidden = !effectsToggle.checked; save(); });
  const headerSize = new ResizeObserver(() => root.style.setProperty('--review-header-height', $('.review-header').getBoundingClientRect().height + 'px'));
  headerSize.observe($('.review-header'));
  function jump(id) {
    pendingReader = undefined;
    const row = rows.get(id);
    if (row && !row.node.hidden) {
      feed.scrollTop += row.node.getBoundingClientRect().top - feed.getBoundingClientRect().top;
      history.replaceState(null, '', '#' + id); updatePosition();
    }
  }
  const visible = () => [...rows].filter(([, row]) => !row.node.hidden);
  const edge = last => jump(last ? visible().at(-1)?.[0] : visible()[0]?.[0]);
  function reader() {
    return { anchor: active, offset: rows.get(active)?.node.getBoundingClientRect().top - feed.getBoundingClientRect().top, scrollTop: feed.scrollTop, atEnd: feed.scrollHeight - feed.clientHeight - feed.scrollTop < 20, hash: location.hash };
  }
  function saveReader() {
    if (!payload || disposed || pendingReader) return;
    try { localStorage.setItem(readerKey, JSON.stringify(reader())); readerError = ''; }
    catch (error) { readerError = `Reader position could not be saved: ${error.message}.`; }
    status();
  }
  if (!pendingReader) {
    try {
      const saved = JSON.parse(localStorage.getItem(readerKey) ?? 'null');
      if (saved && Number.isFinite(saved.scrollTop) && typeof saved.atEnd === 'boolean') pendingReader = saved;
    } catch (error) { readerError = `Reader position could not be loaded: ${error.message}.`; }
  }
  function restoreReader(saved) {
    if (saved?.anchor && rows.has(saved.anchor) && !rows.get(saved.anchor).node.hidden && Number.isFinite(saved.offset)) {
      feed.scrollTop += rows.get(saved.anchor).node.getBoundingClientRect().top - feed.getBoundingClientRect().top - saved.offset;
    } else if (saved && Number.isFinite(saved.scrollTop)) feed.scrollTop = saved.scrollTop;
    else if (saved?.atEnd) feed.scrollTop = feed.scrollHeight;
    else if (location.hash) jump(location.hash.slice(1));
  }
  function updatePosition() {
    if (disposed) return;
    const range = feed.scrollHeight - feed.clientHeight;
    scrub.value = String(range > 0 ? Math.round(feed.scrollTop / range * 1000) : 0);
    let selected, first;
    const top = feed.getBoundingClientRect().top;
    for (const [id, row] of rows) {
      if (row.node.hidden) continue;
      first ??= id;
      if (row.node.getBoundingClientRect().top <= top + 60) selected = id;
      else break;
    }
    selected ??= first;
    if (selected !== active) {
      navLinks.get(active)?.removeAttribute('aria-current');
      const link = navLinks.get(selected);
      if (link) {
        link.setAttribute('aria-current', 'true');
        const bounds = link.getBoundingClientRect(), nav = index.getBoundingClientRect();
        if (bounds.top < nav.top || bounds.bottom > nav.bottom) index.scrollTop += bounds.top - nav.top;
      }
    }
    active = selected;
    const row = rows.get(active);
    $('#current').textContent = row ? `${stamp(row.data.occurredAt)} - ${row.data.title}` : '';
    scrub.setAttribute('aria-valuetext', $('#current').textContent);
  }
  on(feed, 'scroll', () => {
    if (scrollFrame !== undefined) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = undefined; updatePosition();
      clearTimeout(readerTimer); readerTimer = setTimeout(saveReader, 150);
    });
  }, { passive: true });
  for (const type of ['wheel', 'pointerdown', 'keydown']) on(feed, type, () => { pendingReader = undefined; }, { passive: true });
  on(window, 'pagehide', saveReader);
  on(window, 'resize', updatePosition);
  on(scrub, 'input', () => { pendingReader = undefined; feed.scrollTop = (feed.scrollHeight - feed.clientHeight) * Number(scrub.value) / 1000; });
  on($('#oldest'), 'click', event => { event.preventDefault(); edge(false); });
  for (const selector of ['#latest', '#latest-top']) on($(selector), 'click', event => { event.preventDefault(); edge(true); });
  function navigation() {
    let previousDay = '', previousPanel = '';
    index.replaceChildren(); navLinks.clear();
    for (const [id, row] of rows) {
      const data = row.data; row.node.hidden = visualOnly.checked && !data.visualChange;
      if (row.node.hidden) continue;
      const panel = data.scopeLabel ?? `${data.panel}\0${data.tab}`;
      row.node.querySelector('.panel-heading').hidden = panel === previousPanel; previousPanel = panel;
      const date = data.occurredAt ? day.format(new Date(data.occurredAt)) : 'Time unconfirmed';
      if (date !== previousDay) { index.append(element('div', date, 'day')); previousDay = date; }
      const link = element('a'), time = element('time', data.occurredAt ? clock.format(new Date(data.occurredAt)) : 'Time unconfirmed');
      link.href = '#' + id; link.dataset.id = id;
      if (data.occurredAt) time.dateTime = data.occurredAt;
      link.append(time, element('span', data.title)); index.append(link); navLinks.set(id, link);
    }
  }
  on(index, 'click', event => {
    const link = event.target.closest('a[data-id]');
    if (link) { event.preventDefault(); jump(link.dataset.id); }
  });
  on(visualOnly, 'change', () => {
    pendingReader = undefined;
    const saved = reader(), order = [...rows.keys()];
    navigation(); active = undefined;
    if (saved.anchor && !rows.get(saved.anchor).node.hidden) restoreReader(saved);
    else jump(order.slice(Math.max(0, order.indexOf(saved.anchor))).find(id => !rows.get(id).node.hidden));
    updatePosition(); save(); saveReader();
  });
  function screenshot(source, label) {
    const url = new URL(options.imageUrl(source), location.href);
    if (url.origin !== location.origin) throw Error('Screenshot assets must be same-origin');
    const image = element('img', undefined, 'effect-image'), frame = element('button', undefined, 'effect-image-frame');
    frame.type = 'button'; frame.setAttribute('aria-label', `Open ${label} screenshot`); frame.setAttribute('aria-haspopup', 'dialog');
    image.addEventListener('load', () => { if (!disposed && image.isConnected) { missing.delete(image); status(); if (pendingReader) restoreReader(pendingReader); updatePosition(); } }, { once: true });
    image.addEventListener('error', () => { if (!disposed && image.isConnected) { missing.add(image); status(); } }, { once: true });
    const size = options.imageSize?.(source) ?? source;
    if (Number.isFinite(size.width) && size.width > 0 && Number.isFinite(size.height) && size.height > 0) {
      image.width = size.width; image.height = size.height; image.style.width = size.width + 'px';
    }
    image.dataset.source = source.file;
    image.dataset.reviewSrc = url.href; image.alt = source.alt ?? ''; image.loading = 'lazy';
    frame.append(image); return frame;
  }
  function figure(proof) {
    const figure = element('figure', undefined, 'styled-visual'), scroll = element('div', undefined, 'proof-scroll');
    const group = { images: [], caption: proof.caption };
    const imageButton = (source, label) => {
      const frame = screenshot(source, label);
      group.images.push({ frame, image: frame.querySelector('img'), label });
      screenshotGroups.set(frame, group); return frame;
    };
    if (proof.before || proof.after) {
      const table = element('table', undefined, 'comparison-table'), head = element('thead'), labels = element('tr'), body = element('tbody'), row = element('tr');
      for (const [source, label] of [[proof.before, proof.beforeLabel ?? 'Before - currently published'], [proof.after, proof.afterLabel ?? 'After - local candidate']]) {
        labels.append(element('th', label));
        const cell = element('td', undefined, 'effect-cell');
        cell.append(source ? imageButton(source, label) : element('span', 'No corresponding historical image', 'visual-note')); row.append(cell);
      }
      head.append(labels); body.append(row); table.append(head, body); scroll.append(table);
    } else {
      scroll.classList.add('single-visual'); const cell = element('div', undefined, 'effect-cell');
      cell.append(imageButton(proof, 'Screenshot')); scroll.append(cell);
    }
    figure.append(scroll, element('figcaption', proof.caption)); return figure;
  }
  function entry(data) {
    const node = element('article', undefined, 'entry'); node.id = data.id;
    node.append(element('h2', data.scopeLabel ?? `${data.panel} panel → ${data.tab} tab`, 'panel-heading'));
    const heading = element('div', undefined, 'entry-heading'), time = element('time', stamp(data.occurredAt), 'entry-time');
    if (data.occurredAt) { time.dateTime = data.occurredAt; time.title = `${data.occurredAt} - ${data.timeBasis}`; }
    heading.append(time, element('span', data.stage, `stage${data.stage === 'Local candidate' ? ' local' : ''}`), element('h2', data.title)); node.append(heading);
    for (const text of data.changes ?? []) node.append(element('p', text));
    for (const proof of data.visuals ?? []) node.append(figure(proof));
    for (const component of data.components ?? []) {
      if (!options.renderComponent) throw Error('This consumer has no component-preview adapter');
      node.append(options.renderComponent(component));
    }
    if (data.visualGap) node.append(element('p', data.visualGap, 'placeholder'));
    for (const gap of data.gaps ?? []) node.append(element('p', `Gap / decision: ${gap}`, 'gap detail'));
    if (data.links?.length) {
      const links = element('div', undefined, 'links');
      for (const item of data.links) {
        const url = new URL(item.url, location.href);
        if (url.origin !== location.origin && url.protocol !== 'https:') throw Error('Unsupported evidence URL');
        const link = element('a', item.label); link.href = url.href; link.target = '_blank'; link.rel = 'noopener noreferrer'; links.append(link);
      }
      node.append(links);
    }
    const history = element('details', undefined, 'recorded');
    history.append(element('summary', 'Timestamp / evidence'), element('p', `${data.timeBasis} Log recorded ${data.recordedAt ?? 'pending'}. ${data.provenance ?? ''}`)); node.append(history);
    history.open = !payload && (options.initialState?.openDetails?.includes(data.id) ?? false);
    const captures = new Set((data.visuals ?? []).flatMap(proof => [proof.before, proof.after, proof]).filter(image => image?.capturedAt).map(image => image.capturedAt));
    if (captures.size) history.append(element('p', `Screenshot capture times (not implementation times): ${[...captures].join('; ')}. ${options.captureEvidenceNote ?? ''}`));
    return node;
  }
  function decodeImages(images, restoring) {
    Promise.all(images.map(image => {
      image.loading = 'eager';
      const source = image.src;
      return image.decode().then(() => {
        if (!disposed && image.isConnected && image.src === source) { missing.delete(image); status(); }
      }, () => {
        if (!disposed && image.isConnected && image.src === source) { missing.add(image); status(); }
      }).finally(() => { if (retrying.get(image) === source) retrying.delete(image); });
    })).then(() => {
      if (!disposed && pendingReader === restoring) { restoreReader(restoring); pendingReader = undefined; updatePosition(); saveReader(); }
    });
  }
  function readerImages(saved) {
    const relevant = [];
    if (!rows.has(saved.anchor) || rows.get(saved.anchor).node.hidden) return relevant;
    for (const [id, row] of rows) {
      if (!row.node.hidden) relevant.push(...row.node.querySelectorAll('img'));
      if (id === saved.anchor) break;
    }
    return relevant;
  }
  function retryMissingImages() {
    const images = [...entries.querySelectorAll('img')].filter(image => missing.has(image) && !retrying.has(image));
    if (!images.length) return;
    const restoring = { ...(pendingReader ?? reader()) }, revision = String(Date.now());
    pendingReader = restoring;
    for (const image of images) {
      const url = new URL(image.src);
      if (url.origin !== location.origin) throw Error('Screenshot retries must be same-origin');
      url.searchParams.set('__review_retry', revision);
      image.loading = 'eager'; image.src = url.href; retrying.set(image, image.src);
    }
    decodeImages([...new Set([...images, ...readerImages(restoring)])], restoring);
  }
  async function refresh() {
    if (loading || disposed) return false;
    loading = true;
    try {
      const response = await fetch(options.sourceUrl, { cache: 'no-store', signal });
      if (!response.ok) throw Error(`Cannot load the log (${response.status})`);
      const text = await response.text();
      if (text === payload) { refreshError = ''; retryMissingImages(); status(); return true; }
      const data = JSON.parse(text), ids = new Set();
      if (!Array.isArray(data.entries) || !data.entries.length) throw Error('The saved timeline has no entries');
      for (const item of data.entries) {
        if (!/^[a-z0-9-]+$/.test(item.id) || ids.has(item.id)) throw Error('Invalid or duplicate timeline entry');
        ids.add(item.id);
        if (typeof item.visualChange !== 'boolean') throw Error(`Missing visual classification: ${item.id}`);
        if (item.occurredAt && !Number.isFinite(Date.parse(item.occurredAt))) throw Error(`Invalid original timestamp: ${item.id}`);
      }
      let saved = pendingReader ?? (payload ? reader() : undefined);
      const next = new Map();
      for (const item of data.entries) {
        const signature = JSON.stringify(item), old = rows.get(item.id);
        if (old?.signature === signature) next.set(item.id, old);
        else {
          const node = entry(item);
          if (old) node.querySelector('.recorded').open = old.node.querySelector('.recorded').open;
          next.set(item.id, { node, data: item, signature });
        }
      }
      const hashId = location.hash.slice(1);
      if (!payload && hashId && next.has(hashId) && saved?.hash !== location.hash && (saved?.hash !== undefined || saved?.anchor !== hashId)) {
        saved = { anchor: hashId, offset: 0, scrollTop: 0, atEnd: false, hash: location.hash };
      }
      $('#context').textContent = data.context ?? '';
      const retained = new Set([...next.values()].map(row => row.node));
      for (const node of [...entries.children]) if (!retained.has(node)) node.remove();
      let cursor = entries.firstChild;
      for (const { node } of next.values()) {
        if (node === cursor) cursor = cursor.nextSibling;
        else entries.insertBefore(node, cursor);
      }
      rows.clear(); for (const [id, row] of next) rows.set(id, row);
      for (const image of missing) if (!entries.contains(image)) missing.delete(image);
      for (const image of entries.querySelectorAll('img[data-review-src]')) { image.src = image.dataset.reviewSrc; delete image.dataset.reviewSrc; }
      navigation(); active = undefined; payload = text; refreshError = ''; status();
      pendingReader = saved;
      restoreReader(saved); updatePosition();
      if (pendingReader) {
        const restoring = { ...pendingReader };
        pendingReader = restoring;
        if (!rows.has(restoring.anchor) || rows.get(restoring.anchor).node.hidden) { pendingReader = undefined; saveReader(); return true; }
        decodeImages(readerImages(restoring), restoring);
      }
      return true;
    } catch (error) {
      if (!disposed) { refreshError = `Log update failed: ${error.message}. Already loaded entries are preserved.`; status(); }
      return false;
    } finally { loading = false; }
  }
  const ready = refresh();
  const timer = options.refreshMs === 0 ? undefined : setInterval(() => { if (!document.hidden) void refresh(); }, options.refreshMs ?? 5000);
  return {
    ready, refresh, isReady: () => Boolean(payload), needsRefresh: () => !disposed && missing.size > 0,
    captureState: () => ({ reader: pendingReader ?? reader(), preferences: preferences(), draftFields: values(), openDetails: [...rows].filter(([, row]) => row.node.querySelector('.recorded').open).map(([id]) => id) }),
    destroy() { saveReader(); disposed = true; if (lightbox.open) lightbox.close(); imageSize.disconnect(); lightbox.remove(); openImages = imageOpener = undefined; missing.clear(); retrying.clear(); clearInterval(timer); clearTimeout(readerTimer); if (scrollFrame !== undefined) cancelAnimationFrame(scrollFrame); headerSize.disconnect(); lifetime.abort(); },
  };
}

export function mountDevicePreview(root, options) {
  if (!root.closest('#app,dialog,.cell-dropdown')) throw Error('Mount the review inside the shared #app control scope');
  const lifetime = new AbortController(), { signal } = lifetime;
  const on = (target, type, listener) => target.addEventListener(type, listener, { signal });
  root.classList.add('review-device');
  root.innerHTML = `<header><fieldset id="review-toolbar" aria-label="Review display">
    <label class="mode-toggle"><span>Mobile</span><span class="mode-control"><input id="review-desktop" type="checkbox" role="switch" aria-label="Desktop mode"><span class="mode-track" aria-hidden="true"></span></span><span>Desktop</span></label>
    <label><input id="review-phone" type="checkbox" checked>Phone mockup</label><label><input id="review-touch" type="checkbox" checked>Touch interactions</label>
    <button class="icon-button review-text-button" id="review-fit" type="button">Fit to screen</button><button class="icon-button review-text-button" id="review-actual-size" type="button">100%</button>
    <input id="review-scale" type="text" inputmode="decimal" aria-label="Preview zoom percent"><button class="icon-button review-text-button" id="review-contract" type="button" aria-controls="review-toolbar" aria-expanded="true">Contract</button>
    </fieldset><div id="width-controls" hidden><label for="review-width">Screen width</label><input id="review-width" type="range" min="280" max="1600" step="1" value="412" aria-label="Screen width slider"><input id="review-width-text" type="number" min="280" max="1600" step="1" value="412" aria-label="Screen width pixels"><span>CSS px</span><button class="icon-button review-text-button" id="review-width-reset" type="button">Reset</button></div><p id="review-error" role="alert" hidden></p>
    </header><main id="review-stage"><div id="review-viewport"><div id="review-screen" class="phone"><div class="phone-display"><div class="phone-browser" aria-hidden="true"><div class="phone-status"><span>Review device</span><span>Touch preview</span></div><div class="phone-address"><span>Local preview</span></div></div><iframe id="review-frame"></iframe><div class="phone-navigation" aria-hidden="true"></div></div></div></div></main>`;
  const $ = selector => root.querySelector(selector);
  const phone = $('#review-phone'), touch = $('#review-touch'), desktop = $('#review-desktop'), slider = $('#review-width'), pixels = $('#review-width-text');
  const screen = $('#review-screen'), frame = $('#review-frame'), stage = $('#review-stage'), viewport = $('#review-viewport'), zoom = $('#review-scale');
  let width = options.defaultWidth ?? 412, phonePreference = true, manualZoom;
  if (options.icon) {
    for (const name of ['phone', 'settings']) {
      const icon = element('span', undefined, 'review-device-icon'); icon.innerHTML = options.icon(name);
      if (name === 'phone') $('.phone-address').prepend(icon); else $('.phone-address').append(icon);
    }
  }
  function layout() {
    screen.style.removeProperty('width'); screen.style.removeProperty('height');
    if (desktop.checked) {
      const scale = (manualZoom ?? 100) / 100;
      screen.style.transform = scale === 1 ? 'none' : `scale(${scale})`;
      if (scale !== 1) { screen.style.width = 100 / scale + '%'; screen.style.height = 100 / scale + '%'; }
      viewport.style.removeProperty('width'); viewport.style.removeProperty('height');
      if (document.activeElement !== zoom) zoom.value = `${manualZoom ?? 100}%`;
      return;
    }
    const style = getComputedStyle(stage);
    const availableWidth = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 4;
    const availableHeight = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - 4;
    const scale = manualZoom === undefined ? Math.max(.01, Math.min(1, availableWidth / screen.offsetWidth, availableHeight / screen.offsetHeight)) : manualZoom / 100;
    screen.style.transform = `scale(${scale})`; viewport.style.width = screen.offsetWidth * scale + 'px'; viewport.style.height = screen.offsetHeight * scale + 'px';
    if (document.activeElement !== zoom) zoom.value = `${manualZoom ?? Math.round(scale * 100)}%`;
  }
  function configure() { options.configureFrame?.(frame, touch.checked); }
  function render() {
    const mockup = !desktop.checked && phone.checked;
    phone.disabled = desktop.checked;
    screen.classList.toggle('phone', mockup); screen.classList.toggle('desktop', desktop.checked); stage.classList.toggle('desktop', desktop.checked);
    screen.style.setProperty('--screen-width', width + 'px'); $('#width-controls').hidden = mockup || desktop.checked;
    slider.value = pixels.value = String(width);
    const next = new URL(desktop.checked ? options.desktopUrl : options.mobileUrl, location.href);
    if (next.origin !== location.origin) throw Error('Device preview must be same-origin');
    frame.title = desktop.checked ? options.desktopTitle ?? 'Desktop review' : options.mobileTitle ?? 'Mobile review';
    if (frame.src !== next.href) frame.src = next.href; else configure();
    layout();
  }
  on(desktop, 'change', () => {
    if (desktop.checked && !phone.disabled) phonePreference = phone.checked;
    phone.checked = desktop.checked ? false : phonePreference;
    touch.checked = !desktop.checked; manualZoom = undefined; render();
  });
  on(phone, 'change', () => { phonePreference = phone.checked; render(); });
  on(touch, 'change', configure);
  function updateWidth(input) {
    if (!/^\d+$/.test(input.value) || Number(input.value) < 280 || Number(input.value) > 1600) { input.setCustomValidity('Choose a width from 280 to 1600 pixels.'); return; }
    input.setCustomValidity(''); width = Number(input.value); slider.value = pixels.value = String(width);
    screen.style.setProperty('--screen-width', width + 'px'); layout();
  }
  on(slider, 'input', () => updateWidth(slider)); on(pixels, 'input', () => updateWidth(pixels));
  on($('#review-width-reset'), 'click', () => { pixels.value = String(options.defaultWidth ?? 412); updateWidth(pixels); });
  function updateZoom() {
    const value = zoomPercentage(zoom);
    if (value === undefined) return;
    manualZoom = value; zoom.value = value + '%'; layout();
  }
  on(zoom, 'input', () => zoom.setCustomValidity('')); on(zoom, 'change', updateZoom);
  on(zoom, 'keydown', event => { if (event.key === 'Enter') { event.preventDefault(); updateZoom(); } });
  on(frame, 'load', () => { configure(); layout(); });
  on($('#review-fit'), 'click', () => { manualZoom = undefined; zoom.setCustomValidity(''); zoom.blur(); layout(); });
  on($('#review-actual-size'), 'click', () => { zoom.value = '100%'; updateZoom(); zoom.blur(); stage.scrollTop = stage.scrollHeight; });
  on($('#review-contract'), 'click', event => {
    const collapsed = root.classList.toggle('header-collapsed');
    event.currentTarget.textContent = collapsed ? 'Expand' : 'Contract'; event.currentTarget.setAttribute('aria-expanded', String(!collapsed)); layout();
  });
  const observer = new ResizeObserver(layout); observer.observe(stage); on(window, 'resize', layout);
  render();
  return { frame, layout, destroy() { observer.disconnect(); lifetime.abort(); options.disposeFrame?.(); } };
}
