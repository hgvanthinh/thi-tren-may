// Logic quyết định của các lệnh máy chủ, tách khỏi Firestore để kiểm bằng test thường (functions/src/xuLy.test.ts).
// Mỗi hàm nhận trạng thái hiện tại, trả phần cần ghi + sự kiện + kết quả; tệp hocSinh.ts / giaoVien.ts lo đọc/ghi
// trong giao dịch. Quy tắc giữ đúng bản SQL của vòng 001 (ARCHITECTURE 7.2–7.4, 8).
import type { BaiLamDoc, CaThiDoc, HocSinhDoc, LoaiSuKien } from '../../src/core/types/firestore';
import type { DapAnCau, TraLoiCau } from '../../src/core/types/deThi';
import type { BienNhan, KetQuaLuu, KetQuaSbd, MoCaVao, ThongTinPhong } from '../../src/core/types/api';
import {
  AN_HAN_NOP_PHUT, CAU_TOI_DA_BYTE, GOI_TOI_DA_BYTE, GOI_TOI_DA_CAU, LUU_MOI_GIAY, SU_VIEC_TOI_DA, VAO_MUON_TOI_DA_PHUT,
} from '../../src/core/constants/hangSo';
import { PHIEN_BAN_DIEU_KHOAN } from '../../src/core/constants/dieuKhoan';
import { chamBai } from '../../src/features/cham-diem';
import { LoiNghiepVu } from './loi';

export const AN_HAN_MS = AN_HAN_NOP_PHUT * 60_000;

export interface SuKienMoi {
  loai: LoaiSuKien;
  duLieu?: Record<string, unknown>;
}

const loi = (ma: string, them?: Record<string, unknown>) => new LoiNghiepVu(ma, them);
const doDai = (x: unknown) => Buffer.byteLength(JSON.stringify(x) ?? '', 'utf8');

// ---------- Ca và phòng ----------

/** Hạn cuối của ca: em vào muộn nhất (trong số phút vào muộn) vẫn đủ thời lượng. */
export function hanNopCa(batDau: number, v: Pick<MoCaVao, 'thoiLuongPhut' | 'vaoMuonPhut'>): number {
  return batDau + (v.thoiLuongPhut + v.vaoMuonPhut) * 60_000;
}

/** Ca còn nhận học sinh vào: đang mở và chưa quá hạn nộp + ân hạn. */
export function kiemCaMo(ca: CaThiDoc | undefined, bayGio: number): CaThiDoc {
  if (!ca || ca.trangThai !== 'mo') throw loi('PHONG_KHONG_CO');
  if (bayGio > ca.hanNop + AN_HAN_MS) throw loi('HET_GIO');
  return ca;
}

/** Xoá lớp kéo theo mọi ca của lớp: chặn khi còn ca đang nhận học sinh (đang mở, chưa quá hạn + ân hạn). */
export function kiemXoaLop(dsCa: Pick<CaThiDoc, 'trangThai' | 'hanNop'>[], bayGio: number): void {
  if (dsCa.some((c) => c.trangThai === 'mo' && bayGio <= c.hanNop + AN_HAN_MS)) throw loi('CA_DANG_MO');
}

/** Giáo viên đồng ý điều khoản: chỉ nhận đúng phiên bản hiện hành (màn cũ chưa tải lại thì phải đọc bản mới). */
export function kiemDongY(v: { phienBan?: unknown } | null | undefined): number {
  if (v?.phienBan !== PHIEN_BAN_DIEU_KHOAN) throw loi('DIEU_KHOAN_CU');
  return PHIEN_BAN_DIEU_KHOAN;
}

/** Hàm hẹn giờ tự kết thúc ca: đang mở và đã quá hạn nộp + ân hạn (máy học sinh không gửi gì được nữa). */
export function canTuKetThuc(ca: Pick<CaThiDoc, 'trangThai' | 'hanNop'>, bayGio: number): boolean {
  return ca.trangThai === 'mo' && bayGio > ca.hanNop + AN_HAN_MS;
}

/** Trang vào phòng: lớp, bài thi, giờ bắt đầu. Ca cũ chưa có tenDe/tenLop thì lấy tên ca ("đề · lớp"). */
export function thongTinPhong(ca: CaThiDoc): ThongTinPhong {
  return { tenLop: ca.tenLop ?? '', tenDe: ca.tenDe ?? ca.ten, batDau: ca.batDau, thoiLuongPhut: ca.thoiLuongPhut };
}

/** Trả cho màn xác nhận: đúng một họ tên (của số báo danh vừa nhập) + cờ "đang thi ở máy khác". Không trả mã HS hay id. */
export function ketQuaSbd(ca: CaThiDoc, hoTen: string, bai: Pick<BaiLamDoc, 'may' | 'trangThai'> | undefined): KetQuaSbd {
  return {
    tenCa: ca.ten,
    thoiLuongPhut: ca.thoiLuongPhut,
    hoTen,
    dangThi: !!bai?.may && ['dang_lam', 'khoa', 'da_nop'].includes(bai.trangThai),
  };
}

export function baiMoi(caId: string, hsId: string, ca: CaThiDoc, hs: HocSinhDoc, hatGiong: number): BaiLamDoc {
  return {
    caId, gvId: ca.gvId, hsId, hoTen: hs.hoTen, snapId: ca.snapId,
    may: null, theVe: 0, hatGiong, baiLam: {}, rev: 0, trangThai: 'chua_vao',
    saiMa: 0, roiManHinh: 0, suViecRev: 0, vaoLuc: null, lanCuoi: null, nopLuc: null, bienNhan: null,
    chotBoiGv: false, hanNop: ca.hanNop, khoaSau: ca.caiDat.khoaSau,
    diem: null, diemToiDa: null, chiTiet: null, chamLuc: null,
  };
}

// ---------- Vào phòng ----------

export interface KetQuaXuLy {
  capNhat: Partial<BaiLamDoc> | null;
  suKien: SuKienMoi[];
  /** Có lỗi thì vẫn ghi capNhat + suKien (ví dụ sự kiện "máy khác") rồi mới báo lỗi. */
  loi?: LoiNghiepVu;
}

/**
 * Vào bằng mã phòng + số báo danh, không còn mã chung: lớp rào là khoá theo máy (máy đầu tiên vào giữ tên).
 * Giờ tính riêng từng em: lần vào đầu tiên đặt hạn = lúc vào + thời lượng, không quá hạn ca. Vào lại (đổi máy) giữ hạn cũ.
 */
export function xuLyVao(bai: BaiLamDoc, may: string, bayGio: number, ca: Pick<CaThiDoc, 'thoiLuongPhut' | 'hanNop'>): KetQuaXuLy {
  // Bài đang gắn máy khác: báo ngay; giáo viên cho đổi máy ở màn theo dõi.
  if (bai.may && bai.may !== may && bai.trangThai !== 'da_nop') {
    return { capNhat: null, suKien: [{ loai: 'may_khac' }], loi: loi('MAY_KHAC') };
  }
  if (bai.trangThai === 'khoa') return { capNhat: null, suKien: [], loi: loi('BI_KHOA') };
  if (bai.trangThai === 'da_nop') return { capNhat: null, suKien: [], loi: loi('DA_NOP', { bienNhan: bai.bienNhan }) };
  const lanDau = bai.vaoLuc === null ? { hanNop: Math.min(bayGio + ca.thoiLuongPhut * 60_000, ca.hanNop) } : {};
  return { capNhat: { may, trangThai: 'dang_lam', saiMa: 0, vaoLuc: bai.vaoLuc ?? bayGio, lanCuoi: bayGio, ...lanDau }, suKien: [] };
}

// ---------- Gói câu trả lời ----------

/** Kiểm gói: object ≤ 64 KB, ≤ 200 câu, mỗi câu có trong đề, đúng dạng câu, ≤ 2 KB. Kiểm sâu theo khuôn dạng câu làm lúc chấm. */
export function kiemGoi(doi: unknown, dsCau: Record<string, string>): Record<string, TraLoiCau> {
  if (!doi || typeof doi !== 'object' || Array.isArray(doi) || doDai(doi) > GOI_TOI_DA_BYTE) throw loi('GOI_SAI');
  const muc = Object.entries(doi as Record<string, unknown>);
  if (muc.length > GOI_TOI_DA_CAU) throw loi('GOI_SAI');
  const sach: Record<string, TraLoiCau> = {};
  for (const [id, tl] of muc) {
    const t = tl as Partial<TraLoiCau> | null;
    if (!Object.hasOwn(dsCau, id) || !t || typeof t !== 'object' || Array.isArray(t) || t.type !== dsCau[id] || !('a' in t) || doDai(t) > CAU_TOI_DA_BYTE) {
      throw loi('GOI_SAI');
    }
    sach[id] = { type: t.type, v: Number.isInteger(t.v) && (t.v as number) > 0 ? (t.v as number) : 1, a: t.a };
  }
  return sach;
}

function kiemRev(rev: unknown): number {
  if (typeof rev !== 'number' || !Number.isInteger(rev) || rev < 0 || rev > 1e9) throw loi('GOI_SAI');
  return rev;
}

/** Mỗi sự việc mang rev lúc xảy ra; chỉ nhận sự việc mới hơn lần đếm trước và không vượt rev của gói. */
function suViecMoi(bai: BaiLamDoc, ds: unknown[], rev: number): SuKienMoi[] {
  return (ds as { loai?: unknown; luc?: unknown; rev?: unknown }[])
    .filter((e) => {
      if (!e || !['roi_man_hinh', 'mat_mang', 'co_mang'].includes(e.loai as string)) return false;
      const r = typeof e.rev === 'number' && Number.isInteger(e.rev) && e.rev >= 0 ? e.rev : rev;
      return r > bai.suViecRev && r <= rev;
    })
    .map((e) => ({ loai: e.loai as LoaiSuKien, duLieu: { lucMay: String(e.luc ?? '').slice(0, 40) } }));
}

/** Mọi câu trong gói đã có y như vậy trong bài (không so thứ tự khoá: Firestore có thể đổi). */
function daCo(baiLam: Record<string, TraLoiCau>, doi: Record<string, TraLoiCau>): boolean {
  const giong = (a: unknown, b: unknown): boolean => {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => Object.hasOwn(b, k) && giong((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  };
  return Object.entries(doi).every(([id, tl]) => giong(baiLam[id], tl));
}

// ---------- Lưu bài ----------

export interface GoiLuu {
  rev: unknown;
  doi: unknown;
  suViec: unknown;
}

export function xuLyLuu(bai: BaiLamDoc, vao: GoiLuu, dsCau: Record<string, string>, bayGio: number): KetQuaXuLy & { ra: KetQuaLuu } {
  if (bai.trangThai === 'da_nop' && bai.chotBoiGv) throw loi('CA_DONG');
  if (bayGio > bai.hanNop + AN_HAN_MS) throw loi('QUA_HAN');
  const rev = kiemRev(vao.rev);
  if (!Array.isArray(vao.suViec) || vao.suViec.length > SU_VIEC_TOI_DA) throw loi('GOI_SAI');
  const doi = kiemGoi(vao.doi, dsCau);

  let capNhat: Partial<BaiLamDoc> = { lanCuoi: bayGio };
  const suKien: SuKienMoi[] = [];
  // Gói cũ/trùng (rev không lớn hơn) hoặc bài không còn đang làm: chỉ ghi nhận "còn kết nối".
  if (rev > bai.rev && bai.trangThai === 'dang_lam') {
    const moi = suViecMoi(bai, vao.suViec as unknown[], rev);
    const roiManHinh = bai.roiManHinh + moi.filter((e) => e.loai === 'roi_man_hinh').length;
    const khoa = bai.khoaSau > 0 && roiManHinh >= bai.khoaSau;
    suKien.push(...moi);
    if (khoa) suKien.push({ loai: 'khoa', duLieu: { roiManHinh } });
    capNhat = { baiLam: { ...bai.baiLam, ...doi }, rev, lanCuoi: bayGio, suViecRev: rev, roiManHinh, trangThai: khoa ? 'khoa' : 'dang_lam' };
  }
  const sau = { ...bai, ...capNhat };
  // Trùng rev mà khác nội dung: gói bị bỏ, trả rev cao hơn để máy đẩy rev lên và gửi lại.
  const boGoi = bai.trangThai === 'dang_lam' && rev === bai.rev && !daCo(bai.baiLam, doi);
  return {
    capNhat,
    suKien,
    ra: { gioMayChu: bayGio, hanNop: sau.hanNop, choGiay: LUU_MOI_GIAY, trangThai: sau.trangThai, revMayChu: sau.rev + (boGoi ? 1 : 0) },
  };
}

// ---------- Chấm ----------

export interface DuLieuCham {
  banDapAn: Record<string, DapAnCau>;
  chapNhan: Record<string, string[]>;
}

/** Chấm ở máy chủ. Chấm hỏng (không lường trước) thì để trống điểm, KHÔNG chặn việc nộp; "Chấm lại" sẽ chấm sau. */
export function cham(baiLam: Record<string, TraLoiCau>, d: DuLieuCham, bayGio: number): Pick<BaiLamDoc, 'diem' | 'diemToiDa' | 'chiTiet' | 'chamLuc'> {
  try {
    const kq = chamBai(baiLam, d.banDapAn, d.chapNhan);
    return { diem: kq.diem, diemToiDa: kq.diem_toi_da, chiTiet: kq.chi_tiet, chamLuc: bayGio };
  } catch {
    return { diem: null, diemToiDa: null, chiTiet: null, chamLuc: null };
  }
}

// ---------- Nộp bài ----------

export interface CaChoNop {
  maPhong: string;
  choXemDiem: boolean;
}

/** Nộp: gọi bao nhiêu lần cũng trả cùng biên nhận. Bài bị chốt khi kết thúc ca vẫn nhận gói cuối trong ân hạn. */
export function xuLyNop(
  bai: BaiLamDoc, vao: { rev: unknown; doi: unknown; suViec?: unknown }, ca: CaChoNop, dsCau: Record<string, string>, d: DuLieuCham,
  bayGio: number, maNgauNhien: () => string,
): KetQuaXuLy & { ra: BienNhan } {
  const rev = kiemRev(vao.rev);
  const doi = kiemGoi(vao.doi, dsCau);
  let capNhat: Partial<BaiLamDoc> | null = null;
  const suKien: SuKienMoi[] = [];
  // Câu trong gói là câu máy đang dùng chưa được xác nhận, nên còn thiếu thì ghi dù rev của gói thấp hơn máy chủ.
  const thieu = !daCo(bai.baiLam, doi);
  if (bai.trangThai === 'da_nop') {
    const conNhan = bai.chotBoiGv && bayGio <= bai.hanNop + AN_HAN_MS;
    if (conNhan && (rev > bai.rev || thieu)) {
      const baiLam = { ...bai.baiLam, ...doi };
      capNhat = { baiLam, rev: Math.max(bai.rev, rev), chotBoiGv: false, lanCuoi: bayGio, ...cham(baiLam, d, bayGio) };
    } else if (conNhan && rev === bai.rev) {
      // Máy chủ đã có đủ bài trước lúc chốt: máy chỉ xác nhận, không còn gì để chờ.
      capNhat = { chotBoiGv: false, lanCuoi: bayGio };
    } else if (thieu) {
      // Không nhận được nữa mà còn thiếu câu: không đưa biên nhận, bài vẫn nằm trên máy.
      throw loi('QUA_HAN');
    }
  } else {
    if (bayGio > bai.hanNop + AN_HAN_MS) throw loi('QUA_HAN');
    if (bai.trangThai !== 'dang_lam' && bai.trangThai !== 'khoa') throw loi('VE_SAI');
    const baiLam = { ...bai.baiLam, ...doi };
    // Sự việc xảy ra sau lần lưu cuối (vd. rời màn hình ngay trước khi nộp) đi kèm gói nộp. Máy cũ không gửi: bỏ qua.
    // Nộp không bao giờ hỏng vì phần sự việc, nên chỉ lấy tối đa SU_VIEC_TOI_DA, không báo lỗi gói.
    suKien.push(...suViecMoi(bai, Array.isArray(vao.suViec) ? vao.suViec.slice(-SU_VIEC_TOI_DA) : [], rev));
    capNhat = {
      baiLam, rev: Math.max(bai.rev, rev), trangThai: 'da_nop', nopLuc: bayGio, lanCuoi: bayGio,
      bienNhan: `BN-${ca.maPhong}-${maNgauNhien()}`, ...cham(baiLam, d, bayGio),
      roiManHinh: bai.roiManHinh + suKien.filter((e) => e.loai === 'roi_man_hinh').length,
      suViecRev: Math.max(bai.suViecRev, rev),
    };
  }
  const sau = { ...bai, ...capNhat };
  const ra: BienNhan = { bienNhan: sau.bienNhan ?? '', soCauDaLam: Object.keys(sau.baiLam).length, nopLuc: sau.nopLuc ?? bayGio, gioMayChu: bayGio };
  if (ca.choXemDiem && sau.chamLuc !== null && sau.diem !== null && sau.diemToiDa !== null) Object.assign(ra, { diem: sau.diem, diemToiDa: sau.diemToiDa });
  return { capNhat, suKien, ra };
}

// ---------- Việc của giáo viên ----------

/** Kết thúc ca: chốt bài đã từng vào (kể cả đang chờ đổi máy) bằng lần lưu gần nhất; còn ân hạn để máy gửi gói cuối. */
export function xuLyKetThuc(bai: BaiLamDoc, maPhong: string, d: DuLieuCham, bayGio: number, maNgauNhien: () => string): KetQuaXuLy {
  if (bai.trangThai === 'da_nop' || bai.vaoLuc === null) return { capNhat: null, suKien: [] };
  return {
    capNhat: {
      trangThai: 'da_nop', chotBoiGv: true, nopLuc: bayGio, hanNop: Math.min(bai.hanNop, bayGio),
      bienNhan: `BN-${maPhong}-${maNgauNhien()}`, ...cham(bai.baiLam, d, bayGio),
    },
    suKien: [{ loai: 'ket_thuc_ca' }],
  };
}

/** Mở khoá (sai mã, rời màn hình quá mức). doiMay: cho vào lại trên máy khác, mọi vé cũ hết dùng. */
export function xuLyMoKhoa(bai: BaiLamDoc, doiMay: boolean): KetQuaXuLy {
  if (bai.trangThai === 'da_nop') throw loi('DA_NOP');
  return {
    capNhat: {
      trangThai: doiMay || bai.may === null ? 'chua_vao' : 'dang_lam',
      saiMa: 0,
      roiManHinh: 0,
      may: doiMay ? null : bai.may,
      theVe: doiMay ? bai.theVe + 1 : bai.theVe,
    },
    suKien: [{ loai: 'mo_khoa', duLieu: { doiMay } }],
  };
}

const LA_MA = /^[A-Za-z0-9]{1,40}$/;
export function laMa(x: unknown): x is string {
  return typeof x === 'string' && LA_MA.test(x);
}

/** Kiểm dữ liệu mở ca từ trình duyệt giáo viên. */
export function kiemMoCa(v: Partial<MoCaVao> | null | undefined): MoCaVao {
  const tl = Number(v?.thoiLuongPhut);
  const khoaSau = Number(v?.khoaSau ?? 0);
  const soLanNghe = Number(v?.soLanNghe ?? 2);
  const vaoMuon = Number(v?.vaoMuonPhut ?? 0);
  if (!v || !laMa(v.deId) || !laMa(v.lopId) || !Number.isInteger(tl) || tl < 5 || tl > 240
      || ![0, 3, 5].includes(khoaSau) || !Number.isInteger(soLanNghe) || soLanNghe < 0 || soLanNghe > 5
      || !Number.isInteger(vaoMuon) || vaoMuon < 0 || vaoMuon > VAO_MUON_TOI_DA_PHUT) {
    throw loi('DU_LIEU_SAI');
  }
  return { deId: v.deId, lopId: v.lopId, thoiLuongPhut: tl, vaoMuonPhut: vaoMuon, khoaSau, soLanNghe, choXemDiem: v.choXemDiem === true };
}

// ---------- Dọn hình không dùng (hàm donAnh) ----------

/** Hình mới tải được giữ ít nhất 1 ngày: trang soạn đề tải hình lên ngay trước khi lưu đề, lưu lỗi thì còn thời gian lưu lại. */
export const GIU_ANH_MOI_MS = 24 * 3600_000;

/** Các tệp hình `anh/{uid}/{tên}` mà một chuỗi (đề, đề đóng băng dạng JSON) trỏ tới qua đường dẫn Storage. */
export function anhTrongChu(s: string): string[] {
  return [...s.matchAll(/anh%2F([\w-]+)%2F([0-9a-f]{32}\.(?:png|jpg|gif|webp))/g)].map((m) => `anh/${m[1]}/${m[2]}`);
}

/** Tệp hình nên xoá: không đề, không ca nào trỏ tới và đã quá hạn giữ. Không đọc được giờ tạo thì giữ lại. */
export function anhRac(tep: { ten: string; taoLuc: number }[], dangDung: Set<string>, bayGio: number): string[] {
  return tep.filter((t) => !dangDung.has(t.ten) && t.taoLuc + GIU_ANH_MOI_MS < bayGio).map((t) => t.ten);
}
