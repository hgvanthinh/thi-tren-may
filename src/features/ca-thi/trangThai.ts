import { AN_HAN_NOP_PHUT } from '../../core/constants/hangSo';
import type { CaThiDoc } from '../../core/types/firestore';

/** Ca còn nhận học sinh: đang mở và chưa quá hạn nộp + ân hạn. Cùng điều kiện máy chủ dùng để chặn xoá lớp (kiemXoaLop). */
export function caDangMo(ca: Pick<CaThiDoc, 'trangThai' | 'hanNop'>, bayGio = Date.now()): boolean {
  return ca.trangThai === 'mo' && bayGio <= ca.hanNop + AN_HAN_NOP_PHUT * 60_000;
}

/**
 * Giai đoạn của ca theo giờ, cho giao diện giáo viên:
 * đang thi → hết giờ, còn ân hạn nhận bài cuối → chờ máy chủ tự kết thúc (hàm hẹn giờ 5 phút một lần) → đã kết thúc.
 */
export type GiaiDoanCa = 'dang_thi' | 'an_han' | 'cho_ket_thuc' | 'ket_thuc';
export function giaiDoanCa(ca: Pick<CaThiDoc, 'trangThai' | 'hanNop'>, bayGio = Date.now()): GiaiDoanCa {
  if (ca.trangThai !== 'mo') return 'ket_thuc';
  if (bayGio <= ca.hanNop) return 'dang_thi';
  return caDangMo(ca, bayGio) ? 'an_han' : 'cho_ket_thuc';
}
