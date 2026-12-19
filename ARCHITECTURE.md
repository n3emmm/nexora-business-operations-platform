# Architecture and decisions

The diagram records the original 2.20.0 build used in the films. The release candidate uses n8n 2.50.16 with the same service boundaries.

![NEXORA boundaries](portfolio/architecture.svg)

[Full-resolution diagram](portfolio/architecture.png)

## One ledger, two ways to start work

The composition has three processes. A small TCP gateway forwards only the app and editor ports on the host loopback address. It holds no application secrets or database mounts. The two private services share an internal network. This matters because an internal-only Compose network alone did not publish usable loopback ports on the tested Docker engine. Browser requests use the configured public host and exact Origin. Worker requests use dashboard:4318 and a separate private header. The application calls n8n:5678 via authenticated webhooks.

Node owns the domain model, immutable order snapshots, database migrations, analytics and audit events. n8n controls execution decisions including paging, branching, scheduling and retry timing. The worker adapter independently validates state transitions. No workflow receives SQL, database files or session cookies. The limited native simulator in flows.js still supports offline testing. Seed, webhook, local and n8n sources have separate labels.

## Architecture assessment

|Candidate|Decision for this release|
|---|---|
|Python, FastAPI, SQLAlchemy, Pydantic, Alembic|A second executable at C:\msys64\ucrt64\bin\python.exe runs Python 3.14.7 with SQLite 3.53.4. The earlier Store alias observation was incomplete. Those web dependencies were unavailable in the interpreter. Python independently reconciles the ledger. A new server and ORM would duplicate working validation and require reconciling two migrations. Retain Node for this release.|
|React|Component-level state could help if forms and views grow. Replacing event routing, dialogs and the bilingual render loop would require a new browser baseline. Keep the working ES modules.|
|TypeScript|Typed API contracts are a useful incremental next change. Start with declarations and type checking of the worker protocol before considering conversion of presentation code. No compile step was added.|
|Tailwind CSS|Existing CSS variables already cover two themes, logical directions, responsive navigation and print. Migrating the utility layer adds churn without solving a verified visual defect.|
|Recharts|The current SVG chart already exposes keyboard-focusable daily tooltips. Recharts would introduce a React dependency. Reassess if new charts need synchronized selections or more complex scales.|
|Vite and icon packages|Current local assets are served directly with no remote fonts or CDN. Keep original paths, mark and icons.|
|Playwright and CI|Playwright 1.66.1 is an exact development dependency. A lockfile fixes its dependencies. Browser and API tests run locally. CI is configured and has not run on GitHub.|

No framework migration was performed. Node 24.24.0 runs natively. The cached n8n 2.50.16 image includes Node 26.15.1 with SQLite and backup support. Compose uses that same cached runtime for both the gateway and app via separate entrypoints. The application does not load n8n libraries. Local image digest observed during verification was sha256:f2531b82433134a65f364167aa6b0e7999475e4b4683a54aedf665aabb75154a. The image is reused offline to avoid an additional pull. Assess updates before any wider deployment.

## Critical paths

1. A POST action checks origin, cookie, role and payload. It issues a signed-in operator request with a unique correlation key. The authenticated n8n webhook starts one workflow.
2. n8n fetches a supplier page. A transaction stores missing orders, line items, attempt result and checkpoint. HTTP waits occur outside the transaction.
3. n8n decides whether a failure qualifies for a retry. The backend independently limits allowable attempt numbers and validates each page. A terminal failure creates a linked incident. Recovery starts only when the operator requests it. A fully verified child can resolve the incident.
4. The UI refreshes its authorized snapshot after an action. Both the analyst and the report read the same UTC range. A separate browser or a scheduled job requires a refresh.
5. The app is single-process. SQLite WAL and short write transactions work for this dataset. Synchronous password hashing, snapshot size and process-local throttling need scaling work before commercial use.

## Reference material

[Node SQLite](https://nodejs.org/download/release/v24.9.0/docs/api/sqlite.html) · [n8n CLI](https://docs.n8n.io/hosting/cli-commands/) · [n8n HTTP node](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.httprequest/) · [Playwright browser channels](https://playwright.dev/docs/browsers) · [Gemini API](https://ai.google.dev/api/generate-content) · [Gemini model lifecycle](https://ai.google.dev/gemini-api/docs/deprecations).
