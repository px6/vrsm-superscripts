// ==UserScript==
// @name         LinkedIn Clipboard Image Paste
// @namespace    https://vrsm.eu/
// @version      1.1.1
// @description  Paste clipboard images into LinkedIn posts. By VRSM Labs.
// @author       Pax Red
// @homepageURL  https://vrsm.eu/
// @license      MIT
// @match        https://www.linkedin.com/*
// @grant        none
// @inject-into  page
// @run-at       document-start
// ==/UserScript==
(() => {
    'use strict';
    let pending = null, expiry = 0;
    const log = (...args) => console.log('[LinkedIn Paste]', ...args);
    function notify(message) {
        log(message);
        const t = document.createElement('div');
        t.textContent = message;
        Object.assign(t.style,{position:'fixed',bottom:'24px',right:'24px',padding:'12px 18px',background:'#171717',color:'#fff',borderRadius:'8px',zIndex:'2147483647'});
        document.body.append(t);
        setTimeout(() => t.remove(), 3500);
    }
    const visible = el => el.getClientRects().length > 0;
    const mediaButton = () => [...document.querySelectorAll('button')].find(b => visible(b) && !b.disabled && /^(media|add media|add photo|add image|add more photos|medien|medien hinzufügen)$/i.test((b.getAttribute('aria-label')||b.title||b.textContent).trim()));
    const imageInput = el => el instanceof HTMLInputElement && el.type === 'file' && (!el.accept || /image|\.png|\.jpe?g|\.webp/i.test(el.accept));
    function attach(input) {
        if (!pending || Date.now()>expiry || !imageInput(input)) return false;
        const files = pending;
        pending = null;
        const dt = new DataTransfer();
        files.forEach(f => dt.items.add(f));
        input.files = dt.files;
        input.dispatchEvent(new Event('input',{bubbles:true,composed:true}));
        input.dispatchEvent(new Event('change',{bubbles:true,composed:true}));
        notify('Image passed to LinkedIn uploader');
        return true;
    }
    // Catch the native file picker before it opens.
    const click = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function(...args) {
        if (attach(this)) return;
        return click.apply(this,args);
    };
    const picker = HTMLInputElement.prototype.showPicker;
    if (picker) HTMLInputElement.prototype.showPicker = function(...args) {
        if (attach(this)) return;
        return picker.apply(this,args);
    };
    window.addEventListener('click', e => {
        if (pending && imageInput(e.target) && Date.now()<=expiry) {
            e.preventDefault(); e.stopImmediatePropagation(); attach(e.target);
        }
    },true);
    window.addEventListener('paste', e => {
        const files = [...(e.clipboardData?.files||[])].filter(f=>f.type.startsWith('image/'));
        if (!files.length) for (const i of e.clipboardData?.items||[]) {
            if(i.kind==='file' && i.type.startsWith('image/')) {const f=i.getAsFile();if(f)files.push(f);}
        }
        if (!files.length) return;
        const button = mediaButton();
        const dialog = e.target?.closest?.('[role="dialog"], [aria-modal="true"], .share-box');
        if (!button && !dialog && !location.pathname.startsWith('/sharing/compose')) return;
        e.preventDefault(); e.stopImmediatePropagation();
        pending = files.map((f,i)=>new File([f], 'clipboard-'+Date.now()+'-'+i+'.'+(f.type==='image/jpeg'?'jpg':f.type==='image/webp'?'webp':'png'),{type:f.type}));
        // Give the + button a few seconds to catch the pasted image.
        expiry = Date.now()+5000;
        log('Clipboard image detected',pending.length,button);
        const old = new Set(document.querySelectorAll('input[type="file"]'));
        if(button) button.click();
        if (!pending) return;
        // LinkedIn takes a moment to create its uploader.
        const start = Date.now();
        const poll = setInterval(()=>{
            if(!pending){clearInterval(poll);return;}
            const inputs=[...document.querySelectorAll('input[type="file"]')].filter(imageInput);
            const input=inputs.find(i=>!old.has(i)) || inputs.find(i=>i.closest('[role="dialog"], [aria-modal="true"]'));
            if(input){clearInterval(poll);attach(input);return;}
            if(Date.now()-start>1200){
                const specific=inputs.filter(i=>i.accept && /image|\.png|\.jpe?g/i.test(i.accept));
                if(specific.length===1){clearInterval(poll);attach(specific[0]);return;}
            }
            if(Date.now()>expiry){clearInterval(poll);pending=null;notify("Couldn't attach image. Return to the post composer and try again.");}
        },100);
    },true);
    log('v1.1.0 loaded');
})();