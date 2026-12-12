# Narrative Archive: first release slice

The Between’s Navigation Terminal keeps the `#index` route, former links, search, and map. Open Narrative Archive from the terminal or the archive room. The separate `#archive` UI holds the local reading desk and existing exploration history and favorites. The modal pauses the scene and returns to the original navigation entry or room. Without WebGL, the terminal and archive remain usable.

The reading desk stores one UTF-8 TXT/Markdown document (up to 512 KiB) and its scroll position in versioned browser-local storage, separate from visits and game saves. Markdown is shown as literal source to preserve text and avoid interpreting embedded markup. A successful import replaces the desk copy only; submitted files are neither modified nor uploaded. Browser clearing or storage denial can remove or prevent saved state, so keep the original file.

Acceptance: run `npm run check`, `npm test`, `npm run portal:check`, `npm run build:static`, and the existing Chromium Between workflow. Chromium covers navigation, original pose on return, reload, Back/Forward, invalid input, portrait/landscape and no WebGL. Full literary registry, original asset inventory, multi-work library, chapter editor, backups for manuscripts and WBS visual work are separate milestones.
