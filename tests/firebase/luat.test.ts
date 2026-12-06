// Kiểm luật Firestore (firestore.rules) trên trình giả lập. Chạy: npm run test:gia-lap (cần Java).
// `npm test` thường thì bỏ qua tệp này (chưa có FIRESTORE_EMULATOR_HOST).
import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, deleteDoc, where, type Firestore } from 'firebase/firestore';

const CO_GIA_LAP = !!process.env.FIRESTORE_EMULATOR_HOST;
const GV = 'gvA';
const KHAC = 'gvB';

describe.skipIf(!CO_GIA_LAP)('luật Firestore', () => {
  let env: RulesTestEnvironment;
  const dbCua = (uid?: string) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore() as unknown as Firestore;

  beforeAll(async () => {
    env = await initializeTestEnvironment({
      projectId: 'demo-thi-tren-may',
      firestore: { rules: readFileSync(join(import.meta.dirname, '../../firestore.rules'), 'utf8') },
    });
  });
  afterAll(() => env?.cleanup());
  beforeEach(async () => {
    await env.clearFirestore();
    // Dữ liệu do hàm máy chủ ghi (bỏ qua luật).
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore() as unknown as Firestore;
      await setDoc(doc(db, 'giaoVien', GV), { ten: 'Thầy A' });
      await setDoc(doc(db, 'caThi', 'ca1'), { gvId: GV, ten: 'Ca 1' });
      await setDoc(doc(db, 'baiLam', 'ca1_h1'), { gvId: GV, caId: 'ca1' });
      await setDoc(doc(db, 'baiLam', 'ca1_h1', 'suKien', 's1'), { gvId: GV, caId: 'ca1' });
      await setDoc(doc(db, 'deDongBang', 'snap1'), { gvId: GV });
      await setDoc(doc(db, 'dapAn', 'snap1'), { gvId: GV, banDapAn: {} });
      await setDoc(doc(db, 'phong', '123456'), { caId: 'ca1', gvId: GV });
    });
  });

  it('chưa đăng nhập: không đọc được gì', async () => {
    const db = dbCua();
    await assertFails(getDoc(doc(db, 'giaoVien', GV)));
    await assertFails(getDoc(doc(db, 'caThi', 'ca1')));
    await assertFails(getDoc(doc(db, 'phong', '123456')));
  });

  it('giáo viên tạo lớp, học sinh, đề của mình với đúng khuôn', async () => {
    const db = dbCua(GV);
    await assertSucceeds(setDoc(doc(db, 'giaoVien', GV, 'lop', 'l1'), { ten: '8A', namHoc: '2026-2027', soHs: 1, taoLuc: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(db, 'giaoVien', GV, 'lop', 'l1', 'hocSinh', 'h1'), { maHs: 'HS1', hoTen: 'Tên Giả', maCaNhan: '0123' }));
    await assertSucceeds(setDoc(doc(db, 'giaoVien', GV, 'de', 'd1'), { ten: 'Đề', nguon: 'mau', noiDung: { nhom: [] }, taoLuc: serverTimestamp() }));
  });

  it('học sinh thêm trường ngoài 4 trường (SĐT, ngày sinh…) → bị chặn', async () => {
    const db = dbCua(GV);
    await assertFails(setDoc(doc(db, 'giaoVien', GV, 'lop', 'l1', 'hocSinh', 'h1'), { maHs: 'HS1', hoTen: 'Tên', maCaNhan: '0123', sdt: '0900' }));
    await assertFails(setDoc(doc(db, 'giaoVien', GV, 'lop', 'l1', 'hocSinh', 'h2'), { maHs: 'HS2', hoTen: 'Tên', maCaNhan: '12a4' }));
  });

  it('lớp sai giờ tạo hoặc sai năm học → bị chặn', async () => {
    const db = dbCua(GV);
    await assertFails(setDoc(doc(db, 'giaoVien', GV, 'lop', 'l2'), { ten: '8A', namHoc: '2026-2027', soHs: 1, taoLuc: new Date(0) }));
    await assertFails(setDoc(doc(db, 'giaoVien', GV, 'lop', 'l3'), { ten: '8A', namHoc: '2026', soHs: 1, taoLuc: serverTimestamp() }));
  });

  it('chủ đề đổi tên, nhân bản, xoá được đề; giáo viên khác thì không; không đổi được giờ tạo', async () => {
    const db = dbCua(GV);
    const de = doc(db, 'giaoVien', GV, 'de', 'd1');
    await assertSucceeds(setDoc(de, { ten: 'Đề', nguon: 'mau', noiDung: { nhom: [] }, taoLuc: serverTimestamp() }));
    await assertSucceeds(updateDoc(de, { ten: 'Đề mới' }));
    await assertFails(updateDoc(de, { ten: '' }));
    await assertFails(updateDoc(de, { taoLuc: new Date(0) }));
    await assertSucceeds(setDoc(doc(db, 'giaoVien', GV, 'de', 'd2'), { ten: 'Đề mới (bản sao)', nguon: 'mau', noiDung: { nhom: [] }, taoLuc: serverTimestamp() }));
    const khac = dbCua(KHAC);
    await assertFails(updateDoc(doc(khac, 'giaoVien', GV, 'de', 'd1'), { ten: 'Lạ' }));
    await assertFails(deleteDoc(doc(khac, 'giaoVien', GV, 'de', 'd1')));
    await assertSucceeds(deleteDoc(de));
  });

  it('chỉ chủ lớp xoá được lớp và học sinh', async () => {
    const db = dbCua(GV);
    await assertSucceeds(setDoc(doc(db, 'giaoVien', GV, 'lop', 'l4'), { ten: '8A', namHoc: '2026-2027', soHs: 1, taoLuc: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(db, 'giaoVien', GV, 'lop', 'l4', 'hocSinh', 'h1'), { maHs: 'HS1', hoTen: 'Tên Giả', maCaNhan: '0123' }));
    const khac = dbCua(KHAC);
    await assertFails(deleteDoc(doc(khac, 'giaoVien', GV, 'lop', 'l4', 'hocSinh', 'h1')));
    await assertFails(deleteDoc(doc(khac, 'giaoVien', GV, 'lop', 'l4')));
    await assertSucceeds(deleteDoc(doc(db, 'giaoVien', GV, 'lop', 'l4', 'hocSinh', 'h1')));
    await assertSucceeds(deleteDoc(doc(db, 'giaoVien', GV, 'lop', 'l4')));
  });

  it('giáo viên khác không đọc/ghi được dữ liệu của mình', async () => {
    const db = dbCua(KHAC);
    await assertFails(getDoc(doc(db, 'giaoVien', GV)));
    await assertFails(getDocs(collection(db, 'giaoVien', GV, 'lop')));
    await assertFails(setDoc(doc(db, 'giaoVien', GV, 'de', 'x'), { ten: 'Đề', nguon: 'mau', noiDung: {}, taoLuc: serverTimestamp() }));
    await assertFails(getDoc(doc(db, 'caThi', 'ca1')));
    await assertFails(getDoc(doc(db, 'baiLam', 'ca1_h1')));
    await assertFails(getDocs(query(collection(db, 'baiLam'), where('caId', '==', 'ca1'))));
  });

  it('giáo viên chỉ ĐỌC ca, bài làm, sự kiện, đề đóng băng của mình; không ghi', async () => {
    const db = dbCua(GV);
    await assertSucceeds(getDoc(doc(db, 'caThi', 'ca1')));
    await assertSucceeds(getDocs(query(collection(db, 'baiLam'), where('gvId', '==', GV), where('caId', '==', 'ca1'))));
    await assertSucceeds(getDocs(collection(db, 'baiLam', 'ca1_h1', 'suKien')));
    await assertSucceeds(getDoc(doc(db, 'deDongBang', 'snap1')));
    await assertFails(updateDoc(doc(db, 'caThi', 'ca1'), { ten: 'đổi' }));
    await assertFails(updateDoc(doc(db, 'baiLam', 'ca1_h1'), { diem: 10 }));
    await assertFails(setDoc(doc(db, 'caThi', 'ca2'), { gvId: GV }));
  });

  it('bản đáp án và mã phòng: kể cả chủ ca cũng không đọc trực tiếp được', async () => {
    const db = dbCua(GV);
    await assertFails(getDoc(doc(db, 'dapAn', 'snap1')));
    await assertFails(getDoc(doc(db, 'phong', '123456')));
  });

  it('giáo viên không tự sửa tên/quyền trên tài liệu giáo viên (chỉ trường "truong")', async () => {
    const db = dbCua(GV);
    await assertSucceeds(getDoc(doc(db, 'giaoVien', GV)));
    await assertFails(updateDoc(doc(db, 'giaoVien', GV), { ten: 'Khác' }));
    await assertFails(updateDoc(doc(db, 'giaoVien', GV), { goi: 'vip' }));
    await assertSucceeds(updateDoc(doc(db, 'giaoVien', GV), { truong: 'THCS Giả' }));
  });
});
