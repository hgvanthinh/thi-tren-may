// Câu tự luận / thực hành: học sinh làm ngoài phần mềm thi (trên giấy kiểm tra hoặc trên máy tính bằng phần mềm khác).
// Không có ô trả lời, không vào bản đáp án, không tính vào điểm máy chấm (cờ `ngoaiMay`): giáo viên chấm tay rồi cộng.
import { z } from 'zod';
import type { DangCauShared } from '../_contract/types';

export const NOI_LAM = ['giay', 'may_tinh'] as const;
export type NoiLam = (typeof NOI_LAM)[number];

/** Ghi chú hiện nổi bật ở mọi nơi có câu này (soạn đề, xem đề, màn hình thi). */
export const GHI_CHU: Record<NoiLam, { ngan: string; dai: string }> = {
  giay: { ngan: 'Làm trên giấy kiểm tra', dai: 'Câu này làm trên giấy kiểm tra, không làm trên phần mềm thi.' },
  may_tinh: {
    ngan: 'Làm trên máy tính, ngoài phần mềm thi',
    dai: 'Câu này làm trên máy tính bằng phần mềm khác (Word, PowerPoint…), sau khi đã nộp bài trên phần mềm thi.',
  },
};

export const publicSchema = z.object({ de: z.string().min(1), noi_lam: z.enum(NOI_LAM) });
/** Không nhận câu trả lời nào: học sinh không trả lời câu này trên phần mềm thi. */
export const answerSchema = z.never();
export type Pub = z.infer<typeof publicSchema>;
/** Không có câu trả lời (answerSchema từ chối mọi giá trị). */
export type Ans = undefined;

export const shared: DangCauShared<Pub, Ans> = {
  id: 'tu-luan',
  version: 1,
  ngoaiMay: true,
  publicSchema,
  answerSchema,
  shuffle: (pub) => pub,
};
