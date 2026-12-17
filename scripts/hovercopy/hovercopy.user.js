// ==UserScript==
// @name         HoverCopy
// @namespace    https://vrsm.eu/
// @version      1.2.0
// @description  Copy hovered links (Ctrl+C), images, GIFs, thumbnails and video frames (Ctrl+X) to the clipboard. By VRSM Labs.
// @author       Pax Red
// @homepageURL  https://vrsm.eu/
// @license      MIT
// @match        http://*/*
// @match        https://*/*
// @grant        GM_setClipboard
// @grant        GM_xmlhttpRequest
// @connect      *
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';
  let cursor = null;
  let toastTimer;
  let toast;

  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' || e.pointerType === 'pen') {
      cursor = [e.clientX, e.clientY];
    }
  }, { passive: true, capture: true });
  document.addEventListener('pointerleave', () => { cursor = null; });
  window.addEventListener('blur', () => { cursor = null; });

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
      document.documentElement.append(toast);
    }
    toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.remove(), 1300);
  }

  function visibleAt(element) {
    if (!element) return false;
    const [x, y] = cursor;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 &&
      x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom &&
      style.visibility === 'visible' && Number(style.opacity) > 0;
  }

  function backgroundSource(element) {
    if (!visibleAt(element)) return null;
    const background = getComputedStyle(element).backgroundImage;
    const match = /^url\((?:"([^"]+)"|'([^']+)'|([^()]+))\)$/.exec(background);
    if (!match) return null;
    return { kind: 'thumbnail', url: match[1] || match[2] || match[3] };
  }

  function mediaCandidate(element) {
    if (!visibleAt(element)) return null;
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

  function mediaSource(hit) {
    if (!hit) return null;
    const direct = mediaCandidate(hit.closest('img, video'));
    if (direct) return direct;
    const owner = hit.closest('a[href], button, [role="link"], [role="button"]');
    const stack = document.elementsFromPoint(...cursor);
    for (const element of stack) {
      if (owner && !owner.contains(element)) continue;
      const media = mediaCandidate(element.closest('img, video'));
      if (media) return media;
      const background = backgroundSource(element);
      if (background && (owner || element === hit)) return background;
      if (!owner && element === hit && getComputedStyle(element).backgroundColor !== 'rgba(0, 0, 0, 0)') break;
    }
    if (owner) {
      const candidates = [...owner.querySelectorAll('img, video')].map(mediaCandidate).filter(Boolean);
      if (candidates.length === 1) return candidates[0];
      if (candidates.length > 1) return null;
    }
    for (let element = hit; element && element !== document.body && element !== document.documentElement; element = element.parentElement) {
      const background = backgroundSource(element);
      if (background) return background;
      if (element === owner) break;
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

  async function urlPNG(source) {
    const url = new URL(source, document.baseURI);
    if (!['http:', 'https:', 'data:', 'blob:'].includes(url.protocol)) throw new Error('Unsupported image URL');
    let blob;
    if (['data:', 'blob:'].includes(url.protocol)) {
      const response = await fetch(url.href);
      if (!response.ok) throw new Error('Image fetch failed');
      blob = await response.blob();
    } else {
      blob = await new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method: 'GET', url: url.href, responseType: 'blob',
          anonymous: true, timeout: 15000,
          onload: response => {
            if (response.status < 200 || response.status >= 300 ||
                !response.response?.size) reject(new Error('Image fetch failed'));
            else resolve(response.response);
          },
          onerror: reject, ontimeout: reject, onabort: reject
        });
      });
    }
    const objectURL = URL.createObjectURL(blob);
    try {
      const decoded = new Image();
      decoded.src = objectURL;
      await decoded.decode();
      return await pngBlob(decoded);
    } finally {
      URL.revokeObjectURL(objectURL);
    }
  }

  async function loadPNG(source) {
    if (source.url) return urlPNG(source.url);
    try {
      return await pngBlob(source.element);
    } catch (error) {
      if (source.kind === 'frame') throw error;
      return urlPNG(source.element.currentSrc || source.element.src);
    }
  }

  async function copyMedia(source) {
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function')
        throw new Error('Image clipboard unavailable');
      await navigator.clipboard.write([new ClipboardItem({
        'image/png': loadPNG(source)
      })]);
      showToast(source.kind === 'frame' ? 'Video frame copied' : source.kind === 'thumbnail' ? 'Thumbnail copied' : 'Image copied');
    } catch (error) {
      showToast('Unable to copy media');
      console.warn('HoverCopy: media clipboard write failed', error);
    }
  }

  window.addEventListener('keydown', e => {
    if (!e.ctrlKey || e.altKey || e.shiftKey || e.metaKey ||
        !['c', 'x'].includes(e.key.toLowerCase()) || e.repeat || e.isComposing ||
        e.defaultPrevented || !cursor) return;
    if (window.getSelection()?.toString()) return;
    const active = e.composedPath()[0];
    const hit = document.elementFromPoint(...cursor);
    const editable = el => el instanceof Element &&
      (el.isContentEditable || el.closest('input, textarea, select, [role="textbox"]'));
    if (editable(active) || editable(hit)) return;
    if (e.key.toLowerCase() === 'x') {
      const source = mediaSource(hit);
      if (!source) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      void copyMedia(source);
      return;
    }
    const link = hit?.closest('a[href], area[href]');
    if (!link) return;
    let url;
    try { url = new URL(link.getAttribute('href'), document.baseURI); }
    catch { return; }
    if (!['http:', 'https:'].includes(url.protocol)) return;
    try {
      GM_setClipboard(url.href, 'text');
      e.preventDefault();
      e.stopImmediatePropagation();
      showToast('Link copied');
    } catch (error) {
      console.warn('HoverCopy: clipboard write failed', error);
    }
  }, true);
})();