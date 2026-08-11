import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Initialize theme on boot
const themePref = localStorage.getItem('themePref') || 'system';
const root = document.documentElement;
if (themePref === 'dark') {
  root.setAttribute('data-theme', 'dark');
  root.classList.add('dark');
} else if (themePref === 'light') {
  root.removeAttribute('data-theme');
  root.classList.add('light');
} else {
  if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    root.setAttribute('data-theme', 'dark');
    root.classList.add('dark');
  } else {
    root.removeAttribute('data-theme');
    root.classList.add('light');
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
