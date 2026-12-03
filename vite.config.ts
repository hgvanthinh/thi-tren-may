/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Hai trang tĩnh: index.html (giáo viên) và thi.html (học sinh).
// Tách hai lối vào để gói JS của học sinh không kéo theo mã phía giáo viên.
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'chrome109',
    manifest: true,
    rollupOptions: {
      input: {
        'giao-vien': resolve(import.meta.dirname, 'index.html'),
        'hoc-sinh': resolve(import.meta.dirname, 'thi.html'),
      },
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tests/sql/**/*.test.ts', 'tests/bao-mat/**/*.test.ts', 'tests/quy-tac/**/*.test.ts'],
    testTimeout: 60000,
    hookTimeout: 120000,
  },
});
