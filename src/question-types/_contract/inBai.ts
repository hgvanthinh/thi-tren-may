// Kiểu chung cho bản in bài làm (InBai của từng dạng câu): câu học sinh chọn khoanh đỏ như chấm bài giấy.
import type { CSSProperties } from 'react';
import { soCot } from './trinhBay';

export const MAU_DO = '#d32f2f';

/** Ô nhãn (A, B, Đúng, Sai…) cùng cỡ dù có khoanh hay không, để các phương án thẳng hàng. */
const O_NHAN: CSSProperties = {
  display: 'inline-block',
  minWidth: '1.6em',
  padding: '0 0.25em',
  textAlign: 'center',
  fontWeight: 700,
  border: '2px solid transparent',
  borderRadius: '50%',
  lineHeight: 1.3,
};

export const nhanIn = (chon: boolean): CSSProperties => (chon ? { ...O_NHAN, borderColor: MAU_DO, color: MAU_DO } : O_NHAN);

/** Chữ học sinh viết (câu trả lời ngắn): màu đỏ, gạch chân như viết lên dòng kẻ. */
export const CHU_HS: CSSProperties = { color: MAU_DO, fontWeight: 700, borderBottom: `1px dotted ${MAU_DO}`, padding: '0 4px' };

/** Xếp phương án như đề giấy (4 / 2 / 1 cột) trên khổ giấy in cố định. */
export const cotIn = (chu: string[]): string => `repeat(${soCot(chu)}, minmax(0, 1fr))`;
