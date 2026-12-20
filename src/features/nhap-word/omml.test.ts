import { describe, expect, it } from 'vitest';
import { ommlSangMathml } from './omml';
import { docXml } from './docDocx';
import { tachDe } from './tachDe';
import { tachCongThuc } from '../../core/utils/congThuc';

const r = (t: string, pr = '') => `<m:r>${pr}<m:t>${t}</m:t></m:r>`;
const om = (x: string) => `<m:oMath>${x}</m:oMath>`;
const p = (...x: string[]) => `<w:p>${x.join('')}</w:p>`;
const w = (t: string, pr = '') => `<w:r>${pr}<w:t xml:space="preserve">${t}</w:t></w:r>`;
const W = (body: string) => `<w:document><w:body>${body}</w:body></w:document>`;

describe('Equation của Word → MathML', () => {
  it('chữ, số, dấu', () => {
    expect(ommlSangMathml(om(r('2x+1,5')))).toBe('<math><mn>2</mn><mi>x</mi><mo>+</mo><mn>1,5</mn></math>');
    expect(ommlSangMathml(om(r('x&lt;y')))).toBe('<math><mi>x</mi><mo>&lt;</mo><mi>y</mi></math>');
    expect(ommlSangMathml(om(r('sin', '<m:rPr><m:sty m:val="p"/></m:rPr>')))).toContain('<mi mathvariant="normal">s</mi>');
    expect(ommlSangMathml(om(r('khi đó', '<m:rPr><m:nor/></m:rPr>')))).toBe('<math><mtext>khi&#160;đó</mtext></math>');
    expect(ommlSangMathml(om(''))).toBe('');
  });
  it('phân số, mũ, chỉ số, căn', () => {
    expect(ommlSangMathml(om(`<m:f><m:fPr><m:ctrlPr/></m:fPr><m:num>${r('1')}</m:num><m:den>${r('2')}</m:den></m:f>`))).toBe(
      '<math><mfrac><mrow><mn>1</mn></mrow><mrow><mn>2</mn></mrow></mfrac></math>',
    );
    expect(ommlSangMathml(om(`<m:sSup><m:e>${r('x')}</m:e><m:sup>${r('2')}</m:sup></m:sSup>`))).toBe('<math><msup><mrow><mi>x</mi></mrow><mrow><mn>2</mn></mrow></msup></math>');
    expect(ommlSangMathml(om(`<m:sSub><m:e>${r('a')}</m:e><m:sub>${r('n')}</m:sub></m:sSub>`))).toContain('<msub>');
    expect(ommlSangMathml(om(`<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${r('x')}</m:e></m:rad>`))).toBe('<math><msqrt><mrow><mi>x</mi></mrow></msqrt></math>');
    expect(ommlSangMathml(om(`<m:rad><m:deg>${r('3')}</m:deg><m:e>${r('8')}</m:e></m:rad>`))).toBe('<math><mroot><mrow><mn>8</mn></mrow><mrow><mn>3</mn></mrow></mroot></math>');
  });
  it('ngoặc, tổng, hàm, dấu trên chữ, ma trận', () => {
    expect(ommlSangMathml(om(`<m:d><m:e>${r('a')}</m:e><m:e>${r('b')}</m:e></m:d>`))).toBe('<math><mrow><mo>(</mo><mrow><mi>a</mi></mrow><mo>|</mo><mrow><mi>b</mi></mrow><mo>)</mo></mrow></math>');
    expect(ommlSangMathml(om(`<m:d><m:dPr><m:begChr m:val="|"/><m:endChr m:val="|"/></m:dPr><m:e>${r('x')}</m:e></m:d>`))).toContain('<mo>|</mo><mrow><mi>x</mi></mrow><mo>|</mo>');
    const tong = ommlSangMathml(om(`<m:nary><m:naryPr><m:chr m:val="∑"/><m:limLoc m:val="undOvr"/></m:naryPr><m:sub>${r('i=1')}</m:sub><m:sup>${r('n')}</m:sup><m:e>${r('i')}</m:e></m:nary>`));
    expect(tong).toContain('<munderover><mo>∑</mo>');
    expect(ommlSangMathml(om(`<m:nary><m:sub/><m:sup/><m:e>${r('f')}</m:e></m:nary>`))).toContain('<msubsup><mo>∫</mo>');
    expect(ommlSangMathml(om(`<m:func><m:fName>${r('sin', '<m:rPr><m:sty m:val="p"/></m:rPr>')}</m:fName><m:e>${r('x')}</m:e></m:func>`))).toContain('<mo>&#x2061;</mo>');
    expect(ommlSangMathml(om(`<m:acc><m:accPr><m:chr m:val="⃗"/></m:accPr><m:e>${r('AB')}</m:e></m:acc>`))).toContain('<mover accent="true"><mrow><mi>A</mi><mi>B</mi></mrow><mo>→</mo></mover>');
    expect(ommlSangMathml(om(`<m:m><m:mr><m:e>${r('1')}</m:e><m:e>${r('0')}</m:e></m:mr></m:m>`))).toBe('<math><mtable><mtr><mtd><mrow><mn>1</mn></mrow></mtd><mtd><mrow><mn>0</mn></mrow></mtd></mtr></mtable></math>');
  });
  it('mọi MathML sinh ra đều qua được bộ đọc an toàn (không bị coi là chữ)', () => {
    const ct = ommlSangMathml(om(`<m:f><m:num>${r('a+b')}</m:num><m:den><m:rad><m:radPr><m:degHide/></m:radPr><m:e>${r('2')}</m:e></m:rad></m:den></m:f>${r('khi x', '<m:rPr><m:nor/></m:rPr>')}`));
    expect(tachCongThuc(ct)).toHaveLength(1);
    expect(typeof tachCongThuc(ct)[0]).not.toBe('string');
  });
});

describe('file Word có Equation', () => {
  const PHAN_SO = om(`<m:f><m:num>${r('1')}</m:num><m:den>${r('2')}</m:den></m:f>`);
  it('công thức nằm trong chữ của câu và phương án, không còn cảnh báo "chưa đọc được"', () => {
    const { dong } = docXml(W(
      p(w('Câu 1. Giá trị của '), PHAN_SO, w(' là:')) +
      p(w('A. '), om(r('0,5'))) + p(w('B. 2')) +
      p(w('ĐÁP ÁN')) + p(w('1. A')),
    ));
    const kq = tachDe(dong);
    expect(kq.canhBao).toEqual([]);
    expect(kq.noiDung.nhom[0].cau[0]).toMatchObject({
      de: 'Giá trị của <math><mfrac><mrow><mn>1</mn></mrow><mrow><mn>2</mn></mrow></mfrac></math> là:',
      phuong_an: ['<math><mn>0,5</mn></math>', '2'],
      dung: 0,
    });
  });
  it('phương án là công thức được gạch chân: nhận là đáp án', () => {
    const { dong } = docXml(W(p(w('1. Chọn số lớn nhất')) + p(w('A. 1')) + p(w('B. '), om(r('9', '<w:rPr><w:u w:val="single"/></w:rPr>')))));
    expect(tachDe(dong).noiDung.nhom[0].cau[0]).toMatchObject({ dung: 1 });
  });
  it('trả lời ngắn có đáp án là phân số: học sinh gõ 1/2', () => {
    const { dong } = docXml(W(p(w('Câu 1. Một nửa viết thành phân số?')) + p(w('A. '), PHAN_SO)));
    expect(tachDe(dong).noiDung.nhom[0].cau[0]).toMatchObject({ type: 'tra-loi-ngan', dap_an: ['1/2'] });
  });
  it('MathType (đối tượng nhúng) vẫn báo chưa đọc được', () => {
    const { dong } = docXml(W(p(w('1. Tính '), '<w:r><w:object><v:shape/></w:object></w:r>') + p(w('A. 1\tB. 2')) + p(w('ĐÁP ÁN')) + p(w('1. A'))));
    expect(tachDe(dong).canhBao.join(' ')).toContain('MathType');
  });
});
