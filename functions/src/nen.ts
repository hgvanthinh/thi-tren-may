// Nền chung của Cloud Functions: khởi tạo Admin SDK, tham số/bí mật, bọc lỗi, bộ nhớ đệm tài liệu bất biến.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore, type Transaction, type DocumentReference } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import { defineSecret } from 'firebase-functions/params';
import { logger } from 'firebase-functions';
import { randomBytes, randomInt } from 'node:crypto';
import { BST, type DapAnDoc, type DeDongBangDoc, type SuKienDoc } from '../../src/core/types/firestore';
import { PIN_CA_DO_DAI, VUNG_MAY_CHU } from '../../src/core/constants/hangSo';
import { LoiNghiepVu } from './loi';
import type { SuKienMoi } from './xuLy';

// Phải chạy trước mọi định nghĩa hàm: tệp này được nhập đầu tiên bởi hocSinh.ts và giaoVien.ts.
// Trần số phiên bản để chặn hoá đơn bất ngờ; hàm của học sinh tự đặt trần riêng cao hơn.
setGlobalOptions({ region: VUNG_MAY_CHU, maxInstances: 10 });

initializeApp();
export const db: Firestore = getFirestore();
db.settings({ ignoreUndefinedProperties: true });

/** Khoá ký vé học sinh: chuỗi ngẫu nhiên dài, đặt bằng `firebase functions:secrets:set KHOA_KY_VE`. */
export const KHOA_KY_VE = defineSecret('KHOA_KY_VE');
/** Bật App Check cho hàm của giáo viên (trang học sinh không dùng App Check: máy phòng máy có thể chặn reCAPTCHA). */
// Đọc thẳng biến môi trường (functions/.env.thi-tren-may): thư viện cần giá trị này ngay lúc nạp mã khi deploy,
// dùng defineBoolean thì bị cảnh báo "value() invoked during deployment".
export const BAT_APP_CHECK = process.env.BAT_APP_CHECK === 'true';

const MA_HTTPS: Record<string, ConstructorParameters<typeof HttpsError>[0]> = {
  DU_LIEU_SAI: 'invalid-argument', GOI_SAI: 'invalid-argument', DE_LOI: 'invalid-argument',
  CHUA_DANG_NHAP: 'unauthenticated', VE_SAI: 'unauthenticated', VE_HET_HAN: 'unauthenticated',
  SAI_MA: 'permission-denied', SBD_KHONG_CO: 'not-found', XEM_DIEM_KHONG_DUNG: 'invalid-argument', KHONG_CO: 'not-found', PHONG_KHONG_CO: 'not-found',
  MAY_KHAC: 'already-exists', DA_NOP: 'already-exists', BI_KHOA: 'failed-precondition',
  HET_GIO: 'deadline-exceeded', QUA_HAN: 'deadline-exceeded', CA_DONG: 'failed-precondition',
  CA_DANG_MO: 'failed-precondition',
};

/** Bọc thân hàm: lỗi nghiệp vụ → HttpsError mang mã ngắn; lỗi khác → LOI_MAY_CHU (chỉ ghi mã lỗi, không ghi dữ liệu). */
export async function bocLoi<T>(ten: string, viec: () => Promise<T>): Promise<T> {
  try {
    return await viec();
  } catch (e) {
    if (e instanceof LoiNghiepVu) throw new HttpsError(MA_HTTPS[e.ma] ?? 'failed-precondition', e.ma, e.them);
    if (e instanceof HttpsError) throw e;
    // Nhật ký không ghi họ tên, mã cá nhân, nội dung bài làm (ARCHITECTURE 10.5).
    logger.error(ten, { ma: (e as { code?: unknown }).code ?? 'loi' });
    throw new HttpsError('internal', 'LOI_MAY_CHU');
  }
}

export function canGiaoVien(auth: { uid: string } | undefined): string {
  if (!auth?.uid) throw new LoiNghiepVu('CHUA_DANG_NHAP');
  return auth.uid;
}

/** Ghi sự kiện vào baiLam/{id}/suKien trong cùng giao dịch. */
export function ghiSuKien(tx: Transaction, baiRef: DocumentReference, caId: string, gvId: string, ds: SuKienMoi[], luc: number) {
  for (const s of ds) {
    const doc: SuKienDoc = { caId, gvId, loai: s.loai, duLieu: s.duLieu ?? {}, luc };
    tx.create(baiRef.collection(BST.suKien).doc(), doc);
  }
}

// Đề đã đóng băng và bản đáp án không đổi sau khi tạo: giữ trong bộ nhớ của phiên bản hàm.
const giuDe = new Map<string, DeDongBangDoc>();
const giuDapAn = new Map<string, DapAnDoc>();
function giu<T>(kho: Map<string, T>, k: string, v: T) {
  if (kho.size > 500) kho.clear();
  kho.set(k, v);
  return v;
}

export async function layDeDongBang(snapId: string): Promise<DeDongBangDoc> {
  const co = giuDe.get(snapId);
  if (co) return co;
  const s = await db.collection(BST.deDongBang).doc(snapId).get();
  if (!s.exists) throw new LoiNghiepVu('KHONG_CO');
  return giu(giuDe, snapId, s.data() as DeDongBangDoc);
}

export async function layDapAn(snapId: string): Promise<DapAnDoc> {
  const co = giuDapAn.get(snapId);
  if (co) return co;
  const s = await db.collection(BST.dapAn).doc(snapId).get();
  if (!s.exists) throw new LoiNghiepVu('KHONG_CO');
  return giu(giuDapAn, snapId, s.data() as DapAnDoc);
}

/** 6 ký tự hex in hoa cho mã biên nhận. */
export const maNgauNhien = () => randomBytes(3).toString('hex').toUpperCase();
export const maPhongNgauNhien = () => String(randomInt(0, 1_000_000)).padStart(6, '0');
export const pinCaNgauNhien = () => String(randomInt(0, 10 ** PIN_CA_DO_DAI)).padStart(PIN_CA_DO_DAI, '0');
export const hatGiongNgauNhien = () => randomInt(0, 2_147_483_647);
