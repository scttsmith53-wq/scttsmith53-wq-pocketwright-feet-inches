# Pocketwright: Feet & Inches: submission checklist

Status: built and reviewed up to submission. **Nothing has been submitted, purchased or signed up for.**

Developer and seller: **Scott Smith**. The Apple and Google Play developer accounts go in his own name. Brand: **Pocketwright by Infinity Digital Development**. Apple will show "Scott Smith" as the seller; the brand name appears in the app name, listing and privacy policy. A numbered list of what Scott must create (API key, keystore, store records, repo secrets) is in `BUILD-SETUP.md`. Do not set those up from this repo.

## 1. Decisions and remaining account work
- [ ] **Developer accounts.** Apple Developer Program: $99 per year, enrolled as Scott Smith (individual). Google Play Console: $25 one-time, personal account in Scott Smith's name. Neither account has been created yet. See `BUILD-SETUP.md`.
- [ ] **Play closed test.** A personal Play account created after November 13, 2023 must run a closed test with at least 12 testers opted in continuously for 14 days before production. Organization accounts are outside the scope of that rule. How to tell the account type, and how to find testers, is in the Manager report and summarized in `BUILD-SETUP.md`.
- [ ] **Support email.** The privacy page uses the known IDD mailbox scott@infinitydigitaldev.com. Swap it for a dedicated alias (for example support@ or apps@infinitydigitaldev.com) if Scott prefers, in `www/privacy.html`. Apple also needs a **support URL** (a web page, not just an email): a simple support page on the same GitHub Pages site or infinitydigitaldev.com works.
- [ ] **Privacy policy date.** When `www/privacy.html` is first published at its public URL, set the "Last updated" line to that date.
- [ ] **Hosting** (also the web preview for Scott) for the privacy policy and support URLs (both stores require a public privacy-policy URL). GitHub Pages repo `scttsmith53-wq/scttsmith53-wq-pocketwright-feet-inches` publishes `www/` from the `gh-pages` branch at `/` (root). Preview: `https://scttsmith53-wq.github.io/scttsmith53-wq-pocketwright-feet-inches/`. Privacy URL: `https://scttsmith53-wq.github.io/scttsmith53-wq-pocketwright-feet-inches/privacy.html`. In the repo, set Settings > Pages > Deploy from a branch > `gh-pages` / `/` (root). After a change to `www/`, run `scripts/publish-pages.sh <remote>` again.
- [ ] **Trademark.** The name check was a quick public search (App Store and Google Play: no app or developer named Pocketwright; an unrelated open-source Android browser project called "PocketWright" exists on GitHub). It is not a legal clearance. Run a USPTO search before investing in the brand.

## 2. App identity
| Item | Value |
|---|---|
| Store name | Pocketwright: Feet & Inches |
| Home-screen name | Feet & Inches |
| Bundle ID / application ID | `com.infinitydigitaldev.pocketwright.feetinches` |
| Version / build | 1.0.0 / 1 |
| Price | $2.99 USD tier, paid upfront. No in-app purchases. |
| Categories | Apple: Utilities (secondary Productivity). Play: Tools. |
| Listing copy | `store/listing.md` (source: `store/listing.json`) |
| Screenshots | `store/screenshots/iphone-6.7in-1290x2796/`, `iphone-6.5in-1242x2688/`, `android-phone-1080x2160/`, and `play-feature-graphic-1024x500.png` |
| Icons | `store/icons/app-store-1024.png` (no alpha), `store/icons/play-store-512.png`; native icon sets are already written into `ios/` and `android/` |
| Privacy policy | `www/privacy.html` (also bundled in the app and linked from Settings) |

## 3. Apple App Privacy ("nutrition label")
- Data collection: **"No, we do not collect data from this app."** (No analytics, crash reporting, ads, accounts or network calls. Settings and the tape are stored only on the device, which Apple does not count as collection.)
- Tracking: **No.**
- Privacy manifest: the app uses `localStorage` inside the web view only and no required-reason native APIs of its own. Capacitor 8 ships its own privacy manifest. Re-check Xcode's privacy report when archiving.

## 4. Apple age rating questionnaire
Answer **None / No** to every content item (violence, sexual content, profanity, drugs, gambling, horror, medical, contests). Unrestricted web access: **No**. User-generated content: **No**. Messaging or chat: **No**. Advertising: **No**. Expected rating: **4+**.

## 5. Apple export compliance
Uses encryption: **No** (only the standard HTTPS the OS provides, and the app makes no network calls). `ITSAppUsesNonExemptEncryption = NO` is already set in `ios/App/App/Info.plist`.

## 6. Google Play Data safety
- Does the app collect or share any of the required user data types? **No.**
- Is all user data encrypted in transit? Not applicable (no data leaves the device).
- Account deletion: not applicable (no accounts).
- Ads: **No ads.**  Target audience: 18+ (general audience tool; not designed for children).
- Content rating (IARC questionnaire): category "Utility, Productivity, Communication or Other"; answer No to everything. Expected: Everyone / PEGI 3.
- Permissions: none. (The Capacitor template INTERNET permission was removed because the app makes no network calls; confirm the app still loads on a device.)

## 7. Native builds (GitHub Actions)
The box has Node 24 and Capacitor 8.6 but **no Java/Android SDK, Gradle, macOS or Xcode**. Native projects are generated and synced; nothing has been compiled.

Builds are intended to run on GitHub Actions, on the free public-repo runners, once the repo exists and the secrets in `BUILD-SETUP.md` are in place. The workflows are in `.github/workflows/`:

- `android-release.yml` (ubuntu): signed Android App Bundle (`.aab`), uploaded as a workflow artifact. Upload that file to Play Console by hand (internal or closed testing first). The workflow does not call the Play API.
- `ios-testflight.yml` (macos): archives the iOS app and uploads it to TestFlight with an App Store Connect API key.

Both are manual (`workflow_dispatch`) so they do not fail on every push before the secrets exist. To run one: Actions tab > the workflow > Run workflow.

The INTERNET permission is already removed from `android/app/src/main/AndroidManifest.xml`; confirm the app still loads on a device after the first signed build.

A local Android Studio or Mac build is still possible, but is not required.

## 8. App Review notes (paste into App Store Connect)
> Pocketwright: Feet & Inches is an offline construction calculator. No login is needed and there is no in-app purchase. To try it: enter 16' x 8' and press = for square feet; open Layout > On-center for stud layout. The app makes no network requests.

## 9. Guideline notes
- 4.2 Minimum functionality: the app is a native-wrapped, fully offline tool with its own keypad, exact fraction engine and layout tools, not a website wrapper.
- 4.3 Spam: future Pocketwright apps must each solve a different problem with their own code, design and screenshots. Do not clone this app with a new skin.
- Keep "Always check critical measurements on site before cutting" in the description and app.

## 10. After launch
- Re-test on each new iOS and Android major release (reviewers of competing apps complain about apps breaking after updates).
- Answer support email (competitors are criticized for no reply).
