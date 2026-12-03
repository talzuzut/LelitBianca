# Bianca × Canopy shot profiler

A single-page web app that turns a Canopy bag's AG number (67–95) and a chosen recipe style (spring lever, blooming, allongé, turbo, Slayer-style, classic flat) into an espresso recipe and paddle plan for the Lelit Bianca V3. It runs fully in the browser, with no build step and no dependencies.

## Run it on your iPhone

1. Push this repo to GitHub.
2. In the repo, open **Settings → Pages**, set the source to **Deploy from a branch**, pick `main` and `/ (root)`, and save.
3. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.
4. Open that address in Safari, then tap **Share → Add to Home Screen**.

It opens full-screen like an app and works offline after the first load.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The whole app (markup, styles, recipe engine, UI) |
| `manifest.webmanifest` | Name, icons and colours for the home-screen app |
| `sw.js` | Offline cache |
| `icons/` | Home-screen icons |

## Updating

Edit `index.html`, then change `CACHE` in `sw.js` (for example to `bianca-profiler-v6-1`). Phones then pick up the new version the next time they open the app online.

## Notes

- Saved bags and recorded shots live in the browser's storage for this address. A different address starts with empty lists.
- Recipe values are starting points based on Scott Rao's one-recipe-per-roast-level approach. Adjust them by taste.
- The font loads from Google Fonts. Offline, the app uses the system font.
