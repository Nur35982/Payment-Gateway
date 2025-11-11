from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional
from enum import Enum

class PaymentGateway(str, Enum):
    BKASH = "bkash"
    NAGAD = "nagad"
    STRIPE = "stripe"

class PaymentStatus(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"

class OrderCreate(BaseModel):
    customer_name: str
    customer_email: EmailStr
    customer_phone: str
    amount: float
    currency: str = "BDT"

class OrderResponse(BaseModel):
    id: int
    order_id: str
    customer_name: str
    customer_email: str
    customer_phone: str
    amount: float
    currency: str
    status: PaymentStatus
    created_at: datetime

    class Config:
        from_attributes = True

class PaymentInitiate(BaseModel):
    order_id: str
    payment_gateway: PaymentGateway

class PaymentResponse(BaseModel):
    id: int
    transaction_id: str
    payment_gateway: PaymentGateway
    amount: float
    status: PaymentStatus
    payment_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class PaymentCallback(BaseModel):
    transaction_id: str
    gateway_transaction_id: str
    status: PaymentStatus
    gateway_response: dict