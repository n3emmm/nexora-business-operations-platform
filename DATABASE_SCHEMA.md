# Storage and definitions

```mermaid
erDiagram
 users ||--o{ sessions : owns
 customers ||--o{ orders : places
 customers ||--o| leads : enters
 customers ||--o{ tasks : schedules
 customers ||--o{ interactions : records
 orders ||--|{ items : contains
 products ||--o{ items : snapshots
 workflows ||--o{ runs : tracks
 runs ||--o{ attempts : records
 runs ||--o| incidents : raises
 runs o|--o{ runs : retries
```

schema.sql preserves the V1 baseline. migration-2.sql adds nullable shippingExpense, users.mustChange, engineId, fault mode, recoveryTarget, a workflow registration and an attempt index. db.js migrates empty or V1 databases inside BEGIN IMMEDIATE and refuses unknown versions. A database-only V1 copy gets a new administrator password, restricted first login and complete session invalidation. Version 2 is not backward readable by V1. Retain an untouched source for rollback. See db.js for foreign keys, WAL and busy timeout. Audit rows reference actors and targets as text. Outbox refs deduplicate tasks and daily dates. Roles are checked user attributes. Alerts are unresolved incidents. Local storage holds preferences. UTC ISO dates throughout.

|Measure|Rule|
|---|---|
|Gross sales|Captured item prices × quantities on paid, fulfilled orders created within inclusive UTC dates.|
|Discount|Allocated merchandise discounts, counted once.|
|Revenue / Net sales|Merchandise gross sales minus discounts. No shipping charges included.|
|COGS|Sum of item quantity × captured unit cost.|
|Shipping|Customer shipping charges on the same recognized orders. The order total is net merchandise plus shipping.|
|Shipping expense and net|Known carrier cost and charge less cost. If even one recognized order lacks cost, the aggregate expense and net are unknown. Missing count is reported. Legacy V1 records retain NULL. The synthetic sync explicitly models free fulfillment.|
|Gross profit|Net sales less COGS. Shipping is reported separately. Tax, payment fees and overhead are outside the model.|
|Orders / pending|All created orders including cancellations and refunds / currently pending subset.|
|Average order value|Revenue divided by recognized order count, rounded to nearest cent. Excludes shipping. Zero for no sales.|
|Active customers|Distinct buyers on recognized orders. Sparklines use distinct buyers per day.|
|Success rate|Successful runs divided by successful plus failed runs started in range. Unknown and running excluded. No denominator gives a dash. Seed runs included.|
|Open incidents|Currently unresolved incidents detected in range. Bell and daily outbox count all unresolved incidents.|
|Change|Difference divided by absolute previous amount for preceding equal-length range. Zero base gives a dash.|
|Products|Recognized merchandise grouped by product, excluding shipping. Top by net sales. Analyst sorts by gross profit.|
|Follow-up|Unfinished task due before the selected end date. Current status is used.|

Amounts use integer USD cents. Up to 20 distinct lines per new order, quantities 1–100. The cumulative proportional discount is floored with BigInt, then the previous allocation is subtracted. This preserves every cent. Zero gross permits zero discount only. Product edits leave snapshots unchanged. Unpaid pending orders may be paid or cancelled. Paid pending orders may be fulfilled or fully refunded. Fulfilled orders may be fully refunded. Full refunds reverse recognition on the original date. No partial refunds or immutable accounting-period close. Reports describe current record states for creation dates.

Lead transitions are new → qualified → won, with loss allowed from either active stage. Each customer has at most one lead and one task per due date. Incidents require open → acknowledged → resolved with notes. Unique external references, customer email, execution correlations and a partial unique index for running flows enforce deduplication.
### Worked example

Two line totals of 3,702 and 5,142 cents yield 8,844 gross merchandise. A discount of 173 leaves 8,671 net sales. COGS of 3,314 leaves 5,357 gross profit. Shipping collected is 321 and the carrier charges 599, so shipping contributes −278 cents. The customer owes 8,992 cents. No shipping amount enters gross profit. See upgrade.test.js and reconcile.py for independent calculations.

Persisted daily outbox snapshots created before the migration remain historical until regenerated. V1 formulas may differ. Seed history in the new version has explicit synthetic carrier charges. A full refund removes all recognized sales and shipping for that order. This simplified operational report cannot account for an actual carrier invoice retained after a refund.
