import { describe, it, expect } from 'vitest';
import { baiConDo, tomTat, trangThaiGhe, demTheoLop, roiNhieu, type DongTomTat } from '.';
import type { BaiLamDoc } from '../../core/types/firestore';
import { AN_HAN_NOP_PHUT } from '../../core/constants/hangSo';

const d = (x: Partial<DongTomTat>): DongTomTat => ({
  hocSinhId: 'x', maHs: 'HS001', hoTen: 'Tên Giả', baiId: null, trangThai: 'chua_vao', soCau: 0, roiManHinh: 0, saiMa: 0,
  matKetNoi: false, choMayGui: false, daChot: false, bienNhan: null, diem: null, diemToiDa: null, daCham: false, ...x,
});

describe('trạng thái ghế trên sơ đồ phòng', () => {
  it.each([
    [d({}), 'wait', 'Chưa vào'],
    [d({ trangThai: 'dang_lam', soCau: 3 }), 'doing', 'Đang làm 3/7'],
    [d({ trangThai: 'dang_lam', matKetNoi: true }), 'off', 'Mất kết nối'],
    [d({ trangThai: 'khoa', roiManHinh: 3 }), 'pend', 'Khoá: rời màn hình 3 lần'],
    [d({ trangThai: 'khoa', saiMa: 5 }), 'pend', 'Khoá: sai mã 5 lần'],
    [d({ trangThai: 'da_nop' }), 'done', 'Đã nộp'],
    [d({ trangThai: 'da_nop', choMayGui: true }), 'sync', 'Chờ máy gửi bài'],
    [d({ trangThai: 'da_nop', daChot: true }), 'done', 'Đã chốt'],
  ])('%#', (dong, lop, nhan) => expect(trangThaiGhe(dong, 7)).toMatchObject({ lop, nhan }));
  it('đếm theo trạng thái lúc đọc', () => {
    const dem = demTheoLop([d({}), d({ trangThai: 'da_nop', roiManHinh: 1 }), d({ trangThai: 'dang_lam' })], 7);
    expect(dem).toMatchObject({ wait: 1, done: 1, doing: 1, roi: 1 });
  });
});

describe('ghép danh sách lớp với bài làm', () => {
  const bai = (x: Partial<BaiLamDoc> & { id: string; hsId: string }) =>
    ({ trangThai: 'dang_lam', baiLam: {}, roiManHinh: 0, saiMa: 0, lanCuoi: 1_000_000, chotBoiGv: false, bienNhan: null, diem: null, diemToiDa: null, chamLuc: null, ...x }) as BaiLamDoc & { id: string };
  it('học sinh chưa vào vẫn có dòng; mất kết nối sau 60 giây; điểm chỉ hiện khi đã chấm', () => {
    const ds = tomTat(
      [{ id: 'h2', hoTen: 'Trần B', maHs: 'HS003' }, { id: 'h1', hoTen: 'Lò A', maHs: 'HS001' }, { id: 'h3', hoTen: 'Ma C', maHs: 'HS002' }],
      [
        bai({ id: 'c_h1', hsId: 'h1', baiLam: { q1: { type: 'x', v: 1, a: 1 } }, lanCuoi: 1_000_000 }),
        bai({ id: 'c_h2', hsId: 'h2', trangThai: 'da_nop', diem: 7, diemToiDa: 10, chamLuc: 5 }),
      ],
      1_000_000 + 61_000,
    );
    expect(ds.map((x) => x.hoTen)).toEqual(['Lò A', 'Ma C', 'Trần B']);
    expect(ds[0]).toMatchObject({ baiId: 'c_h1', soCau: 1, matKetNoi: true });
    expect(ds[1]).toMatchObject({ baiId: null, trangThai: 'chua_vao' });
    expect(ds[2]).toMatchObject({ daCham: true, diem: 7, diemToiDa: 10 });
  });
  it('bài bị chốt: "Chờ máy gửi bài" chỉ trong ân hạn, hết ân hạn thì "Đã chốt"', () => {
    const han = 2_000_000;
    const ds = (bayGio: number) =>
      tomTat([{ id: 'h1', hoTen: 'Lò A', maHs: 'HS001' }], [bai({ id: 'c_h1', hsId: 'h1', trangThai: 'da_nop', chotBoiGv: true, hanNop: han })], bayGio)[0];
    expect(ds(han + AN_HAN_NOP_PHUT * 60_000)).toMatchObject({ choMayGui: true, daChot: false });
    expect(ds(han + AN_HAN_NOP_PHUT * 60_000 + 1)).toMatchObject({ choMayGui: false, daChot: true });
  });
  it('em đã xoá khỏi lớp mà có bài vẫn có dòng, họ tên lấy từ bài', () => {
    const ds = tomTat(
      [{ id: 'h1', hoTen: 'Lò A', maHs: 'HS001' }],
      [bai({ id: 'c_h9', hsId: 'h9', hoTen: 'Đã Xoá', trangThai: 'da_nop', diem: 5, diemToiDa: 10, chamLuc: 5 })],
      0,
    );
    expect(ds.map((x) => [x.hoTen, x.baiId, x.maHs])).toEqual([['Lò A', null, 'HS001'], ['Đã Xoá', 'c_h9', '']]);
  });
  it('xếp theo số báo danh (thứ tự danh sách lớp), không theo họ tên; HS2 trước HS10', () => {
    const ds = tomTat(
      [{ id: 'a', hoTen: 'Bàn Chí Thành', maHs: 'HS10' }, { id: 'b', hoTen: 'Lò Văn An', maHs: 'HS2' }, { id: 'c', hoTen: 'Vi Thị Ánh', maHs: 'HS1' }],
      [],
      0,
    );
    expect(ds.map((x) => x.maHs)).toEqual(['HS1', 'HS2', 'HS10']);
  });
});

describe('báo đỏ khi rời màn hình nhiều', () => {
  it('ca có khoá: đỏ từ ngưỡng khoá', () => {
    expect(roiNhieu(4, 5)).toBe(false);
    expect(roiNhieu(5, 5)).toBe(true);
  });
  it('ca không khoá: đỏ từ 3 lần', () => {
    expect(roiNhieu(2, 0)).toBe(false);
    expect(roiNhieu(3, 0)).toBe(true);
    expect(roiNhieu(3, undefined)).toBe(true);
  });
});

describe('bài còn dở sau khi ca đã kết thúc', () => {
  const b = (trangThai: string, vaoLuc: number | null = 1) => ({ trangThai, vaoLuc }) as BaiLamDoc;
  const ds = [b('dang_lam'), b('khoa'), b('chua_vao'), b('chua_vao', null), b('da_nop')];
  it('đếm bài đã vào mà chưa chốt; ca còn mở thì không tính', () => {
    expect(baiConDo({ trangThai: 'ket_thuc' }, ds)).toBe(3);
    expect(baiConDo({ trangThai: 'mo' }, ds)).toBe(0);
  });
});
