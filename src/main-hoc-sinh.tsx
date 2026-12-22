import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './pages/hoc-sinh/giao-dien.css';
import { HocSinhApp } from './pages/hoc-sinh/HocSinhApp';

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <HocSinhApp />
  </StrictMode>,
);
