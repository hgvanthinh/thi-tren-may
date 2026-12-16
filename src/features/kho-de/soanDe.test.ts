import { describe, expect, it } from 'vitest';
import { doiCho, idCauMoi, kiemDe, lamSach, soLaMa, tongDiem } from './soanDe';
import type { CauGoc, NoiDungDe } from './kho';

const cau = (id: string, x: Partial<CauGoc> = {}): CauGoc => ({ id, type: 'trac-nghiem', v: 1, diem: 1, de: 'x', ...x });
const nd = (...c: CauGoc[]): NoiDungDe => ({ nhom: [{ ngu_lieu: null, cau: c }] });

describe('soạn đề', () => {
  it('mã câu mới không trùng và tiếp theo số lớn nhất', () => {
    expect(idCauMoi([])).toBe('q1');
    expect(idCauMoi(nd(cau('q1'), cau('q7'), cau('abc')).nhom)).toBe('q8');
  });
  it('đổi chỗ trong mép thì giữ nguyên', () => {
    expect(doiCho([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
    expect(doiCho([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(doiCho([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
  });
  it('làm sạch: cắt khoảng trắng, bỏ lời thoại rỗng', () => {
    expect(lamSach({ loai: 'audio', url: ' https://a.b/c.mp3 ', ban_ghi: '  ' })).toEqual({ loai: 'audio', url: 'https://a.b/c.mp3' });
  });
  it('số La Mã của phần', () => {
    expect([1, 2, 4, 9, 14].map(soLaMa)).toEqual(['I', 'II', 'IV', 'IX', 'XIV']);
  });
  it('tổng điểm', () => {
    expect(tongDiem(nd(cau('q1', { diem: 0.25 }), cau('q2', { diem: 2 })))).toBe(2.25);
  });
  it('kiểm đề báo đúng số câu và lỗi từng phần', () => {
    const ok = () => null;
    expect(kiemDe('Đề A', nd(cau('q1')), ok)).toEqual([]);
    expect(kiemDe(' ', nd(), ok)).toEqual(['Tên đề cần từ 1 đến 200 ký tự', 'Phần 1 chưa có câu nào (thêm câu hoặc xoá phần)', 'Đề chưa có câu nào']);
    expect(kiemDe('A', nd(cau('q1'), cau('q2', { diem: 0 })), (c) => (c.id === 'q1' ? 'thiếu đáp án' : null))).toEqual(['Câu 1: thiếu đáp án', 'Câu 2: điểm phải lớn hơn 0 và không quá 100']);
    const nghe: NoiDungDe = { nhom: [{ ngu_lieu: { loai: 'audio', url: 'ftp://x' }, cau: [cau('q1')] }, { ngu_lieu: { loai: 'passage', text: ' ' }, cau: [cau('q2')] }] };
    expect(kiemDe('A', nghe, ok)).toEqual(['Phần 1: link bài nghe chưa đúng (bắt đầu bằng https://)', 'Phần 2: đoạn đọc để trống']);
  });
});
