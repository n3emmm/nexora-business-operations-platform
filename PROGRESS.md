# V1.1 build
A separate allowlisted copy was created from V1 files. Original V1.zip SHA256 44FFB19BB0C770476969F877328DBEC71C316396411E677FC9D0CA606171B59A. No existing data copied. Docker has a cached n8n 2.20.0 image with Node 24.14.1 and SQLite backup support. Native Node 24.18.0.
- Version 2 migration, bootstrap revocation, session invalidation and finance reconciliation implemented. Twelve tests pass, including an independent Python 3.14.7 check and mocked Gemini failures.
- Cached n8n 2.20.0 imported four workflows. QA ran real webhooks, page commits, replay, 429, transient and sustained 503, recovery, local follow-ups and daily report. Restart during retry persisted a cursor and produced an unknown run. Retrying via the recovery workflow resolved it.
- Desktop Chrome regression and three Playwright scenarios passed after fixing keyboard activation and correcting a test selector. Film project is separate from the main QA stack. No V1 credentials or databases were used.

## Original build state
Twelve backend groups including Python, four Playwright scenarios, original Chrome regression, live QA, live browser-to-engine controls and restart recovery passed. A Compose backup restored with 965 orders and zero sessions. Both MP4s were rendered, decoded and played. QA and film services stopped. V1 remains unchanged.

Resume with README.md and TEST_REPORT.md. Optional independent follow-up areas include the three daily UTC trigger times, live provider validation with owner-approved no-cost access, GitHub CI after publication approval, native-speaker RTL review, and backup of a complete engine installation. No source-control push or deployment authorized.

## Release review

The 1.1.0-rc.2 candidate is a separate source tree. Use RELEASE_NOTES.md and TEST_REPORT.md for the audited versions and limits. The original archives and acceptance volumes remain in place.
