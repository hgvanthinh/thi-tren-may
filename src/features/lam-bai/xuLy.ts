// Logic làm bài phía học sinh, không dính giao diện (ARCHITECTURE 7.3, 8b): lưu trên máy trước, gửi sau,
// `rev` tăng mỗi thay đổi; máy chủ xác nhận đến rev nào thì xoá phần chờ gửi đến đó.
import type { TraLoiCau } from '../../core/types/deThi';
import { CHO_TOI_DA_GIAY, CHO_TOI_THIEU_GIAY, GUI_LAI_SAU_GIAY, LUU_MOI_GIAY, NGAU_NHIEN_GUI_LAI_GIAY, TRE_TU_NOP_TOI_DA_GIAY } from '../../core/constants/hangSo';

export type LoaiSuViec = 'roi_man_hinh' | 'mat_mang' | 'co_mang';
export interface SuViec {
  loai: LoaiSuViec;
  luc: string;
  rev: number;
}

export interface BaiTrenMay {
  baiId: string;
  bai: Record<string, TraLoiCau>;
  rev: number;
  /** Mã câu → rev lúc đổi, chưa được máy chủ xác nhận. */
  doiCho: Record<string, number>;
  suViecCho: SuViec[];
  luotNghe: Record<string, number>;
  danhDau: string[];
  soLanRoi: number;
  /** Đã bấm nộp trên máy (có thể chưa gửi được). */
  daNop: boolean;
  /** Đã bấm "Bắt đầu làm bài" trên máy này (chỉ lưu trên máy, không gửi máy chủ). */
  daBatDau?: boolean;
  /** Giờ ghi xuống máy lần cuối, để dọn bản cũ (donMay.ts). Bản ghi cũ không có. */
  suaLuc?: number;
}

/** Màn đầu khi mở bài: lúc vào phòng máy đã ghi sẵn bài trống, nên dựa vào cờ đã bắt đầu chứ không dựa vào việc có bài trên máy. */
export function manDau(s: BaiTrenMay): 'dang_nop' | 'lam' | 'san_sang' {
  return s.daNop ? 'dang_nop' : s.daBatDau ? 'lam' : 'san_sang';
}

export interface GoiGui {
  rev: number;
  doi: Record<string, TraLoiCau>;
  /** Mỗi sự việc mang rev lúc xảy ra: máy chủ dựa vào đó để không đếm trùng khi gói sau gửi lại. */
  suViec: SuViec[];
}

export function baiMoi(baiId: string, baiMayChu: Record<string, TraLoiCau> = {}, revMayChu = 0): BaiTrenMay {
  return { baiId, bai: { ...baiMayChu }, rev: revMayChu, doiCho: {}, suViecCho: [], luotNghe: {}, danhDau: [], soLanRoi: 0, daNop: false };
}

/**
 * Vào lại phòng: câu đã được máy chủ xác nhận thì lấy theo máy chủ (em có thể đã làm tiếp ở máy khác), chỉ câu còn chờ
 * gửi mới lấy theo máy này. Còn chờ gửi thì rev phải vượt rev máy chủ, nếu không máy chủ bỏ gói.
 */
export function hopNhat(trenMay: BaiTrenMay | undefined, baiId: string, baiMayChu: Record<string, TraLoiCau>, revMayChu: number): BaiTrenMay {
  if (!trenMay || trenMay.baiId !== baiId) return baiMoi(baiId, baiMayChu, revMayChu);
  const bai = { ...baiMayChu };
  for (const id of Object.keys(trenMay.doiCho)) bai[id] = trenMay.bai[id];
  return { ...trenMay, bai, rev: Math.max(trenMay.rev, soThayDoiCho(trenMay) ? revMayChu + 1 : revMayChu) };
}

export function ghiTraLoi(s: BaiTrenMay, cauId: string, tl: TraLoiCau): BaiTrenMay {
  const rev = s.rev + 1;
  return { ...s, rev, bai: { ...s.bai, [cauId]: tl }, doiCho: { ...s.doiCho, [cauId]: rev } };
}

export function ghiSuViec(s: BaiTrenMay, loai: LoaiSuViec, luc = new Date().toISOString()): BaiTrenMay {
  // Sự việc cũng tăng rev, để máy chủ nhận gói (máy chủ bỏ qua gói không có rev mới).
  const rev = s.rev + 1;
  return { ...s, rev, suViecCho: [...s.suViecCho, { loai, luc, rev }].slice(-20), soLanRoi: s.soLanRoi + (loai === 'roi_man_hinh' ? 1 : 0) };
}

export function soThayDoiCho(s: BaiTrenMay): number {
  return Object.keys(s.doiCho).length + s.suViecCho.length;
}

/** Gói gửi lên: mọi câu đổi chưa xác nhận + sự việc. Không có gì đổi vẫn gửi (làm nhịp báo "còn kết nối"). */
export function taoGoi(s: BaiTrenMay): GoiGui {
  const doi: Record<string, TraLoiCau> = {};
  for (const id of Object.keys(s.doiCho)) doi[id] = s.bai[id];
  return { rev: s.rev, doi, suViec: s.suViecCho };
}

/** Máy chủ thật sự nhận gói: trả đúng rev của gói. Thấp hơn: bài đang khoá. Cao hơn: máy chủ bỏ gói vì đã giữ rev đó. */
export const mayChuNhan = (revDaGui: number, revMayChu: number) => revMayChu === revDaGui;

/** Máy chủ trả rev_may_chu: phần nào ≤ rev đã gửi và đã được ghi thì bỏ khỏi hàng chờ. */
export function daXacNhan(s: BaiTrenMay, revDaGui: number, revMayChu: number): BaiTrenMay {
  if (revMayChu < revDaGui) return s;
  if (revMayChu > revDaGui) return vuotRev(s, revMayChu);
  const doiCho = Object.fromEntries(Object.entries(s.doiCho).filter(([, r]) => r > revDaGui));
  return { ...s, doiCho, suViecCho: s.suViecCho.filter((e) => e.rev > revDaGui) };
}

/** Đẩy rev vượt máy chủ; mọi thứ đang chờ mang rev mới để lần gửi sau được nhận. */
function vuotRev(s: BaiTrenMay, revMayChu: number): BaiTrenMay {
  if (!soThayDoiCho(s)) return { ...s, rev: Math.max(s.rev, revMayChu) };
  const rev = Math.max(s.rev, revMayChu) + 1;
  return { ...s, rev, doiCho: Object.fromEntries(Object.keys(s.doiCho).map((id) => [id, rev])), suViecCho: s.suViecCho.map((e) => ({ ...e, rev })) };
}

/**
 * Bài đang khoá: bỏ các lượt rời màn hình còn chờ gửi. Máy chủ không tính lượt lúc khoá, nếu giữ lại thì vừa mở khoá
 * xong lần lưu kế tiếp đã đủ số lượt để khoá lại.
 */
export function boLuotRoi(s: BaiTrenMay): BaiTrenMay {
  return { ...s, suViecCho: s.suViecCho.filter((e) => e.loai !== 'roi_man_hinh') };
}

/** Giây chờ đến lần gửi sau: theo máy chủ khi tốt; lỗi thì tăng dần ×2 (tối đa 60 s) cộng ngẫu nhiên 0–5 s. */
export function khoangCho(soLanLoi: number, choMayChu: number = LUU_MOI_GIAY, ngauNhien: () => number = Math.random): number {
  if (soLanLoi <= 0) return Math.min(CHO_TOI_DA_GIAY, Math.max(CHO_TOI_THIEU_GIAY, choMayChu));
  return Math.min(CHO_TOI_DA_GIAY, GUI_LAI_SAU_GIAY * 2 ** (soLanLoi - 1)) + ngauNhien() * NGAU_NHIEN_GUI_LAI_GIAY;
}

/** Trễ tự nộp khi hết giờ, rải 0–30 giây để không dồn cùng một giây (ARCHITECTURE 7.4). */
export function treTuNopMs(ngauNhien: () => number = Math.random): number {
  return Math.floor(ngauNhien() * TRE_TU_NOP_TOI_DA_GIAY * 1000);
}

export type TrangThaiMang = 'tot' | 'cham' | 'mat';
export function trangThaiMang(soLanLoiLienTiep: number, trucTuyen: boolean): TrangThaiMang {
  if (!trucTuyen || soLanLoiLienTiep >= 2) return 'mat';
  return soLanLoiLienTiep === 1 ? 'cham' : 'tot';
}

/** Giờ máy chủ ước tính: lệch = giờ máy chủ − giờ máy lúc nhận phản hồi. */
export function doLech(gioMayChu: number, bayGio = Date.now()): number {
  return Number.isFinite(gioMayChu) ? gioMayChu - bayGio : 0;
}

/** Lời báo khi rời màn hình: số lần, còn mấy lần nữa thì khoá (khoaSau = 0: không khoá). */
export function baoRoiManHinh(soLan: number, khoaSau: number): { tieuDe: string; chu: string } {
  const tieuDe = `Em vừa rời màn hình bài thi (lần ${soLan}${khoaSau ? `/${khoaSau}` : ''})`;
  if (!khoaSau) return { tieuDe, chu: 'Thầy cô thấy được số lần em rời màn hình.' };
  const con = khoaSau - soLan;
  return { tieuDe, chu: con > 0 ? `Rời thêm ${con} lần nữa thì bài bị khoá.` : 'Bài bị khoá. Gọi thầy cô mở khoá; bài vẫn giữ nguyên.' };
}
