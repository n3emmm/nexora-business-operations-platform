![NEXORA · Intelligence for every operation.](docs/banner.png)

# NEXORA · Business Operations Intelligence Platform

NEXORA connects orders, customer follow-ups and financial reports in a bilingual dashboard. Trace a supplier order from an API call to gross profit, then see how four n8n workflows handle a failed import without counting a sale twice.

[**Product trailer · 0:54**](https://github.com/n3emmm/nexora-business-operations-platform/releases/download/v1.1.0-rc.2/trailer.mp4) | [**Technical walkthrough · 4:45**](https://github.com/n3emmm/nexora-business-operations-platform/releases/download/v1.1.0-rc.2/walkthrough.mp4)
:---:|:---:
[![Product trailer showing the sales dashboard](docs/trailer.png)](https://github.com/n3emmm/nexora-business-operations-platform/releases/download/v1.1.0-rc.2/trailer.mp4) | [![Technical walkthrough showing the n8n order workflow](docs/walkthrough.png)](https://github.com/n3emmm/nexora-business-operations-platform/releases/download/v1.1.0-rc.2/walkthrough.mp4)

Both links download silent, captioned MP4s from [GitHub Releases](https://github.com/n3emmm/nexora-business-operations-platform/releases/tag/v1.1.0-rc.2). [Chapters](docs/Videos.md) · [Gallery](docs/Gallery.md) · [Demo](DEMO_GUIDE.md) · [Setup](#recommended-windows-startup-with-n8n) · [Tests](TEST_REPORT.md) · [Case study](portfolio/CASE_STUDY.md)

`v1.1.0-rc.2` · `Node.js 24.24.0` · `JavaScript` · `SQLite` · `n8n 2.50.16` · `Docker Compose`

## Can the team trust sales after a retry?

For an operations team, a second import can look like a second sale. NEXORA keeps supplier references separate from job IDs. The local acceptance ledger started with **715 synthetic orders**. Five pages of 50 brought it to **965**. Replaying the feed added **zero orders**. The dashboard below shows a narrower 30-day window, which went from 261 to 511.

![Dashboard after import with 511 orders in the selected period](portfolio/live-updated.png)

### A controlled outage on page two

```mermaid
flowchart TD
 A["Commit page 1 and cursor together"] --> B["Page 2 returns HTTP 503 three times"]
 B --> C["Open incident and keep cursor 1"]
 C --> D["Operator approves recovery"]
 D --> E["Child run resumes pages 2–5"]
 E --> F{"Final page verified?"}
 F -->|Yes| G["Resolve incident · 965 orders"]
 F -->|No| H["Keep incident open for review"]
```

[Failed attempts](portfolio/live-failure-log.png) · [Incident](portfolio/live-incident.png) · [Resumed run](portfolio/live-child-log.png) · [Resolution](portfolio/live-resolved.png)

## Four workflows in a private n8n instance

The workflow engine ran live against a simulated supplier. Protected webhooks start operator requests. Scheduled paths use UTC. Unexpected node errors route to failure handling. [API contracts](API_GUIDE.md) · [Retry and recovery rules](AUTOMATION_GUIDE.md)

### [Order synchronization](workflows/sync.json)

At 02:00 or on request, fetch supplier pages, validate each batch through the API and retry eligible failures with bounded waits. Stable references protect sales on replay.

[![Order synchronization in the n8n editor](portfolio/live-pipeline.png)](portfolio/live-pipeline.png)

### [Customer follow-up](workflows/follow.json)

At 09:00 or on request, ask the API for the next overdue task. Stop when none remain. A task ID identifies one local draft so staff can review each message.

[![Customer follow-up in the n8n editor](portfolio/live-followflow.png)](portfolio/live-followflow.png)

### [Daily business report](workflows/daily.json)

At 23:50 or on request, read failures, open incidents and overdue counts. Flag exceptions for review or archive a routine snapshot. Repeating the request refreshes the same UTC date.

[![Daily business report in the n8n editor](portfolio/live-reportflow.png)](portfolio/live-reportflow.png)

### [Incident management and recovery](workflows/recovery.json)

A five-minute watchdog checks for stale work. An authenticated operator can request recovery. Check the prior result, invoke the sync webhook if needed and require a successful child run before resolution.

[![Incident management and recovery in the n8n editor](portfolio/live-recover.png)](portfolio/live-recover.png)

## From customer records to reporting

[Customer profiles](portfolio/live-crm.png) connect to [follow-up tasks](portfolio/live-leads.png) and the [order ledger](portfolio/live-ledger.png). Net merchandise sales less product cost gives gross profit. The shipping balance stays separate. [Explore the financial report](portfolio/live-totals.png).

![Arabic right-to-left dashboard in light mode](portfolio/live-language.png)

## Architecture and reliability

![Browser, Node API, SQLite, n8n and optional provider in the original recording environment](portfolio/architecture.png)

The browser uses a session and role-checked REST endpoints. Node validates order lines, writes integer cents and commits each page with its checkpoint. n8n controls retries against the private supplier simulator. Local analysis works offline. The optional Gemini adapter has no ledger write access. [Architecture](ARCHITECTURE.md) · [Backup and restore](BACKUP_RECOVERY.md) · [Security](SECURITY.md)

**Local checks** — 12 backend groups passed along with startup, login and restore checks. The [release audit](TEST_REPORT.md) reports four passing Playwright scenarios and separate manual acceptance of imports, recovery, drafts, reports, Arabic, themes and CSV export. [GitHub Actions runs](https://github.com/n3emmm/nexora-business-operations-platform/actions/workflows/checks.yml) track the regression suite separately.

**Scope** — The films and diagram show the earlier engine. This candidate uses 2.50.16. Daily triggers were accelerated, Gemini was mocked and customer drafts remain local. Protect engine storage, including records awaiting deletion. Recovery requires operator approval. [Known limitations](KNOWN_LIMITATIONS.md)

## Recommended Windows startup with n8n

Use Node 24.24.0 and Docker Desktop in Linux container mode. Open a fresh PowerShell session in the extracted source directory. This candidate uses the official n8n 2.50.16 image pinned by digest. To populate an empty cache, obtain permission and run the following once.

```powershell
docker pull docker.n8n.io/n8nio/n8n:2.50.16@sha256:f2531b82433134a65f364167aa6b0e7999475e4b4683a54aedf665aabb75154a
```

The remaining commands work offline. Use a clean source directory and a unique Compose project for first startup. If the example name already belongs to a different installation, choose a new one. Keep the chosen name and matching private staging directory for subsequent starts. Never attach another project's volumes. Use free ports as described below.

```powershell
$env:COMPOSE_PROJECT_NAME='nexora11rc2'
node setup.mjs
docker compose up -d --pull never --no-build --wait --wait-timeout 720
docker compose ps
docker compose exec -T dashboard cat /home/node/data/bootstrap.key
```

The last command shows a **temporary password**. Run it privately, away from recordings. Sign in as **admin** at NEXORA (`http://127.0.0.1:14318`). Enter the temporary password again as the current password and choose a unique new password of 12–128 characters. Sign in again. The key file disappears after successful rotation. Later launches reuse the volume and your new password. To change it again use Profile → Change password.

Open n8n (`http://localhost:15689`) in Chrome, using **localhost** for the Secure cookie. The managed demo owner is owner@nexora.example. Read its separate private password locally using `Get-Content -Raw .\.runtime\owner`. Do not share .runtime or change credentials in workflow JSON. The editor is optional during the demonstration. The four workflows are imported and activated locally during first startup. Use Automations → Run in n8n to launch them. The first import may take several minutes. Wait for Compose to return successfully and confirm all three services are healthy. The n8n check includes registration of the four workflow routes.

In the same project shell, use `docker compose stop` to stop the release services. Use the same up command to start again. Keep named volumes and their matching .runtime folder together. Check readiness (`http://127.0.0.1:14318/api/v1/ready`) and OpenAPI (`http://127.0.0.1:14318/openapi.json`). If another project uses a port, set NX_PORT and NX_EDITOR to two unused ports in that shell before starting. Do not stop the other project. An absent cached image requires separate authorization to download. See [workflow details](AUTOMATION_GUIDE.md).

## Native Windows alternative

```powershell
node server.js
```

Leave the terminal open. In a second PowerShell window, run `Get-Content -Raw '.\data\bootstrap.key'` privately for the first sign-in at 127.0.0.1:4318 (`http://127.0.0.1:4318`). Use the rotation process above. Stop with Ctrl+C. Native storage is separate from Compose. Native mode provides the built-in simulator and local analytics. Its optional Gemini adapter requires explicit configuration. No live Gemini calls were made.

## Existing V1 installation

Keep V1 offline because its initial administrator credential was exposed. The original ZIP, application and data are unchanged. [Upgrade and recovery instructions](BACKUP_RECOVERY.md) use a database-only copy, revoke V1 sessions and replace the old administrator hash. The normal V1.1 start always uses separate storage.

## Verification and handover

The source package excludes runtime state and both MP4s. The two films are separate release assets. The original recordings and architecture illustration show the pre-refresh engine. The release audit distinguishes those results from the current runtime checks.

- [Exact test commands, results and earlier failures](TEST_REPORT.md)
- [Security](SECURITY.md) · [Accounting and data](DATABASE_SCHEMA.md) · [REST API](API_GUIDE.md)
- [Learning guide](LEARNING.md) · [Case study](portfolio/CASE_STUDY.md)
- [Scope and limitations](KNOWN_LIMITATIONS.md) · [Handover](HANDOVER.md) · [Release notes](RELEASE_NOTES.md)

This is an evaluation environment containing synthetic records. No public hosting, external messages, live customer accounts, payments or production assurance are included.
