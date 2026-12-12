# DevSkills 200

A free, offline-ready checklist of **200 essential developer and IT skills**. Search them, mark where you stand, follow a beginner-to-advanced roadmap and watch your progress grow.

**Live demo:** https://cat-has.github.io/itdevsskills/

## Features

- **200 curated skills** across 10 categories (Frontend, Backend, Databases, DevOps, Cloud, Security, Testing & Quality, Architecture, Tools & Workflow, Soft Skills), each with a short description and a level: Beginner, Intermediate or Advanced.
- **Track your progress**: mark every skill as *Not started*, *Learning* or *Mastered*.
- **Search and filter** by name, category, level and status. Switch between grid and list.
- **Roadmap**: each category laid out as a path from beginner to advanced.
- **Progress dashboard**: overall percentage, per-category progress and suggested next skills.
- **Works offline** once opened, and installs like a native app.
- **Light and dark mode**, following your device or switched by hand.
- **Private**: no account, no tracking, nothing is uploaded.
- **Backup and restore** your progress as a file.

## Install it (Add to Home Screen)

You can use DevSkills 200 right in the browser, or install it so it opens full-screen like an app and works without a connection.

**iPhone or iPad (Safari)**
1. Open the live demo link above in Safari.
2. Tap the **Share** button.
3. Choose **Add to Home Screen**, then tap **Add**.

**Android (Chrome)**
1. Open the live demo link.
2. Tap **Install** at the top of the page, or open the browser menu (⋮) and choose **Install app** (or **Add to Home screen**).

**Desktop (Chrome or Edge)**
1. Open the live demo link.
2. Click **Install** in the app header, or the install icon at the right of the address bar.

## How your progress is saved

- Progress is stored **only on your device**, in your browser's local storage. There is no server and no account.
- It stays after you close the app or go offline.
- It is **not synced** between devices, and clearing your browser's site data (or uninstalling the app) erases it.
- To keep a copy or move to another device, open **Progress** and use **Export backup**, then **Import backup** on the other device.
- **Reset progress** on the same screen starts over (export a backup first if you might want it back).

## Development

No build step and no dependencies. Serve the folder over HTTPS or `localhost`:

    python3 -m http.server 8080

- **Edit the skills** in `js/skills.js` (`[name, description, level]` entries). Saved progress is keyed by skill order, so avoid reordering once people are using the app.
- **Ship an update** by changing any file and bumping `VERSION` in `sw.js`. Returning users see a "new version is ready" bar; first-time visitors never do. GitHub Pages may cache `sw.js` for up to ~10 minutes.
- **Deploy** by putting this folder's contents at the top level of the repo and enabling GitHub Pages. All paths are relative, so the `/itdevsskills/` subpath works.
- `robots.txt` and `.well-known/assetlinks.json` are only read at a domain root, so they do nothing on a project site.
- Optional push notifications: `sw.js` already handles `push`; you would need your own server and VAPID keys (`npx web-push generate-vapid-keys`).
