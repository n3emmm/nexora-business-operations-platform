ALTER TABLE orders ADD COLUMN shippingExpense INTEGER CHECK(shippingExpense IS NULL OR (typeof(shippingExpense)='integer' AND shippingExpense BETWEEN 0 AND 10000000));
ALTER TABLE users ADD COLUMN mustChange INTEGER NOT NULL DEFAULT 0 CHECK(mustChange IN (0,1));
ALTER TABLE runs ADD COLUMN engineId TEXT;
ALTER TABLE runs ADD COLUMN fault TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE runs ADD COLUMN recoveryTarget INTEGER REFERENCES runs;
CREATE INDEX attempts_by_run ON attempts(execution,page);
INSERT INTO workflows VALUES('recovery');
DELETE FROM sessions;
PRAGMA user_version=2;
