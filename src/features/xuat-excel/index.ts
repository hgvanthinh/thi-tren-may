// Xuất bảng điểm ra Excel ngay trên máy giáo viên: một ca → .xlsx, cả lớp → .zip gồm mỗi ca một .xlsx.
import type { BaiLamDoc, CaThiDoc } from '../../core/types/firestore';
import { dsBaiLam, dsCaCuaLop } from '../ca-thi';
import { dsHocSinh } from '../lop-hoc';
import { bangDiem, bangMauLop, bangSbd, RONG_COT, RONG_COT_MAU, RONG_COT_SBD, tenTepCa, tenTepHopLe } from './bangDiem';
import { taoXlsx, taoZip } from './xlsx';

export { docXlsx } from './docXlsx';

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
  duLieu: taoXlsx('Bảng điểm', bangDiem(hs, bai, ca.diemNgoaiMay ?? 0), RONG_COT),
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

/** Tải .xlsx danh sách số báo danh của lớp (dữ liệu hộp "Số báo danh" đã có sẵn). */
export function taiDanhSachSbd(lop: { ten: string; namHoc: string }, hs: { maHs: string; hoTen: string }[]) {
  const tieuDe = ['DANH SÁCH HỌC SINH THAM GIA THI', `Lớp ${lop.ten} - Năm học ${lop.namHoc}`];
  taiVe(tenTepHopLe(`Số báo danh ${lop.ten} ${lop.namHoc}`) + '.xlsx', taoXlsx('Số báo danh', bangSbd(hs), RONG_COT_SBD, { tieuDe, khung: true }), XLSX);
}

/** Tải file mẫu danh sách lớp (STT, Số báo danh, Họ và tên) để điền rồi chọn lại khi tạo lớp. */
export function taiMauLop() {
  const tieuDe = ['DANH SÁCH HỌC SINH', 'Số báo danh để trống thì tự đánh theo tiền tố'];
  taiVe('Mẫu danh sách lớp.xlsx', taoXlsx('Danh sách lớp', bangMauLop(), RONG_COT_MAU, { tieuDe, khung: true }), XLSX);
}
