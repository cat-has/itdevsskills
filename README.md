# DevSkills 200

A searchable checklist, learning roadmap and progress tracker for 200 essential developer and IT skills. Installable, works offline, no account needed.

Live demo: https://cat-has.github.io/itdevsskills/

## Features

- 200 curated skills in 10 categories (Frontend, Backend, Databases, DevOps, Cloud, Security, Testing & Quality, Architecture, Tools & Workflow, Soft Skills), each with a short description and a level (Beginner, Intermediate, Advanced)
- Skills view: grid or list, search, and filters for category, level and status
- Roadmap view: every category laid out as a path from beginner to advanced
- Progress view: mastered ring, per-category bars, "Up next" suggestions
- Mark each skill as Not started, Learning or Mastered
- Backup: export, import and reset your progress
- Light and dark themes
- Micro-interactions: self-drawing check on Mastered, status icon swap, confetti on category completion and at 25/50/75/100% overall, number pop-ins, sliding toasts, light 3D card tilt, skeleton loader with staggered reveal. All of it is switched off when the device is set to reduce motion.
- Accessibility: labelled icon buttons and status buttons, full keyboard use (Tab, Enter, Space, Escape closes dialogs and clears search), focus kept clear of the tab bar, and WCAG AA contrast checked for text and UI boundaries in both themes.
- UX details: 48 px (52 px on touch) status buttons, instant visual response on tap, search highlighting with a gentle results settle, and a shared set of easing curves (decelerate in, ease-in-out for moves, accelerate out, spring for feedback).
- Works offline once loaded, with an update prompt when a new version is available

## Privacy

100% private: your progress never leaves your device.

- Progress and settings are stored only in your browser's localStorage (`devskills200.v1` and `devskills200.prefs`).
- No data is sent to any server. No accounts, no cookies, no analytics, no tracking, no third-party scripts or fonts.
- No personal information is collected.
- Delete everything any time: Progress, then "Delete my data". You can also export a backup first.
- Full text: [privacy.html](privacy.html) and [terms.html](terms.html), linked from the app footer. Both work offline.
- Note: the site is hosted on GitHub Pages, which may log request metadata such as IP addresses under GitHub's own policy. The app adds nothing on top of that.

## How to install (Add to Home Screen)

iPhone / iPad (Safari):
1. Open the live demo in Safari.
2. Tap the Share button.
3. Tap "Add to Home Screen", then "Add".

Android (Chrome):
1. Open the live demo in Chrome.
2. Tap the Install button in the app header, or open the browser menu and choose "Install app" / "Add to Home screen".

Desktop (Chrome / Edge):
1. Open the live demo.
2. Click the install icon in the address bar, or the Install button in the app header.

## How progress is saved

Your progress is stored in your browser's localStorage on your own device. Nothing is uploaded and there is no account.

- It survives reloads, going offline and closing the app.
- It is per browser and per device. It does not sync between devices.
- Clearing site data or uninstalling the browser removes it, so use Export in the Progress view to keep a backup file, and Import to restore it.

## Run locally

Service workers need HTTPS or localhost:

    python3 -m http.server 8080
    # open http://localhost:8080

## Deploy to GitHub Pages

Put the contents of this folder at the top level of the `itdevsskills` repo (so `index.html` is at the repo root, with the `icons/`, `css/` and `js/` folders beside it), then enable Pages for the branch. All paths are relative, so the `/itdevsskills/` subpath works.

`robots.txt` and `.well-known/assetlinks.json` are only read at a domain root, so they have no effect on a project site.

## Updating

Bump `VERSION` in `sw.js` whenever you change any file. Returning users see a "new version is ready" bar and tap Refresh. The bar only appears when the service worker has actually changed.

## Editing the skills

Edit the `RAW` object in `js/skills.js`. Each entry is `[name, description, level]` with level `B`, `I` or `A`. Skill IDs follow order and saved progress is keyed by ID, so append rather than reorder once people have progress saved.

## Project layout

    index.html  privacy.html  terms.html  sw.js  manifest.webmanifest  offline.html
    css/  js/ (skills.js data, fx.js effects, app.js, legal.js)  icons/  images/  screenshots/
