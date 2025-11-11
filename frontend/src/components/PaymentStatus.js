import React, { useState, useEffect } from 'react';
import { orderAPI } from '../services/api';

const PaymentStatus = ({ order, onNewOrder }) => {
  const [currentOrder, setCurrentOrder] = useState(order);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Refresh order status periodically if still pending
    if (order.status === 'pending') {
      const interval = setInterval(async () => {
        try {
          const response = await orderAPI.getOrder(order.order_id);
          setCurrentOrder(response.data);
          if (response.data.status !== 'pending') {
            clearInterval(interval);
            setLoading(false);
          }
        } catch (error) {
          console.error('Error fetching order status:', error);
        }
      }, 3000);

      return () => clearInterval(interval);
    } else {
      setLoading(false);
    }
  }, [order.order_id, order.status]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return '#28a745';
      case 'pending':
        return '#ffc107';
      case 'failed':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return '✅';
      case 'pending':
        return '⏳';
      case 'failed':
        return '❌';
      default:
        return '❓';
    }
  };

  if (loading) {
    return (
      <div className="payment-status loading">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Checking payment status...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="payment-status">
      <div className="status-card">
        <div className="status-header">
          <h2>{getStatusIcon(currentOrder.status)} Payment Status</h2>
          <p className="status-update-time">Last updated: {new Date().toLocaleTimeString()}</p>
        </div>
        
        <div className="status-details">
          <div className="detail-row">
            <label>Order ID:</label>
            <span className="order-id">{currentOrder.order_id}</span>
          </div>
          <div className="detail-row">
            <label>Amount:</label>
            <span className="amount">BDT {currentOrder.amount.toFixed(2)}</span>
          </div>
          <div className="detail-row">
            <label>Status:</label>
            <span 
              className="status-badge"
              style={{ backgroundColor: getStatusColor(currentOrder.status) }}
            >
              {currentOrder.status.toUpperCase()}
            </span>
          </div>
          <div className="detail-row">
            <label>Customer:</label>
            <span>{currentOrder.customer_name}</span>
          </div>
          <div className="detail-row">
            <label>Email:</label>
            <span>{currentOrder.customer_email}</span>
          </div>
          <div className="detail-row">
            <label>Phone:</label>
            <span>{currentOrder.customer_phone}</span>
          </div>
          <div className="detail-row">
            <label>Order Date:</label>
            <span>{new Date(currentOrder.created_at).toLocaleString()}</span>
          </div>
        </div>
        
        <div className="status-message">
          {currentOrder.status === 'completed' && (
            <div className="success-message">
              <h3>🎉 Payment Successful!</h3>
              <p>Thank you for your payment. Your order has been confirmed.</p>
            </div>
          )}
          {currentOrder.status === 'failed' && (
            <div className="error-message">
              <h3>😞 Payment Failed</h3>
              <p>Your payment was not successful. Please try again or contact support.</p>
            </div>
          )}
          {currentOrder.status === 'pending' && (
            <div className="pending-message">
              <h3>⏳ Payment Processing</h3>
              <p>Your payment is being processed. This may take a few moments.</p>
            </div>
          )}
        </div>
        
        <div className="status-actions">
          <button onClick={onNewOrder} className="new-order-btn">
            Create New Order
          </button>
          {currentOrder.status === 'pending' && (
            <button onClick={() => window.location.reload()} className="refresh-btn">
              Refresh Status
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentStatus;