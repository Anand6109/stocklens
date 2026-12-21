import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';

const savedTheme = localStorage.getItem('sl_theme') === 'dark' ? 'dark' : 'light';
document.documentElement.dataset.theme = savedTheme;
document.documentElement.classList.toggle('dark', savedTheme === 'dark');
document.documentElement.classList.toggle('light', savedTheme === 'light');

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element not found');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
