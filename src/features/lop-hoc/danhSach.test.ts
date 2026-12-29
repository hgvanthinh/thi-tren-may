import { describe, it, expect } from 'vitest';
import { apSbd, chuyenSbdSua, chuanSbd, chuanSoDau, docDanhSach, loiSoDau, doiTienTo, sbdTiep, sinhMaCaNhan, suaDanhSach, tienToCua, tuBangExcel, viTriSbdLoi, type SuaDanhSach } from './danhSach';

describe('sửa danh sách lớp', () => {
  const lop = [
    { id: 'a', maHs: 'HS001', hoTen: 'Lò Văn A' },
    { id: 'b', maHs: 'HS002', hoTen: 'Ma Thị B' },
    { id: 'c', maHs: 'HS003', hoTen: 'Giàng C' },
  ];
  const s = (x: Partial<SuaDanhSach>): SuaDanhSach => ({ tenMoi: {}, xoa: new Set(), them: [], tienTo: 'HS', doiSbd: false, ...x });

  it('SBD em mới nối tiếp số lớn nhất, không trùng', () => {
    expect(sbdTiep(['HS001', 'HS007', 'HS002'], 'HS', 2)).toEqual(['HS008', 'HS009']);
    expect(sbdTiep([], 'GK', 1)).toEqual(['GK001']);
    expect(sbdTiep(['01', '02', '10'], undefined, 2)).toEqual(['11', '12']);
    expect(sbdTiep(['AN', 'BINH'], undefined, 1)).toEqual(['01']);
  });
  it('không đổi gì thì không có gì để ghi', () => {
    expect(suaDanhSach(lop, s({ tenMoi: { a: ' Lò  Văn A ' } }))).toMatchObject({ capNhat: [], xoa: [], them: [], soHs: 3, coThayDoi: false });
  });
  it('sửa họ tên (chuẩn khoảng trắng), xoá em, thêm em mới nối tiếp SBD', () => {
    const kq = suaDanhSach(lop, s({ tenMoi: { b: 'Ma  Thị Bình ' }, xoa: new Set(['c']), them: ['Tên Mới'] }));
    expect(kq.capNhat).toEqual([{ id: 'b', hoTen: 'Ma Thị Bình' }]);
    expect(kq.xoa).toEqual(['c']);
    expect(kq.them).toEqual([{ ma_hs: 'HS003', ho_ten: 'Tên Mới' }]);
    expect(kq.soHs).toBe(3);
    expect(kq.tenLoi.size).toBe(0);
  });
  it('đổi tiền tố cùng lúc: em còn lại đổi SBD, em mới theo tiền tố mới', () => {
    const kq = suaDanhSach(lop, s({ xoa: new Set(['a']), them: ['X Mới'], tienTo: 'GK', doiSbd: true }));
    expect(kq.capNhat).toEqual([{ id: 'b', maHs: 'GK002' }, { id: 'c', maHs: 'GK003' }]);
    expect(kq.them[0].ma_hs).toBe('GK004');
  });
  it('họ tên trống bị đánh dấu lỗi', () => {
    const kq = suaDanhSach(lop, s({ tenMoi: { a: '  ' }, them: ['', 'Đủ Tên'] }));
    expect([...kq.tenLoi]).toEqual(['a', 'moi-0']);
  });
});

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
  it('SBD bắt đầu từ số giáo viên nhập', () => {
    expect(docDanhSach('An\nBình\nChi', 'HS', 15).hocSinh.map((h) => h.ma_hs)).toEqual(['HS015', 'HS016', 'HS017']);
  });
  it('ô SBD bắt đầu: chỉ số, tối đa 3 chữ số; báo lỗi khi trống, bằng 0 hoặc số cuối vượt 999', () => {
    expect(chuanSoDau('a0 15x')).toBe('015');
    expect(chuanSoDau('12345')).toBe('123');
    expect(loiSoDau('001', 40)).toBeUndefined();
    expect(loiSoDau('960', 40)).toBeUndefined();
    expect(loiSoDau('961', 40)).toMatch(/960/);
    expect(loiSoDau('', 5)).toBeDefined();
    expect(loiSoDau('000', 5)).toBeDefined();
  });
  it('từ bảng Excel: bỏ dòng đầu trang, lấy cột Họ và tên và Số báo danh; dòng không tên bị bỏ; SBD 1–2 chữ số thêm số 0', () => {
    const bang = [
      ['DANH SÁCH HỌC SINH'],
      [],
      ['STT', 'Số báo danh', 'Họ và tên'],
      ['1', 'hs-015', ' Nguyễn  Minh Anh '],
      ['2', '', 'Trần Gia Bảo'],
      ['3', '7', 'Lê Ngọc Hân'],
      ['4', 'HS099', ''],
    ];
    expect(tuBangExcel(bang)).toEqual({ ten: ['Nguyễn Minh Anh', 'Trần Gia Bảo', 'Lê Ngọc Hân'], sbd: ['HS015', '', '007'] });
  });
  it('từ bảng Excel: không có cột SBD thì để trống; "Họ đệm" + "Tên" ghép lại; thiếu cột họ tên thì báo lỗi', () => {
    expect(tuBangExcel([['Họ đệm', 'Tên'], ['Phạm Đức', 'Huy']])).toEqual({ ten: ['Phạm Đức Huy'], sbd: [''] });
    expect(tuBangExcel([['A', 'B'], ['x', 'y']])).toHaveProperty('loi');
    expect(tuBangExcel([['STT', 'Họ và tên'], ['1', '']])).toHaveProperty('loi');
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

describe('SBD sửa tay khi danh sách dán đổi', () => {
  const ds = (...t: string[]) => t.map((ho_ten) => ({ ma_hs: '', ho_ten }));
  const sua = { 0: 'A101', 1: 'A102', 2: 'A103' };
  it('xoá một dòng: SBD đi theo đúng em', () => {
    expect(chuyenSbdSua(ds('An', 'Bình', 'Cường'), ds('An', 'Cường'), sua)).toEqual({ 0: 'A101', 1: 'A103' });
  });
  it('đang gõ sửa một tên: giữ nguyên', () => {
    expect(chuyenSbdSua(ds('An', 'Bình', 'Cường'), ds('An', 'Bìn', 'Cường'), sua)).toEqual(sua);
  });
  it('dán danh sách khác: bỏ SBD cũ', () => {
    expect(chuyenSbdSua(ds('An', 'Bình', 'Cường'), ds('Dũng', 'Em', 'Giang'), sua)).toEqual({});
  });
});
