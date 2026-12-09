from pathlib import Path

SAMPLE = Path(__file__).resolve().parents[2] / "green_acres_readings.csv"


def upload(client, farm, text: str | bytes, name="r.csv"):
    data = text.encode() if isinstance(text, str) else text
    return client.post(f"/farms/{farm['id']}/readings/upload", files={"file": (name, data, "text/csv")})


def test_valid_csv(client, farm):
    r = upload(client, farm, "reading_date,volume_m3\n2026-07-01,100\n2026-07-02,110\n")
    assert r.json() == {"saved": 2, "flagged": 0, "rejected": []}
    assert all(x["source"] == "csv" for x in client.get(f"/farms/{farm['id']}/readings").json())


def test_mixed_rows_report_line_numbers_and_reasons(client, farm):
    csv = (
        "reading_date,volume_m3\n"
        "2026-07-01,100\n"       # line 2 ok
        "2026-07-0x,100\n"       # line 3 invalid date
        "2026-07-02,-3\n"        # line 4 negative
        "2026-07-01,90\n"        # line 5 duplicate of line 2
        "2026-07-03,\n"          # line 6 missing
        "2026-07-04,abc\n"       # line 7 invalid volume
        "2999-01-01,10\n"        # line 8 future
        "2026-07-05,120\n"       # line 9 ok
    )
    body = upload(client, farm, csv).json()
    assert body["saved"] == 2 and body["flagged"] == 0
    assert {r["row"] for r in body["rejected"]} == {3, 4, 5, 6, 7, 8}
    reasons = {r["row"]: r["reason"] for r in body["rejected"]}
    assert "Invalid date" in reasons[3] and "Negative" in reasons[4] and reasons[5] == "Duplicate date 2026-07-01"
    assert "Missing" in reasons[6] and "Invalid volume" in reasons[7] and "future" in reasons[8]


def test_duplicate_against_existing_database_record(client, farm):
    client.post(f"/farms/{farm['id']}/readings", json={"reading_date": "2026-07-01", "volume_m3": 100})
    body = upload(client, farm, "reading_date,volume_m3\n2026-07-01,100\n").json()
    assert body["saved"] == 0 and body["rejected"][0]["reason"] == "Duplicate date 2026-07-01"


def test_suspicious_row_uses_only_rows_saved_earlier_in_file(client, farm):
    rows = "".join(f"2026-07-0{d},100\n" for d in range(1, 6))
    csv = "reading_date,volume_m3\n" + rows + "2026-07-06,500\n2026-07-07,100\n"
    body = upload(client, farm, csv).json()
    assert body["saved"] == 7 and body["flagged"] == 1
    flagged = [r for r in client.get(f"/farms/{farm['id']}/readings").json() if r["is_flagged"]]
    assert flagged[0]["reading_date"] == "2026-07-06"


def test_spike_in_first_rows_not_flagged_under_five_readings(client, farm):
    body = upload(client, farm, "reading_date,volume_m3\n2026-07-01,100\n2026-07-02,9999\n").json()
    assert body["flagged"] == 0


def test_empty_and_malformed_files(client, farm):
    assert upload(client, farm, "").status_code == 400
    assert upload(client, farm, "   \n").status_code == 400
    r = upload(client, farm, "date,volume\n2026-07-01,10\n")
    assert r.status_code == 400 and "Missing required column" in r.json()["detail"]
    assert upload(client, farm, b"\xff\xfe\x00bad").status_code == 400
    assert upload(client, farm, "reading_date,volume_m3\n").json() == {"saved": 0, "flagged": 0, "rejected": []}


def test_header_with_bom_and_crlf(client, farm):
    r = upload(client, farm, "\ufeffreading_date,volume_m3\r\n2026-07-01,100\r\n")
    assert r.json()["saved"] == 1


def test_sample_dataset_end_to_end(client, farm):
    body = upload(client, farm, SAMPLE.read_bytes()).json()
    assert body["saved"] == 122 and body["flagged"] == 2
    assert [r["row"] for r in body["rejected"]] == [22, 47, 62, 92]
    summary = client.get(f"/farms/{farm['id']}/summary").json()
    assert summary["baseline_count"] == 60 and summary["post_count"] == 60
    assert summary["credits"] == 2
