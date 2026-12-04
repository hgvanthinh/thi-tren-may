import { describe, it, expect } from 'vitest';
import { docDanhSach, sinhMaCaNhan } from './danhSach';

describe('đọc danh sách dán vào', () => {
  it('bỏ tiêu đề, cột STT; nhận Tab/chấm phẩy; báo dòng lỗi và trùng mã', () => {
    const kq = docDanhSach(['STT\tMã HS\tHọ và tên', '1\tHS001\tNguyễn  Văn Thử', 'HS002;Trần Thị Mẫu', '', 'HS003', 'HS001\tLò Văn Trùng'].join('\n'));
    expect(kq.hocSinh).toEqual([
      { ma_hs: 'HS001', ho_ten: 'Nguyễn Văn Thử' },
      { ma_hs: 'HS002', ho_ten: 'Trần Thị Mẫu' },
    ]);
    expect(kq.loi).toEqual([
      { dong: 5, lyDo: 'Thiếu mã HS hoặc họ tên' },
      { dong: 6, lyDo: 'Trùng mã HS HS001' },
    ]);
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
