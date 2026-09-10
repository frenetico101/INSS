import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import AuthGate from './components/AuthGate';
import './auth.css';


const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Elemento raiz não encontrado.');

createRoot(rootElement).render(
  <StrictMode>
    <AuthGate />
  </StrictMode>,
);
