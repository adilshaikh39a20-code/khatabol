# Implementation notes

## AdMob and the current PWA

KhataPro is currently a browser-installed PWA. Google AdMob is a native Android/iOS app SDK and cannot be integrated as a real AdMob banner in this web/PWA build. No fake banner or test-ID-only implementation is shipped. The AdMob demo is hidden in the PWA UI. A native Android wrapper/build and the real AdMob app/ad-unit IDs are required before this feature can be implemented and tested.

## Support payments

The Tip Jar is now kept in the Settings → Coming Soon section. The unverified UPI ID and fake QR/payment buttons were removed from the active UI. It must not be activated until a verified UPI ID and real QR are configured.

## PIN and recovery

PIN and recovery values are stored as SHA-256 hashes in localStorage. The 12-digit recovery code is shown once after setup. Users should save it before leaving the screen. Local browser storage is not a hardware-backed secure vault.

## Person statement

The statement uses the browser print dialog. Choose "Save as PDF" to download a PDF. The QR encodes a short statement identity/balance string, not a public hosted document URL.

- Calendar dates for entries, reports and reminder-age calculations use the `Asia/Kolkata` timezone, including around midnight.

## Testing

Code has been written and pushed to GitHub. Build, browser, PWA, offline, Android-device, payment, PDF and security testing are pending a Render deployment and device verification.

## Remaining limitations before calling the feature set complete

- The active UI now has English and Urdu dictionary coverage for all static `tr()` keys checked in source; runtime screen-by-screen language QA is still pending. User-entered custom category names remain as entered.
- Web/PWA biometric unlock is not implemented. PIN, recovery-code reset, visibility lock and idle timeout are present in code.
- The support QR is a visual placeholder because the owner's real UPI ID was not supplied. The current UPI ID is not valid for accepting support.
- Referral count is local to one device. Global leaderboard and cross-device referral attribution are shown under Coming Soon because the app has no backend.
- Weekly backup reminder checks when the app opens after 7 days without a backup; a browser notification is shown only if notification permission is granted, otherwise an in-app prompt is used.
- Backup restore merges records by ID and keeps current data; it does not replace or permanently delete current records.
- Expense note suggestions now recognize common Food, Electricity, Transport, Rent, Stock, Salary and Repair keywords.
- Background reminders cannot reliably fire while the PWA is closed without a push-notification service/worker subscription and a backend. Current automatic reminders run when the app is opened.
