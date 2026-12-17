# Changelog

## 1.2.2 (2026-12-17)

- Removed the shared clipboard lock so link copying no longer waits for media retrieval.
- Added cancellation of pending media retrieval when a newer eligible copy request is made within the same page.
- Simplified pointer hit testing and improved hyperlink resolution beneath overlays.
- Added a 10-second media operation timeout and clearer unavailable-image feedback.
- Ignore synthetic keyboard events while preserving native editing shortcuts.

## 1.2.1 (2026-12-17)

- Improved hover recovery after focus, viewport and layout changes.
- Improved media detection beneath player controls and link handling.
- Initialized shortcut handling earlier and improved fullscreen feedback and clipboard error reporting.
- Added same-origin image retrieval and protection against overlapping clipboard writes.

## 1.2.0 (2026-12-17)

- Added Ctrl+X support for video posters, video frames and single-URL CSS background images to the clipboard as PNG.
- Unified dynamic image and video detection, including animated GIF images copied as static PNG frames.

## 1.1.1 (2026-12-17)

- Fixed image detection when clickable wrappers or overlays intercept the pointer.

## 1.1.0 (2026-12-17)

- Added Ctrl+X to copy hovered images to the clipboard as PNG.
- Added anonymous cross-origin image retrieval fallback.
- Added image-specific clipboard feedback while preserving native editing shortcuts.

## 1.0.1 (2026-12-16)

- Standardized VRSM Labs branding and userscript metadata.

## 1.0.0 (2026-12-16)

- Initial release: copy hovered HTTP(S) links with Ctrl+C.