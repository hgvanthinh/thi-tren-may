// Logic làm bài phía học sinh, không dính giao diện (ARCHITECTURE 7.3, 8b): lưu trên máy trước, gửi sau,
// `rev` tăng mỗi thay đổi; máy chủ xác nhận đến rev nào thì xoá phần chờ gửi đến đó.
import type { TraLoiCau } from '../../dung-chung/de-thi-khuon';
import { CHO_TOI_DA_GIAY, CHO_TOI_THIEU_GIAY, LUU_MOI_GIAY, NGAU_NHIEN_GUI_LAI_GIAY, TRE_TU_NOP_TOI_DA_GIAY } from '../../dung-chung/hang-so';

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

/** Vào lại (F5, mở lại trình duyệt): giữ bài trên máy nếu có, rev không lùi dưới rev máy chủ. */
export function hopNhat(trenMay: BaiTrenMay | undefined, baiId: string, baiMayChu: Record<string, TraLoiCau>, revMayChu: number): BaiTrenMay {
  if (!trenMay || trenMay.baiId !== baiId) return baiMoi(baiId, baiMayChu, revMayChu);
  return { ...trenMay, bai: { ...baiMayChu, ...trenMay.bai }, rev: Math.max(trenMay.rev, revMayChu) };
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

/** Máy chủ trả rev_may_chu: phần nào ≤ rev đã gửi và đã được ghi thì bỏ khỏi hàng chờ. */
export function daXacNhan(s: BaiTrenMay, revDaGui: number, revMayChu: number): BaiTrenMay {
  if (revMayChu < revDaGui) return s;
  const doiCho = Object.fromEntries(Object.entries(s.doiCho).filter(([, r]) => r > revDaGui));
  return { ...s, doiCho, suViecCho: s.suViecCho.filter((e) => e.rev > revDaGui) };
}

/** Giây chờ đến lần gửi sau: theo máy chủ khi tốt; lỗi thì tăng dần ×2 (tối đa 60 s) cộng ngẫu nhiên 0–5 s. */
export function khoangCho(soLanLoi: number, choMayChu: number = LUU_MOI_GIAY, ngauNhien: () => number = Math.random): number {
  if (soLanLoi <= 0) return Math.min(CHO_TOI_DA_GIAY, Math.max(CHO_TOI_THIEU_GIAY, choMayChu));
  return Math.min(CHO_TOI_DA_GIAY, LUU_MOI_GIAY * 2 ** (soLanLoi - 1)) + ngauNhien() * NGAU_NHIEN_GUI_LAI_GIAY;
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
export function doLech(gioMayChu: string, bayGio = Date.now()): number {
  const t = Date.parse(gioMayChu);
  return Number.isFinite(t) ? t - bayGio : 0;
}
