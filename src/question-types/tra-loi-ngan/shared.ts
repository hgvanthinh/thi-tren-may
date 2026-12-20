import { z } from 'zod';
import type { DangCauShared } from '../_contract/types';
import { DO_DAI_TRA_LOI_NGAN } from '../../core/constants/hangSo';

export const publicSchema = z.object({ de: z.string().min(1) });
export const answerSchema = z.object({ viet: z.string().max(DO_DAI_TRA_LOI_NGAN) }).strict();
export type Pub = z.infer<typeof publicSchema>;
export type Ans = z.infer<typeof answerSchema>;

/** Chuẩn hoá trước khi so: NFC, nháy cong → thẳng, gộp khoảng trắng, chữ thường, bỏ dấu câu cuối (giữ lại nếu cả câu chỉ có dấu câu). */
export function chuanHoa(s: string): string {
  const t = s.normalize('NFC').replace(/[\u2018\u2019\u02bc`]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
  return t.replace(/[\s.,;:!?…]+$/u, '') || t;
}

export const shared: DangCauShared<Pub, Ans> = {
  id: 'tra-loi-ngan',
  version: 1,
  publicSchema,
  answerSchema,
  shuffle: (pub) => pub,
};
