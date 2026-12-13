# Bianca × Canopy shot profiler

A web app for the Lelit Bianca V3. Pick your Canopy bag's colour, and it shows only the recipes that suit that roast, with a step-by-step paddle plan and a live shot guide. It runs fully in the browser, with no build step, no backend and no dependencies.

The reasoning behind every recipe is in [`knowledge.md`](knowledge.md).

## Run it on your iPhone

1. In the repo, open **Settings → Pages**, set the source to **Deploy from a branch**, pick `main` and `/ (root)`, and save.
2. After a minute the site is live at `https://<your-username>.github.io/<repo-name>/`.
3. Open that address in Safari, then tap **Share → Add to Home Screen**.

It opens full-screen like an app and works offline after the first load.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Markup and styles |
| `app.js` | UI, saved state, live shot guide |
| `recipes.js` | Canopy series ranges, recipes, fit rules, taste fixes (no UI) |
| `knowledge.md` | All the research behind the recipes, with sources |
| `manifest.webmanifest` | Name, icons and colours for the home-screen app |
| `sw.js` | Offline cache |
| `icons/` | Home-screen icons |

## Updating

Edit the files, then change `CACHE` in `sw.js` (for example to `bianca-profiler-v7-1`). App files load network-first, so phones pick up changes the next time they open the app online.

To change a recipe, edit `recipes.js` and the matching part of section 5 in `knowledge.md`.

## Saved data

- The app remembers your last colour, AG per colour, drink, recipe, tweaks, dose and paddle calibration, and restores them when you open it.
- Data lives in the browser's storage for this address under `bianca.v7.*` keys. All GitHub Pages sites under one account share that storage, which is why the keys are prefixed.
- On iPhone, the Home Screen app has its own storage, separate from Safari. Use the installed app.
- **Bags → Export** saves a backup file; **Import** merges one back.
- Bags saved in v6 are converted automatically the first time v7 opens.

## Notes

- The font loads from Google Fonts. Offline, the app uses the system font.
- Recipe values are starting points. Adjust them by taste with Fine-tune or the Fix tab.
