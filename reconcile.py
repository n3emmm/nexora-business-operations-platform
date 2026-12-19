"""Independent check of an isolated test ledger using only Python's standard library."""
import json
import sqlite3
import sys
from pathlib import Path

folder = Path(sys.argv[1]).resolve()
if folder.parent != Path.cwd() or not folder.name.startswith(".test-"):
    raise ValueError("Use a test directory")
db = sqlite3.connect((folder / "demo.sqlite").as_uri() + "?mode=ro", uri=True)
start, end = sys.argv[2:]
result = dict(grossSales=0, discount=0, cogs=0, shipping=0, shippingExpense=0, missingExpenses=0)
for oid, discount, charged, cost in db.execute(
        """SELECT id,discount,shipping,shippingExpense FROM orders
           WHERE date(date) BETWEEN ? AND ? AND payment='paid' AND status='fulfilled'""", (start, end)):
    lines = db.execute("SELECT qty,price,cost,discount FROM items WHERE ord=?", (oid,)).fetchall()
    assert lines and sum(line[3] for line in lines) == discount
    result["grossSales"] += sum(q * p for q, p, _, _ in lines)
    result["cogs"] += sum(q * c for q, _, c, _ in lines)
    result["discount"] += discount
    result["shipping"] += charged
    result["missingExpenses"] += int(cost is None)
    result["shippingExpense"] += cost or 0
result["revenue"] = result["grossSales"] - result["discount"]
result["profit"] = result["revenue"] - result["cogs"]
result["shippingNet"] = result["shipping"] - result["shippingExpense"]
if result["missingExpenses"]:
    result["shippingNet"] = result["shippingExpense"] = None
print(json.dumps(result))
db.close()
