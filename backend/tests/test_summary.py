from datetime import date

from app.services.summary import compute_summary

AUTO = date(2026, 9, 1)


def rows(baseline, post):
    out = [(date(2026, 8, 1 + i), v) for i, v in enumerate(baseline)]
    out += [(date(2026, 9, 1 + i), v) for i, v in enumerate(post)]
    return out


def test_worked_example_from_brief():
    s = compute_summary(AUTO, rows([100, 110, 90], [70, 80]))
    assert s["baseline_daily"] == 100 and s["post_daily"] == 75
    assert s["reduction_percent"] == 25 and s["water_saved_m3"] == 50 and s["credits"] == 0
    assert (s["baseline_count"], s["post_count"]) == (3, 2)


def test_installation_day_belongs_to_post_period():
    s = compute_summary(AUTO, [(date(2026, 8, 31), 100), (date(2026, 9, 1), 50)])
    assert (s["baseline_count"], s["post_count"]) == (1, 1)


def test_credits_floor_at_1000():
    s = compute_summary(AUTO, rows([100], [0] * 19 + [5]))  # saved = 19*100 + 95 = 1995
    assert s["water_saved_m3"] == 1995 and s["credits"] == 1
    s = compute_summary(AUTO, rows([100], [0] * 10))
    assert s["water_saved_m3"] == 1000 and s["credits"] == 1


def test_water_saved_never_negative():
    s = compute_summary(AUTO, rows([100], [150, 150]))
    assert s["water_saved_m3"] == 0 and s["credits"] == 0 and s["reduction_percent"] == -50


def test_insufficient_data_when_either_period_empty():
    assert compute_summary(AUTO, rows([100], []))["status"] == "insufficient_data"
    assert compute_summary(AUTO, rows([], [50]))["status"] == "insufficient_data"
    assert compute_summary(AUTO, [])["status"] == "insufficient_data"
    assert "baseline_daily" not in compute_summary(AUTO, [])


def test_zero_baseline_does_not_divide_by_zero():
    s = compute_summary(AUTO, rows([0, 0], [10]))
    assert s["status"] == "ok" and s["reduction_percent"] is None and s["water_saved_m3"] == 0


def test_flagged_readings_excluded_through_api(client, farm):
    fid = farm["id"]
    base = [("2026-08-01", 100), ("2026-08-02", 100), ("2026-08-03", 100), ("2026-08-04", 100), ("2026-08-05", 100)]
    for d, v in base:
        client.post(f"/farms/{fid}/readings", json={"reading_date": d, "volume_m3": v})
    client.post(f"/farms/{fid}/readings", json={"reading_date": "2026-08-06", "volume_m3": 900})  # flagged
    client.post(f"/farms/{fid}/readings", json={"reading_date": "2026-09-01", "volume_m3": 60})
    s = client.get(f"/farms/{fid}/summary").json()
    assert s["baseline_count"] == 5 and s["baseline_daily"] == 100
    assert s["post_count"] == 1 and s["water_saved_m3"] == 40


def test_summary_insufficient_data_via_api(client, farm):
    s = client.get(f"/farms/{farm['id']}/summary").json()
    assert s == {"status": "insufficient_data", "baseline_count": 0, "post_count": 0,
                 "baseline_daily": None, "post_daily": None, "reduction_percent": None,
                 "water_saved_m3": None, "credits": None}
