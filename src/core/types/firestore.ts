// Tên bộ sưu tập và khuôn tài liệu Firestore, dùng chung cho Cloud Functions và trang giáo viên.
// Luật đọc/ghi ở firestore.rules (đổi tên ở đây thì sửa cả ở đó; tests/firebase/luat.test.ts kiểm).
import type { DeHocSinh, DapAnCau, TraLoiCau } from './deThi';

export const BST = {
  /** giaoVien/{uid}: giáo viên tự ghi lớp, học sinh, đề của mình trong các bộ con. */
  giaoVien: 'giaoVien',
  lop: 'lop',
  hocSinh: 'hocSinh',
  de: 'de',
  /** Chỉ hàm máy chủ ghi. Giáo viên chủ ca được đọc. */
  caThi: 'caThi',
  baiLam: 'baiLam',
  suKien: 'suKien',
  deDongBang: 'deDongBang',
  /** Không ai ngoài hàm máy chủ được đọc hay ghi. */
  dapAn: 'dapAn',
  phong: 'phong',
  /** giaoVien/{uid}/lichSuDongY: mỗi lần đồng ý điều khoản một tài liệu (bằng chứng). Chỉ hàm ghi, không luật nào mở. */
  lichSuDongY: 'lichSuDongY',
} as const;

/** giaoVien/{uid}. Trường dongY chỉ hàm dongYDieuKhoan ghi (giờ máy chủ); giáo viên chỉ đọc. */
export interface GiaoVienDoc {
  truong?: string;
  dongY?: { phienBan: number; luc: number };
}

export type TrangThaiBai = 'chua_vao' | 'dang_lam' | 'khoa' | 'da_nop';

export interface CaiDatCa {
  /** Khoá bài sau bấy nhiêu lần rời màn hình; 0 = chỉ cảnh báo. */
  khoaSau: number;
  soLanNghe: number;
  choXemDiem: boolean;
}

/** Học sinh: đúng 4 trường dữ liệu (constitution IV): mã HS (dùng làm số báo danh, duy nhất trong lớp), họ tên, lớp (là bộ cha), mã cá nhân.
 *  Số báo danh dạng tiền tố 2–4 ký tự + 3 chữ số (HS001); lớp cũ có thể là 01, 02…
 *  maCaNhan không còn dùng để vào thi; giữ để không đổi khuôn dữ liệu và luật Firestore. */
export interface HocSinhDoc {
  maHs: string;
  hoTen: string;
  maCaNhan: string;
}

/** caThi/{caId}. Thời điểm lưu dạng mili giây (giờ máy chủ). */
export interface CaThiDoc {
  gvId: string;
  deId: string;
  lopId: string;
  snapId: string;
  ten: string;
  /** Tên đề và tên lớp lúc mở ca, hiện ở trang vào phòng. Ca mở trước khi có hai trường này thì không có. */
  tenDe?: string;
  tenLop?: string;
  maPhong: string;
  /** PIN ca của các ca cũ. Không còn dùng: học sinh vào bằng mã phòng + số báo danh; ca mới không ghi trường này. */
  pinCa?: string;
  batDau: number;
  thoiLuongPhut: number;
  /** Học sinh vào trong bấy nhiêu phút đầu vẫn đủ thời lượng (giờ tính riêng từ lúc em vào). Ca cũ không có: 0. */
  vaoMuonPhut?: number;
  /** Hạn cuối của cả ca = batDau + thoiLuongPhut + vaoMuonPhut. Hạn của từng em nằm ở bài làm. */
  hanNop: number;
  caiDat: CaiDatCa;
  trangThai: 'mo' | 'ket_thuc';
  soCau: number;
  diemToiDa: number;
  /** Điểm câu tự luận/thực hành làm ngoài phần mềm thi (giáo viên chấm tay). Ca mở trước khi có trường này: không có. */
  diemNgoaiMay?: number;
  /** Mã câu → cách viết được chấp nhận thêm (câu trả lời ngắn). */
  chapNhan: Record<string, string[]>;
  taoLuc: number;
}

/** baiLam/{caId}_{hsId}: một học sinh trong một ca. Mã tài liệu ghép nên mỗi (ca, học sinh) chỉ có một bài. */
export interface BaiLamDoc {
  caId: string;
  gvId: string;
  hsId: string;
  hoTen: string;
  snapId: string;
  may: string | null;
  /** Đời vé: tăng khi giáo viên cho đổi máy, mọi vé cũ hết dùng được. */
  theVe: number;
  hatGiong: number;
  baiLam: Record<string, TraLoiCau>;
  rev: number;
  trangThai: TrangThaiBai;
  saiMa: number;
  roiManHinh: number;
  /** rev lớn nhất của sự việc đã đếm: gói sau gửi lại sự việc cũ thì không đếm lần hai. */
  suViecRev: number;
  vaoLuc: number | null;
  lanCuoi: number | null;
  nopLuc: number | null;
  bienNhan: string | null;
  /** Bài bị chốt khi giáo viên kết thúc ca; máy gửi gói cuối muộn (trong ân hạn) thì bỏ cờ. */
  chotBoiGv: boolean;
  /** Hạn của riêng em này: lúc vào lần đầu + thời lượng, không quá hạn ca. Chưa vào: bằng hạn ca.
   *  Giữ ở bài để mỗi lệnh lưu không phải đọc thêm tài liệu ca. */
  hanNop: number;
  khoaSau: number;
  diem: number | null;
  diemToiDa: number | null;
  chiTiet: Record<string, { tiLe: number; diem: number }> | null;
  chamLuc: number | null;
}

export type LoaiSuKien = 'roi_man_hinh' | 'mat_mang' | 'co_mang' | 'sai_ma' | 'may_khac' | 'khoa' | 'mo_khoa' | 'ket_thuc_ca';
export interface SuKienDoc {
  caId: string;
  gvId: string;
  loai: LoaiSuKien;
  duLieu: Record<string, unknown>;
  luc: number;
}

/** deDongBang/{snapId}: bản học sinh của đề đã đóng băng (không đáp án). Không đổi sau khi tạo. */
export interface DeDongBangDoc {
  gvId: string;
  deId: string;
  banHs: DeHocSinh;
  dsCau: Record<string, string>;
  diemToiDa: number;
  diemNgoaiMay?: number;
  maBam: string;
  taoLuc: number;
}

/** dapAn/{snapId}: chỉ hàm máy chủ đọc. */
export interface DapAnDoc {
  gvId: string;
  banDapAn: Record<string, DapAnCau>;
}

/** phong/{maPhong}: mã phòng đang mở → ca. Giữ mã phòng không trùng giữa các ca đang mở. */
export interface PhongDoc {
  caId: string;
  gvId: string;
  /** Sau mốc này mã phòng được dùng lại. */
  hetHan: number;
}
