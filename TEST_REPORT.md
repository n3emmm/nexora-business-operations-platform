# NEXORA V1.1 verification

Executed on the local Windows host using synthetic fixtures. The V1 application and its database were excluded. The following commands are relative to the V1.1 project root. They are grouped by purpose. Repeated runs are reported once at their final state.

## Manual acceptance reported by the user

The user confirmed these results in the local V1.1 acceptance environment. They describe the user's session before the security refresh. They are separate from automated checks and do not constitute user approval of a subsequent build.

|User-tested path|Reported outcome|
|---|---|
|Orders|n8n synchronization succeeded. Replay added no orders.|
|Incident handling|A controlled HTTP 503 opened an incident. Recovery resumed at page 2 and resolved the incident.|
|Operations|Follow-up drafts and daily reports worked.|
|Reporting and interface|Local analytics, the Arabic interface, theme switching and CSV export worked.|

## Independent pre-publication checks · 19 December 2026

Read-only checks on the acceptance stack found both SQLite databases healthy with zero foreign-key violations. Application schema version 2 had 965 unique order references, including 250 supplier references. Every order had lines, discounts reconciled and no line had negative net sales. The 115 audit entries included seed history. The acceptance stack was left running.

- The first page of execution 93 committed. Three HTTP 503 responses on page 2 left cursor 1. Recovery 94 recorded acknowledgement and verification. Child 95 completed pages 2–5. The incident was resolved. Seven draft references and one daily report remained.
- Across all dates, 819 paid and fulfilled orders had $194,536.00 in gross merchandise, $1,089.00 in discounts, $193,447.00 in net sales, $117,503.13 in product cost and $75,943.87 in gross profit. Shipping collected was $2,845.00 and shipping expense was $2,750.50. The separate shipping balance was $94.50.
- For 20 November through 19 December UTC, the independent line-item query found 511 orders, 458 recognized sales, $103,259.00 net sales and $40,656.97 gross profit. Supplier sales accounted for $48,888.00. The 19 December stored report matched the ledger at $51,709.00 in sales and $20,832.59 gross profit. These are synthetic, date-specific results.

### Original release and real schedule triggers

The original ZIP passed all 118 SHA-256 entries. Its contents matched the working release before report edits. A clean extraction without media passed an offline lockfile installation, exact regeneration of all four workflow files, both UI syntax checks, 12 backend tests with Python, smoke and restore, 4 Playwright scenarios and the original Chrome regression. No acceptance credentials were used to run these tests.

The acceptance engine's unchanged five-minute watchdog recorded 6 successes through 12:45 UTC and 45 through 16:00, including one operator recovery. Independent checks used a fresh offline Compose project with the cached n8n 2.20.0 image. Each test copy kept its real UTC trigger and added one cron interval per minute at second 03 for sync, 16 for follow-up, 32 for reporting and 47 for the watchdog. No extra intervals ship.

At the sampled checkpoint, the three business workflows had each completed 191 scheduled runs. Sync still had 250 distinct supplier orders, every completed sync covered five pages, and repeated outbox writes left seven drafts and one daily record. A six-minute-old synthetic running job inserted only in the test volume changed to unknown with one open incident at 16:00:47 UTC. The watchdog detects interruptions. A person still initiates recovery. The exact 02:00, 09:00 and 23:50 UTC daily firings were not observed. Anonymous requests to seven protected reads returned 401. Unsigned n8n and worker requests returned 403.

### Recording review

Both original H.264 files decoded completely with FFmpeg and passed Chrome playback, middle seek and end checks. Both are silent, 1600 × 900 at 24 fps. The review compared every scene's caption and sampled image with the underlying behavior. Local Windows OCR also screened one frame per second across both files (339 samples) and all 44 portfolio PNGs. The architecture graphic mentions credentials generically. No visible password, token, login screen or key was found. Sampling cannot rule out a single-frame disclosure.

|Film|Editorial assessment|
|---|---|
|Trailer · 54 seconds|Clear hierarchy and high-contrast captions. Three-to-five-second cuts suit the overview. The execution details and n8n node text pass quickly on small screens. The $48,888 increase and unchanged replay agree with the ledger.|
|Walkthrough · 4 minutes 45 seconds|Longer holds make the 429, three 503 attempts, committed cursor, child pages and final figures easier to follow. Captions remain readable. Some zooms crop peripheral controls. Pause at full size for individual rows and workflow labels.|

The recorded data, supplier faults and customer identities are synthetic. Execution IDs identify runs. The film shows the original local build. “Run in n8n” triggers a workflow on an already running engine. Scene duration is edited, drafts stay local and the analyst shown is offline. The films do not demonstrate live Gemini, customer delivery or production latency.

## Security refresh · 1.1.0-rc.2

The candidate is a separate copy. The original archives, application code and acceptance volumes were preserved. The previous native runtime and n8n image predated published security fixes. The revised native executable was tested locally without global installation. The previous acceptance services still use their original image.

|Independent check|Observation|
|---|---|
|Versions|Portable Windows Node 24.24.0 matched the official SHA-256 with a valid OpenJS Foundation signature. The official n8n 2.50.16 image contains Node 26.15.1. Docker, Compose and CI use the same image digest, `sha256:f2531b82433134a65f364167aa6b0e7999475e4b4683a54aedf665aabb75154a`.|
|Regression|Offline lockfile installation, four byte-identical generated graphs, UI syntax, 12 backend groups including Python with zero skipped, clean smoke and restore, four Playwright scenarios and the original Chrome scenario passed on Node 24.24.0. Screenshots were written only to a scratch copy.|
|Authentication and roles|Additional isolated API checks passed for mandatory rotation, HttpOnly and SameSite cookies, business writes by operators, missing request marker rejection, protected administrator, admin-only account changes, two simultaneous sessions revoked after a role change, reset and logout revocation, viewer write denial and filtered audit history. Readers can still see contacts and costs.|
|Editor and private API|A private Chrome profile authenticated as the generated owner. All four workflow canvases opened with 13, 10, 10 and 12 nodes. Unsigned sync returned 403 after activation. Synthetic records alone were used.|
|Engine and accounting|Fresh sync 91 committed 250 orders. Same-key replay returned 91. Changed parameters returned 409. A new key kept totals fixed. One 429 and a transient 503 recovered. Run 95 exhausted three attempts on page 2. Recovery 96 completed via child 97 on pages 2–5 and closed the incident. Repeated follow-up and daily runs left seven drafts and one report. Reports and offline analysis agreed. Both SQLite databases passed integrity and foreign-key checks.|
|Independent timers|The same extra intervals were applied only to a second temporary copy of the updated engine. The watchdog marked an injected stale job unknown with one open incident. Timer-driven jobs carried matching n8n execution IDs. Sales, profit and the daily report matched the ledger. No synthetic timer interval is present in the release.|
|Storage boundary|An in-container count found the trigger value in 12 pending-deletion execution rows immediately after the patched webhook exercise. No worker value matched. Four matching rows on the older engine were gone at a later check. Disabled history does not guarantee instant removal. The engine database and all backups remain sensitive. Neither is packaged.|

### Release blockers and retest

The initial patched cold start exceeded the previous 180-second grace window. The readiness endpoint could also return success before the webhooks registered. One early request returned an unknown webhook and an early editor check failed. The candidate grants n8n 600 seconds of startup grace and a 720-second Compose wait budget. Readiness also requires all four named POST registrations in the pinned engine's SQLite database, checked read-only. A second cold start from empty volumes with the corrected check returned three healthy services. An immediate unsigned sync received 403, then the full authenticated sequence passed again through replay, retry, recovery, follow-up, daily reporting and local analysis. The initial probes and corrected results are separate from the user session.

The engine reported an unavailable internal Python task runner and a blocked optional MCP registry lookup. Neither facility is used by the four workflows. No Gemini call was made. The independent accounting verifier runs on host Python. This audit did not repeat the original mid-retry process interruption on the refreshed engine or perform an in-place engine volume upgrade.

### Package verification

The allowlist starts from the 118 manifest entries of the original V1.1 archive. The two MP4s are separate release assets and the source adds a Git line-ending policy. The resulting 117 files include the CI definition and no large binaries. The largest is 156,784 bytes. Local links, JSON syntax, workflow credential references and single original schedule per graph were checked. The Git exclusions cover runtime directories, environment overrides, databases, backups, local key material and recordings. The Docker build context excludes local state.

The audit compared package bytes with known generated fixture secrets without displaying them, and screened common token formats, private-key markers and local home paths. The films also matched the originals byte for byte. No matching private values or disallowed paths were found. These checks cover the prepared files only. Git was unavailable and no remote history, hosted CI, provenance signature, full dependency attestation or external penetration test was examined.

For an identical archive, use the exact bytes listed in SOURCE-SHA256SUMS.txt. In Python 3.14 use zipfile with ZIP_STORED, paths sorted by Unicode code point and one entry per file under NEXORA-1.1.0-rc.2/. Use the fixed tuple (2026, 12, 19, 0, 0, 0), create_system 3 and external_attr 0o100644 shifted left by 16. Include no empty directories or sidecar manifests inside the archive. Verify SHA256SUMS.txt outside the extracted directory. Film encoding and time-dependent demo data are outside the deterministic source build.

## Original build results

|Check|Result|
|---|---|
|Node integration groups|12 passed, 0 failed, 0 skipped with NX_PYTHON set. Includes all eight V1 groups updated for corrected financial rules and randomized test credentials.|
|Independent arithmetic|The working MSYS2 Python 3.14.7 runtime used SQLite 3.53.4 to read raw migrated and new lines and compare all monetary fields with Node. Passed.|
|Native smoke|Clean startup, generated-key login, mandatory password change, readiness, static assets, backup, restore and subsequent login passed.|
|Original Chrome regression|Passed with 12 current captures. Includes a customer, a pending order, sync, outage, retry, manual resolution, analyst and report.|
|Playwright|4 scenarios passed in Chrome. A separate Playwright run exercised the live Docker workflow actions and recovery links.|
|Local Docker|Compose startup and health checks passed in two separate projects. Recreated containers and restarted persistent volumes with the original QA state intact.|
|Live n8n|n8n 2.20.0 imported two local credentials and four graphs of 13, 10, 10 and 12 nodes. All four activated and ran via real authenticated webhooks. Missing authentication was rejected.|
|Live failure tests|Five pages imported. Same-key replay returned the prior job. New-key replay preserved totals. HTTP 429 and an initial 503 recovered. Three repeated 503s stopped at cursor one. Recovery verified child pages two to five and incident resolution.|
|Actual interruption|During retry, the dashboard was stopped and restarted with one page committed. The stored run became unknown and an incident opened. n8n restarted and recovered the run. Rerun with final code passed.|
|Compose backup|A real snapshot from the isolated app volume was restored on the host. Integrity and foreign keys passed. 965 orders, zero sessions.|
|Gemini|Mocks only. Schema-limited ranking, malformed output, invalid action, invented values, unavailability, timeout, quota, malicious record and UI rendering covered. No credential or provider request used.|
|Portfolio|Two H.264 MP4s. Chrome playback, middle seek and ending passed. FFmpeg decoded both complete files with error-on-failure. Caption and scene sampling checked visually.|
|CI|Local commands executed. GitHub Actions configuration supplied. No GitHub execution or publication.|

## Environment and backend commands

```powershell
Get-Command py,python,python3 -All -ErrorAction SilentlyContinue
where.exe python
& 'C:\msys64\ucrt64\bin\python.exe' -I -B -c "import sys,sqlite3; print(sys.version,sqlite3.sqlite_version)"
node --version
docker compose version
docker compose config --quiet
$env:NX_PYTHON='C:\msys64\ucrt64\bin\python.exe'
node --check public/app.js
node --check public/ar.js
node --test verify.test.js upgrade.test.js
node smoke.mjs
```

The WindowsApps alias is first on PATH. The second executable worked. FastAPI, Pydantic, SQLAlchemy, Alembic, Pytest and Python Playwright were absent from that isolated interpreter. The optional independent test skips only if NX_PYTHON is unset. Native runtime was Node 24.18.0. Container Node 24.14.1 logged an experimental SQLite warning. Docker server 29.10.1, Compose 5.8.1. No image pull was required.

### Integration and unit scope

The original groups cover origin checks, login and expiry, role permissions, lead transitions, duplicate customer, atomic rollback, price preservation, discounts, status transitions, refunds, malformed page, checkpoint continuation, concurrent request exclusion, rate limiting, failure exhaustion, incident deduplication, authenticated legacy callback, analyst allowlist, backup integrity and two-process restart. The four additions cover V1 migration and password compromise, independent order arithmetic, the Python ledger and mocked provider tests. The migration fixture constructs a synthetic V1 schema. No actual V1 data was inspected.

## Browser commands

```powershell
npm.cmd ci --ignore-scripts --no-fund --no-audit
node browser.test.mjs
node node_modules/@playwright/test/cli.js test
```

Use npm.cmd ci --ignore-scripts --no-fund --no-audit for a new checkout with the supplied lockfile. This requires package availability. The Windows browser tests use installed Chrome in temporary sessions. Playwright actions include required first change, CSV comparisons including negative values and formula protection, print DOM and PDF generation, chart keyboard focus, search, notifications, every sidebar destination and overview link, theme and language persistence, responsive layouts, row activation, sorting, pagination, forms, tabs, tasks, lead changes, line management, order transitions, incidents, simulated workflow retry, analyst questions, admin role editing and viewer navigation. The print dialog was intercepted for automation. Real printer output was not tested. The optional provider button used mocked responses. Desktop layout and narrow widths down to 320 pixels were exercised. Tests cover action families, not all permutations of every row, role and locale.

## Live QA commands

Use a new PowerShell window at the release root, distinct from the normal project. These variables designate the dedicated QA fixture only. No execution-policy change is required.

```powershell
$env:NX_STAGE='./.runtime-qa'
$env:NX_PORT='14328'
$env:NX_EDITOR='15699'
$env:COMPOSE_PROJECT_NAME='nexora11qa'
node make-workflows.mjs
node setup.mjs --qa
docker compose up -d --no-build --pull never --wait --wait-timeout 720
docker compose ps
node integration.mjs
node engine-actions.mjs
node restart.mjs
docker compose exec -T -w /home/node dashboard node /opt/nexora/backup.js backup qaSnapshot11
docker compose cp dashboard:/home/node/data/qaSnapshot11.sqlite .runtime-qa/qaSnapshot11.sqlite
node --input-type=module -e "import {copy} from './backup.js'; await copy('.runtime-qa/qaSnapshot11.sqlite','.runtime-qa/restored11.sqlite')"
docker compose stop
```

Use new backup names on a repeat run. QA stores generated fixture credentials locally. Do not change COMPOSE_PROJECT_NAME to a non-test environment. restart.mjs invokes docker compose restart -t 1 dashboard and docker compose restart -t 10 n8n on the guarded project. The first QA sync was app run 91 and n8n execution 1. It added 250 orders and 4,888,800 cents. App run 95 failed at cursor one. Recovery 96 started child 97. Later checks found zero additional orders and zero revenue delta on replay. The final forced interruption occurred at run 121 and recovery 122 completed. Follow-up and daily runs were repeated to verify the outbox. Seed runs and plain REST hooks do not count as live n8n tests.

For exact film commands and durations see [recording notes](portfolio/RECORDING.md). Recording used a separate project on 14338 and 15709. Both temporary projects were stopped and their isolated volumes preserved.

## Findings and corrections

- Initial sandbox registry resolution failed. Approved project-local Playwright and FFmpeg packages were fetched from the public registry with install scripts disabled. No global install.
- Docker's internal network did not expose the host ports. A fixed loopback gateway restored access without giving the app or engine external routing.
- A front-end syntax error was corrected. Playwright then caught Enter dismissing a newly opened customer dialog. Preventing default row activation fixed it. A subsequent admin test selected the protected admin row and was corrected to select the intended observer. Chrome emitted unrelated extension registry warnings during the original test.
- PowerShell blocked a convenience script in one shell. Explicit variables replaced dot-sourcing. No policy was changed.
- A first recording attempt timed out during the daily scene. Completed footage was retained. Remaining scenes were recaptured and checked. A premature render found the missing scenes. Full rerender and an opening-title correction were verified.
- The isolated Docker backup succeeded but the first inline Node restore hit an undefined CLI entrypoint argument. The import guard was fixed and the same snapshot restored successfully.

No verified claim is made for a live model, the three exact daily clock times, actual customer delivery, accessibility certification, a remote CI run, external accounts, high-load operation or full restoration of the n8n owner volume.
