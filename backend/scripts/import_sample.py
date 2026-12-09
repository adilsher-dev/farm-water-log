"""Import the sample dataset. Safe to re-run: the farm is reused and duplicate dates are rejected.

Usage (from backend/):  python -m scripts.import_sample ../green_acres_readings.csv
"""
import sys
from datetime import date
from pathlib import Path

from sqlalchemy import select

from app.database import Base, SessionLocal, engine
from app.models import Farm
from app.services.readings import process_csv

GREEN_ACRES = dict(
    name="Green Acres",
    owner_name="R. Sharma",
    area_hectares=4.5,
    crop="sugarcane",
    irrigation_type="drip",
    automation_installed_on=date(2026, 9, 1),
)


def main(path: str) -> None:
    Base.metadata.create_all(bind=engine)
    content = Path(path).read_bytes()
    with SessionLocal() as db:
        farm = db.scalar(select(Farm).where(Farm.name == GREEN_ACRES["name"], Farm.owner_name == GREEN_ACRES["owner_name"]))
        if farm is None:
            farm = Farm(**GREEN_ACRES)
            db.add(farm)
            db.commit()
            print(f"Created farm '{farm.name}' (id={farm.id})")
        else:
            print(f"Using existing farm '{farm.name}' (id={farm.id})")
        result = process_csv(db, farm, content)
    print(f"saved={result['saved']} flagged={result['flagged']} rejected={len(result['rejected'])}")
    for r in result["rejected"]:
        print(f"  row {r['row']}: {r['reason']}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "green_acres_readings.csv")
