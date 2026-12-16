// ==UserScript==
// @name         HoverCopy
// @namespace    https://vrsm.eu/
// @version      1.0.1
// @description  Copy the URL under your cursor with Ctrl+C. By VRSM Labs.
// @author       Pax Red
// @homepageURL  https://vrsm.eu/
// @license      MIT
// @match        http://*/*
// @match        https://*/*
// @grant        GM_setClipboard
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

  function showToast() {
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
      toast.textContent = 'Link copied';
      document.documentElement.append(toast);
    }
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.remove(), 1300);
  }

  window.addEventListener('keydown', e => {
    if (!e.ctrlKey || e.altKey || e.shiftKey || e.metaKey ||
        e.key.toLowerCase() !== 'c' || e.repeat || e.isComposing ||
        e.defaultPrevented || !cursor) return;
    if (window.getSelection()?.toString()) return;
    const active = e.composedPath()[0];
    const hit = document.elementFromPoint(...cursor);
    const editable = el => el instanceof Element &&
      (el.isContentEditable || el.closest('input, textarea, select, [role="textbox"]'));
    if (editable(active) || editable(hit)) return;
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
      showToast();
    } catch (error) {
      console.warn('HoverCopy: clipboard write failed', error);
    }
  }, true);
})();
