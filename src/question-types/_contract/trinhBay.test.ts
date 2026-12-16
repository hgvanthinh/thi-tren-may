import { describe, expect, it } from 'vitest';
import { soCot } from './trinhBay';

describe('xếp cột phương án', () => {
  it('ngắn 4 cột, vừa 2 cột, dài 1 cột', () => {
    expect(soCot(['Y tế.', 'Giáo dục', 'Nông nghiệp', 'Truyền thông.'])).toBe(4);
    expect(soCot(['Ti vi kỹ thuật số.', 'Điện thoại thông minh.', 'Ô tô lái tự động.', 'Bếp ga'])).toBe(2);
    expect(soCot(['Ngắn', 'Không sử dụng vào cảnh báo người thân về nguồn tin kém chất lượng'])).toBe(1);
  });
  it('không đủ 4 phương án thì không xếp 4 cột', () => {
    expect(soCot(['1', '2', '3'])).toBe(2);
  });
});
