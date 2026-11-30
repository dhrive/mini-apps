# Mini Apps

A home for small phone apps. Each app is a web app you can add to your home screen.

Live at: https://dhrive.github.io/mini-apps/

## How it's laid out

- `index.html` – the launcher page that lists every app
- `template/` – a starter app to copy (a tap counter that saves and works offline)
- Each new app gets its own folder, e.g. `dice/`, opened at `https://dhrive.github.io/mini-apps/dice/`

Score Wheel lives in its own repo (`score-wheel`) and is linked from the launcher.

## Add a new app

1. Copy the three files in `template/` into a new folder, e.g. `dice/`.
2. In `dice/manifest.json`, change `name` and `short_name`.
3. In `dice/index.html`, change the `<title>` and `apple-mobile-web-app-title`, then build your app.
4. In `dice/sw.js`, change `template` to `dice` in both places, so each app keeps its own offline copy.
5. In the main `index.html`, add a line to the `APPS` list.

## Add an app to your phone

Open its link in Safari (iPhone) or Chrome (Android), then Share → Add to Home Screen.
