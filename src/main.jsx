import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { initialLanguage } from './StudioContext.jsx';
import { loadDictionary } from './i18n/index.js';
import './styles/forge.css';

// Load the visitor's language before the first render to avoid a flash of Russian text.
loadDictionary(initialLanguage()).finally(() => {
  createRoot(document.getElementById('app')).render(<StrictMode><App /></StrictMode>);
});
