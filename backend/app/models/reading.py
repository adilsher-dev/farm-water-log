from datetime import date
from typing import Optional

from sqlalchemy import CheckConstraint, ForeignKey, Index, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class MeterReading(Base):
    __tablename__ = "meter_readings"
    __table_args__ = (
        UniqueConstraint("farm_id", "reading_date", name="uq_reading_farm_date"),
        CheckConstraint("volume_m3 >= 0", name="ck_reading_volume_non_negative"),
        Index("ix_reading_farm_date", "farm_id", "reading_date"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    farm_id: Mapped[int] = mapped_column(ForeignKey("farms.id", ondelete="CASCADE"))
    reading_date: Mapped[date]
    volume_m3: Mapped[float]
    source: Mapped[str]  # "manual" or "csv"
    is_flagged: Mapped[bool] = mapped_column(default=False)
    flag_reason: Mapped[Optional[str]] = mapped_column(default=None)

    farm: Mapped["Farm"] = relationship(back_populates="readings")


from app.models.farm import Farm  # noqa: E402,F401
