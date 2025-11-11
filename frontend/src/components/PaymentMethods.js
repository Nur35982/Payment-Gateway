import React, { useState, useEffect } from 'react';
import { paymentAPI, testBackendConnection } from '../services/api';

const PaymentMethods = ({ order, onBack, onPaymentInitiated }) => {
  const [selectedGateway, setSelectedGateway] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [backendStatus, setBackendStatus] = useState('checking');

  const paymentGateways = [
    { id: 'bkash', name: 'bKash', description: 'Pay with bKash mobile banking' },
    { id: 'nagad', name: 'Nagad', description: 'Pay with Nagad mobile banking' },
    { id: 'stripe', name: 'Credit/Debit Card', description: 'Pay with Visa, MasterCard, or Amex' }
  ];

  useEffect(() => {
    // Check backend status when component mounts
    const checkBackend = async () => {
      const status = await testBackendConnection();
      setBackendStatus(status.connected ? 'connected' : 'disconnected');
    };
    checkBackend();
  }, []);

  const handlePayment = async () => {
    if (!selectedGateway) {
      setError('Please select a payment method');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      console.log('Initiating payment for:', selectedGateway);
      
      const response = await paymentAPI.initiatePayment({
        order_id: order.order_id,
        payment_gateway: selectedGateway
      });
      
      const paymentResult = response.data;
      console.log('Payment initiation successful:', paymentResult);
      
      // Pass both order and payment data to parent
      onPaymentInitiated(order, paymentResult);
      
    } catch (error) {
      console.error('Payment initiation failed:', error);
      const errorMessage = error.userMessage || error.response?.data?.detail || 'Payment initiation failed. Please try again.';
      setError(errorMessage);
      
      // If backend is down, use mock data to continue development
      if (backendStatus === 'disconnected') {
        console.log('Backend is down, using mock data for development');
        const mockPaymentData = {
          transaction_id: 'dev-mock-' + Date.now(),
          payment_gateway: selectedGateway,
          status: 'pending',
          amount: order.amount,
          payment_url: '#',
          created_at: new Date().toISOString(),
          message: 'Development Mode: Using mock payment data'
        };
        onPaymentInitiated(order, mockPaymentData);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="payment-methods">
      <button onClick={onBack} className="back-btn">
        ← Back to Order
      </button>
      
      <h2>Select Payment Method</h2>
      
      {/* Backend Status Indicator */}
      <div className={`backend-status ${backendStatus}`}>
        Backend: <strong>{backendStatus.toUpperCase()}</strong>
        {backendStatus === 'disconnected' && (
          <span className="status-warning"> (Using mock data for development)</span>
        )}
      </div>
      
      <div className="order-summary">
        <h3>Order Summary</h3>
        <div className="summary-details">
          <p><strong>Order ID:</strong> {order.order_id}</p>
          <p><strong>Customer:</strong> {order.customer_name}</p>
          <p><strong>Email:</strong> {order.customer_email}</p>
          <p><strong>Phone:</strong> {order.customer_phone}</p>
          <p><strong>Amount:</strong> BDT {order.amount.toFixed(2)}</p>
        </div>
      </div>
      
      {error && (
        <div className="error-message">
          <strong>Error:</strong> {error}
          {backendStatus === 'disconnected' && (
            <div style={{ marginTop: '10px', fontSize: '0.9em' }}>
              <strong>Development Mode:</strong> You can continue with mock payment data.
            </div>
          )}
        </div>
      )}
      
      <div className="gateway-options">
        <h3>Choose Payment Method</h3>
        {paymentGateways.map(gateway => (
          <div 
            key={gateway.id} 
            className={`gateway-option ${selectedGateway === gateway.id ? 'selected' : ''}`}
            onClick={() => setSelectedGateway(gateway.id)}
          >
            <input
              type="radio"
              id={gateway.id}
              name="payment-gateway"
              value={gateway.id}
              checked={selectedGateway === gateway.id}
              onChange={(e) => setSelectedGateway(e.target.value)}
            />
            <label htmlFor={gateway.id}>
              <div className="gateway-info">
                <span className="gateway-name">{gateway.name}</span>
                <span className="gateway-description">{gateway.description}</span>
              </div>
            </label>
          </div>
        ))}
      </div>
      
      <button 
        onClick={handlePayment} 
        disabled={loading || !selectedGateway}
        className="pay-now-btn"
      >
        {loading ? '🔄 Processing...' : `💳 Pay BDT ${order.amount.toFixed(2)}`}
      </button>

      {/* Development notice */}
      <div className="dev-notice">
        <p>🔧 <strong>Development Mode:</strong> {backendStatus === 'connected' ? 'Connected to backend' : 'Using mock data - backend unavailable'}</p>
      </div>
    </div>
  );
};

export default PaymentMethods;