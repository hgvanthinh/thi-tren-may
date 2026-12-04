/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Hai trang tĩnh: index.html ở gốc (học sinh, gõ ngắn nhất) và gv/index.html (giáo viên, địa chỉ /gv/).
// Tách hai lối vào để gói JS của học sinh không kéo theo mã phía giáo viên (Firebase SDK, MUI).
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'chrome109',
    manifest: true,
    rollupOptions: {
      input: {
        'hoc-sinh': resolve(import.meta.dirname, 'index.html'),
        'giao-vien': resolve(import.meta.dirname, 'gv/index.html'),
      },
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'functions/src/**/*.test.ts', 'tests/quy-tac/**/*.test.ts', 'tests/firebase/**/*.test.ts'],
    testTimeout: 30000,
  },
});
