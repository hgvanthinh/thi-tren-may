import { layDangCauServer } from '../../question-types/registry.server';
import type { DapAnCau, TraLoiCau } from '../../dung-chung/de-thi-khuon';
import { quyThang10 } from '../../dung-chung/diem';

export interface KetQuaBai {
  diem: number;
  diem_toi_da: number;
  diem_10: number;
  chi_tiet: Record<string, { tiLe: number; diem: number }>;
}

/** Chấm một bài theo bản đáp án đã đóng băng; câu sai dạng/sai khuôn được 0. Chấm theo `v` trong đề. */
export function chamBai(baiLam: Record<string, TraLoiCau> | null, dapAn: Record<string, DapAnCau>, chapNhan: Record<string, string[]> = {}): KetQuaBai {
  let diem = 0;
  let diem_toi_da = 0;
  const chi_tiet: KetQuaBai['chi_tiet'] = {};
  for (const [id, k] of Object.entries(dapAn)) {
    diem_toi_da += k.diem;
    const tl = baiLam?.[id];
    const dang = layDangCauServer(k.type, k.v);
    const tiLe = tl && tl.type === k.type ? dang.grade(tl.a, k.key, chapNhan[id] ?? [], k.v).tiLe : 0;
    const d = Math.round(tiLe * k.diem * 100) / 100;
    chi_tiet[id] = { tiLe, diem: d };
    diem += d;
  }
  diem = Math.round(diem * 100) / 100;
  return { diem, diem_toi_da, diem_10: quyThang10(diem, diem_toi_da), chi_tiet };
}
