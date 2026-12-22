import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GiaoVienApp } from './pages/giao-vien/GiaoVienApp';

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <GiaoVienApp />
  </StrictMode>,
);
