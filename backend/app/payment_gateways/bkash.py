import requests
import json
from .base import BasePaymentGateway
from typing import Dict, Any
import os

class BkashGateway(BasePaymentGateway):
    def __init__(self):
        self.base_url = os.getenv("BKASH_BASE_URL", "https://tokenized.sandbox.bka.sh/v1.2.0-beta")
        self.app_key = os.getenv("BKASH_APP_KEY")
        self.app_secret = os.getenv("BKASH_APP_SECRET")
        self.username = os.getenv("BKASH_USERNAME")
        self.password = os.getenv("BKASH_PASSWORD")
        self.token = None

    async def _get_token(self):
        auth_url = f"{self.base_url}/tokenized/checkout/token/grant"
        headers = {
            "username": self.username,
            "password": self.password,
            "Content-Type": "application/json"
        }
        data = {
            "app_key": self.app_key,
            "app_secret": self.app_secret
        }
        
        response = requests.post(auth_url, json=data, headers=headers)
        if response.status_code == 200:
            self.token = response.json()["id_token"]
        return self.token

    async def initiate_payment(self, order_id: str, amount: float, customer_info: Dict[str, Any]) -> Dict[str, Any]:
        # For development, return simulation data instead of real payment
        if os.getenv("ENVIRONMENT") == "development":
            return {
                "status": "pending",
                "message": "Use payment simulator in development",
                "transaction_id": str(uuid.uuid4()),  # This should come from your payment record
                "payment_url": f"{os.getenv('FRONTEND_URL')}/payment-simulation"
            }
        
        # Real bKash implementation (your existing code)
        await self._get_token()
        
        payment_url = f"{self.base_url}/tokenized/checkout/create"
        headers = {
            "Authorization": self.token,
            "X-APP-Key": self.app_key,
            "Content-Type": "application/json"
        }
        
        data = {
            "mode": "0011",
            "payerReference": customer_info.get("phone", ""),
            "callbackURL": f"{os.getenv('BASE_URL')}/api/payments/bkash/callback",
            "amount": str(amount),
            "currency": "BDT",
            "intent": "sale",
            "merchantInvoiceNumber": order_id
        }
        
        response = requests.post(payment_url, json=data, headers=headers)
        return response.json()

    async def verify_payment(self, transaction_id: str) -> Dict[str, Any]:
        await self._get_token()
        
        verify_url = f"{self.base_url}/tokenized/checkout/execute/{transaction_id}"
        headers = {
            "Authorization": self.token,
            "X-APP-Key": self.app_key,
            "Content-Type": "application/json"
        }
        
        response = requests.post(verify_url, headers=headers)
        return response.json()

    async def handle_callback(self, callback_data: Dict[str, Any]) -> Dict[str, Any]:
        return {"status": "success", "data": callback_data}