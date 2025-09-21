import React from 'react'
import ReactDOM from 'react-dom/client'
import STRKTransferAnalyzer from './App.tsx'
import './index.css'

// Environment validation
const validateEnvironment = () => {
  const rpcUrl = import.meta.env.VITE_STARKNET_RPC_URL;
  
  if (rpcUrl && !rpcUrl.startsWith('http')) {
    console.error('❌ Invalid VITE_STARKNET_RPC_URL: must be a valid HTTP/HTTPS URL');
    return false;
  }
  
  console.log('✅ Environment validation passed');
  console.log(`🔗 RPC URL: ${rpcUrl || 'https://starknet-mainnet.public.blastapi.io (default)'}`);
  
  return true;
};

// Initialize app
const initApp = () => {
  if (!validateEnvironment()) {
    document.getElementById('root')!.innerHTML = `
      <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 1rem; color: #ef4444; background: #111827; font-family: Inter, sans-serif;">
        <h1 style="font-size: 1.5rem; font-weight: 600;">Configuration Error</h1>
        <p>Please check your environment variables and try again.</p>
        <button onclick="window.location.reload()" style="padding: 0.5rem 1rem; background: #3b82f6; color: white; border: none; border-radius: 0.5rem; cursor: pointer;">
          Retry
        </button>
      </div>
    `;
    return;
  }

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <STRKTransferAnalyzer />
    </React.StrictMode>,
  );
};

// Start the application
initApp();
