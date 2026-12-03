import { z } from 'zod';
import type { DangCauShared } from '../_contract/types';
import { xaoTheoHat } from '../_contract/xao';

export const publicSchema = z.object({
  de: z.string().min(1),
  phuong_an: z.array(z.object({ goc: z.number().int().min(0), text: z.string() })).min(2).max(6),
});
export const answerSchema = z.object({ chon: z.number().int().min(0).max(5) }).strict();
export type Pub = z.infer<typeof publicSchema>;
export type Ans = z.infer<typeof answerSchema>;

export const shared: DangCauShared<Pub, Ans> = {
  id: 'trac-nghiem',
  version: 1,
  publicSchema,
  answerSchema,
  shuffle: (pub, seed) => ({ ...pub, phuong_an: xaoTheoHat(pub.phuong_an, seed) }),
};
