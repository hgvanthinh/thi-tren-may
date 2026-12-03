import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './dung-chung/giao-dien.css';
import { GiaoVienApp } from './app/giao-vien/GiaoVienApp';

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <GiaoVienApp />
  </StrictMode>,
);
