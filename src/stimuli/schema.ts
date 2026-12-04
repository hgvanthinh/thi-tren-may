// Khuôn ngữ liệu dùng chung hai phía (không kéo React vào mã máy chủ).
import { z } from 'zod';
import { schema as passage } from './passage/schema';
import { schema as audio } from './audio/schema';

export const nguLieuSchema = z.discriminatedUnion('loai', [passage, audio]);
export type NguLieu = z.infer<typeof nguLieuSchema>;

/** Bản học sinh của ngữ liệu: bỏ lời thoại file nghe. */
export function banHocSinh(nl: NguLieu): NguLieu {
  if (nl.loai === 'audio') return { loai: 'audio', url: nl.url };
  return nl;
}
