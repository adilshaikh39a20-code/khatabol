# Dependency security review

Audit run after regenerating the lockfile (2026-12-31):

- Critical: 0
- High: 2
- Moderate: 7
- Low: 0

## Resolved in this batch

- Vite upgraded to 8.4.6; Vite and esbuild advisories from the previous audit are no longer present.
- Sharp upgraded to 0.35.6; prior Sharp/libvips advisories are no longer present.
- `@vitejs/plugin-react` pinned to 5.2.0 for Vite 8 compatibility and a clean npm dependency resolution.
- `package-lock.json` regenerated with npm, then `npm ci` and `npm run build` passed in GitHub Actions.

## Pending / reviewed

### @capacitor/assets dependency chain — 2 high + 3 moderate

The remaining high advisories are in `css-select` and `domutils`; moderate advisories include `css-what` and `node-html-parser`. These are transitive dependencies of `@capacitor/assets`. npm reports no compatible automatic fix. Keep `@capacitor/assets` pending until an upstream compatible release or a separately tested replacement is available. Do not force dependency overrides.

### vite-plugin-pwa / Workbox chain — 4 moderate

The remaining moderate advisories include `vite-plugin-pwa`, `workbox-build`, `glob`, and `minimatch`. npm's suggested fix is `vite-plugin-pwa@1.1.0`, a major-version downgrade from the currently configured 2.0.0. This is not applied automatically because it risks losing current Vite 8 compatibility; review the Workbox dependency chain and test a supported upstream fix before changing it.

No force upgrades or unverified overrides were applied.
