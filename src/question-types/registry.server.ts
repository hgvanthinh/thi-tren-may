// Sổ đăng ký phía máy chủ. Chỉ src/may-chu.ts, module chỉ chạy ở máy chủ và test được nhập.
import type { BatKyDangCauServer } from './_contract/types';
import { server as tracNghiem } from './trac-nghiem/server';
import { server as dungSai } from './dung-sai/server';
import { server as traLoiNgan } from './tra-loi-ngan/server';
import { server as tuLuan } from './tu-luan/server';

/** Dấu hiệu mã máy chủ: scripts/quet-goi.mjs làm hỏng build nếu thấy chuỗi này trong gói học sinh. */
export const DAU_HIEU_MAY_CHU = '__MAY_CHU__';

export const dangCauServer: Record<string, BatKyDangCauServer> = Object.fromEntries(
  [tracNghiem, dungSai, traLoiNgan, tuLuan].map((d) => [d.id, d]),
);

export function layDangCauServer(id: string, v: number): BatKyDangCauServer {
  const d = dangCauServer[id];
  if (!d || v > d.version || v < 1) throw new Error(`${DAU_HIEU_MAY_CHU} DANG_CAU_LA ${id}@${v}`);
  return d;
}
