import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/main.css';

// Initialize active color palette
const initialTheme = localStorage.getItem('skillledger_theme') || localStorage.getItem('skillproof_theme') || 'cobalt';
document.documentElement.setAttribute('data-theme', initialTheme);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);