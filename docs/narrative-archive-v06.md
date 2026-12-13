# Narrative Archive · public catalog and private shelves

The previous release already supplies room routes, the Navigation Terminal,
the exploration log and a working reader. They are reused rather than rebuilt.
The second slice adds the missing connection from the archive workspace to
the existing public visual novel, with a durable work route
`#archive=NA-006` and an explicit return from the hosted adaptation.
`archive-catalog.js` stores only public adaptation references; names and URLs
resolve through the existing spatial and portal registries. No manuscript or
new visual asset ships in the public catalog. The standalone Story source and
save keys are unchanged.

The browser-local shelf now accepts multiple UTF-8 TXT/Markdown files,
deduplicates identical decoded text, searches titles and text, remembers
progress per copy, and supports individual deletion, export and validated
restore. A v1 copy and its reading position migrate to v2; a failed data write
cannot replace the previous shelf. Browser storage is not encrypted and
backs up neither automatically nor across devices. An exported backup contains
the full text and must be handled accordingly. Manuscript copies, exploration
history and game saves are independent.

Verification: `npm run check`, `npm test`, `npm run portal:check`,
`npm run build:static`, and the Between Chromium suite. New fixtures are
fictional and cover the v1 migration, deduplication, title/body search,
individual deletion, backup/restore, adaptation launch and return. Existing
tests cover no WebGL, mobile layouts/orientation, the CF entry, world routes,
navigation controls and Story save compatibility.

Out of scope: publishing private originals or images, declaring versions
equivalent without comparing the source, automatic DOCX import, speculative
world links, decorative room expansion and WBS art. A private asset audit is
not part of this public repository.
