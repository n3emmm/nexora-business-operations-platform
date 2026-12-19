# Follow one order through the code

Start with the [architecture diagram](portfolio/architecture.svg). Keep one browser tab on Automations and another on the local n8n editor. Use only the isolated demo.

### 1. Who can start a job?

Read the switch in public/app.js. Run in n8n creates a key in the form, so a second submission of that form can use the same key. The API in server.js checks the browser origin, custom header, session and role. Hiding the button from viewers improves usability. The API check enforces the permission.

### 2. What does the engine do?

Open workflows/sync.json or its source graph in make-workflows.mjs. The n8n webhook and schedule converge on Start run. The graph checks whether it owns new work. It fetches a page over HTTP and branches on the status. A retry uses a wait node. A successful response goes to Commit page. Compare the path through the n8n editor with the [recording](portfolio/RECORDING.md).

### 3. What happens on a duplicate?

In orchestration.js, find begin and pageCommit. The former rejects mismatched request keys. The latter verifies the sequence, validates all supplier rows and checks the unique reference before inserting. The orders.ref constraint is a final safeguard. A workflow retry creates a new child record without renaming existing orders.

In db.js, tx starts BEGIN IMMEDIATE and commits only when the synchronous callback returns. An exception rolls back the whole page. Never put an asynchronous HTTP call in this transaction helper. The SQLite transaction finishes before a promise would settle.

### 4. Which number belongs on the dashboard?

In business.js inspect order. An item copies the selected price and cost from the catalog. For an order discount, the code rounds down the running share using BigInt and subtracts the prior allocation. At the final line the cumulative share equals the original discount.

In analytics.js calculate the worked example from DATABASE_SCHEMA.md. Net sales of 8,671 cents minus goods costing 3,314 cents yields 5,357 cents gross profit. A 321-cent shipping charge and 599-cent shipping expense yield a separate loss of 278 cents. Compare Node's results with reconcile.py. The latter recomputes the answer from raw rows with Python integers.

### 5. How do you know the recovery worked?

Force a sustained failure. Page one commits. Page two exhausts the allowed attempts. An incident links to that run. When recovery is requested, inspect the child and find its first successful page. The resolution action checks the persisted child completion. In restart.mjs, the service stops mid-retry. On restart the interrupted status is unknown until the operator checks and recovers it.

### 6. Can a model change the ledger?

The analyst first computes evidence locally. provider.js sends only approved numeric aggregates after explicit opt-in. The adapter accepts one allowed metric and one action enum. Any malformed or timed-out suggestion leaves the deterministic answer intact. There is no generated SQL or write function. Read the malicious record test in upgrade.test.js and trace where the record text stops.

### Exercises for an independent reviewer

- Change a product cost, then compare a prior order and the next order.
- Trace a replay with the same correlation, then one with a fresh correlation.
- Try the same tasks with a viewer session. Inspect the HTTP status without sharing cookie headers.
- Check what happens when a migrated order lacks carrier cost. Verify that neither the report nor the CSV invents an expense.
- Design a worker lease before adding a second writer. Explain why startup recovery currently assumes exclusive ownership.
