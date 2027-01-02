# KhataPro — Android Phone-only QA Checklist

Branch: `stable-v2`
Purpose: validate hardware/native integrations that Playwright desktop Chromium cannot prove. Do not mark PASS until performed on a physical Android phone. Use a disposable test profile / test data only; never use production customer records for destructive checks.

## GPS / location
- [ ] NOT TESTED — Customer form → Set Current Location: grant location permission; verify address/coordinates are populated and saved to the correct customer.
- [ ] NOT TESTED — Deny permission once; verify a clear recoverable error and that the customer form/data remain intact.
- [ ] NOT TESTED — Location unavailable / timeout: verify no crash and no false location is stored.

## Camera and gallery
- [ ] NOT TESTED — Customer form → Camera: grant camera permission, capture a photo, verify preview and saved customer photo.
- [ ] NOT TESTED — Customer form → Gallery: choose a photo, verify preview, compression under the app's limit, save, close/reopen customer, and confirm photo remains.
- [ ] NOT TESTED — Customer form → Remove photo: confirm only the selected customer's photo is removed.
- [ ] NOT TESTED — Entry form → Camera / Gallery: attach a slip, save entry, reopen it, and verify the slip remains.
- [ ] NOT TESTED — Deny camera/photo permission: verify recoverable error, no app crash, and no unrelated data loss.
- [ ] NOT TESTED — Verify photo survives app restart and offline use; confirm IndexedDB copy exists and original customer/entry data remains readable.

## Biometric / device credential
- [ ] NOT TESTED — Enable phone lock; verify supported device capability and successful enrollment.
- [ ] NOT TESTED — Unlock with fingerprint/face/device credential; verify app unlocks only after successful authentication.
- [ ] NOT TESTED — Cancel or fail biometric authentication; verify app remains locked and shows a recoverable message.
- [ ] NOT TESTED — Unsupported device / no enrolled credential: verify clear unsupported/setup guidance, no blank screen.

## WhatsApp / Android share sheet
- [ ] NOT TESTED — Customer profile → WhatsApp Reminder: verify correct customer name, due amount, UPI detail (if configured), and recipient number.
- [ ] NOT TESTED — Customer bill / statement share: verify the generated amount and entries before sharing; select WhatsApp and confirm share sheet opens.
- [ ] NOT TESTED — Backup Share on WhatsApp: verify JSON backup is attached, send only to the user's own chat, then import that same backup in a disposable profile and verify merge/no overwrite.
- [ ] NOT TESTED — Share App: verify exact app URL and message.
- [ ] NOT TESTED — Cancel Android share sheet: verify app remains usable and no false “sent/saved” success is shown.
- [ ] NOT TESTED — WhatsApp absent / share target unavailable: verify fallback guidance and that backup remains downloadable.

## PWA install and update
- [ ] NOT TESTED — Install PWA from browser prompt / install instructions; verify standalone launch.
- [ ] NOT TESTED — Deploy a later stable-v2 test build only; verify update notification, accept update, and confirm existing local ledger data and photos survive.
- [ ] NOT TESTED — Defer update, continue using app, then accept update later.
- [ ] NOT TESTED — Relaunch after update while offline; verify cached app opens and local data remains.

## iPhone / iPad Safari PWA
- [ ] NOT TESTED — Open the stable-v2 test URL in Safari (not an in-app browser), tap Share, choose Add to Home Screen, confirm the name, and add it.
- [ ] NOT TESTED — Launch from the Home Screen; verify standalone display and that the in-app install prompt is hidden.
- [ ] NOT TESTED — Close and relaunch the installed web app offline; verify cached app opens and existing customer/ledger data remains.
- [ ] NOT TESTED — After a later stable-v2 test update, relaunch and verify the new app assets load while customer data and photos remain intact.
- [ ] NOT TESTED — Test iOS share sheet for report, statement, bill, backup and Share App; cancel each flow once and verify no false success is shown.
- [ ] NOT TESTED — Verify camera/photo library permission denial and recovery; verify selected customer/entry photo only is changed.

## Android navigation and resilience
- [ ] NOT TESTED — Hardware Back closes the topmost modal first.
- [ ] NOT TESTED — Next Back returns to the previous screen; Back at Home exits only as intended.
- [ ] NOT TESTED — Rotate screen / background and resume while a form is open; verify entered values and no crash.
- [ ] NOT TESTED — Low storage / photo permission / offline state: verify recoverable error and no silent overwrite of local ledger data.

Record device model, Android version, browser/PWA version, date, and evidence for every executed item. Never mark a phone-only check PASS based on desktop Playwright.
