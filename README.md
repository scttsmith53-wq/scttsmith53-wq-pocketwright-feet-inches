# Pocketwright: Feet & Inches

An offline builder's calculator for feet, inches and fractions. A Pocketwright by Infinity Digital Development app. The developer and seller is Scott Smith.

- Exact rational arithmetic (BigInt): answers are rounded only for display, to 1/8, 1/16, 1/32 or 1/64 inch, and the app says when it rounded.
- Length × number = length, length × length = sq ft, × a third length = cu ft / cu yd, length ÷ length = count.
- Layout tools: on-center spacing (member count and marks), divide a span, equal gaps (balusters, pickets).
- Metric input and output. No network (CSP `connect-src 'none'`), no analytics, no ads, no accounts.

## Layout
| Path | What |
|---|---|
| `www/` | The app (static HTML/CSS/JS, no build step). `js/engine.js` + `js/rational.js` hold the math. |
| `test/` | Unit tests: `npm test` (Node's built-in test runner). |
| `android/`, `ios/` | Capacitor 8 native projects (generated; `npx cap sync` copies `www/` in). |
| `store/` | Listing copy, screenshots, store icons, UI-text export used for review. |
| `scripts/` | `make_assets.py` (icons and splash), `make_screenshots.py` (store screenshots), `build_store_text.py`. |
| `design/` | Screenshot caption frame and Play feature graphic templates. |
| `SUBMISSION.md` | What is left before the stores. |
| `BUILD-SETUP.md` | What Scott must create (accounts, keystore, API key, repo secrets). Do not set these up from this repo. |
| `.github/workflows/` | GitHub Actions to build a signed Android App Bundle and to archive and upload the iOS app to TestFlight. They read credentials from repo secrets only. |

## Run locally
`npm run serve`, then open http://localhost:8080.
