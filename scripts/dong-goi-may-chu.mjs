// Đóng gói mã máy chủ dùng chung (đóng băng đề, chấm điểm) thành một tệp ESM cho hàm edge Deno.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const goc = fileURLToPath(new URL('..', import.meta.url));
await build({
  entryPoints: [goc + 'src/may-chu.ts'],
  outfile: goc + 'supabase/functions/_shared/may-chu.js',
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  banner: { js: '// Tệp sinh ra bởi scripts/dong-goi-may-chu.mjs từ src/may-chu.ts. Không sửa tay.' },
  minify: true,
  logLevel: 'warning',
});
console.log('Đã đóng gói supabase/functions/_shared/may-chu.js');
