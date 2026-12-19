# Handover · NEXORA V1.1

**Project owner** Naeem Almousa  
**Release candidate** 1.1.0-rc.2  
**Source archive** NEXORA-1.1.0-rc.2-source.zip

The original V1 ZIP retains SHA-256 44FFB19BB0C770476969F877328DBEC71C316396411E677FC9D0CA606171B59A. The existing app and its data were not upgraded in place. Treat V1's original administrator password as compromised and keep V1 offline. The new build uses separate credentials. A migration of a V1 database-only copy discards old sessions and replaces the admin hash.

## Local startup

Open a fresh PowerShell session at the extracted project root. Follow [the startup instructions](README.md) to select a new project name, unused ports and a private staging directory.

Use the same project name throughout. The following example assumes the name is unused and the image is already cached.

```powershell
$env:COMPOSE_PROJECT_NAME='nexora11rc2'
node setup.mjs
docker compose up -d --pull never --no-build --wait --wait-timeout 720
docker compose exec -T dashboard cat /home/node/data/bootstrap.key
```

Run the last command privately on first use. Sign in as admin at [the dashboard](http://127.0.0.1:14318) and replace the temporary password. Use [the isolated workflow editor](http://localhost:15689) if needed. See [README](README.md) for editor access and native mode. Stop the release stack with docker compose stop. No automatic deployment or background installation is required.

## What changed

|Area|Files and purpose|
|---|---|
|Core|db.js, private.js, migration-2.sql and backup.js implement protected storage, version-two migration, rotation and recovery.|
|Business intelligence|business.js, analytics.js and provider.js implement merchandise accounting, shipping reconciliation, evidence and optional structured Gemini ranking.|
|Server|server.js validates sessions, origin and worker boundaries. orchestration.js protects n8n transactions. flows.js retains local simulation.|
|Infrastructure|compose.yaml, gateway.mjs, boot.mjs, setup.mjs, make-workflows.mjs and workflows/ provide the private gateway, volume-backed n8n and four executable graphs.|
|Interface|public/ contains the existing visual design, navigation fixes, bilingual states, reports, CSV, security dialogs and execution controls.|
|Checks|verify.test.js, upgrade.test.js, reconcile.py, smoke.mjs, e2e/, browser.test.mjs, integration.mjs, engine-actions.mjs, restart.mjs and .github/workflows/checks.yml cover native, browser and integration paths.|
|Media|capture.mjs, timeline.mjs, render.mjs, validate-media.mjs and portfolio/ cover actual recordings, screenshots and the architecture graphic.|

## Results and limits

The repeatable scenario added 250 synthetic supplier orders, no duplicate on replay and $48,888 of new net merchandise sales. Real n8n handled 429 and 503 responses, completed a child recovery and resolved the incident. A separate process interruption test verified persisted checkpoints. An isolated volume backup restored 965 orders and no sessions. Twelve backend tests and four Playwright scenarios passed, along with the original Chrome scenario and separate live n8n browser exercise.

A working Python 3.14.7 installation supplied independent ledger verification. The existing Node backend and ES frontend remain in place. [Architecture](ARCHITECTURE.md) evaluates the alternative technologies. Live Gemini, remote CI and the three exact daily clock times remain unverified. See the schedule evidence in TEST_REPORT.md. [All limitations](KNOWN_LIMITATIONS.md) and [test evidence](TEST_REPORT.md).

## Independent acceptance checklist

- Compare the V1 hash and review the packaged file list for runtime artifacts.
- Confirm forced rotation, multi-session invalidation and viewer denial via direct API requests.
- Recompute net sales, product costs, full refund reversals, shipping expenses and unknown historical costs from line items.
- Inspect the four n8n canvases. Check repeated key versus new key, attempts, cursor, unknown outcome and recovery child lineage.
- Perform a restore into a new folder and review OS permissions, backup access and n8n volume ownership.
- Review Arabic terminology, keyboard-only usage, narrow screens and printed output with independent users.
- Before real data use, evaluate deployment hardening, dependency updates, access segregation, incident retention and accounting policy.

[Demonstration](DEMO_GUIDE.md) · [Security](SECURITY.md) · [Learning guide](LEARNING.md) · [Case study](portfolio/CASE_STUDY.md) · [Draft launch post](portfolio/LINKEDIN.md) · [Films](portfolio/RECORDING.md)
