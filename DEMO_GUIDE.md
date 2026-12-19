# Demonstration · external order to operational intelligence

Start the Compose build as described in README. Use a clean isolated project before its scheduled sync. Select the 30 days ending today. Keep the same UTC window and pricing throughout.

|Step|Action and evidence|
|---|---|
|1|Overview starts at **261 orders, $54,371 net sales, $21,128.08 gross profit**. The complete seed spans 715 orders, 120 customers, 40 products and 90 dates.|
|2|Open Automations → Order sync → Run in n8n → Normal service. Inspect source n8n, its execution number, the correlation and five OK attempts.|
|3|Orders → search sync-. Find 250 supplied records. Open an order to inspect its captured prices. Overview now shows **511 orders, $103,259 net sales and $40,656.97 gross profit**.|
|4|Run another normal sync. A second execution processes five pages. The 250 references and dashboard amounts are unchanged.|
|5|Select 429 Rate limit. Page two should log HTTP 429 followed by success. Select 503 Temporary failure for one 503 followed by success.|
|6|Select 503 Sustained outage. Inspect one committed page and three failed attempts on page two. Open View incident.|
|7|Choose Recover in n8n and confirm. The recovery graph acknowledges the incident, resumes with normal responses and verifies successful completion. Inspect the child showing pages two through five. The incident is resolved with notes.|
|8|Open Reports → Sales, check the same range. Net shipping is $37.50, tracked separately. Download the CSV in cents. Open Business analyst → What needs attention? and inspect the incident, retry outcome and remaining seeded incidents.|
|9|Run Follow-up and Daily report in n8n. Open Local outbox. No external message was sent. Repeat to verify deduplication.|

The upstream API and controlled faults are synthetic. The loopback browser requests, Docker containers, n8n webhooks, HTTP statuses, transactions and reports are actual. Already synchronized projects show no new orders on replay. To reproduce the first import use another fresh isolated project. The recordings use a fresh film project. The native regression test separately creates a pending order and intentionally ends at 966 rows.

[Actual n8n order graph](portfolio/live-pipeline.png) · [Exhausted retries](portfolio/live-failure-log.png) · [Recovery graph](portfolio/live-response.png) · [Child attempts](portfolio/live-child-log.png) · [Financial report](portfolio/live-totals.png)
