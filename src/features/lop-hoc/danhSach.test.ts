import { describe, it, expect } from 'vitest';
import { docDanhSach, sinhMaCaNhan } from './danhSach';

describe('đọc danh sách dán vào', () => {
  it('bỏ tiêu đề, cột STT; nhận Tab/chấm phẩy; báo dòng lỗi và trùng số báo danh', () => {
    const kq = docDanhSach(['STT\tSBD\tHọ và tên', '1\tHS001\tNguyễn  Văn Thử', 'HS002;Trần Thị Mẫu', '', 'HS001\tLò Văn Trùng', 'A-3\tSai ký tự'].join('\n'));
    expect(kq.hocSinh).toEqual([
      { ma_hs: 'HS001', ho_ten: 'Nguyễn Văn Thử' },
      { ma_hs: 'HS002', ho_ten: 'Trần Thị Mẫu' },
    ]);
    expect(kq.loi).toEqual([
      { dong: 5, lyDo: 'Trùng số báo danh HS001' },
      { dong: 6, lyDo: 'Số báo danh A-3 chỉ gồm chữ và số' },
    ]);
  });
  it('chỉ có họ tên: tự đánh SBD 01, 02… theo thứ tự, bỏ qua số đã dùng', () => {
    const kq = docDanhSach(['Họ và tên', 'Nguyễn Văn A', '02\tTrần Thị B', 'Lò Văn C', 'Giàng Thị D'].join('\n'));
    expect(kq.loi).toEqual([]);
    expect(kq.hocSinh).toEqual([
      { ma_hs: '01', ho_ten: 'Nguyễn Văn A' },
      { ma_hs: '02', ho_ten: 'Trần Thị B' },
      { ma_hs: '03', ho_ten: 'Lò Văn C' },
      { ma_hs: '04', ho_ten: 'Giàng Thị D' },
    ]);
  });
  it('lớp trên 99 em: SBD rộng 3 chữ số', () => {
    const kq = docDanhSach(Array.from({ length: 120 }, (_, i) => `HS ${i}`).join('\n'));
    expect(kq.hocSinh[0].ma_hs).toBe('001');
    expect(kq.hocSinh[119].ma_hs).toBe('120');
  });
});

describe('sinh mã cá nhân', () => {
  it('đủ số lượng, 4 chữ số, không trùng, không mã dễ đoán', () => {
    const ma = sinhMaCaNhan(500);
    expect(new Set(ma).size).toBe(500);
    for (const m of ma) {
      expect(m).toMatch(/^\d{4}$/);
      expect(m).not.toMatch(/^(\d)\1{3}$/);
      expect(m).not.toBe('1234');
    }
  });
});
