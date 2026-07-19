import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { Engine } from './game/engine.js';
import { commit } from './store.js';

// console/debug access (also used by automated smoke tests)
window.__engine = Engine;
window.__commit = commit;

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
