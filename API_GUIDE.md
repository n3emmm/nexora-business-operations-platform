# HTTP API

Native base http://127.0.0.1:4318/api/v1. Compose base http://127.0.0.1:14318/api/v1. [OpenAPI document](public/openapi.json) describes browser and webhook routes. Responses are JSON. Mutations use POST with Content-Type application/json. Browser writes including login require exact Origin and X-Nexora set to 1. The HttpOnly cookie name is nx11_ followed by the public port. Never put credentials in URLs.

|Path|Behavior|
|---|---|
|GET health, ready|Public database probe|
|POST login, logout|Name and password. Login returns mustChange. Logout accepts an empty object.|
|POST password|Current and next fields named current and next. Revokes all user sessions. A bootstrap session can only rotate or log out.|
|POST orchestrate|Compose only. Flow sync, daily, follow or recovery, a unique key and optional fault and parent. Recovery requires the failed sync run ID as parent.|
|POST analyst/gemini|Explicit native opt-in only. Send from, to and topic. Local evidence is retained on provider error. No arbitrary prompt field.|
|GET workspace|Authorized snapshot. Users and sensitive audit categories restricted to admins.|
|GET dashboard, reports|Optional from and to ISO dates, inclusive 1–366 days. Defaults to 30. Returns metrics, previous, trend, orders, runs, incidents, products, customers, workflows and overdue.|
|GET analyst|Same range with topic overview, revenue, products, follow or workflows. Returns local evidence rows.|
|GET customers, products, orders, items, tasks, interactions, leads, automations, executions, attempts, incidents, outbox, users, audit|Page starts at 1, 50 rows, optional exact status. Response contains page, total and rows.|
|POST customers, products, users|Omit id for create. Provide id and editable fields to update. Admin required for users.|
|POST leads, tasks, interactions|Customer id, plus due date or note where needed. Lead update takes id and stage. Task id alone completes it.|
|POST orders|New key per distinct purchase. Update with id and status paid, fulfilled, cancelled or refunded.|
|POST executions|Flow, key, optional fault and parent run id. Returns persisted execution.|
|POST incidents|Id and status acknowledged or resolved. Resolution requires notes.|
|POST hook|Dedicated bearer token and flow plus key. No browser session.|

Example order payload

```json
{"key":"counter-001","customer":1,"payment":"unpaid","items":[{"product":1,"qty":2}],"discount":100,"shipping":500,"shippingExpense":430}
```

Order amounts are cents. Omitted shippingExpense means unknown. 200 includes confirmed business failures in the execution status. Inspect that field. 400 validation, 401 missing session, 403 forbidden, 404 missing record, 405 method, 409 collision, 429 login throttle, 500 sanitized error. Error object has an error string. OpenAPI response schemas are outlines. GET feed is private to the process.
## Private worker contract

Only requests with Host dashboard:4318 and the private worker credential can use /api/v1/worker/. GET supplier requires id, page and attempt. It returns the actual status and a JSON body carrying the requested coordinates. POST operations take an execution id except for begin and expire. begin validates flow, key, engineId, fault and optional parent. commit receives rows and coordinates. complete verifies the cursor. fail records the incident. next and draft iterate tasks. summary and store create the daily report. ack and resolve check recovery lineage. expire detects stale workers. The private contract is implemented in orchestration.js. It is intentionally excluded from public browser OpenAPI.

### Optional Gemini

Disabled by default. Native startup can opt in with GEMINI_ENABLED set to 1 and a privately supplied GEMINI_API_KEY. Use only a separately approved no-cost account and a process-local secret mechanism. Never paste the key into the repo, shell history or recorded screens. The default dashboard and Compose lab operate offline. Only the explicit Ask Gemini button submits numeric metrics. The adapter targets Gemini 3.5 Flash Lite with a bounded schema, five-second timeout and a short global request budget. Responses select a metric and a recommended action. All displayed figures are copied from local evidence. Mock tests exercise unavailable, malformed, quota, injection and timeout paths. No paid calls or live verification.
