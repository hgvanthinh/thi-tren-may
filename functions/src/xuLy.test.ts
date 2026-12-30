// Kiểm logic quyết định của máy chủ (không cần Firestore). Các tình huống lấy từ bộ test SQL của vòng 001.
import { describe, it, expect, beforeAll } from 'vitest';
import type { BaiLamDoc, CaThiDoc } from '../../src/core/types/firestore';
import { PHIEN_BAN_DIEU_KHOAN } from '../../src/core/constants/dieuKhoan';
import { kiemDongY } from './xuLy';
import { DE_THU } from '../../tests/deThu';
import { AN_HAN_NOP_PHUT } from '../../src/core/constants/hangSo';
import { dongBangDe, type DeDongBang } from '../../src/features/de-thi';
import {
  AN_HAN_MS, GIU_ANH_MOI_MS, anhRac, anhTrongChu, baiMoi, canTuKetThuc, hanNopCa, kiemCaMo, ketQuaSbd, kiemGoi, kiemMoCa, kiemXoaLop, thongTinPhong, xuLyKetThuc, xuLyLuu, xuLyMoKhoa, xuLyNop, xuLyVao, type DuLieuCham,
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
  dong = await dongBangDe(DE_THU.noi_dung);
  d = { banDapAn: dong.ban_dap_an, chapNhan: {} };
});

const ca = (x: Partial<CaThiDoc> = {}): CaThiDoc => ({
  gvId: 'gvA', deId: 'de1', lopId: 'lop1', snapId: 'snap1', ten: 'Ca thử', maPhong: '123456', batDau: T0, thoiLuongPhut: 45,
  hanNop: HAN, caiDat: { khoaSau: 3, soLanNghe: 2, choXemDiem: false }, trangThai: 'mo', soCau: 7, diemToiDa: 10, chapNhan: {}, taoLuc: T0, ...x,
});
const hs = { maHs: 'HSGIA001', hoTen: 'Nguyễn Văn Thử', maCaNhan: '4826' };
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
  it('đồng ý điều khoản: chỉ nhận đúng phiên bản hiện hành', () => {
    expect(kiemDongY({ phienBan: PHIEN_BAN_DIEU_KHOAN })).toBe(PHIEN_BAN_DIEU_KHOAN);
    for (const v of [{ phienBan: PHIEN_BAN_DIEU_KHOAN - 1 }, { phienBan: String(PHIEN_BAN_DIEU_KHOAN) }, {}, null, undefined])
      expect(ma(() => kiemDongY(v))).toBe('DIEU_KHOAN_CU');
  });
  it('xác nhận số báo danh chỉ trả họ tên và cờ đang thi, không lộ mã HS', () => {
    const r = ketQuaSbd(ca(), 'Trần B', { may: MAY, trangThai: 'dang_lam' });
    expect(r).toEqual({ tenCa: ca().ten, thoiLuongPhut: ca().thoiLuongPhut, hoTen: 'Trần B', dangThi: true });
    expect(ketQuaSbd(ca(), 'Lò A', undefined).dangThi).toBe(false);
    expect(JSON.stringify(r)).not.toMatch(/HSGIA|maHs/);
  });
  it('thông tin phòng: lớp, bài thi, giờ bắt đầu, không lộ id; ca cũ không có tên lớp thì lấy tên ca', () => {
    const r = thongTinPhong(ca({ tenDe: 'Giữa kì I', tenLop: '6A' }));
    expect(r).toEqual({ tenLop: '6A', tenDe: 'Giữa kì I', batDau: T0, thoiLuongPhut: 45 });
    expect(JSON.stringify(r)).not.toMatch(/gvA|lop1|snap1/);
    expect(thongTinPhong(ca())).toMatchObject({ tenLop: '', tenDe: 'Ca thử' });
  });
});

describe('vào phòng', () => {
  it('chưa ai vào: gắn máy, đang làm, giữ giờ vào đầu tiên', () => {
    const x = xuLyVao(bai(), MAY, T0, ca());
    expect(x.loi).toBeUndefined();
    expect(x.capNhat).toMatchObject({ may: MAY, trangThai: 'dang_lam', vaoLuc: T0 });
    expect(xuLyVao(dangLam({ vaoLuc: 5 }), MAY, T0, ca()).capNhat?.vaoLuc).toBe(5);
  });
  it('giờ tính riêng: vào muộn trong số phút cho phép vẫn đủ thời lượng, quá thì làm đến hết ca', () => {
    const caMuon = ca({ vaoMuonPhut: 10, hanNop: hanNopCa(T0, { thoiLuongPhut: 45, vaoMuonPhut: 10 }) });
    expect(caMuon.hanNop).toBe(T0 + 55 * 60_000);
    const baiCa = (x: Partial<BaiLamDoc> = {}) => ({ ...baiMoi('ca1', 'hs1', caMuon, hs, 7), ...x });
    // Vào phút thứ 7: hạn = phút 52 (đủ 45 phút).
    expect(xuLyVao(baiCa(), MAY, T0 + 7 * 60_000, caMuon).capNhat?.hanNop).toBe(T0 + 52 * 60_000);
    // Vào phút thứ 20 (quá 10 phút): chỉ đến hết ca, phút 55.
    expect(xuLyVao(baiCa(), MAY, T0 + 20 * 60_000, caMuon).capNhat?.hanNop).toBe(caMuon.hanNop);
    // Ca cũ không có vào muộn: hạn như trước (hết ca).
    expect(xuLyVao(bai(), MAY, T0 + 7 * 60_000, ca()).capNhat?.hanNop).toBe(HAN);
  });
  it('vào lại (đổi máy, mở khoá) không tính lại giờ', () => {
    const daVao = bai({ vaoLuc: T0, hanNop: T0 + 45 * 60_000, trangThai: 'chua_vao', may: null });
    expect(xuLyVao(daVao, MAY2, T0 + 30 * 60_000, ca({ hanNop: T0 + 55 * 60_000 })).capNhat).not.toHaveProperty('hanNop');
  });
  it('bài đang bị khoá thì không vào được, kể cả đúng máy', () => {
    expect(xuLyVao(dangLam({ trangThai: 'khoa' }), MAY, T0, ca()).loi?.ma).toBe('BI_KHOA');
  });
  it('tên đang gắn máy khác: báo MAY_KHAC, ghi sự kiện, không đổi bài', () => {
    const x = xuLyVao(dangLam(), MAY2, T0, ca());
    expect(x.loi?.ma).toBe('MAY_KHAC');
    expect(x.capNhat).toBeNull();
    expect(x.suKien).toEqual([{ loai: 'may_khac' }]);
  });
  it('đã nộp: báo đã nộp kèm biên nhận, ở máy nào cũng vậy', () => {
    const b = dangLam({ trangThai: 'da_nop', bienNhan: 'BN-123456-ABCDEF' });
    expect(xuLyVao(b, MAY2, T0, ca())).toMatchObject({ capNhat: null, loi: { ma: 'DA_NOP', them: { bienNhan: 'BN-123456-ABCDEF' } } });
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
      // Gói bị bỏ: rev trả về khác rev của gói (trùng rev mà khác nội dung thì cao hơn) để máy gửi lại.
      expect(cu.ra.revMayChu).toBe(r === 5 ? 6 : 5);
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

describe('nộp bài: lần rời màn hình còn chờ gửi', () => {
  const caNop = { maPhong: '123456', choXemDiem: false };
  it('gói nộp mang lần rời chưa lưu thì vẫn được đếm, lần đã đếm không đếm lại', () => {
    // Đã lưu đến rev 2 với 2 lần rời; rời thêm 2 lần (rev 3, 4) rồi nộp trước lần lưu kế tiếp.
    const b = dangLam({ rev: 2, suViecRev: 2, roiManHinh: 2 });
    const sv = [{ loai: 'roi_man_hinh', luc: 't2', rev: 2 }, { loai: 'roi_man_hinh', luc: 't3', rev: 3 }, { loai: 'roi_man_hinh', luc: 't4', rev: 4 }];
    const x = xuLyNop(b, goi(4, {}, sv), caNop, dong.ds_cau, d, T0, () => 'X');
    expect(x.capNhat).toMatchObject({ trangThai: 'da_nop', roiManHinh: 4, suViecRev: 4 });
    expect(x.suKien.map((e) => e.loai)).toEqual(['roi_man_hinh', 'roi_man_hinh']);
  });
  it('máy cũ không gửi sự việc khi nộp: vẫn nộp được, giữ số lần rời', () => {
    const x = xuLyNop(dangLam({ roiManHinh: 1 }), { rev: 1, doi: {} }, caNop, dong.ds_cau, d, T0, () => 'X');
    expect(x.capNhat).toMatchObject({ trangThai: 'da_nop', roiManHinh: 1 });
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
    // Quá ân hạn sau khi chốt: gói còn câu máy chủ không có thì không đưa biên nhận; gói không thiếu gì thì trả biên nhận cũ.
    expect(ma(() => xuLyNop(sau, goi(6, { q1: tn(0) }), { maPhong: '123456', choXemDiem: false }, dong.ds_cau, d, tChot + AN_HAN_MS + 1, () => 'X'))).toBe('QUA_HAN');
    const tre = xuLyNop(sau, goi(6, { q1: tn(1) }), { maPhong: '123456', choXemDiem: false }, dong.ds_cau, d, tChot + AN_HAN_MS + 1, () => 'X');
    expect(tre.capNhat).toBeNull();
    expect(tre.ra.bienNhan).toBe('BN-123456-C0C0C0');
  });
  it('máy gửi gói cùng rev sau khi chốt (máy chủ đã có đủ bài): bỏ cờ chờ, không đổi bài', () => {
    const b = dangLam({ rev: 4, baiLam: { q1: tn(1) } });
    const tChot = T0 + 10 * 60_000;
    const sau = { ...b, ...xuLyKetThuc(b, '123456', d, tChot, () => 'C0C0C0').capNhat } as BaiLamDoc;
    const caNop = { maPhong: '123456', choXemDiem: false };
    const x = xuLyNop(sau, goi(4, { q1: tn(1) }), caNop, dong.ds_cau, d, tChot + 60_000, () => 'X');
    expect(x.capNhat).toEqual({ chotBoiGv: false, lanCuoi: tChot + 60_000 });
    expect(x.ra.bienNhan).toBe('BN-123456-C0C0C0');
    // Gói cũ hơn hoặc quá ân hạn: không đụng.
    expect(xuLyNop(sau, goi(3), caNop, dong.ds_cau, d, tChot + 60_000, () => 'X').capNhat).toBeNull();
    expect(xuLyNop(sau, goi(4), caNop, dong.ds_cau, d, tChot + AN_HAN_MS + 1, () => 'X').capNhat).toBeNull();
  });
  it('tự kết thúc ca chỉ khi đang mở và đã quá hạn nộp + ân hạn', () => {
    expect(canTuKetThuc(ca(), HAN)).toBe(false);
    expect(canTuKetThuc(ca(), HAN + AN_HAN_MS)).toBe(false);
    expect(canTuKetThuc(ca(), HAN + AN_HAN_MS + 1)).toBe(true);
    expect(canTuKetThuc(ca({ trangThai: 'ket_thuc' }), HAN + AN_HAN_MS + 1)).toBe(false);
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
    expect(kiemMoCa({ deId: 'de1', lopId: 'lop1', thoiLuongPhut: 45, khoaSau: 3, soLanNghe: 2, choXemDiem: true })).toMatchObject({ thoiLuongPhut: 45, vaoMuonPhut: 0 });
    expect(kiemMoCa({ deId: 'de1', lopId: 'lop1', thoiLuongPhut: 45, vaoMuonPhut: 10 }).vaoMuonPhut).toBe(10);
    for (const x of [
      null, { deId: 'a/b', lopId: 'l', thoiLuongPhut: 45 }, { deId: 'a', lopId: 'l', thoiLuongPhut: 4 }, { deId: 'a', lopId: 'l', thoiLuongPhut: 45, khoaSau: 4 },
      { deId: 'a', lopId: 'l', thoiLuongPhut: 45, vaoMuonPhut: -1 }, { deId: 'a', lopId: 'l', thoiLuongPhut: 45, vaoMuonPhut: 31 }, { deId: 'a', lopId: 'l', thoiLuongPhut: 45, vaoMuonPhut: 2.5 },
    ]) {
      expect(ma(() => kiemMoCa(x as never))).toBe('DU_LIEU_SAI');
    }
  });
});

describe('dọn hình không dùng', () => {
  const ten = (c: string) => `anh/gvA/${c.repeat(32)}.png`;
  const url = (c: string) => `https://firebasestorage.googleapis.com/v0/b/thi-tren-may.firebasestorage.app/o/anh%2FgvA%2F${c.repeat(32)}.png?alt=media&token=12345678-1234-1234-1234-123456789abc`;
  it('đọc ra tệp hình từ chữ của đề (kể cả JSON của đề đóng băng)', () => {
    const json = JSON.stringify({ nhom: [{ cau: [{ de: `Xem <img src="${url('a')}" width="10" height="5">`, phuong_an: [`<img src="${url('b')}">`, 'x'] }] }] });
    expect(anhTrongChu(json)).toEqual([ten('a'), ten('b')]);
    expect(anhTrongChu('không có hình')).toEqual([]);
  });
  it('chỉ xoá hình không ai dùng và đã quá hạn giữ; giờ tạo lỗi thì giữ', () => {
    const cu = T0 - GIU_ANH_MOI_MS - 1;
    const tep = [
      { ten: ten('a'), taoLuc: cu }, // đề còn dùng
      { ten: ten('b'), taoLuc: cu }, // rác
      { ten: ten('c'), taoLuc: T0 - 1000 }, // mới tải, chưa kịp lưu đề
      { ten: ten('d'), taoLuc: NaN },
    ];
    expect(anhRac(tep, new Set([ten('a')]), T0)).toEqual([ten('b')]);
  });
});

describe('máy chủ đang giữ rev cao hơn máy học sinh', () => {
  const caNop = { maPhong: '123456', choXemDiem: false };
  const ngan = (viet: string) => ({ type: 'tra-loi-ngan', v: 1, a: { viet } });

  it('lưu: gói cùng rev mà khác nội dung thì không báo là đã nhận', () => {
    const b = dangLam({ rev: 5, baiLam: { q6: ngan('a') } });
    expect(xuLyLuu(b, goi(5, { q6: ngan('a') }), dong.ds_cau, T0).ra.revMayChu).toBe(5);
    expect(xuLyLuu(b, goi(5, { q6: ngan('b') }), dong.ds_cau, T0).ra.revMayChu).toBe(6);
  });
  it('nộp: câu trong gói vẫn được ghi, biên nhận đủ câu', () => {
    const b = dangLam({ rev: 100, baiLam: { q1: tn(0) } });
    const x = xuLyNop(b, goi(3, { q6: ngan('b') }), caNop, dong.ds_cau, d, T0, () => 'X');
    expect(x.capNhat).toMatchObject({ rev: 100, baiLam: { q1: tn(0), q6: ngan('b') } });
    expect(x.ra.soCauDaLam).toBe(2);
  });
  it('nộp sau khi giáo viên chốt, còn trong ân hạn: câu chưa có vẫn được nhận và chấm lại', () => {
    const b = dangLam({ rev: 100, baiLam: { q1: tn(0) } });
    const sau = { ...b, ...xuLyKetThuc(b, '123456', d, T0, () => 'C0C0C0').capNhat } as BaiLamDoc;
    const x = xuLyNop(sau, goi(3, { q1: tn(1) }), caNop, dong.ds_cau, d, T0 + 1000, () => 'X');
    expect(x.capNhat).toMatchObject({ rev: 100, chotBoiGv: false, baiLam: { q1: tn(1) } });
  });
});
