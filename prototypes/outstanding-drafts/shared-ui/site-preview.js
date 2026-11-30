import { mountDevicePreview } from './index.js';

export function mountSitePreview(root, options) {
  if (!options || typeof options.toolbarIcon !== 'function') throw Error('Provide the existing toolbarIcon renderer');
  for (const name of ['mobileUrl', 'desktopUrl']) {
    if (typeof options[name] !== 'string' || !options[name].trim()) throw Error('Provide owner-approved same-origin site URLs; no fixture is selected automatically');
  }
  for (const name of ['sourceBuild', 'dataMode', 'backupStatus', 'deploymentStatus']) {
    if (typeof options.status?.[name] !== 'string' || !options.status[name].trim()) throw Error('Provide explicit site ' + name + ' status');
  }
  let frameEvents;
  const controller = mountDevicePreview(root, {
    mobileUrl: options.mobileUrl,
    desktopUrl: options.desktopUrl,
    mobileTitle: options.mobileTitle ?? 'Mobile site preview',
    desktopTitle: options.desktopTitle ?? 'Desktop site preview',
    defaultWidth: options.defaultWidth ?? 412,
    icon: options.toolbarIcon,
    configureFrame(frame, touchEnabled) {
      frameEvents?.abort(); frameEvents = new AbortController();
      const document = frame.contentDocument, win = frame.contentWindow;
      if (!document || !win) return;
      document.documentElement.classList.toggle('touch-input-device', touchEnabled);
      document.body.classList.toggle('touch-input-device', touchEnabled);
      let gesture, ignoreClick = false;
      const signal = frameEvents.signal;
      const isElement = value => !!value && 'nodeType' in value && value.nodeType === 1;
      const emit = (type, event) => {
        if (!gesture || typeof Touch === 'undefined' || typeof TouchEvent === 'undefined') return;
        const point = new Touch({ identifier: gesture.id, target: gesture.target, clientX: event.clientX, clientY: event.clientY, pageX: event.pageX, pageY: event.pageY, screenX: event.screenX, screenY: event.screenY });
        const active = type === 'touchend' || type === 'touchcancel' ? [] : [point];
        gesture.target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: active, targetTouches: active, changedTouches: [point] }));
      };
      document.addEventListener('pointerdown', event => {
        gesture = undefined; ignoreClick = false;
        if (!touchEnabled || event.pointerType !== 'mouse' || event.button !== 0 || !isElement(event.target)) return;
        if (event.defaultPrevented || event.target.closest('input,textarea,select,button,a[href],[contenteditable],[role="slider"],[role="button"],[role="link"],[role="textbox"],[role="combobox"],[role="spinbutton"]')) return;
        gesture = { target: event.target, id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, dragged: false };
        emit('touchstart', event);
      }, { signal });
      document.addEventListener('pointermove', event => {
        if (!gesture || !touchEnabled || event.pointerType !== 'mouse') return;
        const horizontal = Math.abs(event.clientX - gesture.x) > Math.abs(event.clientY - gesture.y);
        if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) < 7) return;
        let scroller = gesture.target;
        while (scroller) {
          const style = win.getComputedStyle(scroller), overflow = horizontal ? style.overflowX : style.overflowY;
          if (/auto|scroll/.test(overflow) && (horizontal ? scroller.scrollWidth > scroller.clientWidth : scroller.scrollHeight > scroller.clientHeight)) break;
          scroller = scroller.parentElement;
        }
        if (scroller) {
          if (horizontal) scroller.scrollLeft += gesture.lastX - event.clientX;
          else scroller.scrollTop += gesture.lastY - event.clientY;
          gesture.dragged = true; event.preventDefault();
        }
        gesture.lastX = event.clientX; gesture.lastY = event.clientY; emit('touchmove', event);
      }, { signal, passive: false });
      document.addEventListener('pointerup', event => {
        if (gesture) { emit('touchend', event); ignoreClick = gesture.dragged; gesture = undefined; }
      }, { signal });
      document.addEventListener('pointercancel', event => {
        if (gesture) { emit('touchcancel', event); gesture = undefined; }
      }, { signal });
      document.addEventListener('click', event => {
        if (ignoreClick) { ignoreClick = false; event.preventDefault(); event.stopImmediatePropagation(); }
      }, { capture: true, signal });
      win.addEventListener('blur', () => { gesture = undefined; ignoreClick = false; }, { signal });
    },
    disposeFrame() { frameEvents?.abort(); },
  });
  const status = document.createElement('header');
  status.className = 'review-header';
  const title = document.createElement('h1'); title.textContent = 'Local site preview';
  status.append(title);
  for (const [label, name] of [['Source build', 'sourceBuild'], ['Data mode', 'dataMode'], ['Backup', 'backupStatus'], ['Deployment', 'deploymentStatus']]) {
    const text = document.createElement('span'); text.textContent = label + ': ' + options.status[name]; status.append(text);
  }
  root.prepend(status);
  return controller;
}
