# Daybreak PWA

Daily intentions and tasks. Local-first, installable, works offline. No build step.

## Run locally

Service workers need HTTPS or `localhost`:

    python3 -m http.server 8080
    # open http://localhost:8080

## Deploy

Any static host over HTTPS (Netlify, Cloudflare Pages, GitHub Pages, Firebase Hosting).
If you host in a subfolder, `start_url`, `scope` and `id` in `manifest.webmanifest` are already relative.
Serve `sw.js` with `Cache-Control: no-cache` so updates are picked up.

## GitHub Pages

Live URL: https://cat-has.github.io/itdevsskills/ . Push the contents of the `daybreak/` folder to the repo root (so `index.html` is at the top level) and enable Pages. All paths are relative, so the `/itdevsskills/` subpath works. `robots.txt` and `.well-known/assetlinks.json` are only read at the domain root, so they have no effect on a project site.

## Updating

Bump `VERSION` in `sw.js`. Users see a "new version is ready" bar and tap Refresh.

## Push notifications (VAPID)

The service worker already handles `push` and `notificationclick`. You need a push server:

    npx web-push generate-vapid-keys

- Put the **public** key in the client and pass it to `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })`.
- Keep the **private** key on your server only. Never commit it.
- Send payloads like `{ "title": "Daybreak", "body": "Set your intention", "url": "./#today" }`.

The in-app "Enable reminders" button shows a local test notification without a server.

## Play Store (Trusted Web Activity)

Edit `.well-known/assetlinks.json`: set `package_name` and your signing certificate SHA-256, then serve it at `/.well-known/assetlinks.json` on your domain root.

## Social sharing

`og-image.png` (1200×630) sits in the root, with a copy in `images/`. The Open Graph and Twitter tags in `index.html` use `https://cat-has.github.io/itdevsskills/` (absolute URLs are required by scrapers).

## Regenerating icons

Icons, favicons, splash images and screenshots were rendered with Pillow from one mark (sunrise over a horizon). Maskable icons keep the glyph within the 80% safe zone. Replace screenshots with real captures before publishing for the best install UI.

## iOS splash images

`images/splash-*.png` are provided. To use them add `<link rel="apple-touch-startup-image" ...>` tags with matching `media` queries for each device size.
