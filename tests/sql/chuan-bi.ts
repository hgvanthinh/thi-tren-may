// Dựng một CSDL thử dùng chung trong một tệp test: 2 giáo viên A/B, mỗi người 1 ca đang mở với đề mẫu.
import { taoCsdl, gieoDuLieu, MAY_1, type CsdlThu } from './nen-supabase';
import { dongBangDe } from '../../src/modules/de-thi';
import { DE_MAU } from '../../src/dung-chung/de-mau';

export const GV_A = 'gv-a-thu';
export const GV_B = 'gv-b-thu';
export const PHONG_A = '111111';
export const PHONG_B = '222222';

export async function chuanBi() {
  const csdl = await taoCsdl();
  const de = await dongBangDe(DE_MAU.noi_dung);
  const a = await gieoDuLieu(csdl, GV_A, PHONG_A, de);
  const b = await gieoDuLieu(csdl, GV_B, PHONG_B, de);
  return { csdl, de, a, b };
}

export interface VaoThanhCong {
  ve: string;
  rev: number;
  bai_lam: Record<string, unknown>;
  han_nop: string;
  hat_giong: number;
  de_url: string;
  loi?: string;
}

export async function vao(csdl: CsdlThu, phong: string, hocSinh: string, ma: string, may = MAY_1) {
  return csdl.goi<VaoThanhCong & { loi?: string; con_lai?: number; bien_nhan?: string }>(
    'service_role', 'vao_phong_noi_bo', [phong, hocSinh, ma, may]);
}

export const tl = (type: string, a: unknown) => ({ type, v: 1, a });

/** Mã lỗi Postgres (chuỗi raise exception) của một lời gọi bị từ chối. */
export async function maLoi(p: Promise<unknown>): Promise<string> {
  try {
    await p;
    return 'KHONG_LOI';
  } catch (e) {
    return (e as Error).message;
  }
}
