// Sổ đăng ký phía trình duyệt: chỉ nhập shared + client của từng dạng.
import type { BatKyDangCauClient } from './_contract/types';
import { client as tracNghiem } from './trac-nghiem/client';
import { client as dungSai } from './dung-sai/client';
import { client as traLoiNgan } from './tra-loi-ngan/client';
import { client as tuLuan } from './tu-luan/client';

export const dangCauClient: Record<string, BatKyDangCauClient> = Object.fromEntries(
  [tracNghiem, dungSai, traLoiNgan, tuLuan].map((d) => [d.id, d]),
);

export function layDangCauClient(id: string): BatKyDangCauClient | undefined {
  return dangCauClient[id];
}
