/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Hai trang tĩnh: index.html ở gốc (giáo viên, trang chủ) và hs/index.html (học sinh, địa chỉ /hs/).
// Tách hai lối vào để gói JS của học sinh không kéo theo mã phía giáo viên (Firebase SDK, MUI).
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'chrome109',
    manifest: true,
    rollupOptions: {
      input: {
        'giao-vien': resolve(import.meta.dirname, 'index.html'),
        'hoc-sinh': resolve(import.meta.dirname, 'hs/index.html'),
      },
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'functions/src/**/*.test.ts', 'tests/quy-tac/**/*.test.ts', 'tests/firebase/**/*.test.ts'],
    testTimeout: 30000,
  },
});
