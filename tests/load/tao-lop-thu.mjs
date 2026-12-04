// Tạo lớp 500 học sinh tên giả (mã cá nhân chung 2468) cho thử tải, trên project Firebase THỬ.
// Không dùng tệp khoá: đăng nhập bằng `gcloud auth application-default login` (tài khoản có quyền trên project thử).
// Chạy: node tests/load/tao-lop-thu.mjs <project-id-thu> <uid-giao-vien>
// Sau đó giáo viên đó vào app, mở ca với lớp "Thử tải" để có mã phòng.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const [projectId, uid, soHs = '500'] = process.argv.slice(2);
if (!projectId || !uid) {
  console.error('Cách chạy: node tests/load/tao-lop-thu.mjs <project-id-thu> <uid-giao-vien> [số học sinh]');
  process.exit(1);
}
if (/giao-vien-doi-moi/.test(projectId)) throw new Error('Không bao giờ chạy trên project GVĐM.');

const req = createRequire(fileURLToPath(new URL('../../functions/package.json', import.meta.url)));
const { initializeApp, applicationDefault } = req('firebase-admin/app');
const { getFirestore, FieldValue } = req('firebase-admin/firestore');

initializeApp({ projectId, credential: applicationDefault() });
const db = getFirestore();
const n = Math.min(499, Number(soHs));
const lop = db.collection('giaoVien').doc(uid).collection('lop').doc();
const lo = db.batch();
lo.set(lop, { ten: 'Thử tải', namHoc: '2026-2027', soHs: n, taoLuc: FieldValue.serverTimestamp() });
for (let i = 1; i <= n; i++) {
  lo.set(lop.collection('hocSinh').doc(), { maHs: 'TAI' + String(i).padStart(4, '0'), hoTen: 'Học sinh thử ' + String(i).padStart(3, '0'), maCaNhan: '2468' });
}
await lo.commit();
console.log(`Đã tạo lớp "Thử tải" (${n} em, mã cá nhân 2468) cho giáo viên ${uid} trên ${projectId}.`);
