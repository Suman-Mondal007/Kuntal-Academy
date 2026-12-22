import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { migrateLegacyStorageKeys } from './config/appKeys.js';
import App from './App.jsx';
import './index.css';

migrateLegacyStorageKeys();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
