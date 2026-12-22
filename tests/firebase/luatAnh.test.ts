// Kiểm luật Storage (storage.rules) trên trình giả lập. Chạy: npm run test:gia-lap (cần Java).
// `npm test` thường thì bỏ qua tệp này (chưa có FIREBASE_STORAGE_EMULATOR_HOST).
import { describe, it, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteObject, getBytes, ref, uploadBytes, type FirebaseStorage } from 'firebase/storage';

const CO_GIA_LAP = !!process.env.FIREBASE_STORAGE_EMULATOR_HOST;
const GV = 'gvA';
const KHAC = 'gvB';
const TEN = 'a'.repeat(32) + '.png';
const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

describe.skipIf(!CO_GIA_LAP)('luật Storage', () => {
  let env: RulesTestEnvironment;
  const kho = (uid?: string) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).storage() as unknown as FirebaseStorage;
  const anh = { contentType: 'image/png' };

  beforeAll(async () => {
    env = await initializeTestEnvironment({
      projectId: 'demo-thi-tren-may',
      storage: { rules: readFileSync(join(import.meta.dirname, '../../storage.rules'), 'utf8') },
    });
  });
  afterAll(() => env?.cleanup());

  it('giáo viên tải hình vào thư mục của mình và đọc lại được', async () => {
    await assertSucceeds(uploadBytes(ref(kho(GV), `anh/${GV}/${TEN}`), PNG, anh));
    await assertSucceeds(getBytes(ref(kho(GV), `anh/${GV}/${TEN}`)));
  });

  it('chưa đăng nhập hoặc giáo viên khác: không tải, không đọc được', async () => {
    await assertFails(uploadBytes(ref(kho(), `anh/${GV}/${'b'.repeat(32)}.png`), PNG, anh));
    await assertFails(uploadBytes(ref(kho(KHAC), `anh/${GV}/${'c'.repeat(32)}.png`), PNG, anh));
    await assertFails(getBytes(ref(kho(KHAC), `anh/${GV}/${TEN}`)));
    await assertFails(getBytes(ref(kho(), `anh/${GV}/${TEN}`)));
  });

  it('sai tên, không phải ảnh, quá 2 MB, ngoài thư mục anh → bị chặn', async () => {
    await assertFails(uploadBytes(ref(kho(GV), `anh/${GV}/hinh.png`), PNG, anh));
    await assertFails(uploadBytes(ref(kho(GV), `anh/${GV}/${'d'.repeat(32)}.png`), PNG, { contentType: 'text/html' }));
    await assertFails(uploadBytes(ref(kho(GV), `anh/${GV}/${'e'.repeat(32)}.png`), new Uint8Array(2 * 1024 * 1024 + 1), anh));
    await assertFails(uploadBytes(ref(kho(GV), `khac/${GV}/${TEN}`), PNG, anh));
  });

  it('không ghi đè, không xoá hình đã tải', async () => {
    await assertFails(uploadBytes(ref(kho(GV), `anh/${GV}/${TEN}`), PNG, anh));
    await assertFails(deleteObject(ref(kho(GV), `anh/${GV}/${TEN}`)));
  });
});
