from tests.conftest import FARM


def test_create_and_get_farm(client):
    r = client.post("/farms", json=FARM)
    assert r.status_code == 201
    farm = r.json()
    assert client.get(f"/farms/{farm['id']}").json()["name"] == "Green Acres"


def test_create_farm_rejects_non_positive_area(client):
    r = client.post("/farms", json={**FARM, "area_hectares": 0})
    assert r.status_code == 422
    assert "area_hectares" in r.json()["detail"]


def test_create_farm_rejects_bad_irrigation_type(client):
    assert client.post("/farms", json={**FARM, "irrigation_type": "rain"}).status_code == 422


def test_list_and_filter_by_crop(client):
    client.post("/farms", json=FARM)
    client.post("/farms", json={**FARM, "name": "Wheat Co", "crop": "Wheat"})
    assert len(client.get("/farms").json()) == 2
    wheat = client.get("/farms", params={"crop": "wheat"}).json()
    assert [f["name"] for f in wheat] == ["Wheat Co"]


def test_patch_farm(client, farm):
    r = client.patch(f"/farms/{farm['id']}", json={"area_hectares": 6})
    assert r.status_code == 200
    assert r.json()["area_hectares"] == 6
    assert r.json()["name"] == "Green Acres"


def test_patch_rejects_null_and_invalid(client, farm):
    assert client.patch(f"/farms/{farm['id']}", json={"name": None}).status_code == 422
    assert client.patch(f"/farms/{farm['id']}", json={"area_hectares": -1}).status_code == 422


def test_missing_farm_is_404(client):
    assert client.get("/farms/999").status_code == 404
    assert client.patch("/farms/999", json={"name": "x"}).status_code == 404
    assert client.get("/farms/999/readings").status_code == 404
    assert client.get("/farms/999/summary").status_code == 404
    assert client.post("/farms/999/readings", json={"reading_date": "2026-07-01", "volume_m3": 1}).status_code == 404
