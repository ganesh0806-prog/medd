"""
Pydantic Validation Schemas for MediFind AI FastAPI endpoints.
"""

from typing import List, Optional
from pydantic import BaseModel, Field


class MedicineCreate(BaseModel):
    name: str = Field(..., min_length=2)
    brand: str = Field(..., min_length=1)
    generic_name: str = Field(..., min_length=2)
    category: str = Field(..., min_length=2)
    dosage_form: str = "Tablet"
    strength: str = "Standard"
    description: str = ""
    manufacturer: str = "General Pharma"
    unit_price: float = Field(..., gt=0)
    requires_prescription: bool = False
    slot_id: str = Field(..., min_length=5)
    batch_number: Optional[str] = None
    quantity: int = Field(0, ge=0)
    reorder_level: int = Field(20, ge=0)
    mfg_date: str
    expiry_date: str
    supplier_name: str = "Local Wholesale"
    barcode_value: Optional[str] = None


class MedicineUpdate(BaseModel):
    name: str = Field(..., min_length=2)
    brand: str = Field(..., min_length=1)
    generic_name: str = Field(..., min_length=2)
    category: str = Field(..., min_length=2)
    dosage_form: str
    strength: str
    description: str
    manufacturer: str
    unit_price: float = Field(..., gt=0)
    requires_prescription: bool = False
    slot_id: Optional[str] = None
    batch_number: str
    reorder_level: int = Field(20, ge=0)
    mfg_date: str
    expiry_date: str
    supplier_name: str = "Local Wholesale"
    barcode_value: Optional[str] = None


class StockAdjustRequest(BaseModel):
    medicine_id: int
    movement_type: str = "RESTOCK"
    quantity_delta: int
    reference_note: Optional[str] = None
    new_expiry_date: Optional[str] = None
    new_batch_number: Optional[str] = None


class SaleItemInput(BaseModel):
    medicine_id: int
    quantity: int = Field(..., gt=0)


class SaleCreateRequest(BaseModel):
    customer_name: str = "Walk-in Customer"
    customer_phone: Optional[str] = None
    payment_method: str = "Cash"
    discount_percent: float = Field(0, ge=0, le=50)
    items: List[SaleItemInput]
