// Hợp đồng gọi Cloud Functions (callable): dữ liệu gửi lên và trả về. Dùng chung hai phía.
// Lỗi nghiệp vụ trả về dạng HttpsError có `message` là mã ngắn (xem core/utils/loi.ts) và `details` nếu cần.
import type { DeHocSinh, TraLoiCau } from './deThi';
import type { CaiDatCa, TrangThaiBai } from './firestore';

export const HAM = {
  vaoPhong: 'vaoPhong',
  luuBai: 'luuBai',
  nopBai: 'nopBai',
  moCa: 'moCa',
  moKhoa: 'moKhoa',
  ketThucCa: 'ketThucCa',
  themDapAn: 'themDapAn',
  chamCa: 'chamCa',
  xoaLop: 'xoaLop',
  dongYDieuKhoan: 'dongYDieuKhoan',
} as const;

// ---- Học sinh (không đăng nhập; lưu và nộp cần vé) ----

/** Bước 0: có mã phòng (từ link hoặc gõ tay) → lớp nào, bài thi nào, ca bắt đầu lúc nào. */
export interface VaoPhongTinVao {
  buoc: 'phong';
  maPhong: string;
}
export interface ThongTinPhong {
  tenLop: string;
  tenDe: string;
  batDau: number;
  thoiLuongPhut: number;
}

/** Bước 1: nhập số báo danh, máy chủ trả đúng một họ tên để học sinh xác nhận. */
export interface VaoSbdVao {
  buoc: 'sbd';
  maPhong: string;
  sbd: string;
}
export interface KetQuaSbd {
  tenCa: string;
  thoiLuongPhut: number;
  hoTen: string;
  dangThi: boolean;
}

export interface VaoPhongVao {
  buoc: 'vao';
  maPhong: string;
  sbd: string;
  may: string;
  /** Mã băm đề máy đang giữ: trùng thì máy chủ không gửi lại đề. */
  maBam?: string;
}
export interface KetQuaVao {
  ve: string;
  baiId: string;
  hanNop: number;
  gioMayChu: number;
  hatGiong: number;
  maBam: string;
  /** Bản học sinh của đề (không đáp án); bỏ trống nếu máy đã có đúng bản này. */
  de?: DeHocSinh;
  baiLam: Record<string, TraLoiCau>;
  rev: number;
  caiDat: CaiDatCa;
  hoTen: string;
  maPhong: string;
}

export interface SuViecGui {
  loai: 'roi_man_hinh' | 'mat_mang' | 'co_mang';
  luc: string;
  rev: number;
}
export interface LuuBaiVao {
  ve: string;
  rev: number;
  doi: Record<string, TraLoiCau>;
  suViec: SuViecGui[];
}
export interface KetQuaLuu {
  gioMayChu: number;
  hanNop: number;
  choGiay: number;
  trangThai: TrangThaiBai;
  revMayChu: number;
}

export interface NopBaiVao {
  ve: string;
  rev: number;
  doi: Record<string, TraLoiCau>;
  /** Sự việc chưa kịp lưu (vd. rời màn hình ngay trước khi nộp). Máy cũ không gửi. */
  suViec?: SuViecGui[];
}
export interface BienNhan {
  bienNhan: string;
  soCauDaLam: number;
  nopLuc: number;
  gioMayChu?: number;
  diem?: number;
  diemToiDa?: number;
}

// ---- Giáo viên (đăng nhập; App Check khi bật) ----

export interface MoCaVao {
  deId: string;
  lopId: string;
  thoiLuongPhut: number;
  /** Vào muộn trong bấy nhiêu phút đầu vẫn đủ giờ (giờ tính riêng từng em). Máy cũ không gửi: 0. */
  vaoMuonPhut: number;
  khoaSau: number;
  soLanNghe: number;
  choXemDiem: boolean;
}
export interface MoCaRa {
  caId: string;
  maPhong: string;
  hanNop: number;
}

export interface MoKhoaVao {
  baiId: string;
  doiMay: boolean;
}
export interface KetThucCaVao {
  caId: string;
}
export interface ThemDapAnVao {
  caId: string;
  cauId: string;
  dapAn: string;
}
export interface ChamCaVao {
  caId: string;
}

export interface XoaLopVao {
  lopId: string;
}
/** Giáo viên đồng ý điều khoản: gửi đúng phiên bản đang hiện trên màn (PHIEN_BAN_DIEU_KHOAN). */
export interface DongYVao {
  phienBan: number;
}
export interface XoaLopRa {
  soCa: number;
  soBai: number;
}
