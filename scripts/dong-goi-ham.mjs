// Đóng gói Cloud Functions: functions/src/index.ts (kèm mã dùng chung trong src/: dạng câu, đóng băng đề, chấm)
// thành một tệp functions/lib/index.js. Firebase Admin/Functions để ngoài (cài trong functions/node_modules).
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const goc = fileURLToPath(new URL('..', import.meta.url));
await build({
  entryPoints: [goc + 'functions/src/index.ts'],
  outfile: goc + 'functions/lib/index.js',
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['firebase-admin', 'firebase-admin/*', 'firebase-functions', 'firebase-functions/*'],
  banner: { js: '// Tệp sinh ra bởi scripts/dong-goi-ham.mjs từ functions/src. Không sửa tay.' },
  logLevel: 'warning',
});
console.log('Đã đóng gói functions/lib/index.js');
