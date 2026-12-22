import { describe, expect, it } from 'vitest';
import { chuTho, maAnhTam, tachCongThuc, type NutToan } from './congThuc';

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
  it('hình: chỉ nhận ảnh trên Firebase Storage (thư mục anh/), đúng khuôn thẻ; chữ thô bỏ hình', () => {
    const src = 'https://firebasestorage.googleapis.com/v0/b/thi-tren-may.firebasestorage.app/o/anh%2FgvA%2F' + 'a'.repeat(32) + '.png?alt=media&token=12345678-1234-1234-1234-123456789abc';
    expect(tachCongThuc(`Xem <img src="${src}" width="120" height="80"> nhé`)).toEqual(['Xem ', { ten: 'img', tt: { src, width: '120', height: '80' }, con: [], goc: `<img src="${src}" width="120" height="80">` }, ' nhé']);
    expect(tachCongThuc(`<img src="${src}">`)).toEqual([{ ten: 'img', tt: { src }, con: [], goc: `<img src="${src}">` }]);
    for (const xau of [
      '<img src="https://evil.example/a.png">',
      `<img src="${src}" onerror="alert(1)">`,
      `<img src="${src.replace('anh%2F', 'khac%2F')}">`,
      `<img src="javascript:alert(1)">`,
      '<img src="anh:1">',
    ])
      expect(tachCongThuc(xau)).toEqual([xau]);
    expect(chuTho(`a<img src="${src}">b`)).toBe('ab');
  });
  it('hình tạm (chưa tải lên): nhận đúng khuôn tam:<32 hex>, đọc ra mã để tải lên lúc lưu', () => {
    const tam = 'tam:' + 'b'.repeat(32);
    expect((tachCongThuc(`<img src="${tam}" width="10" height="5">`)[0] as NutToan).tt.src).toBe(tam);
    expect(tachCongThuc('<img src="tam:xyz">')).toEqual(['<img src="tam:xyz">']);
    expect(maAnhTam({ nhom: [{ cau: [{ de: `a <img src="${tam}"> <img src="${tam}">`, phuong_an: ['<img src="tam:' + 'c'.repeat(32) + '">'] }] }] })).toEqual(['b'.repeat(32), 'c'.repeat(32)]);
    expect(maAnhTam({ de: 'không có' })).toEqual([]);
  });
  it('chữ thô để học sinh gõ: phân số, mũ, căn', () => {
    expect(chuTho('<math><mfrac><mrow><mn>1</mn></mrow><mrow><mn>2</mn></mrow></mfrac></math>')).toBe('1/2');
    expect(chuTho('x = <math><msup><mrow><mi>a</mi></mrow><mrow><mn>2</mn><mo>+</mo><mn>1</mn></mrow></msup></math>')).toBe('x = a^(2+1)');
    expect(chuTho('<math><msqrt><mrow><mn>16</mn></mrow></msqrt></math>')).toBe('√(16)');
  });
});
