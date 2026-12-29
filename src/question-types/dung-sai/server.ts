import { z } from 'zod';
import type { DangCauServer } from '../_contract/types';
import { shared, answerSchema, type Pub, type Ans } from './shared';

const sourceSchema = z.object({
  de: z.string().min(1),
  y: z.array(z.string().min(1)).length(4),
  dung: z.array(z.boolean()).length(4),
  /** true: mỗi ý đúng được 1/4 điểm câu; không có: chấm theo bậc. */
  deu: z.boolean().optional(),
});
type Src = z.infer<typeof sourceSchema>;
type Key = { dung: boolean[]; deu?: true };

/** Bậc điểm theo số ý đúng 0..4 (FR-001). */
export const BAC_DIEM = [0, 0.1, 0.25, 0.5, 1] as const;

export const server: DangCauServer<Src, Pub, Key, Ans> = {
  ...shared,
  sourceSchema,
  split: (src) => ({
    pub: { de: src.de, y: src.y.map((text, goc) => ({ goc, text })) },
    key: { dung: src.dung, ...(src.deu && { deu: true as const }) },
  }),
  grade: (ans, key) => {
    const p = answerSchema.safeParse(ans);
    if (!p.success) return { tiLe: 0 };
    const dung = p.data.chon.map((c, i) => c === key.dung[i]);
    const so = dung.filter(Boolean).length;
    return { tiLe: key.deu ? so / 4 : BAC_DIEM[so], chiTiet: dung };
  },
};
