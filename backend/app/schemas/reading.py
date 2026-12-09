from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict


class ReadingCreate(BaseModel):
    reading_date: date
    volume_m3: float


class ReadingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    farm_id: int
    reading_date: date
    volume_m3: float
    source: str
    is_flagged: bool
    flag_reason: Optional[str]


class RejectedRow(BaseModel):
    row: int
    reason: str


class UploadResult(BaseModel):
    saved: int
    flagged: int
    rejected: list[RejectedRow]


class Summary(BaseModel):
    status: Literal["ok", "insufficient_data"]
    baseline_count: int
    post_count: int
    baseline_daily: Optional[float] = None
    post_daily: Optional[float] = None
    reduction_percent: Optional[float] = None
    water_saved_m3: Optional[float] = None
    credits: Optional[int] = None
