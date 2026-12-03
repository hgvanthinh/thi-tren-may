import { z } from 'zod';
import { layDangCauServer } from '../../question-types/registry.server';
import { nguLieuSchema, banHocSinh } from '../../stimuli/schema';
import type { DapAnCau, DeHocSinh } from '../../dung-chung/de-thi-khuon';

const cauGoc = z.object({ id: z.string().regex(/^[a-z0-9_-]{1,20}$/i), type: z.string(), v: z.number().int().min(1), diem: z.number().positive().max(100) }).passthrough();
const deGoc = z.object({
  nhom: z.array(z.object({ ngu_lieu: nguLieuSchema.nullable(), cau: z.array(cauGoc).min(1) })).min(1),
});

export interface DeDongBang {
  ban_hs: DeHocSinh;
  ban_dap_an: Record<string, DapAnCau>;
  /** mã câu → dạng câu, để RPC kiểm gói lưu bài. */
  ds_cau: Record<string, string>;
  diem_toi_da: number;
  ma_bam: string;
}

export class LoiDe extends Error {}

/** Đóng băng đề: kiểm từng câu theo khuôn dạng câu, tách bản học sinh và bản đáp án. */
export async function dongBangDe(noiDung: unknown): Promise<DeDongBang> {
  const de = deGoc.safeParse(noiDung);
  if (!de.success) throw new LoiDe('DE_LOI:khuon');
  const ban_dap_an: Record<string, DapAnCau> = {};
  const ds_cau: Record<string, string> = {};
  let diem_toi_da = 0;
  const ban_hs: DeHocSinh = {
    nhom: de.data.nhom.map((n) => ({
      ngu_lieu: n.ngu_lieu ? banHocSinh(n.ngu_lieu) : null,
      cau: n.cau.map(({ id, type, v, diem, ...nguon }) => {
        if (ds_cau[id]) throw new LoiDe(`DE_LOI:${id}`);
        let dang;
        try {
          dang = layDangCauServer(type, v);
        } catch {
          throw new LoiDe(`DE_LOI:${id}`);
        }
        const src = dang.sourceSchema.safeParse(nguon);
        if (!src.success) throw new LoiDe(`DE_LOI:${id}`);
        const { pub, key } = dang.split(src.data);
        ban_dap_an[id] = { type, v, diem, key };
        ds_cau[id] = type;
        diem_toi_da += diem;
        return { id, type, v, diem, pub };
      }),
    })),
  };
  const ma_bam = await sha256(JSON.stringify(ban_hs));
  return { ban_hs, ban_dap_an, ds_cau, diem_toi_da, ma_bam };
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}
