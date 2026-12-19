# Scope and remaining work

This is a local, single-business demonstration using synthetic records. The running n8n engine is real. Supplier traffic, errors, older execution history and customer messages are synthetic. No sales platform, email provider or business account is connected.

|Original capability|V1.1 status and boundary|
|---|---|
|Dashboard and reports|Read from SQLite. Includes prior range, net merchandise, gross profit, shipping and operating metrics. Uses current order states for their creation dates. No tax, partial refund or period-close model.|
|CRM and orders|Contacts, histories, leads, tasks, interactions, order lines, price snapshots, lifecycle and payment changes. Pipeline is counts plus a table. No line editing after submission or inventory management.|
|Automation|Four real imported n8n graphs plus a native simulator. The upstream feed has exactly five synthetic pages. Retry-After is numeric in this lab. Manual triggers and accelerated schedule paths were verified. The watchdog fired at its normal interval. The three exact daily UTC times were not observed.|
|Incidents and alerts|Failed and interrupted runs have durable incidents. Manual resolution with notes is allowed. Engine-driven resolution requires a completed child. The in-app bell is local. No external notifications.|
|Business intelligence|Five approved question types. Optional Gemini ranking tested with mocks only. No free-text generative chat, provider billing, private uploads or model-generated SQL.|
|Administration|Admin, operator, viewer, expiring sessions, self-service password change and audit history. Role changes revoke sessions. Webhook headers may persist in private engine storage while awaiting cleanup. No account deletion, email recovery, MFA, tamper-proof audit store or encrypted-at-rest database.|
|Product experience|English and Arabic menus, themes, keyboard shortcuts, mobile navigation and browser preferences. Some technical messages and user-entered records stay in their source language. No independent linguistic, touch-device or screen-reader certification. Swipe or scroll wide tables.|
|Engineering|Native Node SQLite and ES modules with Python verification. See ARCHITECTURE.md for the evaluation of the original preferred stack. API response definitions are partial. Browser snapshots and synchronous scrypt are intended for small datasets. Single-process recovery assumes a single application writer.|
|Tests and delivery|Windows Chrome and Docker Desktop verified. GitHub Actions configuration is included and unexecuted remotely. Optional standalone Dockerfile, other operating systems and full n8n volume disaster recovery were not verified. No repository publication.|
|Media|Two captioned MP4s and actual screenshots. No narration or soundtrack. Duration is editorial, not elapsed workflow latency.|

Before using real data, arrange an independent security and accounting review. Consider a separate application runtime image, TLS, secret rotation tooling, scoped reporting permissions, bounded server-side queries, release dependency scans and independent accessibility testing.

## Release-specific limits

The pre-publication audit used Windows Chrome and fresh Docker volumes. The original recordings, diagram and manual acceptance precede the runtime refresh. The n8n image has a different Node version from native execution. The extra readiness query reads the pinned engine's SQLite webhook table. Revalidate its schema before changing engine versions.

A local n8n startup logged a blocked request to the vendor MCP registry and a missing internal Python runner. These optional facilities are unused by the supplied graphs. The Python accounting check runs on the host. Runtime versions were reviewed against selected advisories. There is no complete image-layer or transitive dependency attestation. No Git history or remote repository was available to scan. The source archive and media have SHA-256 manifests but are unsigned. See [security and data retention](SECURITY.md).
