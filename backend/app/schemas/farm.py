from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

IrrigationType = Literal["flood", "drip", "sprinkler"]


def _clean(value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("must not be blank")
    return value


class FarmCreate(BaseModel):
    name: str = Field(max_length=120)
    owner_name: str = Field(max_length=120)
    area_hectares: float = Field(gt=0)
    crop: str = Field(max_length=60)
    irrigation_type: IrrigationType
    automation_installed_on: date

    @field_validator("name", "owner_name")
    @classmethod
    def _not_blank(cls, v: str) -> str:
        return _clean(v)

    @field_validator("crop")
    @classmethod
    def _normalise_crop(cls, v: str) -> str:
        return _clean(v).lower()


class FarmUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=120)
    owner_name: Optional[str] = Field(default=None, max_length=120)
    area_hectares: Optional[float] = Field(default=None, gt=0)
    crop: Optional[str] = Field(default=None, max_length=60)
    irrigation_type: Optional[IrrigationType] = None
    automation_installed_on: Optional[date] = None

    @field_validator("name", "owner_name")
    @classmethod
    def _not_blank(cls, v):
        return None if v is None else _clean(v)

    @field_validator("crop")
    @classmethod
    def _normalise_crop(cls, v):
        return None if v is None else _clean(v).lower()


class FarmOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    owner_name: str
    area_hectares: float
    crop: str
    irrigation_type: str
    automation_installed_on: date
