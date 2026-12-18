import { AN_HAN_NOP_PHUT } from '../../core/constants/hangSo';
import type { CaThiDoc } from '../../core/types/firestore';

/** Ca còn nhận học sinh: đang mở và chưa quá hạn nộp + ân hạn. Cùng điều kiện máy chủ dùng để chặn xoá lớp (kiemXoaLop). */
export function caDangMo(ca: Pick<CaThiDoc, 'trangThai' | 'hanNop'>, bayGio = Date.now()): boolean {
  return ca.trangThai === 'mo' && bayGio <= ca.hanNop + AN_HAN_NOP_PHUT * 60_000;
}
