# ChatGPT Enhancements

Version 1.0.1

A modular userscript for ChatGPT. Install the contents of `chatgpt-enhancements.user.js` in Tampermonkey or a compatible userscript manager, then reload chatgpt.com.

## New Chat Tab Navigation

- Normal click: unchanged.
- Middle-click or Ctrl/Cmd-click: open a fresh ChatGPT home page in a background tab.
- Ctrl/Cmd+Shift-click: open a foreground tab.

Set `config.newChatTabNavigation` to false to disable this module. Future modules can register in the modules object.

Uses delegated capture listeners to handle dynamically rendered buttons. Matches English and German New chat button labels; changes to markup or localization may require updates. Opens the default ChatGPT home page, not necessarily the current project or workspace context. Requires GM_openInTab support. Reads button labels and mouse modifiers only; no conversation data is collected or transmitted. Does not replace DOM elements or modify React. Live browser behavior has not been verified.

Developed by [Pax Red](https://pax.red) at [VRSM Labs](https://vrsm.eu/).
