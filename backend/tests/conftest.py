import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def client():
    """Each test gets its own in-memory database, so the real one is never touched."""
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine, expire_on_commit=False)

    def override_get_db():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


FARM = {
    "name": "Green Acres",
    "owner_name": "R. Sharma",
    "area_hectares": 4.5,
    "crop": "sugarcane",
    "irrigation_type": "drip",
    "automation_installed_on": "2026-09-01",
}


@pytest.fixture()
def farm(client):
    return client.post("/farms", json=FARM).json()
