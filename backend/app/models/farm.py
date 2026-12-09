from datetime import date

from sqlalchemy import CheckConstraint, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Farm(Base):
    __tablename__ = "farms"
    __table_args__ = (CheckConstraint("area_hectares > 0", name="ck_farm_area_positive"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    owner_name: Mapped[str] = mapped_column(String(120))
    area_hectares: Mapped[float]
    crop: Mapped[str] = mapped_column(String(60), index=True)
    irrigation_type: Mapped[str] = mapped_column(String(20))
    automation_installed_on: Mapped[date]

    readings: Mapped[list["MeterReading"]] = relationship(
        back_populates="farm", cascade="all, delete-orphan"
    )


from app.models.reading import MeterReading  # noqa: E402  (resolves the relationship above)
