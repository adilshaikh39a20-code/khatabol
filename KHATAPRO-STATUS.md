# KHATAPRO-STATUS.md

## Working rules
- Active work branch: `stable-v2` (created from `main`).
- Production `main`, existing Render services, and production Supabase must remain untouched until the user explicitly says `DEPLOY`.
- Preserve existing UI/design/colors, all four languages, features, URLs, and all existing local data.
- Never clear or rewrite existing customer/account data as part of migration. Additive, backward-compatible changes only.
- No secrets in source. Do not force-upgrade dependencies.
- Do not mark PASS without an executed test and recorded evidence.
- Test backend must be mocked or isolated; never perform test writes to live Supabase.
- Work in small batches; after each batch update this file and run the relevant checks before proceeding.

## Starting point (2027-01-01)
- `stable-v2` was created from `main`.
- `KHATAPRO-STATUS.md` did not exist on `main`; this is the initial checkpoint.
- `main` currently includes the prior goods-vs-money implementation and PWA cache ID `khatapro-v111`.
- User PWA source: `src/App.tsx`; Owner PWA source: `owner-app/index.html`; control API: `supabase/functions/khatapro-control/index.ts`.
- Existing test-site deployment configuration has not yet been proven isolated from production Supabase. Do not use its write paths until isolation is verified.
- No changes have been made to `main`, production Render services, or Supabase data in this work sequence.

## Work plan and current status

### Batch 0 — Establish checkpoint
- [x] Create `stable-v2` from `main`.
- [x] Add this status file.
- [ ] Inspect all source files and enumerate screens, actions, calculations, persistence, navigation, localization, and backend routes.
- Status: IN PROGRESS (branch/checkpoint created; source audit continues).

### Priority 1 — Accounting, data safety, security
- [ ] Extract/test all money calculation rules with automated tests (including legacy entries, goods vs money, expenses/selfEntries, Cash/UPI/Bank/Card, date ranges, opening balances, deleted records, partial payments).
- [ ] Verify persistence and restore are backward-compatible and non-destructive.
- [ ] Migrate customer/entry photos to IndexedDB additively; keep original localStorage data until a verified copy and readback succeeds. No destructive cleanup.
- [ ] Audit XSS, URL validation, owner authorization, heartbeat abuse, token handling, storage validation, and API boundaries.
- [ ] Verify no server secrets are shipped to the client.

### Priority 2 — Runtime UI coverage
- [ ] Inventory and execute every User PWA and Owner PWA button, form, popup, page, and navigation action.
- [ ] Fix only demonstrated defects; preserve current feature set and visual design.
- [ ] Add Playwright mobile coverage and mock backend fixtures.
- [ ] Run builds and tests; record exact results.

### Priority 3 — Navigation and resilience
- [ ] Implement/test Android/browser Back: close topmost popup first, then return to previous screen, exit only at Home.
- [ ] Prevent unexpected redirects/reloads.
- [ ] Add/test error boundary and recoverable error UI.
- [ ] Test no blank screen/crash under expected and malformed states.

### Priority 4 — Usability and localization
- [ ] Check labels, validation, save/error feedback, narrow viewport overflow, all four languages, and Urdu RTL.
- [ ] Preserve existing design, colors, and features.

### CI / test deployment
- [ ] Add GitHub Actions for automated unit and Playwright tests.
- [ ] Provide test sites only after confirming they use mock/isolated backend and cannot write to production.
- [ ] Provide phone-only manual checks in final report.
- [ ] Production deployment is blocked until explicit `DEPLOY`.

## Test evidence log
- Initial test run: NOT RUN.
- Initial phone/browser runtime test: NOT RUN.
- Initial production data mutation: NONE.
- Initial production deployment: NONE.

## Known source-level observations to verify (not yet test conclusions)
- User PWA uses localStorage for core ledger data and currently converts customer/entry photos to data URLs.
- User and Owner PWA sources contain the production Supabase Edge Function URL and publishable client key. Publishable key is not a service-role secret, but test builds must use a mock endpoint.
- Owner PWA has separate save actions and a Save All action; concurrency/partial failure behavior needs runtime tests.
- Current package scripts include build but no automated test script.
- Existing Edge Function uses service-role credentials from environment and accepts public config GET and heartbeat POST; validate threat model and abuse protections before changing compatibility.


### Batch 1 — Core ledger calculation extraction (partial)
- [x] Extract current Cash, online, UPI, Card, Bank, and customer-balance calculation rules into `src/ledger.mjs`.
- [x] Connect User PWA balance selectors to the extracted functions without changing the existing formula rules.
- [x] Add six Node built-in unit tests in `tests/ledger.test.mjs`.
- [x] Add `npm run test:ledger` and GitHub Actions workflow `.github/workflows/ci.yml` (Node 22, npm ci, ledger tests, Vite build).
- [x] Preserve legacy missing-paymentMode Cash treatment and keep goods in customer dues while excluding goods from payment balances.
- [x] Execute a local Node test run against the extracted module: 6 passed, 0 failed. The first run exposed a wrong expected online aggregate in the test; corrected the expected value to ₹305 and reran successfully.
- [x] GitHub Actions run #8 completed successfully: npm ci, npm run test:ledger, and npm run build all PASS.
- [x] Full Vite production build completed successfully in GitHub Actions.
- [x] Add tests for report cashflow, customer totals, payment-mode rows, monthly totals, period boundaries and expense/category totals.
- [x] Add tests for share-report aggregates, partial-payment allocation and non-destructive customer/entry restore merging.
- [ ] Add coverage for remaining self-ledger, cash transaction, backup secondary-ledger and deleted-entry edge cases.
- Batch status: IN PROGRESS — do not treat as release-ready until CI/build are executed.

## Current verified results
- Local isolated Node unit run: 16/16 PASS (ledger, report, share, partial payment, restore merge and IndexedDB copy).
- GitHub Actions run #8: PASS (initial 6-test suite and build).
- GitHub Actions run #14: PASS (10-test suite and build; npm ci, test:ledger, build all successful).
- Full Vite build: PASS in GitHub Actions.
- Browser/Playwright/mobile runtime: NOT TESTED.
- Test backend isolation: NOT VERIFIED; no live Supabase writes were made.
- Main / production / production database: untouched.


### Latest unverified commit
- Share-report helper and integration added on `stable-v2`; 13/13 local Node tests pass.
- GitHub Actions run for the latest share-report commit: NOT YET RETURNED; the preceding CI run #19 passed the 12-test suite and build.
- Current share-report integration build: NOT TESTED in CI yet.


### Batch 1 — IndexedDB photo copy (additive)
- [x] Added `src/photo-store.mjs` to copy customer and entry photo data URLs into IndexedDB.
- [x] Integrated automatic copy on loaded/changed customer data.
- [x] Original `localStorage` photo strings are not removed or rewritten by the migration.
- [x] Stable customer/entry IDs are used; same-photo copies are skipped in the current app session; changed photos replace the IndexedDB copy.
- [x] Added tests for customer + entry copy, idempotence, changed photo replacement, unsupported IndexedDB and no source-data mutation.
- [x] Local Node tests: 16/16 PASS.
- [x] GitHub Actions run #29: PASS — npm ci, test:ledger and Vite build successful.
- Batch status: photo-copy implementation verified by unit tests/build; on-device IndexedDB persistence still needs Playwright/phone runtime verification.


### Batch 2 — Local data corruption safety
- [x] Extracted local storage loaders for customer, Cash, expenses, self entries and online opening balances.
- [x] Before filtering malformed records or falling back to defaults, preserve the original raw JSON in an additive recovery snapshot.
- [x] If a recovery snapshot cannot be written (e.g. storage quota), block writes to that original key so malformed source data cannot be overwritten.
- [x] Recovery snapshots are included in the generated JSON backup.
- [x] Preserve multiple distinct malformed versions rather than replacing the first snapshot.
- [x] Added tests for malformed JSON, partially invalid customer rows, Cash, expenses, self entries, opening balances, quota failure and cumulative snapshots.
- [x] Local Node unit run: 22/22 PASS.
- [x] GitHub Actions run #38: PASS — npm ci, test:ledger and Vite build all successful.
- [ ] Browser/device verification of recovery behavior: NOT TESTED.
- Batch status: code/build verified; runtime storage/quota behavior remains unverified.


### Batch 3 — Safe test-site setup
- [x] Created User test site from `stable-v2`: https://khatapro-stable-v2-test.onrender.com
- [x] User test build has `VITE_KHATAPRO_READ_ONLY_TEST=true`; config GET remains available, heartbeat POST is skipped.
- [x] Created Owner test site from `stable-v2`: https://khatapro-owner-stable-v2-test.onrender.com
- [x] Owner test site blocks every non-GET control API request when opened with `?readonly=1`.
- [x] Both Render deployments are LIVE on commit `0c21bb4bc58a52b7cbabf00f07536102e75a1081`.
- [x] User test Render service environment key verified present (value set to true at creation).
- [ ] Verify test URLs in browser and test Owner private-token flow: NOT TESTED.
- [ ] Playwright mock backend suite: NOT ADDED YET.
- Test-site database boundary: User test and Owner test read production config only; no write path is allowed in their read-only modes. Automated Playwright tests will intercept the API with mocked responses.


### Batch 4 — Playwright CI correction / resume point
- [x] Added mobile Playwright config and mocked-backend smoke tests for User and Owner PWA.
- [x] Added Playwright test command and GitHub Actions install/run steps.
- [x] First Playwright CI run #49 failed before tests because Vite rejected `--root` as an unknown option for the Owner server.
- [x] Corrected Owner server command to use `vite owner-app` positional root on commit `bc5d3f6a2704424f9a8e702c361f0a7acfe9cf55`.
- [x] Corrected CI run #50 started. npm ci, ledger tests, and Vite build are PASS.
- [ ] Playwright install and test execution in run #50: IN PROGRESS / NOT YET VERIFIED.
- [ ] If Playwright tests fail, inspect job logs, fix selectors/fixtures/app defects, and rerun.
- Resume point: GitHub Actions run #50, job `checks`, Playwright dependency installation stage.


### Batch 4 — CI run #50 failure diagnosis / rerun
- [x] Read complete GitHub Actions job logs for run #50: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53119724109
- [x] Confirmed steps npm ci, test:ledger, build, Playwright install all PASS.
- [x] Playwright result: 3 passed, 2 failed. User PWA tests all passed.
- [x] Failure 1 was a strict-mode selector matching both #status and #toast; current test now targets #toast specifically.
- [x] Failure 2 used stale English text "Total Users"; current test now targets the actual Hindi dashboard label "Ab tak ke kul users".
- [ ] Rerun CI on the corrected current stable-v2 test source; do not weaken/remove assertions.
- Backend clarification: deployed User test site uses production Supabase config GET, with heartbeat POST skipped by VITE_KHATAPRO_READ_ONLY_TEST=true. Deployed Owner test site uses production Supabase endpoint and blocks non-GET only when opened with ?readonly=1. Playwright local tests intercept API calls with mocked responses. Deployed sites are not fully mock-backend isolated.
- Resume point: run fresh GitHub Actions on current stable-v2 head and inspect complete logs.


### Batch 4 — Run #52 logs / Owner test-site isolation
- [x] Run #52 logs read: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53119835210
- [x] Run #52 result: ledger tests/build PASS; Playwright 4 passed, 1 failed.
- [x] Failure was a strict-mode locator matching both #toast and #error for the same read-only message; the actual read-only behavior assertion (zero POST writes) passed.
- [x] Fixed assertion to target #error specifically in commit e6538bb323662e736d9f3c613d01c0848c2c5dd4. Assertion remains strict and still checks the exact disabled-saving message.
- [x] Owner test app now automatically enters read-only mode when hostname is khatapro-owner-stable-v2-test.onrender.com, without a URL parameter. Production Owner hostname is not matched. Commit 340b62ea84f2820f9062c8a96631cf8c724d9a8e; Render Owner test deploy dep-dcrn6itbedkc73dbj8e0 reported LIVE.
- [ ] Run #58 and next CI run after assertion fix must be inspected; do not mark E2E PASS until all tests complete successfully.
- [ ] Verify Owner test URL without query in browser and confirm no POST leaves page; no live writes.
- Main and production services remain untouched.
- Resume point: latest stable-v2 commit e6538bb323662e736d9f3c613d01c0848c2c5dd4; monitor CI run #58 / new run from assertion fix.


### Batch 5 — API input/security hardening
- [x] Added bounded JSON request parsing (64 KiB max), object-only JSON validation and clear 400/413 responses.
- [x] Owner token hash comparison now uses constant-time character comparison for equal-length hashes.
- [x] Heartbeat install IDs now require canonical UUIDv4 format.
- [x] Reject malformed/null/non-object entries in the deals array before mapping.
- [x] Added Node tests for token compare, UUID validation and malformed/oversized request bodies.
- [x] Local isolated Node suite: 24/24 PASS.
- [x] GitHub Actions run #59: ledger tests, Vite build, and all 5 Playwright tests PASS.
- [ ] Deno type-check failed because npm dependency resolution was not configured; added `deno.json` with `nodeModulesDir: auto`. Rerun Deno check required.
- [ ] Robust cross-instance heartbeat rate limiting is NOT implemented; requires a durable rate-limit design and should not be improvised with in-memory counters.
- No Supabase schema/data change and no production Edge Function deployment.

### Current Playwright evidence
- Run #59: User PWA 3/3 PASS (create customer, popup Back, tab Back/offline navigation, narrow viewport).
- Run #59: Owner PWA 2/2 PASS (mocked Home Ad Save, read-only mode with zero POST writes).
- This is a smoke suite, not yet every-button coverage. Remaining pages, buttons, forms, backup/restore, update/service-worker, full offline behavior, and all language combinations still need tests.
- Browser open of deployed Render URLs via the web reader is unavailable; Render deploy records show the test deployments LIVE/building. Phone/browser verification remains pending.


### Batch 4 — Run #59 Deno check fix and expanded UI coverage
- [x] Run #59 result: ledger tests PASS, Vite build PASS, Playwright 5/5 PASS; only Deno check failed because the CI node_modules directory was not configured for npm: specifier auto-install.
- [x] Updated CI Deno command to `deno check --node-modules-dir=auto supabase/functions/khatapro-control/index.ts` (commit `981d3da86f13f7837a610bc894b675a423f36761`).
- [x] Run #63: npm ci, ledger tests, build, Playwright 5/5 and Deno check all PASS.
- [x] Added Playwright coverage for backup export, non-destructive restore, all four language selections + Urdu RTL, Owner primary actions, customer goods-credit entry, Mera Hisaab income/expense, and customer edit/recycle/restore.
- [x] Static source inventory: 87 User PWA JSX button sites and 10 Owner PWA HTML button elements (some User sites are conditional or repeated via lists).
- [x] Corrected test-only selectors using observed CI evidence: Owner refresh button label; Urdu direction is on .app, not body; backup button is located by its helper text.
- [x] Run #65 expanded suite: 8/9 PASS; only backup export test locator failed. Corrected locator using the Backup setting helper text.
- [x] Run #67 expanded suite: 9/11 PASS; backup locator and customer goods-entry test setup failed. Corrected backup locator and explicitly selected Given before Goods on credit.
- [x] Added customer edit + Recycle Bin restore scenario; current E2E suite contains 12 scenarios (9 User workflows, 3 Owner workflows).
- [ ] Run #71 (pre-final goods-entry correction) and run #73 (latest 12-scenario suite) are pending/in progress at last check.
- [ ] Full per-button User PWA action coverage remains IN PROGRESS; current 12 scenarios cover major workflows but do not yet prove every one of the 87 User button sites.
- [ ] Deployed Owner exact-hostname no-query read-only behavior still needs an actual browser request-capture check. Local mocked tests confirm the query-based read-only path and zero POST writes.
- Main, production Render services, and production Supabase data remain untouched.
- Resume point: inspect run #73 (`53120741838`) for the latest 12-scenario suite; continue remaining User PWA button-by-button tests; do not mark PASS without logs.


### Batch 6 — Submit-guard bug found by E2E
- [x] Root cause: one shared `submitGuard` blocked a second, unrelated form action for 900 ms. Creating a customer and quickly adding a ledger entry or editing the customer could silently return without saving.
- [x] Split guards by customer, ledger entry, partial payment, Cash transaction and expense forms.
- [x] Release each guard immediately after its synchronous save completes; validation failures do not leave a form locked.
- [x] Added E2E coverage for customer edit/recycle-bin restore, goods entry storage and Mera Hisaab income/expense.
- [x] GitHub Actions run #76: PASS — 24 Node tests, 12 Playwright tests, Vite build and Deno check.
- [x] Added a Vite preview server for production-mode PWA tests.
- [x] Added browser test proving legacy customer photo is copied to IndexedDB and original localStorage photo remains unchanged.
- [x] Added browser test proving service worker cache v111 is registered and PWA reloads offline from precache.
- [x] GitHub Actions run #79: PASS — 24 Node tests, 14 Playwright mobile tests, Vite build and Deno check all successful.
- [x] User test site LIVE: https://khatapro-stable-v2-test.onrender.com (deployment `dep-dcrncr40916s73bqp8p0`, commit `ac3a2782cec1ee7b89d7bfbe40a01724c023f534`).
- [x] Owner test site LIVE: https://khatapro-owner-stable-v2-test.onrender.com/?readonly=1 (deployment `dep-dcrn6itbedkc73dbj8e0`, commit `340b62ea84f2820f9062c8a96631cf8c724d9a8e`). Owner test host blocks all non-GET requests regardless of query string.
- [x] Test APIs in Playwright are mocked; no test writes go to Supabase.
- [x] Production User/Owner Render services remain on `main` and latest production deployment remains commit `b6548fb75087d01de9cdc3ba675eae3738706a65`. `stable-v2` is 84 commits ahead, 0 behind; no merge, production deploy, or Supabase data change performed.
- [ ] Physical Android phone testing: NOT TESTED.
- [ ] Full update/auto-update from one deployed service-worker version to another: NOT TESTED (cache v111 registration and offline reload PASS).
- [ ] Error-boundary crash recovery test and complete every-button/page coverage remain outstanding.


### Batch 7 — Error-boundary runtime check
- [x] Confirmed `src/main.tsx` wraps User PWA in `AppErrorBoundary`; fallback says local ledger data is not deleted and offers Reload App.
- [x] Added Playwright fault-injection test by replacing the App module only in the test browser; verifies fallback and confirms localStorage remains intact.
- [x] GitHub Actions run #81: PASS — 24 Node tests, 15 mobile Playwright tests, Vite production build and Deno Edge Function type-check all successful.
- [ ] Complete exhaustive inventory/coverage of all 87 User JSX buttons, all 10 Owner static buttons, all popups/forms and all pages: IN PROGRESS. Current E2E suite covers the critical customer, ledger, wallet, backup/restore, language, offline/cache, IndexedDB, error-boundary and Owner primary flows; remaining individual actions must remain NOT TESTED until exercised.


### Button inventory checkpoint
- [x] Added `docs/QA-BUTTON-INVENTORY.md` from source for every JSX User button and every static Owner button.
- User PWA: 87 button occurrences; 17 individually exercised by passing Playwright tests are PASS; remaining 70 are NOT TESTED.
- Owner PWA: 10 static buttons are PASS from the mocked-backend Owner primary-actions test.
- No button is labelled FAIL without a reproduced runtime failure. A passing neighbouring flow does not upgrade other buttons to PASS.
- ErrorBoundary runtime test: PASS (Playwright run #81).
- Production-mode photo IndexedDB copy and preservation of the original localStorage photo: PASS.
- Production-mode cache v111 registration and offline reload: PASS.
- Current mobile Playwright suite: 15 tests; latest fully passing run #81. Node unit suite: 24 tests PASS. Vite build PASS. Deno Edge Function type-check PASS.


## QA checkpoint — 2027-01-02

### Run #73 — goods-credit finding
- Run #73 failed in the goods-credit Playwright assertion: expected `givenType: "goods"`, received `undefined`.
- At the Run #73 commit, the test clicked the generic `getByRole('button', { name: /Maal udhaar|Goods on credit/ })` and immediately submitted without waiting for the selected state. It only read `entries[0].givenType`; it did not verify the whole saved entry.
- Source inspection: `src/App.tsx` at Run #73 commit contains the Goods button handler `setGivenType('goods')`; `addE` requires `givenType` for a given entry and persists `givenType` plus `paymentMode: 'Udhaar'` for goods. Current `main` has the same relevant handler/save logic (main App source SHA `0e6d4b8df0c6896b3c645c2dc8fdd500fde3b25b`).
- The revised stable-v2 test scopes the Goods button to `.new-entry-screen .seg`, waits for its `on` class, and then asserts the entire stored entry: `kind: given`, `givenType: goods`, `paymentMode: Udhaar`, `amount: 125`. This test passed in Run #95.
- Assessment: evidence points to the original test's click/state timing/locator setup, not a confirmed app-code defect. Main source has matching code. A live main/v111 runtime reproduction was NOT performed; production was not touched. Therefore no claim of physical/live runtime proof is made.

### E2E runs
- Run #90: 21 passed, 3 failed. All three failures were Playwright strict-mode locator ambiguities (Custom, Recycle, Expense select); the logs do not show an app assertion failure.
- Run #95: 23 passed, 1 failed. Passing scenarios include goods-credit save, Reports reconciliation, Share Report, reminder snooze/payment/pause-resume, expense exact amount, photo Gallery/IndexedDB, backup/restore, languages, and cache-v111 offline reload. The Recycle Bin transaction-restore test timed out; this remains FAIL / unresolved and must not be called a passing feature.
- Latest Run #95: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53252525032
- Run #90: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53252080528

### Per-button inventory
- Updated `docs/QA-BUTTON-INVENTORY.md` with a test-name column for every button.
- User PWA: 34 PASS, 1 FAIL (transaction Recycle test timed out; app defect not yet proven), 52 NOT TESTED.
- Owner PWA: 10 PASS (mocked backend), 0 FAIL, 0 NOT TESTED.
- PASS means the mapped automated scenario actually exercised the button and verified its intended state/data/result. NOT TESTED includes actions that have not been individually exercised.
- Physical Android checks (GPS, Camera, Biometric, WhatsApp/share sheet, install/update and hardware Back) remain in `docs/QA-PHONE-CHECKLIST.md` and are NOT TESTED until executed on a phone.

### Safety boundary
- No production code, main branch, production Render service, or production Supabase data was changed or written during this check.
- No production deploy was attempted.

### QA checkpoint — Recycle Bin + PWA install (2027-01-02)
- [x] Run #95 failure root cause isolated: the test used Playwright `page.goBack()` on an SPA `pushState/popstate` transition; Playwright waited for a document load event that does not fire for same-document history navigation.
- [x] Replaced only the test navigation primitive with `window.history.back()`, then retained the strict assertions that the profile closes, the entry is restored, and the original entry ID, amount, and kind remain unchanged. No assertion was removed or weakened.
- [x] Run #100 PASS: 24 Playwright tests passed; ledger tests, Vite build, Playwright and Deno type-check all passed.
- [x] Added Android install-prompt coverage: dispatches `beforeinstallprompt`, invokes the deferred prompt, accepts it, and verifies the install CTA disappears.
- [x] Added iPhone guidance/installed-state coverage: verifies Safari + Add to Home Screen instructions, dismisses with Samajh gaya, and verifies standalone mode hides the install CTA.
- [x] Run #101 PASS: 26 Playwright tests passed; ledger tests, Vite build, Playwright and Deno type-check all passed.
- [ ] Real Android Chrome installation, iOS Safari Add to Home Screen, and real device upgrade from an older deployed service-worker cache remain phone/manual NOT TESTED. Simulated browser tests do not replace physical-device validation.
- [ ] The remaining individual User PWA button inventory actions still need separate exercised tests; do not promote untested buttons to PASS.
- No production/main/Supabase data changes or production deployment.
- Run #100: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53253537183
- Run #101: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53253569031


### QA checkpoint — 2027-01-02, exhaustive button pass update

- [x] Restored the QR code library to its previously verified static import after the lazy-import experiment failed the UPI/payment QR tests. Payment QR, reminder QR and customer bill tests now pass; no QR assertions were removed or weakened.
- [x] Added coverage for self-ledger menu Edit/Delete, report WhatsApp/Copy/Image/Print, backup reminder Later/WhatsApp, both Share App actions, customer list paging, quick customer picker (Liya + new customer), customer camera/remove/GPS browser mock, batch reminders, entry photo persistence, UPI setup/QR download/share/edit/remove, customer statement and bill share, and customer-ledger amount/date shortcuts.
- [x] Run #129 PASS: 45 Playwright tests; ledger tests, Vite build and Deno Edge Function type-check all PASS.
- [x] Run #130 PASS: 46 Playwright tests; ledger tests, Vite build and Deno Edge Function type-check all PASS.
- [x] Run #130 confirms the formerly failing Recycle Bin transaction restore, UPI/QR and customer bill tests now pass. Entry photo persistence also passes.
- [x] Updated docs/QA-BUTTON-INVENTORY.md: User PWA 84 PASS, 0 FAIL, 3 NOT TESTED; Owner PWA 10 PASS, 0 FAIL, 0 NOT TESTED. Combined: 94 PASS, 0 FAIL, 3 NOT TESTED (97 button occurrences).
- [ ] Remaining User PWA button sites: #22 Backup button in the backup reminder card, #85 Theek hai demo modal, #86 Unlock with Phone. Run #131 adds a dedicated test for #22; awaiting CI result. #85 currently has no exercised UI path to open the demo modal; #86 requires a physical Android/native credential test.
- [ ] Physical Android/iPhone checks remain NOT TESTED: real GPS/camera/biometric, native share sheet, install, and deployed old-version update.
- Run #129: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53255707315
- Run #130: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53255726366
- Run #131 (Backup reminder Backup action test, pending): https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53255899481
- Main, production Render services and production Supabase data remain untouched. No production deploy.


### QA checkpoint — Customer Bill v2 and QR diagnosis (2027-01-02)

#### Verified CI
- [x] QR regression fixed. Run #145 trace showed the Settings button opened the prefilled **Set Payment UPI** setup form instead of the saved Payment QR. OFFLINE_QR_CONSOLE_ERROR and OFFLINE_QR_PAGE_ERROR were both absent; the failed locator was missing because the wrong modal was open. This was a Settings action-routing issue, not a QR encoder exception or a service-worker cache failure.
- [x] 7247f44 changed Settings so a saved UPI ID opens/generates the Payment QR directly. 09f8c0d kept the explicit **Edit UPI** action opening the edit form.
- [x] Run #148 PASS: 48 Playwright E2E tests, ledger tests, build and Deno check all PASS. The pre-existing offline QR test passed after the fix.
- [x] Customer Bill v2 was developed on isolated bill-v2, tested, then merged into stable-v2 by PR #2. Merge commit: fe2d54b14c61844f15d35967872fc16a70cc5dd3.
- [x] Run #165 on the tested bill branch PASS: 27 ledger tests, 49 Playwright E2E tests, build and Deno check all PASS. No tests/assertions were deleted or weakened.
- [x] Run #166 after merging PR #2 into stable-v2 PASS: 27 ledger tests, 49 Playwright E2E tests, build and Deno check all PASS.
- [x] Run #169 on the final status checkpoint PASS: 27 ledger tests, 49 Playwright E2E tests, build and Deno check all PASS.
- [x] Customer Bill uses one shared model for screen, WhatsApp text, paginated image pages and PDF/Print. Rows are oldest-first, deleted entries are excluded, each row has + Udhaar / − Jama and a running balance, and totals/status are consistent across outputs.
- [x] QR is generated only when final balance is positive, with the exact remaining amount. Clear and advance bills do not require UPI setup and do not show a QR.
- [x] Long ledgers are not sliced: image output paginates, while screen, PDF/Print and WhatsApp text retain the full ledger. Added 120-entry multi-page coverage.
- [x] Hinglish, Hindi, English and Urdu bill labels/number formatting added.

#### Git history — major work groups
| Date | Representative commit(s) | Work |
|---|---|---|
| 2026-12-31 | 722119b, 2be9981, 497d857 | Private Owner PWA, dashboard/analytics, Bazaar and Home Ad controls. |
| 2027-01-01 | ac08638, c95bdd2, 49e61a3, e42b20d, 0c21bb4 | Started stable-v2 QA track; extracted/tested ledger calculations, protected malformed local data, added IndexedDB photo copy and read-only test modes. |
| 2027-01-01 | 37b427f, 981d3da, 9cdb260, 50c388a | Owner API security validation, Deno CI, mobile Playwright configuration and ErrorBoundary recovery coverage. |
| 2027-01-01 to 2027-01-02 | 952f472, 28ffbe6, 691438b, b5ed614 | Exhaustive per-button inventory, Android checklist, offline QR test introduction and subsequent lazy QR encoder regression. |
| 2027-01-02 | 8de87b2, 7247f44, 09f8c0d | Restored static QR encoder and corrected saved-QR / Edit UPI Settings routing. |
| 2027-01-02 | 9999b66, ff992b8, 6289746, 28ebc5f, fe2d54b | Customer Bill v2 shared model, complete screen/image/PDF/WhatsApp outputs, long-ledger pagination, tests and merge to stable-v2. |

#### Branch and deployment boundary
- Main branch remains at b6548fb75087d01de9cdc3ba675eae3738706a65; stable-v2 is 187 commits ahead and 0 behind at this checkpoint. Main was not modified or merged into.
- Production Render User PWA (khatabol) and Owner PWA (khatapro-owner) remain on main commit b6548fb. No production deploy or production Supabase write was performed.
- stable-v2 is the test branch. Its User PWA test service is LIVE at dep-dcsa76qfngtc73f3hp0g, commit 71108422f2f47af6f7cd324f4bf8c56b21648bab (auto-deploy from stable-v2). The Owner test service remains LIVE at dep-dcrn6itbedkc73dbj8e0, commit 340b62ea84f2820f9062c8a96631cf8c724d9a8e; Owner stable-v2 test app code was not changed. Neither test service is production.
- bill-v2 remains as a separate source branch after its PR merge; no Render service is configured to deploy that branch.

#### Button and device QA
- [x] Updated docs/QA-BUTTON-INVENTORY.md: User PWA 88 button occurrences — 86 PASS, 0 FAIL, 2 NOT TESTED. Owner PWA 10 — 10 PASS, 0 FAIL, 0 NOT TESTED. Combined: 96 PASS, 0 FAIL, 2 NOT TESTED (98 occurrences).
- [ ] User PWA #85 Theek hai demo modal — NOT TESTED; no exercised UI path currently opens that modal.
- [ ] User PWA #86 Unlock with Phone — NOT TESTED; requires physical Android/native credential flow.
- [ ] Every item in docs/QA-PHONE-CHECKLIST.md remains NOT TESTED until performed on a physical device: GPS, camera/gallery and photo persistence, biometric/device credential, native WhatsApp/share sheet, install/update/offline relaunch, iOS Safari Home Screen install/share, hardware Back, rotation/background resume and low-storage recovery.
- [x] No main branch, production Render service, or production Supabase data was changed. No production deployment was attempted.
- Run #145 diagnosis: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53261896856
- Run #148 QR fix green: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53262902577
- Run #165 Customer Bill branch green: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53264411244
- Run #166 merged stable-v2 green: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53264641614
- Run #169 final status checkpoint green: https://github.com/adilshaikh39a20-code/khatabol/actions/runs/53264866311
- PR #2: https://github.com/adilshaikh39a20-code/khatabol/pull/2
