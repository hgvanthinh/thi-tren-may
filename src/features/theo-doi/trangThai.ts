// Bản tóm tắt phòng thi tính ngay trên máy giáo viên từ danh sách lớp + các bài làm của ca (không bộ đếm chung),
// rồi ra trạng thái hiển thị trên sơ đồ phòng.
import type { BaiLamDoc, TrangThaiBai } from '../../core/types/firestore';
import { MAT_KET_NOI_SAU_GIAY, SO_LAN_SAI_MA } from '../../core/constants/hangSo';

export interface DongTomTat {
  hocSinhId: string;
  hoTen: string;
  baiId: string | null;
  trangThai: TrangThaiBai;
  soCau: number;
  roiManHinh: number;
  saiMa: number;
  matKetNoi: boolean;
  choMayGui: boolean;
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

/** Ghép danh sách lớp với bài làm của ca; học sinh chưa vào vẫn có một dòng "Chưa vào". */
export function tomTat(hocSinh: { id: string; hoTen: string }[], bai: (BaiLamDoc & { id: string })[], bayGio: number): DongTomTat[] {
  const theoHs = new Map(bai.map((b) => [b.hsId, b]));
  return hocSinh
    .map((h) => {
      const b = theoHs.get(h.id);
      const daCham = !!b && b.chamLuc !== null;
      return {
        hocSinhId: h.id,
        hoTen: h.hoTen,
        baiId: b?.id ?? null,
        trangThai: b?.trangThai ?? 'chua_vao',
        soCau: b ? Object.keys(b.baiLam ?? {}).length : 0,
        roiManHinh: b?.roiManHinh ?? 0,
        saiMa: b?.saiMa ?? 0,
        matKetNoi: !!b && b.trangThai === 'dang_lam' && (b.lanCuoi ?? 0) < bayGio - MAT_KET_NOI_SAU_GIAY * 1000,
        choMayGui: !!b?.chotBoiGv,
        bienNhan: b?.bienNhan ?? null,
        diem: daCham ? b.diem : null,
        diemToiDa: daCham ? b.diemToiDa : null,
        daCham,
      };
    })
    .sort((a, b) => a.hoTen.localeCompare(b.hoTen, 'vi'));
}

export function trangThaiGhe(d: DongTomTat, soCau: number): HienThiGhe {
  if (d.trangThai === 'khoa') return { lop: 'pend', nhan: d.saiMa >= SO_LAN_SAI_MA ? `Khoá: sai mã ${SO_LAN_SAI_MA} lần` : `Khoá: rời màn hình ${d.roiManHinh} lần`, coTheMoKhoa: true };
  if (d.trangThai === 'da_nop') return d.choMayGui ? { lop: 'sync', nhan: 'Chờ máy gửi bài', coTheMoKhoa: false } : { lop: 'done', nhan: 'Đã nộp', coTheMoKhoa: false };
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
