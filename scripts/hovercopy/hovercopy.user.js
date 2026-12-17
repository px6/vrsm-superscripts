// ==UserScript==
// @name         HoverCopy
// @namespace    https://vrsm.eu/
// @version      1.1.1
// @description  Copy hovered links to the clipboard with Ctrl+C and images to the clipboard with Ctrl+X. By VRSM Labs.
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

  function imageSource(hit) {
    const [x, y] = cursor;
    const visibleAt = image => {
      if (!image?.complete || !image.naturalWidth) return false;
      const rect = image.getBoundingClientRect();
      const style = getComputedStyle(image);
      return rect.width > 0 && rect.height > 0 &&
        x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom &&
        style.visibility === 'visible' && Number(style.opacity) > 0;
    };
    const direct = hit?.closest('img');
    if (visibleAt(direct)) return direct;
    const owner = hit?.closest('a[href], button, [role="link"], [role="button"]');
    if (!owner) return null;
    const stack = document.elementsFromPoint(x, y);
    for (const element of stack) {
      const image = element.closest('img');
      if (image && owner.contains(image) && visibleAt(image)) return image;
    }
    const candidates = [...owner.querySelectorAll('img')].filter(visibleAt);
    return candidates.length === 1 ? candidates[0] : null;
  }

  function pngBlob(image) {
    return new Promise((resolve, reject) => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        if (!canvas.width || !canvas.height) throw new Error('Empty image');
        canvas.getContext('2d').drawImage(image, 0, 0);
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG conversion failed')), 'image/png');
      } catch (error) {
        reject(error);
      }
    });
  }

  async function loadPNG(image) {
    try {
      return await pngBlob(image);
    } catch (error) {
      const url = new URL(image.currentSrc || image.src, document.baseURI);
      if (!['http:', 'https:'].includes(url.protocol)) throw error;
      const blob = await new Promise((resolve, reject) => {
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
  }

  async function copyImage(image) {
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function')
        throw new Error('Image clipboard unavailable');
      await navigator.clipboard.write([new ClipboardItem({
        'image/png': loadPNG(image)
      })]);
      showToast('Image copied');
    } catch (error) {
      showToast('Unable to copy image');
      console.warn('HoverCopy: image clipboard write failed', error);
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
      const image = imageSource(hit);
      if (!image) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      void copyImage(image);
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
