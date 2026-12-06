// Xuất bảng điểm ra Excel ngay trên máy giáo viên: một ca → .xlsx, cả lớp → .zip gồm mỗi ca một .xlsx.
import type { BaiLamDoc, CaThiDoc } from '../../core/types/firestore';
import { dsBaiLam, dsCaCuaLop } from '../ca-thi';
import { dsHocSinh } from '../lop-hoc';
import { bangDiem, RONG_COT, tenTepCa, tenTepHopLe } from './bangDiem';
import { taoXlsx, taoZip } from './xlsx';

type HsXuat = { id: string; maHs: string; hoTen: string };

function taiVe(ten: string, duLieu: Uint8Array, kieu: string) {
  const url = URL.createObjectURL(new Blob([duLieu as BlobPart], { type: kieu }));
  const a = document.createElement('a');
  a.href = url;
  a.download = ten;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const tepCa = (ca: CaThiDoc, hs: HsXuat[], bai: (BaiLamDoc & { id: string })[]) => ({
  ten: tenTepCa(ca),
  duLieu: taoXlsx('Bảng điểm', bangDiem(hs, bai), RONG_COT),
});

/** Tải bảng điểm một ca (dữ liệu trang Kết quả đã có sẵn). */
export function taiBangDiemCa(ca: CaThiDoc, hs: HsXuat[], bai: (BaiLamDoc & { id: string })[]) {
  const t = tepCa(ca, hs, bai);
  taiVe(t.ten, t.duLieu, XLSX);
}

/** Tải .zip bảng điểm mọi ca của lớp. Trả số ca (0 thì không tải gì). */
export async function taiBangDiemLop(gvId: string, lop: { id: string; ten: string; namHoc: string }): Promise<number> {
  const [dsCa, hs] = await Promise.all([dsCaCuaLop(gvId, lop.id), dsHocSinh(gvId, lop.id)]);
  if (!dsCa.length) return 0;
  const tep = [];
  for (const ca of dsCa) tep.push(tepCa(ca, hs, await dsBaiLam(gvId, ca.id)));
  taiVe(tenTepHopLe(`Bảng điểm ${lop.ten} ${lop.namHoc}`) + '.zip', taoZip(tep), 'application/zip');
  return dsCa.length;
}
