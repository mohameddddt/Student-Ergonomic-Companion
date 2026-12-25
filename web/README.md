# Website (React)

The redesigned website ("field manual" design), built with React and Vite. It is replacing [`../website/`](../website/) page by page; until a page is rebuilt, its React page links to the current version.

| Page | Status |
|---|---|
| Home (`index.html`) | Rebuilt |
| Desk check, posture, stretches, habits, help, accessibility, privacy | Placeholder that links to `../website/<page>.html` |

## Run

```bash
cd web
npm install
npm run dev          # http://localhost:5173/  (also serves ../app, ../website and ../shared)
npm run build        # static files in web/dist/
npm run check:i18n   # every string exists in English, French and Arabic
```

## How it fits together

- **One HTML file per page** (`index.html`, `desk-check.html`, ...), each mounting its own React entry from `src/entries/`. Page URLs and in-page anchors stay the same as the current site, and any static host works without a router fallback.
- **Settings** go through `public/prefs.js` (a copy of `website/js/prefs.js`), which applies them before the first paint. The storage key is the same, so text size, theme, contrast, colour-blind colours, readable font, underlined links, reduced motion, read aloud and language carry over between the two sites.
- **Strings**: `src/i18n/shell.js` holds the header, footer and accessibility-panel strings, generated from `website/js/strings.js`; each page has its own dictionary (`src/i18n/home.js`). Write `*words*` to set them in the italic display face.
- **Shared engines** in `../shared/` (desk check, posture, stretches, habits) attach themselves to `window` and can be imported as-is when the tool pages are rebuilt.
