// Khuôn đề đã đóng băng mà học sinh tải về: dùng chung giữa module de-thi (máy chủ) và trang làm bài.
import type { NguLieu } from '../../stimuli/schema';

export interface CauHocSinh {
  id: string;
  type: string;
  v: number;
  diem: number;
  pub: unknown;
}
export interface DeHocSinh {
  nhom: { ngu_lieu: NguLieu | null; cau: CauHocSinh[] }[];
}
export interface DapAnCau {
  type: string;
  v: number;
  diem: number;
  key: unknown;
}
/** Một câu trong bài làm: `{q1: {type, v, a}}`. */
export interface TraLoiCau {
  type: string;
  v: number;
  a: unknown;
}
