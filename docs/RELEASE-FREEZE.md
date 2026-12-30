# KhataPro User App — Release Freeze

**Status:** FROZEN  
**Scope:** KhataPro User App only. Owner App is cancelled.

The following completed modules are frozen. Do not change their UI, calculations, behavior, or styling unless the user explicitly requests a bug fix or change:

- Home / Hisab
- Reports, including Chhota Hisab and selective Share Report
- ADD
- Settings
- Payment QR
- Navigation and Android/browser hardware Back behavior
- Four-language support: Hinglish, Hindi, English, Urdu (RTL)
- Local-only data handling, merge-only backup restore, and soft-delete/recycle-bin behavior

## Release constraints

- Preserve app ID `com.salikworks.khatabol`, app name `KhataPro`, and version `1.0.0`.
- Keep the approved green / white / gold design.
- No Owner App, no required backend, Supabase, or Firebase.
- No destructive data reset or deletion.
- Only make changes needed for release-blocking bugs, build/signing, or explicitly requested changes.
- PWA source of truth remains GitHub `main`; Render deploys from `main`.

## Pending release work

- Build and verify the Android debug APK.
- After debug verification, configure a persistent release keystore securely and build a signed release APK.
- Device-level install and runtime QA remains required.
