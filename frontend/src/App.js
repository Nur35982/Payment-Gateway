import React, { useState } from 'react';
import OrderForm from './components/OrderForm';
import PaymentMethods from './components/PaymentMethods';
import PaymentSimulation from './components/PaymentSimulation';
import PaymentStatus from './components/PaymentStatus';
import BackendStatus from './components/BackendStatus';
import './App.css';

function App() {
  const [currentView, setCurrentView] = useState('order'); // 'order', 'payment', 'simulation', 'status'
  const [currentOrder, setCurrentOrder] = useState(null);
  const [paymentData, setPaymentData] = useState(null);

  const handleOrderCreated = (order) => {
    setCurrentOrder(order);
    setCurrentView('payment');
  };

  const handlePaymentInitiated = (order, paymentResult) => {
    setCurrentOrder(order);
    setPaymentData(paymentResult);
    setCurrentView('simulation');
  };

  const handlePaymentCompleted = () => {
    setCurrentView('status');
  };

  const handleNewOrder = () => {
    setCurrentOrder(null);
    setPaymentData(null);
    setCurrentView('order');
  };

  const handleBackToPayment = () => {
    setCurrentView('payment');
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🇧🇩 Bangladeshi Payment Gateway</h1>
        <p>Secure and reliable payment processing</p>
      </header>

      <BackendStatus />

      <main className="App-main">
        {currentView === 'order' && (
          <OrderForm onOrderCreated={handleOrderCreated} />
        )}
        
        {currentView === 'payment' && currentOrder && (
          <PaymentMethods 
            order={currentOrder}
            onBack={() => setCurrentView('order')}
            onPaymentInitiated={handlePaymentInitiated}
          />
        )}
        
        {currentView === 'simulation' && currentOrder && paymentData && (
          <PaymentSimulation
            order={currentOrder}
            paymentData={paymentData}
            onBack={handleBackToPayment}
            onPaymentCompleted={handlePaymentCompleted}
          />
        )}
        
        {currentView === 'status' && currentOrder && (
          <PaymentStatus 
            order={currentOrder}
            onNewOrder={handleNewOrder}
          />
        )}
      </main>

      <footer className="App-footer">
        <p>&copy; 2024 Bangladeshi Payment Gateway. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;