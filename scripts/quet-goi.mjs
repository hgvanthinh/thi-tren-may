// Chốt thứ hai sau dependency-cruiser (ARCHITECTURE 5.4 mục 2, 10.3): quét gói JS sau build.
// - Gói của trang học sinh (thi.html) không được có dấu hiệu mã máy chủ, chữ của đề mẫu, đáp án mẫu.
// - Không gói nào được có chữ service_role hay khoá trông như khoá bí mật.
// - BAN_THAT=1 mà build có bật tài khoản demo thì hỏng (chặn bật nhầm demo ở bản dùng thật).
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const goc = fileURLToPath(new URL('..', import.meta.url));
const dist = join(goc, 'dist');
const manifest = JSON.parse(readFileSync(join(dist, '.vite/manifest.json'), 'utf8'));

// Mốc lấy thẳng từ mã nguồn để không lặp danh sách.
const deMau = readFileSync(join(goc, 'src/dung-chung/de-mau.ts'), 'utf8');
const mocDe = [...deMau.matchAll(/MOC_QUET_GOI = \[([^\]]+)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
const dauHieu = readFileSync(join(goc, 'src/question-types/registry.server.ts'), 'utf8').match(/DAU_HIEU_MAY_CHU = '([^']+)'/)[1];
if (mocDe.length < 3 || !dauHieu) throw new Error('quet-goi: không đọc được mốc quét');

function chunkCua(loiVao) {
  const da = new Set();
  const di = (k) => {
    if (da.has(k) || !manifest[k]) return;
    da.add(k);
    for (const i of [...(manifest[k].imports ?? []), ...(manifest[k].dynamicImports ?? [])]) di(i);
  };
  di(loiVao);
  return [...da].map((k) => manifest[k].file);
}

const loi = [];
for (const tep of chunkCua('thi.html')) {
  const ma = readFileSync(join(dist, tep), 'utf8');
  for (const m of [dauHieu, ...mocDe]) if (ma.includes(m)) loi.push(`${tep} (học sinh) chứa "${m}"`);
}
for (const tep of readdirSync(join(dist, 'assets')).filter((t) => t.endsWith('.js'))) {
  const ma = readFileSync(join(dist, 'assets', tep), 'utf8');
  if (/service_role/.test(ma)) loi.push(`${tep} chứa chữ service_role`);
  if (/sb_secret_[A-Za-z0-9_-]{10,}/.test(ma)) loi.push(`${tep} chứa khoá bí mật Supabase`);
  for (const jwt of ma.match(/eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) ?? []) {
    const than = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString());
    if (than.role !== 'anon') loi.push(`${tep} chứa khoá vai ${than.role}`);
  }
}
if (process.env.BAN_THAT === '1' && process.env.VITE_CHO_DEMO === '1') loi.push('BAN_THAT=1 nhưng VITE_CHO_DEMO=1 (tài khoản demo đang bật)');

if (loi.length) {
  console.error('Quét gói KHÔNG ĐẠT:\n- ' + loi.join('\n- '));
  process.exit(1);
}
console.log(`Quét gói đạt: ${chunkCua('thi.html').length} tệp của trang học sinh sạch mã máy chủ và đáp án.`);
