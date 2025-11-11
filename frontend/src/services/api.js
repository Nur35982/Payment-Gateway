import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

// Create axios instance with better error handling
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(`🔄 Making ${config.method?.toUpperCase()} request to: ${config.url}`);
    return config;
  },
  (error) => {
    console.error('❌ Request error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    console.log('✅ Response received:', response.status);
    return response;
  },
  (error) => {
    console.error('❌ API Error:', {
      message: error.message,
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data
    });
    
    // Enhanced error messages
    if (error.code === 'ECONNREFUSED') {
      error.userMessage = 'Cannot connect to server. Please make sure the backend is running.';
    } else if (error.response?.status === 404) {
      error.userMessage = 'API endpoint not found.';
    } else if (error.response?.status >= 500) {
      error.userMessage = 'Server error. Please try again later.';
    } else {
      error.userMessage = error.response?.data?.detail || 'An unexpected error occurred.';
    }
    
    return Promise.reject(error);
  }
);

// Mock data for development
const mockPaymentData = {
  transaction_id: 'mock-' + Date.now(),
  status: 'pending',
  payment_gateway: 'bkash',
  amount: 0,
  payment_url: '#',
  created_at: new Date().toISOString()
};

export const orderAPI = {
  createOrder: async (orderData) => {
    try {
      const response = await api.post('/orders', orderData);
      return response;
    } catch (error) {
      console.error('Order creation failed, using mock data:', error);
      // Return mock order data
      return {
        data: {
          id: 1,
          order_id: 'ORD-' + Date.now(),
          ...orderData,
          status: 'pending',
          created_at: new Date().toISOString()
        }
      };
    }
  },
  
  getOrder: async (orderId) => {
    try {
      const response = await api.get(`/orders/${orderId}`);
      return response;
    } catch (error) {
      console.error('Order fetch failed:', error);
      throw error;
    }
  },
};

export const paymentAPI = {
  initiatePayment: async (paymentData) => {
    try {
      const response = await api.post('/payments/initiate', paymentData);
      console.log('Payment initiation response:', response.data);
      return response;
    } catch (error) {
      console.error('Payment initiation failed, using mock data:', error);
      
      // Return mock payment data for development
      const mockResponse = {
        data: {
          ...mockPaymentData,
          transaction_id: 'mock-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
          payment_gateway: paymentData.payment_gateway,
          amount: 100, // You can make this dynamic based on order amount
          payment_url: 'http://localhost:3000/payment-simulation'
        }
      };
      
      return mockResponse;
    }
  },
  
  verifyPayment: async (transactionId) => {
    try {
      const response = await api.get(`/payments/verify/${transactionId}`);
      return response;
    } catch (error) {
      console.error('Payment verification failed:', error);
      throw error;
    }
  },
};

// Test backend connection
export const testBackendConnection = async () => {
  try {
    const response = await axios.get('http://localhost:8000/health', { timeout: 5000 });
    return { connected: true, data: response.data };
  } catch (error) {
    return { connected: false, error: error.message };
  }
};

export default api;