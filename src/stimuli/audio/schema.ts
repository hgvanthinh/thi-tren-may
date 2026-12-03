import { z } from 'zod';

/** `ban_ghi` (lời thoại) chỉ ở đề gốc, bị bỏ khi đóng băng. */
export const schema = z.object({ loai: z.literal('audio'), url: z.string().url(), ban_ghi: z.string().optional() });
export type NguLieuNghe = z.infer<typeof schema>;
