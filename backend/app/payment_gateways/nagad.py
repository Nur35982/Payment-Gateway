import requests
import json
import hashlib
import datetime
from .base import BasePaymentGateway
from typing import Dict, Any
import os

class NagadGateway(BasePaymentGateway):
    def __init__(self):
        self.base_url = os.getenv("NAGAD_BASE_URL", "https://api.mynagad.com")
        self.merchant_id = os.getenv("NAGAD_MERCHANT_ID")
        self.merchant_number = os.getenv("NAGAD_MERCHANT_NUMBER")
        self.private_key = os.getenv("NAGAD_PRIVATE_KEY")
        self.public_key = os.getenv("NAGAD_PUBLIC_KEY")
        self.callback_url = f"{os.getenv('BASE_URL')}/api/payments/nagad/callback"

    def _generate_signature(self, data: str) -> str:
        """Generate signature for Nagad API requests"""
        # In a real implementation, you would use the private key to sign the data
        # This is a simplified version
        signature = hashlib.sha256(data.encode()).hexdigest()
        return signature

    def _generate_random_string(self, length: int = 10) -> str:
        """Generate random string for transaction reference"""
        import random
        import string
        return ''.join(random.choices(string.ascii_letters + string.digits, k=length))

    async def initiate_payment(self, order_id: str, amount: float, customer_info: Dict[str, Any]) -> Dict[str, Any]:
        try:
            # Generate unique transaction reference
            datetime_now = datetime.datetime.now().strftime("%Y%m%d%H%M%S")
            random_string = self._generate_random_string(5)
            merchant_invoice_ref = f"{order_id}_{random_string}"

            # Prepare payment initialization data
            init_data = {
                "accountNumber": self.merchant_number,
                "dateTime": datetime_now,
                "sensitiveData": json.dumps({
                    "merchantId": self.merchant_id,
                    "datetime": datetime_now,
                    "orderId": order_id,
                    "challenge": merchant_invoice_ref
                }),
                "signature": self._generate_signature(f"{self.merchant_id}{datetime_now}{order_id}")
            }

            # Initialize payment
            init_url = f"{self.base_url}/api/dfs/check-out/initialize/{self.merchant_id}/{order_id}"
            headers = {
                "Content-Type": "application/json",
                "X-KM-IP-V4": "127.0.0.1",  # Should be your server IP
                "X-KM-Client-Type": "WEB",
                "X-KM-Api-Version": "v-0.2.0"
            }

            init_response = requests.post(init_url, json=init_data, headers=headers)
            
            if init_response.status_code != 200:
                return {"error": "Payment initialization failed", "details": init_response.text}

            init_result = init_response.json()

            # Complete payment initialization
            if init_result.get("status") == "Success":
                sensitive_data = init_result.get("sensitiveData", "")
                signature = init_result.get("signature", "")

                # Prepare complete payment data
                complete_data = {
                    "merchantId": self.merchant_id,
                    "orderId": order_id,
                    "currencyCode": "050",
                    "amount": str(amount),
                    "challenge": merchant_invoice_ref
                }

                complete_url = f"{self.base_url}/api/dfs/check-out/complete/{init_result.get('paymentReferenceId', '')}"
                
                complete_response = requests.post(complete_url, json=complete_data, headers=headers)
                
                if complete_response.status_code == 200:
                    complete_result = complete_response.json()
                    
                    if complete_result.get("status") == "Success":
                        return {
                            "status": "redirect",
                            "payment_url": complete_result.get("callBackUrl", ""),
                            "payment_reference_id": init_result.get("paymentReferenceId", ""),
                            "merchant_invoice_ref": merchant_invoice_ref
                        }
                    else:
                        return {"error": "Payment completion failed", "details": complete_result}
                else:
                    return {"error": "Payment completion request failed", "details": complete_response.text}
            else:
                return {"error": "Payment initialization failed", "details": init_result}

        except Exception as e:
            return {"error": f"Payment initiation error: {str(e)}"}

    async def verify_payment(self, transaction_id: str) -> Dict[str, Any]:
        try:
            verify_url = f"{self.base_url}/api/dfs/verify/payment/{transaction_id}"
            headers = {
                "Content-Type": "application/json",
                "X-KM-IP-V4": "127.0.0.1",
                "X-KM-Client-Type": "WEB"
            }

            response = requests.get(verify_url, headers=headers)
            
            if response.status_code == 200:
                result = response.json()
                return {
                    "status": result.get("status", "UNKNOWN"),
                    "transaction_id": result.get("issuerPaymentRefNo", ""),
                    "amount": result.get("amount", 0),
                    "customer_mobile": result.get("customerMsisdn", ""),
                    "payment_time": result.get("issuerPaymentDateTime", ""),
                    "merchant_invoice_ref": result.get("merchantInvoiceNumber", "")
                }
            else:
                return {"error": f"Verification failed: {response.text}"}

        except Exception as e:
            return {"error": f"Verification error: {str(e)}"}

    async def handle_callback(self, callback_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Handle Nagad payment callback
        Expected callback data structure:
        {
            "status": "Success",
            "issuerPaymentRefNo": "TRX123456",
            "merchantInvoiceNumber": "INV123",
            "orderId": "ORD123",
            "amount": "100.00",
            "customerMsisdn": "017XXXXXXXX",
            "issuerPaymentDateTime": "20231201123045"
        }
        """
        try:
            status = callback_data.get("status")
            transaction_id = callback_data.get("issuerPaymentRefNo")
            order_id = callback_data.get("orderId")
            amount = callback_data.get("amount")
            customer_phone = callback_data.get("customerMsisdn")

            # Verify the callback signature (important for security)
            # In production, you should verify the callback signature here

            if status == "Success":
                return {
                    "status": "completed",
                    "transaction_id": transaction_id,
                    "order_id": order_id,
                    "amount": amount,
                    "customer_phone": customer_phone,
                    "message": "Payment completed successfully"
                }
            else:
                return {
                    "status": "failed",
                    "transaction_id": transaction_id,
                    "order_id": order_id,
                    "message": "Payment failed or cancelled"
                }

        except Exception as e:
            return {"status": "error", "message": f"Callback handling error: {str(e)}"}

    async def refund_payment(self, transaction_id: str, amount: float, reason: str = "") -> Dict[str, Any]:
        """
        Initiate refund for a Nagad payment
        """
        try:
            refund_url = f"{self.base_url}/api/dfs/refund"
            headers = {
                "Content-Type": "application/json",
                "X-KM-IP-V4": "127.0.0.1",
                "X-KM-Client-Type": "WEB"
            }

            refund_data = {
                "merchantId": self.merchant_id,
                "originalTransactionId": transaction_id,
                "amount": str(amount),
                "reason": reason or "Customer request"
            }

            response = requests.post(refund_url, json=refund_data, headers=headers)
            
            if response.status_code == 200:
                result = response.json()
                return {
                    "status": result.get("status", "UNKNOWN"),
                    "refund_transaction_id": result.get("refundTrxId", ""),
                    "message": result.get("message", "")
                }
            else:
                return {"error": f"Refund failed: {response.text}"}

        except Exception as e:
            return {"error": f"Refund error: {str(e)}"}