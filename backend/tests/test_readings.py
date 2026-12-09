from datetime import date, timedelta


def post(client, farm, d, v):
    return client.post(f"/farms/{farm['id']}/readings", json={"reading_date": d, "volume_m3": v})


def test_add_valid_reading(client, farm):
    r = post(client, farm, "2026-07-01", 100)
    assert r.status_code == 201
    body = r.json()
    assert body["source"] == "manual" and body["is_flagged"] is False


def test_negative_volume_rejected_and_not_stored(client, farm):
    assert post(client, farm, "2026-07-01", -5).status_code == 400
    assert client.get(f"/farms/{farm['id']}/readings").json() == []


def test_future_date_rejected(client, farm):
    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    r = post(client, farm, tomorrow, 10)
    assert r.status_code == 400 and "future" in r.json()["detail"]


def test_duplicate_is_409(client, farm):
    post(client, farm, "2026-07-01", 100)
    r = post(client, farm, "2026-07-01", 120)
    assert r.status_code == 409 and "Duplicate" in r.json()["detail"]


def test_invalid_payload_is_422(client, farm):
    assert post(client, farm, "not-a-date", 10).status_code == 422
    assert post(client, farm, "2026-07-01", "abc").status_code == 422


def test_list_sorted_and_date_filtered(client, farm):
    for d in ("2026-07-03", "2026-07-01", "2026-07-02"):
        post(client, farm, d, 10)
    url = f"/farms/{farm['id']}/readings"
    assert [x["reading_date"] for x in client.get(url).json()] == ["2026-07-01", "2026-07-02", "2026-07-03"]
    got = client.get(url, params={"from": "2026-07-02", "to": "2026-07-02"}).json()
    assert [x["reading_date"] for x in got] == ["2026-07-02"]
    assert client.get(url, params={"from": "2026-07-03", "to": "2026-07-01"}).status_code == 400


def test_spike_is_flagged_only_after_five_readings(client, farm):
    for day in range(1, 5):  # 4 stored: check is skipped even for a huge value
        assert post(client, farm, f"2026-07-0{day}", 100).json()["is_flagged"] is False
    assert post(client, farm, "2026-07-05", 1000).json()["is_flagged"] is False
    r = post(client, farm, "2026-07-06", 400).json()  # median of 5 stored = 100
    assert r["is_flagged"] is True
    assert r["flag_reason"] == "Over 3× farm median (400.0 m³ vs median 100.0 m³)"


def test_exactly_three_times_median_is_not_flagged(client, farm):
    for day in range(1, 6):
        post(client, farm, f"2026-07-0{day}", 100)
    assert post(client, farm, "2026-07-06", 300).json()["is_flagged"] is False
