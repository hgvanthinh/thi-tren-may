import { z } from 'zod';
import type { DangCauServer } from '../_contract/types';
import { shared, answerSchema, type Pub, type Ans } from './shared';

const sourceSchema = z
  .object({ de: z.string().min(1), phuong_an: z.array(z.string().min(1)).min(2).max(6), dung: z.number().int().min(0) })
  .refine((s) => s.dung < s.phuong_an.length, 'dung ngoài phạm vi phương án');
type Src = z.infer<typeof sourceSchema>;
type Key = { dung: number };

export const server: DangCauServer<Src, Pub, Key, Ans> = {
  ...shared,
  sourceSchema,
  split: (src) => ({
    pub: { de: src.de, phuong_an: src.phuong_an.map((text, goc) => ({ goc, text })) },
    key: { dung: src.dung },
  }),
  grade: (ans, key) => {
    const p = answerSchema.safeParse(ans);
    return { tiLe: p.success && p.data.chon === key.dung ? 1 : 0 };
  },
};
