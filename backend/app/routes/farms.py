from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Farm
from app.schemas.farm import FarmCreate, FarmOut, FarmUpdate

router = APIRouter(prefix="/farms", tags=["farms"])


def get_farm_or_404(farm_id: int, db: Session = Depends(get_db)) -> Farm:
    farm = db.get(Farm, farm_id)
    if farm is None:
        raise HTTPException(status_code=404, detail=f"Farm {farm_id} not found")
    return farm


@router.post("", response_model=FarmOut, status_code=status.HTTP_201_CREATED)
def create_farm(payload: FarmCreate, db: Session = Depends(get_db)):
    farm = Farm(**payload.model_dump())
    db.add(farm)
    db.commit()
    return farm


@router.get("", response_model=list[FarmOut])
def list_farms(crop: Optional[str] = Query(default=None), db: Session = Depends(get_db)):
    query = select(Farm).order_by(Farm.name)
    if crop and crop.strip():
        query = query.where(func.lower(Farm.crop) == crop.strip().lower())
    return db.scalars(query).all()


@router.get("/{farm_id}", response_model=FarmOut)
def get_farm(farm: Farm = Depends(get_farm_or_404)):
    return farm


@router.patch("/{farm_id}", response_model=FarmOut)
def update_farm(payload: FarmUpdate, farm: Farm = Depends(get_farm_or_404), db: Session = Depends(get_db)):
    changes = payload.model_dump(exclude_unset=True)
    if any(value is None for value in changes.values()):
        raise HTTPException(status_code=422, detail="Fields cannot be set to null")
    for field, value in changes.items():
        setattr(farm, field, value)
    db.commit()
    return farm
