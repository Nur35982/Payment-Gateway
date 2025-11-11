import React, { useState, useEffect } from 'react';
import { orderAPI } from '../services/api';

const BackendStatus = () => {
  const [status, setStatus] = useState('checking');
  const [error, setError] = useState('');

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const response = await fetch('http://localhost:8000/');
        if (response.ok) {
          setStatus('connected');
        } else {
          setStatus('error');
          setError(`HTTP ${response.status}`);
        }
      } catch (error) {
        setStatus('error');
        setError(error.message);
      }
    };

    checkBackend();
  }, []);

  return (
    <div style={{
      padding: '10px',
      margin: '10px 0',
      borderRadius: '5px',
      backgroundColor: status === 'connected' ? '#d4edda' : '#f8d7da',
      color: status === 'connected' ? '#155724' : '#721c24',
      border: `1px solid ${status === 'connected' ? '#c3e6cb' : '#f5c6cb'}`
    }}>
      Backend Status: <strong>{status.toUpperCase()}</strong>
      {error && <div>Error: {error}</div>}
    </div>
  );
};

export default BackendStatus;