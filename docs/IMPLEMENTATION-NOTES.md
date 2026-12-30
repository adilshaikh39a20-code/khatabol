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
