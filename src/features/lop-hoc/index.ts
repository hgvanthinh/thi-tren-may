// Phần đọc danh sách (danhSach.ts) không dính Firebase; phần lưu (kho.ts) chỉ trang giáo viên dùng.
export { docDanhSach, sinhMaCaNhan, type HocSinhMoi, type KetQuaDoc } from './danhSach';
export { dsLop, taoLop, xoaLop, dsHocSinh, LOP_TOI_DA, type Lop, type HocSinh } from './kho';
