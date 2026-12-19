# NEXORA V1.1 · Naeem Almousa

## Can a failed import be retried without double-counting sales?

A support team needs to explain an outage and a finance team needs to trust the ledger. A green workflow indicator alone cannot answer either question. NEXORA ties each run to its attempt log, the corresponding sales records, and any incident that requires action.

![Supplier page orchestration](live-pipeline.png)

The supplier is a synthetic HTTP endpoint. n8n decides when to fetch the next page and when to stop. Node validates each batch and commits 50 orders and the checkpoint in the same SQLite transaction. A supplier reference identifies one order. A correlation key identifies one job. A recovery request creates a child linked to its failed parent. The backend verifies the child's final page before the recovery workflow closes the incident.

## Measured results

|Synthetic 30-day window|Before|First sync|After replay and recovery|
|---|---:|---:|---:|
|All orders in range|261|511|511|
|Net merchandise sales|$54,371|$103,259|$103,259|
|Gross profit|$21,128.08|$40,656.97|$40,656.97|
|Unique supplier orders|0|250|250|

The second challenge was financial interpretation. Shipping collected is a customer charge. The carrier may cost more than that charge. NEXORA displays both and leaves a legacy cost unknown when the source is incomplete. A Python reference calculation checks the Node reports from the raw snapshot rows.

![Operator view after recovery](live-intel.png)

## Engineering decisions

Two isolated projects proved the behavior. The first tested actual n8n execution and process interruption. The second supplied a clean ledger for the films. The local analyst needs no key. An optional Gemini adapter ranks a short list of database-derived metrics. Only mock responses were used for that adapter.

Naeem Almousa defined and owns the product and engineering objectives. Implementation, review remediation, automated tests, recording and documentation were AI-assisted with Codex. The evidence describes a local synthetic environment. It does not establish client revenue, service-level commitments, adoption or production security.

## Interview prompts

- Explain why the order reference and execution correlation must be different.
- Trace the failure that occurs after an order page commits but before its response reaches n8n.
- Show how a foreign key and rollback protect the order header when a line fails.
- Demonstrate how a viewer is prevented from creating an order by the API.
- Explain how the UI works during a Gemini outage and which fields the external model cannot see.
- Propose how you would replace synchronous SQLite snapshots with bounded queries and lease-based job ownership at higher volume.

[Technical walkthrough](RECORDING.md) · [Design decisions](../ARCHITECTURE.md) · [Evidence and limitations](../TEST_REPORT.md)
