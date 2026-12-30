// Dữ liệu phía học sinh: IndexedDB trên máy (bài làm, phiên đang thi, đề) và 3 lệnh gửi máy chủ (Cloud Functions).
// Không dùng Firebase SDK: gọi hàm bằng fetch thuần (core/services/goiHamHocSinh.ts).
import { goiHamHocSinh } from '../../core/services/goiHamHocSinh';
import { LoiApp } from '../../core/utils/loi';
import type { DeHocSinh } from '../../core/types/deThi';
import type { CaiDatCa } from '../../core/types/firestore';
import { HAM, type BienNhan, type KetQuaSbd, type KetQuaLuu, type KetQuaVao, type LuuBaiVao, type NopBaiVao, type ThongTinPhong } from '../../core/types/api';
import type { BaiTrenMay, GoiGui } from './xuLy';
import { duCau, khoaCanXoa, khoaSauKhiNop } from './donMay';

export type { BienNhan, KetQuaSbd, KetQuaVao, KetQuaLuu, ThongTinPhong };

const TEN_CSDL = 'thi-tren-may';
const KHO = 'kho';

function moCsdl(): Promise<IDBDatabase> {
  return new Promise((ok, loi) => {
    const r = indexedDB.open(TEN_CSDL, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(KHO);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => loi(r.error);
  });
}

async function giaoDich<T>(kieu: IDBTransactionMode, viec: (kho: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await moCsdl();
  // Chỉ báo xong khi cả giao dịch đã ghi (oncomplete); request thành công mà giao dịch bị huỷ thì vẫn là lỗi.
  return new Promise((ok, loi) => {
    const gd = db.transaction(KHO, kieu);
    const r = viec(gd.objectStore(KHO));
    gd.oncomplete = () => {
      db.close();
      ok(r.result as T);
    };
    gd.onerror = gd.onabort = () => {
      db.close();
      loi(gd.error ?? r.error);
    };
  });
}

export const docMay = <T>(khoa: string) => giaoDich<T | undefined>('readonly', (k) => k.get(khoa));
export const ghiMay = (khoa: string, giaTri: unknown) => giaoDich<void>('readwrite', (k) => k.put(giaTri, khoa));
export const xoaMay = (khoa: string) => giaoDich<void>('readwrite', (k) => k.delete(khoa));

export const luuBaiTrenMay = (s: BaiTrenMay) => ghiMay('bai:' + s.baiId, { ...s, suaLuc: Date.now() });
export const docBaiTrenMay = (baiId: string) => docMay<BaiTrenMay>('bai:' + baiId);

/** Đề đã đóng băng giữ trên máy theo mã băm: F5 hay vào lại không phải tải lại đề. */
export const luuDeTrenMay = (maBam: string, de: DeHocSinh) => ghiMay('de:' + maBam, de);
export async function docDeTrenMay(maBam: string): Promise<DeHocSinh> {
  const de = await docMay<DeHocSinh>('de:' + maBam);
  if (!de) throw new LoiApp('VE_SAI');
  return de;
}

/** Phiên đang thi trên máy này (để F5 vào lại không phải nhập mã). Giờ lưu dạng mili giây. */
export interface PhienThi {
  ve: string;
  baiId: string;
  maPhong: string;
  hoTen: string;
  hanNop: number;
  lech: number;
  hatGiong: number;
  maBam: string;
  caiDat: CaiDatCa;
}
export const luuPhien = (p: PhienThi) => ghiMay('phien', p);
export const docPhien = async () => {
  const p = await docMay<PhienThi>('phien');
  // Phiên của bản cũ (trước khi đổi máy chủ) không còn dùng được.
  return p && typeof p.hanNop === 'number' && p.maBam ? p : undefined;
};
export const xoaPhien = () => xoaMay('phien');

/** Đã có biên nhận: xoá bài và đề của bài đó khỏi máy. Lỗi thì thôi, lần mở trang sau dọn tiếp. */
export async function xoaBaiDaNop(p: Pick<PhienThi, 'baiId' | 'maBam'>, soCauDaLam: number): Promise<void> {
  try {
    if (duCau(await docBaiTrenMay(p.baiId), soCauDaLam)) await Promise.all(khoaSauKhiNop(p).map(xoaMay));
  } catch {
    /* giữ lại, lần mở trang sau xét tiếp */
  }
}

/** Lúc mở trang: xoá đề, bài cũ còn sót trên máy (xem donMay.ts). */
export async function donBaiCu(): Promise<void> {
  try {
    const dsKhoa = await giaoDich<string[]>('readonly', (k) => k.getAllKeys());
    const muc = await Promise.all(dsKhoa.map(async (khoa) => ({ khoa, gia: await docMay(khoa) })));
    await Promise.all(khoaCanXoa(muc, await docPhien(), Date.now()).map(xoaMay));
  } catch {
    /* trình duyệt chặn IndexedDB: không có gì để dọn */
  }
}

/** Mã phòng → lớp, bài thi, giờ bắt đầu (báo lỗi ngay nếu mã phòng sai hoặc ca đã đóng). */
export const layThongTinPhong = (maPhong: string) => goiHamHocSinh<ThongTinPhong>(HAM.vaoPhong, { buoc: 'phong', maPhong });

/** Số báo danh → họ tên để học sinh xác nhận. */
export const layHoTen = (maPhong: string, sbd: string) => goiHamHocSinh<KetQuaSbd>(HAM.vaoPhong, { buoc: 'sbd', maPhong, sbd });

export async function vaoPhong(maPhong: string, sbd: string, may: string): Promise<KetQuaVao> {
  const phien = await docPhien().catch(() => undefined);
  return goiHamHocSinh<KetQuaVao>(HAM.vaoPhong, { buoc: 'vao', maPhong, sbd, may, maBam: phien?.maBam });
}

export const guiLuu = (ve: string, g: GoiGui) => goiHamHocSinh<KetQuaLuu>(HAM.luuBai, { ve, rev: g.rev, doi: g.doi, suViec: g.suViec } satisfies LuuBaiVao);

export const guiNop = (ve: string, g: GoiGui) => goiHamHocSinh<BienNhan>(HAM.nopBai, { ve, rev: g.rev, doi: g.doi, suViec: g.suViec } satisfies NopBaiVao);
