"""All reading validation lives here so manual entry and CSV upload share one rule set."""
import csv
import io
import math
import statistics
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Farm, MeterReading

MIN_READINGS_FOR_MEDIAN_CHECK = 5
MEDIAN_MULTIPLIER = 3
REQUIRED_COLUMNS = ("reading_date", "volume_m3")


class ReadingRejected(Exception):
    """The reading breaks a rule and must not be stored."""

    def __init__(self, reason: str, status_code: int = 400):
        super().__init__(reason)
        self.reason = reason
        self.status_code = status_code


class InvalidUpload(Exception):
    """The uploaded file as a whole cannot be processed."""


def _fmt(value: float) -> str:
    return f"{value:.1f}"


def add_reading(db: Session, farm: Farm, reading_date: date, volume_m3: float, source: str) -> MeterReading:
    """Validate one reading and store it (flagged if suspicious). Raises ReadingRejected."""
    if not math.isfinite(volume_m3):
        raise ReadingRejected("Volume must be a finite number")
    if volume_m3 < 0:
        raise ReadingRejected(f"Negative volume {_fmt(volume_m3)}")
    if reading_date > date.today():
        raise ReadingRejected(f"Reading date {reading_date.isoformat()} is in the future")

    exists = db.scalar(
        select(MeterReading.id).where(
            MeterReading.farm_id == farm.id, MeterReading.reading_date == reading_date
        )
    )
    if exists is not None:
        raise ReadingRejected(f"Duplicate date {reading_date.isoformat()}", status_code=409)

    flag_reason = _suspicion_reason(db, farm.id, volume_m3)
    reading = MeterReading(
        farm_id=farm.id,
        reading_date=reading_date,
        volume_m3=volume_m3,
        source=source,
        is_flagged=flag_reason is not None,
        flag_reason=flag_reason,
    )
    db.add(reading)
    db.flush()
    return reading


def _suspicion_reason(db: Session, farm_id: int, volume_m3: float) -> str | None:
    stored = list(db.scalars(select(MeterReading.volume_m3).where(MeterReading.farm_id == farm_id)))
    if len(stored) < MIN_READINGS_FOR_MEDIAN_CHECK:
        return None
    median = statistics.median(stored)
    if volume_m3 > MEDIAN_MULTIPLIER * median:
        return f"Over {MEDIAN_MULTIPLIER}× farm median ({_fmt(volume_m3)} m³ vs median {_fmt(median)} m³)"
    return None


def process_csv(db: Session, farm: Farm, content: bytes) -> dict:
    """Process an uploaded CSV row by row. `row` in the result is the line number in the file (header = 1)."""
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise InvalidUpload("File is not valid UTF-8 text") from exc
    if not text.strip():
        raise InvalidUpload("The file is empty")

    reader = csv.DictReader(io.StringIO(text))
    header = [h.strip() for h in (reader.fieldnames or [])]
    missing = [c for c in REQUIRED_COLUMNS if c not in header]
    if missing:
        raise InvalidUpload(
            f"Missing required column(s): {', '.join(missing)}. Expected header: reading_date,volume_m3"
        )
    reader.fieldnames = header

    saved = flagged = 0
    rejected: list[dict] = []
    try:
        for record in reader:
            line = reader.line_num
            raw_date = (record.get("reading_date") or "").strip()
            raw_volume = (record.get("volume_m3") or "").strip()
            if not raw_date or not raw_volume:
                rejected.append({"row": line, "reason": "Missing reading_date or volume_m3"})
                continue
            try:
                reading_date = date.fromisoformat(raw_date)
            except ValueError:
                rejected.append({"row": line, "reason": f"Invalid date '{raw_date}' (expected YYYY-MM-DD)"})
                continue
            try:
                volume = float(raw_volume)
            except ValueError:
                rejected.append({"row": line, "reason": f"Invalid volume '{raw_volume}'"})
                continue
            try:
                reading = add_reading(db, farm, reading_date, volume, source="csv")
            except ReadingRejected as exc:
                rejected.append({"row": line, "reason": exc.reason})
                continue
            saved += 1
            flagged += int(reading.is_flagged)
    except csv.Error as exc:
        db.rollback()
        raise InvalidUpload(f"Malformed CSV: {exc}") from exc

    db.commit()
    return {"saved": saved, "flagged": flagged, "rejected": rejected}
