import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles/theme.css';

/* Client-side inspect deterrents (deters casual DevTools / view-source access) */
if (typeof window !== 'undefined') {
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    const key = e.key?.toUpperCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;
    if (
      key === 'F12' ||
      (ctrlOrMeta && e.shiftKey && (key === 'I' || key === 'J' || key === 'C')) ||
      (ctrlOrMeta && key === 'U')
    ) {
      e.preventDefault();
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
