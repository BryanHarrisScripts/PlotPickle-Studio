"""Pure read-only arithmetic for clearly scoped evidence; never retrieves or revises scores."""
from __future__ import annotations
import math

def amount(value):
    return type(value) in (int,float) and math.isfinite(value) and value > 0

def gross_production_cost_multiple(gross, budget):
    """Return compatible range (min,max) or None, never profit or ROI."""
    if not isinstance(gross,dict) or not isinstance(budget,dict):
        return None
    fields=("titleId","editionId","runId","currency","nominalYear")
    for key in fields:
        if gross.get(key) in (None,"") or gross[key]!=budget.get(key):
            return None
    if gross.get("territory")!="worldwide" or budget.get("scope")!="production-only":
        return None
    if gross.get("status") not in ("reported","estimated") or budget.get("status") not in ("reported","estimated"):
        return None
    if not all(isinstance(row.get(k),str) and row[k].strip() for row in (gross,budget) for k in ("source","observedDate")):
        return None
    g,low,high=gross.get("amount"),budget.get("low"),budget.get("high")
    if not all(amount(v) for v in (g,low,high)) or low>high:
        return None
    return (g/high,g/low)
