import { z } from 'zod';
import type { DangCauShared } from '../_contract/types';

export const publicSchema = z.object({
  de: z.string().min(1),
  y: z.array(z.object({ goc: z.number().int().min(0).max(3), text: z.string() })).length(4),
});
export const answerSchema = z.object({ chon: z.array(z.boolean().nullable()).length(4) }).strict();
export type Pub = z.infer<typeof publicSchema>;
export type Ans = z.infer<typeof answerSchema>;

export const shared: DangCauShared<Pub, Ans> = {
  id: 'dung-sai',
  version: 1,
  publicSchema,
  answerSchema,
  // Giữ thứ tự a–d như đề giấy: không xáo ý.
  shuffle: (pub) => pub,
};
