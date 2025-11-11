from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict, Any
import uuid

from ..database import get_db
from ..models import Order, Payment, PaymentStatus, PaymentGateway
from ..schemas import PaymentInitiate, PaymentResponse, PaymentCallback
from ..payment_gateways.bkash import BkashGateway
from ..payment_gateways.nagad import NagadGateway
from ..payment_gateways.stripe import StripeGateway

router = APIRouter(prefix="/payments", tags=["payments"])

def get_payment_gateway(gateway: PaymentGateway):
    if gateway == PaymentGateway.BKASH:
        return BkashGateway()
    elif gateway == PaymentGateway.NAGAD:
        return NagadGateway()
    elif gateway == PaymentGateway.STRIPE:
        return StripeGateway()
    else:
        raise HTTPException(status_code=400, detail="Unsupported payment gateway")

@router.post("/initiate", response_model=PaymentResponse)
async def initiate_payment(
    payment_data: PaymentInitiate,
    db: Session = Depends(get_db)
):
    # Find order
    order = db.query(Order).filter(Order.order_id == payment_data.order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.status == PaymentStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="Order already paid")
    
    # Get payment gateway
    gateway = get_payment_gateway(payment_data.payment_gateway)
    
    # Prepare customer info
    customer_info = {
        "name": order.customer_name,
        "email": order.customer_email,
        "phone": order.customer_phone
    }
    
    # Initiate payment
    gateway_response = await gateway.initiate_payment(
        order.order_id, 
        order.amount, 
        customer_info
    )
    
    # Create payment record
    transaction_id = str(uuid.uuid4())
    payment = Payment(
        order_id=order.id,
        payment_gateway=payment_data.payment_gateway,
        transaction_id=transaction_id,
        amount=order.amount,
        gateway_response=str(gateway_response)
    )
    
    db.add(payment)
    db.commit()
    db.refresh(payment)
    
    return PaymentResponse(
        id=payment.id,
        transaction_id=payment.transaction_id,
        payment_gateway=payment.payment_gateway,
        amount=payment.amount,
        status=payment.status,
        payment_url=gateway_response.get("payment_url"),
        created_at=payment.created_at
    )

@router.post("/{gateway}/callback")
async def payment_callback(
    gateway: str,
    callback_data: Dict[str, Any],
    db: Session = Depends(get_db)
):
    try:
        payment_gateway = get_payment_gateway(PaymentGateway(gateway))
        result = await payment_gateway.handle_callback(callback_data)
        
        # Update payment status based on callback
        # Implementation depends on specific gateway response
        
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/verify/{transaction_id}")
async def verify_payment(
    transaction_id: str,
    db: Session = Depends(get_db)
):
    payment = db.query(Payment).filter(Payment.transaction_id == transaction_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    gateway = get_payment_gateway(payment.payment_gateway)
    verification_result = await gateway.verify_payment(transaction_id)
    
    return {
        "payment_status": payment.status,
        "verification_result": verification_result
    }

@router.post("/simulate-payment")
async def simulate_payment(
    simulation_data: dict,
    db: Session = Depends(get_db)
):
    """
    Simulate payment for testing purposes
    Expected data: {
        "transaction_id": "string",
        "status": "completed" or "failed"
    }
    """
    try:
        transaction_id = simulation_data.get("transaction_id")
        status = simulation_data.get("status")
        
        if not transaction_id or status not in ["completed", "failed"]:
            raise HTTPException(status_code=400, detail="Invalid simulation data")
        
        # Find payment
        payment = db.query(Payment).filter(Payment.transaction_id == transaction_id).first()
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        
        # Update payment status
        payment.status = PaymentStatus.COMPLETED if status == "completed" else PaymentStatus.FAILED
        payment.gateway_response = f"Simulated payment - {status}"
        
        # Update order status
        order = db.query(Order).filter(Order.id == payment.order_id).first()
        if order:
            order.status = payment.status
        
        db.commit()
        
        return {
            "status": "success",
            "message": f"Payment simulation completed: {status}",
            "transaction_id": transaction_id,
            "order_id": order.order_id if order else None
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))