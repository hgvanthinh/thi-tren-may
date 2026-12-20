import { describe, expect, it } from 'vitest';
import { chuTho, tachCongThuc, type NutToan } from './congThuc';

describe('chữ có công thức', () => {
  it('chữ thường giữ nguyên', () => {
    expect(tachCongThuc('Tính 2 + 3')).toEqual(['Tính 2 + 3']);
    expect(chuTho('x < 3 & y')).toBe('x < 3 & y');
  });
  it('tách chữ và công thức, giải mã ký tự', () => {
    const d = tachCongThuc('Tính <math><mfrac><mrow><mn>1</mn></mrow><mrow><mi>x</mi></mrow></mfrac><mo>&lt;</mo><mtext>a&#160;b</mtext></math> nhé');
    expect(d).toHaveLength(3);
    expect(d[0]).toBe('Tính ');
    expect((d[1] as NutToan).con.map((c) => (c as NutToan).ten)).toEqual(['mfrac', 'mo', 'mtext']);
    expect(((d[1] as NutToan).con[1] as NutToan).con).toEqual(['<']);
    expect(((d[1] as NutToan).con[2] as NutToan).con).toEqual(['a\u00a0b']);
  });
  it('an toàn: thẻ lạ hoặc thẻ lệch thì để nguyên làm chữ; thuộc tính ngoài danh sách bị bỏ', () => {
    const xau = '<math><mi>x</mi><script>alert(1)</script></math>';
    expect(tachCongThuc(xau)).toEqual([xau]);
    expect(tachCongThuc('<math><mi>x</mo></math>')).toEqual(['<math><mi>x</mo></math>']);
    const n = tachCongThuc('<math><mi href="javascript:alert(1)" onclick="x()" mathvariant="normal">x</mi></math>')[0] as NutToan;
    expect((n.con[0] as NutToan).tt).toEqual({ mathvariant: 'normal' });
    const kieu = tachCongThuc('<math><mi mathvariant="a b;">x</mi></math>')[0] as NutToan;
    expect((kieu.con[0] as NutToan).tt).toEqual({});
  });
  it('chữ thô để học sinh gõ: phân số, mũ, căn', () => {
    expect(chuTho('<math><mfrac><mrow><mn>1</mn></mrow><mrow><mn>2</mn></mrow></mfrac></math>')).toBe('1/2');
    expect(chuTho('x = <math><msup><mrow><mi>a</mi></mrow><mrow><mn>2</mn><mo>+</mo><mn>1</mn></mrow></msup></math>')).toBe('x = a^(2+1)');
    expect(chuTho('<math><msqrt><mrow><mn>16</mn></mrow></msqrt></math>')).toBe('√(16)');
  });
});
