// Chuẩn bị chạy trình giả lập Firebase trên máy (project giả demo-thi-tren-may, không nối Internet):
// - functions/.secret.local: khoá ký vé ngẫu nhiên (khoá thật đặt bằng `firebase functions:secrets:set KHOA_KY_VE`).
// - functions/.env.demo-thi-tren-may: GVĐM giả là "demo-gvdm", để giả lập không bao giờ chạm project GVĐM thật.
// Không ghi đè nếu đã có.
import { existsSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const viet = (ten, noiDung, bao) => {
  const tep = fileURLToPath(new URL('../functions/' + ten, import.meta.url));
  if (existsSync(tep)) return;
  writeFileSync(tep, noiDung);
  console.log(bao);
};
viet('.secret.local', `KHOA_KY_VE=${randomBytes(32).toString('hex')}\n`, 'Đã tạo functions/.secret.local (khoá ký vé cho giả lập)');
viet('.env.demo-thi-tren-may', 'GVDM_PROJECT_ID=demo-gvdm\n', 'Đã tạo functions/.env.demo-thi-tren-may (GVĐM giả cho giả lập)');
