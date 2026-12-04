import { describe, it, expect } from 'vitest';
import { kyVe, kiemVe } from './ve';

const KHOA = 'khoa-thu-chi-dung-trong-test-0123456789abcdef';
const MAY = '11111111-2222-4333-8444-555555555555';
const nd = { baiId: 'caABC_hsXYZ', hetHan: 2_000_000_000, may: MAY, theVe: 0 };
const ma = (f: () => unknown) => {
  try {
    f();
    return 'khong_loi';
  } catch (e) {
    return (e as { ma?: string }).ma;
  }
};

describe('vé học sinh', () => {
  it('ký rồi kiểm ra đúng nội dung', () => {
    expect(kiemVe(kyVe(nd, KHOA), KHOA, 1_000)).toEqual(nd);
  });
  it('sửa bất kỳ phần nào của vé → VE_SAI', () => {
    const ve = kyVe(nd, KHOA);
    const p = ve.split('.');
    expect(ma(() => kiemVe([p[0], '2000000001', p[2], p[3], p[4]].join('.'), KHOA, 1))).toBe('VE_SAI');
    expect(ma(() => kiemVe([p[0], p[1], p[2], '1', p[4]].join('.'), KHOA, 1))).toBe('VE_SAI');
    expect(ma(() => kiemVe([p[0], p[1], '99999999-2222-4333-8444-555555555555', p[3], p[4]].join('.'), KHOA, 1))).toBe('VE_SAI');
    expect(ma(() => kiemVe([p[0], p[1], p[2], p[3], '0'.repeat(64)].join('.'), KHOA, 1))).toBe('VE_SAI');
  });
  it('vé ký bằng khoá khác → VE_SAI; vé hết hạn → VE_HET_HAN', () => {
    expect(ma(() => kiemVe(kyVe(nd, 'khoa-khac'), KHOA, 1))).toBe('VE_SAI');
    expect(ma(() => kiemVe(kyVe({ ...nd, hetHan: 100 }, KHOA), KHOA, 101))).toBe('VE_HET_HAN');
  });
  it('rác, sai kiểu, quá dài → VE_SAI', () => {
    for (const x of [undefined, null, 5, '', 'a.b.c.d.e', 'x'.repeat(400), { ve: 1 }]) expect(ma(() => kiemVe(x, KHOA, 1))).toBe('VE_SAI');
  });
});
