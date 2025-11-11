from abc import ABC, abstractmethod
from typing import Dict, Any

class BasePaymentGateway(ABC):
    @abstractmethod
    async def initiate_payment(self, order_id: str, amount: float, customer_info: Dict[str, Any]) -> Dict[str, Any]:
        pass

    @abstractmethod
    async def verify_payment(self, transaction_id: str) -> Dict[str, Any]:
        pass

    @abstractmethod
    async def handle_callback(self, callback_data: Dict[str, Any]) -> Dict[str, Any]:
        pass