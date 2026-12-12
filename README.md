# DevSkills 200

A searchable checklist, learning roadmap and progress tracker for 200 essential developer and IT skills. Local-first, installable, works offline. No build step, no dependencies.

Live: https://cat-has.github.io/itdevsskills/

## What's inside

- **200 curated skills** in 10 categories (20 each): Frontend, Backend, Databases, DevOps, Cloud, Security, Testing & Quality, Architecture, Tools & Workflow, Soft Skills. Each has a description and a level (Beginner 55, Intermediate 99, Advanced 46). Data lives in `js/skills.js`.
- **Skills view**: grid or list, search, and filters for category, level and status. Filters are reflected in the URL, e.g. `#skills?cat=security&level=Beginner`.
- **Roadmap view**: every category ordered Beginner to Advanced as a path; tap a skill's status to cycle it.
- **Progress view**: mastered ring, per-category bars, "Up next" suggestions, backup export/import and reset.
- **PWA**: precached app shell, custom offline page, update prompt, install button, iOS hints, shortcuts.

Progress is stored in `localStorage` on the device. Nothing is uploaded.

## Run locally

Service workers need HTTPS or `localhost`:

    python3 -m http.server 8080
    # open http://localhost:8080

## Deploy to GitHub Pages

Put the contents of this folder at the top level of the `itdevsskills` repo (so `index.html` is at the root), then enable Pages for the branch. All paths are relative, so the `/itdevsskills/` subpath works.

`robots.txt` and `.well-known/assetlinks.json` are only read at the domain root, so they have no effect on a project site. Use a custom domain or a `cat-has.github.io` user-site repo if you need them (for example for a Play Store TWA).

## Updating

Bump `VERSION` in `sw.js` whenever you change any file. Users see a "new version is ready" bar and tap Refresh.

## Editing the skills

Edit the `RAW` object in `js/skills.js`. Each entry is `[name, description, level]` with level `B`, `I` or `A`. Skill IDs are assigned by order, and saved progress is keyed by ID, so **append or reorder carefully** after people have progress saved, or bump the storage key in `js/app.js`.

## Push notifications (VAPID)

`sw.js` already handles `push` and `notificationclick`. You need a push server:

    npx web-push generate-vapid-keys

- Put the **public** key in the client and pass it to `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })`.
- Keep the **private** key on your server only. Never commit it.
- Payload shape: `{ "title": "DevSkills 200", "body": "…", "url": "./#progress" }`.

## Play Store (Trusted Web Activity)

Edit `.well-known/assetlinks.json` (package name and signing certificate SHA-256) and serve it at `/.well-known/assetlinks.json` on your domain root.

## Assets

Icons, favicons, splash images and the Open Graph image were rendered with Pillow from one mark (`</>`). Maskable icons keep the glyph inside the safe zone. `screenshots/` are real captures of the running app. The Open Graph and Twitter tags in `index.html` point at `https://cat-has.github.io/itdevsskills/`.

iOS splash images are in `images/splash-*.png`. To use them add `<link rel="apple-touch-startup-image" ...>` tags with matching `media` queries for each device size.
