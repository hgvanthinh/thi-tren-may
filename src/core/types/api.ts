// Hợp đồng gọi Cloud Functions (callable): dữ liệu gửi lên và trả về. Dùng chung hai phía.
// Lỗi nghiệp vụ trả về dạng HttpsError có `message` là mã ngắn (xem core/utils/loi.ts) và `details` nếu cần.
import type { DeHocSinh, TraLoiCau } from './deThi';
import type { CaiDatCa, TrangThaiBai } from './firestore';

export const HAM = {
  vaoPhong: 'vaoPhong',
  luuBai: 'luuBai',
  nopBai: 'nopBai',
  dangNhapGvdm: 'dangNhapGvdm',
  moCa: 'moCa',
  moKhoa: 'moKhoa',
  ketThucCa: 'ketThucCa',
  themDapAn: 'themDapAn',
  chamCa: 'chamCa',
} as const;

// ---- Học sinh (không đăng nhập; lưu và nộp cần vé) ----

export interface VaoDsVao {
  buoc: 'ds';
  maPhong: string;
}
export interface DanhSachPhong {
  tenCa: string;
  thoiLuongPhut: number;
  hocSinh: { id: string; hoTen: string; dangThi: boolean }[];
}

export interface VaoPhongVao {
  buoc: 'vao';
  maPhong: string;
  hocSinh: string;
  maCaNhan: string;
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

export interface DangNhapGvdmVao {
  idToken: string;
}
export interface DangNhapGvdmRa {
  token: string;
  ten: string;
}

export interface MoCaVao {
  deId: string;
  lopId: string;
  thoiLuongPhut: number;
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
