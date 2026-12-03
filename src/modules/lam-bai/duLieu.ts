// Dữ liệu phía học sinh: IndexedDB trên máy (bài làm, phiên đang thi) và 3 lệnh gửi máy chủ.
import { goiHamEdge, goiRpc } from '../../dung-chung/supabase';
import { LoiApp } from '../../dung-chung/loi';
import type { DeHocSinh, TraLoiCau } from '../../dung-chung/de-thi-khuon';
import type { BaiTrenMay, GoiGui } from './xuLy';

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

export const luuBaiTrenMay = (s: BaiTrenMay) => ghiMay('bai:' + s.baiId, s);
export const docBaiTrenMay = (baiId: string) => docMay<BaiTrenMay>('bai:' + baiId);

/** Phiên đang thi trên máy này (để F5 vào lại không phải nhập mã). */
export interface PhienThi {
  ve: string;
  baiId: string;
  maPhong: string;
  hoTen: string;
  hanNop: string;
  lech: number;
  hatGiong: number;
  deUrl: string;
  caiDat: { khoa_sau?: number; so_lan_nghe?: number; cho_xem_diem?: boolean };
}
export const luuPhien = (p: PhienThi) => ghiMay('phien', p);
export const docPhien = () => docMay<PhienThi>('phien');
export const xoaPhien = () => xoaMay('phien');

export interface DanhSachPhong {
  ten_ca: string;
  thoi_luong_phut: number;
  hoc_sinh: { id: string; ho_ten: string; dang_thi: boolean }[];
}
export const layDanhSach = (maPhong: string) => goiHamEdge<DanhSachPhong>('vao-phong', { buoc: 'ds', ma_phong: maPhong }, 'hs');

export interface KetQuaVao {
  ve: string;
  han_nop: string;
  gio_may_chu: string;
  hat_giong: number;
  de_url: string;
  bai_lam: Record<string, TraLoiCau>;
  rev: number;
  cai_dat: PhienThi['caiDat'];
  ho_ten: string;
  ma_phong: string;
}
export const vaoPhong = (maPhong: string, hocSinh: string, maCaNhan: string, may: string) =>
  goiHamEdge<KetQuaVao>('vao-phong', { buoc: 'vao', ma_phong: maPhong, hoc_sinh: hocSinh, ma_ca_nhan: maCaNhan, may }, 'hs');

export interface KetQuaLuu {
  gio_may_chu: string;
  han_nop: string;
  cho_giay: number;
  trang_thai: 'dang_lam' | 'khoa' | 'da_nop';
  rev_may_chu: number;
}
export const guiLuu = (ve: string, g: GoiGui) => goiRpc<KetQuaLuu>('luu_bai', { p_ve: ve, p_rev: g.rev, p_doi: g.doi, p_su_viec: g.suViec }, 'hs');

export interface BienNhan {
  bien_nhan: string;
  so_cau_da_lam: number;
  nop_luc: string;
  diem?: number;
  diem_toi_da?: number;
}
export const guiNop = (ve: string, g: GoiGui) => goiRpc<BienNhan>('nop_bai', { p_ve: ve, p_rev: g.rev, p_doi: g.doi }, 'hs');

/** Tải đề đã đóng băng (tệp tĩnh, có mã băm trong tên) và giữ một bản trên máy. */
export async function taiDe(url: string): Promise<DeHocSinh> {
  const giu = await docMay<DeHocSinh>('de:' + url);
  if (giu) return giu;
  let res: Response;
  try {
    res = await fetch(url, { cache: 'force-cache' });
  } catch {
    throw new LoiApp('MAT_MANG');
  }
  if (!res.ok) throw new LoiApp('LOI_MAY_CHU');
  const de = (await res.json()) as DeHocSinh;
  await ghiMay('de:' + url, de);
  return de;
}
