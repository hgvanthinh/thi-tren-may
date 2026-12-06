import { describe, it, expect } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { docDocx, docXml } from './docDocx';
import { tachDe, docDapAn } from './tachDe';
import type { DongWord } from './docDocx';

const dong = (text: string, noi = ''): DongWord => ({ text, dau: [...text].map((_, i) => (noi && text.indexOf(noi) <= i && i < text.indexOf(noi) + noi.length ? 1 : 0)), bang: false, hinh: false });
const bang = (...o: string[]): DongWord => ({ text: o.join('\t'), dau: [], bang: true, hinh: false });
const cau = (r: ReturnType<typeof tachDe>) => r.noiDung.nhom.flatMap((n) => n.cau);

describe('tachDe', () => {
  it('trắc nghiệm có phương án xuống dòng + đáp án cuối đề', () => {
    const r = tachDe([
      dong('Choose the best answer.'),
      dong('Câu 1. She ___ to school every day.'), dong('A. go'), dong('B. goes'), dong('C. going'), dong('D. gone'),
      dong('Câu 2: I live ___ Ha Noi.'), dong('A. on B. in C. at D. of'),
      dong('ĐÁP ÁN'), dong('1. B  2. B'),
    ]);
    expect(r.canhBao).toEqual([]);
    const c = cau(r);
    expect(c.map((x) => [x.type, x.dung])).toEqual([['trac-nghiem', 1], ['trac-nghiem', 1]]);
    expect(c[1].phuong_an).toEqual(['on', 'in', 'at', 'of']);
    expect(c[0].de).toBe('She ___ to school every day.');
  });
  it('đáp án tô ngay tại phương án; không có gì thì báo', () => {
    const co = tachDe([dong('1. 2 + 2 = ?'), dong('A. 3'), dong('B. 4', 'B. 4'), dong('C. 5')]);
    expect(cau(co)[0].dung).toBe(1);
    const khong = tachDe([dong('1. Hello?'), dong('A. a'), dong('B. b')]);
    expect(khong.canhBao.join(' ')).toContain('không thấy đáp án');
    expect(cau(khong)[0].dung).toBe(-1);
  });
  it('dấu * trước phương án đúng', () => {
    expect(cau(tachDe([dong('1. Q?'), dong('A. x'), dong('*B. y'), dong('C. z')]))[0].dung).toBe(1);
  });
  it('đúng/sai và trả lời ngắn lấy đáp án từ bảng', () => {
    const r = tachDe([
      dong('Câu 1. Read and decide.'), dong('a) Cats fly.'), dong('b) Dogs bark.'), dong('c) Fish swim.'), dong('d) Birds swim only.'),
      dong('Câu 2. Fill in: He ___ (be) a teacher.'),
      dong('ĐÁP ÁN'), dong('Câu 1: a-S, b-Đ, c-Đ, d-S'), dong('Câu 2: is / is a'),
    ]);
    const c = cau(r);
    expect(c[0]).toMatchObject({ type: 'dung-sai', dung: [false, true, true, false] });
    expect(c[1]).toMatchObject({ type: 'tra-loi-ngan', dap_an: ['is', 'is a'] });
    expect(r.canhBao).toEqual([]);
  });
  it('đoạn đọc dài thành ngữ liệu của các câu sau nó', () => {
    const doan = 'Mai is a student. '.repeat(10);
    const r = tachDe([dong('1. Q1?'), dong('A. a'), dong('B. b'), dong(doan), dong('2. Who is Mai?'), dong('A. a'), dong('B. b'), dong('ĐÁP ÁN'), dong('1. A 2. B')]);
    expect(r.noiDung.nhom).toHaveLength(2);
    expect(r.noiDung.nhom[1].ngu_lieu?.text).toContain('Mai is a student');
    expect(r.noiDung.nhom[1].cau).toHaveLength(1);
  });
  it('đáp án dạng bảng hai hàng và bảng cặp', () => {
    expect([...docDapAn([bang('Câu', '1', '2', '3'), bang('Đáp án', 'A', 'C', 'B')])]).toEqual([[1, 'A'], [2, 'C'], [3, 'B']]);
    expect([...docDapAn([bang('1', 'A', '2', 'D')])]).toEqual([[1, 'A'], [2, 'D']]);
  });
  it('file không có câu nào thì báo rõ', () => {
    const r = tachDe([dong('Xin chào')], true);
    expect(r.soCau).toBe(0);
    expect(r.canhBao[0]).toContain('đánh số tự động');
  });
});

describe('docDocx', () => {
  const p = (...runs: string[]) => `<w:p>${runs.join('')}</w:p>`;
  const r = (t: string, rpr = '') => `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}<w:t xml:space="preserve">${t}</w:t></w:r>`;
  const tai = (body: string) => {
    const xml = `<?xml version="1.0"?><w:document><w:body>${body}</w:body></w:document>`;
    return docDocx(zipSync({ 'word/document.xml': strToU8(xml) }).buffer as ArrayBuffer);
  };
  it('đọc chữ, gạch chân, màu đỏ, in đậm, bảng', () => {
    const k = tai(
      p(r('Câu 1. Q &amp; A')) + p(r('A. x')) + p(r('B. y', '<w:u w:val="single"/>')) + p(r('C. z', '<w:color w:val="FF0000"/>')) + p(r('D. w', '<w:b/><w:color w:val="000000"/>')) +
        '<w:tbl><w:tr><w:tc>' + p(r('1')) + '</w:tc><w:tc>' + p(r('B')) + '</w:tc></w:tr></w:tbl>',
    );
    expect(k.dong.map((d) => d.text)).toEqual(['Câu 1. Q & A', 'A. x', 'B. y', 'C. z', 'D. w', '1\tB']);
    expect(k.dong[2].dau.every((x) => x === 1)).toBe(true);
    expect(k.dong[3].dau[0]).toBe(1);
    expect(k.dong[4].dau[0]).toBe(2);
    expect(k.dong[5].bang).toBe(true);
  });
  it('xuống dòng mềm tách dòng; hình báo cờ; không phải docx thì báo lỗi tiếng Việt', () => {
    const k = docXml(`<w:p><w:r><w:t>A. x</w:t><w:br/><w:t>B. y</w:t></w:r><w:r><w:drawing/></w:r></w:p>`);
    expect(k.dong.map((d) => d.text)).toEqual(['A. x', 'B. y']);
    expect(() => docDocx(new ArrayBuffer(10))).toThrow(/\.docx/);
  });
  it('đọc trọn đề qua docx giả', () => {
    const k = tai(p(r('1. Q?')) + p(r('A. a')) + p(r('B. b', '<w:u w:val="single"/>')));
    expect(cau(tachDe(k.dong))[0].dung).toBe(1);
  });
});
