import React, { useState } from 'react';
import { paymentAPI } from '../services/api';

const PaymentSimulation = ({ order, paymentData, onBack, onPaymentCompleted }) => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [simulationStatus, setSimulationStatus] = useState('');

  const simulatePayment = async (status) => {
    setLoading(true);
    setMessage('');
    
    try {
      const response = await fetch('http://localhost:8000/api/payments/simulate-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transaction_id: paymentData.transaction_id,
          status: status
        })
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setMessage(`✅ Payment ${status} successfully!`);
        setSimulationStatus(status);
        
        // Notify parent that payment is completed
        if (onPaymentCompleted) {
          onPaymentCompleted();
        }
        
        // Auto-redirect to status page after delay
        setTimeout(() => {
          onPaymentCompleted();
        }, 2000);
      } else {
        setMessage(`❌ Error: ${result.detail}`);
      }
    } catch (error) {
      setMessage(`❌ Network error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="payment-simulation">
      <button onClick={onBack} className="back-btn">
        ← Back to Payment Methods
      </button>
      
      <div className="simulation-header">
        <h2>🔧 Payment Simulation</h2>
        <p>You selected: <strong>{paymentData.payment_gateway.toUpperCase()}</strong></p>
        <p>Since this is a development environment, you can simulate the payment process here.</p>
      </div>
      
      <div className="simulation-content">
        <div className="payment-details">
          <h3>Payment Details</h3>
          <div className="details-grid">
            <div className="detail-item">
              <label>Order ID:</label>
              <span>{order.order_id}</span>
            </div>
            <div className="detail-item">
              <label>Transaction ID:</label>
              <span className="transaction-id">{paymentData.transaction_id}</span>
            </div>
            <div className="detail-item">
              <label>Payment Gateway:</label>
              <span>{paymentData.payment_gateway}</span>
            </div>
            <div className="detail-item">
              <label>Amount:</label>
              <span>BDT {order.amount.toFixed(2)}</span>
            </div>
            <div className="detail-item">
              <label>Customer:</label>
              <span>{order.customer_name}</span>
            </div>
            <div className="detail-item">
              <label>Status:</label>
              <span className={`status ${paymentData.status}`}>
                {paymentData.status.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        <div className="simulator-controls">
          <h3>Simulate Payment</h3>
          <p>Choose the payment outcome to test different scenarios:</p>
          
          <div className="simulator-buttons">
            <button 
              onClick={() => simulatePayment('completed')}
              disabled={loading}
              className="simulate-success-btn"
            >
              {loading ? 'Processing...' : '✅ Simulate Successful Payment'}
            </button>
            
            <button 
              onClick={() => simulatePayment('failed')}
              disabled={loading}
              className="simulate-failure-btn"
            >
              {loading ? 'Processing...' : '❌ Simulate Failed Payment'}
            </button>
          </div>
          
          {message && (
            <div className={`simulator-message ${message.includes('✅') ? 'success' : 'error'}`}>
              {message}
            </div>
          )}
        </div>

        <div className="real-payment-info">
          <h4>In Production Environment:</h4>
          <p>In a real production environment, you would be redirected to the actual payment gateway to complete the transaction securely.</p>
          <div className="production-flow">
            <div className="flow-step">
              <span className="step-number">1</span>
              <span className="step-text">Redirect to {paymentData.payment_gateway} payment page</span>
            </div>
            <div className="flow-step">
              <span className="step-number">2</span>
              <span className="step-text">Customer enters payment details</span>
            </div>
            <div className="flow-step">
              <span className="step-number">3</span>
              <span className="step-text">Payment gateway processes transaction</span>
            </div>
            <div className="flow-step">
              <span className="step-number">4</span>
              <span className="step-text">Redirect back to application with status</span>
            </div>
          </div>
          
          {paymentData.payment_url && (
            <button 
              onClick={() => window.open(paymentData.payment_url, '_blank')}
              className="real-payment-btn"
            >
              Open {paymentData.payment_gateway} Payment Page (Demo)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentSimulation;