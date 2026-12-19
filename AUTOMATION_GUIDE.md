# n8n integration

Use the Compose steps in README. The Compose file defaults to nexora11. The startup guide selects a new project named nexora11rc2 for this candidate. Keep the selected project name in the shell for all subsequent Compose commands. Test and film stacks use different project names, loopback ports, generated credentials and volumes. Do not import into an existing n8n profile. Do not point this stack at another database.

## Startup

setup.mjs stages a source allowlist and creates four independent secrets under the private staging directory. boot.mjs configures an environment-managed n8n owner with a bcrypt hash and sets the instance encryption key. It imports separate Header Auth credentials from a temporary file, removes the file and imports the four sanitized JSON definitions. The n8n command called publish:workflow enables each definition **inside this private instance**. No online publication takes place. A workflow fingerprint avoids repeating imports on restart. The JSON definitions are authoritative. Export any editor changes before modifying them. Run node make-workflows.mjs to regenerate definitions from the source graph and restart n8n after changes.

|Workflow|Trigger and branches|Persistent result|
|---|---|---|
|Order synchronization|Protected webhook or 02:00 UTC. Fetch pages, branch on HTTP status, wait and retry eligible errors, commit each valid batch, repeat until page five.|External refs sync-1 through sync-250, per-run cursor and attempt list.|
|Customer follow-up|Protected webhook or 09:00 UTC. Request the next overdue task ID. If one exists request a draft and advance the cursor. Stop when none remain.|One local draft per task. No send endpoint.|
|Daily business report|Protected webhook or 23:50 UTC. Ask for open incidents, failed runs and overdue counts. Select review or routine archive branch.|One refreshed report per UTC date. Review decision recorded in attempts.|
|Incident management and recovery|A five-minute schedule checks for an interrupted worker. An authenticated operator request acknowledges a failed sync, checks previous success, and calls the sync webhook to resume if needed.|Child run with the original cursor. Resolution requires a successful n8n child through page five. A failed recovery leaves evidence.|

A schedule is active whenever the service is running. Do not leave a clean filming fixture running across the 02:00 UTC sync if you need to capture a first import. Webhook-triggered runs were verified. The five-minute watchdog ran on its original schedule. Accelerated test triggers verified the other branches. See [timer evidence](TEST_REPORT.md) for exact scope.

## Recovery rules

The feed is a synthetic HTTP service in Node, reached over the private network by n8n. It is external to the workflow engine. A fault parameter affects page two only. Rate limit sends HTTP 429 and Retry-After of one second. Temporary failure sends one 503. Sustained outage sends three 503s. Invalid content returns an incomplete page. n8n waits one then two seconds, honoring numeric Retry-After up to the configured five-second bound. Three attempts are allowed. Unexpected node errors route to a failure action. The backend marks an unfinished run unknown on application restart. The scheduled watchdog handles a stale worker. Every failure belongs to a unique execution.

Reusing a key with the same parameters returns existing execution data. A second independent run rereads the feed. The SQLite unique order reference prevents duplicate revenue. n8n-only callbacks are scoped to a worker Host and separate secret. The local simulator, optional legacy REST hook and seeded history are never labeled n8n. Completed execution history is disabled. The engine database may still hold webhook headers temporarily. Treat the volume as private. NEXORA holds sanitized run IDs, attempt history and audit records.

Open Automations and use **Run in n8n**. Choose **Run locally** only to compare the simulator. Use Refresh to see schedule-driven changes. For a failed n8n sync choose **Recover in n8n** on either the incident or the execution. Manual acknowledgement and manual resolution with notes remain separate operator options.

## Troubleshooting

- If the editor redirects to setup, stop the isolated project and verify the managed owner, mounts and pinned image before continuing.
- If the app has no Run in n8n buttons, check that you are signed in as an operator or administrator on the Compose port.
- Waiting for first start includes n8n migrations, imports and four local activations. Use docker compose ps and docker compose logs --tail 20 n8n for status. Never paste credentials or unfiltered logs into a report.
- A missing .runtime directory cannot be reconstructed from a populated encrypted n8n volume. Preserve them as a pair. Do not delete volumes to troubleshoot.
