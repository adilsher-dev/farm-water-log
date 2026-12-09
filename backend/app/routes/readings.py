from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Farm, MeterReading
from app.routes.farms import get_farm_or_404
from app.schemas.reading import ReadingCreate, ReadingOut, Summary, UploadResult
from app.services import readings as reading_service
from app.services.summary import compute_summary

router = APIRouter(prefix="/farms/{farm_id}", tags=["readings"])

MAX_UPLOAD_BYTES = 5 * 1024 * 1024


@router.post("/readings", response_model=ReadingOut, status_code=status.HTTP_201_CREATED)
def create_reading(payload: ReadingCreate, farm: Farm = Depends(get_farm_or_404), db: Session = Depends(get_db)):
    try:
        reading = reading_service.add_reading(db, farm, payload.reading_date, payload.volume_m3, source="manual")
    except reading_service.ReadingRejected as exc:
        db.rollback()
        raise HTTPException(status_code=exc.status_code, detail=exc.reason) from exc
    db.commit()
    return reading


@router.get("/readings", response_model=list[ReadingOut])
def list_readings(
    farm: Farm = Depends(get_farm_or_404),
    db: Session = Depends(get_db),
    from_: Optional[date] = Query(default=None, alias="from"),
    to: Optional[date] = Query(default=None),
):
    if from_ and to and from_ > to:
        raise HTTPException(status_code=400, detail="'from' must not be after 'to'")
    query = select(MeterReading).where(MeterReading.farm_id == farm.id).order_by(MeterReading.reading_date)
    if from_:
        query = query.where(MeterReading.reading_date >= from_)
    if to:
        query = query.where(MeterReading.reading_date <= to)
    return db.scalars(query).all()


@router.post("/readings/upload", response_model=UploadResult)
async def upload_readings(
    file: UploadFile = File(...), farm: Farm = Depends(get_farm_or_404), db: Session = Depends(get_db)
):
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File is larger than 5 MB")
    try:
        return reading_service.process_csv(db, farm, content)
    except reading_service.InvalidUpload as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/summary", response_model=Summary)
def get_summary(farm: Farm = Depends(get_farm_or_404), db: Session = Depends(get_db)):
    rows = db.execute(
        select(MeterReading.reading_date, MeterReading.volume_m3).where(
            MeterReading.farm_id == farm.id, MeterReading.is_flagged.is_(False)
        )
    ).all()
    return compute_summary(farm.automation_installed_on, [(d, v) for d, v in rows])
