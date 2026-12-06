// Kiểm logic quyết định của máy chủ (không cần Firestore). Các tình huống lấy từ bộ test SQL của vòng 001.
import { describe, it, expect, beforeAll } from 'vitest';
import type { BaiLamDoc, CaThiDoc } from '../../src/core/types/firestore';
import { DE_MAU } from '../../src/core/constants/deMau';
import { AN_HAN_NOP_PHUT, SO_LAN_SAI_MA } from '../../src/core/constants/hangSo';
import { dongBangDe, type DeDongBang } from '../../src/features/de-thi';
import {
  AN_HAN_MS, baiMoi, kiemCaMo, ketQuaSbd, kiemGoi, kiemMoCa, kiemXoaLop, xuLyKetThuc, xuLyLuu, xuLyMoKhoa, xuLyNop, xuLyVao, type DuLieuCham,
} from './xuLy';

const MAY = '11111111-2222-4333-8444-555555555555';
const MAY2 = '99999999-2222-4333-8444-555555555555';
const T0 = 1_800_000_000_000;
const HAN = T0 + 45 * 60_000;
const ma = (f: () => unknown) => {
  try {
    f();
    return 'khong_loi';
  } catch (e) {
    return (e as { ma?: string }).ma;
  }
};
const tn = (chon: number) => ({ type: 'trac-nghiem', v: 1, a: { chon } });

let dong: DeDongBang;
let d: DuLieuCham;
beforeAll(async () => {
  dong = await dongBangDe(DE_MAU.noi_dung);
  d = { banDapAn: dong.ban_dap_an, chapNhan: {} };
});

const ca = (x: Partial<CaThiDoc> = {}): CaThiDoc => ({
  gvId: 'gvA', deId: 'de1', lopId: 'lop1', snapId: 'snap1', ten: 'Ca thử', maPhong: '123456', pinCa: '482615', batDau: T0, thoiLuongPhut: 45,
  hanNop: HAN, caiDat: { khoaSau: 3, soLanNghe: 2, choXemDiem: false }, trangThai: 'mo', soCau: 7, diemToiDa: 10, chapNhan: {}, taoLuc: T0, ...x,
});
const hs = { maHs: 'HSGIA001', hoTen: 'Nguyễn Văn Thử', maCaNhan: '4826' };
const PIN = '482615';
const bai = (x: Partial<BaiLamDoc> = {}): BaiLamDoc => ({ ...baiMoi('ca1', 'hs1', ca(), hs, 7), ...x });
const dangLam = (x: Partial<BaiLamDoc> = {}) => bai({ may: MAY, trangThai: 'dang_lam', vaoLuc: T0, ...x });
const goi = (rev: number, doi: Record<string, unknown> = {}, suViec: unknown[] = []) => ({ rev, doi, suViec });

describe('ca và phòng', () => {
  it('ca đã kết thúc hoặc quá hạn + ân hạn thì không vào được', () => {
    expect(ma(() => kiemCaMo(undefined, T0))).toBe('PHONG_KHONG_CO');
    expect(ma(() => kiemCaMo(ca({ trangThai: 'ket_thuc' }), T0))).toBe('PHONG_KHONG_CO');
    expect(ma(() => kiemCaMo(ca(), HAN + AN_HAN_MS + 1))).toBe('HET_GIO');
    expect(kiemCaMo(ca(), HAN + AN_HAN_MS).maPhong).toBe('123456');
  });
  it('xoá lớp: chặn khi còn ca đang nhận học sinh, cho xoá khi ca đã kết thúc hoặc quá hạn + ân hạn', () => {
    expect(ma(() => kiemXoaLop([], T0))).toBe('khong_loi');
    expect(ma(() => kiemXoaLop([ca({ trangThai: 'ket_thuc' })], T0))).toBe('khong_loi');
    expect(ma(() => kiemXoaLop([ca({ trangThai: 'ket_thuc' }), ca()], T0))).toBe('CA_DANG_MO');
    expect(ma(() => kiemXoaLop([ca()], HAN + AN_HAN_MS))).toBe('CA_DANG_MO');
    expect(ma(() => kiemXoaLop([ca()], HAN + AN_HAN_MS + 1))).toBe('khong_loi');
  });
  it('xác nhận số báo danh chỉ trả họ tên và cờ đang thi, không lộ mã HS hay PIN', () => {
    const r = ketQuaSbd(ca(), 'Trần B', { may: MAY, trangThai: 'dang_lam' });
    expect(r).toEqual({ tenCa: ca().ten, thoiLuongPhut: ca().thoiLuongPhut, hoTen: 'Trần B', dangThi: true });
    expect(ketQuaSbd(ca(), 'Lò A', undefined).dangThi).toBe(false);
    expect(JSON.stringify(r)).not.toMatch(/HSGIA|482615|pinCa|maHs/);
  });
});

describe('vào phòng', () => {
  it('đúng mã: gắn máy, đang làm, giữ giờ vào đầu tiên', () => {
    const x = xuLyVao(bai(), PIN, PIN, MAY, T0);
    expect(x.loi).toBeUndefined();
    expect(x.capNhat).toMatchObject({ may: MAY, trangThai: 'dang_lam', saiMa: 0, vaoLuc: T0 });
    expect(xuLyVao(dangLam({ vaoLuc: 5 }), PIN, PIN, MAY, T0).capNhat?.vaoLuc).toBe(5);
  });
  it(`sai mã ${SO_LAN_SAI_MA} lần thì khoá; báo số lần còn lại`, () => {
    let b = bai();
    for (let i = 1; i < SO_LAN_SAI_MA; i++) {
      const x = xuLyVao(b, PIN, '000000', MAY, T0);
      expect(x.loi?.ma).toBe('SAI_MA');
      expect(x.loi?.them.conLai).toBe(SO_LAN_SAI_MA - i);
      b = { ...b, ...x.capNhat };
    }
    const cuoi = xuLyVao(b, PIN, '000000', MAY, T0);
    expect(cuoi.loi?.ma).toBe('BI_KHOA');
    b = { ...b, ...cuoi.capNhat };
    expect(b.trangThai).toBe('khoa');
    expect(xuLyVao(b, PIN, PIN, MAY, T0).loi?.ma).toBe('BI_KHOA');
  });
  it('tên đang gắn máy khác: báo MAY_KHAC, không thử mã (người lạ không khoá được bài)', () => {
    const x = xuLyVao(dangLam(), PIN, '000000', MAY2, T0);
    expect(x.loi?.ma).toBe('MAY_KHAC');
    expect(x.capNhat).toBeNull();
    expect(x.suKien).toEqual([{ loai: 'may_khac' }]);
  });
  it('đã nộp: đúng mã mới trả biên nhận; sai mã vẫn đếm nhưng giữ trạng thái đã nộp', () => {
    const b = dangLam({ trangThai: 'da_nop', bienNhan: 'BN-123456-ABCDEF' });
    expect(xuLyVao(b, PIN, PIN, MAY2, T0).loi).toMatchObject({ ma: 'DA_NOP', them: { bienNhan: 'BN-123456-ABCDEF' } });
    const sai = xuLyVao({ ...b, saiMa: SO_LAN_SAI_MA - 1 }, PIN, '000000', MAY2, T0);
    expect(sai.capNhat?.trangThai).toBe('da_nop');
    expect(sai.loi).toBeDefined();
    expect(JSON.stringify(sai.loi)).not.toContain('BN-');
  });
});

describe('kiểm gói câu trả lời', () => {
  const ds = { q1: 'trac-nghiem', q6: 'tra-loi-ngan' };
  it('nhận gói đúng, bỏ trường lạ trong câu', () => {
    expect(kiemGoi({ q1: { ...tn(1), la: 'x' } }, ds)).toEqual({ q1: tn(1) });
  });
  it.each([
    ['không phải object', [1]],
    ['câu không có trong đề', { q9: tn(1) }],
    ['sai dạng câu', { q1: { type: 'tra-loi-ngan', v: 1, a: {} } }],
    ['thiếu a', { q1: { type: 'trac-nghiem', v: 1 } }],
    ['câu quá 2 KB', { q6: { type: 'tra-loi-ngan', v: 1, a: { viet: 'x'.repeat(3000) } } }],
    ['khoá __proto__ không có trong đề', JSON.parse('{"__proto__": {"type":"trac-nghiem","a":1}}')],
  ])('%s → GOI_SAI', (_t, x) => expect(ma(() => kiemGoi(x, ds))).toBe('GOI_SAI'));
});

describe('lưu bài', () => {
  it('rev mới thì ghi; gói cũ hoặc trùng không ghi gì ngoài nhịp "còn kết nối"', () => {
    const b = dangLam({ rev: 5, baiLam: { q1: tn(0) } });
    const x = xuLyLuu(b, goi(6, { q2: tn(1) }), dong.ds_cau, T0);
    expect(x.capNhat).toMatchObject({ rev: 6, baiLam: { q1: tn(0), q2: tn(1) }, lanCuoi: T0 });
    expect(x.ra).toMatchObject({ revMayChu: 6, trangThai: 'dang_lam', hanNop: HAN, gioMayChu: T0 });
    for (const r of [5, 4]) {
      const cu = xuLyLuu(b, goi(r, { q1: tn(3) }), dong.ds_cau, T0);
      expect(cu.capNhat).toEqual({ lanCuoi: T0 });
      expect(cu.ra.revMayChu).toBe(5);
    }
  });
  it('rời màn hình: đếm một lần dù gói sau gửi lại; đủ số lần thì khoá bài', () => {
    let b = dangLam();
    const sv = [{ loai: 'roi_man_hinh', luc: 't1', rev: 1 }, { loai: 'roi_man_hinh', luc: 't2', rev: 2 }];
    let x = xuLyLuu(b, goi(2, {}, sv), dong.ds_cau, T0);
    b = { ...b, ...x.capNhat };
    expect(b.roiManHinh).toBe(2);
    // Gói sau gửi lại cả hai sự việc cũ + một sự việc mới.
    x = xuLyLuu(b, goi(3, {}, [...sv, { loai: 'roi_man_hinh', luc: 't3', rev: 3 }]), dong.ds_cau, T0);
    b = { ...b, ...x.capNhat };
    expect(b.roiManHinh).toBe(3);
    expect(b.trangThai).toBe('khoa');
    expect(x.suKien.map((s) => s.loai)).toEqual(['roi_man_hinh', 'khoa']);
    // Bài đang khoá: không ghi câu trả lời nữa.
    expect(xuLyLuu(b, goi(4, { q1: tn(2) }), dong.ds_cau, T0).capNhat).toEqual({ lanCuoi: T0 });
  });
  it('sự việc lạ bị bỏ; quá 20 sự việc → GOI_SAI', () => {
    const x = xuLyLuu(dangLam(), goi(1, {}, [{ loai: 'xoa_bai', rev: 1 }, null]), dong.ds_cau, T0);
    expect(x.suKien).toEqual([]);
    expect(ma(() => xuLyLuu(dangLam(), goi(1, {}, Array(21).fill({ loai: 'mat_mang', rev: 1 })), dong.ds_cau, T0))).toBe('GOI_SAI');
  });
  it('quá hạn + ân hạn → QUA_HAN; ca đã chốt → CA_DONG; rev sai kiểu → GOI_SAI', () => {
    expect(ma(() => xuLyLuu(dangLam(), goi(1), dong.ds_cau, HAN + AN_HAN_NOP_PHUT * 60_000 + 1))).toBe('QUA_HAN');
    expect(ma(() => xuLyLuu(dangLam({ trangThai: 'da_nop', chotBoiGv: true }), goi(1), dong.ds_cau, T0))).toBe('CA_DONG');
    for (const r of [-1, 1.5, '2', null]) expect(ma(() => xuLyLuu(dangLam(), goi(r as number), dong.ds_cau, T0))).toBe('GOI_SAI');
  });
});

describe('nộp bài và chấm', () => {
  const caNop = { maPhong: '123456', choXemDiem: false };
  it('nộp: ghi gói cuối, chấm ngay ở máy chủ, biên nhận; nộp lại trả đúng biên nhận cũ', () => {
    const b = dangLam({ rev: 2, baiLam: { q1: tn(0) } });
    const x = xuLyNop(b, goi(3, { q6: { type: 'tra-loi-ngan', v: 1, a: { viet: 'Friendly' } } }), caNop, dong.ds_cau, d, T0, () => 'ABCDEF');
    expect(x.capNhat).toMatchObject({ trangThai: 'da_nop', rev: 3, nopLuc: T0, bienNhan: 'BN-123456-ABCDEF', diem: 3, diemToiDa: 10, chamLuc: T0 });
    expect(x.ra).toEqual({ bienNhan: 'BN-123456-ABCDEF', soCauDaLam: 2, nopLuc: T0, gioMayChu: T0 });
    const lai = xuLyNop({ ...b, ...x.capNhat }, goi(3), caNop, dong.ds_cau, d, T0 + 5000, () => 'KHAC00');
    expect(lai.capNhat).toBeNull();
    expect(lai.ra.bienNhan).toBe('BN-123456-ABCDEF');
  });
  it('chỉ trả điểm khi giáo viên bật "cho xem điểm"', () => {
    const x = xuLyNop(dangLam({ baiLam: { q1: tn(0) } }), goi(1), { ...caNop, choXemDiem: true }, dong.ds_cau, d, T0, () => 'A1B2C3');
    expect(x.ra).toMatchObject({ diem: 1, diemToiDa: 10 });
  });
  it('bài đang khoá vẫn nộp được; quá hạn + ân hạn thì không', () => {
    expect(xuLyNop(dangLam({ trangThai: 'khoa' }), goi(1), caNop, dong.ds_cau, d, T0, () => 'X').capNhat?.trangThai).toBe('da_nop');
    expect(ma(() => xuLyNop(dangLam(), goi(1), caNop, dong.ds_cau, d, HAN + AN_HAN_MS + 1, () => 'X'))).toBe('QUA_HAN');
  });
  it('chấm hỏng thì vẫn nộp được, điểm để trống chờ chấm lại', () => {
    const x = xuLyNop(dangLam({ baiLam: { q1: tn(0) } }), goi(1), caNop, dong.ds_cau, { banDapAn: { q1: { type: 'dang-la', v: 1, diem: 1, key: {} } }, chapNhan: {} }, T0, () => 'X');
    expect(x.capNhat).toMatchObject({ trangThai: 'da_nop', diem: null, chamLuc: null });
  });
});

describe('giáo viên: kết thúc ca, mở khoá', () => {
  it('kết thúc ca chốt bài đã vào bằng lần lưu gần nhất; máy gửi gói cuối trong ân hạn thì nhận và chấm lại', () => {
    const b = dangLam({ rev: 4, baiLam: { q1: tn(1) } });
    const tChot = T0 + 10 * 60_000;
    const chot = xuLyKetThuc(b, '123456', d, tChot, () => 'C0C0C0');
    const sau = { ...b, ...chot.capNhat } as BaiLamDoc;
    expect(sau).toMatchObject({ trangThai: 'da_nop', chotBoiGv: true, hanNop: tChot, diem: 0 });
    expect(chot.suKien).toEqual([{ loai: 'ket_thuc_ca' }]);
    expect(ma(() => xuLyLuu(sau, goi(5), dong.ds_cau, tChot + 1000))).toBe('CA_DONG');
    const muon = xuLyNop(sau, goi(5, { q1: tn(0) }), { maPhong: '123456', choXemDiem: false }, dong.ds_cau, d, tChot + 60_000, () => 'X');
    expect(muon.capNhat).toMatchObject({ chotBoiGv: false, rev: 5, diem: 1 });
    // Quá ân hạn sau khi chốt: không nhận nữa, vẫn trả biên nhận cũ.
    const tre = xuLyNop(sau, goi(6, { q1: tn(0) }), { maPhong: '123456', choXemDiem: false }, dong.ds_cau, d, tChot + AN_HAN_MS + 1, () => 'X');
    expect(tre.capNhat).toBeNull();
    expect(tre.ra.bienNhan).toBe('BN-123456-C0C0C0');
  });
  it('kết thúc ca không đụng bài chưa từng vào hoặc đã nộp', () => {
    expect(xuLyKetThuc(bai(), '123456', d, T0, () => 'X').capNhat).toBeNull();
    expect(xuLyKetThuc(dangLam({ trangThai: 'da_nop' }), '123456', d, T0, () => 'X').capNhat).toBeNull();
  });
  it('mở khoá giữ máy; cho đổi máy thì bỏ máy và tăng đời vé', () => {
    expect(xuLyMoKhoa(dangLam({ trangThai: 'khoa', roiManHinh: 3 }), false).capNhat).toMatchObject({ trangThai: 'dang_lam', may: MAY, theVe: 0, roiManHinh: 0 });
    expect(xuLyMoKhoa(dangLam(), true).capNhat).toMatchObject({ trangThai: 'chua_vao', may: null, theVe: 1 });
    expect(ma(() => xuLyMoKhoa(dangLam({ trangThai: 'da_nop' }), true))).toBe('DA_NOP');
  });
  it('kiểm dữ liệu mở ca', () => {
    expect(kiemMoCa({ deId: 'de1', lopId: 'lop1', thoiLuongPhut: 45, khoaSau: 3, soLanNghe: 2, choXemDiem: true }).thoiLuongPhut).toBe(45);
    for (const x of [null, { deId: 'a/b', lopId: 'l', thoiLuongPhut: 45 }, { deId: 'a', lopId: 'l', thoiLuongPhut: 4 }, { deId: 'a', lopId: 'l', thoiLuongPhut: 45, khoaSau: 4 }]) {
      expect(ma(() => kiemMoCa(x as never))).toBe('DU_LIEU_SAI');
    }
  });
});
