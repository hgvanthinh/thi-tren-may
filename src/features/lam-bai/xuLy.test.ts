import { describe, it, expect } from 'vitest';
import { LUU_MOI_GIAY, MAT_KET_NOI_SAU_GIAY } from '../../core/constants/hangSo';
import { baiMoi, ghiTraLoi, ghiSuViec, taoGoi, daXacNhan, mayChuNhan, soThayDoiCho, hopNhat, khoangCho, treTuNopMs, trangThaiMang, baoRoiManHinh, manDau } from './xuLy';

const tn = (chon: number) => ({ type: 'trac-nghiem', v: 1, a: { chon } });

describe('hàng chờ gửi theo rev', () => {
  it('mỗi thay đổi tăng rev; gói gồm mọi câu chưa xác nhận (giá trị mới nhất)', () => {
    let s = baiMoi('b1', {}, 0);
    s = ghiTraLoi(s, 'q1', tn(0));
    s = ghiTraLoi(s, 'q2', tn(1));
    s = ghiTraLoi(s, 'q1', tn(2));
    expect(s.rev).toBe(3);
    expect(taoGoi(s)).toEqual({ rev: 3, doi: { q1: tn(2), q2: tn(1) }, suViec: [] });
  });

  it('đổi câu trong lúc gói đang bay: xác nhận gói cũ không xoá thay đổi mới (0 câu mất)', () => {
    let s = ghiTraLoi(baiMoi('b1'), 'q1', tn(0));
    const goi = taoGoi(s);
    s = ghiTraLoi(s, 'q1', tn(3));
    s = daXacNhan(s, goi.rev, goi.rev);
    expect(s.doiCho).toEqual({ q1: 2 });
    expect(taoGoi(s).doi).toEqual({ q1: tn(3) });
  });

  it('máy chủ chưa ghi (rev máy chủ thấp hơn, ví dụ bài đang khoá) thì giữ nguyên hàng chờ', () => {
    const s = ghiTraLoi(baiMoi('b1', {}, 5), 'q1', tn(0));
    expect(daXacNhan(s, 6, 5)).toBe(s);
  });

  it('sự việc tăng rev, được gửi kèm và xoá khi xác nhận; đếm số lần rời màn hình', () => {
    let s = ghiSuViec(baiMoi('b1'), 'roi_man_hinh', 't1');
    expect(s.rev).toBe(1);
    expect(s.soLanRoi).toBe(1);
    expect(soThayDoiCho(s)).toBe(1);
    expect(taoGoi(s).suViec).toEqual([{ loai: 'roi_man_hinh', luc: 't1', rev: expect.any(Number) }]);
    s = daXacNhan(s, 1, 1);
    expect(soThayDoiCho(s)).toBe(0);
  });

  it('vào lại: giữ bài trên máy, rev không lùi; bài khác thì lấy theo máy chủ', () => {
    const trenMay = ghiTraLoi(baiMoi('b1', {}, 0), 'q1', tn(1));
    const h = hopNhat(trenMay, 'b1', { q2: tn(0) }, 0);
    expect(h.bai).toEqual({ q1: tn(1), q2: tn(0) });
    expect(h.doiCho).toEqual({ q1: 1 });
    expect(hopNhat(trenMay, 'b1', {}, 7).rev).toBe(8); // còn chờ gửi: vượt rev máy chủ để không bị bỏ
    expect(hopNhat(trenMay, 'b2', { q3: tn(2) }, 4)).toMatchObject({ baiId: 'b2', rev: 4, bai: { q3: tn(2) }, doiCho: {} });
  });
});

describe('đổi máy rồi quay lại máy cũ', () => {
  const mayA = daXacNhan(ghiTraLoi(baiMoi('b1'), 'q1', tn(0)), 1, 1);
  it('câu đã lưu lấy theo máy chủ, không hiện đáp án cũ', () => {
    const h = hopNhat(mayA, 'b1', { q1: tn(2) }, 9);
    expect(h.bai).toEqual({ q1: tn(2) });
    expect(h.rev).toBe(9);
  });
  it('câu chưa gửi được thì giữ theo máy này và gửi lên được', () => {
    const h = hopNhat(ghiTraLoi(mayA, 'q2', tn(3)), 'b1', { q1: tn(2) }, 9);
    expect(h.bai).toEqual({ q1: tn(2), q2: tn(3) });
    expect(taoGoi(h)).toMatchObject({ rev: 10, doi: { q2: tn(3) } });
  });
});

describe('nhịp gửi', () => {
  it('theo máy chủ khi tốt (kẹp 10–60 s), lỗi thì tăng dần có ngẫu nhiên', () => {
    expect(khoangCho(0, 20)).toBe(20);
    expect(khoangCho(0, 5)).toBe(10);
    expect(khoangCho(0, 300)).toBe(60);
    expect(khoangCho(1, 20, () => 0)).toBe(20);
    expect(khoangCho(2, 20, () => 0)).toBe(40);
    expect(khoangCho(5, 20, () => 0.999)).toBeCloseTo(65, 0);
  });
  it('hỏng một lần gửi thì gửi lại kịp trước khi trang Theo dõi báo mất kết nối', () => {
    expect(khoangCho(0) + khoangCho(1, LUU_MOI_GIAY, () => 1)).toBeLessThan(MAT_KET_NOI_SAU_GIAY);
  });
  it('tự nộp trễ 0–30 giây', () => {
    expect(treTuNopMs(() => 0)).toBe(0);
    expect(treTuNopMs(() => 0.9999)).toBeLessThan(30000);
  });
  it('trạng thái mạng', () => {
    expect(trangThaiMang(0, true)).toBe('tot');
    expect(trangThaiMang(1, true)).toBe('cham');
    expect(trangThaiMang(2, true)).toBe('mat');
    expect(trangThaiMang(0, false)).toBe('mat');
  });
});

describe('baoRoiManHinh', () => {
  it('không khoá: chỉ báo số lần', () => {
    expect(baoRoiManHinh(2, 0)).toEqual({ tieuDe: 'Em vừa rời màn hình bài thi (lần 2)', chu: 'Thầy cô thấy được số lần em rời màn hình.' });
  });
  it('có khoá: báo còn mấy lần, đến ngưỡng thì báo khoá', () => {
    expect(baoRoiManHinh(1, 3)).toEqual({ tieuDe: 'Em vừa rời màn hình bài thi (lần 1/3)', chu: 'Rời thêm 2 lần nữa thì bài bị khoá.' });
    expect(baoRoiManHinh(3, 3).chu).toBe('Bài bị khoá. Gọi thầy cô mở khoá; bài vẫn giữ nguyên.');
  });
});

describe('manDau', () => {
  it('vào phòng lần đầu (máy đã ghi sẵn bài trống) vẫn hiện màn Bắt đầu', () => {
    expect(manDau(hopNhat(undefined, 'b1', {}, 0))).toBe('san_sang');
    expect(manDau(hopNhat(undefined, 'b1', { q1: tn(0) }, 3))).toBe('san_sang');
  });
  it('đã bấm Bắt đầu thì vào thẳng bài; đã nộp trên máy thì gửi tiếp', () => {
    const s = { ...baiMoi('b1'), daBatDau: true };
    expect(manDau(hopNhat(s, 'b1', {}, 0))).toBe('lam');
    expect(manDau({ ...s, daNop: true })).toBe('dang_nop');
  });
});

describe('máy chủ bỏ gói vì đang giữ rev cao hơn', () => {
  const tl = { type: 'trac-nghiem', v: 1, a: { chon: 1 } };
  const s = ghiSuViec(ghiTraLoi(baiMoi('b'), 'q1', tl), 'roi_man_hinh', 't');

  it('không coi là đã lưu; đẩy rev vượt máy chủ để gửi lại đúng các câu đó', () => {
    const goi = taoGoi(s);
    expect(mayChuNhan(goi.rev, 100)).toBe(false);
    const sau = daXacNhan(s, goi.rev, 100);
    expect(taoGoi(sau)).toEqual({ rev: 101, doi: { q1: tl }, suViec: [{ loai: 'roi_man_hinh', luc: 't', rev: 101 }] });
    expect(daXacNhan(sau, 101, 101).doiCho).toEqual({});
  });
  it('không có gì chờ gửi thì chỉ nâng rev theo máy chủ', () => {
    expect(daXacNhan(baiMoi('b'), 0, 100).rev).toBe(100);
  });
  it('chỉ coi là đã nhận khi máy chủ trả đúng rev của gói', () => {
    expect(mayChuNhan(3, 3)).toBe(true);
    expect(mayChuNhan(3, 2)).toBe(false);
  });
});
