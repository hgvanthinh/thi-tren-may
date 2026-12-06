// Bảng điểm của một ca: cột giống trang Kết quả, thêm Mã HS và giờ nộp. Không xuất mã cá nhân.
import type { BaiLamDoc, CaThiDoc } from '../../core/types/firestore';
import { quyThang10 } from '../../core/utils/diem';
import { tomTat } from '../theo-doi';
import type { O } from './xlsx';

export const RONG_COT = [6, 14, 30, 18, 14, 12, 18];

const gio = (ms: number) =>
  new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

export function bangDiem(hocSinh: { id: string; maHs: string; hoTen: string }[], bai: (BaiLamDoc & { id: string })[]): O[][] {
  const maHs = new Map(hocSinh.map((h) => [h.id, h.maHs]));
  const nop = new Map(bai.map((b) => [b.hsId, b.nopLuc]));
  const dong = tomTat(hocSinh, bai, 0).map((d, i): O[] => {
    const coDiem = d.daCham && d.diemToiDa !== null && d.diem !== null;
    const trangThai = d.trangThai === 'da_nop' ? (d.daCham ? 'Đã nộp' : 'Đã nộp, chưa chấm') : d.trangThai === 'chua_vao' ? 'Không thi' : 'Chưa nộp';
    const luc = d.trangThai === 'da_nop' ? nop.get(d.hocSinhId) : null;
    return [
      i + 1, maHs.get(d.hocSinhId) ?? '', d.hoTen, trangThai,
      coDiem ? quyThang10(Number(d.diem), Number(d.diemToiDa)) : null,
      coDiem ? Number(d.diem) : null,
      luc ? gio(luc) : null,
    ];
  });
  return [['STT', 'Mã HS', 'Họ và tên', 'Trạng thái', 'Điểm (thang 10)', 'Điểm thô', 'Nộp lúc'], ...dong];
}

/** Tên tệp: tên ca + ngày giờ mở ca, bỏ ký tự Windows không cho trong tên tệp. */
export function tenTepCa(ca: Pick<CaThiDoc, 'ten' | 'batDau'>): string {
  const d = new Date(ca.batDau);
  const p = (n: number) => String(n).padStart(2, '0');
  const ngay = `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()} ${p(d.getHours())}h${p(d.getMinutes())}`;
  return tenTepHopLe(`${ca.ten} ${ngay}`) + '.xlsx';
}

// eslint-disable-next-line no-control-regex
export const tenTepHopLe = (s: string) => s.replace(/[\\/:*?"<>|\u0000-\u001F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150) || 'Bang diem';
