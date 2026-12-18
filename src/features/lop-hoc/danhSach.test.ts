import { describe, it, expect } from 'vitest';
import { apSbd, chuanSbd, docDanhSach, doiTienTo, sinhMaCaNhan, tienToCua, viTriSbdLoi } from './danhSach';

describe('đọc danh sách dán vào', () => {
  it('bỏ tiêu đề và ô có chữ số (STT, mã cũ); nhận Tab/chấm phẩy; SBD mặc định HS001, HS002… theo thứ tự', () => {
    const kq = docDanhSach(['STT\tSBD\tHọ và tên', '1\tHS009\tNguyễn  Văn Thử', '02;Trần Thị Mẫu', '', 'Lò Văn Ba', '4\t12345'].join('\n'));
    expect(kq.hocSinh).toEqual([
      { ma_hs: 'HS001', ho_ten: 'Nguyễn Văn Thử' },
      { ma_hs: 'HS002', ho_ten: 'Trần Thị Mẫu' },
      { ma_hs: 'HS003', ho_ten: 'Lò Văn Ba' },
    ]);
    expect(kq.loi).toEqual([{ dong: 6, lyDo: 'Thiếu họ tên' }]);
  });
  it('cột "Họ đệm" và "Tên" tách riêng thì ghép lại; tiền tố tuỳ chọn', () => {
    const kq = docDanhSach(['Họ đệm\tTên', 'Nguyễn Văn\tAn', 'Giàng Thị\tDung'].join('\n'), '8A');
    expect(kq.hocSinh).toEqual([
      { ma_hs: '8A001', ho_ten: 'Nguyễn Văn An' },
      { ma_hs: '8A002', ho_ten: 'Giàng Thị Dung' },
    ]);
  });
  it('lớp trên 99 em vẫn 3 chữ số', () => {
    const kq = docDanhSach(Array.from({ length: 120 }, () => 'Tên Giả').join('\n'), 'LOP');
    expect(kq.hocSinh[0].ma_hs).toBe('LOP001');
    expect(kq.hocSinh[119].ma_hs).toBe('LOP120');
  });
});

describe('tiền tố số báo danh', () => {
  it('đọc tiền tố chung của lớp; lớp cũ hoặc lẫn tiền tố thì không có', () => {
    expect(tienToCua(['HS001', 'HS002'])).toBe('HS');
    expect(tienToCua(['K12001', 'K12002'])).toBe('K12');
    expect(tienToCua(['01', '02'])).toBeUndefined();
    expect(tienToCua(['HS001', 'AB002'])).toBeUndefined();
  });
  it('đổi tiền tố giữ số thứ tự', () => {
    expect(doiTienTo([{ id: 'a', maHs: 'HS002' }, { id: 'b', maHs: 'HS001' }], 'GK')).toEqual([
      { id: 'a', maHs: 'GK002' },
      { id: 'b', maHs: 'GK001' },
    ]);
  });
  it('lớp cũ (01, 02… hoặc trùng số) thì đánh lại 001, 002… theo SBD cũ', () => {
    expect(doiTienTo([{ id: 'a', maHs: '10' }, { id: 'b', maHs: '02' }, { id: 'c', maHs: '9' }], 'HS')).toEqual([
      { id: 'b', maHs: 'HS001' },
      { id: 'c', maHs: 'HS002' },
      { id: 'a', maHs: 'HS003' },
    ]);
    expect(doiTienTo([{ id: 'a', maHs: 'AB001' }, { id: 'b', maHs: 'CD001' }], 'HS').map((h) => h.maHs)).toEqual(['HS001', 'HS002']);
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

describe('sửa tay số báo danh khi tạo lớp', () => {
  const ds = docDanhSach('Lò Văn Ba\nTrần Thị Mẫu\nNguyễn Văn Thử').hocSinh;
  it('chuẩn hoá như ô nhập của học sinh: in hoa, bỏ dấu cách và kí tự lạ, tối đa 30', () => {
    expect(chuanSbd(' 8a-07 ')).toBe('8A07');
    expect(chuanSbd('x'.repeat(40))).toHaveLength(30);
  });
  it('chỉ đổi SBD ở vị trí đã sửa, giữ họ tên', () => {
    const kq = apSbd(ds, { 1: 'A15' });
    expect(kq.map((h) => h.ma_hs)).toEqual(['HS001', 'A15', 'HS003']);
    expect(kq[1].ho_ten).toBe('Trần Thị Mẫu');
  });
  it('báo vị trí SBD trống hoặc trùng', () => {
    expect([...viTriSbdLoi(ds)]).toEqual([]);
    expect([...viTriSbdLoi(apSbd(ds, { 0: 'HS003', 1: '' }))]).toEqual([0, 1, 2]);
  });
});
