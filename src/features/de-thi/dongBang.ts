import { z } from 'zod';
import { layDangCauServer } from '../../question-types/registry.server';
import { nguLieuSchema, banHocSinh } from '../../stimuli/schema';
import type { DapAnCau, DeHocSinh } from '../../core/types/deThi';

const cauGoc = z.object({ id: z.string().regex(/^[a-z0-9_-]{1,20}$/i), type: z.string(), v: z.number().int().min(1), diem: z.number().positive().max(100) }).passthrough();
const deGoc = z.object({
  nhom: z.array(z.object({ ngu_lieu: nguLieuSchema.nullable(), cau: z.array(cauGoc).min(1) })).min(1),
});

export interface DeDongBang {
  ban_hs: DeHocSinh;
  ban_dap_an: Record<string, DapAnCau>;
  /** mã câu → dạng câu, để RPC kiểm gói lưu bài. */
  ds_cau: Record<string, string>;
  /** Điểm máy chấm (không gồm câu làm ngoài máy). */
  diem_toi_da: number;
  /** Tổng điểm câu tự luận/thực hành làm ngoài phần mềm thi: giáo viên chấm tay. */
  diem_ngoai_may: number;
  ma_bam: string;
}

export class LoiDe extends Error {}

/** Đóng băng đề: kiểm từng câu theo khuôn dạng câu, tách bản học sinh và bản đáp án. */
export async function dongBangDe(noiDung: unknown): Promise<DeDongBang> {
  const de = deGoc.safeParse(noiDung);
  if (!de.success) throw new LoiDe('DE_LOI:khuon');
  const ban_dap_an: Record<string, DapAnCau> = {};
  const ds_cau: Record<string, string> = {};
  const daCo = new Set<string>();
  let diem_toi_da = 0;
  let diem_ngoai_may = 0;
  const ban_hs: DeHocSinh = {
    nhom: de.data.nhom.map((n) => ({
      ngu_lieu: n.ngu_lieu ? banHocSinh(n.ngu_lieu) : null,
      cau: n.cau.map(({ id, type, v, diem, ...nguon }) => {
        if (daCo.has(id)) throw new LoiDe(`DE_LOI:${id}`);
        daCo.add(id);
        let dang;
        try {
          dang = layDangCauServer(type, v);
        } catch {
          throw new LoiDe(`DE_LOI:${id}`);
        }
        const src = dang.sourceSchema.safeParse(nguon);
        if (!src.success) throw new LoiDe(`DE_LOI:${id}`);
        const { pub, key } = dang.split(src.data);
        // Câu làm ngoài máy: học sinh chỉ đọc đề, không có đáp án, không tính vào điểm máy chấm.
        if (dang.ngoaiMay) {
          diem_ngoai_may += diem;
          return { id, type, v, diem, pub };
        }
        ban_dap_an[id] = { type, v, diem, key };
        ds_cau[id] = type;
        diem_toi_da += diem;
        return { id, type, v, diem, pub };
      }),
    })),
  };
  if (!Object.keys(ds_cau).length) throw new LoiDe('DE_LOI:khong_cau_may');
  const ma_bam = await sha256(JSON.stringify(ban_hs));
  return { ban_hs, ban_dap_an, ds_cau, diem_toi_da, diem_ngoai_may, ma_bam };
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}
