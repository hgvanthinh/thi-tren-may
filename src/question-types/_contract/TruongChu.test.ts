import { describe, it, expect } from 'vitest';
import { chenAnh, doiCoAnh } from './TruongChu';

describe('chèn hình dán vào ô chữ', () => {
  const the = '<img src="u">';
  it('chèn đúng chỗ con trỏ, thay đoạn đang chọn', () => {
    expect(chenAnh('Hình bên', 4, 4, the)).toBe(`Hình${the} bên`);
    expect(chenAnh('Hình XX bên', 5, 7, the)).toBe(`Hình ${the} bên`);
  });
  it('ô có công thức: vị trí tính theo chữ đã che ⟦CT1⟧, công thức giữ nguyên', () => {
    const ct = '<math><mi>x</mi></math>';
    // Trong ô sửa: "Cho ⟦CT1⟧ xem" → con trỏ sau "⟦CT1⟧" là vị trí 9.
    expect(chenAnh(`Cho ${ct} xem`, 9, 9, the)).toBe(`Cho ${ct}${the} xem`);
  });
  it('chữ đã đổi trong lúc tải hình: thêm vào cuối', () => {
    expect(chenAnh('abc', 1, 1, the, 'abcd')).toBe(`abcd\n${the}`);
    expect(chenAnh('abc', 1, 1, the, '')).toBe(the);
  });
});

describe('đổi cỡ hình', () => {
  const n = (width?: string, height?: string) => ({ tt: { src: 'tam:' + 'a'.repeat(32), ...(width && { width, height: height! }) } });
  it('giữ tỉ lệ, trong khoảng 40..900 px', () => {
    expect(doiCoAnh(n('200', '100'), 0.8)).toBe(`<img src="tam:${'a'.repeat(32)}" width="160" height="80">`);
    expect(doiCoAnh(n('800', '400'), 1.25)).toBe(`<img src="tam:${'a'.repeat(32)}" width="900" height="450">`);
    expect(doiCoAnh(n('45', '45'), 0.8)).toBe(`<img src="tam:${'a'.repeat(32)}" width="40" height="40">`);
  });
  it('thẻ không ghi cỡ thì giữ nguyên', () => {
    expect(doiCoAnh(n(), 0.8)).toBe(`<img src="tam:${'a'.repeat(32)}">`);
  });
});
