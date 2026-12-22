// Khuôn chung mọi dạng câu phải theo (ARCHITECTURE 5.1).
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
  /**
   * Câu làm ngoài phần mềm thi (tự luận trên giấy, thực hành trên máy tính): không có ô trả lời, không vào bản đáp án,
   * không tính vào điểm máy chấm. Bộ kiểm tra chung không đòi "trả lời đúng được trọn điểm" với dạng này.
   */
  ngoaiMay?: true;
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
  /**
   * Bản in như bài thi giấy (trang giáo viên, xuất bài làm lưu minh chứng): phương án/ý, câu trả lời học sinh đánh dấu đỏ
   * (kiểu trong `_contract/inBai.ts`). Chỉ đọc, chỉ dùng kiểu viết ngay trong thẻ (không lớp CSS của trang nào).
   * Không hiện nội dung câu hỏi (trang in tự hiện).
   */
  InBai: ComponentType<{ pub: Pub; ans: Ans | undefined }>;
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

/** Props khối soạn một câu: `cau` là phần nguồn của câu (không có id, type, v, diem). */
export interface SoanProps<S> {
  cau: S;
  onChange(cau: S): void;
  /** Nhãn in đậm đứng liền trước nội dung câu hỏi ("Câu 1:"). */
  dau?: string;
}

/** Phần soạn câu của một dạng (trang soạn đề kiểu văn bản). Chỉ trang giáo viên nạp; không nhập server.ts. */
export interface DangCauSoan<S> {
  id: string;
  version: number;
  ten: string;
  /** Câu trống mới thêm vào đề. */
  moi(): S;
  Soan: ComponentType<SoanProps<S>>;
  /** Lỗi bằng tiếng Việt nếu câu chưa lưu được (khớp sourceSchema ở server.ts), null nếu ổn. */
  kiem(cau: S): string | null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export type BatKyDangCauSoan = DangCauSoan<any>;
export type BatKyDangCauServer = DangCauServer<any, any, any, any>;
export type BatKyDangCauClient = DangCauClient<any, any>;
export type BatKyViDu = ViDuDangCau<any, any>;
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * Một câu GVĐM gửi sang (gói postMessage, xem features/nhan-gvdm). Chữ đã được làm sạch (bỏ thẻ HTML, cắt khoảng trắng).
 * Khuôn gốc ở kho GVĐM: src/core/utils/thiTrenMay.ts.
 */
export interface CauGvdm {
  type: string;
  question: string;
  answers?: { text: string; isCorrect: boolean }[];
  statements?: { text: string; isTrue: boolean }[];
  correctAnswer?: string;
  alternativeAnswers?: string[];
}

/** `src` = câu nguồn (phải qua sourceSchema), `lyDo` = đúng dạng này nhưng không chuyển được, null = không phải dạng này. */
export type KetQuaNhap = { src: object; canhBao?: string } | { lyDo: string } | null;

/** Một câu tách từ file Word: chữ đã bỏ nhãn "Câu 1.", "A." và dấu "*"; `danhDau` = phương án được tô/gạch chân ngay trong đề. */
export interface KhoiCauWord {
  so: number;
  de: string;
  pa: { nhan: string; chu: string; danhDau: boolean }[];
  /** Đáp án ghi ở bảng/dòng đáp án cuối đề (chữ thô sau "Câu 3:"), undefined nếu không thấy. */
  dapAn?: string;
  /** Điểm ghi ngay sau số câu ("Câu 2 (1 điểm):"). */
  diem?: number;
  /** Câu nằm dưới tiêu đề phần "Tự luận" (giay) hoặc "Thực hành" (may_tinh): học sinh làm ngoài phần mềm thi. */
  ngoaiMay?: 'giay' | 'may_tinh';
}

/** Phần import của một dạng câu (ARCHITECTURE 5.1). Chạy ở trang giáo viên nên không nhập server.ts. */
export interface DangCauNhap {
  id: string;
  version: number;
  /** Tên dạng câu hiện cho giáo viên khi xem trước câu nhận về. */
  ten: string;
  /** Điểm mặc định của một câu khi nhận từ nguồn ngoài (đề quy về thang 10 khi chấm). */
  diem: number;
  tuGvdm(c: CauGvdm): KetQuaNhap;
  /** Chuyển câu tách từ file Word; null = không phải dạng này. Thiếu đáp án thì vẫn trả câu, kèm `canhBao`. */
  tuWord(k: KhoiCauWord): KetQuaNhap;
  /**
   * Câu nguồn viết thành chữ cho giáo viên xem đề như văn bản: các dòng phương án/ý, mỗi dòng có thể kèm đáp án
   * để hiện ngay cuối dòng (vd. "Đúng"/"Sai"); `dapAn` là đáp án gọn của cả câu để gom ở cuối đề.
   * `cot`: cách xếp các dòng thành cột (grid-template-columns); không có thì mỗi dòng một hàng.
   * `ghiChu`: lời dặn cần hiện nổi bật (vd. "Làm trên giấy kiểm tra").
   */
  vanBan(src: unknown): { dong: { chu: string; dapAn?: string }[]; dapAn: string; cot?: string; ghiChu?: string };
}
