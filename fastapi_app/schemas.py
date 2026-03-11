from datetime import datetime

from pydantic import BaseModel, Field


class VehiculoCreate(BaseModel):
    placas: str = Field(min_length=4, max_length=20)
    color: str = Field(min_length=3, max_length=50)
    hora_entrada: datetime


class ComprobanteResponse(BaseModel):
    id: int
    folio: str
    fecha_emision: datetime

    model_config = {"from_attributes": True}


class VehiculoResponse(BaseModel):
    id: int
    placas: str
    color: str
    hora_entrada: datetime
    created_at: datetime

    model_config = {"from_attributes": True}


class RegistroVehiculoResponse(BaseModel):
    mensaje: str
    vehiculo: VehiculoResponse
    comprobante: ComprobanteResponse

    model_config = {"from_attributes": True}
