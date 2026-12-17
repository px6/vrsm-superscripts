# HoverCopy v1.2.2

Copy hovered links, images, GIF frames and video thumbnails or frames directly to your clipboard.

| Shortcut | Action |
| --- | --- |
| Ctrl+C | Copy the hovered hyperlink’s absolute HTTP(S) URL to the clipboard. |
| Ctrl+X | Copy the hovered image, GIF frame, video thumbnail or video frame to the clipboard as PNG image data. |

A small confirmation appears in the bottom-right corner.

## Installation

Copy [hovercopy.user.js](hovercopy.user.js) into Tampermonkey or a compatible userscript manager, save, and reload the website.

## Behavior

- Works on genuine links, including linked images and relative URLs.
- Copies loaded HTML images, including linked images and images under clickable overlays within the same link or button, without removing them from the page.
- Detects loaded videos, their poster thumbnails, and single-URL CSS background images dynamically, including clickable overlays where possible.
- Captures the current video frame when available; uses the poster for unstarted videos with a poster.
- Preserves normal copying and cutting when text is selected, an editable field is focused or hovered, or no eligible target is under the pointer.
- Resolves the hovered target from live pointer coordinates first, using browser hover state as a fallback.
- Detects media beneath player controls where possible and displays feedback inside supported fullscreen containers.
- Copies links without waiting for media retrieval. New eligible copy requests cancel pending media retrieval within the same page.
- Limits media operations to 10 seconds and provides feedback when no image is available.

## Permissions and limitations

Runs on HTTP(S) pages. Uses GM_setClipboard for links and the browser Clipboard API for PNG image data. For poster and background URLs or when direct image conversion fails, GM_xmlhttpRequest can retrieve the image from its HTTP(S) URL using an anonymous request. Same-origin image requests can use the site's existing session. The wildcard connect permission supports images hosted on different domains. Network retrieval occurs only after the image shortcut is invoked. No persistent storage or external dependencies.

Image clipboard support requires a compatible browser and secure context. Cross-origin retrieval may fail due to server restrictions or authentication requirements. GIFs and other animated images are copied as a static PNG, not an animated GIF. Canvas may capture the first animation frame instead of the currently displayed frame. DRM-protected or cross-origin video frames may be unavailable. Complex CSS backgrounds, inline SVG elements, inaccessible shadow DOM, restricted browser pages and unsupported frames are not covered. Browser clipboard behavior depends on focus, clipboard permissions, frame policies and userscript manager support. Native fullscreen video controls and protected streams may restrict access. Keyboard shortcuts are delivered to the active browser window and focused document; hovering over an inactive window does not activate it.

MIT licensed.

Developed by [Pax Red](https://pax.red) at [VRSM Labs](https://vrsm.eu/).