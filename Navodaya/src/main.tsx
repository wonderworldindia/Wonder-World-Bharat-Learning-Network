import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const appBase = import.meta.env.BASE_URL;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${appBase}sw.js`, { scope: appBase }).catch(() => {
      // Service worker registration is optional in restricted preview sandboxes
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
