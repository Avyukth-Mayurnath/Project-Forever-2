import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { StartupGuard } from './components/StartupGuard.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StartupGuard>
      <App />
    </StartupGuard>
  </StrictMode>
);
