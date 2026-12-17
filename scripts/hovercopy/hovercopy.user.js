// ==UserScript==
// @name         HoverCopy
// @namespace    https://vrsm.eu/
// @version      1.2.2
// @description  Copy hovered links (Ctrl+C), images, GIFs, thumbnails and video frames (Ctrl+X) to the clipboard. By VRSM Labs.
// @author       Pax Red
// @homepageURL  https://vrsm.eu/
// @license      MIT
// @match        http://*/*
// @match        https://*/*
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @connect      *
// @run-at       document-start
// ==/UserScript==

(() => {
  'use strict';
  let cursor = null;
  let pending = null;
  let sequence = 0;
  let toastTimer;
  let toast;

  function track(e) {
    if (e.pointerType && !['mouse', 'pen'].includes(e.pointerType)) return;
    cursor = [e.clientX, e.clientY];
  }

  for (const event of ['pointermove', 'pointerover', 'mousemove', 'mouseover', 'pointerdown']) {
    window.addEventListener(event, track, { passive: true, capture: true });
  }
  window.addEventListener('mouseout', e => {
    if (!e.relatedTarget) cursor = null;
  }, true);

  function hoverContext() {
    if (cursor && cursor[0] >= 0 && cursor[1] >= 0 &&
        cursor[0] < innerWidth && cursor[1] < innerHeight) {
      const stack = document.elementsFromPoint(...cursor);
      if (stack.length) return { hit: stack[0], stack, point: cursor };
    }
    const hit = [...document.querySelectorAll(':hover')].at(-1);
    if (!hit || hit === document.body || hit === document.documentElement) return null;
    const rect = hit.getBoundingClientRect();
    const point = [(Math.max(0, rect.left) + Math.min(innerWidth, rect.right)) / 2,
      (Math.max(0, rect.top) + Math.min(innerHeight, rect.bottom)) / 2];
    const stack = document.elementsFromPoint(...point);
    return stack[0] === hit || hit.contains(stack[0]) ? { hit: stack[0], stack, point } : null;
  }

  function beginCopy() {
    pending?.abort();
    pending = null;
    return ++sequence;
  }

  function report(message, id) {
    if (id === sequence) showToast(message);
  }

  function showToast(message) {
    if (!toast || !toast.isConnected) {
      toast = document.createElement('div');
      toast.setAttribute('role', 'status');
      Object.assign(toast.style, {
        position: 'fixed', bottom: '20px', right: '20px',
        zIndex: '2147483647', background: '#202124', color: '#fff',
        padding: '9px 14px', borderRadius: '8px',
        font: '13px system-ui, sans-serif', pointerEvents: 'none',
        boxShadow: '0 2px 12px #0003'
      });
      (document.fullscreenElement || document.documentElement).append(toast);
    }
    const host = document.fullscreenElement || document.documentElement;
    if (toast.parentElement !== host) host.append(toast);
    toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.remove(), 1300);
  }

  function visibleAt(element, point) {
    if (!element) return false;
    const [x, y] = point;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 &&
      x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom &&
      style.visibility === 'visible' && Number(style.opacity) > 0;
  }

  function backgroundSource(element, point) {
    if (!visibleAt(element, point)) return null;
    const background = getComputedStyle(element).backgroundImage;
    const match = /^url\((?:"([^"]+)"|'([^']+)'|([^()]+))\)$/.exec(background);
    if (!match) return null;
    return { kind: 'thumbnail', url: match[1] || match[2] || match[3] };
  }

  function mediaCandidate(element, point) {
    if (!visibleAt(element, point)) return null;
    if (element.matches('img') && element.complete && element.naturalWidth)
      return { kind: 'image', element };
    if (element.matches('video')) {
      if (element.poster && element.paused && (element.currentTime === 0 || element.readyState < 2))
        return { kind: 'thumbnail', url: element.poster };
      if (element.readyState >= 2 && element.videoWidth && element.videoHeight)
        return { kind: 'frame', element };
      if (element.poster) return { kind: 'thumbnail', url: element.poster };
    }
    return null;
  }

  function mediaSource({ hit, stack, point }) {
    const direct = mediaCandidate(hit.closest('img, video'), point);
    if (direct) return direct;
    const owner = hit.closest('a[href], button, [role="link"], [role="button"]');
    for (const element of stack) {
      if (element === document.body || element === document.documentElement) break;
      const media = mediaCandidate(element.closest('img, video'), point);
      if (media) return media;
      const background = backgroundSource(element, point);
      if (background && (element === hit || owner?.contains(element))) return background;
      if (element === hit || hit.contains(element)) {
        const style = getComputedStyle(element);
        if (!owner && !['rgba(0, 0, 0, 0)', 'transparent'].includes(style.backgroundColor)) break;
        continue;
      }
      if (element.contains(hit) || owner?.contains(element)) continue;
      const style = getComputedStyle(element);
      if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent') break;
    }
    for (let element = hit; element && element !== document.body && element !== document.documentElement; element = element.parentElement) {
      const background = backgroundSource(element, point);
      if (background) return background;
      if (element === owner || element === document.fullscreenElement) {
        const candidates = [...element.querySelectorAll('img, video')].map(media => mediaCandidate(media, point)).filter(Boolean);
        if (candidates.length === 1) return candidates[0];
      }
    }
    return null;
  }

  function linkSource({ hit, stack }) {
    const direct = hit.closest('a[href], area[href]');
    if (direct) return direct;
    if (hit.closest('button, input, select, textarea, [role="button"]')) return null;
    for (const element of stack) {
      if (element === document.body || element === document.documentElement) break;
      const link = element.closest('a[href], area[href]');
      if (link) return link;
      const style = getComputedStyle(element);
      if (!element.contains(hit) || element === hit) {
        if (!['rgba(0, 0, 0, 0)', 'transparent'].includes(style.backgroundColor)) break;
      }
    }
    return null;
  }

  function pngBlob(media) {
    return new Promise((resolve, reject) => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = media.videoWidth || media.naturalWidth;
        canvas.height = media.videoHeight || media.naturalHeight;
        if (!canvas.width || !canvas.height) throw new Error('Empty image');
        canvas.getContext('2d').drawImage(media, 0, 0);
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG conversion failed')), 'image/png');
      } catch (error) {
        reject(error);
      }
    });
  }

  function abortable(promise, signal) {
    return new Promise((resolve, reject) => {
      if (signal.aborted) { reject(signal.reason); return; }
      const abort = () => reject(signal.reason);
      signal.addEventListener('abort', abort, { once: true });
      Promise.resolve(promise).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
    });
  }

  async function urlPNG(source, signal) {
    const url = new URL(source, document.baseURI);
    if (!['http:', 'https:', 'data:', 'blob:'].includes(url.protocol)) throw new Error('Unsupported image URL');
    let blob;
    if (['data:', 'blob:'].includes(url.protocol) || url.origin === location.origin) {
      try {
        const response = await fetch(url.href, { credentials: 'same-origin', signal });
        if (!response.ok) throw new Error('Image fetch failed');
        blob = await response.blob();
      } catch (error) {
        signal.throwIfAborted();
        if (!['http:', 'https:'].includes(url.protocol)) throw error;
      }
    }
    if (!blob?.size) {
      signal.throwIfAborted();
      blob = await new Promise((resolve, reject) => {
        let request;
        const abort = () => { request?.abort(); reject(signal.reason); };
        const finish = (fn, value) => { signal.removeEventListener('abort', abort); fn(value); };
        signal.addEventListener('abort', abort, { once: true });
        request = GM_xmlhttpRequest({
          method: 'GET', url: url.href, responseType: 'blob',
          anonymous: true, timeout: 8000,
          onload: response => {
            if (response.status < 200 || response.status >= 300 || !response.response?.size)
              finish(reject, new Error('Image fetch failed'));
            else finish(resolve, response.response);
          },
          onerror: () => finish(reject, new Error('Image fetch failed')),
          ontimeout: () => finish(reject, new Error('Image fetch timed out')),
          onabort: () => finish(reject, signal.reason || new Error('Image fetch aborted'))
        });
      });
    }
    signal.throwIfAborted();
    if (blob.type === 'image/png') return blob;
    const objectURL = URL.createObjectURL(blob);
    try {
      const decoded = new Image();
      decoded.src = objectURL;
      await abortable(decoded.decode(), signal);
      return await abortable(pngBlob(decoded), signal);
    } finally {
      URL.revokeObjectURL(objectURL);
    }
  }

  async function loadPNG(source, signal) {
    if (source.url) return urlPNG(source.url, signal);
    try {
      return await abortable(pngBlob(source.element), signal);
    } catch (error) {
      signal.throwIfAborted();
      if (source.kind === 'frame') throw error;
      return urlPNG(source.element.currentSrc || source.element.src, signal);
    }
  }

  async function copyMedia(source, id) {
    const controller = new AbortController();
    pending = controller;
    const signal = controller.signal;
    const timeout = setTimeout(() => controller.abort(new DOMException('Image copy timed out', 'TimeoutError')), 10000);
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function')
        throw new Error('Image clipboard unavailable');
      let conversionError;
      const png = loadPNG(source, signal).then(blob => {
        signal.throwIfAborted();
        return blob;
      }).catch(error => { conversionError = error; throw error; });
      png.catch(() => {});
      try {
        await abortable(navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]), signal);
      } catch (error) {
        throw conversionError || error;
      }
      report(source.kind === 'frame' ? 'Video frame copied' : source.kind === 'thumbnail' ? 'Thumbnail copied' : 'Image copied', id);
    } catch (error) {
      if (id !== sequence) return;
      report(error?.name === 'TimeoutError' ? 'Image copy timed out' : error?.name === 'NotAllowedError' ? 'Clipboard permission denied' : error?.name === 'SecurityError' ? 'Media blocked by browser security' : 'Unable to copy media', id);
      console.warn('HoverCopy: media clipboard write failed', error);
    } finally {
      clearTimeout(timeout);
      if (pending === controller) pending = null;
    }
  }

  window.addEventListener('keydown', e => {
    if (!e.ctrlKey || e.altKey || e.shiftKey || e.metaKey ||
        !['c', 'x'].includes(e.key.toLowerCase()) || e.repeat || e.isComposing ||
        !e.isTrusted) return;
    const active = e.composedPath()[0];
    const editable = el => el instanceof Element &&
      (el.isContentEditable || el.closest('input, textarea, select, [role="textbox"]'));
    if (editable(active) || editable(document.activeElement) || window.getSelection()?.toString()) return;
    const context = hoverContext();
    if (!context) { if (e.key.toLowerCase() === 'x') showToast('No image available'); return; }
    const { hit } = context;
    if (editable(hit)) return;
    if (e.key.toLowerCase() === 'x') {
      const source = mediaSource(context);
      if (!source) { beginCopy(); showToast('No image available'); return; }
      e.preventDefault();
      e.stopImmediatePropagation();
      const id = beginCopy();
      void copyMedia(source, id);
      return;
    }
    const link = linkSource(context);
    if (!link) return;
    let url;
    try { url = new URL(link.getAttribute('href'), document.baseURI); }
    catch { return; }
    if (!['http:', 'https:'].includes(url.protocol)) return;
    beginCopy();
    try {
      GM_setClipboard(url.href, 'text');
      e.preventDefault();
      e.stopImmediatePropagation();
      showToast('Link copied');
    } catch (error) {
      showToast('Unable to copy link');
      console.warn('HoverCopy: clipboard write failed', error);
    }
  }, true);
})();