// Khuôn chung mọi dạng câu phải theo (ARCHITECTURE 5.1, specs/001/contracts/dang-cau.md).
import type { ZodType } from 'zod';
import type { ComponentType } from 'react';

/** Một phương án/ý hiển thị, luôn mang chỉ số gốc để câu trả lời gửi theo thứ tự gốc. */
export interface MucGoc {
  goc: number;
  text: string;
}

export interface DangCauShared<Pub, Ans> {
  id: string;
  version: number;
  publicSchema: ZodType<Pub>;
  answerSchema: ZodType<Ans>;
  /** Xáo theo hạt giống, trả bản mới; không đổi tập chỉ số gốc. */
  shuffle(pub: Pub, seed: number): Pub;
}

export interface KetQuaCham {
  /** Tỉ lệ 0..1; điểm thật = tiLe × điểm câu. */
  tiLe: number;
  chiTiet?: unknown;
}

export interface DangCauServer<Src, Pub, Key, Ans> extends DangCauShared<Pub, Ans> {
  sourceSchema: ZodType<Src>;
  split(src: Src): { pub: Pub; key: Key };
  /** `ans` chưa kiểm khuôn: sai khuôn thì 0, không ném lỗi. */
  grade(ans: unknown, key: Key, accepted: string[], v: number): KetQuaCham;
}

export interface HienThiProps<Pub, Ans> {
  pub: Pub;
  ans: Ans | undefined;
  onChange(ans: Ans): void;
  khoa?: boolean;
}

export interface DangCauClient<Pub, Ans> extends DangCauShared<Pub, Ans> {
  HienThi: ComponentType<HienThiProps<Pub, Ans>>;
  isAnswered(ans: Ans | undefined): boolean;
  isPartial(ans: Ans | undefined): boolean;
}

/** Ví dụ chấm cho bộ kiểm tra chung. */
export interface ViDuDangCau<Src, Ans> {
  src: Src;
  /** Cùng câu, chỉ khác đáp án: bản học sinh phải y hệt bản của `src`. */
  srcKhacDapAn: Src;
  dung: Ans;
  sai: Ans[];
  saiKhuon: unknown[];
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export type BatKyDangCauServer = DangCauServer<any, any, any, any>;
export type BatKyDangCauClient = DangCauClient<any, any>;
export type BatKyViDu = ViDuDangCau<any, any>;
/* eslint-enable @typescript-eslint/no-explicit-any */
