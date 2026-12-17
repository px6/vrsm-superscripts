# HoverCopy v1.1.1

Copy hovered links and images directly to your clipboard.

| Shortcut | Action |
| --- | --- |
| Ctrl+C | Copy the hovered hyperlink’s absolute HTTP(S) URL to the clipboard. |
| Ctrl+X | Copy the hovered image to the clipboard as PNG image data. |

A small confirmation appears in the bottom-right corner.

## Installation

Copy [hovercopy.user.js](hovercopy.user.js) into Tampermonkey or a compatible userscript manager, save, and reload the website.

## Behavior

- Works on genuine links, including linked images and relative URLs.
- Copies loaded HTML images, including linked images and images under clickable overlays within the same link or button, without removing them from the page.
- Preserves normal copying and cutting when text is selected, an editable field is focused or hovered, or no eligible target is under the pointer.
- Requires pointer movement within the page before the first copy.

## Permissions and limitations

Runs on HTTP(S) pages. Uses GM_setClipboard for links and the browser Clipboard API for PNG image data. If direct image conversion fails, GM_xmlhttpRequest can retrieve the image from its HTTP(S) URL using an anonymous request. The wildcard connect permission supports images hosted on different domains. Network retrieval occurs only after the image shortcut is invoked. No persistent storage or external dependencies.

Image clipboard support requires a compatible browser and secure context. Cross-origin retrieval may fail due to server restrictions or authentication requirements. Animated images are copied as a static PNG frame. CSS background images, inline SVG elements, inaccessible shadow DOM, restricted browser pages and unsupported frames are not covered. Browser clipboard behavior has not yet been verified manually.

MIT licensed.

Developed by [Pax Red](https://pax.red) at [VRSM Labs](https://vrsm.eu/).
