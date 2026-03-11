from fastapi import Depends, FastAPI, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .config import settings
from .database import Base, engine, get_db
from .models import ComprobanteEstancia, Vehiculo
from .rabbitmq import publish_event
from .schemas import RegistroVehiculoResponse, VehiculoCreate, VehiculoResponse

app = FastAPI(title=settings.app_name)


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)


@app.get("/health")
def health() -> dict:
    return {"ok": True}


@app.post("/vehiculos", response_model=RegistroVehiculoResponse, status_code=status.HTTP_201_CREATED)
def create_vehiculo(vehiculo_in: VehiculoCreate, db: Session = Depends(get_db)) -> RegistroVehiculoResponse:
    existing = db.scalar(select(Vehiculo).where(Vehiculo.placas == vehiculo_in.placas))
    if existing:
        raise HTTPException(status_code=409, detail="Ya existe un vehiculo con esas placas")

    vehiculo = Vehiculo(
        placas=vehiculo_in.placas,
        color=vehiculo_in.color,
        hora_entrada=vehiculo_in.hora_entrada,
    )
    db.add(vehiculo)
    db.commit()
    db.refresh(vehiculo)

    folio = f"EST-{vehiculo.hora_entrada.strftime('%Y%m%d')}-{vehiculo.id:04d}"
    comprobante = ComprobanteEstancia(
        folio=folio,
        vehiculo_id=vehiculo.id,
        placas=vehiculo.placas,
        color=vehiculo.color,
        hora_entrada=vehiculo.hora_entrada,
    )
    db.add(comprobante)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="No se pudo generar el comprobante") from exc

    db.refresh(comprobante)

    try:
        publish_event(
            "parking.vehicle_registered",
            {
                "vehiculo_id": vehiculo.id,
                "placas": vehiculo.placas,
                "color": vehiculo.color,
                "hora_entrada": vehiculo.hora_entrada.isoformat(),
                "folio": comprobante.folio,
            },
        )
    except Exception as exc:
        # Keep API response successful even if message broker is temporarily unavailable.
        print(f"No se pudo publicar evento parking.vehicle_registered: {exc}")

    return RegistroVehiculoResponse(
        mensaje="Vehiculo registrado correctamente",
        vehiculo=vehiculo,
        comprobante=comprobante,
    )


@app.get("/vehiculos", response_model=list[VehiculoResponse])
def list_vehiculos(db: Session = Depends(get_db)) -> list[Vehiculo]:
    vehiculos = db.scalars(select(Vehiculo).order_by(Vehiculo.id)).all()
    return vehiculos


@app.get("/vehiculos/{vehiculo_id}", response_model=VehiculoResponse)
def get_vehiculo(vehiculo_id: int, db: Session = Depends(get_db)) -> Vehiculo:
    vehiculo = db.get(Vehiculo, vehiculo_id)
    if not vehiculo:
        raise HTTPException(status_code=404, detail="Vehiculo no encontrado")
    return vehiculo
