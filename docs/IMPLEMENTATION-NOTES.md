# Implementation notes

## AdMob and the current PWA

KhataPro is currently a browser-installed PWA. Google AdMob is a native Android/iOS app SDK and cannot be integrated as a real AdMob banner in this web/PWA build. No fake banner or test-ID-only implementation is shipped. The AdMob demo is hidden in the PWA UI. A native Android wrapper/build and the real AdMob app/ad-unit IDs are required before this feature can be implemented and tested.

## Support payments

The Tip Jar currently contains a placeholder UPI ID (`khata.support@upi`) and a non-scannable QR placeholder. Replace it with the owner's verified UPI ID and generated static QR before asking anyone to pay. Do not use the placeholder to accept payments.

## PIN and recovery

PIN and recovery values are stored as SHA-256 hashes in localStorage. The 12-digit recovery code is shown once after setup. Users should save it before leaving the screen. Local browser storage is not a hardware-backed secure vault.

## Person statement

The statement uses the browser print dialog. Choose "Save as PDF" to download a PDF. The QR encodes a short statement identity/balance string, not a public hosted document URL.

## Testing

Code has been written and pushed to GitHub. Build, browser, PWA, offline, Android-device, payment, PDF and security testing are pending a Render deployment and device verification.

## Remaining limitations before calling the feature set complete

- Full UI translation still needs a complete screen-by-screen pass. The locale dictionary and many visible strings have been expanded, but not every dynamic message and label is translated yet.
- Web/PWA biometric unlock is not implemented. PIN, recovery-code reset, visibility lock and idle timeout are present in code.
- The support QR is a visual placeholder because the owner's real UPI ID was not supplied. The current UPI ID is not valid for accepting support.
- Referral counts and badge indicators are local to one device. There is no global leaderboard or cross-device referral attribution because the app has no backend.
- Background reminders cannot reliably fire while the PWA is closed without a push-notification service/worker subscription and a backend. Current automatic reminders run when the app is opened.
