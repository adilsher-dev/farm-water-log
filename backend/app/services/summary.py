import math
from datetime import date
from typing import Iterable


def compute_summary(automation_date: date, readings: Iterable[tuple[date, float]]) -> dict:
    """`readings` must already exclude flagged readings. Pure function: no database access."""
    readings = list(readings)
    baseline = [v for d, v in readings if d < automation_date]
    post = [v for d, v in readings if d >= automation_date]

    result = {"baseline_count": len(baseline), "post_count": len(post)}
    if not baseline or not post:
        return {"status": "insufficient_data", **result}

    baseline_daily = sum(baseline) / len(baseline)
    post_daily = sum(post) / len(post)
    reduction = None if baseline_daily == 0 else (baseline_daily - post_daily) / baseline_daily * 100
    water_saved = max(0.0, sum(baseline_daily - v for v in post))

    return {
        "status": "ok",
        **result,
        "baseline_daily": round(baseline_daily, 2),
        "post_daily": round(post_daily, 2),
        "reduction_percent": None if reduction is None else round(reduction, 2),
        "water_saved_m3": round(water_saved, 2),
        "credits": math.floor(water_saved / 1000),
    }
