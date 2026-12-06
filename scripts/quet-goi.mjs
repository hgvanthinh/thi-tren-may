// Chốt thứ hai sau dependency-cruiser (ARCHITECTURE 5.4 mục 2, 10.3): quét gói JS sau build.
// - Gói của trang học sinh (hs/index.html): không có mã máy chủ, chữ của đề mẫu/đáp án mẫu,
//   không có Firebase SDK hay MUI (máy phòng máy yếu; học sinh gọi hàm bằng fetch thuần).
// - Không gói nào (kể cả functions/lib) có khoá riêng tư hay giá trị VITE_APPCHECK_DEBUG_TOKEN.
// `--chi-ham`: chỉ quét functions/lib/index.js (dùng sau build:ham, khi chưa có dist).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

const goc = fileURLToPath(new URL('..', import.meta.url));
const dist = join(goc, 'dist');
const CHI_HAM = process.argv.includes('--chi-ham');

/** Dấu hiệu thư viện nặng không được vào trang học sinh. */
const THU_VIEN_CAM = [
  ['@firebase/', 'Firebase SDK'],
  ['firestore.googleapis.com', 'Firebase SDK'],
  ['identitytoolkit.googleapis.com', 'Firebase SDK'],
  ['MuiButtonBase', 'MUI'],
  ['@emotion/', 'MUI/Emotion'],
];

const KHOA_RIENG = /-----BEGIN (RSA |EC )?PRIVATE KEY-----|"private_key"\s*:/;

const loi = [];
const tatCa = [];
let soTepHs = 0;

if (!CHI_HAM) {
  const manifest = JSON.parse(readFileSync(join(dist, '.vite/manifest.json'), 'utf8'));
  // Mốc lấy thẳng từ mã nguồn để không lặp danh sách.
  const deMau = readFileSync(join(goc, 'src/core/constants/deMau.ts'), 'utf8');
  const mocDe = [...deMau.matchAll(/MOC_QUET_GOI = \[([^\]]+)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]));
  const dauHieu = readFileSync(join(goc, 'src/question-types/registry.server.ts'), 'utf8').match(/DAU_HIEU_MAY_CHU = '([^']+)'/)[1];
  if (mocDe.length < 3 || !dauHieu) throw new Error('quet-goi: không đọc được mốc quét');

  const chunkCua = (loiVao) => {
    const da = new Set();
    const di = (k) => {
      if (da.has(k) || !manifest[k]) return;
      da.add(k);
      for (const i of [...(manifest[k].imports ?? []), ...(manifest[k].dynamicImports ?? [])]) di(i);
    };
    di(loiVao);
    return [...da].map((k) => manifest[k].file);
  };

  const tepHs = chunkCua('hs/index.html');
  if (!tepHs.length) throw new Error('quet-goi: không thấy lối vào học sinh hs/index.html trong manifest');
  soTepHs = tepHs.length;
  for (const tep of tepHs) {
    const ma = readFileSync(join(dist, tep), 'utf8');
    for (const m of [dauHieu, ...mocDe]) if (ma.includes(m)) loi.push(`${tep} (học sinh) chứa "${m}"`);
    for (const [m, ten] of THU_VIEN_CAM) if (ma.includes(m)) loi.push(`${tep} (học sinh) có ${ten} (dấu hiệu "${m}")`);
  }
  for (const t of readdirSync(join(dist, 'assets'))) if (t.endsWith('.js')) tatCa.push(join(dist, 'assets', t));
}

const goiHam = join(goc, 'functions/lib/index.js');
if (existsSync(goiHam)) tatCa.push(goiHam);
else if (CHI_HAM) loi.push('chưa có functions/lib/index.js');

const maDebug = loadEnv('production', goc, 'VITE_').VITE_APPCHECK_DEBUG_TOKEN;
for (const tep of tatCa) {
  const ma = readFileSync(tep, 'utf8');
  if (KHOA_RIENG.test(ma)) loi.push(`${tep} chứa khoá riêng tư (private key)`);
  if (maDebug && maDebug.length > 8 && ma.includes(maDebug)) loi.push(`${tep} chứa VITE_APPCHECK_DEBUG_TOKEN`);
}

if (loi.length) {
  console.error('Quét gói KHÔNG ĐẠT:\n- ' + loi.join('\n- '));
  process.exit(1);
}
console.log(
  CHI_HAM
    ? 'Quét gói hàm đạt: functions/lib không có khoá riêng tư.'
    : `Quét gói đạt: ${soTepHs} tệp của trang học sinh sạch mã máy chủ, đáp án, Firebase SDK và MUI; không gói nào có khoá riêng tư.`,
);
