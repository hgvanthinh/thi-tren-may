import { describe, expect, it } from 'vitest';
import { docTieuDe, laLoiDan, tenPhanWord } from './tieuDe';
import { tachDe } from './tachDe';
import type { DongWord } from './dongWord';

const dong = (text: string, bang = false): DongWord => ({ text, dau: Array(text.length).fill(0), bang, hinh: false });
const DAU = [
  dong('TRƯỜNG PTDTBT THCS \tVÙNG CAO\tĐỀ KIỂM TRA CUỐI KỲ I NĂM HỌC 2024 – 2025 MÔN: TIN HỌC LỚP 9 Thời gian làm bài: 45 phút, không kể thời gian phát đề', true),
  dong('Mã đề 001', true),
  dong('Họ, tên học sinh:………………………Lớp……'),
  dong('Điểm\tLời phê của giáo viên', true),
  dong('ĐỀ BÀI:'),
];
const cau = (so: number) => [dong(`Câu ${so}: Hỏi ${so}?`), dong('A. một\tB. hai'), dong('C. ba\tD. bốn')];
const DOAN = 'Mai sống ở một làng nhỏ. Mỗi sáng bạn ấy đạp xe đến trường cùng các bạn. '.repeat(3).trim();

describe('tiêu đề đề giấy', () => {
  it('bảng tiêu đề nhiều ô', () => {
    expect(docTieuDe(DAU)).toEqual({
      truong: 'TRƯỜNG PTDTBT THCS VÙNG CAO',
      kyThi: 'ĐỀ KIỂM TRA CUỐI KỲ I NĂM HỌC 2024 – 2025',
      mon: 'MÔN: TIN HỌC LỚP 9',
      thoiGian: 'Thời gian làm bài: 45 phút, không kể thời gian phát đề',
      maDe: '001',
    });
  });
  it('tiêu đề viết thành từng dòng; chữ "trường" trong câu không phải tên trường', () => {
    const t = docTieuDe(['PHÒNG GD&ĐT HUYỆN X', 'Trường THCS Mẫu', 'ĐỀ KIỂM TRA GIỮA KÌ II', 'NĂM HỌC 2026 – 2027', 'Môn: Toán 8', 'Thời gian: 90 phút'].map((x) => dong(x)));
    expect(t).toEqual({ truong: 'Trường THCS Mẫu', kyThi: 'ĐỀ KIỂM TRA GIỮA KÌ II NĂM HỌC 2026 – 2027', mon: 'Môn: Toán 8', thoiGian: 'Thời gian: 90 phút', maDe: '' });
    expect(docTieuDe([dong('Em đến trường mỗi ngày.')])).toBeUndefined();
  });
  it('file giaoviendoimoi.com: bỏ qua ma trận/đặc tả trước tiêu đề, bỏ đường kẻ', () => {
    const r = tachDe([
      dong('Ma trận đề kiểm tra'), dong('- Nội dung nửa đầu học kì: 30% (3 điểm)'),
      dong('TT\tChủ đề / Chương\tNội dung / đơn vị kiến thức\tSố tiết\t% Thời lượng', true),
      dong('Bảng đặc tả đề kiểm tra'),
      dong('TRƯỜNG PTDTBT TH&THCS YÊN THUẬN ────────── ĐỀ SỐ 1\tKIỂM TRA CUỐI HỌC KÌ I NĂM HỌC 2026 - 2027 MÔN: TIN HỌC – LỚP 9 Thời gian làm bài: 45 phút (không kể thời gian giao đề)', true),
      dong('PHẦN I. Trắc nghiệm nhiều phương án lựa chọn (3,0 điểm)'),
      ...cau(1),
    ]).noiDung;
    expect(r.tieuDe).toEqual({
      truong: 'TRƯỜNG PTDTBT TH&THCS YÊN THUẬN',
      kyThi: 'KIỂM TRA CUỐI HỌC KÌ I NĂM HỌC 2026 - 2027',
      mon: 'MÔN: TIN HỌC – LỚP 9',
      thoiGian: 'Thời gian làm bài: 45 phút (không kể thời gian giao đề)',
      maDe: '',
    });
  });
  it('tên phần bỏ số thứ tự và điểm', () => {
    expect(tenPhanWord('I. PHẦN TRẮC NGHIỆM (7 điểm)')).toBe('PHẦN TRẮC NGHIỆM');
    expect(tenPhanWord('PHẦN II. Câu trắc nghiệm đúng sai')).toBe('Câu trắc nghiệm đúng sai');
    expect(tenPhanWord('PHẦN 1')).toBe('');
  });
  it('lời dặn học sinh', () => {
    expect(laLoiDan('Hãy chọn đáp án đúng trong các câu hỏi rồi tô vào phiếu trả lời trắc nghiệm, mỗi câu đúng được 0,25 điểm')).toBe(true);
    expect(laLoiDan('Thí sinh trả lời từ câu 1 đến câu 12.')).toBe(true);
    expect(laLoiDan(DOAN)).toBe(false);
  });
  it('tách đề: tiêu đề vào noiDung.tieuDe, mỗi phần một nhóm có tên, bỏ họ tên/ô điểm/lời dặn', () => {
    const r = tachDe([
      ...DAU,
      dong('I. PHẦN TRẮC NGHIỆM (7 điểm)'),
      dong('Hãy chọn đáp án đúng trong các câu hỏi rồi tô vào phiếu trả lời trắc nghiệm, mỗi câu đúng được 0,25 điểm và ghi vào bài làm'),
      ...cau(1), ...cau(2),
      dong('II. ĐỌC HIỂU (1 điểm)'), dong(DOAN),
      ...cau(3),
      dong('III. PHẦN THỰC HÀNH (3 điểm)'), dong('Thí sinh làm bài trên máy vi tính'),
      dong('Câu 1 (1 điểm): Tạo bài trình chiếu.'), dong('Lưu tệp vào thư mục Documents.'), dong('Câu 2 (2 điểm): Chèn ảnh.'),
    ]).noiDung;
    expect(r.tieuDe?.maDe).toBe('001');
    expect(r.nhom.map((n) => [n.ten, n.ngu_lieu?.text, n.cau.length])).toEqual([['PHẦN TRẮC NGHIỆM', undefined, 2], ['ĐỌC HIỂU', DOAN, 1], ['PHẦN THỰC HÀNH', undefined, 2]]);
    expect(r.nhom[2].cau.map((c) => [c.type, c.diem, c.de, c.noi_lam])).toEqual([
      ['tu-luan', 1, 'Tạo bài trình chiếu.\nLưu tệp vào thư mục Documents.', 'may_tinh'],
      ['tu-luan', 2, 'Chèn ảnh.', 'may_tinh'],
    ]);
    expect(JSON.stringify(r.nhom)).not.toMatch(/Họ, tên|Lời phê|tô vào phiếu/);
  });
  it('đề không chia phần: tiêu đề và họ tên không thành đoạn đọc', () => {
    const r = tachDe([...DAU, ...cau(1)]).noiDung;
    expect(r.nhom).toHaveLength(1);
    expect(r.nhom[0].ngu_lieu).toBeNull();
  });
});
