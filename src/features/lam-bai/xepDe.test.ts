import { describe, it, expect } from 'vitest';
import type { DeHocSinh } from '../../core/types/deThi';
import { baiIn, sttCau, xepDe } from './xepDe';

const tn = (id: string) => ({
  id, type: 'trac-nghiem', v: 1, diem: 1,
  pub: { de: 'Câu ' + id, phuong_an: [0, 1, 2, 3].map((goc) => ({ goc, text: 'P' + goc })) },
});
const de: DeHocSinh = {
  nhom: [
    { ngu_lieu: null, cau: [tn('q1'), tn('q2'), tn('q3'), { id: 'q4', type: 'tu-luan', v: 1, diem: 2, pub: { de: 'Viết', noi_lam: 'giay' } }] },
    { ngu_lieu: { loai: 'passage', text: 'Đoạn đọc' }, cau: [tn('q5'), tn('q6')] },
  ],
};

describe('bài in của học sinh', () => {
  it('đúng thứ tự câu và phương án em đã thấy (cùng hạt giống với trang làm bài)', () => {
    const b = baiIn(de, { hatGiong: 12345, baiLam: {}, chiTiet: null });
    const thay = xepDe(de, 12345);
    expect(b.may.map((c) => c.cau.id)).toEqual(thay.map((c) => c.cau.id));
    expect(b.may.map((c) => c.pub)).toEqual(thay.map((c) => c.pub));
    expect(b.may.map((c) => c.stt)).toEqual([1, 2, 3, 4, 5]);
  });

  it('gắn câu trả lời và điểm từng câu theo mã câu; câu tự luận đánh số tiếp sau', () => {
    const b = baiIn(de, {
      hatGiong: 7,
      baiLam: { q2: { type: 'trac-nghiem', v: 1, a: { chon: 3 } } },
      chiTiet: { q2: { tiLe: 0, diem: 0 }, q1: { tiLe: 1, diem: 1 } },
    });
    const q2 = b.may.find((c) => c.cau.id === 'q2')!;
    expect(q2.ans).toEqual({ chon: 3 });
    expect(q2.cham).toEqual({ tiLe: 0, diem: 0 });
    const q3 = b.may.find((c) => c.cau.id === 'q3')!;
    expect(q3.ans).toBeUndefined();
    expect(q3.cham).toBeNull();
    expect(b.ngoaiMay.map((c) => [c.stt, c.cau.id])).toEqual([[6, 'q4']]);
  });

  it('bài chưa chấm: không có điểm câu nào', () => {
    expect(baiIn(de, { hatGiong: 1, baiLam: {}, chiTiet: null }).may.every((c) => c.cham === null)).toBe(true);
  });
});

describe('bài in gặp câu trả lời sai khuôn', () => {
  it('coi như bỏ trống, không làm hỏng trang in; câu đúng khuôn vẫn giữ', () => {
    const dsai = { id: 'q7', type: 'dung-sai', v: 1, diem: 1, pub: { de: 'ĐS', y: [0, 1, 2, 3].map((goc) => ({ goc, text: 'y' })) } };
    const ngan = { id: 'q8', type: 'tra-loi-ngan', v: 1, diem: 1, pub: { de: 'Ngắn' } };
    const b = baiIn({ nhom: [{ ngu_lieu: null, cau: [dsai, ngan, tn('q1')] }] }, {
      hatGiong: 1,
      baiLam: { q7: { type: 'dung-sai', v: 1, a: {} }, q8: { type: 'tra-loi-ngan', v: 1, a: {} }, q1: { type: 'trac-nghiem', v: 1, a: { chon: 2 } } },
      chiTiet: null,
    });
    const ans = Object.fromEntries(b.may.map((c) => [c.cau.id, c.ans]));
    expect(ans).toEqual({ q7: undefined, q8: undefined, q1: { chon: 2 } });
  });
});

describe('số câu theo đề gốc', () => {
  it('đánh số liền theo thứ tự đề, kể cả câu tự luận', () => {
    expect(sttCau(de)).toEqual({ q1: 1, q2: 2, q3: 3, q4: 4, q5: 5, q6: 6 });
  });
});
