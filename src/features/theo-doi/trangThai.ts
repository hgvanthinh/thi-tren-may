// Bản tóm tắt phòng thi tính ngay trên máy giáo viên từ danh sách lớp + các bài làm của ca (không bộ đếm chung),
// rồi ra trạng thái hiển thị trên sơ đồ phòng.
import type { BaiLamDoc, CaThiDoc, TrangThaiBai } from '../../core/types/firestore';
import { AN_HAN_NOP_PHUT, MAT_KET_NOI_SAU_GIAY, ROI_BAO_DO_MAC_DINH, SO_LAN_SAI_MA } from '../../core/constants/hangSo';

export interface DongTomTat {
  hocSinhId: string;
  /** Số báo danh; em đã bị xoá khỏi lớp thì rỗng. */
  maHs: string;
  hoTen: string;
  baiId: string | null;
  trangThai: TrangThaiBai;
  soCau: number;
  roiManHinh: number;
  saiMa: number;
  matKetNoi: boolean;
  /** Bài bị chốt khi kết thúc ca, máy chưa gửi gói cuối và còn ân hạn. */
  choMayGui: boolean;
  /** Bài bị chốt, hết ân hạn mà máy không gửi: chấm bằng lần lưu gần nhất, không còn gì để chờ. */
  daChot: boolean;
  bienNhan: string | null;
  diem: number | null;
  diemToiDa: number | null;
  daCham: boolean;
}

export interface HienThiGhe {
  lop: 'wait' | 'doing' | 'done' | 'off' | 'sync' | 'pend';
  nhan: string;
  coTheMoKhoa: boolean;
}

/** Ghép danh sách lớp với bài làm của ca; học sinh chưa vào vẫn có một dòng "Chưa vào".
 *  Xếp theo số báo danh (= thứ tự danh sách lớp lúc dán vào; HS2 trước HS10), em đã bị xoá khỏi lớp xếp cuối theo tên.
 *  Em đã bị xoá khỏi lớp mà có bài trong ca vẫn có dòng (họ tên lấy từ bài làm), để bảng điểm ca cũ không mất bài. */
export function tomTat(hocSinh: { id: string; hoTen: string; maHs: string }[], bai: (BaiLamDoc & { id: string })[], bayGio: number): DongTomTat[] {
  const theoHs = new Map(bai.map((b) => [b.hsId, b]));
  const conTrongLop = new Set(hocSinh.map((h) => h.id));
  const daXoa = bai.filter((b) => !conTrongLop.has(b.hsId)).map((b) => ({ id: b.hsId, hoTen: b.hoTen, maHs: '' }));
  return [...hocSinh, ...daXoa]
    .map((h) => {
      const b = theoHs.get(h.id);
      const daCham = !!b && b.chamLuc !== null;
      const conAnHan = !!b && bayGio <= b.hanNop + AN_HAN_NOP_PHUT * 60_000;
      return {
        hocSinhId: h.id,
        maHs: h.maHs,
        hoTen: h.hoTen,
        baiId: b?.id ?? null,
        trangThai: b?.trangThai ?? 'chua_vao',
        soCau: b ? Object.keys(b.baiLam ?? {}).length : 0,
        roiManHinh: b?.roiManHinh ?? 0,
        saiMa: b?.saiMa ?? 0,
        matKetNoi: !!b && b.trangThai === 'dang_lam' && (b.lanCuoi ?? 0) < bayGio - MAT_KET_NOI_SAU_GIAY * 1000,
        choMayGui: !!b?.chotBoiGv && conAnHan,
        daChot: !!b?.chotBoiGv && !conAnHan,
        bienNhan: b?.bienNhan ?? null,
        diem: daCham ? b.diem : null,
        diemToiDa: daCham ? b.diemToiDa : null,
        daCham,
      };
    })
    .sort((a, b) => (!a.maHs !== !b.maHs ? (a.maHs ? -1 : 1) : a.maHs.localeCompare(b.maHs, 'vi', { numeric: true }) || a.hoTen.localeCompare(b.hoTen, 'vi')));
}

/** Ca đã đóng mà còn bài đã vào chưa được chốt (kết thúc ca hỏng giữa chừng): cần chốt lại. */
export function baiConDo(ca: Pick<CaThiDoc, 'trangThai'>, bai: Pick<BaiLamDoc, 'trangThai' | 'vaoLuc'>[]): number {
  return ca.trangThai === 'ket_thuc' ? bai.filter((b) => b.vaoLuc !== null && b.trangThai !== 'da_nop').length : 0;
}

export function trangThaiGhe(d: DongTomTat, soCau: number): HienThiGhe {
  if (d.trangThai === 'khoa') return { lop: 'pend', nhan: d.saiMa >= SO_LAN_SAI_MA ? `Khoá: sai mã ${SO_LAN_SAI_MA} lần` : `Khoá: rời màn hình ${d.roiManHinh} lần`, coTheMoKhoa: true };
  if (d.trangThai === 'da_nop') {
    if (d.choMayGui) return { lop: 'sync', nhan: 'Chờ máy gửi bài', coTheMoKhoa: false };
    return { lop: 'done', nhan: d.daChot ? 'Đã chốt' : 'Đã nộp', coTheMoKhoa: false };
  }
  if (d.trangThai === 'dang_lam') {
    if (d.matKetNoi) return { lop: 'off', nhan: 'Mất kết nối', coTheMoKhoa: false };
    return { lop: 'doing', nhan: `Đang làm ${d.soCau}/${soCau}`, coTheMoKhoa: false };
  }
  return { lop: 'wait', nhan: d.saiMa > 0 ? `Chưa vào · sai mã ${d.saiMa}` : 'Chưa vào', coTheMoKhoa: false };
}

export function demTheoLop(ds: DongTomTat[], soCau: number) {
  const dem = { doing: 0, done: 0, wait: 0, pend: 0, off: 0, sync: 0, roi: 0 };
  for (const d of ds) {
    dem[trangThaiGhe(d, soCau).lop]++;
    if (d.roiManHinh > 0) dem.roi++;
  }
  return dem;
}

/** Rời màn hình đủ nhiều để báo đỏ: đến ngưỡng "khoá sau" của ca; ca không khoá thì ROI_BAO_DO_MAC_DINH. */
export function roiNhieu(roiManHinh: number, khoaSau: number | undefined): boolean {
  return roiManHinh >= (khoaSau || ROI_BAO_DO_MAC_DINH);
}
