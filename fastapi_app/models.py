from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Vehiculo(Base):
    __tablename__ = "vehiculos"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    placas: Mapped[str] = mapped_column(String(20), unique=True, nullable=False, index=True)
    color: Mapped[str] = mapped_column(String(50), nullable=False)
    hora_entrada: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)

    comprobante: Mapped["ComprobanteEstancia"] = relationship(
        back_populates="vehiculo",
        uselist=False,
        cascade="all, delete-orphan",
    )


class ComprobanteEstancia(Base):
    __tablename__ = "comprobantes_estancia"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    folio: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    vehiculo_id: Mapped[int] = mapped_column(ForeignKey("vehiculos.id"), nullable=False, unique=True)
    placas: Mapped[str] = mapped_column(String(20), nullable=False)
    color: Mapped[str] = mapped_column(String(50), nullable=False)
    hora_entrada: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    fecha_emision: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=datetime.utcnow)

    vehiculo: Mapped[Vehiculo] = relationship(back_populates="comprobante")
