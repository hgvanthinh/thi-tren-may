// Từ một dòng tom_tat_ca ra trạng thái hiển thị trên sơ đồ phòng (lớp CSS theo bản mẫu).
export interface DongTomTat {
  hoc_sinh_id: string;
  ho_ten: string;
  bai_id: string | null;
  trang_thai: 'chua_vao' | 'dang_lam' | 'khoa' | 'da_nop';
  so_cau: number;
  roi_man_hinh: number;
  sai_ma: number;
  mat_ket_noi: boolean | null;
  cho_may_gui: boolean;
  bien_nhan: string | null;
  diem: number | null;
  diem_toi_da: number | null;
  da_cham: boolean;
}

export interface HienThiGhe {
  lop: 'wait' | 'doing' | 'done' | 'off' | 'sync' | 'pend';
  nhan: string;
  coTheMoKhoa: boolean;
}

export function trangThaiGhe(d: DongTomTat, soCau: number): HienThiGhe {
  if (d.trang_thai === 'khoa') return { lop: 'pend', nhan: d.sai_ma >= 5 ? 'Khoá: sai mã 5 lần' : `Khoá: rời màn hình ${d.roi_man_hinh} lần`, coTheMoKhoa: true };
  if (d.trang_thai === 'da_nop') return d.cho_may_gui ? { lop: 'sync', nhan: 'Chờ máy gửi bài', coTheMoKhoa: false } : { lop: 'done', nhan: 'Đã nộp', coTheMoKhoa: false };
  if (d.trang_thai === 'dang_lam') {
    if (d.mat_ket_noi) return { lop: 'off', nhan: 'Mất kết nối', coTheMoKhoa: false };
    return { lop: 'doing', nhan: `Đang làm ${d.so_cau}/${soCau}`, coTheMoKhoa: false };
  }
  return { lop: 'wait', nhan: d.sai_ma > 0 ? `Chưa vào · sai mã ${d.sai_ma}` : 'Chưa vào', coTheMoKhoa: false };
}

export function demTheoLop(ds: DongTomTat[], soCau: number) {
  const dem = { doing: 0, done: 0, wait: 0, pend: 0, off: 0, sync: 0, roi: 0 };
  for (const d of ds) {
    dem[trangThaiGhe(d, soCau).lop]++;
    if (d.roi_man_hinh > 0) dem.roi++;
  }
  return dem;
}
