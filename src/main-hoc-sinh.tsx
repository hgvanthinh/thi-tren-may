import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './dung-chung/giao-dien.css';
import { HocSinhApp } from './app/hoc-sinh/HocSinhApp';

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <HocSinhApp />
  </StrictMode>,
);
