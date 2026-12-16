import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

if (
  'serviceWorker' in navigator &&
  (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        if ('periodicSync' in reg) {
          (reg as any).periodicSync
            .register('rt-reminders-check', { minInterval: 15 * 60 * 1000 })
            .catch(() => {});
        }
      })
      .catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
