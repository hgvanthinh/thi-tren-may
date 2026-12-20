import { describe, it, expect } from 'vitest';
import { duongQr } from './maQr';

describe('mã QR link vào phòng', () => {
  const link = 'https://thi.giaoviendoimoi.com/482915';

  it('cỡ QR đúng phiên bản theo độ dài link (37 ký tự, mức M: phiên bản 3 = 29 ô)', () => {
    expect(duongQr(link).co).toBe(29);
  });

  it('có ba ô định vị ở ba góc: hàng đầu mở bằng 7 ô tối ở cột 0 và cột co-7', () => {
    const { co, d } = duongQr(link);
    expect(d.startsWith('M0 0h7v1h-7z')).toBe(true);
    expect(d).toContain(`M${co - 7} 0h7v1h-7z`);
    expect(d).toContain(`M0 ${co - 1}h7v1h-7z`);
  });

  it('cùng link ra cùng hình; link khác ra hình khác', () => {
    expect(duongQr(link).d).toBe(duongQr(link).d);
    expect(duongQr(link).d).not.toBe(duongQr(link.replace('482915', '482916')).d);
  });
});
