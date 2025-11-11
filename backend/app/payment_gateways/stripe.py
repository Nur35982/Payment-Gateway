import stripe
from .base import BasePaymentGateway
from typing import Dict, Any
import os

class StripeGateway(BasePaymentGateway):
    def __init__(self):
        stripe.api_key = os.getenv("STRIPE_SECRET_KEY")
        self.webhook_secret = os.getenv("STRIPE_WEBHOOK_SECRET")

    async def initiate_payment(self, order_id: str, amount: float, customer_info: Dict[str, Any]) -> Dict[str, Any]:
        try:
            # Convert BDT to USD (Stripe uses USD)
            # Note: You might want to use actual conversion rates
            amount_usd = amount * 0.0092  # Approximate conversion
            
            session = stripe.checkout.Session.create(
                payment_method_types=['card'],
                line_items=[{
                    'price_data': {
                        'currency': 'usd',
                        'product_data': {
                            'name': f'Order #{order_id}',
                        },
                        'unit_amount': int(amount_usd * 100),  # Amount in cents
                    },
                    'quantity': 1,
                }],
                mode='payment',
                success_url=f"{os.getenv('FRONTEND_URL')}/payment/success?session_id={{CHECKOUT_SESSION_ID}}",
                cancel_url=f"{os.getenv('FRONTEND_URL')}/payment/cancel",
                metadata={
                    'order_id': order_id,
                    'customer_email': customer_info.get('email', ''),
                    'customer_phone': customer_info.get('phone', '')
                }
            )
            
            return {
                "payment_url": session.url,
                "session_id": session.id,
                "status": "redirect"
            }
        except Exception as e:
            return {"error": str(e)}

    async def verify_payment(self, session_id: str) -> Dict[str, Any]:
        try:
            session = stripe.checkout.Session.retrieve(session_id)
            return {
                "status": session.payment_status,
                "amount_total": session.amount_total / 100,
                "currency": session.currency,
                "customer_email": session.customer_details.get('email', ''),
                "payment_intent": session.payment_intent
            }
        except Exception as e:
            return {"error": str(e)}

    async def handle_callback(self, callback_data: Dict[str, Any]) -> Dict[str, Any]:
        return {"status": "success", "data": callback_data}