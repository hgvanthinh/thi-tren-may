import { z } from 'zod';

export const schema = z.object({ loai: z.literal('passage'), text: z.string().min(1) });
export type NguLieuDoc = z.infer<typeof schema>;
