# LinkedIn Clipboard Image Paste

v1.1.1

I rarely post on [LinkedIn](https://www.linkedin.com/), but recently felt like sharing an update on [SY-01](https://pax.red/archive/sy-01), my artificial life simulation. While putting the post together, I realized I couldn't simply paste screenshots from my clipboard.

Here's a little something to fix that.

## Installation

Copying and pasting the script into your userscript manager works just fine. Here's how:

1. Install a userscript manager that supports page-context execution (e.g. [Violentmonkey](https://violentmonkey.github.io/) or [Tampermonkey](https://www.tampermonkey.net/)).
2. Open [linkedin-clipboard-image-paste.user.js](linkedin-clipboard-image-paste.user.js).
3. Copy the entire script into a new userscript, save it and enable it.
4. Reload LinkedIn.

## How to use it

### First image

1. Open LinkedIn's post composer and click inside the text area so the cursor is active.
2. Copy a screenshot or image to your clipboard.
3. Press Ctrl+V. The media editor should open with the pasted image.

### Adding more images

1. Copy the next image to your clipboard.
2. While the media editor is open, press Ctrl+V again. You may not see any immediate feedback.
3. Immediately click the circular **+** button at the bottom right of the editor. The pending image should appear.
4. Repeat the paste-and-click process for each additional image.

The script holds pending clipboard images for up to five seconds, so click the **+** button shortly after pasting. If the image does not appear, paste it again and retry.

Review the images, click **Next**, and finish your post as usual.

## Implementation and privacy

The script reads image files from user-triggered paste events. It uses a DataTransfer object and native input/change events to pass those images to LinkedIn's existing uploader. It intercepts file-input click and showPicker calls while an image is pending, and searches for dynamically created file inputs.

The script declares no privileged userscript grants, matches only https://www.linkedin.com/*, and does not contain its own external network requests or persistent storage. LinkedIn handles image upload and processing through its normal interface. The script does not automatically publish a post.

## Compatibility and limitations

- Requires a browser and userscript manager supporting the relevant page-context APIs.
- Depends on LinkedIn's current interface and media-input behavior.
- English and selected German media-button labels are recognized.
- Page-level file-input method interception applies across matched LinkedIn pages; uploader identification is heuristic.
- Non-JPEG and non-WebP clipboard images currently receive a .png filename even when their original MIME type differs.
- Browser and userscript-manager compatibility has not been exhaustively validated.

This is an independent utility, not affiliated with or endorsed by LinkedIn.

[MIT license](../../LICENSE)

Developed by [Pax Red](https://pax.red) at [VRSM Labs](https://vrsm.eu/).

**Upgrade note:** The namespace changed from `vrsm.cc` to `https://vrsm.eu/`. Replace the existing installed script rather than installing a duplicate.
