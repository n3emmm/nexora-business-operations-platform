# NEXORA V1.1

Use synthetic data exclusively. Keep V1 and existing user data untouched. Never load a host n8n profile. Keep .runtime*, data, backups, browser profiles, keys and unedited footage out of version control and the release ZIP. Never send external messages or deploy. Do not pull images or purchase services without explicit approval.

Read PROJECT_PLAN.md, PROGRESS.md and TEST_REPORT.md before changing the release. Node 24.24.0 and ES modules are intentional. Migration-2.sql upgrades V1 copies in a transaction. New schema changes require a new migration. Use integer USD cents and keep shipping separate. No model can change a ledger row.

Use node --test verify.test.js upgrade.test.js with NX_PYTHON, node smoke.mjs, node browser.test.mjs and npm run e2e as appropriate. Run integration and restart fixtures only on the dedicated project named in TEST_REPORT.md. The browser test rewrites screenshots. Raw credentials must never be captured. Review original versus updated scope in KNOWN_LIMITATIONS.md.
