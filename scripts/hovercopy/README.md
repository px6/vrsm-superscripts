# HoverCopy v1.0.1

Hover over a hyperlink and press **Ctrl+C** to copy its absolute HTTP(S) destination URL. A small confirmation appears in the bottom-right corner.

## Installation

Copy [hovercopy.user.js](hovercopy.user.js) into Tampermonkey or a compatible userscript manager, save, and reload the website.

## Behavior

- Works on genuine links, including linked images and relative URLs.
- Preserves normal copying when text is selected, an editable field is focused or hovered, or no eligible link is under the pointer.
- Ignores ordinary buttons and non-HTTP(S) destinations.
- Requires pointer movement within the page before the first copy.

## Permissions and limitations

Runs on HTTP(S) pages and uses GM_setClipboard only after the keyboard shortcut. Reads the hovered link and selection locally; no network requests, storage, or external dependencies. Adds a temporary confirmation element to the page. Browser tabs, the address bar, restricted browser pages and links inside inaccessible shadow DOM are not supported. Sites or frames that block userscripts may not work. Browser behavior has not yet been verified manually.

MIT licensed.

Developed by [Pax Red](https://pax.red) at [VRSM Labs](https://vrsm.eu/).
