// ==UserScript==
// @name         VRSM ChatGPT Enhancements
// @namespace    https://vrsm.eu/
// @version      1.0.1
// @description  Restore familiar browser navigation and add modular ChatGPT enhancements. By VRSM Labs.
// @author       Pax Red
// @homepageURL  https://vrsm.eu/
// @license      MIT
// @match        https://chatgpt.com/*
// @grant        GM_openInTab
// @run-at       document-start
// ==/UserScript==

(() => {
    'use strict';

    const config = {
        newChatTabNavigation: true,
    };

    function initNewChatTabNavigation() {
        function isNewChatButton(event) {
            const button = event.target instanceof Element
                ? event.target.closest('button')
                : null;
            if (!button) return false;
            const label = (button.getAttribute('aria-label') ||
                button.textContent || '').trim().replace(/\s+/g, ' ');
            return /^(New chat|Neuer Chat)$/i.test(label) &&
                !button.disabled;
        }

        function handleNavigation(event) {
            const middle = event.type === 'auxclick' && event.button === 1;
            const modified = event.type === 'click' && event.button === 0 &&
                (event.ctrlKey || event.metaKey);
            if ((!middle && !modified) || event.altKey || !isNewChatButton(event)) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            GM_openInTab('https://chatgpt.com/', { active: event.shiftKey, insert: true });
        }

        // Suppress middle-button autoscroll without touching ordinary clicks.
        window.addEventListener('mousedown', event => {
            if (event.button === 1 && isNewChatButton(event)) event.preventDefault();
        }, true);
        window.addEventListener('click', handleNavigation, true);
        window.addEventListener('auxclick', handleNavigation, true);
    }

    const modules = { newChatTabNavigation: initNewChatTabNavigation };
    for (const [name, init] of Object.entries(modules)) {
        if (config[name]) init();
    }
})();
