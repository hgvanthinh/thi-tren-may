import { describe, expect, it } from 'vitest';
import { chuyenDe, chuyenLop, goiGvdmSchema, lamSach, namHocTheoNgay } from './chuyenDoi';
import { laNguonGvdm } from './langNghe';
import { layDangCauServer } from '../../question-types/registry.server';
import { GOI_TOI_DA_CAU } from '../../core/constants/hangSo';

const tn = (dung: number[], n = 4) => ({
  type: 'multiple_choice',
  question: 'Thủ đô của nước ta là?',
  answers: Array.from({ length: n }, (_, i) => ({ text: `PA ${i}`, isCorrect: dung.includes(i) })),
});
const ds = (n = 4) => ({
  type: 'true_false',
  question: 'Xét các ý sau',
  statements: Array.from({ length: n }, (_, i) => ({ text: `Ý ${i}`, isTrue: i % 2 === 0 })),
});
const tln = (dapAn: string, phu: string[] = []) => ({ type: 'short_answer', question: '2 + 2 = ?', correctAnswer: dapAn, alternativeAnswers: phu });

describe('goiGvdmSchema', () => {
  it('nhận gói lớp và gói đề phiên bản 1', () => {
    expect(goiGvdmSchema.safeParse({ phienBan: 1, lop: { ten: '8A', hocSinh: ['An'] } }).success).toBe(true);
    expect(goiGvdmSchema.safeParse({ phienBan: 1, de: { ten: 'Đề', cau: [tn([0])], boQua: 0 } }).success).toBe(true);
  });
  it('từ chối phiên bản lạ và gói sai khuôn', () => {
    expect(goiGvdmSchema.safeParse({ phienBan: 2, lop: { ten: '8A', hocSinh: ['An'] } }).success).toBe(false);
    expect(goiGvdmSchema.safeParse({ phienBan: 1, lop: { ten: '8A', hocSinh: 'An' } }).success).toBe(false);
    expect(goiGvdmSchema.safeParse({ phienBan: 1 }).success).toBe(false);
    expect(goiGvdmSchema.safeParse(null).success).toBe(false);
  });
});

describe('lamSach', () => {
  it('bỏ thẻ HTML, giữ dấu so sánh', () => {
    expect(lamSach('<p>Câu <b>một</b></p><p>dòng&nbsp;2</p>')).toBe('Câu một\ndòng 2');
    expect(lamSach('x < 5 và y > 3 &amp; z')).toBe('x < 5 và y > 3 & z');
  });
});

describe('chuyenLop', () => {
  it('sinh Mã HS theo thứ tự, bỏ dòng trống', () => {
    const r = chuyenLop({ ten: ' 8A ', hocSinh: ['Nguyễn  Văn An', '', '  ', 'Trần Thị Bình'] });
    expect(r).toEqual({
      ten: '8A',
      hocSinh: [
        { ma_hs: 'HS001', ho_ten: 'Nguyễn Văn An' },
        { ma_hs: 'HS002', ho_ten: 'Trần Thị Bình' },
      ],
    });
  });
  it('cắt tên lớp 50 ký tự, họ tên 100 ký tự (khớp luật Firestore)', () => {
    const r = chuyenLop({ ten: 'L'.repeat(80), hocSinh: ['A'.repeat(150)] });
    expect(r.ten).toHaveLength(50);
    expect(r.hocSinh[0].ho_ten).toHaveLength(100);
  });
});

describe('namHocTheoNgay', () => {
  it('từ tháng 8 sang năm học mới', () => {
    expect(namHocTheoNgay(new Date(2026, 11, 5))).toBe('2026-2027');
    expect(namHocTheoNgay(new Date(2027, 2, 1))).toBe('2026-2027');
    expect(namHocTheoNgay(new Date(2027, 7, 1))).toBe('2027-2028');
  });
});

describe('chuyenDe', () => {
  it('chuyển 3 dạng, mọi câu qua đúng sourceSchema của dạng đó', () => {
    const r = chuyenDe({ ten: 'Đề <b>1</b>', cau: [tn([2]), ds(), tln('4', ['bốn'])], boQua: 0 });
    expect(r.ten).toBe('Đề 1');
    const cau = r.noiDung.nhom[0].cau;
    expect(cau.map((c) => c.type)).toEqual(['trac-nghiem', 'dung-sai', 'tra-loi-ngan']);
    expect(cau.map((c) => c.id)).toEqual(['q1', 'q2', 'q3']);
    for (const c of cau) {
      const { type, v, diem, ...con } = c as { id: string; type: string; v: number; diem: number };
      const src = Object.fromEntries(Object.entries(con).filter(([k]) => k !== 'id'));
      expect(diem).toBeGreaterThan(0);
      expect(layDangCauServer(type, v).sourceSchema.safeParse(src).success).toBe(true);
    }
    expect(cau[0]).toMatchObject({ dung: 2 });
    expect(cau[2]).toMatchObject({ dap_an: ['4', 'bốn'] });
    expect(r.soCau).toEqual({ 'Trắc nghiệm': 1, 'Đúng/Sai': 1, 'Trả lời ngắn': 1 });
    expect(r.tongDiem).toBe(1.75);
    expect(r.boQua).toEqual([]);
  });

  it('bỏ câu không chuyển được và đếm theo lý do', () => {
    const r = chuyenDe({
      ten: 'Đề',
      cau: [
        tn([0, 1]), // nhiều đáp án đúng trong câu một lựa chọn
        { ...tn([0]), type: 'multiple' },
        ds(3),
        tln('x'.repeat(101)),
        { ...tn([0]), question: '<img src="a.png">' },
        { ...tn([0]), coMedia: true },
      ],
      boQua: 2,
    });
    expect(r.noiDung.nhom[0].cau).toHaveLength(1);
    expect(r.coMedia).toBe(1);
    expect(r.boQua).toEqual([
      { lyDo: 'Dạng câu chưa có (Sắp xếp, Nối ý, Chọn từ…)', so: 2 },
      { lyDo: 'Trắc nghiệm không có đúng một đáp án đúng', so: 1 },
      { lyDo: 'Dạng Nhiều đáp án đúng chưa có', so: 1 },
      { lyDo: 'Đúng/Sai không đủ đúng 4 ý', so: 1 },
      { lyDo: 'Đáp án dài quá 100 ký tự', so: 1 },
      { lyDo: 'Câu không có chữ (chỉ có ảnh/âm thanh)', so: 1 },
    ]);
  });

  it(`giữ tối đa ${GOI_TOI_DA_CAU} câu`, () => {
    const r = chuyenDe({ ten: 'Đề dài', cau: Array.from({ length: GOI_TOI_DA_CAU + 5 }, () => tn([0])), boQua: 0 });
    expect(r.noiDung.nhom[0].cau).toHaveLength(GOI_TOI_DA_CAU);
    expect(r.boQua).toEqual([{ lyDo: `Quá ${GOI_TOI_DA_CAU} câu một đề`, so: 5 }]);
  });

  it('bỏ đáp án phụ trùng hoặc quá dài của trả lời ngắn', () => {
    const r = chuyenDe({ ten: 'Đề', cau: [tln('4', ['4', 'y'.repeat(200), 'bốn'])], boQua: 0 });
    expect(r.noiDung.nhom[0].cau[0]).toMatchObject({ dap_an: ['4', 'bốn'] });
  });
});

describe('chuyenDe: đề từ Tạo đề thi AI (trường tuỳ chọn)', () => {
  it('nhận diem, coCongThuc, tuLuan; gói cũ không có vẫn chạy', () => {
    expect(goiGvdmSchema.safeParse({ phienBan: 1, de: { ten: 'Đề', cau: [{ ...tn([0]), diem: 0.25, coCongThuc: true }], boQua: 0, tuLuan: 2 } }).success).toBe(true);
    const r = chuyenDe({ ten: 'Đề', cau: [{ ...tn([0]), diem: 0.25, coCongThuc: true }, { ...ds(), diem: 1 }, tln('4')], boQua: 1, tuLuan: 3 });
    const cau = r.noiDung.nhom[0].cau as { diem: number }[];
    expect(cau[0].diem).toBe(0.25);
    expect(cau[1].diem).toBe(1);
    expect(cau[2].diem).toBeGreaterThan(0);
    expect(r.tongDiem).toBe(Math.round((1.25 + cau[2].diem) * 100) / 100);
    expect(r).toMatchObject({ coCongThuc: 1, tuLuan: 3, boQua: [{ lyDo: 'Không đọc được đáp án hoặc dạng chưa có', so: 1 }] });
  });
  it('điểm lạ (âm, quá 100, NaN) thì dùng điểm mặc định của dạng', () => {
    const mac = (chuyenDe({ ten: 'Đề', cau: [tn([0])], boQua: 0 }).noiDung.nhom[0].cau[0] as { diem: number }).diem;
    for (const diem of [-1, 0, 101, Number.NaN]) {
      const r = chuyenDe({ ten: 'Đề', cau: [{ ...tn([0]), diem }], boQua: 0 });
      expect((r.noiDung.nhom[0].cau[0] as { diem: number }).diem).toBe(mac);
    }
    expect(chuyenDe({ ten: 'Đề', cau: [tn([0])], boQua: 0 }).tuLuan).toBe(0);
  });
});

describe('laNguonGvdm', () => {
  it('chỉ nhận origin GVĐM; localhost chỉ khi chạy dev', () => {
    expect(laNguonGvdm('https://giaoviendoimoi.com', false)).toBe(true);
    expect(laNguonGvdm('https://www.giaoviendoimoi.com', false)).toBe(true);
    expect(laNguonGvdm('https://giaoviendoimoi.com.evil.com', false)).toBe(false);
    expect(laNguonGvdm('http://localhost:5173', false)).toBe(false);
    expect(laNguonGvdm('http://localhost:5173', true)).toBe(true);
  });
});
