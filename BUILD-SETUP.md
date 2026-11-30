# Pocketwright: Feet & Inches: what Scott must create

Do not create any of this from the box or from a bot. Scott does each step himself (or with a person he trusts). Keep every key, password and `.p8` / `.p12` / `.jks` file out of git, email, Slack and chat. After a secret is pasted into GitHub, store the original in a password manager and an offline backup (for example an encrypted USB), then delete the local copy if it is not in the password manager.

Developer and seller: **Scott Smith**. Brand: **Pocketwright by Infinity Digital Development**. Accounts are in Scott's own name.

GitHub repo: `scttsmith53-wq/scttsmith53-wq-pocketwright-feet-inches`.

## 1. Apple Developer Program and App Store Connect app record

1. Enroll in the [Apple Developer Program](https://developer.apple.com/programs/) as an **individual**, in Scott Smith's name. Fee: $99 per year. Apple will show "Scott Smith" as the seller. This can take a day or two to approve.
2. Note the **Team ID** (a 10-character string) from [developer.apple.com/account](https://developer.apple.com/account). It is needed as a repo secret and is not a password.
3. In [App Store Connect](https://appstoreconnect.apple.com), create a new iOS app:
   - Name: Pocketwright: Feet & Inches
   - Bundle ID: `com.infinitydigitaldev.pocketwright.feetinches` (register this identifier first under Certificates, Identifiers & Profiles if it is not already there)
   - SKU: something internal, for example `pocketwright-feetinches`
   - User Access: Full Access
4. Leave the listing, screenshots, price ($2.99), privacy label and age rating for later. The iOS workflow only uploads a build to TestFlight; it does not submit the app for review.

## 2. App Store Connect API key

The iOS workflow uses this key to authenticate the archive and the TestFlight upload.

1. In App Store Connect, as Account Holder (Scott), go to **Users and Access > Integrations > App Store Connect API** and click **Request Access** if that is still required. Apple reviews this on a case-by-case basis. Source: [App Store Connect API help](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-api/).
2. Open the **Team Keys** tab. Click **Generate API Key**. (Generating a team key requires the Account Holder or Admin role; as the enrollee, Scott is the Account Holder.)
3. Name it something like `Pocketwright CI`. Under Access, set the role to **App Manager**. That is enough to upload builds and manage TestFlight, and is narrower than Admin. A **Developer** role can also upload builds, but App Manager is the better fit for CI. Individual (per-user) keys cannot use the Provisioning endpoints the archive step may need, so use a **Team** key, not an Individual key. Sources: [Creating API Keys](https://developer.apple.com/documentation/appstoreconnectapi/creating-api-keys-for-app-store-connect-api), [Upload builds](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/).
4. Download the `.p8` file **once**. Apple will not show it again. Write down the **Key ID** and the **Issuer ID** (shown on the API keys page).
5. Encode the file for the secret (do this on your own computer, not in a ticket or chat):

       base64 -i AuthKey_<KEY_ID>.p8 | pbcopy          # macOS
       base64 -w0 AuthKey_<KEY_ID>.p8                  # Linux

## 3. iOS distribution certificate

An API key can upload a build; it cannot code-sign one. You also need an **Apple Distribution** certificate, exported as a `.p12`. You do not need a Mac; `openssl` on any computer is enough.

1. Create a key and a certificate request:

       openssl genrsa -out pocketwright-ios-dist.key 2048
       openssl req -new -key pocketwright-ios-dist.key -out pocketwright-ios-dist.csr -subj "/CN=Scott Smith/C=US"

2. In [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources/certificates/list), create an **Apple Distribution** certificate and upload the `.csr`. Download the resulting `.cer`.
3. Turn it into a `.p12` (you will be asked to set a password; use a unique one and save it):

       openssl x509 -inform DER -in distribution.cer -out distribution.pem
       openssl pkcs12 -export -inkey pocketwright-ios-dist.key -in distribution.pem -out pocketwright-ios-dist.p12 -name "Pocketwright iOS Distribution"

   If `openssl x509` rejects DER, the `.cer` is already PEM: skip the first command and pass the `.cer` to `openssl pkcs12` as `-in`.
4. Encode the `.p12`:

       base64 -i pocketwright-ios-dist.p12 | pbcopy     # macOS
       base64 -w0 pocketwright-ios-dist.p12             # Linux

5. Keep `pocketwright-ios-dist.key` and the `.p12` in the password manager / offline backup. Losing the key means you must revoke the certificate and make a new one.

## 4. Google Play Console and the app entry

1. Register a **personal** Play Console developer account in Scott Smith's name at [play.google.com/console](https://play.google.com/console). Fee: $25 one-time. Pick **Personal** when asked for the account type (this is the decision already made: accounts are in Scott's own name). Source for account types: [Choose a developer account type](https://support.google.com/googleplay/android-developer/answer/13634885).
2. After the account is approved, confirm the type: **Play Console > Manage account > Account details > About you**. The **Account type** field is read-only and says Personal or Organization. Source: [View and manage your developer account information](https://support.google.com/googleplay/android-developer/answer/13634081).
3. Create the app: name **Pocketwright: Feet & Inches**, default language English (US), app type App, category Tools, free/paid = **Paid** at $2.99. Package name (must match the app): `com.infinitydigitaldev.pocketwright.feetinches`. This is set when you first upload an App Bundle and cannot be changed.
4. Complete the required setup checklists (privacy policy URL, Data safety, content rating, target audience, store listing) before a closed test can start. The Android workflow only builds the signed `.aab`; Scott uploads that artifact in Play Console (Testing > Closed testing). There is no Play API secret and the workflow does not publish.
5. A personal account created after November 13, 2023 must also: (a) verify an Android device in the Play Console mobile app, and (b) run a closed test with at least 12 testers opted in continuously for 14 days before production is unlocked. Official rule: [App testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465). See the short note at the end of this file.

## 5. Android upload keystore

This is the key that signs every Play release. If it is lost, updates cannot be published unless Play App Signing can issue a new upload key, which is a support process. Create it on your own computer:

    keytool -genkeypair -v \
      -keystore pocketwright-upload.jks \
      -storetype JKS \
      -keyalg RSA -keysize 2048 -validity 10000 \
      -alias upload \
      -dname "CN=Scott Smith, O=Pocketwright by Infinity Digital Development, C=US"

`keytool` will ask for a **keystore password** and a **key password**. Use two strong, unique passwords and save them. The alias must be `upload` unless you change the `ANDROID_KEY_ALIAS` secret to match.

Keep `pocketwright-upload.jks` in the password manager / offline backup. Never commit it. Then encode it:

    base64 -i pocketwright-upload.jks | pbcopy     # macOS
    base64 -w0 pocketwright-upload.jks             # Linux

On first Play upload, enroll in **Play App Signing** (Play Console will prompt). Play then holds the app-signing key; this upload keystore is only the upload key.

## 6. GitHub repo secrets

Once the public repo exists, add these as **Repository secrets** (Settings > Secrets and variables > Actions). Do not put them in the repo, in `.env` files, or in workflow logs.

| Secret name | What it is |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Base64 of `pocketwright-upload.jks` (step 5) |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias, `upload` if you used the command above |
| `ANDROID_KEY_PASSWORD` | Key password |
| `ASC_KEY_ID` | App Store Connect API Key ID (step 2) |
| `ASC_ISSUER_ID` | App Store Connect Issuer ID (step 2) |
| `ASC_API_KEY_BASE64` | Base64 of the `.p8` file (step 2) |
| `IOS_DISTRIBUTION_CERT_P12_BASE64` | Base64 of the `.p12` (step 3) |
| `IOS_DISTRIBUTION_CERT_PASSWORD` | Password set when exporting the `.p12` |
| `APPLE_TEAM_ID` | 10-character Team ID from step 1 |

Then, in the repo, open **Actions**, pick **Android release** or **iOS TestFlight**, and click **Run workflow**. The Android job attaches the `.aab` as an artifact (download it and upload it in Play Console). The iOS job uploads to TestFlight only.

## Note: Play closed-test rule (personal accounts)

Official source: [App testing requirements for new personal developer accounts](https://support.google.com/googleplay/android-developer/answer/14151465).

- Applies to **personal** developer accounts **created after November 13, 2023**.
- Does **not** apply, on the face of that article, to organization accounts or to personal accounts created on or before that date. Google does not publish a sentence that says "organization accounts are exempt"; the article is scoped to new personal accounts only. Confirm against the Dashboard of the actual account: if Production is locked and you see **Apply for production** after a closed test, the rule applies.
- The test: a **closed** test (not internal, not open), with at least **12 testers opted in continuously for the preceding 14 days** at the moment you apply. A tester who opts out and later opts back in must start the 14 days over.
- Testers of a paid app can be given a [100% promo code](https://support.google.com/googleplay/android-developer/answer/1361650) so they do not have to pay.
- How to tell the account type: **Play Console > Manage account > Account details > About you > Account type**. Source: [View and manage your developer account information](https://support.google.com/googleplay/android-developer/answer/13634081).
- Personal accounts must also verify an Android device in the Play Console mobile app before publishing. Source: [Get started with Play Console](https://support.google.com/googleplay/android-developer/answer/6112435), "Optional: Step 6" (personal accounts only).

Where to find testers: friends, family, builders and tradespeople Scott knows, and IDD clients. Do not recruit from Scott's mortgage or real estate network (realtors, lenders, borrowers, or lending and real estate colleagues). Ask testers to stay opted in for 14 days in a row. Official policy forbids paying for or faking ratings, reviews or install counts, so do not use bots, bulk-created accounts, or paid "tester group" sellers.
