// Vé học sinh = "<baiId>.<hết hạn, giây epoch>.<mã máy>.<đời vé>.<HMAC-SHA256 hex>".
// Khoá ký nằm trong Secret Manager (KHOA_KY_VE), chỉ hàm máy chủ đọc. Vé gắn với máy và đời vé:
// giáo viên cho đổi máy thì đời vé tăng, mọi vé cũ (kể cả của máy cũ quay lại) hết dùng được.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { LoiNghiepVu } from './loi';

const LA_BAI = /^[A-Za-z0-9]{1,40}_[A-Za-z0-9]{1,40}$/;
const LA_MAY = /^[0-9a-f-]{36}$/;

export interface NoiDungVe {
  baiId: string;
  hetHan: number;
  may: string;
  theVe: number;
}

function ky(phan: string, khoa: string): string {
  return createHmac('sha256', khoa).update(phan).digest('hex');
}

export function kyVe(v: NoiDungVe, khoa: string): string {
  if (!LA_BAI.test(v.baiId) || !LA_MAY.test(v.may) || !Number.isInteger(v.theVe) || v.theVe < 0) throw new Error('kyVe: dữ liệu sai');
  const phan = `${v.baiId}.${Math.floor(v.hetHan)}.${v.may}.${v.theVe}`;
  return `${phan}.${ky(phan, khoa)}`;
}

/** Kiểm chữ ký và hạn. Không đọc CSDL: máy + đời vé được kiểm tiếp trên chính tài liệu bài (trong giao dịch). */
export function kiemVe(ve: unknown, khoa: string, bayGioGiay: number): NoiDungVe {
  const p = typeof ve === 'string' && ve.length <= 300 ? ve.split('.') : [];
  if (p.length !== 5 || !LA_BAI.test(p[0]) || !/^[0-9]{1,12}$/.test(p[1]) || !LA_MAY.test(p[2]) || !/^[0-9]{1,9}$/.test(p[3]) || !/^[0-9a-f]{64}$/.test(p[4])) {
    throw new LoiNghiepVu('VE_SAI');
  }
  const dung = Buffer.from(ky(p.slice(0, 4).join('.'), khoa), 'hex');
  if (!timingSafeEqual(dung, Buffer.from(p[4], 'hex'))) throw new LoiNghiepVu('VE_SAI');
  const hetHan = Number(p[1]);
  if (hetHan < bayGioGiay) throw new LoiNghiepVu('VE_HET_HAN');
  return { baiId: p[0], hetHan, may: p[2], theVe: Number(p[3]) };
}
